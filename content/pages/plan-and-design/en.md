## Designing around component responsibilities {#approach}

Each system assigns responsibilities to components from the product workflow outward. The records below show how that approach shaped mobile capture, GPU training, adapter serving, cloud releases, and FX risk control.

## Self-hosting the mobile backend {#kk-self-hosting}

KK Knock's FastAPI and PostgreSQL backend runs on a self-hosted Mac mini with Docker Compose, reached through Cloudflare Tunnel. Nginx serves the admin console and forwards API requests; PostgreSQL uses an external data volume. This uses owned hardware for the app's backend, while the Terraform and Packer path provides an AWS alternative.

## Reusing completed capture responses {#kk-idempotency}

Each capture receives a unique ID when recording starts and reuses it through local storage and backend requests. The phone persists audio, text and job progress. The backend response cache stores completed results by account and capture ID for {{fact:kk-knock.idempotency_window}}, allowing subsequent retry requests to retrieve that result.

## CPU speech recognition with runtime kernels {#kk-cpu-asr}

After comparing execution paths on a test device, the Android app uses whisper.cpp CPU execution. Runtime ARM64 kernel selection reduced Small-model transcription from {{fact:kk-knock.asr_before}} to {{fact:kk-knock.asr_after}} on short synthetic clips. That path integrates through the NDK with native cancellation.

## Queue-driven training capacity {#lora-scale-from-zero}

Writing-style training arrives as individual jobs, so SQS backlog drives an Auto Scaling group that rests at zero instances. Workers protect their instances during training and release protection when finished; the group handles scale-in, separating product job creation from GPU capacity management.

## Keeping active adapters in memory {#lora-adapter-cache}

Chat requests reuse writing-style adapters while GPU memory has a fixed capacity. An LRU cache protects adapters in use and shares concurrent downloads for the same adapter. The manager checks artifact hashes before loading and returns a resource response when it cannot accept another load.

## Promoting machine images across AWS accounts {#cloud-immutable}

The Spring Boot application uses a versioned Packer image as its release unit. GitHub Actions builds it in the dev account, shares it with the demo account and starts an instance refresh through a new launch-template version. The previous image remains available for rollback. Successful build-to-refresh runs had a median duration of {{fact:cloud-native.deploy_median}}.

## Holding token count constant in scaling experiments {#hpc-token-budget}

Scaling experiments held the training token budget constant across GPU configurations, reducing iterations as GPU count increased. Analyzing throughput alongside validation perplexity shows the relationship between execution speed, effective batch size and optimizer updates. The baseline and four-GPU FSDP logs recorded {{fact:distributed-llm.ppl_1gpu}} and {{fact:distributed-llm.ppl_4gpu}} respectively.

## Point-in-time macro isolation and independent Safety Gateway {#fx-pit-and-gateway}

In the FX quantitative trading pipeline, ex-post smoothed macro series disagreed with decision-date regimes on {{fact:fx-quant-trading.ads_disagree}} of overlapping trading days, so daily inputs anchor at 5:00 PM NY time using historical real-time macro vintages while downstream risk control sits in an independent Safety Gateway. Both position sizing and gateway throttling pass historical prefix-truncation checks with a maximum difference of {{fact:fx-quant-trading.causality_diff}}.
