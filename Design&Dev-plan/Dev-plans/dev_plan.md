# Portfolio Master Development Plan

**Status:** Active · **Last updated:** 2026-11-28 · **Domain:** `portfolio.wangyige1221.website`

## Overview & Current Architecture State

This document is the master development roadmap and module inventory for Yige Wang's bilingual (English / 简体中文) engineering portfolio.

- **Site Stack:** Astro 7 static build (`src/`, `content/`, `scripts/`) deployed as Cloudflare Workers static assets (`wrangler.jsonc`, `public/_headers`, `public/_redirects`). English is served at `/` and Simplified Chinese at `/zh/`.
- **AI Portfolio Assistant (`ADR-022` – `ADR-025`):** Build-time public projection (`src/lib/ai/public-projection.ts`) feeds a world book and prompt bundle (`generated/ai/`). When `PUBLIC_CHAT_ENABLED=true`, `/js/chat.js` and `/css/chat.css` are emitted and an Edge Worker (`edge/api-proxy.ts`) proxies `/api/*` to the self-hosted `portfolio-api` backend (`backend/`).
- **Quality & Safety Gates:** `npm run build` validates EN/ZH parity, `{{fact:key}}` grounding, output sanitization (`scripts/check-dist.mjs`), and AI artifact safety (`scripts/check-ai-artifacts.mjs`). `npm test` runs the offline `node --test` suites across AI knowledge, prompts, guard rules, Edge Worker, and mock backend.

---

## Current Published Module Inventory (10 Projects)

Ordering and homepage placement are controlled solely by `content/catalog.yaml`. Each project lives in a self-contained module under `content/projects/<slug>/`.

| # | `slug` | `tracks` | `primary focus` | `home slot` | Notes |
|---|---|---|---|---|---|
| 1 | `job-apply-agent` | `ai-ml`, `sde` | `ai-research` *(also: `backend-cloud`, `business-modeling`)* | Track-listed *(catalog #1)* | Java / Spring AI Agent runtime + React workspace (`team: 1`, `2026-10–present`). Shared `AgentLoop` for job research and Playwright MCP form filling, reusable Skills, layered personal memory, and SSE events. |
| 2 | `kk-knock` | `sde` | `planning-delivery` *(also: `backend-cloud`)* | `flagship` | Android voice-capture app (Kotlin Multiplatform, Jetpack Compose, `whisper.cpp` NDK) + FastAPI + React admin console (`team: 1`, `2026-08–present`). Public APK on GitHub Releases; code repos stay private (only public intro repo linked). |
| 3 | `personal-writing-lora` | `ai-ml`, `cloud` | `backend-cloud` *(also: `ai-research`, `planning-delivery`)* | `exploring` | Next.js + FastAPI + PostgreSQL + SQS + S3 + PyTorch/PEFT/TRL + vLLM + Terraform/Packer (`team: 1`, `2026-06–present`). AWS deployment and GPU training/vLLM serving validated, followed by resource teardown. |
| 4 | `distributed-llm` | `ai-ml`, `cloud` | `ai-research` *(also: `backend-cloud`)* | `cases` | Parallel OpenWebText tokenization + PyTorch DDP & FSDP distributed training on Slurm HPC (`team: 2`, `2026-03–2026-04`). Includes throughput scaling vs. perplexity charts. |
| 5 | `quant-ai` | `finance-data` | `ai-research` | Track-listed *(catalog #5)* | Modular PyTorch Transformer with temporal (`Time2Vec`) and cross-stock attention for US equity residual-return ranking (`team: 1`, `2026-04`). Evaluated over 8 expanding walk-forward folds and cost-aware backtesting. |
| 6 | `f1-bayesian` | `finance-data` | `ai-research` | `more` | Hierarchical Bayesian model in PyMC (NUTS) + FastF1 for 2025 F1 race finishing-order simulation (`team: 2`, `2025-11–2025-12`). Absorbs INFO 6105 coursework methods section. |
| 7 | `cloud-native` | `cloud` | `backend-cloud` | `cases` | Spring Boot 3.5 API + Terraform AWS platform (3-AZ VPC, ALB, EC2 ASG, RDS, S3, KMS, Secrets Manager, Route 53, SNS → Lambda → Mailgun) + Packer/GitHub Actions cross-account AMI CI/CD (`team: 1`, `2025-09–2025-11`). |
| 8 | `smartbuyer` | `sde` | `backend-cloud` | Track-listed *(catalog #8)* | React + Express + MongoDB/Mongoose e-commerce store (`team: 5`, `2025-03–2025-04`). Backend lead: 9 Mongoose schemas, REST API, and controller/route layering. |
| 9 | `enterprise-workflow` | `sde` | `business-modeling` | `more` | FoodShelter multi-organization food-rescue workflow system in Java 18, Swing, and db4o (`team: 3`, `2025-03–2025-04`). Domain modeling, persistence, role-based shell, and donation/inspection/delivery queues. |
| 10 | `equipment-assignment` | `sde` | `backend-cloud` *(also: `business-modeling`)* | `more` | Undergraduate capstone full-stack IoT teaching platform in Vue 3, Spring Boot 2.7, MySQL, and MinIO (`team: 1`, `2023-02–2024-04`). Incomplete surviving code copy handled per `ADR-013`. |

---

## Roadmap & Milestones

### Completed Foundation Milestones
- **Discovery Gate Cleared (2026-09-24):** Source registry, inventories, claim ledgers, and public-safety boundaries established (`ADR-001` – `ADR-013`).
- **Static Portfolio Launch & UX Iterations (2026-09-24 – 2026-10-13):** Astro 7 static site on Cloudflare Workers (`ADR-014`, `ADR-015`), capability-filtered catalog (`ADR-016`), résumé-first home layout (`ADR-017`, `ADR-018`), approved job contact email (`ADR-019`, `ADR-023`), Cloud row ownership fix (`ADR-026`), and explicit Home nav + GitHub title capsules (`ADR-027`).
- **Floating AI Assistant (2026-10-08 – 2026-10-09):** Build-time knowledge snapshot, layered prompt assembly, `portfolio-api` backend, Edge Worker proxy, scope guardrails, and project-aware retrieval (`ADR-022`, `ADR-024`, `ADR-025`).
- **JobApply & Cross-Listed Tracks (2026-10-24):** Added `job-apply-agent`, multi-track `tracks` array (`ai-ml`, `cloud`, `sde`, `finance-data`), and project-focused writing cleanup removing public status badges and progress logs (`ADR-028`).

### Completed: `P-001-DocTreeRestructure`
- **Plan Record:** [P-001-DocTreeRestructure.md](./P-001-DocTreeRestructure.md)
- **Outcome:** Reorganized portfolio documentation under `Design&Dev-plan/` (`SystemDesigns/` for CURRENT specs; `Dev-plans/` for roadmaps, ADR archives, and plan records) plus layer `CONTEXT.md` files.

### Active Milestone: `P-002-FxQuantTradingModule`
- **Plan Record:** [P-002-FxQuantTradingModule.md](./P-002-FxQuantTradingModule.md)
- **Target Scope:** Add `fx-quant-trading` (`tracks: [ finance-data, ai-ml ]`, `team: { size: 1 }`) with a 6-section bilingual narrative, native `ModelEvolutionExplorer` layer-structure component, Mermaid/PNG visuals, and cross-page integration (`catalog.yaml`, `plan-and-design/`, `profile.yaml`, `content/ai/aliases.yaml`).

### Completed: `P-004-JobApplyArchitectureSuite`
- **Plan Record:** [P-004-JobApplyArchitectureSuite.md](./P-004-JobApplyArchitectureSuite.md)
- **Outcome:** Five-page interactive JobApply architecture suite (EN/ZH) served at `/job-apply-agent-details/<page>/`, linked from the `job-apply-agent` case study.

### Ongoing Operational Backlog
- **Search Indexing Activation:** Set `SITE_URL` and `SITE_INDEXING=true` in production build variables once final EN/ZH copy review is signed off (`ADR-015`).
- **Accessibility Check:** Complete manual VoiceOver screen-reader walkthrough for the floating AI chat drawer (`docs/AI_Chat` backlog).
- **Backend Sync Discipline:** Whenever `content/` or `content/ai/` changes, rebuild the `portfolio-api` container with the updated `generated/ai/` snapshot before deploying the static site.
