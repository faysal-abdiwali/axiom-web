export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'preposition'
  | 'code_token'
  | 'math_token';

export type SemanticClass =
  | 'living'
  | 'motion'
  | 'software'
  | 'abstract'
  | 'artifact'
  | 'nature'
  | 'workplace'
  | 'sports'
  | 'cognition'
  | 'logic';

export type Atmosphere =
  | 'neutral'
  | 'playful_sports'
  | 'workplace_tension'
  | 'technical_debug';

export type RuleFamily =
  | 'literal_grammar'
  | 'metaphor_bridge'
  | 'sarcasm_polarity'
  | 'math_python_ast'
  | 'arabic_roots';

export interface BabelCoordinate {
  hex: string; // Uppercase alphanumeric chamber identifier, e.g. "042A"
  wall: number; // 1..4
  shelf: number; // 1..5
  volume: number; // 1..32
  page: number; // 1..410
}

export type LogicDomain =
  | 'logic'
  | 'mathematics'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'mind'
  | 'society'
  | 'artifact'
  | 'language';

export type LogicDomainFocus = LogicDomain | 'all';

export type ModalityStamp =
  | 'fact'
  | 'hypothesis'
  | 'fiction'
  | 'metaphor'
  | 'contested'
  | 'conflict';

export type EpistemicStatus =
  | 'law'
  | 'settled'
  | 'contested'
  | 'open'
  | 'contextual';

export interface ContestedAlternative {
  id: string;
  label: string;
  claim: string;
  status: EpistemicStatus;
  objection?: string;
  reply?: string;
}

export interface StemBranchItem {
  id: string;
  label: string;
  kind: 'law' | 'concept' | 'facet' | 'branch' | 'multi_parent' | 'frame' | 'execution';
  status?: EpistemicStatus;
  note: string;
  formula?: string;
  dependsOn?: string[];
  children?: StemBranchItem[];
  contestedBranches?: ContestedAlternative[];
}

export interface ConceptFacets {
  habitat?: string[];
  locomotion?: string[];
  diet?: string;
  thermy?: string;
  reproduction?: string;
  covering?: string;
}

export interface ConceptNode {
  id: string;
  label: string;
  stem: LogicDomain;
  isA?: string;
  partOf?: string[];
  dependsOn?: string[];
  status?: EpistemicStatus;
  facets?: ConceptFacets;
  licences?: Record<string, { value: boolean; condition: string }>;
  overrides?: Record<string, { value: boolean; depth: number; reason: string }>;
}

export interface ResolvedCapability {
  value: boolean;
  source: string;
  depth: number;
  overridden?: boolean;
}

export interface ResolvedConceptProfile {
  concept: ConceptNode;
  taxonChain: string[];
  resolvedPartOf: string[];
  capabilities: Record<string, ResolvedCapability>;
  appliedOverrides: Array<{
    capability: string;
    inherited: boolean;
    overriddenTo: boolean;
    depth: number;
    reason: string;
  }>;
  resolvedFacets: ConceptFacets;
}

export interface SemanticFrame {
  id: string;
  verb: string;
  thirdPerson: string;
  pastTense: string;
  stemScope: LogicDomain;
  requiredCapability?: string;
  targetRole: 'agent' | 'patient';
  summary: string;
  enTemplate: string;
  arPattern: string;
  pyTemplate: string;
}

export interface FrameEvaluationResult {
  allowed: boolean;
  modality: ModalityStamp;
  frameId: string;
  conceptId: string;
  verdict: string;
  reason: string;
  inheritanceTrace: string[];
  rendered: {
    en: string;
    ar: string;
    py: string;
  };
}

export type Animacy = 'human' | 'living' | 'instrument' | 'software' | 'nature' | 'concept' | 'place';
export type Countability = 'countable' | 'uncountable';
export type ModifierDomain = 'cognitive' | 'physical' | 'structural' | 'temporal' | 'evaluative' | 'natural';

export interface WordEntry {
  id: string;
  word: string;
  stem: string;
  pos: PartOfSpeech;
  semanticClass: SemanticClass;
  logicDomain?: LogicDomain;
  wordBranch?: string;
  conceptId?: string;
  polarity: number; // -1.0 (dysfunction/failure) to +1.0 (competence/praise)
  animacy?: Animacy;
  countability?: Countability;
  modifierDomain?: ModifierDomain;
  allowedSubjects?: Animacy[];
  allowedObjects?: Animacy[];
  frequency?: number;
  thirdPerson?: string;
  pastTense?: string;
  plural?: string;
  isCustom?: boolean;
}

export interface ArabicDerivedForm {
  pattern: string;
  formName: string;
  arabic: string;
  translit: string;
  meaning: string;
  pos: 'noun' | 'verb' | 'adjective';
}

export interface ArabicRootEntry {
  id: string;
  root: string;
  transliteration: string;
  gloss: string;
  semanticClass: SemanticClass;
  forms: ArabicDerivedForm[];
}

export interface ParseNode {
  label: string;
  value?: string;
  role?: string;
  children?: ParseNode[];
}

export interface TargetArrowAnalysis {
  target: string;
  targetPolarity: number;
  predicate: string;
  predicatePolarity: number;
  axis: 'Competence / Valence';
  divergence: number;
  verdict: 'Deadpan Sarcasm (Polar Inversion)' | 'Earnest Appraisal' | 'Neutral Observation';
}

export interface AstNodeSummary {
  kind: string;
  label: string;
  children?: AstNodeSummary[];
}

export interface AstEvalResult {
  mode: 'arithmetic' | 'linear_equation' | 'python_complexity';
  input: string;
  result: string;
  steps: string[];
  ast?: AstNodeSummary;
  verified: boolean;
}

export interface ReasoningTrace {
  skeleton: string;
  rulesApplied: string[];
  semanticPath: string;
  logicDomain?: LogicDomain;
  logicLineage?: string;
  subjectBranch?: string;
  objectBranch?: string;
  verbPreposition?: string;
  modality?: ModalityStamp;
  frameId?: string;
  inheritanceTrace?: string[];
  metaphorBridge?: string;
  arabicBreakdown?: string;
  atmosphereContext: Atmosphere;
  parseTree: ParseNode;
}

export interface GeneratedEntry {
  id: string;
  lineNumber: number;
  paragraphIndex?: number;
  ruleFamily: RuleFamily;
  modality?: ModalityStamp;
  text: string;
  arabicScript?: string;
  trace: ReasoningTrace;
  targetArrow?: TargetArrowAnalysis;
  astResult?: AstEvalResult;
}

export interface PruningStats {
  totalCartesianSpace: number;
  validConstructivePaths: number;
  prunedEdges: number;
  pruningRatioPercent: number;
}

export interface BabelPage {
  coordinate: BabelCoordinate;
  addressString: string;
  seed: number;
  atmosphere: Atmosphere;
  activeRules: RuleFamily[];
  logicFocus: LogicDomainFocus;
  entries: GeneratedEntry[];
  paragraphs: string[];
  pruningStats: PruningStats;
}

export interface ReverseLookupResult {
  input: string;
  matchedTokens: Array<{
    token: string;
    matchedWord?: WordEntry;
    matchedArabic?: ArabicRootEntry;
    status: 'pool_match' | 'grammar_stopword' | 'math_python_token' | 'unindexed';
  }>;
  detectedRuleFamily: RuleFamily;
  coordinate: BabelCoordinate;
  addressString: string;
  parseTree: ParseNode;
  rulesTraced: string[];
  semanticAnalysis: string;
  targetArrow?: TargetArrowAnalysis;
  astResult?: AstEvalResult;
  invertibleEncoded: boolean;
}

export interface SyntheticSample {
  id: string;
  prompt: string;
  completion: string;
  reasoning_trace: string;
  coordinate_address: string;
  rules_enforced: string[];
  rule_family: RuleFamily;
  logic_domain: LogicDomain;
  logic_lineage: string;
  modality: ModalityStamp;
  atmosphere: Atmosphere;
}

export type CompletionFormat = 'sentence' | 'poem' | 'paragraph' | 'multi_page';

export interface ResolvedAnchorWord {
  entry: WordEntry;
  inPool: boolean;
}

export interface ComposedUnit {
  id: string;
  index: number;
  label: string; // e.g., "Line 01", "Stanza 1 · Line 2", "Sentence 03", "Page 008 · Line 01"
  text: string;
  containsAnchor: boolean;
  ruleFamily: RuleFamily;
  coordinateAddress: string;
  coordinate: BabelCoordinate;
  trace: ReasoningTrace;
  targetArrow?: TargetArrowAnalysis;
}

export interface ComposedPageBlock {
  pageNumber: number;
  coordinate: BabelCoordinate;
  addressString: string;
  seed: number;
  units: ComposedUnit[];
}

export interface WordCompletionResult {
  anchor: ResolvedAnchorWord;
  format: CompletionFormat;
  startCoordinate: BabelCoordinate;
  startAddress: string;
  atmosphere: Atmosphere;
  activeRules: RuleFamily[];
  fullText: string;
  stanzas?: ComposedUnit[][];
  pages?: ComposedPageBlock[];
  units: ComposedUnit[];
  pruningStats: PruningStats;
}
