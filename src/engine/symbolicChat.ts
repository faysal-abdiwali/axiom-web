import { deriveCapabilitiesFromProperties } from './laws';
import {
  CONCEPT_ONTOLOGY,
  findContestedBranchByQuery,
  formatLogicLineage,
  getAllContestedBranches,
  getLogicLineage,
  resolveConceptCapabilities,
  type ContestedBranchEntry,
} from './logicTree';
import {
  appendLedgerTurn,
  executeLedgerCommand,
  type PersistentLedgerState,
} from './persistentLedger';
import type { EntityProperties, LogicDomain } from './types';

/**
 * Deterministic natural-language router for BabelLogic's Symbolic Chat.
 * Zero LLM / zero network calls / zero eval — every reply comes directly
 * from CONCEPT_ONTOLOGY, stem laws, the AST/program tracer, or the local Fact Ledger.
 */

const CONCEPT_ALIASES: Record<string, string> = {
  wood: 'oak_wood',
  oak: 'oak_wood',
  'oak wood': 'oak_wood',
  oil: 'olive_oil',
  'olive oil': 'olive_oil',
  lemon: 'lemon_juice',
  'lemon juice': 'lemon_juice',
  'baking soda': 'baking_soda_solution',
  'baking soda solution': 'baking_soda_solution',
  bicarbonate: 'baking_soda_solution',
  nitrogen: 'nitrogen_gas',
  'nitrogen gas': 'nitrogen_gas',
  rainwater: 'rain',
  'rain water': 'rain',
  rain: 'rain',
  'pure water': 'water',
  'sea water': 'seawater',
  'salt water': 'seawater',
  saltwater: 'seawater',
  seawater: 'seawater',
  led: 'led_circuit',
  'led circuit': 'led_circuit',
  'resistor branch': 'led_circuit',
  circuit: 'circuit_12v',
  '12v circuit': 'circuit_12v',
  '12v load': 'circuit_12v',
  blood: 'human_blood',
  'human blood': 'human_blood',
  'stomach acid': 'stomach_acid',
  'gastric acid': 'stomach_acid',
  'solar panel': 'solar_panel',
  solar: 'solar_panel',
  'sound wave': 'sound_wave',
  sound: 'sound_wave',
  a4: 'sound_wave',
  zero: 'zero',
  '0': 'zero',
};

const CLI_PREFIX_RE =
  /^(?:help|\?|why\s+[a-z0-9_]+$|inspect\s+[a-z0-9_]+$|recall\s+|assert\s+|check\s+|ohm\b|force\b|ke\b|wave\b|phase\b|ph\b|molarity\b|area\b|logic\b|trace\s+|complexity\b|\[(?:fact|hypothesis|fiction|metaphor|sarcasm|contested)\]\s+)/i;

function normalizePhrase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9_\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getAllConceptMatchers(): Array<{ phrase: string; conceptId: string }> {
  const map = new Map<string, string>();
  for (const [alias, id] of Object.entries(CONCEPT_ALIASES)) {
    if (CONCEPT_ONTOLOGY[id]) map.set(alias, id);
  }
  for (const [id, node] of Object.entries(CONCEPT_ONTOLOGY)) {
    map.set(id.replace(/_/g, ' '), id);
    map.set(id, id);
    map.set(normalizePhrase(node.label), id);
  }
  return Array.from(map.entries())
    .map(([phrase, conceptId]) => ({ phrase, conceptId }))
    .sort((a, b) => b.phrase.length - a.phrase.length);
}

const MATCHERS = getAllConceptMatchers();

export function findConceptIdsInText(text: string): string[] {
  const norm = ` ${normalizePhrase(text)} `;
  const found: Array<{ conceptId: string; index: number }> = [];
  const usedSpans: Array<[number, number]> = [];

  for (const { phrase, conceptId } of MATCHERS) {
    if (!phrase || phrase === '0') continue;
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<=\\s)${escaped}(?=\\s|s\\s)`, 'g');
    let m: RegExpExecArray | null = re.exec(norm);
    while (m) {
      const start = m.index;
      const end = start + m[0].length;
      const overlaps = usedSpans.some(([s, e]) => start < e && end > s);
      if (!overlaps && !found.some((f) => f.conceptId === conceptId)) {
        usedSpans.push([start, end]);
        found.push({ conceptId, index: start });
      }
      m = re.exec(norm);
    }
  }

  return found.sort((a, b) => a.index - b.index).map((f) => f.conceptId);
}

function getAllDerivedMap(conceptId: string): Record<string, { value: string | number | boolean; lawId: string; lawName: string; formula: string; summary: string }> {
  const profile = resolveConceptCapabilities(conceptId);
  if (!profile) return {};
  const map: Record<string, { value: string | number | boolean; lawId: string; lawName: string; formula: string; summary: string }> = {};
  for (const [k, v] of Object.entries(profile.capabilities)) {
    map[k] = {
      value: v.value,
      lawId: v.derivedByLaw ?? v.source,
      lawName: v.derivedByLaw ?? v.source,
      formula: v.formula ?? '',
      summary: `${k} = ${String(v.value)}`,
    };
  }
  for (const law of profile.derivedLaws) {
    if (law.status !== 'derived') continue;
    for (const out of law.outputs) {
      map[out.capability] = {
        value: out.value,
        lawId: law.lawId,
        lawName: law.lawName,
        formula: law.formula,
        summary: out.summary,
      };
    }
  }
  return map;
}

function formatCapabilityLabel(key: string): string {
  const labels: Record<string, string> = {
    density_kg_m3: 'Density (kg/m³)',
    floats: 'Floats in medium',
    phase: 'Phase at ambient T',
    ph_class: 'pH class',
    poh: 'pOH',
    can_fly: 'Can fly',
    wing_loading_kg_m2: 'Wing loading (kg/m²)',
    can_swim: 'Can swim',
    respire_underwater: 'Breathes underwater',
    brittle: 'Brittle',
    ductile: 'Ductile',
    speed_m_s: 'Speed (m/s)',
    current_a: 'Current (A)',
    power_w: 'Power (W)',
  };
  return labels[key] ?? key;
}

function insertImplicitMultiplication(expr: string): string {
  return expr
    .replace(/(\d)([a-zA-Z])/g, '$1*$2')
    .replace(/(\))\s*(\()/g, '$1*$2')
    .replace(/(\))\s*([a-zA-Z0-9])/g, '$1*$2');
}

function handleCapabilityQuestion(
  state: PersistentLedgerState,
  rawInput: string,
  conceptId: string,
  lower: string
): PersistentLedgerState | null {
  const checks: Array<{
    re: RegExp;
    key: string;
    invert?: boolean;
    expectedString?: string;
    humanLabel: string;
  }> = [
    { re: /\b(?:fly|flies|flight|airborne)\b/, key: 'can_fly', humanLabel: 'powered flight' },
    { re: /\bswim\b/, key: 'can_swim', humanLabel: 'swimming' },
    { re: /\b(?:breathe|respire)\s+underwater\b|\bunderwater\b/, key: 'respire_underwater', humanLabel: 'underwater respiration' },
    { re: /\bfloat\b|\bfloats\b/, key: 'floats', humanLabel: 'buoyancy (floats)' },
    { re: /\bsink\b|\bsinks\b/, key: 'floats', invert: true, humanLabel: 'sinking' },
    { re: /\bbrittle\b|\bshatter\b|\bbreak\b/, key: 'brittle', humanLabel: 'brittleness' },
    { re: /\bductile\b|\bbend\b/, key: 'ductile', humanLabel: 'ductility' },
    { re: /\bacidic\b|\bacid\b/, key: 'ph_class', expectedString: 'acidic', humanLabel: 'acidic pH' },
    { re: /\bbasic\b|\balkaline\b/, key: 'ph_class', expectedString: 'basic', humanLabel: 'basic/alkaline pH' },
    { re: /\bneutral\b/, key: 'ph_class', expectedString: 'neutral', humanLabel: 'neutral pH' },
    { re: /\bsolid\b/, key: 'phase', expectedString: 'solid', humanLabel: 'solid phase' },
    { re: /\bliquid\b/, key: 'phase', expectedString: 'liquid', humanLabel: 'liquid phase' },
    { re: /\bgas\b|\bvapor\b/, key: 'phase', expectedString: 'gas', humanLabel: 'gas phase' },
  ];

  const matches = checks.filter((c) => c.re.test(lower));
  if (matches.length === 0) return null;
  const matched = matches[0];
  const isChoiceQuestion =
    /\bor\b/.test(lower) &&
    matches.some((m) => m.key === matched.key && (m.invert !== matched.invert || m.expectedString !== matched.expectedString));

  const node = CONCEPT_ONTOLOGY[conceptId];
  const derived = getAllDerivedMap(conceptId);
  const entry = derived[matched.key];
  const domain: LogicDomain = node.stem;

  if (!entry) {
    return appendLedgerTurn(state, rawInput, {
      kind: 'query',
      modality: 'hypothesis',
      domain,
      matchedBy: `ontology:${conceptId}`,
      summary: `I don't know yet — ${node.label} has no measured inputs for "${matched.humanLabel}".`,
      steps: [
        `Known derived properties for ${node.label}: ${Object.keys(derived).join(', ') || 'none'}.`,
        'Add the missing measured property in logicTree.ts or assert a fact in the ledger.',
      ],
    });
  }

  let verdictBool: boolean;
  if (matched.expectedString !== undefined) {
    verdictBool = String(entry.value).toLowerCase() === matched.expectedString;
  } else if (typeof entry.value === 'boolean') {
    verdictBool = matched.invert ? !entry.value : entry.value;
  } else {
    verdictBool = Boolean(entry.value);
  }

  const yesNo = verdictBool ? 'Yes' : 'No';
  const reason = matched.expectedString !== undefined
    ? `${matched.key} = ${String(entry.value)}`
    : entry.summary;

  return appendLedgerTurn(state, rawInput, {
    kind: 'derived_law',
    modality: 'fact',
    domain,
    matchedBy: entry.lawId,
    formula: entry.formula || undefined,
    summary: isChoiceQuestion
      ? `${node.label}: ${reason}.`
      : `${yesNo} — ${node.label}: ${reason}.`,
    steps: [
      `Concept: ${node.label} (${conceptId})`,
      `Derived by: ${entry.lawName} [${entry.lawId}]`,
      ...(entry.formula ? [`Formula: ${entry.formula}`] : []),
      `Output: ${matched.key} = ${String(entry.value)}`,
    ],
  });
}

function handleComparison(
  state: PersistentLedgerState,
  rawInput: string,
  firstId: string,
  secondId: string
): PersistentLedgerState {
  const aNode = CONCEPT_ONTOLOGY[firstId];
  const bNode = CONCEPT_ONTOLOGY[secondId];
  const aMap = getAllDerivedMap(firstId);
  const bMap = getAllDerivedMap(secondId);

  const priorityKeys = [
    'density_kg_m3',
    'floats',
    'phase',
    'ph_class',
    'poh',
    'can_fly',
    'wing_loading_kg_m2',
    'can_swim',
    'respire_underwater',
    'brittle',
    'ductile',
    'speed_m_s',
    'current_a',
    'power_w',
  ];

  const allKeys = Array.from(new Set([...priorityKeys, ...Object.keys(aMap), ...Object.keys(bMap)]));
  const shared = allKeys.filter((k) => aMap[k] !== undefined && bMap[k] !== undefined);
  const onlyA = allKeys.filter((k) => aMap[k] !== undefined && bMap[k] === undefined).slice(0, 3);
  const onlyB = allKeys.filter((k) => bMap[k] !== undefined && aMap[k] === undefined).slice(0, 3);

  const steps: string[] = [];
  for (const k of shared) {
    const av = aMap[k].value;
    const bv = bMap[k].value;
    const rel = av === bv ? 'same' : 'differs';
    steps.push(`${formatCapabilityLabel(k)}: ${aNode.label} = ${String(av)} vs ${bNode.label} = ${String(bv)} (${rel})`);
  }
  if (onlyA.length > 0) {
    steps.push(`Only ${aNode.label}: ${onlyA.map((k) => `${formatCapabilityLabel(k)}=${String(aMap[k].value)}`).join(', ')}`);
  }
  if (onlyB.length > 0) {
    steps.push(`Only ${bNode.label}: ${onlyB.map((k) => `${formatCapabilityLabel(k)}=${String(bMap[k].value)}`).join(', ')}`);
  }

  let headline = `Compared ${aNode.label} and ${bNode.label} across ${shared.length} shared derived propert${shared.length === 1 ? 'y' : 'ies'}.`;
  if (aMap.density_kg_m3 && bMap.density_kg_m3) {
    const ad = Number(aMap.density_kg_m3.value);
    const bd = Number(bMap.density_kg_m3.value);
    if (ad > bd) {
      headline = `${aNode.label} (${ad} kg/m³) is denser than ${bNode.label} (${bd} kg/m³) — ${(ad / bd).toFixed(1)}× heavier per unit volume.`;
    } else if (bd > ad) {
      headline = `${bNode.label} (${bd} kg/m³) is denser than ${aNode.label} (${ad} kg/m³) — ${(bd / ad).toFixed(1)}× heavier per unit volume.`;
    }
  } else if (aMap.can_fly && bMap.can_fly && aMap.can_fly.value !== bMap.can_fly.value) {
    const flyer = aMap.can_fly.value ? aNode.label : bNode.label;
    const nonFlyer = aMap.can_fly.value ? bNode.label : aNode.label;
    headline = `${flyer} can fly while ${nonFlyer} cannot, derived from wing-loading physics.`;
  }

  return appendLedgerTurn(state, rawInput, {
    kind: 'derived_law',
    modality: 'fact',
    domain: aNode.stem,
    matchedBy: 'compare_concepts',
    summary: headline,
    steps: steps.length > 0 ? steps : ['No overlapping measured properties exist between these two concepts yet.'],
  });
}

function handleCounterfactual(
  state: PersistentLedgerState,
  rawInput: string,
  conceptId: string,
  lower: string
): PersistentLedgerState | null {
  let factor: number | null = null;
  let factorLabel = '';
  let additiveDelta: number | null = null;

  if (/\bdouble\b|\bdoubled\b|\b2x\b/.test(lower)) {
    factor = 2;
    factorLabel = '2×';
  } else if (/\btriple\b|\btripled\b|\b3x\b/.test(lower)) {
    factor = 3;
    factorLabel = '3×';
  } else if (/\bquadruple\b|\b4x\b/.test(lower)) {
    factor = 4;
    factorLabel = '4×';
  } else if (/\bhalve\b|\bhalved\b|\bhalf\b|\b0\.5x\b/.test(lower)) {
    factor = 0.5;
    factorLabel = '0.5×';
  } else if (/\btenfold\b|\b10x\b/.test(lower)) {
    factor = 10;
    factorLabel = '10×';
  } else {
    const multM = /\b(?:by\s+)?(\d+(?:\.\d+)?)\s*x\b|\bmultiply\b.*?\bby\s+(\d+(?:\.\d+)?)/.exec(lower);
    if (multM) {
      factor = Number(multM[1] ?? multM[2]);
      factorLabel = `${factor}×`;
    }
    const addM = /\b(?:raise|increase|add|heat(?:\s+up)?)\b.*?\b(?:by|\+)\s*(\d+(?:\.\d+)?)/.exec(lower);
    const subM = /\b(?:lower|decrease|reduce|cool(?:\s+down)?)\b.*?\b(?:by|-)\s*(\d+(?:\.\d+)?)/.exec(lower);
    if (addM) additiveDelta = Number(addM[1]);
    if (subM) additiveDelta = -Number(subM[1]);
  }

  const propPatterns: Array<{ re: RegExp; key: keyof EntityProperties; label: string; unit: string }> = [
    { re: /\bwing\s*area\b|\bwings\b/, key: 'wing_area_m2', label: 'wing_area_m2', unit: 'm²' },
    { re: /\bmass\b|\bweight\b/, key: 'mass_kg', label: 'mass_kg', unit: 'kg' },
    { re: /\bvolume\b|\bsize\b/, key: 'volume_m3', label: 'volume_m3', unit: 'm³' },
    { re: /\btemperature\b|\btemp\b|\bheat\b|\bcool\b/, key: 'temperature_c', label: 'temperature_c', unit: '°C' },
    { re: /\bvoltage\b|\bvolts?\b/, key: 'voltage_v', label: 'voltage_v', unit: 'V' },
    { re: /\bresistance\b|\bohms?\b/, key: 'resistance_ohm', label: 'resistance_ohm', unit: 'Ω' },
    { re: /\bph\b/, key: 'ph', label: 'ph', unit: '' },
  ];

  const propMatch = propPatterns.find((p) => p.re.test(lower));
  if (!propMatch || (factor === null && additiveDelta === null)) return null;

  const node = CONCEPT_ONTOLOGY[conceptId];
  const baseProps = node.properties;
  const origVal = baseProps?.[propMatch.key];
  if (!baseProps || typeof origVal !== 'number') {
    return appendLedgerTurn(state, rawInput, {
      kind: 'query',
      modality: 'hypothesis',
      domain: node.stem,
      matchedBy: 'counterfactual_missing_prop',
      summary: `${node.label} does not store a measured "${propMatch.label}" value to mutate yet.`,
      steps: [`Measured properties on ${node.label}: ${baseProps ? Object.keys(baseProps).join(', ') : 'none'}.`],
    });
  }

  const nextVal = Number((factor !== null ? origVal * factor : origVal + (additiveDelta ?? 0)).toFixed(6));
  const mutatedProps: EntityProperties = { ...baseProps, [propMatch.key]: nextVal };

  const beforeLaws = deriveCapabilitiesFromProperties(baseProps);
  const afterLaws = deriveCapabilitiesFromProperties(mutatedProps);

  const flatten = (laws: ReturnType<typeof deriveCapabilitiesFromProperties>) => {
    const out: Record<string, string | number | boolean> = {};
    for (const law of laws) {
      if (law.status !== 'derived') continue;
      for (const o of law.outputs) out[o.capability] = o.value;
    }
    return out;
  };

  const bMap = flatten(beforeLaws);
  const aMap = flatten(afterLaws);
  const changes: string[] = [];
  const flips: string[] = [];

  for (const k of Object.keys({ ...bMap, ...aMap })) {
    if (bMap[k] !== aMap[k]) {
      const line = `${formatCapabilityLabel(k)}: ${String(bMap[k])} → ${String(aMap[k])}`;
      changes.push(line);
      if (typeof bMap[k] === 'boolean' || k === 'phase' || k === 'ph_class') {
        flips.push(line);
      }
    }
  }

  const changeDesc = factor !== null ? `${factorLabel}` : `${(additiveDelta ?? 0) >= 0 ? '+' : ''}${additiveDelta}`;
  const headline = flips.length > 0
    ? `Counterfactual flip on ${node.label} (${propMatch.label} ${changeDesc}): ${flips.join(' · ')}.`
    : changes.length > 0
    ? `On ${node.label} (${propMatch.label} ${changeDesc}: ${origVal} → ${nextVal}${propMatch.unit}): ${changes.join(' · ')}.`
    : `Changing ${propMatch.label} on ${node.label} (${origVal} → ${nextVal}${propMatch.unit}) did not flip any derived laws.`;

  return appendLedgerTurn(state, rawInput, {
    kind: 'derived_law',
    modality: 'hypothesis',
    domain: node.stem,
    matchedBy: 'counterfactual_mutation',
    formula: `${propMatch.label}: ${origVal}${propMatch.unit} → ${nextVal}${propMatch.unit}`,
    summary: headline,
    steps: [
      `Base concept: ${node.label} (original stored values left untouched)`,
      `Mutation: ${propMatch.label} ${origVal}${propMatch.unit} → ${nextVal}${propMatch.unit}`,
      ...changes,
      ...(changes.length === 0 ? ['All derived outputs stayed identical under this perturbation.'] : []),
    ],
  });
}

function buildHonestProgressSummary(state: PersistentLedgerState, rawInput: string): PersistentLedgerState {
  const conceptCount = Object.keys(CONCEPT_ONTOLOGY).length;
  const contestedCount = getAllContestedBranches().length;
  return appendLedgerTurn(state, rawInput, {
    kind: 'help',
    modality: 'fact',
    domain: 'logic',
    matchedBy: 'status',
    summary: `Deterministic symbolic chat (zero LLM / zero eval): ${conceptCount} grounded concepts, 13 exact laws, ${contestedCount} contested branch sets, AST + Python tracer, and ${state.facts.length} stored facts locally.`,
    steps: [
      'Ask capability questions: "Can an ostrich fly?", "Does ice float?", "Is human blood acidic or basic?"',
      'Compare concepts: "Compare mercury and cork" or "Compare ostrich and hummingbird"',
      'Inspect dependency chains: "How does hummingbird connect to logic?" or "Lineage of human blood"',
      'Explore contested branches side-by-side: "What is the ethics debate?", "Why is consciousness contested?", "How should society govern?"',
      'Test counterfactual physics: "What happens if you double the wing area of an ostrich?" or "Double the mass of ice"',
      'Run math / circuits / code: "What is 12V across 4 ohms?", "Solve 3x + 5 = 20", "scores = {\\"a\\": 4}; scores[\\"a\\"] += 2; print(scores)"',
      'Test memory & law-checking: "Remember penguin flies across harbor" or "Remember probe-a can_fly = true"',
      'Any question outside these rules will honestly report a gap instead of guessing.',
    ],
  });
}

function handleLineageQuestion(
  state: PersistentLedgerState,
  rawInput: string,
  conceptId: string
): PersistentLedgerState {
  const node = CONCEPT_ONTOLOGY[conceptId];
  const profile = resolveConceptCapabilities(conceptId);
  const stemChain = getLogicLineage(node.stem);
  const formattedStem = formatLogicLineage(node.stem);
  const taxonChain = profile?.taxonChain ?? [conceptId];
  const measuredKeys = node.properties ? Object.keys(node.properties) : [];
  const derivedCount = profile?.derivedLaws.filter((l) => l.status === 'derived').length ?? 0;

  return appendLedgerTurn(state, rawInput, {
    kind: 'query',
    modality: 'fact',
    domain: node.stem,
    matchedBy: 'logic_lineage',
    formula: `${formattedStem}  (${taxonChain.join(' → ')})`,
    summary: `${node.label} sits ${stemChain.length - 1} stem step${stemChain.length === 2 ? '' : 's'} above Pure Logic (${formattedStem}); ${derivedCount} law${derivedCount === 1 ? '' : 's'} derived from ${measuredKeys.length} measured input${measuredKeys.length === 1 ? '' : 's'}.`,
    steps: [
      `Stem dependency chain: ${formattedStem}`,
      `Taxonomy is_a chain: ${taxonChain.join(' → ')}`,
      ...(node.dependsOn && node.dependsOn.length > 0
        ? [`Explicit prerequisites (depends_on): ${node.dependsOn.join(', ')}`]
        : []),
      measuredKeys.length > 0
        ? `Empirical inputs (measured): ${measuredKeys.join(', ')}`
        : 'Empirical inputs: none stored yet (structural/axiomatic node).',
      `Executable laws fired: ${derivedCount}`,
    ],
  });
}

function handleContestedDebate(
  state: PersistentLedgerState,
  rawInput: string,
  entry: ContestedBranchEntry
): PersistentLedgerState {
  const alternatives = entry.branch.contestedBranches ?? [];
  const labels = alternatives.map((a) => a.label).join(' · ');
  const steps: string[] = [
    `Domain lineage: ${entry.lineage}`,
    `Branch: ${entry.branch.label} (${entry.branch.id})`,
    entry.branch.note,
  ];
  for (const alt of alternatives) {
    steps.push(`[${alt.label}] ${alt.claim}`);
    if (alt.objection) steps.push(`  Objection: ${alt.objection}`);
    if (alt.reply) steps.push(`  Reply: ${alt.reply}`);
  }
  return appendLedgerTurn(state, rawInput, {
    kind: 'query',
    modality: 'contested',
    domain: entry.stem,
    matchedBy: `contested:${entry.branch.id}`,
    formula: `${entry.lineage}  [${alternatives.length} branches]`,
    summary: `${entry.branch.label.replace(/\s*\[.*\]$/, '')} has ${alternatives.length} competing branches preserved side-by-side: ${labels}.`,
    steps,
  });
}

/**
 * Accepts either plain-English questions or exact CLI commands and updates
 * the persistent ledger state synchronously with zero LLM calls.
 */
export function sendSymbolicChatMessage(
  state: PersistentLedgerState,
  rawInput: string
): PersistentLedgerState {
  const trimmed = rawInput.trim();
  if (!trimmed) return state;

  const delegate = (cliCommand: string): PersistentLedgerState => {
    const next = executeLedgerCommand(state, cliCommand);
    const last = next.turns.at(-1);
    if (!last || last.input === trimmed) return next;
    return {
      ...next,
      turns: [...next.turns.slice(0, -1), { ...last, input: trimmed }],
    };
  };

  // 1. Exact CLI syntax passes straight through to executeLedgerCommand
  if (CLI_PREFIX_RE.test(trimmed)) {
    return executeLedgerCommand(state, trimmed);
  }

  const lower = trimmed.toLowerCase();

  // 2. Greetings / honest progress inventory
  if (
    /^(?:hi|hello|hey|yo|help me|what can you do|how much do you know|what do you know|status|progress)\b[?.!]*$/i.test(lower)
  ) {
    return buildHonestProgressSummary(state, trimmed);
  }

  // 3. Natural-language memory commands: "remember ..." / "what do you remember about ..."
  const recallNl = /^(?:what do you remember about|do you remember|recall)\s+(.+?)[?.!]*$/i.exec(trimmed);
  if (recallNl) {
    return delegate(`recall ${recallNl[1].trim()}`);
  }
  const rememberNl = /^remember(?:\s+that)?\s+(.+?)[.!]*$/i.exec(trimmed);
  if (rememberNl) {
    return delegate(`assert ${rememberNl[1].trim()}`);
  }

  // 4. Plain-English Python code snippets (without leading "trace ")
  const strippedCode = trimmed.replace(/^(?:run|execute)\s+/i, '').replace(/^```(?:python)?\s*|\s*```$/g, '').trim();
  if (/\b(?:def\s+\w+\(|for\s+\w+\s+in\s+|while\s+.+:|print\(|\.append\(|len\()/.test(strippedCode)) {
    return delegate(`trace ${strippedCode}`);
  }

  // 5. Plain-English STEM formulas (Ohm's law, Newton's 2nd, KE, wave speed)
  const ohmNl = /(\d+(?:\.\d+)?)\s*(?:v|volt|volts)\b.*?(\d+(?:\.\d+)?)\s*(?:ohm|ohms|Ω)\b/i.exec(trimmed)
    ?? /(\d+(?:\.\d+)?)\s*(?:ohm|ohms|Ω)\b.*?(\d+(?:\.\d+)?)\s*(?:v|volt|volts)\b/i.exec(trimmed);
  if (ohmNl) {
    const firstIsVolts = ohmNl[0].search(/v|volt/i) < ohmNl[0].search(/ohm|Ω/i);
    const v = firstIsVolts ? ohmNl[1] : ohmNl[2];
    const r = firstIsVolts ? ohmNl[2] : ohmNl[1];
    return delegate(`ohm V=${v} R=${r}`);
  }

  const forceNl = /(\d+(?:\.\d+)?)\s*(?:n|newton|newtons)\b.*?(\d+(?:\.\d+)?)\s*(?:kg|kilograms?)\b/i.exec(trimmed);
  if (forceNl) {
    return delegate(`force F=${forceNl[1]} m=${forceNl[2]}`);
  }

  const keNl = /kinetic\s+energy.*?(\d+(?:\.\d+)?)\s*kg.*?(\d+(?:\.\d+)?)\s*m\/s/i.exec(trimmed);
  if (keNl) {
    return delegate(`ke m=${keNl[1]} v=${keNl[2]}`);
  }

  const waveNl = /(\d+(?:\.\d+)?)\s*hz\b.*?(\d+(?:\.\d+)?)\s*m\b/i.exec(trimmed);
  if (waveNl) {
    return delegate(`wave f=${waveNl[1]} wl=${waveNl[2]}`);
  }

  // 6. Plain-English math / linear equation questions
  const solveNl = /^(?:please\s+)?(?:solve|find x for)\s+(.+?)[?.!]*$/i.exec(trimmed);
  if (solveNl && /[0-9xX+\-*/^()=]/.test(solveNl[1])) {
    return delegate(`solve ${insertImplicitMultiplication(solveNl[1].trim())}`);
  }
  const calcNl = /^(?:what is|what's|calculate|compute|evaluate|calc)\s+([0-9xX+\-*/^().\s=]+?)[?.!]*$/i.exec(trimmed);
  if (calcNl && /[+\-*/^=]/.test(calcNl[1])) {
    const expr = insertImplicitMultiplication(calcNl[1].trim());
    return delegate(expr.includes('=') ? `solve ${expr}` : `calc ${expr}`);
  }
  if (/^[0-9xX+\-*/^().\s=]+$/.test(trimmed) && /[+\-*/^=]/.test(trimmed)) {
    return delegate(insertImplicitMultiplication(trimmed));
  }

  // 7. Find known concepts referenced in the sentence
  const conceptIds = findConceptIdsInText(trimmed);

  // 7.0 Contested domain branches across Physics, Mind, and Society
  const contestedEntry = findContestedBranchByQuery(lower);
  if (contestedEntry) {
    return handleContestedDebate(state, trimmed, contestedEntry);
  }

  // 7.0b Logic-tree lineage / dependency chain tracing
  if (
    conceptIds.length >= 1 &&
    /\b(?:lineage|chain|connect(?:s|ed)?\s+to\s+logic|dependenc(?:y|ies)|trace\s+chain|stem\s+path|how\s+does\b.*\broot)\b/i.test(lower)
  ) {
    return handleLineageQuestion(state, trimmed, conceptIds[0]);
  }

  // 7a. Counterfactual mutations ("what if you double the mass of an ostrich?")
  if (conceptIds.length >= 1) {
    const cf = handleCounterfactual(state, trimmed, conceptIds[0], lower);
    if (cf) return cf;
  }

  // 7b. Comparison ("compare mercury and cork", "which is denser, ice or water?")
  if (conceptIds.length >= 2 && /\b(?:compare|vs\.?|versus|difference between|denser|heavier|lighter|between|or)\b/i.test(lower)) {
    return handleComparison(state, trimmed, conceptIds[0], conceptIds[1]);
  }

  // 7c. Direct yes/no capability question ("can an ostrich fly?", "does ice float?", "is glass brittle?")
  if (conceptIds.length >= 1 && !/\bwhy\b/i.test(lower)) {
    const capRes = handleCapabilityQuestion(state, trimmed, conceptIds[0], lower);
    if (capRes) return capRes;
  }

  // 7d. Explain / why / what is / tell me about <concept>
  if (
    conceptIds.length >= 1 &&
    /\b(?:why|what is|what's|tell me about|explain|describe|inspect|about|how does|how do|properties)\b/i.test(lower)
  ) {
    // Also check if a "why" question asks about a specific capability to lead with it
    const capHint = handleCapabilityQuestion(state, trimmed, conceptIds[0], lower);
    const next = delegate(`why ${conceptIds[0]}`);
    if (capHint) {
      const capTurn = capHint.turns.at(-1);
      const whyTurn = next.turns.at(-1);
      if (capTurn && whyTurn) {
        return {
          ...next,
          turns: [
            ...next.turns.slice(0, -1),
            {
              ...whyTurn,
              input: trimmed,
              matchedBy: capTurn.matchedBy ?? whyTurn.matchedBy,
              summary: `${capTurn.summary} (${whyTurn.summary})`,
              steps: [...capTurn.steps, '— Full concept derivation —', ...whyTurn.steps],
            },
          ],
        };
      }
    }
    return next;
  }

  // 7e. Single bare concept name ("ice", "mercury", "ostrich")
  if (conceptIds.length === 1 && normalizePhrase(trimmed).split(' ').length <= 3) {
    return delegate(`why ${conceptIds[0]}`);
  }

  // 8. Honest gap response — never pretend to know things outside the symbolic engine
  const conceptCount = Object.keys(CONCEPT_ONTOLOGY).length;
  return appendLedgerTurn(state, trimmed, {
    kind: 'help',
    modality: 'hypothesis',
    domain: 'logic',
    matchedBy: 'gap_unrecognized',
    summary: `I can't answer that yet — no rule or concept in BabelLogic covers "${trimmed.slice(0, 64)}${trimmed.length > 64 ? '…' : ''}".`,
    steps: [
      `Current coverage: ${conceptCount} grounded concepts · 13 deterministic laws · AST math & Python tracer · local Fact Ledger.`,
      'Try asking: "Can an ostrich fly?", "Compare mercury and cork", or "Double the mass of ice".',
      'Or run exact formulas/code: "What is 12V across 4 ohms?", "Solve 3x + 5 = 20", "trace x = [2, 4]; x.append(6); print(x)".',
    ],
  });
}
