# Layer 4 Context: `scripts/` (Build Pipeline & Safety Gates)

Orchestrates post-build asset placement, AI knowledge/prompt compilation, Mermaid diagram rendering, and strict public-repo safety verification.

## 5-Step `npm run build` Pipeline

Executed in exact order by `package.json`:

```text
1. astro build
   └─ Validates content/ via src/lib/content/load.ts; writes static site + dist/ai/knowledge.json
2. node scripts/postbuild.mjs
   ├─ Moves dist/zh/404/index.html → dist/zh/404.html (nearest-404 handling for /zh/*)
   ├─ Moves dist/ai/knowledge.json → generated/raw/projection.json and removes dist/ai/
   └─ If PUBLIC_CHAT_ENABLED=true: copies src/client/chat.{js,css} → dist/{js,css}/chat.{js,css}
3. node scripts/build-ai.mjs
   ├─ Reads generated/raw/projection.json, content/ai/aliases.yaml, content/ai/prompts/
   ├─ Runs build-worldbook.mjs (<= ~600-token chunks, @overview, profile, catalog) & build-prompts.mjs
   └─ Atomically swaps generated/ai/{worldbook.json,prompt-bundle.json,manifest.json} via temp dir
      (PROMPT_LOCAL_OVERRIDES=1 applies prompts/local/ and marks manifest.dirty = true)
4. node scripts/check-dist.mjs
   └─ Scans dist/ for leaks, CSP/inline violations, third-party origins, broken links/anchors, and _redirects
5. node scripts/check-ai-artifacts.mjs
   └─ Scans generated/ai/ for leaks, claim-like IDs, hashes, 2 MiB size limit, EN/ZH parity, and dist/ anchors
```

## Other Scripts

- **`render-diagrams.mjs`** (`npm run diagrams [-- --force]`): Renders `content/**/assets/*.mmd` to sibling `.svg` using `diagrams/mermaid.config.json` and local Chrome/Chromium (`PUPPETEER_SKIP_DOWNLOAD=true`; override binary with `PUPPETEER_EXECUTABLE_PATH`). Truncates numbers to 3 decimals (avoids false positives on 12-digit scans) and fails if `<script` appears in SVG.
- **`preview-prompt.mjs`** (`npm run chat:preview -- --q "..."`): Runs guard, BM25 retrieval, and prompt assembly locally via `shared/ai/`. Supports `--locale`, `--page`, `--history`, `--full`, `--provider mock`, and `--provider A|B|C --live` (refuses live calls unless `--live` is passed; owner approval required).
- **`stage-fx-specs.mjs`** (`npm run fx:specs -- --src <FX repo>/Design&Dev-plan/SystemDesigns`, or `FX_SYSTEMDESIGNS=<path>`): Re-stages the FX project's external presentation route (`UI/presentation/`, overview + 4 chapters, EN/ZH) into `content/projects/fx-quant-trading/specs/{en,zh,assets}/` for `/[zh/]fx-quant-trading-details/<slug>/`. Removes Google Fonts, points KaTeX at `/vendor/katex/`, inlines the shared CSS/JS plus `scripts/fx-specs/{topbar.css,sidebar.js}`, rewrites chapter links, strips links to the unpublished internal `design/` route, and adds the portfolio return bar. Images that the case-study page also imports are staged as `spec_<name>` with an extra PNG `tEXt` chunk, because Astro converts those to webp, drops the original PNG, and Vite dedupes identical bytes. It fails without writing anything if a page keeps a `../shared/`, CDN, `design/` or relative `.html` link. The sidebar builds its links from `data-href` so that `check-dist.mjs` does not read JS template strings as links. Run `npm run build` afterwards.
- **`local-secrets.mjs`**: Reads git-ignored `backend/.env` values >= 12 chars (`localSecretValues`, `leakedSecretNames`) for `check-dist.mjs` and `check-ai-artifacts.mjs`; error messages report only variable names, never values.

## Exact Failure Patterns: `scripts/check-dist.mjs`

1. **Private data in text files** (`.html`, `.xml`, `.txt`, `.css`, `.js`, `.mjs`, `.svg`, `.json`, `.webmanifest`, extensionless):
   - User-home local paths (Unix or Windows), private IPv4 ranges (`10.x`, `192.168.x`, `172.16–31.x`), AWS access key IDs (`AKIA…`), PEM private key headers, `key-<32-hex>` API keys, 12-digit numbers (outside `.svg`/`.css`).
   - Any value >= 12 chars from `backend/.env` (`local-secrets.mjs`).
   - Any email address other than the owner-approved allowlisted contact email.
2. **Additional checks on public markup/data** (`.html`, `.xml`, `.txt`, `.json`, `.webmanifest`):
   - Internal ledger claim IDs (`<PREFIX>-<NN>` for known project prefixes), `internal/` references, `workers.dev` / `pages.dev` URLs, and the configured list of private working names (with exact URL exception for the public Introduction repository and its releases).
3. **Zero-inline CSP, scripts & origins**:
   - No `<style>`, `style=""`, `on*=` handlers, or `<script>` tags except `/js/site.js` (and `/js/chat.js` only when `PUBLIC_CHAT_ENABLED=true`). Scoped exception: standalone specification portals under `(?:zh/)?(?:fx-quant-trading|job-apply-agent)-details/[a-z0-9_]+/index.html` allow inline `<style>`, `style=""`, inline `<script>`, and self-hosted `/vendor/katex/{katex.min.js,contrib/auto-render.min.js}` (with matching `public/_headers` CSP override and `data-page`/`data-tab` hash target checks), while still enforcing zero `on*=` attributes, zero third-party origins, and all leak/link/lang checks.
   - No other `.js`/`.mjs` files in `dist/` (beyond `site.js`, optional `chat.js`, and vendored KaTeX); no remote `url(...)` in CSS; no third-party resource URLs on media/link tags (`canonical`/`alternate` also reject `workers.dev`/`pages.dev`).
   - Every HTML page requires a CSP `<meta>`, `<title>`, and matching `<html lang>` (`zh-CN` under `zh/`, `en` elsewhere).
4. **Links, `_redirects` & required files**:
   - All internal `<a href>` links must be root-relative with trailing slashes (or `#id`) and resolve to existing `dist/` files and `#anchor` IDs.
   - `_redirects` entries must use `301` or `308`, have existing targets, contain no redirect chains, and not shadow a built `index.html`.
   - Required files present: `404.html`, `zh/404.html`, `index.html`, `zh/index.html`, `_headers`, `_redirects`, `robots.txt`, `js/site.js`; chat assets (`js/chat.js`, `css/chat.css`) and `data-pfchat` markup exist **if and only if** `PUBLIC_CHAT_ENABLED=true`.

## Exact Failure Patterns: `scripts/check-ai-artifacts.mjs` & `build-prompts.mjs`

1. **`check-ai-artifacts.mjs` text & secret checks** (on `worldbook.json` and `prompt-bundle.json`):
   - Claim-like IDs (`CLAIM_LIKE`, excluding `CLAIM_EXEMPT`), unrendered `{{fact:...}}`, `internal/` references, user-home local paths, internal doc names (`RESUME_POLISHED`, `RESUME_CROSSCHECK`, `CONTENT_STRATEGY`, `CURRENT_STATE`, `PROJECT_SOURCES`), API key prefixes (`sk-…`, `AIza…`, `AKIA…`), PEM private keys, private IPv4 ranges, unresolved `{{...}}` variables (anything outside `locale`, `page_title`, `sources`, `low_confidence`), leaked `backend/.env` values, and unapproved emails.
2. **`check-ai-artifacts.mjs` integrity & parity checks**:
   - Combined size of `worldbook.json` + `prompt-bundle.json` > 2 MiB (`2 * 1024 * 1024` bytes).
   - `manifest.json` SHA-256 hashes, `entryCount`, or `knowledgeVersion` mismatch.
   - Duplicate worldbook entry IDs, project `scope` missing from `projection.order`, non-root-relative `sourcePath`, locale/prefix mismatch (`zh` <-> `/zh/`), or `sourcePath` / `worldbook.pages` pointing to missing `dist/` pages or `#anchor` IDs.
   - Mismatched `(scope|sectionId)` sets between `en` and `zh`.
3. **`build-prompts.mjs` compile-time checks** (reports exact `file:line`):
   - Missing/invalid front matter or unknown keys, missing/duplicate `## en` / `## zh` sections, text before the first `##`, unknown `{{...}}` variables (`sources`/`low_confidence` restricted to `30-world-info.md`), `max_tokens` budget overruns, fact values or claim-like IDs inside prompt files, or missing `[S…]` reminder in `50-post-history.md`.
