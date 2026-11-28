# Layer 1 Context: `content/`

Bilingual (English / 简体中文) content model and AI assistant prompts/guard rules. Validated at build time by [`src/lib/content/load.ts`](../src/lib/content/load.ts) against [`src/lib/content/schema.ts`](../src/lib/content/schema.ts).

For full authoring workflows and style rules, see:
- [`Design&Dev-plan/SystemDesigns/project_authoring_spec.md`](../Design&Dev-plan/SystemDesigns/project_authoring_spec.md)
- [`Design&Dev-plan/SystemDesigns/bilingual_style_and_glossary.md`](../Design&Dev-plan/SystemDesigns/bilingual_style_and_glossary.md)
- [`Design&Dev-plan/SystemDesigns/ai_assistant_spec.md`](../Design&Dev-plan/SystemDesigns/ai_assistant_spec.md)

## Directory Layout

```text
content/
├── catalog.yaml                tracks (4), capability filters (focus), home slots, and catalog order
├── profile.yaml                résumé data (contact, education, experience, highlights, skills)
├── site/{en,zh}.yaml           UI strings (identical flattened key sets required)
├── pages/
│   ├── background/             en.md, zh.md
│   └── plan-and-design/        meta.yaml (roadmaps, records, thumbnails), en.md, zh.md
├── projects/<slug>/            meta.yaml, en.md, zh.md, ASSETS.md, assets/
└── ai/                         AI assistant assembly order, aliases, guard rules, and prompts
```

## Registry & Profile Rules

- **`catalog.yaml`:** Single source of truth for display ordering (`order`), homepage tracks (`tracks`: `ai-ml`, `cloud`, `sde`, `finance-data`), capability filters (`focus`: `business-modeling`, `backend-cloud`, `planning-delivery`, `ai-research`), and homepage layout slots (`flagship`, `cases`, `exploring`, `more`).
  - **Add/show a project:** create `content/projects/<slug>/` and add `<slug>` to `order`.
  - **Hide a project:** remove `<slug>` from `order`; the loader and AI projection skip it while keeping the folder intact.
- **`profile.yaml`:** Holds contact email, education, experience, résumé highlights (`project` + `fact`), and skill groups (`evidence` must cite published slugs in `order`). Only the owner-confirmed contact email is allowlisted by the output safety gates.

## Project Module Rules (`projects/<slug>/`)

- **`meta.yaml`:** Language-neutral metadata (`slug` must match folder name), `focus`, `tracks`, `role` (one responsibility statement—do not repeat in narratives), `period`, `team`, `stack`, `links`, `highlights`, `lead`, `card`, `related`, `anchor_aliases` (retired IDs -> replacement section ID), `aliases` (reviewed public names for AI project resolution), `facts`, and `figures`.
  - **Facts:** Every fact has `value` (string or `{ en, zh }`), `label`, `condition`, and `claim` (internal ledger ID; validated by schema, never rendered). Only ledger rows marked `Public use: Use` may become facts.
  - **Cards (`card`):** Required on `flagship`, `cases`, and `exploring` projects. Hand-written `intro`, optional `highlight` / `bullets`, up to 3 editor-chosen `tech` tags, optional `anchor`, and either `figure` or `steps` (not both). Card text cannot contain bare measurements.
  - **Figures:** `diagram` (`.svg` + optional `.mmd` source, labeled `CURRENT`/`PROPOSED`/`HISTORICAL`), `image`, `screens` (localized image items), or `chart` (inline SVG bars bound to `facts` or baseline `text` and a ledger `claim`).
- **Narratives (`en.md`, `zh.md`):**
  - Every top-level section must use `## Title {#id}` (no `#` H1 headings and no text before the first `##`). `###`/`####` headings may carry `{#id}`.
  - Section IDs, order, `###` sub-heading IDs, and `{{fact:key}}` references must match identically between `en.md` and `zh.md`.
  - Measurements in prose must use `{{fact:key}}` (global pages use `{{fact:slug.key}}`). Raw HTML and inline Markdown images are rejected; attach visuals via `meta.yaml` `figures`.
  - Internal links are root-relative (`/projects/<slug>/`); the renderer adds `/zh` automatically for Chinese pages.
- **Assets (`ASSETS.md`, `assets/`):** Every staged diagram/sketch carries `CURRENT`, `PROPOSED`, or `HISTORICAL` both in `ASSETS.md` and inside the asset; describe provenance in general terms without local paths. After editing `.mmd` files, run `npm run diagrams` and commit the SVGs. Delete unused assets.

## AI Assistant (`content/ai/`)

The assistant answers only from the validated public projection of `content/`. Nothing in `content/ai/` stores factual claims.

```text
content/ai/
├── prompt-order.yaml           block order, total_budget_tokens (8000), drop_order
├── aliases.yaml                EN ↔ ZH retrieval synonym groups (>= 2 spellings per group)
├── guard.yaml                  pre-model regex refusals (first match wins, strike flag, owner_names)
└── prompts/
    ├── 00-main.md              core rules and boundaries
    ├── 10-character.md         tone and assistant name (front matter `name`)
    ├── 20-owner-persona.md     positioning (never factual claims)
    ├── 30-world-info.md        wrapper for retrieved excerpts ({{sources}}, {{low_confidence}})
    ├── 40-examples.md          example dialogues (fictional project only)
    ├── 50-post-history.md      final reminder before user query (must keep "[S…]")
    ├── 60-canned.yaml          fixed replies (personal, off_topic, insufficient, blocked, low_confidence, greeting)
    ├── 70-starters.yaml        suggested starter questions per locale
    └── local/                  git-ignored overlay, active only with PROMPT_LOCAL_OVERRIDES=1
```

- **Prompt format & variables:** Each `.md` file has YAML front matter (`id`, `role`, `enabled`, `max_tokens`, `locales`; plus `name` in `10-character.md`) followed by `## en` and `## zh` sections fitting within `max_tokens`.
  - Build-time variables: `{{char_name}}`, `{{owner_name}}`, `{{owner_contact}}`, `{{canned.<key>}}`.
  - Runtime variables: `{{locale}}`, `{{page_title}}`, plus `{{sources}}` and `{{low_confidence}}` (allowed only in `30-world-info.md`). Any other `{{...}}` fails the build.
  - Prompt files must not contain fact values or claim-like IDs. Check edits with `npm run chat:preview -- --q "..."`.
- **Guard rules (`guard.yaml`):** Case-insensitive JS regexes evaluated before any model call. Keep patterns narrow so genuine recruiter/technical questions pass; whenever editing a rule, add both a must-refuse and a must-pass case to `tests/ai/guard.test.mjs`.
- **Local overlay (`prompts/local/`):** Replaces the same-named public prompt file whole when `PROMPT_LOCAL_OVERRIDES=1` (marks the build manifest `dirty`). Must remain safe for third-party model APIs.
