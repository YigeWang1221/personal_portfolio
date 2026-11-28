# Bilingual Writing Style & Glossary (`CURRENT`)

**Status:** Active editorial & presentation standard (incorporating ADR-012, ADR-013, ADR-018, ADR-020, ADR-024, ADR-028)  
**Scope:** All public content — site pages, project case studies, home cards, figure captions, and the résumé page. Internal engineering documents remain in English.

---

## 1. Core Writing Principles

1. **Evidence first.** Every number must trace to an internal ledger row marked `Public use: Use` and state its measurement condition (hardware, dataset, run count, sample size, or date) alongside the value. Say explicitly when a metric comes from a single run.
2. **Same facts in both languages.** Write English and Simplified Chinese natively; never translate sentence by sentence. Both locales render the exact same facts from `meta.yaml`.
3. **Mechanism over adjectives.** Explain what the system does, how it works, and why a design choice was made rather than praising it.
4. **Honest scope & attribution.** State personal responsibilities and team scope accurately. Never claim sole authorship for teammate-written parts.
5. **Show planning and architecture.** Explain concrete design choices through **problem → choice → reason**, supported by `CURRENT` (and where applicable, separately labeled `PROPOSED`) architecture diagrams.

---

## 2. Public Presentation Rules (ADR-020, ADR-024, ADR-028)

Public pages focus directly on **purpose, functionality, responsibilities, core mechanisms, technology, and documented design choices**.

### 2.1 Required Framing
- **Lead with work and responsibility:** Explain what the project does, what the system owns, and how core mechanisms work using crisp declarative statements (`陈述句`). State personal vs. team scope concisely in `role` (and once where team vs. owned scope must be distinguished on team projects) instead of starting paragraphs repeatedly with `"我……"` or `"I …"`.
- **Named actors & stable perspective:** Keep the actor clear in every paragraph using concrete system/component subjects ("The worker processes…", "The Safety Gateway enforces…") or `"we"` / `"团队"` for shared team results. Use declarative headings and concrete actions/results.
- **Concrete design choices:** Use the decision pattern below rather than listing abstract principles:
  - **Context:** What problem or constraint forced a decision?
  - **Options:** What alternatives were considered?
  - **Decision:** What was chosen?
  - **Trade-off:** What did it cost, and what did it buy?
  - **Evidence:** Where in code, config, or measurement does this show?
  - **Effect:** What runtime behavior does the design produce?
- **Credit borrowed mechanisms:** When adopting an architecture, pattern, or workflow from a specific source or prior system, credit the specific mechanism and its source instead of dropping unattributed lists of names.
- **No educational-origin framing (ADR-020):** Present coursework projects by their domain, responsibilities, team size, and technical work rather than labeling cards or headers as "coursework" vs "personal". (Methodological background remains appropriate where relevant.)
- **Personal projects (ADR-024):** Present personal projects directly through the owner's development, design, integration, testing, and deployment work. Do not include coding-tool disclosures or code-generation percentages.

### 2.2 Strictly Excluded from Public Pages & AI Knowledge
Do **not** include any of the following in public prose, cards, or AI projections:
- Status badges or status-note callouts (e.g., "In development", "Implemented, not deployed")
- Progress boards, phased milestone trackers, or roadmap timelines
- Acceptance logs, test inventories, or accuracy/verification audit commentary
- Internal management language, task codes, or defensive review caveats
- Abstract praise or repeated role statements (the project header states `role` once; narratives do not repeat it)

---

## 3. Three Reading Layers

Every project case study serves three audiences at distinct depths:

| Layer | Target Reader | Content Focus | Target Budget (EN / 中文) |
|---|---|---|---|
| **Scan (30 s)** | Recruiter | Title (+ GitHub capsule), purpose, one role statement, period/context, lead visual, key facts with conditions, core technologies | ≤ 60 words / ≤ 120 字 |
| **Read (3 min)** | Hiring manager | Sections before `deep_dive_from`: situation/problem, 2–3 key design choices (`problem → choice → reason`), core mechanisms, and what has been verified | 300–500 words / 600–900 字 |
| **Deep dive** | Engineer | Sections from `deep_dive_from` onward: detailed internals, trade-offs, failure handling, full stack chips, and links to public repositories | As needed |

---

## 4. Team & Incomplete-Project Attribution (ADR-012, ADR-013)

Team course projects count fully toward demonstrated skills when framed accurately and defensibly in interviews:

| Situation | English Pattern | 中文写法 |
|---|---|---|
| Team context | "Team of 3" / "In a team of 3…" | "3 人团队" / "在 3 人团队中……" |
| Shared team result | "We benchmarked FSDP against DDP…" | "团队对比了 FSDP 与 DDP……" |
| Owner's lead area | "I led the backend: 9 schemas, REST APIs…" | "我主导后端：9 个数据模型与 REST API……" |
| Shared implementation | "I co-implemented the delivery workflow and debugged teammates' features" | "我参与实现配送工作流，并协助队友调试与实现功能" |
| **Forbidden** | "Solely built…", "single-handedly…" for teammate-authored parts | 避免用"独立完成""一手打造"描述队友编写的部分 |

- **Incomplete surviving code (ADR-013):** Owner-attested features from incomplete historical copies may be described as implemented features, **without** linking the incomplete repository as proof of those missing features and **without** inventing unmeasured metrics.

---

## 5. Language-Specific Conventions

### 5.1 English
- Declarative statements and active voice with concise sentences; prefer concrete component/system subjects (`"The gateway enforces…"`), reserving `"I"` for `role` or solo-ownership distinction in team projects and `"we"` for shared team work with team size stated.
- Prefer concrete mechanism verbs: *designed, implemented, measured, replaced, reduced, automated, partitioned, verified*.
- **Numbers:** `value + unit + condition` (via `{{fact:key}}`), e.g., `"p95 latency 120 ms at 50 requests/s (single load test)"`. Keep source precision or round conventionally—never round in the flattering direction. A percentage improvement requires a stated baseline; otherwise describe the mechanism.
- **Dates:** `"Dec 2026"`; ranges as `"Mar–Apr 2026"`.
- **Headings:** Sentence case.

### 5.2 Simplified Chinese (简体中文)
- **Tone:** 专业、克制、准确。以机制和证据说话，不用宣传腔。
- **Avoid translationese:** 避免"进行了……的操作""被……所……"等翻译腔。
- **Keep standard English technical terms:** e.g., `DDP`, `NCCL`, `FastAPI`, `LoRA`, `Terraform`, `CI/CD`. Add a Chinese gloss on first use where helpful, e.g., `幂等（idempotency）`.
- **Spacing & Punctuation:** Insert one space between CJK characters and English words or digits (e.g., `"在 4 块 V100 上使用 PyTorch DDP"`). Use full-width Chinese punctuation in Chinese prose; keep half-width punctuation inside English proper nouns and code/metric spans. Note: in `content/ai/prompts/`, do **not** add spaces between CJK characters and `{{variable}}` placeholders (`与{{owner_name}}确认`).
- **Dates:** `"2026 年 12 月"`; ranges as `"2026 年 3—4 月"`.
- **University Disambiguation:** Always write `"美国东北大学（Northeastern University）"` to avoid confusion with Northeastern University in Shenyang.
- **Evidenced Keywords Only:** Use terms like `高并发`, `高可用`, `微服务`, `分布式` only when backed by concrete evidence.

---

## 6. Diagrams, Media & Privacy Masking

- **Labels in English:** Diagram boxes and arrows use English labels (shared across both locales) with separate bilingual captions in `meta.yaml`.
- **Asset Labels:** Mark architecture diagrams `CURRENT` or `PROPOSED` using consistent styling. Early sketches/wireframes are labeled `HISTORICAL` (ADR-011) and appear only in design-process sections (never as current architecture), ideally paired with a caption showing evolution (e.g., `"Early wireframe → final design"`).
- **Demo Data Only:** Screenshots must use demo or showcase data—never real user data, private hostnames, or credentials.
- **Masking:** Mask any required privacy- or payment-related identifier in text, screenshots, or diagrams as `*****`.

---

## 7. Banned Marketing & Hype Words

| English (Avoid) | 中文（避免） |
|---|---|
| `cutting-edge`, `revolutionary`, `seamless`, `world-class`, `blazing-fast` | `赋能`、`打造`、`闭环`、`抓手`、`颠覆`、`极致` |
| `robust` (allowed **only** when failure cases were tested) | `全链路`（除非确指完整链路） |

---

## 8. Master Glossary (English ↔ 简体中文)

Use these canonical translations consistently across all pages (`Keep EN` indicates the English term remains in Chinese prose, optionally with a Chinese gloss on first use).

### 8.1 Portfolio & Structure Terms

| English | 中文 | Keep EN | Notes |
|---|---|---|---|
| Capability | 能力 | — | Catalog filter (`focus`) |
| Business modeling | 业务建模 | — | Capability ID `business-modeling` |
| Backend & Cloud | 后端与云 | — | Capability ID `backend-cloud` |
| Planning & Delivery | 规划与交付 | — | Capability ID `planning-delivery` |
| AI & Research | AI 与研究 | — | Capability ID `ai-research` |
| Selected projects | 精选项目 | — | Home section |
| More work | 更多项目 | — | Home section |
| My role | 我的角色 | — | Single responsibility statement in case-study header |
| Product introduction page | 产品介绍页 | — | Link kind `product` |
| Source / Demo / Demo video | 源码 / 演示 / 演示视频 | — | `Demo` only for a running interactive deployment |
| Case study | 项目详解 | — | Avoid "案例研究" on project pages |
| Decision record | 决策记录 | — | Pattern: Context → Options → Decision → Trade-off |
| What I owned | 我负责的部分 | — | Required on team projects |
| Current architecture | 当前架构 | — | Diagram label `CURRENT` |
| Proposed architecture | 规划架构 | — | Diagram label `PROPOSED` |
| Early sketch / wireframe | 早期草图 / 线框图 | — | Asset label `HISTORICAL` |
| Team of N | N 人团队 | — | Always stated on team projects (ADR-012) |
| Led | 主导 | — | Owner's lead area |
| Co-implemented | 参与实现 / 共同实现 | — | Shared implementation |
| Design notes | 设计笔记 | — | Design documentation |

*(Note: Legacy status-badge labels in `src/lib/content/schema.ts` remain in `meta.yaml` for schema compatibility only and are no longer displayed publicly per ADR-028.)*

### 8.2 Software & Systems

| English | 中文 | Keep EN | Notes |
|---|---|---|---|
| Idempotency | 幂等 | first use | `幂等（idempotency）` |
| Idempotency key | 幂等键 | — | |
| Outbox pattern | 发件箱模式 | yes | `发件箱模式（Outbox）` |
| At-least-once delivery | 至少一次投递 | — | |
| Offline-first / local-first | 离线优先 / 本地优先 | — | |
| State machine | 状态机 | — | |
| Retry with backoff | 退避重试 | — | |
| Rate limiting / quota | 限流 / 配额 | — | |
| Observability | 可观测性 | — | |
| Structured logging | 结构化日志 | — | |
| Infrastructure as code | 基础设施即代码 | yes | `基础设施即代码（IaC）` |
| Immutable image | 不可变镜像 | — | e.g., Packer AMI |
| Rolling update / instance refresh | 滚动更新 / 实例刷新 | — | |
| Least privilege | 最小权限 | — | Only when evidenced |
| Secrets management | 密钥管理 | — | |
| Multi-AZ | 多可用区 | yes | |
| Auto scaling / scale to zero | 自动扩缩容 / 缩容至零 | — | |
| Reverse proxy | 反向代理 | — | |
| Self-hosted | 自托管 | — | |
| Contract-first API | 契约优先的 API 设计 | — | |
| Domain model | 领域模型 | — | |

### 8.3 Machine Learning & LLM

| English | 中文 | Keep EN | Notes |
|---|---|---|---|
| Data parallelism | 数据并行 | — | |
| DDP / FSDP | DDP / FSDP | yes | |
| Sharding | 分片 | — | |
| Gradient accumulation | 梯度累积 | — | |
| Mixed precision | 混合精度 | — | |
| Throughput | 吞吐量 | — | Write `tokens/s` |
| Scaling efficiency | 扩展效率 | — | |
| Fine-tuning | 微调 | — | |
| LoRA / QLoRA / adapter | LoRA / QLoRA / 适配器 | yes | |
| Multi-tenant | 多租户 | — | |
| Inference serving | 推理服务 | — | |
| On-device speech recognition | 端侧语音识别 | first use | `端侧语音识别（ASR）` |
| Prompt | 提示词 | — | |

### 8.4 Data Science & Finance

| English | 中文 | Keep EN | Notes |
|---|---|---|---|
| Hierarchical Bayesian model | 分层贝叶斯模型 | — | |
| Prior / posterior | 先验 / 后验 | — | |
| MCMC / NUTS | MCMC / NUTS | yes | Gloss: 马尔可夫链蒙特卡罗 |
| Convergence diagnostics | 收敛诊断 | — | Keep `R-hat`, `ESS` in EN |
| Monte Carlo simulation | 蒙特卡罗模拟 | — | |
| Maximum likelihood estimation | 最大似然估计 | yes | `最大似然估计（MLE）` |
| Method of moments | 矩估计 | — | |
| Hypothesis test | 假设检验 | — | |
| Backtest | 回测 | — | |
| Walk-forward validation | 滚动前推验证 | yes | `滚动前推验证（walk-forward）` |
| Information coefficient | 信息系数 | yes | `信息系数（IC）` |
| Transaction cost / turnover | 交易成本 / 换手率 | — | |
| Look-ahead bias / survivorship bias | 前视偏差 / 幸存者偏差 | — | |
| Long/short | 多空 | — | |
| Factor / residual return | 因子 / 残差收益 | — | |

### 8.5 Identity

| English | 中文 |
|---|---|
| Northeastern University | 美国东北大学（Northeastern University） |
| Master of Science in Software Engineering Systems | 软件工程系统硕士 |
| Expected graduation Dec 2026 | 预计 2026 年 12 月毕业 |
| Zhejiang Gongshang University | 浙江工商大学 |
