# Portfolio Repository Instructions

Source repository for Yige Wang's bilingual (English / 简体中文) engineering portfolio. **This is a public GitHub repository.** Treat every document as orientation only and verify task-relevant facts against source files.

## Plan-First & Archiving

- Plan non-trivial changes before editing; archive completed plans in `Design&Dev-plan/Dev-plans/P-<id>-<ChangeSummary>.md`.
- Update `Design&Dev-plan/SystemDesigns/` only when architecture, schemas, or specs change.
- Record each fact once in its canonical home and link to it elsewhere:
  - Sources, project inventories, claim ledgers, strategy, state → `internal/` (`PROJECT_SOURCES.md`, `docs/projects/<slug>.md`, `CURRENT_STATE.md`)
  - Staged asset provenance & labels → `content/projects/<slug>/ASSETS.md`
  - Authoring, bilingual style, AI specs → `Design&Dev-plan/SystemDesigns/`
- Read `git branch --show-current` instead of taking the current branch from documents.
- Run `npm run build` before finishing changes to `content/`, `src/`, `public/`, or `scripts/`. Run `npm test` (after `npm run build`) when touching `backend/`, `shared/`, `scripts/`, or `content/ai/`.

## Task-Based Reading Router

Read **only** what your task requires; never load the whole repository up front.

| Task | Read first |
|---|---|
| Adding or editing a project | `Design&Dev-plan/SystemDesigns/project_authoring_spec.md`, `Design&Dev-plan/SystemDesigns/bilingual_style_and_glossary.md`, `internal/PROJECT_SOURCES.md`, `internal/docs/projects/<slug>.md` |
| Writing or editing bilingual prose | `Design&Dev-plan/SystemDesigns/bilingual_style_and_glossary.md` |
| AI assistant, prompts, or retrieval | `Design&Dev-plan/SystemDesigns/ai_assistant_spec.md`, `content/README.md` |
| Astro routing, schemas, or content loader | `src/CONTEXT.md` |
| Build pipeline, diagrams, or safety gates | `scripts/CONTEXT.md` |
| Historical ADR context | `Design&Dev-plan/Dev-plans/adr_archive.md` |

## Non-Negotiable `internal/` & Public-Repo Safety Boundaries

- **`internal/` is git-ignored on purpose** (source registry, project inventories, claim ledgers, resume cross-check, strategy, current state). Open internal files by exact path or `rg --no-ignore`.
  - Never `git add -f` anything under `internal/`.
  - Never copy internal text into a tracked file unless the claim ledger row explicitly marks `Public use: Use` (and only within its stated wording and conditions).
  - If `internal/` is absent, this is a public clone: stop evidence work and never reconstruct evidence from memory.
- **External evidence projects are strictly read-only.** Allowed git commands: `log`, `show`, `grep`, `blame`, `ls-files`, `rev-parse`, `remote -v`, `branch -a`, `shortlog`, and `git --no-optional-locks status`. Never modify, branch, commit, push, or run write-producing builds there.
- **Never open secret files** (`.env*` except `*.example`, `*.tfstate*`, `*.tfvars` except examples, `*.pem`, `*.key`, `*.p12`, `*.jks`, `credentials*`) or print env/secret values (`backend/.env` values must never appear in tracked files, `dist/`, or `generated/ai/`).
- **Never write into any tracked file:**
  - local user-home file paths, private IPv4 ranges, private URLs, internal stack service/network names, or secrets/tokens/keys/account IDs;
  - private working names, unapproved email addresses, classmates' names or faces, student IDs, course/exam materials, or third-party copyrighted files;
  - internal ledger claim IDs in rendered page text, AI prompts, or `generated/ai/` artifacts;
  - security findings (report to the owner in chat and in `internal/` only).

## Evidence, Build & AI Rules

- **Evidence priority (highest first):** (1) repository implementation, (2) git history, (3) repo docs, (4) deployment config, (5) tests/benchmarks/logs, (6) resume/LinkedIn, (7) verbal description. Sources 6–7 never verify a claim alone.
- **Team & incomplete copies:** State team size honestly (`OWNER-ATTESTED` for co-implemented coursework; "we" for team results, "I" for owned work, never "solely" for shared work). Unpreserved features stay unlinked and unmeasured metrics stay off the site. Never rank projects by LOC, file count, or commit count.
- **Language & authoring parity:** Every public page exists in English and 简体中文 with matching section IDs, sub-headings, and `{{fact:key}}` references; measurements belong only in `meta.yaml` `facts`.
- **Diagrams & asset labels:** Derived from implementation, labeled `CURRENT` (shipped), `PROPOSED` (designed/undeployed), or `HISTORICAL` (early design sketch only), and rendered to SVG via `npm run diagrams` (uses local Chrome; commit SVGs).
- **AI assistant:** Answers only from the public projection about the résumé and portfolio. Never hardcode prompt text or model names (`API_URL_PLAN_x`/`MODEL_PLAN_x`/`KEY_PLAN_x`) in `backend/`, never weaken `content/ai/guard.yaml` without adding both must-refuse and must-pass cases to `tests/ai/guard.test.mjs`, and never put unpublished data in `content/ai/prompts/local/`. Verify prompt edits with `npm run chat:preview`.

## Pre-Commit Safety Checks

Before any owner-approved commit:
1. `npm run build` passes (and `npm test` passes if `backend/`, `shared/`, `scripts/`, or `content/ai/` changed).
2. `git status --porcelain --ignored` shows `internal/` as `!!`.
3. Each check below prints nothing:

```bash
# Nothing from internal/ or *.local.md is tracked
git ls-files | grep -E '^internal/|\.local\.md$'

# Staged diff has no user-home paths, key/secret patterns, or private IPv4 ranges
git diff --cached | grep -nE '/U''sers/|/home/[a-z_]|AKIA[0-9A-Z]{16}|PRIVATE KEY|key-[0-9a-f]{32}|[0-9]{12}'
git diff --cached | grep -nE '(^|[^0-9.])(10\.[0-9]{1,3}|192\.168|172\.(1[6-9]|2[0-9]|3[01]))\.[0-9]{1,3}\.[0-9]{1,3}'
```

## Owner-Only Actions

Ask the owner before running or changing any of the following (only execute when explicitly requested in the current task):
- `git commit` or `git push` (a push to `main` triggers Cloudflare Workers Builds production deploy);
- `wrangler deploy`, `wrangler secret`, or Cloudflare Tunnel / Access / DNS configuration;
- live/paid AI provider calls (`npm run chat:preview -- --provider A|B|C --live`);
- any change to the Mac mini backend stack (recreating containers or changing compose config), resume files, or external repositories.
