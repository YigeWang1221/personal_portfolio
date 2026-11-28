## From a spoken idea to a todo or researched note {#product}

KK Knock captures passing thoughts and reminders when typing is inconvenient, pairing an Android app, backend and admin console around a voice workflow.

The phone transcribes speech with whisper.cpp. The backend classifies the transcript: an actionable reminder becomes a todo with a due time, while an idea goes through research and becomes a note with sources. The Android app stores the result locally for editing, search and home-screen widgets.

Recording and note storage stay on the phone. The capture request sends text to the backend, while editing and organizing saved notes stay local.

## Recording alongside background processing {#iteration}

Recording is decoupled from classification and research. Once the transcript is saved, the microphone becomes available while the job continues in the background.

The home-screen widget communicates that separation: its ready artwork remains visible while background jobs run, a count shows queued work, and the progress ring represents local transcription. The Recent Captures page brings running, completed and failed captures together with Retry, Play and Delete actions.

The queue reuses saved audio or text for retries, requeues jobs with expired leases and schedules back-off work through WorkManager. The interface exposes these operations in the same place as the capture history.

## Durable capture jobs and response reuse {#reliability}

Each capture receives an ID when recording starts and keeps that ID through transcription, processing and storage. Room stores the job and its progress; WorkManager claims queued jobs with a lease.

Audio remains available until its transcript is saved. A transcription retry uses the audio, while a classification or research retry uses the text. Local result IDs derive from the account and capture ID, so replaying a result updates the same record.

An idempotency cache in the backend, keyed by account and capture ID, stores completed todo or note responses for {{fact:idempotency_window}} and returns the saved response on a subsequent request. The cache holds the returned content and sources; the transcript follows the processing path.

## Speech recognition on the phone CPU {#asr}

whisper.cpp is integrated through the Android NDK with incremental {{fact:asr_window}} transcription windows and a whole-file fallback. Runtime ARM64 kernel selection brought Small-model transcription from {{fact:asr_before}} to {{fact:asr_after}} on a test phone with short synthetic clips.

CPU execution was selected after comparing available paths on that device: Flash Attention increased transcription time, while Vulkan returned `DeviceLost`. Runtime kernel selection provides the app's ARM64 execution path.

A native abort patch routes cancellation into the transcription code and applies as a build-time overlay against the pinned whisper.cpp source. Speech-model downloads use hash checks and atomic replacement.

## Android interface and home-screen widgets {#validation}

The capture workflow connects to Compose screens and home-screen widgets. The recording widget starts a capture, the todo widget presents saved tasks, and the app provides note editing and a searchable capture history. Android downloads are available through the project's introduction page.

## Architecture {#architecture}

The system has two halves with a strict data-ownership line between them.

- **The Android app** (Kotlin Multiplatform, Jetpack Compose) owns the notes. One foreground service is the only component allowed to record. whisper.cpp, compiled with the NDK, transcribes on the device. Captures move through a job queue in Room driven by WorkManager; results are written to Room and shown in home-screen widgets.
- **The backend** (FastAPI, async SQLAlchemy, PostgreSQL 16) owns accounts, profiles, prompts, usage metering and announcements. It has no notes table; its one capture-related table is the response cache described above.
- **Model processing has separate stages.** Classification first decides whether input is a todo, a thought or nothing to retain. Complex todos receive a further decomposition step; thoughts go through research and synthesis. Simple todos skip that extra detail call. Classification, todo detail and research use configurable model slots, with protocol chosen from the URL.
- **A React admin console** (TypeScript, Vite) manages users, usage, announcements and system settings, behind its own admin authentication.

## LLM cost controls {#cost}

A free consumer app that calls LLMs needs hard limits. Every provider call is metered by provider, model and cache use, and the counters are incremented atomically in the database.

- **Fail closed.** A call with an unknown tariff is refused rather than estimated. Price changes apply only to future usage.
- **Budget snapshots.** Each plan has an AI cost budget per usage period; the defaults for Free, Lite and Pro are {{fact:budgets}}. The budget is copied into each period when it starts, so a later change never alters a running period. Periods are anchored to each account's own start date.
- **Quotas, with a test exception.** Test accounts bypass the quota but are still metered.

## Self-hosting and the AWS fallback {#operations}

**Current deployment.** The backend runs on a self-hosted Mac mini with Docker Compose, accessed publicly through Cloudflare Tunnel. PostgreSQL keeps its data on an external volume; the FastAPI service runs as a non-root container with a health check; Nginx serves the admin console, reverse-proxies the API and is the only published port. A first-run initializer only touches an empty database, and backups are written with restricted file permissions.

**The same backend on AWS.** Before settling on self-hosting, a disposable AWS path was built in parallel. Terraform creates a small VPC and one EC2 instance managed through SSM Session Manager instead of SSH. A CI pipeline tests the backend, packages a deterministic artifact, verifies its digest and bakes a Packer AMI through GitHub's OIDC federation, with no static AWS keys. Both ran in August 2026, including one full apply, test and destroy cycle; the path is kept as a fallback.

**Forced updates.** The backend is the authority on the minimum supported app version. Older apps receive HTTP 426 and an update prompt. Diagnostics record request IDs and timings, never content.

## Product and system design {#planning}

The original voice-capture concept maps directly to interaction prototypes, API responsibilities and component boundaries. The phone handles recording, transcription and saved notes; the backend handles model processing, accounts and usage; the admin console manages application settings.

That separation guided the product's asynchronous capture workflow: the phone can accept a new recording while the backend processes an earlier transcript.
