import type { LogicDomain, WordEntry } from './types';

export const PILOT_STEMS = [
  'logic',
  'mathematics',
  'physics',
  'chemistry',
  'biology',
  'mind',
  'society',
  'artifact',
  'language',
] as const;

export type PilotStem = LogicDomain;

export function isPilotStem(domain: LogicDomain | undefined): domain is LogicDomain {
  return Boolean(domain && (PILOT_STEMS as readonly string[]).includes(domain));
}

export type WordScale =
  | 'quantum'
  | 'molecular'
  | 'micro'
  | 'meso'
  | 'macro'
  | 'landscape'
  | 'cosmic'
  | 'abstract';

export interface WordBranchMeta {
  path: string;
  stem: LogicDomain;
  label: string;
  scale: WordScale;
  summary: string;
}

export interface VerbContractClause {
  subjectBranches: string[];
  objectBranches: string[];
  preposition?: string;
  excludeSubjectWords?: string[];
  excludeObjectWords?: string[];
}

export interface VerbFrameContract {
  verb: string;
  stem: LogicDomain;
  summary: string;
  preposition?: string;
  clauses: VerbContractClause[];
}

export interface ModifierBranchContract {
  adjective: string;
  stem: LogicDomain | 'shared';
  allowedBranches: string[];
  excludeWords?: string[];
  note: string;
}

export const WORD_SUBTREE_META: Record<string, WordBranchMeta> = {
  // Pure Logic sub-tree
  'logic/foundation': {
    path: 'logic/foundation',
    stem: 'logic',
    label: 'Foundational Laws',
    scale: 'abstract',
    summary: 'Starting assumptions (axiom, premise) that ground downstream reasoning.',
  },
  'logic/derivation': {
    path: 'logic/derivation',
    stem: 'logic',
    label: 'Valid Derivations',
    scale: 'abstract',
    summary: 'Logical forms and claims (syllogism, inference, proposition, tautology).',
  },
  'logic/error': {
    path: 'logic/error',
    stem: 'logic',
    label: 'Logical Contradictions',
    scale: 'abstract',
    summary: 'Inconsistent claims (contradiction) strictly excluded from grounding valid proofs.',
  },

  // Mathematics sub-tree
  'mathematics/object': {
    path: 'mathematics/object',
    stem: 'mathematics',
    label: 'Formal Objects',
    scale: 'abstract',
    summary: 'Operators and spaces (equation, matrix, manifold, integral) that transform or bound.',
  },
  'mathematics/structure': {
    path: 'mathematics/structure',
    stem: 'mathematics',
    label: 'Invariants & Theorems',
    scale: 'abstract',
    summary: 'Provable structural truths (invariant, theorem, symmetry).',
  },
  'mathematics/boundary': {
    path: 'mathematics/boundary',
    stem: 'mathematics',
    label: 'Boundary Constants',
    scale: 'abstract',
    summary: 'Special domain constants (zero) enforcing domain-exit laws (x / 0 → undefined).',
  },

  // Physics sub-tree
  'physics/celestial/star': {
    path: 'physics/celestial/star',
    stem: 'physics',
    label: 'Stars (Radiative Bodies)',
    scale: 'cosmic',
    summary: 'Luminous massive bodies (star) that radiate photons and anchor planetary orbits.',
  },
  'physics/celestial/body': {
    path: 'physics/celestial/body',
    stem: 'physics',
    label: 'Orbiting Bodies',
    scale: 'cosmic',
    summary: 'Planetary bodies (planet) that orbit stars under gravity.',
  },
  'physics/quantum-field': {
    path: 'physics/quantum-field',
    stem: 'physics',
    label: 'Particles & Wavefields',
    scale: 'quantum',
    summary: 'Fundamental carriers (photon, electron) governed by optics and field interactions.',
  },
  'physics/force-quantity': {
    path: 'physics/force-quantity',
    stem: 'physics',
    label: 'Forces & Quantities',
    scale: 'abstract',
    summary: 'Physical laws and measurable states (gravity, momentum, entropy, silence).',
  },
  'physics/optics-instrument': {
    path: 'physics/optics-instrument',
    stem: 'physics',
    label: 'Optical & Mechanical Apparatus',
    scale: 'meso',
    summary: 'Physical test bodies (prism, pendulum) used to refract light or measure acceleration.',
  },
  'physics/landscape/force': {
    path: 'physics/landscape/force',
    stem: 'physics',
    label: 'Natural Forces',
    scale: 'landscape',
    summary: 'Dynamic geophysical flows (river, glacier, monsoon) that erode rock and nourish seeds.',
  },
  'physics/landscape/solid': {
    path: 'physics/landscape/solid',
    stem: 'physics',
    label: 'Geological Solids',
    scale: 'landscape',
    summary: 'Landform rock substrates (granite) shaped by erosion.',
  },
  'physics/landscape/space': {
    path: 'physics/landscape/space',
    stem: 'physics',
    label: 'Open Habitats & Spaces',
    scale: 'landscape',
    summary: 'Spatial backdrops (horizon, harbor) traversed by flight or swimming.',
  },
  'physics/observer': {
    path: 'physics/observer',
    stem: 'physics',
    label: 'Physical Observers',
    scale: 'macro',
    summary: 'Human observers (astronomer) examining celestial bodies and apparatus.',
  },

  // Chemistry sub-tree
  'chemistry/particle': {
    path: 'chemistry/particle',
    stem: 'chemistry',
    label: 'Atomic Species',
    scale: 'quantum',
    summary: 'Elemental units (atom, isotope) separated from bulk solids and solutions.',
  },
  'chemistry/substance/compound': {
    path: 'chemistry/substance/compound',
    stem: 'chemistry',
    label: 'Compounds & Molecules',
    scale: 'molecular',
    summary: 'Bonded species (molecule, compound, polymer) that react, oxidize, or stabilize.',
  },
  'chemistry/substance/agent': {
    path: 'chemistry/substance/agent',
    stem: 'chemistry',
    label: 'Reactive Agents',
    scale: 'molecular',
    summary: 'Functional chemical actors (catalyst, reagent, solvent) driving specific reaction roles.',
  },
  'chemistry/substance/mixture': {
    path: 'chemistry/substance/mixture',
    stem: 'chemistry',
    label: 'Solutions & Mixtures',
    scale: 'meso',
    summary: 'Homogeneous fluid phases (solution) stabilized or formed during reactions.',
  },
  'chemistry/material/solid': {
    path: 'chemistry/material/solid',
    stem: 'chemistry',
    label: 'Solid Materials',
    scale: 'meso',
    summary: 'Macroscopic solids (crystal, mineral, glass) with contextual licences like brittle.',
  },
  'chemistry/process': {
    path: 'chemistry/process',
    stem: 'chemistry',
    label: 'Chemical Processes',
    scale: 'abstract',
    summary: 'Transformations (reaction) catalyzed by catalysts or enzymes.',
  },

  // Biology sub-tree (refined: living cellular units separated from protein catalysts!)
  'biology/cell': {
    path: 'biology/cell',
    stem: 'biology',
    label: 'Living Cells',
    scale: 'micro',
    summary: 'Living cellular units (cell, neuron) that metabolize glucose and are nourished by it.',
  },
  'biology/molecular/catalyst': {
    path: 'biology/molecular/catalyst',
    stem: 'biology',
    label: 'Molecular Catalysts',
    scale: 'molecular',
    summary: 'Protein catalysts (enzyme) that act on molecules and genomes — never fed by glucose.',
  },
  'biology/molecular/structure': {
    path: 'biology/molecular/structure',
    stem: 'biology',
    label: 'Molecular Structures',
    scale: 'molecular',
    summary: 'Structural and informational targets (genome, membrane, protein).',
  },
  'biology/molecular/fuel': {
    path: 'biology/molecular/fuel',
    stem: 'biology',
    label: 'Metabolic Substrates',
    scale: 'molecular',
    summary: 'Energy substrates (glucose) metabolized by living cells and organisms.',
  },
  'biology/botanical': {
    path: 'biology/botanical',
    stem: 'biology',
    label: 'Botanical Structures',
    scale: 'meso',
    summary: 'Plant growth organs (seed, root) nourished by water and glucose.',
  },
  'biology/animal/bird/flighted': {
    path: 'biology/animal/bird/flighted',
    stem: 'biology',
    label: 'Flighted Birds',
    scale: 'macro',
    summary: 'Feathered winged birds (bird, falcon) licensed for aerial flight across open space.',
  },
  'biology/animal/bird/flightless': {
    path: 'biology/animal/bird/flightless',
    stem: 'biology',
    label: 'Flightless Aquatic Birds',
    scale: 'macro',
    summary: 'Flippered birds (penguin) with depth-0 override revoking flight and licensing swimming.',
  },
  'biology/animal/mammal/flighted': {
    path: 'biology/animal/mammal/flighted',
    stem: 'biology',
    label: 'Flighted Mammals',
    scale: 'macro',
    summary: 'Membranous-winged mammals (bat) licensed for aerial flight independently of birds.',
  },
  'biology/animal/aquatic': {
    path: 'biology/animal/aquatic',
    stem: 'biology',
    label: 'Aquatic Fauna',
    scale: 'macro',
    summary: 'Gilled aquatic organisms (fish) licensed to swim through water.',
  },
  'biology/animal/terrestrial': {
    path: 'biology/animal/terrestrial',
    stem: 'biology',
    label: 'Terrestrial Fauna',
    scale: 'macro',
    summary: 'Land-dwelling animals (reptile) without powered wing anatomy.',
  },
  'biology/general': {
    path: 'biology/general',
    stem: 'biology',
    label: 'General Living Systems',
    scale: 'meso',
    summary: 'Cross-scale living whole (organism) for general metabolic and ecological statements.',
  },

  // Mind & Cognition sub-tree
  'mind/agent': {
    path: 'mind/agent',
    stem: 'mind',
    label: 'Cognitive Agents',
    scale: 'macro',
    summary: 'Thinking human subjects (scholar) who examine, recall, and interpret evidence.',
  },
  'mind/faculty': {
    path: 'mind/faculty',
    stem: 'mind',
    label: 'Mental Faculties',
    scale: 'abstract',
    summary: 'Cognitive capacities (mind, memory, perception, attention).',
  },
  'mind/representation': {
    path: 'mind/representation',
    stem: 'mind',
    label: 'Mental Representations',
    scale: 'abstract',
    summary: 'Contents processed by cognition (evidence, habit).',
  },

  // Society & Institutions sub-tree
  'society/actor': {
    path: 'society/actor',
    stem: 'society',
    label: 'Social Actors',
    scale: 'macro',
    summary: 'People and bodies (archivist, cartographer, librarian, goalkeeper, council).',
  },
  'society/institution': {
    path: 'society/institution',
    stem: 'society',
    label: 'Institutions',
    scale: 'meso',
    summary: 'Persistent organizations and halls (archive, library, institution).',
  },
  'society/norm': {
    path: 'society/norm',
    stem: 'society',
    label: 'Norms & Agreements',
    scale: 'abstract',
    summary: 'Shared rules and heritage (tradition, contract) governed and preserved over time.',
  },
  'society/artifact': {
    path: 'society/artifact',
    stem: 'society',
    label: 'Social Records',
    scale: 'meso',
    summary: 'Collective registers (chronicle, spreadsheet, scoreboard).',
  },
  'society/event': {
    path: 'society/event',
    stem: 'society',
    label: 'Scheduled Events',
    scale: 'abstract',
    summary: 'Coordinated time frames (deadline, meeting, sprint).',
  },
  'society/disruption': {
    path: 'society/disruption',
    stem: 'society',
    label: 'Failures & Disruptions',
    scale: 'abstract',
    summary: 'Negative events (fumble, delay, collapse) reserved for failure/sarcasm contexts.',
  },

  // Artifact & Code sub-tree
  'artifact/agent': {
    path: 'artifact/agent',
    stem: 'artifact',
    label: 'Builders & Engineers',
    scale: 'macro',
    summary: 'Technical agents (engineer) who build, compile, and verify formal systems.',
  },
  'artifact/software': {
    path: 'artifact/software',
    stem: 'artifact',
    label: 'Software Systems',
    scale: 'abstract',
    summary: 'Executable modules (compiler, kernel, parser, algorithm, database, pipeline, schema).',
  },
  'artifact/hardware': {
    path: 'artifact/hardware',
    stem: 'artifact',
    label: 'Machines & Tools',
    scale: 'meso',
    summary: 'General engineered apparatus (machine, tool).',
  },
  'artifact/instrument': {
    path: 'artifact/instrument',
    stem: 'artifact',
    label: 'Precision Instruments',
    scale: 'meso',
    summary: 'Archival instruments (lantern, compass, astrolabe) made of brass or glass.',
  },
  'artifact/record': {
    path: 'artifact/record',
    stem: 'artifact',
    label: 'Physical Records',
    scale: 'meso',
    summary: 'Bound inscribed artifacts (manuscript, ledger) indexed and examined in archives.',
  },
  'artifact/space': {
    path: 'artifact/space',
    stem: 'artifact',
    label: 'Built Spaces',
    scale: 'landscape',
    summary: 'Architectural interiors (corridor, observatory, chamber).',
  },
  'artifact/failure': {
    path: 'artifact/failure',
    stem: 'artifact',
    label: 'System Failures',
    scale: 'abstract',
    summary: 'Fault states (outage, regression, deadlock) separated from positive construction.',
  },

  // Language & Frames sub-tree
  'language/agent': {
    path: 'language/agent',
    stem: 'language',
    label: 'Language Specialists',
    scale: 'macro',
    summary: 'Linguistic analysts (linguist) decoding syntax and transmitting expressions.',
  },
  'language/system': {
    path: 'language/system',
    stem: 'language',
    label: 'Linguistic Systems',
    scale: 'abstract',
    summary: 'Rule-governed systems (grammar, syntax, lexicon).',
  },
  'language/unit': {
    path: 'language/unit',
    stem: 'language',
    label: 'Linguistic Expressions',
    scale: 'abstract',
    summary: 'Surface constructions (phrase) articulated, parsed, and decoded.',
  },
};

export const VERB_FRAME_CONTRACTS: Record<string, VerbFrameContract> = {
  // Logic contracts
  entails: {
    verb: 'entails',
    stem: 'logic',
    summary: 'foundation / derivation → entails → derivation',
    clauses: [
      {
        subjectBranches: ['logic/foundation', 'logic/derivation'],
        excludeSubjectWords: ['tautology'],
        objectBranches: ['logic/derivation'],
      },
    ],
  },
  implies: {
    verb: 'implies',
    stem: 'logic',
    summary: 'foundation / derivation → implies → derivation',
    clauses: [
      {
        subjectBranches: ['logic/foundation', 'logic/derivation'],
        objectBranches: ['logic/derivation'],
      },
    ],
  },
  grounds: {
    verb: 'grounds',
    stem: 'logic',
    summary: 'axiom / premise → grounds → derivation (blocks contradiction)',
    clauses: [
      {
        subjectBranches: ['logic/foundation'],
        objectBranches: ['logic/derivation'],
        excludeObjectWords: ['tautology'],
      },
    ],
  },
  prunes: {
    verb: 'prunes',
    stem: 'logic',
    summary: 'compiler / parser / algorithm / scholar → prunes → contradiction / schema / pipeline',
    clauses: [
      {
        subjectBranches: ['artifact/software', 'mind/agent', 'logic/foundation'],
        objectBranches: ['logic/error'],
      },
      {
        subjectBranches: ['artifact/software', 'artifact/agent'],
        objectBranches: ['artifact/software'],
        excludeObjectWords: ['compiler', 'kernel', 'database'],
      },
    ],
  },
  verifies: {
    verb: 'verifies',
    stem: 'logic',
    summary: 'axiom / premise / compiler / parser / scholar → verifies → derivation / theorem / schema',
    clauses: [
      {
        subjectBranches: ['logic/foundation'],
        objectBranches: ['logic/derivation', 'mathematics/structure'],
        excludeObjectWords: ['symmetry'],
      },
      {
        subjectBranches: ['artifact/software', 'artifact/agent', 'mind/agent'],
        objectBranches: ['logic/derivation', 'mathematics/structure', 'artifact/software'],
        excludeObjectWords: ['symmetry'],
      },
    ],
  },

  // Mathematics contracts
  proves: {
    verb: 'proves',
    stem: 'mathematics',
    summary: 'scholar / axiom / premise → proves → theorem / invariant',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'logic/foundation'],
        objectBranches: ['mathematics/structure'],
        excludeObjectWords: ['symmetry'],
      },
    ],
  },
  transforms: {
    verb: 'transforms',
    stem: 'mathematics',
    summary: 'matrix / integral / derivative / tensor → transforms → manifold / equation / vector / tensor',
    clauses: [
      {
        subjectBranches: ['mathematics/object'],
        excludeSubjectWords: ['manifold', 'equation', 'vector', 'polynomial', 'root', 'power', 'node', 'scalar', 'series', 'simplex', 'geodesic'],
        objectBranches: ['mathematics/object'],
        excludeObjectWords: ['integral', 'derivative', 'gradient', 'determinant'],
      },
    ],
  },
  bounds: {
    verb: 'bounds',
    stem: 'mathematics',
    summary: 'integral / invariant / symmetry → bounds → manifold / equation / polynomial / vector / series',
    clauses: [
      {
        subjectBranches: ['mathematics/object', 'mathematics/structure'],
        excludeSubjectWords: ['manifold', 'theorem', 'lemma', 'corollary', 'equation', 'matrix', 'vector', 'polynomial', 'derivative', 'root', 'power', 'node', 'tensor', 'scalar', 'gradient', 'determinant', 'simplex', 'geodesic', 'series', 'eigenvalue', 'identity', 'congruence', 'field'],
        objectBranches: ['mathematics/object'],
        excludeObjectWords: ['matrix', 'integral', 'derivative', 'gradient', 'determinant', 'node'],
      },
    ],
  },

  // Physics contracts
  orbits: {
    verb: 'orbits',
    stem: 'physics',
    summary: 'planet → orbits → star',
    clauses: [
      {
        subjectBranches: ['physics/celestial/body'],
        objectBranches: ['physics/celestial/star'],
      },
    ],
  },
  accelerates: {
    verb: 'accelerates',
    stem: 'physics',
    summary: 'gravity / torque → accelerates → planet / asteroid / comet / pendulum / satellite',
    clauses: [
      {
        subjectBranches: ['physics/force-quantity'],
        excludeSubjectWords: ['momentum', 'entropy', 'silence', 'current', 'power', 'voltage', 'resistance', 'inertia', 'friction', 'velocity', 'frequency', 'wavelength'],
        objectBranches: ['physics/celestial/body', 'physics/optics-instrument'],
        excludeObjectWords: ['prism', 'lens', 'mirror', 'spectrometer'],
      },
    ],
  },
  refracts: {
    verb: 'refracts',
    stem: 'physics',
    summary: 'prism / lens → refracts → photon',
    clauses: [
      {
        subjectBranches: ['physics/optics-instrument'],
        excludeSubjectWords: ['pendulum', 'mirror', 'spectrometer'],
        objectBranches: ['physics/quantum-field'],
        excludeObjectWords: ['electron', 'proton', 'neutron', 'plasma', 'field'],
      },
    ],
  },
  radiates: {
    verb: 'radiates',
    stem: 'physics',
    summary: 'star / quasar / pulsar → radiates → photon',
    clauses: [
      {
        subjectBranches: ['physics/celestial/star'],
        objectBranches: ['physics/quantum-field'],
        excludeObjectWords: ['electron', 'proton', 'neutron', 'plasma', 'field'],
      },
    ],
  },
  erodes: {
    verb: 'erodes',
    stem: 'physics',
    summary: 'river / glacier / monsoon → erodes → granite',
    clauses: [
      {
        subjectBranches: ['physics/landscape/force'],
        objectBranches: ['physics/landscape/solid'],
      },
    ],
  },

  // Chemistry contracts
  catalyzes: {
    verb: 'catalyzes',
    stem: 'chemistry',
    summary: 'catalyst / enzyme → catalyzes → reaction',
    clauses: [
      {
        subjectBranches: ['chemistry/substance/agent'],
        excludeSubjectWords: ['solvent', 'reagent'],
        objectBranches: ['chemistry/process'],
      },
      {
        subjectBranches: ['biology/molecular/catalyst'],
        objectBranches: ['chemistry/process'],
      },
    ],
  },
  dissolves: {
    verb: 'dissolves',
    stem: 'chemistry',
    summary: 'solvent / alkali → dissolves → crystal / mineral / compound / nitrate',
    clauses: [
      {
        subjectBranches: ['chemistry/substance/agent'],
        excludeSubjectWords: ['catalyst', 'reagent'],
        objectBranches: ['chemistry/material/solid', 'chemistry/substance/compound'],
        excludeObjectWords: ['glass', 'polymer', 'copper', 'alloy', 'quartz', 'graphite', 'iron', 'aluminum', 'ice', 'wood', 'cork'],
      },
    ],
  },
  oxidizes: {
    verb: 'oxidizes',
    stem: 'chemistry',
    summary: 'reagent → oxidizes → molecule / compound / polymer / mineral / copper',
    clauses: [
      {
        subjectBranches: ['chemistry/substance/agent'],
        excludeSubjectWords: ['catalyst', 'solvent', 'alkali'],
        objectBranches: ['chemistry/substance/compound', 'chemistry/material/solid'],
        excludeObjectWords: ['glass', 'crystal', 'quartz', 'oxide', 'ice', 'wood', 'cork'],
      },
    ],
  },
  stabilizes: {
    verb: 'stabilizes',
    stem: 'chemistry',
    summary: 'catalyst / reagent / solvent → stabilizes → solution / molecule / compound',
    clauses: [
      {
        subjectBranches: ['chemistry/substance/agent'],
        objectBranches: ['chemistry/substance/mixture', 'chemistry/substance/compound'],
      },
    ],
  },

  // Biology contracts (scientifically tightened after Page 024 audit!)
  replicates: {
    verb: 'replicates',
    stem: 'biology',
    summary: 'cell / bacterium / enzyme → replicates → genome / chromosome',
    clauses: [
      {
        subjectBranches: ['biology/cell', 'biology/molecular/catalyst'],
        excludeSubjectWords: ['neuron', 'ribosome'],
        objectBranches: ['biology/molecular/structure'],
        excludeObjectWords: ['membrane', 'protein', 'cellulose', 'chlorophyll', 'myelin', 'collagen'],
      },
    ],
  },
  transcribes: {
    verb: 'transcribes',
    stem: 'biology',
    summary: 'cell / bacterium / enzyme → transcribes → genome / chromosome',
    clauses: [
      {
        subjectBranches: ['biology/cell', 'biology/molecular/catalyst'],
        excludeSubjectWords: ['neuron', 'ribosome'],
        objectBranches: ['biology/molecular/structure'],
        excludeObjectWords: ['membrane', 'protein', 'cellulose', 'chlorophyll', 'myelin', 'collagen'],
      },
    ],
  },
  synthesizes: {
    verb: 'synthesizes',
    stem: 'biology',
    summary: 'cell / ribosome / enzyme / organism → synthesizes → protein / membrane / cellulose',
    clauses: [
      {
        subjectBranches: ['biology/cell', 'biology/molecular/catalyst', 'biology/general'],
        excludeSubjectWords: ['neuron'],
        objectBranches: ['biology/molecular/structure'],
        excludeObjectWords: ['genome', 'chromosome'],
      },
      {
        subjectBranches: ['biology/cell', 'biology/general'],
        excludeSubjectWords: ['neuron'],
        objectBranches: ['biology/molecular/catalyst'],
      },
    ],
  },
  metabolizes: {
    verb: 'metabolizes',
    stem: 'biology',
    summary: 'living cell / organism / animal → metabolizes → glucose (never bare enzyme)',
    clauses: [
      {
        subjectBranches: ['biology/cell', 'biology/general', 'biology/animal'],
        objectBranches: ['biology/molecular/fuel'],
        excludeObjectWords: ['dopamine'],
      },
    ],
  },
  nourishes: {
    verb: 'nourishes',
    stem: 'biology',
    summary: 'river / monsoon → nourishes → seed / root; glucose → nourishes → living cell / organism / plant (never enzyme)',
    clauses: [
      {
        subjectBranches: ['physics/landscape/force'],
        excludeSubjectWords: ['glacier', 'magma'],
        objectBranches: ['biology/botanical'],
      },
      {
        subjectBranches: ['biology/molecular/fuel'],
        excludeSubjectWords: ['dopamine'],
        objectBranches: ['biology/cell', 'biology/general', 'biology/botanical'],
      },
    ],
  },
  flies: {
    verb: 'flies',
    stem: 'biology',
    summary: 'flighted bird or bat → flies across → horizon / harbor',
    preposition: 'across',
    clauses: [
      {
        subjectBranches: ['biology/animal/bird/flighted', 'biology/animal/mammal/flighted'],
        objectBranches: ['physics/landscape/space'],
        preposition: 'across',
      },
    ],
  },
  swims: {
    verb: 'swims',
    stem: 'biology',
    summary: 'penguin / fish / whale / salmon → swims through → river / harbor',
    preposition: 'through',
    clauses: [
      {
        subjectBranches: ['biology/animal/bird/flightless', 'biology/animal/aquatic'],
        excludeSubjectWords: ['ostrich'],
        objectBranches: ['physics/landscape/space', 'physics/landscape/force'],
        excludeObjectWords: ['horizon', 'glacier', 'monsoon'],
        preposition: 'through',
      },
    ],
  },
  breathes: {
    verb: 'breathes',
    stem: 'biology',
    summary: 'living organism / human agent → breathes → ambient silence (metaphoric / quiet observation slot)',
    clauses: [
      {
        subjectBranches: ['biology/animal', 'mind/agent', 'society/actor', 'language/agent', 'physics/observer', 'artifact/agent'],
        excludeSubjectWords: ['council'],
        objectBranches: ['physics/force-quantity'],
        excludeObjectWords: ['gravity', 'momentum', 'entropy', 'wavelength', 'frequency', 'acceleration'],
      },
    ],
  },

  // Mind contracts
  perceives: {
    verb: 'perceives',
    stem: 'mind',
    summary: 'scholar / mind → perceives → evidence / star / planet / phrase',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'mind/faculty'],
        excludeSubjectWords: ['perception', 'memory', 'attention'],
        objectBranches: ['mind/representation', 'physics/celestial', 'language/unit'],
        excludeObjectWords: ['habit'],
      },
    ],
  },
  recalls: {
    verb: 'recalls',
    stem: 'mind',
    summary: 'scholar / mind / memory → recalls → evidence / habit / manuscript',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'mind/faculty'],
        excludeSubjectWords: ['attention', 'perception'],
        objectBranches: ['mind/representation', 'artifact/record'],
      },
    ],
  },
  interprets: {
    verb: 'interprets',
    stem: 'mind',
    summary: 'scholar / mind → interprets → evidence / phrase / manuscript',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'mind/faculty'],
        excludeSubjectWords: ['attention', 'memory', 'perception'],
        objectBranches: ['mind/representation', 'language/unit', 'artifact/record'],
        excludeObjectWords: ['habit'],
      },
    ],
  },
  examines: {
    verb: 'examines',
    stem: 'mind',
    summary: 'scholar / archivist / astronomer → examines → evidence / manuscript / instrument / star',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'society/actor', 'language/agent', 'physics/observer'],
        excludeSubjectWords: ['goalkeeper', 'council'],
        objectBranches: ['mind/representation', 'artifact/record', 'artifact/instrument', 'physics/celestial'],
        excludeObjectWords: ['habit'],
      },
    ],
  },
  guides: {
    verb: 'guides',
    stem: 'mind',
    summary: 'scholar / compass / astrolabe / lantern → guides → human agent',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'artifact/instrument'],
        objectBranches: ['mind/agent', 'society/actor'],
        excludeObjectWords: ['council', 'goalkeeper'],
      },
    ],
  },
  remembers: {
    verb: 'remembers',
    stem: 'mind',
    summary: 'scholar / archivist / librarian → remembers → evidence / habit / tradition / manuscript',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'society/actor'],
        excludeSubjectWords: ['council'],
        objectBranches: ['mind/representation', 'society/norm', 'artifact/record'],
        excludeObjectWords: ['contract'],
      },
    ],
  },
  observes: {
    verb: 'observes',
    stem: 'mind',
    summary: 'human observer / agent → observes → celestial body / phenomenon / evidence / artifact',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'society/actor', 'language/agent', 'physics/observer', 'artifact/agent'],
        excludeSubjectWords: ['council', 'goalkeeper'],
        objectBranches: [
          'physics/celestial',
          'physics/landscape',
          'physics/matter-field',
          'biology/animal',
          'biology/botanical',
          'mind/representation',
          'artifact/record',
          'artifact/instrument',
        ],
        excludeObjectWords: ['habit'],
      },
    ],
  },

  // Society contracts
  governs: {
    verb: 'governs',
    stem: 'society',
    summary: 'council / institution → governs → contract / tradition / archive / library',
    clauses: [
      {
        subjectBranches: ['society/actor', 'society/institution'],
        excludeSubjectWords: ['goalkeeper', 'cartographer', 'archivist', 'librarian', 'archive', 'library'],
        objectBranches: ['society/norm', 'society/institution'],
        excludeObjectWords: ['institution'],
      },
    ],
  },
  preserves: {
    verb: 'preserves',
    stem: 'society',
    summary: 'archivist / librarian / curator / archive / library → preserves → tradition / manuscript / chronicle',
    clauses: [
      {
        subjectBranches: ['society/actor', 'society/institution'],
        excludeSubjectWords: ['goalkeeper', 'cartographer', 'mediator'],
        objectBranches: ['society/norm', 'society/artifact', 'artifact/record'],
        excludeObjectWords: ['spreadsheet', 'scoreboard', 'cell'],
      },
    ],
  },
  catalogs: {
    verb: 'catalogs',
    stem: 'society',
    summary: 'archivist / librarian / curator / database → catalogs → manuscript / ledger / codex / instrument',
    clauses: [
      {
        subjectBranches: ['society/actor', 'artifact/software'],
        excludeSubjectWords: ['goalkeeper', 'cartographer', 'council', 'mediator', 'kernel', 'pipeline', 'schema', 'runtime', 'debugger', 'tokenizer', 'validator', 'node', 'bandwidth', 'telemetry'],
        objectBranches: ['artifact/record', 'artifact/instrument', 'society/artifact'],
        excludeObjectWords: ['spreadsheet', 'scoreboard', 'cell'],
      },
    ],
  },
  maps: {
    verb: 'maps',
    stem: 'society',
    summary: 'cartographer / compass / astrolabe / sextant → maps → harbor / river / estuary / delta / corridor',
    clauses: [
      {
        subjectBranches: ['society/actor', 'artifact/instrument'],
        excludeSubjectWords: ['goalkeeper', 'council', 'archivist', 'librarian', 'curator', 'chronicler', 'mediator', 'lantern', 'caliper', 'chronometer'],
        objectBranches: ['physics/landscape', 'artifact/space'],
        excludeObjectWords: ['monsoon', 'granite', 'basalt'],
      },
    ],
  },
  records: {
    verb: 'records',
    stem: 'society',
    summary: 'archivist / librarian / chronicler / chronicle / ledger → records → tradition / contract / deadline / evidence',
    clauses: [
      {
        subjectBranches: ['society/actor', 'society/artifact', 'artifact/record'],
        excludeSubjectWords: ['goalkeeper', 'council', 'mediator', 'scoreboard', 'cell', 'manuscript', 'codex', 'folio'],
        objectBranches: ['society/norm', 'society/event', 'mind/representation'],
        excludeObjectWords: ['habit', 'sprint'],
      },
    ],
  },
  celebrates: {
    verb: 'celebrates',
    stem: 'society',
    summary: 'council / goalkeeper / archivist / librarian → celebrates → tradition',
    clauses: [
      {
        subjectBranches: ['society/actor'],
        objectBranches: ['society/norm'],
        excludeObjectWords: ['contract'],
      },
    ],
  },
  applauds: {
    verb: 'applauds',
    stem: 'society',
    summary: 'council / archivist / librarian → applauds → goalkeeper / cartographer / tradition',
    clauses: [
      {
        subjectBranches: ['society/actor'],
        excludeSubjectWords: ['goalkeeper', 'cartographer'],
        objectBranches: ['society/actor', 'society/norm'],
        excludeObjectWords: ['council', 'contract'],
      },
    ],
  },
  praises: {
    verb: 'praises',
    stem: 'society',
    summary: 'council / librarian → praises → cartographer / goalkeeper / scholar',
    clauses: [
      {
        subjectBranches: ['society/actor'],
        excludeSubjectWords: ['goalkeeper'],
        objectBranches: ['society/actor', 'mind/agent'],
        excludeObjectWords: ['council'],
      },
    ],
  },
  outperforms: {
    verb: 'outperforms',
    stem: 'society',
    summary: 'algorithm / compiler → outperforms → parser (or goalkeeper vs rival)',
    clauses: [
      {
        subjectBranches: ['artifact/software'],
        excludeSubjectWords: ['schema', 'pipeline', 'database'],
        objectBranches: ['artifact/software'],
        excludeObjectWords: ['schema', 'pipeline', 'database'],
      },
    ],
  },

  // Artifact & Code contracts
  compiles: {
    verb: 'compiles',
    stem: 'artifact',
    summary: 'engineer / pipeline → compiles → schema / kernel / algorithm / parser',
    clauses: [
      {
        subjectBranches: ['artifact/agent', 'artifact/software'],
        excludeSubjectWords: ['database', 'schema', 'algorithm', 'parser', 'kernel'],
        objectBranches: ['artifact/software'],
        excludeObjectWords: ['database', 'pipeline'],
      },
    ],
  },
  parses: {
    verb: 'parses',
    stem: 'artifact',
    summary: 'engineer / compiler / algorithm → parses → schema / phrase / manuscript',
    clauses: [
      {
        subjectBranches: ['artifact/agent', 'artifact/software'],
        excludeSubjectWords: ['database', 'schema', 'kernel', 'pipeline'],
        objectBranches: ['artifact/software', 'language/unit', 'artifact/record'],
        excludeObjectWords: ['compiler', 'kernel', 'database', 'algorithm'],
      },
    ],
  },
  indexes: {
    verb: 'indexes',
    stem: 'artifact',
    summary: 'engineer / database → indexes → manuscript / ledger / schema',
    clauses: [
      {
        subjectBranches: ['artifact/agent', 'artifact/software'],
        excludeSubjectWords: ['schema', 'kernel', 'pipeline', 'compiler', 'parser', 'algorithm'],
        objectBranches: ['artifact/record', 'artifact/software'],
        excludeObjectWords: ['compiler', 'kernel', 'algorithm', 'database', 'parser', 'pipeline'],
      },
    ],
  },
  illuminates: {
    verb: 'illuminates',
    stem: 'artifact',
    summary: 'lantern / star → illuminates → corridor / chamber / observatory / manuscript',
    clauses: [
      {
        subjectBranches: ['artifact/instrument'],
        excludeSubjectWords: ['compass', 'astrolabe'],
        objectBranches: ['artifact/space', 'artifact/record'],
      },
      {
        subjectBranches: ['physics/celestial/star'],
        objectBranches: ['artifact/space'],
      },
    ],
  },
  anchors: {
    verb: 'anchors',
    stem: 'artifact',
    summary: 'schema / kernel / axiom → anchors → pipeline / database (never physical corridor)',
    clauses: [
      {
        subjectBranches: ['artifact/software', 'logic/foundation'],
        excludeSubjectWords: ['parser', 'algorithm', 'pipeline', 'database', 'compiler'],
        objectBranches: ['artifact/software'],
        excludeObjectWords: ['compiler', 'kernel', 'algorithm', 'parser'],
      },
    ],
  },

  // Language contracts
  decodes: {
    verb: 'decodes',
    stem: 'language',
    summary: 'linguist / scholar / parser → decodes → phrase / syntax / lexicon / manuscript',
    clauses: [
      {
        subjectBranches: ['language/agent', 'mind/agent', 'artifact/software'],
        excludeSubjectWords: ['database', 'schema', 'kernel', 'pipeline', 'compiler'],
        objectBranches: ['language/unit', 'language/system', 'artifact/record'],
        excludeObjectWords: ['grammar'],
      },
    ],
  },
  articulates: {
    verb: 'articulates',
    stem: 'language',
    summary: 'linguist / scholar / grammar → articulates → phrase / proposition / inference',
    clauses: [
      {
        subjectBranches: ['language/agent', 'mind/agent', 'language/system'],
        excludeSubjectWords: ['lexicon'],
        objectBranches: ['language/unit', 'logic/derivation'],
        excludeObjectWords: ['tautology'],
      },
    ],
  },
  transmits: {
    verb: 'transmits',
    stem: 'language',
    summary: 'linguist / archivist / lexicon → transmits → phrase / tradition / evidence',
    clauses: [
      {
        subjectBranches: ['language/agent', 'society/actor', 'language/system'],
        excludeSubjectWords: ['goalkeeper', 'cartographer', 'council', 'mediator', 'syntax', 'morphology', 'semantics', 'pragmatics', 'prosody'],
        objectBranches: ['language/unit', 'society/norm', 'mind/representation'],
        excludeObjectWords: ['habit', 'contract'],
      },
    ],
  },
  validates: {
    verb: 'validates',
    stem: 'logic',
    summary: 'validator / scholar / engineer / axiom → validates → derivation / theorem / schema',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'artifact/agent', 'artifact/software', 'logic/foundation'],
        excludeSubjectWords: ['database', 'pipeline', 'schema', 'runtime', 'debugger', 'tokenizer', 'node', 'bandwidth', 'telemetry'],
        objectBranches: ['logic/derivation', 'mathematics/structure', 'artifact/software'],
        excludeObjectWords: ['symmetry', 'bandwidth', 'telemetry'],
      },
    ],
  },
  derives: {
    verb: 'derives',
    stem: 'mathematics',
    summary: 'scholar / theorist / analyst / axiom → derives → theorem / lemma / corollary / equation / identity',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'logic/foundation'],
        objectBranches: ['mathematics/structure', 'mathematics/object', 'logic/derivation'],
        excludeObjectWords: ['symmetry', 'tautology', 'node'],
      },
    ],
  },
  emits: {
    verb: 'emits',
    stem: 'physics',
    summary: 'star / quasar / pulsar / lantern → emits → photon',
    clauses: [
      {
        subjectBranches: ['physics/celestial/star'],
        objectBranches: ['physics/quantum-field'],
        excludeObjectWords: ['electron', 'proton', 'neutron', 'plasma', 'field'],
      },
      {
        subjectBranches: ['artifact/instrument'],
        excludeSubjectWords: ['compass', 'astrolabe', 'sextant', 'chronometer', 'caliper'],
        objectBranches: ['physics/quantum-field'],
        excludeObjectWords: ['electron', 'proton', 'neutron', 'plasma', 'field'],
      },
    ],
  },
  absorbs: {
    verb: 'absorbs',
    stem: 'chemistry',
    summary: 'leaf / root / chlorophyll / crystal / mineral → absorbs → photon / water / carbon / oxygen',
    clauses: [
      {
        subjectBranches: ['biology/botanical', 'biology/molecular/structure'],
        excludeSubjectWords: ['genome', 'chromosome', 'protein', 'myelin', 'collagen', 'cellulose', 'spore', 'pollen'],
        objectBranches: ['physics/quantum-field', 'chemistry/substance/mixture'],
        excludeObjectWords: ['electron', 'proton', 'neutron', 'plasma', 'field', 'emulsion'],
      },
      {
        subjectBranches: ['chemistry/material/solid'],
        excludeSubjectWords: ['glass', 'quartz', 'alloy', 'copper', 'iron', 'aluminum', 'ice'],
        objectBranches: ['chemistry/substance/mixture'],
        excludeObjectWords: ['steam', 'oil', 'mercury'],
      },
    ],
  },
  encodes: {
    verb: 'encodes',
    stem: 'artifact',
    summary: 'engineer / architect / compiler / tokenizer / genome → encodes → schema / phrase / protein',
    clauses: [
      {
        subjectBranches: ['artifact/agent', 'artifact/software'],
        excludeSubjectWords: ['database', 'schema', 'kernel', 'pipeline', 'validator', 'debugger', 'node', 'bandwidth', 'telemetry'],
        objectBranches: ['artifact/software', 'language/unit'],
        excludeObjectWords: ['compiler', 'kernel', 'database', 'algorithm', 'bandwidth', 'telemetry'],
      },
      {
        subjectBranches: ['biology/molecular/structure'],
        excludeSubjectWords: ['membrane', 'protein', 'cellulose', 'chlorophyll', 'myelin', 'collagen'],
        objectBranches: ['biology/molecular/structure'],
        excludeObjectWords: ['genome', 'chromosome', 'membrane', 'cellulose', 'chlorophyll', 'myelin', 'collagen'],
      },
    ],
  },
  refines: {
    verb: 'refines',
    stem: 'mind',
    summary: 'scholar / theorist / analyst / engineer → refines → hypothesis / theorem / algorithm / schema',
    clauses: [
      {
        subjectBranches: ['mind/agent', 'artifact/agent'],
        objectBranches: ['logic/foundation', 'logic/derivation', 'mathematics/structure', 'artifact/software'],
        excludeObjectWords: ['tautology', 'symmetry', 'bandwidth', 'telemetry'],
      },
    ],
  },
};

export const MODIFIER_BRANCH_CONTRACTS: Record<string, ModifierBranchContract> = {
  // Logic modifiers
  deductive: {
    adjective: 'deductive',
    stem: 'logic',
    allowedBranches: ['logic/foundation', 'logic/derivation'],
    excludeWords: ['tautology'],
    note: 'Applies to deductive premises, syllogisms, inferences, and propositions.',
  },
  consistent: {
    adjective: 'consistent',
    stem: 'logic',
    allowedBranches: ['logic/foundation', 'logic/derivation', 'mathematics/structure'],
    excludeWords: ['contradiction', 'tautology', 'symmetry'],
    note: 'Never modifies "contradiction".',
  },
  axiomatic: {
    adjective: 'axiomatic',
    stem: 'logic',
    allowedBranches: ['logic/foundation', 'mathematics/structure'],
    excludeWords: ['symmetry'],
    note: 'Scoped to foundational premises and theorems.',
  },
  coherent: {
    adjective: 'coherent',
    stem: 'logic',
    allowedBranches: ['logic/foundation', 'logic/derivation', 'mathematics/structure', 'language/system'],
    excludeWords: ['contradiction', 'tautology'],
    note: 'Never modifies "contradiction".',
  },
  verifiable: {
    adjective: 'verifiable',
    stem: 'logic',
    allowedBranches: ['logic/derivation', 'mathematics/structure', 'artifact/software'],
    excludeWords: ['contradiction', 'tautology', 'symmetry'],
    note: 'Applies to testable inferences, theorems, and formal software.',
  },

  // Mathematics modifiers
  linear: {
    adjective: 'linear',
    stem: 'mathematics',
    allowedBranches: ['mathematics/object'],
    excludeWords: ['integral', 'manifold'],
    note: 'Scoped to linear equations and matrices.',
  },
  continuous: {
    adjective: 'continuous',
    stem: 'mathematics',
    allowedBranches: ['mathematics/object'],
    excludeWords: ['matrix', 'equation'],
    note: 'Scoped to continuous manifolds and integrals.',
  },
  geometric: {
    adjective: 'geometric',
    stem: 'mathematics',
    allowedBranches: ['mathematics/object', 'mathematics/structure'],
    excludeWords: ['theorem', 'equation', 'integral'],
    note: 'Scoped to geometric manifolds, symmetries, and matrices.',
  },
  flawless: {
    adjective: 'flawless',
    stem: 'mathematics',
    allowedBranches: ['mathematics/structure', 'logic/derivation', 'artifact/software'],
    excludeWords: ['contradiction', 'tautology'],
    note: 'Scoped to formal proofs, invariants, and clean software.',
  },

  // Physics modifiers
  kinetic: {
    adjective: 'kinetic',
    stem: 'physics',
    allowedBranches: ['physics/force-quantity', 'physics/quantum-field', 'physics/optics-instrument'],
    excludeWords: ['gravity', 'entropy', 'silence', 'prism', 'photon'],
    note: 'Scoped to moving mass/energy carriers (momentum, electron, pendulum).',
  },
  gravitational: {
    adjective: 'gravitational',
    stem: 'physics',
    allowedBranches: ['physics/celestial/body'],
    note: 'Tightly scoped; avoids attaching loosely to unrelated solids or light.',
  },
  radiant: {
    adjective: 'radiant',
    stem: 'physics',
    allowedBranches: ['physics/celestial/star'],
    note: 'Scoped to radiative sources (star) — avoids "radiates the radiant photon".',
  },
  harmonic: {
    adjective: 'harmonic',
    stem: 'physics',
    allowedBranches: ['physics/optics-instrument'],
    excludeWords: ['prism'],
    note: 'Scoped to oscillators (pendulum) — never "harmonic granite".',
  },
  glacial: {
    adjective: 'glacial',
    stem: 'physics',
    allowedBranches: ['physics/landscape/force', 'physics/landscape/solid'],
    excludeWords: ['monsoon', 'glacier'],
    note: 'Scoped to cold landforms (river, granite) — blocks redundant "glacial glacier".',
  },
  weathered: {
    adjective: 'weathered',
    stem: 'physics',
    allowedBranches: ['physics/landscape/solid', 'artifact/space'],
    excludeWords: ['chamber'],
    note: 'Scoped to exposed stone (granite) and enduring exterior observatories.',
  },
  steady: {
    adjective: 'steady',
    stem: 'shared',
    allowedBranches: ['physics/force-quantity', 'physics/landscape/force', 'physics/optics-instrument'],
    excludeWords: ['entropy', 'silence', 'prism', 'monsoon'],
    note: 'Scoped to steady flow, momentum, or oscillation.',
  },
  fractured: {
    adjective: 'fractured',
    stem: 'shared',
    allowedBranches: ['physics/landscape/solid', 'chemistry/material/solid'],
    note: 'Scoped to brittle/solid materials (granite, crystal, mineral, glass).',
  },

  // Chemistry modifiers
  molecular: {
    adjective: 'molecular',
    stem: 'chemistry',
    allowedBranches: ['chemistry/substance/compound', 'chemistry/material/solid'],
    excludeWords: ['glass', 'mineral'],
    note: 'Licensed for molecular compounds/crystals — never "molecular reagent".',
  },
  crystalline: {
    adjective: 'crystalline',
    stem: 'chemistry',
    allowedBranches: ['chemistry/material/solid'],
    excludeWords: ['glass', 'wood', 'iron', 'aluminum', 'cork'],
    note: 'Licensed for crystalline solids (mineral, polymer, ice, quartz) — never glass, wood, or bare metals.',
  },
  reactive: {
    adjective: 'reactive',
    stem: 'chemistry',
    allowedBranches: ['chemistry/substance/agent', 'chemistry/substance/compound', 'chemistry/particle'],
    excludeWords: ['catalyst'],
    note: 'Applies to reagents, compounds, molecules, atoms, and isotopes.',
  },
  covalent: {
    adjective: 'covalent',
    stem: 'chemistry',
    allowedBranches: ['chemistry/substance/compound'],
    note: 'Applies strictly to covalently bonded compounds (molecule, compound, polymer).',
  },

  // Biology modifiers
  cellular: {
    adjective: 'cellular',
    stem: 'biology',
    allowedBranches: ['biology/molecular/catalyst', 'biology/molecular/structure'],
    excludeWords: ['genome', 'protein'],
    note: 'Scoped strictly to cellular machinery (membrane, enzyme).',
  },
  genetic: {
    adjective: 'genetic',
    stem: 'biology',
    allowedBranches: ['biology/general', 'biology/botanical'],
    excludeWords: ['root'],
    note: 'Scoped to living organisms and seeds — avoids "genetic genome" and "genetic root".',
  },
  organic: {
    adjective: 'organic',
    stem: 'biology',
    allowedBranches: [
      'biology/molecular/structure',
      'biology/molecular/fuel',
      'biology/botanical',
      'chemistry/substance/compound',
    ],
    excludeWords: ['genome'],
    note: 'Scoped to organic molecules, substrates, and plant parts.',
  },
  symbiotic: {
    adjective: 'symbiotic',
    stem: 'biology',
    allowedBranches: ['biology/general', 'biology/botanical'],
    excludeWords: ['seed'],
    note: 'Scoped to living wholes and roots — never "symbiotic penguin".',
  },

  // Mind modifiers
  cognitive: {
    adjective: 'cognitive',
    stem: 'mind',
    allowedBranches: ['mind/faculty', 'mind/representation'],
    excludeWords: ['evidence'],
    note: 'Applies to mental faculties and habits.',
  },
  attentive: {
    adjective: 'attentive',
    stem: 'mind',
    allowedBranches: ['mind/agent', 'society/actor', 'language/agent', 'physics/observer', 'artifact/agent'],
    excludeWords: ['council'],
    note: 'Applies strictly to conscious human agents.',
  },
  perceptual: {
    adjective: 'perceptual',
    stem: 'mind',
    allowedBranches: ['mind/representation'],
    excludeWords: ['habit'],
    note: 'Avoids redundant "perceptual attention perceives the perceptual perception".',
  },
  reflective: {
    adjective: 'reflective',
    stem: 'mind',
    allowedBranches: ['mind/agent', 'mind/faculty'],
    excludeWords: ['attention', 'perception', 'memory'],
    note: 'Scoped to reflective scholars and minds.',
  },
  methodical: {
    adjective: 'methodical',
    stem: 'mind',
    allowedBranches: ['mind/agent', 'society/actor', 'language/agent', 'physics/observer', 'artifact/agent'],
    excludeWords: ['council'],
    note: 'Human temperament modifier.',
  },
  diligent: {
    adjective: 'diligent',
    stem: 'mind',
    allowedBranches: ['mind/agent', 'society/actor', 'language/agent', 'physics/observer', 'artifact/agent'],
    excludeWords: ['council'],
    note: 'Human temperament modifier.',
  },
  observant: {
    adjective: 'observant',
    stem: 'mind',
    allowedBranches: ['mind/agent', 'society/actor', 'language/agent', 'physics/observer', 'artifact/agent'],
    excludeWords: ['council'],
    note: 'Human temperament modifier.',
  },
  patient: {
    adjective: 'patient',
    stem: 'mind',
    allowedBranches: ['mind/agent', 'society/actor', 'language/agent', 'physics/observer', 'artifact/agent'],
    excludeWords: ['council'],
    note: 'Human temperament modifier.',
  },
  brilliant: {
    adjective: 'brilliant',
    stem: 'mind',
    allowedBranches: ['mind/agent', 'mathematics/structure', 'logic/derivation'],
    excludeWords: ['symmetry', 'tautology'],
    note: 'Earnest appraisal for scholars, theorems, and inferences.',
  },

  // Society modifiers
  civic: {
    adjective: 'civic',
    stem: 'society',
    allowedBranches: ['society/institution', 'society/norm', 'society/actor'],
    excludeWords: ['goalkeeper', 'cartographer'],
    note: 'Strictly scoped to civic institutions, norms, and councils.',
  },
  collective: {
    adjective: 'collective',
    stem: 'society',
    allowedBranches: ['society/institution', 'society/norm', 'society/actor'],
    excludeWords: ['goalkeeper', 'cartographer', 'archivist', 'librarian'],
    note: 'Strictly scoped to collective norms, institutions, and councils.',
  },
  historical: {
    adjective: 'historical',
    stem: 'society',
    allowedBranches: ['society/institution', 'society/norm', 'society/artifact', 'artifact/record'],
    excludeWords: ['spreadsheet', 'scoreboard'],
    note: 'Applies to historical archives, traditions, chronicles, and manuscripts.',
  },
  quiet: {
    adjective: 'quiet',
    stem: 'shared',
    allowedBranches: ['physics/landscape/space', 'society/institution', 'artifact/space'],
    excludeWords: ['institution'],
    note: 'Spatial calm (harbor, horizon, archive, library, chamber, corridor).',
  },
  silent: {
    adjective: 'silent',
    stem: 'shared',
    allowedBranches: ['physics/landscape/space', 'artifact/space'],
    note: 'Spatial silence (harbor, horizon, corridor, chamber) — never "silent silence".',
  },
  ancient: {
    adjective: 'ancient',
    stem: 'shared',
    allowedBranches: [
      'physics/celestial',
      'physics/landscape/solid',
      'physics/landscape/force',
      'artifact/record',
      'artifact/instrument',
      'society/norm',
    ],
    excludeWords: ['monsoon', 'contract', 'lantern'],
    note: 'Applies to enduring stars, planets, granite, rivers, manuscripts, and traditions.',
  },
  heroic: {
    adjective: 'heroic',
    stem: 'society',
    allowedBranches: ['society/actor', 'society/event'],
    excludeWords: ['council', 'deadline', 'meeting'],
    note: 'Sports/heroic appraisal.',
  },
  inspirational: {
    adjective: 'inspirational',
    stem: 'society',
    allowedBranches: ['mind/agent', 'society/actor'],
    excludeWords: ['council'],
    note: 'Human appraisal.',
  },
  unscheduled: {
    adjective: 'unscheduled',
    stem: 'society',
    allowedBranches: ['society/event', 'society/disruption', 'artifact/failure'],
    note: 'Scoped to meetings, delays, outages, and disruptions.',
  },

  // Artifact & Language modifiers
  deterministic: {
    adjective: 'deterministic',
    stem: 'artifact',
    allowedBranches: ['artifact/software', 'logic/derivation'],
    excludeWords: ['tautology'],
    note: 'Applies to software systems and formal derivations.',
  },
  recursive: {
    adjective: 'recursive',
    stem: 'artifact',
    allowedBranches: ['artifact/software', 'language/system'],
    excludeWords: ['database', 'lexicon'],
    note: 'Applies to recursive algorithms, parsers, schemas, and grammars.',
  },
  brass: {
    adjective: 'brass',
    stem: 'artifact',
    allowedBranches: ['artifact/instrument'],
    note: 'Scoped strictly to archival brass instruments (compass, astrolabe, lantern) — never "brass prism".',
  },
  broken: {
    adjective: 'broken',
    stem: 'artifact',
    allowedBranches: ['artifact/failure'],
    note: 'Scoped strictly to failure states.',
  },
  syntactic: {
    adjective: 'syntactic',
    stem: 'language',
    allowedBranches: ['language/system', 'language/unit', 'artifact/software'],
    excludeWords: ['syntax', 'lexicon', 'database', 'kernel', 'compiler', 'pipeline', 'algorithm', 'bandwidth', 'telemetry'],
    note: 'Avoids redundant "syntactic syntax".',
  },
  rigorous: {
    adjective: 'rigorous',
    stem: 'logic',
    allowedBranches: ['logic/foundation', 'logic/derivation', 'mathematics/structure'],
    excludeWords: ['tautology', 'symmetry'],
    note: 'Scoped to formal proofs, premises, theorems, and derivations.',
  },
  empirical: {
    adjective: 'empirical',
    stem: 'mind',
    allowedBranches: ['mind/representation', 'logic/foundation', 'chemistry/process'],
    excludeWords: ['habit', 'belief'],
    note: 'Scoped to testable hypotheses, evidence, and experimental processes.',
  },
  thermal: {
    adjective: 'thermal',
    stem: 'physics',
    allowedBranches: ['physics/force-quantity', 'physics/landscape/force', 'chemistry/process'],
    excludeWords: ['silence', 'gravity', 'momentum', 'voltage', 'resistance', 'frequency', 'wavelength', 'inertia', 'friction', 'velocity', 'torque', 'current', 'power'],
    note: 'Scoped to thermal energy, magma, combustion, and entropy.',
  },
  aqueous: {
    adjective: 'aqueous',
    stem: 'chemistry',
    allowedBranches: ['chemistry/substance/mixture', 'chemistry/substance/agent', 'chemistry/material/solid'],
    excludeWords: ['glass', 'copper', 'alloy', 'quartz', 'graphite', 'catalyst', 'iron', 'aluminum', 'ice', 'steam', 'wood', 'oil', 'ethanol', 'mercury', 'cork'],
    note: 'Scoped to water-based solutions, emulsions, seawater, and precipitates.',
  },
  modular: {
    adjective: 'modular',
    stem: 'artifact',
    allowedBranches: ['artifact/software', 'artifact/hardware'],
    excludeWords: ['bandwidth', 'telemetry', 'cell'],
    note: 'Scoped to engineered software and hardware systems.',
  },
  lexical: {
    adjective: 'lexical',
    stem: 'language',
    allowedBranches: ['language/system', 'language/unit'],
    excludeWords: ['lexicon', 'prosody'],
    note: 'Scoped to lexical roots, morphemes, prefixes, suffixes, and systems.',
  },
};

export function matchesBranchPrefix(
  wordBranch: string | undefined,
  allowedPrefixes: string[]
): boolean {
  if (!wordBranch) return false;
  return allowedPrefixes.some(
    (prefix) => wordBranch === prefix || wordBranch.startsWith(`${prefix}/`)
  );
}

export function getVerbPreposition(verbWord: string): string | undefined {
  return VERB_FRAME_CONTRACTS[verbWord]?.preposition;
}

export function checkPilotVerbContract(
  subj: WordEntry,
  verb: WordEntry,
  obj: WordEntry
): { handled: boolean; ok: boolean; preposition?: string; reason?: string } {
  const contract = VERB_FRAME_CONTRACTS[verb.word];
  if (!contract) {
    return { handled: false, ok: true };
  }

  for (const clause of contract.clauses) {
    const subjMatch =
      matchesBranchPrefix(subj.wordBranch, clause.subjectBranches) &&
      !(clause.excludeSubjectWords?.includes(subj.word) ?? false);
    const objMatch =
      matchesBranchPrefix(obj.wordBranch, clause.objectBranches) &&
      !(clause.excludeObjectWords?.includes(obj.word) ?? false);

    if (subjMatch && objMatch) {
      return {
        handled: true,
        ok: true,
        preposition: clause.preposition ?? contract.preposition,
      };
    }
  }

  return {
    handled: true,
    ok: false,
    reason: `Blocked by frame contract: ${contract.summary}`,
  };
}

export function checkPilotModifierContract(
  adj: WordEntry,
  noun: WordEntry
): { handled: boolean; ok: boolean; reason?: string } {
  const contract = MODIFIER_BRANCH_CONTRACTS[adj.word];
  if (!contract) {
    return { handled: false, ok: true };
  }

  if (contract.excludeWords?.includes(noun.word)) {
    return { handled: true, ok: false, reason: contract.note };
  }

  if (!matchesBranchPrefix(noun.wordBranch, contract.allowedBranches)) {
    return { handled: true, ok: false, reason: contract.note };
  }

  return { handled: true, ok: true };
}

export function getWordBranchMeta(branch: string | undefined): WordBranchMeta | undefined {
  if (!branch) return undefined;
  return WORD_SUBTREE_META[branch];
}

export function getSubTreeContractsForStem(stem: LogicDomain): {
  verbContracts: VerbFrameContract[];
  modifierContracts: ModifierBranchContract[];
} {
  return {
    verbContracts: Object.values(VERB_FRAME_CONTRACTS).filter((c) => c.stem === stem),
    modifierContracts: Object.values(MODIFIER_BRANCH_CONTRACTS).filter(
      (c) => c.stem === stem
    ),
  };
}

export function groupWordsBySubTree(
  stem: LogicDomain,
  words: WordEntry[]
): Array<{ meta: WordBranchMeta; words: WordEntry[] }> {
  const branchMap = new Map<string, WordEntry[]>();
  for (const w of words) {
    if (w.pos !== 'noun' || !w.wordBranch) continue;
    const list = branchMap.get(w.wordBranch) ?? [];
    list.push(w);
    branchMap.set(w.wordBranch, list);
  }

  const ordered: Array<{ meta: WordBranchMeta; words: WordEntry[] }> = [];
  for (const [path, meta] of Object.entries(WORD_SUBTREE_META)) {
    if (meta.stem !== stem) continue;
    const list = branchMap.get(path) ?? [];
    if (list.length > 0) {
      ordered.push({ meta, words: list });
    }
  }
  return ordered;
}
