import type {
  LogicDomain,
  PartOfSpeech,
  SemanticClass,
  WordEntry,
} from './types';

function x(
  word: string,
  stem: string,
  pos: PartOfSpeech,
  semanticClass: SemanticClass,
  polarity: number,
  extra: Partial<WordEntry> & { logicDomain: LogicDomain }
): WordEntry {
  const safeWord = word.toLowerCase().replace(/[^a-z0-9]/g, '_');
  const safeSense = extra.senseId
    ? `_${extra.senseId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
    : '';
  return {
    id: `lex_${safeWord}_${pos}${safeSense}`,
    word,
    stem,
    pos,
    semanticClass,
    polarity,
    frequency: extra.frequency ?? 420,
    ...extra,
  };
}

/**
 * Phase F — Curated, branch-contracted STEM & polysemy lexicon expansion.
 *
 * Every noun in this pack maps strictly to a registered `WORD_SUBTREE_META`
 * branch matching its `logicDomain`, and polysemous words receive explicit
 * `senseId` / `senseLabel` / `senseNote` metadata so multiple senses coexist
 * cleanly across separate Logic Tree walls.
 */
export const LEXICON_EXPANSION_PACK: WordEntry[] = [
  // =========================================================================
  // 1. MULTI-SENSE POLYSEMY ENTRIES (paired with base senses in lexicon.ts)
  // =========================================================================
  x('cell', 'cell', 'noun', 'artifact', 0.3, {
    logicDomain: 'artifact',
    wordBranch: 'artifact/hardware',
    senseId: 'electrochemical_cell',
    senseLabel: 'Battery Cell',
    senseNote: 'Single electrochemical power unit converting chemical energy to voltage.',
    animacy: 'instrument',
    countability: 'countable',
    plural: 'cells',
  }),
  x('cell', 'cell', 'noun', 'workplace', 0.1, {
    logicDomain: 'society',
    wordBranch: 'society/artifact',
    senseId: 'grid_cell',
    senseLabel: 'Grid Cell',
    senseNote: 'Addressable row-column slot inside a spreadsheet or tabular register.',
    animacy: 'instrument',
    countability: 'countable',
    plural: 'cells',
  }),
  x('root', 'root', 'noun', 'logic', 0.4, {
    logicDomain: 'mathematics',
    wordBranch: 'mathematics/object',
    senseId: 'math_root',
    senseLabel: 'Equation Root',
    senseNote: 'Value x where a polynomial or function evaluates to zero.',
    animacy: 'concept',
    countability: 'countable',
    plural: 'roots',
  }),
  x('root', 'root', 'noun', 'abstract', 0.4, {
    logicDomain: 'language',
    wordBranch: 'language/unit',
    senseId: 'morph_root',
    senseLabel: 'Root Morpheme',
    senseNote: 'Base lexical stem (or tri-consonantal root) underlying derived word forms.',
    animacy: 'concept',
    countability: 'countable',
    plural: 'roots',
  }),
  x('solution', 'solut', 'noun', 'logic', 0.5, {
    logicDomain: 'logic',
    wordBranch: 'logic/derivation',
    senseId: 'proof_solution',
    senseLabel: 'Logical Solution',
    senseNote: 'Verified derivation or value assignment satisfying a formal problem or constraint.',
    animacy: 'concept',
    countability: 'countable',
    plural: 'solutions',
  }),
  x('current', 'current', 'noun', 'nature', 0.3, {
    logicDomain: 'physics',
    wordBranch: 'physics/force-quantity',
    senseId: 'electric_current',
    senseLabel: 'Electric Current',
    senseNote: 'Rate of electric charge flow measured in amperes (I = V / R).',
    animacy: 'nature',
    countability: 'uncountable',
    plural: 'currents',
  }),
  x('current', 'current', 'noun', 'nature', 0.2, {
    logicDomain: 'physics',
    wordBranch: 'physics/landscape/force',
    senseId: 'fluid_current',
    senseLabel: 'Fluid Current',
    senseNote: 'Directed stream of water or air transporting mass and eroding sediment.',
    animacy: 'nature',
    countability: 'countable',
    plural: 'currents',
  }),
  x('power', 'power', 'noun', 'nature', 0.4, {
    logicDomain: 'physics',
    wordBranch: 'physics/force-quantity',
    senseId: 'physical_power',
    senseLabel: 'Physical Power',
    senseNote: 'Rate of energy transfer or work performed per unit time (P = V * I).',
    animacy: 'nature',
    countability: 'uncountable',
    plural: 'power',
  }),
  x('power', 'power', 'noun', 'logic', 0.4, {
    logicDomain: 'mathematics',
    wordBranch: 'mathematics/object',
    senseId: 'math_exponent',
    senseLabel: 'Exponent Power',
    senseNote: 'Repeated multiplication operator raising a base quantity to an exponent.',
    animacy: 'concept',
    countability: 'countable',
    plural: 'powers',
  }),
  x('field', 'field', 'noun', 'nature', 0.3, {
    logicDomain: 'physics',
    wordBranch: 'physics/quantum-field',
    senseId: 'physical_field',
    senseLabel: 'Physical Field',
    senseNote: 'Spatial assignment of electromagnetic or gravitational force at every point.',
    animacy: 'nature',
    countability: 'countable',
    plural: 'fields',
  }),
  x('field', 'field', 'noun', 'logic', 0.4, {
    logicDomain: 'mathematics',
    wordBranch: 'mathematics/structure',
    senseId: 'algebraic_field',
    senseLabel: 'Algebraic Field',
    senseNote: 'Number structure closed under addition, subtraction, multiplication, and non-zero division.',
    animacy: 'concept',
    countability: 'countable',
    plural: 'fields',
  }),
  x('node', 'node', 'noun', 'software', 0.3, {
    logicDomain: 'artifact',
    wordBranch: 'artifact/software',
    senseId: 'network_node',
    senseLabel: 'Compute Node',
    senseNote: 'Addressable vertex or host process participating in a distributed graph or pipeline.',
    animacy: 'software',
    countability: 'countable',
    plural: 'nodes',
  }),
  x('node', 'node', 'noun', 'logic', 0.3, {
    logicDomain: 'mathematics',
    wordBranch: 'mathematics/object',
    senseId: 'graph_node',
    senseLabel: 'Graph Vertex',
    senseNote: 'Abstract vertex connected by directed or undirected edges in a formal graph.',
    animacy: 'concept',
    countability: 'countable',
    plural: 'nodes',
  }),

  // =========================================================================
  // 2. LOGIC STEM WALL
  // =========================================================================
  x('postulate', 'postul', 'noun', 'logic', 0.5, { logicDomain: 'logic', wordBranch: 'logic/foundation', animacy: 'concept', countability: 'countable', plural: 'postulates' }),
  x('criterion', 'criteri', 'noun', 'logic', 0.4, { logicDomain: 'logic', wordBranch: 'logic/foundation', animacy: 'concept', countability: 'countable', plural: 'criteria' }),
  x('disjunction', 'disjunct', 'noun', 'logic', 0.3, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'disjunctions' }),
  x('conjunction', 'conjunct', 'noun', 'logic', 0.3, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'conjunctions' }),
  x('implication', 'implic', 'noun', 'logic', 0.4, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'implications' }),
  x('negation', 'negat', 'noun', 'logic', 0.1, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'negations' }),
  x('quantifier', 'quantifi', 'noun', 'logic', 0.4, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'quantifiers' }),
  x('equivalence', 'equival', 'noun', 'logic', 0.5, { logicDomain: 'logic', wordBranch: 'logic/derivation', animacy: 'concept', countability: 'countable', plural: 'equivalences' }),
  x('paradox', 'paradox', 'noun', 'logic', -0.5, { logicDomain: 'logic', wordBranch: 'logic/error', animacy: 'concept', countability: 'countable', plural: 'paradoxes' }),
  x('counterexample', 'counterexampl', 'noun', 'logic', -0.2, { logicDomain: 'logic', wordBranch: 'logic/error', animacy: 'concept', countability: 'countable', plural: 'counterexamples' }),

  // =========================================================================
  // 3. MATHEMATICS STEM WALL
  // =========================================================================
  x('tensor', 'tensor', 'noun', 'logic', 0.4, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'tensors' }),
  x('scalar', 'scalar', 'noun', 'logic', 0.3, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'scalars' }),
  x('eigenvalue', 'eigenvalu', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', animacy: 'concept', countability: 'countable', plural: 'eigenvalues' }),
  x('gradient', 'gradi', 'noun', 'logic', 0.4, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'gradients' }),
  x('determinant', 'determin', 'noun', 'logic', 0.4, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'determinants' }),
  x('simplex', 'simplex', 'noun', 'logic', 0.3, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'simplices' }),
  x('geodesic', 'geodes', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'geodesics' }),
  x('series', 'seri', 'noun', 'logic', 0.3, { logicDomain: 'mathematics', wordBranch: 'mathematics/object', animacy: 'concept', countability: 'countable', plural: 'series' }),
  x('identity', 'ident', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', animacy: 'concept', countability: 'countable', plural: 'identities' }),
  x('congruence', 'congru', 'noun', 'logic', 0.5, { logicDomain: 'mathematics', wordBranch: 'mathematics/structure', animacy: 'concept', countability: 'countable', plural: 'congruences' }),
  x('constant', 'constant', 'noun', 'logic', 0.3, { logicDomain: 'mathematics', wordBranch: 'mathematics/boundary', animacy: 'concept', countability: 'countable', plural: 'constants' }),
  x('infinity', 'infin', 'noun', 'logic', 0.2, { logicDomain: 'mathematics', wordBranch: 'mathematics/boundary', animacy: 'concept', countability: 'uncountable', plural: 'infinities' }),

  // =========================================================================
  // 4. PHYSICS STEM WALL
  // =========================================================================
  x('physicist', 'physicist', 'noun', 'cognition', 0.5, { logicDomain: 'physics', wordBranch: 'physics/observer', animacy: 'human', countability: 'countable', plural: 'physicists' }),
  x('proton', 'proton', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/quantum-field', animacy: 'nature', countability: 'countable', plural: 'protons' }),
  x('neutron', 'neutron', 'noun', 'nature', 0.2, { logicDomain: 'physics', wordBranch: 'physics/quantum-field', animacy: 'nature', countability: 'countable', plural: 'neutrons' }),
  x('plasma', 'plasma', 'noun', 'nature', 0.2, { logicDomain: 'physics', wordBranch: 'physics/quantum-field', animacy: 'nature', countability: 'uncountable', plural: 'plasmas' }),
  x('quasar', 'quasar', 'noun', 'nature', 0.4, { logicDomain: 'physics', wordBranch: 'physics/celestial/star', animacy: 'nature', countability: 'countable', plural: 'quasars' }),
  x('pulsar', 'pulsar', 'noun', 'nature', 0.4, { logicDomain: 'physics', wordBranch: 'physics/celestial/star', animacy: 'nature', countability: 'countable', plural: 'pulsars' }),
  x('exoplanet', 'exoplanet', 'noun', 'nature', 0.4, { logicDomain: 'physics', wordBranch: 'physics/celestial/body', animacy: 'nature', countability: 'countable', plural: 'exoplanets' }),
  x('satellite', 'satellit', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/celestial/body', animacy: 'nature', countability: 'countable', plural: 'satellites' }),
  x('voltage', 'voltag', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'uncountable', plural: 'voltages' }),
  x('resistance', 'resist', 'noun', 'nature', 0.1, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'uncountable', plural: 'resistances' }),
  x('inertia', 'inerti', 'noun', 'nature', 0.2, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'uncountable', plural: 'inertia' }),
  x('friction', 'frict', 'noun', 'nature', -0.1, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'uncountable', plural: 'friction' }),
  x('velocity', 'veloc', 'noun', 'motion', 0.4, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'countable', plural: 'velocities' }),
  x('frequency', 'frequenc', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'countable', plural: 'frequencies' }),
  x('wavelength', 'wavelength', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'countable', plural: 'wavelengths' }),
  x('torque', 'torqu', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/force-quantity', animacy: 'nature', countability: 'uncountable', plural: 'torque' }),
  x('mirror', 'mirror', 'noun', 'artifact', 0.4, { logicDomain: 'physics', wordBranch: 'physics/optics-instrument', animacy: 'instrument', countability: 'countable', plural: 'mirrors' }),
  x('spectrometer', 'spectromet', 'noun', 'artifact', 0.4, { logicDomain: 'physics', wordBranch: 'physics/optics-instrument', animacy: 'instrument', countability: 'countable', plural: 'spectrometers' }),
  x('basalt', 'basalt', 'noun', 'nature', 0.1, { logicDomain: 'physics', wordBranch: 'physics/landscape/solid', animacy: 'nature', countability: 'uncountable', plural: 'basalt' }),
  x('magma', 'magma', 'noun', 'nature', -0.1, { logicDomain: 'physics', wordBranch: 'physics/landscape/force', animacy: 'nature', countability: 'uncountable', plural: 'magma' }),
  x('estuary', 'estuari', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/landscape/space', animacy: 'place', countability: 'countable', plural: 'estuaries' }),
  x('delta', 'delta', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/landscape/space', animacy: 'place', countability: 'countable', plural: 'deltas' }),

  // =========================================================================
  // 5. CHEMISTRY STEM WALL
  // =========================================================================
  x('carbon', 'carbon', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'uncountable', plural: 'carbon' }),
  x('nitrogen', 'nitrogen', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', conceptId: 'nitrogen_gas', animacy: 'nature', countability: 'uncountable', plural: 'nitrogen' }),
  x('oxygen', 'oxygen', 'noun', 'nature', 0.4, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'uncountable', plural: 'oxygen' }),
  x('helium', 'helium', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'uncountable', plural: 'helium' }),
  x('hydrogen', 'hydrogen', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'uncountable', plural: 'hydrogen' }),
  x('sulfur', 'sulfur', 'noun', 'nature', 0.0, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'uncountable', plural: 'sulfur' }),
  x('silicon', 'silicon', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'uncountable', plural: 'silicon' }),
  x('cation', 'cation', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'countable', plural: 'cations' }),
  x('anion', 'anion', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/particle', animacy: 'nature', countability: 'countable', plural: 'anions' }),
  x('oxide', 'oxid', 'noun', 'nature', 0.1, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/compound', animacy: 'nature', countability: 'countable', plural: 'oxides' }),
  x('nitrate', 'nitrat', 'noun', 'nature', 0.1, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/compound', animacy: 'nature', countability: 'countable', plural: 'nitrates' }),
  x('alkali', 'alkali', 'noun', 'nature', 0.1, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/agent', animacy: 'nature', countability: 'countable', plural: 'alkalis' }),
  x('emulsion', 'emuls', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', animacy: 'nature', countability: 'countable', plural: 'emulsions' }),
  x('precipitate', 'precipit', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', animacy: 'nature', countability: 'countable', plural: 'precipitates' }),
  x('quartz', 'quartz', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'quartz', animacy: 'nature', countability: 'uncountable', plural: 'quartz' }),
  x('graphite', 'graphit', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', animacy: 'nature', countability: 'uncountable', plural: 'graphite' }),
  x('titration', 'titrat', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/process', animacy: 'nature', countability: 'countable', plural: 'titrations' }),
  x('combustion', 'combust', 'noun', 'nature', -0.1, { logicDomain: 'chemistry', wordBranch: 'chemistry/process', animacy: 'nature', countability: 'uncountable', plural: 'combustions' }),

  // =========================================================================
  // 6. BIOLOGY STEM WALL
  // =========================================================================
  x('ribosome', 'ribosom', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/molecular/catalyst', animacy: 'living', countability: 'countable', plural: 'ribosomes' }),
  x('chromosome', 'chromosom', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'countable', plural: 'chromosomes' }),
  x('cellulose', 'cellulos', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'uncountable', plural: 'cellulose' }),
  x('chlorophyll', 'chlorophyl', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'uncountable', plural: 'chlorophyll' }),
  x('myelin', 'myelin', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'uncountable', plural: 'myelin' }),
  x('collagen', 'collagen', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/molecular/structure', animacy: 'living', countability: 'uncountable', plural: 'collagen' }),
  x('dopamine', 'dopamin', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/molecular/fuel', animacy: 'living', countability: 'uncountable', plural: 'dopamine' }),
  x('leaf', 'leaf', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/botanical', animacy: 'living', countability: 'countable', plural: 'leaves' }),
  x('spore', 'spore', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/botanical', animacy: 'living', countability: 'countable', plural: 'spores' }),
  x('pollen', 'pollen', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/botanical', animacy: 'living', countability: 'uncountable', plural: 'pollen' }),
  x('hawk', 'hawk', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/animal/bird/flighted', animacy: 'living', countability: 'countable', plural: 'hawks' }),
  x('albatross', 'albatross', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/animal/bird/flighted', conceptId: 'albatross', animacy: 'living', countability: 'countable', plural: 'albatrosses' }),
  x('salmon', 'salmon', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/animal/aquatic', conceptId: 'salmon', animacy: 'living', countability: 'countable', plural: 'salmon' }),
  x('dolphin', 'dolphin', 'noun', 'living', 0.5, { logicDomain: 'biology', wordBranch: 'biology/animal/aquatic', animacy: 'living', countability: 'countable', plural: 'dolphins' }),
  x('turtle', 'turtl', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/animal/terrestrial', animacy: 'living', countability: 'countable', plural: 'turtles' }),
  x('gecko', 'gecko', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/animal/terrestrial', animacy: 'living', countability: 'countable', plural: 'geckos' }),
  x('ecosystem', 'ecosystem', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/general', animacy: 'living', countability: 'countable', plural: 'ecosystems' }),
  x('bacterium', 'bacteri', 'noun', 'living', 0.1, { logicDomain: 'biology', wordBranch: 'biology/cell', animacy: 'living', countability: 'countable', plural: 'bacteria' }),

  // =========================================================================
  // 7. MIND & COGNITION STEM WALL
  // =========================================================================
  x('analyst', 'analyst', 'noun', 'cognition', 0.5, { logicDomain: 'mind', wordBranch: 'mind/agent', animacy: 'human', countability: 'countable', plural: 'analysts' }),
  x('theorist', 'theorist', 'noun', 'cognition', 0.5, { logicDomain: 'mind', wordBranch: 'mind/agent', animacy: 'human', countability: 'countable', plural: 'theorists' }),
  x('intuition', 'intuit', 'noun', 'cognition', 0.4, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'uncountable', plural: 'intuitions' }),
  x('reasoning', 'reason', 'noun', 'cognition', 0.6, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'uncountable', plural: 'reasoning' }),
  x('cognition', 'cognit', 'noun', 'cognition', 0.5, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'uncountable', plural: 'cognition' }),
  x('reflection', 'reflect', 'noun', 'cognition', 0.4, { logicDomain: 'mind', wordBranch: 'mind/faculty', animacy: 'concept', countability: 'countable', plural: 'reflections' }),
  x('belief', 'belief', 'noun', 'cognition', 0.2, { logicDomain: 'mind', wordBranch: 'mind/representation', animacy: 'concept', countability: 'countable', plural: 'beliefs' }),
  x('judgment', 'judgm', 'noun', 'cognition', 0.4, { logicDomain: 'mind', wordBranch: 'mind/representation', animacy: 'concept', countability: 'countable', plural: 'judgments' }),
  x('recollection', 'recollect', 'noun', 'cognition', 0.3, { logicDomain: 'mind', wordBranch: 'mind/representation', animacy: 'concept', countability: 'countable', plural: 'recollections' }),

  // =========================================================================
  // 8. SOCIETY & INSTITUTIONS STEM WALL
  // =========================================================================
  x('curator', 'curat', 'noun', 'cognition', 0.5, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'curators' }),
  x('chronicler', 'chronicl', 'noun', 'cognition', 0.4, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'chroniclers' }),
  x('mediator', 'mediat', 'noun', 'workplace', 0.5, { logicDomain: 'society', wordBranch: 'society/actor', animacy: 'human', countability: 'countable', plural: 'mediators' }),
  x('academy', 'academi', 'noun', 'cognition', 0.5, { logicDomain: 'society', wordBranch: 'society/institution', animacy: 'place', countability: 'countable', plural: 'academies' }),
  x('consortium', 'consorti', 'noun', 'workplace', 0.4, { logicDomain: 'society', wordBranch: 'society/institution', animacy: 'place', countability: 'countable', plural: 'consortia' }),
  x('statute', 'statut', 'noun', 'workplace', 0.3, { logicDomain: 'society', wordBranch: 'society/norm', animacy: 'concept', countability: 'countable', plural: 'statutes' }),
  x('charter', 'charter', 'noun', 'workplace', 0.4, { logicDomain: 'society', wordBranch: 'society/norm', animacy: 'concept', countability: 'countable', plural: 'charters' }),
  x('consensus', 'consensu', 'noun', 'workplace', 0.5, { logicDomain: 'society', wordBranch: 'society/norm', animacy: 'concept', countability: 'uncountable', plural: 'consensuses' }),
  x('governance', 'govern', 'noun', 'workplace', 0.4, { logicDomain: 'society', wordBranch: 'society/norm', animacy: 'concept', countability: 'uncountable', plural: 'governance' }),
  x('symposium', 'symposi', 'noun', 'cognition', 0.4, { logicDomain: 'society', wordBranch: 'society/event', animacy: 'concept', countability: 'countable', plural: 'symposia' }),
  x('stalemate', 'stalemat', 'noun', 'workplace', -0.7, { logicDomain: 'society', wordBranch: 'society/disruption', animacy: 'concept', countability: 'countable', plural: 'stalemates' }),

  // =========================================================================
  // 9. ARTIFACT & CODE STEM WALL
  // =========================================================================
  x('architect', 'architect', 'noun', 'software', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/agent', animacy: 'human', countability: 'countable', plural: 'architects' }),
  x('runtime', 'runtim', 'noun', 'software', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'runtimes' }),
  x('debugger', 'debugg', 'noun', 'software', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'debuggers' }),
  x('tokenizer', 'tokeniz', 'noun', 'software', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'tokenizers' }),
  x('validator', 'validat', 'noun', 'software', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'software', countability: 'countable', plural: 'validators' }),
  x('latency', 'latenc', 'noun', 'software', -0.2, { logicDomain: 'artifact', wordBranch: 'artifact/failure', animacy: 'concept', countability: 'uncountable', plural: 'latencies' }),
  x('bandwidth', 'bandwidth', 'noun', 'software', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'concept', countability: 'uncountable', plural: 'bandwidth' }),
  x('telemetry', 'telemetri', 'noun', 'software', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/software', animacy: 'concept', countability: 'uncountable', plural: 'telemetry' }),
  x('turbine', 'turbin', 'noun', 'artifact', 0.3, { logicDomain: 'artifact', wordBranch: 'artifact/hardware', animacy: 'instrument', countability: 'countable', plural: 'turbines' }),
  x('sensor', 'sensor', 'noun', 'artifact', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/hardware', animacy: 'instrument', countability: 'countable', plural: 'sensors' }),
  x('sextant', 'sextant', 'noun', 'artifact', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/instrument', animacy: 'instrument', countability: 'countable', plural: 'sextants' }),
  x('chronometer', 'chronomet', 'noun', 'artifact', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/instrument', animacy: 'instrument', countability: 'countable', plural: 'chronometers' }),
  x('caliper', 'calip', 'noun', 'artifact', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/instrument', animacy: 'instrument', countability: 'countable', plural: 'calipers' }),
  x('codex', 'codex', 'noun', 'artifact', 0.5, { logicDomain: 'artifact', wordBranch: 'artifact/record', animacy: 'instrument', countability: 'countable', plural: 'codices' }),
  x('folio', 'folio', 'noun', 'artifact', 0.4, { logicDomain: 'artifact', wordBranch: 'artifact/record', animacy: 'instrument', countability: 'countable', plural: 'folios' }),
  x('atrium', 'atri', 'noun', 'artifact', 0.2, { logicDomain: 'artifact', wordBranch: 'artifact/space', animacy: 'place', countability: 'countable', plural: 'atria' }),
  x('bottleneck', 'bottleneck', 'noun', 'software', -0.75, { logicDomain: 'artifact', wordBranch: 'artifact/failure', animacy: 'concept', countability: 'countable', plural: 'bottlenecks' }),

  // =========================================================================
  // 10. LANGUAGE & FRAMES STEM WALL
  // =========================================================================
  x('grammarian', 'grammarian', 'noun', 'cognition', 0.5, { logicDomain: 'language', wordBranch: 'language/agent', animacy: 'human', countability: 'countable', plural: 'grammarians' }),
  x('philologist', 'philologist', 'noun', 'cognition', 0.5, { logicDomain: 'language', wordBranch: 'language/agent', animacy: 'human', countability: 'countable', plural: 'philologists' }),
  x('morphology', 'morpholog', 'noun', 'abstract', 0.4, { logicDomain: 'language', wordBranch: 'language/system', animacy: 'concept', countability: 'uncountable', plural: 'morphologies' }),
  x('semantics', 'semant', 'noun', 'logic', 0.5, { logicDomain: 'language', wordBranch: 'language/system', animacy: 'concept', countability: 'uncountable', plural: 'semantics' }),
  x('pragmatics', 'pragmat', 'noun', 'cognition', 0.4, { logicDomain: 'language', wordBranch: 'language/system', animacy: 'concept', countability: 'uncountable', plural: 'pragmatics' }),
  x('prosody', 'prosodi', 'noun', 'abstract', 0.4, { logicDomain: 'language', wordBranch: 'language/system', animacy: 'concept', countability: 'uncountable', plural: 'prosodies' }),
  x('syllable', 'syllabl', 'noun', 'abstract', 0.3, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'syllables' }),
  x('prefix', 'prefix', 'noun', 'abstract', 0.3, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'prefixes' }),
  x('suffix', 'suffix', 'noun', 'abstract', 0.3, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'suffixes' }),
  x('utterance', 'utter', 'noun', 'abstract', 0.3, { logicDomain: 'language', wordBranch: 'language/unit', animacy: 'concept', countability: 'countable', plural: 'utterances' }),

  // =========================================================================
  // 11. CURATED VERBS & ADJECTIVES (with strict domain tags)
  // =========================================================================
  x('validates', 'validat', 'verb', 'logic', 0.6, { logicDomain: 'logic', thirdPerson: 'validates', pastTense: 'validated', allowedSubjects: ['human', 'software', 'concept'], allowedObjects: ['concept', 'software'] }),
  x('derives', 'deriv', 'verb', 'logic', 0.5, { logicDomain: 'mathematics', thirdPerson: 'derives', pastTense: 'derived', allowedSubjects: ['human', 'concept'], allowedObjects: ['concept'] }),
  x('emits', 'emit', 'verb', 'nature', 0.4, { logicDomain: 'physics', thirdPerson: 'emits', pastTense: 'emitted', allowedSubjects: ['nature', 'instrument'], allowedObjects: ['nature'] }),
  x('absorbs', 'absorb', 'verb', 'nature', 0.3, { logicDomain: 'chemistry', thirdPerson: 'absorbs', pastTense: 'absorbed', allowedSubjects: ['nature', 'living'], allowedObjects: ['nature'] }),
  x('encodes', 'encod', 'verb', 'software', 0.4, { logicDomain: 'artifact', thirdPerson: 'encodes', pastTense: 'encoded', allowedSubjects: ['human', 'software'], allowedObjects: ['concept', 'software'] }),
  x('refines', 'refin', 'verb', 'cognition', 0.5, { logicDomain: 'mind', thirdPerson: 'refines', pastTense: 'refined', allowedSubjects: ['human', 'software'], allowedObjects: ['concept', 'software'] }),
  x('rigorous', 'rigor', 'adjective', 'logic', 0.6, { logicDomain: 'logic', modifierDomain: 'structural' }),
  x('empirical', 'empir', 'adjective', 'cognition', 0.5, { logicDomain: 'mind', modifierDomain: 'cognitive' }),
  x('thermal', 'thermal', 'adjective', 'nature', 0.2, { logicDomain: 'physics', modifierDomain: 'natural' }),
  x('aqueous', 'aque', 'adjective', 'nature', 0.2, { logicDomain: 'chemistry', modifierDomain: 'natural' }),
  x('modular', 'modul', 'adjective', 'software', 0.5, { logicDomain: 'artifact', modifierDomain: 'structural' }),
  x('lexical', 'lexic', 'adjective', 'abstract', 0.4, { logicDomain: 'language', modifierDomain: 'structural' }),

  // =========================================================================
  // 12. PHASE I — GENERAL-KNOWLEDGE NOUNS LINKED TO CONCEPT_ONTOLOGY
  // =========================================================================
  x('iron', 'iron', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'iron', animacy: 'nature', countability: 'uncountable', plural: 'iron' }),
  x('aluminum', 'aluminum', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'aluminum', animacy: 'nature', countability: 'uncountable', plural: 'aluminum' }),
  x('ice', 'ice', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'ice', animacy: 'nature', countability: 'uncountable', plural: 'ice' }),
  x('wood', 'wood', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'oak_wood', animacy: 'nature', countability: 'uncountable', plural: 'wood' }),
  x('steam', 'steam', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', conceptId: 'steam', animacy: 'nature', countability: 'uncountable', plural: 'steam' }),
  x('seawater', 'seawater', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', conceptId: 'seawater', animacy: 'nature', countability: 'uncountable', plural: 'seawater' }),
  x('oil', 'oil', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', conceptId: 'olive_oil', animacy: 'nature', countability: 'uncountable', plural: 'oil' }),
  x('ostrich', 'ostrich', 'noun', 'living', 0.3, { logicDomain: 'biology', wordBranch: 'biology/animal/bird/flightless', conceptId: 'ostrich', animacy: 'living', countability: 'countable', plural: 'ostriches' }),
  x('whale', 'whale', 'noun', 'living', 0.5, { logicDomain: 'biology', wordBranch: 'biology/animal/aquatic', conceptId: 'whale', animacy: 'living', countability: 'countable', plural: 'whales' }),

  // =========================================================================
  // 13. PHASE J — ATMOSPHERE, LIQUID & EVERYDAY MATERIAL NOUNS
  // =========================================================================
  x('rain', 'rain', 'noun', 'nature', 0.3, { logicDomain: 'physics', wordBranch: 'physics/landscape/force', conceptId: 'rain', animacy: 'nature', countability: 'uncountable', plural: 'rain' }),
  x('mercury', 'mercury', 'noun', 'nature', 0.1, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', conceptId: 'mercury', animacy: 'nature', countability: 'uncountable', plural: 'mercury' }),
  x('cork', 'cork', 'noun', 'nature', 0.3, { logicDomain: 'chemistry', wordBranch: 'chemistry/material/solid', conceptId: 'cork', animacy: 'nature', countability: 'uncountable', plural: 'cork' }),
  x('vinegar', 'vinegar', 'noun', 'nature', 0.2, { logicDomain: 'chemistry', wordBranch: 'chemistry/substance/mixture', conceptId: 'vinegar', animacy: 'nature', countability: 'uncountable', plural: 'vinegar' }),

  // =========================================================================
  // 14. PHASE K — HUMAN BIOLOGY & ANIMAL KINEMATICS NOUNS
  // =========================================================================
  x('blood', 'blood', 'noun', 'living', 0.1, { logicDomain: 'biology', wordBranch: 'biology/general', conceptId: 'human_blood', animacy: 'living', countability: 'uncountable', plural: 'blood' }),
  x('cheetah', 'cheetah', 'noun', 'living', 0.4, { logicDomain: 'biology', wordBranch: 'biology/animal/terrestrial', conceptId: 'cheetah', animacy: 'living', countability: 'countable', plural: 'cheetahs' }),
  x('hummingbird', 'hummingbird', 'noun', 'living', 0.5, { logicDomain: 'biology', wordBranch: 'biology/animal/bird/flighted', conceptId: 'hummingbird', animacy: 'living', countability: 'countable', plural: 'hummingbirds' }),
];
