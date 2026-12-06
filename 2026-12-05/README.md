# LLM 雷达 · 2026-12-05 窗口

> 开源落地日，闭源静默时。

一份围绕 **2026-12-05 新闻窗口（回看 72 小时，12-03～12-05）** 的 LLM 深度报告，覆盖：

- **Qwen4-35B-A3B**（35B 主参数 + 20.5B PLE + 2B MTP，3.8B active，1M 上下文，Apache 2.0，可下载）
- **MiniMax M4**（2.74T / 66B active，1M 上下文，MSA2 + MFlashKV，API 可用，权重“soon”）
- **MedGemma 2**（26B-A4B + E4B 医疗 agent，HAI-DEF 门控）
- **Decagon Arcus**（>500B 闭源客服编排模型，adherence-bench）
- 以及 Mistral Crashtral、OpenEuroLLM Prelude 9B、Ai2 Molmo 3、Salesforce SOV-Omni-1-Mini、Multiverse Ash、Microsoft MAI Transcribe 2.5 等窗口内发布

## 打开方式

直接用浏览器打开 `index.html`。页面是单文件、自包含的：CSS、SVG 图表、动画和交互都在文件内，不依赖 CDN 或外部图片。

```bash
xdg-open /root/code/llm-radar-2026-12-05/index.html
# 或起一个本地静态服务器
python3 -m http.server 8000 -d /root/code/llm-radar-2026-12-05
```

## 一分钟版本

1. **严格 12-05 没有新的前沿闭源 LLM 首发。** 12-05 是 12-03～12-04 发布的集中报道、权重落地、评测解禁和社区二创日。唯一真正“当天可下载”的 frontier-class 模型是 Qwen4-35B-A3B。
2. **Qwen4 把“开放权重”做成了可交付产品。** Apache 2.0、day-0 llama.cpp / Ollama / vLLM / SGLang / MLX；Q4 文件 36GB，PLE 表可 mmap 到 SSD，32GB Mac 能跑；24GB GPU 可跑短上下文。
3. **M4 把“开放权重”说成了未来时。** GitHub 只有 README、PDF、figures；没有 LICENSE、safetensors、HF 页面。2.74T 即使 FP4 也要 ~1.37TB，个人/小团队无法自托管。
4. **MedGemma 2 是 open-weight，不是 open-source。** 代码 Apache 2.0，权重 HAI-DEF 门控；26B 单卡 80GB，E4B 4–5GB 可上手机；明确不用于直接临床诊断/治疗。
5. **Arcus 的 75.6% 是“流程遵循”，不是“绝对最强”。** 95% CI 68.8–82.4，与 Sol/Opus 重叠；benchmark 由 vendor 自建，Opus 5.5 既当 judge 又被评。
6. **技术主线是“把 1M 上下文从 HBM 里救出来”。** Qwen4 用 30 层固定状态 GDN + 10 层 QSA；M4 用 MSA2 + MFlashKV 把冷 KV 放 SSD。
7. **本机（4 vCPU / 7.4GB RAM / 无 GPU）跑不动 Qwen4/M4/MedGemma 26B。** Qwen4 最小 3-bit resident 17–19GB；M4 完全不可能；MedGemma E4B 的 Q2/Q4 都能加载，但本地 llama.cpp b375（2026-09 源码）对 Gemma 4 E4B 支持不完整，输出退化为 `<unused32>`。

## 页面里有什么

1. **概览**：两条主线 + 8 条判断 + 日期纠错
2. **72 小时时间线**：开放/闭源/垂直三色
3. **模型矩阵**：权重、许可、可复现、生态四问
4. **开源可玩性**：Qwen4 内存阶梯、量化档位、四条本地路线、本机审计、MedGemma 2 环境、M4 权重体积
5. **闭源体验**：Arcus、MAI Transcribe 2.5、前沿闭源模型渠道表
6. **评测全景**：AA 智能/成本散点、Qwen4 12 项官方基准、M4 与闭源差距、MedGemma 2 基准、Arcus 成本/通过率/延迟、社区反馈、8 条 Insight
7. **Qwen4 技术深潜**：40 层 token 动画、GDN delta 更新动画、QSA 块选择动画、PLE 16 行查表动画、4 流 gated residual、MTP、视觉编码器、代价与边界
8. **M4 技术深潜**：MSA2 lookahead 动画、MFlashKV 冷热分层动画、MoE 路由 + MOPD 动画、Muon/QAT、Serving 数字
9. **其他 6 个发布**：Crashtral、Prelude 9B、Molmo 3、SOV-Omni、Ash、CodonFM
10. **选型建议**：按内存/场景/合规的 10 行决策表
11. **来源与事实核查**：官方/第三方/社区分开标注，含“确认/厂商数字/有条件成立/未确认”

页面包含 **7 个可播放/单步的 SVG/HTML 动画**、**5 个数据图表** 和 **1 张结构示意图**；主要数据图表都有“表格视图”切换。

## 关键数字

| 项目 | 数值 |
|---|---|
| Qwen4-35B-A3B | 35B 主参数 + 20.5B PLE + 2B MTP ≈ 57B stored / 3.8B active / 1M ctx |
| Qwen4 权重 | BF16 113.7GB；Q4_K_M 32.9–36GB；3-bit 17–19GB resident；Q8_0 49.0–59.4GB（口径差异） |
| Qwen4 KV | 10 层 QSA；1M ≈ 20GB BF16 / 10GB FP8 / ~8GiB NVFP4（含 indexer） |
| Qwen4 API | $0.06 / $0.36 每 M token；缓存 $0.003 |
| MiniMax M4 | 2.74T total / 66B active / 68 层 / 384 experts top-4 + 1 shared / 1M ctx |
| M4 权重体积 | FP4 ~1.37TB；FP8 ~2.74TB；BF16 ~5.48TB（估算） |
| M4 API | $0.80 / $3.10 每 M token；缓存 $0.05 |
| M4 Serving | Ascend 950DT 1,589 tok/s/chip @100 TPS/user；3× Kimi K3.1 on GB300（厂商口径） |
| MedGemma 2 | 26B-A4B：25.2B / 3.8B，~58GB BF16，80GB GPU；E4B：4.5B eff / ~8B，4–5GB 4-bit |
| MedGemma 2 评测 | MedAgentBench 86.3 vs 81.3；MedCalc 72.8 vs 66.2；E4B MedQA 82.3 vs 74.0（Google 自测） |
| Arcus | >500B；75.6%（378/500）；$0.0107/task；1.55s 估算延迟 |
| 本机 | 4 vCPU / 7.4GiB RAM / 无 GPU / 35GiB free；Qwen4 不可实用；E4B Q2/Q4 可加载但 llama.cpp b375 输出退化 |

## 日期纠错（重要）

- Qwen4-35B-A3B 的 HF blog 标注 **December 4, 2026**；中国媒体 12-05 集中报道。
- MiniMax M4、Decagon Arcus、Mistral Crashtral、Prelude 9B、Molmo 3、MAI Transcribe 2.5 均在 **12-03** 发布。
- MedGemma 2 在 **12-03/04** 发布/开源。
- **12-05 本身没有新的前沿闭源 LLM 首发**；Gemini 4 Gluon、Claude Opus 5.6、Grok 4.8 均为泄露/传闻，未确认。

## 数据口径

- 厂商自测、第三方评测、社区实测在报告中分开标注。
- M4 的所有 benchmark 均为 MiniMax 技术报告自测；AA 目前把 M4 标为 proprietary。
- Qwen4 的官方 12 项为 Qwen 模型卡自测；AA 的 25 分、175M output tokens、14.3 min/task 是第三方口径。
- MedGemma 2 的分数为 Google 自测，无独立复现；26B 没有公开 MedQA 等知识型分数。
- Arcus 的 75.6% 为 vendor-run benchmark，95% CI 68.8–82.4，与竞品重叠。
- 本机实测使用 llama.cpp b375-51ca9dd CPU build；Q2 结果仅代表该量化/该构建，不代表模型上限。

## 文件结构

```
llm-radar-2026-12-05/
├── index.html          # 单文件报告（最终交付物）
├── README.md           # 本文件
├── research-notes.md   # 研究笔记与原始数字
├── local-test.md       # 本机 Q2/Q4 实测日志
├── build.py            # 从 src/ 组装 index.html
└── src/
    ├── body.html       # 页面结构
    ├── style.css       # 样式
    └── app.js          # 交互与动画
```

修改 `src/` 后运行 `python3 build.py` 重新生成 `index.html`。

## 主要来源

- Qwen4：https://huggingface.co/blog/qwen4 · https://huggingface.co/Qwen/Qwen4-35B-A3B
- Qwen4 GGUF：https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF · https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF
- Qwen4 定价：https://www.alibabacloud.com/help/zh/model-studio/qwen4-35b-a3b
- MiniMax M4：https://www.minimax.io/blog/m4 · https://github.com/MiniMax-AI/MiniMax-M4
- M4 技术报告：https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf
- MedGemma 2：https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/ · https://huggingface.co/google/medgemma-2-26B-A4B-it
- Arcus：https://decagon.ai/blog/arcus-and-adherence-bench · https://adherencebench.com
- Prelude 9B：https://openeurollm.eu/blog/prelude-announcement
- Molmo 3：https://allenai.org/blog/molmo3
- Crashtral：https://arxiv.org/abs/2612.04257
- MAI Transcribe 2.5：https://microsoft.ai/news/mai-transcribe-2-5/
- 第三方：https://artificialanalysis.ai/models/qwen4-35b-a3b · https://llm-stats.com/blog/research/minimax-m4-launch · https://www.frandroid.com/culture-tech/intelligence-artificielle/3354453_qwen4-face-a-claude-opus-5-5-et-gpt-6-2-jusquou-peut-vraiment-aller-une-ia-gratuite-qui-tourne-sur-votre-ordinateur

## 免责声明

本报告是公开信息整理与技术分析，不构成采购、投资或临床建议。厂商自测数字未经独立复现；MedGemma 2 不用于直接临床诊断/治疗；MiniMax M4 权重截至 2026-12-05 尚未发布。
