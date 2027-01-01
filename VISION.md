# BabelLogic — Vision, Architecture & Truth Sheet

> **Read this first** before changing the engine, adding rules, or proposing next steps. This document separates the **real long-term vision** from **what actually exists in the code today**, and lists the exact traps to avoid.
> For multi-agent / GitHub handoffs, also read `/AGENT_HANDOFF.md` and `/ORIGINAL_CHAT_LOG.md` (user prompts verbatim, model responses redacted).

---

## 1. What BabelLogic Actually Is (and Is Not)

**What it is:**
A deterministic, rule-governed **symbolic / constructive generator** inspired by the Library of Babel. Given a coordinate address (`Hex / Wall / Shelf / Volume / Page`), a lexicon, a knowledge graph, and executable rules/laws, it constructs valid, trace-backed pages of English prose, Arabic tri-consonantal root phrases, deterministic math/Python AST derivations, tagged metaphors, and deadpan polarity inversions—all suitable for exporting as original, zero-scrape `JSONL` synthetic training data.

**What it is not:**
- **Not** a neural network or LLM (it has no learned weights and does not predict tokens statistically).
- **Not** an "I Do Not Know" refusal engine (metaphor, fiction, and polarity inversion are allowed—just explicitly tagged by modality so they never pretend to be literal `[FACT]`).
- **Not** a generate-random-noise-then-filter toy (nonsense must be prevented *at construction time*, never generated and discarded afterward).
- **Not** a chatbot or AI wrapper.
- **Explicitly out of scope (side quests):** natural literary prose, history trivia, and cultural fluency. The core focus is **verifiable reasoning** (logic, math, physics/chemistry laws, code/AST), **bounded persistent structured memory** (a `localStorage`-backed Fact Ledger capped at `250` turns), and **zero-scrape synthetic `JSONL` training data** for downstream models.

---

## 2. The North Star

The long-term goal is a clean, extensible, original data and reasoning engine that:

1. **Stands on Pure Logic** at the root (`a = a`, `¬(p ∧ ¬p)`, `p ∨ ¬p`, plurality, substitution, domain-exit `x/0 → undefined`) and branches out across a **wide, interconnected knowledge web** (Logic → Math → Physics → Chemistry → Biology → Mind → Society → Artifact/Code → Language, and eventually dozens more domains).
2. **Derives knowledge from features + laws instead of memorizing labels.**
   - *Memorized lookup (where we started):* store `"penguin → can_fly = false"`.
   - *First-principles derivation (where we are heading):* given raw measurable properties for an entity the system has **never seen before** (e.g., body mass, wing area, wing shape, bone density) plus general laws (e.g., lift vs. weight, buoyancy vs. water density), the engine **computes** whether it can fly or swim—and outputs the proof trace.
3. **Combines branches through shared hooks instead of staying in silos.**
   A single event (like a bird flying, a planet orbiting, a river eroding stone, or a cell metabolizing glucose) should let multiple relevant branches intersect naturally—Biology, Physics, real calculated Math (`v = d / t`), Mind, and tagged `[metaphor]`—without hand-written boilerplate lines.
4. **Produces genuinely diverse, non-repetitive, audit-traceable data** that can be inspected, tested, and used to train real downstream models with zero stolen web data.

---

## 3. Architectural Shape: Thin Layered Engine + Wide Web

Do **not** build a brittle 30-story vertical tower (`Layer 1 → Layer 2 → ... → Layer 30`). Real knowledge is usually only **6–10 dependency levels deep**, but **very wide** and **densely cross-connected**.

Keep the **engine** thin (5 clean layers) and let the **knowledge web inside it** grow wide:

| Layer | Job | Current Status |
| :--- | :--- | :--- |
| **Layer 1 — Babel & Grammar** | Deterministic PRNG coordinates (`Hex/Wall/Shelf/Volume/Page`), sentence skeletons, articles (`a/an/the`), countability, anti-redundancy, Arabic root templates, deterministic recursive-descent Math & Python AST evaluator. | **Working** (`prng.ts`, `rules.ts`, `astEvaluator.ts`, `babelGenerator.ts`) |
| **Layer 2 — Knowledge Web & Sub-Trees** | 9 core stems, `is_a` / `part_of` / `depends_on` relations, modality stamps, word sub-trees by scale/kind, verb frame contracts, modifier branch contracts. | **Working (pilot scale)** (`logicTree.ts`, `wordTree.ts`, `lexicon.ts`) |
| **Layer 3 — Properties, Laws & Cross-Branch Hooks** | General measurable properties + reusable physical/logical laws that *derive* capabilities (even for unknown entities), plus shared event hooks (`motion`, `energy_transfer`, `radiative_light`, `material_change`, `information`, `formal_order`) that let multiple stems intersect automatically and pull in real AST math. | **Working (pilot scale)** (`laws.ts`, `hooks.ts` — derives capabilities without species names and chains cross-stem links, physical laws, and varied AST math with zero canned closing lines) |
| **Layer 4 — Page & Session Memory** | Page-level Fact Ledger plus a bounded persistent multi-turn Fact Ledger Workbench (`localStorage`, capped at `250` turns) for contradiction/law-violation checks, exact `recall`, and `JSONL` export. | **Working (bounded localStorage)** (`factLedger.ts`, `persistentLedger.ts`, `FactLedgerWorkbenchView.tsx`) |
| **Layer 5 — Surface & Training Data Export** | Clean archival UI (`Browse`, `Compose`, `Search`, `Logic Tree`, `Lexicon & Export`), CSV word-pool importer, rule-proof inspector, and `JSONL` synthetic batch export with batch-level diversity metrics & counterfactual tasks. | **Working (pilot scale)** (`BatchExportView.tsx` — exports `law_derivation` & `counterfactual` tuples alongside prose/AST/metaphor/sarcasm and audits unique skeletons, duplicate triples, stem coverage, and derived/AST share) |

---

## 4. Honest Inventory of What Exists Today

Verified directly against the codebase:

- **Engine modules (`src/engine/`):** `types.ts`, `prng.ts`, `astEvaluator.ts`, `programTracer.ts`, `laws.ts`, `stemLaws.ts`, `reasoningTasks.ts`, `hooks.ts`, `factLedger.ts`, `persistentLedger.ts`, `symbolicChat.ts`, `lexicon.ts`, `lexiconExpansion.ts`, `logicTree.ts`, `wordTree.ts`, `rules.ts`, `babelGenerator.ts`, `wordComposer.ts`, `engine.test.ts`.
- **Lexicon (`STARTER_WORD_POOL` + `LEXICON_EXPANSION_PACK`):** **420** entries total — `293` nouns, `55` verbs, `54` adjectives, `8` adverbs, `5` prepositions, `3` code tokens, `2` math tokens; plus `6` Arabic tri-consonantal roots, **`34` nouns linked directly via `conceptId` to `34` distinct `CONCEPT_ONTOLOGY` nodes**, and **`7` explicit multi-sense polysemous nouns** (`cell`, `root`, `solution`, `current`, `power`, `field`, `node`) living across distinct Logic Tree walls with unique `id`, `senseId`, and `senseLabel`.
- **Knowledge structure:** `9` stems (`logic`, `mathematics`, `physics`, `chemistry`, `biology`, `mind`, `society`, `artifact`, `language`), `51` word sub-trees (100% of `293` nouns assigned to a registered sub-tree matching their `logicDomain`), **`55` verb frame contracts** (100% of `55` verbs contracted in `VERB_FRAME_CONTRACTS` and registered in `VERB_EVENT_HOOKS`, including `observes`, `breathes`, and `guides`), `54` modifier branch contracts (including `rigorous`, `empirical`, `thermal`, `aqueous`, `modular`, `lexical`), **`48`** concept ontology nodes (including property-driven `copper`, `water`, `circuit_12v`, `iron`, `ethanol`, `led_circuit`, `albatross`, `ostrich`, `whale`, `salmon`, `ice`, `steam`, `olive_oil`, `lemon_juice`, `seawater`, `aluminum`, `quartz`, `oak_wood`, `rain`, `nitrogen_gas`, `mercury`, `cork`, `vinegar`, `baking_soda_solution`, `human_blood`, `stomach_acid`, `cheetah`, `hummingbird`, `solar_panel`, and `sound_wave`), **`5` contested branch sets** preserved side-by-side (`phys-cosmology`, `mind-consciousness`, `mind-agency`, `soc-ethics`, `soc-governance`), `6` semantic frames, `13` AST-verified first-principles derivation laws (`4` core entity laws + `9` STEM laws in `stemLaws.ts`), **`5`** multi-step reasoning generators (`reasoningTasks.ts`, including compact AST + state-delta `generateProgramTraceTask` with loop, branch, function-call, list/array, and `dict_tally` variants), a safe zero-`eval` imperative execution tracer (`programTracer.ts`, supporting `def`/`return` call frames, `if`/`elif`/`else`, `break`/`continue`, list literals, bounded dictionary/map literals `{k: v}` with string keys/scalars, indexing/mutation, `.append()`, `len()`, `KeyError`, and `for x in arr:` / `for k in scores:`, max `25` loop iterations / `80` steps / `8` call depth / `32` list items / `32` dict keys), and `6` shared Layer 3 verb event hook tags.
- **UI lab & audit:** **Test an Unknown Entity** panel in `Logic Tree` (`src/components/UnknownEntityLab.tsx`), **Layer 3 Event Hook** & **Layer 4 Page Fact Ledger** inside Rule Proofs (`src/components/ExplorerView.tsx`), **Dataset Diversity & Grounding Audit** in `BatchExportView.tsx`, **Logic Tree Wall + Sense Label + Quarantined CSV Import Report** in `WordPoolView.tsx`, top-level **`Chat`** (**Symbolic Chat**, `src/components/FactLedgerWorkbenchView.tsx` + `src/engine/symbolicChat.ts`, also mirrored under `Lexicon & Export → Symbolic Chat`), and the interactive **Execution Trace** frame stepper (with `Function Call`, `Array Loop`, `Dict Tally`, & `Elif & Break` presets, live `Call Stack` readout, bracketed list formatting, and JSON-style dict formatting) inside `Rules & AST Lab` (`src/components/RuleEngineView.tsx`).
- **Verification:** **`33`** deterministic unit tests passing (`src/engine/engine.test.ts`), including multi-page sweeps across all 9 stems, invented-entity law tests, all `9` STEM laws + domain-exit guards, multi-step linear algebra / logic chains / two-step law chains / Python Big-O / compact `program_trace` tests (including `dict_tally`), zero-canned-closing cross-branch hook assertions, Fact Ledger contradiction/law-violation tests, persistent multi-turn command flow (including `why ice`, `why ostrich`, `why ethanol`, `ohm`, `solve`, single-line `complexity`, `trace ...` with arrays & dicts, capability contradictions, law violations, metaphor exemption, `recall`, and `JSONL` export), plain-English **Symbolic Chat** routing (capability & either/or choice Q&A such as `Is human blood acidic or basic?`, `How does hummingbird connect to logic?` lineage tracing, contested side-by-side branches for `ethics`, `governance`, `consciousness`, `free will`, and `cosmology`, `Compare mercury and cork`, counterfactual mutations like `Double the mass of ice`, implicit-multiply `Solve 3x + 5 = 20`, `Ohm's law`, `Remember`/`Recall` memory preserving exact user phrasing, contradiction/law violation catching, and honest out-of-domain gap responses), safe step-by-step program execution (`for`, `for-each`, `if`/`elif`/`else`, `while`, `break`/`continue` with loop-depth guards, `def`/`return` isolated frames, call-stack depth guard at `8`, bounded lists & dicts with immutable step snapshots, negative indexing, out-of-range `IndexError`, missing-key `KeyError`, division-by-zero exit, bounded truncation), automated `LOGIC_TREE` / `CONCEPT_ONTOLOGY` DAG cycle checks, 100% unique `id` + noun-to-wall stem alignment across all `420` entries, **100% verb contract & event-hook coverage (`55/55`)**, `34/34` `conceptId` link validation, scientific verb/modifier exclusions (`ostrich` blocked from `swims`, `iron`/`wood`/`cork` blocked from `dissolves`, `aqueous` blocks `wood`/`mercury`), multi-sense polysemy isolation, branch-validated CSV quarantine checks, exact `sarcasm` modality & Arabic non-duplication checks, and a **60-sample** all-5-rules batch with `0%` duplicate triples (`O(V·N)` exact pruning stats).

### Known Shortcuts & Technical Debt (Do Not Hide These)
1. **Fallback AST math on prose pages still triggers when neither entity has a `conceptId`:** `hooks.ts` now derives laws across **both** subject and object (covering flight, buoyancy, thermal phase, pH, material fracture, and Ohm's law), and `34` ontology nodes are now linked directly from everyday nouns (`ostrich`, `albatross`, `whale`, `salmon`, `iron`, `aluminum`, `ice`, `wood`, `steam`, `seawater`, `oil`, `quartz`, `ethanol`, `rain`, `nitrogen`, `mercury`, `cork`, `vinegar`, `blood`, `cheetah`, `hummingbird`, etc.), though sentences using the remaining unlinked nouns still fall back to cross-stem links or AST arithmetic.
2. **Fact Ledger Workbench & Program Tracer are strictly bounded and deterministic:** `persistentLedger.ts` stores up to **`250` turns** (`750` facts, `250` conflicts) in browser `localStorage`, and `programTracer.ts` executes a tiny imperative subset capped at **`25` loop iterations / `80` steps / `8` call frames / `32` list items / `32` dict keys** (no `eval`, no nested lists/dicts, no real OS kernel, no free-form NLP, no LLM/AGI capabilities).
3. **Curated wall scaling vs. bulk English ingestion:** `parseWordPoolCsv` now validates `word_branch` strictly and quarantines unknown/mismatched walls, while legacy `word,frequency,stem` rows still import as `unmapped` for backward compatibility. Reaching thousands of contracted words will require curated/semi-automated branch tagging batches rather than dumping raw uncontracted dictionaries straight into the engine.
4. **Pruning ratio rounds near 100%:** The Cartesian pruning percentage already sits around `99.99%` on the starter pool, which proves invalid combos are blocked—**not** that output prose is rich or deeply varied.
5. **Prose diversity vs. `word_branch` depth:** Even with `404` entries across `51` sub-trees, prose still relies on relatively few verb skeletons (`23` across 60 mixed samples) and `dopamine` / `catalyst` checks prove continuous reading of real output remains essential as walls grow.

---

## 5. Non-Negotiable Anti-Patterns (Traps to Avoid)

Every future contributor or agent must avoid these:

1. **No bench-maxxing (single-example hardcoding).** Never write special code for one showcase example (e.g., special logic just for `falcon + flies + 120m/6s`). Every law, hook, and rule must be **general** and verified on multiple unrelated stems (e.g., `planet orbits star`, `river erodes granite`, `cell metabolizes glucose`, `solvent dissolves crystal`).
2. **No hand-written boilerplate definitions or closing lines.** Do not patch awkward endings with canned prose templates; derive the next sentence from connected branches, properties, or laws.
3. **No post-hoc gibberish filtering.** Construct only along valid grammar slots, branch contracts, and laws.
4. **No blunt character rules.** A blanket ban like *"forbid 4 consonants or 4 repeated chars"* breaks real words (`strengths`, `rhythms`, `0000`, identifiers). Any orthographic rule must be language- and token-aware.
5. **No rigid 30-layer vertical towers.** Keep the engine shallow (5 layers) and grow the knowledge graph **wide** with clean cross-links and typed edges.
6. **No conflating pruning with variety.** Eliminating 99.99% of nonsense does not stop repetitive phrasing or shallow reasoning. Always inspect *actual generated pages* with critical eyes, not just pass/fail regexes.
7. **No bloated UI.** Keep the calm dark-ink editorial Library of Babel feel (`#0F1114` / `#14171B` / `#ECE8DF` / `#C29B61`, `Fraunces` / `Plus Jakarta Sans` / `JetBrains Mono`). No 3D spheres, no floating bubbles, no noisy dashboards or pill clutter.
8. **No fake honesty.** Never claim the app "understands", "learns", or "discovers truth by itself" when a rule is actually hardcoded. Label clearly what is *computed by law* vs. *declared as input fact/override* vs. *contested*.

---

## 6. Real Limits & Engineering Truths to Keep Visible

Being realistic keeps this project actually buildable:

- **Input features must come from somewhere.** Pure logic cannot invent a creature's mass or wing area on its own. First-principles derivation works when measurements/features are supplied (manually, from a structured dataset, or from a future perception front-end).
- **Clean formulas don't cover every domain equally.** Physics, Math, Logic, and parts of Chemistry yield exact or clean derived laws (`density = mass / volume`, `v = d / t`, `x / 0 → undefined`, lift/weight regimes). Even in Physics/Biology, naive formulas miss edge cases (e.g., unsteady insect flight). Human domains (psychology, law, sarcasm, social norms, aesthetics) rely much more on contextual rules, norms, and explicitly marked contested branches.
- **Branch granularity matters more than rule count.** One clean branch split (separating `biology/cell` from `biology/molecular/catalyst`) eliminates more bugs—and stays easier to maintain—than ten brittle word-specific exceptions.
- **Graph consistency is the scaling risk.** Moving from 9 stems to dozens of domains introduces risks of accidental cycles, conflicting inheritance, or one bad edge corrupting thousands of pages. Automated tests over the whole graph are mandatory as it grows.
- **Complement to LLMs, not a drop-in clone.** A symbolic engine shines at exactness, provenance, zero-scrape synthetic data, and verifiable reasoning traces. It does not replace an LLM's fluency on messy open-ended conversation.

---

## 7. Phased Roadmap

Work in small, honest, verifiable steps—always testing across unrelated stems:

### Phase A — Property + Law Derivation Engine (First-Principles Pilot) — DONE
- Implemented `src/engine/laws.ts` with measurable properties (`mass_kg`, `volume_m3`, `wing_area_m2`, `appendage`, `gill_present`, `medium_density_kg_m3`, `bond_type`, `ductility_index`, `hardness_mohs`, `distance_m`, `time_s`).
- Removed hardcoded `penguin.overrides` (`can_fly = false`, `can_swim = true`) and `glass.licences.brittle = true`; all are now derived from measured properties via `law_density_buoyancy`, `law_wing_loading_flight`, `law_material_fracture`, and `law_kinematics_speed` (AST-verified, strict `domain-exit` on zero denominators, `insufficient_input` when features are missing).
- Added the **Test an Unknown Entity** interactive lab (`src/components/UnknownEntityLab.tsx`) inside `Logic Tree`.
- Verified via unit tests on both catalogued concepts (`penguin`, `falcon`, `fish`, `glass`) and invented entities (`Kestrel-X`, `Skimmer-B`, `Alloy-47`).

### Phase B — General Cross-Branch Hooks (Layer 3) & Remove Canned Closings — DONE
- Created `src/engine/hooks.ts` with `VERB_EVENT_HOOKS` tagging verbs across 6 general hook tags: `motion`, `energy_transfer`, `radiative_light`, `material_change`, `information`, and `formal_order`.
- Wired `buildCrossBranchFollowup` into `src/engine/babelGenerator.ts` to chain derived physical laws (`law_wing_loading_flight`, `law_density_buoyancy`), object-anchored cross-stem contract links (avoiding repetitive generic `observes` jumps and adjacent connector collisions), and varied deterministic AST math checks.
- **Deleted `STEM_CLOSING_TEMPLATES`** completely; every paragraph closes with a derived law, cross-stem link, or verified AST calculation.
- Exposed `Layer 3 Event Hook` traces inside the `Rule Proofs` inspector (`src/components/ExplorerView.tsx`).
- Verified across all 9 stems (`4` pages × `9` stems) in unit test #17 plus manual reading of generated output.

### Phase C — Fact Ledger, Contradiction Check, Counterfactuals & Dataset Metrics (Layer 4 & 5) — DONE
- Created `src/engine/factLedger.ts` with `buildFactLedgerFromEntries`, `checkClaimAgainstLedger` (detects duplicate literal claims, boolean/value capability contradictions, and derived law violations while exempting metaphor/sarcasm), and `computeBatchDiversityMetrics`.
- Attached `factLedger` to every generated `BabelPage` and surfaced the compact **Layer 4 · Page Fact Ledger** table inside Rule Proofs (`src/components/ExplorerView.tsx`).
- Added live-computed `law_derivation` and `counterfactual` reasoning tuples (over anonymous unknown entities via `laws.ts`, e.g., doubling mass or compressing volume) to `generateSyntheticBatch` and exported `task_type` + `semantic_triple` in `JSONL`.
- Surfaced the **Dataset Diversity & Grounding Audit** strip in `BatchExportView.tsx` (`Unique Skeletons`, `Duplicate Triples`, `Law / AST Verified`, `Cross-Branch`, `Counterfactuals`, and stem coverage).

### Phase D — Core Engine Expansion (Law Library, Triple Dedup & Graph Guards) — DONE (Wave 1)
1. **Expanded general AST-verified STEM laws (`src/engine/stemLaws.ts` wired into `laws.ts`):** added 9 general, zero-hardcode laws (`law_logic_deduction` with symmetric non-contradiction, `law_force_acceleration`, `law_kinetic_energy`, `law_wave_speed`, `law_ohms_law`, `law_thermal_phase`, `law_solution_ph`, `law_molar_concentration`, `law_geometry_area`) — bringing total laws to **13**, all with strict `domain_exit` handling on invalid bounds/zero denominators.
2. **Expanded measured-property ontology & automated graph guards:** added `12` measured properties to `EntityProperties` plus `copper`, `water`, and `circuit_12v` nodes to `CONCEPT_ONTOLOGY` (all derived via `laws.ts`), and added automated DAG cycle checks (`LOGIC_TREE` + `CONCEPT_ONTOLOGY`) and 100% noun-to-sub-tree validation in `engine.test.ts`.
3. **Fixed `semantic_triple` deduplication & enriched `JSONL` tasks:** `generateSyntheticBatch` now deduplicates by parameter-grounded `semantic_triple` as well as surface text (**`0%` duplicate triples** verified on 12-, 30-, and 40-sample batches; `9/9` stems, `18` unique skeletons, `46.7%` law/AST verified on 30 samples).
- **Phase E — Balanced Data Factory, Multi-Step Reasoning & STEM Lexicon Wave — DONE**
  - Created `src/engine/reasoningTasks.ts` with AST-verified multi-step linear algebra solving (`ax + b = c`, `ax - b = c`, `a(x + d) = c`), multi-premise logic chains (hypothetical/disjunctive syllogism, De Morgan's Law), two-step chained STEM laws (`F,m → a → v → KE`, `V,R → I,P → E`, molarity dilution conservation `M₁V₁ = M₂V₂`), and live `analyzePythonComplexity` Big-O Q&A.
  - Expanded `STARTER_WORD_POOL` from `228` → **`252`** tokens (`113` → **`137`** nouns) across Logic, Math, Physics, Chemistry, Artifact, and Language, updated `wordTree.ts` exclusions (`copper`, `alloy`, `lens`, `vector`, `polynomial`, `derivative`), and added `copper`/`water`/`ethanol`/`glass` to `ZERO_ARTICLE_NOUNS`.
  - Fixed two real batch bugs: `specialized.slice(0, 2)` in `generateBabelPage` (now rotates across all enabled specialized rules) and quota-balancing starvation in `generateSyntheticBatch` (verified `12/6/6/6/6` exact 2:1:1:1:1 mix across all 5 rule families on a 36-sample batch, `2/2/2/2/2/2` across 12 samples, **`0%` duplicate triples**).
- **Phase F — Organized Multi-Sense Lexicon Walls, Branch-Validated CSV & O(V·N) Scaling — DONE**
  - Fixed both Phase E export bugs: added `'sarcasm'` to `ModalityStamp` (exported in `generateSarcasmEntry`, `factLedger.ts`, `wordComposer.ts`, `logicTree.ts`, and `generateSyntheticBatch`) and removed the doubled Arabic script prefix in `JSONL` completions.
  - Added multi-sense word support (`senseId`, `senseLabel`, `senseNote`) so polysemous nouns (`cell`, `root`, `solution`, `current`, `power`, `field`, `node`) inhabit multiple distinct Logic Tree walls cleanly without flattening meaning.
  - Created `src/engine/lexiconExpansion.ts`, growing `STARTER_WORD_POOL` from `252` → **`404`** entries (`137` → **`277`** nouns, `55` verbs, `54` adjectives) with **100%** noun-to-wall stem alignment and **6** new verb/modifier contracts (`validates`, `derives`, `emits`, `absorbs`, `encodes`, `refines`; `rigorous`, `empirical`, `thermal`, `aqueous`, `modular`, `lexical`), plus fixed the real `dopamine → nourishes` / `magma → nourishes` biological edge cases caught by reading generated output.
  - Upgraded `parseWordPoolCsv` to validate `word_branch` strictly against `WORD_SUBTREE_META`, support multi-sense rows, and report **mapped vs. legacy unmapped vs. quarantined** rows (surfaced in `WordPoolView.tsx` alongside the new `Logic Tree Wall`, `Sense Label`, and `Branch / Sense` table column).
  - Optimized `calculatePruningStats` in `src/engine/rules.ts` from `O(V·N²)` to exact `O(V·N)`, dropping the full 25-test suite (including a 60-sample mixed batch) from timeout to ~26s.
- **Phase G — Verb Hook Wiring, Measured-Property Nodes & Persistent Fact Ledger Workbench — DONE**
  - Registered Phase F's 6 new verbs (`validates`, `derives`, `emits`, `absorbs`, `encodes`, `refines`) in `VERB_EVENT_HOOKS` (`src/engine/hooks.ts`), bringing hook coverage to all **53** contracted verbs.
  - Added 3 measured-property concept nodes (`iron`, `ethanol`, `led_circuit`) to `CONCEPT_ONTOLOGY` (`src/engine/logicTree.ts`, `21 → 24` concepts), all deriving density, buoyancy, thermal phase, molarity, ductility, or Ohm's law values purely through `laws.ts` / `stemLaws.ts`.
  - Built `src/engine/persistentLedger.ts` (`MAX_LEDGER_TURNS = 250`, bounded `localStorage` persistence, zero `eval`, zero LLM calls) supporting `why`/`inspect`, `assert`/`check` (with contradiction, law-violation, and `[metaphor]`/`[sarcasm]` exemption checks), `recall`, direct STEM laws (`ohm`, `force`, `ke`, `wave`, `phase`, `ph`, `molarity`, `area`, `logic`), `solve`/`calc`, single-line-expanded Python `complexity`, and `JSONL` export.
  - Built `src/components/FactLedgerWorkbenchView.tsx` and mounted it as the 4th sub-tab inside `Lexicon & Export` (`src/components/WorkspaceToolsView.tsx`), keeping the primary top navigation at 5 calm items.
- **Phase H — General-Knowledge Ontology Wave & Deterministic Program Execution Tracer — DONE**
  - Added 12 everyday general-knowledge measured-property concepts (`albatross`, `ostrich`, `whale`, `salmon`, `ice`, `steam`, `olive_oil`, `lemon_juice`, `seawater`, `aluminum`, `quartz`, `oak_wood`) to `CONCEPT_ONTOLOGY` (`24 → 36` nodes, zero hardcoded capability overrides; e.g., `ostrich` flightlessness derives purely from wing loading `110 / 0.14 = 785.7 kg/m² > 25`).
  - Expanded `hooks.ts` Layer 3 law resolution to inspect **both subject and object** across flight, buoyancy, thermal phase, material fracture, pH, and Ohm's law before falling back to generic arithmetic.
  - Built `src/engine/programTracer.ts` — a safe, zero-`eval` imperative AST parser and bounded step-by-step execution tracer (`MAX_LOOP_ITERS = 25`, `MAX_TRACE_STEPS = 80`) supporting assignments, arithmetic/comparison/boolean ops, `print`, `if/else`, `for ... in range(...)`, and `while`, plus single-line semicolon expansion.
  - Wired the tracer into `Rules & AST Lab` (`Execution Trace` mode with frame stepper, highlighted mutated memory cells, stdout readout, and parsed AST) and into `Fact Ledger Workbench` (`trace ...` command plus `why ice` and `why ostrich` quick actions).
- **Phase I — Noun-to-Ontology Links, Call-Frame Tracing & Compact Execution-Trace JSONL — DONE**
  - Linked `ethanol`, `quartz`, `albatross`, and `salmon` directly to their `CONCEPT_ONTOLOGY` nodes and added `9` everyday general-knowledge nouns (`iron`, `aluminum`, `ice`, `wood`→`oak_wood`, `steam`, `seawater`, `oil`→`olive_oil`, `ostrich`, `whale`) to `src/engine/lexiconExpansion.ts` (`404 → 413` entries, `277 → 286` nouns, **`26` linked `conceptId` nodes**), tightening `wordTree.ts` exclusions (`ostrich` excluded from `swims`, `iron`/`aluminum`/`ice`/`wood` excluded from `dissolves`, `aqueous` scoped off `wood`/`iron`/`oil`/`ethanol`).
  - Added user-defined `def name(args): ... return expr` **isolated local call-frame tracing** and live `callStack` snapshots to `src/engine/programTracer.ts` with a strict `MAX_CALL_DEPTH = 8` recursion guard (zero `eval`), plus `FuncDef`/`Return` AST nodes.
  - Added `generateProgramTraceTask` in `src/engine/reasoningTasks.ts` emitting compact AST + `S01[L1]` state-delta transition traces verified live by `traceProgramExecution`, and rotated it into `math_python_ast` slot `2` in `src/engine/babelGenerator.ts` (`artifact` focus or 18+ sample mixed batches emit `program_trace(...)` tuples while keeping `9/9` stem coverage on seed `4201`).
  - Added the `Function Call` preset and live `Call Stack (depth/8)` readout inside `Execution Trace` (`src/components/RuleEngineView.tsx`).
- **Phase J — List/Array Execution Tracing & Everyday Atmosphere/Material Nodes — DONE**
  - Extended `src/engine/programTracer.ts` with bounded scalar lists (`MAX_LIST_LENGTH = 32`), immutable per-step array snapshots (`cloneEnv`), index reads (including negative indices) and out-of-bounds `IndexError`, indexed assignments (`arr[i] = ...`), `.append()`, built-in `len()`, and `for x in arr:` iteration (`IndexAssign`, `Append`, `ForEach` AST nodes), plus `formatProgramValue`.
  - Added `list_sum` and `list_mutate` variants to `generateProgramTraceTask` (`src/engine/reasoningTasks.ts`) and clean bracketed list formatting inside `Fact Ledger Workbench` (`src/engine/persistentLedger.ts`) and `Execution Trace` (`Array Loop` preset in `src/components/RuleEngineView.tsx`).
  - Added `6` measured-property atmosphere & everyday material concepts (`rain`, `nitrogen_gas`, `mercury`, `cork`, `vinegar`, `baking_soda_solution`) to `CONCEPT_ONTOLOGY` (`36 → 42`), linked `nitrogen` → `nitrogen_gas`, and added `rain`, `mercury`, `cork`, and `vinegar` to `LEXICON_EXPANSION_PACK` (`413 → 417` entries, `286 → 290` nouns, **`31` linked `conceptId` nodes**) with tightened `wordTree.ts` exclusions.
- **Top-Level Symbolic Chat Window (`Chat` tab) — DONE**
  - Created `src/engine/symbolicChat.ts` — a deterministic, zero-LLM / zero-`eval` plain-English router wrapping `persistentLedger.ts`, `CONCEPT_ONTOLOGY`, `laws.ts`, `stemLaws.ts`, and `programTracer.ts` (concept alias resolution, yes/no capability questions, `why` explanations, side-by-side concept comparisons, counterfactual property mutations, plain-English `Ohm's law`/physics/algebra with implicit multiplication, `trace`-less Python snippets, `Remember`/`Recall` memory preserving exact user phrasing, contradiction/law violation catching, and honest out-of-domain gap reporting).
  - Upgraded `src/components/FactLedgerWorkbenchView.tsx` into a calm chronological two-sided conversation window with expandable `Rule Trace` steps, clickable starter prompts, interactive `Fact Memory` recall table, and bounded `250`-turn `localStorage` persistence; promoted **`Chat`** to the top navigation bar (`src/components/TopBar.tsx`, `src/App.tsx`).
- **Phase K — Bounded Dictionary Tracing, Biology/Acoustics/Energy Concepts & Logic-Chain Lineage — DONE**
  - Extended `src/engine/programTracer.ts` with bounded scalar dictionaries/maps (`MAX_DICT_KEYS = 32`, string literals, `{k: v}` literals rejecting nested lists/dicts, `len()`, subscript lookup with `KeyError`, dict `index_assign`, `for k in scores:` iteration, and deep immutable step snapshots).
  - Added the `dict_tally` variant to `generateProgramTraceTask` (`src/engine/reasoningTasks.ts`) and the **`Dict Tally`** preset inside `Execution Trace` (`src/components/RuleEngineView.tsx`).
  - Added `6` measured-property concepts (`human_blood`, `stomach_acid`, `cheetah`, `hummingbird`, `solar_panel`, `sound_wave`) to `CONCEPT_ONTOLOGY` (`42 → 48`, zero hardcoded overrides) and linked `blood`, `cheetah`, and `hummingbird` in `src/engine/lexiconExpansion.ts` (`417 → 420` entries, `290 → 293` nouns, **`34` linked `conceptId` nodes**).
  - Added `logic_lineage` introspection to `src/engine/symbolicChat.ts` (e.g., `"How does hummingbird connect to logic?"`), printing the `Logic → … → Biology` stem dependency chain, `is_a` chain, derived law count, and explicitly separating **measured empirical inputs** from pure logic; also fixed either/or choice questions (`"Is human blood acidic or basic?"` now answers `"Human Blood: ph_class = basic."` directly).
  - Updated `STARTER_PROMPTS` in `src/components/FactLedgerWorkbenchView.tsx` and verified with **`31` passing unit tests** and desktop/mobile Playwright screenshots.
- **Phase L — 100% Verb Contracts/Hooks & Contested Mind/Society Branches — DONE**
  - Closed the last domain-coverage gaps in `src/engine/wordTree.ts` (`breathes` under `biology`, `observes` under `mind`) and `src/engine/hooks.ts` (`breathes`, `guides`), reaching **100% coverage across all `55/55` verbs** (alongside `293/293` nouns, `54/54` adjectives, `48/48` concepts, and `420/420` lexicon entries).
  - Added `4` contested branch sets inside `LOGIC_TREE` (`mind-consciousness`, `mind-agency` under `Mind`; `soc-ethics`, `soc-governance` under `Society`) preserving competing frameworks side-by-side (`5` contested branch sets total with `phys-cosmology`), plus `getAllContestedBranches()` / `findContestedBranchByQuery()` in `src/engine/logicTree.ts`.
  - Wired contested-branch routing into `Symbolic Chat` (`src/engine/symbolicChat.ts`) with full stem lineage and modality `'contested'`, fixed the hardcoded `origin-of-manifold` subheading in `src/components/LogicTreeView.tsx`, and trimmed the redundant note line from `handleLineageQuestion`.
  - Updated `STARTER_PROMPTS` in `src/components/FactLedgerWorkbenchView.tsx` and verified with **`32` passing unit tests**, clean build/lint, and desktop/mobile Playwright checks.
- **Phase M — Tracer Control Flow (`elif`, `break`, `continue`) & Multi-Agent Handoff Docs — DONE**
  - Extended `src/engine/programTracer.ts` with `elif` chains, `break`, `continue`, AST nodes (`Elif`, `Break`, `Continue`), and a `loopDepth` guard preventing `break`/`continue` outside loops or across function boundaries.
  - Added the **`Elif & Break`** preset in `src/components/RuleEngineView.tsx` and verified with **`33` passing unit tests**.
  - Created **`/AGENT_HANDOFF.md`** (repo map, verification commands, parallel agent lanes, communication guide, and Rust parity-port plan) and **`/ORIGINAL_CHAT_LOG.md`** (user messages verbatim from Phase D onward, model responses redacted to save context window).
- **Next Candidates (Phase N):** see `/AGENT_HANDOFF.md` §7 (Mind/Society/Language concept nodes, nested structures/string methods in `programTracer.ts`, golden parity snapshot export for a future Rust core port, or scaled branch-tagged CSV lexicon batches).

### Optional Diagnostic Lens (Keep Thin — Never Let It Hijack Focus)
- The **Symbolic Chat** window (`Chat` tab) is a deterministic rule/law/AST chat workbench—not an LLM, not an AGI, and not unbounded memory (`250`-turn cap in `localStorage`). Use it to ask plain-English questions, test counterfactuals, catch contradictions, trace code, spot real knowledge gaps honestly, and export clean `JSONL` records.

---

## 8. Working Rules for Any Future Agent

1. **Be an honest technical partner, not a cheerleader.** Tell the user clearly when an idea has a real flaw, when something is hardcoded vs. derived, or when generated prose still sounds repetitive.
2. **Always inspect real generated output**, not just unit test assertions—print pages across unrelated stems and read them like an editor.
3. **Verify before claiming.** Cite real counts, real file paths, and real test outputs. Never describe unbuilt features as if they already exist.
4. **Update this `VISION.md`** whenever an architectural milestone moves from *Not built yet* to *Working* or when a known shortcut (like `STEM_CLOSING_TEMPLATES` or hardcoded `penguin` flags) is genuinely removed.
