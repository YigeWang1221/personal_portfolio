# Project Authoring Specification (`CURRENT`)

**Status:** Active SOP · **Loader:** `src/lib/content/load.ts` · **Schemas:** `src/lib/content/schema.ts` · **Markdown:** `src/lib/content/markdown.ts`

This specification is the definitive Standard Operating Procedure (SOP) for creating or updating a project module under `content/projects/<slug>/`. Every rule listed here is enforced at build time by the Astro content loader, `check-dist.mjs`, and `check-ai-artifacts.mjs`.

---

## 1. Module Directory Layout

```text
content/projects/<slug>/
├── meta.yaml       # Language-neutral metadata, tracks, capabilities, card, facts, figures
├── en.md           # English narrative (## Title {#id} sections)
├── zh.md           # Simplified Chinese narrative (identical section & subheading IDs)
├── ASSETS.md       # Provenance & CURRENT/PROPOSED/HISTORICAL classification for assets
└── assets/         # Mermaid .mmd sources, rendered .svg diagrams, screenshots, plots
```

The folder name `<slug>` must be `kebab-case` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) and must match `meta.yaml`'s `slug` field.

---

## 2. `meta.yaml` Schema Reference

Validated via `projectMeta = z.strictObject(...)` in `src/lib/content/schema.ts`. Unknown keys fail the build.

### 2.1 Core Metadata Fields

| Field | Type / Constraint | Required | Notes & Validation |
|---|---|---|---|
| `slug` | `kebab-case` string | Yes | Must match the directory name under `content/projects/`. |
| `title` | `{ en: string, zh: string }` | Yes | Display name shown in titles, cards, catalog, and assistant. |
| `aliases` | `string[]` (2..100 chars, max 20 items) | No (default `[]`) | Reviewed public names, acronyms, and descriptive cues for AI assistant project resolution. Avoid generic words like `"personal"` or `"cloud"`. |
| `subtitle` | `{ en: string, zh: string }` | Yes | One-line summary of what the project does. |
| `summary` | `{ en: string, zh: string }` | Yes | 2–3 sentences used in HTML meta description, link previews, and fallback summaries. |
| `focus` | `{ primary: FocusId, also: FocusId[] }` | Yes | Capability filter membership (`business-modeling`, `backend-cloud`, `planning-delivery`, `ai-research`). |
| `tracks` | `TrackId[]` (min 1, unique) | Yes | Homepage track tab membership (`ai-ml`, `cloud`, `sde`, `finance-data`). |
| `status` | `STATUS_KEYS` enum | Yes | Valid values: `released`, `self-hosted-pilot`, `in-development`, `implemented-not-deployed`, `course-project`, `course-benchmark`, `undergraduate-capstone`, `research-prototype`, `archived`. **Retained for schema compatibility; not rendered as a public status badge or projected to AI (ADR-028).** |
| `status_note` | `{ en: string, zh: string }` | No | Retained for schema compatibility; not rendered publicly or projected to AI (ADR-028). |
| `team` | `{ size: int >= 1, mixed?: boolean }` | Yes | `mixed: true` denotes coursework done partly solo and partly in pairs. |
| `role` | `{ en: string, zh: string }` | Yes | Single responsibility statement rendered in the project header (what I owned, what was shared). Do not repeat in prose; do not include coding-tool disclosures (ADR-024). |
| `context` | `{ en: string, zh: string }` | Yes | Domain / setting label shown in header metadata. |
| `period` | `{ start: YYYY\|YYYY-MM, end: YYYY\|YYYY-MM\|null, expected?: boolean }` | Yes | `null` end formats as ongoing/present. |
| `stack` | `string[]` (min 1) | Yes | Full technology stack rendered as chips at the bottom of the case study. |
| `links` | `Link[]` (default `[]`) | No | Each `{ kind: 'code'\|'product'\|'demo'\|'video', url: https://..., label: {en, zh} }`. See §2.2 for GitHub link rendering. |
| `highlights` | `string[]` (max 4) | No (default `[]`) | Keys in `meta.yaml` `facts` rendered as key-fact cards below the lead visual. |
| `lead` | `slug` | No | `figure.id` rendered immediately beneath the case-study header. |
| `card` | `Card` object | No | Required for projects listed in `catalog.yaml` `home.flagship`, `home.cases`, or `home.exploring`. See §2.3. |
| `related` | `slug` | No | Slug of one other published project linked at the end of the case study (cannot be self). |
| `anchor_aliases` | `Record<slug, slug>` | No (default `{}`) | Maps retired section IDs to their replacement H2 section ID so old `#anchor` links remain valid. Alias key must **not** exist in current sections/subheadings; target must exist as an H2 section ID. |
| `facts` | `Record<^[a-z0-9_]+$, Fact>` | No (default `{}`) | Language-neutral evidence facts. See §2.4. |
| `figures` | `Figure[]` | No (default `[]`) | Diagrams, images, screen sequences, or inline data charts. See §2.5. |
| `roadmap` | `{ section, title, phases[] }` | No | Retained for schema validation (`section` must exist in narrative); **not rendered publicly or projected to AI (ADR-028).** |
| `deep_dive_from` | `slug` | No | First H2 section ID of the deep-dive layer; inserts the "Deep dive" divider in both the TOC and page body. |

### 2.2 GitHub & External Links (ADR-004, ADR-027)
- Only HTTPS URLs are accepted; private repositories are never linked.
- `kind: 'code'` links automatically render a `"GitHub ↗"` capsule inside the project title (`TitleGitHub.astro` + `src/lib/links.ts`):
  - **1 code link:** capsule links directly to that repository.
  - **Multiple code links under the same GitHub owner:** capsule links to `https://github.com/<owner>`, and the case-study header lists the individual repositories under `"Source on GitHub"`.
- Home cards show at most **1** non-code external link (`product`, `demo`, or `video`), where `demo` is used only for a running interactive deployment.

### 2.3 `card` Specification (Homepage Cards)
- `intro` (`Localized`, required): 1–2 concise sentences stating what the system does and what I built/owned.
- `highlight` (`Localized`, optional) and/or `bullets` (`Localized[]`, 1..5 items, optional): concrete engineering point(s) or responsibilities.
- `status` (`Localized`, optional): schema-compatible optional field (not displayed publicly).
- `tech` (`string[]`, 1..3 items, required): editor-chosen technologies (never auto-sliced from `stack`).
- `cta` (`Localized`, optional) & `anchor` (`slug`, optional): main link label and target section/subheading `#anchor` (validated against `projectAnchors`).
- Visual (required for `home.flagship` and `home.cases`; mutually exclusive):
  - `figure` (`slug`): references a `figure.id` on the project.
  - OR `steps` (`{ label: 'CURRENT'|'PROPOSED'|'HISTORICAL', items: { title: Localized, detail?: Term }[3..5], note?: Localized }`): short schematic flow rendered as HTML.
- **Metric Ban:** All text in `card.intro`, `card.highlight`, `card.bullets`, and `card.status` is checked by `metricViolations()`—bare measurements are forbidden in card copy.

### 2.4 `facts` Specification
Every `fact` key (`^[a-z0-9_]+$`) defines:
- `value`: `string` (when language-neutral, e.g. `"3.8–4.0×"`) or `{ en: string, zh: string }` (when units are words, e.g. `"14 days"` / `"14 天"`).
- `label`: `{ en: string, zh: string }`.
- `condition`: `{ en: string, zh: string }` — hardware, dataset, run count, sample size, or scope qualifier. Always rendered alongside the value.
- `claim`: `^[A-Z0-9]+-\d{2}$` — internal ledger row ID approved as `Public use: Use`. Validated at build time and **never** rendered in HTML or AI artifacts.

### 2.5 `figures` Specification
Every figure requires `id` (`slug`), `section` (must match an H2 section ID in the narrative), and `caption` (`Localized`), plus one of four `kind` variants:
1. `kind: 'diagram'`: `file` (`*.svg` relative to module dir), optional `source` (`*.mmd`, checked for existence), `label` (`CURRENT` | `PROPOSED` | `HISTORICAL`), `alt` (`Localized`).
2. `kind: 'image'`: `file` (`*.png|jpg|jpeg|webp|svg`), optional `label` (`CURRENT` | `PROPOSED` | `HISTORICAL`), `alt` (`Localized`).
3. `kind: 'screens'`: `items` (`min 1`), each with `file` (`Localized` paths to per-locale raster screenshots), `alt` (`Localized`), optional `label` (`Localized`).
4. `kind: 'chart'`: inline SVG horizontal bar chart with `title` (`Localized`), `alt` (`Localized`), and `panels` (1..2). Each panel has `title`, optional `note`, `claim` (`^[A-Z0-9]+-\d{2}$`), `max` (`> 0`), optional `reference` (`{ value > 0, label }`), and `bars` (1..6). Each bar has `x` (`Term`), `value` (`>= 0`), optional `high` (`>= value`, `<= max`), and **either** `fact` (key in `meta.facts`, whose value prints on the chart) **or** `text` (plain baseline text) — never both, never neither.

---

## 3. Narrative Rules (`en.md` and `zh.md`)

Enforced by `src/lib/content/markdown.ts` and `src/lib/content/load.ts`:

1. **Section Structure & Parity:**
   - **No H1 (`#`)** headings (rendered by the page template) and **no preamble text** before the first `##` heading.
   - Every top-level section must use `## Title {#id}` where `{#id}` is `kebab-case` (`^[a-z0-9-]+$`) and unique within the file.
   - `en.md` and `zh.md` must have the **exact same section IDs in the exact same order**.
2. **Subheading ID Parity:**
   - `###` and `####` headings may declare `{#sub-id}`. Every section's `subIds` sequence must match identically between `en.md` and `zh.md`.
3. **Fact References & Zero-Bare-Measurement Rule:**
   - Numbers that look like measurements must live in `meta.yaml` `facts` and be cited as `{{fact:key}}` (or `{{fact:slug.key}}` in `content/pages/*`).
   - Both `en.md` and `zh.md` must reference the **exact same set of fact keys**.
   - After stripping `{{fact:...}}` tokens and inline code spans (`` `...` ``), `metricViolations()` rejects any line matching `METRIC_PATTERNS`:
     - Percentages: `\d(?:[\d,]*\d)?(?:\.\d+)?\s?%`
     - Multipliers: `\d(?:\.\d+)?\s?×`
     - Latency / memory / storage units: `\d(?:[\d,]*\d)?(?:\.\d+)?\s?(?:ms|GB|MB|KB)\b`
     - Seconds: `\d(?:[\d,]*\d)?(?:\.\d+)?\s?s\b`
     - Throughput: `\d(?:[\d,]*\d)?(?:\.\d+)?\s?(?:tokens?|tok)\/s`
     - Currency: `\$\s?\d`
     - Chinese measurement units: `\d(?:\.\d+)?\s?(?:倍|毫秒|秒|万)`
   - Design parameters without those units (e.g., `"3 AZs"`, `"12-second windows"`, `"500 ms"` if written as `"500-millisecond"`—though avoid bare `ms`) are allowed in prose when not matching the patterns above.
4. **No Raw HTML or Inline Images:**
   - Raw HTML tags inside Markdown fail the build.
   - Inline `![]()` image syntax fails the build; attach all visuals via `figures` in `meta.yaml`.
5. **Link Constraints:**
   - Narrative links must be `https://...`, root-relative `/...` (automatically localized with `/zh` on Chinese builds), or `#anchor`.

---

## 4. Diagrams (`npm run diagrams`) & `ASSETS.md`

- **Mermaid Workflow:** Author architecture/flow sources as `content/projects/<slug>/assets/*.mmd` with a leading `%% CURRENT` or `%% PROPOSED` comment. Label diagrams in English (shared by both locales).
- **Rendering:** Run `npm run diagrams` (`scripts/render-diagrams.mjs`) whenever a `.mmd` file or `diagrams/mermaid.config.json` changes. The script uses local Chrome/Chromium via `@mermaid-js/mermaid-cli@12` with transparent background, rounds decimal coordinates to 3 places (preventing false-positive 12-digit scan hits), checks for `<script>`, and writes `.svg` beside `.mmd`. Commit both `.mmd` and `.svg`.
- **SVG Requirements:** Every `.svg` must have a `viewBox` attribute and contain no `<script>` or `on*=` attributes.
- **`ASSETS.md` Manifest:** Document every file in `assets/` with:
  - Asset filename and figure ID
  - Classification label: `CURRENT` (matches implemented/deployed code), `PROPOSED` (designed, not implemented or not deployed), or `HISTORICAL` (early wireframe/sketch, shown only in design-process sections). Screenshots and result plots carry no label.
  - General provenance (e.g., `"derived from system configuration"`, `"owner's design notes"`, `"public showcase data"`). **Never** include local filesystem paths, private repository names, real user data, private hostnames, or classmates' names/faces.
- Delete any asset in `assets/` that is no longer referenced by `meta.yaml`.

---

## 5. Cross-Page & Registry Update Checklist

When adding, promoting, or significantly revising a project, check and update all affected registries:

1. **`content/catalog.yaml`:**
   - Add `<slug>` to `order` in its proper reading position (recent work with strongest technical responsibility first).
   - If featured on Home, update `home.flagship`, `home.cases`, `home.exploring`, or `home.more` (no duplicates; `flagship` and `cases` require `card` + `figure`/`steps`; `exploring` requires `card`).
2. **`content/profile.yaml`:**
   - Add `<slug>` to relevant `skills[].items[].evidence` lists.
   - Optionally reference a verified fact in `profile.highlights` (3–5 items total).
3. **`content/pages/plan-and-design/{meta.yaml,en.md,zh.md}`:**
   - If the project adds a cross-project decision record or architecture thumbnail, add it to `plan-and-design/meta.yaml` (`records` / `thumbnails`) and add matching `## Title {#id}` sections in both `en.md` and `zh.md` (with `{{fact:slug.key}}` if citing project facts).
4. **`content/ai/aliases.yaml` & `meta.yaml` `aliases`:**
   - Add reviewed EN/ZH names, abbreviations, and descriptive cues to `meta.yaml` `aliases` for project identity resolution.
   - Add new bilingual technical synonym groups to `content/ai/aliases.yaml` (`groups`, at least 2 spellings per group) if needed for retrieval.
5. **Internal Evidence Records (git-ignored):**
   - Update `internal/PROJECT_SOURCES.md` and `internal/docs/projects/<slug>.md` with pinned commit SHAs, claim ledger rows (`Public use: Use`), and owner attestations before publishing numbers or claims.
6. **Verify Before Finishing:**
   - Run `npm run diagrams` (if `.mmd` changed)
   - Run `PUBLIC_CHAT_ENABLED=true npm run build` (and verify chat-off parity with `npm run build` if layout/client files changed)
   - Run `npm test`
   - Run `npm run chat:preview -- --q "<project query>"` to verify retrieval and source links.
