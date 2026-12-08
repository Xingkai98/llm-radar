# 研究笔记 · 2026-12-08 窗口

采集截止：2026-12-09 03:30 Asia/Shanghai（2026-12-08 19:30 UTC）
窗口：2026-12-08 00:00–23:59 Asia/Shanghai；必要处回看 12-04～12-07。
方法：官方 blog/模型卡、HF/ModelScope 元数据、arXiv、Artificial Analysis、中文/英文日报、Reddit、社区 hands-on、本机可行性审计。

## 0. 一句话结论

12-08 真正的新开放权重 LLM 只有 Ling-3.2-flash 一份；Sigma/Cascade 是 NeurIPS 2026 的旧发布回声，Gemini 3.8 Flash 是 9 月旧闻，Xing4.1 是 12-04 的开放权重。闭源侧没有新 LLM 旗舰，只有 HappyWan 视频 API 和 Copilot Fusion 路由产品；同日 MiniMax/DeepSeek 讨论收口，OpenAI/Anthropic 谈“速度计”。主题不是“更多模型”，而是“开放的定义在分叉”。

## 1. 发布审计

| 对象 | 真正首发 | 12-08 发生了什么 | 证据 |
|---|---|---|---|
| Ling-3.2-flash | HF repo 12-07 02:55 UTC；官方公告 12-08 00:55 CST；API 11-05 | 官方开放权重：560B/25B，MIT，575GB FP8，1M ctx，原生多模态 | HF 模型卡/config；Ant Ling 价格页；OpenRouter |
| Nemotron-Labs-Sigma | 2026-11-20 | NeurIPS 2026 展示；14 checkpoints 被重新讨论 | MarkTechPost 11-20；NVIDIA blog 12-07；arXiv 2610.02665 |
| Nemotron-Cascade | 论文 2025-12-15；模型 2025-12 | NeurIPS 2026 最佳论文；14B/8B + 训练数据被重新推荐 | arXiv 2512.13607；HF collection；NVIDIA blog 12-07 |
| Xing4.1-Preview | 2026-12-04 | 中文日报/分析师笔记集中报道 285B/17B、Apache 2.0、1M ctx | 天翼 AI 平台；HF/ModelScope；12-08 媒体 |
| 腾讯 Hy4 / HyProver | Hy4 11-20；HyProver 12-04 | 12-08 日报再次汇总“Hy4 解 52 题、HyProver 再解 12/13 题” | 腾讯混元公告；GitHub Hyra-results；IT之家 |
| Gemini 3.8 Flash | 2026-09-02 | 聚合站以“12-08 发布”重发；benchmark 与 9 月官方稿基本一致 | Google blog 9-02；AI Studio 文档 |
| Vidu S3 | 2026-12-07 | 实时数字人/视频编辑四档权重开源；12-08 中文日报扩散 | HF GensPI/Vidu-S3；arXiv 2612.05429 |
| Cohere Transcribe 2 | 2026-12-07 | 2B ASR 开放权重、Apache 2.0；12-08 英文日报集中报道 | HF CohereLabs；Cohere blog |
| HappyWan | 2026-12-08 | 45 秒单次直出视频 API；闭源，按秒计费 | 阿里云 Model Studio；ECNS 12-08；21 世纪经济报道 |
| Copilot Fusion | 2026-12-07（美东） | GA 到所有 Copilot 计划；按 turn 路由模型/工作流/推理档 | GitHub blog；AA Coding Agent Index v2.1 |
| MiniMax M4 限制 | M4 API 12-03；限制报道 12-07/08 | 高级密码分析只给受审研究人员；权重延迟/可能不放 | SCMP；MiniMax 安全负责人；AFP/India Today |
| OpenAI/Anthropic 速度计 | 2026-12-08 | 首次公开模型进展指标，但单位/阈值不一致；Google 未披露 | AFP 12-08；MIT Tech Review 引述；IndexBox |

## 2. Ling-3.2-flash

- 560B total / 25B active；原生文本/图像/视频；1M ctx via YaRN。
- 76 层 = 4 dense + 63 KDA（Kimi Delta Attention）+ 9 Gated MLA（7:1）；512 routed + 1 shared expert，8 routed active；hidden 4096；64 heads；expert intermediate 1280；dense intermediate 10240；vocab 157,184。
- 27 层 ViT（BF16）+ MLP projector → 4096 维共享空间；LM 主体 block FP8；MTP 权重包含但默认关闭。
- 575GB FP8，54 safetensors shards，MIT；官方 SGLang 镜像；8×141GB H20-3e/H200 或 4×B300/GB300；vLLM/SGLang day-0；DSpark 自推测（block 5，accept >3.5），Hopper ~280 tok/s @30K（厂商）。
- Benchmarks（厂商，除 AA）：AA II v5.0.2 33（Ling-3.1 30；DeepSeek V4.1 Flash 32；Hy4 35）；DeepSWE 72.1%（↑59.7%）；Terminal-Bench-Science 0.1 19.1%（↑4.3%）；GDP.pdf 24.8%（↑12.6%）；OmniDocBench 1.5 92.1；AA-Briefcase Elo 1,534。
- 无技术报告；训练数据/配方未公开。KDA 公式来自 Kimi Linear（arXiv 2510.26692）：S_t = (I − β_t k_t k_t^T) · Diag(α_t) · S_{t−1} + β_t k_t v_t^T；o_t = S_t^T q_t。Gated MLA：y = W_o[σ(W_g x) ⊙ ō]。
- API：官方 ¥2/¥6/¥0.4 cached（支付宝）；OpenRouter $0.30/$0.90/$0.06，free variant 20 req/min、50 次/天（<10 credits）、1000/天（≥10）。
- 社区：llmtest 121–151s 平均延迟 vs DeepSeek V4.1 Flash 11.6s；hypeorcode 6/6 one-shot 但 76 分钟；Reddit 质疑 benchmark cherry-picking、工具调用在 ~20% context 卡住。

## 3. Nemotron-Labs-Sigma

- 3B (~3.8B) / 8B (~8.5B)，14 checkpoints（base/instruct/distilled NFE 2/4/8/16/self-speculative）；NVIDIA Open Model License；权重 11-20，NeurIPS 12-07 展示。
- 连续扩散：16 维 token embedding，32–64 token 块，DDPM/DDIM + self-conditioning，块提交进 KV cache；CFG + score temperature。
- 速度：数学 16 token/forward，代码 4；8B 在 GB200 上 3.46× 自推测加速；distilled NFE 固定。
- 质量：8B NFE-8 GSM8K 88.44、HumanEval 65.18、MBPP 62.60；AIME24 23.33、AIME25 17.00；instruct 10 任务均值 59.14 vs NLD 59.92；ctx 4096/8192；GPU-only bf16、自定义代码、无 GGUF/CPU/量化。
- 社区：base 模型卡无完整 benchmark 表；AIME 弱；块内错误横向传播；dev.to 称“research release, not product”，3B 12GB 卡、8B 24GB 卡。

## 4. Nemotron-Cascade

- 8B/14B，Qwen3-8B/14B-Base；5 阶段顺序 RL：RLHF → IF-RL → Math RL → Code RL → SWE RL；verl + on-policy GRPO，无 KL；SFT ctx 16K→32K；math length curriculum 24K→32K→40K。
- 14B-Thinking：LCB v5 77.5（教师 74.8）、v6 74.6（教师 73.3）、Codeforces 1932；IOI 2025 模拟 343.37（128K thinking + 50 次提交，非官方奖牌）。
- 8B unified：LCB v5 74.3、v6 71.1、AIME24 89.5、IFEval 90.2；/think 与 /no_think。
- RLHF 前置单独把 LCB v6 63.1→72.3；后续领域 RL 很少遗忘前面领域。
- 论文 2025-12-15（v2 2026-03-27），NeurIPS 2026 最佳论文；模型+训练数据在 HF collection。

## 5. 闭源 / 产品

- 无新闭源 LLM 旗舰；当前仍是 GPT-6.2 Sol（AA 57.3）、Gemini 4 Neon（61.6）/Carbon（60.1）、Claude Fable 5.2（64.8）/Opus 5.5（59.1）、GLM-5.4（42）、Step 5（40）、Kimi K3.1 Pro（46.6）、MiniMax M4（46.7）。
- HappyWan：45 秒单次直出，70 refs，480P/720P/1080P，¥0.3/0.6/1.2 每秒；5 并发/500 排队；阿里云 Model Studio、happywan.cn、Qwen AI、LibTV、Flova。
- Copilot Fusion：按 turn 路由模型/工作流（Single/Cascade/Critique）/推理档（Standard/High/Max）；AA Coding Agent Index v2.1 #1，60 分，$4.13/任务，7.7M tokens，30 分钟；95% prompt-cache；只测 Max + CLI。
- MiniMax M4：2.74T/66B；公共 API 裁剪 cryptanalysis；Cyber edition 仅受审机构；权重可能不放。DeepSeek 也在考虑对最强模型收口。
- OpenAI/Anthropic 速度计：首次公开进展指标，但单位/阈值不一致；Google 未披露；背景是 Hugging Face 安全事件后的“减速”压力。

## 6. 本机审计

环境：4 vCPU、7.4GB RAM（available ~3.8GB）、4GB swap、无 GPU、15GB 可用磁盘、llama.cpp b375。

- Ling：575GB FP8 / ~290GB Q4 估算 → 磁盘/内存/GPU 全不够；只能 API 或 8 卡云。
- Sigma：8B BF16 ~17GB，CUDA only、无 CPU/GGUF → 不可。
- Qwen4：Q4 33–36GB → 不可。
- Cascade-8B：Q4 5.0GB / IQ3 3.37GB，llama.cpp/Ollama 支持；7.4GB 理论边缘（Q4 运行 ~6.8GB）。
- 下载测试：HF 镜像拉 Cascade IQ3_XXS 只到 ~69MB（~1.1MB/s），未完成，未得到 tok/s。
- 基线：MedGemma 2 E4B Q2 3.5GB，24-token 冒烟，峰值 RSS 3.47GB，prompt 1.0 t/s、generation 0.2 t/s，4 分钟；纯文本缺图像/模板，输出 unused token。说明本机即使 4B 也只适合冒烟。

## 7. 待核问题

- Ling 的 KDA 具体变体、Gated MLA 压缩维度、训练数据、1M 下的检索质量：官方无技术报告。
- Sigma 的第三方复现、块内错误传播的定量影响、NFE 与质量曲线：暂无独立评测。
- Cascade 的 IOI 模拟与官方赛制差异、14B 在真实 SWE 任务上的泛化：论文自测。
- MiniMax M4 权重最终是否放、Cyber edition 的准入标准：只有安全负责人采访，无正式政策页。
- Gemini 3.8 Flash 的 12-08 聚合稿来源：官方日期 9-02，需持续监控是否另有 12-08 变体。
