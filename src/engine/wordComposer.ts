import {
  inferAnimacy,
  inferCountability,
  inferModifierDomain,
  inferPolarity,
  inferPosFromWord,
  inferSemanticClass,
} from './lexicon';
import { formatLogicLineage, inferLogicDomain } from './logicTree';
import {
  clampCoordinate,
  coordinateToSeed,
  createRng,
  formatCoordinate,
  hashString32,
  pick,
  stepCoordinate,
} from './prng';
import {
  ATMOSPHERE_BIASES,
  buildEnglishParseTree,
  chooseDeterminer,
  countConstructiveEdges,
  evaluateTargetArrowPolarity,
  isValidModifierCollocation,
  isValidVerbSelection,
  METAPHOR_BRIDGES,
  normalizeTokenForLookup,
} from './rules';
import type {
  Atmosphere,
  BabelCoordinate,
  CompletionFormat,
  ComposedPageBlock,
  ComposedUnit,
  PartOfSpeech,
  ResolvedAnchorWord,
  RuleFamily,
  WordCompletionResult,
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
  const preferred = new Set(ATMOSPHERE_BIASES[atmosphere].preferredClasses);
  const weighted: T[] = [];
  for (const item of items) {
    weighted.push(item);
    if (item.semanticClass && preferred.has(item.semanticClass as never)) {
      weighted.push(item, item);
    }
    if (item.isCustom) {
      weighted.push(item);
    }
  }
  return pick(weighted.length > 0 ? weighted : items, rng);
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

export function resolveStartingWord(
  rawInput: string,
  pool: WordEntry[],
  posOverride?: PartOfSpeech
): ResolvedAnchorWord {
  const norm = normalizeTokenForLookup(rawInput) || 'archive';
  const existing = pool.find(
    (w) =>
      w.word.toLowerCase() === norm ||
      w.stem.toLowerCase() === norm ||
      w.thirdPerson?.toLowerCase() === norm ||
      w.pastTense?.toLowerCase() === norm ||
      w.plural?.toLowerCase() === norm
  );

  if (existing && (!posOverride || existing.pos === posOverride)) {
    return { entry: existing, inPool: true };
  }

  if (existing && posOverride) {
    return {
      entry: {
        ...existing,
        pos: posOverride,
        thirdPerson: posOverride === 'verb' ? (existing.word.endsWith('s') ? existing.word : `${existing.word}s`) : existing.thirdPerson,
        pastTense: posOverride === 'verb' ? (existing.word.endsWith('e') ? `${existing.word}d` : `${existing.word}ed`) : existing.pastTense,
      },
      inPool: true,
    };
  }

  const stem = norm.replace(/(ing|ed|es|s|ly)$/i, '') || norm;
  const pos = posOverride ?? inferPosFromWord(norm, stem);
  const semanticClass = inferSemanticClass(norm);
  const polarity = inferPolarity(norm);

  const synthetic: WordEntry = {
    id: `anchor_${norm}_${pos}`,
    word: norm,
    stem,
    pos,
    semanticClass,
    logicDomain: inferLogicDomain(norm, semanticClass),
    polarity,
    animacy: pos === 'noun' ? inferAnimacy(norm, semanticClass) : undefined,
    countability: pos === 'noun' ? inferCountability(norm) : undefined,
    modifierDomain: pos === 'adjective' ? inferModifierDomain(norm, semanticClass) : undefined,
    allowedSubjects: pos === 'verb' ? ['human', 'software'] : undefined,
    allowedObjects: pos === 'verb' ? ['concept', 'instrument', 'software'] : undefined,
    frequency: 100,
    isCustom: true,
    thirdPerson: pos === 'verb' ? (norm.endsWith('s') ? norm : `${norm}s`) : undefined,
    pastTense: pos === 'verb' ? (norm.endsWith('e') ? `${norm}d` : `${norm}ed`) : undefined,
    plural: pos === 'noun' ? (norm.endsWith('s') ? norm : `${norm}s`) : undefined,
  };

  return { entry: synthetic, inPool: false };
}

interface ValidTriple {
  s: WordEntry;
  v: WordEntry;
  o: WordEntry;
  semanticClass: string;
}

function precomputeValidTriples(pool: WordEntry[]): ValidTriple[] {
  const nouns = pool.filter((w) => w.pos === 'noun');
  const verbs = pool.filter((w) => w.pos === 'verb');
  const triples: ValidTriple[] = [];

  for (const v of verbs) {
    const eligSubjs = v.allowedSubjects
      ? nouns.filter((s) => v.allowedSubjects!.includes(s.animacy ?? inferAnimacy(s.word, s.semanticClass)))
      : nouns;
    const eligObjs = v.allowedObjects
      ? nouns.filter((o) => v.allowedObjects!.includes(o.animacy ?? inferAnimacy(o.word, o.semanticClass)))
      : nouns;

    for (const s of eligSubjs) {
      for (const o of eligObjs) {
        if (isValidVerbSelection(s, v, o)) {
          triples.push({ s, v, o, semanticClass: s.semanticClass });
        }
      }
    }
  }
  return triples;
}

interface SentenceBuildOptions {
  anchor: WordEntry;
  forceAnchor: boolean;
  isOpening: boolean;
  poeticMode?: boolean;
  discoursePrefix?: string;
  pool: WordEntry[];
  validTriples: ValidTriple[];
  atmosphere: Atmosphere;
  activeRules: RuleFamily[];
  coordinate: BabelCoordinate;
  unitId: string;
  index: number;
  label: string;
  rng: () => number;
}

function buildAnchoredUnit(opts: SentenceBuildOptions): ComposedUnit {
  const {
    anchor,
    forceAnchor,
    isOpening,
    poeticMode,
    discoursePrefix,
    pool,
    validTriples,
    atmosphere,
    activeRules,
    coordinate,
    unitId,
    index,
    label,
    rng,
  } = opts;

  const nouns = pool.filter((w) => w.pos === 'noun');
  const verbs = pool.filter((w) => w.pos === 'verb');
  const adjs = pool.filter((w) => w.pos === 'adjective');
  const advs = pool.filter((w) => w.pos === 'adverb');
  const preps = pool.filter((w) => w.pos === 'preposition');
  const places = nouns.filter((n) => n.animacy === 'place');

  const allowMetaphor = activeRules.includes('metaphor_bridge');
  const allowSarcasm = activeRules.includes('sarcasm_polarity');

  let ruleFamily: RuleFamily = 'literal_grammar';
  let metaphorBridgeDesc: string | undefined;
  let targetArrow = undefined;

  let subj: WordEntry;
  let verb: WordEntry;
  let obj: WordEntry;
  let adj1: WordEntry | null = null;
  let adj2: WordEntry | null = null;
  let adv: WordEntry | null = null;
  let prep: WordEntry | null = null;
  let loc: WordEntry | null = null;

  const anchorAsNoun =
    anchor.pos === 'noun' || anchor.pos === 'code_token' || anchor.pos === 'math_token';

  if (forceAnchor && anchorAsNoun) {
    // Try anchor as subject first if it's an agent/instrument/software/nature; if concept, often works better as object unless opening
    const asSubjectPairs: Array<{ v: WordEntry; o: WordEntry }> = [];
    const asObjectPairs: Array<{ s: WordEntry; v: WordEntry }> = [];

    for (const v of verbs) {
      for (const other of nouns) {
        if (isValidVerbSelection(anchor, v, other)) asSubjectPairs.push({ v, o: other });
        if (isValidVerbSelection(other, v, anchor)) asObjectPairs.push({ s: other, v });
      }
    }

    const useAsObject =
      asSubjectPairs.length === 0 || (!isOpening && asObjectPairs.length > 0 && rng() > 0.45);

    if (useAsObject && asObjectPairs.length > 0) {
      const picked = chooseWeighted(
        asObjectPairs.map((p) => ({ ...p, semanticClass: p.s.semanticClass })),
        atmosphere,
        rng
      );
      subj = picked.s;
      verb = picked.v;
      obj = anchor;
    } else if (asSubjectPairs.length > 0) {
      const picked = chooseWeighted(
        asSubjectPairs.map((p) => ({ ...p, semanticClass: p.o.semanticClass })),
        atmosphere,
        rng
      );
      subj = anchor;
      verb = picked.v;
      obj = picked.o;
    } else {
      subj = anchor;
      verb = chooseWeighted(verbs, atmosphere, rng);
      obj = chooseWeighted(nouns.filter((n) => n.word !== anchor.word), atmosphere, rng);
    }

    adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
    adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
  } else if (forceAnchor && anchor.pos === 'verb') {
    verb = anchor;
    const pairs: Array<{ s: WordEntry; o: WordEntry }> = [];
    for (const s of nouns) {
      for (const o of nouns) {
        if (isValidVerbSelection(s, verb, o)) pairs.push({ s, o });
      }
    }
    const picked =
      pairs.length > 0
        ? chooseWeighted(pairs.map((p) => ({ ...p, semanticClass: p.s.semanticClass })), atmosphere, rng)
        : { s: nouns[0], o: nouns[1] ?? nouns[0] };
    subj = picked.s;
    obj = picked.o;
    adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
    adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
  } else if (forceAnchor && anchor.pos === 'adjective') {
    adj1 = anchor;
    if (allowSarcasm && anchor.polarity >= 0.7 && rng() > 0.5) {
      const negNouns = nouns.filter((n) => n.polarity <= -0.4);
      if (negNouns.length > 0) {
        obj = chooseWeighted(negNouns, atmosphere, rng);
        const humanSubjs = nouns.filter((n) => n.animacy === 'human');
        subj = chooseWeighted(humanSubjs.length > 0 ? humanSubjs : nouns, atmosphere, rng);
        const praiseVerbs = verbs.filter((v) => v.polarity >= 0.6);
        verb = chooseWeighted(praiseVerbs.length > 0 ? praiseVerbs : verbs, atmosphere, rng);
        targetArrow = evaluateTargetArrowPolarity(adj1.word, adj1.polarity, obj.word, obj.polarity);
        if (targetArrow.verdict === 'Deadpan Sarcasm (Polar Inversion)') {
          ruleFamily = 'sarcasm_polarity';
        }
        adj2 = adj1;
        adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
      } else {
        const compatSubjs = nouns.filter((n) => isValidModifierCollocation(adj1!, n, false));
        subj = chooseWeighted(compatSubjs.length > 0 ? compatSubjs : nouns, atmosphere, rng);
        const validVO = verbs.flatMap((v) =>
          nouns.filter((o) => isValidVerbSelection(subj, v, o)).map((o) => ({ v, o, semanticClass: o.semanticClass }))
        );
        const pickedVO = validVO.length > 0 ? chooseWeighted(validVO, atmosphere, rng) : { v: verbs[0], o: nouns[1] ?? nouns[0] };
        verb = pickedVO.v;
        obj = pickedVO.o;
        adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
      }
    } else {
      const compatSubjs = nouns.filter((n) => isValidModifierCollocation(adj1!, n, false));
      subj = chooseWeighted(compatSubjs.length > 0 ? compatSubjs : nouns, atmosphere, rng);
      const validVO = verbs.flatMap((v) =>
        nouns.filter((o) => isValidVerbSelection(subj, v, o)).map((o) => ({ v, o, semanticClass: o.semanticClass }))
      );
      const pickedVO = validVO.length > 0 ? chooseWeighted(validVO, atmosphere, rng) : { v: verbs[0], o: nouns[1] ?? nouns[0] };
      verb = pickedVO.v;
      obj = pickedVO.o;
      adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
    }
  } else if (forceAnchor && anchor.pos === 'adverb') {
    adv = anchor;
    const compatVerbs = verbs.filter((v) => v.polarity >= 0);
    verb = chooseWeighted(compatVerbs.length > 0 ? compatVerbs : verbs, atmosphere, rng);
    const pairs = nouns.flatMap((s) =>
      nouns.filter((o) => isValidVerbSelection(s, verb, o)).map((o) => ({ s, o, semanticClass: s.semanticClass }))
    );
    const picked = pairs.length > 0 ? chooseWeighted(pairs, atmosphere, rng) : { s: nouns[0], o: nouns[1] ?? nouns[0] };
    subj = picked.s;
    obj = picked.o;
    adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
    adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
  } else if (forceAnchor && anchor.pos === 'preposition') {
    prep = anchor;
    loc = chooseWeighted(places.length > 0 ? places : nouns, atmosphere, rng);
    const pairs = validTriples.filter(
      (t) => t.o.word !== loc!.word && t.s.word !== loc!.word
    );
    const picked = pairs.length > 0 ? chooseWeighted(pairs, atmosphere, rng) : { s: nouns[0], v: verbs[0], o: nouns[1] ?? nouns[0] };
    subj = picked.s;
    verb = picked.v;
    obj = picked.o;
    adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
    adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
  } else {
    // Thematic weaving line
    if (allowMetaphor && rng() > 0.65) {
      const bridge =
        METAPHOR_BRIDGES.find(
          (b) => b.sourceClass === anchor.semanticClass || b.targetClass === anchor.semanticClass
        ) ?? pick(METAPHOR_BRIDGES, rng);
      const srcNouns = nouns.filter((n) => n.semanticClass === bridge.sourceClass);
      const tgtVerbs = verbs.filter((v) => v.semanticClass === bridge.targetClass);
      const tgtNouns = nouns.filter((n) => n.semanticClass === bridge.targetClass);
      subj = chooseWeighted(srcNouns.length > 0 ? srcNouns : nouns, atmosphere, rng);
      verb = chooseWeighted(tgtVerbs.length > 0 ? tgtVerbs : verbs, atmosphere, rng);
      obj = chooseWeighted(tgtNouns.length > 0 ? tgtNouns : nouns.filter((n) => n.word !== subj.word), atmosphere, rng);
      adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
      adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
      ruleFamily = 'metaphor_bridge';
      metaphorBridgeDesc = `${bridge.sourceClass} <-> ${bridge.targetClass} (${bridge.sharedRelation})`;
    } else {
      const anchorDom = anchor.logicDomain ?? inferLogicDomain(anchor.word, anchor.semanticClass);
      const sameStem = validTriples.filter(
        (p) => (p.s.logicDomain ?? inferLogicDomain(p.s.word, p.s.semanticClass)) === anchorDom
      );
      const thematic =
        sameStem.length > 0
          ? sameStem
          : validTriples.filter(
              (p) => p.s.semanticClass === anchor.semanticClass || p.o.semanticClass === anchor.semanticClass
            );
      const picked = chooseWeighted(thematic.length > 0 ? thematic : validTriples, atmosphere, rng);
      subj = picked.s;
      verb = picked.v;
      obj = picked.o;
      adj1 = pickCompatibleAdjective(subj, adjs, atmosphere, rng, false);
      adj2 = pickCompatibleAdjective(obj, adjs, atmosphere, rng, false);
    }
  }

  const verbForm = verb.thirdPerson ?? (verb.word.endsWith('s') ? verb.word : `${verb.word}s`);
  const sPhrase = adj1 ? `${adj1.word} ${subj.word}` : subj.word;
  const oPhrase = adj2 ? `${adj2.word} ${obj.word}` : obj.word;
  const detS = chooseDeterminer(subj, sPhrase, Boolean(discoursePrefix), rng);
  const detO = chooseDeterminer(obj, oPhrase, false, rng);

  let text = '';
  let skeleton = '';
  const parseTokens: Array<{ text: string; pos: WordEntry['pos'] | 'det' }> = [];

  if (prep && loc && anchor.pos === 'preposition' && forceAnchor) {
    const locAdj = pickCompatibleAdjective(loc, adjs, atmosphere, rng, false);
    const locPhrase = locAdj ? `${locAdj.word} ${loc.word}` : loc.word;
    text = `${capitalize(prep.word)} the ${locPhrase}, ${detS} ${sPhrase} ${verbForm} ${detO} ${oPhrase}.`;
    skeleton = 'PREP(Anchor) + DET + NOUN_PLACE + , + DET + [ADJ] + NOUN + VERB_3S + DET + [ADJ] + NOUN';
    parseTokens.push(
      { text: capitalize(prep.word), pos: 'preposition' },
      { text: 'the', pos: 'det' },
      { text: loc.word, pos: 'noun' },
      { text: detS, pos: 'det' },
      ...(adj1 ? [{ text: adj1.word, pos: 'adjective' as const }] : []),
      { text: subj.word, pos: 'noun' },
      { text: verbForm, pos: 'verb' },
      { text: detO, pos: 'det' },
      ...(adj2 ? [{ text: adj2.word, pos: 'adjective' as const }] : []),
      { text: obj.word, pos: 'noun' }
    );
  } else if (adv && anchor.pos === 'adverb' && forceAnchor && isOpening) {
    text = `${capitalize(adv.word)}, ${detS} ${sPhrase} ${verbForm} ${detO} ${oPhrase}.`;
    skeleton = 'ADV(Anchor) + , + DET + [ADJ] + NOUN + VERB_3S + DET + [ADJ] + NOUN';
    parseTokens.push(
      { text: capitalize(adv.word), pos: 'adverb' },
      { text: detS, pos: 'det' },
      ...(adj1 ? [{ text: adj1.word, pos: 'adjective' as const }] : []),
      { text: subj.word, pos: 'noun' },
      { text: verbForm, pos: 'verb' },
      { text: detO, pos: 'det' },
      ...(adj2 ? [{ text: adj2.word, pos: 'adjective' as const }] : []),
      { text: obj.word, pos: 'noun' }
    );
  } else if (poeticMode) {
    const lineVariant = index % 4;
    if (lineVariant === 0) {
      text = `${capitalize(detS)} ${sPhrase} ${verbForm} ${detO} ${oPhrase},`;
      skeleton = 'POETIC_L1: DET + [ADJ] + NOUN + VERB_3S + DET + [ADJ] + NOUN';
    } else if (lineVariant === 1) {
      const p = prep ?? chooseWeighted(preps, atmosphere, rng);
      const l = loc ?? (places.length > 0 ? chooseWeighted(places, atmosphere, rng) : obj);
      const lAdj = pickCompatibleAdjective(l, adjs, atmosphere, rng, false);
      const lPhrase = lAdj ? `${lAdj.word} ${l.word}` : l.word;
      text = `${capitalize(p.word)} the ${lPhrase} where ${detS} ${subj.word} ${verbForm} ${detO} ${obj.word};`;
      skeleton = 'POETIC_L2: PREP + DET + [ADJ] + NOUN + REL + DET + NOUN + VERB_3S + DET + NOUN';
    } else if (lineVariant === 2) {
      const a = adv ?? chooseWeighted(advs.filter((x) => x.polarity >= 0), atmosphere, rng);
      text = `${capitalize(a.word)}, the ${subj.word} ${verbForm} ${detO} ${oPhrase},`;
      skeleton = 'POETIC_L3: ADV + DET + NOUN + VERB_3S + DET + [ADJ] + NOUN';
    } else {
      text = `And ${detS} ${sPhrase} preserves ${detO} ${obj.word}.`;
      skeleton = 'POETIC_L4: CONJ + DET + [ADJ] + NOUN + VERB_3S + DET + NOUN';
    }
    parseTokens.push(
      { text: detS, pos: 'det' },
      ...(adj1 ? [{ text: adj1.word, pos: 'adjective' as const }] : []),
      { text: subj.word, pos: 'noun' },
      { text: verbForm, pos: 'verb' },
      { text: detO, pos: 'det' },
      ...(adj2 ? [{ text: adj2.word, pos: 'adjective' as const }] : []),
      { text: obj.word, pos: 'noun' }
    );
  } else {
    const prefix = discoursePrefix ? `${discoursePrefix} ` : '';
    const leadDet = discoursePrefix ? detS : capitalize(detS);
    const advPart = adv ? `${adv.word} ` : '';
    text = `${prefix}${leadDet} ${sPhrase} ${advPart}${verbForm} ${detO} ${oPhrase}.`;
    skeleton = `${discoursePrefix ? 'DISCOURSE + ' : ''}DET + [ADJ] + NOUN + ${adv ? 'ADV + ' : ''}VERB_3S + DET + [ADJ] + NOUN`;
    parseTokens.push(
      { text: detS, pos: 'det' },
      ...(adj1 ? [{ text: adj1.word, pos: 'adjective' as const }] : []),
      { text: subj.word, pos: 'noun' },
      ...(adv ? [{ text: adv.word, pos: 'adverb' as const }] : []),
      { text: verbForm, pos: 'verb' },
      { text: detO, pos: 'det' },
      ...(adj2 ? [{ text: adj2.word, pos: 'adjective' as const }] : []),
      { text: obj.word, pos: 'noun' }
    );
  }

  const rulesApplied = [
    forceAnchor
      ? `Anchored Starting Word "${anchor.word}" in ${anchor.pos.toUpperCase()} Slot`
      : `Thematic Semantic Weaving (${anchor.semanticClass})`,
    `Strict Animacy & Verb Valency (${subj.animacy ?? subj.semanticClass} -> ${verbForm} -> ${obj.animacy ?? obj.semanticClass})`,
    ruleFamily === 'metaphor_bridge' && metaphorBridgeDesc
      ? `Cross-Domain Metaphor Bridge (${metaphorBridgeDesc})`
      : ruleFamily === 'sarcasm_polarity' && targetArrow
      ? `Target-Arrow Polar Inversion (Δ = ${targetArrow.divergence})`
      : 'Collocation, Anti-Redundancy & Article Agreement Verified',
  ];

  const containsAnchor =
    text.toLowerCase().includes(anchor.word.toLowerCase()) ||
    (anchor.thirdPerson ? text.toLowerCase().includes(anchor.thirdPerson.toLowerCase()) : false);

  const unitLogicDomain =
    anchor.logicDomain ??
    subj.logicDomain ??
    inferLogicDomain(subj.word, subj.semanticClass);
  const unitLogicLineage = formatLogicLineage(unitLogicDomain);

  return {
    id: unitId,
    index,
    label,
    text,
    containsAnchor,
    ruleFamily,
    coordinateAddress: formatCoordinate(coordinate),
    coordinate,
    targetArrow,
    trace: {
      skeleton,
      rulesApplied,
      semanticPath: `[${subj.word}:${subj.animacy ?? subj.semanticClass}] --(${verbForm})--> [${obj.word}:${obj.animacy ?? obj.semanticClass}]`,
      logicDomain: unitLogicDomain,
      logicLineage: unitLogicLineage,
      modality:
        ruleFamily === 'metaphor_bridge'
          ? 'metaphor'
          : ruleFamily === 'sarcasm_polarity'
          ? 'sarcasm'
          : 'fact',
      metaphorBridge: metaphorBridgeDesc,
      atmosphereContext: atmosphere,
      parseTree: buildEnglishParseTree(parseTokens),
    },
  };
}

export interface ComposeRequest {
  startingWord: string;
  posOverride?: PartOfSpeech;
  format: CompletionFormat;
  stanzaCount?: number; // 2..4 for poem
  pageCount?: number; // 2..10 for multi_page
  coordinate: BabelCoordinate;
  pool: WordEntry[];
  atmosphere: Atmosphere;
  activeRules: RuleFamily[];
}

export function generateWordCompletion(req: ComposeRequest): WordCompletionResult {
  const clampedCoord = clampCoordinate(req.coordinate);
  const startAddress = formatCoordinate(clampedCoord);
  const anchor = resolveStartingWord(req.startingWord, req.pool, req.posOverride);

  const workingPool = anchor.inPool ? req.pool : [anchor.entry, ...req.pool];
  const effectiveRules: RuleFamily[] =
    req.activeRules.length > 0 ? req.activeRules : ['literal_grammar'];

  const baseSeed =
    coordinateToSeed(clampedCoord) ^
    hashString32(anchor.entry.word) ^
    hashString32(req.format) ^
    hashString32(req.atmosphere) ^
    hashString32(effectiveRules.slice().sort().join(','));

  const rng = createRng(baseSeed);
  const pruningStats = countConstructiveEdges(workingPool, effectiveRules);
  const validTriples = precomputeValidTriples(workingPool);

  if (req.format === 'sentence') {
    const unit = buildAnchoredUnit({
      anchor: anchor.entry,
      forceAnchor: true,
      isOpening: true,
      pool: workingPool,
      validTriples,
      atmosphere: req.atmosphere,
      activeRules: effectiveRules,
      coordinate: clampedCoord,
      unitId: 'sent_1',
      index: 0,
      label: 'Sentence 01',
      rng,
    });

    return {
      anchor,
      format: req.format,
      startCoordinate: clampedCoord,
      startAddress,
      atmosphere: req.atmosphere,
      activeRules: effectiveRules,
      fullText: unit.text,
      units: [unit],
      pruningStats,
    };
  }

  if (req.format === 'poem') {
    const stanzaCount = Math.min(4, Math.max(2, req.stanzaCount ?? 3));
    const stanzas: ComposedUnit[][] = [];
    const allUnits: ComposedUnit[] = [];

    for (let s = 0; s < stanzaCount; s++) {
      const stanzaUnits: ComposedUnit[] = [];
      for (let l = 0; l < 4; l++) {
        const globalIdx = s * 4 + l;
        const isFirst = globalIdx === 0;
        const weaveAnchor = isFirst || (l === 2 && s > 0) || (s === stanzaCount - 1 && l === 3);
        const unit = buildAnchoredUnit({
          anchor: anchor.entry,
          forceAnchor: weaveAnchor,
          isOpening: isFirst,
          poeticMode: true,
          pool: workingPool,
          validTriples,
          atmosphere: req.atmosphere,
          activeRules: effectiveRules,
          coordinate: clampedCoord,
          unitId: `poem_s${s + 1}_l${l + 1}`,
          index: globalIdx,
          label: `Stanza ${s + 1} · Line ${l + 1}`,
          rng,
        });
        stanzaUnits.push(unit);
        allUnits.push(unit);
      }
      stanzas.push(stanzaUnits);
    }

    const fullText = stanzas
      .map((st) => st.map((u) => u.text).join('\n'))
      .join('\n\n');

    return {
      anchor,
      format: req.format,
      startCoordinate: clampedCoord,
      startAddress,
      atmosphere: req.atmosphere,
      activeRules: effectiveRules,
      fullText,
      stanzas,
      units: allUnits,
      pruningStats,
    };
  }

  if (req.format === 'paragraph') {
    const connectors = ['', 'In turn,', 'Meanwhile,', 'Within that order,', 'Consequently,', 'Thus,'];
    const units: ComposedUnit[] = [];

    for (let i = 0; i < 6; i++) {
      const isFirst = i === 0;
      const isClosing = i === 5;
      const weaveAnchor = isFirst || i === 3 || isClosing;
      const unit = buildAnchoredUnit({
        anchor: anchor.entry,
        forceAnchor: weaveAnchor,
        isOpening: isFirst,
        discoursePrefix: connectors[i],
        pool: workingPool,
        validTriples,
        atmosphere: req.atmosphere,
        activeRules: effectiveRules,
        coordinate: clampedCoord,
        unitId: `para_s${i + 1}`,
        index: i,
        label: `Sentence ${String(i + 1).padStart(2, '0')}`,
        rng,
      });
      units.push(unit);
    }

    return {
      anchor,
      format: req.format,
      startCoordinate: clampedCoord,
      startAddress,
      atmosphere: req.atmosphere,
      activeRules: effectiveRules,
      fullText: units.map((u) => u.text).join(' '),
      units,
      pruningStats,
    };
  }

  // multi_page
  const pageCount = Math.min(10, Math.max(2, req.pageCount ?? 3));
  const pages: ComposedPageBlock[] = [];
  const allUnits: ComposedUnit[] = [];

  for (let p = 0; p < pageCount; p++) {
    const pageCoord = stepCoordinate(clampedCoord, p);
    const pageAddr = formatCoordinate(pageCoord);
    const pageSeed =
      coordinateToSeed(pageCoord) ^
      hashString32(anchor.entry.word) ^
      hashString32(req.atmosphere) ^
      hashString32(effectiveRules.slice().sort().join(','));
    const pageRng = createRng(pageSeed);
    const pageUnits: ComposedUnit[] = [];

    for (let l = 0; l < 5; l++) {
      const isOpening = p === 0 && l === 0;
      const weaveAnchor = isOpening || l === 0 || l === 3;
      const unit = buildAnchoredUnit({
        anchor: anchor.entry,
        forceAnchor: weaveAnchor,
        isOpening,
        pool: workingPool,
        validTriples,
        atmosphere: req.atmosphere,
        activeRules: effectiveRules,
        coordinate: pageCoord,
        unitId: `mp_p${p + 1}_l${l + 1}`,
        index: p * 5 + l,
        label: `P${String(pageCoord.page).padStart(3, '0')} · Line ${String(l + 1).padStart(2, '0')}`,
        rng: pageRng,
      });
      pageUnits.push(unit);
      allUnits.push(unit);
    }

    pages.push({
      pageNumber: pageCoord.page,
      coordinate: pageCoord,
      addressString: pageAddr,
      seed: pageSeed,
      units: pageUnits,
    });
  }

  const fullText = pages
    .map(
      (pg) =>
        `=== ${pg.addressString} ===\n` +
        pg.units.map((u, idx) => `${String(idx + 1).padStart(2, '0')}. ${u.text}`).join('\n')
    )
    .join('\n\n');

  return {
    anchor,
    format: req.format,
    startCoordinate: clampedCoord,
    startAddress,
    atmosphere: req.atmosphere,
    activeRules: effectiveRules,
    fullText,
    pages,
    units: allUnits,
    pruningStats,
  };
}
