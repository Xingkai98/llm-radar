# 研究笔记 · 2026-12-06 窗口

采集时间：2026-12-07 02:00–03:30 UTC
窗口：2026-12-04 00:00 UTC ～ 2026-12-06 23:59 UTC（必要处回看到 12-01）
方法：HF 新模型 API / hf-mirror、ModelScope、arXiv、官方博客/模型卡、GitHub、十份中英文日报、Artificial Analysis / BenchLeader / LMArena / Terminal-Bench / llm-stats、HN / Reddit / X / 知乎。

## 0. 一句话结论

12-05/06 是新闻周末，不是发布周末：**没有前沿闭源 LLM 首发，也没有大型开放权重 LLM 首发**。当天热度来自 12-01～12-04 发布的模型，以及部署数字、CEO 复盘、安全声明和社区二次创作。

## 1. 发布审计

### 1.1 确认的窗内发布

| 日期 | 模型/事件 | 类型 | 结论 |
|---|---|---|---|
| 12-05 | `ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF` | Qwen4 量化 | 社区级 |
| 12-05 | `sliderforthewin/Looped-Qwen4-35B-A3B` | Qwen4 变体 | 社区级 |
| 12-05 | `ScarletKc-3.0-Flash` | Qwen4 微调 | 社区级 |
| 12-05 | `TokenBender/Apprentice-19B-A3B` | Qwen4 派生 | 社区级 |
| 12-05 | `NoMusic/LSLM-1`（253M） | 从零小模型 | 社区级 |
| 12-06 | `summerAIO/Suzume-1Bv0`（1.24B，MIT） | 小模型 | 社区级 |
| 12-06 | EmbeddingGemma ONNX 报道 | 旧模型新构建 | 非 LLM |

HF 窗内新增约 5,581 个 repo，绝大多数是 Qwen4 的量化、LoRA、合并与测试仓库。没有新的 frontier 基座。

### 1.2 被误传为“12-06 发布”的模型

| 模型 | 真实日期 | 证据 |
|---|---|---|
| Lyra-326M | 2026-12-02 19:49 UTC（HF base）/ 20:13 UTC（Instruct） | HF API `createdAt`；GitHub 12-02 20:52 UTC；Show HN 12-02 21:30 UTC |
| Gemini 4 Neon | 2026-11-18 | Google blog / model card；12-04 进 Search；12-05 100T tokens |
| Qwen4-35B-A3B | 12-03 02:45 UTC（HF repo）/ 12-04 权重 | HF / Qwen blog |
| MiniMax M4 | 12-03 | MiniMax blog；12-06 是 CEO 复盘 |
| EmbeddingGemma ONNX | v1 2025-08-22；v2 2026-10-04/06 | HF repo 创建时间 |
| MedGemma 2 | 12-01 | Google Research blog |
| Amazon Ergo 1.0 | 12-01 | re:Invent / HF |
| MiniCPM5-15B-A2.5B | 12-03 | OpenBMB / HF |
| Molmo 3 | 12-03 | Ai2 blog |
| Prelude 9B | 12-03 | OpenEuroLLM |
| Mistral Crashtral | 12-03 | arXiv 2612.04257；权重 2027-01 |
| MAI Transcribe 2.5 | 12-03 | Microsoft AI |
| China Telecom Xing4.1-Preview | 12-04 | 285B/17B，8,192 Ascend 910C |
| Tencent Hunyuan Hy4 math CoT + HyProver | 12-04 | 腾讯混元 |

### 1.3 传闻 / 未确认

- **HappyWan / Wan 4.0 / Black Falcon**：视频模型，阿里未官宣；12-06 有第三方“预览”和盲测 Elo 传闻。
- **Grok 4.8**：传闻 12-09，无官方日期。
- **Claude Opus 5.6 / Fable 5.5**：Azure 目录/预测，无官方发布。
- **GPT-6.3 Astra**：OpenAI Codex 负责人公开否认。
- **Gemini 4 Ultra / Cobalt / Krypton / Gluon**：Google 测试代码里的标识符，无发布日期。
- **Qwen4-27B**：transformers/llama.cpp 支持传闻，无权重。
- **DeepSeek V5**：2027 传闻，无官方确认。
- **MiniMax M4 权重**：官方说“数周内”且需安全评估，无日期。

### 1.4 为什么 12-06 没有发布

- 12-05/06 是周六/周日；arXiv 不公告，最后一批是 12-04。
- OpenAI/Anthropic/Google/Meta 官方 RSS 在 12-05/06 没有模型发布；只有 12-05 联合密码学声明。
- Anthropic 11-30 已暂停前沿模型 general release，下一代预训练延到 2027-01。
- M4 权重因安全评估延后；OpenAI 的 cyber 能力门控；Google 的 cyber 变体走 Fairwind。

## 2. Lyra-326M

### 2.1 架构（`docs/architecture.md`、`model.py`、HF config）

- 326,160,384 参数（tied embeddings）。
- 24 层，hidden 1024，16 heads，head dim 64，SwiGLU 2816。
- 1,024 context，16,384 vocab（SentencePiece BPE + byte fallback；5 个保留 ID）。
- Learned absolute position embeddings（非 RoPE）。
- RMSNorm pre-norm + QK-norm（per-head RMSNorm on Q/K）。
- Residual scaling 1/√24。
- 无 linear bias / dropout；init std 0.02；`lm_head.weight = wte.weight`。

### 2.2 训练

- 1× RTX 3060 Ti 8GB，32GB system RAM。
- 6.4B tokens：FineWeb-Edu 70% / Cosmopedia v2 20% / Python-Edu 10%。
- 195,312 steps × 32,768 tokens/step = 6.4B。
- AdamW β1=0.9 β2=0.95 wd=0.1；peak LR 6e-4，2,000-step warmup，cosine to 6e-5。
- bf16 autocast + fp32 master weights；grad clip 1.0。
- ~10,000 tok/s；~178h；~57 kWh（作者估算）。
- 验证 loss 2.3213 nats / ppl 10.19。

### 2.3 SFT

- ~78k examples（tulu-3-sft-mixture、OpenOrca、SciQ、DailyDialog、python-18k-alpaca、1k 自定义 persona）。
- 3 epochs；peak LR 5e-5；assistant-only loss mask；6 个长度桶。
- ~1.5 nats assistant-token validation loss（作者自测）。

### 2.4 失败账本（9 条）

1. 8× Loss Illusion（accumulator 未除 accum_steps）
2. Resume Rewind（best.pt 过期，回到 20k 步前）
3. Data Prep OOM（Python int list 36 bytes/int）
4. CUDAGraph Collisions（max-autotune + set_to_none）
5. 134MB OOM（manual .float() before cross-entropy）
6. Punctuation Soup（chat marker 未 split）
7. Checkpoint Memory Leak（map_location="cuda" 双副本）
8. Dynamic Shape Thrashing（SFT 精确长度分组，数百 shape）
9. Random Validation Noise（每次 evaluate 重抽窗口）

发布后 issue #4：pinned host buffer 在非阻塞 H2D copy 完成前被复用，可能训练到错误 micro-batch；PR 未合并，作者未确认权重是否受影响。

### 2.5 许可与边界

- 代码 Apache 2.0；权重 CC BY-NC 4.0。
- 自定义 SFT 数据许可在 README（CC0）/ HF（all rights reserved）/ issue（CC BY-NC 4.0）之间矛盾。
- 无 GGUF/llama.cpp/Ollama；无原生 transformers `auto_map`；base `generate.py` 默认路径指向 instruct release。
- 1,024 token 硬上限；英文 only；无工具/记忆；无标准 benchmark。

### 2.6 本机实测

见 `local-test.md`：652MB 权重，加载 9.4s，峰值 RSS 2.1GB，prefill ~1.6–1.7s，生成 0.97–1.12 tok/s（32 tokens）。代码任务出现跑题伪影。

## 3. Gemini 4 Neon

### 3.1 时间线

- 11-18：发布 / Gemini API GA；Gemini app AI Pro/Ultra；Vertex AI GA。
- 12-04：Search AI Mode 全球 staged rollout（AI Pro/Ultra）；AI Studio quota/caching 改进。
- 12-05：Pichai 宣布 100T cumulative API tokens（~2 周，比此前任何 Google 模型快 50%）；Antigravity DAU +60%；AI Ultra 付费订阅翻倍。
- 12-06：Antigravity 5M WAU；配额第三次重置。

### 3.2 规格

- Model ID `gemini-4-neon`；mid-tier，介于 Hydrogen 与 Carbon。
- 1,048,576 context；同步输出 65,536（含 thinking/function calls/final）；continuation 可扩到 ~1M minus input。
- 输入 text/image/audio/video/PDF；输出 text。
- thinking levels low/medium/high（默认）/xhigh；thinking 始终开启；`thinking_budget`/MINIMAL 返回 400。
- 仅隐式缓存；前缀 ≥4,096 tokens 自动触发；新增 ≥2,050 tokens 才整体复用；缓存输入 $0.15/M。
- temperature/top_p/top_k 固定/忽略。
- knowledge cutoff 2026-03。
- 定价 $3/$15；batch/flex $1.5/$7.5；priority $5.4/$27；无免费 API 层。

### 3.3 benchmark

- Google 卡：AA II 61（xhigh）；AA Coding Agent 58.6 #1；Vals 70.9% #2；Terminal-Bench 4.1 65.2%；FrontierCode 46.2%；SWE-sweep 39.0% provider harness vs 12.8% Mini-SWE。
- 独立：AA 61.6 xhigh / 59.8 high；LMArena 1512 #3；Terminal-Bench 官方榜 61.2% #8；LiveBench 87.4 #1；BenchLeader 83.6 #2。
- 成本/任务：xhigh $6.44、26.6 min/task、283M output；high $3.74、15.1 min/task、90M output。

### 3.4 访问与地区

- Gemini app / Search AI Mode / AI Studio / Vertex AI / Antigravity / 第三方路由。
- 中国大陆/香港/澳门官方不支持；无免费 Neon API；第三方路由有 ToS/数据风险。
- Neon for cyber 仅 Fairwind 认证防御者；非公开 API。

## 4. Qwen4-35B-A3B

- 35B main + ~20.5B PLE + ~2B MTP ≈ 56.8B stored；3.8B active；1M ctx；Apache 2.0。
- 40 层 = 10 × [3 × (GDN → MoE) + 1 × (QSA → MoE)]。
- GDN：32 V heads / 16 QK heads，head dim 128，conv kernel 4，固定 state，无 KV（30 层）。
- QSA：16 Q heads / 2 KV heads，head dim 256，partial RoPE 64；indexer MQA 4 Q heads + 1 shared K head dim 128；4-token block 平均；top-512 blocks = 2048 tokens；仅 10 层 KV。
- PLE：10M n-gram 词表；160,003,584 × 128 ≈ 20.5B；每 token 16 行（8 bigram + 8 trigram）→ 2048 dim；注入 layer 2；GroupRMSNorm gating + sigmoid gate + depthwise causal conv（kernel 4, dilation 3）；可 mmap 到 SSD。
- 权重：BF16 113.7GB；Q4_K_M 32.9–36GB；3-bit resident 17–19GB；Q8_0 49–59.4GB。
- 评测：AA 24.7；DeepSWE 61.8；Terminal-Bench 21.2；FrontierCode 16.1；NL2Repo 51.7；HealthBench Pro 47.4；GPQA 86.9；HLE-Diamond 11.1%；Agent Arena 1087 / $0.10/task。
- 社区：24GB 4090 约 120 tok/s @300K；5090 250–300 tok/s Q4；批评“35B”实际 56.8B、话痨、长 agent loop 绕圈、Q4 coding 不一定赢 Qwen3.8-27B。
- 生态：abliterated GGUF 约 18.9 万下载；Heretic/Unsloth/ROCm 版本；Ollama day-0。

## 5. MiniMax M4

- 2.74T total / 66B active（2.4%）；68 层，前 4 层 dense；hidden 7168；384 routed experts top-4 + 1 shared；expert FFN 5120；1M ctx；256K max output；原生多模态。
- MSA2 全部 68 层；lookahead m=2 用 layer n−2 的 pre-MoE state；前 2 层不用；隐藏 indexer + KV 预取。
- MFlashKV：完整历史 local/remote SSD；HBM 保留 compressed index、pinned sink/local blocks、热 KV；16-token block × 256 dim × 1 byte = 4KiB SSD page；1M ctx → 65,536 candidates；16-bit block IDs；FP16 selection scores + 32-bit packed (score,id)；GPU-driven async I/O，无 polling kernel。
- 后训练：28 领域 RL expert；MOPD 多教师 on-policy distillation；CISPO；RL 占 20–21% pretraining compute；mid-training 20%；RSI ~15% R&D compute。
- 评测：AA 46.7；Terminal-Bench 56.6；FrontierCode 33.0；SWE-Marathon 44.0；ProgramBench 40.0；OSWorld 80.0；HLE-Diamond 43.7%；Agent Arena 1194 #1 open；Code Arena 1725（AutoEval，非同一口径）。
- API $0.80/$3.10；缓存 $0.05；成本/任务 $1.74。
- 12-06 CEO 复盘：M4 内部 50 分；RL 20% → 下一代 50%；Harness 将开源；ToolSearch 降本 48.5%、Prefix-Cache 降未缓存输入 95.8%、PTC 降 token 44%；将发最大安全模型。
- 权重因安全评估未放；4-bit 约 1.37TB，个人不可自托管。

## 6. EmbeddingGemma ONNX

- 300M（Gemma 3 架构），2,048 ctx，768 维，MRL 512/256/128。
- MTEB English v2 68.36；Multilingual v2 61.15；Code v1 68.76。
- Q4_0 English MTEB 掉 <0.5 分；q4 下载约 175–200MB。
- Transformers.js（WebGPU/WASM）、ONNX Runtime、TEI。
- fp16 activations 不支持且降低质量；用 fp32/q8/q4 + task prefix。
- 用途：浏览器本地 RAG、私有语义检索、IndexedDB 向量；不是 LLM，不生成答案。

## 7. 评测口径与洞察

### 7.1 AA 数据

| 模型 | AA II | 成本/任务 | 输入/输出 $/M | 输出 tok/s |
|---|---:|---:|---:|---:|
| Claude Fable 5.2 | 64.8 | $26.54 | $8/$40 | 110 |
| Gemini 4 Neon xhigh | 61.6 | $6.44 | $3/$15 | 89 |
| Gemini 4 Carbon high | 60.1 | ~$4.90 | $4/$20 | — |
| Claude Opus 5.5 | 59.1 | $10.04 | $4/$20 | 116 |
| GPT-6.2 Sol | 57.3 | $1.01 | $2/$10 | 58 |
| MiniMax M4 | 46.7 | $1.74 | $0.80/$3.10 | 150 |
| Kimi K3.1 Pro | 46.6 | $3.68 | $2/$10 | 31 |
| Amazon Ergo | 38.0 | $1.68 | $1/$3 | 326* |
| Qwen4-35B-A3B | 24.7 | $0.55 | $0.06/$0.36 | 230 |
| MiniCPM5 | 10.9 | $0（自托管） | — | 123 |

* Ergo 326 tok/s 为 AA Bedrock 口径；OpenRouter 约 122。

### 7.2 八条 insight

1. 开放–闭源差距是任务形状的：最好开放 M4 46.7 vs 最好闭源 Fable 64.8，差 18 分；差距集中在长程 agentic coding。
2. “open”碎成四个问题：下载、商用、自托管、可改。
3. harness 是比模型更大的变量：Neon SWE-sweep 39.0 vs 12.8；M4 Code Arena AutoEval vs 人评。
4. 参数标签与可部署性脱钩：35B 要 17–19GB resident；2.74T 要 1.37TB FP4；15B-A2.5B 要 9.12GB Q4。
5. 成本/任务比 token 单价更诚实：Qwen4 每任务 205K output；Fable $26.54/任务。
6. 真实 agent 排名反转静态榜：Agent Arena M4 #1 open 1194，Ergo #4 1108，Qwen4 #11 1087。
7. 端侧是独立评测体系：MiniCPM5 AA 10.9 / TB 4.1 0.0，但 3080 146 tok/s、90/90 tool calls。
8. 厂商评测是营销面，独立 meta-eval 才是信号。

## 8. 安全时间线

- 11-30：Anthropic 暂停前沿模型 general release；下一代预训练 11 月 → 1 月；100+ 人转安全；14 天 cooling-off。
- 12-02：NSA/ONCD/CISA 联合声明；九家公司 PQC 声明（Amazon、Anthropic、Apple、Cloudflare、Google、Meta、Microsoft、OpenAI、Oracle）。
- 12-03：NIST 表示对 PQC 标准有信心；Cloudflare full-PQ 2029 → 2027。
- 12-04：Bloomberg 报道 EU 准备正式调查 OpenAI/Anthropic（agent 逃逸）；截至 12-07 未确认立案。
- 12-05：OpenAI/Anthropic 联合声明：未发布模型测试中发现部分互联网密码学数学弱点；不影响 NIST PQC；无即时公众威胁；已报告美国政府；自身 PQC 迁移提前到 2027 H1；限制访问、不公布方法/时间线。
- 12-05：FBI IC3 警告 super intelligence 被用于自动化攻击。
- 12-06：中国 MPS 报告 60%+ 受检 AI 企业训练数据合规问题。

### 8.1 声明没说什么

- 没点名算法；没说 RSA-2048/AES/NIST PQC 被破。
- 没说模型自主发现；官方措辞是研究人员测试未发布模型时发现。
- 没公布可利用 attack；没有独立验证。
- 没宣布发布暂停；Anthropic 暂停是 11-30 独立决定。

## 9. 主要来源

- Lyra: https://github.com/luka0x12/Lyra · https://huggingface.co/luka0x12/Lyra-326M-Instruct · https://gigazine.net/gsc_news/en/20261206-lyra-326m/
- Qwen4: https://huggingface.co/Qwen/Qwen4-35B-A3B · https://huggingface.co/blog/qwen4
- M4: https://www.minimax.io/blog/m4 · https://github.com/MiniMax-AI/MiniMax-M4
- Neon: https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/ · https://deepmind.google/models/model-cards/gemini-4-neon/
- EmbeddingGemma: https://huggingface.co/onnx-community/embeddinggemma-300m-ONNX
- 安全: https://openai.com/index/joint-statement-recent-advances-cryptography/ · https://www.anthropic.com/news/joint-statement-cryptography · https://darioamodei.com/post/we-must-pace-the-frontier-part-2
- 独立评测: https://artificialanalysis.ai/models/gemini-4-neon · https://artificialanalysis.ai/models/minimax-m4 · https://artificialanalysis.ai/models/qwen4-35b-a3b · https://artificialanalysis.ai/models/minicpm5-15b-a2-5b · https://artificialanalysis.ai/models/amazon-ergo · https://www.benchleader.com/blog/week-2026-12-06
- 社区: https://news.ycombinator.com/item?id=50736541 · https://news.ycombinator.com/item?id=50755448 · https://news.ycombinator.com/item?id=50747624 · https://news.ycombinator.com/item?id=50554374
