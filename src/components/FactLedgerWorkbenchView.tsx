import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Send,
  Trash2,
} from 'lucide-react';
import { CONCEPT_ONTOLOGY } from '../engine/logicTree';
import {
  createEmptyPersistentLedger,
  exportLedgerAsJsonl,
  loadPersistentLedgerFromStorage,
  MAX_LEDGER_TURNS,
  savePersistentLedgerToStorage,
  summarizePersistentLedger,
  type LedgerTurn,
  type PersistentLedgerState,
} from '../engine/persistentLedger';
import { sendSymbolicChatMessage } from '../engine/symbolicChat';

const STARTER_PROMPTS: Array<{ prompt: string; note: string }> = [
  { prompt: 'How does hummingbird connect to logic?', note: 'dependency lineage' },
  { prompt: 'What is the ethics debate?', note: 'contested society branch' },
  { prompt: 'Why is consciousness contested?', note: 'contested mind branch' },
  { prompt: 'Is human blood acidic or basic?', note: 'pH 7.4 derived law' },
  { prompt: 'Compare ostrich and hummingbird', note: 'wing-loading contrast' },
  { prompt: 'trace scores = {"a": 4, "b": 7}; scores["a"] += 3; print(scores, len(scores))', note: 'safe dict tracer' },
  { prompt: 'Remember penguin flies across harbor', note: 'catches law violation' },
  { prompt: 'Who won the World Cup?', note: 'tests honest gap reply' },
];

const QUICK_FOLLOWUPS = [
  'Why does ice float?',
  'Double the mass of ice',
  'Solve 3x + 5 = 20',
  'Remember probe-a can_fly = true',
  'What do you remember about probe-a?',
  'help',
];

function getReplyAccent(turn: LedgerTurn): {
  borderLeft: string;
  labelColor: string;
  statusLabel: string;
} {
  if (turn.kind === 'conflict' || turn.modality === 'conflict') {
    const reason = turn.conflictsFound[0]?.kind
      ? turn.conflictsFound[0].kind.replace(/_/g, ' ')
      : turn.kind !== 'conflict'
      ? turn.kind.replace(/_/g, ' ')
      : 'rejected';
    return {
      borderLeft: 'border-l-[#E07A68]',
      labelColor: 'text-[#E07A68]',
      statusLabel: `conflict · ${reason}`,
    };
  }
  if (turn.matchedBy === 'gap_unrecognized') {
    return {
      borderLeft: 'border-l-[#C29B61]',
      labelColor: 'text-[#C29B61]',
      statusLabel: 'gap · no rule yet',
    };
  }
  if (turn.kind === 'derived_law' || turn.kind === 'ast_check') {
    return {
      borderLeft: 'border-l-[#6BA37A]',
      labelColor: 'text-[#6BA37A]',
      statusLabel: `${turn.modality} · ${turn.kind === 'ast_check' ? 'ast trace' : 'derived law'}`,
    };
  }
  if (turn.kind === 'query') {
    return {
      borderLeft: 'border-l-[#7AA2C7]',
      labelColor: 'text-[#7AA2C7]',
      statusLabel: `${turn.modality} · memory`,
    };
  }
  return {
    borderLeft: 'border-l-[#C29B61]',
    labelColor: 'text-[#C29B61]',
    statusLabel: `${turn.modality} · ${turn.kind}`,
  };
}

export function FactLedgerWorkbenchView() {
  const [ledger, setLedger] = useState<PersistentLedgerState>(() =>
    loadPersistentLedgerFromStorage()
  );
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [expandedTurns, setExpandedTurns] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const conceptCount = Object.keys(CONCEPT_ONTOLOGY).length;

  useEffect(() => {
    savePersistentLedgerToStorage(ledger);
  }, [ledger]);

  useEffect(() => {
    if (scrollRef.current && ledger.turns.length > 0) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [ledger.turns.length]);

  const summary = summarizePersistentLedger(ledger);

  const sendMessage = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setLedger((prev) => sendSymbolicChatMessage(prev, trimmed));
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClear = () => {
    setLedger(createEmptyPersistentLedger());
    setExpandedTurns({});
  };

  const toggleSteps = (turnId: string, defaultOpen: boolean) => {
    setExpandedTurns((prev) => ({
      ...prev,
      [turnId]: !(prev[turnId] ?? defaultOpen),
    }));
  };

  const handleCopyJsonl = async () => {
    const payload = exportLedgerAsJsonl(ledger);
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors silently
    }
  };

  const handleDownloadJsonl = () => {
    const payload = exportLedgerAsJsonl(ledger);
    if (!payload) return;
    const blob = new Blob([payload], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'babellogic_fact_ledger.jsonl';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#262A32] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-semibold text-[#ECE8DF]">
            Symbolic Chat
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm text-[#9A958C]">
            Talk in plain English or exact commands to test what BabelLogic actually knows — and where the gaps still are. Deterministic rules only, no LLM.
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#9A958C] sm:gap-x-2">
            <span className="whitespace-nowrap">
              <span className="font-mono tabular-nums text-[#ECE8DF]">{conceptCount}</span> concepts
            </span>
            <span className="hidden text-[#454A54] sm:inline" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              <span className="font-mono tabular-nums text-[#ECE8DF]">13</span> laws
            </span>
            <span className="hidden text-[#454A54] sm:inline" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              <span className="font-mono tabular-nums text-[#6BA37A]">{summary.facts.length}</span> stored {summary.facts.length === 1 ? 'fact' : 'facts'}
            </span>
            <span className="hidden text-[#454A54] sm:inline" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              <span className="font-mono tabular-nums text-[#E07A68]">{summary.conflicts.length}</span> {summary.conflicts.length === 1 ? 'conflict' : 'conflicts'} caught
            </span>
            <span className="hidden text-[#454A54] sm:inline" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              <span className="font-mono tabular-nums text-[#C29B61]">{ledger.turns.length}</span> / {MAX_LEDGER_TURNS} {ledger.turns.length === 1 ? 'turn' : 'turns'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyJsonl}
            disabled={ledger.facts.length === 0}
            className="inline-flex items-center gap-1.5 border border-[#2C313A] bg-[#14171B] px-3 py-2 text-xs font-medium text-[#D6D1C7] hover:border-[#4A505E] hover:text-[#ECE8DF] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#6BA37A]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy JSONL'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJsonl}
            disabled={ledger.facts.length === 0}
            className="inline-flex items-center gap-1.5 border border-[#2C313A] bg-[#14171B] px-3 py-2 text-xs font-medium text-[#D6D1C7] hover:border-[#4A505E] hover:text-[#ECE8DF] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={ledger.turns.length === 0 && ledger.facts.length === 0}
            className="inline-flex items-center gap-1.5 border border-[#2C313A] bg-[#14171B] px-3 py-2 text-xs font-medium text-[#9A958C] hover:border-[#E07A68]/60 hover:text-[#E07A68] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Conversation Frame */}
        <section
          aria-label="Symbolic chat conversation"
          className="lg:col-span-8 flex flex-col border border-[#262A32] bg-[#14171B] min-w-0"
        >
          <div
            ref={scrollRef}
            className="flex-1 min-h-[380px] max-h-[540px] overflow-y-auto px-4 py-5 sm:px-6 space-y-5"
          >
            {ledger.turns.length === 0 ? (
              <div className="space-y-5 py-2">
                <div>
                  <h2 className="font-serif text-lg font-medium text-[#ECE8DF]">
                    Test what the machine can actually deduce
                  </h2>
                  <p className="mt-1 text-sm text-[#9A958C]">
                    Ask about animals, materials, circuits, math, or Python code. When a question falls outside its {conceptCount} concepts and 13 laws, it will tell you plainly instead of bluffing.
                  </p>
                </div>

                <div className="divide-y divide-[#23272F] border border-[#23272F] bg-[#0F1114]">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.prompt}
                      type="button"
                      onClick={() => sendMessage(item.prompt)}
                      className="flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-[#181C22] transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <span className="text-sm text-[#ECE8DF] break-words">
                        {item.prompt}
                      </span>
                      <span className="font-mono text-[11px] text-[#78746C] shrink-0">
                        {item.note}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              ledger.turns.map((turn, idx) => {
                const isLatest = idx === ledger.turns.length - 1;
                const accent = getReplyAccent(turn);
                const defaultOpen =
                  isLatest ||
                  turn.kind === 'conflict' ||
                  turn.kind === 'ast_check';
                const isOpen = expandedTurns[turn.id] ?? defaultOpen;

                return (
                  <div key={turn.id} className="space-y-3">
                    {/* User message */}
                    <div className="flex justify-end">
                      <div className="max-w-[88%] sm:max-w-[78%] border border-[#2C323D] bg-[#1B1F27] px-4 py-2.5 text-sm text-[#ECE8DF] break-words">
                        <div className="mb-1 flex items-center justify-end gap-2 font-mono text-[10px] uppercase tracking-wider text-[#78746C]">
                          <span>You</span>
                          <span>#{String(turn.turnNumber).padStart(2, '0')}</span>
                        </div>
                        <p className="whitespace-pre-wrap">{turn.input}</p>
                      </div>
                    </div>

                    {/* BabelLogic reply */}
                    <article
                      className={`max-w-[96%] sm:max-w-[90%] border border-[#262A32] border-l-2 ${accent.borderLeft} bg-[#0F1114] px-4 py-3 space-y-2 min-w-0`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                        <span className="text-[#9A958C]">
                          BabelLogic
                          {turn.matchedBy ? (
                            <span className="ml-2 text-[#646058]">· {turn.matchedBy}</span>
                          ) : null}
                        </span>
                        <span className={accent.labelColor}>{accent.statusLabel}</span>
                      </div>

                      <p className="text-sm leading-relaxed text-[#ECE8DF] break-words">
                        {turn.summary}
                      </p>

                      {turn.formula && (
                        <p className="font-mono text-xs text-[#C29B61] break-words">
                          {turn.formula}
                        </p>
                      )}

                      {turn.steps.length > 0 && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => toggleSteps(turn.id, defaultOpen)}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8C877E] hover:text-[#ECE8DF] transition-colors"
                          >
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {isOpen ? 'Hide' : 'Show'} rule trace ({turn.steps.length}{' '}
                            {turn.steps.length === 1 ? 'step' : 'steps'})
                          </button>

                          {isOpen && (
                            <ul className="mt-2 space-y-1 border-t border-[#20242B] pt-2 font-mono text-[11px] leading-relaxed text-[#9A958C]">
                              {turn.steps.map((s, sIdx) => (
                                <li key={sIdx} className="break-words">
                                  {s}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </article>
                  </div>
                );
              })
            )}
          </div>

          {/* Input Composer */}
          <div className="border-t border-[#262A32] bg-[#121519] p-4 space-y-2.5">
            <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="symbolic-chat-input" className="sr-only">
                Ask BabelLogic a question or enter a command
              </label>
              <input
                id="symbolic-chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder='Ask "Can an ostrich fly?", "Compare mercury and cork", or run "trace ..."'
                className="flex-1 min-w-0 border border-[#2C313A] bg-[#0F1114] px-3.5 py-2.5 text-sm text-[#ECE8DF] placeholder:text-[#5B5852] focus:border-[#C29B61] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex items-center justify-center gap-1.5 bg-[#C29B61] px-4 py-2.5 text-xs font-semibold text-[#111316] hover:bg-[#D1AC74] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Send
              </button>
            </form>

            {ledger.turns.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#78746C]">
                <span className="uppercase tracking-wider">Try:</span>
                {QUICK_FOLLOWUPS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="text-[#9A958C] hover:text-[#C29B61] transition-colors underline decoration-[#2E3440] underline-offset-2"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Live Stored Fact Memory */}
        <section
          aria-label="Stored facts table"
          className="lg:col-span-4 border border-[#262A32] bg-[#14171B] p-5 min-w-0 flex flex-col"
        >
          <h2 className="font-serif text-lg font-medium text-[#ECE8DF]">
            Fact Memory
          </h2>
          <p className="mt-1 text-xs text-[#9A958C]">
            Normalized facts learned from this chat. Click any subject to recall it. Saved locally in your browser.
          </p>

          <div className="mt-4 flex-1 overflow-x-auto max-h-[470px] overflow-y-auto">
            {ledger.facts.length === 0 ? (
              <div className="border border-[#20242B] bg-[#0F1114] px-4 py-10 text-center text-xs leading-relaxed text-[#78746C]">
                No facts saved yet. Ask a law question or say{' '}
                <span className="font-mono text-[#9A958C]">Remember ...</span>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#262A32] text-[#9A958C]">
                    <th className="py-2 pr-3 font-medium">Fact</th>
                    <th className="py-2 pr-2 font-medium">Source</th>
                    <th className="py-2 font-medium text-right">Turn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#20242B]">
                  {[...ledger.facts].reverse().map((fact) => (
                    <tr key={fact.id} className="hover:bg-[#191D23]">
                      <td className="py-2 pr-3 font-mono text-[11px] text-[#ECE8DF] break-words">
                        <button
                          type="button"
                          onClick={() => sendMessage(`What do you remember about ${fact.subject}?`)}
                          className="text-left hover:text-[#C29B61] underline decoration-[#2E3440] underline-offset-2"
                        >
                          {fact.subject}
                        </button>{' '}
                        <span className="text-[#C29B61]">{fact.predicate}</span>
                        {fact.object ? ` ${fact.object}` : ''}
                        {fact.value !== undefined ? ` = ${String(fact.value)}` : ''}
                      </td>
                      <td className="py-2 pr-2 font-mono text-[11px] text-[#9A958C] whitespace-nowrap">
                        {fact.source}
                      </td>
                      <td className="py-2 font-mono text-[11px] text-right tabular-nums text-[#78746C]">
                        #{fact.lineNumber}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
