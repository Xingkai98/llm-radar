# 研究笔记 · 2026-12-07 窗口

采集截止：2026-12-08 03:20 Asia/Shanghai（2026-12-07 19:20 UTC）
窗口：2026-12-07 00:00–23:59 Asia/Shanghai；必要处回看 12-01
方法：官方 blog/模型卡、Hugging Face API/镜像、arXiv、Artificial Analysis、中文/英文日报、Reddit、本地实测。

## 0. 一句话结论

12-07 没有 frontier LLM 首发，也没有大型开放权重首发；当天新闻流是 12-01～12-04 的回声。唯一“新”是 Precious3GPT 的企业发布稿（权重 2024 年已公开），以及 0GM-2.0 的中文二次报道（12-03 首发）。

## 1. 发布审计

| 对象 | 真正首发 | 12-07 发生了什么 | 证据 |
|---|---|---|---|
| Precious3GPT | 权重 2024-06；论文 2026-12-02 | 英矽智能发布“开源基础模型”新闻稿，中文财经媒体转载 | HF `createdAt 2024-06-05`；Aging 论文 12-02 |
| 0GM-2.0 | 2026-12-03 | 中文媒体转载 SiliconANGLE 独家“120 倍记忆” | SiliconANGLE 12-03 |
| Sico-GUI | 2026-12-04 | Gigazine/CNET Japan 集中报道 | HF 四尺寸 12-04；技术报告 11-30 |
| FLUNG 8B | 2026-12-04 | 社区继续解读 128-token 并行去噪 | HF `createdAt 12-04`；arXiv 2612.06003 12-03 |
| DR Tulu 2 | 2026-12-01 | 社区继续讨论 4B agent 性价比 | HF repo 11-30；Ai2 blog 12-01 |
| Ergo/Qwen4/M4/Nemotron 4 | 12-01～12-04 | “美国大厂加码开放权重”合集 | re:Invent / Qwen blog / MiniMax blog / GTC |
| InfiX-V1 | 2026-12-01 | 12-07 起开放 API 申请 | 团队开源公告 12-01 |
| Claude Sonnet/Opus 5.6 | 未发布 | 2M context、Claude Code 路由配置、12-02 灰度传闻 | 官方无页面；单条 X 爆料 |
| Gemini 4 Krypton | 未发布 | API 错误信息出现 `max` thinking tier | Google Cloud 插件代码/单测；官方无确认 |
| GPT-6.3 Astra / Grok 4.8 | 未发布 | beta/灰度/12-09 传闻 | 官方无模型卡 |

## 2. 0GM-2.0 / CMSA

- 35B MoE（~3B active），基于 Qwen3.6-35B-A3B；262K 工作上下文，120M 可检索记忆，65K 输出。
- CMSA = Conversational Memory Sparse Attention，基于 EverMind MSA（arXiv 2603.23516）。
- MSA：文档切 chunk → 压缩 K̄/V̄（mean pooling）→ Router K Projector 生成 Kᴿ → query 与 Kᴿ 余弦 top-k → 只对选中文档 KV 做 sparse attention；document-wise RoPE 支持 64K 训练→100M 推理；Memory Parallel（routing key GPU、内容 KV host DRAM）；Memory Interleaving 多跳。
- MSA-4B：Qwen3-4B-Instruct-2507，36 层中 18 层 MSA，159B token 继续预训练；1M NIAH 94.84%；2×A800 跑 100M。
- 0GM 厂商测试：10 个长记忆 benchmark；vs Opus 5.5/Fable 5.2/GPT-6 Astra 胜 7/10；vs Sonnet 5.5/GPT-6.1 Terra 胜 9/10；vs Haiku 5.5/DeepSeek V4.1 Flash/GLM 5.3 Flash/MiMo 2.6 Flash 全胜；MuSiQue 2.69→4.48；TriviaQA 稳定输；无独立复现。
- 价格：$2/M input、$12/M output、$3/M memory write；首周仅 pc.0g.ai；权重“一周后”上 HF（截至 12-07 未确认）。

## 3. FLUNG 8B

- 7.9B / 9.0B including embeddings；约 1T tokens（0.82T pretrain + 200B midtrain + 4.7B SFT + distillation + DPO/GRPO）。
- variational flow matching，categorical 观测模型 + cross-entropy；固定 embedding radius 建立 decodable boundary。
- 128-token block 并行去噪；32–64 步；early stop 连续 4 步 argmax 不变。
- 默认 4.8 tok/fwd；32 步 + ES 6.5；64 步 full 2.0。
- GSM8K 87.9–89.1；MATH 49.7–51.0；HumanEval 70.3–71.7；IFEval 75.6–76.3；MT-Bench 5.64–5.78。
- 对比：OLMo 3 7B MATH 87.3 / MT-Bench 8.14；LLaDA 8B MATH 31.9 / HumanEval 40.9。
- 许可 CC BY-NC 4.0；无 GGUF/MLX/vLLM；18.1GB BF16；单卡 24GB。

## 4. Precious3GPT

- 核心 89.41M（实测）；MPT 36 层 / d_model 360 / 36 heads / ALiBi / max_seq_len 600 / vocab 63,740。
- 文本模态 GenePT/ada-002 4096→360；KG HGT 360→360；三层 MLP；transformer 冻结训练 mapper。
- 1.2M omics 观测，3 物种，569 组织/细胞系，635 健康状态，22k 小分子；5×A6000。
- 论文 Aging 2026;18:1624–1647；805 个未见化学扰动实验，签名相似度约 GPT-4o 的 3 倍；Jaccard ~0.04；CC BY-NC 4.0。
- 本机：load 6.35s，prefill 10.15s（32 tokens），decode 0.14 tok/s，peak RSS 891MB；需改 config init_device=cpu + shim 已删除的 Llama rotary 类。

## 5. 其他发布

- DR Tulu 2：4B，Qwen3.5-4B，纯 RL，128K，150 tool calls；10 benchmark 平均 49.3；模拟搜索训练成本 $17.52；Apache 2.0。
- Sico-GUI：0.8B/2B/4B/9B，MIT，AndroidWorld 9B 61.5%（0.8B 29.0 / 2B 41.1 / 4B 54.3）；in-domain；26.4% 假完成；77.0% easy vs 44.2% medium/hard。
- Qwen4-35B-A3B：56.8B stored / 3.8B active；1M ctx；Apache 2.0；Q4 33–36GB；AA 24.7。
- MiniMax M4：2.74T/66B；1M ctx；AA 46.7；权重延后；FP4 1.37TB。
- Amazon Ergo：1.1T/55B；1M ctx；自定义 license；Bedrock $1/$3；权重 HF。
- Step 5：600B/27B；1M ctx；AA 40；闭源 API。
- GLM-5.4：750B Loop Transformer；AA 42；权重未开。
- Gemini 4 Live：TTFA 0.39s；Tau Voice v2 79.6%；70+ 语言。
- Gemini 4 Carbon/Neon：AA 60.1/61.6；闭源。
- GPT-6.2 Sol：AA 57.3；Claude Opus 5.5 59.1；Fable 5.2 64.8。

## 6. 来源

- 0G: https://siliconangle.com/2026/12/03/exclusive-0g-labs-unveils-0gm-2-0-ai-model-with-120-times-the-memory-of-leading-ai-models/ · https://pc.0g.ai/zh-Hant/models/0gm-2.0
- MSA: https://arxiv.org/abs/2603.23516 · https://huggingface.co/EverMind-AI/MSA-4B
- FLUNG: https://huggingface.co/black-forest-labs/flung-8b · https://arxiv.org/abs/2612.06003 · https://bfl.ai/research/flung
- P3GPT: https://huggingface.co/insilicomedicine/precious3-gpt-multi-modal · https://www.aging-us.com/article/206447/text · https://pubmed.ncbi.nlm.nih.gov/43131103/
- Sico-GUI: https://huggingface.co/microsoft/Sico-GUI-9B · https://gigazine.net/gsc_news/en/20261207-microsoft-sico-gui/
- DR Tulu 2: https://allenai.org/blog/dr-tulu2 · https://huggingface.co/allenai/DR-Tulu2-4B · https://arxiv.org/abs/2612.02821
- Qwen4: https://huggingface.co/Qwen/Qwen4-35B-A3B
- Ergo: https://huggingface.co/Amazon-FMR/Ergo
- AA: https://artificialanalysis.ai/models/glm-5-4 · https://artificialanalysis.ai/models/step-5 · https://artificialanalysis.ai/models/gemini-4-neon · https://artificialanalysis.ai/models/minimax-m4
- 社区: https://www.reddit.com/r/StableDiffusion/comments/1ycvrw2/black_forest_labs_released_there_first_llm_flung8b/
- DR Tulu 2 批评: https://cloud.tencent.com.cn/developer/article/2802605
- 传闻: https://en.theblockbeats.news/flash/381440 · https://omniakey.com/blog/claude-sonnet-5-6-release-date
