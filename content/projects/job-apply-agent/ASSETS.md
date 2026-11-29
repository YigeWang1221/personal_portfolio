# JobApply assets

| File | Label | Content and placement |
|---|---|---|
| `assets/architecture.mmd` → `.svg` | CURRENT | Shared runtime, tools, file storage and SSE; lead architecture figure. Adapted from the project's README and Java runtime. |
| `assets/agent-loop.mmd` → `.svg` | CURRENT | Model/tool feedback and user handoff; Agent loop section. |
| `assets/skills-memory.mmd` → `.svg` | CURRENT | Fact precedence, requested Skill loading and memory writes; Skills and memory section. |
| `assets/dashboard-demo.png` | HISTORICAL | Owner's README workspace prototype with fictional data; interface design section. |
| `assets/applications-demo.png` | HISTORICAL | Owner's README application-table prototype with fictional data; interface design section. |
| `specs/{en,zh}/*.html` | CURRENT | Standalone 5-page interactive architecture suite (`overview`, `backend_layers`, `agent_runtime`, `flows`, `state_and_data`) served at `/job-apply-agent-details/<page>/` and `/zh/job-apply-agent-details/<page>/`; linked from the case study callout. Staged 2026-11-29 from the project's `docs/system-design/html/` suite (ZH original; EN translated), with route-based suite links, a portfolio top bar and page pager added. The source's `issues` page (open tasks, known problems) is deliberately not published. |

The PNGs come from the project's `docs/images/` and depict its interface design with sample data. Both were visually reviewed before staging. Diagrams use implementation module names; captions are localized. Mermaid sources render with the repository's local-Chrome workflow.
