import { useEffect, useState } from 'react';
import { Check, Copy, Download, Play } from 'lucide-react';
import { formatSamplesAsJsonl, generateSyntheticBatch } from '../engine/babelGenerator';
import { computeBatchDiversityMetrics } from '../engine/factLedger';
import { LOGIC_TREE, LOGIC_TREE_ORDER } from '../engine/logicTree';
import { ATMOSPHERE_BIASES } from '../engine/rules';
import { RULE_FAMILY_LABELS } from './ExplorerView';
import type {
  ArabicRootEntry,
  Atmosphere,
  LogicDomainFocus,
  RuleFamily,
  SyntheticSample,
  WordEntry,
} from '../engine/types';

interface BatchExportViewProps {
  pool: WordEntry[];
  arabicRoots: ArabicRootEntry[];
  atmosphere: Atmosphere;
  logicFocus: LogicDomainFocus;
  activeRules: RuleFamily[];
  onChangeAtmosphere: (next: Atmosphere) => void;
  onChangeLogicFocus: (next: LogicDomainFocus) => void;
  onToggleRule: (rule: RuleFamily) => void;
}

export function BatchExportView({
  pool,
  arabicRoots,
  atmosphere,
  logicFocus,
  activeRules,
  onChangeAtmosphere,
  onChangeLogicFocus,
  onToggleRule,
}: BatchExportViewProps) {
  const [batchSize, setBatchSize] = useState<number>(12);
  const [baseSeed, setBaseSeed] = useState<number>(4201);
  const [samples, setSamples] = useState<SyntheticSample[]>(() =>
    generateSyntheticBatch(12, pool, arabicRoots, atmosphere, activeRules, 4201, logicFocus)
  );
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    const clampedCount = Math.min(200, Math.max(1, batchSize));
    setSamples(generateSyntheticBatch(clampedCount, pool, arabicRoots, atmosphere, activeRules, baseSeed, logicFocus));
  }, [pool, arabicRoots, atmosphere, logicFocus, activeRules, batchSize, baseSeed]);

  const jsonlOutput = formatSamplesAsJsonl(samples);
  const metrics = computeBatchDiversityMetrics(samples);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedCount = Math.min(200, Math.max(1, batchSize));
    const nextSamples = generateSyntheticBatch(
      clampedCount,
      pool,
      arabicRoots,
      atmosphere,
      activeRules,
      baseSeed,
      logicFocus
    );
    setSamples(nextSamples);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!jsonlOutput) return;
    await navigator.clipboard.writeText(jsonlOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonlOutput], { type: 'application/jsonl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `babellogic_${atmosphere}_${samples.length}.jsonl`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#262A32] pb-5">
        <h1 className="font-serif text-2xl font-semibold text-[#ECE8DF]">
          Batch Synthetic Data Generator & JSONL Export
        </h1>
        <p className="mt-1 text-sm text-[#9A958C] max-w-2xl">
          Generate deduplicated, rule-labeled training samples directly from your active Word Pool and export them as JSONL with prompt, completion, reasoning trace, coordinate address, rules enforced, and atmosphere.
        </p>
      </div>

      {/* Configuration Form */}
      <form
        onSubmit={handleGenerate}
        className="border border-[#262A32] bg-[#14171B] p-6 space-y-5"
      >
        <div>
          <p className="text-xs font-medium text-[#9A958C] mb-2">
            Rule Families to Include
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Rule families for batch generation">
            {(Object.keys(RULE_FAMILY_LABELS) as RuleFamily[]).map((rule) => {
              const active = activeRules.includes(rule);
              return (
                <button
                  key={rule}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleRule(rule)}
                  className={`border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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

        <div className="grid gap-4 border-t border-[#262A32] pt-5 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div>
            <label htmlFor="batch-stem" className="block text-xs font-medium text-[#9A958C]">
              Logical Stem Focus
            </label>
            <select
              id="batch-stem"
              value={logicFocus}
              onChange={(e) => onChangeLogicFocus(e.target.value as LogicDomainFocus)}
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
            >
              <option value="all">All Stems</option>
              {LOGIC_TREE_ORDER.map((stemId) => (
                <option key={stemId} value={stemId}>
                  {LOGIC_TREE[stemId].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="batch-atmosphere" className="block text-xs font-medium text-[#9A958C]">
              Atmosphere
            </label>
            <select
              id="batch-atmosphere"
              value={atmosphere}
              onChange={(e) => onChangeAtmosphere(e.target.value as Atmosphere)}
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
            >
              {(Object.keys(ATMOSPHERE_BIASES) as Atmosphere[]).map((k) => (
                <option key={k} value={k}>
                  {ATMOSPHERE_BIASES[k].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="batch-count" className="block text-xs font-medium text-[#9A958C]">
              Sample Count (1–200)
            </label>
            <input
              id="batch-count"
              type="number"
              min={1}
              max={200}
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="batch-seed" className="block text-xs font-medium text-[#9A958C]">
              Base Seed
            </label>
            <input
              id="batch-seed"
              type="number"
              value={baseSeed}
              onChange={(e) => setBaseSeed(Number(e.target.value))}
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-3 py-2 font-mono text-xs text-[#ECE8DF] tabular-nums focus:border-[#C29B61] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-[#C29B61] px-4 py-2 text-xs font-semibold text-[#111316] hover:bg-[#D1AC74] transition-colors whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Generate Batch
          </button>
        </div>
      </form>

      {/* Honest Batch Diversity & Grounding Audit */}
      <section aria-label="Batch diversity metrics" className="border border-[#262A32] bg-[#14171B] p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#22262E] pb-3">
          <h2 className="font-serif text-base font-medium text-[#ECE8DF]">
            Dataset Diversity & Grounding Audit
          </h2>
          <span className="font-mono text-[11px] text-[#8C877E] tabular-nums">
            {metrics.uniqueDomains}/{metrics.totalDomains} stems covered
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div>
            <dt className="text-[11px] text-[#9A958C]">Unique Skeletons</dt>
            <dd className="mt-0.5 font-mono text-base text-[#ECE8DF] tabular-nums">
              {metrics.uniqueSkeletons}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#9A958C]">Duplicate Triples</dt>
            <dd
              className={`mt-0.5 font-mono text-base tabular-nums ${
                metrics.duplicateTripleRatePercent > 25 ? 'text-[#D67C6C]' : 'text-[#C29B61]'
              }`}
            >
              {metrics.duplicateTripleRatePercent}%
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#9A958C]">Law / AST Verified</dt>
            <dd className="mt-0.5 font-mono text-base text-[#6BA37A] tabular-nums">
              {metrics.derivedRatioPercent}%
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#9A958C]">Cross-Branch</dt>
            <dd className="mt-0.5 font-mono text-base text-[#7AA2C7] tabular-nums">
              {metrics.crossBranchRatePercent}%
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#9A958C]">Counterfactuals</dt>
            <dd className="mt-0.5 font-mono text-base text-[#ECE8DF] tabular-nums">
              {metrics.taskTypeCounts.counterfactual}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-[#22262E] pt-3 font-mono text-[11px] text-[#9A958C] tabular-nums">
          <span>prose: {metrics.taskTypeCounts.prose}</span>
          <span>law_derivation: {metrics.taskTypeCounts.law_derivation}</span>
          <span>counterfactual: {metrics.taskTypeCounts.counterfactual}</span>
          <span>ast_derivation: {metrics.taskTypeCounts.ast_derivation}</span>
          {metrics.taskTypeCounts.metaphor > 0 && <span>metaphor: {metrics.taskTypeCounts.metaphor}</span>}
          {metrics.taskTypeCounts.sarcasm > 0 && <span>sarcasm: {metrics.taskTypeCounts.sarcasm}</span>}
          {metrics.taskTypeCounts.arabic_root > 0 && <span>arabic_root: {metrics.taskTypeCounts.arabic_root}</span>}
        </div>
      </section>

      {/* Output Preview & Export Actions */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <section aria-label="Generated sample records" className="min-w-0 lg:col-span-7 border border-[#262A32] bg-[#14171B] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#262A32] pb-3">
            <h2 className="font-serif text-lg font-medium text-[#ECE8DF]">
              Generated Samples
            </h2>
            <span className="font-mono text-xs text-[#9A958C] tabular-nums">
              {samples.length} unique records
            </span>
          </div>

          <div className="divide-y divide-[#20242B]">
            {samples.map((s, idx) => (
              <div key={s.id} className="py-4 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#C29B61]">
                    <span className="font-mono tabular-nums mr-2">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {s.task_type ? s.task_type.replace('_', ' ') : RULE_FAMILY_LABELS[s.rule_family]} · [{s.modality.toUpperCase()}]
                  </span>
                  <span className="font-mono text-[11px] text-[#9A958C] tabular-nums">
                    {s.coordinate_address}
                  </span>
                </div>
                <p className="text-xs text-[#9A958C] break-words">{s.prompt}</p>
                <p className="font-serif text-sm text-[#ECE8DF] break-words">{s.completion}</p>
                <p className="font-mono text-[11px] text-[#7AA2C7] leading-relaxed break-words">
                  {s.reasoning_trace}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="JSONL export preview" className="min-w-0 lg:col-span-5 border border-[#262A32] bg-[#14171B] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262A32] pb-3">
            <h2 className="font-serif text-lg font-medium text-[#ECE8DF] whitespace-nowrap">
              JSONL Payload
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 border border-[#2C313A] bg-[#191D23] px-3 py-1.5 text-xs font-medium text-[#ECE8DF] hover:border-[#C29B61] transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#6BA37A]" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy JSONL
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 border border-[#C29B61]/60 bg-[#C29B61]/15 px-3 py-1.5 text-xs font-medium text-[#EFE6D5] hover:bg-[#C29B61]/25 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#C29B61]" aria-hidden="true" />
                Download .jsonl
              </button>
            </div>
          </div>

          <pre className="w-full max-w-full max-h-[540px] overflow-auto border border-[#262A32] bg-[#0F1114] p-3.5 font-mono text-[11px] leading-relaxed text-[#D6D1C7]">
            {jsonlOutput}
          </pre>
        </section>
      </div>
    </div>
  );
}
