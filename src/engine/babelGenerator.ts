import { analyzePythonComplexity, evaluateMathOrEquation } from './astEvaluator';
import {
  formatLogicLineage,
  inferLogicDomain,
  LOGIC_TREE,
  LOGIC_TREE_ORDER,
  resolveConceptCapabilities,
} from './logicTree';
import {
  checkPilotVerbContract,
  getVerbPreposition,
  isPilotStem,
  matchesBranchPrefix,
  VERB_FRAME_CONTRACTS,
} from './wordTree';
import {
  clampCoordinate,
  coordinateToSeed,
  createRng,
  formatCoordinate,
  hashString32,
  pick,
  seedToCoordinate,
} from './prng';
import {
  areClassesLiterallyCompatible,
  ATMOSPHERE_BIASES,
  buildEnglishParseTree,
  chooseDeterminer,
  chooseIndefiniteArticle,
  countConstructiveEdges,
  evaluateTargetArrowPolarity,
  findMetaphorBridge,
  findWordInPool,
  GRAMMAR_STOPWORDS,
  isValidModifierCollocation,
  isValidVerbSelection,
  METAPHOR_BRIDGES,
  normalizeTokenForLookup,
} from './rules';
import type {
  ArabicRootEntry,
  Atmosphere,
  BabelCoordinate,
  BabelPage,
  GeneratedEntry,
  LogicDomain,
  LogicDomainFocus,
  ModalityStamp,
  ParseNode,
  ReverseLookupResult,
  RuleFamily,
  SyntheticSample,
  WordEntry,
} from './types';

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function chooseWeighted<T extends { semanticClass?: string; isCustom?: boolean }>(
  items: T[],
  atmosphere: Atmosphere,
  rng: () => number
): T {
  if (items.length === 0) {
    throw new Error('Cannot select from empty word slot.');
  }
  const preferred = new Set(ATMOSPHERE_BIASES[atmosphere].preferredClasses);
  const weighted: T[] = [];
  for (const item of items) {
    weighted.push(item);
    if (item.semanticClass && preferred.has(item.semanticClass as never)) {
      weighted.push(item, item);
    }
    if (item.isCustom) {
      weighted.push(item, item);
    }
  }
  return pick(weighted, rng);
}

function pickCompatibleAdjective(
  noun: WordEntry,
  adjs: WordEntry[],
  atmosphere: Atmosphere,
  rng: () => number,
  allowSarcasm = false
): WordEntry | null {
  const valid = adjs.filter((a) => isValidModifierCollocation(a, noun, allowSarcasm));
  if (valid.length === 0) return null;
  return chooseWeighted(valid, atmosphere, rng);
}

function getWordDomain(w: WordEntry): LogicDomain {
  return w.logicDomain ?? inferLogicDomain(w.word, w.semanticClass);
}

const ZERO_ARTICLE_NOUNS = new Set([
  'gravity',
  'glucose',
  'granite',
  'momentum',
  'entropy',
  'evidence',
  'attention',
  'syntax',
  'silence',
]);

const STEM_CLOSING_TEMPLATES: Record<LogicDomain, string[]> = {
  logic: [
    'No valid inference follows from an inconsistent premise.',
    'Each step holds only while non-contradiction remains intact.',
    'From these axioms, every downstream claim inherits strict bounds.',
    'Consistency keeps the derivation closed against circular leaps.',
  ],
  mathematics: [
    'Structure holds only where the domain remains well defined.',
    'Every transformation preserves the invariants fixed by its proof.',
    'Within these bounds, formal objects remain free of undefined leaps.',
    'Proof fixes the relation independently of surface notation.',
  ],
  physics: [
    'Every transition conserves the quantities fixed by physical law.',
    'Scale keeps radiative, orbital, and landform motions distinct.',
    'Local motion stays constrained by mass, light, and force.',
    'Physical interaction follows measurable bounds across every scale.',
  ],
  chemistry: [
    'Reaction pathways stay fixed by bond type and reagent role.',
    'Catalysts alter rate without blurring solid and molecular roles.',
    'Phase boundaries decide what dissolves, oxidizes, or stabilizes.',
    'Composition determines how each substance responds to change.',
  ],
  biology: [
    'Anatomy and scale keep cellular, catalytic, and organismal roles distinct.',
    'Living systems sustain order by routing fuel strictly to living cells.',
    'Each mechanism acts only on the molecular or habitat branch it fits.',
    'Biological function holds only inside its structural boundary.',
  ],
  mind: [
    'Judgment remains tethered to evidence rather than bare habit.',
    'Perception and memory stay distinct in how they handle representation.',
    'Interpretation begins only after attention registers a clear object.',
    'Clear inquiry keeps observer, faculty, and evidence apart.',
  ],
  society: [
    'Shared records endure only when institutions keep clear custody.',
    'Roles stay legible when governance, preservation, and mapping remain distinct.',
    'Collective memory depends on consistent registers across time.',
    'Norms hold together only while actors respect their defined mandates.',
  ],
  artifact: [
    'Reliable systems separate formal software from physical instruments.',
    'Every tool acts within the interface defined for its branch.',
    'Structured indexes keep built archives searchable without drift.',
    'Explicit schemas prevent silent faults from crossing module boundaries.',
  ],
  language: [
    'Meaning stays legible when syntax, lexicon, and usage align.',
    'Clear articulation depends on respecting each phrase boundary.',
    'Form transmits structure only when speaker and system share rules.',
    'Grammar orders expressions so decoding stays unambiguous.',
  ],
};

interface PageVarietyState {
  usedSentenceKeys: Set<string>;
  usedConnectors: Set<string>;
  usedClosings: Set<string>;
}

function tripleKey(subj: WordEntry, verb: WordEntry, obj: WordEntry): string {
  return `${subj.word}|${verb.word}|${obj.word}`;
}

function generateCohesiveProseParagraph(
  paragraphIndex: number,
  startingLineNumber: number,
  pool: WordEntry[],
  atmosphere: Atmosphere,
  rng: () => number,
  targetDomain: LogicDomain,
  pageState: PageVarietyState
): { paragraphText: string; entries: GeneratedEntry[] } {
  const allNouns = pool.filter((w) => w.pos === 'noun');
  const allVerbs = pool.filter((w) => w.pos === 'verb');
  const adjs = pool.filter((w) => w.pos === 'adjective');
  const advs = pool.filter((w) => w.pos === 'adverb');

  const domainVerbs = allVerbs.filter((v) => getWordDomain(v) === targetDomain);
  const domainNouns = allNouns.filter((n) => getWordDomain(n) === targetDomain);

  // Pull only object branches explicitly licensed by this stem's verb frame contracts
  const licensedObjPrefixes: string[] = [];
  for (const v of domainVerbs) {
    const contract = VERB_FRAME_CONTRACTS[v.word];
    if (!contract) continue;
    for (const clause of contract.clauses) {
      licensedObjPrefixes.push(...clause.objectBranches);
    }
  }
  const contractedObjNouns = allNouns.filter(
    (n) =>
      getWordDomain(n) !== targetDomain &&
      n.wordBranch &&
      matchesBranchPrefix(n.wordBranch, licensedObjPrefixes)
  );

  // Build stem-pure (or explicitly frame-contracted) valid S-V-O triples
  const candidateVerbs = domainVerbs.length > 0 ? domainVerbs : allVerbs;
  const candidateSubjs = domainNouns.length >= 2 ? domainNouns : allNouns;
  const candidateObjs =
    domainNouns.length >= 2 ? [...domainNouns, ...contractedObjNouns] : allNouns;

  const validTriples1: Array<{ subj: WordEntry; verb: WordEntry; obj: WordEntry }> = [];
  for (const v of candidateVerbs) {
    for (const s of candidateSubjs) {
      for (const o of candidateObjs) {
        if (isValidVerbSelection(s, v, o)) {
          validTriples1.push({ subj: s, verb: v, obj: o });
        }
      }
    }
  }

  // Fallback allowing direct parent stem if a custom user pool has sparse domain entries
  if (validTriples1.length === 0) {
    for (const v of allVerbs) {
      for (const s of allNouns) {
        for (const o of allNouns) {
          if (isValidVerbSelection(s, v, o)) {
            validTriples1.push({ subj: s, verb: v, obj: o });
          }
        }
      }
    }
  }

  const unusedTriples1 = validTriples1.filter(
    (t) => !pageState.usedSentenceKeys.has(tripleKey(t.subj, t.verb, t.obj))
  );
  const poolTriples1 = unusedTriples1.length > 0 ? unusedTriples1 : validTriples1;

  const picked1 =
    poolTriples1.length > 0
      ? chooseWeighted(
          poolTriples1.map((t) => ({
            ...t,
            semanticClass: t.subj.semanticClass,
            isCustom: t.subj.isCustom || t.obj.isCustom,
          })),
          atmosphere,
          rng
        )
      : { subj: allNouns[0], verb: allVerbs[0], obj: allNouns[1] ?? allNouns[0] };

  const subj1 = picked1.subj;
  const verb1 = picked1.verb;
  const obj1 = picked1.obj;
  pageState.usedSentenceKeys.add(tripleKey(subj1, verb1, obj1));
  const pilotMode = isPilotStem(targetDomain);

  const sharesRootEcho = (a: string, b: string): boolean => {
    const la = a.toLowerCase();
    const lb = b.toLowerCase();
    if (la === lb) return true;
    const prefix = Math.min(5, la.length, lb.length);
    return prefix >= 4 && la.slice(0, prefix) === lb.slice(0, prefix);
  };

  const pickOptionalAdj = (noun: WordEntry, avoidWords: string[] = []): WordEntry | null => {
    // Avoid stuffing dense adjectives onto every noun in pilot stems so prose reads naturally
    if (pilotMode && rng() > 0.38) return null;
    const filtered = pilotMode
      ? adjs.filter((a) => !avoidWords.some((aw) => sharesRootEcho(a.word, aw)))
      : adjs;
    return pickCompatibleAdjective(noun, filtered, atmosphere, rng, false);
  };

  const formatNp = (noun: WordEntry, adj: WordEntry | null, preferDefinite: boolean): { det: string; text: string } => {
    const phrase = adj ? `${adj.word} ${noun.word}` : noun.word;
    if (ZERO_ARTICLE_NOUNS.has(noun.word) && !preferDefinite) {
      return { det: '', text: phrase };
    }
    const det = chooseDeterminer(noun, phrase, preferDefinite, rng);
    return { det, text: `${det} ${phrase}` };
  };

  const formatVerbPhrase = (subj: WordEntry, verb: WordEntry, obj: WordEntry): { text: string; verbForm: string; prep?: string } => {
    const verbForm = verb.thirdPerson ?? (verb.word.endsWith('s') ? verb.word : `${verb.word}s`);
    const prep = checkPilotVerbContract(subj, verb, obj).preposition ?? getVerbPreposition(verb.word);
    return {
      text: prep ? `${verbForm} ${prep}` : verbForm,
      verbForm,
      prep,
    };
  };

  const adj1 = pickOptionalAdj(subj1, [verb1.word, obj1.word]);
  const adj2 = pickOptionalAdj(obj1, [subj1.word, verb1.word, ...(adj1 ? [adj1.word] : [])]);
  const ENCLOSED_SETTING_WORDS = new Set(['observatory', 'library', 'archive', 'chamber', 'corridor']);
  const domainPlaces = allNouns.filter(
    (n) =>
      n.animacy === 'place' &&
      getWordDomain(n) === targetDomain &&
      ENCLOSED_SETTING_WORDS.has(n.word)
  );
  const place = !pilotMode && domainPlaces.length > 0 ? chooseWeighted(domainPlaces, atmosphere, rng) : null;
  const placeAdj = place ? pickCompatibleAdjective(place, adjs, atmosphere, rng, false) : null;

  const npS1 = formatNp(subj1, adj1, false);
  const npO1 = formatNp(obj1, adj2, false);
  const detS1 = npS1.det || 'the';
  const detO1 = npO1.det || 'the';
  const vp1 = formatVerbPhrase(subj1, verb1, obj1);

  const settingClause =
    place && place.word !== subj1.word && place.word !== obj1.word && rng() > 0.35
      ? `Within the ${placeAdj ? `${placeAdj.word} ` : ''}${place.word}, `
      : '';

  const s1Text = settingClause
    ? `${settingClause}${npS1.text} ${vp1.text} ${npO1.text}.`
    : `${capitalize(npS1.text)} ${vp1.text} ${npO1.text}.`;

  // 2. Continuity Sentence: reuse subj1 when it has an unused second frame, otherwise pick a distinct unused stem triple
  const compatPairs2: Array<{ verb: WordEntry; obj: WordEntry }> = [];
  for (const v of candidateVerbs) {
    for (const o of candidateObjs) {
      if (
        (o.word !== obj1.word || v.word !== verb1.word) &&
        !pageState.usedSentenceKeys.has(tripleKey(subj1, v, o)) &&
        isValidVerbSelection(subj1, v, o)
      ) {
        compatPairs2.push({ verb: v, obj: o });
      }
    }
  }
  let s2Subj = subj1;
  let verb2 = verb1;
  let obj2 = obj1;
  let s2ReusedSubject = true;

  if (compatPairs2.length > 0) {
    const diffVerbPairs2 = compatPairs2.filter((p) => p.verb.word !== verb1.word);
    const pool2 = diffVerbPairs2.length > 0 ? diffVerbPairs2 : compatPairs2;
    const picked2 = chooseWeighted(pool2.map((p) => ({ ...p, semanticClass: p.obj.semanticClass })), atmosphere, rng);
    verb2 = picked2.verb;
    obj2 = picked2.obj;
  } else {
    const distinctTriples = validTriples1.filter(
      (t) =>
        !pageState.usedSentenceKeys.has(tripleKey(t.subj, t.verb, t.obj)) &&
        (t.subj.word !== subj1.word || t.verb.word !== verb1.word)
    );
    const altPool =
      distinctTriples.length > 0
        ? distinctTriples
        : validTriples1.filter((t) => t.subj.word !== subj1.word || t.verb.word !== verb1.word || t.obj.word !== obj1.word);
    if (altPool.length > 0) {
      const pickedAlt = chooseWeighted(
        altPool.map((t) => ({ ...t, semanticClass: t.subj.semanticClass })),
        atmosphere,
        rng
      );
      s2Subj = pickedAlt.subj;
      verb2 = pickedAlt.verb;
      obj2 = pickedAlt.obj;
      s2ReusedSubject = false;
    }
  }
  pageState.usedSentenceKeys.add(tripleKey(s2Subj, verb2, obj2));

  const adj3 = pickOptionalAdj(obj2, [s2Subj.word, verb2.word]);
  const advCandidates = pilotMode
    ? advs.filter((a) => a.word === 'steadily' && ['orbits', 'swims', 'flies', 'erodes'].includes(verb2.word))
    : advs.filter((a) => a.polarity >= 0);
  const adv = advCandidates.length > 0 ? chooseWeighted(advCandidates, atmosphere, rng) : null;

  const npS2 = formatNp(s2Subj, null, s2ReusedSubject && !ZERO_ARTICLE_NOUNS.has(s2Subj.word));
  const npO2 = formatNp(obj2, adj3, s2ReusedSubject && !ZERO_ARTICLE_NOUNS.has(obj2.word));
  const detO2 = npO2.det || 'the';
  const vp2 = formatVerbPhrase(s2Subj, verb2, obj2);
  const advPart = adv && rng() > 0.45 ? `${adv.word} ` : '';
  const rawS2Connectors = s2ReusedSubject
    ? s2Subj.animacy === 'human'
      ? ['In turn,', 'At each step,', 'With clear intent,', 'Next,']
      : ['In turn,', 'At each step,', 'Along that order,', 'From there,', 'Next,']
    : ['Meanwhile,', 'Alongside this,', 'In the same frame,', 'Separately,'];
  const freshS2Connectors = rawS2Connectors.filter((c) => !pageState.usedConnectors.has(c));
  const s2Prefix = pick(freshS2Connectors.length > 0 ? freshS2Connectors : rawS2Connectors, rng);
  pageState.usedConnectors.add(s2Prefix);
  const s2Text = `${s2Prefix} ${npS2.text} ${advPart}${vp2.text} ${npO2.text}.`;

  // 3. Consequence Sentence: ground obj2 within the same Logical Tree stem without repeating page claims
  const compatPairs3: Array<{ verb: WordEntry; obj: WordEntry }> = [];
  for (const v of candidateVerbs) {
    for (const o of candidateObjs) {
      if (
        o.word !== subj1.word &&
        !pageState.usedSentenceKeys.has(tripleKey(obj2, v, o)) &&
        isValidVerbSelection(obj2, v, o)
      ) {
        compatPairs3.push({ verb: v, obj: o });
      }
    }
  }

  let s3Text = '';
  let s3Subj = subj1;
  let s3Verb = verb1;
  let s3Obj = obj2;
  let s3Prep: string | undefined;

  if (compatPairs3.length > 0) {
    const picked3 = chooseWeighted(compatPairs3.map((p) => ({ ...p, semanticClass: p.obj.semanticClass })), atmosphere, rng);
    const v3 = picked3.verb;
    const o3 = picked3.obj;
    pageState.usedSentenceKeys.add(tripleKey(obj2, v3, o3));
    const adj4 = pickOptionalAdj(o3, [obj2.word, v3.word]);
    const npS3 = formatNp(obj2, null, !ZERO_ARTICLE_NOUNS.has(obj2.word));
    const npO3 = formatNp(o3, adj4, false);
    const vp3 = formatVerbPhrase(obj2, v3, o3);
    const rawS3Connectors = ['Consequently,', 'As a result,', 'Thus,', 'From this,'];
    const freshS3Connectors = rawS3Connectors.filter((c) => !pageState.usedClosings.has(c));
    const s3Prefix = pick(freshS3Connectors.length > 0 ? freshS3Connectors : rawS3Connectors, rng);
    pageState.usedClosings.add(s3Prefix);
    s3Text = `${s3Prefix} ${npS3.text} ${vp3.text} ${npO3.text}.`;
    s3Subj = obj2;
    s3Verb = v3;
    s3Obj = o3;
    s3Prep = vp3.prep;
  } else {
    const closingPool = STEM_CLOSING_TEMPLATES[targetDomain];
    const freshClosings = closingPool.filter((c) => !pageState.usedClosings.has(c));
    const chosenClosing = pick(freshClosings.length > 0 ? freshClosings : closingPool, rng);
    pageState.usedClosings.add(chosenClosing);
    s3Text = chosenClosing;
  }

  const paragraphText = `${s1Text} ${s2Text} ${s3Text}`;
  const lineage = formatLogicLineage(targetDomain);
  const subjProfile = subj1.conceptId ? resolveConceptCapabilities(subj1.conceptId) : null;
  const subjInheritanceTrace = subjProfile
    ? [
        `is_a: ${subjProfile.taxonChain.join(' → ')}`,
        ...(subjProfile.resolvedPartOf.length > 0 ? [`part_of: ${subjProfile.resolvedPartOf.join(', ')}`] : []),
        ...subjProfile.appliedOverrides.map(
          (ov) => `override[d=${ov.depth}]: ${ov.capability}=${ov.overriddenTo} (${ov.reason})`
        ),
      ]
    : undefined;

  const entries: GeneratedEntry[] = [
    {
      id: `entry_${startingLineNumber}_p${paragraphIndex}`,
      lineNumber: startingLineNumber,
      paragraphIndex,
      ruleFamily: 'literal_grammar',
      modality: 'fact',
      text: s1Text,
      trace: {
        skeleton: `${settingClause ? 'PREP_LOC + ' : ''}DET + [ADJ] + NOUN(${subj1.animacy}) + VERB_3S${vp1.prep ? ` + PREP(${vp1.prep})` : ''} + DET + [ADJ] + NOUN(${obj1.animacy})`,
        rulesApplied: [
          `Logic Tree Stem: ${lineage}`,
          ...(subj1.wordBranch && obj1.wordBranch
            ? [`Word Sub-Tree Contract: ${subj1.wordBranch} --(${vp1.text})--> ${obj1.wordBranch}`]
            : [`Animacy & Verb Valency (${subj1.animacy} -> ${vp1.text} -> ${obj1.animacy})`]),
          'Collocation, Anti-Redundancy & Article Agreement',
        ],
        semanticPath: `[${subj1.word}:${subj1.wordBranch ?? getWordDomain(subj1)}] --(${vp1.text})--> [${obj1.word}:${obj1.wordBranch ?? getWordDomain(obj1)}]`,
        logicDomain: targetDomain,
        logicLineage: lineage,
        subjectBranch: subj1.wordBranch,
        objectBranch: obj1.wordBranch,
        verbPreposition: vp1.prep,
        modality: 'fact',
        inheritanceTrace: subjInheritanceTrace,
        atmosphereContext: atmosphere,
        parseTree: buildEnglishParseTree([
          { text: detS1, pos: 'det' },
          ...(adj1 ? [{ text: adj1.word, pos: 'adjective' as const }] : []),
          { text: subj1.word, pos: 'noun' },
          { text: vp1.verbForm, pos: 'verb' },
          ...(vp1.prep ? [{ text: vp1.prep, pos: 'preposition' as const }] : []),
          { text: detO1, pos: 'det' },
          ...(adj2 ? [{ text: adj2.word, pos: 'adjective' as const }] : []),
          { text: obj1.word, pos: 'noun' },
        ]),
      },
    },
    {
      id: `entry_${startingLineNumber + 1}_p${paragraphIndex}`,
      lineNumber: startingLineNumber + 1,
      paragraphIndex,
      ruleFamily: 'literal_grammar',
      modality: 'fact',
      text: s2Text,
      trace: {
        skeleton: `DISCOURSE + DEF_ANAPHORA(the + subj) + [ADV] + VERB_3S${vp2.prep ? ` + PREP(${vp2.prep})` : ''} + DET + [ADJ] + NOUN`,
        rulesApplied: [
          `Logic Tree Stem: ${lineage}`,
          s2ReusedSubject ? `Coreference Continuity (the ${s2Subj.word})` : 'Parallel Stem Continuity',
          ...(s2Subj.wordBranch && obj2.wordBranch
            ? [`Word Sub-Tree Contract: ${s2Subj.wordBranch} --(${vp2.text})--> ${obj2.wordBranch}`]
            : [`Animacy & Verb Valency (${s2Subj.animacy} -> ${vp2.text} -> ${obj2.animacy})`]),
        ],
        semanticPath: `[${s2Subj.word}:${s2Subj.wordBranch ?? getWordDomain(s2Subj)}] --(${vp2.text})--> [${obj2.word}:${obj2.wordBranch ?? getWordDomain(obj2)}]`,
        logicDomain: targetDomain,
        logicLineage: lineage,
        subjectBranch: s2Subj.wordBranch,
        objectBranch: obj2.wordBranch,
        verbPreposition: vp2.prep,
        modality: 'fact',
        inheritanceTrace: s2ReusedSubject ? subjInheritanceTrace : undefined,
        atmosphereContext: atmosphere,
        parseTree: buildEnglishParseTree([
          ...(npS2.det ? [{ text: npS2.det, pos: 'det' as const }] : []),
          { text: s2Subj.word, pos: 'noun' },
          ...(adv ? [{ text: adv.word, pos: 'adverb' as const }] : []),
          { text: vp2.verbForm, pos: 'verb' },
          ...(vp2.prep ? [{ text: vp2.prep, pos: 'preposition' as const }] : []),
          { text: detO2, pos: 'det' },
          ...(adj3 ? [{ text: adj3.word, pos: 'adjective' as const }] : []),
          { text: obj2.word, pos: 'noun' },
        ]),
      },
    },
    {
      id: `entry_${startingLineNumber + 2}_p${paragraphIndex}`,
      lineNumber: startingLineNumber + 2,
      paragraphIndex,
      ruleFamily: 'literal_grammar',
      modality: 'fact',
      text: s3Text,
      trace: {
        skeleton: 'CONSEQUENCE_MARKER + CLAUSE',
        rulesApplied: [
          `Logic Tree Stem: ${lineage}`,
          ...(s3Subj.wordBranch && s3Obj.wordBranch
            ? [`Word Sub-Tree Contract: ${s3Subj.wordBranch} --(${s3Verb.thirdPerson ?? s3Verb.word}${s3Prep ? ` ${s3Prep}` : ''})--> ${s3Obj.wordBranch}`]
            : ['Discourse Consequence Linking']),
          'Logical Thread Closure',
        ],
        semanticPath: `[${s3Subj.word}:${s3Subj.wordBranch ?? getWordDomain(s3Subj)}] --(${s3Verb.thirdPerson ?? s3Verb.word}${s3Prep ? ` ${s3Prep}` : ''})--> [${s3Obj.word}:${s3Obj.wordBranch ?? getWordDomain(s3Obj)}]`,
        logicDomain: targetDomain,
        logicLineage: lineage,
        subjectBranch: s3Subj.wordBranch,
        objectBranch: s3Obj.wordBranch,
        verbPreposition: s3Prep,
        modality: 'fact',
        atmosphereContext: atmosphere,
        parseTree: buildEnglishParseTree([
          { text: 'the', pos: 'det' },
          { text: s3Subj.word, pos: 'noun' },
          { text: s3Verb.thirdPerson ?? s3Verb.word, pos: 'verb' },
          ...(s3Prep ? [{ text: s3Prep, pos: 'preposition' as const }] : []),
          { text: 'the', pos: 'det' },
          { text: s3Obj.word, pos: 'noun' },
        ]),
      },
    },
  ];

  return { paragraphText, entries };
}

function generateMetaphorEntry(
  lineNumber: number,
  paragraphIndex: number,
  pool: WordEntry[],
  atmosphere: Atmosphere,
  rng: () => number
): GeneratedEntry {
  const bridge = pick(METAPHOR_BRIDGES, rng);
  const nouns = pool.filter((w) => w.pos === 'noun');
  const verbs = pool.filter((w) => w.pos === 'verb');
  const adjs = pool.filter((w) => w.pos === 'adjective');

  const sourceNouns = nouns.filter((n) => n.semanticClass === bridge.sourceClass && n.polarity >= 0);
  const targetVerbs = verbs.filter((v) => v.semanticClass === bridge.targetClass && v.word !== 'breathes');
  const targetNouns = nouns.filter((n) => n.semanticClass === bridge.targetClass && n.polarity >= 0);

  const subj = chooseWeighted(sourceNouns.length > 0 ? sourceNouns : nouns, atmosphere, rng);
  const verb = chooseWeighted(targetVerbs.length > 0 ? targetVerbs : verbs, atmosphere, rng);
  const compatibleTargets = targetNouns.filter(
    (n) => n.word !== subj.word && (!verb.allowedObjects || verb.allowedObjects.includes(n.animacy ?? 'concept'))
  );
  const obj = chooseWeighted(
    compatibleTargets.length > 0 ? compatibleTargets : targetNouns.length > 0 ? targetNouns : nouns.filter((n) => n.word !== subj.word),
    atmosphere,
    rng
  );
  const adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
  const adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);

  const verbForm = verb.thirdPerson ?? (verb.word.endsWith('s') ? verb.word : `${verb.word}s`);
  const sPhrase = adj1 ? `${adj1.word} ${subj.word}` : subj.word;
  const oPhrase = adj2 ? `${adj2.word} ${obj.word}` : obj.word;
  const detS = chooseDeterminer(subj, sPhrase, true);
  const detO = chooseDeterminer(obj, oPhrase, true);

  const sentence = `${capitalize(detS)} ${sPhrase} ${verbForm} ${detO} ${oPhrase}.`;

  return {
    id: `entry_${lineNumber}_met`,
    lineNumber,
    paragraphIndex,
    ruleFamily: 'metaphor_bridge',
    modality: 'metaphor',
    text: sentence,
    trace: {
      skeleton: 'DET + [ADJ] + NOUN(Source) + VERB(Target) + DET + [ADJ] + NOUN(Target)',
      rulesApplied: [
        `Cross-Domain Metaphor Bridge (${bridge.name})`,
        `Shared Relation: ${bridge.sharedRelation}`,
        'Adjective-Noun Collocation Preserved',
      ],
      semanticPath: `[${subj.word}:${subj.semanticClass}] ==BRIDGE==> [${verbForm}:${verb.semanticClass}] -> [${obj.word}:${obj.semanticClass}]`,
      logicDomain: getWordDomain(subj),
      logicLineage: formatLogicLineage(getWordDomain(subj)),
      modality: 'metaphor',
      metaphorBridge: `${bridge.sourceClass} <-> ${bridge.targetClass} (${bridge.sharedRelation})`,
      atmosphereContext: atmosphere,
      parseTree: buildEnglishParseTree([
        { text: capitalize(detS), pos: 'det' },
        ...(adj1 ? [{ text: adj1.word, pos: 'adjective' as const }] : []),
        { text: subj.word, pos: 'noun' },
        { text: verbForm, pos: 'verb' },
        { text: detO, pos: 'det' },
        ...(adj2 ? [{ text: adj2.word, pos: 'adjective' as const }] : []),
        { text: obj.word, pos: 'noun' },
      ]),
    },
  };
}

function generateSarcasmEntry(
  lineNumber: number,
  paragraphIndex: number,
  pool: WordEntry[],
  atmosphere: Atmosphere,
  rng: () => number
): GeneratedEntry {
  const highPraiseAdjs = pool.filter((w) => w.pos === 'adjective' && w.polarity >= 0.75);
  const highPraiseAdvs = pool.filter((w) => w.pos === 'adverb' && w.polarity >= 0.7);
  const negNouns = pool.filter((w) => w.pos === 'noun' && w.polarity <= -0.4);
  const praiseVerbs = pool.filter((w) => w.pos === 'verb' && w.polarity >= 0.8);

  const adj = chooseWeighted(highPraiseAdjs.length > 0 ? highPraiseAdjs : pool.filter((w) => w.pos === 'adjective'), atmosphere, rng);
  const nonRedundantAdvs = highPraiseAdvs.filter((a) => a.stem !== adj.stem);
  const adv = chooseWeighted(
    nonRedundantAdvs.length > 0 ? nonRedundantAdvs : highPraiseAdvs.length > 0 ? highPraiseAdvs : pool.filter((w) => w.pos === 'adverb'),
    atmosphere,
    rng
  );
  const target = chooseWeighted(negNouns.length > 0 ? negNouns : pool.filter((w) => w.pos === 'noun'), atmosphere, rng);
  const verb = chooseWeighted(praiseVerbs.length > 0 ? praiseVerbs : pool.filter((w) => w.pos === 'verb'), atmosphere, rng);

  const article = chooseIndefiniteArticle(adj.word);
  const templates = [
    `Everyone applauded ${article} ${adj.word} ${target.word} that ${adv.word} interrupted the schedule.`,
    `The ${adj.word} ${target.word} unfolded ${adv.word}, as the room ${verb.pastTense ?? 'applauded'}.`,
  ];
  const sentence = templates[Math.floor(rng() * templates.length) % templates.length];

  const targetArrow = evaluateTargetArrowPolarity(adj.word, adj.polarity, target.word, target.polarity);

  return {
    id: `entry_${lineNumber}_sar`,
    lineNumber,
    paragraphIndex,
    ruleFamily: 'sarcasm_polarity',
    text: sentence,
    targetArrow,
    trace: {
      skeleton: 'DECLARATIVE + PRAISE_ADJ(+val) -> TARGET_NOUN(-val) + PRAISE_ADV',
      rulesApplied: [
        'Target-Arrow Polarity Binding',
        `Polar Inversion Detected (Δ = ${targetArrow.divergence})`,
        `Atmosphere Framing: ${ATMOSPHERE_BIASES[atmosphere].label}`,
      ],
      semanticPath: `Praise(${adj.word}: +${adj.polarity}) --[TargetArrow]--> Outcome(${target.word}: ${target.polarity})`,
      atmosphereContext: atmosphere,
      parseTree: {
        label: 'S (Sarcastic Polarity)',
        children: [
          {
            label: 'Predicate (+Valence)',
            children: [
              { label: 'ADJ', value: adj.word },
              { label: 'ADV', value: adv.word },
            ],
          },
          {
            label: 'TargetArrow (-Competence)',
            children: [{ label: 'NOUN', value: target.word }],
          },
        ],
      },
    },
  };
}

function generateArabicEntry(
  lineNumber: number,
  paragraphIndex: number,
  arabicRoots: ArabicRootEntry[],
  atmosphere: Atmosphere,
  rng: () => number
): GeneratedEntry {
  const root = pick(arabicRoots, rng);
  const verbs = root.forms.filter((f) => f.pos === 'verb');
  const nouns = root.forms.filter((f) => f.pos === 'noun');
  const adjs = root.forms.filter((f) => f.pos === 'adjective');

  const verb = verbs.length > 0 ? pick(verbs, rng) : root.forms[0];
  const subj = nouns.length > 0 ? pick(nouns, rng) : root.forms[0];
  const mod = adjs.length > 0 ? pick(adjs, rng) : nouns[nouns.length - 1] ?? root.forms[0];

  const arabicScript = `${verb.arabic} ال${subj.arabic} ${mod.arabic}.`;
  const text = `${arabicScript} (${capitalize(verb.translit)} al-${subj.translit} ${mod.translit} — "The ${subj.meaning} ${verb.meaning} the ${mod.meaning} record.")`;

  return {
    id: `entry_${lineNumber}_ar`,
    lineNumber,
    paragraphIndex,
    ruleFamily: 'arabic_roots',
    text,
    arabicScript,
    trace: {
      skeleton: 'VSO Arabic Clause: VERB(Root Form) + AL-NOUN(Active/Place) + MOD(Pattern)',
      rulesApplied: [
        `Tri-Consonantal Root Extraction (${root.root} / ${root.transliteration})`,
        `Morphological Pattern Instantiation (${verb.pattern}, ${subj.pattern})`,
        'VSO Definite Prefix Agreement (الـ)',
      ],
      semanticPath: `Root(${root.root}: "${root.gloss}") -> [${verb.arabic}:${verb.pattern}] + [ال${subj.arabic}:${subj.pattern}]`,
      arabicBreakdown: `${root.root} -> ${verb.arabic} (${verb.formName}) + ال${subj.arabic} (${subj.formName}) + ${mod.arabic} (${mod.formName})`,
      atmosphereContext: atmosphere,
      parseTree: {
        label: 'S (Arabic VSO)',
        children: [
          { label: `V (${verb.pattern})`, value: verb.arabic },
          { label: `NP (${subj.pattern})`, value: `ال${subj.arabic}` },
          { label: `MOD (${mod.pattern})`, value: mod.arabic },
        ],
      },
    },
  };
}

function generateAstEntry(
  lineNumber: number,
  paragraphIndex: number,
  atmosphere: Atmosphere,
  rng: () => number
): GeneratedEntry {
  const variant = Math.floor(rng() * 3);
  if (variant === 0) {
    const a = Math.floor(rng() * 14) + 3;
    const b = Math.floor(rng() * 19) + 2;
    const c = Math.floor(rng() * 9) + 2;
    const d = Math.floor(rng() * 25) + 5;
    const expr = `(${a} * ${b}) + ${c}^2 - ${d}`;
    const astResult = evaluateMathOrEquation(expr);
    return {
      id: `entry_${lineNumber}_ast`,
      lineNumber,
      paragraphIndex,
      ruleFamily: 'math_python_ast',
      text: `Arithmetic verification: ${expr} = ${astResult.result}.`,
      astResult,
      trace: {
        skeleton: 'AST(BinaryOp(+/-, BinaryOp(*, a, b), Power(c, 2)))',
        rulesApplied: ['Recursive-Descent Math Lexer/Parser', 'Operator Precedence (^ > */ > +-)', 'Exact Deterministic Reduction (Zero eval)'],
        semanticPath: `${expr} => ${astResult.result}`,
        atmosphereContext: atmosphere,
        parseTree: {
          label: 'Expr',
          children: [
            { label: 'Input', value: expr },
            { label: 'Result', value: astResult.result },
          ],
        },
      },
    };
  }

  if (variant === 1) {
    const coeff = Math.floor(rng() * 6) + 2;
    const shift = Math.floor(rng() * 8) + 1;
    const sol = Math.floor(rng() * 12) + 2;
    const rhs = coeff * (sol + shift);
    const eq = `${coeff} * (x + ${shift}) = ${rhs}`;
    const astResult = evaluateMathOrEquation(eq);
    return {
      id: `entry_${lineNumber}_ast`,
      lineNumber,
      paragraphIndex,
      ruleFamily: 'math_python_ast',
      text: `Symbolic linear proof: ${eq} resolves cleanly to ${astResult.result}.`,
      astResult,
      trace: {
        skeleton: 'Equation(LHS: a*(x+b), RHS: c)',
        rulesApplied: ['Symbolic Linear Normal Form (ax + b = cx + d)', 'Exact Substitution Verification'],
        semanticPath: `${eq} => ${astResult.result}`,
        atmosphereContext: atmosphere,
        parseTree: {
          label: 'LinearEquation',
          children: [
            { label: 'LHS', value: `${coeff} * (x + ${shift})` },
            { label: 'RHS', value: String(rhs) },
            { label: 'Solution', value: astResult.result },
          ],
        },
      },
    };
  }

  const pySnippets = [
    `def scan_matrix(n):\n    total = 0\n    for i in range(n):\n        for j in range(n):\n            total += i * j\n    return total`,
    `def bisect_steps(n):\n    count = 0\n    while n > 1:\n        n //= 2\n        count += 1\n    return count`,
    `def indexed_pass(n, m):\n    for i in range(n):\n        for j in range(m):\n            pass`,
  ];
  const snippet = pySnippets[Math.floor(rng() * pySnippets.length) % pySnippets.length];
  const astResult = analyzePythonComplexity(snippet);
  const fnName = snippet.split('\n')[0].replace('def ', '').replace(':', '');

  return {
    id: `entry_${lineNumber}_ast`,
    lineNumber,
    paragraphIndex,
    ruleFamily: 'math_python_ast',
    text: `Algorithmic complexity trace: ${fnName} executes in ${astResult.result} time.`,
    astResult,
    trace: {
      skeleton: 'PythonModule -> FunctionDef -> Indented Loop Nesting',
      rulesApplied: ['Indentation-Based Python AST Parser', 'Loop Bound Symbolic Multiplication', 'Big-O Dominance Reduction'],
      semanticPath: `${fnName} => ${astResult.result}`,
      atmosphereContext: atmosphere,
      parseTree: {
        label: 'PythonAST',
        children: [
          { label: 'Signature', value: fnName },
          { label: 'Complexity', value: astResult.result },
        ],
      },
    },
  };
}

const RESOLVED_SENTENCE_HEX_MAP = new Map<string, { sentence: string; result: ReverseLookupResult }>();

export function generateBabelPage(
  coordinate: BabelCoordinate,
  pool: WordEntry[],
  arabicRoots: ArabicRootEntry[],
  atmosphere: Atmosphere,
  activeRules: RuleFamily[],
  logicFocus: LogicDomainFocus = 'all'
): BabelPage {
  const clamped = clampCoordinate(coordinate);
  const addressString = formatCoordinate(clamped);
  const seed = coordinateToSeed(clamped);
  const rng = createRng(
    seed ^
      hashString32(atmosphere) ^
      hashString32(activeRules.slice().sort().join(',')) ^
      hashString32(logicFocus)
  );

  const effectiveRules: RuleFamily[] =
    activeRules.length > 0 ? activeRules : ['literal_grammar'];

  const entries: GeneratedEntry[] = [];
  const paragraphs: string[] = [];
  let lineCounter = 1;

  const pinned = RESOLVED_SENTENCE_HEX_MAP.get(addressString);
  if (pinned) {
    const r = pinned.result;
    entries.push({
      id: 'entry_1_pinned',
      lineNumber: lineCounter++,
      paragraphIndex: 0,
      ruleFamily: r.detectedRuleFamily,
      text: pinned.sentence,
      targetArrow: r.targetArrow,
      astResult: r.astResult,
      trace: {
        skeleton: r.rulesTraced[0] ?? 'Constructive Reverse-Mapped Skeleton',
        rulesApplied: r.rulesTraced,
        semanticPath: r.semanticAnalysis,
        logicDomain: logicFocus === 'all' ? 'logic' : logicFocus,
        logicLineage: formatLogicLineage(logicFocus === 'all' ? 'logic' : logicFocus),
        atmosphereContext: atmosphere,
        parseTree: r.parseTree,
      },
    });
    paragraphs.push(pinned.sentence);
  }

  // Generate 3 cohesive prose paragraphs; each paragraph stays within a single Logical Foundation Tree stem
  const proseParagraphCount = pinned ? 2 : 3;
  const domainPoolOrder = LOGIC_TREE_ORDER;
  const startOffset = Math.floor(rng() * domainPoolOrder.length);

  const pageState: PageVarietyState = {
    usedSentenceKeys: new Set<string>(),
    usedConnectors: new Set<string>(),
    usedClosings: new Set<string>(),
  };

  for (let p = 0; p < proseParagraphCount; p++) {
    const pIdx = paragraphs.length;
    const paraDomain: LogicDomain =
      logicFocus !== 'all'
        ? logicFocus
        : domainPoolOrder[(startOffset + p * 2) % domainPoolOrder.length];
    const prose = generateCohesiveProseParagraph(pIdx, lineCounter, pool, atmosphere, rng, paraDomain, pageState);
    paragraphs.push(prose.paragraphText);
    entries.push(...prose.entries);
    lineCounter += prose.entries.length;
  }

  // If specialized rules are enabled beyond literal_grammar, append a curated closing note paragraph
  const specialized = effectiveRules.filter((r) => r !== 'literal_grammar');
  if (specialized.length > 0) {
    const pIdx = paragraphs.length;
    const extraEntries: GeneratedEntry[] = [];
    for (const fam of specialized.slice(0, 2)) {
      if (fam === 'metaphor_bridge' && logicFocus === 'all') {
        extraEntries.push(generateMetaphorEntry(lineCounter++, pIdx, pool, atmosphere, rng));
      } else if (fam === 'sarcasm_polarity' && (logicFocus === 'all' || logicFocus === 'society' || logicFocus === 'artifact')) {
        extraEntries.push(generateSarcasmEntry(lineCounter++, pIdx, pool, atmosphere, rng));
      } else if (fam === 'arabic_roots' && (logicFocus === 'all' || logicFocus === 'language' || logicFocus === 'society' || logicFocus === 'mind' || logicFocus === 'logic')) {
        extraEntries.push(generateArabicEntry(lineCounter++, pIdx, arabicRoots, atmosphere, rng));
      } else if (fam === 'math_python_ast' && (logicFocus === 'all' || logicFocus === 'mathematics' || logicFocus === 'artifact' || logicFocus === 'logic')) {
        extraEntries.push(generateAstEntry(lineCounter++, pIdx, atmosphere, rng));
      }
    }
    if (extraEntries.length > 0) {
      paragraphs.push(extraEntries.map((e) => e.text).join(' '));
      entries.push(...extraEntries);
    }
  }

  return {
    coordinate: clamped,
    addressString,
    seed,
    atmosphere,
    activeRules: effectiveRules,
    logicFocus,
    entries,
    paragraphs,
    pruningStats: countConstructiveEdges(pool, effectiveRules),
  };
}

export function reverseLookupSentence(
  rawInput: string,
  pool: WordEntry[],
  arabicRoots: ArabicRootEntry[],
  atmosphere: Atmosphere,
  activeRules: RuleFamily[]
): ReverseLookupResult {
  const input = rawInput.trim();
  const normalizedKey = input.toLowerCase().replace(/\s+/g, ' ');
  const seed = hashString32(normalizedKey || 'empty');
  const coordinate = seedToCoordinate(seed);
  const addressString = formatCoordinate(coordinate);

  // 1. Check Python snippet
  if (/\b(def|for|while|range)\b/.test(input) && (input.includes(':') || input.includes('range('))) {
    const astResult = analyzePythonComplexity(input);
    const parseTree: ParseNode = {
      label: 'PythonModule',
      children: [
        { label: 'Bound', value: astResult.result },
        ...astResult.steps.map((s) => ({ label: 'Step', value: s })),
      ],
    };
    const res: ReverseLookupResult = {
      input,
      matchedTokens: input
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => ({
          token,
          matchedWord: findWordInPool(token, pool),
          status: /^(def|for|while|in|range|return)$/.test(normalizeTokenForLookup(token))
            ? 'math_python_token'
            : findWordInPool(token, pool)
            ? 'pool_match'
            : 'unindexed',
        })),
      detectedRuleFamily: 'math_python_ast',
      coordinate,
      addressString,
      parseTree,
      rulesTraced: ['Python Indentation AST Parser', 'Symbolic Loop Complexity Multiplication'],
      semanticAnalysis: `Python AST verified -> ${astResult.result}`,
      astResult,
      invertibleEncoded: true,
    };
    RESOLVED_SENTENCE_HEX_MAP.set(addressString, { sentence: input, result: res });
    return res;
  }

  // 2. Check Math / Linear equation
  if (/[\d].*[+\-*/^=]|[+\-*/^=].*[\d]/.test(input) && !/[a-zA-Z]{3,}/.test(input.replace(/solve/gi, ''))) {
    const cleanedMath = input.replace(/^solve\s+/i, '');
    const astResult = evaluateMathOrEquation(cleanedMath);
    const parseTree: ParseNode = {
      label: astResult.mode === 'linear_equation' ? 'LinearEquation' : 'ArithmeticExpr',
      children: [
        { label: 'Input', value: cleanedMath },
        { label: 'Evaluated', value: astResult.result },
      ],
    };
    const res: ReverseLookupResult = {
      input,
      matchedTokens: input
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => ({
          token,
          status: 'math_python_token' as const,
        })),
      detectedRuleFamily: 'math_python_ast',
      coordinate,
      addressString,
      parseTree,
      rulesTraced: ['Recursive-Descent Math AST', astResult.mode === 'linear_equation' ? 'Symbolic Linear Solver' : 'Exact Arithmetic Reduction'],
      semanticAnalysis: `AST Verified: ${cleanedMath} -> ${astResult.result}`,
      astResult,
      invertibleEncoded: true,
    };
    RESOLVED_SENTENCE_HEX_MAP.set(addressString, { sentence: input, result: res });
    return res;
  }

  // 3. Check Arabic Script
  const hasArabic = /[\u0600-\u06FF]/.test(input);
  if (hasArabic) {
    const matchedRoot = arabicRoots.find(
      (r) =>
        input.includes(r.root) ||
        r.forms.some((f) => input.includes(f.arabic) || input.toLowerCase().includes(f.translit.toLowerCase()))
    );
    const rulesTraced = matchedRoot
      ? [`Arabic Root Matched: ${matchedRoot.root} (${matchedRoot.transliteration})`, `Root Gloss: "${matchedRoot.gloss}"`]
      : ['Arabic Script Tokenization', 'Tri-Consonantal Root Pattern Scan'];

    const res: ReverseLookupResult = {
      input,
      matchedTokens: input
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => ({
          token,
          matchedArabic: matchedRoot,
          status: matchedRoot ? 'pool_match' : 'unindexed',
        })),
      detectedRuleFamily: 'arabic_roots',
      coordinate,
      addressString,
      parseTree: {
        label: 'S (Arabic)',
        children: [{ label: matchedRoot ? `Root ${matchedRoot.root}` : 'ArabicToken', value: input }],
      },
      rulesTraced,
      semanticAnalysis: matchedRoot
        ? `Morphological lineage traced to ${matchedRoot.root} (${matchedRoot.gloss})`
        : 'Arabic script parsed with general morphological structure.',
      invertibleEncoded: true,
    };
    RESOLVED_SENTENCE_HEX_MAP.set(addressString, { sentence: input, result: res });
    return res;
  }

  // 4. English Word-Pool Parse & Context Polarity / Metaphor Trace
  const rawTokens = input
    .split(/\s+/)
    .map((t) => t.replace(/[.,!?;:]+$/g, ''))
    .filter(Boolean);
  const matchedTokens = rawTokens.map((token) => {
    const norm = normalizeTokenForLookup(token);
    const matchedWord = findWordInPool(token, pool);
    if (matchedWord) {
      return { token, matchedWord, status: 'pool_match' as const };
    }
    if (GRAMMAR_STOPWORDS.has(norm)) {
      return { token, status: 'grammar_stopword' as const };
    }
    return { token, status: 'unindexed' as const };
  });

  const poolWords = matchedTokens
    .map((m) => m.matchedWord)
    .filter((w): w is WordEntry => Boolean(w));

  const nouns = poolWords.filter((w) => w.pos === 'noun');
  const verbs = poolWords.filter((w) => w.pos === 'verb');
  const adjsAndAdvs = poolWords.filter((w) => w.pos === 'adjective' || w.pos === 'adverb');

  const posModifier = [...adjsAndAdvs, ...verbs].sort((a, b) => b.polarity - a.polarity)[0];
  const negTarget = nouns.slice().sort((a, b) => a.polarity - b.polarity)[0];

  let targetArrow = undefined;
  let detectedRuleFamily: RuleFamily = 'literal_grammar';
  const rulesTraced: string[] = [];
  let semanticAnalysis = '';

  if (posModifier && negTarget) {
    const analysis = evaluateTargetArrowPolarity(
      posModifier.word,
      posModifier.polarity,
      negTarget.word,
      negTarget.polarity
    );
    if (analysis.verdict === 'Deadpan Sarcasm (Polar Inversion)') {
      targetArrow = analysis;
      detectedRuleFamily = 'sarcasm_polarity';
      rulesTraced.push(
        `Target-Arrow Polarity Binding (${posModifier.word} -> ${negTarget.word})`,
        `Polar Divergence Δ = ${analysis.divergence} (>= 1.10 threshold)`,
        `Verdict: ${analysis.verdict}`
      );
      semanticAnalysis = `Positive modifier "${posModifier.word}" (+${posModifier.polarity}) aims at negative outcome "${negTarget.word}" (${negTarget.polarity}), triggering Deadpan Sarcasm.`;
    }
  }

  if (detectedRuleFamily === 'literal_grammar' && nouns.length >= 2 && verbs.length >= 1) {
    const subj = nouns[0];
    const verb = verbs[0];
    const obj = nouns[1];
    const bridge = findMetaphorBridge(subj.semanticClass, verb.semanticClass, obj.semanticClass);
    if (!areClassesLiterallyCompatible(subj.semanticClass, verb.semanticClass, obj.semanticClass) && bridge) {
      detectedRuleFamily = 'metaphor_bridge';
      rulesTraced.push(
        `Metaphor Bridge Activated: ${bridge.name}`,
        `Cross-Domain Mapping: ${bridge.sourceClass} <-> ${bridge.targetClass}`,
        `Shared Relation: ${bridge.sharedRelation}`
      );
      semanticAnalysis = `Cross-domain metaphor connects [${subj.word}:${subj.semanticClass}] through [${verb.word}:${verb.semanticClass}] to [${obj.word}:${obj.semanticClass}].`;
    } else {
      rulesTraced.push(
        'Constructive Grammar Skeleton Verified',
        `Semantic Classes: ${subj.semanticClass} -> ${verb.semanticClass} -> ${obj.semanticClass}`
      );
      semanticAnalysis = `Literal semantic chain [${subj.word}:${subj.semanticClass}] -> [${verb.word}:${verb.semanticClass}] -> [${obj.word}:${obj.semanticClass}].`;
    }
  }

  if (rulesTraced.length === 0) {
    const matchedCount = matchedTokens.filter((m) => m.status === 'pool_match').length;
    rulesTraced.push(
      `Word-Pool Stem Resolution (${matchedCount}/${rawTokens.length} tokens matched)`,
      `Atmosphere Context: ${ATMOSPHERE_BIASES[atmosphere].label}`,
      `Active Rule Families: ${activeRules.join(', ')}`
    );
    semanticAnalysis =
      poolWords.length > 0
        ? `Resolved stems: ${poolWords.map((w) => `${w.word}(${w.stem})`).join(', ')}`
        : 'Constructive hash coordinate assigned from normalized surface tokens.';
  }

  const parseTokens: Array<{ text: string; pos: WordEntry['pos'] | 'det' }> = matchedTokens.map((m) => ({
    text: m.token,
    pos: m.matchedWord ? m.matchedWord.pos : 'det',
  }));

  const result: ReverseLookupResult = {
    input,
    matchedTokens,
    detectedRuleFamily,
    coordinate,
    addressString,
    parseTree: buildEnglishParseTree(parseTokens),
    rulesTraced,
    semanticAnalysis,
    targetArrow,
    invertibleEncoded: true,
  };

  RESOLVED_SENTENCE_HEX_MAP.set(addressString, { sentence: input, result });
  return result;
}

export function generateSyntheticBatch(
  count: number,
  pool: WordEntry[],
  arabicRoots: ArabicRootEntry[],
  atmosphere: Atmosphere,
  activeRules: RuleFamily[],
  baseSeed = 4201,
  logicFocus: LogicDomainFocus = 'all'
): SyntheticSample[] {
  const effectiveRules: RuleFamily[] =
    activeRules.length > 0 ? activeRules : ['literal_grammar'];
  const samples: SyntheticSample[] = [];
  const seenTexts = new Set<string>();
  let attempt = 0;
  const maxAttempts = Math.max(count * 10, 150);

  while (samples.length < count && attempt < maxAttempts) {
    const stepSeed = (baseSeed + attempt * 7919) >>> 0;
    const coord = seedToCoordinate(stepSeed);
    const page = generateBabelPage(coord, pool, arabicRoots, atmosphere, effectiveRules, logicFocus);
    const matchingEntries = page.entries.filter((e) => effectiveRules.includes(e.ruleFamily));
    const entry =
      matchingEntries.length > 0
        ? matchingEntries[attempt % matchingEntries.length]
        : page.entries[attempt % page.entries.length];
    attempt++;

    if (!entry || seenTexts.has(entry.text)) continue;
    seenTexts.add(entry.text);

    const sampleDomain: LogicDomain =
      entry.trace.logicDomain ??
      (entry.ruleFamily === 'math_python_ast'
        ? 'mathematics'
        : entry.ruleFamily === 'arabic_roots'
        ? 'language'
        : logicFocus !== 'all'
        ? logicFocus
        : 'logic');
    const sampleLineage = entry.trace.logicLineage ?? formatLogicLineage(sampleDomain);
    const sampleModality: ModalityStamp =
      entry.modality ??
      entry.trace.modality ??
      (entry.ruleFamily === 'metaphor_bridge' ? 'metaphor' : 'fact');

    let prompt = '';
    if (entry.ruleFamily === 'literal_grammar') {
      prompt = `Generate a grammatically valid sentence grounded in [${sampleLineage}] at ${page.addressString} under ${ATMOSPHERE_BIASES[atmosphere].label} atmosphere.`;
    } else if (entry.ruleFamily === 'metaphor_bridge') {
      prompt = `Generate a cross-domain metaphorical sentence via curated semantic bridging (${entry.trace.metaphorBridge ?? 'cross-domain'}).`;
    } else if (entry.ruleFamily === 'sarcasm_polarity') {
      prompt = `Synthesize a deadpan sarcastic remark using Target-Arrow polarity inversion under ${ATMOSPHERE_BIASES[atmosphere].label} context.`;
    } else if (entry.ruleFamily === 'arabic_roots') {
      prompt = `Construct a valid Arabic VSO phrase from a tri-consonantal root with morphological breakdown.`;
    } else {
      prompt = `Evaluate and trace the deterministic AST output for ${entry.astResult?.input ?? 'expression'}.`;
    }

    const traceSummary = [
      `Modality: [${sampleModality.toUpperCase()}]`,
      `Logic Lineage: ${sampleLineage}`,
      `Skeleton: ${entry.trace.skeleton}`,
      `Semantic Path: ${entry.trace.semanticPath}`,
      ...entry.trace.rulesApplied,
      entry.targetArrow ? `TargetArrow: ${entry.targetArrow.verdict} (Δ=${entry.targetArrow.divergence})` : '',
      entry.astResult ? `AST Steps: ${entry.astResult.steps.join(' | ')}` : '',
    ]
      .filter(Boolean)
      .join(' ; ');

    samples.push({
      id: `sample_${samples.length + 1}`,
      prompt,
      completion: entry.arabicScript ? `${entry.arabicScript} — ${entry.text}` : entry.text,
      reasoning_trace: traceSummary,
      coordinate_address: page.addressString,
      rules_enforced: entry.trace.rulesApplied,
      rule_family: entry.ruleFamily,
      logic_domain: sampleDomain,
      logic_lineage: sampleLineage,
      modality: sampleModality,
      atmosphere,
    });
  }

  return samples;
}

export function formatSamplesAsJsonl(samples: SyntheticSample[]): string {
  return samples
    .map((s) =>
      JSON.stringify({
        prompt: s.prompt,
        completion: s.completion,
        reasoning_trace: s.reasoning_trace,
        coordinate_address: s.coordinate_address,
        rules_enforced: s.rules_enforced,
        logic_domain: s.logic_domain,
        logic_lineage: s.logic_lineage,
        modality: s.modality,
        atmosphere: s.atmosphere,
      })
    )
    .join('\n');
}
