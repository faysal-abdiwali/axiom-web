import type {
  ConceptFacets,
  ConceptNode,
  FrameEvaluationResult,
  LogicDomain,
  ModalityStamp,
  ResolvedCapability,
  ResolvedConceptProfile,
  SemanticClass,
  SemanticFrame,
  StemBranchItem,
  WordEntry,
} from './types';

export interface LogicStemNode {
  id: LogicDomain;
  label: string;
  shortLabel: string;
  parent: LogicDomain; // Canonical single parent; 'logic' points to itself
  dependsOn: LogicDomain[]; // Prerequisites (never confer is_a inheritance)
  children: LogicDomain[];
  depth: number;
  groundingPrinciple: string;
  scopeSummary: string;
  cannotBeAlteredBy: string;
  branches: StemBranchItem[];
}

export const MODALITY_STAMPS: Array<{
  id: ModalityStamp;
  label: string;
  shortTag: string;
  description: string;
}> = [
  {
    id: 'fact',
    label: 'Fact',
    shortTag: 'FACT',
    description: 'Verified literal assertion licensed by settled stem laws and resolved concept capabilities.',
  },
  {
    id: 'hypothesis',
    label: 'Hypothesis',
    shortTag: 'HYPOTHESIS',
    description: 'Testable inference or unconfirmed candidate derived consistently without violating upstream laws.',
  },
  {
    id: 'fiction',
    label: 'Fiction',
    shortTag: 'FICTION',
    description: 'Counterfactual world-frame where specific capability gates (e.g. flightless birds flying) are suspended by stamp.',
  },
  {
    id: 'metaphor',
    label: 'Metaphor',
    shortTag: 'METAPHOR',
    description: 'Intentional cross-stem structural bridge mapped along shared relations without confusing literal truth.',
  },
  {
    id: 'contested',
    label: 'Contested',
    shortTag: 'CONTESTED',
    description: 'Active unresolved scientific or philosophical branches preserved side-by-side (e.g. bounded-past vs no-boundary vs eternal-past).',
  },
  {
    id: 'conflict',
    label: 'Conflict',
    shortTag: 'CONFLICT',
    description: 'Explicit contradiction or override collision surfaced by the rule gate rather than silently erased.',
  },
];

export const LOGIC_TREE_ORDER: LogicDomain[] = [
  'logic',
  'mathematics',
  'physics',
  'chemistry',
  'biology',
  'mind',
  'society',
  'artifact',
  'language',
];

export const LOGIC_TREE: Record<LogicDomain, LogicStemNode> = {
  logic: {
    id: 'logic',
    label: 'Pure Logic',
    shortLabel: 'Logic',
    parent: 'logic',
    dependsOn: [],
    children: ['mathematics'],
    depth: 0,
    groundingPrinciple:
      'ROOT — laws only, no empirical facts. Logic rests upon Logic; the illogical is nothing.',
    scopeSummary:
      'Identity, non-contradiction, excluded middle, substitution, and valid inference before counting begins.',
    cannotBeAlteredBy: 'Nothing downstream can ever violate or suspend a pure logical law.',
    branches: [
      {
        id: 'logic-identity',
        label: 'identity',
        kind: 'law',
        status: 'law',
        formula: 'a = a',
        note: 'Every entity is identical to itself across all stems.',
      },
      {
        id: 'logic-non-contradiction',
        label: 'non-contradiction',
        kind: 'law',
        status: 'law',
        formula: '¬(p ∧ ¬p)',
        note: 'A proposition and its negation cannot both hold in the same respect.',
      },
      {
        id: 'logic-excluded-middle',
        label: 'excluded-middle',
        kind: 'law',
        status: 'law',
        formula: 'p ∨ ¬p',
        note: 'Classical bivalence across settled truth assignments.',
      },
      {
        id: 'logic-substitution',
        label: 'substitution',
        kind: 'law',
        status: 'law',
        formula: 'a = b → P(a) → P(b)',
        note: 'Identical terms preserve truth under predicate substitution.',
      },
    ],
  },
  mathematics: {
    id: 'mathematics',
    label: 'Mathematics',
    shortLabel: 'Math',
    parent: 'logic',
    dependsOn: ['logic'],
    children: ['physics'],
    depth: 1,
    groundingPrinciple:
      'Depends on Pure Logic. Counting begins only at plurality (∃a ∃b, a ≠ b); undefined exits never fabricate infinity.',
    scopeSummary:
      'Foundation (plurality, domain-exit), Number (ℕ, ℤ, ℚ, ℝ), Structure, Space & Change, Probability, Proof.',
    cannotBeAlteredBy: 'Physical, biological, or social laws cannot alter mathematical proof.',
    branches: [
      {
        id: 'math-foundation',
        label: 'foundation',
        kind: 'branch',
        status: 'law',
        note: 'Constructive arithmetic entry and strict boundary guards.',
        children: [
          {
            id: 'math-plurality',
            label: 'plurality',
            kind: 'law',
            status: 'law',
            formula: '∃a ∃b , a ≠ b',
            note: 'Counting begins HERE — distinction enables cardinality.',
          },
          {
            id: 'math-domain-exit',
            label: 'domain-exit',
            kind: 'law',
            status: 'law',
            formula: 'x / 0 → undefined (never ∞)',
            note: 'Enforced literally in AST reduction: division by zero halts cleanly.',
          },
        ],
      },
      {
        id: 'math-number',
        label: 'number',
        kind: 'branch',
        status: 'settled',
        note: 'natural (ℕ counting), integer (ℤ directed count), rational (ℚ ratio), real (ℝ continuum).',
      },
      {
        id: 'math-structure',
        label: 'structure',
        kind: 'concept',
        status: 'settled',
        note: 'Groups, rings, linear spaces, matrices, and invariance.',
      },
      {
        id: 'math-space-change',
        label: 'space-and-change',
        kind: 'concept',
        status: 'settled',
        note: 'Geometry, manifolds, derivatives, and integrals.',
      },
      {
        id: 'math-probability',
        label: 'probability',
        kind: 'concept',
        status: 'settled',
        note: 'Measure-grounded likelihood and stochastic calibration.',
      },
      {
        id: 'math-proof',
        label: 'proof',
        kind: 'concept',
        status: 'law',
        note: 'Syntactic derivation chains verifying theorem closure.',
      },
    ],
  },
  physics: {
    id: 'physics',
    label: 'Physics',
    shortLabel: 'Physics',
    parent: 'mathematics',
    dependsOn: ['mathematics'],
    children: ['chemistry', 'artifact'],
    depth: 2,
    groundingPrinciple:
      'Depends on Mathematics. Separates settled thermodynamics and expansion measurements from contested cosmological origins.',
    scopeSummary:
      'Quantity, motion, interaction, matter & field, thermodynamics [settled], and cosmology [contested origin branches preserved].',
    cannotBeAlteredBy: 'Chemistry, biology, or institutions cannot suspend physical invariants.',
    branches: [
      { id: 'phys-quantity', label: 'quantity', kind: 'concept', status: 'settled', note: 'Dimensional units, scalars, vectors.' },
      { id: 'phys-motion', label: 'motion', kind: 'concept', status: 'settled', note: 'Kinematics, inertia, orbits, momentum.' },
      { id: 'phys-interaction', label: 'interaction', kind: 'concept', status: 'settled', note: 'Gravitation, electromagnetism, refraction, radiation.' },
      { id: 'phys-matter-field', label: 'matter-and-field', kind: 'concept', status: 'settled', note: 'Photons, electrons, wavefields.' },
      {
        id: 'phys-thermo',
        label: 'thermodynamics',
        kind: 'concept',
        status: 'settled',
        note: 'Conservation of energy and entropy gradients.',
      },
      {
        id: 'phys-cosmology',
        label: 'cosmology',
        kind: 'branch',
        status: 'contested',
        note: 'expansion, background-radiation & light-elements [settled] alongside origin-of-manifold [contested].',
        contestedBranches: [
          {
            id: 'cosmo-bounded-past',
            label: 'bounded-past',
            claim: 'Past-finite classical manifold terminating at an initial boundary.',
            status: 'contested',
            objection: 'General relativity singularity signals breakdown of smooth metric description.',
            reply: 'Quantum-gravity boundary condition resolves singularity without classical collapse [status: open].',
          },
          {
            id: 'cosmo-no-boundary',
            label: 'no-boundary',
            claim: 'Euclidean-to-Lorentzian compact geometry with smooth finite past and no sharp edge.',
            status: 'contested',
          },
          {
            id: 'cosmo-eternal-past',
            label: 'eternal-past',
            claim: 'Geodesically past-complete bounce, eternal inflation, or cyclic manifold.',
            status: 'contested',
          },
        ],
      },
    ],
  },
  chemistry: {
    id: 'chemistry',
    label: 'Chemistry',
    shortLabel: 'Chemistry',
    parent: 'physics',
    dependsOn: ['physics'],
    children: ['biology'],
    depth: 3,
    groundingPrinciple:
      'Depends on Physics. Materials encode contextual licences rather than rigid universal flags (glass ← brittle is licensed per state).',
    scopeSummary:
      'Element, bond, reaction, compound, and materials (glass, crystal, polymer, solvent, catalyst).',
    cannotBeAlteredBy: 'Biological or social claims cannot override atomic valence or reaction kinetics.',
    branches: [
      { id: 'chem-element', label: 'element', kind: 'concept', status: 'settled', note: 'Atomic species and isotopes.' },
      { id: 'chem-bond', label: 'bond', kind: 'concept', status: 'settled', note: 'Covalent, ionic, metallic sharing.' },
      { id: 'chem-reaction', label: 'reaction', kind: 'concept', status: 'settled', note: 'Catalysis, oxidation, dissolution, equilibrium.' },
      { id: 'chem-compound', label: 'compound', kind: 'concept', status: 'settled', note: 'Molecules, reagents, solvents.' },
      {
        id: 'chem-materials',
        label: 'materials',
        kind: 'concept',
        status: 'contextual',
        note: 'glass ← brittle: True (contextual licence under impact, not universal flag; tempered/molten states differ).',
      },
    ],
  },
  biology: {
    id: 'biology',
    label: 'Biology',
    shortLabel: 'Biology',
    parent: 'chemistry',
    dependsOn: ['chemistry'],
    children: ['mind'],
    depth: 4,
    groundingPrinciple:
      'Depends on Chemistry. Separates Taxon (is_a), Anatomy (part_of), and Physiology/Facets with defeasible overrides (penguin is_a bird, but flipper overrides fly at depth 0).',
    scopeSummary:
      'Molecule of life, cell, organism (taxon/anatomy/physiology), animal facets, ecology, and medicine [depends_on: biology & mind].',
    cannotBeAlteredBy: 'Psychology or law cannot alter cellular biochemistry or anatomical function.',
    branches: [
      { id: 'bio-mol', label: 'molecule-of-life', kind: 'concept', status: 'settled', note: 'Enzymes, genomes, proteins, nucleic acids.' },
      { id: 'bio-cell', label: 'cell', kind: 'concept', status: 'settled', note: 'Membranes, transcription, metabolism.' },
      {
        id: 'bio-organism',
        label: 'organism',
        kind: 'branch',
        status: 'settled',
        note: 'Orthogonal separation: taxon (clade) vs anatomy (part_of) vs physiology (process).',
        children: [
          {
            id: 'bio-anat-feathered-wing',
            label: 'anatomy: wing.feathered-wing → fly',
            kind: 'concept',
            status: 'settled',
            note: 'Licences powered aerial flight for feathered birds.',
          },
          {
            id: 'bio-anat-membranous-wing',
            label: 'anatomy: wing.membranous-wing → fly',
            kind: 'concept',
            status: 'settled',
            note: 'Licences powered flight independently under mammal/bat.',
          },
          {
            id: 'bio-anat-flipper',
            label: 'anatomy: flipper → swim, NOT flight',
            kind: 'concept',
            status: 'settled',
            note: 'Hydrodynamic wing modification; revokes flight capability.',
          },
          {
            id: 'bio-anat-gill',
            label: 'anatomy: gill → respire-underwater',
            kind: 'concept',
            status: 'settled',
            note: 'Aquatic gas exchange licence.',
          },
        ],
      },
      {
        id: 'bio-animal',
        label: 'animal [facets + defeasible overrides]',
        kind: 'facet',
        status: 'settled',
        note: 'Facets: habitat, locomotion, diet, thermy, reproduction. Penguin inherits bird → overrides {fly} to {swim, walk} at override-depth: 0.',
      },
      { id: 'bio-ecology', label: 'ecology', kind: 'concept', status: 'settled', note: 'Symbiosis, trophic webs, habitats.' },
      {
        id: 'bio-medicine',
        label: 'medicine',
        kind: 'multi_parent',
        dependsOn: ['biology', 'mind'],
        status: 'settled',
        note: 'Multi-parent prerequisite [depends_on: biology AND mind] — prerequisite link only, never inherits anatomy.',
      },
    ],
  },
  mind: {
    id: 'mind',
    label: 'Mind & Cognition',
    shortLabel: 'Mind',
    parent: 'biology',
    dependsOn: ['biology'],
    children: ['society', 'language'],
    depth: 5,
    groundingPrinciple:
      'Depends on Biology. Explains perception, memory, emotion, reasoning, and the human language faculty.',
    scopeSummary:
      'Perception, memory, emotion, attention, reasoning, inquiry, and cognitive agents (scholar, archivist, linguist).',
    cannotBeAlteredBy: 'Institutions and customs coordinate minds, while cognition remains grounded in biology.',
    branches: [
      { id: 'mind-perception', label: 'perception', kind: 'concept', status: 'settled', note: 'Sensory decoding and observation.' },
      { id: 'mind-memory', label: 'memory', kind: 'concept', status: 'settled', note: 'Encoding, recall, consolidation.' },
      { id: 'mind-emotion', label: 'emotion', kind: 'concept', status: 'settled', note: 'Affective valence and appraisal.' },
      { id: 'mind-reasoning', label: 'reasoning', kind: 'concept', status: 'settled', note: 'Inference, attention, interpretation.' },
      { id: 'mind-language-faculty', label: 'language-faculty', kind: 'concept', status: 'settled', note: 'Mental recursion and syntactic capacity.' },
    ],
  },
  society: {
    id: 'society',
    label: 'Society & Institutions',
    shortLabel: 'Society',
    parent: 'mind',
    dependsOn: ['mind'],
    children: ['artifact'],
    depth: 6,
    groundingPrinciple:
      'Depends on Mind. Organizes collective norms, institutions, exchange, contracts, and statutory law.',
    scopeSummary:
      'Person & group, norm, exchange, institution, contract, council, archive, library, and law.',
    cannotBeAlteredBy: 'Social norms govern collective life without rewriting physical or logical axioms.',
    branches: [
      { id: 'soc-group', label: 'person-and-group', kind: 'concept', status: 'settled', note: 'Citizens, councils, librarians, archivists.' },
      { id: 'soc-norm', label: 'norm', kind: 'concept', status: 'settled', note: 'Shared conventions, traditions, expectations.' },
      { id: 'soc-exchange', label: 'exchange', kind: 'concept', status: 'settled', note: 'Currency, contracts, ledgers.' },
      { id: 'soc-institution', label: 'institution', kind: 'concept', status: 'settled', note: 'Libraries, archives, courts, councils.' },
      { id: 'soc-law', label: 'law', kind: 'concept', status: 'settled', note: 'Codified governance distinct from natural physics laws.' },
    ],
  },
  artifact: {
    id: 'artifact',
    label: 'Artifact & Code',
    shortLabel: 'Artifact',
    parent: 'society',
    dependsOn: ['physics', 'society'],
    children: [],
    depth: 7,
    groundingPrinciple:
      'Depends on BOTH Physics (material execution) AND Society (human purpose). Code execution is backed by the real AST interpreter, not prose guesses.',
    scopeSummary:
      'Tool, machine, building, compass, lantern, prism, and code (syntax, semantics, real AST execution).',
    cannotBeAlteredBy: 'Every artifact obeys physical constraints in matter and formal mathematics in code.',
    branches: [
      { id: 'art-tool', label: 'tool', kind: 'concept', status: 'settled', note: 'Compass, astrolabe, lantern, prism, manuscript.' },
      { id: 'art-machine', label: 'machine', kind: 'concept', status: 'settled', note: 'Chronometer, pendulum clock, parser hardware.' },
      { id: 'art-building', label: 'building', kind: 'concept', status: 'settled', note: 'Observatory, chamber, corridor, vault.' },
      {
        id: 'art-code',
        label: 'code [real AST interpreter]',
        kind: 'execution',
        dependsOn: ['mathematics', 'physics', 'society'],
        status: 'settled',
        note: 'syntax + semantics + deterministic AST execution (never guessed by prose rules).',
      },
    ],
  },
  language: {
    id: 'language',
    label: 'Language & Frames',
    shortLabel: 'Language',
    parent: 'mind',
    dependsOn: ['mind'],
    children: [],
    depth: 6,
    groundingPrinciple:
      'Depends on Mind. Abstract semantic frames (fly, break, give, add, divide) stay separate from concrete syntaxes (en, ar, py).',
    scopeSummary:
      'Abstract semantic predicate frames with capability preconditions rendered into English, Arabic VSO roots, and Python AST.',
    cannotBeAlteredBy: 'Surface syntax varies by language while frame preconditions stay invariant.',
    branches: [
      {
        id: 'lang-frame',
        label: 'frame [abstract predicates]',
        kind: 'frame',
        status: 'settled',
        note: 'fly(agent: can_fly), swim(agent: can_swim), break(patient: brittle, cause: impact), respire_underwater(agent: has_gill), divide(x, y != 0).',
      },
      { id: 'lang-en', label: 'en [English syntax]', kind: 'concept', status: 'settled', note: 'SVO agreement, countability, determiners, collocations.' },
      { id: 'lang-ar', label: 'ar [Arabic 3-root morphology]', kind: 'concept', status: 'settled', note: 'Tri-consonantal roots (ك-ت-ب, ع-ل-م, ح-ك-م) + wazn templates + الـ VSO agreement.' },
      { id: 'lang-py', label: 'py [Python executable AST]', kind: 'execution', status: 'settled', note: 'Indentation-checked loop & complexity expressions.' },
    ],
  },
};

export const CONCEPT_ONTOLOGY: Record<string, ConceptNode> = {
  'wing.feathered-wing': {
    id: 'wing.feathered-wing',
    label: 'Feathered Wing',
    stem: 'biology',
    licences: {
      can_fly: { value: true, condition: 'Airworthy primary plumage present' },
    },
  },
  'wing.membranous-wing': {
    id: 'wing.membranous-wing',
    label: 'Membranous Wing',
    stem: 'biology',
    licences: {
      can_fly: { value: true, condition: 'Intact patagium membrane' },
    },
  },
  flipper: {
    id: 'flipper',
    label: 'Flipper',
    stem: 'biology',
    licences: {
      can_swim: { value: true, condition: 'Aquatic propulsion appendage' },
      can_fly: { value: false, condition: 'Flippers paddle in water; never licence aerial flight' },
    },
  },
  gill: {
    id: 'gill',
    label: 'Gill',
    stem: 'biology',
    licences: {
      respire_underwater: { value: true, condition: 'Dissolved oxygen exchange' },
    },
  },
  organism: {
    id: 'organism',
    label: 'Organism',
    stem: 'biology',
    licences: {
      alive: { value: true, condition: 'Metabolic cellular boundary' },
    },
  },
  animal: {
    id: 'animal',
    label: 'Animal',
    stem: 'biology',
    isA: 'organism',
    facets: { locomotion: ['walk'], thermy: 'varied', reproduction: 'sexual' },
    licences: {
      can_walk: { value: true, condition: 'Motile heterotroph default' },
    },
  },
  mammal: {
    id: 'mammal',
    label: 'Mammal',
    stem: 'biology',
    isA: 'animal',
    facets: { thermy: 'endothermic', reproduction: 'viviparous', covering: 'hair' },
  },
  bird: {
    id: 'bird',
    label: 'Bird',
    stem: 'biology',
    isA: 'animal',
    partOf: ['wing.feathered-wing'],
    facets: {
      habitat: ['land', 'air'],
      locomotion: ['fly', 'walk'],
      thermy: 'endothermic',
      reproduction: 'oviparous',
      covering: 'feathers',
    },
  },
  falcon: {
    id: 'falcon',
    label: 'Falcon',
    stem: 'biology',
    isA: 'bird',
    facets: { diet: 'carnivore', habitat: ['air', 'cliff'], locomotion: ['fly', 'walk'] },
  },
  penguin: {
    id: 'penguin',
    label: 'Penguin',
    stem: 'biology',
    isA: 'bird',
    partOf: ['flipper'],
    facets: {
      habitat: ['land', 'sea'],
      locomotion: ['swim', 'walk'],
      diet: 'carnivore',
      thermy: 'endothermic',
      reproduction: 'oviparous',
      covering: 'feathers',
    },
    overrides: {
      can_fly: {
        value: false,
        depth: 0,
        reason: 'Defeasible override (depth 0): penguin forelimb is flipper → {swim, walk}, NOT aerial flight.',
      },
      can_swim: {
        value: true,
        depth: 0,
        reason: 'Flipper specialization enables rapid underwater propulsion.',
      },
    },
  },
  bat: {
    id: 'bat',
    label: 'Bat',
    stem: 'biology',
    isA: 'mammal',
    partOf: ['wing.membranous-wing'],
    facets: {
      habitat: ['air', 'cave'],
      locomotion: ['fly', 'climb'],
      diet: 'insectivore/frugivore',
      thermy: 'endothermic',
      reproduction: 'viviparous',
    },
  },
  fish: {
    id: 'fish',
    label: 'Fish',
    stem: 'biology',
    isA: 'animal',
    partOf: ['gill'],
    facets: {
      habitat: ['water'],
      locomotion: ['swim'],
      thermy: 'ectothermic',
      reproduction: 'oviparous',
    },
    licences: {
      can_swim: { value: true, condition: 'Aquatic body plan' },
      can_fly: { value: false, condition: 'Lacks powered wing anatomy' },
      can_walk: { value: false, condition: 'Aquatic fin propulsion' },
    },
  },
  reptile: {
    id: 'reptile',
    label: 'Reptile',
    stem: 'biology',
    isA: 'animal',
    facets: {
      habitat: ['land', 'water'],
      locomotion: ['walk', 'crawl'],
      thermy: 'ectothermic',
      reproduction: 'oviparous',
      covering: 'scales',
    },
    licences: {
      can_fly: { value: false, condition: 'Lacks wings in extant clades' },
    },
  },
  glass: {
    id: 'glass',
    label: 'Glass',
    stem: 'chemistry',
    status: 'contextual',
    facets: { covering: 'amorphous silica solid' },
    licences: {
      brittle: {
        value: true,
        condition: 'Contextual licence (untreated annealed state under sharp impact; tempered laminates vary)',
      },
      non_zero_divisor: { value: false, condition: 'Material substance, not number' },
    },
  },
  zero: {
    id: 'zero',
    label: 'Zero (0)',
    stem: 'mathematics',
    status: 'law',
    licences: {
      non_zero_divisor: {
        value: false,
        condition: 'Domain-exit law: x / 0 → undefined (never ∞)',
      },
      provable: { value: true, condition: 'Additive identity axiom in ℤ, ℚ, ℝ' },
    },
  },
  theorem: {
    id: 'theorem',
    label: 'Theorem',
    stem: 'mathematics',
    status: 'law',
    licences: {
      provable: { value: true, condition: 'Derivable from axioms by formal proof' },
    },
  },
  compiler: {
    id: 'compiler',
    label: 'Compiler',
    stem: 'artifact',
    dependsOn: ['physics', 'society', 'mathematics'],
    licences: {
      executable: { value: true, condition: 'Syntax + semantics + AST interpreter' },
    },
  },
  medicine: {
    id: 'medicine',
    label: 'Medicine',
    stem: 'biology',
    dependsOn: ['biology', 'mind'],
    status: 'settled',
    licences: {
      clinical_scope: {
        value: true,
        condition: 'Prerequisite graph (biology & mind) without inheriting organism anatomy',
      },
    },
  },
};

export const SEMANTIC_FRAMES: SemanticFrame[] = [
  {
    id: 'fly',
    verb: 'fly',
    thirdPerson: 'flies',
    pastTense: 'flew',
    stemScope: 'biology',
    requiredCapability: 'can_fly',
    targetRole: 'agent',
    summary: 'fly(agent: can_fly) — requires winged anatomical licence without a depth-0 override.',
    enTemplate: 'The {agent} flies across the air.',
    arPattern: 'يَطِيرُ {agent_ar} فِي السَّمَاءِ',
    pyTemplate: 'assert concept["{agent}"].capabilities["can_fly"] is True',
  },
  {
    id: 'swim',
    verb: 'swim',
    thirdPerson: 'swims',
    pastTense: 'swam',
    stemScope: 'biology',
    requiredCapability: 'can_swim',
    targetRole: 'agent',
    summary: 'swim(agent: can_swim) — satisfied by flippers, fins, or aquatic locomotion.',
    enTemplate: 'The {agent} swims steadily through deep water.',
    arPattern: 'يَسْبَحُ {agent_ar} فِي المَاءِ',
    pyTemplate: 'assert concept["{agent}"].capabilities["can_swim"] is True',
  },
  {
    id: 'respire_underwater',
    verb: 'respire',
    thirdPerson: 'respires',
    pastTense: 'respired',
    stemScope: 'biology',
    requiredCapability: 'respire_underwater',
    targetRole: 'agent',
    summary: 'respire_underwater(agent: has_gill) — requires gill anatomy.',
    enTemplate: 'The {agent} respires beneath the cold current.',
    arPattern: 'يَتَنَفَّسُ {agent_ar} تَحْتَ المَاءِ',
    pyTemplate: 'assert "gill" in concept["{agent}"].part_of',
  },
  {
    id: 'break',
    verb: 'shatter',
    thirdPerson: 'shatters',
    pastTense: 'shattered',
    stemScope: 'chemistry',
    requiredCapability: 'brittle',
    targetRole: 'patient',
    summary: 'break(patient: brittle, cause: impact) — contextual material licence.',
    enTemplate: 'Sharp impact shatters the brittle {agent}.',
    arPattern: 'يَنْكَسِرُ {agent_ar} عِنْدَ الصَّدْمَةِ',
    pyTemplate: 'if state.licences["brittle"]: break_material("{agent}")',
  },
  {
    id: 'divide',
    verb: 'divide',
    thirdPerson: 'divides',
    pastTense: 'divided',
    stemScope: 'mathematics',
    requiredCapability: 'non_zero_divisor',
    targetRole: 'patient',
    summary: 'divide(x, divisor) — domain-exit blocks divisor 0 (x / 0 → undefined, never ∞).',
    enTemplate: 'Dividing a quantity by {agent} exits the domain as undefined.',
    arPattern: 'القِسْمَةُ عَلَى {agent_ar} غَيْرُ مُعَرَّفَةٍ',
    pyTemplate: 'if divisor == 0: return "undefined (domain-exit)"',
  },
  {
    id: 'prove',
    verb: 'prove',
    thirdPerson: 'proves',
    pastTense: 'proved',
    stemScope: 'mathematics',
    requiredCapability: 'provable',
    targetRole: 'patient',
    summary: 'prove(claim: provable) — formal deduction inside mathematics/logic.',
    enTemplate: 'A clear deduction proves the {agent} from first axioms.',
    arPattern: 'يُبْرْهِنُ الدَّلِيلُ {agent_ar}',
    pyTemplate: 'verify_derivation("{agent}")',
  },
];

const ARABIC_CONCEPT_NAMES: Record<string, string> = {
  bird: 'الطَّائِرُ',
  falcon: 'الصَّقْرُ',
  penguin: 'البِطْرِيقُ',
  bat: 'الخُفَّاشُ',
  fish: 'السَّمَكُ',
  reptile: 'الزَّاحِفُ',
  glass: 'الزُّجَاجُ',
  zero: 'الصِّفْرِ',
  theorem: 'المُبَرْهَنَةَ',
};

export function resolveConceptCapabilities(conceptId: string): ResolvedConceptProfile | null {
  const leaf = CONCEPT_ONTOLOGY[conceptId];
  if (!leaf) return null;

  // Collect is_a chain root -> leaf
  const chainNodes: ConceptNode[] = [];
  const visited = new Set<string>();
  let cursor: ConceptNode | undefined = leaf;
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    chainNodes.unshift(cursor);
    cursor = cursor.isA ? CONCEPT_ONTOLOGY[cursor.isA] : undefined;
  }

  const taxonChain = chainNodes.map((n) => n.id);
  const resolvedPartOfSet = new Set<string>();
  const resolvedFacets: ConceptFacets = {};
  const capabilities: Record<string, ResolvedCapability> = {};
  const appliedOverrides: ResolvedConceptProfile['appliedOverrides'] = [];

  for (let idx = 0; idx < chainNodes.length; idx++) {
    const node = chainNodes[idx];
    const depth = chainNodes.length - 1 - idx; // leaf has depth 0, direct parent has depth 1

    if (node.facets) {
      Object.assign(resolvedFacets, node.facets);
    }

    if (node.partOf) {
      for (const partId of node.partOf) {
        resolvedPartOfSet.add(partId);
        const partNode = CONCEPT_ONTOLOGY[partId];
        if (partNode?.licences) {
          for (const [capKey, capSpec] of Object.entries(partNode.licences)) {
            const prev = capabilities[capKey];
            capabilities[capKey] = {
              value: capSpec.value,
              source: `part_of:${partId} (via ${node.id})`,
              depth,
            };
            if (prev && prev.value !== capSpec.value) {
              appliedOverrides.push({
                capability: capKey,
                inherited: prev.value,
                overriddenTo: capSpec.value,
                depth,
                reason: `${partId}: ${capSpec.condition}`,
              });
            }
          }
        }
      }
    }

    if (node.licences) {
      for (const [capKey, capSpec] of Object.entries(node.licences)) {
        capabilities[capKey] = {
          value: capSpec.value,
          source: node.id,
          depth,
        };
      }
    }

    if (node.overrides) {
      for (const [capKey, ov] of Object.entries(node.overrides)) {
        const existingIdx = appliedOverrides.findIndex((o) => o.capability === capKey);
        const originalInherited =
          existingIdx >= 0 ? appliedOverrides[existingIdx].inherited : (capabilities[capKey]?.value ?? false);
        capabilities[capKey] = {
          value: ov.value,
          source: `override:${node.id}`,
          depth: ov.depth,
          overridden: true,
        };
        const record = {
          capability: capKey,
          inherited: originalInherited,
          overriddenTo: ov.value,
          depth: ov.depth,
          reason: ov.reason,
        };
        if (existingIdx >= 0) {
          appliedOverrides[existingIdx] = record;
        } else if (originalInherited !== ov.value) {
          appliedOverrides.push(record);
        }
      }
    }
  }

  return {
    concept: leaf,
    taxonChain,
    resolvedPartOf: Array.from(resolvedPartOfSet),
    capabilities,
    appliedOverrides,
    resolvedFacets,
  };
}

export function evaluateFrameAssertion(
  frameId: string,
  conceptId: string,
  modality: ModalityStamp = 'fact'
): FrameEvaluationResult {
  const frame = SEMANTIC_FRAMES.find((f) => f.id === frameId) ?? SEMANTIC_FRAMES[0];
  const profile = resolveConceptCapabilities(conceptId);
  const label = profile?.concept.label.toLowerCase() ?? conceptId;
  const arName = ARABIC_CONCEPT_NAMES[conceptId] ?? conceptId;

  const rendered = {
    en: frame.enTemplate.replace('{agent}', label),
    ar: frame.arPattern.replace('{agent_ar}', arName),
    py: frame.pyTemplate.replace(/\{agent\}/g, conceptId),
  };

  if (!profile) {
    return {
      allowed: false,
      modality,
      frameId: frame.id,
      conceptId,
      verdict: 'Unknown Concept',
      reason: `Concept "${conceptId}" is not indexed in the Compact Logic Stem ontology.`,
      inheritanceTrace: [],
      rendered,
    };
  }

  const trace: string[] = [
    `Taxon chain (is_a): ${profile.taxonChain.join(' → ')}`,
    profile.resolvedPartOf.length > 0
      ? `Anatomy (part_of): ${profile.resolvedPartOf.join(', ')}`
      : 'Anatomy (part_of): none',
  ];

  for (const ov of profile.appliedOverrides) {
    trace.push(
      `Override [depth ${ov.depth}]: ${ov.capability} (${String(ov.inherited)} → ${String(ov.overriddenTo)}) — ${ov.reason}`
    );
  }

  // Domain-exit law holds in every literal context unless explicitly marked fiction
  if (frame.id === 'divide' && conceptId === 'zero') {
    const allowed = false;
    return {
      allowed,
      modality: modality === 'fact' ? 'conflict' : modality,
      frameId: frame.id,
      conceptId,
      verdict: 'BLOCKED [Domain-Exit Law]',
      reason: 'mathematics/foundation/domain-exit: x / 0 → undefined (never ∞).',
      inheritanceTrace: [...trace, 'Law: mathematics/foundation/domain-exit'],
      rendered,
    };
  }

  const reqCap = frame.requiredCapability;
  const capEntry = reqCap ? profile.capabilities[reqCap] : undefined;
  const literalLicensed = Boolean(capEntry?.value);

  if (literalLicensed) {
    return {
      allowed: true,
      modality,
      frameId: frame.id,
      conceptId,
      verdict: `ALLOWED [${modality.toUpperCase()}]`,
      reason: `Capability "${reqCap}" is licensed by ${capEntry!.source} (depth ${capEntry!.depth}).`,
      inheritanceTrace: trace,
      rendered,
    };
  }

  // Non-literal modality stamps permit imaginative claims while stamping them explicitly
  if (modality === 'fiction' || modality === 'metaphor') {
    return {
      allowed: true,
      modality,
      frameId: frame.id,
      conceptId,
      verdict: `STAMPED [${modality.toUpperCase()}] — Literal Gate Suspended`,
      reason: `Literal "${reqCap}" is false for ${conceptId}, so claim is permitted strictly with explicit [${modality.toUpperCase()}] stamp.`,
      inheritanceTrace: trace,
      rendered: {
        ...rendered,
        en: `[${modality.toUpperCase()}] ${rendered.en}`,
      },
    };
  }

  const blockReason =
    profile.appliedOverrides.find((o) => o.capability === reqCap)?.reason ??
    (capEntry
      ? `Capability "${reqCap}" resolved to false (${capEntry.source}).`
      : `Concept "${conceptId}" lacks capability "${reqCap}".`);

  return {
    allowed: false,
    modality,
    frameId: frame.id,
    conceptId,
    verdict: 'BLOCKED [Literal Fact Gate]',
    reason: blockReason,
    inheritanceTrace: trace,
    rendered,
  };
}

export function isConceptWordLicensedForVerb(
  subj: WordEntry,
  verb: WordEntry,
  allowCrossStem = false
): { allowed: boolean; trace?: string[] } {
  if (allowCrossStem) return { allowed: true };
  if (!subj.conceptId) return { allowed: true };

  const frame = SEMANTIC_FRAMES.find(
    (f) => f.verb === verb.word || f.thirdPerson === verb.word || f.thirdPerson === verb.thirdPerson
  );
  if (!frame) return { allowed: true };

  const res = evaluateFrameAssertion(frame.id, subj.conceptId, 'fact');
  return { allowed: res.allowed, trace: res.inheritanceTrace };
}

export function normalizeLogicDomain(raw: string): LogicDomain | undefined {
  const key = raw.trim().toLowerCase();
  if (key === 'psychology') return 'mind';
  if (key === 'sociology') return 'society';
  if (key === 'computation') return 'artifact';
  if ((LOGIC_TREE_ORDER as string[]).includes(key)) {
    return key as LogicDomain;
  }
  return undefined;
}

export function getLogicLineage(domain: LogicDomain): LogicDomain[] {
  const path: LogicDomain[] = [domain];
  let cursor = domain;
  const visited = new Set<LogicDomain>([domain]);
  while (cursor !== 'logic') {
    const parent = LOGIC_TREE[cursor].parent;
    if (parent === cursor || visited.has(parent)) break;
    visited.add(parent);
    path.unshift(parent);
    cursor = parent;
  }
  return path;
}

export function formatLogicLineage(domain: LogicDomain): string {
  return getLogicLineage(domain)
    .map((d) => LOGIC_TREE[d].shortLabel)
    .join(' → ');
}

export function inferLogicDomain(word: string, semanticClass: SemanticClass): LogicDomain {
  const l = word.toLowerCase();
  if (/(logic|premise|syllogism|contradict|entail|tautology|deduct|proposition|valid|infer|axiom|sound|identity)/.test(l)) {
    return 'logic';
  }
  if (/(theorem|invariant|equation|matrix|manifold|integral|prime|symmetr|geometry|geometric|linear|calculus|proof|math|plural|rational|zero)/.test(l)) {
    return 'mathematics';
  }
  if (/(atom|molecul|cataly|isotop|solvent|crystal|polymer|oxid|dissolv|acid|equilib|covalent|reactive|volatile|glass|shatter|brittle)/.test(l)) {
    return 'chemistry';
  }
  if (/(cell|enzym|genom|neuron|metabol|organis|ecosyst|membran|protein|transcrib|replicat|symbio|falcon|penguin|bird|bat|fish|reptile|wing|flipper|gill|respir|swim|flie|seed|root|biolog|medicin)/.test(l)) {
    return 'biology';
  }
  if (/(photon|gravit|moment|electron|orbit|pendulum|planet|star|kinetic|radiat|refract|thermal|harmonic|glacier|river|granit|monsoon|horizon|entropy|cosmol|silenc)/.test(l)) {
    return 'physics';
  }
  if (/(mind|memor|perce|attent|reflex|habit|emot|bias|cognit|recall|interpret|scholar|linguist|archivist|astronomer|patient|observ|method|diligent)/.test(l)) {
    return 'mind';
  }
  if (/(grammar|syntax|lexicon|wazn|morpholog|translat|phras)/.test(l)) {
    return 'language';
  }
  if (/(compil|pars|algorithm|databas|pipelin|schema|recurs|determin|outage|regress|deadlock|code|index|prune|verifi|lantern|compass|astrolab|prism|manuscript|ledger|chronicle|tool|machin|corridor|chamber|observator|spreadsheet|scoreboard)/.test(l)) {
    return 'artifact';
  }
  if (/(institut|societ|cultur|archive|librar|languag|contract|council|currenc|tradit|citizen|librarian|cartograph|civic|govern|meet|deadlin|delay|collaps|goalkeeper|sprint|fumble|norm)/.test(l)) {
    return 'society';
  }

  switch (semanticClass) {
    case 'logic':
      return 'mathematics';
    case 'software':
    case 'artifact':
      return 'artifact';
    case 'nature':
      return 'physics';
    case 'living':
      return 'biology';
    case 'cognition':
      return 'mind';
    case 'workplace':
    case 'sports':
      return 'society';
    default:
      return 'logic';
  }
}

/**
 * Checks whether Subject -> Verb -> Object respects the Compact Logic Stem graph:
 * - Same stem is always valid.
 * - Direct parent->child or declared `dependsOn` prerequisite grounding is valid when epistemically framed,
 *   while prerequisites never inject category inheritance (e.g., biology never inherits compiler hardware).
 * - Unrelated cross-stem mixing (e.g. chemistry <-> society, biology <-> artifact) is rejected in literal [FACT] mode.
 */
export function isLogicStemEdgeValid(
  subjDomain: LogicDomain,
  verbDomain: LogicDomain,
  objDomain: LogicDomain,
  allowCrossStemBridge = false
): boolean {
  if (allowCrossStemBridge) return true;

  if (subjDomain === verbDomain && verbDomain === objDomain) return true;

  const isLinked = (a: LogicDomain, b: LogicDomain) =>
    a === b ||
    LOGIC_TREE[a].parent === b ||
    LOGIC_TREE[b].parent === a ||
    LOGIC_TREE[a].dependsOn.includes(b) ||
    LOGIC_TREE[b].dependsOn.includes(a);

  if (isLinked(subjDomain, verbDomain) && isLinked(verbDomain, objDomain) && isLinked(subjDomain, objDomain)) {
    return true;
  }

  // Epistemic observation: Mind / Society / Language framing inspecting a domain
  if (
    (subjDomain === 'mind' || subjDomain === 'society' || subjDomain === 'language') &&
    (verbDomain === 'mind' || verbDomain === 'language' || verbDomain === 'logic')
  ) {
    return true;
  }

  // Logic / Math formalizing Physics or Artifact (Code)
  if (
    (subjDomain === 'logic' || subjDomain === 'mathematics') &&
    (verbDomain === 'logic' || verbDomain === 'mathematics') &&
    (objDomain === 'mathematics' || objDomain === 'physics' || objDomain === 'artifact')
  ) {
    return true;
  }

  return false;
}
