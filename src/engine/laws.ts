import { evaluateMathOrEquation } from './astEvaluator';
import {
  evaluateForceAccelerationLaw,
  evaluateKineticEnergyLaw,
  evaluateMolarConcentrationLaw,
  evaluateOhmsLaw,
  evaluateSolutionPhLaw,
  evaluateThermalPhaseLaw,
  evaluateWaveSpeedLaw,
} from './stemLaws';
import type { DerivedLawResult, EntityProperties } from './types';

export {
  evaluateForceAccelerationLaw,
  evaluateGeometryAreaLaw,
  evaluateKineticEnergyLaw,
  evaluateLogicDeductionLaw,
  evaluateMolarConcentrationLaw,
  evaluateOhmsLaw,
  evaluateSolutionPhLaw,
  evaluateThermalPhaseLaw,
  evaluateWaveSpeedLaw,
  generateStemLawSample,
  STEM_LAW_CATALOG,
} from './stemLaws';

/**
 * Simplified quasi-steady vertebrate wing-loading upper limit (kg / m^2).
 * Above this threshold, sustained powered aerial flight is not feasible under
 * steady lift-vs-weight scaling without unsteady vortex lift mechanisms.
 */
export const MAX_VERTEBRATE_WING_LOADING_KG_M2 = 25;

/**
 * Reference freshwater density (kg / m^3) used when medium density is omitted.
 */
export const DEFAULT_WATER_DENSITY_KG_M3 = 1000;

function roundDisplay(n: number): string {
  if (!Number.isFinite(n)) return 'undefined';
  if (Math.abs(n) >= 100) return String(Number(n.toFixed(1)));
  if (Math.abs(n) >= 1) return String(Number(n.toFixed(2)));
  return String(Number(n.toFixed(3)));
}

function astDivide(
  numerator: number,
  denominator: number,
  label: string
): { ok: boolean; value?: number; formula: string; steps: string[] } {
  const expr = `${numerator} / ${denominator}`;
  const res = evaluateMathOrEquation(expr);
  if (!res.verified || res.result === 'undefined') {
    return {
      ok: false,
      formula: `${label} = ${expr} → undefined (domain-exit)`,
      steps: res.steps,
    };
  }
  const num = Number(res.result);
  return {
    ok: Number.isFinite(num),
    value: num,
    formula: `${label} = ${expr} = ${roundDisplay(num)}`,
    steps: res.steps,
  };
}

/**
 * Law 1: Density & Buoyancy (Archimedes scaling)
 * density = mass / volume vs. medium density.
 * Strictly species-agnostic: works on any entity with mass_kg and volume_m3.
 */
export function evaluateDensityBuoyancyLaw(
  props: EntityProperties
): DerivedLawResult | null {
  if (props.mass_kg === undefined && props.volume_m3 === undefined) return null;

  if (props.mass_kg === undefined || props.volume_m3 === undefined) {
    return {
      lawId: 'law_density_buoyancy',
      lawName: 'Density & Buoyancy',
      formula: 'density = mass_kg / volume_m3',
      computationSteps: ['Requires both mass_kg and volume_m3.'],
      astVerified: false,
      status: 'insufficient_input',
      outputs: [],
      regimeNote: 'Cannot derive buoyancy without both mass and volume.',
    };
  }

  const div = astDivide(props.mass_kg, props.volume_m3, 'density');
  if (!div.ok || div.value === undefined) {
    return {
      lawId: 'law_density_buoyancy',
      lawName: 'Density & Buoyancy',
      formula: `${div.formula} kg/m³`,
      computationSteps: div.steps,
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Domain-exit law: zero volume yields undefined density (never ∞).',
    };
  }

  const density = div.value;
  const medium = props.medium_density_kg_m3 ?? DEFAULT_WATER_DENSITY_KG_M3;
  const floats = density < medium * 0.98;
  const sinks = density > medium * 1.02;
  const neutral = !floats && !sinks;

  return {
    lawId: 'law_density_buoyancy',
    lawName: 'Density & Buoyancy',
    formula: `${div.formula} kg/m³ (medium: ${medium} kg/m³)`,
    computationSteps: [
      ...div.steps,
      `Compare ${roundDisplay(density)} kg/m³ against medium ${medium} kg/m³`,
    ],
    astVerified: true,
    status: 'derived',
    outputs: [
      {
        capability: 'floats',
        value: floats,
        summary: floats
          ? `Floats (${roundDisplay(density)} < ${medium} kg/m³)`
          : neutral
          ? `Near-neutral buoyancy (${roundDisplay(density)} ≈ ${medium} kg/m³)`
          : `Sinks (${roundDisplay(density)} > ${medium} kg/m³)`,
      },
      {
        capability: 'density_kg_m3',
        value: Number(roundDisplay(density)),
        summary: `${roundDisplay(density)} kg/m³`,
      },
    ],
    regimeNote:
      'Static fluid buoyancy relative to declared medium density (default freshwater 1000 kg/m³).',
  };
}

/**
 * Law 2: Simplified Aerodynamic Wing Loading & Locomotion Derivation
 * Purely derived from mass_kg, wing_area_m2, appendage geometry, and gill_present.
 * Zero entity names or species IDs are inspected anywhere in this law.
 */
export function evaluateLocomotionLaw(
  props: EntityProperties
): DerivedLawResult | null {
  const hasAnyLocomotionFeature =
    props.appendage !== undefined ||
    props.wing_area_m2 !== undefined ||
    props.gill_present !== undefined;
  if (!hasAnyLocomotionFeature) return null;

  const outputs: DerivedLawResult['outputs'] = [];
  const steps: string[] = [];
  let formula = 'wing_loading = mass_kg / wing_area_m2';
  let status: DerivedLawResult['status'] = 'derived';
  let astVerified = false;

  const appendage = props.appendage ?? 'none';

  // Aquatic gas exchange follows strictly from gill presence
  if (props.gill_present !== undefined) {
    outputs.push({
      capability: 'respire_underwater',
      value: props.gill_present,
      summary: props.gill_present
        ? 'Dissolved oxygen exchange enabled (gill present)'
        : 'No gill structure present',
    });
    steps.push(`gill_present = ${String(props.gill_present)} → respire_underwater`);
  }

  // Aquatic propulsion
  if (appendage === 'flipper' || appendage === 'fin') {
    outputs.push({
      capability: 'can_swim',
      value: true,
      summary: `Hydrodynamic propulsion surface (${appendage})`,
    });
    steps.push(`appendage = ${appendage} → hydrodynamic swim surface enabled`);
  }

  // Aerial powered flight
  if (appendage === 'none' || appendage === 'fin') {
    outputs.push({
      capability: 'can_fly',
      value: false,
      summary: `No lift-generating wing surface (appendage: ${appendage})`,
    });
    formula = `appendage = ${appendage} → lift_surface = 0 m²`;
    steps.push('No wing surface present; powered aerial flight infeasible.');
    astVerified = true;
  } else if (props.mass_kg === undefined || props.wing_area_m2 === undefined) {
    if (appendage === 'flipper') {
      outputs.push({
        capability: 'can_fly',
        value: false,
        summary: 'Rigid hydrodynamic flipper surface (not an aerodynamic wing)',
      });
      formula = 'appendage = flipper → aerial_lift = false';
      steps.push('Flipper geometry optimized for water drag, not aerial lift.');
      astVerified = true;
    } else {
      status = 'insufficient_input';
      steps.push('Wing loading requires both mass_kg and wing_area_m2.');
    }
  } else {
    const div = astDivide(props.mass_kg, props.wing_area_m2, 'wing_loading');
    if (!div.ok || div.value === undefined) {
      return {
        lawId: 'law_wing_loading_flight',
        lawName: 'Wing Loading & Locomotion',
        formula: `${div.formula} kg/m²`,
        computationSteps: [...steps, ...div.steps],
        astVerified: false,
        status: 'domain_exit',
        outputs,
        regimeNote: 'Domain-exit law: zero wing area yields undefined wing loading (never ∞).',
      };
    }

    const loading = div.value;
    astVerified = true;
    formula = `${div.formula} kg/m² (limit: ${MAX_VERTEBRATE_WING_LOADING_KG_M2} kg/m²)`;
    steps.push(...div.steps);

    const isAirfoil =
      appendage === 'feathered_wing' || appendage === 'membranous_wing';
    const feasible = isAirfoil && loading <= MAX_VERTEBRATE_WING_LOADING_KG_M2;

    outputs.push({
      capability: 'wing_loading_kg_m2',
      value: Number(roundDisplay(loading)),
      summary: `${roundDisplay(loading)} kg/m²`,
    });
    outputs.push({
      capability: 'can_fly',
      value: feasible,
      summary: feasible
        ? `Powered flight feasible (${appendage}, ${roundDisplay(loading)} ≤ ${MAX_VERTEBRATE_WING_LOADING_KG_M2} kg/m²)`
        : !isAirfoil
        ? `Flight infeasible: ${appendage} surface + high wing loading (${roundDisplay(loading)} kg/m²)`
        : `Flight infeasible: wing loading ${roundDisplay(loading)} > ${MAX_VERTEBRATE_WING_LOADING_KG_M2} kg/m² limit`,
    });
    steps.push(
      `isAirfoil(${appendage})=${String(isAirfoil)} ∧ ${roundDisplay(loading)} ≤ ${MAX_VERTEBRATE_WING_LOADING_KG_M2} → can_fly=${String(feasible)}`
    );
  }

  return {
    lawId: 'law_wing_loading_flight',
    lawName: 'Wing Loading & Locomotion',
    formula,
    computationSteps: steps,
    astVerified,
    status,
    outputs,
    regimeNote:
      'Simplified quasi-steady wing-loading regime (excludes unsteady vortex lift such as insect flight).',
  };
}

/**
 * Law 3: Material Fracture Class Derivation (Brittle vs. Ductile)
 * Purely derived from bond type, ductility index, and Mohs hardness.
 */
export function evaluateMaterialFractureLaw(
  props: EntityProperties
): DerivedLawResult | null {
  if (
    props.bond_type === undefined &&
    props.ductility_index === undefined &&
    props.hardness_mohs === undefined
  ) {
    return null;
  }

  const bond = props.bond_type;
  const duct = props.ductility_index;
  const hard = props.hardness_mohs;
  const steps: string[] = [];

  if (bond !== undefined) steps.push(`bond_type = ${bond}`);
  if (duct !== undefined) steps.push(`ductility_index = ${duct}`);
  if (hard !== undefined) steps.push(`hardness_mohs = ${hard}`);

  if (bond === undefined || duct === undefined) {
    return {
      lawId: 'law_material_fracture',
      lawName: 'Material Fracture Class',
      formula: 'fracture_class(bond_type, ductility_index, hardness_mohs)',
      computationSteps: [...steps, 'Requires both bond_type and ductility_index.'],
      astVerified: false,
      status: 'insufficient_input',
      outputs: [],
      regimeNote: 'Cannot classify brittle vs. ductile response without bond type and ductility.',
    };
  }

  const rigidBond =
    bond === 'amorphous_silica' || bond === 'ionic' || bond === 'covalent_network';
  const yieldingBond = bond === 'metallic' || bond === 'polymer';

  if (yieldingBond && duct >= 0.35) {
    steps.push('Yielding bond + ductility ≥ 0.35 → plastic deformation absorbs impact.');
    return {
      lawId: 'law_material_fracture',
      lawName: 'Material Fracture Class',
      formula: `(${bond} ∧ ductility ${duct} ≥ 0.35) → ductile`,
      computationSteps: steps,
      astVerified: true,
      status: 'derived',
      outputs: [
        { capability: 'brittle', value: false, summary: 'Non-brittle (absorbs impact via yield)' },
        { capability: 'ductile', value: true, summary: 'Ductile under stress' },
      ],
      regimeNote: 'Room-temperature bulk state; extreme cold or work-hardening can shift behavior.',
    };
  }

  if (rigidBond && duct <= 0.15) {
    const hardNote = hard !== undefined ? ` ∧ hardness ${hard}` : '';
    steps.push(
      `Rigid bond (${bond}) + low ductility (${duct} ≤ 0.15)${hardNote} → crack propagates under sharp impact.`
    );
    return {
      lawId: 'law_material_fracture',
      lawName: 'Material Fracture Class',
      formula: `(${bond} ∧ ductility ${duct} ≤ 0.15${hardNote}) → brittle`,
      computationSteps: steps,
      astVerified: true,
      status: 'derived',
      outputs: [
        { capability: 'brittle', value: true, summary: 'Brittle fracture under sharp impact' },
        { capability: 'ductile', value: false, summary: 'Minimal plastic deformation' },
      ],
      regimeNote: 'Contextual untreated bulk state (tempered, laminated, or molten states differ).',
    };
  }

  steps.push('Mixed bond/ductility profile falls in intermediate fracture regime.');
  return {
    lawId: 'law_material_fracture',
    lawName: 'Material Fracture Class',
    formula: `(${bond}, ductility ${duct}) → intermediate / contextual`,
    computationSteps: steps,
    astVerified: true,
    status: 'contextual',
    outputs: [
      {
        capability: 'brittle',
        value: duct < 0.2,
        summary: duct < 0.2 ? 'Conditionally brittle (intermediate)' : 'Generally resistant to sharp fracture',
      },
    ],
    regimeNote: 'Intermediate regime: temperature, thickness, and treatment alter outcome.',
  };
}

/**
 * Law 4: Kinematics Speed Derivation (AST verified)
 * speed = distance_m / time_s with strict domain-exit when time_s = 0.
 */
export function evaluateKinematicsLaw(
  props: EntityProperties
): DerivedLawResult | null {
  if (props.distance_m === undefined && props.time_s === undefined) return null;

  if (props.distance_m === undefined || props.time_s === undefined) {
    return {
      lawId: 'law_kinematics_speed',
      lawName: 'Kinematics (Average Speed)',
      formula: 'speed = distance_m / time_s',
      computationSteps: ['Requires both distance_m and time_s.'],
      astVerified: false,
      status: 'insufficient_input',
      outputs: [],
      regimeNote: 'Cannot compute average speed without both distance and elapsed time.',
    };
  }

  const div = astDivide(props.distance_m, props.time_s, 'speed');
  if (!div.ok || div.value === undefined) {
    return {
      lawId: 'law_kinematics_speed',
      lawName: 'Kinematics (Average Speed)',
      formula: `${div.formula} m/s`,
      computationSteps: div.steps,
      astVerified: false,
      status: 'domain_exit',
      outputs: [],
      regimeNote: 'Domain-exit law: zero elapsed time yields undefined speed (never ∞).',
    };
  }

  return {
    lawId: 'law_kinematics_speed',
    lawName: 'Kinematics (Average Speed)',
    formula: `${div.formula} m/s`,
    computationSteps: div.steps,
    astVerified: true,
    status: 'derived',
    outputs: [
      {
        capability: 'speed_m_s',
        value: Number(roundDisplay(div.value)),
        summary: `${roundDisplay(div.value)} m/s`,
      },
    ],
    regimeNote: 'Average scalar speed along a measured path (evaluated via recursive-descent AST).',
  };
}

/**
 * Run all applicable first-principles laws over an entity's measurable properties.
 * Identical pipeline for both catalogued concepts and brand-new unknown entities.
 */
export function deriveCapabilitiesFromProperties(
  props: EntityProperties
): DerivedLawResult[] {
  const results: DerivedLawResult[] = [];
  for (const fn of [
    evaluateDensityBuoyancyLaw,
    evaluateLocomotionLaw,
    evaluateMaterialFractureLaw,
    evaluateKinematicsLaw,
    evaluateForceAccelerationLaw,
    evaluateKineticEnergyLaw,
    evaluateWaveSpeedLaw,
    evaluateOhmsLaw,
    evaluateThermalPhaseLaw,
    evaluateSolutionPhLaw,
    evaluateMolarConcentrationLaw,
  ]) {
    const r = fn(props);
    if (r) results.push(r);
  }
  return results;
}

/**
 * Construct concise, literal factual statements directly from law outputs
 * (no canned species templates — built from entity label + derived values).
 */
export function summarizeDerivedClaims(
  entityLabel: string,
  lawResults: DerivedLawResult[]
): string[] {
  const name = entityLabel.trim() || 'This entity';
  const claims: string[] = [];

  for (const law of lawResults) {
    if (law.status === 'domain_exit') {
      claims.push(`${law.lawName} halted cleanly: ${law.formula}.`);
      continue;
    }
    if (law.status === 'insufficient_input') continue;

    if (law.lawId === 'law_density_buoyancy') {
      const density = law.outputs.find((o) => o.capability === 'density_kg_m3');
      const floats = law.outputs.find((o) => o.capability === 'floats');
      if (density && floats) {
        claims.push(
          `${name} has computed density ${density.value} kg/m³ — ${String(floats.summary).toLowerCase()}.`
        );
      }
    } else if (law.lawId === 'law_wing_loading_flight') {
      const fly = law.outputs.find((o) => o.capability === 'can_fly');
      const swim = law.outputs.find((o) => o.capability === 'can_swim');
      const resp = law.outputs.find((o) => o.capability === 'respire_underwater');
      if (fly) claims.push(`${name}: ${fly.summary}.`);
      if (swim?.value === true) claims.push(`${name}: ${swim.summary}.`);
      if (resp?.value === true) claims.push(`${name}: ${resp.summary}.`);
    } else if (law.lawId === 'law_material_fracture') {
      const brittle = law.outputs.find((o) => o.capability === 'brittle');
      const ductile = law.outputs.find((o) => o.capability === 'ductile');
      if (ductile?.value === true) {
        claims.push(`${name} behaves as a ductile material under impact.`);
      } else if (brittle?.value === true) {
        claims.push(`${name} behaves as a brittle material under sharp impact.`);
      } else if (brittle) {
        claims.push(`${name}: ${brittle.summary}.`);
      }
    } else if (law.lawId === 'law_kinematics_speed') {
      const speed = law.outputs.find((o) => o.capability === 'speed_m_s');
      if (speed) {
        claims.push(`${name} travels at an average speed of ${speed.value} m/s (${law.formula}).`);
      }
    } else if (law.lawId === 'law_force_acceleration') {
      const accel = law.outputs.find((o) => o.capability === 'acceleration_m_s2');
      if (accel) {
        claims.push(`${name} accelerates at ${accel.value} m/s² (${law.formula}).`);
      }
    } else if (law.lawId === 'law_kinetic_energy') {
      const ke = law.outputs.find((o) => o.capability === 'kinetic_energy_j');
      if (ke) {
        claims.push(`${name} carries kinetic energy ${ke.value} J (${law.formula}).`);
      }
    } else if (law.lawId === 'law_wave_speed') {
      const ws = law.outputs.find((o) => o.capability === 'wave_speed_m_s');
      if (ws) {
        claims.push(`${name} propagates at wave speed ${ws.value} m/s (${law.formula}).`);
      }
    } else if (law.lawId === 'law_ohms_law') {
      const curr = law.outputs.find((o) => o.capability === 'current_a');
      const pow = law.outputs.find((o) => o.capability === 'power_w');
      if (curr && pow) {
        claims.push(`${name} draws ${curr.value} A and dissipates ${pow.value} W (${law.formula}).`);
      }
    } else if (law.lawId === 'law_thermal_phase') {
      const phase = law.outputs.find((o) => o.capability === 'phase');
      if (phase) {
        claims.push(`${name} occupies the ${String(phase.value)} phase (${law.formula}).`);
      }
    } else if (law.lawId === 'law_solution_ph') {
      const cls = law.outputs.find((o) => o.capability === 'ph_class');
      const poh = law.outputs.find((o) => o.capability === 'poh');
      if (cls && poh) {
        claims.push(`${name} is ${String(cls.value)} with pOH ${poh.value} (${law.formula}).`);
      }
    } else if (law.lawId === 'law_molar_concentration') {
      const mol = law.outputs.find((o) => o.capability === 'molarity_m');
      if (mol) {
        claims.push(`${name} has molar concentration ${mol.value} M (${law.formula}).`);
      }
    }
  }

  return claims;
}
