import { inferAnimacy, inferCountability, inferModifierDomain } from './lexicon';
import {
  inferLogicDomain,
  isConceptWordLicensedForVerb,
  isLogicStemEdgeValid,
} from './logicTree';
import {
  checkPilotModifierContract,
  checkPilotVerbContract,
  matchesBranchPrefix,
  VERB_FRAME_CONTRACTS,
} from './wordTree';
import type {
  Atmosphere,
  ModifierDomain,
  PartOfSpeech,
  ParseNode,
  RuleFamily,
  SemanticClass,
  TargetArrowAnalysis,
  WordEntry,
} from './types';

export interface MetaphorBridgeRule {
  id: string;
  name: string;
  sourceClass: SemanticClass;
  targetClass: SemanticClass;
  sharedRelation: string;
  example: string;
}

export const METAPHOR_BRIDGES: MetaphorBridgeRule[] = [
  {
    id: 'bridge_software_living',
    name: 'Software as Living Organism',
    sourceClass: 'software',
    targetClass: 'living',
    sharedRelation: 'self-regulation, breath, memory, growth',
    example: 'The recursive kernel remembers its quiet origin.',
  },
  {
    id: 'bridge_cognition_nature',
    name: 'Thought as Geological Force',
    sourceClass: 'cognition',
    targetClass: 'nature',
    sharedRelation: 'erosion, flow, stratification, endurance',
    example: 'Patient inquiry carves channels through stubborn doubt.',
  },
  {
    id: 'bridge_workplace_sports',
    name: 'Work Pressure as Athletic Contest',
    sourceClass: 'workplace',
    targetClass: 'sports',
    sharedRelation: 'pacing, stamina, fumbles, scorekeeping',
    example: 'An unscheduled deadline tests the team beside the scoreboard.',
  },
  {
    id: 'bridge_abstract_artifact',
    name: 'Abstract Form as Physical Instrument',
    sourceClass: 'abstract',
    targetClass: 'artifact',
    sharedRelation: 'anchoring, framing, precision, calibration',
    example: 'Clear syntax anchors the brass compass.',
  },
  {
    id: 'bridge_logic_motion',
    name: 'Formal Proof as Kinetic Trajectory',
    sourceClass: 'logic',
    targetClass: 'motion',
    sharedRelation: 'acceleration, convergence, vector alignment',
    example: 'A coherent proof guides the navigator across the horizon.',
  },
];

export const LITERAL_SUBJECT_COMPATIBILITY: Record<SemanticClass, SemanticClass[]> = {
  software: ['software', 'logic', 'cognition'],
  logic: ['logic', 'software', 'cognition'],
  cognition: ['cognition', 'living'],
  living: ['living', 'nature', 'cognition', 'sports'],
  motion: ['living', 'motion', 'nature', 'sports'],
  nature: ['nature', 'living'],
  artifact: ['artifact', 'cognition', 'software'],
  abstract: ['abstract', 'logic', 'cognition'],
  workplace: ['workplace', 'cognition'],
  sports: ['sports', 'living'],
};

export const VERB_OBJECT_COMPATIBILITY: Record<SemanticClass, SemanticClass[]> = {
  software: ['software', 'logic', 'artifact'],
  logic: ['logic', 'software', 'abstract'],
  cognition: ['cognition', 'software', 'logic', 'abstract', 'artifact'],
  living: ['living', 'nature', 'artifact'],
  motion: ['nature', 'artifact', 'sports', 'motion'],
  nature: ['nature', 'artifact'],
  artifact: ['artifact', 'software', 'logic'],
  abstract: ['abstract', 'cognition', 'logic'],
  workplace: ['workplace', 'software', 'artifact'],
  sports: ['sports', 'motion'],
};

export const ATMOSPHERE_BIASES: Record<
  Atmosphere,
  {
    label: string;
    description: string;
    preferredClasses: SemanticClass[];
    toneAdjectives: string[];
  }
> = {
  neutral: {
    label: 'Neutral Archival',
    description: 'Balanced lexical distribution across logic, cognition, artifact, and natural classes.',
    preferredClasses: ['cognition', 'logic', 'artifact', 'nature', 'abstract'],
    toneAdjectives: ['deterministic', 'quiet', 'ancient', 'methodical'],
  },
  playful_sports: {
    label: 'Playful Sports',
    description: 'Favors athletic pacing, competition, scoreboards, and spirited exaggeration.',
    preferredClasses: ['sports', 'motion', 'living'],
    toneAdjectives: ['heroic', 'steady', 'brilliant', 'observant'],
  },
  workplace_tension: {
    label: 'Workplace Tension',
    description: 'Prioritizes deadlines, outages, meetings, and deadpan polar-inversion sarcasm.',
    preferredClasses: ['workplace', 'software', 'abstract'],
    toneAdjectives: ['unscheduled', 'inspirational', 'flawless', 'predictably'],
  },
  technical_debug: {
    label: 'Technical Debug',
    description: 'Biases toward compilers, parsers, invariants, regressions, and AST verification.',
    preferredClasses: ['software', 'logic', 'cognition'],
    toneAdjectives: ['deterministic', 'recursive', 'verifiable', 'syntactic'],
  },
};

export function areClassesLiterallyCompatible(
  subjectClass: SemanticClass,
  verbClass: SemanticClass,
  objectClass: SemanticClass
): boolean {
  const subjOk =
    subjectClass === verbClass ||
    (LITERAL_SUBJECT_COMPATIBILITY[verbClass]?.includes(subjectClass) ?? false);
  const objOk =
    objectClass === verbClass ||
    (VERB_OBJECT_COMPATIBILITY[verbClass]?.includes(objectClass) ?? false);
  return subjOk && objOk;
}

export function isValidVerbSelection(
  subj: WordEntry,
  verb: WordEntry,
  obj: WordEntry,
  allowCrossStem = false
): boolean {
  if (subj.word === obj.word || subj.stem === obj.stem) return false;
  const isAllowedCognate = subj.word === 'catalyst' && verb.word === 'catalyzes';
  if ((!isAllowedCognate && subj.stem === verb.stem) || obj.stem === verb.stem) return false;

  const subjAnimacy = subj.animacy ?? inferAnimacy(subj.word, subj.semanticClass);
  const objAnimacy = obj.animacy ?? inferAnimacy(obj.word, obj.semanticClass);

  // Enforce Declarative Word Sub-Tree Frame Contracts across all 9 stems
  const pilotVerbCheck = checkPilotVerbContract(subj, verb, obj);
  if (pilotVerbCheck.handled && !pilotVerbCheck.ok) {
    return false;
  }

  // Enforce Compact Logic Stem separation & causal grounding (explicit frame contracts authorize curated cross-stem links)
  const subjDomain = subj.logicDomain ?? inferLogicDomain(subj.word, subj.semanticClass);
  const verbDomain = verb.logicDomain ?? inferLogicDomain(verb.word, verb.semanticClass);
  const objDomain = obj.logicDomain ?? inferLogicDomain(obj.word, obj.semanticClass);
  if (!(pilotVerbCheck.handled && pilotVerbCheck.ok) && !isLogicStemEdgeValid(subjDomain, verbDomain, objDomain, allowCrossStem)) {
    return false;
  }

  // Enforce Defeasible Inheritance & Semantic Frame capability licensing (e.g. penguin cannot fly)
  const capCheck = isConceptWordLicensedForVerb(subj, verb, allowCrossStem);
  if (!capCheck.allowed) {
    return false;
  }

  // Keep negative dysfunction/event nouns (outage, delay, fumble, collapse, contradiction) out of literal positive relations
  if (
    !(pilotVerbCheck.handled && pilotVerbCheck.ok) &&
    obj.polarity <= -0.3 &&
    verb.semanticClass !== 'software' &&
    verb.semanticClass !== 'workplace'
  ) {
    return false;
  }
  // Keep specialized sports/workplace nouns inside compatible domains
  if (
    (obj.semanticClass === 'sports' || obj.semanticClass === 'workplace') &&
    verb.semanticClass !== obj.semanticClass &&
    subj.semanticClass !== obj.semanticClass
  ) {
    return false;
  }
  if (subj.semanticClass === 'sports' && verb.semanticClass !== 'sports' && verb.semanticClass !== 'living') {
    return false;
  }
  if ((subj.word === 'seed' || subj.word === 'root') && (verb.word === 'observes' || verb.word === 'breathes')) {
    return false;
  }
  if (verb.word === 'maps' && (subj.word === 'manuscript' || subj.word === 'ledger' || subj.word === 'chronicle')) {
    return false;
  }
  if (verb.word === 'maps' && obj.word === 'monsoon') {
    return false;
  }
  if (verb.word === 'breathes' && obj.word !== 'silence') {
    return false;
  }
  if (verb.word === 'illuminates' && subj.word !== 'lantern' && subj.word !== 'star' && subj.word !== 'prism') {
    return false;
  }
  if (verb.word === 'guides' && (subj.word === 'spreadsheet' || subj.word === 'scoreboard')) {
    return false;
  }
  if (subj.word === 'contradiction' && verb.word === 'grounds') {
    return false;
  }

  if (verb.word === 'governs' && !['council', 'institution', 'scholar', 'linguist'].includes(subj.word)) {
    return false;
  }

  if (!(pilotVerbCheck.handled && pilotVerbCheck.ok)) {
    if (verb.allowedSubjects && verb.allowedSubjects.length > 0) {
      if (!verb.allowedSubjects.includes(subjAnimacy)) return false;
    }
    if (verb.allowedObjects && verb.allowedObjects.length > 0) {
      if (!verb.allowedObjects.includes(objAnimacy)) return false;
    }
  }

  return true;
}

const DOMAIN_ANIMACY_COMPATIBILITY: Record<ModifierDomain, string[]> = {
  structural: ['software', 'concept'],
  cognitive: ['human', 'concept', 'place'],
  physical: ['instrument', 'place', 'nature'],
  temporal: ['instrument', 'place', 'nature'],
  natural: ['nature', 'living'],
  evaluative: ['human', 'concept', 'software'],
};

const PHYSICS_STRICT_MODIFIERS = new Set(['kinetic', 'gravitational', 'radiant', 'harmonic', 'glacial']);
const MATH_STRICT_MODIFIERS = new Set(['linear', 'continuous', 'geometric']);
const LOGIC_STRICT_MODIFIERS = new Set(['deductive', 'consistent', 'axiomatic']);
const ARTIFACT_STRICT_MODIFIERS = new Set(['recursive', 'deterministic']);
const LANGUAGE_STRICT_MODIFIERS = new Set(['syntactic']);
const MIND_STRICT_MODIFIERS = new Set(['cognitive', 'perceptual', 'reflective', 'attentive']);
const SOCIETY_STRICT_MODIFIERS = new Set(['civic', 'collective', 'historical']);

export function isValidModifierCollocation(
  adj: WordEntry,
  noun: WordEntry,
  allowEvaluativeSarcasm = false
): boolean {
  // Strictly prohibit self-redundant pairs like "silent silence" or "broken break"
  if (adj.stem.toLowerCase() === noun.stem.toLowerCase()) return false;
  if (adj.word.toLowerCase() === noun.word.toLowerCase()) return false;

  const nounAnimacy = noun.animacy ?? inferAnimacy(noun.word, noun.semanticClass);
  const domain = adj.modifierDomain ?? inferModifierDomain(adj.word, adj.semanticClass);

  // Enforce Logical Stem coherence on domain-specific adjectives
  const adjLogic = adj.logicDomain ?? inferLogicDomain(adj.word, adj.semanticClass);
  const nounLogic = noun.logicDomain ?? inferLogicDomain(noun.word, noun.semanticClass);
  if (adjLogic === 'chemistry' && nounLogic !== 'chemistry') return false;
  if (adjLogic === 'biology' && nounLogic !== 'biology') return false;
  if (PHYSICS_STRICT_MODIFIERS.has(adj.word) && nounLogic !== 'physics') return false;
  if (LOGIC_STRICT_MODIFIERS.has(adj.word) && nounLogic !== 'logic' && nounLogic !== 'mathematics') return false;
  if (MATH_STRICT_MODIFIERS.has(adj.word) && nounLogic !== 'mathematics') return false;
  if (
    ARTIFACT_STRICT_MODIFIERS.has(adj.word) &&
    nounLogic !== 'artifact' &&
    noun.word !== 'grammar' &&
    noun.word !== 'syntax' &&
    noun.word !== 'axiom'
  ) {
    return false;
  }
  if (
    LANGUAGE_STRICT_MODIFIERS.has(adj.word) &&
    nounLogic !== 'language' &&
    nounLogic !== 'artifact' &&
    noun.word !== 'grammar'
  ) {
    return false;
  }
  if (MIND_STRICT_MODIFIERS.has(adj.word) && nounLogic !== 'mind' && nounAnimacy !== 'human') return false;
  if (SOCIETY_STRICT_MODIFIERS.has(adj.word) && nounLogic !== 'society') return false;

  // Declarative Word Sub-Tree Modifier Contracts across all 9 stems
  const pilotModCheck = checkPilotModifierContract(adj, noun);
  if (pilotModCheck.handled && !pilotModCheck.ok) {
    return false;
  }

  // Structural modifiers only fit software/logic/math positive concepts
  if (domain === 'structural') {
    if (noun.polarity < 0) return false;
    if (noun.semanticClass !== 'software' && noun.semanticClass !== 'logic' && noun.word !== 'grammar') {
      return false;
    }
  }

  if (adj.word === 'verifiable' && (nounAnimacy === 'human' || nounAnimacy === 'place' || noun.polarity < 0 || nounLogic === 'society')) {
    return false;
  }
  if ((adj.word === 'diligent' || adj.word === 'observant' || adj.word === 'methodical' || adj.word === 'patient') && nounAnimacy !== 'human') {
    return false;
  }
  if (adj.word === 'brass' && nounAnimacy !== 'instrument') return false;
  if (adj.word === 'weathered' && (nounLogic === 'chemistry' || nounLogic === 'biology' || ['photon', 'electron', 'gravity', 'momentum', 'star', 'planet'].includes(noun.word))) return false;
  if (adj.word === 'ancient' && (noun.semanticClass === 'workplace' || noun.semanticClass === 'sports' || nounLogic === 'chemistry' || ['photon', 'electron', 'gravity', 'momentum'].includes(noun.word))) return false;
  if (adj.word === 'glacial' && !['glacier', 'river', 'granite', 'horizon'].includes(noun.word)) return false;
  if (adj.word === 'unscheduled' && noun.semanticClass !== 'workplace' && noun.semanticClass !== 'software') {
    return false;
  }
  if ((adj.word === 'quiet' || adj.word === 'silent') && (nounAnimacy !== 'place' && noun.word !== 'mind' && noun.word !== 'memory' && noun.word !== 'silence' && noun.word !== 'harbor' && noun.word !== 'river')) {
    return false;
  }
  if (adj.word === 'fractured' && (noun.word === 'horizon' || noun.word === 'monsoon' || nounAnimacy === 'place')) {
    return false;
  }
  if (adj.word === 'flawless' && noun.semanticClass !== 'logic' && noun.semanticClass !== 'software') {
    return false;
  }
  if (adj.word === 'brilliant' && nounAnimacy !== 'human' && noun.semanticClass !== 'logic') {
    return false;
  }
  if (adj.word === 'steady' && (nounAnimacy === 'place' || nounLogic === 'biology' || nounLogic === 'chemistry')) return false;
  if (adj.word === 'inspirational' && nounAnimacy !== 'human' && noun.semanticClass !== 'cognition') {
    return false;
  }
  if (adj.word === 'heroic' && nounAnimacy !== 'human' && noun.semanticClass !== 'sports') {
    return false;
  }
  if (!allowEvaluativeSarcasm && adj.polarity >= 0.8 && noun.polarity <= -0.3) {
    return false;
  }
  if (adj.polarity <= -0.5 && noun.polarity >= 0.0) {
    return false;
  }

  const allowed = DOMAIN_ANIMACY_COMPATIBILITY[domain];
  return allowed ? allowed.includes(nounAnimacy) : true;
}

export function chooseIndefiniteArticle(nextWord: string): 'a' | 'an' {
  const w = nextWord.trim().toLowerCase();
  if (/^(uni|use|eu)/.test(w)) return 'a';
  if (/^[aeiou]/.test(w) || /^hour/.test(w)) return 'an';
  return 'a';
}

export function chooseDeterminer(
  noun: WordEntry,
  followingWord: string,
  preferDefinite: boolean,
  rng?: () => number
): string {
  const countability = noun.countability ?? inferCountability(noun.word);
  if (countability === 'uncountable') {
    return 'the';
  }
  if (preferDefinite) {
    return 'the';
  }
  if (rng && rng() > 0.55) {
    return chooseIndefiniteArticle(followingWord);
  }
  return 'the';
}

export function findMetaphorBridge(
  subjectClass: SemanticClass,
  verbClass: SemanticClass,
  objectClass: SemanticClass
): MetaphorBridgeRule | null {
  for (const bridge of METAPHOR_BRIDGES) {
    const classes = [subjectClass, verbClass, objectClass];
    if (classes.includes(bridge.sourceClass) && classes.includes(bridge.targetClass)) {
      return bridge;
    }
  }
  return null;
}

export function evaluateTargetArrowPolarity(
  predicateWord: string,
  predicatePolarity: number,
  targetWord: string,
  targetPolarity: number
): TargetArrowAnalysis {
  const divergence = Number((predicatePolarity - targetPolarity).toFixed(2));
  let verdict: TargetArrowAnalysis['verdict'] = 'Neutral Observation';

  if (predicatePolarity >= 0.5 && targetPolarity <= -0.4 && divergence >= 1.1) {
    verdict = 'Deadpan Sarcasm (Polar Inversion)';
  } else if (predicatePolarity >= 0.4 && targetPolarity >= 0.1) {
    verdict = 'Earnest Appraisal';
  }

  return {
    target: targetWord,
    targetPolarity: Number(targetPolarity.toFixed(2)),
    predicate: predicateWord,
    predicatePolarity: Number(predicatePolarity.toFixed(2)),
    axis: 'Competence / Valence',
    divergence,
    verdict,
  };
}

export function normalizeTokenForLookup(raw: string): string {
  return raw.toLowerCase().replace(/^[^a-z0-9\u0600-\u06ff]+|[^a-z0-9\u0600-\u06ff]+$/gi, '');
}

export function findWordInPool(token: string, pool: WordEntry[]): WordEntry | undefined {
  const norm = normalizeTokenForLookup(token);
  if (!norm) return undefined;

  return pool.find(
    (entry) =>
      entry.word.toLowerCase() === norm ||
      entry.stem.toLowerCase() === norm ||
      entry.thirdPerson?.toLowerCase() === norm ||
      entry.pastTense?.toLowerCase() === norm ||
      entry.plural?.toLowerCase() === norm
  );
}

export const GRAMMAR_STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'every',
  'each',
  'this',
  'that',
  'in',
  'on',
  'of',
  'to',
  'with',
  'by',
  'what',
  'another',
  'is',
  'are',
  'was',
  'were',
  'and',
  'or',
  'as',
  'for',
  'before',
  'within',
  'consequently',
  'meanwhile',
  'thus',
]);

export function buildEnglishParseTree(words: Array<{ text: string; pos: PartOfSpeech | 'det' }>): ParseNode {
  const np1: ParseNode[] = [];
  const vp: ParseNode[] = [];
  let seenVerb = false;

  for (const w of words) {
    if (!seenVerb && w.pos === 'verb') {
      seenVerb = true;
      vp.push({ label: 'V', value: w.text });
    } else if (!seenVerb) {
      np1.push({ label: w.pos.toUpperCase(), value: w.text });
    } else {
      vp.push({ label: w.pos.toUpperCase(), value: w.text });
    }
  }

  return {
    label: 'S',
    children: [
      { label: 'NP (Subject)', children: np1.length > 0 ? np1 : [{ label: 'EMPTY', value: '∅' }] },
      { label: 'VP (Predicate)', children: vp.length > 0 ? vp : [{ label: 'EMPTY', value: '∅' }] },
    ],
  };
}

export function countConstructiveEdges(
  pool: WordEntry[],
  activeRules: RuleFamily[]
): { totalCartesianSpace: number; validConstructivePaths: number; prunedEdges: number; pruningRatioPercent: number } {
  const nouns = pool.filter((w) => w.pos === 'noun');
  const verbs = pool.filter((w) => w.pos === 'verb');
  const adjs = pool.filter((w) => w.pos === 'adjective');

  const nCount = Math.max(1, nouns.length);
  const vCount = Math.max(1, verbs.length);
  const aCount = Math.max(1, adjs.length);

  // Raw Cartesian product for [Adj1 + SubjNoun + Verb + Adj2 + ObjNoun]
  const totalCartesianSpace = aCount * nCount * vCount * aCount * nCount;

  const allowMetaphor = activeRules.includes('metaphor_bridge');
  const allowSarcasm = activeRules.includes('sarcasm_polarity');

  // Precompute adjective compatibility counts once in O(N * A)
  const nounAdjCounts = new Map<string, number>();
  for (const n of nouns) {
    let c = 0;
    for (const a of adjs) {
      if (isValidModifierCollocation(a, n, allowSarcasm)) c++;
    }
    nounAdjCounts.set(n.id, Math.max(1, c));
  }

  // Precompute verb-independent noun metadata once in O(N)
  const nounMeta = nouns.map((n) => ({
    entry: n,
    anim: n.animacy ?? inferAnimacy(n.word, n.semanticClass),
    dom: n.logicDomain ?? inferLogicDomain(n.word, n.semanticClass),
    adjCount: nounAdjCounts.get(n.id) ?? 1,
  }));

  let validPaths = 0;
  for (const verb of verbs) {
    const verbDom = verb.logicDomain ?? inferLogicDomain(verb.word, verb.semanticClass);
    const contract = VERB_FRAME_CONTRACTS[verb.word];

    if (contract) {
      // Exact contracted count: pre-filter clause subjects and objects in O(N)
      const matchedPairs = contract.clauses.length > 1 ? new Set<string>() : null;
      for (const clause of contract.clauses) {
        const subjs = nounMeta.filter(
          (s) =>
            matchesBranchPrefix(s.entry.wordBranch, clause.subjectBranches) &&
            !(clause.excludeSubjectWords?.includes(s.entry.word) ?? false) &&
            isConceptWordLicensedForVerb(s.entry, verb, allowMetaphor).allowed
        );
        if (subjs.length === 0) continue;
        const objs = nounMeta.filter(
          (o) =>
            matchesBranchPrefix(o.entry.wordBranch, clause.objectBranches) &&
            !(clause.excludeObjectWords?.includes(o.entry.word) ?? false)
        );
        if (objs.length === 0) continue;

        if (!matchedPairs) {
          // Single-clause fast path: exact sum minus same-word / same-stem exclusions
          const totalObjAdj = objs.reduce((acc, o) => acc + o.adjCount, 0);
          for (const s of subjs) {
            let blockedObjAdj = 0;
            for (const o of objs) {
              if (s.entry.word === o.entry.word || s.entry.stem === o.entry.stem) {
                blockedObjAdj += o.adjCount;
              }
            }
            validPaths += s.adjCount * (totalObjAdj - blockedObjAdj);
          }
        } else {
          for (const s of subjs) {
            for (const o of objs) {
              if (s.entry.word === o.entry.word || s.entry.stem === o.entry.stem) continue;
              const pk = `${s.entry.id}|${o.entry.id}`;
              if (!matchedPairs.has(pk)) {
                matchedPairs.add(pk);
                validPaths += s.adjCount * o.adjCount;
              }
            }
          }
        }
      }
    } else {
      // Uncontracted verb fast path: bucket object adjective sums by LogicDomain in O(N)
      const metSubj =
        allowMetaphor &&
        METAPHOR_BRIDGES.some(
          (b) => b.targetClass === verb.semanticClass || b.sourceClass === verb.semanticClass
        );
      const objsByDom = new Map<string, typeof nounMeta>();
      const objAdjByDom = new Map<string, number>();
      for (const o of nounMeta) {
        if (verb.allowedObjects && !verb.allowedObjects.includes(o.anim)) continue;
        const list = objsByDom.get(o.dom) ?? [];
        list.push(o);
        objsByDom.set(o.dom, list);
        objAdjByDom.set(o.dom, (objAdjByDom.get(o.dom) ?? 0) + o.adjCount);
      }

      for (const s of nounMeta) {
        const subjFrameOk = !verb.allowedSubjects || verb.allowedSubjects.includes(s.anim);
        const sMet =
          metSubj &&
          METAPHOR_BRIDGES.some(
            (b) =>
              (b.sourceClass === s.entry.semanticClass && b.targetClass === verb.semanticClass) ||
              (b.targetClass === s.entry.semanticClass && b.sourceClass === verb.semanticClass)
          );
        if (!subjFrameOk && !sMet) continue;

        for (const [oDom, objs] of objsByDom.entries()) {
          if (!((subjFrameOk && isLogicStemEdgeValid(s.dom, verbDom, oDom as typeof s.dom, allowMetaphor)) || sMet)) {
            continue;
          }
          let blocked = 0;
          for (const o of objs) {
            if (s.entry.word === o.entry.word || s.entry.stem === o.entry.stem) {
              blocked += o.adjCount;
            }
          }
          validPaths += s.adjCount * ((objAdjByDom.get(oDom) ?? 0) - blocked);
        }
      }
    }
  }

  const validConstructivePaths = Math.min(totalCartesianSpace, Math.max(1, validPaths));
  const prunedEdges = Math.max(0, totalCartesianSpace - validConstructivePaths);
  const rawRatio = totalCartesianSpace > 0 ? (prunedEdges / totalCartesianSpace) * 100 : 0;
  const pruningRatioPercent =
    totalCartesianSpace > 0 && validConstructivePaths > 0
      ? Number(Math.min(99.99, rawRatio).toFixed(rawRatio > 99.9 ? 2 : 1))
      : Number(rawRatio.toFixed(1));

  return {
    totalCartesianSpace,
    validConstructivePaths,
    prunedEdges,
    pruningRatioPercent,
  };
}
