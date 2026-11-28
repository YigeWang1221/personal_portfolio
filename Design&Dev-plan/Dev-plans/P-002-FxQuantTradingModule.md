# Plan P-002: FX Quantitative Trading & Risk Gateway Module (`fx-quant-trading`)

- **Status:** Active
- **Branch:** `2026NG_CHAT_1`
- **Scope:** Add `fx-quant-trading` as a solo, bilingual (`en` / `zh`) project module in `personal_portfolio`, complete with a native interactive `ModelEvolutionExplorer` component, restrained monochrome/forest-pine diagrams, cross-page integration (`catalog.yaml`, `plan-and-design/`, `profile.yaml`, `content/ai/aliases.yaml`), and `internal/` evidence ledger.

---

## 1. Module Identity & Placement

- **Slug:** `fx-quant-trading`
- **Tracks:** `['finance-data', 'ai-ml']`
- **Focus:** `primary: ai-research`, `also: [planning-delivery, business-modeling]`
- **Team & Role:** Solo (`team: { size: 1 }`), `status: research-prototype`, `period: { start: "2026-11", end: "2026-11" }`, `links: []` (source repository remains private), `related: quant-ai`.
- **Catalog Order:** Inserted into `content/catalog.yaml` right after `kk-knock` (`job-apply-agent`, `kk-knock`, `fx-quant-trading`, `personal-writing-lora`, ...).

---

## 2. Six-Section Bilingual Narrative (`en.md` / `zh.md`)

All measurements and counts live in `meta.yaml` `facts:` (backed by `internal/docs/projects/fx-quant-trading.md` claim IDs `FX-01`–`FX-18`) and are referenced exclusively via `{{fact:key}}`. Prose uses calm, plainspoken engineering language without emojis, commit SHAs, or promotional adjectives.

### 3-Minute Core Reading Layer
1. **`## Pipeline and USD-base data alignment {#pipeline}`** / **`## 四层管线与美元基底数据对齐 {#pipeline}`**
   - Four-layer contract separation (Layer 1–2 Point-in-Time Data & 58 Factors → Layer 3.1 Dual-Expert Seq2Seq + AKF → Layer 3.2 `GARCH(1,1)-t` → Layer 4 Deterministic Strategy & Safety Gateway).
   - `17:00 America/New_York` daily anchor from Dukascopy 1h Bid/Ask bars; quarantining ex-post ADS smoother revisions by aligning 1,581 real-time vintages (`ads_vintage_date < as_of_date`, `NaN` prior to Dec 2008).
   - USD-base polarity alignment (`PAIR_USD_SIGN`) across USD-base (`USDJPY`, `USDCAD`) and USD-quote (`EURUSD`, `AUDUSD`) pairs, plus unified USD notional settlement.
2. **`## Leakage-free splits: purge gaps and horizon masking {#splits}`** / **`## 防泄漏切分：Purge 隔离带与多周期边界掩码 {#splits}`**
   - Stages 1–3: `Train → Val → Holdout` chronological splits with `purge_days >= horizon` (5 trading days) and fold-only `SequenceStandardScaler` (`clip_z = 5.0`).
   - Stage 4: Transition to `split_realtime` per-(sample, horizon) label masking (`ignore_index = -100` whenever $t + h$ crosses the split boundary) across 44 quarterly walk-forward folds (`2016Q1–2026Q4`), preserving short-horizon observations without future-return leakage.
3. **`## Four-stage model progression and dual-expert ensemble {#models}`** / **`## 四阶段模型演进与双专家结构 {#models}`**
   - Concise progression across `PureLstmModel` (regression shrinkage/spot lag) → `TwoBranchLstm` (fast/slow separation + 3-class Softmax) → 44-fold `t+5` walk-forward (short-horizon SNR limit) → 7-horizon `Seq2SeqSoftmaxLstm` with `Dual-Expert 50/50` (`v1` macro levels + `v2` USD-polarity 252d impulses).
   - Embeds `<ModelEvolutionExplorer locale={locale} />` directly below the prose.

### Deep Dive Layer (`deep_dive_from: state-and-risk`)
4. **`## Adaptive Kalman filtering and USD GARCH volatility {#state-and-risk}`** / **`## 自适应卡尔曼滤波与美元 GARCH 波动率建模 {#state-and-risk}`**
   - Stage 5 1D Innovation-Based Adaptive Kalman Filter (`AKF`): causal centered Softmax entropy $R_t$ and Normalized Innovation Squared (NIS) dynamic $Q_t$ scaling.
   - Stage 6 parsimonious 5-parameter symmetric USD `GARCH(1,1)-t` (`100%` MLE convergence, lowest BIC, Kupiec 99% VaR calibration) + signed 60d EWMA correlation matrix.
5. **`## Four-step sizing and independent risk gateway {#strategy-and-gateway}`** / **`## 四步定仓策略与独立风险网关 {#strategy-and-gateway}`**
   - Separation of concerns between `system/strategy.py` (dual-horizon `t+3`/`t+10` blend, 15d alignment damping $\kappa_t$, USD volatility parity, `3%` rebalance band) and `gateway/risk_gateway.py` (ex-ante 99% USD VaR cap + ADS stress clamp, ex-post 60d drawdown governor with fast-brake/smooth-release $\alpha = 0.33$), replacing earlier overlapping discrete rules.
6. **`## Out-of-sample ablation and causality verification {#validation}`** / **`## 样本外消融实验与因果截断验证 {#validation}`**
   - 4-way ablation across `15x @ 8%` and `25x @ 10%` tiers, COVID-2020 and July 2024 JPY carry-unwind behavior, prefix-truncation causality proof (`max_diff = 0.000e+00`), and known scope boundary (central bank meeting dummies deferred).

---

## 3. Native Interactive Component (`ModelEvolutionExplorer.astro`)

- Implemented natively in Astro + `src/styles/global.css` + `public/js/site.js` (strict CSP compliance: zero inline `style="..."`, zero `<style>`, zero `on*=` attributes, zero third-party CDNs).
- Top row: 4 minimal stage cards (`Stage 1`..`Stage 4`) connected by arrows, showing only stage name, 2–3 compact hyperparameter pills, and an explicit click cue.
- Bottom panel: **Stage 4 selected and expanded by default** so visitors immediately see the PyTorch-style SVG tensor/layer structure diagram (`Seq2SeqSoftmaxLstm` + `Dual-Expert 50/50`) and hyperparameter table without guessing clickability; clicking Stages 1–3 switches the SVG layer structure and spec cleanly.

---

## 4. Cross-Page Integration & Verification

- `content/pages/plan-and-design/`: Add `fx-pit-and-gateway` decision record and `architecture` thumbnail.
- `content/profile.yaml`: Link `fx-quant-trading` as evidence under relevant Data Science / ML / Engineering skills.
- `content/ai/aliases.yaml`: Add bilingual FX, Kalman, GARCH, VaR, and look-ahead/purge retrieval aliases.
- Interactive specification suite (`fx-quant-trading-details`):
  - Staged 11 bilingual HTML portals + 18 visual assets under `content/projects/fx-quant-trading/specs/{en,zh,assets}/`, served at `/fx-quant-trading-details/<spec>/` and `/zh/fx-quant-trading-details/<spec>/` via `src/pages/[...locale]/fx-quant-trading-details/[spec].astro`.
  - Vendored KaTeX (`public/vendor/katex/`), removed Google Fonts / jsDelivr CDNs, added portfolio top return bar + bottom Prev/Next chapter pagination, added `FxSpecsCallout.astro` visual 5-chapter entry point on the case study page, and added scoped `_headers` / `check-dist.mjs` rules.
- Verify with `npm run diagrams && npm run build && npm test`, `npm run chat:preview`, and public-repo safety grep.
