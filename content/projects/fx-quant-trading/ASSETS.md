# FX Quantitative Trading & Risk Gateway — staged assets

**Staged:** 2026-11-28 (ADR-011, ADR-015). Diagram sources (`.mmd`) are rendered to `.svg` with `npm run diagrams`; both are committed.

| File | Label | What it shows | Used on | Provenance |
|---|---|---|---|---|
| `assets/architecture.mmd` → `.svg` | CURRENT | 4-layer pipeline: point-in-time data and 58 factors, Dual-Expert Seq2Seq + AKF + USD GARCH(1,1)-t, deterministic strategy and Safety Gateway | "Pipeline and USD-base data alignment" | Derived from system specification and module contracts |
| `assets/stage1_spot_lag.png` | — | Stage 1 Q4 holdout actual vs. predicted FX spot curves across AUDUSD, EURUSD, USDCAD, and USDJPY showing regression shrinkage lag | "Four-stage model progression and dual-expert ensemble" | Generated from Stage 1 holdout evaluation notebook |
| `assets/stage3_wf_t5_collapse.png` | — | Stage 3 44-quarter walk-forward annual Spearman IC at `t+5` across 2016–2026 (`tb_cls3`, `tb_reg`, `ridge`) | "Four-stage model progression and dual-expert ensemble" | Generated from Stage 3 walk-forward evaluation notebook |
| `assets/stage4b_rund_ic.png` | — | Stage 4 multi-horizon pooled IC with block-bootstrap intervals and pair-demeaned timing IC (`mh_seq2seq` vs `mh_ridge`) | "Four-stage model progression and dual-expert ensemble" | Generated from Stage 4 walk-forward evaluation notebook |
| `assets/step7_ret_25x_10.png` | — | Step 7 4-way out-of-sample cumulative net return curves (`25x` with `0.10` VaR ceiling, 2016–2026) | "Out-of-sample ablation and causality verification" | Generated from Layer 4 ablation backtest notebook |
| `assets/step7_gw_25x.png` | — | Step 7 Layer 4.2 Safety Gateway diagnostics (`25x` with `0.08` VaR ceiling): proposed portfolio VaR, `g_var`, `g_dd`, `g_approved`, and net USD exposure | "Out-of-sample ablation and causality verification" | Generated from Layer 4 ablation backtest notebook |
| `specs/{en,zh}/*.html` + `specs/assets/*` | — | Standalone 5-chapter bilingual interactive HTML specification portals (`system_structure`, `data_and_factor_evolution`, `alpha_model_evolution`, `state_and_risk_evolution`, `trading_strategy_and_gateway`, plus ZH `system_structure_map`) and 18 bundled SVG/PNG figures | `/fx-quant-trading-details/<spec>/` & `/zh/fx-quant-trading-details/<spec>/` | Staged from `SystemDesigns/` HTML specification suite with self-hosted KaTeX (`/vendor/katex/`) and portfolio chapter navigation bars |
