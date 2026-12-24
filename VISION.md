# BabelLogic — Vision, Architecture & Truth Sheet

> **Read this first** before changing the engine, adding rules, or proposing next steps. This document separates the **real long-term vision** from **what actually exists in the code today**, and lists the exact traps to avoid.

---

## 1. What BabelLogic Actually Is (and Is Not)

**What it is:**
A deterministic, rule-governed **symbolic / constructive generator** inspired by the Library of Babel. Given a coordinate address (`Hex / Wall / Shelf / Volume / Page`), a lexicon, a knowledge graph, and executable rules/laws, it constructs valid, trace-backed pages of English prose, Arabic tri-consonantal root phrases, deterministic math/Python AST derivations, tagged metaphors, and deadpan polarity inversions—all suitable for exporting as original, zero-scrape `JSONL` synthetic training data.

**What it is not:**
- **Not** a neural network or LLM (it has no learned weights and does not predict tokens statistically).
- **Not** an "I Do Not Know" refusal engine (metaphor, fiction, and polarity inversion are allowed—just explicitly tagged by modality so they never pretend to be literal `[FACT]`).
- **Not** a generate-random-noise-then-filter toy (nonsense must be prevented *at construction time*, never generated and discarded afterward).
- **Not** a chatbot or AI wrapper.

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
| **Layer 3 — Properties, Laws & Cross-Branch Hooks** | General measurable properties + reusable physical/logical laws that *derive* capabilities (even for unknown entities), plus shared event hooks (`motion`, `transfer`, `light`, `material_change`, `information`) that let multiple stems intersect automatically and pull in real AST math. | **Not built yet** *(highest-priority gap)* |
| **Layer 4 — Page Memory & Coherence** | Page-level fact ledger so later paragraphs actually build on earlier ones, cross-sentence contradiction/cycle checking, discourse variety, and zero pre-written closing sentences. | **Partial** *(has page-level dedup for exact triples, connectors, and verbs; still uses hand-written closing lines)* |
| **Layer 5 — Surface & Training Data Export** | Clean archival UI (`Browse`, `Compose`, `Search`, `Logic Tree`, `Lexicon & Export`), CSV word-pool importer, rule-proof inspector, and `JSONL` synthetic batch export with batch-level diversity metrics. | **Partial** *(UI, composer, search, and JSONL export exist; batch-level diversity/coverage metrics do not exist yet)* |

---

## 4. Honest Inventory of What Exists Today

Verified directly against the codebase:

- **Engine modules (`src/engine/`):** `types.ts`, `prng.ts`, `astEvaluator.ts`, `lexicon.ts`, `logicTree.ts`, `wordTree.ts`, `rules.ts`, `babelGenerator.ts`, `wordComposer.ts`, `engine.test.ts`.
- **Lexicon (`STARTER_WORD_POOL`):** **228** entries total — `113` nouns, `49` verbs, `48` adjectives, `8` adverbs, `5` prepositions, `3` code tokens, `2` math tokens; plus `6` Arabic tri-consonantal roots.
- **Knowledge structure:** `9` stems (`logic`, `mathematics`, `physics`, `chemistry`, `biology`, `mind`, `society`, `artifact`, `language`), `51` word sub-trees (all `113` nouns assigned to a registered sub-tree), `47` verb frame contracts, `48` modifier branch contracts, `18` concept ontology nodes, `6` semantic frames.
- **Verification:** `15` deterministic unit tests passing (`src/engine/engine.test.ts`), including a 54-page sweep across all 9 stems.

### Known Shortcuts & Technical Debt (Do Not Hide These)
1. **Hardcoded capability overrides, not law-derived:** `penguin: can_fly = false` and `glass: brittle = true` in `logicTree.ts` are still **memorized flags**, not computed from measurable properties and laws.
2. **Hand-written closing sentences still exist:** `STEM_CLOSING_TEMPLATES` in `babelGenerator.ts` contains pre-written sentences (e.g., *"Biological function holds only inside its structural boundary."*). They were a stopgap to remove a worse repeating fallback, and must be **deleted** once Layer 3/4 can chain real connected facts to close a paragraph.
3. **Mostly isolated stems per paragraph:** A Biology paragraph can borrow a Physics landscape noun (`horizon`, `river`) for contracted verbs like `flies` and `swims`, and other stems borrow contracted cross-stem objects, **but** true multi-stem chains (e.g., *event → physical law → calculated AST math → observer/metaphor* on one page) do not exist yet.
4. **Small vocabulary & narrow discourse shapes:** 113 nouns and a 3-sentence paragraph blueprint (`S1`, continuity `S2`, consequence/closing `S3`) will saturate quickly without Layer 3 hooks, richer clause shapes, and systematic sub-tree scaling.
5. **No batch diversity audit yet:** `generateSyntheticBatch` checks exact text uniqueness, but does not yet measure unique structural patterns, triple reuse across a whole dataset, or branch coverage.
6. **Pruning ratio rounds near 100%:** The Cartesian pruning percentage already sits around `99.99%` on the starter pool, which proves invalid combos are blocked—**not** that output prose is rich or deeply varied.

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

### Phase A — Property + Law Derivation Engine (First-Principles Pilot)
- Add a general schema for **measurable properties** on concepts (e.g., `mass_kg`, `volume_m3`, `wing_area_m2`, `body_medium`, `bond_type`, `hardness`, `distance_m`, `time_s`).
- Implement 3–4 small, pure, deterministic **derivation laws** (no hardcoded species names!):
  - **Density & Buoyancy:** `density = mass / volume` compared to medium density → derives `floats` / `sinks`.
  - **Aerodynamic Wing Loading (simplified regime):** derives `powered_flight_feasible` / `unlikely_flight` from mass, wing area, and wing morphology—with an honest regime note when simplified physics doesn't cover edge cases (e.g., insect vortex lift).
  - **Kinematics:** `speed = distance / time` via the deterministic math AST.
  - **Material Failure Class:** derives `brittle` vs. `ductile` from declared bond/elasticity features rather than a bare `brittle = true` tag.
- **Proof test (anti-bench-maxxing):** test the exact same laws on known items (`penguin`, `falcon`, `glass`) **and** on brand-new invented entities the engine has never seen before.
- Show the actual numeric/logical **derivation trace** alongside any memorized/contested flags in the UI.

### Phase B — General Cross-Branch Hooks (Layer 3) & Remove Canned Closings
- Tag verbs/events with general shared hooks: `motion`, `energy_transfer`, `radiative_light`, `material_change`, `information`, `governance`.
- Write one general chaining rule per hook so unrelated stems connect automatically across a single page (including real calculated math AST lines and explicitly stamped `[metaphor]` links).
- **Delete `STEM_CLOSING_TEMPLATES`** once every paragraph can close with a genuinely derived/chained line instead of a pre-written sentence.

### Phase C — Page Fact Ledger, Contradiction Check & Dataset Metrics (Layer 4 & 5)
- Track active entities, derived properties, and claims across all paragraphs of a page so later paragraphs build on earlier ones and flag/prevent contradictions.
- Add batch-level `JSONL` quality metrics: unique sentence skeletons, duplicate-triple rate, cross-branch coverage, and derived-vs-declared claim ratio.

### Phase D — Systematic Wide-Web Scaling
- Once Phases A–C produce genuinely rich, non-repetitive, law-grounded pages on the 9-stem core, expand the graph systematically (dozens of domains, hundreds → thousands of branch-tagged words) with automated validation tests guarding every edge, cycle, and contract.
- Add a clean **"Test an Unknown Entity"** panel inside Logic Tree so anyone can input features for a brand-new entity, watch the laws derive what it can/cannot do, and generate grounded sentences from the result.

---

## 8. Working Rules for Any Future Agent

1. **Be an honest technical partner, not a cheerleader.** Tell the user clearly when an idea has a real flaw, when something is hardcoded vs. derived, or when generated prose still sounds repetitive.
2. **Always inspect real generated output**, not just unit test assertions—print pages across unrelated stems and read them like an editor.
3. **Verify before claiming.** Cite real counts, real file paths, and real test outputs. Never describe unbuilt features as if they already exist.
4. **Update this `VISION.md`** whenever an architectural milestone moves from *Not built yet* to *Working* or when a known shortcut (like `STEM_CLOSING_TEMPLATES` or hardcoded `penguin` flags) is genuinely removed.
