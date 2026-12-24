import { useRef, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { parseWordPoolCsv } from '../engine/lexicon';
import { inferLogicDomain, LOGIC_TREE, LOGIC_TREE_ORDER } from '../engine/logicTree';
import type {
  ArabicRootEntry,
  LogicDomain,
  PartOfSpeech,
  SemanticClass,
  WordEntry,
} from '../engine/types';

interface WordPoolViewProps {
  pool: WordEntry[];
  arabicRoots: ArabicRootEntry[];
  onAddWord: (word: WordEntry) => void;
  onImportWords: (words: WordEntry[]) => void;
  onRemoveWord: (id: string) => void;
  onResetLexicon: () => void;
}

const POS_OPTIONS: PartOfSpeech[] = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'code_token',
  'math_token',
];

const CLASS_OPTIONS: SemanticClass[] = [
  'software',
  'logic',
  'cognition',
  'living',
  'motion',
  'nature',
  'artifact',
  'abstract',
  'workplace',
  'sports',
];

const SAMPLE_CSV = `word,frequency,stem
astrolabe,210,astrolab
chronometer,180,chronomet
tessellate,145,tessell
verifies,890,verifi
luminance,340,lumin
labyrinth,610,labyrinth
orchestrates,430,orchestr`;

export function WordPoolView({
  pool,
  arabicRoots,
  onAddWord,
  onImportWords,
  onRemoveWord,
  onResetLexicon,
}: WordPoolViewProps) {
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [stemFilter, setStemFilter] = useState<string>('all');

  // Add Single Word state
  const [newWord, setNewWord] = useState('');
  const [newStem, setNewStem] = useState('');
  const [newPos, setNewPos] = useState<PartOfSpeech>('noun');
  const [newClass, setNewClass] = useState<SemanticClass>('artifact');
  const [newLogicDomain, setNewLogicDomain] = useState<LogicDomain>('physics');
  const [newPolarity, setNewPolarity] = useState<number>(0.2);
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');

  // CSV Import state
  const [csvText, setCsvText] = useState('');
  const [csvStatus, setCsvStatus] = useState<string>('');
  const [csvError, setCsvError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredPool = pool.filter((entry) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || entry.word.toLowerCase().includes(q) || entry.stem.toLowerCase().includes(q);
    const matchesPos = posFilter === 'all' || entry.pos === posFilter;
    const matchesClass = classFilter === 'all' || entry.semanticClass === classFilter;
    const dom = entry.logicDomain ?? inferLogicDomain(entry.word, entry.semanticClass);
    const matchesStem = stemFilter === 'all' || dom === stemFilter;
    return matchesSearch && matchesPos && matchesClass && matchesStem;
  });

  const customCount = pool.filter((w) => w.isCustom).length;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanWord = newWord.trim().toLowerCase().replace(/[^a-z'-]/g, '');
    if (cleanWord.length < 2) {
      setFormError('Enter a valid word with at least 2 alphabetic characters.');
      setFormNotice('');
      return;
    }

    const exists = pool.some(
      (w) => w.word.toLowerCase() === cleanWord && w.pos === newPos
    );
    if (exists) {
      setFormError(`"${cleanWord}" (${newPos}) is already in the Word Pool.`);
      setFormNotice('');
      return;
    }

    const cleanStem =
      newStem.trim().toLowerCase().replace(/[^a-z'-]/g, '') || cleanWord;

    const entry: WordEntry = {
      id: `custom_${cleanWord}_${newPos}_${Date.now()}`,
      word: cleanWord,
      stem: cleanStem,
      pos: newPos,
      semanticClass: newClass,
      logicDomain: newLogicDomain,
      polarity: Math.max(-1, Math.min(1, Number(newPolarity))),
      frequency: 250,
      isCustom: true,
      thirdPerson: newPos === 'verb' ? (cleanWord.endsWith('s') ? cleanWord : `${cleanWord}s`) : undefined,
      pastTense: newPos === 'verb' ? (cleanWord.endsWith('e') ? `${cleanWord}d` : `${cleanWord}ed`) : undefined,
      plural: newPos === 'noun' ? (cleanWord.endsWith('s') ? cleanWord : `${cleanWord}s`) : undefined,
    };

    onAddWord(entry);
    setNewWord('');
    setNewStem('');
    setFormError('');
    setFormNotice(`Added "${cleanWord}" (${newPos} / ${LOGIC_TREE[newLogicDomain].shortLabel}) to active generation pool.`);
  };

  const processCsv = (raw: string) => {
    setCsvError('');
    setCsvStatus('');
    const existingSet = new Set(pool.map((w) => `${w.word.toLowerCase()}:${w.pos}`));
    const result = parseWordPoolCsv(raw, existingSet);
    if (result.imported.length === 0) {
      setCsvError(result.errors[0] ?? 'No new valid rows imported.');
      return;
    }
    onImportWords(result.imported);
    setCsvStatus(
      `Imported ${result.imported.length} new word${result.imported.length === 1 ? '' : 's'} (${result.skipped} skipped as duplicates or invalid).`
    );
    setCsvText('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    processCsv(text);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#262A32] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#ECE8DF]">
            Word Pool & Lexicon Manager
          </h1>
          <p className="mt-1 text-sm text-[#9A958C]">
            <span className="font-mono tabular-nums text-[#ECE8DF]">{pool.length}</span> indexed English tokens
            <span className="mx-2 text-[#454A54]" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#C29B61]">{customCount}</span> custom / CSV imported
            <span className="mx-2 text-[#454A54]" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#ECE8DF]">{arabicRoots.length}</span> Arabic tri-consonantal roots
          </p>
        </div>

        <button
          type="button"
          onClick={onResetLexicon}
          className="border border-[#2C313A] bg-[#14171B] px-3.5 py-2 text-xs font-medium text-[#9A958C] hover:text-[#ECE8DF] hover:border-[#4A505E] transition-colors whitespace-nowrap shrink-0"
        >
          Reset to Starter Lexicon
        </button>
      </div>

      {/* Add Word & CSV Import Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add Single Word */}
        <section aria-label="Add custom word" className="lg:col-span-6 border border-[#262A32] bg-[#14171B] p-6">
          <h2 className="font-serif text-lg font-medium text-[#ECE8DF]">
            Add Custom Word
          </h2>
          <p className="mt-1 text-xs text-[#9A958C]">
            Custom entries immediately participate in constructive Babel page generation and Reverse Lookup.
          </p>

          <form onSubmit={handleAddSubmit} className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="add-word" className="block text-xs font-medium text-[#9A958C]">
                  Word
                </label>
                <input
                  id="add-word"
                  type="text"
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="e.g. astrolabe"
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="add-stem" className="block text-xs font-medium text-[#9A958C]">
                  Stem (optional)
                </label>
                <input
                  id="add-stem"
                  type="text"
                  value={newStem}
                  onChange={(e) => setNewStem(e.target.value)}
                  placeholder="e.g. astrolab"
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="add-pos" className="block text-xs font-medium text-[#9A958C]">
                  Part of Speech
                </label>
                <select
                  id="add-pos"
                  value={newPos}
                  onChange={(e) => setNewPos(e.target.value as PartOfSpeech)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {POS_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-logic-stem" className="block text-xs font-medium text-[#9A958C]">
                  Logic Stem
                </label>
                <select
                  id="add-logic-stem"
                  value={newLogicDomain}
                  onChange={(e) => setNewLogicDomain(e.target.value as LogicDomain)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {LOGIC_TREE_ORDER.map((stemId) => (
                    <option key={stemId} value={stemId}>
                      {LOGIC_TREE[stemId].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-class" className="block text-xs font-medium text-[#9A958C]">
                  Semantic Class
                </label>
                <select
                  id="add-class"
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value as SemanticClass)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-polarity" className="block text-xs font-medium text-[#9A958C]">
                  Polarity ({newPolarity > 0 ? `+${newPolarity}` : newPolarity})
                </label>
                <input
                  id="add-polarity"
                  type="number"
                  step="0.1"
                  min="-1"
                  max="1"
                  value={newPolarity}
                  onChange={(e) => setNewPolarity(Number(e.target.value))}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-2 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-[#C29B61] px-4 py-2 text-xs font-semibold text-[#111316] hover:bg-[#D1AC74] transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Word to Pool
              </button>
              {formError && (
                <p className="text-xs text-[#E07A68]" role="alert">
                  {formError}
                </p>
              )}
              {formNotice && (
                <p className="text-xs text-[#6BA37A]" role="status">
                  {formNotice}
                </p>
              )}
            </div>
          </form>
        </section>

        {/* CSV Import */}
        <section aria-label="Import CSV word list" className="lg:col-span-6 border border-[#262A32] bg-[#14171B] p-6">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-medium text-[#ECE8DF]">
                CSV Word List Import
              </h2>
              <p className="mt-1 text-xs text-[#9A958C]">
                Supports <span className="font-mono text-[#D6D1C7]">word,stem</span> or <span className="font-mono text-[#D6D1C7]">word,frequency,stem</span> (e.g. Maximax67/English-Valid-Words).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="text-xs text-[#C29B61] hover:underline whitespace-nowrap shrink-0"
            >
              Load Sample CSV
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="csv-paste" className="sr-only">
                Paste CSV rows
              </label>
              <textarea
                id="csv-paste"
                rows={4}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={'word,frequency,stem\nastrolabe,210,astrolab\nchronometer,180,chronomet'}
                className="w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 font-mono text-xs text-[#ECE8DF] placeholder:text-[#5B5852] focus:border-[#C29B61] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => processCsv(csvText)}
                  className="border border-[#C29B61]/60 bg-[#C29B61]/15 px-3.5 py-2 text-xs font-medium text-[#EFE6D5] hover:bg-[#C29B61]/25 transition-colors whitespace-nowrap"
                >
                  Import Pasted CSV
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#2C313A] bg-[#191D23] px-3.5 py-2 text-xs font-medium text-[#ECE8DF] hover:border-[#4A505E] transition-colors whitespace-nowrap">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Upload .csv File
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {csvStatus && (
                <p className="text-xs text-[#6BA37A]" role="status">
                  {csvStatus}
                </p>
              )}
              {csvError && (
                <p className="text-xs text-[#E07A68]" role="alert">
                  {csvError}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Lexicon Table */}
      <section aria-label="Lexicon table" className="border border-[#262A32] bg-[#14171B] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#262A32] pb-4">
          <div className="flex-1 max-w-sm">
            <label htmlFor="pool-search" className="sr-only">
              Search words or stems
            </label>
            <input
              id="pool-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by word or stem..."
              className="w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="filter-pos" className="text-xs text-[#9A958C]">
                POS
              </label>
              <select
                id="filter-pos"
                value={posFilter}
                onChange={(e) => setPosFilter(e.target.value)}
                className="border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
              >
                <option value="all">All POS</option>
                {POS_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="filter-stem" className="text-xs text-[#9A958C]">
                Stem
              </label>
              <select
                id="filter-stem"
                value={stemFilter}
                onChange={(e) => setStemFilter(e.target.value)}
                className="border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
              >
                <option value="all">All Stems</option>
                {LOGIC_TREE_ORDER.map((stemId) => (
                  <option key={stemId} value={stemId}>
                    {LOGIC_TREE[stemId].shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="filter-class" className="text-xs text-[#9A958C]">
                Class
              </label>
              <select
                id="filter-class"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
              >
                <option value="all">All Classes</option>
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#262A32] text-[#9A958C]">
                <th className="py-2 pr-4 font-medium">Word</th>
                <th className="py-2 pr-4 font-medium">Morph Stem</th>
                <th className="py-2 pr-4 font-medium">POS</th>
                <th className="py-2 pr-4 font-medium">Logic Stem</th>
                <th className="py-2 pr-4 font-medium">Semantic Class</th>
                <th className="py-2 pr-4 font-medium text-right">Polarity</th>
                <th className="py-2 pr-4 font-medium text-right">Frequency</th>
                <th className="py-2 font-medium text-right">Origin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#20242B]">
              {filteredPool.map((entry) => {
                const dom = entry.logicDomain ?? inferLogicDomain(entry.word, entry.semanticClass);
                return (
                  <tr key={entry.id} className="hover:bg-[#191D23]">
                    <td className="py-2.5 pr-4 font-medium text-[#ECE8DF]">
                      {entry.word}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[#9A958C]">{entry.stem}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#D6D1C7]">{entry.pos}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#C29B61]">{LOGIC_TREE[dom].shortLabel}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#7AA2C7]">{entry.semanticClass}</td>
                    <td className="py-2.5 pr-4 font-mono text-right tabular-nums text-[#D6D1C7]">
                      {entry.polarity > 0 ? `+${entry.polarity.toFixed(2)}` : entry.polarity.toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-right tabular-nums text-[#9A958C]">
                      {entry.frequency ?? 0}
                    </td>
                    <td className="py-2.5 text-right">
                      {entry.isCustom ? (
                        <span className="inline-flex items-center gap-2 text-[#C29B61]">
                          <span>Custom</span>
                          <button
                            type="button"
                            onClick={() => onRemoveWord(entry.id)}
                            aria-label={`Remove ${entry.word}`}
                            className="text-[#9A958C] hover:text-[#E07A68] transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </span>
                      ) : (
                        <span className="text-[#78746C]">Starter</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredPool.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#9A958C]">
                    No lexicon entries match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
