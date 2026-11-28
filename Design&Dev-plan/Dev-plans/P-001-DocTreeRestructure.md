# P-001 — Documentation Tree Restructure

- **ID:** P-001
- **Status:** Active
- **Date:** 2026-11-28
- **Scope:** Portfolio repository documentation organization under `Design&Dev-plan/`

---

## Goal

Establish a progressive-disclosure documentation layout so AI coding agents and human contributors only load the specifications relevant to their current task:

1. **Separate CURRENT specifications from historical records:** Root-level specs (`PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `docs/AI_Chat/AI_CHAT_DESIGN.md`, `docs/AI_Chat/deployment-contract.md`, `docs/style/`) describe the current system, whereas `DECISIONS.md` and `docs/AI_Chat/CHANGELOG.md` are append-only historical logs.
2. **Enable on-demand lookup for ADRs:** Provide an **ADR Index Table** (`ID | Title | Status | Date`) at the top of `adr_archive.md` so agents can check active vs. amended/superseded decisions without loading all 28 full records up front.
3. **Centralize roadmap and module inventory:** Track all 10 published project modules and upcoming feature plans (`P-002-FxQuantTradingModule`) in `Design&Dev-plan/Dev-plans/dev_plan.md` with per-milestone plan files (`P-NNN-*.md`).

---

## Old → New File Mapping

| Legacy / Source Document | Target Location under `Design&Dev-plan/` | Role |
|---|---|---|
| `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `docs/AI_Chat/AI_CHAT_DESIGN.md`, `docs/AI_Chat/deployment-contract.md`, `docs/style/*` | `Design&Dev-plan/Design-docs/` | CURRENT architecture, context, style guidelines, and AI chat design/deployment specs |
| *(New)* | `Design&Dev-plan/Dev-plans/dev_plan.md` | Master portfolio roadmap, 10-project module inventory, and upcoming milestones |
| `DECISIONS.md` | `Design&Dev-plan/Dev-plans/adr_archive.md` | Concise ADR Index Table + lossless archive of `ADR-001` through `ADR-028` |
| `docs/AI_Chat/CHANGELOG.md` | `Design&Dev-plan/Dev-plans/ai_chat_changelog.md` | Lossless archive of the AI assistant implementation log |
| *(New)* | `Design&Dev-plan/Dev-plans/P-001-DocTreeRestructure.md` | Formal plan record for this documentation tree restructure |

---

## Safety & Scope Boundaries

- **Public-repository safety (`ADR-001`, `ADR-004`):** Tracked files under `Design&Dev-plan/` must never contain local filesystem paths (`/Users/...`), private-range IPs, secrets or `backend/.env` values, private working/organization names, or `internal/` claim ledger contents/IDs.
- **Git-ignored evidence (`internal/`):** `internal/` remains git-ignored and untouched; evidence verification and claim ledgers stay outside tracked documentation.
- **Code & content isolation:** No edits to `src/`, `scripts/`, `tests/`, `content/projects/*`, or `edge/` are included in this documentation restructure.
- **Owner-only release actions:** No `git commit` or `git push` is performed automatically.

---

## Verification Plan

After documentation updates are finalized across the restructure workers, run the full static build and test gates from the repository root:

```bash
npm run build && npm test
```

- `npm run build` confirms content schema, EN/ZH parity, `dist/` safety scans (`scripts/check-dist.mjs`), and AI artifact safety scans (`scripts/check-ai-artifacts.mjs`).
- `npm test` confirms all offline `node --test` suites (AI knowledge, prompts, guard rules, Edge Worker, and mock backend) pass without regressions.
