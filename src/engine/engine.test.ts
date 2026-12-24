import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateMathOrEquation, analyzePythonComplexity } from './astEvaluator';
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
  formatLogicLineage,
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
  checkPilotVerbContract,
  PILOT_STEMS,
  WORD_SUBTREE_META,
} from './wordTree';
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
    'chronometer,120,chronomet',
    'celestial,890,celesti',
    'observing,540,observ',
  ].join('\n');

  const existing = new Set(STARTER_WORD_POOL.map((w) => `${w.word}:${w.pos}`));
  const result = parseWordPoolCsv(csv, existing);
  assert.equal(result.imported.length, 3);
  assert.equal(result.imported[0].word, 'chronometer');
  assert.equal(result.imported[0].stem, 'chronomet');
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

