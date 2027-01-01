# BabelLogic — Agent Handoff & Multi-Agent Guide

> **Start here for every new chat session or GitHub/local agent.**
> Read these three files in order before changing any code:
> 1. `/VISION.md` — current verified architecture, exact counts, laws, limits, and phase history.
> 2. `/ORIGINAL_CHAT_LOG.md` — the user's verbatim prompts (model responses redacted to save context) so the core idea never goes dry.
> 3. This file (`/AGENT_HANDOFF.md`) — how to work, verify, hand off, and safely collaborate (sequentially or in a multi-agent workflow).

---

## 1. The Core Vision (Do Not Flatten This)

- **Layered foundation, rooted in Logic:** Everything sits inside a single dependency tree:
  `Logic (depth 0)` → `Mathematics (1)` → `Physics (2)` → `Chemistry (3)` → `Biology (4)` → `Mind (5)` → `Society (6)` / `Language (6)` → `Artifact & Code (7, depends_on Physics + Society)`.
- Logic supplies foundational laws (identity `a = a`, non-contradiction `¬(p ∧ ¬p)`, excluded middle `p ∨ ¬p`, substitution, domain-exit guards). Each layer above builds on the structure beneath it rather than flattening words into an unstructured pile.
- **No random-noise-then-filter:** Construct valid output along domain sub-trees, verb frame contracts, modifier contracts, and derived laws.
- **First principles over memorized species flags:** Derive capabilities from properties + executable laws (`laws.ts`, `stemLaws.ts`), never hardcoded species exceptions.
- **Preserve contested frameworks side-by-side:** Where domains contain genuinely competing frameworks (`phys-cosmology`, `mind-consciousness`, `mind-agency`, `soc-ethics`, `soc-governance`), keep all branches visible under modality `contested`.
- **Internal exact execution:** Code snippets and math run through real zero-`eval` AST parsers/tracers (`astEvaluator.ts`, `programTracer.ts`), never guessed by prose rules or LLMs.
- **Zero LLM / zero AI API calls / zero `eval` / zero `Function`.**

---

## 2. How to Talk With the User (Important)

- Keep a **warm, direct, collaborative brainstorming tone**—the user enjoys thinking through architecture while you build.
- Engage what the user **actually wrote**. Never invent strawman claims they didn't make or repeat defensive caveats every turn.
- Cite **exact verified counts** from the codebase and tests (never guess).
- Keep final summaries short and plain-English, ending with 1–2 concrete next choices.

---

## 3. Repository Map

| Path | Responsibility |
| :--- | :--- |
| `src/engine/types.ts` | Shared types for coordinates, lexicon, Logic Tree, properties, laws, AST summaries, and modalities. |
| `src/engine/logicTree.ts` | 9-stem `LOGIC_TREE`, `CONCEPT_ONTOLOGY` (`48` nodes), capability resolution, `getLogicLineage()`, `getAllContestedBranches()`, `findContestedBranchByQuery()`. |
| `src/engine/wordTree.ts` | `51` word sub-trees (`WORD_SUBTREE_META`), `55/55` `VERB_FRAME_CONTRACTS`, `54/54` `MODIFIER_BRANCH_CONTRACTS`. |
| `src/engine/lexicon.ts` + `src/engine/lexiconExpansion.ts` | `420` entries (`293` nouns, `55` verbs, `54` adjectives, `34` `conceptId` links, `7` multi-sense nouns), `6` Arabic roots, branch-validated CSV importer. |
| `src/engine/laws.ts` + `src/engine/stemLaws.ts` | `13` AST-verified first-principles derivation laws (`4` core entity + `9` STEM) with strict domain-exit guards. |
| `src/engine/hooks.ts` | `55/55` `VERB_EVENT_HOOKS` + Layer 3 cross-branch chaining (no canned closing templates). |
| `src/engine/astEvaluator.ts` | Recursive-descent math/linear-equation solver + Python nested-loop Big-O analyzer. |
| `src/engine/programTracer.ts` | Safe zero-`eval` imperative execution tracer (`for`, `for-each`, `while`, `if`/`elif`/`else`, `break`/`continue`, `def`/`return` call frames, scalar lists, scalar dicts, `len()`, `.append()`, immutable step snapshots). |
| `src/engine/reasoningTasks.ts` | Multi-step generators (`linear_algebra`, `logic_chain`, `chained_stem_law`, `python_complexity`, `program_trace`). |
| `src/engine/factLedger.ts` + `src/engine/persistentLedger.ts` | Page-level contradiction/law-violation checker + `localStorage`-backed `250`-turn ledger & `JSONL` export. |
| `src/engine/symbolicChat.ts` | Deterministic plain-English router for the top-level `Chat` tab (capability Q&A, either/or choice Q&A, comparisons, counterfactuals, lineage tracing, contested debates, memory, math/code, honest gap replies). |
| `src/engine/babelGenerator.ts` + `src/engine/wordComposer.ts` + `src/engine/rules.ts` | Deterministic page generator, multi-page word composer, grammar/anti-redundancy rules, exact `O(V·N)` pruning stats, `JSONL` batch exporter. |
| `src/engine/engine.test.ts` | Automated `node:test` suite (`33` tests as of Phase M). |
| `src/components/` | Calm dark-ink editorial React UI (`#0F1114` / `#14171B` / `#ECE8DF` / `#C29B61`). |

---

## 4. Exact Verification Commands

Run locally (or in CI on every PR):

```bash
npm install
npx --yes tsx --test src/engine/engine.test.ts
npm run lint     # tsc --noEmit
npm run build    # vite build
```

All three must exit `0` before finishing any phase or merging any agent branch.
When editing UI files, also run the app (`npm run dev` on port `3000`) and visually inspect desktop (`1440x900`) and mobile (`390x844`) layouts for truncation, clipping, overflow, and console errors.

---

## 5. Multi-Agent / GitHub Handoff Protocol

To scale cleanly without context-window loss:

1. **One bounded phase per agent session.** Never ask one agent to rewrite 5 subsystems at once.
2. **Every agent starts by reading:** `VISION.md`, `ORIGINAL_CHAT_LOG.md`, `AGENT_HANDOFF.md`, and the exact engine file(s) it will touch.
3. **Branch / PR isolation (for parallel swarms):**
   - Lane A (Data & Ontology): `src/engine/lexiconExpansion.ts`, `src/engine/logicTree.ts`, `src/engine/wordTree.ts`, `src/engine/hooks.ts`.
   - Lane B (Tracer & Reasoning): `src/engine/programTracer.ts`, `src/engine/astEvaluator.ts`, `src/engine/reasoningTasks.ts`.
   - Lane C (UI & Chat Surface): `src/components/*`, `src/engine/symbolicChat.ts`, `src/engine/persistentLedger.ts`.
   - Avoid two parallel agents editing `src/engine/engine.test.ts` or `VISION.md` in the same commit without rebasing; keep tests additive.
4. **End-of-session handoff checklist (mandatory):**
   - Add at least one unit test covering the new phase.
   - Verify `tsx --test`, `npm run lint`, and `npm run build` all pass with zero failures.
   - Update `VISION.md` with exact new counts and completed phase bullet.
   - Append any new user prompt verbatim to `ORIGINAL_CHAT_LOG.md` (keeping model responses redacted).
   - Commit cleanly with a phase prefix (e.g., `phase-n: add mind/society concept nodes`).

---

## 6. Note on a Future Rust Port

Rewriting the **pure engine core** in Rust later is a strong move for speed (especially large-scale `JSONL` synthetic batch generation, `O(V·N)` pruning, CSV ingestion of tens of thousands of words, and fast symbolic search).

**Recommended path:**
1. Keep the **React UI** in TypeScript/Vite (it doesn't bottleneck on CPU).
2. Port **only `src/engine/*` (excluding React/UI)** into a Rust workspace crate (`crates/babel-core`) compiled to:
   - a native CLI binary for bulk `JSONL` generation, and/or
   - WebAssembly (`wasm-pack`) if the browser UI needs native speed.
3. Use the **existing TypeScript outputs as golden parity tests**: identical coordinates (`Hex/Wall/Shelf/Volume/Page`), identical PRNG streams, identical law derivations, and identical `programTracer` step snapshots must match byte-for-byte before switching over.
4. Stabilize the schema/contracts in TypeScript first so you don't port moving targets.
5. Note on environment: Rust runs cleanly **locally or on GitHub Actions**, not inside the AI Studio browser sandbox.

---

## 7. Next Candidate Phases (Pick One per Session)

- **Phase N — Mind, Society & Language Concept Nodes:** add measured/structural concept nodes & noun `conceptId` links matching the `Mind`/`Society`/`Language` stems (e.g., `court`, `contract`, `archive`, `library`, `neuron`, `compiler`, `parser`, `grammar`) + richer `symbolicChat.ts` cross-stem lookups.
- **Phase O — Tracer Extensions:** nested list/dict indexing (depth-bounded, e.g., max depth `2`), string slicing/methods (`.lower()`, `.split()`), or `while ... else` / `for ... else`.
- **Phase P — Golden Parity Snapshot Export:** write a small CLI script (`scripts/export_golden.ts`) dumping deterministic reference outputs (`pages`, `laws`, `traces`, `batches`) as JSON fixtures to serve as the regression suite for a future Rust port.
- **Phase Q — Scaled Branch-Tagged Lexicon Batch:** curate larger `word,frequency,stem,word_branch` CSV batches (1,000+ words) using the strict branch validator in `parseWordPoolCsv` so zero uncontracted nouns enter literal `[FACT]` slots.
