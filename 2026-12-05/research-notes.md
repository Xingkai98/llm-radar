# Research notes — LLM radar, 2026-12-05 window

> 工作笔记。最终口径以 `index.html` / `README.md` 为准。所有“厂商自测”与“第三方/社区实测”分开标注。

## 0. 日期核查（重要）

严格落在 **2026-12-05（周六）** 的重磅 LLM 首发几乎没有。12-05 的新闻版面主要是对 12-03～12-04 发布的集中报道、权重落地、评测解禁和社区实测。

| 日期（当地/北京时间） | 事件 | 性质 |
|---|---|---|
| 12-03 | MiniMax M4 发布（API / M Plan / MiniMax Code；技术报告公开；权重“soon”） | 开放权重承诺，未放权重 |
| 12-03 | Decagon Arcus + adherence-bench 发布 | 闭源垂直模型 + 开放 benchmark |
| 12-03 | Mistral Crashtral 预览（1.5B 物理仿真；权重 2027-01） | 开放权重延期 |
| 12-03 | OpenEuroLLM Prelude 9B | 全开放 base model |
| 12-03 | Salesforce SOV-Omni-1-Mini | 开放权重语音 agent |
| 12-03 | Ai2 Molmo 3（4B/8B） | 开放权重 VLM |
| 12-03 | Microsoft MAI Transcribe 2.5 发布 | 闭源语音模型 |
| 12-04 | Qwen4-35B-A3B HF blog 发布（中国 12-05 凌晨/上午） | Apache 2.0 开放权重 |
| 12-04 | Google MedGemma 2 发布/技术博客 | HAI-DEF 门控开放权重 |
| 12-04 | Multiverse Ash（CompactifAI 压缩 π0.5） | 开放权重 VLA |
| 12-04 | Gemini 4 Neon 向全球 AI Pro/Ultra 开放 | 闭源模型可用性扩展 |
| 12-05 | 各日报集中报道；Qwen4 权重下载/微调爆发；Decagon Arcus 评测传播；无前沿闭源 LLM 首发 | 新闻窗口 |

结论：报告标题写“12-05 窗口”，正文明确“严格 12-05 首发 vs 12-05 被集中报道”。

## 1. Qwen4-35B-A3B（核心，开放权重）

- 发布：2026-12-04（HF blog 标注 December 4, 2026；中国媒体 12-05 集中报道）。Apache 2.0。
- 结构：原生多模态 MoE；35B 主参数 + ~20.5B PLE + ~2B MTP ≈ 56–57B stored；~3.8B active/token。
- 40 层 = 10 × [3 × (Gated DeltaNet → MoE) + 1 × (Qwen Sparse Attention → MoE)]。
- hidden 2048；256 routed experts，8 routed + 1 shared，expert intermediate 512；vocab 248,320。
- GDN：32 V heads / 16 QK heads，head dim 128，conv kernel 4，固定状态，无 KV cache（30 层）。
- QSA：16 Q heads / 2 KV heads，head dim 256，RoPE 64（partial rotary 0.25）；indexer MQA 4 Q heads + 1 shared K head，dim 128；4-token block 平均；top-512 blocks = 2048 tokens + 未完成块（最多 +3）；只有 10 层保留 KV cache。
- PLE：10M n-gram 词表；总表 160,003,584 行 × 128 dim ≈ 20.5B；每 token 读 16 行（8 bigram + 8 trigram），拼成 2048 维；注入 layer 2；GroupRMSNorm gating + sigmoid gate + depthwise causal conv（kernel 4, dilation 3）；表可放 CPU RAM/SSD，只 gather 16 行。
- Gated residual：4 条 2048 维残差流；block 前 learned gate 混合成单输入；block 输出按每条流独立 scalar gate 写回；rank-256 低秩 mixer（config `hc_count=4`, `hc_lowrank=256`）。
- MTP：1 层，3 draft tokens；HF 在 Apple M5 Q4 上测 +22%；Frandroid 在 RTX Spark 上 2 draft tokens +16%（57.8→67.3 tok/s），>2 收益崩溃。
- Vision：27 层 ViT，hidden 1152，patch 16，spatial merge 2，temporal patch 2；图像 16×16 patch，2×2 merge；视频 2 fps，成对帧。
- 上下文：原生 1,048,576；Qwen Cloud 983K max input，128K output（non-thinking）/256K thinking。
- KV：10 层 × 2 KV heads × 256 dim × 2(K,V)；BF16 ≈ 20KB/token → 1M ≈ 20GB；FP8 ≈ 10GB；NVFP4 ≈ 5–6GB + indexer；框架口径约 8GiB NVFP4/1M。
- 权重体积：
  - BF16 113.7GB（Unsloth BF16 GGUF 三片 36.11+35.74+40.96）
  - FP8 约 60GB（39.7GB 主模型 + 20.5GB PLE；另有口径 57GB）
  - GGUF Q2_K 27.86GB；Q4_K_M 32.90GB（+mmproj 0.61 + MTP Q4 1.09）；Q6_K 约 51GB（HF blog 口径，仓库不一定可见）；Q8_0 49.0GB（ggml-org）/ 59.4GB（Unsloth 分片口径）
  - Unsloth UD-IQ1_S 21.27GB；UD-IQ2_XXS 23.40GB；UD-IQ3_XXS 28.73GB；UD-Q4_K_M 35.18GB；engram 单独 IQ4_NL 11.52GB
  - Q4_K_M 文件 36GB，但 PLE mmap 到 SSD 后 resident RAM ≈ 21.9GB；3-bit resident ≈ 17–19GB；2-bit ≈ 12–16GB。
- 本机：4 vCPU / 7.4GiB RAM / 无 GPU / 35GiB free disk → 连 3-bit 17–19GB 都放不进 RAM；Q4 文件 36GB 也几乎占满磁盘。结论：不能实用运行。
- 推荐硬件（社区/厂商）：
  - 16GB：2–3-bit，质量下降，长上下文吃紧；
  - 24GB：Q4 约 21–22GB resident，可跑短/中上下文；
  - 32GB Mac：Q4_K_M 舒适；M5 Pro 64GB 实测 110–246 tok/s decode；
  - 48GB：Q6；64GB：Q8；
  - RTX 3090 24GB 4-bit ≈123 tok/s；RTX 5090 ≈512 tok/s（27.7GB peak）；M5 Max 128GB ≈75 tok/s @512 prompt；CPU-only ≈5–10 tok/s。
- 官方 serving：vLLM 单请求 ~330 tok/s，64 并发 ~2,660 tok/s（H200 141GB BF16 + MTP 2）；SGLang ~260 / ~2,180 tok/s。HF blog 给的 vLLM 数字是 ~330/2,660；此前 vLLM blog 另有 B300 514 tok/s 单请求口径（不同硬件/配置）。报告采用 HF blog 的 H200 口径，并标注硬件。
- API：Qwen Cloud $0.06/M input、$0.36/M output、缓存 $0.003/M；OpenRouter $0.04/$0.30；batch 5 折。
- 官方 benchmark（Qwen4 vs Qwen3.8-Flash-Next vs Qwen3.8-27B vs Inkling2 Mini）：
  - DeepSWE v1.1 61.8 / 58.7 / 42.2 / 48.2
  - Terminal Bench 4.1 21.2 / 24.2 / 5.6 / 5.6
  - FrontierCode-AA 2.0 16.1 / 27.1 / 14.9 / 15.1
  - NL2Repo 51.7 / 48.1 / 42.3 / 41.8
  - Work360 42.9 / 43.7 / 37.1 / 30.4
  - APEX Agents v1.1 59.0 / 61.0 / 47.5 / 50.9
  - AA-Briefcase v1.1 Elo 1486 / 1567 / 1391 / 1263
  - AutomationBench-AA 57.9 / 55.9 / 48.2 / 41.8
  - HealthBench Professional 47.4 / 34.8 / 29.8 / 45.7
  - GPQA 86.9 / 91.7 / 89.2 / 86.9
  - Chartography 27.8 / 24.6 / 27.8 / 22.1
  - VideoIndex 52.9 / 51.4 / 51.9 / 44.0
- 第三方：
  - Artificial Analysis Intelligence Index 25（v5.0.2；xhigh）；同价位/同尺寸第一；Mistral Large 4 26；GPT-6 Luna 28；Qwen3.8-Flash-Next 28；Qwen3.8-27B 20；Inkling 2 Mini 20；Ling-3.2-air 23。
  - AA 成本 ~$0.55/task；非常 verbose：175M output tokens，14.3 min/task（中位数 5.3）；AA-Omniscience 18.9%；MLCR-AA 5.6%。
  - Frandroid 独立实测：82.9/100（Qwen3.6 71），接近 Qwen3.8-Flash-Next / Inkling 2 Mini；110K token 文档 60s 读完（1,921 tok/s prefill）；本地最强；闭源 Claude Opus 5.5 / GPT-6.2 Sol/Astra 99.8/100，仍领先约 17 分（99.8 vs 82.9）。
  - HN thread 50755448：~732 pts，165+ comments；正面“同尺寸新 SOTA”“27B 可以退休”；批评 prompt adherence/tool use 不稳、Q4 量化在自测 coding 上不如 3.8-27B、MoE 长 agent loop 会“追自己尾巴”。
  - Simon Willison：M5 MacBook Pro Q4_K_S ~84 tok/s；RTX 5090 + speculative ~224 tok/s。
  - 社区 2 小时内出现非官方微调；同时也出现 uncensored/abliterated 衍生，来源辨识变难。
- 关键 insight：Qwen4 的“35B”是营销口径，实际 stored ~57B；它用 PLE + 混合线性注意力把“激活计算”压到 3.8B，但把“存储”转移到了 SSD/大内存。长上下文真正的瓶颈从 KV 变成 PLE 表 + 权重带宽。
- 另一个 insight：官方 12 项里 Qwen4 与 Qwen3.8-Flash-Next 6:6；赢 repo-scale（DeepSWE/NL2Repo）、健康、图表、视频；输 terminal/agentic/frontier code（21.2 vs 24.2；16.1 vs 27.1）。说明“小激活 + 稀疏注意力”先把长仓库/多模态做起来，但高难度 terminal 交互仍是短板。

## 2. MiniMax M4（核心，API 可用，权重未放）

- 发布：2026-12-03；API / M Plan / MiniMax Code；技术报告 78 页；GitHub README 明确“We will release the weights soon.”；无 LICENSE、无 safetensors、无 HF 页面。AA 暂标 proprietary。预计“几周内”经内部+第三方安全评估后放权重；公开版会削弱网络安全能力，另设 Cyber edition 给合规安全机构。
- 结构：2.74T total / 66B active（2.4%）；68 层，前 4 层 dense；hidden 7168；384 routed experts top-4 + 1 shared；expert FFN 5120；1M context，256K max output；原生多模态。
- MSA2（所有 68 个 attention 层）：
  - Main branch：128 Q heads，1 shared KV head，d=256；key 256 维，value 只用 192 个 non-rotary 维（避免 VO-RoPE 在 BF16/FP8 下的 inverse rotation 舍入误差）。
  - Block sparse：16-token block，k=128 → 2048 tokens；比 MSA 的 128-token block 细 8×。
  - Indexer：16 Q heads + 1 K head，d=128；4-token window 用 learned query softmax pooling 压成 1 个 key（4× compression）；block score = max over heads/windows；first block + local blocks 永远保留。
  - Lookahead：layer n 的 block selection 在 layer n−2 的 pre-MoE state 上算（m=2）；隐藏 indexer 计算 + KV 预取；前 2 层不用 lookahead。
  - 效果：KV/token 比 MSA 小 4×；prefill +4.48×；decode +8×（厂商口径）。
- MFlashKV：完整历史放 local/remote SSD；HBM 只留 compressed index、pinned sink/local blocks、热 KV；16-token block × 256 dim × 1 byte = exactly 4KiB SSD page；1M ctx → 65,536 candidates，16-bit block IDs；FP16 selection scores + 32-bit packed (score, id)；GPU-driven async I/O，submission/completion kernel，无常驻 polling kernel。
- MoE：text token 用 per-expert bias + bounded signed imbalance counter 做 load balancing；vision token 用 block-wise expert-choice，每个 expert 在 visual block 内选 top-c tokens，避免 causal leakage；只有 text token 更新 bias/aux loss。
- 训练：Muon（2D matrix，除 embedding/LM head/ViT）+ AdamW；per-head QK-Norm；10-step Newton-Schulz schedule 把 1e-5 的奇异值拉回 ~1；WSD，peak LR 2e-5，wd 0.1；pre-training context 24K；mid-training 192K → 1M；QAT 从 1M mid-training 开始，routed experts block-scaled FP4，attention/shared expert FP8，indexer Q/K FP4；MTP 1 层 → 5 层 DSpark draft；YaRN 1M。
- 多模态：631M ViT；dynamic resolution 28 的倍数；2×14×14 spatiotemporal patch；2-frame temporal merge；2×2 spatial merge；4× image / 8× video token reduction；3D RoPE 26 dims/axis of 80；segment 内 cross-frame attention。
- 后训练：28 个领域 RL expert 并行；MOPD 多教师 on-policy distillation 合成一个模型；CISPO；RL 占 pre-training compute 21%（blog 说 20%）；mid-training 20%；RSI：早期 M4 参与数据构建/训练监控，占 R&D compute ~15%；Posttrain Bench 38.2。
- 安全：发现多个同行评审现代密码方案的攻击、生产级开源代码的未知高危漏洞、沙箱逃逸链；公开版削弱 cyber 能力。
- Serving：Ascend 950DT 在 100 TPS/user 下 1,589 tok/s/chip；是 Kimi K3.1 在 GB300 上的 3×；950DT 只有 GB300 的 50% HBM capacity/bandwidth、13% FP4 peak compute（blog 说 13%，图里 FP8 0.20×、FP4 0.13×）。
- Benchmark（Table 2，厂商自测；M4 vs Kimi K3.1 Pro / DeepSeek V4.1 Flash / GLM-5.3 / Claude Fable 5.2 / Claude Opus 5.5 / GPT-6.2 Sol / Gemini 4 Neon）：
  - FrontierCode-AA 2.0 33.0 / 25.5 / 28.2 / 21.6 / 48.8 / 46.9 / 44.4 / 44.4
  - Terminal Bench 4.1 56.6 / 68.2 / 32.3 / 40.9 / 61.6 / 59.1 / 60.1 / 65.2
  - SWE-Marathon v1.2 44.0 / 39.2 / 29.2 / 32.9 / 73.3 / 72.5 / 69.2 / 58.3
  - SWE-SWEEP 3.9 / 2.9 / 1.6 / 1.0 / 12.3 / 3.6 / 11.6 / 12.8
  - Frontier SWE-v2 38.8 / 34.4 / 33.9 / 30.2 / 69.9 / 62.3 / — / 62.4
  - ProgramBench 40.0 / 31.5 / 29.1 / 19.0 / 63.5 / 65.0 / — / —
  - NL2Repo-Pro 44.3 / 40.3 / 37.7 / 30.6 / — / 61.7 / — / —
  - Vibe Code Bench 76.4 / 71.5 / 74.6 / 66.3 / 83.5 / 78.5 / 79.5 / 80.2
  - Code Arena WebDev 1725 / 1682 / 1661 / 1623 / 1819 / 1818 / 1752 / 1759
  - DesignArena HTML 1440 / 1402 / 1361 / 1335 / 1460 / 1445 / 1466 / 1437
  - Terminal Bench Science 42.9 / 38.1 / 12.9 / 8.1 / 74.6 / 58.7 / 68.0 / 70.5
  - FrontierCS 2 46.6 / 32.0 / 26.1 / 34.0 / — / 53.0 / 52.5 / 56.3
  - Posttrain Bench 38.2 / 36.5 / 30.5 / 34.5 / 44.6 / 43.8 / — / 40.6
  - Agent Arena 1194 / 1146 / 1104 / 1098 / 1433 / 1350 / 1217 / 1313
  - Vals Index 61.7 / 60.9 / 59.7 / 58.4 / 70.1 / 68.7 / 65.1 / 69.2
  - OSWorld 80.0 / 79.6 / 69.3 / — / 89.3 / 81.8 / — / —
  - Analog Design 88.7 / 88.0 / 77.3 / 32.7 / 96.0 / 97.3 / 100.0 / 98.7
  - Razavi 94.3 / 84.8 / 77.3 / — / 95.8 / 97.7 / 92.7 / 97.5
  - Finance Agent v2 66.7 / 61.5 / 62.9 / 65.0 / 69.5 / 67.9 / 58.9 / 68.6
  - Frontier Finance 64.1 / 56.8 / 57.4 / — / — / 57.2 / 47.0 / 66.6
  - Banker Tool Bench 75.5 / 74.5 / 74.8 / — / — / 79.0 / 73.3 / 79.0
  - EMB 72.8 / 70.0 / 69.2 / 69.1 / 77.4 / 75.8 / 74.3 / 76.5
  - Tax Agent Bench 44.5 / 24.9 / 44.4 / 43.3 / 32.1 / 44.5 / 24.8 / 54.9
  - YC-Bench Net Worth 2.9M / 2.4M / 1.7M / 1.6M / 3.5M / 2.9M / 1.4M / 3.4M
  - 27/30 open-weight SOTA；overall SOTA 0 项。
- 第三方：
  - AA Intelligence Index 47（41st of 99；tied open-weight leader with Kimi K3.1 Pro）；Terminal-Bench 56.1；FrontierCode 32.9；HLE-Diamond 43.7；Automation 70.6；Briefcase Elo 1629；$1.74/task。
  - LLM Stats：ahead of Kimi/DS/GLM on 24/26 rows；within 3.5 pts of best closed on 6 rows；25–31 pts behind on ProgramBench/SWE-Marathon/Frontier SWE-v2；22 个百分比行里 12 行领先 <3 pts。
  - HN thread 50747624：~250+ pts；热情在价格 + 国产芯片效率；怀疑在 M2/M3 benchmark overfit、2.74T 对 hobbyist 无意义、weights 未放、OpenRouter 数据留存旧闻、M3 随机中文 bug。
  - “Qwen 4 Is Downloadable, MiniMax M4 Is a Promise” 成为当天最锋利的对比。
  - M4.1 已在开发。
- 关键 insight：M4 的“开放权重”是营销时态；真正的创新在系统级 co-design（MSA2 + MFlashKV + 国产芯片），而不是单纯堆参数。它用 2.4% 激活率换推理成本，但长程 coding 仍落后闭源 25–31 分。

## 3. MedGemma 2（开放权重，医疗垂直）

- 发布：2026-12-03/04。基于 Gemma 4；代码 Apache 2.0，权重 HAI-DEF 门控许可（不是 OSI）。
- 26B-A4B：25.2B total / 3.8B active；30 层；128 experts top-8 + 1 shared；~550M vision encoder；128K validated context（架构支持 256K）；~58GB BF16；单卡 80GB+（H100/A100/RTX PRO 6000）。
- E4B：dense；4.5B effective / ~8B incl. PLE；42 层；262K vocab；1.5B vision + 300M audio；128K；~18GB BF16 / 4–5GB mixed 4/8-bit；24GB GPU 或 24GB Mac；4-bit 可上 Pixel 11 Pro / Galaxy S26。
- 输入：26B 文本/图/3D CT/MRI/视频；E4B 再加音频（16kHz，≤30s 预录）。
- 能力：原生 tool calling（FHIR/SQL EHR、Python 临床计算器、文献 grounding + citations）；代码在开发者 sandbox 执行。
- Benchmark（Google 自测）：MedAgentBench 86.3 vs Gemma4 26B 81.3；MedCalc-Bench 72.8 vs 66.2；E4B MedAgentBench 53.3 vs 48.7；E4B MedQA 82.3 vs Gemma4 E4B 74 vs MedGemma 1.5 4B 69.1；AgentEHR F1 30.7 common/26.5 rare；ClinSeek 49.1；internal grounded QA 95.6/94.8。
- 批评：26B 没有公开 MedQA/MedMCQA/MMLU-Med/PubMedQA 等医学知识分数，只有 agentic benchmarks；Google 自测无独立复现；“open”是 open-weight 不是 open-source；HAI-DEF 禁止可能导致 Google 被视为医疗器械制造商的用途；明确不用于临床诊断/治疗；安全评估以英语为主。
- 体验：HF gated（自动批准）；Vertex AI Model Garden（VPC 内评估/微调/部署）；E4B 可用 Google AI Edge Gallery / LiteRT-LM；无公开 Gemini API model id / AI Studio 入口。
- 关键 insight：医疗模型的“开放”是许可开放度的问题；MedGemma 2 的产品化路径是 Vertex + 私有 VPC，而不是消费级 chat。

## 4. Decagon Arcus（闭源垂直模型）

- 发布：2026-12-03；12-05 被集中报道。
- >500B 参数 orchestration model；读 Agent Operating Procedures（AOP），决定 customer agent 的下一步 tool call / reply；chat/email/voice。
- 训练：在模拟企业环境中做 multi-turn RL（从生产失败模式构建），+ on-policy self-distillation；base model 未披露。
- adherence-bench：100 tasks × 5 synthetic businesses = 500 个 task×business cell；每 cell 5 trials；step-level rubric，每个 applicable criterion 都过才算 pass（cell 需 5/5 trials 全过）；Claude Opus 5.5 high effort 当 judge；代码/任务 MIT，leaderboard adherencebench.com。
- 结果：Arcus 75.6%（378/500 cells；trial 级约 1,890/2,500），$0.0107/task，1.55s estimated median；GPT-6.2 Sol 73.6%，$0.0428，2.82s；Claude Opus 5.5 68.8%，$0.1586，4.48s；production 800ms median（不同 serving 配置）。
- 更高绝对分：Gemini 4 Hydrogen ~84–89.6%、Carbon 86.4%、Claude Fable 5.2 82.8%、GPT-6.2 Astra 81.6%，但 4.6–22.7s、11–55× cost。
- 批评：vendor-run benchmark；simulated businesses；Arcus 95% CI 68.8–82.4，与 Opus/Sol 重叠；Opus 5.5 既当 judge 又是被评模型；cost/latency 是估算；adherence ≠ resolution/satisfaction；weights 未放，无 standalone public API price。
- 体验：Decagon platform（demo/contact）；adherence-bench 可自行跑；无公开模型权重。
- 关键 insight：企业 agent 的竞争从“回答质量”转向“流程遵循 + 单位成本 + 延迟”；但流程遵循 benchmark 很容易被 vendor 定义，独立复现是关键。

## 5. 其他窗口内模型

- Mistral Crashtral：1.5B（另有 29M/358M）物理仿真 foundation model；Armadillo 多尺度 transformer；frontal impact only；55,049 simulations / 10 vehicles；1.5B 比 8 个 per-vehicle specialist 好 2.7% displacement / 4.8% plastic strain；OLC error 0.70% vs SMART 0.82%；H200 单帧 20M-node mesh ~9s；权重 2027-01；Stellantis/TCS 评估。不是 LLM，是 vertical world model。
- OpenEuroLLM Prelude 9B：dense 9B base，Qwen3 架构；35 语言；10T tokens；Apache 2.0 全开放（数据/代码/checkpoint/logs）；256K tokenizer；4K→256K context；base only，无 instruction tuning；多语平均 ~0.67，与 Qwen3.5 9B 接近，领先 EuroLLM 1.5 9B / Llama 3.1 8B。
- Salesforce SOV-Omni-1-Mini：31B open voice-to-action model；English only；需要单独 TTS；Apache 2.0。
- Ai2 Molmo 3：4B/8B open VLM；3D depth/normals/distance/cross-view matching/3D boxes；11 new benchmarks；8B Depth-Eval 83.0 vs Gemini 4 Argon 62.0；4B 在 26 行中赢 8B 10 行；4B 16GB GPU，8B 24GB。
- Multiverse Ash：CompactifAI 压缩 π0.5；Ash-Droid 1.51B/3.02GB，Ash-Libero 1.46B/2.92GB；8GB Jetson Orin Nano ~221–230ms/decision；MolmoSpaces 30.8 vs 20.5；RoboLab 41.8 vs 30.6；LIBERO-PRO 58.1 vs 53.7；license 按营收（<$20M 免费）。
- NVIDIA CodonFM 5B：codon-level RNA foundation model；不是 LLM。
- Microsoft MAI Transcribe 2.5：65 语言；1h audio <6s；FLEURS WER 4.5%；$0.10/h；Microsoft Foundry/OpenRouter/Microsoft Labs/Vercel；public preview；不是 LLM。

## 6. 本机实测

- 机器：4 vCPU Xeon Platinum（KVM），7.4GiB RAM，无 GPU，35GiB free disk。
- 尝试：MedGemma 2 E4B UD-Q2_K_XL（3.46GiB）与 ggml-org Q4_K_M（5.65GB）+ llama.cpp CPU（b375-51ca9dd，2026-09 源码 build）。
- Q2 结果：模型可加载（RSS ~3.95GB），但输出退化为连续 `<unused32>` token；prompt 3.0 t/s、generation 0.5 t/s。
- Q4 结果：模型可加载（RSS ~5.0GB），输出同样退化；prompt 1.2 t/s、generation 0.6 t/s。
- 判断：不是量化问题，而是本地 llama.cpp b375（2026-09 源码）对 Gemma 4 E4B 的 shared-KV / per-layer embedding 支持不完整；MedGemma 2 发布于 2026-12，晚于该源码约 2 个月。
- 结论：
  - Qwen4-35B-A3B：不可实用运行（最小 3-bit resident 17–19GB > 7.4GB RAM；Q4 文件 36GB ≈ 磁盘上限）。
  - MiniMax M4：不可运行（2.74T；FP4 ~1.37TB）。
  - MedGemma 2 E4B：Q2/Q4 都能加载，但当前工具链输出退化；更新 llama.cpp 后再试，CPU 也只够冒烟。
  - 本机真正能做：config/tokenizer/GGUF 元数据检查、API 客户端、benchmark 数据整理、HTML 报告生成；小型 0.5–2B 模型可跑。

## 7. 主要来源

（见 index.html 末尾 Sources 表；此处省略重复。）
