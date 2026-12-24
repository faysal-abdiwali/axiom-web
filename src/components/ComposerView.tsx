import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Compass, Copy, Plus, SlidersHorizontal, Sparkles } from 'lucide-react';
import { ATMOSPHERE_BIASES } from '../engine/rules';
import { generateWordCompletion } from '../engine/wordComposer';
import { RULE_FAMILY_LABELS } from './ExplorerView';
import { ParseTreeView } from './ParseTreeView';
import type {
  Atmosphere,
  BabelCoordinate,
  CompletionFormat,
  PartOfSpeech,
  RuleFamily,
  WordEntry,
} from '../engine/types';

interface ComposerViewProps {
  pool: WordEntry[];
  coordinate: BabelCoordinate;
  atmosphere: Atmosphere;
  activeRules: RuleFamily[];
  onChangeAtmosphere: (next: Atmosphere) => void;
  onToggleRule: (rule: RuleFamily) => void;
  onStepCoordinate: (delta: number) => void;
  onOpenInExplorer: (coord: BabelCoordinate) => void;
  onSaveWordToPool: (entry: WordEntry) => void;
}

const FORMAT_OPTIONS: Array<{ id: CompletionFormat; label: string }> = [
  { id: 'sentence', label: 'Sentence' },
  { id: 'paragraph', label: 'Paragraph' },
  { id: 'poem', label: 'Poem' },
  { id: 'multi_page', label: 'Multiple Pages' },
];

const COMPOSER_RULES: RuleFamily[] = [
  'literal_grammar',
  'metaphor_bridge',
  'sarcasm_polarity',
];

export function ComposerView({
  pool,
  coordinate,
  atmosphere,
  activeRules,
  onChangeAtmosphere,
  onToggleRule,
  onStepCoordinate,
  onOpenInExplorer,
  onSaveWordToPool,
}: ComposerViewProps) {
  const [startingWord, setStartingWord] = useState<string>('lantern');
  const [posOverride, setPosOverride] = useState<PartOfSpeech | 'auto'>('auto');
  const [format, setFormat] = useState<CompletionFormat>('paragraph');
  const [stanzaCount, setStanzaCount] = useState<number>(3);
  const [pageCount, setPageCount] = useState<number>(3);
  const [showOptions, setShowOptions] = useState<boolean>(false);
  const [showProofs, setShowProofs] = useState<boolean>(false);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string>('');

  const selectablePoolWords = useMemo(
    () => pool.filter((w) => w.pos !== 'code_token' && w.pos !== 'math_token'),
    [pool]
  );

  const completion = useMemo(
    () =>
      generateWordCompletion({
        startingWord,
        posOverride: posOverride === 'auto' ? undefined : posOverride,
        format,
        stanzaCount,
        pageCount,
        coordinate,
        pool,
        atmosphere,
        activeRules,
      }),
    [startingWord, posOverride, format, stanzaCount, pageCount, coordinate, pool, atmosphere, activeRules]
  );

  const selectedUnit =
    completion.units.find((u) => u.id === selectedUnitId) ?? completion.units[0];

  const handleCopyFullText = async () => {
    await navigator.clipboard.writeText(completion.fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveCustomAnchor = () => {
    if (completion.anchor.inPool) return;
    onSaveWordToPool(completion.anchor.entry);
    setSavedNotice(`Saved "${completion.anchor.entry.word}" to pool.`);
    setTimeout(() => setSavedNotice(''), 2500);
  };

  return (
    <div className="mx-auto max-w-[720px] space-y-5">
      {/* Compact Single-Row Writing Bar */}
      <section aria-label="Word completion controls" className="border border-[#262A32] bg-[#14171B] p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-12 items-end">
          <div className="sm:col-span-5">
            <label htmlFor="composer-start-word" className="block text-[11px] font-medium text-[#9A958C]">
              Starting Word
            </label>
            <input
              id="composer-start-word"
              list="composer-pool-list"
              type="text"
              value={startingWord}
              onChange={(e) => {
                setStartingWord(e.target.value);
                setSelectedUnitId('');
              }}
              placeholder="e.g. lantern, scholar, compiler..."
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-sm text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
            />
            <datalist id="composer-pool-list">
              {selectablePoolWords.map((w) => (
                <option key={w.id} value={w.word}>
                  {w.word} ({w.pos})
                </option>
              ))}
            </datalist>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="composer-format" className="block text-[11px] font-medium text-[#9A958C]">
              Form
            </label>
            <select
              id="composer-format"
              value={format}
              onChange={(e) => {
                setFormat(e.target.value as CompletionFormat);
                setSelectedUnitId('');
              }}
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-sm text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
            >
              {FORMAT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStepCoordinate(1)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#C29B61] px-3.5 py-2 text-xs font-semibold text-[#111316] hover:bg-[#D1AC74] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Next
            </button>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
              aria-label="Composer options"
              className={`border p-2 transition-colors ${
                showOptions
                  ? 'border-[#C29B61]/70 bg-[#C29B61]/10 text-[#EFE6D5]'
                  : 'border-[#2C313A] bg-[#0F1114] text-[#9A958C] hover:text-[#ECE8DF]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Quiet inline anchor summary + optional save */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C877E]">
          <span>
            Anchored on <span className="font-mono text-[#ECE8DF]">{completion.anchor.entry.word}</span>
            <span className="mx-1.5 text-[#454A54]" aria-hidden="true">·</span>
            {completion.anchor.entry.pos}
            <span className="mx-1.5 text-[#454A54]" aria-hidden="true">·</span>
            {completion.anchor.inPool ? 'Lexicon word' : 'Custom word'}
          </span>

          {!completion.anchor.inPool && (
            <button
              type="button"
              onClick={handleSaveCustomAnchor}
              className="inline-flex items-center gap-1 text-xs text-[#C29B61] hover:underline"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Save word to Lexicon
            </button>
          )}
          {savedNotice && (
            <span className="text-xs text-[#6BA37A]" role="status">
              {savedNotice}
            </span>
          )}
        </div>

        {/* Collapsible Secondary Options */}
        {showOptions && (
          <div className="border-t border-[#22262E] pt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="composer-pool-select" className="block text-[11px] text-[#9A958C]">
                  Pick from Lexicon
                </label>
                <select
                  id="composer-pool-select"
                  value={completion.anchor.inPool ? completion.anchor.entry.word : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      setStartingWord(e.target.value);
                      setPosOverride('auto');
                      setSelectedUnitId('');
                    }
                  }}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  <option value="">Choose a pool word...</option>
                  {selectablePoolWords.map((w) => (
                    <option key={w.id} value={w.word}>
                      {w.word} ({w.pos})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="composer-pos" className="block text-[11px] text-[#9A958C]">
                  Grammar Role
                </label>
                <select
                  id="composer-pos"
                  value={posOverride}
                  onChange={(e) => setPosOverride(e.target.value as PartOfSpeech | 'auto')}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  <option value="auto">Auto / Pool POS</option>
                  <option value="noun">Noun</option>
                  <option value="verb">Verb</option>
                  <option value="adjective">Adjective</option>
                  <option value="adverb">Adverb</option>
                  <option value="preposition">Preposition</option>
                </select>
              </div>

              <div>
                <label htmlFor="composer-atmosphere" className="block text-[11px] text-[#9A958C]">
                  Atmosphere
                </label>
                <select
                  id="composer-atmosphere"
                  value={atmosphere}
                  onChange={(e) => onChangeAtmosphere(e.target.value as Atmosphere)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {(Object.keys(ATMOSPHERE_BIASES) as Atmosphere[]).map((k) => (
                    <option key={k} value={k}>
                      {ATMOSPHERE_BIASES[k].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Composer rule families">
                {COMPOSER_RULES.map((rule) => {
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

              {format === 'poem' && (
                <div className="flex items-center gap-2">
                  <label htmlFor="composer-stanzas" className="text-xs text-[#9A958C]">
                    Stanzas
                  </label>
                  <input
                    id="composer-stanzas"
                    type="number"
                    min={2}
                    max={4}
                    value={stanzaCount}
                    onChange={(e) => setStanzaCount(Math.min(4, Math.max(2, Number(e.target.value) || 2)))}
                    className="w-16 border border-[#2C313A] bg-[#0F1114] px-2.5 py-1 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
                  />
                </div>
              )}

              {format === 'multi_page' && (
                <div className="flex items-center gap-2">
                  <label htmlFor="composer-pages" className="text-xs text-[#9A958C]">
                    Pages
                  </label>
                  <input
                    id="composer-pages"
                    type="number"
                    min={2}
                    max={10}
                    value={pageCount}
                    onChange={(e) => setPageCount(Math.min(10, Math.max(2, Number(e.target.value) || 2)))}
                    className="w-16 border border-[#2C313A] bg-[#0F1114] px-2.5 py-1 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Clean Book Sheet Output */}
      <article
        aria-label="Completed composition folio"
        className="border border-[#262A32] bg-[#14171B] px-7 py-9 sm:px-12 sm:py-12"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22262E] pb-4 mb-8">
          <div>
            <p className="font-mono text-[11px] text-[#8C877E] tabular-nums">
              {completion.startAddress}
            </p>
            <h1 className="mt-0.5 font-serif text-lg font-medium text-[#ECE8DF]">
              {FORMAT_OPTIONS.find((f) => f.id === format)?.label} · “{completion.anchor.entry.word}”
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyFullText}
              className="inline-flex items-center gap-1.5 border border-[#2C313A] bg-[#191D23] px-3 py-1.5 text-xs text-[#D6D1C7] hover:border-[#C29B61] transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#6BA37A]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenInExplorer(completion.startCoordinate)}
              className="inline-flex items-center gap-1.5 border border-[#2C313A] bg-[#191D23] px-3 py-1.5 text-xs text-[#D6D1C7] hover:border-[#C29B61] transition-colors whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5 text-[#C29B61]" aria-hidden="true" />
              Open Shelf
            </button>
          </div>
        </header>

        {format === 'sentence' && (
          <p className="font-serif text-xl leading-[1.8] text-[#ECE8DF]">
            {completion.fullText}
          </p>
        )}

        {format === 'paragraph' && (
          <p className="font-serif text-[18px] leading-[1.85] text-[#ECE8DF] text-pretty">
            {completion.fullText}
          </p>
        )}

        {format === 'poem' && completion.stanzas && (
          <div className="space-y-7 font-serif text-[18px] leading-[1.8] text-[#ECE8DF]">
            {completion.stanzas.map((stanza, sIdx) => (
              <div key={`stanza_${sIdx}`} className="space-y-1">
                {stanza.map((line) => (
                  <p key={line.id}>{line.text}</p>
                ))}
              </div>
            ))}
          </div>
        )}

        {format === 'multi_page' && completion.pages && (
          <div className="space-y-9">
            {completion.pages.map((pg, idx) => (
              <div
                key={pg.addressString}
                className={idx > 0 ? 'border-t border-[#22262E] pt-7' : ''}
              >
                <div className="flex items-baseline justify-between mb-3 text-xs text-[#8C877E]">
                  <span className="font-mono tabular-nums">
                    Page {String(pg.pageNumber).padStart(3, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenInExplorer(pg.coordinate)}
                    className="hover:text-[#ECE8DF] hover:underline"
                  >
                    {pg.addressString}
                  </button>
                </div>
                <p className="font-serif text-[18px] leading-[1.85] text-[#ECE8DF] text-pretty">
                  {pg.units.map((u) => u.text).join(' ')}
                </p>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Collapsible Grammar Proofs & Parse Trees */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowProofs((v) => !v)}
          aria-expanded={showProofs}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C877E] hover:text-[#ECE8DF] transition-colors"
        >
          {showProofs ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showProofs
            ? 'Hide Grammar Proofs & Parse Trees'
            : `Inspect Grammar Proofs & Parse Trees (${completion.units.length} ${completion.units.length === 1 ? 'unit' : 'units'})`}
        </button>

        {showProofs && (
          <section
            aria-label="Composer grammar proofs"
            className="mt-4 border border-[#262A32] bg-[#14171B] p-6 space-y-6"
          >
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-b border-[#22262E] pb-5">
              <div>
                <dt className="text-[11px] text-[#9A958C]">Cartesian Space</dt>
                <dd className="mt-0.5 font-mono text-base text-[#ECE8DF] tabular-nums">
                  {completion.pruningStats.totalCartesianSpace.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#9A958C]">Valid Paths</dt>
                <dd className="mt-0.5 font-mono text-base text-[#ECE8DF] tabular-nums">
                  {completion.pruningStats.validConstructivePaths.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#9A958C]">Pruned Edges</dt>
                <dd className="mt-0.5 font-mono text-base text-[#C29B61] tabular-nums">
                  {completion.pruningStats.prunedEdges.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#9A958C]">Pruning Ratio</dt>
                <dd className="mt-0.5 font-mono text-base text-[#6BA37A] tabular-nums">
                  {completion.pruningStats.pruningRatioPercent}%
                </dd>
              </div>
            </dl>

            <div className="grid gap-6 md:grid-cols-12">
              <div className="md:col-span-6 divide-y divide-[#22262E] border border-[#22262E]">
                {completion.units.map((u) => {
                  const isSelected = selectedUnit?.id === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setSelectedUnitId(u.id)}
                      aria-pressed={isSelected}
                      className={`w-full text-left px-3.5 py-2.5 text-xs transition-colors ${
                        isSelected ? 'bg-[#1B1F26]' : 'hover:bg-[#171A20]'
                      }`}
                    >
                      <p className="font-mono text-[11px] text-[#8C877E]">
                        {u.label} · {u.containsAnchor ? 'Anchor' : 'Weave'}
                      </p>
                      <p className="mt-0.5 font-serif text-sm text-[#ECE8DF]">{u.text}</p>
                    </button>
                  );
                })}
              </div>

              {selectedUnit && (
                <div className="md:col-span-6 space-y-4 text-xs">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                      Grammar Skeleton
                    </p>
                    <p className="mt-1 font-mono text-[#D6D1C7]">
                      {selectedUnit.trace.skeleton}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                      Semantic Path
                    </p>
                    <p className="mt-1 font-mono text-[#7AA2C7]">
                      {selectedUnit.trace.semanticPath}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-1">
                      Rules Enforced
                    </p>
                    <ul className="space-y-1 text-[#D6D1C7]">
                      {selectedUnit.trace.rulesApplied.map((r, i) => (
                        <li key={i}>
                          <span className="font-mono text-[#C29B61] mr-1.5">{i + 1}.</span>
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="border-t border-[#22262E] pt-3">
                    <ParseTreeView node={selectedUnit.trace.parseTree} />
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
