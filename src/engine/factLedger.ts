import { LOGIC_TREE_ORDER, resolveConceptCapabilities } from './logicTree';
import type {
  BatchDiversityMetrics,
  FactConflict,
  FactRecord,
  FactSource,
  GeneratedEntry,
  LogicDomain,
  ModalityStamp,
  PageFactLedger,
  SyntheticSample,
  SyntheticTaskType,
} from './types';

const SEMANTIC_PATH_RE = /\[([^:\]]+):[^\]]*\]\s*--\(([^)]+)\)(?:-->|->)\s*\[([^:\]]+):([^\]]*)\]/;

function normalizePredicate(raw: string): string {
  return raw
    .replace(/\s+via\s+\w+$/i, '')
    .trim()
    .toLowerCase();
}

function normalizeToken(raw: string): string {
  return raw.trim().toLowerCase();
}

function detectSource(entry: GeneratedEntry, modality: ModalityStamp): FactSource {
  if (entry.ruleFamily === 'metaphor_bridge' || modality === 'metaphor') return 'metaphor';
  if (entry.ruleFamily === 'sarcasm_polarity') return 'sarcasm';
  if (entry.ruleFamily === 'math_python_ast' || entry.astResult) return 'ast_check';
  const rulesText = entry.trace.rulesApplied.join(' ');
  if (/→\s*law_/i.test(rulesText)) return 'derived_law';
  if (/→\s*AST\b/i.test(rulesText)) return 'ast_check';
  return 'asserted';
}

const VERB_TO_CAPABILITY: Record<string, string> = {
  flies: 'can_fly',
  swims: 'can_swim',
  floats: 'floats',
};

/**
 * Checks a single candidate fact against an existing Fact Ledger.
 * Designed to stay fast and reusable both during page construction and
 * as the query/consistency core for any future persistent reasoning ledger.
 */
export function checkClaimAgainstLedger(
  ledger: PageFactLedger,
  candidate: Omit<FactRecord, 'id'>
): FactConflict[] {
  const conflicts: FactConflict[] = [];
  const tempId = `candidate_${ledger.facts.length + 1}`;

  // Non-literal modalities (metaphor / sarcasm) are intentionally exempt from literal contradiction errors.
  if (
    candidate.modality === 'metaphor' ||
    candidate.modality === 'sarcasm' ||
    candidate.source === 'metaphor' ||
    candidate.source === 'sarcasm'
  ) {
    return conflicts;
  }

  const cSubj = normalizeToken(candidate.subject);
  const cPred = normalizePredicate(candidate.predicate);
  const cObj = candidate.object ? normalizeToken(candidate.object) : undefined;

  for (const existing of ledger.facts) {
    if (
      existing.modality === 'metaphor' ||
      existing.modality === 'sarcasm' ||
      existing.source === 'metaphor' ||
      existing.source === 'sarcasm'
    ) continue;
    const eSubj = normalizeToken(existing.subject);
    const ePred = normalizePredicate(existing.predicate);
    const eObj = existing.object ? normalizeToken(existing.object) : undefined;

    if (eSubj !== cSubj) continue;

    // 1. Direct duplicate literal assertion
    if (ePred === cPred && eObj === cObj && candidate.value === existing.value) {
      conflicts.push({
        kind: 'duplicate_claim',
        factId: tempId,
        againstFactId: existing.id,
        message: `Duplicate literal claim: "${cSubj} ${cPred}${cObj ? ` ${cObj}` : ''}" already recorded at line ${existing.lineNumber}.`,
      });
      continue;
    }

    // 2. Boolean/value contradiction on the same capability or predicate
    if (ePred === cPred && candidate.value !== undefined && existing.value !== undefined && candidate.value !== existing.value) {
      conflicts.push({
        kind: 'capability_contradiction',
        factId: tempId,
        againstFactId: existing.id,
        message: `Contradiction for "${cSubj}.${cPred}": ${String(candidate.value)} conflicts with ${String(existing.value)} at line ${existing.lineNumber}.`,
      });
    }
  }

  // 3. First-principles physical law check on catalogued concepts
  const headVerb = cPred.split(/\s+/)[0];
  const requiredCap = VERB_TO_CAPABILITY[headVerb];
  if (requiredCap) {
    const profile = resolveConceptCapabilities(cSubj);
    if (profile) {
      const cap = profile.capabilities[requiredCap];
      if (cap && cap.value === false) {
        conflicts.push({
          kind: 'law_violation',
          factId: tempId,
          message: `Law violation: "${cSubj} ${cPred}" conflicts with derived ${requiredCap}=false (${cap.derivedByLaw ?? 'concept_law'}).`,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Extracts a structured Fact Ledger from a page's generated entries and runs
 * contradiction, duplicate-claim, and law-consistency checks across the whole page.
 */
export function buildFactLedgerFromEntries(entries: GeneratedEntry[]): PageFactLedger {
  const facts: FactRecord[] = [];
  const entitySet = new Set<string>();
  const conflicts: FactConflict[] = [];
  let derivedCount = 0;
  let assertedCount = 0;
  let crossBranchCount = 0;

  for (const entry of entries) {
    const modality: ModalityStamp =
      entry.modality ??
      entry.trace.modality ??
      (entry.ruleFamily === 'metaphor_bridge'
        ? 'metaphor'
        : entry.ruleFamily === 'sarcasm_polarity'
        ? 'sarcasm'
        : 'fact');
    const source = detectSource(entry, modality);
    const domain: LogicDomain = entry.trace.logicDomain ?? 'logic';
    const match = SEMANTIC_PATH_RE.exec(entry.trace.semanticPath);

    let subject = '';
    let predicate = '';
    let object: string | undefined;
    let value: string | number | boolean | undefined;

    if (match) {
      subject = normalizeToken(match[1]);
      predicate = normalizePredicate(match[2]);
      const targetHead = normalizeToken(match[3]);
      const targetPayload = (match[4] ?? '').trim();
      // For Layer 3 hook links to laws or AST formulas, preserve the specific formula/law ID
      // so two different calculations on the same subject are never collapsed into a fake duplicate.
      object =
        predicate.startsWith('hook:') && targetPayload
          ? targetPayload
          : targetHead;
    } else if (entry.astResult) {
      subject = entry.astResult.mode;
      predicate = 'evaluates_to';
      object = entry.astResult.input;
      value = entry.astResult.result;
    } else {
      subject = domain;
      predicate = entry.ruleFamily;
      object = entry.text.length > 48 ? `${entry.text.slice(0, 45).trimEnd()}…` : entry.text;
    }

    const baseRecord: Omit<FactRecord, 'id'> = {
      lineNumber: entry.lineNumber,
      paragraphIndex: entry.paragraphIndex ?? 0,
      subject,
      predicate,
      object,
      value,
      domain,
      modality,
      source,
      crossBranchTarget: entry.trace.hookTargetDomain,
      rawText: entry.text,
    };

    const existingLedger: PageFactLedger = {
      facts,
      entities: Array.from(entitySet),
      conflicts,
      derivedCount,
      assertedCount,
      crossBranchCount,
    };

    const foundConflicts = checkClaimAgainstLedger(existingLedger, baseRecord);
    const factId = `fact_${String(facts.length + 1).padStart(2, '0')}`;
    for (const c of foundConflicts) {
      conflicts.push({ ...c, factId });
    }

    facts.push({ id: factId, ...baseRecord });
    if (subject) entitySet.add(subject);
    if (object && match && !object.includes('=') && !object.startsWith('law_')) {
      entitySet.add(object);
    }

    if (source === 'derived_law' || source === 'ast_check') {
      derivedCount += 1;
    } else if (source === 'asserted') {
      assertedCount += 1;
    }

    if (entry.trace.hookTargetDomain && entry.trace.hookTargetDomain !== domain) {
      crossBranchCount += 1;
    }
  }

  return {
    facts,
    entities: Array.from(entitySet),
    conflicts,
    derivedCount,
    assertedCount,
    crossBranchCount,
  };
}

function extractSkeletonFromTrace(trace: string): string {
  const m = /Skeleton:\s*([^;]+)/i.exec(trace);
  return m ? m[1].trim() : 'unlabeled';
}

function extractTripleKeyFromSample(s: SyntheticSample): string {
  if (s.semantic_triple) return s.semantic_triple;
  const m = SEMANTIC_PATH_RE.exec(s.reasoning_trace);
  if (m) {
    return `${normalizeToken(m[1])}|${normalizePredicate(m[2])}|${normalizeToken(m[3])}`;
  }
  return s.completion.toLowerCase().trim();
}

function inferTaskType(s: SyntheticSample): SyntheticTaskType {
  if (s.task_type) return s.task_type;
  if (s.rule_family === 'math_python_ast') return 'ast_derivation';
  if (s.rule_family === 'metaphor_bridge') return 'metaphor';
  if (s.rule_family === 'sarcasm_polarity') return 'sarcasm';
  if (s.rule_family === 'arabic_roots') return 'arabic_root';
  if (/→\s*law_/i.test(s.reasoning_trace)) return 'law_derivation';
  return 'prose';
}

/**
 * Computes honest, dataset-level diversity and grounding metrics over an
 * exported synthetic JSONL batch (catches repetitive triples hiding behind
 * varied adjectives/connectors and measures derived vs. prose-only share).
 */
export function computeBatchDiversityMetrics(samples: SyntheticSample[]): BatchDiversityMetrics {
  const totalSamples = samples.length;
  const uniqueCompletions = new Set(samples.map((s) => s.completion.trim().toLowerCase())).size;
  const uniqueSkeletons = new Set(samples.map((s) => extractSkeletonFromTrace(s.reasoning_trace))).size;

  const domainCoverage: Record<string, number> = {};
  const tripleCounts = new Map<string, number>();
  let derivedOrVerifiedCount = 0;
  let crossBranchCount = 0;

  const taskTypeCounts: Record<SyntheticTaskType, number> = {
    prose: 0,
    law_derivation: 0,
    counterfactual: 0,
    ast_derivation: 0,
    metaphor: 0,
    sarcasm: 0,
    arabic_root: 0,
  };

  for (const s of samples) {
    domainCoverage[s.logic_domain] = (domainCoverage[s.logic_domain] ?? 0) + 1;
    const tKey = extractTripleKeyFromSample(s);
    tripleCounts.set(tKey, (tripleCounts.get(tKey) ?? 0) + 1);

    const tType = inferTaskType(s);
    taskTypeCounts[tType] += 1;

    if (
      tType === 'law_derivation' ||
      tType === 'counterfactual' ||
      tType === 'ast_derivation' ||
      /→\s*(?:law_|AST\b)/i.test(s.reasoning_trace)
    ) {
      derivedOrVerifiedCount += 1;
    }

    if (/Cross-Stem|hook:[a-z_]+-->/i.test(s.reasoning_trace)) {
      crossBranchCount += 1;
    }
  }

  const uniqueTriples = tripleCounts.size;
  const duplicateTripleCount = Math.max(0, totalSamples - uniqueTriples);
  const pct = (num: number, den: number) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

  return {
    totalSamples,
    uniqueCompletions,
    uniqueSkeletons,
    uniqueDomains: Object.keys(domainCoverage).length,
    totalDomains: LOGIC_TREE_ORDER.length,
    domainCoverage,
    uniqueTriples,
    duplicateTripleCount,
    duplicateTripleRatePercent: pct(duplicateTripleCount, totalSamples),
    derivedOrVerifiedCount,
    derivedRatioPercent: pct(derivedOrVerifiedCount, totalSamples),
    crossBranchCount,
    crossBranchRatePercent: pct(crossBranchCount, totalSamples),
    taskTypeCounts,
  };
}
