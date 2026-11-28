# Plan P-003: FX Copy Polish & Portfolio-Wide Declarative Statement Style

- **Status:** Completed
- **Branch:** `2026NG_CHAT_1`
- **Scope:** Address owner feedback (`p1`–`p7`) on `fx-quant-trading`, update `bilingual_style_and_glossary.md` to prefer declarative statements (`陈述句`) over repetitive first-person phrasing, polish all published projects and `plan-and-design` to declarative statements, and verify full build + test + AI retrieval parity.

## Summary of Changes
1. **Style Standard & Profile (`p1`):**
   - Updated `Design&Dev-plan/SystemDesigns/bilingual_style_and_glossary.md` (§2.1 & §5.1) to establish declarative statements (`陈述句`) as the default narrative voice.
   - Added `PyTorch LSTM Seq2Seq` (`fx-quant-trading`) to `content/profile.yaml` under `ML and LLM`, and updated `Data science` to `Adaptive Kalman / Student-t GARCH`.
2. **FX Header, Card & Facts (`p2`, `p3`):**
   - Shortened `fx-quant-trading/meta.yaml` `subtitle` to concise English technical names (`G10 FX quantitative pipeline: LSTM Seq2Seq · Adaptive Kalman · Student-t GARCH · Safety Gateway`) and adjusted `.project-head .subtitle` in `src/styles/global.css` to fit cleanly on one desktop line.
   - Added verified `meta.yaml` facts (`raw_t60_ic`, `t60_flip_red`, `ret_15x`, `cagr_15x`, `mdd_15x`, `ret_25x`, `cagr_25x`, `mdd_25x`) and rewrote `summary`, `role`, `card`, `facts`, and `figures` captions in plain, declarative language.
3. **FX Components (`p4`, `p5`, `p6`):**
   - Simplified `src/components/FxSpecsCallout.astro` into a direct 5-chapter list (`章节 1`–`章节 5`) with a `More details →` button.
   - Added `hideCaption` support in `src/components/FigureView.astro` (removing the broken `full-size` / `查看原图` link and hiding the FX lead diagram caption).
   - Added `src/components/FxOutcomeLines.astro` to render FX key outcomes as four readable full-width lines backed by `meta.yaml` facts.
4. **FX Narrative & Model Explorer (`p7`):**
   - Rewrote `content/projects/fx-quant-trading/{zh,en}.md` without unrendered `$` math, internal code identifiers, or first-person phrasing, with `Benefit` / `Limitation` formatting in the 4-stage model progression and a direct `More details` link at the end.
   - Updated `src/components/ModelEvolutionExplorer.astro` hint, cue, and Stage 3/4 labels (`44-Fold Walk-Forward`).
5. **Portfolio-Wide Declarative Polish:**
   - Rewrote repetitive `"我..."` / `"I ..."` phrasing across the remaining 10 project modules and `content/pages/plan-and-design/{zh,en}.md` into declarative statements while preserving honest team attribution and all automated test invariants.
