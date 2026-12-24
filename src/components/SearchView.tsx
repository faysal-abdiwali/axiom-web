import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Compass, Search } from 'lucide-react';
import { ParseTreeView } from './ParseTreeView';
import type { ReverseLookupResult, RuleFamily } from '../engine/types';

export const RULE_FAMILY_LABELS: Record<RuleFamily, string> = {
  literal_grammar: 'Literal Grammar',
  metaphor_bridge: 'Metaphor Bridge',
  sarcasm_polarity: 'Sarcasm Polarity',
  arabic_roots: 'Arabic Roots',
  math_python_ast: 'Math & Python AST',
};

const SEARCH_EXAMPLES = [
  {
    label: 'Sarcasm Polarity',
    text: 'What a brilliant outage that flawlessly celebrates the afternoon.',
  },
  {
    label: 'Metaphor Bridge',
    text: 'The recursive kernel remembers the ancient root.',
  },
  {
    label: 'Linear Equation',
    text: '3 * (x + 4) = 27',
  },
  {
    label: 'Arabic Root',
    text: 'كَتَبَ الكَاتِب مَكْتُوب.',
  },
];

interface SearchViewProps {
  reverseResult: ReverseLookupResult | null;
  onReverseLookup: (sentence: string) => void;
  onJumpToReverseResult: () => void;
}

export function SearchView({
  reverseResult,
  onReverseLookup,
  onJumpToReverseResult,
}: SearchViewProps) {
  const [lookupInput, setLookupInput] = useState<string>(
    reverseResult?.input ?? 'What a brilliant outage that flawlessly celebrates the afternoon.'
  );
  const [lookupError, setLookupError] = useState<string>('');
  const [showProof, setShowProof] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) {
      setLookupError('Enter an English sentence, equation, Arabic phrase, or Python loop to locate.');
      return;
    }
    setLookupError('');
    onReverseLookup(lookupInput);
  };

  return (
    <div className="mx-auto max-w-[720px] space-y-8 py-4">
      <div className="text-center space-y-2">
        <h1 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-[#ECE8DF]">
          Search the Library
        </h1>
        <p className="text-sm text-[#9A958C]">
          Locate the deterministic shelf and page for any rule-governed sentence, Arabic root phrase, equation, or Python loop.
        </p>
      </div>

      <section aria-label="Search the Library form" className="border border-[#262A32] bg-[#14171B] p-6 sm:p-8 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor="library-search-input" className="sr-only">
            Sentence or expression to locate in the Library of Babel
          </label>
          <textarea
            id="library-search-input"
            rows={3}
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Enter a sentence, linear equation (3 * (x + 4) = 27), Arabic script, or Python loop..."
            className="w-full border border-[#2C313A] bg-[#0F1114] px-4 py-3 font-serif text-base text-[#ECE8DF] placeholder:text-[#5F5B54] focus:border-[#C29B61] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[#78746C]">Examples:</span>
              {SEARCH_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setLookupInput(ex.text);
                    setLookupError('');
                    onReverseLookup(ex.text);
                  }}
                  className="text-[#C29B61] hover:underline whitespace-nowrap"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-[#C29B61] px-5 py-2 text-xs font-semibold text-[#111316] hover:bg-[#D1AC74] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#ECE8DF]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Find Coordinate
            </button>
          </div>
        </form>

        {lookupError && (
          <p className="text-xs text-[#E07A68]" role="alert">
            {lookupError}
          </p>
        )}
      </section>

      {reverseResult && (
        <section aria-label="Search coordinate result" className="border border-[#262A32] bg-[#14171B] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#22262E] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#9A958C]">
                Exact Coordinate · {RULE_FAMILY_LABELS[reverseResult.detectedRuleFamily]}
              </p>
              <p className="mt-1 font-mono text-lg font-medium text-[#ECE8DF] tabular-nums">
                {reverseResult.addressString}
              </p>
            </div>
            <button
              type="button"
              onClick={onJumpToReverseResult}
              className="inline-flex items-center gap-2 border border-[#C29B61]/60 bg-[#C29B61]/15 px-4 py-2 text-xs font-medium text-[#EFE6D5] hover:bg-[#C29B61]/25 transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="h-3.5 w-3.5 text-[#C29B61]" aria-hidden="true" />
              Open Volume Page
            </button>
          </div>

          <p className="font-serif text-base leading-relaxed text-[#ECE8DF]">
            “{reverseResult.input}”
          </p>

          <p className="text-sm text-[#9A958C] leading-relaxed">
            {reverseResult.semanticAnalysis}
          </p>

          {reverseResult.astResult && (
            <div className="border border-[#262A32] bg-[#0F1114] p-4 font-mono text-xs">
              <p className="text-[#6BA37A] font-medium">
                Verified Result: {reverseResult.astResult.result}
              </p>
            </div>
          )}

          {reverseResult.targetArrow && (
            <div className="border border-[#262A32] bg-[#0F1114] p-4 text-xs">
              <span className="font-medium text-[#C29B61]">{reverseResult.targetArrow.verdict}</span>
              <span className="mx-2 text-[#454A54]" aria-hidden="true">·</span>
              <span className="font-mono text-[#D6D1C7] tabular-nums">
                {reverseResult.targetArrow.predicate} ({reverseResult.targetArrow.predicatePolarity > 0 ? '+' : ''}
                {reverseResult.targetArrow.predicatePolarity}) → {reverseResult.targetArrow.target} ({reverseResult.targetArrow.targetPolarity}) · Δ = {reverseResult.targetArrow.divergence}
              </span>
            </div>
          )}

          <div className="border-t border-[#22262E] pt-4">
            <button
              type="button"
              onClick={() => setShowProof((v) => !v)}
              aria-expanded={showProof}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A958C] hover:text-[#ECE8DF] transition-colors"
            >
              {showProof ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {showProof ? 'Hide Parse Tree & Rule Lineage' : 'Inspect Parse Tree & Rule Lineage'}
            </button>

            {showProof && (
              <div className="mt-4 grid gap-6 sm:grid-cols-2 border-t border-[#22262E] pt-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-2">
                    Rules Enforced
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#D6D1C7]">
                    {reverseResult.rulesTraced.map((rule, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <ArrowRight className="h-3 w-3 mt-0.5 shrink-0 text-[#C29B61]" aria-hidden="true" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#9A958C] mb-2">
                    Parse Tree
                  </p>
                  <ParseTreeView node={reverseResult.parseTree} />
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
