# Layer 2 Context: `src/` (Astro Site & Content Loader)

Static Astro 7 site (`output: 'static'`, `trailingSlash: 'always'`, `inlineStylesheets: 'never'`, `assetsInlineLimit: 0` in [`astro.config.mjs`](../astro.config.mjs)) serving English at `/` and Simplified Chinese at `/zh/`.

## Routing (`src/pages/` & `src/lib/i18n.ts`)

- **Bilingual `[...locale]` routes (`src/pages/[...locale]/`):**
  - `localePaths()` emits `locale: undefined` (`en`, `<html lang="en">`) and `locale: 'zh'` (`zh`, `<html lang="zh-CN">`). Internal paths stay language-neutral (`/projects/<slug>/`) until rendered via `localePath(locale, path)`.
  - Pages: `index.astro`, `projects/index.astro`, `projects/[slug].astro`, `fx-quant-trading-details/[spec].astro` (standalone 5-chapter FX technical specification portals + ZH funnel map, bundled with `specs/assets/*` and self-hosted `/vendor/katex/`), `job-apply-agent-details/[spec].astro` (standalone 5-page JobApply architecture suite, EN/ZH), `background.astro`, `resume.astro`, `plan-and-design.astro`.
- **Root & build-time endpoints (`src/pages/`):**
  - `404.astro` and `zh/404.astro` (moved to `dist/zh/404.html` by `scripts/postbuild.mjs` so Cloudflare Workers static assets serve the nearest `404.html`).
  - `robots.txt.ts` (disallows indexing unless both `SITE_URL` and `SITE_INDEXING=true` are set in `src/lib/site-config.mjs`).
  - `ai/knowledge.json.ts` (build-time route calling `publicProjection(getContent())`; moved out of `dist/` to `generated/raw/projection.json` by `postbuild.mjs`).

## Content Validation & Loading (`src/lib/content/`)

- **`schema.ts`:** Strict Zod schemas (`z.strictObject`) for `catalogFile`, `profileFile`, `projectMeta`, `planPageMeta`, `fact`, `card`, and discriminated `figure` union (`diagram | image | screens | chart`). Exports `FOCUS_IDS`, `TRACK_IDS`, `STATUS_KEYS`, and `assetLabel`.
- **`markdown.ts`:**
  - `splitSections()` enforces `## Title {#id}` sections (rejects `#` H1 headings, text before the first `##`, and duplicate IDs).
  - `metricViolations()` rejects bare measurements (`%`, `×`, `ms/s/KB/MB/GB`, `tokens/s`, `$` amounts, CJK unit patterns) outside `` `code` `` and `{{fact:...}}`.
  - `renderSection()` substitutes `{{fact:key}}` into `<span class="fact">`, parses GFM via `marked`, collects `###`/`####` `subIds`, prefixes root-relative links via `localePath()`, and rejects raw HTML and inline images.
- **`load.ts`:** Eagerly imports `/content/**/*.{yaml,md,mmd}` and assets via `import.meta.glob`, validates every YAML/Markdown/SVG/raster file, checks EN/ZH section ID, subheading ID, and `{{fact:...}}` parity, validates cross-references (`catalog.yaml`, `profile.yaml`, `plan-and-design`), and caches `getContent()`, `termText()`, and `t()`. Collects all errors and throws a full report on failure.

## AI Public Projection (`src/lib/ai/public-projection.ts`)

- `publicProjection(content)` transforms `Content` into a strictly field-whitelisted `PublicProjection` (`PROJECTION_SCHEMA_VERSION = 1`) for `scripts/build-ai.mjs`.
- Converts rendered section HTML to plain text (`htmlToText`), maps rendered `<span class="fact">` values back to fact keys/conditions, appends figure captions to section text, and projects `meta.aliases`.
- Never outputs internal/non-projected fields: `fact.claim`, chart `panels[].claim`, `tracks`, project `status`, raw `figures`, `roadmap`, `anchor_aliases`, `deep_dive_from`, `related`, `highlights` keys, `profile.updated`, or `contact.attachment_limit_mb`.

## Strict Zero-Inline CSP & Client Enhancement

- **`BaseLayout.astro`** (`src/layouts/BaseLayout.astro`) injects the CSP `<meta>` tag (mirrored in `public/_headers`):
  `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`.
- **No inline JS/CSS:** No `<style>`, `style=""`, `on*=` attributes, or inline `<script>`.
- **`public/js/site.js`:** The sole base script (progressive enhancement; every page works without JS): mobile menu disclosure, `/projects/?focus=` filtering, home track tabs (`[data-project-tracks]`), and query/hash-preserving language links.
- **Optional AI chat client (`src/client/`):** Only included when `PUBLIC_CHAT_ENABLED=true` (`siteConfig.chatEnabled`). `BaseLayout.astro` renders `ChatWidget.astro` (markup starts `hidden`) and links `/css/chat.css` and `/js/chat.js`, copied from `src/client/chat.{css,js}` into `dist/` by `scripts/postbuild.mjs`. Without the flag, no chat assets or markup enter `dist/`.

## Components & Helpers Overview

- **Chrome & global:** `BaseLayout.astro`, `SiteHeader.astro`, `SiteFooter.astro`, `NotFound.astro`, `ContactEmail.astro`, `src/styles/global.css`.
- **Home & catalog:** `FeaturedProject.astro`, `CardFigure.astro`, `CardSteps.astro`, `ProjectCard.astro`, `StatusBadge.astro`, `TitleGitHub.astro` (uses `src/lib/links.ts` `githubHref()`).
- **Case studies & visuals:** `FigureView.astro` (Astro `<Image>` WebP for rasters, external `.svg` URLs for diagrams), `ChartView.astro` (inline SVG bar charts from `meta.yaml` facts/claims), `FactList.astro`, `ProjectLinks.astro`, `StackChips.astro`.
- **Utilities:** `src/lib/i18n.ts`, `src/lib/site-config.mjs`, `src/lib/format.ts` (`formatPeriod`, `teamLabel`), `src/lib/links.ts`.
