## Data cleaning and USD-denominated alignment {#pipeline}

This pipeline covers four major USD pairs (`AUDUSD`, `EURUSD`, `USDCAD`, and `USDJPY`), connecting point-in-time data cleaning, deep learning forecasting, volatility modeling, and deterministic risk control through explicit stage boundaries.

- **5:00 PM NY settlement cutoff and real-time macro vintages.** Hourly FX quotes, sovereign yields, and macro releases are aggregated to a daily snapshot locked at `17:00 America/New_York`. Because the Philadelphia Fed ADS Business Conditions Index uses a two-sided smoother that retroactively revises history with later GDP releases, backtests load `1,581` historical real-time vintages as they stood on each trading date, providing {{fact:realtime_days}} of point-in-time coverage from Dec 2008 onward. Comparing trading-date vintages against ex-post revised series shows a {{fact:ads_disagree}} macro regime disagreement rate.
- **58 market, carry, and macro factors.** Data cleaning produces {{fact:factors}} daily factors: 14 stationary daily sequence series (all 56 pair series pass ADF stationarity), 32 market, carry, and technical indicators, and 12 cross-country business-cycle spreads built from real-time US vintages and lag-shifted European, Japanese, Canadian, and Australian releases. Holiday gaps are forward-filled strictly from prior values.
- **USD-denominated conversion.** All four currency pairs are converted onto a unified USD-base sign convention and settled in USD equity, so cross-pair signals, factor shocks, and portfolio risk aggregate consistently on a single USD basis.

## Chronological splitting and look-ahead prevention {#splits}

Splitting rules enforce strict temporal isolation across modeling stages while preserving recent short-horizon training data:

- **Five-day purge gaps and in-fold scaling.** Single-horizon training inserts a 5-trading-day purge gap between training, validation, and test windows so future price moves cannot leak across split boundaries and inflate accuracy. Feature means and standard deviations are fit strictly on each training window before transforming validation and test data.
- **Quarterly walk-forward rolling (44-fold walk-forward).** When jointly forecasting 1- to 60-trading-day horizons, dropping a full 60-day block before every quarterly split would discard two months of recent short-horizon data. Instead, only unresolved long-horizon labels crossing the split boundary are masked, preserving short-horizon observations that have already settled before the cutoff. Models retrain quarterly across {{fact:wf_folds}} walk-forward folds (`2016Q1–2026Q4`) without look-ahead bias.

## Deep learning FX forecasting through four iterations {#models}

Forecasting uses deep learning models refined across four controlled iterations:

1. **Stage 1: Pure LSTM return regression**

   **Benefit:** A 3-layer LSTM regresses 5-day forward FX returns directly, establishing a clean end-to-end baseline.

   **Limitation:** Under low daily FX signal-to-noise ratios, regression loss shrinks predictions toward zero, causing reconstructed spot curves to lag realized market moves.

2. **Stage 2: Two-branch LSTM with Softmax classification**

   **Benefit:** Separates fast daily shocks from slow macro spreads and switches to 3-class Softmax probabilities (Down / Flat / Up), eliminating spot lag and magnitude shrinkage bias.

   **Limitation:** Single-quarter holdouts were too small, and a fixed probability threshold suppressed most trading signals.

3. **Stage 3: 44-fold walk-forward validation at the 5-day horizon**

   **Benefit:** Calibrates thresholds dynamically on validation quantiles and expands evaluation across 11 years of `44-fold` rolling tests to rule out single-period noise.

   **Limitation:** Multi-year testing showed that slow carry and macro spreads carry negligible timing edge at the 5-day horizon (negative IC in 7 of 11 years), while long-rate features exhibit strong collinearity.

4. **Stage 4: Multi-horizon dual-expert LSTM Seq2Seq**

   **Benefit:** Jointly predicts directional probabilities across 7 horizons (1 to 60 trading days) and blends a macro-level expert with a 252-day USD-polarity impulse expert at `50/50`, preserving both cycle trends and regime reversals.

   **Limitation:** Daily neural probability outputs still fluctuate day to day, requiring downstream filtering and independent risk gating before sizing positions.

## Adaptive Kalman filtering and Student-t GARCH volatility {#state-and-risk}

Downstream of the neural forecaster, two single-responsibility statistical modules denoise signals and estimate tail risk without retraining neural networks:

- **Adaptive Kalman signal denoising.** A dedicated Python filtering module applies a 1D Adaptive Kalman filter to each currency pair and forecast horizon. Observation noise scales dynamically with Softmax forecast entropy, while process noise expands when forecast surprises indicate regime shifts. Filtering lifts 60-day out-of-sample Spearman IC to {{fact:t60_ic}} and reduces 10-day daily direction flips by {{fact:t10_flip_red}}.
- **Student-t GARCH volatility modeling.** Across `44-fold walk-forward` fits, five volatility specifications are compared: standard Gaussian GARCH(1,1), Student-t GARCH(1,1), Student-t GARCH-X with macro and VIX covariates, asymmetric GJR-GARCH, and exponential EGARCH. Symmetric Student-t GARCH(1,1) converged on all 176 quarterly fits, achieved the lowest mean BIC at {{fact:garch_bic}}, and passed 0.99-quantile tail coverage checks, making it the volatility and portfolio risk engine for sizing and the Safety Gateway.

## Position sizing and independent Safety Gateway {#strategy-and-gateway}

All machine learning and maximum-likelihood fitting terminates before this stage; position sizing and the Safety Gateway operate solely on deterministic rules:

- **Target position sizing.** Blends 3-day and 10-day Adaptive Kalman signals (`0.35` / `0.65`) with a carry tilt, scales down exposure when recent 15-day forecasts diverge from realized returns, applies inverse Student-t GARCH volatility-parity sizing (`±0.45` per-pair cap), and filters small churn with a rebalance band while allowing immediate exits to flat. Across 2,829 out-of-sample trading days, unlevered portfolio turnover is {{fact:turnover_1x}} per year.
- **Independent Safety Gateway.** Acting downstream as a non-directional multiplier, the Safety Gateway scales exposure down without flipping trade direction: ex-ante leverage is capped by a signed USD daily portfolio risk ceiling (`0.08` balanced / `0.10` aggressive) and a macro stress multiplier, while an ex-post 60-day drawdown governor cuts exposure rapidly during losses and recovers smoothly (`0.33` release rate) once equity stabilizes.

## Ablation experiments and anti-leakage verification {#validation}

Out-of-sample evaluation across `2016Q1–2026Q4` (net of `1.0 bp` one-way spread and `0.30%` annualized financing) isolates the contribution of each modeling and risk layer:

- **Strategy and factor ablations.** Alongside macro-free market-only and linear Ridge baselines, four execution-layer ablations are tested: single-horizon 10-day signals, 3-day/10-day blending without alignment damping, full sizing without the Safety Gateway, and the complete system with the Safety Gateway. Under balanced (`15x` leverage, `0.08` risk cap) and aggressive (`25x` leverage, `0.10` risk cap) profiles, the full system delivers out-of-sample net Sharpe ratios of {{fact:sharpe_15x}} and {{fact:sharpe_25x}}, finishing positive in 10 of 11 calendar years.
- **Tail stress defense.** Compared against the single-horizon baseline without alignment damping or gateway throttling, the full system cuts 2020 market-shock max drawdown to {{fact:mdd_2020}} and reduced `USDJPY` exposure ahead of the July 2024 carry unwind before re-entering once signals stabilized.
- **Anti-leakage verification.** Truncating historical inputs at arbitrary dates and re-running both position sizing and the Safety Gateway yields a maximum absolute difference of {{fact:causality_diff}} (well below the `1e-12` threshold), confirming zero future leakage. Central bank meeting-day volatility dummies remain deferred as a lightweight future extension.
- **More details:** [View full documentation and stage-by-stage results →](/fx-quant-trading-details/system_structure/)
