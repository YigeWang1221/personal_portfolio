# Portfolio System Structure (`CURRENT`)

**Status:** Active production architecture · **Site:** `portfolio.wangyige1221.website` · **Languages:** English (`/`) and Simplified Chinese (`/zh/`)

This document describes the **CURRENT** 4-layer architecture of the bilingual engineering portfolio. It covers the live static site, content model, Cloudflare Edge proxy, self-hosted AI assistant backend, and build-time safety gates.

---

## 1. 4-Layer Architecture Overview

```mermaid
flowchart TB
  subgraph L1["Layer 1: Content & Evidence"]
    EXT["External Projects<br/>(read-only repos pinned by SHA)"] --> INT["internal/ (git-ignored)<br/>source registry & claim ledgers"]
    RES["Resume & LinkedIn"] --> INT
    INT -- "Public use: Use" --> CON["content/<br/>catalog.yaml, profile.yaml,<br/>projects/<slug>/, pages/, ai/"]
  end

  subgraph L2["Layer 2: Astro 7 Static Site"]
    CON --> ASTRO["Astro 7 Static Build<br/>src/ + public/ → dist/"]
    ASTRO --> CF["Cloudflare Workers Static Assets<br/>(_headers, _redirects, 404-page)"]
    CF --> VIS["Visitor Browser<br/>EN (/) & 中文 (/zh/)<br/>site.js + optional chat.js/css"]
  end

  subgraph L3["Layer 3: AI Assistant & Edge Proxy"]
    VIS -- "POST /api/chat · GET /api/health" --> EDGE["Edge Worker<br/>edge/api-proxy.ts"]
    EDGE -- "X-Origin-Key + X-Client-Id<br/>(Cloudflare Tunnel)" --> API["portfolio-api (Node 22)<br/>Mac mini Docker (ai_web)"]
    API --> KB["generated/ai/<br/>worldbook.json + prompt-bundle.json"]
    API -- "Fallback A → B → C" --> LLM["Owner-Configured LLM Providers<br/>(OpenAI-compatible / Gemini)"]
  end

  subgraph L4["Layer 4: Build & Safety Gates"]
    ASTRO --> POST["postbuild.mjs<br/>404 move · extract projection · chat assets"]
    POST --> BAI["build-ai.mjs<br/>atomic snapshot → generated/ai/"]
    BAI --> CD["check-dist.mjs<br/>leaks, CSP, links, redirects, lang"]
    CD --> CAI["check-ai-artifacts.mjs<br/>leaks, anchors, parity, hashes, 2 MiB cap"]
    TESTS["npm test (node --test)<br/>AI, Edge Worker & backend suites"]
  end
```

---

## 2. Layer 1 — Content & Evidence

| Path | Tracked | Role |
|---|---|---|
| External repositories & folders | Outside repo | Read-only engineering evidence, pinned by repository, commit SHA, and file path. Never vendored or copied into this repository. |
| `internal/` | **No** (git-ignored) | Internal source registry, project inventories, claim ledgers, resume cross-check, and working notes. Never read by the site build. |
| `content/catalog.yaml` | Yes | Single registry for the 4 homepage `tracks`, 4 catalog `focus` capability filters, `home` card slots (`flagship`, `cases`, `exploring`, `more`), and global project `order`. |
| `content/profile.yaml` | Yes | Structured résumé data: identity, headline, owner-confirmed contact email, profile links, education, work/internship experience, highlighted facts, and skills mapped to evidence project slugs. |
| `content/site/{en,zh}.yaml` | Yes | UI string dictionaries per locale (identical key sets enforced at build time). |
| `content/pages/{background,plan-and-design}/` | Yes | Bilingual narrative modules (`en.md`, `zh.md`) and `plan-and-design/meta.yaml` (`records`, `thumbnails`). |
| `content/projects/<slug>/` | Yes | Self-contained project module (`meta.yaml`, `en.md`, `zh.md`, `ASSETS.md`, `assets/`). |
| `content/ai/` | Yes | AI assistant prompt layers (`prompts/`), `prompt-order.yaml`, `guard.yaml`, and bilingual retrieval `aliases.yaml`. |

**Core Isolation Rule:** The Astro build reads only `content/` and `src/`. Every numerical claim in `meta.yaml` cites an internal ledger claim ID in `claim`, which is validated by the schema at build time and **never** rendered into `dist/` or `generated/ai/`.

---

## 3. Layer 2 — Astro 7 Static Site

### 3.1 Build & Runtime Stack
- **Framework:** Astro `7.3.5` (`output: 'static'`, `trailingSlash: 'always'`, `build.format: 'directory'`, `inlineStylesheets: 'never'`, `assetsInlineLimit: 0`, `prefetch: false`). Zero SSR adapters.
- **Content Loader (`src/lib/content/`):** YAML parsed with `yaml`, validated against strict Zod schemas (`schema.ts`), Markdown rendered with `marked` (`markdown.ts`), and images optimized via `astro:assets` (`sharp`). Mermaid `.mmd` diagrams are pre-rendered locally to `.svg` via `npm run diagrams` and committed.
- **First-Party Scripts:**
  - `public/js/site.js` (always included, cache-busted via `?v=<sha256>`): progressive enhancement for mobile navigation, `/projects/?focus=` filtering, homepage track tab switching, and hash-preserving language switching. Every page functions without JavaScript.
  - `src/client/chat.js` + `src/client/chat.css` (included **only** when `PUBLIC_CHAT_ENABLED=true`): copied by `scripts/postbuild.mjs` to `/js/chat.js` and `/css/chat.css`. Builds without this flag are byte-identical to a chatless static site.

### 3.2 Site Map & Routing

```mermaid
flowchart TD
  NAV["Header on Every Page<br/>Home · Projects · Background · Résumé · EN (/) ⇄ 中文 (/zh/)"] --- HOME
  HOME["Home (/ and /zh/)<br/>Résumé summary · Skills · 4 Track Tabs · Capabilities · Contact"] --> CASE["Case Study (/projects/<slug>/)<br/>Header · Lead visual · Key facts · Story → Deep dive · Stack"]
  HOME --> CAT["Projects Catalog (/projects/)<br/>All published projects · ?focus= capability filter"]
  CAT --> CASE
  HOME --> BG["Background (/background/)<br/>Education · Experience · How I work · Contact"]
  HOME --> RES["Résumé (/resume/)<br/>Highlights · Education · Experience · Projects · Skills → Evidence"]
  BG --> PLAN["How I Plan & Design (/plan-and-design/)<br/>Decision records · Architecture thumbnails"]
```

- **Homepage Tracks (`content/catalog.yaml`):** Home displays 4 cross-listed tracks in order:
  1. `ai-ml` — AI Agents & Machine Learning / AI 智能体与机器学习
  2. `cloud` — Cloud / Cloud · 云计算 (renders each project in an enclosing full-width row: heading + visual left / text right on desktop; text-only projects occupy a full-width row)
  3. `sde` — SDE / SDE · 软件开发
  4. `finance-data` — Finance & Data Science / 金融与数据科学
  Each project declares a non-empty, unique `tracks` array in `meta.yaml`. Track tab filtering reads `catalog` order; heading IDs are prefixed per track (`work-<track>-<slug>`) for unique accessibility landmarks.
- **Catalog Capability Filters (`/projects/?focus=<id>`):** `business-modeling`, `backend-cloud`, `planning-delivery`, `ai-research`.
- **Retired URLs & Anchors:** Permanent `301` redirects in `public/_redirects` map retired routes (`/about/`, `/tracks/*`, `/projects/info6105-methods/`, and their `/zh/` equivalents) directly to their current targets without redirect chains. Retired section IDs inside project pages are preserved via `anchor_aliases` in `meta.yaml`.

### 3.3 Internationalization (i18n)
- **URL Structure:** English is served at the root (`/`), Simplified Chinese under `/zh/`. Each page type uses a single Astro route file under `src/pages/[...locale]/` rendering both locales from the same validated content model.
- **HTML & SEO:** `<html lang="en">` or `<html lang="zh-CN">`. When `SITE_URL` is set (`https://` custom domain; preview hosting subdomains are rejected by `src/lib/site-config.mjs`), pages emit `<link rel="canonical">`, `hreflang` alternates (`en`, `zh-CN`, `x-default`), OpenGraph locale tags, and a sitemap. Without both `SITE_URL` and `SITE_INDEXING=true`, pages emit `<meta name="robots" content="noindex, nofollow">`.
- **Language Switch:** Direct link to the sibling locale URL (preserving `#hash` via `site.js`). No automatic geo/Accept-Language redirects and no cookies.

### 3.4 Hosting, Security & CSP
- **Hosting (`wrangler.jsonc`):** Cloudflare Workers static assets serving `./dist/` with `not_found_handling: "404-page"` (serves nearest `404.html` or `zh/404.html`), `html_handling: "auto-trailing-slash"`, and `run_worker_first: ["/api", "/api/*"]`.
- **Strict Content Security Policy:** Enforced identically in `<meta http-equiv="Content-Security-Policy">` (`BaseLayout.astro`) and HTTP response headers (`public/_headers`):
  - Pages (`/*`): `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` (zero `'unsafe-inline'`).
  - Built SVG/CSS assets (`/_astro/*`): `default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'` with 1-year immutable caching so Mermaid SVGs render internal styles safely.
  - Additional headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`.
- **Privacy:** Self-hosted `Source Serif 4` fonts (`/fonts/`), self-hosted images, zero third-party network requests, zero analytics.

---

## 4. Layer 3 — AI Assistant & Edge Proxy

The floating bilingual chat assistant is **live** (`PUBLIC_CHAT_ENABLED=true` in Cloudflare Workers Builds) and degrades gracefully: any failure in the Edge Worker, Tunnel, backend, or upstream LLM providers never affects static site navigation or rendering.

- **Client (`src/components/ChatWidget.astro`, `src/client/chat.js`, `src/client/chat.css`):** Progressive-enhancement widget shipped hidden (`hidden` attribute) and revealed only when JS runs. Stores up to 8 completed turns (max 64 KB) in browser `sessionStorage` (`pfchat:v1`). Renders plain text via `textContent` with `[Sn]` citations mapped to internal site paths.
- **Edge Proxy (`edge/api-proxy.ts`):** Handles only `POST /api/chat` and `GET /api/health` (other `/api/*` paths return `404`; wrong methods return `405`). Enforces `Origin` allowlist, `application/json`, and 32 KiB body limit; strips client cookies/authorization/spoofed headers; injects `X-Origin-Key`, optional `CF-Access-Client-Id`/`CF-Access-Client-Secret`, and an HMAC-SHA256 `X-Client-Id` pseudonym derived from client IP + `ORIGIN_KEY`. Forwards `request.signal` abort and streams SSE unbuffered with `Cache-Control: no-store, no-transform`.
- **Backend (`backend/` `portfolio-api`):** Node 22 LTS (`node:http`, zero runtime dependencies) running in Docker Compose project `ai_web` on a Mac mini behind Cloudflare Tunnel (`0.0.0.0:3000`, no host port published). Container runs as `uid 10001` with a read-only root filesystem, writable `/app/state` volume for daily request caps, and baked-in `/app/knowledge` snapshot. All secrets and model plans (`API_URL_PLAN_x`, `MODEL_PLAN_x`, `KEY_PLAN_x` for A → B → C) live in git-ignored `backend/.env` loaded via `env_file`.

---

## 5. Layer 4 — Build & Safety Gates

### 5.1 5-Step Build Pipeline (`npm run build`)
1. `astro build`: Validates all `content/` files via `src/lib/content/load.ts` (Zod schemas, EN/ZH section & subheading parity, fact parity, zero bare measurements, figure/asset resolution), renders static HTML, and emits `dist/ai/knowledge.json` via `src/pages/ai/knowledge.json.ts`.
2. `node scripts/postbuild.mjs`: Moves `dist/zh/404/index.html` → `dist/zh/404.html`; moves `dist/ai/knowledge.json` → `generated/raw/projection.json` and removes `dist/ai/`; copies `src/client/chat.{js,css}` to `dist/` only if `PUBLIC_CHAT_ENABLED=true`.
3. `node scripts/build-ai.mjs`: Compiles `generated/raw/projection.json` and `content/ai/` into `worldbook.json`, `prompt-bundle.json`, and `manifest.json`, then atomically swaps the directory into `generated/ai/`.
4. `node scripts/check-dist.mjs`: Scans `dist/` and fails on:
   - Local home directory paths, RFC 1918 private IPv4 ranges, AWS access keys, private keys, API keys, 12-digit numbers, internal working names, claim IDs, `internal/` references, preview subdomains, values from `backend/.env`, or unapproved email addresses (only the single owner-confirmed contact email is allowlisted).
   - Inline `<style>`, `style=""` attributes, `on*=` event handlers, unauthorized `<script>` files, or third-party resource URLs.
   - Missing CSP `<meta>`, mismatched `<html lang>`, missing `<title>`, missing `404.html` / `zh/404.html`, broken internal links or `#anchors`, or `_redirects` chains/missing targets.
   - Presence of assistant files or `data-pfchat` markers when `PUBLIC_CHAT_ENABLED` is not `true` (or missing chat assets when enabled).
5. `node scripts/check-ai-artifacts.mjs`: Scans `generated/ai/` and fails on claim-like IDs, unrendered `{{fact:...}}` or unresolved prompt variables, `internal/` or internal doc names, local paths, private IPs, key patterns, `backend/.env` secret values, unapproved emails, `sourcePath` pointing to missing pages/anchors in `dist/`, unpublished projects outside `catalog.order`, EN/ZH section mismatches, artifact size > 2 MiB, or SHA-256 / `entryCount` / `knowledgeVersion` mismatches with `manifest.json`.

### 5.2 Test & Release Pipeline
- **Test Suites (`npm test`):** Runs `node --experimental-strip-types --test` across `tests/ai/*.test.mjs`, `tests/edge/*.test.mjs`, and `backend/tests/*.test.mjs`.
- **CI (`.github/workflows/ci.yml`):** Runs `npm ci`, `npm run build`, and `npm test` on every push and pull request.
- **Deployment:** Cloudflare Workers Builds deploys `main` automatically with `PUBLIC_CHAT_ENABLED=true`. When `content/` or `content/ai/` changes, the Mac mini `portfolio-api` image is rebuilt from the repo root (after `npm run build`) so `knowledgeVersion` matches the deployed site. `public/.assetsignore` ensures build internals are never uploaded as static assets.
