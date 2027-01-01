import { evaluateMathOrEquation } from './astEvaluator';
import { formatLogicLineage } from './logicTree';
import { createRng, hashString32, pick } from './prng';
import type {
  Atmosphere,
  DerivedLawResult,
  EntityProperties,
  LogicDomain,
  LogicDomainFocus,
  SyntheticSample,
} from './types';

function roundDisp(n: number): string {
  if (!Number.isFinite(n)) return 'undefined';
  if (Math.abs(n) >= 100) return String(Number(n.toFixed(1)));
  if (Math.abs(n) >= 1) return String(Number(n.toFixed(2)));
  return String(Number(n.toFixed(4)));
}

function astEvalNum(expr: string): { ok: boolean; value?: number; steps: string[] } {
  const res = evaluateMathOrEquation(expr);
  if (!res.verified || res.result === 'undefined') {
    return { ok: false, steps: res.steps };
  }
  const num = Number(res.result);
  if (!Number.isFinite(num)) return { ok: false, steps: res.steps };
  return { ok: true, value: num, steps: res.steps };
}

export type LogicRuleName =
  | 'modus_ponens'
  | 'modus_tollens'
  | 'contrapositive'
  | 'contradiction_check'
  | 'conjunction_elim';

/**
 * Law 5: Pure Logic Propositional Deduction & Non-Contradiction
 */
export function evaluateLogicDeductionLaw(input: {
  rule: LogicRuleName;
  p?: boolean;
  q?: boolean;
  implies?: boolean;
}): DerivedLawResult {
  const { rule, p, q, implies } = input;

  if (rule === 'contradiction_check') {
    if (p === undefined || q === undefined) {
      return {
        lawId: 'law_logic_deduction',
        lawName: 'Propositional Deduction',
        formula: '¬(p ∧ ¬p)',
        computationSteps: ['Requires both claim truth value p and asserted negation q.'],
        astVerified: true,
        status: 'insufficient_input',
        outputs: [],
        regimeNote: 'Non-contradiction checks whether a premise conflicts with its own negation.',
      };
    }
    const contradicts = p !== q;
    return {
      lawId: 'law_logic_deduction',
      lawName: 'Propositional Deduction',
      formula: contradicts ? `p=${String(p)} ∧ p'=${String(q)} → ⊥ (contradiction)` : `p=${String(p)} ∧ p'=${String(q)} → ¬(p ∧ ¬p) holds`,
      computationSteps: [
        `Evaluate premise p=${String(p)} alongside assertion p'=${String(q)}`,
        contradicts ? 'Violation of Law of Non-Contradiction ¬(p ∧ ¬p).' : 'Consistent under classical bivalency.',
      ],
      astVerified: true,
      status: 'derived',
      outputs: [
        {
          capability: 'consistent',
          value: !contradicts,
          summary: contradicts ? 'Contradiction detected (¬(p ∧ ¬p) violated)' : 'Consistent premise pair',
        },
      ],
      regimeNote: 'Classical propositional bivalency rooted in Pure Logic.',
    };
  }

  if (rule === 'modus_ponens') {
    if (p === undefined || implies === undefined) {
      return {
        lawId: 'law_logic_deduction',
        lawName: 'Propositional Deduction',
        formula: '(p ∧ (p → q)) ⊢ q',
        computationSteps: ['Requires truth values for p and (p → q).'],
        astVerified: true,
        status: 'insufficient_input',
        outputs: [],
        regimeNote: 'Modus ponens requires both antecedent and conditional.',
      };
    }
    const entailed = p === true && implies === true;
    return {
      lawId: 'law_logic_deduction',
      lawName: 'Propositional Deduction',
      formula: `(p=${String(p)} ∧ (p→q)=${String(implies)}) ⊢ ${entailed ? 'q=true' : 'q undetermined'}`,
      computationSteps: [
        `Premise 1: p = ${String(p)}`,
        `Premise 2: (p → q) = ${String(implies)}`,
        entailed ? 'Therefore q = true by modus ponens.' : 'Antecedent or implication false; q is not forced true.',
      ],
      astVerified: true,
      status: 'derived',
      outputs: [
        {
          capability: 'entails_q',
          value: entailed,
          summary: entailed ? 'q is logically entailed (true)' : 'q is not entailed',
        },
      ],
      regimeNote: 'Classical deductive inference without probabilistic guesswork.',
    };
  }

  if (rule === 'modus_tollens') {
    if (q === undefined || implies === undefined) {
      return {
        lawId: 'law_logic_deduction',
        lawName: 'Propositional Deduction',
        formula: '(¬q ∧ (p → q)) ⊢ ¬p',
        computationSteps: ['Requires truth values for q and (p → q).'],
        astVerified: true,
        status: 'insufficient_input',
        outputs: [],
        regimeNote: 'Modus tollens denies the antecedent when the consequent is false.',
      };
    }
    const refutesP = q === false && implies === true;
    return {
      lawId: 'law_logic_deduction',
      lawName: 'Propositional Deduction',
      formula: `(q=${String(q)} ∧ (p→q)=${String(implies)}) ⊢ ${refutesP ? 'p=false' : 'p undetermined'}`,
      computationSteps: [
        `Premise 1: q = ${String(q)}`,
        `Premise 2: (p → q) = ${String(implies)}`,
        refutesP ? 'Therefore p = false by modus tollens.' : 'Conditions for refuting p are not met.',
      ],
      astVerified: true,
      status: 'derived',
      outputs: [
        {
          capability: 'refutes_p',
          value: refutesP,
          summary: refutesP ? 'p is refuted (p=false)' : 'p is not refuted',
        },
      ],
      regimeNote: 'Valid classical contrapositive inference.',
    };
  }

  // contrapositive / conjunction_elim
  if (p === undefined || q === undefined) {
    return {
      lawId: 'law_logic_deduction',
      lawName: 'Propositional Deduction',
      formula: rule === 'contrapositive' ? '(p → q) ⇔ (¬q → ¬p)' : '(p ∧ q) ⊢ p',
      computationSteps: ['Requires truth values for p and q.'],
      astVerified: true,
      status: 'insufficient_input',
      outputs: [],
      regimeNote: 'Logical equivalence / elimination rule.',
    };
  }

  const implTruth = !p || q;
  const contraTruth = q || !p;
  if (rule === 'contrapositive') {
    return {
      lawId: 'law_logic_deduction',
      lawName: 'Propositional Deduction',
      formula: `(p→q)=${String(implTruth)} ⇔ (¬q→¬p)=${String(contraTruth)}`,
      computationSteps: [
        `Evaluate p→q = ¬(${String(p)}) ∨ ${String(q)} = ${String(implTruth)}`,
        `Evaluate ¬q→¬p = ${String(q)} ∨ ¬(${String(p)}) = ${String(contraTruth)}`,
        'Truth values match identically (equivalent).',
      ],
      astVerified: true,
      status: 'derived',
      outputs: [
        {
          capability: 'equivalent',
          value: implTruth === contraTruth,
          summary: `Both evaluate to ${String(implTruth)}`,
        },
      ],
      regimeNote: 'Tautological equivalence in classical logic.',
    };
  }

  const conj = p && q;
  return {
    lawId: 'law_logic_deduction',
    lawName: 'Propositional Deduction',
    formula: `(${String(p)} ∧ ${String(q)}) = ${String(conj)}`,
    computationSteps: [
      `Evaluate conjunction p ∧ q = ${String(conj)}`,
      conj ? 'Conjunction elimination yields both p=true and q=true.' : 'Conjunction false; elimination does not license p∧q.',
    ],
    astVerified: true,
    status: 'derived',
    outputs: [
      {
        capability: 'conjunction_holds',
        value: conj,
        summary: conj ? 'Both premises hold' : 'Conjunction fails',
      },
    ],
    regimeNote: 'Natural deduction rule for conjunction.',
  };
}

/**
 * Law 6: Newton's Second Law (a = F / m)
 */
export function evaluateForceAccelerationLaw(props: EntityProperties): DerivedLawResult | null {
  if (props.force_n === undefined && props.mass_kg === undefined) return null;
  if (props.force_n === undefined || props.mass_kg === undefined) return null;

  const evalRes = astEvalNum(`${props.force_n} / ${props.mass_kg}`);
  if (!evalRes.ok || evalRes.value === undefined) {
    return {
      lawId: 'law_force_acceleration',
      lawName: "Newton's Second Law",
      formula: `a = ${props.force_n} / ${props.mass_kg} → undefined (domain-exit)`,
      computationSteps: evalRes.steps,
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Domain-exit law: zero mass yields undefined acceleration (never ∞).',
    };
  }

  const accel = evalRes.value;
  return {
    lawId: 'law_force_acceleration',
    lawName: "Newton's Second Law",
    formula: `a = F / m = ${props.force_n} / ${props.mass_kg} = ${roundDisp(accel)} m/s²`,
    computationSteps: [...evalRes.steps, `Acceleration a = ${roundDisp(accel)} m/s²`],
    astVerified: true,
    status: 'derived',
    outputs: [
      {
        capability: 'acceleration_m_s2',
        value: Number(roundDisp(accel)),
        summary: `${roundDisp(accel)} m/s²`,
      },
    ],
    regimeNote: 'Classical non-relativistic dynamics for constant mass.',
  };
}

/**
 * Law 7: Classical Kinetic Energy (KE = 0.5 * m * v^2)
 */
export function evaluateKineticEnergyLaw(props: EntityProperties): DerivedLawResult | null {
  if (props.mass_kg === undefined || props.velocity_m_s === undefined) return null;
  if (props.mass_kg < 0) {
    return {
      lawId: 'law_kinetic_energy',
      lawName: 'Kinetic Energy',
      formula: `KE = 0.5 * ${props.mass_kg} * ${props.velocity_m_s}^2 → invalid (negative mass)`,
      computationSteps: ['Reject negative mass_kg < 0 under classical mechanics.'],
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Classical mass must be non-negative.',
    };
  }

  const expr = `0.5 * ${props.mass_kg} * ${props.velocity_m_s} * ${props.velocity_m_s}`;
  const evalRes = astEvalNum(expr);
  if (!evalRes.ok || evalRes.value === undefined) return null;
  return {
    lawId: 'law_kinetic_energy',
    lawName: 'Kinetic Energy',
    formula: `KE = 0.5 * ${props.mass_kg} * ${props.velocity_m_s}² = ${roundDisp(evalRes.value)} J`,
    computationSteps: [...evalRes.steps, `Kinetic energy KE = ${roundDisp(evalRes.value)} J`],
    astVerified: true,
    status: 'derived',
    outputs: [
      {
        capability: 'kinetic_energy_j',
        value: Number(roundDisp(evalRes.value)),
        summary: `${roundDisp(evalRes.value)} J`,
      },
    ],
    regimeNote: 'Non-relativistic translational kinetic energy (v << c).',
  };
}

/**
 * Law 8: Wave Speed Relation (v = f * λ)
 */
export function evaluateWaveSpeedLaw(props: EntityProperties): DerivedLawResult | null {
  if (props.frequency_hz === undefined || props.wavelength_m === undefined) return null;
  if (props.frequency_hz <= 0 || props.wavelength_m <= 0) {
    return {
      lawId: 'law_wave_speed',
      lawName: 'Wave Speed Relation',
      formula: 'v = f * λ → domain-exit (requires f > 0, λ > 0)',
      computationSteps: ['Frequency and wavelength must both be positive.'],
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Physical travelling waves require strictly positive frequency and wavelength.',
    };
  }

  const evalRes = astEvalNum(`${props.frequency_hz} * ${props.wavelength_m}`);
  if (!evalRes.ok || evalRes.value === undefined) return null;
  return {
    lawId: 'law_wave_speed',
    lawName: 'Wave Speed Relation',
    formula: `v = f * λ = ${props.frequency_hz} * ${props.wavelength_m} = ${roundDisp(evalRes.value)} m/s`,
    computationSteps: [...evalRes.steps, `Wave speed v = ${roundDisp(evalRes.value)} m/s`],
    astVerified: true,
    status: 'derived',
    outputs: [
      {
        capability: 'wave_speed_m_s',
        value: Number(roundDisp(evalRes.value)),
        summary: `${roundDisp(evalRes.value)} m/s`,
      },
    ],
    regimeNote: 'Linear dispersion wave propagation in a uniform medium.',
  };
}

/**
 * Law 9: Ohm's Law & DC Electrical Power (I = V / R, P = V * I)
 */
export function evaluateOhmsLaw(props: EntityProperties): DerivedLawResult | null {
  if (props.voltage_v === undefined || props.resistance_ohm === undefined) return null;

  const currRes = astEvalNum(`${props.voltage_v} / ${props.resistance_ohm}`);
  if (!currRes.ok || currRes.value === undefined) {
    return {
      lawId: 'law_ohms_law',
      lawName: "Ohm's Law & Power",
      formula: `I = ${props.voltage_v} / ${props.resistance_ohm} → undefined (short circuit R=0)`,
      computationSteps: currRes.steps,
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Domain-exit law: ideal zero resistance yields undefined current (never ∞).',
    };
  }
  const current = currRes.value;
  const powRes = astEvalNum(`${props.voltage_v} * ${Number(current.toFixed(6))}`);
  const power = powRes.value ?? 0;

  return {
    lawId: 'law_ohms_law',
    lawName: "Ohm's Law & Power",
    formula: `I = ${props.voltage_v} / ${props.resistance_ohm} = ${roundDisp(current)} A; P = V * I = ${roundDisp(power)} W`,
    computationSteps: [
      ...currRes.steps,
      ...powRes.steps,
      `Current I = ${roundDisp(current)} A, Power P = ${roundDisp(power)} W`,
    ],
    astVerified: true,
    status: 'derived',
    outputs: [
      { capability: 'current_a', value: Number(roundDisp(current)), summary: `${roundDisp(current)} A` },
      { capability: 'power_w', value: Number(roundDisp(power)), summary: `${roundDisp(power)} W` },
    ],
    regimeNote: 'Linear ohmic DC circuit model.',
  };
}

/**
 * Law 10: Thermal Phase State (solid / liquid / gas relative to melting & boiling points)
 */
export function evaluateThermalPhaseLaw(props: EntityProperties): DerivedLawResult | null {
  if (
    props.temperature_c === undefined ||
    props.melting_point_c === undefined ||
    props.boiling_point_c === undefined
  ) {
    return null;
  }

  if (props.melting_point_c >= props.boiling_point_c) {
    return {
      lawId: 'law_thermal_phase',
      lawName: 'Thermal Phase State',
      formula: `mp=${props.melting_point_c}°C >= bp=${props.boiling_point_c}°C → invalid bounds`,
      computationSteps: ['Melting point must be strictly less than boiling point at standard pressure.'],
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Physical ordering violation rejected at construction time.',
    };
  }

  const t = props.temperature_c;
  const mp = props.melting_point_c;
  const bp = props.boiling_point_c;
  const phase = t < mp ? 'solid' : t < bp ? 'liquid' : 'gas';

  return {
    lawId: 'law_thermal_phase',
    lawName: 'Thermal Phase State',
    formula: `${t}°C vs [mp=${mp}°C, bp=${bp}°C] → ${phase}`,
    computationSteps: [
      t < mp
        ? `${t}°C < melting point ${mp}°C → solid phase`
        : t < bp
        ? `${mp}°C ≤ ${t}°C < boiling point ${bp}°C → liquid phase`
        : `${t}°C ≥ boiling point ${bp}°C → gas phase`,
    ],
    astVerified: true,
    status: 'derived',
    outputs: [
      { capability: 'phase', value: phase, summary: `State of matter: ${phase}` },
    ],
    regimeNote: 'Constant-pressure phase classification (ignoring supercooling / triple points).',
  };
}

/**
 * Law 11: Aqueous Solution pH Classification
 */
export function evaluateSolutionPhLaw(props: EntityProperties): DerivedLawResult | null {
  if (props.ph === undefined) return null;
  if (props.ph < 0 || props.ph > 14) {
    return {
      lawId: 'law_solution_ph',
      lawName: 'Solution pH Classification',
      formula: `pH=${props.ph} → domain-exit (standard aqueous scale 0–14)`,
      computationSteps: ['Standard aqueous pH check requires 0 ≤ pH ≤ 14.'],
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Domain-exit outside standard dilute aqueous pH range.',
    };
  }

  const classification = props.ph < 6.8 ? 'acidic' : props.ph > 7.2 ? 'basic' : 'neutral';
  const pohRes = astEvalNum(`14 - ${props.ph}`);
  return {
    lawId: 'law_solution_ph',
    lawName: 'Solution pH Classification',
    formula: `pH=${props.ph} (${classification}); pOH = 14 - ${props.ph} = ${roundDisp(pohRes.value ?? 0)}`,
    computationSteps: [
      `Compare pH ${props.ph} against neutral midpoint 7.0 → ${classification}`,
      ...pohRes.steps,
    ],
    astVerified: true,
    status: 'derived',
    outputs: [
      { capability: 'ph_class', value: classification, summary: `${classification} (pH ${props.ph})` },
      { capability: 'poh', value: Number(roundDisp(pohRes.value ?? 0)), summary: `pOH ${roundDisp(pohRes.value ?? 0)}` },
    ],
    regimeNote: 'Dilute aqueous solution at 25°C (pH + pOH = 14).',
  };
}

/**
 * Law 12: Molar Concentration (M = moles / liters)
 */
export function evaluateMolarConcentrationLaw(props: EntityProperties): DerivedLawResult | null {
  if (props.moles === undefined || props.volume_l === undefined) return null;

  const evalRes = astEvalNum(`${props.moles} / ${props.volume_l}`);
  if (!evalRes.ok || evalRes.value === undefined) {
    return {
      lawId: 'law_molar_concentration',
      lawName: 'Molar Concentration',
      formula: `M = ${props.moles} / ${props.volume_l} → undefined (domain-exit)`,
      computationSteps: evalRes.steps,
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Zero solvent volume yields undefined molarity (never ∞).',
    };
  }

  const m = evalRes.value;
  return {
    lawId: 'law_molar_concentration',
    lawName: 'Molar Concentration',
    formula: `M = n / V = ${props.moles} / ${props.volume_l} = ${roundDisp(m)} mol/L`,
    computationSteps: [...evalRes.steps, `Molarity M = ${roundDisp(m)} mol/L`],
    astVerified: true,
    status: 'derived',
    outputs: [
      { capability: 'molarity_m', value: Number(roundDisp(m)), summary: `${roundDisp(m)} M` },
    ],
    regimeNote: 'Ideal dilute solution molarity formula.',
  };
}

/**
 * Law 13: Planar Geometry Area & Perimeter (AST-verified)
 */
export function evaluateGeometryAreaLaw(input: {
  shape: 'rectangle' | 'triangle';
  width: number;
  height: number;
}): DerivedLawResult {
  if (input.width <= 0 || input.height <= 0) {
    return {
      lawId: 'law_geometry_area',
      lawName: 'Planar Geometry Area',
      formula: 'Requires strictly positive dimensions',
      computationSteps: ['Reject non-positive width or height.'],
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Euclidean plane figures require positive edge lengths.',
    };
  }

  const expr = input.shape === 'rectangle'
    ? `${input.width} * ${input.height}`
    : `0.5 * ${input.width} * ${input.height}`;
  const res = astEvalNum(expr);
  const area = res.value ?? 0;

  return {
    lawId: 'law_geometry_area',
    lawName: 'Planar Geometry Area',
    formula: input.shape === 'rectangle'
      ? `A = w * h = ${expr} = ${roundDisp(area)}`
      : `A = 0.5 * b * h = ${expr} = ${roundDisp(area)}`,
    computationSteps: res.steps,
    astVerified: true,
    status: 'derived',
    outputs: [
      { capability: 'area', value: Number(roundDisp(area)), summary: `${roundDisp(area)} square units` },
    ],
    regimeNote: 'Euclidean 2D planar measure.',
  };
}

export const STEM_LAW_CATALOG = [
  'law_logic_deduction',
  'law_force_acceleration',
  'law_kinetic_energy',
  'law_wave_speed',
  'law_ohms_law',
  'law_thermal_phase',
  'law_solution_ph',
  'law_molar_concentration',
  'law_geometry_area',
] as const;

export type StemLawId = (typeof STEM_LAW_CATALOG)[number];

/**
 * Generates diverse, zero-scrape, AST-verified STEM reasoning & counterfactual
 * samples across Logic, Mathematics, Physics, Chemistry, and Circuits.
 */
export function generateStemLawSample(
  idx: number,
  seed: number,
  addressString: string,
  atmosphere: Atmosphere,
  mode: 'law_derivation' | 'counterfactual',
  logicFocus: LogicDomainFocus = 'all'
): SyntheticSample | null {
  const rng = createRng(seed ^ hashString32(`stem_law_${mode}_${idx}`));
  const label = `Sys-${String(10 + (seed % 89))}-${idx + 1}`;

  const domainToLaws: Partial<Record<LogicDomainFocus, StemLawId[]>> = {
    all: [...STEM_LAW_CATALOG],
    logic: ['law_logic_deduction'],
    mathematics: ['law_geometry_area'],
    physics: ['law_force_acceleration', 'law_kinetic_energy', 'law_wave_speed', 'law_thermal_phase'],
    chemistry: ['law_thermal_phase', 'law_solution_ph', 'law_molar_concentration'],
    artifact: ['law_ohms_law'],
  };

  const allowed = domainToLaws[logicFocus];
  if (!allowed || allowed.length === 0) return null;

  const chosenLaw = pick(allowed, rng);
  const makeSample = (
    domain: LogicDomain,
    lawId: StemLawId,
    prompt: string,
    completion: string,
    steps: string[],
    triple: string,
    skeleton: string,
    actualMode: 'law_derivation' | 'counterfactual' = mode
  ): SyntheticSample => ({
    id: `sample_${idx + 1}`,
    prompt,
    completion,
    reasoning_trace: [
      'Modality: [FACT]',
      `Logic Lineage: ${formatLogicLineage(domain)}`,
      `Skeleton: ${skeleton}`,
      `Semantic Path: [${label}:${domain}] --(${lawId})--> [${triple.split('|')[2]}]`,
      `Layer 3 Law: ${lawId}`,
      ...steps,
    ].join(' ; '),
    coordinate_address: addressString,
    rules_enforced: [`Layer 3 Law: ${lawId}`, 'AST Verified Computation'],
    rule_family: 'literal_grammar',
    logic_domain: domain,
    logic_lineage: formatLogicLineage(domain),
    modality: 'fact',
    atmosphere,
    task_type: actualMode,
    semantic_triple: triple,
  });

  if (chosenLaw === 'law_logic_deduction') {
    const rule = pick(['modus_ponens', 'modus_tollens', 'contrapositive', 'contradiction_check'] as const, rng);
    const p = rng() > 0.4;
    const q = rng() > 0.45;
    const implies = rng() > 0.25;
    const res = evaluateLogicDeductionLaw({ rule, p, q, implies });
    const out = res.outputs[0];
    if (!out) return null;
    const prompt =
      rule === 'modus_ponens'
        ? `Given p = ${String(p)} and (p → q) = ${String(implies)}, apply modus ponens to test whether q is entailed.`
        : rule === 'modus_tollens'
        ? `Given q = ${String(q)} and (p → q) = ${String(implies)}, apply modus tollens to test whether p is refuted.`
        : rule === 'contrapositive'
        ? `Verify whether (p → q) and (¬q → ¬p) are equivalent when p = ${String(p)} and q = ${String(q)}.`
        : `Check consistency of premises p = ${String(p)} and p' = ${String(q)} under non-contradiction ¬(p ∧ ¬p).`;
    return makeSample(
      'logic',
      chosenLaw,
      prompt,
      `${out.summary} (${res.formula}).`,
      res.computationSteps,
      `logic(${rule},p=${String(p)},q=${String(q)},imp=${String(implies)})|${rule}|${String(out.value)}`,
      `LOGIC_DEDUCTION(${rule})`,
      'law_derivation'
    );
  }

  if (chosenLaw === 'law_force_acceleration') {
    const f = Math.floor(rng() * 9 + 2) * 10;
    const m = Math.floor(rng() * 8 + 2);
    const before = evaluateForceAccelerationLaw({ force_n: f, mass_kg: m });
    const a1 = before?.outputs[0]?.value;
    if (!before || a1 === undefined) return null;
    if (mode === 'counterfactual') {
      const m2 = m * 2;
      const after = evaluateForceAccelerationLaw({ force_n: f, mass_kg: m2 });
      const a2 = after?.outputs[0]?.value;
      if (!after || a2 === undefined) return null;
      return makeSample(
        'physics',
        chosenLaw,
        `Counterfactual: ${label} receives force F = ${f} N with mass m = ${m} kg. If mass doubles to ${m2} kg while force stays fixed, what happens to acceleration?`,
        `Acceleration halves from ${a1} m/s² to ${a2} m/s².`,
        [`Before: ${before.formula}`, `After: ${after.formula}`],
        `body(f=${f},m=${m}->${m2})|accel_delta|${a1}->${a2}`,
        'COUNTERFACTUAL_LAW_DELTA(law_force_acceleration)'
      );
    }
    return makeSample(
      'physics',
      chosenLaw,
      `Given ${label} with net force F = ${f} N and mass m = ${m} kg, derive its acceleration.`,
      `Acceleration is ${a1} m/s² (a = ${f} / ${m}).`,
      before.computationSteps,
      `body(f=${f},m=${m})|acceleration|${a1}`,
      'PROPERTY_INPUT → LAW_DERIVATION(law_force_acceleration)'
    );
  }

  if (chosenLaw === 'law_kinetic_energy') {
    const m = Math.floor(rng() * 6 + 2);
    const v = Math.floor(rng() * 8 + 2);
    const before = evaluateKineticEnergyLaw({ mass_kg: m, velocity_m_s: v });
    const ke1 = before?.outputs[0]?.value;
    if (!before || ke1 === undefined) return null;
    if (mode === 'counterfactual') {
      const v2 = v * 2;
      const after = evaluateKineticEnergyLaw({ mass_kg: m, velocity_m_s: v2 });
      const ke2 = after?.outputs[0]?.value;
      if (!after || ke2 === undefined) return null;
      return makeSample(
        'physics',
        chosenLaw,
        `Counterfactual: ${label} has mass ${m} kg moving at ${v} m/s. If speed doubles to ${v2} m/s, how does kinetic energy change?`,
        `Kinetic energy quadruples from ${ke1} J to ${ke2} J.`,
        [`Before: ${before.formula}`, `After: ${after.formula}`],
        `body(m=${m},v=${v}->${v2})|ke_delta|${ke1}->${ke2}`,
        'COUNTERFACTUAL_LAW_DELTA(law_kinetic_energy)'
      );
    }
    return makeSample(
      'physics',
      chosenLaw,
      `Compute classical kinetic energy for ${label} with mass = ${m} kg and speed = ${v} m/s.`,
      `Kinetic energy is ${ke1} J (${before.formula}).`,
      before.computationSteps,
      `body(m=${m},v=${v})|kinetic_energy|${ke1}`,
      'PROPERTY_INPUT → LAW_DERIVATION(law_kinetic_energy)'
    );
  }

  if (chosenLaw === 'law_wave_speed') {
    const f = Math.floor(rng() * 15 + 5) * 10;
    const wl = Math.round((0.2 + rng() * 2.5) * 10) / 10;
    const res = evaluateWaveSpeedLaw({ frequency_hz: f, wavelength_m: wl });
    const v1 = res?.outputs[0]?.value;
    if (!res || v1 === undefined) return null;
    return makeSample(
      'physics',
      chosenLaw,
      `A wave ${label} has frequency ${f} Hz and wavelength ${wl} m. Derive its wave speed.`,
      `Wave speed is ${v1} m/s (v = ${f} * ${wl}).`,
      res.computationSteps,
      `wave(f=${f},wl=${wl})|wave_speed|${v1}`,
      'PROPERTY_INPUT → LAW_DERIVATION(law_wave_speed)',
      'law_derivation'
    );
  }

  if (chosenLaw === 'law_ohms_law') {
    const v = pick([5, 9, 12, 24, 48], rng);
    const r = pick([2, 4, 6, 8, 12, 24], rng);
    const before = evaluateOhmsLaw({ voltage_v: v, resistance_ohm: r });
    const i1 = before?.outputs.find((o) => o.capability === 'current_a')?.value;
    const p1 = before?.outputs.find((o) => o.capability === 'power_w')?.value;
    if (!before || i1 === undefined || p1 === undefined) return null;
    if (mode === 'counterfactual') {
      const r2 = r * 2;
      const after = evaluateOhmsLaw({ voltage_v: v, resistance_ohm: r2 });
      const i2 = after?.outputs.find((o) => o.capability === 'current_a')?.value;
      if (!after || i2 === undefined) return null;
      return makeSample(
        'artifact',
        chosenLaw,
        `Counterfactual: DC circuit ${label} runs at ${v} V across ${r} Ω. If resistance doubles to ${r2} Ω, how does current change?`,
        `Current halves from ${i1} A to ${i2} A.`,
        [`Before: ${before.formula}`, `After: ${after.formula}`],
        `circuit(v=${v},r=${r}->${r2})|current_delta|${i1}->${i2}`,
        'COUNTERFACTUAL_LAW_DELTA(law_ohms_law)'
      );
    }
    return makeSample(
      'artifact',
      chosenLaw,
      `Given DC circuit ${label} with voltage = ${v} V and resistance = ${r} Ω, derive current and dissipated power.`,
      `Current is ${i1} A and power is ${p1} W.`,
      before.computationSteps,
      `circuit(v=${v},r=${r})|ohms_current|${i1}`,
      'PROPERTY_INPUT → LAW_DERIVATION(law_ohms_law)'
    );
  }

  if (chosenLaw === 'law_thermal_phase') {
    const mp = pick([-40, 0, 17, 100], rng);
    const bp = mp + pick([80, 100, 140], rng);
    const t = Math.round(mp - 25 + rng() * (bp - mp + 55));
    const before = evaluateThermalPhaseLaw({ temperature_c: t, melting_point_c: mp, boiling_point_c: bp });
    const phase1 = before?.outputs[0]?.value;
    if (!before || phase1 === undefined) return null;
    if (mode === 'counterfactual') {
      const t2 = phase1 === 'gas' ? mp - 15 : bp + 20;
      const cmp = phase1 === 'gas' ? `${t2}°C < ${mp}°C` : `${t2}°C ≥ ${bp}°C`;
      const action = phase1 === 'gas' ? 'cooled' : 'heated';
      const after = evaluateThermalPhaseLaw({ temperature_c: t2, melting_point_c: mp, boiling_point_c: bp });
      const phase2 = after?.outputs[0]?.value;
      if (!after || phase2 === undefined) return null;
      return makeSample(
        'chemistry',
        chosenLaw,
        `Counterfactual: substance ${label} (mp=${mp}°C, bp=${bp}°C) starts at ${t}°C (${String(phase1)}). If ${action} to ${t2}°C, what phase does it occupy?`,
        `Phase shifts from ${String(phase1)} to ${String(phase2)} (${cmp}).`,
        [...before.computationSteps, ...after.computationSteps],
        `substance(mp=${mp},bp=${bp},t=${t}->${t2})|phase_delta|${String(phase1)}->${String(phase2)}`,
        'COUNTERFACTUAL_LAW_DELTA(law_thermal_phase)'
      );
    }
    return makeSample(
      'chemistry',
      chosenLaw,
      `Substance ${label} has melting point ${mp}°C and boiling point ${bp}°C. Determine its phase at ${t}°C.`,
      `At ${t}°C, ${label} is in the ${String(phase1)} phase.`,
      before.computationSteps,
      `substance(mp=${mp},bp=${bp},t=${t})|phase|${String(phase1)}`,
      'PROPERTY_INPUT → LAW_DERIVATION(law_thermal_phase)'
    );
  }

  if (chosenLaw === 'law_solution_ph') {
    const ph = Math.round((0.5 + rng() * 13) * 10) / 10;
    const res = evaluateSolutionPhLaw({ ph });
    const cls = res?.outputs.find((o) => o.capability === 'ph_class')?.value;
    const poh = res?.outputs.find((o) => o.capability === 'poh')?.value;
    if (!res || cls === undefined || poh === undefined) return null;
    return makeSample(
      'chemistry',
      chosenLaw,
      `An aqueous sample ${label} measures pH = ${ph}. Classify it and compute pOH at 25°C.`,
      `${label} is ${String(cls)} with pOH = ${String(poh)} (14 - ${ph}).`,
      res.computationSteps,
      `solution(ph=${ph})|ph_class|${String(cls)}`,
      'PROPERTY_INPUT → LAW_DERIVATION(law_solution_ph)',
      'law_derivation'
    );
  }

  if (chosenLaw === 'law_molar_concentration') {
    const moles = Math.round((0.2 + rng() * 3.8) * 10) / 10;
    const liters = pick([0.5, 1, 2, 4], rng);
    const before = evaluateMolarConcentrationLaw({ moles, volume_l: liters });
    const m1 = before?.outputs[0]?.value;
    if (!before || m1 === undefined) return null;
    if (mode === 'counterfactual') {
      const l2 = liters * 2;
      const after = evaluateMolarConcentrationLaw({ moles, volume_l: l2 });
      const m2 = after?.outputs[0]?.value;
      if (!after || m2 === undefined) return null;
      return makeSample(
        'chemistry',
        chosenLaw,
        `Counterfactual: solution ${label} contains ${moles} mol in ${liters} L. If diluted to ${l2} L, how does molarity change?`,
        `Molarity halves from ${m1} M to ${m2} M.`,
        [`Before: ${before.formula}`, `After: ${after.formula}`],
        `solution(n=${moles},v=${liters}->${l2})|molarity_delta|${m1}->${m2}`,
        'COUNTERFACTUAL_LAW_DELTA(law_molar_concentration)'
      );
    }
    return makeSample(
      'chemistry',
      chosenLaw,
      `Compute molar concentration of ${label} containing ${moles} mol solute in ${liters} L solution.`,
      `Molarity is ${m1} mol/L (${moles} / ${liters}).`,
      before.computationSteps,
      `solution(n=${moles},v=${liters})|molarity|${m1}`,
      'PROPERTY_INPUT → LAW_DERIVATION(law_molar_concentration)'
    );
  }

  // law_geometry_area
  const shape = pick(['rectangle', 'triangle'] as const, rng);
  const w = Math.floor(rng() * 14 + 3);
  const h = Math.floor(rng() * 12 + 2);
  const res = evaluateGeometryAreaLaw({ shape, width: w, height: h });
  const area = res.outputs[0]?.value;
  if (area === undefined) return null;
  return makeSample(
    'mathematics',
    chosenLaw,
    `Compute the area of planar ${shape} ${label} with base/width ${w} and height ${h}.`,
    `Area is ${area} square units (${res.formula}).`,
    res.computationSteps,
    `planar(${shape},w=${w},h=${h})|area_${shape}|${area}`,
    'PROPERTY_INPUT → LAW_DERIVATION(law_geometry_area)',
    'law_derivation'
  );
}
