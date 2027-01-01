import { analyzePythonComplexity, evaluateMathOrEquation } from './astEvaluator';
import { checkClaimAgainstLedger } from './factLedger';
import { CONCEPT_ONTOLOGY, formatLogicLineage, resolveConceptCapabilities } from './logicTree';
import {
  evaluateForceAccelerationLaw,
  evaluateGeometryAreaLaw,
  evaluateKineticEnergyLaw,
  evaluateLogicDeductionLaw,
  evaluateMolarConcentrationLaw,
  evaluateOhmsLaw,
  evaluateSolutionPhLaw,
  evaluateThermalPhaseLaw,
  evaluateWaveSpeedLaw,
  type LogicRuleName,
} from './stemLaws';
import { formatProgramValue, traceProgramExecution } from './programTracer';
import type {
  DerivedLawResult,
  FactConflict,
  FactRecord,
  FactSource,
  LogicDomain,
  ModalityStamp,
  PageFactLedger,
} from './types';

export const MAX_LEDGER_TURNS = 250;
export const PERSISTENT_LEDGER_STORAGE_KEY = 'babellogic_fact_ledger_v1';

export type LedgerEntryKind =
  | 'assertion'
  | 'derived_law'
  | 'ast_check'
  | 'query'
  | 'conflict'
  | 'help';

export interface PersistentLedgerState {
  facts: FactRecord[];
  conflicts: FactConflict[];
  turns: LedgerTurn[];
}

export interface LedgerTurn {
  id: string;
  turnNumber: number;
  timestamp: string;
  input: string;
  kind: LedgerEntryKind;
  modality: ModalityStamp;
  domain: LogicDomain;
  summary: string;
  steps: string[];
  formula?: string;
  factIdsAdded: string[];
  conflictsFound: FactConflict[];
  matchedBy?: string;
}

export function createEmptyPersistentLedger(): PersistentLedgerState {
  return {
    facts: [],
    conflicts: [],
    turns: [],
  };
}

function toPageFactLedger(state: PersistentLedgerState): PageFactLedger {
  const entities = new Set<string>();
  let derivedCount = 0;
  let assertedCount = 0;
  let crossBranchCount = 0;

  for (const f of state.facts) {
    if (f.subject) entities.add(f.subject);
    if (f.object && !f.object.includes('=') && !f.object.startsWith('law_')) {
      entities.add(f.object);
    }
    if (f.source === 'derived_law' || f.source === 'ast_check') derivedCount += 1;
    if (f.source === 'asserted') assertedCount += 1;
    if (f.crossBranchTarget && f.crossBranchTarget !== f.domain) crossBranchCount += 1;
  }

  return {
    facts: state.facts,
    entities: Array.from(entities),
    conflicts: state.conflicts,
    derivedCount,
    assertedCount,
    crossBranchCount,
  };
}

export function summarizePersistentLedger(state: PersistentLedgerState): PageFactLedger {
  return toPageFactLedger(state);
}

function parseValueLiteral(raw: string): string | number | boolean {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'true' || lower === 'yes') return true;
  if (lower === 'false' || lower === 'no') return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

function parseKeyValues(text: string): Record<string, string> {
  const map: Record<string, string> = {};
  const re = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([^\s,;]+)/g;
  let match: RegExpExecArray | null = re.exec(text);
  while (match) {
    map[match[1].toLowerCase()] = match[2];
    match = re.exec(text);
  }
  return map;
}

function numArg(map: Record<string, string>, keys: string[]): number | undefined {
  for (const k of keys) {
    const raw = map[k];
    if (raw !== undefined && /^-?\d+(\.\d+)?$/.test(raw)) {
      return Number(raw);
    }
  }
  return undefined;
}

function boolArg(map: Record<string, string>, keys: string[]): boolean | undefined {
  for (const k of keys) {
    const raw = map[k]?.toLowerCase();
    if (raw === 'true' || raw === '1' || raw === 'yes') return true;
    if (raw === 'false' || raw === '0' || raw === 'no') return false;
  }
  return undefined;
}

function extractModalityPrefix(raw: string): { modality: ModalityStamp; body: string } {
  const m = /^\[(fact|hypothesis|fiction|metaphor|sarcasm|contested)\]\s+(.+)$/i.exec(raw.trim());
  if (m) {
    return {
      modality: m[1].toLowerCase() as ModalityStamp,
      body: m[2].trim(),
    };
  }
  return { modality: 'fact', body: raw.trim() };
}

export function appendLedgerTurn(
  state: PersistentLedgerState,
  turnInput: string,
  opts: {
    kind: LedgerEntryKind;
    modality: ModalityStamp;
    domain: LogicDomain;
    summary: string;
    steps: string[];
    formula?: string;
    matchedBy?: string;
    candidateFacts?: Array<Omit<FactRecord, 'id' | 'lineNumber' | 'paragraphIndex'>>;
    recordOnConflict?: boolean;
  }
): PersistentLedgerState {
  const turnNumber = state.turns.length + 1;
  const baseLedger = toPageFactLedger(state);
  const newFacts: FactRecord[] = [];
  const newConflicts: FactConflict[] = [];
  const factIdsAdded: string[] = [];

  for (const cf of opts.candidateFacts ?? []) {
    const tempFact: Omit<FactRecord, 'id'> = {
      ...cf,
      lineNumber: turnNumber,
      paragraphIndex: 0,
    };
    const found = checkClaimAgainstLedger(
      {
        ...baseLedger,
        facts: [...baseLedger.facts, ...newFacts],
      },
      tempFact
    );

    const factId = `ledger_f_${state.facts.length + newFacts.length + 1}`;
    const stampedConflicts = found.map((c) => ({ ...c, factId }));
    newConflicts.push(...stampedConflicts);

    const blocking = stampedConflicts.length > 0 && !opts.recordOnConflict;
    if (!blocking) {
      newFacts.push({ id: factId, ...tempFact });
      factIdsAdded.push(factId);
    }
  }

  const finalKind: LedgerEntryKind =
    newConflicts.length > 0 && opts.kind === 'assertion' ? 'conflict' : opts.kind;
  const finalModality: ModalityStamp =
    newConflicts.some((c) => c.kind === 'capability_contradiction' || c.kind === 'law_violation') &&
    opts.kind === 'assertion'
      ? 'conflict'
      : opts.modality;

  const turn: LedgerTurn = {
    id: `turn_${turnNumber}_${Date.now()}`,
    turnNumber,
    timestamp: new Date().toISOString(),
    input: turnInput,
    kind: finalKind,
    modality: finalModality,
    domain: opts.domain,
    summary:
      newConflicts.length > 0 && opts.kind === 'assertion'
        ? `${newConflicts[0].message}`
        : opts.summary,
    steps:
      newConflicts.length > 0
        ? [...opts.steps, ...newConflicts.map((c) => `[${c.kind}] ${c.message}`)]
        : opts.steps,
    formula: opts.formula,
    factIdsAdded,
    conflictsFound: newConflicts,
    matchedBy: opts.matchedBy,
  };

  // Explicit bounded history so client storage stays fast and predictable.
  const nextTurns = [...state.turns, turn].slice(-MAX_LEDGER_TURNS);
  const nextFacts = [...state.facts, ...newFacts].slice(-MAX_LEDGER_TURNS * 3);
  const nextConflicts = [...state.conflicts, ...newConflicts].slice(-MAX_LEDGER_TURNS);

  return {
    facts: nextFacts,
    conflicts: nextConflicts,
    turns: nextTurns,
  };
}

function formatLawOutcome(
  state: PersistentLedgerState,
  input: string,
  domain: LogicDomain,
  law: DerivedLawResult | null,
  subject: string
): PersistentLedgerState {
  if (!law) {
    return appendLedgerTurn(state, input, {
      kind: 'help',
      modality: 'hypothesis',
      domain,
      summary: 'Missing required numeric parameters for that law. Type "help" for exact syntax.',
      steps: ['No law executed because required inputs were absent.'],
    });
  }

  if (law.status !== 'derived') {
    return appendLedgerTurn(state, input, {
      kind: 'derived_law',
      modality: 'conflict',
      domain,
      summary: `${law.lawName} exited (${law.status}): ${law.formula}`,
      steps: [...law.computationSteps, law.regimeNote],
      formula: law.formula,
    });
  }

  const candidateFacts = law.outputs.map((out) => ({
    subject: subject.toLowerCase(),
    predicate: out.capability,
    value: out.value,
    domain,
    modality: 'fact' as ModalityStamp,
    source: 'derived_law' as FactSource,
    rawText: `${subject} ${out.capability} = ${String(out.value)} (${law.formula})`,
  }));

  return appendLedgerTurn(state, input, {
    kind: 'derived_law',
    modality: 'fact',
    domain,
    summary: `${law.lawName}: ${law.outputs.map((o) => `${o.capability} = ${String(o.value)}`).join(', ')}`,
    steps: [...law.computationSteps, law.regimeNote],
    formula: law.formula,
    candidateFacts,
    recordOnConflict: true,
  });
}

/**
 * Deterministically parses and executes a structured assertion, law derivation,
 * AST check, or Fact Ledger lookup against the persistent ledger state.
 * Pure, synchronous, zero eval, zero network/LLM calls.
 */
export function executeLedgerCommand(
  state: PersistentLedgerState,
  rawInput: string
): PersistentLedgerState {
  const trimmed = rawInput.trim();
  if (!trimmed) return state;

  const { modality, body } = extractModalityPrefix(trimmed);
  const lower = body.toLowerCase();

  if (lower === 'help' || lower === '?') {
    return appendLedgerTurn(state, trimmed, {
      kind: 'help',
      modality: 'fact',
      domain: 'logic',
      summary: 'Deterministic commands supported (no LLM / no eval):',
      steps: [
        'why <concept> — derive laws for penguin, falcon, ostrich, albatross, whale, ice, steam, olive_oil, lemon_juice, seawater, quartz, iron, ethanol, led_circuit',
        'assert <subject> <predicate> = <value> — store a fact and check contradictions (prefix [metaphor] or [sarcasm] to exempt)',
        'assert <subject> <verb> <object> — e.g. "assert penguin flies across harbor" (triggers law violation)',
        'check <subject> <predicate> = <value> — test consistency without saving',
        'recall <subject> — inspect stored facts for one subject',
        'ohm V=12 R=4 | force F=20 m=4 | ke m=5 v=10 | wave f=100 wl=3.4',
        'phase temp=25 mp=0 bp=100 | ph 3.5 | molarity mol=2 vol=4 | area rect w=6 h=7',
        'logic mp|mt|contra|equiv p=true q=false imp=true',
        'solve 3*x + 5 = 20 | calc (12 * 4) + 5^2 | complexity for i in range(n): for j in range(n): pass',
        'trace total = 0; for i in range(4): total += i; print(total) — safe step-by-step execution trace',
      ],
    });
  }

  // 1. recall <subject>
  const recallMatch = /^recall\s+(.+)$/i.exec(body);
  if (recallMatch) {
    const querySubj = recallMatch[1].trim().toLowerCase();
    const hits = state.facts.filter(
      (f) => f.subject.toLowerCase() === querySubj || f.object?.toLowerCase() === querySubj
    );
    return appendLedgerTurn(state, trimmed, {
      kind: 'query',
      modality: 'fact',
      domain: hits[0]?.domain ?? 'logic',
      summary:
        hits.length > 0
          ? `Found ${hits.length} stored fact${hits.length === 1 ? '' : 's'} for "${querySubj}".`
          : `No stored facts mention "${querySubj}".`,
      steps:
        hits.length > 0
          ? hits.map((h) => `Turn ${h.lineNumber} [${h.modality.toUpperCase()}/${h.source}] ${h.rawText}`)
          : ['Use "assert ..." or "why <concept>" to populate the ledger.'],
    });
  }

  // 2. why / inspect <concept>
  const whyMatch = /^(?:why|inspect)\s+([a-z0-9_ -]+)$/i.exec(body);
  if (whyMatch) {
    const key = whyMatch[1].trim().toLowerCase().replace(/\s+/g, '_');
    const profile = resolveConceptCapabilities(key);
    if (!profile) {
      const known = Object.keys(CONCEPT_ONTOLOGY).join(', ');
      return appendLedgerTurn(state, trimmed, {
        kind: 'query',
        modality: 'hypothesis',
        domain: 'logic',
        summary: `Concept "${key}" is not catalogued in CONCEPT_ONTOLOGY.`,
        steps: [`Catalogued concepts: ${known}`],
      });
    }

    const derived = profile.derivedLaws.filter((l) => l.status === 'derived');
    const capSummaries = Object.entries(profile.capabilities)
      .slice(0, 6)
      .map(([k, v]) => `${k}=${String(v.value)} (${v.derivedByLaw ?? v.source})`);
    const candidateFacts: Array<Omit<FactRecord, 'id' | 'lineNumber' | 'paragraphIndex'>> = [];
    for (const law of derived) {
      for (const out of law.outputs) {
        candidateFacts.push({
          subject: key,
          predicate: out.capability,
          value: out.value,
          domain: profile.concept.stem,
          modality: 'fact',
          source: 'derived_law',
          rawText: `${profile.concept.label}: ${out.capability} = ${String(out.value)} (${law.lawId})`,
        });
      }
    }

    return appendLedgerTurn(state, trimmed, {
      kind: 'derived_law',
      modality: 'fact',
      domain: profile.concept.stem,
      summary: `${profile.concept.label} (${profile.taxonChain.join(' → ')}): ${derived.length} law derivation${derived.length === 1 ? '' : 's'}.`,
      steps: [
        ...derived.map((l) => `${l.lawName}: ${l.formula}`),
        ...(capSummaries.length > 0 ? [`Capabilities: ${capSummaries.join(' | ')}`] : []),
      ],
      formula: derived[0]?.formula,
      candidateFacts,
      recordOnConflict: true,
    });
  }

  // 3. Direct STEM Law commands
  if (/^ohm\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const v = numArg(kv, ['v', 'voltage', 'voltage_v']);
    const r = numArg(kv, ['r', 'resistance', 'resistance_ohm']);
    return formatLawOutcome(
      state,
      trimmed,
      'artifact',
      v !== undefined && r !== undefined ? evaluateOhmsLaw({ voltage_v: v, resistance_ohm: r }) : null,
      `circuit(${v ?? '?'}V,${r ?? '?'}Ω)`
    );
  }
  if (/^force\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const f = numArg(kv, ['f', 'force', 'force_n']);
    const m = numArg(kv, ['m', 'mass', 'mass_kg']);
    return formatLawOutcome(
      state,
      trimmed,
      'physics',
      f !== undefined && m !== undefined ? evaluateForceAccelerationLaw({ force_n: f, mass_kg: m }) : null,
      `body(F=${f ?? '?'},m=${m ?? '?'})`
    );
  }
  if (/^ke\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const m = numArg(kv, ['m', 'mass', 'mass_kg']);
    const v = numArg(kv, ['v', 'vel', 'velocity', 'velocity_m_s']);
    return formatLawOutcome(
      state,
      trimmed,
      'physics',
      m !== undefined && v !== undefined ? evaluateKineticEnergyLaw({ mass_kg: m, velocity_m_s: v }) : null,
      `body(m=${m ?? '?'},v=${v ?? '?'})`
    );
  }
  if (/^wave\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const f = numArg(kv, ['f', 'freq', 'frequency', 'frequency_hz']);
    const wl = numArg(kv, ['wl', 'lambda', 'wavelength', 'wavelength_m']);
    return formatLawOutcome(
      state,
      trimmed,
      'physics',
      f !== undefined && wl !== undefined ? evaluateWaveSpeedLaw({ frequency_hz: f, wavelength_m: wl }) : null,
      `wave(f=${f ?? '?'},wl=${wl ?? '?'})`
    );
  }
  if (/^phase\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const temp = numArg(kv, ['temp', 't', 'temperature', 'temperature_c']);
    const mp = numArg(kv, ['mp', 'melting', 'melting_point_c']);
    const bp = numArg(kv, ['bp', 'boiling', 'boiling_point_c']);
    return formatLawOutcome(
      state,
      trimmed,
      'chemistry',
      temp !== undefined && mp !== undefined && bp !== undefined
        ? evaluateThermalPhaseLaw({ temperature_c: temp, melting_point_c: mp, boiling_point_c: bp })
        : null,
      `sample(t=${temp ?? '?'})`
    );
  }
  if (/^ph\b/i.test(body)) {
    const m = /^ph\s*(?:=|\s)\s*(-?\d+(?:\.\d+)?)$/i.exec(body);
    return formatLawOutcome(
      state,
      trimmed,
      'chemistry',
      m ? evaluateSolutionPhLaw({ ph: Number(m[1]) }) : null,
      `solution(ph=${m?.[1] ?? '?'})`
    );
  }
  if (/^molarity\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const mol = numArg(kv, ['mol', 'n', 'moles']);
    const vol = numArg(kv, ['vol', 'v', 'l', 'volume_l']);
    return formatLawOutcome(
      state,
      trimmed,
      'chemistry',
      mol !== undefined && vol !== undefined ? evaluateMolarConcentrationLaw({ moles: mol, volume_l: vol }) : null,
      `solution(n=${mol ?? '?'},V=${vol ?? '?'})`
    );
  }
  if (/^area\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const w = numArg(kv, ['w', 'width', 'b', 'base']);
    const h = numArg(kv, ['h', 'height']);
    const shape = /\btri/i.test(body) ? 'triangle' : 'rectangle';
    return formatLawOutcome(
      state,
      trimmed,
      'mathematics',
      w !== undefined && h !== undefined ? evaluateGeometryAreaLaw({ shape, width: w, height: h }) : null,
      `planar(${shape},${w ?? '?'}x${h ?? '?'})`
    );
  }
  if (/^logic\b/i.test(body)) {
    const kv = parseKeyValues(body);
    const ruleTok = body.split(/\s+/)[1]?.toLowerCase() ?? 'mp';
    const ruleMap: Record<string, LogicRuleName> = {
      mp: 'modus_ponens',
      modus_ponens: 'modus_ponens',
      mt: 'modus_tollens',
      modus_tollens: 'modus_tollens',
      contra: 'contradiction_check',
      contradiction: 'contradiction_check',
      equiv: 'contrapositive',
      contrapositive: 'contrapositive',
      and: 'conjunction_elim',
    };
    const rule = ruleMap[ruleTok] ?? 'modus_ponens';
    const res = evaluateLogicDeductionLaw({
      rule,
      p: boolArg(kv, ['p']),
      q: boolArg(kv, ['q']),
      implies: boolArg(kv, ['imp', 'implies']),
    });
    return formatLawOutcome(state, trimmed, 'logic', res, `logic(${rule})`);
  }

  // 3b. Safe step-by-step program execution trace (zero eval)
  if (/^trace\s+/i.test(body)) {
    const src = body.replace(/^trace\s+/i, '').trim();
    const trace = traceProgramExecution(src);
    if (!trace.ok) {
      return appendLedgerTurn(state, trimmed, {
        kind: 'ast_check',
        modality: 'conflict',
        domain: 'artifact',
        summary: `Trace error: ${trace.error ?? 'Unable to trace program'}`,
        steps: trace.steps.map((s) => `Step ${s.stepNumber} [L${s.lineNo}] ${s.statement}`),
      });
    }
    const envSummary = Object.entries(trace.finalEnv)
      .map(([k, v]) => `${k}=${formatProgramValue(v)}`)
      .join(', ');
    const outSummary = trace.outputs.length > 0 ? `stdout: ${trace.outputs.join(' | ')}` : 'no print output';
    return appendLedgerTurn(state, trimmed, {
      kind: 'ast_check',
      modality: 'fact',
      domain: 'artifact',
      summary: `Executed ${trace.steps.length} step${trace.steps.length === 1 ? '' : 's'}${trace.truncated ? ' (bounded cap reached)' : ''} — ${outSummary}`,
      formula: envSummary || undefined,
      steps: trace.steps.map((s) => {
        const note =
          s.output !== undefined
            ? ` → print ${s.output}`
            : s.changedVar && s.changedValue !== undefined
            ? ` → ${s.changedVar}=${formatProgramValue(s.changedValue)}`
            : s.branchTaken !== undefined
            ? ` → ${String(s.branchTaken)}`
            : '';
        return `S${String(s.stepNumber).padStart(2, '0')} [L${s.lineNo}] ${s.statement}${note}`;
      }),
      candidateFacts: trace.outputs.map((outVal, idx) => ({
        subject: 'program_trace',
        predicate: `stdout_${idx + 1}`,
        object: src.slice(0, 38).replace(/[;\s]+$/, ''),
        value: /^-?\d+(\.\d+)?$/.test(outVal) ? Number(outVal) : outVal,
        domain: 'artifact',
        modality: 'fact' as ModalityStamp,
        source: 'ast_check' as FactSource,
        rawText: `trace stdout[${idx + 1}] = ${outVal} (${envSummary})`,
      })),
      recordOnConflict: true,
    });
  }

  // 4. Python complexity AST check
  if (/^complexity\b/i.test(body) || /\b(for|while)\b.*:\s*/.test(body)) {
    let code = body.replace(/^complexity\s+/i, '').trim();
    // Single-line text inputs cannot emit real newlines; expand escaped \n and chained loop headers.
    code = code.replace(/\\n/g, '\n');
    if (!code.includes('\n')) {
      const segments = code.split(/:\s+(?=(?:for|while|pass|return|[a-zA-Z_][a-zA-Z0-9_]*\s*[/*+\-]?=))/);
      if (segments.length > 1) {
        code = segments
          .map((seg, idx) => {
            const trimmedSeg = seg.trim();
            const needsColon = idx < segments.length - 1 && !trimmedSeg.endsWith(':');
            return `${'    '.repeat(idx)}${trimmedSeg}${needsColon ? ':' : ''}`;
          })
          .join('\n');
      }
    }
    const res = analyzePythonComplexity(code);
    const snippetLabel = body
      .replace(/^complexity\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 44)
      .replace(/[:\s]+$/, '');
    return appendLedgerTurn(state, trimmed, {
      kind: 'ast_check',
      modality: 'fact',
      domain: 'artifact',
      summary: `Python AST Complexity: ${res.result}`,
      steps: res.steps,
      formula: res.result,
      candidateFacts: [
        {
          subject: 'python_snippet',
          predicate: 'time_complexity',
          object: snippetLabel,
          value: res.result,
          domain: 'artifact',
          modality: 'fact',
          source: 'ast_check',
          rawText: `Complexity(${snippetLabel}) = ${res.result}`,
        },
      ],
      recordOnConflict: true,
    });
  }

  // 5. Math / linear equation AST evaluator
  if (/^(?:solve|calc)\s+/i.test(body) || (/^[0-9xX+\-*/^().\s=]+$/.test(body) && /[+\-*/^=]/.test(body))) {
    const expr = body.replace(/^(?:solve|calc)\s+/i, '').trim();
    const res = evaluateMathOrEquation(expr);
    return appendLedgerTurn(state, trimmed, {
      kind: 'ast_check',
      modality: res.verified ? 'fact' : 'conflict',
      domain: 'mathematics',
      summary: res.verified ? `AST Result: ${res.result}` : `AST Evaluation failed / domain-exit: ${res.result}`,
      steps: res.steps,
      formula: `${expr} → ${res.result}`,
      candidateFacts: res.verified
        ? [
            {
              subject: res.mode,
              predicate: 'evaluates_to',
              object: expr,
              value: res.result,
              domain: 'mathematics',
              modality: 'fact',
              source: 'ast_check',
              rawText: `${expr} → ${res.result}`,
            },
          ]
        : [],
      recordOnConflict: true,
    });
  }

  // 6. check / assert structured claim
  const isCheckOnly = /^check\s+/i.test(body);
  const claimBody = body.replace(/^(?:assert|check)\s+/i, '').trim();
  const eqClaim = /^([a-zA-Z0-9_-]+)\s+([a-zA-Z0-9_.-]+)\s*=\s*(.+)$/.exec(claimBody);
  const svoClaim = !eqClaim
    ? /^([a-zA-Z0-9_-]+)\s+([a-zA-Z_]+(?:\s+(?:across|through|within|beneath|beside))?)\s+([a-zA-Z0-9_-]+)$/.exec(claimBody)
    : null;

  if (eqClaim || svoClaim) {
    const subject = (eqClaim?.[1] ?? svoClaim?.[1] ?? '').toLowerCase();
    const predicate = (eqClaim?.[2] ?? svoClaim?.[2] ?? '').toLowerCase();
    const object = svoClaim ? svoClaim[3].toLowerCase() : undefined;
    const value = eqClaim ? parseValueLiteral(eqClaim[3]) : undefined;
    const source: FactSource =
      modality === 'metaphor' ? 'metaphor' : modality === 'sarcasm' ? 'sarcasm' : 'asserted';

    const conceptDomain = CONCEPT_ONTOLOGY[subject]?.stem ?? 'logic';
    const tempFact: Omit<FactRecord, 'id'> = {
      lineNumber: state.turns.length + 1,
      paragraphIndex: 0,
      subject,
      predicate,
      object,
      value,
      domain: conceptDomain,
      modality,
      source,
      rawText: eqClaim
        ? `${subject} ${predicate} = ${String(value)}`
        : `${subject} ${predicate} ${object}`,
    };

    if (isCheckOnly) {
      const conflicts = checkClaimAgainstLedger(toPageFactLedger(state), tempFact);
      return appendLedgerTurn(state, trimmed, {
        kind: conflicts.length > 0 ? 'conflict' : 'query',
        modality: conflicts.length > 0 ? 'conflict' : modality,
        domain: conceptDomain,
        summary:
          conflicts.length > 0
            ? conflicts[0].message
            : `Consistent with ${state.facts.length} stored fact${state.facts.length === 1 ? '' : 's'} and catalogued laws.`,
        steps:
          conflicts.length > 0
            ? conflicts.map((c) => `[${c.kind}] ${c.message}`)
            : [`Checked "${tempFact.rawText}" under modality [${modality.toUpperCase()}] (not saved).`],
      });
    }

    return appendLedgerTurn(state, trimmed, {
      kind: 'assertion',
      modality,
      domain: conceptDomain,
      summary: `Recorded [${modality.toUpperCase()}] fact: ${tempFact.rawText}`,
      steps: [`Stored in persistent ledger under ${formatLogicLineage(conceptDomain)}.`],
      candidateFacts: [
        {
          subject,
          predicate,
          object,
          value,
          domain: conceptDomain,
          modality,
          source,
          rawText: tempFact.rawText,
        },
      ],
    });
  }

  return appendLedgerTurn(state, trimmed, {
    kind: 'help',
    modality: 'hypothesis',
    domain: 'logic',
    summary: 'Unrecognized structured command. This console is deterministic (no LLM interpretation).',
    steps: [
      'Try "why copper", "assert entity-a can_fly = true", "ohm V=12 R=4", "solve 3*x + 5 = 20", or "help".',
    ],
  });
}

export function exportLedgerAsJsonl(state: PersistentLedgerState): string {
  return state.facts
    .map((f) =>
      JSON.stringify({
        task_type: f.source === 'derived_law' ? 'law_derivation' : f.source === 'ast_check' ? 'ast_derivation' : 'prose',
        subject: f.subject,
        predicate: f.predicate,
        object: f.object,
        value: f.value,
        domain: f.domain,
        modality: f.modality,
        source: f.source,
        raw_text: f.rawText,
      })
    )
    .join('\n');
}

export function loadPersistentLedgerFromStorage(): PersistentLedgerState {
  if (typeof window === 'undefined') return createEmptyPersistentLedger();
  try {
    const raw = window.localStorage.getItem(PERSISTENT_LEDGER_STORAGE_KEY);
    if (!raw) return createEmptyPersistentLedger();
    const parsed = JSON.parse(raw) as Partial<PersistentLedgerState>;
    if (!Array.isArray(parsed.facts) || !Array.isArray(parsed.turns) || !Array.isArray(parsed.conflicts)) {
      return createEmptyPersistentLedger();
    }
    return {
      facts: parsed.facts.slice(-MAX_LEDGER_TURNS * 3),
      conflicts: parsed.conflicts.slice(-MAX_LEDGER_TURNS),
      turns: parsed.turns.slice(-MAX_LEDGER_TURNS),
    };
  } catch {
    return createEmptyPersistentLedger();
  }
}

export function savePersistentLedgerToStorage(state: PersistentLedgerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PERSISTENT_LEDGER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
