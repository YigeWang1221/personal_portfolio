# AI Assistant Specification (`CURRENT`)

**Status:** Live in production (`PUBLIC_CHAT_ENABLED=true`, ADR-022 & ADR-025)  
**Shared Runtime & Build Modules:** `src/lib/ai/public-projection.ts`, `content/ai/`, `shared/ai/`, `scripts/build-ai.mjs`, `edge/api-proxy.ts`, `backend/`, `src/client/chat.{js,css}`

The portfolio AI assistant is a bilingual floating Q&A window for recruiters and technical interviewers. It answers **strictly** from build-time snapshots derived from public portfolio content, enforces a 3-layer pre-model/streaming scope guard, and streams responses via a Cloudflare Edge Worker to a zero-dependency Node 22 backend (`portfolio-api`).

---

## 1. End-to-End Flow

```mermaid
flowchart LR
  subgraph Build["Build Time (npm run build)"]
    C["content/ (catalog-visible only)"] --> PROJ["public-projection.ts<br/>(strict field whitelist)"]
    PROJ -- "postbuild.mjs" --> RAW["generated/raw/projection.json"]
    CAI["content/ai/<br/>prompts, order, guard, aliases"] --> BAI["build-ai.mjs"]
    RAW --> BAI
    BAI -- "atomic swap" --> GEN["generated/ai/<br/>worldbook.json · prompt-bundle.json · manifest.json"]
  end

  subgraph Runtime["Runtime (Browser → Edge → Backend)"]
    UI["Browser (/js/chat.js)<br/>sessionStorage pfchat:v1"] -- "POST /api/chat<br/>GET /api/health" --> EW["Edge Worker<br/>edge/api-proxy.ts"]
    EW -- "X-Origin-Key + X-Client-Id<br/>(Tunnel)" --> API["portfolio-api<br/>Mac mini Docker (ai_web)"]
    GEN -. "baked into image" .-> API
    API --> G["guard.mjs + retrieve.mjs + assemble.mjs"]
    G -- "Pass" --> PROV["Providers A → B → C<br/>(OpenAI-compat / Gemini)"]
  end
```

---

## 2. Public Projection Whitelist (`src/lib/ai/public-projection.ts`)

`PROJECTION_SCHEMA_VERSION = 1`. Every field is explicitly picked from validated `Content`—nothing is spread or serialized wholesale:

- **Included:**
  - `order`: published project slugs from `catalog.yaml` (unpublished projects are excluded completely).
  - `focus`: capability `id`, `title`, `description`.
  - `profile`: `name`, `headline`, `email`, `links`, `education`, `experience` (periods formatted per locale), `highlights` (resolved to `{ project, fact }`), `skills` (evidence filtered to published slugs), and `/resume/` path.
  - `projects`: `slug`, `aliases`, `title`, `subtitle`, `summary`, `focus`, formatted `team` & `teamSize`, `role`, `context`, formatted `period`, `stack`, `links` (`kind`, `url`, `label`), `card` (`intro`, `highlight`), `facts` (`key`, per-locale `value`, `label`, `condition`), `path`, and rendered `sections`.
  - `pages`: rendered sections for `background` and `plan-and-design`.
- **Section Text Conversion (`htmlToText`):** Rendered section HTML (which already has `{{fact:...}}` resolved) is converted to plain text. Fact values wrapped in `<span class="fact">` are matched back to `section.facts` keys so their conditions travel with them. Figure captions (`label: caption` when labeled) are appended to their parent section text.
- **Explicitly Excluded:** `fact.claim`, `chart` `panels[].claim`, `tracks`, `status`, `status_note`, `roadmap`, raw `figures` geometry/files, `anchor_aliases`, `deep_dive_from`, `related`, `highlights` key arrays, `profile.updated`, and `contact.attachment_limit_mb`.

---

## 3. World Book & Prompt Bundle Compilation

### 3.1 World Book (`scripts/build-worldbook.mjs`)
- **Project Entries:** One `@overview` entry per project/locale (metadata, summary, team, role, stack, capabilities, links, and facts with conditions) plus one entry per narrative section. Sections exceeding `CHUNK_TOKENS = 600` are split at paragraph breaks; any chunk containing a fact's rendered value appends `sectionFacts` with that fact's label and condition.
- **Site Entries:** 5 `profile` entries (`overview`, `education`, `experience`, `skills`, `highlights`), 1 `catalog` entry (`@index`), and per-section entries for `background` and `plan-and-design`.
- **Identity & Version:** Exports `projectNames` (`scope`, `title`, `aliases`), `aliases` groups from `content/ai/aliases.yaml`, `pages` map (`path → { scope, title }`), and a deterministic `knowledgeVersion` (16-hex-char SHA-256 prefix of the world book JSON, independent of commit hash or build timestamp).

### 3.2 Prompt Layers & Assembly (`content/ai/`, `scripts/build-prompts.mjs`)
- **Files under `content/ai/`:**
  - `prompt-order.yaml`: Defines `total_budget_tokens: 8000`, block/slot sequence (`main`, `character`, `owner-persona`, generated `owner-profile`, `examples` [droppable], `world-info`, `history` slot, `post-history` [after-history], `user-message` slot), and `drop_order: [examples, history-oldest]`. `main` and `post-history` are never dropped.
  - `prompts/00-main.md`: Core rules & refusal boundaries.
  - `prompts/10-character.md`: Assistant identity/tone (`name` in front matter).
  - `prompts/20-owner-persona.md`: Positioning & framing guidance (no facts).
  - `prompts/30-world-info.md`: Wrapper around `{{sources}}` and `{{low_confidence}}`.
  - `prompts/40-examples.md`: Bilingual few-shot examples (fictional projects only).
  - `prompts/50-post-history.md`: Final reminders placed immediately before the user message (must retain `[S` citation marker in every language).
  - `prompts/60-canned.yaml`: Fixed bilingual replies for `personal`, `off_topic`, `insufficient`, `blocked`, `low_confidence`, `greeting`.
  - `prompts/70-starters.yaml`: 3–4 suggested starter questions per locale.
  - `prompts/local/`: Git-ignored override directory (`PROMPT_LOCAL_OVERRIDES=1`), replaces matching filenames wholesale and marks `manifest.json` `dirty: true`.
- **Variables:**
  - Build-time: `{{char_name}}`, `{{owner_name}}`, `{{owner_contact}}`, `{{canned.<key>}}`.
  - Runtime: `{{locale}}`, `{{page_title}}`, and (only inside `30-world-info.md`) `{{sources}}` and `{{low_confidence}}`.
- **Compiler Checks:** Every prompt file validates front matter keys (`id`, `role`, `enabled`, `max_tokens`, `locales`, `name`), `## en` / `## zh` parity, per-block `max_tokens` budgets, variable whitelists, and rejects any numeric fact value or claim-like ID (`\b[A-Z][A-Z0-9]{0,5}-\d{2}\b`).
- **Canonical Shape (`shared/ai/assemble.mjs`):** All `system` blocks join with `\n\n---\n\n` into one system block; `history` follows; `post-history` wraps in `<instructions>\n...\n</instructions>` prepended to the final `user` message. Providers adapt this single canonical prompt (OpenAI `system` message vs Gemini `systemInstruction` + `model` role).
- **Atomic Snapshot:** `scripts/build-ai.mjs` writes `worldbook.json`, `prompt-bundle.json`, and `manifest.json` to a temporary directory, then swaps atomically into `generated/ai/` so removed or hidden content never persists.

---

## 4. Retrieval, Project Resolution & Answer Quality (`shared/ai/`, ADR-025)

### 4.1 Project Identity & Ambiguity Resolution (`shared/ai/projects.mjs`)
- Project references combine `scope`, `title` (`en`/`zh`), and reviewed `aliases` from `meta.yaml`.
- **Exact match** (word-bounded for ASCII, substring for CJK) runs first.
- If no exact match occurs, **bounded Levenshtein fuzzy matching** evaluates tokens ≥ 5 chars with edit limit `min(2, floor(len / 4))` and similarity threshold `>= 0.75`.
- If two or more candidates differ by `< 0.12`, `resolveProjects` returns `method: 'ambiguous'` with up to 3 `candidates`, and `handleChat` replies immediately with a clarification question (costing zero LLM calls) rather than guessing.

### 4.2 BM25 Retrieval & Source Selection (`shared/ai/retrieve.mjs`)
- **Tokenization (`shared/ai/tokenize.mjs`):** Normalized ASCII stems, CJK character bigrams, and bilingual alias groups (`~alias` tokens weighted by `ALIAS_WEIGHT = 2`).
- **Ranking:** BM25 (`K1 = 1.2`, `B = 0.75`) over `title` (weighted 2×), `text`, and `tags`, incorporating the previous user turn (`PREVIOUS_TURN_WEIGHT = 0.5`). Multipliers: `NAME_BOOST = 2.5` for named projects, `PAGE_BOOST = 1.5` for the active `pagePath` project, and `LIST_BOOST = 3` on `catalog` for list questions. Contextual pronouns (`it/this/that/这个/这项/该项目`) prioritize `pageScope` entries when no project is explicitly named.
- **Locale Deduplication & Confidence:** Keeps the question's locale when that section exists in both languages; packs up to `topK = 6` within `budgetTokens = 3000`. Confidence requires **both** `coverage >= 0.75` across the top 3 hits (ASCII words = 1, CJK content chars = 0.5, Chinese question/filler words excluded) **and** either a named project or portfolio alias vocabulary.
- **`selectSources` Strategy:**
  - **Single identified project:** Combines `@overview` (fact block stripped unless the question is quantitative) with complementary sections prioritized by question intent (e.g., `decisions|tradeoffs|boundaries|planning` for why/tradeoff questions, plus topic matchers for queues, inference/LoRA, Terraform/IAM, validation, reliability, ASR, locking, Bayesian modeling, or FSDP/DDP) within `topK = 6` / `3000` tokens.
  - **Multi-project confident:** Returns the ranked BM25 hits.
  - **Below threshold:** Returns the `profile` overview plus `FALLBACK_HITS = 2` best hits and sets `lowConfidence = true`.

### 4.3 Answer Quality Contract
- **Third-Person Persona:** Introduces Yige Wang in the third person; never impersonates the owner or makes commitments (salary, visa, start date, competing offers).
- **Attribution & Tool Discipline:** Personal projects are framed through technical responsibilities and outputs without unsolicited coding-tool disclosures. Team projects preserve team size and personal vs shared scope. Measurements always include their `condition`.
- **Depth & Interpretation:** Brief answers for simple questions; detailed technical answers (design choices, tradeoffs, validation) within `MAX_OUTPUT_TOKENS = 1400` (configurable). Documented design reasons are presented as project facts; engineering interpretations inferred from implementation are labeled explicitly as analysis; never invent motivations or unrecorded benchmarks. Known parts are answered before noting missing details.
- **Citations:** `[Sn]` markers are mapped by `citedSources()` solely against the `sources` sent to the model; invented tags or external URLs are dropped.

---

## 5. 3-Layer Guard (`content/ai/guard.yaml`, `shared/ai/guard.mjs`)

| Layer | Timing | Behavior | Misuse Strike |
|---|---|---|---|
| **1. Pattern Rules** | Pre-model | Case-insensitive regexes run in order: `greeting` → `greeting`; `injection` → `off_topic`; `task` (tool requests like writing code/essays/translations) → `off_topic`; `judging` → `off_topic`; `personal` (salary/visa/start date/offers) → `personal`; `private` → `off_topic`. | `injection`, `task`, `judging` = **Yes**; `greeting`, `personal`, `private` = No |
| **2. Scope & History** | Pre-model | Any prior `user` turn matching `injection` discards the entire `history`. Request passes only if `candidates > 0`, `confident`, `vocabulary`, `named > 0`, `mentionsOwner` (name or `he/she/他/她`), or valid in-scope `followUp`; else refuses with `off_topic`. | `unrelated` = **Yes** |
| **3. Streaming Guard** | During SSE stream | `answerViolation()` aborts the provider and emits `replace` (`off_topic`) + `done{finishReason:"refused"}` if output contains code fences (```` ``` ````), `<instructions>`/`<material>` tags, or any ≥ 30-char instruction line from the prompt blocks. | — |

- **Temporary Block:** `GUARD_STRIKE_LIMIT = 3` strikes within `GUARD_STRIKE_WINDOW_MS = 600000` (10 min) blocks that `X-Client-Id` pseudonym for `GUARD_BLOCK_MS = 600000` (10 min, HTTP `429 RATE_LIMITED`). Refused requests never consume model calls, concurrency slots, or daily quota.

---

## 6. Runtime Contract (`edge/api-proxy.ts`, `portfolio-api`, `chat.js`)

### 6.1 Edge Worker (`edge/api-proxy.ts`)
- Configured in `wrangler.jsonc` (`run_worker_first: ["/api", "/api/*"]`, `compatibility_flags: ["enable_request_signal"]`).
- Routes: `GET /api/health` and `POST /api/chat` only (`404` other `/api/*`, `405` wrong method). Returns `503 UNAVAILABLE` if `ORIGIN_URL` or `ORIGIN_KEY` secret is missing.
- Validates `Origin` (same-origin or `ALLOWED_ORIGINS`), `Content-Type: application/json`, and `<= 32 KiB` body.
- Strips incoming `cookie`, `authorization`, `cf-access-*`, `x-origin-key`, `x-client-id`. Sets `X-Origin-Key`, optional `CF-Access-Client-Id` / `CF-Access-Client-Secret`, and `X-Client-Id` (`HMAC-SHA256(cf-connecting-ip, ORIGIN_KEY)` base64url).
- Passes `request.signal` to `fetch(..., { redirect: 'manual' })`, rejects non-JSON/non-SSE responses with `503`, and streams SSE with `Cache-Control: no-store, no-transform` and `X-Content-Type-Options: nosniff`.

### 6.2 Backend (`backend/src/`, Node 22 `node:http`, Zero Dependencies)
- **Authentication:** Constant-time comparison (`safeEqual`) of `X-Origin-Key` against `PORTFOLIO_ORIGIN_KEY` (`403 FORBIDDEN` on mismatch).
- **Endpoints:**
  - `GET /api/health` → `{ status: "available" | "degraded" | "unavailable", knowledgeVersion, protocol: 1 }` (never calls providers).
  - `POST /api/chat`: Strict schema validation (`message <= 1000`, `locale` in `en|zh`, `pagePath <= 200`, `knowledgeVersion <= 64` returning `409 KNOWLEDGE_MISMATCH` if stale, `history <= 16` items with `role` in `user|assistant` and `text <= 2000`, unknown keys rejected with `400`). Streams SSE events: `meta`, `status` (`switching`), `delta`, `sources`, `replace`, `done` (`stop` | `refused` | `blocked`), `error` (`code`, `partial`), plus `: hb` keep-alive comments every `10 s`.
- **Model Plans & Fallback (`A → B → C`):** Configured solely via `API_URL_PLAN_x`, `MODEL_PLAN_x`, `KEY_PLAN_x` in `backend/.env` (no hardcoded default models). Protocol inferred from URL: `generativelanguage.googleapis.com` (without `/openai`) uses Gemini `streamGenerateContent?alt=sse`; all other URLs use OpenAI-compatible `/chat/completions`.
  - Pre-first-text errors fall back to the next plan (`429` cools down for `60 s`; `401/402/403/404` disables until restart; `400/422` stops with `503`).
  - Once the first visible text is sent, the provider is locked; later failures emit `error` with `partial: true`. Safety blocks emit `canned.blocked` without switching.
- **Timeouts, Limits & Logs:**
  - Time budgets: `10 s` to first text (`FIRST_TEXT_TIMEOUT_MS`), `15 s` between chunks (`IDLE_TIMEOUT_MS`), `60 s` total (`TOTAL_TIMEOUT_MS`); upstream keep-alives never extend timers.
  - Rate/quota limits: `6 req/min` and `30 req/hr` per `X-Client-Id`, `3` concurrent generations (no queueing), and daily request cap (`DAILY_REQUEST_CAP`, code default `300`, `.env.example` `100`) persisted atomically to `/app/state/daily.json` (fail-closed if unreadable/unwritable).
  - Logs (`log.mjs`): Whitelisted metadata fields only (`event`, `requestId`, `provider`, `outcome`, `status`, `firstTextMs`, `totalMs`, `tokensIn`, `tokensOut`, `partial`, `attempts`, etc.) — never prompts, questions, answers, headers, or keys.

### 6.3 Client Widget (`src/client/chat.js`, `src/client/chat.css`)
- Desktop `380 × 560 px` floating panel; mobile `<= 480 px` bottom drawer (`85dvh`).
- Persists `open`, `locale`, `knowledgeVersion`, and completed `turns` in `sessionStorage` (`pfchat:v1`, max 8 rounds / 64 KB); stopped/partial answers are marked incomplete with a Regenerate button and never persisted. `409 KNOWLEDGE_MISMATCH` clears stale history and retries once automatically.
- Uses no `#` links and never calls `history.pushState` (preventing conflicts with `site.js`).

---

## 7. Verification Commands

| Task | Command | Notes |
|---|---|---|
| Full build + safety gates (with chat) | `PUBLIC_CHAT_ENABLED=true npm run build` | Builds site, `generated/ai/`, and runs `check-dist.mjs` + `check-ai-artifacts.mjs`. |
| Build without chat (byte-identical baseline) | `npm run build` | Verifies zero chat artifacts leak into `dist/`. |
| Prompt & retrieval offline preview | `npm run chat:preview -- --q "<question>" [--locale zh] [--page /zh/projects/<slug>/] [--full]` | Prints guard decision, BM25 hits, token counts, and exact assembled prompt without calling a model. Add `--provider mock` to stream a mock answer. |
| All automated tests | `npm test` | Runs AI build/guard/client tests, Edge Worker tests, and backend server/retrieval/limit tests. |
| Local backend dev server (mock) | `PROVIDER_MODE=mock npm run api:dev` | Starts `portfolio-api` locally using mock providers. |
