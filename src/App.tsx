import { useMemo, useState } from 'react';
import {
  generateBabelPage,
  reverseLookupSentence,
} from './engine/babelGenerator';
import { STARTER_ARABIC_ROOTS, STARTER_WORD_POOL } from './engine/lexicon';
import {
  clampCoordinate,
  DEFAULT_COORDINATE,
  parseCoordinate,
  randomCoordinate,
  stepCoordinate,
} from './engine/prng';
import type {
  Atmosphere,
  BabelCoordinate,
  LogicDomain,
  LogicDomainFocus,
  ReverseLookupResult,
  RuleFamily,
  WordEntry,
} from './engine/types';
import { ComposerView } from './components/ComposerView';
import { ExplorerView } from './components/ExplorerView';
import { FactLedgerWorkbenchView } from './components/FactLedgerWorkbenchView';
import { LogicTreeView } from './components/LogicTreeView';
import { SearchView } from './components/SearchView';
import { type ActiveTab, TopBar } from './components/TopBar';
import { WorkspaceToolsView } from './components/WorkspaceToolsView';

const ALL_RULES: RuleFamily[] = [
  'literal_grammar',
  'metaphor_bridge',
  'sarcasm_polarity',
  'arabic_roots',
  'math_python_ast',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('browse');
  const [coordinate, setCoordinate] = useState<BabelCoordinate>(DEFAULT_COORDINATE);
  const [atmosphere, setAtmosphere] = useState<Atmosphere>('neutral');
  const [logicFocus, setLogicFocus] = useState<LogicDomainFocus>('all');
  const [activeRules, setActiveRules] = useState<RuleFamily[]>(ALL_RULES);
  const [wordPool, setWordPool] = useState<WordEntry[]>(STARTER_WORD_POOL);
  const [reverseResult, setReverseResult] = useState<ReverseLookupResult | null>(null);

  const currentPage = useMemo(
    () =>
      generateBabelPage(
        coordinate,
        wordPool,
        STARTER_ARABIC_ROOTS,
        atmosphere,
        activeRules,
        logicFocus
      ),
    [coordinate, wordPool, atmosphere, activeRules, logicFocus]
  );

  const handleRandomCoordinate = () => {
    setCoordinate(randomCoordinate());
    setActiveTab('browse');
  };

  const handleUpdateCoordinate = (next: BabelCoordinate) => {
    setCoordinate(clampCoordinate(next));
  };

  const handleStepPage = (delta: number) => {
    setCoordinate((prev) => stepCoordinate(prev, delta));
  };

  const handleToggleRule = (rule: RuleFamily) => {
    setActiveRules((prev) => {
      if (prev.includes(rule)) {
        if (prev.length === 1) return prev;
        return prev.filter((r) => r !== rule);
      }
      return [...prev, rule];
    });
  };

  const handleReverseLookup = (sentence: string) => {
    const res = reverseLookupSentence(
      sentence,
      wordPool,
      STARTER_ARABIC_ROOTS,
      atmosphere,
      activeRules
    );
    setReverseResult(res);
  };

  const handleJumpToReverseResult = () => {
    if (!reverseResult) return;
    setCoordinate(reverseResult.coordinate);
    setActiveTab('browse');
  };

  const handleParseCoordinateString = (addr: string): boolean => {
    const parsed = parseCoordinate(addr);
    if (!parsed) return false;
    setCoordinate(parsed);
    return true;
  };

  const handleAddWord = (entry: WordEntry) => {
    setWordPool((prev) => [entry, ...prev]);
  };

  const handleImportWords = (entries: WordEntry[]) => {
    setWordPool((prev) => [...entries, ...prev]);
  };

  const handleRemoveWord = (id: string) => {
    setWordPool((prev) => prev.filter((w) => w.id !== id));
  };

  const handleResetLexicon = () => {
    setWordPool(STARTER_WORD_POOL);
  };

  const handleOpenCoordinateInBrowse = (coord: BabelCoordinate) => {
    setCoordinate(clampCoordinate(coord));
    setActiveTab('browse');
  };

  const handleBrowseStem = (stem: LogicDomain) => {
    setLogicFocus(stem);
    setActiveTab('browse');
  };

  return (
    <div className="min-h-screen bg-[#0F1114] text-[#ECE8DF] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onRandomCoordinate={handleRandomCoordinate}
      />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === 'browse' && (
          <ExplorerView
            page={currentPage}
            coordinate={coordinate}
            atmosphere={atmosphere}
            logicFocus={logicFocus}
            activeRules={activeRules}
            onUpdateCoordinate={handleUpdateCoordinate}
            onStepPage={handleStepPage}
            onChangeAtmosphere={setAtmosphere}
            onChangeLogicFocus={setLogicFocus}
            onToggleRule={handleToggleRule}
            onParseCoordinateString={handleParseCoordinateString}
          />
        )}

        {activeTab === 'compose' && (
          <ComposerView
            pool={wordPool}
            coordinate={coordinate}
            atmosphere={atmosphere}
            activeRules={activeRules}
            onChangeAtmosphere={setAtmosphere}
            onToggleRule={handleToggleRule}
            onStepCoordinate={handleStepPage}
            onOpenInExplorer={handleOpenCoordinateInBrowse}
            onSaveWordToPool={handleAddWord}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            reverseResult={reverseResult}
            onReverseLookup={handleReverseLookup}
            onJumpToReverseResult={handleJumpToReverseResult}
          />
        )}

        {activeTab === 'tree' && (
          <LogicTreeView
            pool={wordPool}
            logicFocus={logicFocus}
            onBrowseStem={handleBrowseStem}
          />
        )}

        {activeTab === 'chat' && <FactLedgerWorkbenchView />}

        {activeTab === 'tools' && (
          <WorkspaceToolsView
            pool={wordPool}
            arabicRoots={STARTER_ARABIC_ROOTS}
            atmosphere={atmosphere}
            logicFocus={logicFocus}
            activeRules={activeRules}
            onChangeAtmosphere={setAtmosphere}
            onChangeLogicFocus={setLogicFocus}
            onToggleRule={handleToggleRule}
            onAddWord={handleAddWord}
            onImportWords={handleImportWords}
            onRemoveWord={handleRemoveWord}
            onResetLexicon={handleResetLexicon}
          />
        )}
      </main>

      <footer className="border-t border-[#23272F] px-6 py-5 text-xs text-[#78746C]">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>BabelLogic · Rule-Governed Library of Babel</span>
          <span className="font-mono tabular-nums">
            Hex / Wall (1–4) / Shelf (1–5) / Volume (1–32) / Page (1–410)
          </span>
        </div>
      </footer>
    </div>
  );
}
