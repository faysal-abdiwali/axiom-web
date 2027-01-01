import { inferLogicDomain, normalizeLogicDomain } from './logicTree';
import { WORD_SUBTREE_META } from './wordTree';
import { LEXICON_EXPANSION_PACK } from './lexiconExpansion';
import type {
  Animacy,
  ArabicRootEntry,
  Countability,
  LogicDomain,
  ModifierDomain,
  PartOfSpeech,
  SemanticClass,
  WordEntry,
} from './types';

function w(
  word: string,
  stem: string,
  pos: PartOfSpeech,
  semanticClass: SemanticClass,
  polarity: number,
  extra?: Partial<WordEntry>
): WordEntry {
  return {
    id: `lex_${word.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${pos}`,
    word,
    stem,
    pos,
    semanticClass,
    logicDomain: extra?.logicDomain ?? inferLogicDomain(word, semanticClass),
    polarity,
    frequency: extra?.frequency ?? 500,
    ...extra,
  };
}

export const STARTER_WORD_POOL: WordEntry[] = [
  // Human Agents (Mind & Society & Artifact)
  w('archivist', 'archivist', 'noun', 'cognition', 0.5, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'archivists' }),
  w('scholar', 'scholar', 'noun', 'cognition', 0.6, { logicDomain: 'mind', wordBranch: 'mind/agent', animacy: 'human', countability: 'countable', plural: 'scholars' }),
  w('cartographer', 'cartograph', 'noun', 'cognition', 0.4, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'cartographers' }),
  w('librarian', 'librarian', 'noun', 'cognition', 0.5, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'librarians' }),
  w('linguist', 'linguist', 'noun', 'cognition', 0.5, { logicDomain: 'language', wordBranch: 'language/agent', animacy: 'human', countability: 'countable', plural: 'linguists' }),
  w('engineer', 'engin', 'noun', 'software', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/agent', animacy: 'human', countability: 'countable', plural: 'engineers' }),
  w('astronomer', 'astronom', 'noun', 'cognition', 0.5, { logicDomain: 'physics', wordBranch: 'physics/observer', animacy: 'human', countability: 'countable', plural: 'astronomers' }),
  w('goalkeeper', 'goalkeep', 'noun', 'sports', 0.4, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'goalkeepers' }),

  // Artifact & Code Systems (depends_on: physics & society)
  w('compiler', 'compil', 'noun', 'software', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/software', conceptId: 'compiler', animacy: 'software', countability: 'countable', plural: 'compilers' }),
  w('kernel', 'kernel', 'noun', 'software', 0.2, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'kernels' }),
  w('parser', 'pars', 'noun', 'software', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'parsers' }),
  w('algorithm', 'algorithm', 'noun', 'logic', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'algorithms' }),
  w('database', 'databas', 'noun', 'software', 0.2, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'databases' }),
  w('pipeline', 'pipelin', 'noun', 'software', 0.2, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'pipelines' }),
  w('schema', 'schema', 'noun', 'logic', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'schemas' }),
  w('machine', 'machin', 'noun', 'artifact', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/hardware', animacy: 'instrument', countability: 'countable', plural: 'machines' }),
  w('tool', 'tool', 'noun', 'artifact', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/hardware', animacy: 'instrument', countability: 'countable', plural: 'tools' }),

  // Concepts, Proofs & Language Faculty
  w('invariant', 'invari', 'noun', 'logic', 0.6, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', animacy: 'concept', countability: 'countable', plural: 'invariants' }),
  w('theorem', 'theorem', 'noun', 'logic', 0.6, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', conceptId: 'theorem', animacy: 'concept', countability: 'countable', plural: 'theorems' }),
  w('axiom', 'axiom', 'noun', 'logic', 0.5, { logicDomain: 'logic', wordBranch: 'logic/foundation', animacy: 'concept', countability: 'countable', plural: 'axioms' }),
  w('symmetry', 'symmetri', 'noun', 'abstract', 0.6, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', animacy: 'concept', countability: 'uncountable', plural: 'symmetries' }),
  w('silence', 'silenc', 'noun', 'abstract', 0.1, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'concept', countability: 'uncountable', plural: 'silences' }),
  w('entropy', 'entropi', 'noun', 'abstract', -0.2, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'concept', countability: 'uncountable', plural: 'entropies' }),
  w('grammar', 'grammar', 'noun', 'abstract', 0.5, { logicDomain: 'language', wordBranch: 'language/system', animacy: 'concept', countability: 'countable', plural: 'grammars' }),
  w('syntax', 'syntax', 'noun', 'logic', 0.4, { logicDomain: 'language', wordBranch: 'language/system', animacy: 'concept', countability: 'uncountable', plural: 'syntaxes' }),
  w('lexicon', 'lexicon', 'noun', 'cognition', 0.5, { logicDomain: 'language', wordBranch: 'language/system', animacy: 'concept', countability: 'countable', plural: 'lexicons' }),
  w('phrase', 'phras', 'noun', 'abstract', 0.4, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'phrases' }),
  w('clause', 'claus', 'noun', 'abstract', 0.4, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'clauses' }),
  w('morpheme', 'morphem', 'noun', 'abstract', 0.4, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'morphemes' }),
  w('predicate', 'predic', 'noun', 'logic', 0.4, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'predicates' }),
  w('phoneme', 'phonem', 'noun', 'abstract', 0.4, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'phonemes' }),
  w('cache', 'cach', 'noun', 'software', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'caches' }),
  w('protocol', 'protocol', 'noun', 'software', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'protocols' }),
  w('scheduler', 'schedul', 'noun', 'software', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'schedulers' }),
  w('router', 'rout', 'noun', 'artifact', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/hardware', animacy: 'instrument', countability: 'countable', plural: 'routers' }),
  w('evidence', 'evid', 'noun', 'cognition', 0.5, { logicDomain: 'mind', wordBranch: 'mind/representation', animacy: 'concept', countability: 'uncountable', plural: 'evidence' }),
  w('outage', 'outag', 'noun', 'software', -0.9, { logicDomain: 'artifact', wordBranch: 'artifact/failure', animacy: 'concept', countability: 'countable', plural: 'outages' }),
  w('regression', 'regress', 'noun', 'software', -0.8, { logicDomain: 'artifact', wordBranch: 'artifact/failure', animacy: 'concept', countability: 'countable', plural: 'regressions' }),
  w('deadlock', 'deadlock', 'noun', 'software', -0.85, { logicDomain: 'artifact', wordBranch: 'artifact/failure', animacy: 'concept', countability: 'countable', plural: 'deadlocks' }),
  w('deadline', 'deadlin', 'noun', 'workplace', -0.4, { logicDomain: 'society', wordBranch: 'society/event', animacy: 'concept', countability: 'countable', plural: 'deadlines' }),
  w('meeting', 'meet', 'noun', 'workplace', -0.3, { logicDomain: 'society', wordBranch: 'society/event', animacy: 'concept', countability: 'countable', plural: 'meetings' }),
  w('sprint', 'sprint', 'noun', 'sports', 0.3, { logicDomain: 'society', wordBranch: 'society/event', animacy: 'concept', countability: 'countable', plural: 'sprints' }),
  w('fumble', 'fumbl', 'noun', 'sports', -0.8, { logicDomain: 'society', wordBranch: 'society/disruption', animacy: 'concept', countability: 'countable', plural: 'fumbles' }),
  w('delay', 'delay', 'noun', 'workplace', -0.75, { logicDomain: 'society', wordBranch: 'society/disruption', animacy: 'concept', countability: 'countable', plural: 'delays' }),
  w('collapse', 'collaps', 'noun', 'workplace', -0.9, { logicDomain: 'society', wordBranch: 'society/disruption', animacy: 'concept', countability: 'countable', plural: 'collapses' }),

  // Instruments & Physical Artifacts
  w('lantern', 'lantern', 'noun', 'artifact', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/instrument', animacy: 'instrument', countability: 'countable', plural: 'lanterns' }),
  w('compass', 'compass', 'noun', 'artifact', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/instrument', animacy: 'instrument', countability: 'countable', plural: 'compasses' }),
  w('astrolabe', 'astrolab', 'noun', 'artifact', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/instrument', animacy: 'instrument', countability: 'countable', plural: 'astrolabes' }),
  w('manuscript', 'manuscript', 'noun', 'artifact', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/record', animacy: 'instrument', countability: 'countable', plural: 'manuscripts' }),
  w('ledger', 'ledger', 'noun', 'artifact', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/record', animacy: 'instrument', countability: 'countable', plural: 'ledgers' }),
  w('chronicle', 'chronicl', 'noun', 'artifact', 0.4, { logicDomain: 'society', wordBranch: 'society/artifact', animacy: 'instrument', countability: 'countable', plural: 'chronicles' }),
  w('spreadsheet', 'spreadsheet', 'noun', 'workplace', -0.1, { logicDomain: 'society', wordBranch: 'society/artifact', animacy: 'instrument', countability: 'countable', plural: 'spreadsheets' }),
  w('scoreboard', 'scoreboard', 'noun', 'sports', 0.1, { logicDomain: 'society', wordBranch: 'society/artifact', animacy: 'instrument', countability: 'countable', plural: 'scoreboards' }),

  // Places & Architecture
  w('archive', 'archiv', 'noun', 'cognition', 0.5, { logicDomain: 'society', wordBranch: 'society/institution', animacy: 'place', countability: 'countable', plural: 'archives' }),
  w('library', 'librari', 'noun', 'cognition', 0.6, { logicDomain: 'society', wordBranch: 'society/institution', animacy: 'place', countability: 'countable', plural: 'libraries' }),
  w('corridor', 'corridor', 'noun', 'artifact', 0.1, { logicDomain: 'artifact', wordBranch: 'artifact/space', animacy: 'place', countability: 'countable', plural: 'corridors' }),
  w('observatory', 'observatori', 'noun', 'cognition', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/space', animacy: 'place', countability: 'countable', plural: 'observatories' }),
  w('chamber', 'chamber', 'noun', 'artifact', 0.1, { logicDomain: 'artifact', wordBranch: 'artifact/space', animacy: 'place', countability: 'countable', plural: 'chambers' }),
  w('harbor', 'harbor', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/landscape/space', animacy: 'place', countability: 'countable', plural: 'harbors' }),

  // Living Organisms & Natural Forces (linked to Compact Concept Ontology)
  w('falcon', 'falcon', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/animal/bird/flighted', conceptId: 'falcon', animacy: 'living', countability: 'countable', plural: 'falcons' }),
  w('bird', 'bird', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/animal/bird/flighted', conceptId: 'bird', animacy: 'living', countability: 'countable', plural: 'birds' }),
  w('penguin', 'penguin', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/animal/bird/flightless', conceptId: 'penguin', animacy: 'living', countability: 'countable', plural: 'penguins' }),
  w('bat', 'bat', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/animal/mammal/flighted', conceptId: 'bat', animacy: 'living', countability: 'countable', plural: 'bats' }),
  w('fish', 'fish', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/animal/aquatic', conceptId: 'fish', animacy: 'living', countability: 'countable', plural: 'fish' }),
  w('reptile', 'reptil', 'noun', 'living', 0.2, { logicDomain: 'biology', wordBranch: 'biology/animal/terrestrial', conceptId: 'reptile', animacy: 'living', countability: 'countable', plural: 'reptiles' }),
  w('seed', 'seed', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/botanical', animacy: 'living', countability: 'countable', plural: 'seeds' }),
  w('root', 'root', 'noun', 'living', 0.3, {
    logicDomain: 'biology',
    wordBranch: 'biology/botanical',
    senseId: 'botanical_root',
    senseLabel: 'Plant Root',
    senseNote: 'Underground vascular organ anchoring plants and absorbing water and nutrients.',
    animacy: 'living',
    countability: 'countable',
    plural: 'roots',
  }),
  w('glacier', 'glacier', 'noun', 'nature', 0.1, { logicDomain: 'physics', wordBranch: 'physics/landscape/force', animacy: 'nature', countability: 'countable', plural: 'glaciers' }),
  w('river', 'river', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/landscape/force', animacy: 'nature', countability: 'countable', plural: 'rivers' }),
  w('granite', 'granit', 'noun', 'nature', 0.1, { logicDomain: 'physics', wordBranch: 'physics/landscape/solid', animacy: 'nature', countability: 'uncountable', plural: 'granite' }),
  w('monsoon', 'monsoon', 'noun', 'nature', -0.2, { logicDomain: 'physics', wordBranch: 'physics/landscape/force', animacy: 'nature', countability: 'countable', plural: 'monsoons' }),
  w('horizon', 'horizon', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/landscape/space', animacy: 'place', countability: 'countable', plural: 'horizons' }),

  // Verbs with strict Thematic Selectional Frames
  w('compiles', 'compil', 'verb', 'software', 0.3, {
    logicDomain: 'artifact',
    thirdPerson: 'compiles',
    pastTense: 'compiled',
    allowedSubjects: ['software', 'human'],
    allowedObjects: ['software'],
  }),
  w('parses', 'pars', 'verb', 'software', 0.4, {
    logicDomain: 'artifact',
    thirdPerson: 'parses',
    pastTense: 'parsed',
    allowedSubjects: ['software', 'human'],
    allowedObjects: ['software', 'concept'],
  }),
  w('indexes', 'index', 'verb', 'software', 0.4, {
    logicDomain: 'artifact',
    thirdPerson: 'indexes',
    pastTense: 'indexed',
    allowedSubjects: ['software', 'human'],
    allowedObjects: ['instrument', 'concept', 'software'],
  }),
  w('prunes', 'prune', 'verb', 'logic', 0.5, {
    logicDomain: 'logic',
    thirdPerson: 'prunes',
    pastTense: 'pruned',
    allowedSubjects: ['software', 'human'],
    allowedObjects: ['concept', 'software'],
  }),
  w('verifies', 'verifi', 'verb', 'logic', 0.7, {
    logicDomain: 'logic',
    thirdPerson: 'verifies',
    pastTense: 'verified',
    allowedSubjects: ['human', 'software', 'concept'],
    allowedObjects: ['concept', 'software'],
  }),
  w('examines', 'examin', 'verb', 'cognition', 0.4, {
    logicDomain: 'mind',
    thirdPerson: 'examines',
    pastTense: 'examined',
    allowedSubjects: ['human'],
    allowedObjects: ['instrument', 'concept', 'nature', 'place'],
  }),
  w('catalogs', 'catalog', 'verb', 'cognition', 0.4, {
    logicDomain: 'society',
    thirdPerson: 'catalogs',
    pastTense: 'cataloged',
    allowedSubjects: ['human', 'software'],
    allowedObjects: ['instrument', 'concept'],
  }),
  w('decodes', 'decod', 'verb', 'cognition', 0.5, {
    logicDomain: 'language',
    thirdPerson: 'decodes',
    pastTense: 'decoded',
    allowedSubjects: ['human', 'software'],
    allowedObjects: ['concept', 'instrument'],
  }),
  w('articulates', 'articul', 'verb', 'cognition', 0.5, {
    logicDomain: 'language',
    thirdPerson: 'articulates',
    pastTense: 'articulated',
    allowedSubjects: ['human', 'concept'],
    allowedObjects: ['concept'],
  }),
  w('maps', 'map', 'verb', 'cognition', 0.4, {
    logicDomain: 'society',
    thirdPerson: 'maps',
    pastTense: 'mapped',
    allowedSubjects: ['human', 'instrument'],
    allowedObjects: ['place', 'nature'],
  }),
  w('records', 'record', 'verb', 'cognition', 0.4, {
    logicDomain: 'society',
    thirdPerson: 'records',
    pastTense: 'recorded',
    allowedSubjects: ['human', 'instrument'],
    allowedObjects: ['concept'],
  }),
  w('illuminates', 'illumin', 'verb', 'artifact', 0.5, {
    logicDomain: 'artifact',
    thirdPerson: 'illuminates',
    pastTense: 'illuminated',
    allowedSubjects: ['instrument', 'concept'],
    allowedObjects: ['place', 'instrument'],
  }),
  w('anchors', 'anchor', 'verb', 'artifact', 0.5, {
    logicDomain: 'artifact',
    thirdPerson: 'anchors',
    pastTense: 'anchored',
    allowedSubjects: ['concept', 'instrument'],
    allowedObjects: ['concept', 'place'],
  }),
  w('guides', 'guid', 'verb', 'cognition', 0.5, {
    logicDomain: 'mind',
    thirdPerson: 'guides',
    pastTense: 'guided',
    allowedSubjects: ['instrument', 'human'],
    allowedObjects: ['human'],
  }),
  w('erodes', 'erod', 'verb', 'nature', -0.2, {
    logicDomain: 'physics',
    thirdPerson: 'erodes',
    pastTense: 'eroded',
    allowedSubjects: ['nature'],
    allowedObjects: ['nature'],
  }),
  w('nourishes', 'nourish', 'verb', 'nature', 0.6, {
    logicDomain: 'biology',
    thirdPerson: 'nourishes',
    pastTense: 'nourished',
    allowedSubjects: ['nature', 'living'],
    allowedObjects: ['living'],
  }),
  w('observes', 'observ', 'verb', 'living', 0.4, {
    logicDomain: 'mind',
    thirdPerson: 'observes',
    pastTense: 'observed',
    allowedSubjects: ['human', 'living'],
    allowedObjects: ['nature', 'place', 'instrument'],
  }),
  w('flies', 'fly', 'verb', 'motion', 0.5, {
    logicDomain: 'biology',
    thirdPerson: 'flies',
    pastTense: 'flew',
    allowedSubjects: ['living'],
    allowedObjects: ['place', 'nature'],
  }),
  w('swims', 'swim', 'verb', 'motion', 0.5, {
    logicDomain: 'biology',
    thirdPerson: 'swims',
    pastTense: 'swam',
    allowedSubjects: ['living'],
    allowedObjects: ['nature', 'place'],
  }),
  w('breathes', 'breath', 'verb', 'living', 0.4, {
    logicDomain: 'biology',
    thirdPerson: 'breathes',
    pastTense: 'breathed',
    allowedSubjects: ['human', 'living'],
    allowedObjects: ['concept'],
  }),
  w('remembers', 'rememb', 'verb', 'living', 0.3, {
    logicDomain: 'mind',
    thirdPerson: 'remembers',
    pastTense: 'remembered',
    allowedSubjects: ['human'],
    allowedObjects: ['concept', 'place', 'instrument'],
  }),
  w('celebrates', 'celebr', 'verb', 'sports', 0.8, {
    logicDomain: 'society',
    thirdPerson: 'celebrates',
    pastTense: 'celebrated',
    allowedSubjects: ['human'],
    allowedObjects: ['concept'],
  }),
  w('applauds', 'applaud', 'verb', 'workplace', 0.85, {
    logicDomain: 'society',
    thirdPerson: 'applauds',
    pastTense: 'applauded',
    allowedSubjects: ['human'],
    allowedObjects: ['human', 'concept'],
  }),
  w('praises', 'prais', 'verb', 'workplace', 0.9, {
    logicDomain: 'society',
    thirdPerson: 'praises',
    pastTense: 'praised',
    allowedSubjects: ['human'],
    allowedObjects: ['human', 'concept'],
  }),
  w('outperforms', 'outperform', 'verb', 'sports', 0.7, {
    logicDomain: 'society',
    thirdPerson: 'outperforms',
    pastTense: 'outperformed',
    allowedSubjects: ['human', 'software'],
    allowedObjects: ['human', 'software'],
  }),

  // Adjectives with explicit Collocation Domains
  w('deterministic', 'determinist', 'adjective', 'logic', 0.6, { logicDomain: 'artifact', modifierDomain: 'structural' }),
  w('recursive', 'recurs', 'adjective', 'software', 0.4, { logicDomain: 'artifact', modifierDomain: 'structural' }),
  w('syntactic', 'syntact', 'adjective', 'logic', 0.5, { logicDomain: 'language', modifierDomain: 'structural' }),
  w('coherent', 'coher', 'adjective', 'logic', 0.7, { logicDomain: 'logic', modifierDomain: 'structural' }),
  w('verifiable', 'verifi', 'adjective', 'logic', 0.7, { logicDomain: 'logic', modifierDomain: 'cognitive' }),
  w('methodical', 'method', 'adjective', 'cognition', 0.6, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  w('diligent', 'dilig', 'adjective', 'cognition', 0.6, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  w('observant', 'observ', 'adjective', 'cognition', 0.5, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  w('patient', 'patient', 'adjective', 'living', 0.5, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  w('quiet', 'quiet', 'adjective', 'abstract', 0.2, { logicDomain: 'society', modifierDomain: 'physical' }),
  w('ancient', 'ancient', 'adjective', 'nature', 0.2, { logicDomain: 'society', modifierDomain: 'temporal' }),
  w('weathered', 'weather', 'adjective', 'nature', 0.0, { logicDomain: 'physics', modifierDomain: 'physical' }),
  w('brass', 'brass', 'adjective', 'artifact', 0.2, { logicDomain: 'artifact', modifierDomain: 'physical' }),
  w('silent', 'silent', 'adjective', 'abstract', 0.1, { logicDomain: 'society', modifierDomain: 'physical' }),
  w('steady', 'steadi', 'adjective', 'motion', 0.5, { logicDomain: 'physics', modifierDomain: 'natural' }),
  w('glacial', 'glacial', 'adjective', 'nature', -0.2, { logicDomain: 'physics', modifierDomain: 'natural' }),
  w('brilliant', 'brilliant', 'adjective', 'cognition', 0.9, { logicDomain: 'mind', modifierDomain: 'evaluative' }),
  w('heroic', 'heroic', 'adjective', 'sports', 0.95, { logicDomain: 'society', modifierDomain: 'evaluative' }),
  w('flawless', 'flawless', 'adjective', 'logic', 0.92, { logicDomain: 'mathematics', modifierDomain: 'evaluative' }),
  w('inspirational', 'inspir', 'adjective', 'workplace', 0.88, { logicDomain: 'society', modifierDomain: 'evaluative' }),
  w('fractured', 'fractur', 'adjective', 'artifact', -0.6, { logicDomain: 'physics', modifierDomain: 'physical' }),
  w('broken', 'broken', 'adjective', 'software', -0.85, { logicDomain: 'artifact', modifierDomain: 'structural' }),
  w('unscheduled', 'unschedul', 'adjective', 'workplace', -0.65, { logicDomain: 'society', modifierDomain: 'temporal' }),

  // Adverbs
  w('cleanly', 'clean', 'adverb', 'logic', 0.6, { logicDomain: 'artifact' }),
  w('methodically', 'method', 'adverb', 'cognition', 0.5, { logicDomain: 'mind' }),
  w('precisely', 'precis', 'adverb', 'logic', 0.6, { logicDomain: 'mathematics' }),
  w('flawlessly', 'flawless', 'adverb', 'logic', 0.95, { logicDomain: 'mathematics' }),
  w('heroically', 'heroic', 'adverb', 'sports', 0.9, { logicDomain: 'society' }),
  w('silently', 'silent', 'adverb', 'abstract', 0.1, { logicDomain: 'physics' }),
  w('steadily', 'steadi', 'adverb', 'motion', 0.5, { logicDomain: 'physics' }),
  w('predictably', 'predict', 'adverb', 'workplace', 0.1, { logicDomain: 'society' }),

  // Spatial / Logical Prepositions
  w('within', 'within', 'preposition', 'logic', 0.0),
  w('across', 'across', 'preposition', 'motion', 0.0),
  w('beneath', 'beneath', 'preposition', 'nature', 0.0),
  w('beside', 'besid', 'preposition', 'artifact', 0.0),
  w('through', 'through', 'preposition', 'motion', 0.0),

  // Pure Logic Stem (Root — laws only)
  w('premise', 'premis', 'noun', 'logic', 0.5, { logicDomain: 'logic', wordBranch: 'logic/foundation', animacy: 'concept', countability: 'countable', plural: 'premises' }),
  w('syllogism', 'syllog', 'noun', 'logic', 0.5, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'syllogisms' }),
  w('inference', 'infer', 'noun', 'logic', 0.5, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'inferences' }),
  w('proposition', 'proposit', 'noun', 'logic', 0.4, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'propositions' }),
  w('tautology', 'tautolog', 'noun', 'logic', 0.3, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'tautologies' }),
  w('contradiction', 'contradict', 'noun', 'logic', -0.7, { logicDomain: 'logic', wordBranch: 'logic/error', animacy: 'concept', countability: 'countable', plural: 'contradictions' }),
  w('hypothesis', 'hypothes', 'noun', 'logic', 0.4, { logicDomain: 'logic', wordBranch: 'logic/foundation', animacy: 'concept', countability: 'countable', plural: 'hypotheses' }),
  w('conjecture', 'conjectur', 'noun', 'logic', 0.3, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'conjectures' }),
  w('fallacy', 'fallaci', 'noun', 'logic', -0.75, { logicDomain: 'logic', wordBranch: 'logic/error', animacy: 'concept', countability: 'countable', plural: 'fallacies' }),
  w('entails', 'entail', 'verb', 'logic', 0.5, { logicDomain: 'logic', thirdPerson: 'entails', pastTense: 'entailed', allowedSubjects: ['concept'], allowedObjects: ['concept'] }),
  w('implies', 'impli', 'verb', 'logic', 0.4, { logicDomain: 'logic', thirdPerson: 'implies', pastTense: 'implied', allowedSubjects: ['concept'], allowedObjects: ['concept'] }),
  w('grounds', 'ground', 'verb', 'logic', 0.5, { logicDomain: 'logic', thirdPerson: 'grounds', pastTense: 'grounded', allowedSubjects: ['concept'], allowedObjects: ['concept'] }),
  w('deductive', 'deduct', 'adjective', 'logic', 0.5, { logicDomain: 'logic', modifierDomain: 'structural' }),
  w('consistent', 'consist', 'adjective', 'logic', 0.6, { logicDomain: 'logic', modifierDomain: 'structural' }),
  w('axiomatic', 'axiom', 'adjective', 'logic', 0.5, { logicDomain: 'logic', modifierDomain: 'structural' }),

  // Mathematics Stem (Built on Logic)
  w('equation', 'equat', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'equations' }),
  w('matrix', 'matrix', 'noun', 'logic', 0.4, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'matrices' }),
  w('manifold', 'manifold', 'noun', 'logic', 0.4, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'manifolds' }),
  w('integral', 'integr', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'integrals' }),
  w('zero', 'zero', 'noun', 'logic', 0.1, { logicDomain: 'mathematics', wordBranch: 'mathematics/boundary', conceptId: 'zero', animacy: 'concept', countability: 'uncountable', plural: 'zeros' }),
  w('lemma', 'lemma', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', animacy: 'concept', countability: 'countable', plural: 'lemmas' }),
  w('corollary', 'corollari', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', animacy: 'concept', countability: 'countable', plural: 'corollaries' }),
  w('vector', 'vector', 'noun', 'logic', 0.4, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'vectors' }),
  w('polynomial', 'polynomi', 'noun', 'logic', 0.4, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'polynomials' }),
  w('derivative', 'deriv', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'derivatives' }),
  w('proves', 'prove', 'verb', 'logic', 0.7, { logicDomain: 'mathematics', thirdPerson: 'proves', pastTense: 'proved', allowedSubjects: ['human', 'concept'], allowedObjects: ['concept'] }),
  w('transforms', 'transform', 'verb', 'logic', 0.4, { logicDomain: 'mathematics', thirdPerson: 'transforms', pastTense: 'transformed', allowedSubjects: ['concept'], allowedObjects: ['concept'] }),
  w('bounds', 'bound', 'verb', 'logic', 0.4, { logicDomain: 'mathematics', thirdPerson: 'bounds', pastTense: 'bounded', allowedSubjects: ['concept'], allowedObjects: ['concept'] }),
  w('linear', 'linear', 'adjective', 'logic', 0.3, { logicDomain: 'mathematics', modifierDomain: 'structural' }),
  w('continuous', 'continu', 'adjective', 'logic', 0.4, { logicDomain: 'mathematics', modifierDomain: 'structural' }),
  w('geometric', 'geometr', 'adjective', 'logic', 0.4, { logicDomain: 'mathematics', modifierDomain: 'structural' }),

  // Physics Stem (Built on Mathematics)
  w('photon', 'photon', 'noun', 'nature', 0.4, { logicDomain: 'physics', wordBranch: 'physics/quantum-field', animacy: 'nature', countability: 'countable', plural: 'photons' }),
  w('gravity', 'gravit', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'uncountable', plural: 'gravity' }),
  w('momentum', 'moment', 'noun', 'nature', 0.4, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'uncountable', plural: 'momentum' }),
  w('electron', 'electron', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/quantum-field', animacy: 'nature', countability: 'countable', plural: 'electrons' }),
  w('pendulum', 'pendulum', 'noun', 'artifact', 0.4, { logicDomain: 'physics', wordBranch: 'physics/optics-instrument', animacy: 'instrument', countability: 'countable', plural: 'pendulums' }),
  w('prism', 'prism', 'noun', 'artifact', 0.4, { logicDomain: 'physics', wordBranch: 'physics/optics-instrument', animacy: 'instrument', countability: 'countable', plural: 'prisms' }),
  w('planet', 'planet', 'noun', 'nature', 0.4, { logicDomain: 'physics', wordBranch: 'physics/celestial/body', animacy: 'nature', countability: 'countable', plural: 'planets' }),
  w('star', 'star', 'noun', 'nature', 0.5, { logicDomain: 'physics', wordBranch: 'physics/celestial/star', animacy: 'nature', countability: 'countable', plural: 'stars' }),
  w('asteroid', 'asteroid', 'noun', 'nature', 0.2, { logicDomain: 'physics', wordBranch: 'physics/celestial/body', animacy: 'nature', countability: 'countable', plural: 'asteroids' }),
  w('comet', 'comet', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/celestial/body', animacy: 'nature', countability: 'countable', plural: 'comets' }),
  w('lens', 'len', 'noun', 'artifact', 0.4, { logicDomain: 'physics', wordBranch: 'physics/optics-instrument', animacy: 'instrument', countability: 'countable', plural: 'lenses' }),
  w('canyon', 'canyon', 'noun', 'nature', 0.2, { logicDomain: 'physics', wordBranch: 'physics/landscape/solid', animacy: 'nature', countability: 'countable', plural: 'canyons' }),
  w('refracts', 'refract', 'verb', 'nature', 0.4, { logicDomain: 'physics', thirdPerson: 'refracts', pastTense: 'refracted', allowedSubjects: ['instrument', 'nature'], allowedObjects: ['nature'] }),
  w('orbits', 'orbit', 'verb', 'nature', 0.4, { logicDomain: 'physics', thirdPerson: 'orbits', pastTense: 'orbited', allowedSubjects: ['nature'], allowedObjects: ['nature'] }),
  w('accelerates', 'acceler', 'verb', 'nature', 0.4, { logicDomain: 'physics', thirdPerson: 'accelerates', pastTense: 'accelerated', allowedSubjects: ['nature'], allowedObjects: ['nature', 'instrument'] }),
  w('radiates', 'radiat', 'verb', 'nature', 0.4, { logicDomain: 'physics', thirdPerson: 'radiates', pastTense: 'radiated', allowedSubjects: ['nature'], allowedObjects: ['nature'] }),
  w('kinetic', 'kinet', 'adjective', 'motion', 0.4, { logicDomain: 'physics', modifierDomain: 'natural' }),
  w('gravitational', 'gravit', 'adjective', 'nature', 0.3, { logicDomain: 'physics', modifierDomain: 'natural' }),
  w('radiant', 'radiant', 'adjective', 'nature', 0.5, { logicDomain: 'physics', modifierDomain: 'natural' }),
  w('harmonic', 'harmon', 'adjective', 'nature', 0.5, { logicDomain: 'physics', modifierDomain: 'natural' }),

  // Chemistry Stem (Built on Physics)
  w('atom', 'atom', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'countable', plural: 'atoms' }),
  w('molecule', 'molecul', 'noun', 'nature', 0.4, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/compound', animacy: 'nature', countability: 'countable', plural: 'molecules' }),
  w('compound', 'compound', 'noun', 'nature', 0.4, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/compound', animacy: 'nature', countability: 'countable', plural: 'compounds' }),
  w('catalyst', 'cataly', 'noun', 'nature', 0.5, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/agent', animacy: 'nature', countability: 'countable', plural: 'catalysts' }),
  w('solvent', 'solvent', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/agent', animacy: 'nature', countability: 'countable', plural: 'solvents' }),
  w('solution', 'solut', 'noun', 'nature', 0.3, {
    logicDomain: 'chemistry',
    wordBranch: 'chemistry/substance/mixture',
    senseId: 'aqueous_solution',
    senseLabel: 'Chemical Solution',
    senseNote: 'Homogeneous fluid mixture of solute dissolved uniformly inside a solvent.',
    animacy: 'nature',
    countability: 'countable',
    plural: 'solutions',
  }),
  w('crystal', 'crystal', 'noun', 'nature', 0.4, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', animacy: 'nature', countability: 'countable', plural: 'crystals' }),
  w('mineral', 'miner', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', animacy: 'nature', countability: 'countable', plural: 'minerals' }),
  w('polymer', 'polymer', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/compound', animacy: 'nature', countability: 'countable', plural: 'polymers' }),
  w('isotope', 'isotop', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'countable', plural: 'isotopes' }),
  w('reagent', 'reagent', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/agent', animacy: 'nature', countability: 'countable', plural: 'reagents' }),
  w('reaction', 'react', 'noun', 'nature', 0.4, { logicDomain: 'chemistry', wordBranch: 'chemistry/process', animacy: 'nature', countability: 'countable', plural: 'reactions' }),
  w('glass', 'glass', 'noun', 'nature', 0.1, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'glass', animacy: 'nature', countability: 'uncountable', plural: 'glass' }),
  w('copper', 'copper', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'copper', animacy: 'nature', countability: 'uncountable', plural: 'copper' }),
  w('alloy', 'alloy', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', animacy: 'nature', countability: 'countable', plural: 'alloys' }),
  w('water', 'water', 'noun', 'nature', 0.4, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', conceptId: 'water', animacy: 'nature', countability: 'uncountable', plural: 'water' }),
  w('ethanol', 'ethanol', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', conceptId: 'ethanol', animacy: 'nature', countability: 'uncountable', plural: 'ethanol' }),
  w('catalyzes', 'cataly', 'verb', 'nature', 0.5, { logicDomain: 'chemistry', thirdPerson: 'catalyzes', pastTense: 'catalyzed', allowedSubjects: ['nature'], allowedObjects: ['nature'] }),
  w('dissolves', 'dissolv', 'verb', 'nature', 0.2, { logicDomain: 'chemistry', thirdPerson: 'dissolves', pastTense: 'dissolved', allowedSubjects: ['nature'], allowedObjects: ['nature'] }),
  w('oxidizes', 'oxid', 'verb', 'nature', 0.1, { logicDomain: 'chemistry', thirdPerson: 'oxidizes', pastTense: 'oxidized', allowedSubjects: ['nature'], allowedObjects: ['nature'] }),
  w('stabilizes', 'stabil', 'verb', 'nature', 0.5, { logicDomain: 'chemistry', thirdPerson: 'stabilizes', pastTense: 'stabilized', allowedSubjects: ['nature'], allowedObjects: ['nature'] }),
  w('molecular', 'molecul', 'adjective', 'nature', 0.3, { logicDomain: 'chemistry', modifierDomain: 'natural' }),
  w('crystalline', 'crystal', 'adjective', 'nature', 0.4, { logicDomain: 'chemistry', modifierDomain: 'natural' }),
  w('reactive', 'react', 'adjective', 'nature', 0.2, { logicDomain: 'chemistry', modifierDomain: 'natural' }),
  w('covalent', 'coval', 'adjective', 'nature', 0.3, { logicDomain: 'chemistry', modifierDomain: 'natural' }),

  // Biology Stem (Built on Chemistry — living cells separated from protein catalysts!)
  w('cell', 'cell', 'noun', 'living', 0.4, {
    logicDomain: 'biology',
    wordBranch: 'biology/cell',
    senseId: 'living_cell',
    senseLabel: 'Biological Cell',
    senseNote: 'Membrane-bound living unit that metabolizes fuel and replicates genetic material.',
    animacy: 'living',
    countability: 'countable',
    plural: 'cells',
  }),
  w('enzyme', 'enzym', 'noun', 'living', 0.5, { logicDomain: 'biology', wordBranch: 'biology/molecular/catalyst', animacy: 'living', countability: 'countable', plural: 'enzymes' }),
  w('genome', 'genom', 'noun', 'living', 0.5, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'countable', plural: 'genomes' }),
  w('protein', 'protein', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'countable', plural: 'proteins' }),
  w('glucose', 'glucos', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/molecular/fuel', animacy: 'living', countability: 'uncountable', plural: 'glucose' }),
  w('neuron', 'neuron', 'noun', 'living', 0.5, { logicDomain: 'biology', wordBranch: 'biology/cell', animacy: 'living', countability: 'countable', plural: 'neurons' }),
  w('organism', 'organis', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/general', conceptId: 'organism', animacy: 'living', countability: 'countable', plural: 'organisms' }),
  w('membrane', 'membran', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'countable', plural: 'membranes' }),
  w('replicates', 'replic', 'verb', 'living', 0.5, { logicDomain: 'biology', thirdPerson: 'replicates', pastTense: 'replicated', allowedSubjects: ['living'], allowedObjects: ['living'] }),
  w('synthesizes', 'synthes', 'verb', 'living', 0.5, { logicDomain: 'biology', thirdPerson: 'synthesizes', pastTense: 'synthesized', allowedSubjects: ['living'], allowedObjects: ['living'] }),
  w('transcribes', 'transcrib', 'verb', 'living', 0.5, { logicDomain: 'biology', thirdPerson: 'transcribes', pastTense: 'transcribed', allowedSubjects: ['living'], allowedObjects: ['living'] }),
  w('metabolizes', 'metabol', 'verb', 'living', 0.4, { logicDomain: 'biology', thirdPerson: 'metabolizes', pastTense: 'metabolized', allowedSubjects: ['living'], allowedObjects: ['living'] }),
  w('cellular', 'cell', 'adjective', 'living', 0.4, { logicDomain: 'biology', modifierDomain: 'natural' }),
  w('genetic', 'genet', 'adjective', 'living', 0.4, { logicDomain: 'biology', modifierDomain: 'natural' }),
  w('organic', 'organ', 'adjective', 'living', 0.4, { logicDomain: 'biology', modifierDomain: 'natural' }),
  w('symbiotic', 'symbio', 'adjective', 'living', 0.6, { logicDomain: 'biology', modifierDomain: 'natural' }),

  // Mind & Cognition Stem (Built on Biology)
  w('mind', 'mind', 'noun', 'cognition', 0.5, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'countable', plural: 'minds' }),
  w('memory', 'memor', 'noun', 'cognition', 0.5, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'countable', plural: 'memories' }),
  w('perception', 'percept', 'noun', 'cognition', 0.4, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'uncountable', plural: 'perceptions' }),
  w('attention', 'attent', 'noun', 'cognition', 0.5, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'uncountable', plural: 'attention' }),
  w('habit', 'habit', 'noun', 'cognition', 0.2, { logicDomain: 'mind', wordBranch: 'mind/representation', animacy: 'concept', countability: 'countable', plural: 'habits' }),
  w('perceives', 'perceiv', 'verb', 'cognition', 0.4, { logicDomain: 'mind', thirdPerson: 'perceives', pastTense: 'perceived', allowedSubjects: ['human', 'concept'], allowedObjects: ['concept', 'nature', 'instrument'] }),
  w('recalls', 'recall', 'verb', 'cognition', 0.4, { logicDomain: 'mind', thirdPerson: 'recalls', pastTense: 'recalled', allowedSubjects: ['human', 'concept'], allowedObjects: ['concept', 'place'] }),
  w('interprets', 'interpret', 'verb', 'cognition', 0.5, { logicDomain: 'mind', thirdPerson: 'interprets', pastTense: 'interpreted', allowedSubjects: ['human', 'concept'], allowedObjects: ['concept', 'instrument'] }),
  w('cognitive', 'cognit', 'adjective', 'cognition', 0.5, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  w('attentive', 'attent', 'adjective', 'cognition', 0.6, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  w('perceptual', 'percept', 'adjective', 'cognition', 0.4, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  w('reflective', 'reflect', 'adjective', 'cognition', 0.5, { logicDomain: 'mind', modifierDomain: 'cognitive' }),

  // Society & Institutions Stem (Built on Mind)
  w('institution', 'institut', 'noun', 'workplace', 0.3, { logicDomain: 'society', wordBranch: 'society/institution', animacy: 'place', countability: 'countable', plural: 'institutions' }),
  w('contract', 'contract', 'noun', 'workplace', 0.3, { logicDomain: 'society', wordBranch: 'society/norm', animacy: 'concept', countability: 'countable', plural: 'contracts' }),
  w('tradition', 'tradit', 'noun', 'abstract', 0.4, { logicDomain: 'society', wordBranch: 'society/norm', animacy: 'concept', countability: 'countable', plural: 'traditions' }),
  w('council', 'council', 'noun', 'workplace', 0.3, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'councils' }),
  w('governs', 'govern', 'verb', 'workplace', 0.4, { logicDomain: 'society', thirdPerson: 'governs', pastTense: 'governed', allowedSubjects: ['human', 'concept', 'place'], allowedObjects: ['concept', 'place'] }),
  w('preserves', 'preserv', 'verb', 'cognition', 0.6, { logicDomain: 'society', thirdPerson: 'preserves', pastTense: 'preserved', allowedSubjects: ['human', 'place', 'concept'], allowedObjects: ['concept', 'instrument', 'place'] }),
  w('transmits', 'transmit', 'verb', 'cognition', 0.5, { logicDomain: 'language', thirdPerson: 'transmits', pastTense: 'transmitted', allowedSubjects: ['human', 'concept', 'instrument'], allowedObjects: ['concept'] }),
  w('civic', 'civic', 'adjective', 'workplace', 0.4, { logicDomain: 'society', modifierDomain: 'cognitive' }),
  w('collective', 'collect', 'adjective', 'workplace', 0.4, { logicDomain: 'society', modifierDomain: 'cognitive' }),
  w('historical', 'histor', 'adjective', 'cognition', 0.4, { logicDomain: 'society', modifierDomain: 'temporal' }),

  // Code & Math Tokens
  w('for', 'for', 'code_token', 'software', 0.0, { logicDomain: 'artifact' }),
  w('while', 'while', 'code_token', 'software', 0.0, { logicDomain: 'artifact' }),
  w('range', 'rang', 'code_token', 'logic', 0.0, { logicDomain: 'artifact' }),
  w('sum', 'sum', 'math_token', 'logic', 0.2, { logicDomain: 'mathematics' }),
  w('solve', 'solv', 'math_token', 'logic', 0.4, { logicDomain: 'mathematics' }),
  ...LEXICON_EXPANSION_PACK,
];

export const STARTER_ARABIC_ROOTS: ArabicRootEntry[] = [
  {
    id: 'root_ktb',
    root: 'ك-ت-ب',
    transliteration: 'k-t-b',
    gloss: 'to write, inscribe, record',
    semanticClass: 'cognition',
    forms: [
      { pattern: 'فَعَلَ', formName: 'Form I Past', arabic: 'كَتَبَ', translit: 'kataba', meaning: 'wrote', pos: 'verb' },
      { pattern: 'يَفْعُلُ', formName: 'Form I Present', arabic: 'يَكْتُبُ', translit: 'yaktubu', meaning: 'writes', pos: 'verb' },
      { pattern: 'فَاعِل', formName: 'Active Participle', arabic: 'كَاتِب', translit: 'kātib', meaning: 'scribe / writer', pos: 'noun' },
      { pattern: 'مَفْعُول', formName: 'Passive Participle', arabic: 'مَكْتُوب', translit: 'maktūb', meaning: 'written record', pos: 'noun' },
      { pattern: 'مَفْعَلَة', formName: 'Noun of Place', arabic: 'مَكْتَبَة', translit: 'maktaba', meaning: 'library', pos: 'noun' },
      { pattern: 'فِعَال', formName: 'Core Noun', arabic: 'كِتَاب', translit: 'kitāb', meaning: 'book / volume', pos: 'noun' },
    ],
  },
  {
    id: 'root_3lm',
    root: 'ع-ل-م',
    transliteration: 'ʕ-l-m',
    gloss: 'to know, discern, teach',
    semanticClass: 'cognition',
    forms: [
      { pattern: 'فَعِلَ', formName: 'Form I Past', arabic: 'عَلِمَ', translit: 'ʕalima', meaning: 'knew', pos: 'verb' },
      { pattern: 'يَفْعَلُ', formName: 'Form I Present', arabic: 'يَعْلَمُ', translit: 'yaʕlamu', meaning: 'knows', pos: 'verb' },
      { pattern: 'فَاعِل', formName: 'Active Participle', arabic: 'عَالِم', translit: 'ʕālim', meaning: 'scholar', pos: 'noun' },
      { pattern: 'مَفْعُول', formName: 'Passive Participle', arabic: 'مَعْلُوم', translit: 'maʕlūm', meaning: 'known theorem', pos: 'adjective' },
      { pattern: 'فِعْل', formName: 'Masdar (Verbal Noun)', arabic: 'عِلْم', translit: 'ʕilm', meaning: 'knowledge / science', pos: 'noun' },
      { pattern: 'فَعِيل', formName: 'Intensive Noun', arabic: 'عَلِيم', translit: 'ʕalīm', meaning: 'all-knowing', pos: 'adjective' },
    ],
  },
  {
    id: 'root_hkm',
    root: 'ح-ك-م',
    transliteration: 'ḥ-k-m',
    gloss: 'to judge, govern by rule, decide',
    semanticClass: 'logic',
    forms: [
      { pattern: 'فَعَلَ', formName: 'Form I Past', arabic: 'حَكَمَ', translit: 'ḥakama', meaning: 'ruled / judged', pos: 'verb' },
      { pattern: 'يَفْعُلُ', formName: 'Form I Present', arabic: 'يَحْكُمُ', translit: 'yaḥkumu', meaning: 'governs', pos: 'verb' },
      { pattern: 'فَاعِل', formName: 'Active Participle', arabic: 'حَاكِم', translit: 'ḥākim', meaning: 'arbiter / ruler', pos: 'noun' },
      { pattern: 'فِعْلَة', formName: 'Core Noun', arabic: 'حِكْمَة', translit: 'ḥikma', meaning: 'wisdom / maxim', pos: 'noun' },
      { pattern: 'مُفْعَل', formName: 'Form IV Passive', arabic: 'مُحْكَم', translit: 'muḥkam', meaning: 'tightly structured', pos: 'adjective' },
    ],
  },
  {
    id: 'root_nzm',
    root: 'ن-ظ-م',
    transliteration: 'n-ẓ-m',
    gloss: 'to order, arrange, compose system',
    semanticClass: 'logic',
    forms: [
      { pattern: 'فَعَلَ', formName: 'Form I Past', arabic: 'نَظَمَ', translit: 'naẓama', meaning: 'arranged', pos: 'verb' },
      { pattern: 'يَفْعِلُ', formName: 'Form I Present', arabic: 'يَنْظِمُ', translit: 'yanẓimu', meaning: 'organizes', pos: 'verb' },
      { pattern: 'فِعَال', formName: 'System Noun', arabic: 'نِظَام', translit: 'niẓām', meaning: 'order / system', pos: 'noun' },
      { pattern: 'مَفْعُول', formName: 'Passive Participle', arabic: 'مَنْظُوم', translit: 'manẓūm', meaning: 'well-ordered', pos: 'adjective' },
    ],
  },
  {
    id: 'root_fhm',
    root: 'ف-ه-م',
    transliteration: 'f-h-m',
    gloss: 'to comprehend, grasp meaning',
    semanticClass: 'cognition',
    forms: [
      { pattern: 'فَعِلَ', formName: 'Form I Past', arabic: 'فَهِمَ', translit: 'fahima', meaning: 'understood', pos: 'verb' },
      { pattern: 'يَفْعَلُ', formName: 'Form I Present', arabic: 'يَفْهَمُ', translit: 'yafhamu', meaning: 'comprehends', pos: 'verb' },
      { pattern: 'مَفْعُول', formName: 'Concept Noun', arabic: 'مَفْهُوم', translit: 'mafhūm', meaning: 'concept / understood', pos: 'noun' },
      { pattern: 'فَعْل', formName: 'Masdar', arabic: 'فَهْم', translit: 'fahm', meaning: 'comprehension', pos: 'noun' },
    ],
  },
  {
    id: 'root_qr2',
    root: 'ق-ر-أ',
    transliteration: 'q-r-ʾ',
    gloss: 'to read, recite, inspect text',
    semanticClass: 'cognition',
    forms: [
      { pattern: 'فَعَلَ', formName: 'Form I Past', arabic: 'قَرَأَ', translit: 'qaraʾa', meaning: 'read', pos: 'verb' },
      { pattern: 'يَفْعَلُ', formName: 'Form I Present', arabic: 'يَقْرَأُ', translit: 'yaqraʾu', meaning: 'reads', pos: 'verb' },
      { pattern: 'فَاعِل', formName: 'Active Participle', arabic: 'قَارِئ', translit: 'qāriʾ', meaning: 'reader', pos: 'noun' },
      { pattern: 'مَفْعُول', formName: 'Passive Participle', arabic: 'مَقْرُوء', translit: 'maqrūʾ', meaning: 'legible / read', pos: 'adjective' },
    ],
  },
];

export function inferPosFromWord(word: string, stem: string): PartOfSpeech {
  const lower = word.toLowerCase();
  if (lower.endsWith('ly') && lower.length > 4) return 'adverb';
  if (
    lower.endsWith('ous') ||
    lower.endsWith('ful') ||
    lower.endsWith('less') ||
    lower.endsWith('ic') ||
    lower.endsWith('ive') ||
    lower.endsWith('able') ||
    lower.endsWith('ible') ||
    lower.endsWith('al')
  ) {
    return 'adjective';
  }
  if (
    lower.endsWith('ing') ||
    lower.endsWith('ed') ||
    lower.endsWith('ize') ||
    lower.endsWith('ise') ||
    lower.endsWith('ate') ||
    lower.endsWith('ify') ||
    (lower.endsWith('s') && stem.length < lower.length && !lower.endsWith('ss') && !lower.endsWith('us') && !lower.endsWith('is'))
  ) {
    return 'verb';
  }
  return 'noun';
}

export function inferSemanticClass(word: string): SemanticClass {
  const l = word.toLowerCase();
  if (/(code|compil|pars|data|bug|kernel|byte|stack|cache|cloud|server|api|script|loop|patch|deploy)/.test(l)) {
    return 'software';
  }
  if (/(math|logic|proof|axiom|theorem|index|sum|ratio|graph|matrix|algebra|prime|synta)/.test(l)) {
    return 'logic';
  }
  if (/(read|write|know|think|mind|learn|study|scholar|archiv|book|page|letter|word|sense|chron)/.test(l)) {
    return 'cognition';
  }
  if (/(run|walk|leap|fly|flow|shift|sprint|turn|spin|climb|fall|rush|drift|swim)/.test(l)) {
    return 'motion';
  }
  if (/(tree|river|wind|stone|rain|sun|moon|mountain|ocean|forest|leaf|root|star|celesti)/.test(l)) {
    return 'nature';
  }
  if (/(bird|penguin|bat|fish|reptil|wolf|human|child|heart|eye|hand|breath|life|grow|bloom|seed|falcon)/.test(l)) {
    return 'living';
  }
  if (/(team|goal|score|match|coach|ball|track|race|game|whistle)/.test(l)) {
    return 'sports';
  }
  if (/(office|desk|task|report|budget|deadline|meeting|memo|boss|client)/.test(l)) {
    return 'workplace';
  }
  if (/(lens|clock|lamp|key|sword|bridge|tower|vessel|tool|mirror|compass|astrolab|chronomet)/.test(l)) {
    return 'artifact';
  }
  return 'abstract';
}

export function inferAnimacy(word: string, semanticClass: SemanticClass): Animacy {
  const l = word.toLowerCase();
  if (/(scholar|writer|author|scribe|scientist|engineer|archivist|linguist|student|teacher|pilot|reader)/.test(l)) {
    return 'human';
  }
  if (semanticClass === 'software') return 'software';
  if (semanticClass === 'artifact') return 'instrument';
  if (semanticClass === 'nature') return 'nature';
  if (semanticClass === 'living') return 'living';
  return 'concept';
}

export function inferCountability(word: string): Countability {
  const l = word.toLowerCase();
  if (/(ness|ity|tion|sion|ment|ance|ence|edge|data|water|air|granite|silence|luminance|entropy|syntax|glass)$/.test(l)) {
    return 'uncountable';
  }
  return 'countable';
}

export function inferModifierDomain(word: string, semanticClass: SemanticClass): ModifierDomain {
  if (semanticClass === 'logic' || semanticClass === 'software') return 'structural';
  if (semanticClass === 'cognition') return 'cognitive';
  if (semanticClass === 'nature') return 'natural';
  if (/(ancient|modern|brief|eternal|daily|annual)/.test(word.toLowerCase())) return 'temporal';
  return 'physical';
}

export function inferPolarity(word: string): number {
  const l = word.toLowerCase();
  if (/(fail|break|broken|crash|error|bug|delay|outage|collapse|fumble|chaos|chaotic|flaw|lost|ruin|miss|worst)/.test(l)) {
    return -0.75;
  }
  if (/(brilliant|hero|flawless|excel|triumph|grace|clean|verify|wisdom|bright|clear|fast|success|good|great|best)/.test(l)) {
    return 0.75;
  }
  return 0.0;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface QuarantinedCsvRow {
  row: number;
  word: string;
  branch?: string;
  reason: string;
}

export interface CsvImportResult {
  imported: WordEntry[];
  skipped: number;
  mappedToBranch: number;
  unmapped: number;
  quarantined: QuarantinedCsvRow[];
  errors: string[];
}

export function parseWordPoolCsv(csvText: string, existingWords: Set<string>): CsvImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return {
      imported: [],
      skipped: 0,
      mappedToBranch: 0,
      unmapped: 0,
      quarantined: [],
      errors: ['CSV input is empty.'],
    };
  }

  const firstCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCols[0] === 'word' ||
    firstCols[0] === 'token' ||
    firstCols.includes('stem') ||
    firstCols.includes('frequency') ||
    firstCols.includes('word_branch') ||
    firstCols.includes('branch');

  const headerMap: Record<string, number> = {};
  if (hasHeader) {
    firstCols.forEach((col, idx) => {
      headerMap[col] = idx;
    });
  }

  const startIdx = hasHeader ? 1 : 0;
  const imported: WordEntry[] = [];
  let skipped = 0;
  let mappedToBranch = 0;
  let unmapped = 0;
  const quarantined: QuarantinedCsvRow[] = [];
  const errors: string[] = [];
  const seen = new Set(existingWords);

  const validPos = new Set<PartOfSpeech>([
    'noun',
    'verb',
    'adjective',
    'adverb',
    'preposition',
    'code_token',
    'math_token',
  ]);
  const validClasses = new Set<SemanticClass>([
    'living',
    'motion',
    'software',
    'abstract',
    'artifact',
    'nature',
    'workplace',
    'sports',
    'cognition',
    'logic',
  ]);

  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 1 || !cols[0]) {
      skipped++;
      continue;
    }

    let rawWord = '';
    let rawStem = '';
    let frequency: number | undefined;
    let rawPos = '';
    let rawClass = '';
    let rawPolarity = '';
    let rawBranch = '';
    let rawSense = '';
    let rawSenseNote = '';

    if (hasHeader) {
      rawWord = cols[headerMap['word'] ?? headerMap['token'] ?? 0] ?? '';
      rawStem = cols[headerMap['stem'] ?? -1] ?? '';
      const freqStr = cols[headerMap['frequency'] ?? headerMap['freq'] ?? -1];
      if (freqStr && !Number.isNaN(Number(freqStr))) {
        frequency = Number(freqStr);
      }
      rawPos = cols[headerMap['pos'] ?? -1] ?? '';
      rawClass = cols[headerMap['semantic_class'] ?? headerMap['class'] ?? -1] ?? '';
      rawPolarity = cols[headerMap['polarity'] ?? -1] ?? '';
      rawBranch = cols[headerMap['word_branch'] ?? headerMap['branch'] ?? -1] ?? '';
      rawSense =
        cols[
          headerMap['sense'] ??
            headerMap['sense_label'] ??
            headerMap['sense_id'] ??
            -1
        ] ?? '';
      rawSenseNote = cols[headerMap['sense_note'] ?? headerMap['note'] ?? -1] ?? '';
    } else {
      rawWord = cols[0] ?? '';
      if (cols.length === 2) {
        if (/^\d+$/.test(cols[1])) {
          frequency = Number(cols[1]);
          rawStem = rawWord.toLowerCase();
        } else {
          rawStem = cols[1];
        }
      } else if (cols.length === 3) {
        if (/^\d+(\.\d+)?$/.test(cols[1])) {
          frequency = Number(cols[1]);
          rawStem = cols[2];
        } else {
          rawStem = cols[1];
          rawPos = cols[2];
        }
      } else {
        rawStem = cols[1];
        rawPos = cols[2] ?? '';
        rawClass = cols[3] ?? '';
        rawPolarity = cols[4] ?? '';
      }
    }

    const cleanWord = rawWord.toLowerCase().replace(/[^a-z'-]/g, '');
    if (!cleanWord || cleanWord.length < 2) {
      skipped++;
      continue;
    }

    const cleanStem = (rawStem || cleanWord).toLowerCase().replace(/[^a-z'-]/g, '') || cleanWord;
    const pos: PartOfSpeech = validPos.has(rawPos.toLowerCase() as PartOfSpeech)
      ? (rawPos.toLowerCase() as PartOfSpeech)
      : inferPosFromWord(cleanWord, cleanStem);

    const cleanBranch = rawBranch.trim().toLowerCase();
    const cleanSenseLabel = rawSense.trim();
    const cleanSenseId = cleanSenseLabel
      ? cleanSenseLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
      : undefined;

    if (cleanBranch) {
      const branchMeta = WORD_SUBTREE_META[cleanBranch];
      if (!branchMeta) {
        quarantined.push({
          row: i + 1,
          word: cleanWord,
          branch: cleanBranch,
          reason: `Unknown word_branch "${cleanBranch}" (not registered in WORD_SUBTREE_META).`,
        });
        continue;
      }
    }

    // Multi-sense rows with a distinct valid branch or sense label coexist cleanly.
    const dedupKey =
      cleanSenseId || cleanBranch
        ? `${cleanWord}:${pos}:${cleanSenseId || cleanBranch}`
        : `${cleanWord}:${pos}`;
    if (seen.has(dedupKey)) {
      skipped++;
      continue;
    }
    seen.add(dedupKey);

    const semanticClass: SemanticClass = validClasses.has(rawClass.toLowerCase() as SemanticClass)
      ? (rawClass.toLowerCase() as SemanticClass)
      : inferSemanticClass(cleanWord);

    const rawDomain = hasHeader ? (cols[headerMap['logic_domain'] ?? headerMap['domain'] ?? -1] ?? '').toLowerCase() : '';
    const branchMeta = cleanBranch ? WORD_SUBTREE_META[cleanBranch] : undefined;
    const explicitDomain = normalizeLogicDomain(rawDomain);

    if (branchMeta && explicitDomain && explicitDomain !== branchMeta.stem) {
      quarantined.push({
        row: i + 1,
        word: cleanWord,
        branch: cleanBranch,
        reason: `Branch "${cleanBranch}" belongs to stem "${branchMeta.stem}", not "${explicitDomain}".`,
      });
      seen.delete(dedupKey);
      continue;
    }

    const logicDomain: LogicDomain =
      branchMeta?.stem ?? explicitDomain ?? inferLogicDomain(cleanWord, semanticClass);

    let polarity = inferPolarity(cleanWord);
    if (rawPolarity !== '' && !Number.isNaN(Number(rawPolarity))) {
      polarity = Math.max(-1, Math.min(1, Number(rawPolarity)));
    }

    if (branchMeta) {
      mappedToBranch += 1;
    } else {
      unmapped += 1;
    }

    const entry: WordEntry = {
      id: `csv_${cleanWord}_${pos}${cleanSenseId ? `_${cleanSenseId}` : ''}_${i}`,
      word: cleanWord,
      stem: cleanStem,
      pos,
      semanticClass,
      logicDomain,
      wordBranch: branchMeta?.path,
      senseId: cleanSenseId,
      senseLabel: cleanSenseLabel || undefined,
      senseNote: rawSenseNote.trim() || undefined,
      polarity,
      animacy: pos === 'noun' ? inferAnimacy(cleanWord, semanticClass) : undefined,
      countability: pos === 'noun' ? inferCountability(cleanWord) : undefined,
      modifierDomain: pos === 'adjective' ? inferModifierDomain(cleanWord, semanticClass) : undefined,
      allowedSubjects: pos === 'verb' ? ['human', 'software'] : undefined,
      allowedObjects: pos === 'verb' ? ['concept', 'instrument', 'software'] : undefined,
      frequency: frequency ?? 100,
      isCustom: true,
      thirdPerson: pos === 'verb' ? (cleanWord.endsWith('s') ? cleanWord : `${cleanWord}s`) : undefined,
      pastTense: pos === 'verb' ? (cleanWord.endsWith('e') ? `${cleanWord}d` : `${cleanWord}ed`) : undefined,
      plural: pos === 'noun' ? (cleanWord.endsWith('s') ? cleanWord : `${cleanWord}s`) : undefined,
    };

    imported.push(entry);
  }

  if (imported.length === 0 && errors.length === 0) {
    if (quarantined.length > 0) {
      errors.push(`${quarantined.length} row(s) quarantined due to invalid or mismatched word_branch.`);
    } else {
      errors.push('No new valid words found in CSV (duplicates or unrecognized rows were skipped).');
    }
  }

  return { imported, skipped, mappedToBranch, unmapped, quarantined, errors };
}
