# LLM 雷达 · 2026-12-04

一份围绕 **2026-12-04** 最新发布的 LLM 深度报告，重点覆盖：

- **MiniMax M4**（2.74T/66B active，闭源 API，权重待放）
- **Qwen4-35B-A3B**（35B/3.8B active，Apache 2.0，已可下载）
- **星辰 Xing4.1-Preview**（285B/17B active，Apache 2.0，1M 上下文）
- **MiniCPM5-15B-A2.5B**（15B/2.5B active，端侧）
- 以及 MedGemma 2、Amazon Ergo、Gemini 4 家族、GPT-6.2 的准确日期与体验渠道

## 打开方式

直接用浏览器打开 `index.html` 即可。页面是单文件、自包含的：CSS、SVG 图表和动画都在文件内，不依赖 CDN 或外部图片。

```bash
xdg-open /root/code/llm-radar-2026-12-04/index.html
# 或者起一个本地静态服务器
python3 -m http.server 8000 -d /root/code/llm-radar-2026-12-04
```

## 报告里有什么

1. **一分钟版本**：两条技术路线与六个关键判断
2. **发布窗口时间线**：含日期纠错（12-04 没有 Gemini 4 / GPT-6.2 首发）
3. **模型矩阵**：参数、上下文、许可、获取方式
4. **开源篇**：Qwen4 的“参数会计”、BF16/FP8/Q8/Q4/Q2/3-bit 硬件档位、llama.cpp/vLLM/MLX 命令、本机实测（4 vCPU / 7.4GB / 无 GPU：跑不了）
5. **闭源篇**：MiniMax M4 API / MiniMax Code / M Plan，Gemini 4 与 GPT-6.2 的准确日期、价格与体验入口
6. **评测全景**：官方 benchmark、Artificial Analysis、Vals AI、Agent Arena、OpenRouter、Pingwest/36Kr/Unsloth/AMD/HN 社区实测
7. **技术深潜 · MiniMax M4**：MSA2（共享 KV MQA、16-token 块稀疏、4× 压缩索引、2 层 lookahead）、MFlashKV（HBM + SSD 分层 KV）、多模态 ViT、Muon/QAT、28 领域 RL + MOPD
8. **技术深潜 · Qwen4**：40 层 = 30 GDN + 10 QSA、固定状态线性注意力、QSA 4-token 块索引、4 流 gated residual、20.5B PLE、MTP、单卡 1M 上下文
9. **七个 Insight** 与选型建议
10. **来源与事实核查表**

页面包含 6 个可播放的 SVG 动画：MoE 路由、MSA2、MFlashKV、Qwen4 层堆叠、Gated DeltaNet、QSA、Gated Residual + PLE。

## 关键数字

| 项目 | 数值 |
|---|---|
| MiniMax M4 | 2.74T total / 66B active / 1M ctx / 68 层 / 384 routed experts |
| M4 API | $0.80 input / $3.10 output / $0.05 cached（每 M token） |
| Qwen4-35B-A3B | 35B main + 20.5B PLE + 2B MTP ≈ 57B stored / 3.8B active / 1M ctx |
| Qwen4 权重 | BF16 113.7GB；FP8 39.7GB + 20.5GB PLE；Q4_K_M 32.9GB；Q2_K 27.9GB |
| Qwen4 KV | 1M ctx ≈ 8GiB NVFP4（对比 80GiB BF16 全注意力） |
| Qwen4 服务 | B300 FP8 单请求 514 tok/s；32 并发每请求 151 tok/s |
| 本机 | 4 vCPU / 7.4GiB RAM / 无 GPU / 0.7GiB 空闲磁盘 → 无法运行任何 30B+ 量化 |

## 重要日期纠错

- **Gemini 4 Carbon / Hydrogen / Neon / Live**：10-28 / 11-12 / 11-18 / 12-02，**不是 12-04**。
- **GPT-6.2 Astra / Sol**：11-17，**不是 12-04**。
- **Amazon Ergo**：12-01。
- **MedGemma 2**：12-03（HAI-DEF 门控许可，非 OSI）。
- 12-04 当天真正的新发布：MiniMax M4（API/权重待放）、Qwen4-35B-A3B、Xing4.1-Preview、MiniCPM5-15B-A2.5B 等。

## 数据口径

- 厂商自测、第三方评测、社区实测在报告中分开标注。
- 社区速度数字受 prompt、上下文长度、框架版本、散热影响，不可直接横向比较。
- 价格与可用性可能随地区/时间变化，以官方页面为准。
- 本机无法加载 Qwen4/M4 权重；“本地可跑性”结论基于权重体积、框架文档与硬件规格推算，加上 config.json 的结构验证。

## 主要来源

- MiniMax M4 官方博客：https://www.minimax.io/blog/m4
- MiniMax M4 技术报告：https://github.com/MiniMax-AI/MiniMax-M4
- Qwen4 模型卡：https://huggingface.co/Qwen/Qwen4-35B-A3B
- Qwen4 HF 博客：https://huggingface.co/blog/qwen4
- vLLM Qwen4 部署：https://vllm.ai/blog/2026-12-04-qwen4-35b-a3b
- Qwen4 GGUF：https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF
- Artificial Analysis：https://artificialanalysis.ai/models/qwen4-35b-a3b
- Vals AI M4：https://www.vals.ai/models/minimax_MiniMax-M4
- Unsloth Qwen4：https://unsloth.ai/docs/zh/mo-xing/qwen4
- Google Gemini 4 博客（Neon/Carbon/Hydrogen/Live）
- OpenAI GPT-6.2 部署安全页：https://deploymentsafety.openai.com/gpt-6-2-astra-sol
- Xing4.1：https://huggingface.co/XingChen-AGI/Xing4.1-Preview
- MiniCPM5：https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B
- MedGemma 2：https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/
