import { evaluateMathOrEquation } from './astEvaluator';
import { evaluateKinematicsLaw } from './laws';
import { inferLogicDomain, resolveConceptCapabilities } from './logicTree';
import { pick } from './prng';
import { chooseDeterminer, isValidVerbSelection } from './rules';
import { checkPilotVerbContract, getVerbPreposition } from './wordTree';
import type { EventHookTag, LogicDomain, ModalityStamp, WordEntry } from './types';

/**
 * General shared event hooks attached to VERBS (never species or showcase nouns).
 * Enables Layer 3 cross-branch chaining: any event carrying a hook tag can
 * invoke derived laws, deterministic AST math, or valid cross-stem relations.
 */
export const VERB_EVENT_HOOKS: Record<string, EventHookTag[]> = {
  // Motion / Kinematics
  flies: ['motion', 'energy_transfer'],
  swims: ['motion', 'energy_transfer'],
  orbits: ['motion'],
  accelerates: ['motion', 'energy_transfer'],

  // Energy / Substance / Signal Transfer
  nourishes: ['energy_transfer'],
  metabolizes: ['energy_transfer', 'material_change'],
  breathes: ['energy_transfer', 'material_change'],
  transmits: ['energy_transfer', 'information'],
  radiates: ['radiative_light', 'energy_transfer'],

  // Light / Optics
  refracts: ['radiative_light'],
  illuminates: ['radiative_light'],

  // Material / Chemical / Biological Change
  erodes: ['material_change', 'energy_transfer'],
  dissolves: ['material_change'],
  oxidizes: ['material_change', 'energy_transfer'],
  catalyzes: ['material_change'],
  stabilizes: ['material_change'],
  synthesizes: ['material_change', 'information'],

  // Information / Representation / Cognition
  transcribes: ['information'],
  replicates: ['information'],
  decodes: ['information'],
  parses: ['information'],
  compiles: ['information'],
  indexes: ['information'],
  records: ['information'],
  catalogs: ['information'],
  maps: ['information'],
  articulates: ['information'],
  interprets: ['information'],
  recalls: ['information'],
  examines: ['information'],
  perceives: ['information'],
  remembers: ['information'],
  observes: ['information'],

  // Formal Order / Deduction / Governance
  entails: ['formal_order', 'information'],
  implies: ['formal_order', 'information'],
  grounds: ['formal_order'],
  prunes: ['formal_order', 'information'],
  verifies: ['formal_order', 'information'],
  proves: ['formal_order'],
  transforms: ['formal_order'],
  bounds: ['formal_order'],
  anchors: ['formal_order'],
  governs: ['formal_order'],
  guides: ['information', 'formal_order'],
  preserves: ['formal_order', 'information'],
  celebrates: ['information'],
  applauds: ['information'],
  praises: ['information'],
  outperforms: ['formal_order'],
  validates: ['formal_order', 'information'],
  derives: ['formal_order'],
  emits: ['radiative_light', 'energy_transfer'],
  absorbs: ['energy_transfer', 'material_change'],
  encodes: ['information', 'formal_order'],
  refines: ['formal_order', 'information'],
};

export function getVerbHooks(verbWord: string): EventHookTag[] {
  return VERB_EVENT_HOOKS[verbWord] ?? ['information'];
}

export function getPrimaryHook(verbWord: string): EventHookTag {
  return getVerbHooks(verbWord)[0];
}

export interface HookChainedOutcome {
  text: string;
  hookTag: EventHookTag;
  modality: ModalityStamp;
  targetDomain: LogicDomain;
  ruleLabel: string;
  semanticPath: string;
  subj: WordEntry;
  verb: WordEntry;
  obj: WordEntry;
  prep?: string;
  astSteps?: string[];
  lawFormula?: string;
}

const ZERO_ARTICLE = new Set([
  'gravity',
  'glucose',
  'granite',
  'momentum',
  'entropy',
  'evidence',
  'attention',
  'syntax',
  'silence',
]);

function formatNpSimple(noun: WordEntry, preferDefinite: boolean): string {
  if (ZERO_ARTICLE.has(noun.word) && !preferDefinite) return noun.word;
  const det = chooseDeterminer(noun, noun.word, preferDefinite);
  return `${det} ${noun.word}`;
}

function getWordDomain(w: WordEntry): LogicDomain {
  return w.logicDomain ?? inferLogicDomain(w.word, w.semanticClass);
}

function tripleKey(subj: WordEntry, verb: WordEntry, obj: WordEntry): string {
  return `${subj.word}|${verb.word}|${obj.word}`;
}

/**
 * Generates a real, non-canned Layer 3 follow-up sentence from the event's
 * shared hook tag (laws + deterministic AST math + cross-stem contract links).
 * Works uniformly across ALL 9 stems without hand-written closing templates.
 */
export function buildCrossBranchFollowup(params: {
  subj: WordEntry;
  verb: WordEntry;
  obj: WordEntry;
  sourceDomain: LogicDomain;
  pool: WordEntry[];
  usedSentenceKeys: Set<string>;
  usedClosings: Set<string>;
  usedConnectors?: Set<string>;
  previousConnector?: string;
  rng: () => number;
}): HookChainedOutcome | null {
  const {
    subj,
    verb,
    obj,
    sourceDomain,
    pool,
    usedSentenceKeys,
    usedClosings,
    usedConnectors,
    previousConnector,
    rng,
  } = params;
  const hooks = getVerbHooks(verb.word);
  const primaryHook = hooks[0];
  const allNouns = pool.filter((w) => w.pos === 'noun');
  const allVerbs = pool.filter((w) => w.pos === 'verb');

  const connectors = ['In turn,', 'From there,', 'Consequently,', 'Along that link,', 'As a result,', 'Thus,'];
  const freshConn = connectors.filter(
    (c) => c !== previousConnector && !usedClosings.has(c) && !usedConnectors?.has(c)
  );
  const fallbackConn = connectors.filter((c) => c !== previousConnector);
  const connector = pick(freshConn.length > 0 ? freshConn : fallbackConn.length > 0 ? fallbackConn : connectors, rng);

  // 1. If the subject OR object has a derived physical/chemical law NOT yet cited on this page, emit the real law computation
  const candidateEntities: Array<{ entry: WordEntry; isSubject: boolean }> = [
    ...(subj.conceptId ? [{ entry: subj, isSubject: true }] : []),
    ...(obj.conceptId && obj.conceptId !== subj.conceptId ? [{ entry: obj, isSubject: false }] : []),
  ];
  for (const { entry } of candidateEntities) {
    const profile = resolveConceptCapabilities(entry.conceptId!);
    if (!profile) continue;
    for (const law of profile.derivedLaws) {
      const lawKey = `law:${entry.word}:${law.lawId}`;
      if (law.status !== 'derived' || usedClosings.has(lawKey)) continue;

      if (hooks.includes('motion') && law.lawId === 'law_wing_loading_flight') {
        const wl = law.outputs.find((o) => o.capability === 'wing_loading_kg_m2');
        const fly = law.outputs.find((o) => o.capability === 'can_fly');
        if (wl && fly) {
          usedClosings.add(lawKey);
          usedClosings.add(connector);
          const verdict = fly.value ? 'keeping powered flight feasible' : 'exceeding the steady flight limit';
          const cleanExpr = law.formula.replace(/^wing_loading\s*=\s*/i, '').split(' (')[0];
          return {
            text: `${connector} ${entry.word} wing loading computes to ${wl.value} kg/m² (${cleanExpr}), ${verdict}.`,
            hookTag: 'motion',
            modality: 'fact',
            targetDomain: 'physics',
            ruleLabel: `Layer 3 Hook [motion] → law_wing_loading_flight`,
            semanticPath: `[${entry.word}:${getWordDomain(entry)}] --(hook:motion)--> [physics:${law.lawId}]`,
            subj,
            verb,
            obj,
            astSteps: law.computationSteps,
            lawFormula: law.formula,
          };
        }
      }

      if (law.lawId === 'law_density_buoyancy' && (verb.word === 'swims' || hooks.includes('material_change') || hooks.includes('energy_transfer'))) {
        const dens = law.outputs.find((o) => o.capability === 'density_kg_m3');
        const fl = law.outputs.find((o) => o.capability === 'floats');
        if (dens && fl) {
          usedClosings.add(lawKey);
          usedClosings.add(connector);
          const cleanSummary = fl.summary.toLowerCase().replace(/\s*\(([^()]*)\)\s*$/, ': $1');
          return {
            text: `${connector} the computed density of ${entry.word} is ${dens.value} kg/m³ — ${cleanSummary}.`,
            hookTag: primaryHook,
            modality: 'fact',
            targetDomain: 'physics',
            ruleLabel: `Layer 3 Hook [${primaryHook}] → law_density_buoyancy`,
            semanticPath: `[${entry.word}:${getWordDomain(entry)}] --(hook:${primaryHook})--> [physics:${law.lawId}]`,
            subj,
            verb,
            obj,
            astSteps: law.computationSteps,
            lawFormula: law.formula,
          };
        }
      }

      if (law.lawId === 'law_thermal_phase' && (hooks.includes('material_change') || hooks.includes('energy_transfer'))) {
        const phase = law.outputs.find((o) => o.capability === 'phase');
        if (phase) {
          usedClosings.add(lawKey);
          usedClosings.add(connector);
          return {
            text: `${connector} ${profile.concept.label.toLowerCase()} occupies the ${String(phase.value)} phase under ${law.formula.split('→')[0].trim()}.`,
            hookTag: primaryHook,
            modality: 'fact',
            targetDomain: 'chemistry',
            ruleLabel: `Layer 3 Hook [${primaryHook}] → law_thermal_phase`,
            semanticPath: `[${entry.word}:${getWordDomain(entry)}] --(hook:${primaryHook})--> [chemistry:${law.lawId}]`,
            subj,
            verb,
            obj,
            astSteps: law.computationSteps,
            lawFormula: law.formula,
          };
        }
      }

      if (law.lawId === 'law_material_fracture' && hooks.includes('material_change')) {
        const ductile = law.outputs.find((o) => o.capability === 'ductile');
        const brittle = law.outputs.find((o) => o.capability === 'brittle');
        const desc = ductile?.value
          ? 'yields plastically as a ductile solid'
          : brittle?.value
          ? 'fractures in a brittle regime under sharp impact'
          : null;
        if (desc) {
          usedClosings.add(lawKey);
          usedClosings.add(connector);
          return {
            text: `${connector} ${profile.concept.label.toLowerCase()} ${desc}.`,
            hookTag: primaryHook,
            modality: 'fact',
            targetDomain: 'chemistry',
            ruleLabel: `Layer 3 Hook [${primaryHook}] → law_material_fracture`,
            semanticPath: `[${entry.word}:${getWordDomain(entry)}] --(hook:${primaryHook})--> [chemistry:${law.lawId}]`,
            subj,
            verb,
            obj,
            astSteps: law.computationSteps,
            lawFormula: law.formula,
          };
        }
      }

      if (law.lawId === 'law_solution_ph' && hooks.includes('material_change')) {
        const cls = law.outputs.find((o) => o.capability === 'ph_class');
        const poh = law.outputs.find((o) => o.capability === 'poh');
        if (cls && poh) {
          usedClosings.add(lawKey);
          usedClosings.add(connector);
          return {
            text: `${connector} ${profile.concept.label.toLowerCase()} classifies as ${String(cls.value)} (pOH ${poh.value}).`,
            hookTag: primaryHook,
            modality: 'fact',
            targetDomain: 'chemistry',
            ruleLabel: `Layer 3 Hook [${primaryHook}] → law_solution_ph`,
            semanticPath: `[${entry.word}:${getWordDomain(entry)}] --(hook:${primaryHook})--> [chemistry:${law.lawId}]`,
            subj,
            verb,
            obj,
            astSteps: law.computationSteps,
            lawFormula: law.formula,
          };
        }
      }

      if (law.lawId === 'law_ohms_law' && (hooks.includes('energy_transfer') || hooks.includes('information'))) {
        const curr = law.outputs.find((o) => o.capability === 'current_a');
        const pow = law.outputs.find((o) => o.capability === 'power_w');
        if (curr && pow) {
          usedClosings.add(lawKey);
          usedClosings.add(connector);
          return {
            text: `${connector} ${profile.concept.label.toLowerCase()} draws ${curr.value} A and dissipates ${pow.value} W.`,
            hookTag: primaryHook,
            modality: 'fact',
            targetDomain: 'artifact',
            ruleLabel: `Layer 3 Hook [${primaryHook}] → law_ohms_law`,
            semanticPath: `[${entry.word}:${getWordDomain(entry)}] --(hook:${primaryHook})--> [artifact:${law.lawId}]`,
            subj,
            verb,
            obj,
            astSteps: law.computationSteps,
            lawFormula: law.formula,
          };
        }
      }
    }
  }

  // 2. Try a genuine cross-stem valid contract link anchored on `obj` first, then `subj`.
  // Avoid repeating the same generic perception verb (`observes`) with unrelated third-domain nouns.
  const GENERIC_PERCEPTION_VERBS = new Set(['observes', 'perceives', 'examines', 'remembers', 'recalls']);
  type CrossCand = {
    s: WordEntry;
    v: WordEntry;
    o: WordEntry;
    prep?: string;
    domain: LogicDomain;
    score: number;
  };
  const crossCandidates: CrossCand[] = [];

  const pushIfValid = (s: WordEntry, v: WordEntry, o: WordEntry, anchoredOnObj: boolean) => {
    if (s.word === o.word) return;
    if (usedSentenceKeys.has(tripleKey(s, v, o))) return;
    const vDom = getWordDomain(v);
    if (vDom === sourceDomain) return;
    if (!isValidVerbSelection(s, v, o)) return;

    const sDom = getWordDomain(s);
    const oDom = getWordDomain(o);
    const partnerDom = anchoredOnObj ? (s.word === obj.word ? oDom : sDom) : oDom;
    const isGenericVerb = GENERIC_PERCEPTION_VERBS.has(v.word);

    // Block unanchored generic perception jumps like `linguist observes reagent`
    if (!anchoredOnObj && isGenericVerb && partnerDom !== sourceDomain && partnerDom !== vDom) {
      return;
    }

    const verbAlreadyUsed = usedClosings.has(`hookVerb:${v.word}`);
    const prep = checkPilotVerbContract(s, v, o).preposition ?? getVerbPreposition(v.word);
    let score = 0;
    if (anchoredOnObj) score += 4;
    if (!isGenericVerb) score += 3;
    if (!verbAlreadyUsed) score += 4;
    if (partnerDom === sourceDomain || partnerDom === vDom) score += 2;
    crossCandidates.push({ s, v, o, prep, domain: vDom, score });
  };

  // Pass A: anchor directly on `obj` (strongest narrative continuity!)
  for (const v of allVerbs) {
    if (v.word === verb.word) continue;
    for (const o of allNouns) {
      if (o.word === subj.word) continue;
      pushIfValid(obj, v, o, true);
    }
    for (const s of allNouns) {
      if (s.word === subj.word) continue;
      pushIfValid(s, v, obj, true);
    }
  }

  // Pass B: anchor on `subj` (filtered against random third-domain `observes` jumps)
  if (crossCandidates.length < 2) {
    for (const v of allVerbs) {
      if (v.word === verb.word) continue;
      for (const o of allNouns) {
        if (o.word === subj.word || o.word === obj.word) continue;
        pushIfValid(subj, v, o, false);
      }
    }
  }

  // Pass C: allow another branch's verb acting ON `subj` (e.g., `archivist examines planet`)
  if (crossCandidates.length === 0) {
    for (const v of allVerbs) {
      if (GENERIC_PERCEPTION_VERBS.has(v.word) && usedClosings.has(`hookVerb:${v.word}`)) continue;
      for (const s of allNouns) {
        if (s.word === subj.word || s.word === obj.word) continue;
        pushIfValid(s, v, subj, false);
      }
    }
  }

  if (crossCandidates.length > 0) {
    const maxScore = Math.max(...crossCandidates.map((c) => c.score));
    const topTier = crossCandidates.filter((c) => c.score >= maxScore - 1);
    const freshTop = topTier.filter((c) => !usedClosings.has(`hookVerb:${c.v.word}`));
    const chosen = pick(freshTop.length > 0 ? freshTop : topTier, rng);
    const shouldSkipGenericRepeat =
      GENERIC_PERCEPTION_VERBS.has(chosen.v.word) && usedClosings.has(`hookVerb:${chosen.v.word}`);

    if (!shouldSkipGenericRepeat) {
      usedSentenceKeys.add(tripleKey(chosen.s, chosen.v, chosen.o));
      usedClosings.add(connector);
      usedClosings.add(`hookVerb:${chosen.v.word}`);
      const vForm = chosen.v.thirdPerson ?? (chosen.v.word.endsWith('s') ? chosen.v.word : `${chosen.v.word}s`);
      const vp = chosen.prep ? `${vForm} ${chosen.prep}` : vForm;
      const sText = formatNpSimple(chosen.s, chosen.s.word === obj.word || chosen.s.word === subj.word);
      const oText = formatNpSimple(chosen.o, chosen.o.word === obj.word || chosen.o.word === subj.word);
      return {
        text: `${connector} ${sText} ${vp} ${oText}.`,
        hookTag: primaryHook,
        modality: 'fact',
        targetDomain: chosen.domain,
        ruleLabel: `Layer 3 Hook [${primaryHook}] → Cross-Stem (${sourceDomain} → ${chosen.domain})`,
        semanticPath: `[${chosen.s.word}:${getWordDomain(chosen.s)}] --(${vp} via ${primaryHook})--> [${chosen.o.word}:${getWordDomain(chosen.o)}]`,
        subj: chosen.s,
        verb: chosen.v,
        obj: chosen.o,
        prep: chosen.prep,
      };
    }
  }

  // 3. General quantitative hook via deterministic AST math (varied per page, zero entity hardcoding!)
  if (hooks.includes('motion')) {
    const dist = (Math.floor(rng() * 8) + 3) * 20; // 60..200 m
    const time = Math.floor(rng() * 5) + 2; // 2..6 s
    const kin = evaluateKinematicsLaw({ distance_m: dist, time_s: time });
    const kinKey = `kin:${dist}:${time}`;
    if (kin && kin.status === 'derived' && !usedClosings.has(kinKey)) {
      const speed = kin.outputs.find((o) => o.capability === 'speed_m_s');
      if (speed) {
        usedClosings.add(kinKey);
        usedClosings.add(connector);
        return {
          text: `${connector} across ${dist} m in ${time} s, that motion averages ${speed.value} m/s (${dist} / ${time} = ${speed.value}).`,
          hookTag: 'motion',
          modality: 'fact',
          targetDomain: 'mathematics',
          ruleLabel: 'Layer 3 Hook [motion] → AST Kinematics (v = d / t)',
          semanticPath: `[${subj.word}:${sourceDomain}] --(hook:motion)--> [mathematics:v=d/t=${speed.value}m/s]`,
          subj,
          verb,
          obj,
          astSteps: kin.computationSteps,
          lawFormula: kin.formula,
        };
      }
    }
  }

  if (hooks.includes('energy_transfer') || hooks.includes('material_change') || hooks.includes('radiative_light')) {
    const astTemplates = [
      () => {
        const total = (Math.floor(rng() * 7) + 3) * 6;
        const stepsCount = pick([2, 3, 6], rng);
        const expr = `${total} / ${stepsCount}`;
        const res = evaluateMathOrEquation(expr);
        return {
          kind: 'rate',
          expr,
          res,
          text: `${connector} dividing ${total} measured units across ${stepsCount} equal steps yields ${res.result} units per step.`,
          ruleLabel: `Layer 3 Hook [${primaryHook}] → AST Rate (${expr} = ${res.result})`,
        };
      },
      () => {
        const base = Math.floor(rng() * 8) + 4;
        const factor = Math.floor(rng() * 4) + 2;
        const expr = `${base} * ${factor}`;
        const res = evaluateMathOrEquation(expr);
        return {
          kind: 'scale',
          expr,
          res,
          text: `${connector} scaling ${base} units by a factor of ${factor} gives ${res.result} total units (${expr} = ${res.result}).`,
          ruleLabel: `Layer 3 Hook [${primaryHook}] → AST Scale (${expr} = ${res.result})`,
        };
      },
      () => {
        const part = Math.floor(rng() * 3) + 1;
        const whole = part + Math.floor(rng() * 3) + 2;
        const expr = `(${part} / ${whole}) * 100`;
        const res = evaluateMathOrEquation(expr);
        return {
          kind: 'share',
          expr,
          res,
          text: `${connector} a share of ${part} out of ${whole} equals ${res.result}% (${expr}).`,
          ruleLabel: `Layer 3 Hook [${primaryHook}] → AST Proportion (${expr})`,
        };
      },
    ];
    const freshTemplates = astTemplates.filter((_, idx) => !usedClosings.has(`astQty:${idx}`));
    const chosenIdx =
      freshTemplates.length > 0
        ? astTemplates.indexOf(pick(freshTemplates, rng))
        : Math.floor(rng() * astTemplates.length);
    const built = astTemplates[chosenIdx]();
    if (built.res.verified) {
      usedClosings.add(`astQty:${chosenIdx}`);
      usedClosings.add(connector);
      return {
        text: built.text,
        hookTag: primaryHook,
        modality: 'fact',
        targetDomain: 'mathematics',
        ruleLabel: built.ruleLabel,
        semanticPath: `[${subj.word}:${sourceDomain}] --(hook:${primaryHook})--> [mathematics:${built.expr}=${built.res.result}]`,
        subj,
        verb,
        obj,
        astSteps: built.res.steps,
        lawFormula: `${built.expr} = ${built.res.result}`,
      };
    }
  }

  if (hooks.includes('formal_order') || hooks.includes('information')) {
    const orderTemplates = [
      () => {
        const a = Math.floor(rng() * 4) + 2;
        const x = Math.floor(rng() * 6) + 2;
        const b = Math.floor(rng() * 9) + 1;
        const c = a * x + b;
        const eq = `${a} * x + ${b} = ${c}`;
        const res = evaluateMathOrEquation(eq);
        return {
          kind: 'linear',
          expr: eq,
          res,
          text: `${connector} solving ${eq} isolates x = ${res.result}.`,
          ruleLabel: `Layer 3 Hook [${primaryHook}] → AST Linear Solve (${eq})`,
        };
      },
      () => {
        const rows = Math.floor(rng() * 5) + 2;
        const cols = Math.floor(rng() * 5) + 3;
        const expr = `${rows} * ${cols}`;
        const res = evaluateMathOrEquation(expr);
        return {
          kind: 'matrix_count',
          expr,
          res,
          text: `${connector} a ${rows} by ${cols} grid holds exactly ${res.result} entries (${expr} = ${res.result}).`,
          ruleLabel: `Layer 3 Hook [${primaryHook}] → AST Grid Cardinality (${expr})`,
        };
      },
      () => {
        const a = Math.floor(rng() * 6) + 3;
        const b = Math.floor(rng() * 5) + 2;
        const c = Math.floor(rng() * 4) + 2;
        const expr = `(${a} + ${b}) * ${c}`;
        const res = evaluateMathOrEquation(expr);
        return {
          kind: 'distributive',
          expr,
          res,
          text: `${connector} evaluating ${expr} preserves order of operations at ${res.result}.`,
          ruleLabel: `Layer 3 Hook [${primaryHook}] → AST Order Check (${expr})`,
        };
      },
    ];
    const freshOrder = orderTemplates.filter((_, idx) => !usedClosings.has(`astOrd:${idx}`));
    const chosenIdx =
      freshOrder.length > 0
        ? orderTemplates.indexOf(pick(freshOrder, rng))
        : Math.floor(rng() * orderTemplates.length);
    const built = orderTemplates[chosenIdx]();
    if (built.res.verified) {
      usedClosings.add(`astOrd:${chosenIdx}`);
      usedClosings.add(connector);
      return {
        text: built.text,
        hookTag: primaryHook,
        modality: 'fact',
        targetDomain: 'mathematics',
        ruleLabel: built.ruleLabel,
        semanticPath: `[${subj.word}:${sourceDomain}] --(hook:${primaryHook})--> [mathematics:${built.expr}]`,
        subj,
        verb,
        obj,
        astSteps: built.res.steps,
        lawFormula: `${built.expr} -> ${built.res.result}`,
      };
    }
  }

  // 4. Final fallback: any unused valid relation sharing the same hook across the entire pool
  const sameHookTriples: Array<{ s: WordEntry; v: WordEntry; o: WordEntry; prep?: string; domain: LogicDomain }> = [];
  for (const v of allVerbs) {
    if (!getVerbHooks(v.word).includes(primaryHook)) continue;
    for (const s of allNouns) {
      for (const o of allNouns) {
        if (usedSentenceKeys.has(tripleKey(s, v, o))) continue;
        if (!isValidVerbSelection(s, v, o)) continue;
        const prep = checkPilotVerbContract(s, v, o).preposition ?? getVerbPreposition(v.word);
        sameHookTriples.push({ s, v, o, prep, domain: getWordDomain(v) });
      }
    }
  }

  if (sameHookTriples.length > 0) {
    const chosen = pick(sameHookTriples, rng);
    usedSentenceKeys.add(tripleKey(chosen.s, chosen.v, chosen.o));
    const vForm = chosen.v.thirdPerson ?? (chosen.v.word.endsWith('s') ? chosen.v.word : `${chosen.v.word}s`);
    const vp = chosen.prep ? `${vForm} ${chosen.prep}` : vForm;
    return {
      text: `${connector} ${formatNpSimple(chosen.s, false)} ${vp} ${formatNpSimple(chosen.o, false)}.`,
      hookTag: primaryHook,
      modality: 'fact',
      targetDomain: chosen.domain,
      ruleLabel: `Layer 3 Hook [${primaryHook}] → Linked Stem (${chosen.domain})`,
      semanticPath: `[${chosen.s.word}:${getWordDomain(chosen.s)}] --(${vp} via ${primaryHook})--> [${chosen.o.word}:${getWordDomain(chosen.o)}]`,
      subj: chosen.s,
      verb: chosen.v,
      obj: chosen.o,
      prep: chosen.prep,
    };
  }

  return null;
}
