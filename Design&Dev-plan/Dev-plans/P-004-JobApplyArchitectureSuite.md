# Plan P-004: JobApply Architecture Suite (`job-apply-agent-details`)

- **Status:** Completed
- **Branch:** `2026NG_CHAT`
- **Scope:** Attach the JobApply project's interactive architecture HTML suite to the `job-apply-agent` case study, following the `fx-quant-trading-details` pattern from P-002.

## Source

- Five self-contained pages from the project's `docs/system-design/html/` suite (default branch): `index`, `backend_layers`, `agent_runtime`, `flows`, `state_and_data`. Read with `git show`; the external project was not modified.
- The suite's sixth page, `issues` (doc/code divergences, known problems, open tasks), is not published (owner decision, 2026-11-29): progress and task lists stay off public pages. Its entry is removed from the suite navigation, and the two in-page references to it are dropped.
- The source suite is Chinese only. English copies were translated for language parity (ADR-005), keeping structure, node ids, code paths and data identical.

## Changes

1. **Staged pages:** `content/projects/job-apply-agent/specs/{en,zh}/<page>.html` (`index` → `overview`). Staging edits, applied identically to both locales:
   - suite navigation built with DOM APIs and pointed at site routes instead of `*.html` files;
   - cross-page links (in markup and in diagram detail strings) rewritten to locale-aware routes;
   - tag-like text removed from shared-script comments (the dist scan reads raw HTML);
   - portfolio top bar (case study, home, page N / 5, next, language switch) and bottom pager, styled with the suite's own color variables so light and dark themes both work.
2. **Route:** `src/pages/[...locale]/job-apply-agent-details/[spec].astro` serves the raw pages and injects the scoped CSP `<meta>` in production builds.
3. **Entry point:** `src/components/JobApplySpecsCallout.astro` (reuses `.fx-specs-*` styles), rendered on the `job-apply-agent` case study.
4. **Gates:** `public/_headers` scoped CSP for `/job-apply-agent-details/*` and `/zh/…`; `public/_redirects` root → `overview/`; `scripts/check-dist.mjs` `SPEC_HTML_RE` widened to both suites.

## Verification

`npm run build` and `npm test`; public-repo safety greps from `AGENTS.md`.
