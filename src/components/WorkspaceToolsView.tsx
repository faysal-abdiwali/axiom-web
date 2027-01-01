import { useState } from 'react';
import { BatchExportView } from './BatchExportView';
import { FactLedgerWorkbenchView } from './FactLedgerWorkbenchView';
import { RuleEngineView } from './RuleEngineView';
import { WordPoolView } from './WordPoolView';
import type {
  ArabicRootEntry,
  Atmosphere,
  LogicDomainFocus,
  RuleFamily,
  WordEntry,
} from '../engine/types';

type ToolSubTab = 'lexicon' | 'batch' | 'ledger' | 'rules';

interface WorkspaceToolsViewProps {
  pool: WordEntry[];
  arabicRoots: ArabicRootEntry[];
  atmosphere: Atmosphere;
  logicFocus: LogicDomainFocus;
  activeRules: RuleFamily[];
  onChangeAtmosphere: (next: Atmosphere) => void;
  onChangeLogicFocus: (next: LogicDomainFocus) => void;
  onToggleRule: (rule: RuleFamily) => void;
  onAddWord: (word: WordEntry) => void;
  onImportWords: (words: WordEntry[]) => void;
  onRemoveWord: (id: string) => void;
  onResetLexicon: () => void;
}

export function WorkspaceToolsView({
  pool,
  arabicRoots,
  atmosphere,
  logicFocus,
  activeRules,
  onChangeAtmosphere,
  onChangeLogicFocus,
  onToggleRule,
  onAddWord,
  onImportWords,
  onRemoveWord,
  onResetLexicon,
}: WorkspaceToolsViewProps) {
  const [subTab, setSubTab] = useState<ToolSubTab>('lexicon');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#23272F] pb-3">
        <div className="flex flex-wrap items-center gap-6" role="tablist" aria-label="Lexicon and export tools">
          {(
            [
              { id: 'lexicon', label: 'Word Pool & CSV Import' },
              { id: 'batch', label: 'Synthetic JSONL Export' },
              { id: 'ledger', label: 'Symbolic Chat' },
              { id: 'rules', label: 'Rules & AST Lab' },
            ] as Array<{ id: ToolSubTab; label: string }>
          ).map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(t.id)}
                className={`pb-2 text-sm font-medium transition-colors whitespace-nowrap border-b-2 -mb-[13px] ${
                  active
                    ? 'border-[#C29B61] text-[#ECE8DF]'
                    : 'border-transparent text-[#8C877E] hover:text-[#ECE8DF]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'lexicon' && (
        <WordPoolView
          pool={pool}
          arabicRoots={arabicRoots}
          onAddWord={onAddWord}
          onImportWords={onImportWords}
          onRemoveWord={onRemoveWord}
          onResetLexicon={onResetLexicon}
        />
      )}

      {subTab === 'batch' && (
        <BatchExportView
          pool={pool}
          arabicRoots={arabicRoots}
          atmosphere={atmosphere}
          logicFocus={logicFocus}
          activeRules={activeRules}
          onChangeAtmosphere={onChangeAtmosphere}
          onChangeLogicFocus={onChangeLogicFocus}
          onToggleRule={onToggleRule}
        />
      )}

      {subTab === 'ledger' && <FactLedgerWorkbenchView />}

      {subTab === 'rules' && (
        <RuleEngineView
          pool={pool}
          arabicRoots={arabicRoots}
          atmosphere={atmosphere}
          onChangeAtmosphere={onChangeAtmosphere}
        />
      )}
    </div>
  );
}
