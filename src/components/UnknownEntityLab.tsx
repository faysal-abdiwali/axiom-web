import { useMemo, useState } from 'react';
import {
  deriveCapabilitiesFromProperties,
  summarizeDerivedClaims,
} from '../engine/laws';
import type {
  AppendageType,
  EntityProperties,
  MaterialBondType,
} from '../engine/types';

interface EntityPreset {
  id: string;
  label: string;
  name: string;
  props: EntityProperties;
}

const PRESETS: EntityPreset[] = [
  {
    id: 'unknown_heavy_glider',
    label: 'Unknown Heavy Glider',
    name: 'Kestrel-X (invented)',
    props: {
      mass_kg: 80,
      volume_m3: 0.09,
      wing_area_m2: 0.2,
      appendage: 'feathered_wing',
      gill_present: false,
      medium_density_kg_m3: 1000,
      distance_m: 120,
      time_s: 6,
    },
  },
  {
    id: 'unknown_light_flyer',
    label: 'Unknown Coastal Flyer',
    name: 'Skimmer-B (invented)',
    props: {
      mass_kg: 2.2,
      volume_m3: 0.0029,
      wing_area_m2: 0.35,
      appendage: 'membranous_wing',
      gill_present: false,
      medium_density_kg_m3: 1000,
      distance_m: 90,
      time_s: 5,
    },
  },
  {
    id: 'unknown_alloy',
    label: 'Unknown Flexible Alloy',
    name: 'Alloy-47 (invented)',
    props: {
      mass_kg: 8.9,
      volume_m3: 0.001,
      bond_type: 'metallic',
      ductility_index: 0.72,
      hardness_mohs: 3.0,
      medium_density_kg_m3: 1000,
    },
  },
  {
    id: 'penguin_measured',
    label: 'Penguin (features)',
    name: 'Penguin',
    props: {
      mass_kg: 23,
      volume_m3: 0.0225,
      wing_area_m2: 0.04,
      appendage: 'flipper',
      gill_present: false,
      medium_density_kg_m3: 1025,
    },
  },
  {
    id: 'glass_measured',
    label: 'Glass (features)',
    name: 'Annealed Glass',
    props: {
      mass_kg: 2.5,
      volume_m3: 0.001,
      bond_type: 'amorphous_silica',
      ductility_index: 0.02,
      hardness_mohs: 5.5,
      medium_density_kg_m3: 1000,
    },
  },
];

function parseOptionalNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : undefined;
}

const STATUS_BADGE: Record<string, string> = {
  derived: 'text-[#6BA37A] border-[#6BA37A]/40',
  contextual: 'text-[#E0A96D] border-[#E0A96D]/40',
  domain_exit: 'text-[#E07A68] border-[#E07A68]/40',
  insufficient_input: 'text-[#9A958C] border-[#3A404B]',
};

export function UnknownEntityLab() {
  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id);
  const [entityName, setEntityName] = useState<string>(PRESETS[0].name);
  const [massKg, setMassKg] = useState<string>('80');
  const [volumeM3, setVolumeM3] = useState<string>('0.09');
  const [mediumDensity, setMediumDensity] = useState<string>('1000');
  const [appendage, setAppendage] = useState<AppendageType | ''>('feathered_wing');
  const [wingAreaM2, setWingAreaM2] = useState<string>('0.2');
  const [gillPresent, setGillPresent] = useState<boolean>(false);
  const [bondType, setBondType] = useState<MaterialBondType | ''>('');
  const [ductility, setDuctility] = useState<string>('');
  const [hardness, setHardness] = useState<string>('');
  const [distanceM, setDistanceM] = useState<string>('120');
  const [timeS, setTimeS] = useState<string>('6');

  const applyPreset = (preset: EntityPreset) => {
    setActivePresetId(preset.id);
    setEntityName(preset.name);
    setMassKg(preset.props.mass_kg !== undefined ? String(preset.props.mass_kg) : '');
    setVolumeM3(preset.props.volume_m3 !== undefined ? String(preset.props.volume_m3) : '');
    setMediumDensity(
      preset.props.medium_density_kg_m3 !== undefined
        ? String(preset.props.medium_density_kg_m3)
        : '1000'
    );
    setAppendage(preset.props.appendage ?? '');
    setWingAreaM2(
      preset.props.wing_area_m2 !== undefined ? String(preset.props.wing_area_m2) : ''
    );
    setGillPresent(Boolean(preset.props.gill_present));
    setBondType(preset.props.bond_type ?? '');
    setDuctility(
      preset.props.ductility_index !== undefined ? String(preset.props.ductility_index) : ''
    );
    setHardness(
      preset.props.hardness_mohs !== undefined ? String(preset.props.hardness_mohs) : ''
    );
    setDistanceM(preset.props.distance_m !== undefined ? String(preset.props.distance_m) : '');
    setTimeS(preset.props.time_s !== undefined ? String(preset.props.time_s) : '');
  };

  const properties: EntityProperties = useMemo(
    () => ({
      mass_kg: parseOptionalNumber(massKg),
      volume_m3: parseOptionalNumber(volumeM3),
      medium_density_kg_m3: parseOptionalNumber(mediumDensity),
      appendage: appendage || undefined,
      wing_area_m2: parseOptionalNumber(wingAreaM2),
      gill_present: appendage ? gillPresent : undefined,
      bond_type: bondType || undefined,
      ductility_index: parseOptionalNumber(ductility),
      hardness_mohs: parseOptionalNumber(hardness),
      distance_m: parseOptionalNumber(distanceM),
      time_s: parseOptionalNumber(timeS),
    }),
    [
      massKg,
      volumeM3,
      mediumDensity,
      appendage,
      wingAreaM2,
      gillPresent,
      bondType,
      ductility,
      hardness,
      distanceM,
      timeS,
    ]
  );

  const lawResults = useMemo(
    () => deriveCapabilitiesFromProperties(properties),
    [properties]
  );

  const derivedClaims = useMemo(
    () => summarizeDerivedClaims(entityName, lawResults),
    [entityName, lawResults]
  );

  return (
    <section
      aria-label="Unknown entity law derivation lab"
      className="border border-[#262A32] bg-[#14171B] p-6 sm:p-8 space-y-6"
    >
      <div className="border-b border-[#22262E] pb-4 space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#C29B61]">
          First-Principles Law Engine · Phase A
        </p>
        <h2 className="font-serif text-xl font-medium text-[#ECE8DF]">
          Test an Unknown Entity
        </h2>
        <p className="text-xs text-[#9A958C] max-w-3xl leading-relaxed">
          Enter raw measurable features for any real or invented entity. The laws below never look up the entity&apos;s name—they compute buoyancy, wing loading, material fracture, and average speed directly using the deterministic math AST.
        </p>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`border px-3 py-1.5 text-xs transition-colors ${
                isActive
                  ? 'border-[#C29B61] bg-[#C29B61]/15 text-[#ECE8DF]'
                  : 'border-[#2C313A] bg-[#0F1114] text-[#9A958C] hover:border-[#3D4350] hover:text-[#ECE8DF]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Inputs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <label className="block sm:col-span-2">
          <span className="text-[11px] text-[#9A958C]">Entity Name (ignored by laws)</span>
          <input
            type="text"
            value={entityName}
            onChange={(e) => {
              setActivePresetId('');
              setEntityName(e.target.value);
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Mass (kg)</span>
          <input
            type="number"
            step="any"
            value={massKg}
            onChange={(e) => {
              setActivePresetId('');
              setMassKg(e.target.value);
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Volume (m³)</span>
          <input
            type="number"
            step="any"
            value={volumeM3}
            onChange={(e) => {
              setActivePresetId('');
              setVolumeM3(e.target.value);
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Appendage</span>
          <select
            value={appendage}
            onChange={(e) => {
              setActivePresetId('');
              setAppendage(e.target.value as AppendageType | '');
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          >
            <option value="">Not specified</option>
            <option value="feathered_wing">Feathered wing</option>
            <option value="membranous_wing">Membranous wing</option>
            <option value="flipper">Flipper</option>
            <option value="fin">Fin</option>
            <option value="none">None</option>
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Wing / Surface Area (m²)</span>
          <input
            type="number"
            step="any"
            value={wingAreaM2}
            onChange={(e) => {
              setActivePresetId('');
              setWingAreaM2(e.target.value);
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Medium Density (kg/m³)</span>
          <input
            type="number"
            step="any"
            value={mediumDensity}
            onChange={(e) => {
              setActivePresetId('');
              setMediumDensity(e.target.value);
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          />
        </label>

        <label className="flex items-center gap-2 pt-5 text-xs text-[#D6D1C7]">
          <input
            type="checkbox"
            checked={gillPresent}
            onChange={(e) => {
              setActivePresetId('');
              setGillPresent(e.target.checked);
            }}
            className="accent-[#C29B61]"
          />
          Gills present
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Material Bond Type</span>
          <select
            value={bondType}
            onChange={(e) => {
              setActivePresetId('');
              setBondType(e.target.value as MaterialBondType | '');
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          >
            <option value="">Not specified</option>
            <option value="amorphous_silica">Amorphous silica</option>
            <option value="ionic">Ionic</option>
            <option value="covalent_network">Covalent network</option>
            <option value="metallic">Metallic</option>
            <option value="polymer">Polymer</option>
            <option value="molecular">Molecular</option>
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Ductility Index (0–1)</span>
          <input
            type="number"
            step="0.01"
            min="0"
            max="1"
            value={ductility}
            onChange={(e) => {
              setActivePresetId('');
              setDuctility(e.target.value);
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-[#9A958C]">Hardness (Mohs 1–10)</span>
          <input
            type="number"
            step="0.1"
            value={hardness}
            onChange={(e) => {
              setActivePresetId('');
              setHardness(e.target.value);
            }}
            className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2.5 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-[#9A958C]">Dist. (m)</span>
            <input
              type="number"
              step="any"
              value={distanceM}
              onChange={(e) => {
                setActivePresetId('');
                setDistanceM(e.target.value);
              }}
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-[#9A958C]">Time (s)</span>
            <input
              type="number"
              step="any"
              value={timeS}
              onChange={(e) => {
                setActivePresetId('');
                setTimeS(e.target.value);
              }}
              className="mt-1 w-full border border-[#2C313A] bg-[#0F1114] px-2 py-1.5 font-mono text-xs text-[#ECE8DF] focus:border-[#C29B61] focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Derived Conclusions */}
      <div className="border border-[#262A32] bg-[#0F1114] p-5 space-y-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A958C] mb-2">
            Derived Claims (Computed From Properties + Laws)
          </p>
          {derivedClaims.length > 0 ? (
            <ul className="space-y-1.5 font-serif text-sm text-[#ECE8DF]">
              {derivedClaims.map((claim, idx) => (
                <li key={idx}>{claim}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#8C877E]">
              Enter enough paired measurements (for example, mass + volume or bond type + ductility) to derive conclusions.
            </p>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2 border-t border-[#22262E] pt-4 text-xs">
          {lawResults.map((law) => (
            <div
              key={law.lawId}
              className="border border-[#22262E] bg-[#14171B] p-3.5 space-y-2 min-w-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[#ECE8DF]">{law.lawName}</span>
                <span
                  className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                    STATUS_BADGE[law.status] ?? 'text-[#9A958C] border-[#3A404B]'
                  }`}
                >
                  {law.status.replace('_', ' ')}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[#C29B61] break-words">
                {law.formula}
              </p>
              <p className="text-[11px] text-[#8C877E] leading-relaxed">
                {law.regimeNote}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
