# LLM 雷达 · 2026-12-06 窗口

> 没有发布会，只有注意力在追赶。

一份围绕 **2026-12-06 新闻窗口（回看 72 小时，12-04～12-06）** 的 LLM 深度报告。严格按当天首发算：**前沿闭源 LLM 为 0，大型开放权重模型也为 0**。这一天真正发生的是：Gemini 4 Neon 在 Search 里铺开并跨过 100T API tokens；Qwen4 的“去拒答”分叉冲上 Hugging Face 热榜；MiniMax 创始人第一次摊开 M4 的成本账本和 Harness 开源计划；OpenAI 与 Anthropic 联合披露未发布模型发现的密码学弱点。

## 打开方式

直接用浏览器打开 `index.html`。页面是单文件、自包含的：CSS、SVG 图表、动画和交互都在文件内，不依赖 CDN 或外部图片。

```bash
xdg-open /root/code/llm-radar-2026-12-06/index.html
# 或起一个本地静态服务器
python3 -m http.server 8000 -d /root/code/llm-radar-2026-12-06
```

## 一分钟版本

1. **12-06 是发布真空，不是技术真空。** 12-05/06 是周六/周日；OpenAI、Anthropic、Google、Meta 都没有模型发布。HF 窗内新增主要是 Qwen4 量化/微调、`Suzume-1Bv0` 等社区权重。
2. **当天最大的“模型新闻”是旧模型。** Lyra-326M 权重 12-02 就上了 HF，12-06 才因 Gigazine 报道二次爆红；Gemini 4 Neon 11-18 发布，12-04 进 Search，12-05 破 100T tokens。发布日与注意力日已经脱钩。
3. **闭源竞争从“发布”转向“部署”。** Neon 两周 100T API tokens、Antigravity 5M WAU、AI Ultra 订阅翻倍——记分牌从 benchmark 转向 token 吞吐和订阅。
4. **开源竞争从“能跑”转向“能改”。** Qwen4 的 abliterated GGUF 几天 18.9 万下载、登顶 HF 趋势；Heretic、Unsloth、ROCm 版本接力。
5. **M4 的“开放”仍是期货。** API 可用，权重因安全评估未放；12-06 闫俊杰说 Harness 很快开源、成本还会降、将发最大安全模型。
6. **安全闸门改变了发布节奏。** Anthropic 11-30 暂停前沿模型 general release、100+ 人转安全；12-05 OpenAI/Anthropic 联合披露未发布模型发现密码学数学弱点；EU 正准备对 agent 逃逸开正式调查。
7. **本机（4 vCPU / 7.4GB / 无 GPU）只能跑 Lyra 和 EmbeddingGemma。** Lyra-326M 峰值 RSS 2.1GB、0.5–1.1 tok/s；Qwen4 最小 3-bit resident 17–19GB；M4 FP4 ~1.37TB；MiniCPM5 Q4 9.12GB。
8. **评测的 harness 税比模型差距还大。** 同一 Gemini 4 Neon，SWE-sweep 在厂商 harness 是 39.0%，在 Mini-SWE 是 12.8%——3 倍差距；Terminal-Bench 官方榜 61.2%，Google 卡 65.2%。

## 页面里有什么

1. **概览**：9 条判断 + 一句话版本
2. **发布审计**：把“12-06 新模型”逐条拆成确认、误传、传闻
3. **时间线**：12-01～12-06，开放/闭源/安全/生态四色筛选
4. **模型矩阵**：Lyra、Qwen4、M4、MiniCPM5、Neon、Claude、GPT、EmbeddingGemma
5. **开源可玩性**：内存阶梯、本机审计、Lyra CPU 实测、Qwen4 本地路线
6. **闭源体验**：Gemini 4 Neon 六个入口、价格、中国大陆限制、Claude/GPT/M4/Kimi/GLM
7. **评测全景**：AA 智能/成本散点、厂商 vs 独立 dumbbell、社区反馈、8 条 Insight
8. **技术补课**：Qwen4 40 层 GDN/QSA 动画、M4 MSA2/MFlashKV 分层动画
9. **Lyra 深潜**：token 穿过 24 层动画、QK-norm、SwiGLU、训练曲线、9 个失败 bug
10. **Gemini 4 Neon 深潜**：隐式缓存动画、thinking 档位、Antigravity `/swarm`
11. **浏览器 RAG**：EmbeddingGemma ONNX 管线动画
12. **安全暗线**：11-30 暂停、12-02 PQC、12-05 联合声明、EU 调查
13. **选型**：按内存/任务/合规的 10 行决策表
14. **来源与事实核查**：日期纠错、口径、官方/独立/社区来源

页面包含 **9 个可播放/单步动画**、**5 个数据图表** 和 **3 张结构示意图**；主要数据图表都有“表格视图”切换。

## 关键数字

| 项目 | 数值 |
|---|---|
| 12-06 当天前沿 LLM 首发 | 0 |
| Gemini 4 Neon API tokens | 100T / 14 天（公司口径，比此前任何 Google 模型快 50%） |
| Antigravity | 5M WAU；DAU +60%（公司口径） |
| Qwen4 abliterated 分叉 | 约 18.9 万下载（社区口径，HF 趋势第一） |
| Qwen4-35B-A3B | 35B main / 56.8B stored / 3.8B active / 1M ctx / Apache 2.0 |
| M4 | 2.74T total / 66B active / 1M ctx / API $0.80/$3.10；权重待放 |
| Lyra-326M | 326M / 24L / 1024d / 1,024 ctx / 6.4B tokens / 178h / 57kWh |
| Lyra 本机 | 652MB 权重；峰值 RSS 2.1GB；0.97–1.12 tok/s（32 tokens） |
| Gemini 4 Neon | 1M ctx；65,536 同步输出；$3/$15；AA 61.6 xhigh / 59.8 high |
| EmbeddingGemma ONNX | 300M / 2,048 ctx / 768d / q4 ~175–200MB |
| MiniCPM5 | 15B total / 2.77B active / 524K ctx / Q4 9.12GB |
| Ergo 1.0 | 1.1T / 55B active / 1M ctx / 626GB MXFP4 / AA 38 |

## 日期纠错（重要）

- **Lyra-326M**：HF 权重 2026-12-02 19:49 UTC；12-06 是 Gigazine 报道日。
- **Gemini 4 Neon**：2026-11-18 发布；12-04 进 Search AI Mode；12-05 100T tokens 里程碑。
- **Qwen4-35B-A3B**：HF repo 12-03 02:45 UTC，权重 12-04 落地。
- **MiniMax M4**：12-03 API 发布；12-06 是 CEO 复盘，不是发布。
- **EmbeddingGemma ONNX**：v1 repo 2025-08，v2 2026-10；12-05/06 是报道。
- **Anthropic 暂停**：11-30 宣布，不是 12-05/06。
- **HappyWan / Wan 4.0、Grok 4.8、Claude Opus 5.6、GPT-6.3**：未确认/被否认，不当事实使用。

## 数据口径

- 厂商自测、第三方评测、社区实测在报告中分开标注。
- AA II 为 Artificial Analysis Intelligence Index v5.0.2；不同 effort 档位不可直接横比。
- 成本/任务为 AA 固定任务套件总成本，受 verbosity/thinking 影响，不等于 token 单价。
- 本机实测为 4 vCPU / 7.4GiB / 无 GPU / PyTorch 2.15 CPU；数字只代表该环境。
- 18.9 万下载为第三方观察口径，HF 实时数字会变。
- M4 权重截至 2026-12-06 尚未发布；M4 的 benchmark 多为厂商自测。

## 文件结构

```
llm-radar-2026-12-06/
├── index.html          # 单文件报告（最终交付物）
├── README.md           # 本文件
├── research-notes.md   # 研究笔记与原始数字
├── local-test.md       # Lyra-326M 本机实测日志
├── build.py            # 从 src/ 组装 index.html
└── src/
    ├── body.html       # 页面结构
    ├── style.css       # 样式
    └── app.js          # 交互与动画
```

修改 `src/` 后运行 `python3 build.py` 重新生成 `index.html`。

## 主要来源

- Lyra：https://github.com/luka0x12/Lyra · https://huggingface.co/luka0x12/Lyra-326M-Instruct · https://gigazine.net/gsc_news/en/20261206-lyra-326m/
- Qwen4：https://huggingface.co/Qwen/Qwen4-35B-A3B · https://huggingface.co/blog/qwen4
- MiniMax M4：https://www.minimax.io/blog/m4 · https://github.com/MiniMax-AI/MiniMax-M4
- Gemini 4 Neon：https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/ · https://deepmind.google/models/model-cards/gemini-4-neon/
- EmbeddingGemma ONNX：https://huggingface.co/onnx-community/embeddinggemma-300m-ONNX
- OpenAI/Anthropic 密码学声明：https://openai.com/index/joint-statement-recent-advances-cryptography/ · https://www.anthropic.com/news/joint-statement-cryptography
- Anthropic 暂停：https://darioamodei.com/post/we-must-pace-the-frontier-part-2
- 独立评测：https://artificialanalysis.ai/models/gemini-4-neon · https://artificialanalysis.ai/models/minimax-m4 · https://artificialanalysis.ai/models/qwen4-35b-a3b · https://www.benchleader.com/blog/week-2026-12-06

## 免责声明

本报告是公开信息整理与技术分析，不构成采购、投资或安全建议。厂商自测数字未经独立复现；Lyra 的年龄/功耗/训练时长均为作者自述；M4 权重截至 2026-12-06 尚未发布；Gemini/Claude/OpenAI 在中国大陆的官方可用性受地区限制。所有“传闻”均已标注，不应作为事实引用。
