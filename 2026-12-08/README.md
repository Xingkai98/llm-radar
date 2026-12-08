# LLM 雷达 · 2026-12-08

**主题：560B 的 MIT，与收紧的开放**

严格按 2026-12-08 当天算：真正的新开放权重 LLM 只有一份——蚂蚁 **Ling-3.2-flash**（560B total / 25B active，原生多模态，1M context，MIT，575GB FP8）。NVIDIA 的 **Nemotron-Labs-Sigma** 与 **Nemotron-Cascade** 是 NeurIPS 舞台上的旧发布回声；闭源侧没有新旗舰，只有 **HappyWan** 视频 API 和 **Copilot Fusion** 路由产品。

同一天，MiniMax 在讨论 M4 权重“可能因安全评估不放”，OpenAI/Anthropic 在谈“刹车仪表盘”。**开放权重开始分层：MIT 全开、Apache 2.0、自定义许可、API-only、权重延迟，五种状态在同一天的新闻流里同时出现。**

## 本报告回答什么

1. **发布审计**：逐条拆掉“12-08 新模型”——真发布、旧权重/新舞台、日期错位、邻接发布、产品/治理事件。
2. **开源可玩性**：Ling/Xing4.1/Qwen4/Hy4/Sigma/Cascade 的权重体积、许可、最小硬件、运行时、本机判定。
3. **本机可行性审计**：4 vCPU / 7.4GB RAM / 无 GPU / 15GB 磁盘；4B Q2 基线实测 0.2 tok/s、3.47GB RSS，Cascade-8B 是唯一“理论边缘”。
4. **技术深潜**：
   - **Ling**：76 层 = 4 dense + 63 KDA + 9 Gated MLA；7:1 混合线性注意力，只有 9 层 KV 随 context 增长。
   - **Sigma**：16 维连续扩散、32–64 token 块、NFE 2/4/8/16 蒸馏、16 token/forward（数学）、3.46× 自推测加速。
   - **Cascade**：RLHF → IF-RL → Math RL → Code RL → SWE RL 五阶段级联 RL；14B 在 LCB v6 上超过 671B 教师。
5. **闭源体验**：Gemini 4 Neon/Carbon、GPT-6.2 Sol、Claude Fable 5.2/Opus 5.5、GLM-5.4、Step 5、Kimi K3.1 Pro、MiniMax M4、Xing4.1、HappyWan、Copilot Fusion 的入口/免费层/地区。
6. **评测证据等级**：厂商自测、AA 独立 index、论文/最佳论文、社区 hands-on 分开标注；八条 Insight。

## 关键数字

| 数字 | 含义 |
|---|---|
| **560B / 25B** | Ling 总参数 / 每 token 激活 |
| **575GB** | Ling FP8 权重（54 shards，MIT） |
| **9 / 72** | 承担随 context 增长 KV 的混合层比例 |
| **16** | Sigma 数学任务每次前向生成的 token 数 |
| **3.46×** | Sigma 8B 在 GB200 上的自推测加速 |
| **74.6 vs 73.3** | Cascade-14B vs 671B 教师的 LCB v6 |
| **0.2 tok/s** | 本机 4B Q2 基线（3.47GB RSS） |

## 文件

- `index.html`：构建产物，单文件报告。
- `src/body.html`、`src/style.css`、`src/app.js`：源文件。
- `build.py`：拼装单文件 HTML。
- `research-notes.md`：研究笔记与来源。
- `local-test/README.md`：本机可行性审计记录（模型权重不提交）。

## 构建

```bash
python3 build.py
xdg-open index.html
```

## 免责声明

本仓库是公开信息整理与技术分析，不构成采购、投资或安全建议。厂商自测数字未经独立复现；模型许可、价格、地区可用性以官方页面为准；所有“传闻/未确认”均已标注。
