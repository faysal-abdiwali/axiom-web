import { useEffect, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { LOGIC_TREE, LOGIC_TREE_ORDER } from '../engine/logicTree';
import { ATMOSPHERE_BIASES } from '../engine/rules';
import { ParseTreeView } from './ParseTreeView';
import type {
  Atmosphere,
  BabelCoordinate,
  BabelPage,
  LogicDomainFocus,
  RuleFamily,
} from '../engine/types';

export const RULE_FAMILY_LABELS: Record<RuleFamily, string> = {
  literal_grammar: 'Literal Grammar',
  metaphor_bridge: 'Metaphor Bridge',
  sarcasm_polarity: 'Sarcasm Polarity',
  arabic_roots: 'Arabic Roots',
  math_python_ast: 'Math & Python AST',
};

interface ExplorerViewProps {
  page: BabelPage;
  coordinate: BabelCoordinate;
  atmosphere: Atmosphere;
  logicFocus: LogicDomainFocus;
  activeRules: RuleFamily[];
  onUpdateCoordinate: (next: BabelCoordinate) => void;
  onStepPage: (delta: number) => void;
  onChangeAtmosphere: (next: Atmosphere) => void;
  onChangeLogicFocus: (next: LogicDomainFocus) => void;
  onToggleRule: (rule: RuleFamily) => void;
  onParseCoordinateString: (addr: string) => boolean;
}

export function ExplorerView({
  page,
  coordinate,
  atmosphere,
  logicFocus,
  activeRules,
  onUpdateCoordinate,
  onStepPage,
  onChangeAtmosphere,
  onChangeLogicFocus,
  onToggleRule,
  onParseCoordinateString,
}: ExplorerViewProps) {
  const [showControls, setShowControls] = useState<boolean>(false);
  const [showProofs, setShowProofs] = useState<boolean>(false);
  const [selectedLineNumber, setSelectedLineNumber] = useState<number>(1);
  const [addressInput, setAddressInput] = useState<string>(page.addressString);
  const [addressError, setAddressError] = useState<string>('');

  useEffect(() => {
    setAddressInput(page.addressString);
    setAddressError('');
  }, [page.addressString]);

  const selectedEntry =
    page.entries.find((e) => e.lineNumber === selectedLineNumber) ?? page.entries[0];

  const handleJumpAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onParseCoordinateString(addressInput);
    if (!ok) {
      setAddressError('Expected format: HEX-042A / W2 / S3 / V12 / P008');
    } else {
      setAddressError('');
    }
  };

  const arabicEntries = page.entries.filter((e) => Boolean(e.arabicScript));

  return (
    <div className="mx-auto max-w-[700px] space-y-5">
      {/* Quiet Single-Line Library Shelf Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-[#9A958C] tabular-nums">
          {page.addressString}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStepPage(-1)}
            aria-label="Previous Page"
            className="inline-flex items-center gap-1 border border-[#262A32] bg-[#14171B] px-3 py-1.5 text-xs text-[#D6D1C7] hover:border-[#4A505E] hover:text-[#ECE8DF] transition-colors whitespace-nowrap"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => onStepPage(1)}
            aria-label="Next Page"
            className="inline-flex items-center gap-1 border border-[#262A32] bg-[#14171B] px-3 py-1.5 text-xs text-[#D6D1C7] hover:border-[#4A505E] hover:text-[#ECE8DF] transition-colors whitespace-nowrap"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            aria-expanded={showControls}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
              showControls
                ? 'border-[#C29B61]/70 bg-[#C29B61]/10 text-[#EFE6D5]'
                : 'border-[#262A32] bg-[#14171B] text-[#9A958C] hover:text-[#ECE8DF]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Coordinate & Rules
          </button>
        </div>
      </div>

      {/* Collapsible Shelf Coordinates & Rule Context */}
      {showControls && (
        <section
          aria-label="Coordinate jump and rule context"
          className="border border-[#262A32] bg-[#14171B] p-5 space-y-5"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <label htmlFor="coord-hex" className="block text-[11px] text-[#9A958C]">
                Hex
              </label>
              <input
                id="coord-hex"
                type="text"
                value={coordinate.hex}
                onChange={(e) => onUpdateCoordinate({ ...coordinate, hex: e.target.value })}
                className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] uppercase tabular-nums focus:border-[#C29B61] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="coord-wall" className="block text-[11px] text-[#9A958C]">
                Wall (1–4)
              </label>
              <input
                id="coord-wall"
                type="number"
                min={1}
                max={4}
                value={coordinate.wall}
                onChange={(e) => onUpdateCoordinate({ ...coordinate, wall: Number(e.target.value) })}
                className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="coord-shelf" className="block text-[11px] text-[#9A958C]">
                Shelf (1–5)
              </label>
              <input
                id="coord-shelf"
                type="number"
                min={1}
                max={5}
                value={coordinate.shelf}
                onChange={(e) => onUpdateCoordinate({ ...coordinate, shelf: Number(e.target.value) })}
                className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="coord-vol" className="block text-[11px] text-[#9A958C]">
                Volume (1–32)
              </label>
              <input
                id="coord-vol"
                type="number"
                min={1}
                max={32}
                value={coordinate.volume}
                onChange={(e) => onUpdateCoordinate({ ...coordinate, volume: Number(e.target.value) })}
                className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="coord-page" className="block text-[11px] text-[#9A958C]">
                Page (1–410)
              </label>
              <input
                id="coord-page"
                type="number"
                min={1}
                max={410}
                value={coordinate.page}
                onChange={(e) => onUpdateCoordinate({ ...coordinate, page: Number(e.target.value) })}
                className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
              />
            </div>
          </div>

          <form onSubmit={handleJumpAddress} className="flex flex-col gap-2 sm:flex-row sm:items-end border-t border-[#22262E] pt-4">
            <div className="flex-1">
              <label htmlFor="coord-direct" className="block text-[11px] text-[#9A958C]">
                Jump by Address
              </label>
              <input
                id="coord-direct"
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="HEX-042A / W2 / S3 / V12 / P008"
                className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="border border-[#2C313A] bg-[#191D23] px-4 py-1.5 text-xs font-medium text-[#ECE8DF] hover:border-[#C29B61] transition-colors whitespace-nowrap shrink-0"
            >
              Open Page
            </button>
          </form>
          {addressError && (
            <p className="text-xs text-[#E07A68]" role="alert">
              {addressError}
            </p>
          )}

          <div className="border-t border-[#22262E] pt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="logic-stem-select" className="text-xs text-[#9A958C]">
                  Logical Stem Focus
                </label>
                <select
                  id="logic-stem-select"
                  value={logicFocus}
                  onChange={(e) => onChangeLogicFocus(e.target.value as LogicDomainFocus)}
                  className="border border-[#2C313A] bg-[#0F1114] px-3 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  <option value="all">All Stems (Pure Logic → Language)</option>
                  {LOGIC_TREE_ORDER.map((stemId) => (
                    <option key={stemId} value={stemId}>
                      {LOGIC_TREE[stemId].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="atmosphere-select" className="text-xs text-[#9A958C]">
                  Atmosphere Context
                </label>
                <select
                  id="atmosphere-select"
                  value={atmosphere}
                  onChange={(e) => onChangeAtmosphere(e.target.value as Atmosphere)}
                  className="border border-[#2C313A] bg-[#0F1114] px-3 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {(Object.keys(ATMOSPHERE_BIASES) as Atmosphere[]).map((key) => (
                    <option key={key} value={key}>
                      {ATMOSPHERE_BIASES[key].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Active rule families">
              {(Object.keys(RULE_FAMILY_LABELS) as RuleFamily[]).map((rule) => {
                const active = activeRules.includes(rule);
                return (
                  <button
                    key={rule}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleRule(rule)}
                    className={`border px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#C29B61] bg-[#C29B61]/15 text-[#F4ECDC]'
                        : 'border-[#262A32] bg-[#0F1114] text-[#8E897F] hover:text-[#ECE8DF]'
                    }`}
                  >
                    {RULE_FAMILY_LABELS[rule]}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Centered Archival Book Folio */}
      <article
        aria-label="Library of Babel Folio Page"
        className="border border-[#262A32] bg-[#14171B] px-7 py-9 sm:px-12 sm:py-12"
      >
        <header className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between border-b border-[#22262E] pb-4 mb-8">
          <h1 className="font-serif text-lg font-medium text-[#ECE8DF]">
            Volume {String(page.coordinate.volume).padStart(2, '0')} · Page{' '}
            <span className="tabular-nums">{String(page.coordinate.page).padStart(3, '0')}</span>
          </h1>
          <span className="text-xs text-[#8C877E]">
            {logicFocus === 'all' ? 'All Stems' : LOGIC_TREE[logicFocus].shortLabel} · {ATMOSPHERE_BIASES[atmosphere].label}
          </span>
        </header>

        <div className="space-y-6 font-serif text-[18px] leading-[1.85] text-[#ECE8DF]">
          {page.paragraphs.map((paragraph, idx) => (
            <p key={idx} className="text-pretty">
              {paragraph}
            </p>
          ))}
        </div>

        {arabicEntries.length > 0 && (
          <div className="mt-8 border-t border-[#22262E] pt-5 space-y-2">
            {arabicEntries.map((ae) => (
              <p
                key={ae.id}
                dir="rtl"
                lang="ar"
                className="font-serif text-xl leading-relaxed text-[#D6D1C7]"
              >
                {ae.arabicScript}
              </p>
            ))}
          </div>
        )}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#22262E] pt-5 text-xs text-[#8C877E]">
          <button
            type="button"
            onClick={() => onStepPage(-1)}
            className="hover:text-[#ECE8DF] transition-colors"
          >
            ← Previous Page
          </button>
          <span className="font-mono tabular-nums text-[#78746C]">
            {page.pruningStats.pruningRatioPercent}% invalid edges pruned
          </span>
          <button
            type="button"
            onClick={() => onStepPage(1)}
            className="hover:text-[#ECE8DF] transition-colors"
          >
            Next Page →
          </button>
        </footer>
      </article>

      {/* Collapsible Rule Proofs & Parse Tree Drawer */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowProofs((v) => !v)}
          aria-expanded={showProofs}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C877E] hover:text-[#ECE8DF] transition-colors"
        >
          {showProofs ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showProofs
            ? 'Hide Rule Proofs & Pruning Ledger'
            : `Inspect Rule Proofs & Pruning Ledger (${page.entries.length} entries)`}
        </button>

        {showProofs && (
          <section
            aria-label="Rule proofs and pruning ledger"
            className="mt-4 border border-[#262A32] bg-[#14171B] p-6 space-y-6"
          >
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-b border-[#22262E] pb-5">
              <div>
                <dt className="text-[11px] text-[#9A958C]">Raw Cartesian Space</dt>
                <dd className="mt-0.5 font-mono text-base text-[#ECE8DF] tabular-nums">
                  {page.pruningStats.totalCartesianSpace.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#9A958C]">Valid Grammar Paths</dt>
                <dd className="mt-0.5 font-mono text-base text-[#ECE8DF] tabular-nums">
                  {page.pruningStats.validConstructivePaths.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#9A958C]">Edges Pruned</dt>
                <dd className="mt-0.5 font-mono text-base text-[#C29B61] tabular-nums">
                  {page.pruningStats.prunedEdges.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#9A958C]">Pruning Ratio</dt>
                <dd className="mt-0.5 font-mono text-base text-[#6BA37A] tabular-nums">
                  {page.pruningStats.pruningRatioPercent}%
                </dd>
              </div>
            </dl>

            <div className="grid gap-6 md:grid-cols-12">
              <div className="md:col-span-6 divide-y divide-[#22262E] border border-[#22262E]">
                {page.entries.map((entry) => {
                  const isSelected = selectedEntry?.id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedLineNumber(entry.lineNumber)}
                      aria-pressed={isSelected}
                      className={`w-full text-left px-3.5 py-2.5 text-xs transition-colors ${
                        isSelected ? 'bg-[#1B1F26] text-[#ECE8DF]' : 'text-[#9A958C] hover:bg-[#171A20]'
                      }`}
                    >
                      <span className="font-mono text-[#C29B61] mr-2 tabular-nums">
                        {String(entry.lineNumber).padStart(2, '0')}
                      </span>
                      <span className="font-serif text-sm text-[#ECE8DF]">{entry.text}</span>
                    </button>
                  );
                })}
              </div>

              {selectedEntry && (
                <div className="md:col-span-6 space-y-4 text-xs">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                      {RULE_FAMILY_LABELS[selectedEntry.ruleFamily]} · Skeleton
                    </p>
                    <p className="mt-1 font-mono text-[#D6D1C7]">
                      {selectedEntry.trace.skeleton}
                    </p>
                  </div>
                  {selectedEntry.trace.logicLineage && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                        Logical Stem Lineage & Modality
                      </p>
                      <p className="mt-1 font-mono text-[#C29B61]">
                        {selectedEntry.trace.logicLineage}
                        {selectedEntry.modality || selectedEntry.trace.modality
                          ? ` · [${(selectedEntry.modality ?? selectedEntry.trace.modality)!.toUpperCase()}]`
                          : ''}
                      </p>
                    </div>
                  )}
                  {selectedEntry.trace.inheritanceTrace && selectedEntry.trace.inheritanceTrace.length > 0 && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                        Inheritance & Capability Trace
                      </p>
                      <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-[#D6D1C7]">
                        {selectedEntry.trace.inheritanceTrace.map((it, idx) => (
                          <li key={idx}>{it}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                      Semantic Path
                    </p>
                    <p className="mt-1 font-mono text-[#7AA2C7] break-words">
                      {selectedEntry.trace.semanticPath}
                    </p>
                  </div>
                  {selectedEntry.trace.subjectBranch && selectedEntry.trace.objectBranch && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                        Word Sub-Tree Contract
                      </p>
                      <p className="mt-1 font-mono text-[#D6D1C7] break-words">
                        {selectedEntry.trace.subjectBranch}
                        <span className="text-[#C29B61] mx-1.5">
                          →{selectedEntry.trace.verbPreposition ? ` (${selectedEntry.trace.verbPreposition})` : ''}
                        </span>
                        {selectedEntry.trace.objectBranch}
                      </p>
                    </div>
                  )}
                  {selectedEntry.trace.eventHook && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                        Layer 3 Event Hook
                      </p>
                      <p className="mt-1 font-mono text-[#6BA37A]">
                        [{selectedEntry.trace.eventHook}]
                        {selectedEntry.trace.hookTargetDomain
                          ? ` → ${LOGIC_TREE[selectedEntry.trace.hookTargetDomain].shortLabel}`
                          : ''}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-1">
                      Rules Enforced
                    </p>
                    <ul className="space-y-1 text-[#D6D1C7]">
                      {selectedEntry.trace.rulesApplied.map((r, i) => (
                        <li key={i}>
                          <span className="font-mono text-[#C29B61] mr-1.5">{i + 1}.</span>
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {selectedEntry.targetArrow && (
                    <div className="border border-[#262A32] bg-[#0F1114] p-3">
                      <p className="text-[#C29B61] font-medium">{selectedEntry.targetArrow.verdict}</p>
                      <p className="mt-1 font-mono text-[#9A958C] tabular-nums">
                        Δ = {selectedEntry.targetArrow.divergence}
                      </p>
                    </div>
                  )}
                  {selectedEntry.astResult && (
                    <div className="border border-[#262A32] bg-[#0F1114] p-3 font-mono">
                      <p className="text-[#6BA37A]">{selectedEntry.astResult.result}</p>
                    </div>
                  )}
                  <div className="border-t border-[#22262E] pt-3">
                    <ParseTreeView node={selectedEntry.trace.parseTree} />
                  </div>
                </div>
              )}
            </div>

            {page.factLedger && (
              <div className="border-t border-[#22262E] pt-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                    Layer 4 · Page Fact Ledger (Structured Memory)
                  </p>
                  <p className="font-mono text-[11px] tabular-nums">
                    <span className="text-[#D6D1C7]">{page.factLedger.facts.length} facts</span>
                    <span className="text-[#595651] mx-1.5">·</span>
                    <span className="text-[#6BA37A]">{page.factLedger.derivedCount} derived/AST</span>
                    <span className="text-[#595651] mx-1.5">·</span>
                    <span className="text-[#7AA2C7]">{page.factLedger.crossBranchCount} cross-branch</span>
                    <span className="text-[#595651] mx-1.5">·</span>
                    <span className={page.factLedger.conflicts.length === 0 ? 'text-[#6BA37A]' : 'text-[#D67C6C]'}>
                      {page.factLedger.conflicts.length} conflicts
                    </span>
                  </p>
                </div>

                {page.factLedger.conflicts.length > 0 && (
                  <ul className="border border-[#5A2D28] bg-[#211413] px-3.5 py-2.5 text-xs text-[#E8A59C] space-y-1">
                    {page.factLedger.conflicts.map((c, idx) => (
                      <li key={idx} className="font-mono text-[11px]">
                        [{c.kind}] {c.message}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="overflow-x-auto border border-[#22262E]">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead className="bg-[#0F1114] text-[#8C877E] border-b border-[#22262E]">
                      <tr>
                        <th className="py-2 px-3 font-medium">ID</th>
                        <th className="py-2 px-3 font-medium">Subject</th>
                        <th className="py-2 px-3 font-medium">Relation</th>
                        <th className="py-2 px-3 font-medium">Object / Target</th>
                        <th className="py-2 px-3 font-medium">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1D2128] text-[#D6D1C7]">
                      {page.factLedger.facts.map((f) => (
                        <tr key={f.id}>
                          <td className="py-1.5 px-3 text-[#C29B61] tabular-nums">{f.id.replace('fact_', 'F')}</td>
                          <td className="py-1.5 px-3">{f.subject}</td>
                          <td className="py-1.5 px-3 text-[#7AA2C7]">{f.predicate}</td>
                          <td className="py-1.5 px-3">{f.object ?? String(f.value ?? '—')}</td>
                          <td className="py-1.5 px-3 text-[#9A958C]">{f.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
