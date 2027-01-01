import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  CONCEPT_ONTOLOGY,
  evaluateFrameAssertion,
  formatLogicLineage,
  getLogicLineage,
  inferLogicDomain,
  LOGIC_TREE,
  LOGIC_TREE_ORDER,
  MODALITY_STAMPS,
  resolveConceptCapabilities,
  SEMANTIC_FRAMES,
} from '../engine/logicTree';
import {
  getSubTreeContractsForStem,
  groupWordsBySubTree,
  isPilotStem,
} from '../engine/wordTree';
import { UnknownEntityLab } from './UnknownEntityLab';
import type {
  LogicDomain,
  LogicDomainFocus,
  ModalityStamp,
  WordEntry,
} from '../engine/types';

interface LogicTreeViewProps {
  pool: WordEntry[];
  logicFocus: LogicDomainFocus;
  onBrowseStem: (stem: LogicDomain) => void;
}

const INSPECTABLE_CONCEPTS = ['penguin', 'bird', 'bat', 'fish', 'glass', 'zero'] as const;

const STATUS_STYLE: Record<string, string> = {
  law: 'text-[#C29B61] border-[#C29B61]/40',
  settled: 'text-[#6BA37A] border-[#6BA37A]/40',
  contested: 'text-[#E0A96D] border-[#E0A96D]/40',
  open: 'text-[#7AA2C7] border-[#7AA2C7]/40',
  contextual: 'text-[#B598C7] border-[#B598C7]/40',
};

export function LogicTreeView({
  pool,
  logicFocus,
  onBrowseStem,
}: LogicTreeViewProps) {
  const [selectedStem, setSelectedStem] = useState<LogicDomain>(
    logicFocus === 'all' ? 'logic' : logicFocus
  );

  // Interactive Semantic Frame & Defeasible Inheritance Tester
  const [selectedConceptId, setSelectedConceptId] = useState<string>('penguin');
  const [selectedFrameId, setSelectedFrameId] = useState<string>('fly');
  const [selectedModality, setSelectedModality] = useState<ModalityStamp>('fact');

  const activeLineage = useMemo(
    () => new Set(getLogicLineage(selectedStem)),
    [selectedStem]
  );

  const wordsByStem = useMemo(() => {
    const map: Record<LogicDomain, WordEntry[]> = {
      logic: [],
      mathematics: [],
      physics: [],
      chemistry: [],
      biology: [],
      mind: [],
      society: [],
      artifact: [],
      language: [],
    };
    for (const w of pool) {
      const dom = w.logicDomain ?? inferLogicDomain(w.word, w.semanticClass);
      map[dom].push(w);
    }
    return map;
  }, [pool]);

  const node = LOGIC_TREE[selectedStem];
  const stemWords = wordsByStem[selectedStem];
  const nouns = stemWords.filter((w) => w.pos === 'noun');
  const verbs = stemWords.filter((w) => w.pos === 'verb');
  const modifiers = stemWords.filter((w) => w.pos === 'adjective' || w.pos === 'adverb');
  const activePilotStem = isPilotStem(selectedStem) ? selectedStem : null;
  const subTreeGroups = useMemo(
    () => (activePilotStem ? groupWordsBySubTree(activePilotStem, stemWords) : []),
    [activePilotStem, stemWords]
  );
  const subTreeContracts = useMemo(
    () => (activePilotStem ? getSubTreeContractsForStem(activePilotStem) : null),
    [activePilotStem]
  );

  const conceptProfile = useMemo(
    () => resolveConceptCapabilities(selectedConceptId),
    [selectedConceptId]
  );
  const frameEval = useMemo(
    () => evaluateFrameAssertion(selectedFrameId, selectedConceptId, selectedModality),
    [selectedFrameId, selectedConceptId, selectedModality]
  );

  const handleSelectStem = (stemId: LogicDomain) => {
    setSelectedStem(stemId);
    if (stemId === 'biology') {
      setSelectedConceptId('penguin');
      setSelectedFrameId('fly');
    } else if (stemId === 'chemistry') {
      setSelectedConceptId('glass');
      setSelectedFrameId('break');
    } else if (stemId === 'mathematics') {
      setSelectedConceptId('zero');
      setSelectedFrameId('divide');
    }
  };

  return (
    <div className="mx-auto max-w-[1040px] space-y-8 overflow-x-hidden">
      <div className="border-b border-[#23272F] pb-5">
        <h1 className="font-serif text-2xl font-medium text-[#ECE8DF]">
          Compact Logic Stem & Capability Architecture
        </h1>
        <p className="mt-1.5 text-sm text-[#9A958C] max-w-3xl">
          Grounded strictly in Pure Logic (<span className="font-mono text-[#C29B61]">a = a</span>,{' '}
          <span className="font-mono text-[#C29B61]">¬(p ∧ ¬p)</span>). Taxonomic inheritance (<span className="font-mono text-[#D6D1C7]">is_a</span>), anatomical composition (<span className="font-mono text-[#D6D1C7]">part_of</span>), prerequisite dependencies (<span className="font-mono text-[#D6D1C7]">depends_on</span>), defeasible overrides, and modality stamps stay strictly separated.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left 5 Cols: 9 Compact Stems + Modality Stamps Legend */}
        <div className="lg:col-span-5 space-y-6">
          <section
            aria-label="Compact logic stem hierarchy"
            className="border border-[#262A32] bg-[#14171B] p-6 space-y-2"
          >
            <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-4">
              Compact Core Stems (9 Roots → Output)
            </p>

            <div className="space-y-1.5">
              {LOGIC_TREE_ORDER.map((stemId) => {
                const item = LOGIC_TREE[stemId];
                const isSelected = selectedStem === stemId;
                const inLineage = activeLineage.has(stemId);
                const wordCount = wordsByStem[stemId].length;
                const indentPx = Math.min(item.depth * 10, 48);

                return (
                  <div
                    key={stemId}
                    style={{ paddingLeft: `${indentPx}px` }}
                    className="relative"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectStem(stemId)}
                      aria-pressed={isSelected}
                      className={`w-full text-left border px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[#C29B61] bg-[#C29B61]/15 text-[#ECE8DF]'
                          : inLineage
                          ? 'border-[#C29B61]/40 bg-[#191D23] text-[#ECE8DF]'
                          : 'border-[#262A32] bg-[#0F1114] text-[#9A958C] hover:border-[#3D4350] hover:text-[#ECE8DF]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block font-serif text-sm font-medium truncate">
                          {item.label}
                        </span>
                        <p className="mt-0.5 font-mono text-[10px] text-[#78746C] truncate">
                          {stemId === 'logic'
                            ? 'ROOT · Laws only, no facts'
                            : `depends_on: ${item.dependsOn.map((d) => LOGIC_TREE[d].shortLabel).join(' & ')}`}
                        </p>
                      </div>

                      <span className="font-mono text-xs tabular-nums text-[#8C877E] shrink-0">
                        {wordCount}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Modality Stamps Card (Stamps, not tree places) */}
          <section
            aria-label="Modality stamps specification"
            className="border border-[#262A32] bg-[#14171B] p-6 space-y-3"
          >
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                Modality · Stamps, Not Tree Places
              </p>
              <p className="mt-1 text-xs text-[#8C877E]">
                Every generated claim carries a modality stamp instead of creating a duplicate tree branch.
              </p>
            </div>
            <div className="divide-y divide-[#20242B] text-xs">
              {MODALITY_STAMPS.map((m) => (
                <div key={m.id} className="py-2 flex items-baseline gap-3">
                  <span className="font-mono text-[10px] text-[#C29B61] w-20 shrink-0">
                    [{m.shortTag}]
                  </span>
                  <span className="text-[#D6D1C7] leading-relaxed">{m.description}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 7 Cols: Selected Stem Spec, Branch Structure, Defeasible Gate & Lexicon */}
        <section
          aria-label="Selected stem specification"
          className="lg:col-span-7 min-w-0 overflow-hidden border border-[#262A32] bg-[#14171B] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#22262E] pb-5">
            <div>
              <p className="font-mono text-[11px] text-[#C29B61]">
                {formatLogicLineage(selectedStem)}
              </p>
              <h2 className="mt-1 font-serif text-xl font-medium text-[#ECE8DF]">
                {node.label}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onBrowseStem(selectedStem)}
              className="inline-flex items-center gap-2 bg-[#C29B61] px-4 py-2 text-xs font-semibold text-[#111316] hover:bg-[#D1AC74] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Browse {node.shortLabel} Shelf
            </button>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                Grounding Principle
              </p>
              <p className="mt-1 text-[#ECE8DF] leading-relaxed">
                {node.groundingPrinciple}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 border-t border-[#22262E] pt-4 text-xs">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                  Categorized Scope
                </p>
                <p className="mt-1 text-[#D6D1C7] leading-relaxed">{node.scopeSummary}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                  Downstream Constraint
                </p>
                <p className="mt-1 text-[#D6D1C7] leading-relaxed">{node.cannotBeAlteredBy}</p>
              </div>
            </div>

            {node.children.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-[#22262E] pt-4 text-xs">
                <span className="text-[#9A958C]">Stems out to:</span>
                {node.children.map((childId) => (
                  <button
                    key={childId}
                    type="button"
                    onClick={() => handleSelectStem(childId)}
                    className="inline-flex items-center gap-1 border border-[#2C313A] bg-[#0F1114] px-2.5 py-1 text-xs text-[#ECE8DF] hover:border-[#C29B61] transition-colors"
                  >
                    <ArrowRight className="h-3 w-3 text-[#C29B61]" aria-hidden="true" />
                    {LOGIC_TREE[childId].label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Branch Architecture & Contested Fork Preservation */}
          <div className="border-t border-[#22262E] pt-5 space-y-3">
            <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
              Sub-Branches & Epistemic Status
            </p>
            <div className="space-y-2.5 text-xs">
              {node.branches.map((br) => (
                <div key={br.id} className="border border-[#262A32] bg-[#0F1114] p-3.5 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono font-medium text-[#ECE8DF]">{br.label}</span>
                      {br.formula && (
                        <span className="font-mono text-[#C29B61]">{br.formula}</span>
                      )}
                      {br.dependsOn && (
                        <span className="font-mono text-[11px] text-[#7AA2C7]">
                          [depends_on: {br.dependsOn.join(' & ')}]
                        </span>
                      )}
                    </div>
                    {br.status && (
                      <span
                        className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                          STATUS_STYLE[br.status] ?? 'text-[#9A958C] border-[#2C313A]'
                        }`}
                      >
                        {br.status}
                      </span>
                    )}
                  </div>
                  <p className="text-[#9A958C] leading-relaxed">{br.note}</p>

                  {br.children && (
                    <div className="border-l border-[#2C313A] pl-3 mt-2 space-y-1.5">
                      {br.children.map((ch) => (
                        <div key={ch.id} className="flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <span className="font-mono text-[#D6D1C7]">{ch.label}</span>
                            {ch.formula && (
                              <span className="ml-2 font-mono text-[#C29B61]">{ch.formula}</span>
                            )}
                            <p className="text-[11px] text-[#78746C]">{ch.note}</p>
                          </div>
                          {ch.status && (
                            <span className="font-mono text-[10px] text-[#9A958C]">
                              [{ch.status}]
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {br.contestedBranches && (
                    <div className="border-t border-[#22262E] pt-2.5 space-y-2">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#E0A96D]">
                        {br.label.replace(/\s*\[.*\]$/, '')} · Preserved Contested Branches
                      </p>
                      {br.contestedBranches.map((cb) => (
                        <div key={cb.id} className="border border-[#22262E] bg-[#14171B] p-2.5 space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-mono text-[#ECE8DF]">{cb.label}</span>
                            <span className="font-mono text-[10px] text-[#E0A96D]">[{cb.status}]</span>
                          </div>
                          <p className="text-[#9A958C]">{cb.claim}</p>
                          {cb.objection && (
                            <p className="text-[11px] text-[#D6D1C7]">
                              <span className="font-mono text-[#E07A68]">objection:</span> {cb.objection}
                            </p>
                          )}
                          {cb.reply && (
                            <p className="text-[11px] text-[#D6D1C7]">
                              <span className="font-mono text-[#7AA2C7]">reply:</span> {cb.reply}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Semantic Frame & Defeasible Inheritance Gate */}
          <div className="border-t border-[#22262E] pt-5 space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                Semantic Frame & Defeasible Inheritance Gate
              </p>
              <p className="mt-1 text-xs text-[#8C877E]">
                Test how taxonomic inheritance (<span className="font-mono">is_a</span>), anatomical parts (<span className="font-mono">part_of</span>), depth-0 overrides, and modality stamps govern what the engine emits.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div>
                <label htmlFor="gate-concept" className="block text-[11px] text-[#9A958C]">
                  Concept Node
                </label>
                <select
                  id="gate-concept"
                  value={selectedConceptId}
                  onChange={(e) => setSelectedConceptId(e.target.value)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {INSPECTABLE_CONCEPTS.map((cid) => (
                    <option key={cid} value={cid}>
                      {CONCEPT_ONTOLOGY[cid].label} ({CONCEPT_ONTOLOGY[cid].stem})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="gate-frame" className="block text-[11px] text-[#9A958C]">
                  Semantic Frame
                </label>
                <select
                  id="gate-frame"
                  value={selectedFrameId}
                  onChange={(e) => setSelectedFrameId(e.target.value)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {SEMANTIC_FRAMES.map((fr) => (
                    <option key={fr.id} value={fr.id}>
                      {fr.id} ({fr.requiredCapability ?? 'guarded'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="gate-modality" className="block text-[11px] text-[#9A958C]">
                  Modality Stamp
                </label>
                <select
                  id="gate-modality"
                  value={selectedModality}
                  onChange={(e) => setSelectedModality(e.target.value as ModalityStamp)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  <option value="fact">fact (literal)</option>
                  <option value="metaphor">metaphor (bridged)</option>
                  <option value="fiction">fiction (world-frame)</option>
                  <option value="contested">contested</option>
                </select>
              </div>
            </div>

            <div className="border border-[#262A32] bg-[#0F1114] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#22262E] pb-2.5">
                <div className="flex items-center gap-2">
                  {frameEval.allowed ? (
                    <CheckCircle2 className="h-4 w-4 text-[#6BA37A]" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-[#E07A68]" aria-hidden="true" />
                  )}
                  <span
                    className={`font-mono font-semibold ${
                      frameEval.allowed ? 'text-[#6BA37A]' : 'text-[#E07A68]'
                    }`}
                  >
                    {frameEval.verdict}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#9A958C]">
                  {frameEval.frameId}({frameEval.conceptId})
                </span>
              </div>

              <p className="text-[#ECE8DF] leading-relaxed">{frameEval.reason}</p>

              {conceptProfile && (
                <div className="grid gap-3 sm:grid-cols-2 border-t border-[#22262E] pt-2.5">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A958C] mb-1">
                      Inheritance & Override Proof
                    </p>
                    <ul className="space-y-1 font-mono text-[11px] text-[#D6D1C7]">
                      {frameEval.inheritanceTrace.map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A958C] mb-1">
                      Resolved Facets (en / ar / py)
                    </p>
                    <p className="font-mono text-[11px] text-[#7AA2C7] break-words">
                      en: {frameEval.rendered.en}
                    </p>
                    <p dir="rtl" lang="ar" className="font-serif text-sm text-[#D6D1C7] mt-0.5">
                      {frameEval.rendered.ar}
                    </p>
                    <p className="font-mono text-[11px] text-[#C29B61] mt-0.5 break-all">
                      py: {frameEval.rendered.py}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stem Lexicon Categorization */}
          <div className="border-t border-[#22262E] pt-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                Words Categorized Under {node.shortLabel}
              </p>
              <span className="font-mono text-xs text-[#8C877E] tabular-nums">
                {stemWords.length} total
              </span>
            </div>

            {activePilotStem && subTreeGroups.length > 0 ? (
              <div className="space-y-5">
                <p className="text-xs text-[#9A958C]">
                  Words under <span className="text-[#ECE8DF]">{node.label}</span> are organized by scale and kind so verbs and modifiers only connect compatible branches.
                </p>

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  {subTreeGroups.map(({ meta, words }) => (
                    <div
                      key={meta.path}
                      className="border border-[#262A32] bg-[#0F1114] p-3.5 space-y-2 min-w-0 overflow-hidden"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-serif text-xs font-medium text-[#ECE8DF] truncate">
                            {meta.label}
                          </span>
                          <span className="font-mono text-[10px] text-[#78746C] shrink-0">
                            {meta.scale}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-[#C29B61] break-words">
                          {meta.path}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#8C877E] leading-relaxed">{meta.summary}</p>
                      <ul className="flex flex-wrap gap-x-3 gap-y-1 pt-1 border-t border-[#1E2229] text-[#ECE8DF]">
                        {words.map((w) => (
                          <li key={w.id} className="inline-flex items-baseline gap-1">
                            <span>{w.word}</span>
                            {w.conceptId && (
                              <span className="font-mono text-[10px] text-[#C29B61]">★</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {subTreeContracts && (
                  <div className="grid gap-4 sm:grid-cols-2 border-t border-[#22262E] pt-4 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-[#C29B61] border-b border-[#22262E] pb-1.5 mb-2">
                        Verb Frame Contracts ({subTreeContracts.verbContracts.length})
                      </p>
                      <ul className="space-y-1.5 text-[#D6D1C7]">
                        {subTreeContracts.verbContracts.map((vc) => (
                          <li key={vc.verb} className="leading-relaxed">
                            <span className="font-mono text-[#ECE8DF]">{vc.verb}</span>
                            <span className="block font-mono text-[11px] text-[#8C877E] break-words">
                              {vc.summary}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="min-w-0">
                      <p className="font-medium text-[#C29B61] border-b border-[#22262E] pb-1.5 mb-2">
                        Modifier Branch Bindings ({subTreeContracts.modifierContracts.length})
                      </p>
                      <ul className="space-y-1.5 text-[#D6D1C7]">
                        {subTreeContracts.modifierContracts.map((mc) => (
                          <li key={mc.adjective} className="leading-relaxed">
                            <span className="font-mono text-[#ECE8DF]">{mc.adjective}</span>
                            <span className="block font-mono text-[11px] text-[#8C877E] break-words">
                              {mc.allowedBranches.join(', ')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-3 text-xs">
                <div>
                  <p className="font-medium text-[#C29B61] border-b border-[#22262E] pb-1.5 mb-2">
                    Nouns ({nouns.length})
                  </p>
                  <ul className="space-y-1 text-[#D6D1C7]">
                    {nouns.map((w) => (
                      <li key={w.id} className="flex items-baseline justify-between gap-2">
                        <span>{w.word}</span>
                        <span className="font-mono text-[10px] text-[#78746C]">
                          {w.conceptId ? `★ ${w.conceptId}` : w.animacy}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-medium text-[#C29B61] border-b border-[#22262E] pb-1.5 mb-2">
                    Verbs ({verbs.length})
                  </p>
                  <ul className="space-y-1 text-[#D6D1C7]">
                    {verbs.map((w) => (
                      <li key={w.id}>{w.word}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-medium text-[#C29B61] border-b border-[#22262E] pb-1.5 mb-2">
                    Modifiers ({modifiers.length})
                  </p>
                  <ul className="space-y-1 text-[#D6D1C7]">
                    {modifiers.map((w) => (
                      <li key={w.id}>{w.word}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      <UnknownEntityLab />
    </div>
  );
}
