import { useState } from 'react';
import { analyzePythonComplexity, evaluateMathOrEquation } from '../engine/astEvaluator';
import {
  formatProgramValue,
  MAX_CALL_DEPTH,
  MAX_DICT_KEYS,
  MAX_LIST_LENGTH,
  MAX_LOOP_ITERS,
  MAX_TRACE_STEPS,
  traceProgramExecution,
} from '../engine/programTracer';
import {
  ATMOSPHERE_BIASES,
  evaluateTargetArrowPolarity,
  LITERAL_SUBJECT_COMPATIBILITY,
  METAPHOR_BRIDGES,
  VERB_OBJECT_COMPATIBILITY,
} from '../engine/rules';
import { ParseTreeView } from './ParseTreeView';
import type {
  ArabicRootEntry,
  Atmosphere,
  SemanticClass,
  WordEntry,
} from '../engine/types';

interface RuleEngineViewProps {
  pool: WordEntry[];
  arabicRoots: ArabicRootEntry[];
  atmosphere: Atmosphere;
  onChangeAtmosphere: (next: Atmosphere) => void;
}

const MATH_PRESETS = [
  '3 * (x + 4) = 27',
  '2x - 5 = x + 9',
  '(14 + 6) * 3 - 2^3',
  '125 / 5 + 4 * (9 - 3)',
];

const PYTHON_PRESETS = [
  {
    label: 'Nested O(n^2)',
    code: `def matrix_sum(n):\n    total = 0\n    for i in range(n):\n        for j in range(n):\n            total += i * j\n    return total`,
  },
  {
    label: 'Halving O(log n)',
    code: `def binary_steps(n):\n    steps = 0\n    while n > 1:\n        n //= 2\n        steps += 1\n    return steps`,
  },
  {
    label: 'Bivariate O(n * m)',
    code: `def cross_scan(n, m):\n    for i in range(n):\n        for j in range(m):\n            pass`,
  },
];

const TRACE_PRESETS = [
  {
    label: 'Loop Sum',
    code: `total = 0\nfor i in range(5):\n    total += i\nprint(total)`,
  },
  {
    label: 'Branching',
    code: `x = 12\nif x > 10:\n    y = x * 2\nelse:\n    y = x + 5\nprint(y)`,
  },
  {
    label: 'Halving While',
    code: `n = 16\nsteps = 0\nwhile n > 1:\n    n = n // 2\n    steps += 1\nprint(steps)`,
  },
  {
    label: 'Function Call',
    code: `def double_inc(n):\n    y = n * 2\n    return y + 1\na = double_inc(4)\nprint(a)`,
  },
  {
    label: 'Array Loop',
    code: `nums = [3, 5, 8]\ntotal = 0\nnums.append(4)\nfor x in nums:\n    total += x\nprint(total, len(nums))`,
  },
  {
    label: 'Dict Tally',
    code: `scores = {"alice": 10, "bob": 7}\nscores["carol"] = 9\nscores["alice"] += 4\ntotal = 0\nfor k in scores:\n    total += scores[k]\nprint(total, len(scores))`,
  },
  {
    label: 'Elif & Break',
    code: `total = 0\nfor n in range(1, 8):\n    if n == 2:\n        continue\n    elif n == 6:\n        break\n    else:\n        total += n\nprint(total)`,
  },
];

export function RuleEngineView({
  pool,
  arabicRoots,
  atmosphere,
  onChangeAtmosphere,
}: RuleEngineViewProps) {
  // Arabic root explorer state
  const [selectedRootId, setSelectedRootId] = useState<string>(arabicRoots[0]?.id ?? '');

  // Sarcasm Target-Arrow Tester state
  const praiseWords = pool.filter((w) => (w.pos === 'adjective' || w.pos === 'adverb') && w.polarity >= 0.3);
  const targetNouns = pool.filter((w) => w.pos === 'noun');
  const [selectedPredWord, setSelectedPredWord] = useState<string>(praiseWords[0]?.word ?? 'brilliant');
  const [selectedTargetWord, setSelectedTargetWord] = useState<string>(
    targetNouns.find((n) => n.polarity < 0)?.word ?? targetNouns[0]?.word ?? 'outage'
  );

  // AST Workbench state
  const [astTab, setAstTab] = useState<'math' | 'python' | 'trace'>('math');
  const [mathInput, setMathInput] = useState<string>('3 * (x + 4) = 27');
  const [pythonInput, setPythonInput] = useState<string>(PYTHON_PRESETS[0].code);
  const [traceInput, setTraceInput] = useState<string>(TRACE_PRESETS[0].code);
  const [traceCursor, setTraceCursor] = useState<number>(0);

  const selectedRoot = arabicRoots.find((r) => r.id === selectedRootId) ?? arabicRoots[0];

  const predObj = pool.find((w) => w.word === selectedPredWord) ?? praiseWords[0];
  const targetObj = pool.find((w) => w.word === selectedTargetWord) ?? targetNouns[0];
  const targetArrowPreview =
    predObj && targetObj
      ? evaluateTargetArrowPolarity(predObj.word, predObj.polarity, targetObj.word, targetObj.polarity)
      : null;

  const mathResult = evaluateMathOrEquation(mathInput);
  const pythonResult = analyzePythonComplexity(pythonInput);
  const traceResult = traceProgramExecution(traceInput);
  const clampedCursor = traceResult.steps.length === 0 ? 0 : Math.min(traceCursor, traceResult.steps.length - 1);
  const currentStep = traceResult.steps[clampedCursor];
  const activeAstResult = astTab === 'math' ? mathResult : pythonResult;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#262A32] pb-5">
        <h1 className="font-serif text-2xl font-semibold text-[#ECE8DF]">
          Layered Rule & Context Engine
        </h1>
        <p className="mt-1 text-sm text-[#9A958C] max-w-2xl">
          Inspect the four constructive rule layers governing BabelLogic: Grammar & Arabic Tri-Consonantal Roots, Semantic Compatibility & Metaphor Bridges, Atmosphere & Target-Arrow Polarity, and the Deterministic Math & Python AST Core.
        </p>
      </div>

      {/* Layer 1: Arabic Tri-Consonantal Roots & Morphology */}
      <section aria-label="Arabic tri-consonantal root engine" className="border border-[#262A32] bg-[#14171B] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-[#262A32] pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
              Layer 01 · Grammar & Arabic Root Morphology
            </p>
            <h2 className="mt-1 font-serif text-lg font-medium text-[#ECE8DF]">
              Tri-Consonantal Root Pattern Derivation
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Select Arabic root">
            {arabicRoots.map((r) => {
              const active = r.id === selectedRoot?.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRootId(r.id)}
                  aria-pressed={active}
                  className={`border px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#C29B61] bg-[#C29B61]/15 text-[#F4ECDC]'
                      : 'border-[#262A32] bg-[#0F1114] text-[#9A958C] hover:text-[#ECE8DF]'
                  }`}
                >
                  <span dir="rtl" lang="ar" className="mr-1.5 font-serif text-sm">
                    {r.root}
                  </span>
                  <span className="font-mono text-[11px]">({r.transliteration})</span>
                </button>
              );
            })}
          </div>
        </div>

        {selectedRoot && (
          <div className="mt-5">
            <p className="text-xs text-[#D6D1C7]">
              Root <span dir="rtl" lang="ar" className="font-serif text-base text-[#ECE8DF] mx-1">{selectedRoot.root}</span>
              <span className="font-mono text-[#9A958C]">({selectedRoot.transliteration})</span>
              <span className="mx-2 text-[#454A54]" aria-hidden="true">·</span>
              Core semantic gloss: <span className="text-[#ECE8DF]">{selectedRoot.gloss}</span>
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#262A32] text-[#9A958C]">
                    <th className="py-2 pr-4 font-medium">Pattern (Wazn)</th>
                    <th className="py-2 pr-4 font-medium">Form</th>
                    <th className="py-2 pr-4 font-medium">Arabic</th>
                    <th className="py-2 pr-4 font-medium">Transliteration</th>
                    <th className="py-2 pr-4 font-medium">POS</th>
                    <th className="py-2 font-medium">Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#20242B]">
                  {selectedRoot.forms.map((form) => (
                    <tr key={`${selectedRoot.id}-${form.arabic}`}>
                      <td className="py-2.5 pr-4 font-serif text-base text-[#C29B61]" dir="rtl" lang="ar">
                        {form.pattern}
                      </td>
                      <td className="py-2.5 pr-4 text-[#9A958C]">{form.formName}</td>
                      <td className="py-2.5 pr-4 font-serif text-lg text-[#ECE8DF]" dir="rtl" lang="ar">
                        {form.arabic}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[#D6D1C7]">{form.translit}</td>
                      <td className="py-2.5 pr-4 font-mono text-[#9A958C]">{form.pos}</td>
                      <td className="py-2.5 text-[#ECE8DF]">{form.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Layer 2: Semantic Compatibility & Metaphor Bridges */}
      <section aria-label="Semantic types and metaphor bridges" className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 border border-[#262A32] bg-[#14171B] p-6">
          <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
            Layer 02 · Literal Semantic Edges
          </p>
          <h2 className="mt-1 font-serif text-lg font-medium text-[#ECE8DF]">
            Domain Compatibility Graph
          </h2>
          <p className="mt-1 text-xs text-[#9A958C]">
            In literal mode, verbs only accept subjects and objects from permitted semantic classes.
          </p>

          <div className="mt-4 divide-y divide-[#20242B] text-xs">
            {(Object.keys(LITERAL_SUBJECT_COMPATIBILITY) as SemanticClass[]).map((cls) => (
              <div key={cls} className="py-2.5 grid grid-cols-12 gap-2 items-baseline">
                <span className="col-span-3 font-mono font-medium text-[#ECE8DF]">{cls}</span>
                <span className="col-span-9 text-[#9A958C]">
                  Subj: <span className="text-[#D6D1C7]">{LITERAL_SUBJECT_COMPATIBILITY[cls].join(', ')}</span>
                  <span className="mx-1.5 text-[#454A54]" aria-hidden="true">·</span>
                  Obj: <span className="text-[#7AA2C7]">{VERB_OBJECT_COMPATIBILITY[cls].join(', ')}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 border border-[#262A32] bg-[#14171B] p-6">
          <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
            Layer 02B · Intentional Cross-Domain Mapping
          </p>
          <h2 className="mt-1 font-serif text-lg font-medium text-[#ECE8DF]">
            Curated Metaphor Bridges
          </h2>
          <p className="mt-1 text-xs text-[#9A958C]">
            When Metaphor Bridge rules are active, constructive generation crosses domain boundaries along shared structural relations.
          </p>

          <div className="mt-4 divide-y divide-[#20242B]">
            {METAPHOR_BRIDGES.map((bridge) => (
              <div key={bridge.id} className="py-3 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[#ECE8DF]">{bridge.name}</span>
                  <span className="font-mono text-[11px] text-[#C29B61] whitespace-nowrap">
                    {bridge.sourceClass} ↔ {bridge.targetClass}
                  </span>
                </div>
                <p className="text-xs text-[#9A958C]">
                  Shared relation: {bridge.sharedRelation}
                </p>
                <p className="font-serif italic text-xs text-[#D6D1C7]">
                  “{bridge.example}”
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Layer 3: Context Atmosphere & Target-Arrow Sarcasm Tester */}
      <section aria-label="Atmosphere and sarcasm polarity tester" className="border border-[#262A32] bg-[#14171B] p-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                Layer 03 · Context Atmosphere
              </p>
              <h2 className="mt-1 font-serif text-lg font-medium text-[#ECE8DF]">
                Atmosphere Framing
              </h2>
            </div>

            <div className="space-y-2">
              {(Object.keys(ATMOSPHERE_BIASES) as Atmosphere[]).map((key) => {
                const active = atmosphere === key;
                const info = ATMOSPHERE_BIASES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeAtmosphere(key)}
                    aria-pressed={active}
                    className={`w-full text-left border p-3 transition-colors ${
                      active
                        ? 'border-[#C29B61] bg-[#C29B61]/10'
                        : 'border-[#262A32] bg-[#0F1114] hover:border-[#3A404D]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#ECE8DF]">{info.label}</p>
                    <p className="mt-0.5 text-xs text-[#9A958C]">{info.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 border-t border-[#262A32] pt-6 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0 space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                Layer 03B · Target-Arrow + Polar-Axis Rule
              </p>
              <h2 className="mt-1 font-serif text-lg font-medium text-[#ECE8DF]">
                Sarcasm Polarity Analyzer
              </h2>
              <p className="mt-1 text-xs text-[#9A958C]">
                Deadpan sarcasm emerges when a high-valence praise predicate targets a low-competence outcome on the Competence/Valence axis (Δ ≥ 1.10).
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sarcasm-pred" className="block text-xs font-medium text-[#9A958C]">
                  Predicate / Modifier
                </label>
                <select
                  id="sarcasm-pred"
                  value={selectedPredWord}
                  onChange={(e) => setSelectedPredWord(e.target.value)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {praiseWords.map((w) => (
                    <option key={w.id} value={w.word}>
                      {w.word} (polarity +{w.polarity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sarcasm-target" className="block text-xs font-medium text-[#9A958C]">
                  Target Noun / Outcome
                </label>
                <select
                  id="sarcasm-target"
                  value={selectedTargetWord}
                  onChange={(e) => setSelectedTargetWord(e.target.value)}
                  className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                >
                  {targetNouns.map((w) => (
                    <option key={w.id} value={w.word}>
                      {w.word} (polarity {w.polarity > 0 ? `+${w.polarity}` : w.polarity})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {targetArrowPreview && (
              <div className="border border-[#262A32] bg-[#0F1114] p-4 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[#C29B61]">
                    {targetArrowPreview.verdict}
                  </span>
                  <span className="font-mono text-xs text-[#ECE8DF] tabular-nums">
                    Polar Divergence Δ = {targetArrowPreview.divergence}
                  </span>
                </div>
                <p className="font-serif text-base text-[#ECE8DF]">
                  “What a {targetArrowPreview.predicate} {targetArrowPreview.target}.”
                </p>
                {/* Polar Axis Scale */}
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-[#9A958C] tabular-nums">
                    <span>-1.0 (Failure)</span>
                    <span>0.0 (Neutral)</span>
                    <span>+1.0 (Praise)</span>
                  </div>
                  <div className="relative h-2 bg-[#1E222A]">
                    <div
                      className="absolute top-0 h-2 w-2 bg-[#E07A68]"
                      style={{ left: `calc(${((targetArrowPreview.targetPolarity + 1) / 2) * 100}% - 4px)` }}
                      title={`Target: ${targetArrowPreview.targetPolarity}`}
                    />
                    <div
                      className="absolute top-0 h-2 w-2 bg-[#6BA37A]"
                      style={{ left: `calc(${((targetArrowPreview.predicatePolarity + 1) / 2) * 100}% - 4px)` }}
                      title={`Predicate: ${targetArrowPreview.predicatePolarity}`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Layer 4: Deterministic Math & Python AST Evaluator */}
      <section aria-label="Deterministic math and Python AST evaluator" className="border border-[#262A32] bg-[#14171B] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#262A32] pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
              Layer 04 · Safe Recursive-Descent AST Core (Zero eval)
            </p>
            <h2 className="mt-1 font-serif text-lg font-medium text-[#ECE8DF]">
              Deterministic Math & Python Complexity Workbench
            </h2>
          </div>

          <div className="flex flex-wrap border border-[#2C313A] bg-[#0F1114] p-0.5">
            <button
              type="button"
              onClick={() => setAstTab('math')}
              aria-pressed={astTab === 'math'}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                astTab === 'math' ? 'bg-[#1D222B] text-[#ECE8DF]' : 'text-[#9A958C] hover:text-[#ECE8DF]'
              }`}
            >
              Arithmetic & Linear Equations
            </button>
            <button
              type="button"
              onClick={() => setAstTab('python')}
              aria-pressed={astTab === 'python'}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                astTab === 'python' ? 'bg-[#1D222B] text-[#ECE8DF]' : 'text-[#9A958C] hover:text-[#ECE8DF]'
              }`}
            >
              Python Loop Big-O
            </button>
            <button
              type="button"
              onClick={() => setAstTab('trace')}
              aria-pressed={astTab === 'trace'}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                astTab === 'trace' ? 'bg-[#1D222B] text-[#ECE8DF]' : 'text-[#9A958C] hover:text-[#ECE8DF]'
              }`}
            >
              Execution Trace
            </button>
          </div>
        </div>

        {astTab === 'trace' ? (
          <div className="mt-5 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-[#9A958C]">Presets:</span>
                {TRACE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setTraceInput(preset.code);
                      setTraceCursor(0);
                    }}
                    className="text-[#C29B61] hover:underline"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div>
                <label htmlFor="ast-trace-input" className="block text-xs font-medium text-[#9A958C] mb-1">
                  Safe Imperative Snippet (max {MAX_LOOP_ITERS} loop iterations · {MAX_TRACE_STEPS} steps · {MAX_CALL_DEPTH} call depth · {MAX_LIST_LENGTH} list items · {MAX_DICT_KEYS} dict keys)
                </label>
                <textarea
                  id="ast-trace-input"
                  rows={7}
                  value={traceInput}
                  onChange={(e) => {
                    setTraceInput(e.target.value);
                    setTraceCursor(0);
                  }}
                  className="w-full border border-[#2C313A] bg-[#0F1114] px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                />
              </div>
              {traceResult.ast && (
                <div className="border border-[#262A32] bg-[#0F1114] p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-1.5">
                    Parsed Program AST
                  </p>
                  <ParseTreeView node={traceResult.ast} />
                </div>
              )}
            </div>

            <div className="lg:col-span-6 border border-[#262A32] bg-[#0F1114] p-4 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262A32] pb-2.5">
                <span className="text-xs font-medium text-[#9A958C]">
                  {traceResult.ok ? 'Deterministic Frame Stepper' : 'Tracer Diagnostic'}
                </span>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    traceResult.ok ? 'text-[#6BA37A]' : 'text-[#E07A68]'
                  }`}
                >
                  {traceResult.ok
                    ? `${traceResult.steps.length} step${traceResult.steps.length === 1 ? '' : 's'}${traceResult.truncated ? ' (capped)' : ''}`
                    : 'Syntax / Runtime Error'}
                </span>
              </div>

              {!traceResult.ok && (
                <p className="font-mono text-xs text-[#E07A68] break-words">
                  {traceResult.error}
                </p>
              )}

              {traceResult.steps.length > 0 && currentStep && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#ECE8DF] tabular-nums">
                      Step {currentStep.stepNumber} / {traceResult.steps.length} · Line {currentStep.lineNo}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTraceCursor(0)}
                        disabled={clampedCursor === 0}
                        className="border border-[#2C313A] px-2 py-1 text-[11px] font-mono text-[#D6D1C7] disabled:opacity-40 hover:border-[#C29B61]"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setTraceCursor((c) => Math.max(0, c - 1))}
                        disabled={clampedCursor === 0}
                        className="border border-[#2C313A] px-2 py-1 text-[11px] font-mono text-[#D6D1C7] disabled:opacity-40 hover:border-[#C29B61]"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => setTraceCursor((c) => Math.min(traceResult.steps.length - 1, c + 1))}
                        disabled={clampedCursor >= traceResult.steps.length - 1}
                        className="border border-[#2C313A] px-2 py-1 text-[11px] font-mono text-[#D6D1C7] disabled:opacity-40 hover:border-[#C29B61]"
                      >
                        Next
                      </button>
                      <button
                        type="button"
                        onClick={() => setTraceCursor(traceResult.steps.length - 1)}
                        disabled={clampedCursor >= traceResult.steps.length - 1}
                        className="border border-[#2C313A] px-2 py-1 text-[11px] font-mono text-[#D6D1C7] disabled:opacity-40 hover:border-[#C29B61]"
                      >
                        End
                      </button>
                    </div>
                  </div>

                  <div className="border border-[#262A32] bg-[#14171B] px-3 py-2 font-mono text-xs text-[#C29B61] break-words">
                    {currentStep.statement}
                    {currentStep.branchTaken !== undefined && (
                      <span className="ml-2 text-[#7AA2C7]">→ {String(currentStep.branchTaken)}</span>
                    )}
                    {currentStep.output !== undefined && (
                      <span className="ml-2 text-[#6BA37A]">→ stdout: {currentStep.output}</span>
                    )}
                  </div>

                  {currentStep.callStack && currentStep.callStack.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                      <span className="uppercase tracking-wider text-[#9A958C] mr-1">
                        Call Stack ({currentStep.callStack.length}/{MAX_CALL_DEPTH}):
                      </span>
                      {currentStep.callStack.map((frame, i) => (
                        <span key={`${frame}-${i}`} className="inline-flex items-center gap-1.5">
                          {i > 0 && <span className="text-[#454A54]" aria-hidden="true">→</span>}
                          <span
                            className={
                              i === currentStep.callStack!.length - 1
                                ? 'text-[#ECE8DF] underline decoration-[#C29B61]/70 underline-offset-2'
                                : 'text-[#78746C]'
                            }
                          >
                            {frame}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-1.5">
                      Memory State at Step {currentStep.stepNumber}
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse font-mono">
                        <thead>
                          <tr className="border-b border-[#262A32] text-[#9A958C]">
                            <th className="py-1.5 pr-4 font-medium">Variable</th>
                            <th className="py-1.5 font-medium text-right">Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#20242B]">
                          {Object.entries(currentStep.env).map(([k, v]) => {
                            const isChanged = k === currentStep.changedVar;
                            return (
                              <tr key={k} className={isChanged ? 'bg-[#C29B61]/10' : ''}>
                                <td className="py-1.5 pr-4 text-[#ECE8DF]">{k}</td>
                                <td className={`py-1.5 text-right tabular-nums ${isChanged ? 'text-[#C29B61] font-semibold' : 'text-[#D6D1C7]'}`}>
                                  {formatProgramValue(v)}
                                </td>
                              </tr>
                            );
                          })}
                          {Object.keys(currentStep.env).length === 0 && (
                            <tr>
                              <td colSpan={2} className="py-2 text-[#78746C]">
                                (empty environment)
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {traceResult.outputs.length > 0 && (
                    <div className="border-t border-[#262A32] pt-3">
                      <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-1">
                        Final Stdout
                      </p>
                      <p className="font-mono text-xs text-[#6BA37A]">
                        {traceResult.outputs.join(' · ')}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-3">
            {astTab === 'math' ? (
              <>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-[#9A958C]">Presets:</span>
                  {MATH_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMathInput(preset)}
                      className="font-mono text-[#C29B61] hover:underline"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div>
                  <label htmlFor="ast-math-input" className="block text-xs font-medium text-[#9A958C] mb-1">
                    Expression or Linear Equation
                  </label>
                  <input
                    id="ast-math-input"
                    type="text"
                    value={mathInput}
                    onChange={(e) => setMathInput(e.target.value)}
                    className="w-full border border-[#2C313A] bg-[#0F1114] px-3.5 py-2.5 font-mono text-sm text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-[#9A958C]">Presets:</span>
                  {PYTHON_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPythonInput(preset.code)}
                      className="text-[#C29B61] hover:underline"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div>
                  <label htmlFor="ast-python-input" className="block text-xs font-medium text-[#9A958C] mb-1">
                    Python Function / Loop Snippet
                  </label>
                  <textarea
                    id="ast-python-input"
                    rows={7}
                    value={pythonInput}
                    onChange={(e) => setPythonInput(e.target.value)}
                    className="w-full border border-[#2C313A] bg-[#0F1114] px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-6 border border-[#262A32] bg-[#0F1114] p-4 space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#262A32] pb-2.5">
              <span className="text-xs font-medium text-[#9A958C]">
                {activeAstResult.verified ? 'Verified Output' : 'Parser Diagnostic'}
              </span>
              <span
                className={`font-mono text-base font-semibold tabular-nums ${
                  activeAstResult.verified ? 'text-[#6BA37A]' : 'text-[#E07A68]'
                }`}
              >
                {activeAstResult.result}
              </span>
            </div>

            {activeAstResult.steps.length > 0 && (
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-1.5">
                  Reduction Trace
                </p>
                <ol className="space-y-1 font-mono text-xs text-[#D6D1C7]">
                  {activeAstResult.steps.map((s, i) => (
                    <li key={i}>
                      {i + 1}. {s}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {activeAstResult.ast && (
              <div className="border-t border-[#262A32] pt-3">
                <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-1.5">
                  Abstract Syntax Tree
                </p>
                <ParseTreeView node={activeAstResult.ast} />
              </div>
            )}
          </div>
        </div>
        )}
      </section>
    </div>
  );
}
