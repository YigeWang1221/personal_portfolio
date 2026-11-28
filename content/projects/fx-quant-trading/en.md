## Pipeline and USD-base data alignment {#pipeline}

I built a four-layer G10 FX research pipeline covering `AUDUSD`, `EURUSD`, `USDCAD`, and `USDJPY` with explicit module contracts separating point-in-time data preparation, neural alpha modeling, econometric volatility estimation, and deterministic execution.

- **Single daily anchor and real-time ADS vintages.** Hourly Dukascopy Bid/Ask bars aggregate into daily snapshots locked at `17:00 America/New_York`. Because the Philadelphia Fed ADS Business Conditions Index uses a two-sided Kalman smoother that retroactively revises history, backtests load `1,581` historical vintages under a strict next-day effective rule (`ads_obs_date <= ads_vintage_date < as_of_date`), yielding {{fact:realtime_days}} of real-time coverage after Dec 2008. Comparing decision-date regimes against ex-post `Most_Current` series reveals a {{fact:ads_disagree}} regime disagreement rate, confirming how severe smoother look-ahead bias would be without vintage isolation.
- **Three-view causal factor catalog.** Layer 2 publishes {{fact:factors}} causal factors across three Parquet views: 14 stationary daily sequence features (View A, all 56 pair-series passing ADF stationarity), 32 market, carry, and technical factors (View B), and 12 bilateral `Base - Quote` business-cycle spreads from ALFRED US vintages plus lag-shifted OECD and Eurostat releases (View C).
- **USD-base polarity alignment.** Every pair is aligned onto a unified USD sign convention (`PAIR_USD_SIGN`) and settled in normalized USD equity so cross-pair signals, factor shocks, and portfolio VaR aggregate consistently across USD-base and USD-quote conventions.

## Leakage-free splits: purge gaps and horizon masking {#splits}

Chronological splits enforce causal boundaries differently across research stages to balance leakage control against data efficiency:

- **Stages 1–3 (`Train -> Val -> Holdout` with purge gaps).** `split_sequence_bundle` inserts a `purge_days >= horizon` gap (5 trading days for `t+5`) between training and validation/holdout windows, and fits `SequenceStandardScaler` (`clip_z = 5.0`) strictly inside each training fold before transforming validation or test tensors.
- **Stage 4 (`split_realtime` horizon masking).** A blanket 60-day purge across all targets would discard the two most recent months of short-horizon data before every quarterly rebalance. `split_realtime` instead masks only individual `(sample, horizon)` labels (`ignore_index = -100`) whenever $t + h$ crosses the split boundary, preserving valid `t+1` through `t+20` observations up to the fold boundary across {{fact:wf_folds}} quarterly walk-forward folds (`2016Q1–2026Q4`).

## Four-stage model progression and dual-expert ensemble {#models}

Modeling evolved through four controlled stages, moving from single-horizon regression toward multi-horizon classification and decoupled regime experts:

1. **Stage 1 (`PureLstmModel` regression).** A 3-layer LSTM trained with Huber loss on 14 normalized sequences suffered from Bayes-optimal shrinkage toward zero under low signal-to-noise FX returns, causing reconstructed spot paths to lag realized prices by the forecast horizon.
2. **Stage 2 (`TwoBranchLstm` + Softmax).** Separating fast daily shocks from raw fold-standardized slow macro levels and switching to 3-class Softmax (`Down / Hold / Up`) eliminated spot lag and separated genuine timing from static pair bias, though single-quarter holdouts proved too small and a fixed threshold held back nearly all trades.
3. **Stage 3 (44-quarter `t+5` walk-forward).** Calibrating quantile thresholds over 44 quarterly folds exposed that slow carry and macro spreads carry negligible directional edge at `t+5` while multi-year rate features exhibit strong collinearity.
4. **Stage 4 (`Seq2SeqSoftmaxLstm` and `Dual-Expert 50/50`).** Jointly predicting 7 horizons `(1, 3, 5, 10, 20, 40, 60)` with bilateral relative macro spreads captured multi-week to quarterly alpha. Diagnostics during the 2023–2025 rate-plateau reversal traced `v1` failures to quote-polarity mixing and 2009-anchored expanding means; rather than forcing conflicting regimes into one MLP (`v3`), a causal `50/50` probability blend of `v1` (macro levels) and `v2` (USD-polarity 252-day impulses) preserved both cycle trends and regime reversals.

## Adaptive Kalman filtering and USD GARCH volatility {#state-and-risk}

Downstream of Stage 4, two single-responsibility statistical engines denoise signals and quantify forward tail risk without retraining neural networks:

- **Stage 5 Adaptive Kalman Filter (`AKF`).** Each `(pair, horizon)` prediction stream passes through a causal 1D scalar Kalman filter (`tools/kalman.py`). Observation noise $R_t$ scales exponentially with causal centered Softmax Shannon entropy, while process noise $Q_t$ inflates dynamically via an EWMA of Normalized Innovation Squared (NIS) when forecast surprises indicate regime shifts. Filtering lifts `t+60` out-of-sample Spearman IC to {{fact:t60_ic}} and cuts `t+10` daily direction flips by {{fact:t10_flip_red}}.
- **Stage 6 symmetric USD `GARCH(1,1)-t`.** Across 44 quarterly MLE folds and five candidate specifications (`garch_n`, `garch_t`, `garchx_t`, `gjr_garchx_t`, `egarch_t`), the 5-parameter symmetric `garch_t` achieved full fold convergence (`176` of `176` fits) and the lowest mean BIC at {{fact:garch_bic}}, with calibrated 0.99-quantile Student-$t$ tail coverage (`Kupiec p = 0.8001`). Conditional volatilities and standardized residuals feed a 60-day EWMA correlation matrix (`compute_usd_portfolio_var`) for signed USD portfolio risk.

## Four-step sizing and independent risk gateway {#strategy-and-gateway}

Layer 4 enforces strict separation between signal-to-weight construction (`system/strategy.py`) and non-directional risk throttling (`gateway/risk_gateway.py`), with zero machine learning or MLE fitting:

- **Layer 4.1 deterministic 4-step strategy.** Proposed `1x` weights combine `0.35 * (t+3) + 0.65 * (t+10)` Kalman SNRs through a `tanh` deadband activation plus a `0.10` carry tilt, apply 15-day causal forecast-realization alignment damping $\kappa_t \in [0, 1]$ (`mean = 0.8973`), scale inversely to lagged `GARCH(1,1)-t` volatility toward a `0.018` annualized pair target (`±0.45` cap), and filter churn with a `0.03` rebalance band (allowing immediate exit to flat). Across 2,829 out-of-sample trading days, this yields an annual `1x` turnover of {{fact:turnover_1x}}.
- **Layer 4.2 independent Safety Gateway.** Acting as an external veto layer (`pos_approved = G_t * pos_prop`), the gateway enforces (1) an ex-ante signed USD 0.99-quantile portfolio VaR cap (`d_max = 0.08` Balanced / `0.10` Aggressive) paired with a `0.50` cap during lagged ADS stress regimes, and (2) an ex-post causal 60-day approved-equity drawdown governor (`soft = 2 * d_max`, `hard = 4 * d_max`, `floor = 0.35`) with asymmetric fast-brake / smooth-release (`alpha = 0.33`) recovery.

## Out-of-sample ablation and causality verification {#validation}

A 4-way ablation suite across 2016Q1–2026Q4 (`1.0 bp` one-way spread and `30 bps` annualized financing drag) isolates the contribution of dual-horizon blending, alignment damping, and independent risk gating:

- **Compounding risk-adjusted outcomes.** Under the Balanced (`15x`, `0.08` VaR ceiling) and Aggressive (`25x`, `0.10` VaR ceiling) profiles, the full system delivers out-of-sample net Sharpe ratios of {{fact:sharpe_15x}} and {{fact:sharpe_25x}} respectively, finishing positive in 10 of 11 calendar years.
- **Tail stress and carry-unwind defense.** Alignment damping and gateway throttling cut 2020 shock max drawdown to {{fact:mdd_2020}} (vs. single-horizon baselines without damping or gating) and exited `USDJPY` ahead of the July–August 2024 carry unwind before re-entering causally.
- **Prefix-truncation causality audit and scope boundary.** Truncating inputs at arbitrary historical cutoffs confirms zero future dependency across both `build_proposed_positions` and `apply_safety_gateway`, with a maximum absolute output difference of {{fact:causality_diff}}. Central bank meeting-day volatility dummies remain out of scope for the current release and are documented as a lightweight Layer 3.2 / 4.2 extension.
