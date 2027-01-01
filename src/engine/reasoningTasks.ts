import { analyzePythonComplexity, evaluateMathOrEquation } from './astEvaluator';
import {
  evaluateForceAccelerationLaw,
  evaluateKineticEnergyLaw,
  evaluateMolarConcentrationLaw,
  evaluateOhmsLaw,
} from './laws';
import { formatLogicLineage } from './logicTree';
import { formatProgramValue, traceProgramExecution } from './programTracer';
import { createRng, hashString32, pick } from './prng';
import type {
  Atmosphere,
  LogicDomain,
  LogicDomainFocus,
  SyntheticSample,
} from './types';

function roundDisp(n: number): string {
  if (!Number.isFinite(n)) return 'undefined';
  if (Number.isInteger(n)) return String(n);
  if (Math.abs(n) >= 100) return String(Number(n.toFixed(1)));
  if (Math.abs(n) >= 1) return String(Number(n.toFixed(2)));
  return String(Number(n.toFixed(4)));
}

function makeSample(opts: {
  idx: number;
  domain: LogicDomain;
  ruleFamily: 'literal_grammar' | 'math_python_ast';
  addressString: string;
  atmosphere: Atmosphere;
  prompt: string;
  completion: string;
  skeleton: string;
  lawTag: string;
  steps: string[];
  triple: string;
  taskType: 'ast_derivation' | 'law_derivation' | 'counterfactual';
}): SyntheticSample {
  const lineage = formatLogicLineage(opts.domain);
  return {
    id: `sample_${opts.idx + 1}`,
    prompt: opts.prompt,
    completion: opts.completion,
    reasoning_trace: [
      'Modality: [FACT]',
      `Logic Lineage: ${lineage}`,
      `Skeleton: ${opts.skeleton}`,
      `Semantic Path: [${opts.triple.split('|')[0]}:${opts.domain}] --(${opts.lawTag})--> [${opts.triple.split('|')[2]}]`,
      `Layer 3 Law: ${opts.lawTag}`,
      ...opts.steps,
    ].join(' ; '),
    coordinate_address: opts.addressString,
    rules_enforced: [`Layer 3 Law: ${opts.lawTag}`, 'AST Verified Computation'],
    rule_family: opts.ruleFamily,
    logic_domain: opts.domain,
    logic_lineage: lineage,
    modality: 'fact',
    atmosphere: opts.atmosphere,
    task_type: opts.taskType,
    semantic_triple: opts.triple,
  };
}

/**
 * Multi-step single-variable linear algebra problem verified by the
 * recursive-descent AST equation solver (zero eval).
 */
export function generateLinearAlgebraTask(
  idx: number,
  seed: number,
  addressString: string,
  atmosphere: Atmosphere
): SyntheticSample | null {
  const rng = createRng(seed ^ hashString32(`alg_${idx}`));
  const varName = pick(['x', 'y', 'n', 'k'], rng);
  const form = pick(['ax_plus_b', 'ax_minus_b', 'a_paren'] as const, rng);
  const a = Math.floor(rng() * 7 + 2);
  const xTrue = Math.floor(rng() * 11 + 2);

  let equation = '';
  let manualSteps: string[] = [];
  if (form === 'ax_plus_b') {
    const b = Math.floor(rng() * 18 + 3);
    const c = a * xTrue + b;
    equation = `${a}${varName} + ${b} = ${c}`;
    manualSteps = [
      `Subtract ${b} from both sides → ${a}${varName} = ${c - b}`,
      `Divide both sides by ${a} → ${varName} = ${xTrue}`,
    ];
  } else if (form === 'ax_minus_b') {
    const b = Math.floor(rng() * 12 + 2);
    const c = a * xTrue - b;
    equation = `${a}${varName} - ${b} = ${c}`;
    manualSteps = [
      `Add ${b} to both sides → ${a}${varName} = ${c + b}`,
      `Divide both sides by ${a} → ${varName} = ${xTrue}`,
    ];
  } else {
    const d = Math.floor(rng() * 6 + 1);
    const c = a * (xTrue + d);
    equation = `${a}(${varName} + ${d}) = ${c}`;
    manualSteps = [
      `Divide both sides by ${a} → ${varName} + ${d} = ${xTrue + d}`,
      `Subtract ${d} from both sides → ${varName} = ${xTrue}`,
    ];
  }

  const ast = evaluateMathOrEquation(equation);
  if (!ast.verified || ast.result !== `${varName} = ${xTrue}`) return null;

  return makeSample({
    idx,
    domain: 'mathematics',
    ruleFamily: 'math_python_ast',
    addressString,
    atmosphere,
    prompt: `Solve the linear equation step-by-step for ${varName}: ${equation}`,
    completion: `${varName} = ${xTrue} (verified by AST: ${ast.result}).`,
    skeleton: `MULTI_STEP_LINEAR_SOLVE(${form})`,
    lawTag: 'law_linear_algebra',
    steps: [...manualSteps, ...ast.steps],
    triple: `eq(${equation.replace(/\s+/g, '')})|solves_for|${varName}=${xTrue}`,
    taskType: 'ast_derivation',
  });
}

/**
 * Multi-premise classical propositional logic chain:
 * - hypothetical_syllogism: (p → q) ∧ (q → r) ∧ p ⊢ r
 * - disjunctive_syllogism: (p ∨ q) ∧ ¬p ⊢ q
 * - de_morgan: ¬(p ∧ q) ⇔ (¬p ∨ ¬q)
 */
export function generateMultiPremiseLogicTask(
  idx: number,
  seed: number,
  addressString: string,
  atmosphere: Atmosphere
): SyntheticSample {
  const rng = createRng(seed ^ hashString32(`logic_chain_${idx}`));
  const rule = pick(
    ['hypothetical_syllogism', 'disjunctive_syllogism', 'de_morgan'] as const,
    rng
  );
  const p = rng() > 0.35;
  const q = rng() > 0.45;
  const impPQ = rng() > 0.25;
  const impQR = rng() > 0.25;

  if (rule === 'hypothetical_syllogism') {
    const chainValid = impPQ && impQR;
    const entailsR = chainValid && p;
    const verdict = entailsR
      ? 'r is entailed (true) via hypothetical syllogism + modus ponens.'
      : chainValid
      ? '(p → r) holds, though r is not forced true because p = false.'
      : 'Chain broken: at least one conditional premise is false, so r is undetermined.';
    return makeSample({
      idx,
      domain: 'logic',
      ruleFamily: 'literal_grammar',
      addressString,
      atmosphere,
      prompt: `Given p = ${String(p)}, (p → q) = ${String(impPQ)}, and (q → r) = ${String(impQR)}, determine whether r is logically entailed.`,
      completion: verdict,
      skeleton: 'MULTI_PREMISE_LOGIC(hypothetical_syllogism)',
      lawTag: 'law_logic_deduction',
      steps: [
        `Premise check: (p→q)=${String(impPQ)} ∧ (q→r)=${String(impQR)} → chain=${String(chainValid)}`,
        `Apply modus ponens with p=${String(p)} → entails_r=${String(entailsR)}`,
      ],
      triple: `logic_chain(p=${String(p)},pq=${String(impPQ)},qr=${String(impQR)})|entails_r|${String(entailsR)}`,
      taskType: 'law_derivation',
    });
  }

  if (rule === 'disjunctive_syllogism') {
    const disj = p || q;
    const entailsQ = disj && !p;
    const completion = entailsQ
      ? 'q is entailed (true): (p ∨ q) holds and p is false.'
      : disj
      ? 'q is not forced by disjunctive syllogism because p = true already satisfies (p ∨ q).'
      : 'Disjunction (p ∨ q) is false; neither disjunct holds.';
    return makeSample({
      idx,
      domain: 'logic',
      ruleFamily: 'literal_grammar',
      addressString,
      atmosphere,
      prompt: `Apply disjunctive syllogism to (p ∨ q) given p = ${String(p)} and (p ∨ q) = ${String(disj)}. Is q forced true?`,
      completion,
      skeleton: 'MULTI_PREMISE_LOGIC(disjunctive_syllogism)',
      lawTag: 'law_logic_deduction',
      steps: [
        `Evaluate (p ∨ q) = ${String(disj)}, ¬p = ${String(!p)}`,
        `Conclusion: entails_q = ${String(entailsQ)}`,
      ],
      triple: `logic_disj(p=${String(p)},disj=${String(disj)})|entails_q|${String(entailsQ)}`,
      taskType: 'law_derivation',
    });
  }

  const lhs = !(p && q);
  const rhs = !p || !q;
  return makeSample({
    idx,
    domain: 'logic',
    ruleFamily: 'literal_grammar',
    addressString,
    atmosphere,
    prompt: `Verify De Morgan's Law ¬(p ∧ q) ⇔ (¬p ∨ ¬q) for truth assignment p = ${String(p)}, q = ${String(q)}.`,
    completion: `Both sides evaluate to ${String(lhs)}; equivalence holds (${String(lhs === rhs)}).`,
    skeleton: 'MULTI_PREMISE_LOGIC(de_morgan)',
    lawTag: 'law_logic_deduction',
    steps: [
      `LHS: ¬(${String(p)} ∧ ${String(q)}) = ¬(${String(p && q)}) = ${String(lhs)}`,
      `RHS: (¬${String(p)} ∨ ¬${String(q)}) = (${String(!p)} ∨ ${String(!q)}) = ${String(rhs)}`,
    ],
    triple: `logic_demorgan(p=${String(p)},q=${String(q)})|equivalent|${String(lhs)}`,
    taskType: 'law_derivation',
  });
}

/**
 * Two-step chained STEM law derivation (composition of real laws in laws.ts):
 * - physics_force_to_ke: F, m -> a -> v = a*t -> KE = 0.5*m*v^2
 * - circuit_energy: V, R -> I, P -> E = P*t
 * - dilution_conservation: n, V1 -> M1 -> dilute to V2 -> M2 (check M1*V1 = M2*V2)
 */
export function generateChainedStemLawTask(
  idx: number,
  seed: number,
  addressString: string,
  atmosphere: Atmosphere,
  logicFocus: LogicDomainFocus = 'all'
): SyntheticSample | null {
  const rng = createRng(seed ^ hashString32(`chain_law_${idx}`));
  const candidates: Array<'physics_force_to_ke' | 'circuit_energy' | 'dilution_conservation'> =
    logicFocus === 'physics'
      ? ['physics_force_to_ke']
      : logicFocus === 'artifact'
      ? ['circuit_energy']
      : logicFocus === 'chemistry'
      ? ['dilution_conservation']
      : ['physics_force_to_ke', 'circuit_energy', 'dilution_conservation'];

  const kind = pick(candidates, rng);

  if (kind === 'physics_force_to_ke') {
    const m = Math.floor(rng() * 5 + 2);
    const aTarget = Math.floor(rng() * 4 + 2);
    const f = m * aTarget;
    const t = Math.floor(rng() * 4 + 2);
    const accRes = evaluateForceAccelerationLaw({ force_n: f, mass_kg: m });
    const a = Number(accRes?.outputs[0]?.value);
    const vRes = evaluateMathOrEquation(`${a} * ${t}`);
    const v = Number(vRes.result);
    const keRes = evaluateKineticEnergyLaw({ mass_kg: m, velocity_m_s: v });
    const ke = Number(keRes?.outputs[0]?.value);
    if (!accRes || !keRes || !Number.isFinite(ke)) return null;

    return makeSample({
      idx,
      domain: 'physics',
      ruleFamily: 'literal_grammar',
      addressString,
      atmosphere,
      prompt: `Two-step derivation: net force F = ${f} N accelerates a ${m} kg body from rest for t = ${t} s. First find acceleration, then final speed and kinetic energy.`,
      completion: `Acceleration a = ${roundDisp(a)} m/s², final speed v = ${roundDisp(v)} m/s, kinetic energy KE = ${roundDisp(ke)} J.`,
      skeleton: 'CHAINED_LAW(force_accel → kinematics → kinetic_energy)',
      lawTag: 'law_kinetic_energy',
      steps: [
        `Step 1 (law_force_acceleration): ${accRes.formula}`,
        `Step 2 (v = a * t): ${vRes.steps.join(' | ')}`,
        `Step 3 (law_kinetic_energy): ${keRes.formula}`,
      ],
      triple: `chain_ke(f=${f},m=${m},t=${t})|ke_j|${roundDisp(ke)}`,
      taskType: 'law_derivation',
    });
  }

  if (kind === 'circuit_energy') {
    const v = pick([6, 12, 24], rng);
    const r = pick([2, 3, 4, 6, 8], rng);
    const t = pick([5, 10, 15, 20], rng);
    const ohm = evaluateOhmsLaw({ voltage_v: v, resistance_ohm: r });
    const current = Number(ohm?.outputs.find((o) => o.capability === 'current_a')?.value);
    const power = Number(ohm?.outputs.find((o) => o.capability === 'power_w')?.value);
    const energyRes = evaluateMathOrEquation(`${power} * ${t}`);
    const energy = Number(energyRes.result);
    if (!ohm || !Number.isFinite(energy)) return null;

    return makeSample({
      idx,
      domain: 'artifact',
      ruleFamily: 'literal_grammar',
      addressString,
      atmosphere,
      prompt: `Two-step circuit derivation: a ${v} V DC source drives a ${r} Ω resistor for t = ${t} s. Compute current, power, and total energy dissipated.`,
      completion: `Current I = ${roundDisp(current)} A, power P = ${roundDisp(power)} W, and total energy E = ${roundDisp(energy)} J.`,
      skeleton: 'CHAINED_LAW(ohms_law → power → energy)',
      lawTag: 'law_ohms_law',
      steps: [
        `Step 1 (law_ohms_law): ${ohm.formula}`,
        `Step 2 (E = P * t): ${energyRes.steps.join(' | ')}`,
      ],
      triple: `chain_circuit(v=${v},r=${r},t=${t})|energy_j|${roundDisp(energy)}`,
      taskType: 'law_derivation',
    });
  }

  const moles = Math.round((Math.floor(rng() * 6 + 2) * 0.5) * 10) / 10;
  const v1 = pick([0.5, 1, 2], rng);
  const mult = pick([2, 4], rng);
  const v2 = v1 * mult;
  const m1Res = evaluateMolarConcentrationLaw({ moles, volume_l: v1 });
  const m2Res = evaluateMolarConcentrationLaw({ moles, volume_l: v2 });
  const m1 = Number(m1Res?.outputs[0]?.value);
  const m2 = Number(m2Res?.outputs[0]?.value);
  if (!m1Res || !m2Res || !Number.isFinite(m1) || !Number.isFinite(m2)) return null;

  return makeSample({
    idx,
    domain: 'chemistry',
    ruleFamily: 'literal_grammar',
    addressString,
    atmosphere,
    prompt: `Counterfactual conservation check: ${moles} mol solute is dissolved in ${v1} L, then diluted to ${v2} L. Derive initial and final molarity and verify n = M₁V₁ = M₂V₂.`,
    completion: `Molarity drops from ${roundDisp(m1)} M to ${roundDisp(m2)} M; moles are conserved (${roundDisp(m1 * v1)} = ${roundDisp(m2 * v2)} mol).`,
    skeleton: 'COUNTERFACTUAL_CONSERVATION(molarity_dilution)',
    lawTag: 'law_molar_concentration',
    steps: [
      `Step 1 (initial): ${m1Res.formula}`,
      `Step 2 (diluted): ${m2Res.formula}`,
      `Step 3 (conservation): ${roundDisp(m1)} * ${v1} = ${roundDisp(m1 * v1)} mol = ${roundDisp(m2)} * ${v2}`,
    ],
    triple: `chain_dilution(n=${moles},v1=${v1},v2=${v2})|molarity_delta|${roundDisp(m1)}->${roundDisp(m2)}`,
    taskType: 'counterfactual',
  });
}

const PYTHON_COMPLEXITY_SNIPPETS: Array<{ id: string; code: string }> = [
  {
    id: 'single_for',
    code: 'for i in range(n):\n    total += i',
  },
  {
    id: 'nested_n2',
    code: 'for i in range(n):\n    for j in range(n):\n        pairs += 1',
  },
  {
    id: 'dependent_triangle',
    code: 'for i in range(n):\n    for j in range(i):\n        total += j',
  },
  {
    id: 'two_var_nm',
    code: 'for i in range(n):\n    for j in range(m):\n        grid += 1',
  },
  {
    id: 'triple_n3',
    code: 'for i in range(n):\n    for j in range(n):\n        for k in range(n):\n            acc += 1',
  },
  {
    id: 'log_halve',
    code: 'while n > 1:\n    n //= 2',
  },
  {
    id: 'n_log_n',
    code: 'for i in range(n):\n    k = n\n    while k > 1:\n        k //= 2',
  },
  {
    id: 'log_double',
    code: 'step = 1\nwhile step < n:\n    step *= 2',
  },
];

/**
 * Deterministic Python Big-O time-complexity Q&A verified live by
 * `analyzePythonComplexity` (zero hardcoded expected labels).
 */
export function generatePythonComplexityTask(
  idx: number,
  seed: number,
  addressString: string,
  atmosphere: Atmosphere
): SyntheticSample | null {
  const rng = createRng(seed ^ hashString32(`py_bigo_${idx}`));
  const snippet = pick(PYTHON_COMPLEXITY_SNIPPETS, rng);
  const analysis = analyzePythonComplexity(snippet.code);
  if (!analysis.verified) return null;

  return makeSample({
    idx,
    domain: 'artifact',
    ruleFamily: 'math_python_ast',
    addressString,
    atmosphere,
    prompt: `Analyze the worst-case time complexity of this Python loop:\n${snippet.code}`,
    completion: `Time complexity is ${analysis.result}.`,
    skeleton: `PYTHON_AST_BIG_O(${snippet.id})`,
    lawTag: 'law_python_big_o',
    steps: analysis.steps,
    triple: `py(${snippet.id})|time_complexity|${analysis.result.replace(/\s+/g, '')}`,
    taskType: 'ast_derivation',
  });
}

/**
 * Compact AST + state-delta execution trace sample verified live by
 * `traceProgramExecution` (zero eval, zero hardcoded expected outputs).
 * Designed as structured compiler-style transition records rather than
 * verbose chain-of-thought prose.
 */
export function generateProgramTraceTask(
  idx: number,
  seed: number,
  addressString: string,
  atmosphere: Atmosphere
): SyntheticSample | null {
  const rng = createRng(seed ^ hashString32(`prog_trace_${idx}`));
  const variant = pick(
    ['loop_sum', 'branch_calc', 'while_halve', 'func_double_inc', 'func_square_diff', 'list_sum', 'list_mutate', 'dict_tally'] as const,
    rng
  );

  let snippetId = '';
  let code = '';
  if (variant === 'loop_sum') {
    const n = Math.floor(rng() * 5) + 3; // 3..7
    const init = Math.floor(rng() * 4);
    snippetId = `loop_sum_${init}_${n}`;
    code = `total = ${init}\nfor i in range(${n}):\n    total += i\nprint(total)`;
  } else if (variant === 'branch_calc') {
    const x = Math.floor(rng() * 14) + 4; // 4..17
    const thresh = Math.floor(rng() * 5) + 8; // 8..12
    const add = Math.floor(rng() * 5) + 2;
    snippetId = `branch_${x}_${thresh}_${add}`;
    code = `x = ${x}\nif x > ${thresh}:\n    y = x * 2\nelse:\n    y = x + ${add}\nprint(y)`;
  } else if (variant === 'while_halve') {
    const n = pick([8, 12, 16, 24, 32, 48], rng);
    snippetId = `halve_${n}`;
    code = `n = ${n}\nsteps = 0\nwhile n > 1:\n    n = n // 2\n    steps += 1\nprint(steps)`;
  } else if (variant === 'func_double_inc') {
    const n = Math.floor(rng() * 9) + 2; // 2..10
    const inc = Math.floor(rng() * 5) + 1;
    snippetId = `fn_double_inc_${n}_${inc}`;
    code = `def double_inc(n):\n    y = n * 2\n    return y + ${inc}\na = double_inc(${n})\nprint(a)`;
  } else if (variant === 'func_square_diff') {
    const a = Math.floor(rng() * 6) + 3; // 3..8
    const b = Math.floor(rng() * 3) + 1; // 1..3
    snippetId = `fn_sq_diff_${a}_${b}`;
    code = `def sq(x):\n    return x * x\nout = sq(${a}) - sq(${b})\nprint(out)`;
  } else if (variant === 'list_sum') {
    const a = Math.floor(rng() * 6) + 1;
    const b = Math.floor(rng() * 6) + 2;
    const c = Math.floor(rng() * 7) + 1;
    snippetId = `list_sum_${a}_${b}_${c}`;
    code = `nums = [${a}, ${b}, ${c}]\ntotal = 0\nfor x in nums:\n    total += x\nprint(total)`;
  } else if (variant === 'list_mutate') {
    const a = Math.floor(rng() * 5) + 2;
    const b = Math.floor(rng() * 4) + 1;
    const c = Math.floor(rng() * 6) + 3;
    snippetId = `list_mut_${a}_${b}_${c}`;
    code = `arr = [${a}, ${b}, ${c}]\narr[1] = arr[0] + arr[2]\narr.append(len(arr))\nprint(arr)`;
  } else {
    const a = Math.floor(rng() * 6) + 2;
    const b = Math.floor(rng() * 5) + 3;
    const bonus = Math.floor(rng() * 4) + 1;
    snippetId = `dict_tally_${a}_${b}_${bonus}`;
    code = `scores = {"a": ${a}, "b": ${b}}\nscores["a"] += ${bonus}\ntotal = 0\nfor k in scores:\n    total += scores[k]\nprint(total, len(scores))`;
  }

  const trace = traceProgramExecution(code);
  if (!trace.ok || trace.truncated || trace.outputs.length === 0) return null;

  const compactSteps = trace.steps.slice(0, 14).map((s) => {
    const tag = `S${String(s.stepNumber).padStart(2, '0')}[L${s.lineNo}]`;
    const delta =
      s.changedVar !== undefined
        ? `${s.changedVar}=${s.changedValue !== undefined ? formatProgramValue(s.changedValue) : ''}`
        : s.branchTaken !== undefined
        ? `branch=${String(s.branchTaken)}`
        : s.output !== undefined
        ? `stdout=${s.output}`
        : s.statement;
    const depth = (s.callStack?.length ?? 1) - 1;
    const stackSuffix = depth > 0 ? `@d${depth}` : '';
    return `${tag}${stackSuffix} ${delta}`;
  });
  const envSummary = Object.entries(trace.finalEnv)
    .map(([k, v]) => `${k}=${formatProgramValue(v)}`)
    .join(', ');
  const stdoutText = trace.outputs.join(' ');

  return makeSample({
    idx,
    domain: 'artifact',
    ruleFamily: 'math_python_ast',
    addressString,
    atmosphere,
    prompt: `Trace the execution state transitions and final stdout of this program:\n${code}`,
    completion: `Final stdout: ${stdoutText} (final frame: ${envSummary || 'empty'}).`,
    skeleton: `PROGRAM_STATE_TRACE(${variant})`,
    lawTag: 'law_program_trace',
    steps: [
      `AST: ${trace.ast?.kind ?? 'Program'}(${trace.ast?.label ?? ''})`,
      ...compactSteps,
    ],
    triple: `program_trace(${snippetId})|stdout|${stdoutText.replace(/\s+/g, '')}`,
    taskType: 'ast_derivation',
  });
}
