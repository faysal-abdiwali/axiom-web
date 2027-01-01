import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateMathOrEquation, analyzePythonComplexity } from './astEvaluator';
import {
  buildFactLedgerFromEntries,
  checkClaimAgainstLedger,
  computeBatchDiversityMetrics,
} from './factLedger';
import {
  formatCoordinate,
  parseCoordinate,
  stepCoordinate,
  DEFAULT_COORDINATE,
} from './prng';
import {
  STARTER_WORD_POOL,
  STARTER_ARABIC_ROOTS,
  parseWordPoolCsv,
} from './lexicon';
import {
  generateBabelPage,
  reverseLookupSentence,
  generateSyntheticBatch,
  formatSamplesAsJsonl,
} from './babelGenerator';
import {
  resolveStartingWord,
  generateWordCompletion,
} from './wordComposer';
import {
  CONCEPT_ONTOLOGY,
  evaluateFrameAssertion,
  findContestedBranchByQuery,
  formatLogicLineage,
  getAllContestedBranches,
  getLogicLineage,
  isLogicStemEdgeValid,
  LOGIC_TREE,
  LOGIC_TREE_ORDER,
  normalizeLogicDomain,
  resolveConceptCapabilities,
} from './logicTree';
import {
  chooseDeterminer,
  chooseIndefiniteArticle,
  evaluateTargetArrowPolarity,
  isValidModifierCollocation,
  isValidVerbSelection,
} from './rules';
import {
  checkPilotModifierContract,
  checkPilotVerbContract,
  PILOT_STEMS,
  VERB_FRAME_CONTRACTS,
  WORD_SUBTREE_META,
} from './wordTree';
import {
  deriveCapabilitiesFromProperties,
  evaluateForceAccelerationLaw,
  evaluateGeometryAreaLaw,
  evaluateKineticEnergyLaw,
  evaluateLogicDeductionLaw,
  evaluateMolarConcentrationLaw,
  evaluateOhmsLaw,
  evaluateSolutionPhLaw,
  evaluateThermalPhaseLaw,
  evaluateWaveSpeedLaw,
  STEM_LAW_CATALOG,
  summarizeDerivedClaims,
} from './laws';
import {
  generateChainedStemLawTask,
  generateLinearAlgebraTask,
  generateMultiPremiseLogicTask,
  generateProgramTraceTask,
  generatePythonComplexityTask,
} from './reasoningTasks';
import { getVerbHooks, VERB_EVENT_HOOKS } from './hooks';
import {
  createEmptyPersistentLedger,
  executeLedgerCommand,
  exportLedgerAsJsonl,
  summarizePersistentLedger,
} from './persistentLedger';
import { MAX_CALL_DEPTH, traceProgramExecution } from './programTracer';
import { sendSymbolicChatMessage } from './symbolicChat';
import type { RuleFamily } from './types';

const byWord = (word: string) => {
  const found = STARTER_WORD_POOL.find((w) => w.word === word);
  assert.ok(found, `Expected "${word}" in STARTER_WORD_POOL`);
  return found;
};

test('Compact Logic Stem tree roots everything in Pure Logic and enforces depends_on & stem isolation', () => {
  assert.deepEqual(getLogicLineage('logic'), ['logic']);
  assert.deepEqual(getLogicLineage('mathematics'), ['logic', 'mathematics']);
  assert.deepEqual(getLogicLineage('biology'), ['logic', 'mathematics', 'physics', 'chemistry', 'biology']);
  assert.equal(formatLogicLineage('society'), 'Logic → Math → Physics → Chemistry → Biology → Mind → Society');
  assert.deepEqual(LOGIC_TREE.artifact.dependsOn, ['physics', 'society']);
  assert.deepEqual(CONCEPT_ONTOLOGY.medicine.dependsOn, ['biology', 'mind']);
  assert.equal(normalizeLogicDomain('psychology'), 'mind');
  assert.equal(normalizeLogicDomain('sociology'), 'society');
  assert.equal(normalizeLogicDomain('computation'), 'artifact');

  // Same stem and causal link allowed; unrelated cross-stem mixing rejected
  assert.equal(isLogicStemEdgeValid('chemistry', 'chemistry', 'chemistry'), true);
  assert.equal(isLogicStemEdgeValid('physics', 'physics', 'chemistry'), true);
  assert.equal(isLogicStemEdgeValid('chemistry', 'chemistry', 'society'), false);
  assert.equal(isLogicStemEdgeValid('biology', 'biology', 'artifact'), false);

  assert.equal(isValidModifierCollocation(byWord('covalent'), byWord('theorem')), false);
  assert.equal(isValidModifierCollocation(byWord('molecular'), byWord('crystal')), true);
  assert.equal(isValidVerbSelection(byWord('catalyst'), byWord('catalyzes'), byWord('polymer')), false);
  assert.equal(isValidVerbSelection(byWord('solvent'), byWord('dissolves'), byWord('crystal')), true);
  assert.equal(isValidVerbSelection(byWord('reagent'), byWord('oxidizes'), byWord('polymer')), true);
  assert.equal(isValidVerbSelection(byWord('enzyme'), byWord('synthesizes'), byWord('genome')), false);
  assert.equal(isValidVerbSelection(byWord('cell'), byWord('synthesizes'), byWord('genome')), false);
  assert.equal(isValidVerbSelection(byWord('cell'), byWord('replicates'), byWord('genome')), true);
  assert.equal(isValidVerbSelection(byWord('enzyme'), byWord('synthesizes'), byWord('membrane')), true);
  assert.equal(isValidVerbSelection(byWord('enzyme'), byWord('transcribes'), byWord('genome')), true);
  assert.equal(isValidVerbSelection(byWord('glucose'), byWord('nourishes'), byWord('enzyme')), false);
  assert.equal(isValidVerbSelection(byWord('glucose'), byWord('nourishes'), byWord('cell')), true);
  assert.equal(isValidVerbSelection(byWord('glucose'), byWord('nourishes'), byWord('neuron')), true);
  assert.equal(isValidVerbSelection(byWord('bat'), byWord('transcribes'), byWord('falcon')), false);
  assert.equal(isValidVerbSelection(byWord('root'), byWord('transcribes'), byWord('fish')), false);

  for (const stem of LOGIC_TREE_ORDER) {
    const focused = generateBabelPage(
      DEFAULT_COORDINATE,
      STARTER_WORD_POOL,
      STARTER_ARABIC_ROOTS,
      'neutral',
      ['literal_grammar'],
      stem
    );
    assert.equal(focused.logicFocus, stem);
    assert.ok(focused.paragraphs.length >= 3);
    assert.equal(focused.entries[0].trace.logicDomain, stem);
    assert.equal(focused.entries[0].modality, 'fact');
  }
});

test('Defeasible inheritance, capability licensing, and modality stamps govern animal locomotion and material brittle state', () => {
  const bird = resolveConceptCapabilities('bird');
  const penguin = resolveConceptCapabilities('penguin');
  const bat = resolveConceptCapabilities('bat');
  const glass = resolveConceptCapabilities('glass');

  assert.equal(bird?.capabilities.can_fly.value, true);
  assert.equal(bat?.capabilities.can_fly.value, true);
  assert.deepEqual(bat?.taxonChain, ['organism', 'animal', 'mammal', 'bat']);
  assert.equal(penguin?.capabilities.can_fly.value, false);
  assert.equal(penguin?.capabilities.can_fly.depth, 0);
  assert.equal(penguin?.capabilities.can_swim.value, true);
  assert.equal(glass?.capabilities.brittle.value, true);

  // Literal [FACT] frame & verb selection gate
  assert.equal(isValidVerbSelection(byWord('penguin'), byWord('flies'), byWord('horizon')), false);
  assert.equal(isValidVerbSelection(byWord('penguin'), byWord('swims'), byWord('river')), true);
  assert.equal(isValidVerbSelection(byWord('falcon'), byWord('flies'), byWord('horizon')), true);
  assert.equal(isValidVerbSelection(byWord('bat'), byWord('flies'), byWord('horizon')), true);

  // Modality stamps: blocked in fact, permitted with explicit stamp in fiction/metaphor
  const factPenguinFly = evaluateFrameAssertion('fly', 'penguin', 'fact');
  assert.equal(factPenguinFly.allowed, false);

  const fictionPenguinFly = evaluateFrameAssertion('fly', 'penguin', 'fiction');
  assert.equal(fictionPenguinFly.allowed, true);
  assert.ok(fictionPenguinFly.rendered.en.startsWith('[FICTION]'));

  const metaphorPenguinFly = evaluateFrameAssertion('fly', 'penguin', 'metaphor');
  assert.equal(metaphorPenguinFly.allowed, true);
  assert.ok(metaphorPenguinFly.rendered.en.startsWith('[METAPHOR]'));

  assert.equal(evaluateFrameAssertion('break', 'glass', 'fact').allowed, true);
  assert.equal(evaluateFrameAssertion('divide', 'zero', 'fact').allowed, false);
});

test('Contested cosmology branches preserve bounded-past, no-boundary, and eternal-past side-by-side', () => {
  const cosmology = LOGIC_TREE.physics.branches.find((b) => b.id === 'phys-cosmology');
  assert.ok(cosmology?.contestedBranches);
  const ids = cosmology!.contestedBranches!.map((c) => c.id);
  assert.deepEqual(ids, ['cosmo-bounded-past', 'cosmo-no-boundary', 'cosmo-eternal-past']);
  assert.ok(cosmology!.contestedBranches![0].objection);
  assert.ok(cosmology!.contestedBranches![0].reply);
});

test('coordinate formatting, parsing, and stepping are deterministic', () => {
  const formatted = formatCoordinate(DEFAULT_COORDINATE);
  assert.equal(formatted, 'HEX-042A / W2 / S3 / V12 / P008');

  const parsed = parseCoordinate('HEX-042A / W2 / S3 / V12 / P008');
  assert.deepEqual(parsed, DEFAULT_COORDINATE);

  const next = stepCoordinate(DEFAULT_COORDINATE, 1);
  assert.equal(next.page, 9);
  assert.equal(stepCoordinate(next, -1).page, 8);

  const rollover = stepCoordinate({ hex: '042A', wall: 1, shelf: 1, volume: 1, page: 410 }, 1);
  assert.equal(rollover.volume, 2);
  assert.equal(rollover.page, 1);
});

test('deterministic math and linear equation AST evaluator works without eval', () => {
  const arith = evaluateMathOrEquation('(14 + 6) * 3 - 2^3');
  assert.equal(arith.verified, true);
  assert.equal(arith.result, '52');

  const linear = evaluateMathOrEquation('3 * (x + 4) = 27');
  assert.equal(linear.verified, true);
  assert.equal(linear.result, 'x = 5');

  const implicit = evaluateMathOrEquation('2x - 5 = x + 9');
  assert.equal(implicit.verified, true);
  assert.equal(implicit.result, 'x = 14');

  const divZero = evaluateMathOrEquation('10 / (5 - 5)');
  assert.equal(divZero.verified, false);
});

test('Python nested-loop Big-O analyzer handles nested, multi-var, and log loops', () => {
  const nested = analyzePythonComplexity(
    `def grid(n):\n    for i in range(n):\n        for j in range(n):\n            pass`
  );
  assert.equal(nested.verified, true);
  assert.equal(nested.result, 'O(n^2)');

  const multi = analyzePythonComplexity(
    `def pair(n, m):\n    for i in range(n):\n        for j in range(m):\n            pass`
  );
  assert.equal(multi.result, 'O(n * m)');

  const logWhile = analyzePythonComplexity(
    `def halve(n):\n    while n > 1:\n        n //= 2`
  );
  assert.equal(logWhile.result, 'O(log n)');
});

test('CSV importer parses Maximax67/English-Valid-Words word,frequency,stem format', () => {
  const csv = [
    'word,frequency,stem',
    'planetarium,120,planetari',
    'celestial,890,celesti',
    'observing,540,observ',
  ].join('\n');

  const existing = new Set(STARTER_WORD_POOL.map((w) => `${w.word}:${w.pos}`));
  const result = parseWordPoolCsv(csv, existing);
  assert.equal(result.imported.length, 3);
  assert.equal(result.imported[0].word, 'planetarium');
  assert.equal(result.imported[0].stem, 'planetari');
  assert.equal(result.imported[0].frequency, 120);
  assert.equal(result.imported[1].pos, 'adjective');
});

test('strict linguistic rules prevent same-stem redundancy, invalid animacy valency, and article errors', () => {
  // Anti-redundancy & modifier collocation
  assert.equal(isValidModifierCollocation(byWord('silent'), byWord('silence')), false);
  assert.equal(isValidModifierCollocation(byWord('diligent'), byWord('glacier')), false);
  assert.equal(isValidModifierCollocation(byWord('brass'), byWord('compass')), true);
  assert.equal(isValidModifierCollocation(byWord('diligent'), byWord('archivist')), true);

  // Animacy & verb valency + same-stem subject-verb anti-redundancy
  assert.equal(isValidVerbSelection(byWord('astrolabe'), byWord('celebrates'), byWord('theorem')), false);
  assert.equal(isValidVerbSelection(byWord('compiler'), byWord('erodes'), byWord('glacier')), false);
  assert.equal(isValidVerbSelection(byWord('compiler'), byWord('compiles'), byWord('schema')), false);
  assert.equal(isValidVerbSelection(byWord('archivist'), byWord('examines'), byWord('manuscript')), true);
  assert.equal(isValidVerbSelection(byWord('engineer'), byWord('compiles'), byWord('schema')), true);

  // Indefinite articles & uncountable noun agreement
  assert.equal(chooseIndefiniteArticle('archivist'), 'an');
  assert.equal(chooseIndefiniteArticle('compiler'), 'a');
  assert.equal(chooseDeterminer(byWord('silence'), 'quiet silence', false, () => 0.99), 'the');
});

test('Babel page generation is strictly deterministic and builds cohesive multi-sentence paragraphs', () => {
  const rules: RuleFamily[] = [
    'literal_grammar',
    'metaphor_bridge',
    'sarcasm_polarity',
    'arabic_roots',
    'math_python_ast',
  ];

  const pageA = generateBabelPage(DEFAULT_COORDINATE, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', rules);
  const pageB = generateBabelPage(DEFAULT_COORDINATE, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', rules);

  assert.equal(pageA.seed, pageB.seed);
  assert.ok(pageA.paragraphs.length >= 3);
  assert.ok(pageA.entries.length >= 9);
  assert.deepEqual(
    pageA.entries.map((e) => e.text),
    pageB.entries.map((e) => e.text)
  );
  assert.ok(pageA.pruningStats.prunedEdges > 0);
  for (const p of pageA.paragraphs) {
    assert.equal(/\bsilent silence\b/i.test(p), false);
    assert.equal(/\bpenguin flies\b/i.test(p), false);
  }
});

test('Target-Arrow + Polar-Axis sarcasm detection identifies deadpan sarcasm', () => {
  const sarcastic = evaluateTargetArrowPolarity('brilliant', 0.9, 'outage', -0.9);
  assert.equal(sarcastic.verdict, 'Deadpan Sarcasm (Polar Inversion)');
  assert.ok(sarcastic.divergence >= 1.8);

  const earnest = evaluateTargetArrowPolarity('brilliant', 0.9, 'theorem', 0.5);
  assert.equal(earnest.verdict, 'Earnest Appraisal');
});

test('Reverse lookup maps sentence to deterministic coordinate and reproduces on jump', () => {
  const rules: RuleFamily[] = ['literal_grammar', 'metaphor_bridge', 'sarcasm_polarity'];
  const lookup = reverseLookupSentence(
    'What a brilliant outage that flawlessly celebrates the afternoon.',
    STARTER_WORD_POOL,
    STARTER_ARABIC_ROOTS,
    'workplace_tension',
    rules
  );
  assert.equal(lookup.detectedRuleFamily, 'sarcasm_polarity');
  assert.ok(lookup.targetArrow);

  const jumpedPage = generateBabelPage(
    lookup.coordinate,
    STARTER_WORD_POOL,
    STARTER_ARABIC_ROOTS,
    'workplace_tension',
    rules
  );
  assert.equal(jumpedPage.entries[0].text, lookup.input);
});

test('Synthetic batch JSONL export produces unique rule- and modality-labeled records', () => {
  const rules: RuleFamily[] = ['literal_grammar', 'metaphor_bridge', 'sarcasm_polarity', 'math_python_ast'];
  const samples = generateSyntheticBatch(10, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'technical_debug', rules);
  assert.equal(samples.length, 10);

  const jsonl = formatSamplesAsJsonl(samples);
  const lines = jsonl.split('\n');
  assert.equal(lines.length, 10);
  const first = JSON.parse(lines[0]);
  assert.ok(first.prompt);
  assert.ok(first.reasoning_trace);
  assert.ok(first.coordinate_address);
  assert.ok(first.modality);
  assert.ok(Array.isArray(first.rules_enforced));
  assert.equal(first.atmosphere, 'technical_debug');
});

test('Word composer resolves pool and custom words and anchors all POS roles deterministically', () => {
  const known = resolveStartingWord('compiler', STARTER_WORD_POOL);
  assert.equal(known.inPool, true);
  assert.equal(known.entry.pos, 'noun');

  const custom = resolveStartingWord('tessera', STARTER_WORD_POOL);
  assert.equal(custom.inPool, false);
  assert.equal(custom.entry.word, 'tessera');

  const rules: RuleFamily[] = ['literal_grammar', 'metaphor_bridge', 'sarcasm_polarity'];

  const sent1 = generateWordCompletion({
    startingWord: 'compiler',
    format: 'sentence',
    coordinate: DEFAULT_COORDINATE,
    pool: STARTER_WORD_POOL,
    atmosphere: 'technical_debug',
    activeRules: rules,
  });
  const sent2 = generateWordCompletion({
    startingWord: 'compiler',
    format: 'sentence',
    coordinate: DEFAULT_COORDINATE,
    pool: STARTER_WORD_POOL,
    atmosphere: 'technical_debug',
    activeRules: rules,
  });
  assert.equal(sent1.fullText, sent2.fullText);
  assert.equal(sent1.units[0].containsAnchor, true);

  // Verb, Adjective, Adverb, Preposition anchoring
  for (const w of ['decodes', 'recursive', 'flawlessly', 'beneath']) {
    const res = generateWordCompletion({
      startingWord: w,
      format: 'sentence',
      coordinate: DEFAULT_COORDINATE,
      pool: STARTER_WORD_POOL,
      atmosphere: 'neutral',
      activeRules: rules,
    });
    assert.equal(res.units[0].containsAnchor, true, `Expected "${res.fullText}" to contain "${w}"`);
  }
});

test('Word composer generates structured Poem, Paragraph, and Multi-Page sequences', () => {
  const rules: RuleFamily[] = ['literal_grammar', 'metaphor_bridge'];

  const poem = generateWordCompletion({
    startingWord: 'lantern',
    format: 'poem',
    stanzaCount: 3,
    coordinate: DEFAULT_COORDINATE,
    pool: STARTER_WORD_POOL,
    atmosphere: 'neutral',
    activeRules: rules,
  });
  assert.equal(poem.stanzas?.length, 3);
  assert.equal(poem.units.length, 12);
  assert.equal(poem.units[0].containsAnchor, true);

  const paragraph = generateWordCompletion({
    startingWord: 'algorithm',
    format: 'paragraph',
    coordinate: DEFAULT_COORDINATE,
    pool: STARTER_WORD_POOL,
    atmosphere: 'technical_debug',
    activeRules: rules,
  });
  assert.equal(paragraph.units.length, 6);
  assert.equal(paragraph.units[0].containsAnchor, true);
  assert.ok(paragraph.fullText.includes('In turn,'));

  const multiPage = generateWordCompletion({
    startingWord: 'compass',
    format: 'multi_page',
    pageCount: 4,
    coordinate: DEFAULT_COORDINATE,
    pool: STARTER_WORD_POOL,
    atmosphere: 'neutral',
    activeRules: rules,
  });
  assert.equal(multiPage.pages?.length, 4);
  assert.equal(multiPage.pages?.[0].pageNumber, 8);
  assert.equal(multiPage.pages?.[1].pageNumber, 9);
  assert.equal(multiPage.pages?.[3].pageNumber, 11);
  assert.equal(multiPage.pages?.[0].units[0].containsAnchor, true);
  assert.equal(multiPage.pages?.[2].units[0].containsAnchor, true);
});

test('Word Sub-Tree covers all 9 stems, fixes Biology Page 024 bugs, and prevents duplicate claims per page', () => {
  // 1. Every noun in all 9 stems must declare a registered wordBranch matching its logicDomain
  assert.deepEqual([...PILOT_STEMS], [...LOGIC_TREE_ORDER]);
  for (const stem of LOGIC_TREE_ORDER) {
    const stemNouns = STARTER_WORD_POOL.filter((w) => w.pos === 'noun' && w.logicDomain === stem);
    assert.ok(stemNouns.length >= 5, `Expected noun pool for ${stem}`);
    for (const n of stemNouns) {
      assert.ok(n.wordBranch, `Missing wordBranch on ${stem} noun "${n.word}"`);
      assert.ok(
        WORD_SUBTREE_META[n.wordBranch!],
        `Unregistered wordBranch "${n.wordBranch}" on "${n.word}"`
      );
      assert.equal(WORD_SUBTREE_META[n.wordBranch!].stem, stem);
    }
  }

  // 2. Reject known clunky / scientifically invalid chunks across all 9 stems
  assert.equal(isValidVerbSelection(byWord('penguin'), byWord('metabolizes'), byWord('enzyme')), false);
  assert.equal(isValidVerbSelection(byWord('falcon'), byWord('metabolizes'), byWord('seed')), false);
  assert.equal(isValidVerbSelection(byWord('enzyme'), byWord('metabolizes'), byWord('glucose')), false);
  assert.equal(isValidVerbSelection(byWord('glucose'), byWord('nourishes'), byWord('enzyme')), false);
  assert.equal(isValidVerbSelection(byWord('cell'), byWord('synthesizes'), byWord('genome')), false);
  assert.equal(isValidVerbSelection(byWord('bat'), byWord('transcribes'), byWord('falcon')), false);
  assert.equal(isValidVerbSelection(byWord('root'), byWord('transcribes'), byWord('fish')), false);
  assert.equal(isValidVerbSelection(byWord('reagent'), byWord('catalyzes'), byWord('isotope')), false);
  assert.equal(isValidVerbSelection(byWord('catalyst'), byWord('catalyzes'), byWord('polymer')), false);
  assert.equal(isValidVerbSelection(byWord('solvent'), byWord('dissolves'), byWord('glass')), false);
  assert.equal(isValidVerbSelection(byWord('electron'), byWord('orbits'), byWord('star')), false);
  assert.equal(isValidVerbSelection(byWord('river'), byWord('erodes'), byWord('horizon')), false);
  assert.equal(isValidVerbSelection(byWord('contradiction'), byWord('grounds'), byWord('premise')), false);
  assert.equal(isValidVerbSelection(byWord('zero'), byWord('proves'), byWord('theorem')), false);

  assert.equal(isValidModifierCollocation(byWord('cellular'), byWord('bat')), false);
  assert.equal(isValidModifierCollocation(byWord('genetic'), byWord('falcon')), false);
  assert.equal(isValidModifierCollocation(byWord('genetic'), byWord('genome')), false);
  assert.equal(isValidModifierCollocation(byWord('symbiotic'), byWord('penguin')), false);
  assert.equal(isValidModifierCollocation(byWord('organic'), byWord('fish')), false);
  assert.equal(isValidModifierCollocation(byWord('crystalline'), byWord('isotope')), false);
  assert.equal(isValidModifierCollocation(byWord('crystalline'), byWord('glass')), false);
  assert.equal(isValidModifierCollocation(byWord('molecular'), byWord('reagent')), false);
  assert.equal(isValidModifierCollocation(byWord('weathered'), byWord('photon')), false);
  assert.equal(isValidModifierCollocation(byWord('harmonic'), byWord('granite')), false);
  assert.equal(isValidModifierCollocation(byWord('radiant'), byWord('pendulum')), false);
  assert.equal(isValidModifierCollocation(byWord('brass'), byWord('prism')), false);
  assert.equal(isValidModifierCollocation(byWord('perceptual'), byWord('attention')), false);
  assert.equal(isValidModifierCollocation(byWord('consistent'), byWord('contradiction')), false);
  assert.equal(isValidModifierCollocation(byWord('syntactic'), byWord('syntax')), false);
  assert.equal(isValidModifierCollocation(byWord('linear'), byWord('theorem')), false);

  // 3. Allow clean, accurate sentences across all 9 stems and verify preposition contracts
  assert.equal(isValidVerbSelection(byWord('falcon'), byWord('flies'), byWord('horizon')), true);
  assert.equal(checkPilotVerbContract(byWord('falcon'), byWord('flies'), byWord('horizon')).preposition, 'across');
  assert.equal(isValidVerbSelection(byWord('penguin'), byWord('swims'), byWord('harbor')), true);
  assert.equal(checkPilotVerbContract(byWord('penguin'), byWord('swims'), byWord('harbor')).preposition, 'through');
  assert.equal(isValidVerbSelection(byWord('fish'), byWord('swims'), byWord('river')), true);
  assert.equal(isValidVerbSelection(byWord('cell'), byWord('replicates'), byWord('genome')), true);
  assert.equal(isValidVerbSelection(byWord('cell'), byWord('transcribes'), byWord('genome')), true);
  assert.equal(isValidVerbSelection(byWord('enzyme'), byWord('synthesizes'), byWord('membrane')), true);
  assert.equal(isValidVerbSelection(byWord('cell'), byWord('metabolizes'), byWord('glucose')), true);
  assert.equal(isValidVerbSelection(byWord('glucose'), byWord('nourishes'), byWord('cell')), true);
  assert.equal(isValidVerbSelection(byWord('river'), byWord('nourishes'), byWord('seed')), true);
  assert.equal(isValidVerbSelection(byWord('catalyst'), byWord('catalyzes'), byWord('reaction')), true);
  assert.equal(isValidVerbSelection(byWord('enzyme'), byWord('catalyzes'), byWord('reaction')), true);
  assert.equal(isValidVerbSelection(byWord('solvent'), byWord('dissolves'), byWord('crystal')), true);
  assert.equal(isValidVerbSelection(byWord('reagent'), byWord('oxidizes'), byWord('polymer')), true);
  assert.equal(isValidVerbSelection(byWord('planet'), byWord('orbits'), byWord('star')), true);
  assert.equal(isValidVerbSelection(byWord('prism'), byWord('refracts'), byWord('photon')), true);
  assert.equal(isValidVerbSelection(byWord('star'), byWord('radiates'), byWord('photon')), true);
  assert.equal(isValidVerbSelection(byWord('river'), byWord('erodes'), byWord('granite')), true);
  assert.equal(isValidVerbSelection(byWord('gravity'), byWord('accelerates'), byWord('pendulum')), true);
  assert.equal(isValidVerbSelection(byWord('scholar'), byWord('proves'), byWord('theorem')), true);
  assert.equal(isValidVerbSelection(byWord('archivist'), byWord('examines'), byWord('manuscript')), true);
  assert.equal(isValidVerbSelection(byWord('linguist'), byWord('decodes'), byWord('manuscript')), true);
  assert.equal(isValidVerbSelection(byWord('compiler'), byWord('prunes'), byWord('contradiction')), true);
  assert.equal(isValidVerbSelection(byWord('star'), byWord('illuminates'), byWord('chamber')), true);

  // 4. 54-page sweep across ALL 9 stems (6 pages each)
  const forbidden = [
    /\bflies (the|a|an)\b/i,
    /\bswims (the|a|an)\b/i,
    /\bpenguin\b[^.]*\bflies\b/i,
    /\bglucose nourishes (the |a |an )?(\w+ )?enzyme\b/i,
    /\bcell synthesizes (the |a |an )?(\w+ )?genome\b/i,
    /\benzyme synthesizes (the |a |an )?(\w+ )?genome\b/i,
    /\bcrystalline isotope\b/i,
    /\bcrystalline glass\b/i,
    /\bmolecular reagent\b/i,
    /\bcellular bat\b/i,
    /\bcellular falcon\b/i,
    /\bcellular penguin\b/i,
    /\bgenetic genome\b/i,
    /\bgenetic falcon\b/i,
    /\bsymbiotic penguin\b/i,
    /\borganic fish\b/i,
    /\bweathered photon\b/i,
    /\bharmonic granite\b/i,
    /\bradiant pendulum\b/i,
    /\bbrass prism\b/i,
    /\bperceptual attention\b/i,
    /\bconsistent contradiction\b/i,
    /\bcoherent contradiction\b/i,
    /\bsyntactic syntax\b/i,
    /\blinear theorem\b/i,
    /\belectron\b[^.]*\borbits\b/i,
    /\berodes (the|a|an) \w* ?horizon\b/i,
    /\bWithin the \w* ?horizon\b/i,
    /\b(civic|collective|historical) (harbor|horizon)\b/i,
    /\bglacial glacier\b/i,
    /\bradiant photon\b/i,
    /\bevery rule governing\b/i,
  ];

  let sawPrepositionMotion = false;
  let sawSubTreeTrace = false;

  for (const stem of LOGIC_TREE_ORDER) {
    for (let p = 1; p <= 6; p++) {
      const page = generateBabelPage(
        { ...DEFAULT_COORDINATE, page: p, volume: (p % 4) + 1 },
        STARTER_WORD_POOL,
        STARTER_ARABIC_ROOTS,
        'neutral',
        ['literal_grammar'],
        stem
      );
      const seenExact = new Set<string>();
      for (const entry of page.entries) {
        const normalized = entry.text.toLowerCase().trim();
        assert.equal(seenExact.has(normalized), false, `Duplicate sentence on ${stem} p${p}: "${entry.text}"`);
        seenExact.add(normalized);

        for (const pat of forbidden) {
          assert.equal(pat.test(entry.text), false, `Forbidden pattern ${pat} found in ${stem} p${p}: "${entry.text}"`);
        }
        if (/\b(flies across|swims through)\b/i.test(entry.text)) {
          sawPrepositionMotion = true;
        }
        if (entry.trace.subjectBranch && entry.trace.objectBranch) {
          sawSubTreeTrace = true;
        }
      }
    }
  }

  // Also explicitly verify Biology Volume 12 · Page 024 (the exact page the user tested)
  const bioPage24 = generateBabelPage(
    { ...DEFAULT_COORDINATE, volume: 12, page: 24 },
    STARTER_WORD_POOL,
    STARTER_ARABIC_ROOTS,
    'neutral',
    ['literal_grammar'],
    'biology'
  );
  for (const entry of bioPage24.entries) {
    for (const pat of forbidden) {
      assert.equal(pat.test(entry.text), false, `Forbidden pattern ${pat} in Biology V12 P024: "${entry.text}"`);
    }
  }

  assert.equal(sawPrepositionMotion, true, 'Expected biology sweep to emit natural preposition motion (flies across / swims through)');
  assert.equal(sawSubTreeTrace, true, 'Expected entries to record subjectBranch & objectBranch traces');
});

test('Phase A first-principles laws derive capabilities from properties without hardcoded species overrides', () => {
  // 1. Catalogued concepts derive from measurable properties (not hardcoded penguin/glass flags)
  assert.equal(CONCEPT_ONTOLOGY.penguin.overrides, undefined);
  assert.equal(CONCEPT_ONTOLOGY.glass.licences?.brittle, undefined);

  const penguin = resolveConceptCapabilities('penguin');
  const falcon = resolveConceptCapabilities('falcon');
  const glass = resolveConceptCapabilities('glass');
  const fish = resolveConceptCapabilities('fish');

  assert.equal(penguin?.capabilities.can_fly.value, false);
  assert.equal(penguin?.capabilities.can_fly.derivedByLaw, 'law_wing_loading_flight');
  assert.equal(penguin?.capabilities.can_swim.value, true);
  assert.equal(penguin?.capabilities.can_swim.derivedByLaw, 'law_wing_loading_flight');
  assert.equal(falcon?.capabilities.can_fly.value, true);
  assert.equal(falcon?.capabilities.can_fly.derivedByLaw, 'law_wing_loading_flight');
  assert.equal(fish?.capabilities.respire_underwater.value, true);
  assert.equal(fish?.capabilities.respire_underwater.derivedByLaw, 'law_wing_loading_flight');
  assert.equal(glass?.capabilities.brittle.value, true);
  assert.equal(glass?.capabilities.brittle.derivedByLaw, 'law_material_fracture');
  assert.equal(glass?.capabilities.floats.value, false);

  // 2. Brand-new invented heavy feathered creature -> infeasible flight (400 kg/m^2 > 25 limit) + AST speed = 20 m/s
  const heavyGlider = deriveCapabilitiesFromProperties({
    mass_kg: 80,
    volume_m3: 0.09,
    wing_area_m2: 0.2,
    appendage: 'feathered_wing',
    distance_m: 120,
    time_s: 6,
  });
  const heavyFly = heavyGlider.find((l) => l.lawId === 'law_wing_loading_flight');
  const heavyBuoy = heavyGlider.find((l) => l.lawId === 'law_density_buoyancy');
  const heavySpeed = heavyGlider.find((l) => l.lawId === 'law_kinematics_speed');
  assert.equal(heavyFly?.outputs.find((o) => o.capability === 'can_fly')?.value, false);
  assert.equal(heavyBuoy?.outputs.find((o) => o.capability === 'floats')?.value, true);
  assert.equal(heavySpeed?.outputs.find((o) => o.capability === 'speed_m_s')?.value, 20);
  const heavyClaims = summarizeDerivedClaims('Kestrel-X', heavyGlider);
  assert.ok(heavyClaims.some((c) => c.includes('20 m/s')));

  // 3. Brand-new invented light membranous flyer -> feasible flight (6.29 kg/m^2 <= 25 limit)
  const lightFlyer = deriveCapabilitiesFromProperties({
    mass_kg: 2.2,
    wing_area_m2: 0.35,
    appendage: 'membranous_wing',
  });
  assert.equal(
    lightFlyer.find((l) => l.lawId === 'law_wing_loading_flight')?.outputs.find((o) => o.capability === 'can_fly')?.value,
    true
  );

  // 4. Brand-new metallic ductile alloy -> ductile, NOT brittle
  const alloy = deriveCapabilitiesFromProperties({
    mass_kg: 8.9,
    volume_m3: 0.001,
    bond_type: 'metallic',
    ductility_index: 0.72,
    hardness_mohs: 3.0,
  });
  const alloyFrac = alloy.find((l) => l.lawId === 'law_material_fracture');
  assert.equal(alloyFrac?.outputs.find((o) => o.capability === 'brittle')?.value, false);
  assert.equal(alloyFrac?.outputs.find((o) => o.capability === 'ductile')?.value, true);

  // 5. Domain-exit laws halt cleanly on zero denominators (never Infinity)
  const zeroTime = deriveCapabilitiesFromProperties({ distance_m: 100, time_s: 0 });
  assert.equal(zeroTime[0].status, 'domain_exit');
  assert.equal(zeroTime[0].formula.includes('undefined'), true);

  const zeroVolume = deriveCapabilitiesFromProperties({ mass_kg: 10, volume_m3: 0 });
  assert.equal(zeroVolume[0].status, 'domain_exit');

  // 6. Insufficient input never fabricates answers
  const partial = deriveCapabilitiesFromProperties({ mass_kg: 5 });
  assert.equal(partial[0].status, 'insufficient_input');
  assert.equal(partial[0].outputs.length, 0);
});

test('Phase B cross-branch event hooks connect unrelated stems with zero canned closing templates', () => {
  const cannedClosings = [
    'Biological function holds only inside its structural boundary.',
    'Living systems sustain order by routing fuel strictly to living cells.',
    'Every transition conserves the quantities fixed by physical law.',
    'No valid inference follows from an inconsistent premise.',
    'Structure holds only where the domain remains well defined.',
    'Reaction pathways stay fixed by bond type and reagent role.',
    'Judgment remains tethered to evidence rather than bare habit.',
    'Shared records endure only when institutions keep clear custody.',
    'Reliable systems separate formal software from physical instruments.',
    'Meaning stays legible when syntax, lexicon, and usage align.',
  ];

  let sawCrossBranchLink = false;
  let sawEventHook = false;

  for (const stem of LOGIC_TREE_ORDER) {
    for (let p = 1; p <= 4; p++) {
      const page = generateBabelPage(
        { ...DEFAULT_COORDINATE, volume: 12, page: p * 6 },
        STARTER_WORD_POOL,
        STARTER_ARABIC_ROOTS,
        'neutral',
        ['literal_grammar'],
        stem
      );
      for (const entry of page.entries) {
        for (const canned of cannedClosings) {
          assert.equal(entry.text.includes(canned), false, `Found deleted canned closing in ${stem}: "${entry.text}"`);
        }
        if (entry.trace.eventHook) sawEventHook = true;
        if (entry.trace.hookTargetDomain && entry.trace.hookTargetDomain !== stem) {
          sawCrossBranchLink = true;
        }
      }
    }
  }

  assert.equal(sawEventHook, true, 'Expected generated entries to carry Layer 3 eventHook metadata');
  assert.equal(sawCrossBranchLink, true, 'Expected hooks to link across different stems automatically');
});

test('Phase C Fact Ledger detects duplicates, capability contradictions, and law violations while exempting metaphor', () => {
  const emptyLedger = buildFactLedgerFromEntries([]);

  // 1. Law violation: literal penguin flight conflicts with derived law_wing_loading_flight (can_fly=false)
  const lawCheck = checkClaimAgainstLedger(emptyLedger, {
    lineNumber: 1,
    paragraphIndex: 0,
    subject: 'penguin',
    predicate: 'flies across',
    object: 'harbor',
    domain: 'biology',
    modality: 'fact',
    source: 'asserted',
    rawText: 'A penguin flies across the harbor.',
  });
  assert.equal(lawCheck.some((c) => c.kind === 'law_violation'), true);

  // 2. Metaphor exemption: figurative penguin flight is explicitly allowed without triggering literal conflict
  const metaphorCheck = checkClaimAgainstLedger(emptyLedger, {
    lineNumber: 2,
    paragraphIndex: 0,
    subject: 'penguin',
    predicate: 'flies across',
    object: 'horizon',
    domain: 'biology',
    modality: 'metaphor',
    source: 'metaphor',
    rawText: 'A penguin flies across the horizon.',
  });
  assert.equal(metaphorCheck.length, 0);

  // 3. Duplicate literal claim and boolean capability contradiction
  const seededLedger = buildFactLedgerFromEntries([
    {
      id: 'e1',
      lineNumber: 1,
      paragraphIndex: 0,
      ruleFamily: 'literal_grammar',
      modality: 'fact',
      text: 'The falcon flies across the harbor.',
      trace: {
        skeleton: 'S',
        rulesApplied: [],
        semanticPath: '[falcon:biology] --(flies across)--> [harbor:physics]',
        logicDomain: 'biology',
        modality: 'fact',
        atmosphereContext: 'neutral',
        parseTree: { label: 'S' },
      },
    },
  ]);

  const dup = checkClaimAgainstLedger(seededLedger, {
    lineNumber: 2,
    paragraphIndex: 1,
    subject: 'falcon',
    predicate: 'flies across',
    object: 'harbor',
    domain: 'biology',
    modality: 'fact',
    source: 'asserted',
    rawText: 'The falcon flies across the harbor.',
  });
  assert.equal(dup.some((c) => c.kind === 'duplicate_claim'), true);

  seededLedger.facts.push({
    id: 'fact_cap_1',
    lineNumber: 3,
    paragraphIndex: 1,
    subject: 'entity-x',
    predicate: 'can_fly',
    value: true,
    domain: 'physics',
    modality: 'fact',
    source: 'derived_law',
    rawText: 'Entity-X can fly.',
  });
  const contra = checkClaimAgainstLedger(seededLedger, {
    lineNumber: 4,
    paragraphIndex: 2,
    subject: 'entity-x',
    predicate: 'can_fly',
    value: false,
    domain: 'physics',
    modality: 'fact',
    source: 'derived_law',
    rawText: 'Entity-X cannot fly.',
  });
  assert.equal(contra.some((c) => c.kind === 'capability_contradiction'), true);

  // 4. Generated pages across all 9 stems should produce 0 conflicts in their Fact Ledger
  for (const stem of LOGIC_TREE_ORDER) {
    const page = generateBabelPage(
      { ...DEFAULT_COORDINATE, volume: 12, page: 24 },
      STARTER_WORD_POOL,
      STARTER_ARABIC_ROOTS,
      'neutral',
      ['literal_grammar'],
      stem
    );
    assert.ok(page.factLedger, `Expected factLedger on ${stem}`);
    assert.ok(page.factLedger!.facts.length >= 6, `Expected structured facts on ${stem}`);
    assert.equal(
      page.factLedger!.conflicts.length,
      0,
      `Unexpected conflicts on ${stem}: ${page.factLedger!.conflicts.map((c) => c.message).join(' | ')}`
    );
  }
});

test('Phase C Batch JSONL emits law_derivation & counterfactual tuples with honest diversity metrics', () => {
  const samples = generateSyntheticBatch(
    25,
    STARTER_WORD_POOL,
    STARTER_ARABIC_ROOTS,
    'neutral',
    ['literal_grammar', 'math_python_ast', 'metaphor_bridge'],
    4201,
    'all'
  );
  const metrics = computeBatchDiversityMetrics(samples);

  assert.equal(metrics.totalSamples, 25);
  assert.equal(metrics.uniqueCompletions, 25);
  assert.ok(metrics.uniqueSkeletons >= 4, `Expected >=4 unique skeletons, got ${metrics.uniqueSkeletons}`);
  assert.ok(metrics.uniqueDomains >= 4, `Expected >=4 stems covered, got ${metrics.uniqueDomains}`);
  assert.ok(metrics.taskTypeCounts.law_derivation >= 2, 'Expected real law_derivation records');
  assert.ok(metrics.taskTypeCounts.counterfactual >= 2, 'Expected real counterfactual records');
  assert.ok(metrics.derivedRatioPercent >= 20, 'Expected >=20% law/AST verified share');

  const jsonlLines = formatSamplesAsJsonl(samples).split('\n').filter(Boolean);
  assert.equal(jsonlLines.length, 25);
  const parsed = jsonlLines.map((line) => JSON.parse(line));
  assert.ok(parsed.some((r) => r.task_type === 'counterfactual'));
  assert.ok(parsed.some((r) => r.task_type === 'law_derivation'));
  assert.ok(parsed.some((r) => typeof r.semantic_triple === 'string' && r.semantic_triple.includes('|')));
});

test('Phase D STEM law library derives exact values and enforces strict domain-exit guards', () => {
  // Law 5: Pure Logic deduction & symmetric non-contradiction
  assert.equal(
    evaluateLogicDeductionLaw({ rule: 'modus_ponens', p: true, implies: true }).outputs[0]?.value,
    true
  );
  assert.equal(
    evaluateLogicDeductionLaw({ rule: 'modus_ponens', p: false, implies: true }).outputs[0]?.value,
    false
  );
  assert.equal(
    evaluateLogicDeductionLaw({ rule: 'modus_tollens', q: false, implies: true }).outputs[0]?.value,
    true
  );
  assert.equal(
    evaluateLogicDeductionLaw({ rule: 'contrapositive', p: true, q: false }).outputs[0]?.value,
    true
  );
  assert.equal(
    evaluateLogicDeductionLaw({ rule: 'contradiction_check', p: true, q: false }).outputs[0]?.value,
    false
  );
  assert.equal(
    evaluateLogicDeductionLaw({ rule: 'contradiction_check', p: false, q: true }).outputs[0]?.value,
    false
  );
  assert.equal(
    evaluateLogicDeductionLaw({ rule: 'contradiction_check', p: true, q: true }).outputs[0]?.value,
    true
  );

  // Law 6: Newton's second law + domain-exit at m=0
  assert.equal(
    evaluateForceAccelerationLaw({ force_n: 20, mass_kg: 4 })?.outputs[0]?.value,
    5
  );
  assert.equal(
    evaluateForceAccelerationLaw({ force_n: 20, mass_kg: 0 })?.status,
    'domain_exit'
  );

  // Law 7: Kinetic energy + negative mass domain-exit
  assert.equal(
    evaluateKineticEnergyLaw({ mass_kg: 2, velocity_m_s: 3 })?.outputs[0]?.value,
    9
  );
  assert.equal(
    evaluateKineticEnergyLaw({ mass_kg: -1, velocity_m_s: 3 })?.status,
    'domain_exit'
  );

  // Law 8: Wave speed + non-positive frequency domain-exit
  assert.equal(
    evaluateWaveSpeedLaw({ frequency_hz: 100, wavelength_m: 3.4 })?.outputs[0]?.value,
    340
  );
  assert.equal(
    evaluateWaveSpeedLaw({ frequency_hz: 0, wavelength_m: 3.4 })?.status,
    'domain_exit'
  );

  // Law 9: Ohm's law & power + short-circuit R=0 domain-exit
  const ohm = evaluateOhmsLaw({ voltage_v: 12, resistance_ohm: 4 });
  assert.equal(ohm?.outputs.find((o) => o.capability === 'current_a')?.value, 3);
  assert.equal(ohm?.outputs.find((o) => o.capability === 'power_w')?.value, 36);
  assert.equal(evaluateOhmsLaw({ voltage_v: 12, resistance_ohm: 0 })?.status, 'domain_exit');

  // Law 10: Thermal phase + mp >= bp domain-exit
  assert.equal(
    evaluateThermalPhaseLaw({ temperature_c: -5, melting_point_c: 0, boiling_point_c: 100 })?.outputs[0]?.value,
    'solid'
  );
  assert.equal(
    evaluateThermalPhaseLaw({ temperature_c: 25, melting_point_c: 0, boiling_point_c: 100 })?.outputs[0]?.value,
    'liquid'
  );
  assert.equal(
    evaluateThermalPhaseLaw({ temperature_c: 120, melting_point_c: 0, boiling_point_c: 100 })?.outputs[0]?.value,
    'gas'
  );
  assert.equal(
    evaluateThermalPhaseLaw({ temperature_c: 25, melting_point_c: 100, boiling_point_c: 50 })?.status,
    'domain_exit'
  );

  // Law 11: pH classification + scale guard
  const acid = evaluateSolutionPhLaw({ ph: 3 });
  assert.equal(acid?.outputs.find((o) => o.capability === 'ph_class')?.value, 'acidic');
  assert.equal(acid?.outputs.find((o) => o.capability === 'poh')?.value, 11);
  assert.equal(evaluateSolutionPhLaw({ ph: 15 })?.status, 'domain_exit');

  // Law 12: Molarity + zero volume domain-exit
  assert.equal(
    evaluateMolarConcentrationLaw({ moles: 2, volume_l: 4 })?.outputs[0]?.value,
    0.5
  );
  assert.equal(
    evaluateMolarConcentrationLaw({ moles: 2, volume_l: 0 })?.status,
    'domain_exit'
  );

  // Law 13: Planar geometry area + non-positive dimension guard
  assert.equal(
    evaluateGeometryAreaLaw({ shape: 'rectangle', width: 6, height: 7 }).outputs[0]?.value,
    42
  );
  assert.equal(
    evaluateGeometryAreaLaw({ shape: 'triangle', width: 10, height: 4 }).outputs[0]?.value,
    20
  );
  assert.equal(
    evaluateGeometryAreaLaw({ shape: 'rectangle', width: 0, height: 7 }).status,
    'domain_exit'
  );

  assert.equal(STEM_LAW_CATALOG.length, 9);
});

test('Phase D ontology property concepts derive cleanly and knowledge graph has zero cycles', () => {
  const copper = resolveConceptCapabilities('copper');
  assert.ok(copper);
  assert.equal(copper.capabilities.ductile?.value, true);
  assert.equal(copper.capabilities.brittle?.value, false);
  assert.equal(copper.capabilities.floats?.value, false);
  const copperPhase = copper.derivedLaws.find((l) => l.lawId === 'law_thermal_phase');
  assert.equal(copperPhase?.outputs[0]?.value, 'solid');

  const water = resolveConceptCapabilities('water');
  assert.ok(water);
  const waterPh = water.derivedLaws.find((l) => l.lawId === 'law_solution_ph');
  assert.equal(waterPh?.outputs.find((o) => o.capability === 'ph_class')?.value, 'neutral');
  const waterPhase = water.derivedLaws.find((l) => l.lawId === 'law_thermal_phase');
  assert.equal(waterPhase?.outputs[0]?.value, 'liquid');

  const circuit = resolveConceptCapabilities('circuit_12v');
  assert.ok(circuit);
  const circuitOhm = circuit.derivedLaws.find((l) => l.lawId === 'law_ohms_law');
  assert.equal(circuitOhm?.outputs.find((o) => o.capability === 'current_a')?.value, 3);
  assert.equal(circuitOhm?.outputs.find((o) => o.capability === 'power_w')?.value, 36);

  const waterClaims = summarizeDerivedClaims('Pure Water', water.derivedLaws);
  assert.ok(waterClaims.some((c) => c.includes('liquid phase')));
  assert.ok(waterClaims.some((c) => c.includes('neutral')));

  // Automated DAG cycle check on LOGIC_TREE dependsOn
  const visitingStem = new Set<string>();
  const visitedStem = new Set<string>();
  const dfsStem = (id: string) => {
    assert.equal(visitingStem.has(id), false, `Cycle detected in LOGIC_TREE at ${id}`);
    if (visitedStem.has(id)) return;
    visitingStem.add(id);
    for (const dep of LOGIC_TREE[id as keyof typeof LOGIC_TREE].dependsOn) {
      assert.ok(LOGIC_TREE[dep], `Unknown stem dependency ${dep} from ${id}`);
      dfsStem(dep);
    }
    visitingStem.delete(id);
    visitedStem.add(id);
  };
  for (const id of LOGIC_TREE_ORDER) dfsStem(id);

  // Automated cycle check on CONCEPT_ONTOLOGY isA chain
  for (const [id, node] of Object.entries(CONCEPT_ONTOLOGY)) {
    const seen = new Set<string>([id]);
    let cur = node.isA;
    while (cur) {
      assert.equal(seen.has(cur), false, `Cycle detected in CONCEPT_ONTOLOGY isA at ${cur}`);
      seen.add(cur);
      cur = CONCEPT_ONTOLOGY[cur]?.isA;
    }
  }

  // Every noun in STARTER_WORD_POOL must be mapped to a registered WORD_SUBTREE_META branch
  for (const w of STARTER_WORD_POOL.filter((entry) => entry.pos === 'noun')) {
    assert.ok(w.wordBranch, `Noun "${w.word}" missing wordBranch`);
    assert.ok(WORD_SUBTREE_META[w.wordBranch!], `Noun "${w.word}" references unknown branch "${w.wordBranch}"`);
  }
});

test('Phase D generateSyntheticBatch enforces 0% duplicate triples and multi-stem STEM laws deterministically', () => {
  const rules: RuleFamily[] = ['literal_grammar', 'math_python_ast', 'metaphor_bridge', 'sarcasm_polarity'];
  const batchA = generateSyntheticBatch(40, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', rules, 4201, 'all');
  const batchB = generateSyntheticBatch(40, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', rules, 4201, 'all');

  assert.equal(batchA.length, 40);
  assert.deepEqual(batchA, batchB);

  const metrics = computeBatchDiversityMetrics(batchA);
  assert.equal(metrics.duplicateTripleRatePercent, 0, 'Expected 0% duplicate semantic triples');
  assert.ok(metrics.uniqueCompletions === 40, 'Expected 40 unique completions');
  assert.ok(metrics.uniqueDomains >= 6, `Expected >=6 stems covered, got ${metrics.uniqueDomains}`);

  const lawsSeen = new Set<string>();
  for (const s of batchA) {
    const m = /Layer 3 Law:\s*(law_[a-z_]+)/.exec(s.reasoning_trace);
    if (m) lawsSeen.add(m[1]);
  }
  assert.ok(lawsSeen.size >= 5, `Expected >=5 distinct laws in 40-sample batch, got ${[...lawsSeen].join(', ')}`);

  // Single-stem focused Logic & Artifact batches should yield their respective STEM laws cleanly
  const logicBatch = generateSyntheticBatch(12, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', ['literal_grammar'], 777, 'logic');
  assert.ok(logicBatch.some((s) => s.reasoning_trace.includes('law_logic_deduction')));
  assert.equal(computeBatchDiversityMetrics(logicBatch).duplicateTripleRatePercent, 0);

  const artifactBatch = generateSyntheticBatch(12, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', ['literal_grammar'], 888, 'artifact');
  assert.ok(artifactBatch.some((s) => s.reasoning_trace.includes('law_ohms_law')));
  assert.equal(computeBatchDiversityMetrics(artifactBatch).duplicateTripleRatePercent, 0);
});

test('Phase E multi-step algebra, chained STEM laws, logic chains, and Python Big-O tasks verify live', () => {
  // Multi-step linear algebra verified by recursive-descent AST solver
  for (let i = 0; i < 6; i++) {
    const alg = generateLinearAlgebraTask(i, 1000 + i * 77, 'HEX-01 / W1 / S1 / V01 / P001', 'neutral');
    assert.ok(alg, `Expected verified linear algebra task at i=${i}`);
    assert.equal(alg.task_type, 'ast_derivation');
    assert.ok(alg.reasoning_trace.includes('law_linear_algebra'));
    assert.ok(alg.semantic_triple?.includes('solves_for'));
  }

  // Multi-premise logic chains
  for (let i = 0; i < 6; i++) {
    const lg = generateMultiPremiseLogicTask(i, 2000 + i * 31, 'HEX-01 / W1 / S1 / V01 / P001', 'neutral');
    assert.equal(lg.logic_domain, 'logic');
    assert.ok(lg.reasoning_trace.includes('MULTI_PREMISE_LOGIC'));
  }

  // Two-step chained STEM laws across physics, artifact (circuit), and chemistry (dilution)
  for (const focus of ['physics', 'artifact', 'chemistry'] as const) {
    const chained = generateChainedStemLawTask(1, 3003, 'HEX-01 / W1 / S1 / V01 / P001', 'neutral', focus);
    assert.ok(chained, `Expected chained STEM law for ${focus}`);
    assert.equal(chained.logic_domain, focus);
    assert.ok(chained.reasoning_trace.includes('Step 1'));
  }

  // Live AST-verified Python Big-O Q&A
  const pySamples = new Set<string>();
  for (let i = 0; i < 16; i++) {
    const py = generatePythonComplexityTask(i, 5000 + i * 97, 'HEX-01 / W1 / S1 / V01 / P001', 'technical_debug');
    assert.ok(py, `Expected Python Big-O sample at i=${i}`);
    assert.equal(py.task_type, 'ast_derivation');
    assert.ok(/O\(/.test(py.completion), `Expected Big-O notation in "${py.completion}"`);
    pySamples.add(py.completion);
  }
  assert.ok(pySamples.size >= 3, `Expected varied Big-O outputs, got ${pySamples.size}`);
});

test('Phase E mixed JSONL batch balances every enabled rule family with 0% duplicate triples', () => {
  const allRules: RuleFamily[] = [
    'literal_grammar',
    'metaphor_bridge',
    'sarcasm_polarity',
    'arabic_roots',
    'math_python_ast',
  ];
  const batch = generateSyntheticBatch(36, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', allRules, 4201, 'all');
  assert.equal(batch.length, 36);

  const familyCounts = new Map<string, number>();
  for (const s of batch) {
    familyCounts.set(s.rule_family, (familyCounts.get(s.rule_family) ?? 0) + 1);
  }
  for (const r of allRules) {
    const n = familyCounts.get(r) ?? 0;
    assert.ok(n >= 3, `Rule family "${r}" was starved (count=${n}). Counts: ${JSON.stringify(Object.fromEntries(familyCounts))}`);
  }

  const metrics = computeBatchDiversityMetrics(batch);
  assert.equal(metrics.duplicateTripleRatePercent, 0);
  assert.equal(metrics.uniqueCompletions, 36);
  assert.ok(metrics.uniqueDomains >= 8, `Expected >=8 stems covered, got ${metrics.uniqueDomains}`);

  // Expanded lexicon counts verified (grew further in Phase F)
  assert.ok(STARTER_WORD_POOL.length >= 252);
  assert.ok(STARTER_WORD_POOL.filter((w) => w.pos === 'noun').length >= 137);
});

test('Phase F fixes sarcasm modality, Arabic double-prefix, multi-sense walls, and CSV quarantine', () => {
  const allRules: RuleFamily[] = [
    'literal_grammar',
    'metaphor_bridge',
    'sarcasm_polarity',
    'arabic_roots',
    'math_python_ast',
  ];

  // 1. 60-sample all-5-rules batch stays balanced with 0% duplicate triples across 9/9 stems
  const batch = generateSyntheticBatch(60, STARTER_WORD_POOL, STARTER_ARABIC_ROOTS, 'neutral', allRules, 4201, 'all');
  assert.equal(batch.length, 60);

  const metrics = computeBatchDiversityMetrics(batch);
  assert.equal(metrics.duplicateTripleRatePercent, 0, 'Expected 0% duplicate semantic triples at 60 samples');
  assert.equal(metrics.uniqueCompletions, 60, 'Expected 60 unique completions');
  assert.equal(metrics.uniqueDomains, 9, `Expected 9/9 stems covered, got ${metrics.uniqueDomains}`);

  // 2. Sarcasm modality exports 'sarcasm' (never 'fact')
  const sarcasmSamples = batch.filter((s) => s.rule_family === 'sarcasm_polarity');
  assert.ok(sarcasmSamples.length >= 5, `Expected >=5 sarcasm samples, got ${sarcasmSamples.length}`);
  for (const s of sarcasmSamples) {
    assert.equal(s.modality, 'sarcasm', `Expected modality 'sarcasm', got '${s.modality}'`);
    assert.ok(s.reasoning_trace.includes('Modality: [SARCASM]'), `Trace missing [SARCASM]: ${s.reasoning_trace}`);
  }

  // 3. Arabic completion must NOT double-print the Arabic script prefix
  const arabicSamples = batch.filter((s) => s.rule_family === 'arabic_roots');
  assert.ok(arabicSamples.length >= 5, `Expected >=5 Arabic samples, got ${arabicSamples.length}`);
  for (const s of arabicSamples) {
    assert.equal(
      s.completion.includes(' — ') && s.completion.split(' — ')[0] === s.completion.split(' — ')[1]?.slice(0, s.completion.split(' — ')[0].length),
      false,
      `Arabic completion doubled script prefix: ${s.completion}`
    );
    const firstSentence = s.completion.split(' (')[0];
    assert.equal(
      s.completion.indexOf(firstSentence, 1),
      -1,
      `Arabic phrase repeated inside completion: ${s.completion}`
    );
  }

  // 4. Expanded pool has unique IDs and 100% noun-to-wall stem alignment
  const ids = new Set<string>();
  for (const entry of STARTER_WORD_POOL) {
    assert.equal(ids.has(entry.id), false, `Duplicate WordEntry id: ${entry.id}`);
    ids.add(entry.id);
    if (entry.pos === 'noun') {
      assert.ok(entry.wordBranch, `Noun "${entry.word}" missing wordBranch`);
      const meta = WORD_SUBTREE_META[entry.wordBranch!];
      assert.ok(meta, `Noun "${entry.word}" references unknown branch "${entry.wordBranch}"`);
      assert.equal(
        entry.logicDomain,
        meta.stem,
        `Noun "${entry.word}" domain "${entry.logicDomain}" disagrees with branch "${entry.wordBranch}" stem "${meta.stem}"`
      );
    }
  }

  // 5. Polysemous words occupy multiple distinct walls with unique senseId/senseLabel
  for (const poly of ['cell', 'root', 'solution', 'current', 'power', 'field', 'node']) {
    const senses = STARTER_WORD_POOL.filter((w) => w.word === poly && w.pos === 'noun');
    const branches = new Set(senses.map((s) => s.wordBranch));
    const senseIds = new Set(senses.map((s) => s.senseId));
    assert.ok(senses.length >= 2, `Expected >=2 senses for "${poly}", got ${senses.length}`);
    assert.ok(branches.size >= 2, `Expected >=2 distinct branches for "${poly}", got ${branches.size}`);
    assert.equal(senseIds.size, senses.length, `Expected unique senseIds for "${poly}"`);
    assert.ok(senses.every((s) => Boolean(s.senseLabel)), `Expected senseLabel on all senses of "${poly}"`);
  }

  // 6. Branch-validated CSV importer handles multi-sense, legacy unmapped, and quarantined rows
  const csv = [
    'word,frequency,stem,word_branch,sense_label,logic_domain',
    'wave,400,wave,physics/force-quantity,Periodic Wave,physics',
    'wave,400,wave,physics/landscape/force,Ocean Wave,physics',
    'tessellate,120,tessell,,,',
    'ghostword,50,ghost,physics/nonexistent-wall,Ghost,',
    'badstem,50,bad,biology/cell,Wrong Stem,physics',
  ].join('\n');
  const csvResult = parseWordPoolCsv(csv, new Set());
  assert.equal(csvResult.imported.length, 3);
  assert.equal(csvResult.mappedToBranch, 2);
  assert.equal(csvResult.unmapped, 1);
  assert.equal(csvResult.quarantined.length, 2);
  assert.ok(csvResult.quarantined.some((q) => q.word === 'ghostword' && q.reason.includes('Unknown word_branch')));
  assert.ok(csvResult.quarantined.some((q) => q.word === 'badstem' && q.reason.includes('belongs to stem')));

  // 7. New verbs & adjectives are contracted properly in WORD_SUBTREE_META space
  const cellBio = STARTER_WORD_POOL.find((w) => w.word === 'cell' && w.senseId === 'living_cell')!;
  const cellGrid = STARTER_WORD_POOL.find((w) => w.word === 'cell' && w.senseId === 'grid_cell')!;
  const cellBat = STARTER_WORD_POOL.find((w) => w.word === 'cell' && w.senseId === 'electrochemical_cell')!;
  assert.equal(isValidVerbSelection(cellBio, byWord('metabolizes'), byWord('glucose')), true);
  assert.equal(isValidVerbSelection(cellGrid, byWord('metabolizes'), byWord('glucose')), false);
  assert.equal(isValidVerbSelection(cellBat, byWord('metabolizes'), byWord('glucose')), false);
});

test('Phase G wires Phase F verb hooks, adds 3 property-driven concept nodes, and runs persistent Fact Ledger commands', () => {
  // 1. All 6 Phase F verbs return explicit non-default EventHookTag arrays
  assert.deepEqual(getVerbHooks('validates'), ['formal_order', 'information']);
  assert.deepEqual(getVerbHooks('derives'), ['formal_order']);
  assert.deepEqual(getVerbHooks('emits'), ['radiative_light', 'energy_transfer']);
  assert.deepEqual(getVerbHooks('absorbs'), ['energy_transfer', 'material_change']);
  assert.deepEqual(getVerbHooks('encodes'), ['information', 'formal_order']);
  assert.deepEqual(getVerbHooks('refines'), ['formal_order', 'information']);

  // 2. Concept count >= 24 (expanded to 36 in Phase H), and iron / ethanol / led_circuit derive cleanly
  assert.ok(Object.keys(CONCEPT_ONTOLOGY).length >= 24);

  const iron = resolveConceptCapabilities('iron');
  assert.ok(iron);
  assert.equal(iron.capabilities.ductile?.value, true);
  assert.equal(iron.capabilities.brittle?.value, false);
  assert.equal(iron.capabilities.floats?.value, false);
  assert.equal(iron.derivedLaws.find((l) => l.lawId === 'law_thermal_phase')?.outputs[0]?.value, 'solid');
  assert.equal(iron.derivedLaws.find((l) => l.lawId === 'law_density_buoyancy')?.outputs.find((o) => o.capability === 'density_kg_m3')?.value, 7870);

  const ethanol = resolveConceptCapabilities('ethanol');
  assert.ok(ethanol);
  assert.equal(ethanol.capabilities.floats?.value, true);
  assert.equal(ethanol.derivedLaws.find((l) => l.lawId === 'law_thermal_phase')?.outputs[0]?.value, 'liquid');
  assert.equal(ethanol.derivedLaws.find((l) => l.lawId === 'law_molar_concentration')?.outputs[0]?.value, 0.5);

  const led = resolveConceptCapabilities('led_circuit');
  assert.ok(led);
  const ledOhm = led.derivedLaws.find((l) => l.lawId === 'law_ohms_law');
  assert.equal(ledOhm?.outputs.find((o) => o.capability === 'current_a')?.value, 0.02);
  assert.equal(ledOhm?.outputs.find((o) => o.capability === 'power_w')?.value, 0.1);

  // 3. Persistent Fact Ledger multi-turn command flow
  let state = createEmptyPersistentLedger();
  state = executeLedgerCommand(state, 'why ethanol');
  assert.equal(state.turns.at(-1)?.kind, 'derived_law');
  assert.equal(state.turns.at(-1)?.domain, 'chemistry');

  state = executeLedgerCommand(state, 'ohm V=12 R=4');
  assert.equal(state.turns.at(-1)?.kind, 'derived_law');
  assert.ok(state.turns.at(-1)?.summary.includes('current_a = 3'));
  assert.ok(state.turns.at(-1)?.summary.includes('power_w = 36'));

  // Domain-exit guard on short circuit
  state = executeLedgerCommand(state, 'ohm V=12 R=0');
  assert.equal(state.turns.at(-1)?.modality, 'conflict');
  assert.ok(state.turns.at(-1)?.summary.includes('domain_exit'));

  // Linear equation AST solve
  state = executeLedgerCommand(state, 'solve 3*x + 5 = 20');
  assert.equal(state.turns.at(-1)?.kind, 'ast_check');
  assert.ok(state.turns.at(-1)?.summary.includes('5'));

  // Store fact & block capability contradiction
  state = executeLedgerCommand(state, 'assert probe-a can_fly = true');
  assert.equal(state.turns.at(-1)?.kind, 'assertion');
  const countBeforeConflict = state.facts.length;
  state = executeLedgerCommand(state, 'assert probe-a can_fly = false');
  assert.equal(state.turns.at(-1)?.kind, 'conflict');
  assert.equal(state.turns.at(-1)?.modality, 'conflict');
  assert.equal(state.turns.at(-1)?.conflictsFound[0]?.kind, 'capability_contradiction');
  assert.equal(state.facts.length, countBeforeConflict);

  // Literal law violation blocked, metaphor exempted
  state = executeLedgerCommand(state, 'assert penguin flies across harbor');
  assert.equal(state.turns.at(-1)?.kind, 'conflict');
  assert.equal(state.turns.at(-1)?.conflictsFound[0]?.kind, 'law_violation');

  state = executeLedgerCommand(state, '[metaphor] penguin flies across harbor');
  assert.equal(state.turns.at(-1)?.kind, 'assertion');
  assert.equal(state.turns.at(-1)?.modality, 'metaphor');
  assert.equal(state.turns.at(-1)?.conflictsFound.length, 0);

  // Recall stored fact
  state = executeLedgerCommand(state, 'recall probe-a');
  assert.equal(state.turns.at(-1)?.kind, 'query');
  assert.ok(state.turns.at(-1)?.summary.includes('1 stored fact'));

  // Python complexity check
  state = executeLedgerCommand(state, 'complexity for i in range(n): for j in range(n): pass');
  assert.equal(state.turns.at(-1)?.kind, 'ast_check');
  assert.ok(state.turns.at(-1)?.summary.includes('O(n^2)'));

  // Summary & JSONL export
  const summary = summarizePersistentLedger(state);
  assert.ok(summary.facts.length >= 6);
  assert.equal(summary.conflicts.length, 2);

  const jsonlLines = exportLedgerAsJsonl(state).split('\n').filter(Boolean);
  assert.equal(jsonlLines.length, state.facts.length);
  for (const line of jsonlLines) {
    const parsed = JSON.parse(line);
    assert.ok(parsed.subject && parsed.predicate && parsed.modality && parsed.source);
  }
});

test('Phase H expands general-knowledge ontology (36 nodes) and traces programs step-by-step without eval', () => {
  assert.ok(Object.keys(CONCEPT_ONTOLOGY).length >= 36);

  // Everyday biology & materials derived purely via laws.ts / stemLaws.ts (no overrides!)
  const ostrich = resolveConceptCapabilities('ostrich');
  assert.equal(CONCEPT_ONTOLOGY.ostrich.overrides, undefined);
  assert.equal(ostrich?.capabilities.can_fly?.value, false);
  assert.equal(ostrich?.capabilities.can_fly?.derivedByLaw, 'law_wing_loading_flight');

  const albatross = resolveConceptCapabilities('albatross');
  assert.equal(albatross?.capabilities.can_fly?.value, true);

  const whale = resolveConceptCapabilities('whale');
  assert.equal(whale?.capabilities.can_fly?.value, false);
  assert.equal(whale?.capabilities.can_swim?.value, true);

  const salmon = resolveConceptCapabilities('salmon');
  assert.equal(salmon?.capabilities.respire_underwater?.value, true);

  const ice = resolveConceptCapabilities('ice');
  assert.equal(ice?.capabilities.floats?.value, true);
  assert.equal(ice?.derivedLaws.find((l) => l.lawId === 'law_thermal_phase')?.outputs[0]?.value, 'solid');

  const steam = resolveConceptCapabilities('steam');
  assert.equal(steam?.derivedLaws.find((l) => l.lawId === 'law_thermal_phase')?.outputs[0]?.value, 'gas');

  const oil = resolveConceptCapabilities('olive_oil');
  assert.equal(oil?.capabilities.floats?.value, true);

  const lemon = resolveConceptCapabilities('lemon_juice');
  assert.equal(lemon?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'ph_class')?.value, 'acidic');
  assert.equal(lemon?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'poh')?.value, 11.8);

  const seawater = resolveConceptCapabilities('seawater');
  assert.equal(seawater?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'ph_class')?.value, 'basic');

  const aluminum = resolveConceptCapabilities('aluminum');
  assert.equal(aluminum?.capabilities.ductile?.value, true);
  assert.equal(aluminum?.capabilities.floats?.value, false);

  const quartz = resolveConceptCapabilities('quartz');
  assert.equal(quartz?.capabilities.brittle?.value, true);

  const oak = resolveConceptCapabilities('oak_wood');
  assert.equal(oak?.capabilities.floats?.value, true);

  // Program execution tracer: loop sum
  const sumTrace = traceProgramExecution(`total = 0\nfor i in range(5):\n    total += i\nprint(total)`);
  assert.equal(sumTrace.ok, true);
  assert.equal(sumTrace.truncated, false);
  assert.equal(sumTrace.finalEnv.total, 10);
  assert.deepEqual(sumTrace.outputs, ['10']);
  assert.equal(sumTrace.ast?.kind, 'Program');
  assert.equal(sumTrace.ast?.label, '3 statements');

  // Branching if/else
  const branchTrace = traceProgramExecution(`x = 12\nif x > 10:\n    y = x * 2\nelse:\n    y = x + 5\nprint(y)`);
  assert.equal(branchTrace.ok, true);
  assert.equal(branchTrace.finalEnv.y, 24);
  assert.deepEqual(branchTrace.outputs, ['24']);

  // While halving
  const whileTrace = traceProgramExecution(`n = 16\nsteps = 0\nwhile n > 1:\n    n = n // 2\n    steps += 1\nprint(steps)`);
  assert.equal(whileTrace.ok, true);
  assert.equal(whileTrace.finalEnv.steps, 4);
  assert.deepEqual(whileTrace.outputs, ['4']);

  // Domain-exit division by zero handled cleanly
  const divZeroTrace = traceProgramExecution(`x = 10 / 0`);
  assert.equal(divZeroTrace.ok, false);
  assert.ok(divZeroTrace.error?.includes('Division by zero'));

  // Infinite loop halted cleanly by bounded step/iter cap
  const boundedLoop = traceProgramExecution(`x = 0\nwhile x >= 0:\n    x += 1`);
  assert.equal(boundedLoop.ok, true);
  assert.equal(boundedLoop.truncated, true);

  // Fact Ledger integration: `trace ...` & derived `ostrich` flight violation
  let state = createEmptyPersistentLedger();
  state = executeLedgerCommand(state, 'trace total = 0; for i in range(4): total += i; print(total)');
  assert.equal(state.turns.at(-1)?.kind, 'ast_check');
  assert.ok(state.turns.at(-1)?.summary.includes('stdout: 6'));
  assert.ok(state.facts.some((f) => f.subject === 'program_trace' && f.value === 6));

  state = executeLedgerCommand(state, 'assert ostrich flies across horizon');
  assert.equal(state.turns.at(-1)?.kind, 'conflict');
  assert.equal(state.turns.at(-1)?.conflictsFound[0]?.kind, 'law_violation');
});

test('Phase I links everyday nouns to ontology, adds def/return call-stack tracing, and emits compact program_trace JSONL', () => {
  const expectedLinks: Array<[string, string]> = [
    ['ethanol', 'ethanol'],
    ['quartz', 'quartz'],
    ['albatross', 'albatross'],
    ['salmon', 'salmon'],
    ['iron', 'iron'],
    ['aluminum', 'aluminum'],
    ['ice', 'ice'],
    ['wood', 'oak_wood'],
    ['steam', 'steam'],
    ['seawater', 'seawater'],
    ['oil', 'olive_oil'],
    ['ostrich', 'ostrich'],
    ['whale', 'whale'],
  ];

  for (const [word, conceptId] of expectedLinks) {
    const entry = byWord(word);
    assert.equal(entry.conceptId, conceptId, `${word} should link to ${conceptId}`);
    assert.ok(CONCEPT_ONTOLOGY[conceptId], `Ontology missing ${conceptId}`);
    const resolved = resolveConceptCapabilities(conceptId);
    assert.ok(resolved && resolved.derivedLaws.length > 0, `${conceptId} should derive at least one law`);
    assert.ok(entry.wordBranch && WORD_SUBTREE_META[entry.wordBranch]?.stem === entry.logicDomain);
  }

  // Scientific exclusions protect newly added nouns
  assert.equal(checkPilotVerbContract(byWord('ostrich'), byWord('swims'), byWord('river')).ok, false);
  assert.equal(checkPilotVerbContract(byWord('whale'), byWord('swims'), byWord('harbor')).ok, true);
  assert.equal(checkPilotVerbContract(byWord('albatross'), byWord('flies'), byWord('horizon')).ok, true);
  assert.equal(checkPilotVerbContract(byWord('solvent'), byWord('dissolves'), byWord('iron')).ok, false);
  assert.equal(checkPilotVerbContract(byWord('solvent'), byWord('dissolves'), byWord('wood')).ok, false);
  assert.equal(checkPilotModifierContract(byWord('aqueous'), byWord('wood')).ok, false);
  assert.equal(checkPilotModifierContract(byWord('aqueous'), byWord('seawater')).ok, true);

  // User-defined def/return with isolated local frames and callStack trace
  const fnTrace = traceProgramExecution(
    `def double_inc(n):\n    y = n * 2\n    return y + 1\na = double_inc(4)\nprint(a)`
  );
  assert.equal(fnTrace.ok, true);
  assert.equal(fnTrace.truncated, false);
  assert.deepEqual(fnTrace.outputs, ['9']);
  assert.equal(fnTrace.finalEnv.a, 9);
  assert.equal(fnTrace.finalEnv.y, undefined, 'Local variable y must not leak into global frame');
  assert.ok(
    fnTrace.steps.some((s) => (s.callStack?.length ?? 0) === 2 && s.callStack?.[1] === 'double_inc(n=4)'),
    'Expected active callStack frame for double_inc(n=4)'
  );
  assert.equal(fnTrace.ast?.children?.[0]?.kind, 'FuncDef');

  // Multiple calls in one expression (nested evaluation order)
  const sqDiffTrace = traceProgramExecution(`def sq(x):\n    return x * x\nout = sq(5) - sq(2)\nprint(out)`);
  assert.equal(sqDiffTrace.ok, true);
  assert.deepEqual(sqDiffTrace.outputs, ['21']);
  assert.equal(sqDiffTrace.finalEnv.out, 21);

  // Bounded recursion guard stops runaway calls cleanly at MAX_CALL_DEPTH
  const runaway = traceProgramExecution(`def spin(x):\n    return spin(x + 1)\nprint(spin(0))`);
  assert.equal(runaway.ok, false);
  assert.ok(runaway.error?.includes(`Maximum call depth (${MAX_CALL_DEPTH})`));

  // Direct compact program_trace generator emits live-verified S01[L...] deltas
  const sample = generateProgramTraceTask(0, 4242, formatCoordinate(DEFAULT_COORDINATE), 'neutral');
  assert.ok(sample);
  assert.equal(sample.rule_family, 'math_python_ast');
  assert.equal(sample.task_type, 'ast_derivation');
  assert.ok(sample.reasoning_trace.includes('S01[L'));
  assert.ok(sample.semantic_triple?.startsWith('program_trace('));

  // Batch export includes program_trace tuples inside math_python_ast with 0% duplicate triples
  const batch = generateSyntheticBatch(
    18,
    STARTER_WORD_POOL,
    STARTER_ARABIC_ROOTS,
    'neutral',
    ['math_python_ast'],
    4242,
    'all'
  );
  assert.ok(batch.some((s) => s.semantic_triple?.startsWith('program_trace(')));
  const metrics = computeBatchDiversityMetrics(batch);
  assert.equal(metrics.duplicateTripleRatePercent, 0);
});

test('Phase J adds bounded list/array tracing (index, append, len, for-each) and 6 everyday concepts (42 total)', () => {
  // 42+ concept nodes total, zero overrides
  assert.ok(Object.keys(CONCEPT_ONTOLOGY).length >= 42);

  const rain = resolveConceptCapabilities('rain');
  assert.equal(rain?.derivedLaws.find((l) => l.lawId === 'law_kinematics_speed')?.outputs[0]?.value, 9);
  assert.equal(rain?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'ph_class')?.value, 'acidic');
  assert.equal(byWord('rain').conceptId, 'rain');

  const nitrogen = resolveConceptCapabilities('nitrogen_gas');
  assert.equal(nitrogen?.derivedLaws.find((l) => l.lawId === 'law_thermal_phase')?.outputs[0]?.value, 'gas');
  assert.equal(byWord('nitrogen').conceptId, 'nitrogen_gas');

  const mercury = resolveConceptCapabilities('mercury');
  assert.equal(mercury?.derivedLaws.find((l) => l.lawId === 'law_thermal_phase')?.outputs[0]?.value, 'liquid');
  assert.equal(mercury?.capabilities.floats?.value, false);
  assert.equal(byWord('mercury').conceptId, 'mercury');

  const cork = resolveConceptCapabilities('cork');
  assert.equal(cork?.capabilities.floats?.value, true);
  assert.equal(byWord('cork').conceptId, 'cork');

  const vinegar = resolveConceptCapabilities('vinegar');
  assert.equal(vinegar?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'ph_class')?.value, 'acidic');
  assert.equal(byWord('vinegar').conceptId, 'vinegar');

  const soda = resolveConceptCapabilities('baking_soda_solution');
  assert.equal(soda?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'ph_class')?.value, 'basic');

  // Guardrails protect new nouns
  assert.equal(checkPilotVerbContract(byWord('solvent'), byWord('dissolves'), byWord('cork')).ok, false);
  assert.equal(checkPilotModifierContract(byWord('aqueous'), byWord('mercury')).ok, false);
  assert.equal(checkPilotModifierContract(byWord('crystalline'), byWord('cork')).ok, false);

  // List append + for-each + len() + immutable historical snapshots
  const listTrace = traceProgramExecution(
    `nums = [3, 5, 8]\ntotal = 0\nnums.append(4)\nfor x in nums:\n    total += x\nprint(total, len(nums))`
  );
  assert.equal(listTrace.ok, true);
  assert.deepEqual(listTrace.outputs, ['20 4']);
  assert.equal(listTrace.finalEnv.total, 20);
  assert.deepEqual(listTrace.finalEnv.nums, [3, 5, 8, 4]);
  assert.deepEqual(listTrace.steps[0].env.nums, [3, 5, 8], 'Step 1 snapshot must remain unmutated after append');
  assert.deepEqual(listTrace.steps[2].env.nums, [3, 5, 8, 4], 'Step 3 snapshot reflects appended element');
  assert.equal(listTrace.ast?.children?.[2]?.kind, 'Append');
  assert.equal(listTrace.ast?.children?.[3]?.kind, 'ForEach');

  // Index read (including negative index) & index mutation
  const mutTrace = traceProgramExecution(`arr = [2, 9, 5]\narr[1] = arr[0] + arr[-1]\narr[0] *= 3\nprint(arr)`);
  assert.equal(mutTrace.ok, true);
  assert.deepEqual(mutTrace.outputs, ['[6, 7, 5]']);
  assert.deepEqual(mutTrace.finalEnv.arr, [6, 7, 5]);
  assert.deepEqual(mutTrace.steps[0].env.arr, [2, 9, 5]);
  assert.equal(mutTrace.ast?.children?.[1]?.kind, 'IndexAssign');

  // Bounds safety: out-of-range index returns clean error
  const oob = traceProgramExecution(`arr = [1, 2]\nx = arr[5]`);
  assert.equal(oob.ok, false);
  assert.ok(oob.error?.includes('IndexError'));

  // Fact Ledger Workbench formats lists cleanly in `trace ...`
  let state = createEmptyPersistentLedger();
  state = executeLedgerCommand(state, 'trace arr = [2, 4]; arr.append(6); print(arr)');
  assert.equal(state.turns.at(-1)?.kind, 'ast_check');
  assert.ok(state.turns.at(-1)?.summary.includes('[2, 4, 6]'));
  assert.ok(state.turns.at(-1)?.formula?.includes('arr=[2, 4, 6]'));
});

test('Symbolic Chat routes plain-English questions, comparisons, counterfactuals, memory, contradictions, and honest gaps without an LLM', () => {
  let state = createEmptyPersistentLedger();

  // Direct yes/no capability question
  state = sendSymbolicChatMessage(state, 'Can an ostrich fly?');
  assert.equal(state.turns.at(-1)?.kind, 'derived_law');
  assert.ok(state.turns.at(-1)?.summary.startsWith('No — Ostrich:'));
  assert.equal(state.turns.at(-1)?.matchedBy, 'law_wing_loading_flight');

  // Why question leads with derived yes/no answer + concept derivation
  state = sendSymbolicChatMessage(state, 'Why does ice float?');
  assert.equal(state.turns.at(-1)?.kind, 'derived_law');
  assert.ok(state.turns.at(-1)?.summary.includes('Yes — Ice:'));
  assert.ok(state.turns.at(-1)?.steps.some((s) => s.includes('Full concept derivation')));

  // Side-by-side comparison across density
  state = sendSymbolicChatMessage(state, 'Compare mercury and cork');
  assert.equal(state.turns.at(-1)?.matchedBy, 'compare_concepts');
  assert.ok(state.turns.at(-1)?.summary.includes('Mercury (13534 kg/m³)'));
  assert.ok(state.turns.at(-1)?.summary.includes('Cork (240 kg/m³)'));

  // Counterfactual mutation that flips buoyancy on ice
  state = sendSymbolicChatMessage(state, 'Double the mass of ice');
  assert.equal(state.turns.at(-1)?.matchedBy, 'counterfactual_mutation');
  assert.equal(state.turns.at(-1)?.modality, 'hypothesis');
  assert.ok(state.turns.at(-1)?.summary.includes('Floats in medium: true → false'));

  // Plain-English wing-area counterfactual on ostrich
  state = sendSymbolicChatMessage(state, 'What happens if you double the wing area of an ostrich?');
  assert.equal(state.turns.at(-1)?.matchedBy, 'counterfactual_mutation');
  assert.ok(state.turns.at(-1)?.steps.some((s) => s.includes('wing_area_m2 0.14m² → 0.28m²')));

  // Plain-English Ohm's law (distinct and equal values)
  state = sendSymbolicChatMessage(state, 'What is 12V across 4 ohms?');
  assert.ok(state.turns.at(-1)?.summary.includes('current_a = 3'));
  assert.ok(state.turns.at(-1)?.summary.includes('power_w = 36'));

  state = sendSymbolicChatMessage(state, 'What is 12V across 12 ohms?');
  assert.ok(state.turns.at(-1)?.summary.includes('current_a = 1'));
  assert.ok(state.turns.at(-1)?.summary.includes('power_w = 12'));

  // Implicit multiplication in plain-English algebra
  state = sendSymbolicChatMessage(state, 'Solve 3x + 5 = 20');
  assert.equal(state.turns.at(-1)?.kind, 'ast_check');
  assert.ok(state.turns.at(-1)?.summary.includes('x = 5'));

  // Natural-language code trace without "trace" prefix
  state = sendSymbolicChatMessage(state, 'nums = [3, 5]; nums.append(2); print(nums)');
  assert.equal(state.turns.at(-1)?.kind, 'ast_check');
  assert.ok(state.turns.at(-1)?.summary.includes('[3, 5, 2]'));

  // Natural-language memory save, recall, contradiction, and law violation
  state = sendSymbolicChatMessage(state, 'Remember probe-a can_fly = true');
  assert.equal(state.turns.at(-1)?.kind, 'assertion');

  state = sendSymbolicChatMessage(state, 'What do you remember about probe-a?');
  assert.equal(state.turns.at(-1)?.kind, 'query');
  assert.ok(state.turns.at(-1)?.summary.includes('1 stored fact'));

  state = sendSymbolicChatMessage(state, 'Remember probe-a can_fly = false');
  assert.equal(state.turns.at(-1)?.kind, 'conflict');

  state = sendSymbolicChatMessage(state, 'Remember penguin flies across harbor');
  assert.equal(state.turns.at(-1)?.input, 'Remember penguin flies across harbor');
  assert.equal(state.turns.at(-1)?.kind, 'conflict');
  assert.equal(state.turns.at(-1)?.conflictsFound[0]?.kind, 'law_violation');

  // Honest gap response on out-of-domain questions
  state = sendSymbolicChatMessage(state, 'Who won the World Cup?');
  assert.equal(state.turns.at(-1)?.matchedBy, 'gap_unrecognized');
  assert.equal(state.turns.at(-1)?.modality, 'hypothesis');
  assert.ok(state.turns.at(-1)?.summary.includes("can't answer that yet"));
});

test('Phase K adds bounded dictionary tracing, 6 biology/acoustics/energy concepts (48 total), and Logic-chain lineage in Chat', () => {
  // 48 concept nodes total, zero overrides
  assert.equal(Object.keys(CONCEPT_ONTOLOGY).length, 48);

  const blood = resolveConceptCapabilities('human_blood');
  assert.equal(blood?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'ph_class')?.value, 'basic');
  assert.equal(blood?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'poh')?.value, 6.6);
  assert.equal(blood?.derivedLaws.find((l) => l.lawId === 'law_thermal_phase')?.outputs[0]?.value, 'liquid');
  assert.equal(byWord('blood').conceptId, 'human_blood');

  const stomach = resolveConceptCapabilities('stomach_acid');
  assert.equal(stomach?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'ph_class')?.value, 'acidic');
  assert.equal(stomach?.derivedLaws.find((l) => l.lawId === 'law_solution_ph')?.outputs.find((o) => o.capability === 'poh')?.value, 12.2);

  const cheetah = resolveConceptCapabilities('cheetah');
  assert.equal(cheetah?.derivedLaws.find((l) => l.lawId === 'law_kinematics_speed')?.outputs[0]?.value, 30);
  assert.equal(cheetah?.capabilities.can_fly?.value, false);
  assert.equal(byWord('cheetah').conceptId, 'cheetah');

  const hummingbird = resolveConceptCapabilities('hummingbird');
  assert.equal(hummingbird?.capabilities.can_fly?.value, true);
  assert.equal(byWord('hummingbird').conceptId, 'hummingbird');

  const solar = resolveConceptCapabilities('solar_panel');
  assert.equal(solar?.derivedLaws.find((l) => l.lawId === 'law_ohms_law')?.outputs.find((o) => o.capability === 'current_a')?.value, 3);
  assert.equal(solar?.derivedLaws.find((l) => l.lawId === 'law_ohms_law')?.outputs.find((o) => o.capability === 'power_w')?.value, 54);

  const sound = resolveConceptCapabilities('sound_wave');
  assert.equal(sound?.derivedLaws.find((l) => l.lawId === 'law_wave_speed')?.outputs[0]?.value, 343.2);

  // Dictionary literals, mutation, len(), for-each key iteration, and immutable step snapshots
  const dictTrace = traceProgramExecution(
    `scores = {"alice": 10, "bob": 7}\nscores["carol"] = 9\nscores["alice"] += 4\ntotal = 0\nfor k in scores:\n    total += scores[k]\nprint(total, len(scores))`
  );
  assert.equal(dictTrace.ok, true);
  assert.equal(dictTrace.truncated, false);
  assert.deepEqual(dictTrace.outputs, ['30 3']);
  assert.equal(dictTrace.finalEnv.total, 30);
  assert.deepEqual(dictTrace.finalEnv.scores, { alice: 14, bob: 7, carol: 9 });
  assert.deepEqual(
    dictTrace.steps[0].env.scores,
    { alice: 10, bob: 7 },
    'Step 1 snapshot must stay unmutated after later dict updates'
  );
  assert.deepEqual(dictTrace.steps[1].env.scores, { alice: 10, bob: 7, carol: 9 });

  // Clean KeyError on missing key lookup
  const missingKey = traceProgramExecution(`scores = {"a": 1}\nx = scores["nope"]`);
  assert.equal(missingKey.ok, false);
  assert.ok(missingKey.error?.includes('KeyError'));

  // Symbolic Chat: Logic-chain lineage introspection & single-line dict trace
  let state = createEmptyPersistentLedger();
  state = sendSymbolicChatMessage(state, 'How does hummingbird connect to logic?');
  assert.equal(state.turns.at(-1)?.matchedBy, 'logic_lineage');
  assert.ok(state.turns.at(-1)?.summary.includes('Logic → Math → Physics → Chemistry → Biology'));
  assert.ok(state.turns.at(-1)?.steps.some((s) => s.includes('Empirical inputs')));

  state = sendSymbolicChatMessage(state, 'Is human blood acidic or basic?');
  assert.equal(state.turns.at(-1)?.matchedBy, 'law_solution_ph');
  assert.equal(state.turns.at(-1)?.summary, 'Human Blood: ph_class = basic.');

  state = sendSymbolicChatMessage(state, 'trace scores = {"a": 4, "b": 7}; scores["a"] += 3; print(scores, len(scores))');
  assert.equal(state.turns.at(-1)?.kind, 'ast_check');
  assert.ok(state.turns.at(-1)?.summary.includes('{"a": 7, "b": 7} 2'));
});

test('Phase L achieves 100% verb contracts/hooks and adds contested Mind & Society branches in Logic Tree and Chat', () => {
  // 100% of verbs in the lexicon live inside VERB_FRAME_CONTRACTS and VERB_EVENT_HOOKS
  const verbs = STARTER_WORD_POOL.filter((w) => w.pos === 'verb');
  assert.equal(verbs.length, 55);
  for (const v of verbs) {
    assert.ok(VERB_FRAME_CONTRACTS[v.word], `Missing domain contract for verb "${v.word}"`);
    assert.ok(VERB_EVENT_HOOKS[v.word]?.length, `Missing event hook for verb "${v.word}"`);
  }

  // Contested branches across Physics, Mind, and Society
  const contested = getAllContestedBranches();
  assert.equal(contested.length, 5);
  assert.deepEqual(
    contested.map((c) => c.branch.id).sort(),
    ['mind-agency', 'mind-consciousness', 'phys-cosmology', 'soc-ethics', 'soc-governance']
  );
  assert.equal(findContestedBranchByQuery('ethics')?.stem, 'society');
  assert.equal(findContestedBranchByQuery('consciousness')?.stem, 'mind');
  assert.equal(findContestedBranchByQuery('cosmology')?.stem, 'physics');

  // Symbolic Chat preserves competing positions side-by-side with full stem lineage
  let state = createEmptyPersistentLedger();
  state = sendSymbolicChatMessage(state, 'What is the ethics debate?');
  assert.equal(state.turns.at(-1)?.modality, 'contested');
  assert.equal(state.turns.at(-1)?.matchedBy, 'contested:soc-ethics');
  assert.ok(state.turns.at(-1)?.summary.includes('deontology'));
  assert.ok(state.turns.at(-1)?.summary.includes('consequentialism'));
  assert.ok(state.turns.at(-1)?.summary.includes('virtue-ethics'));
  assert.ok(state.turns.at(-1)?.steps.some((s) => s.includes('Logic → Math → Physics → Chemistry → Biology → Mind → Society')));

  state = sendSymbolicChatMessage(state, 'Why is consciousness contested?');
  assert.equal(state.turns.at(-1)?.modality, 'contested');
  assert.equal(state.turns.at(-1)?.matchedBy, 'contested:mind-consciousness');
  assert.ok(state.turns.at(-1)?.summary.includes('physicalism'));
  assert.ok(state.turns.at(-1)?.summary.includes('functionalism'));

  state = sendSymbolicChatMessage(state, 'How should society govern?');
  assert.equal(state.turns.at(-1)?.modality, 'contested');
  assert.equal(state.turns.at(-1)?.matchedBy, 'contested:soc-governance');
  assert.ok(state.turns.at(-1)?.summary.includes('constitutional-republic'));

  state = sendSymbolicChatMessage(state, 'Explain cosmology origins');
  assert.equal(state.turns.at(-1)?.modality, 'contested');
  assert.equal(state.turns.at(-1)?.matchedBy, 'contested:phys-cosmology');
  assert.ok(state.turns.at(-1)?.summary.includes('bounded-past'));
});

test('Phase M extends programTracer with elif chains, break, continue, and loop-depth guards', () => {
  // for + if/elif/else + continue + break: sums 1 + 3 + 4 + 5 = 13 (skips 2, breaks at 6)
  const res = traceProgramExecution(
    `total = 0\nfor n in range(1, 8):\n    if n == 2:\n        continue\n    elif n == 6:\n        break\n    else:\n        total += n\nprint(total)`
  );
  assert.equal(res.ok, true);
  assert.equal(res.finalEnv.total, 13);
  assert.deepEqual(res.outputs, ['13']);
  assert.ok(res.ast?.children?.[1]?.children?.some((c) => c.kind === 'If' && c.children?.some((sub) => sub.kind === 'Elif')));

  // Standalone elif chain without loop
  const grade = traceProgramExecution(
    `score = 82\nif score >= 90:\n    label = "A"\nelif score >= 80:\n    label = "B"\nelif score >= 70:\n    label = "C"\nelse:\n    label = "D"`
  );
  assert.equal(grade.ok, true);
  assert.equal(grade.finalEnv.label, 'B');

  // break / continue outside a loop return clean errors
  const badBreak = traceProgramExecution(`x = 1\nbreak`);
  assert.equal(badBreak.ok, false);
  assert.ok(badBreak.error?.includes('outside of a loop'));

  const badContinue = traceProgramExecution(`def f():\n    continue\nfor i in range(2):\n    r = f()`);
  assert.equal(badContinue.ok, false);
  assert.ok(badContinue.error?.includes('outside of a loop'));
});




