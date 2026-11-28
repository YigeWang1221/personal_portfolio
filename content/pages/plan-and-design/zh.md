## 围绕组件职责设计系统 {#approach}

各个系统从产品流程出发划分组件职责。下面的决策记录说明这种方法如何用于移动采集、GPU 训练、适配器推理、云发布与量化风控。

## 自托管移动应用后端 {#kk-self-hosting}

KK Knock 的 FastAPI 与 PostgreSQL 后端通过 Docker Compose 运行在自托管 Mac mini 上，经 Cloudflare Tunnel 提供公网访问。Nginx 托管管理端并转发 API 请求，PostgreSQL 使用外部数据卷。这种方案用自有硬件承载应用后端，同时保留 Terraform 与 Packer 的 AWS 部署路径。

## 复用已完成的采集响应 {#kk-idempotency}

每次采集在录音开始时分配唯一采集 ID，并在本地存储与后端请求中沿用。手机持久化音频、文本和任务进度，后端响应缓存按账号与采集 ID 保存已完成的结果，保留 {{fact:kk-knock.idempotency_window}}，供后续重试请求读取。

## 使用运行时内核的 CPU 语音识别 {#kk-cpu-asr}

在测试设备上比较执行路径后，Android 应用选用 whisper.cpp CPU 转写。对于短合成音频，运行时 ARM64 内核选择将 Small 模型耗时从 {{fact:kk-knock.asr_before}} 降至 {{fact:kk-knock.asr_after}}。该路径通过 NDK 集成，并加入原生取消操作。

## 用队列驱动训练容量 {#lora-scale-from-zero}

写作风格训练以独立任务到达，因此由 SQS 积压驱动空闲时保持零实例的 Auto Scaling 组。worker 在训练期间保护实例，结束后解除保护，由伸缩组处理缩容，将产品任务创建与 GPU 容量管理解耦。

## 在内存中保留正在使用的适配器 {#lora-adapter-cache}

对话请求复用写作风格适配器，而 GPU 显存容量固定。服务层通过 LRU 缓存保护正在使用的适配器，并让同一适配器的并发请求共用下载。管理服务在加载前检查产物哈希，无法接收新加载时返回资源响应。

## 跨 AWS 账号发布机器镜像 {#cloud-immutable}

Spring Boot 应用以版本化 Packer 镜像作为发布单元。GitHub Actions 在 dev 账号构建镜像，共享给 demo 账号，再通过新的启动模板版本触发实例刷新。之前的镜像保留用于回滚。成功运行中，从构建到实例刷新结束的耗时中位数为 {{fact:cloud-native.deploy_median}}。

## 扩展实验保持 token 总量一致 {#hpc-token-budget}

扩展实验在不同 GPU 配置中保持训练 token 预算一致，并在增加 GPU 数量时相应减少迭代次数。结合吞吐与验证集困惑度，可以观察执行速度、有效 batch 和优化更新之间的关系。单卡基线与四卡 FSDP 日志分别记录了 {{fact:distributed-llm.ppl_1gpu}} 和 {{fact:distributed-llm.ppl_4gpu}}。

## 时点宏观隔离与独立 Safety Gateway {#fx-pit-and-gateway}

在外汇量化交易管线中，事后平滑宏观序列与交易当日可见版本在重叠交易日中的分歧率达到 {{fact:fx-quant-trading.ads_disagree}}，因此日频输入统一锁定在纽约时间 17:00 并按交易日加载历史实时宏观版本，同时将下游风控拆分为独立的 Safety Gateway。仓位计算与网关限流均通过历史日期截断校验，最大输出差异为 {{fact:fx-quant-trading.causality_diff}}。
