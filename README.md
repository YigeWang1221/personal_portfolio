# personal_portfolio

Source repository for **Yige Wang's bilingual (English / 简体中文) engineering portfolio**, live at <https://portfolio.wangyige1221.website>. Complements a one-page résumé by showing system planning, architecture trade-offs, validation, and additional engineering projects.

## 4-Layer System Map

| Layer | Scope & Key Paths | Role | Context Doc |
|---|---|---|---|
| **1. Content & Evidence** | `content/` (`catalog.yaml`, `profile.yaml`, `site/`, `pages/`, `projects/`, `ai/`), `internal/` (git-ignored) | Bilingual modules, fact/figure schemas, AI prompts & guard rules backed by `internal/` evidence ledgers | [`content/README.md`](content/README.md) |
| **2. Astro Static Site** | `src/`, `public/`, `astro.config.mjs` | Astro 7 static build (`/` EN, `/zh/` 中文), Zod validation, strict zero-inline CSP, progressive enhancement (`public/js/site.js`) | [`src/CONTEXT.md`](src/CONTEXT.md) |
| **3. AI Assistant & Edge** | `edge/api-proxy.ts`, `shared/ai/`, `backend/`, `src/client/`, `deploy/`, `wrangler.jsonc` | Cloudflare Worker `/api/*` proxy, shared tokenizer/BM25/guard, Node 22 `portfolio-api` backend (`PUBLIC_CHAT_ENABLED=true`) | `Design&Dev-plan/SystemDesigns/ai_assistant_spec.md` |
| **4. Build & Safety Gates** | `scripts/`, `tests/`, `.github/workflows/ci.yml` | 5-step build & artifact pipeline, Mermaid SVG rendering, `dist/` & `generated/ai/` safety scans, `node --test` suites | [`scripts/CONTEXT.md`](scripts/CONTEXT.md) |

## Quick Navigation

- **Agent contract & reading router:** [`AGENTS.md`](AGENTS.md) (imported by [`CLAUDE.md`](CLAUDE.md))
- **Layer contexts:** [`content/README.md`](content/README.md) · [`src/CONTEXT.md`](src/CONTEXT.md) · [`scripts/CONTEXT.md`](scripts/CONTEXT.md)
- **Design specs & plans (`Design&Dev-plan/`):**
  - [`project_authoring_spec.md`](Design&Dev-plan/SystemDesigns/project_authoring_spec.md) — module authoring, facts, figures, and homepage tracks
  - [`bilingual_style_and_glossary.md`](Design&Dev-plan/SystemDesigns/bilingual_style_and_glossary.md) — EN / 简体中文 tone, formatting, and terminology
  - [`ai_assistant_spec.md`](Design&Dev-plan/SystemDesigns/ai_assistant_spec.md) — AI assistant architecture, retrieval, and deployment contract
  - [`adr_archive.md`](Design&Dev-plan/Dev-plans/adr_archive.md) — historical Architecture Decision Records (`Design&Dev-plan/Dev-plans/` holds plan archives)

## Commands

Requires **Node.js >= 22.12.0**. Install dependencies with `npm ci`.

```bash
npm run dev           # Local Astro dev server (http://localhost:4321)
npm run build         # astro build → postbuild → build-ai → check-dist → check-ai-artifacts
npm test              # node --test suites (tests/ai, tests/edge, backend/tests; mock providers only)
npm run preview       # Serve the built dist/ locally
npm run diagrams      # Render content/**/assets/*.mmd to SVG via local Chrome (-- --force for all)
npm run check:dist    # Re-run dist/ safety, CSP, link, and _redirects gate
npm run check:ai      # Re-run generated/ai/ safety, hash, and parity gate
npm run chat:preview -- --q "Which projects show backend work?"
npm run chat:preview -- --q "Which projects show backend work?" --provider mock
npm run api:dev       # Start backend/ with mock providers on http://localhost:3000
npm run deploy        # PUBLIC_CHAT_ENABLED=true npm run build && wrangler deploy (owner-only)
npm run deploy:no-chat # Build without chat widget and wrangler deploy (owner-only)
```

## Environment, Deploy & `internal/`

- **Environment variables:** Build switches (`SITE_URL`, `SITE_INDEXING`, `PUBLIC_CHAT_ENABLED`) and Worker secrets (`ORIGIN_URL`, `ORIGIN_KEY`, optional Access credentials) are documented in [`.env.example`](.env.example). Backend plans (`API_URL_PLAN_x`, `MODEL_PLAN_x`, `KEY_PLAN_x`) belong in git-ignored `backend/.env` (template: [`backend/.env.example`](backend/.env.example)).
- **Hosting & CI:** Cloudflare Workers static assets ([`wrangler.jsonc`](wrangler.jsonc), [`public/_headers`](public/_headers), [`public/_redirects`](public/_redirects)) with [`edge/api-proxy.ts`](edge/api-proxy.ts) handling `/api` and `/api/*`. `.github/workflows/ci.yml` runs `npm ci`, `npm run build`, and `npm test` without deploying.
- **Releases:** A push to `main` triggers Cloudflare Workers Builds production deployment (owner-only). For `content/` or `content/ai/` updates, rebuild and restart `portfolio-api` on the Mac mini stack **before** pushing to `main` so the baked knowledge snapshot matches the site.
- **Internal evidence (`internal/`):** Intentionally git-ignored; holds the source registry, project inventories, claim ledgers, résumé cross-checks, and current state. A fresh clone of this repository does not contain `internal/`.
