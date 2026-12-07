# LLM 雷达 · 2026-12-07

**主题：发布表清零，记忆表在膨胀**

严格按 2026-12-07 当天首发算：前沿闭源 LLM 为 0，大型开放权重模型为 0。当天唯一被包装成“新模型”的 Precious3GPT，权重在 2024 年就已上传 Hugging Face；0GM-2.0、FLUNG 8B、Sico-GUI 都是 12-03/12-04 的发布，在 12-07 才进入中文媒体和社区视野。

## 本报告回答什么

1. **发布审计**：逐条拆掉“12-07 新模型”——真正首发、二次报道、旧权重新 PR、传闻。
2. **开源可玩性**：按 4 vCPU / 7.4GB RAM / 无 GPU / 23GB 磁盘判定；内存阶梯从 0.17GB 到 2.2TB。
3. **本机实测**：Precious3GPT 89.4M 在 CPU 上加载 6.35s、peak RSS 891MB、decode 0.14 tok/s。
4. **技术深潜**：
   - 0GM-2.0 的 CMSA：120M memory 不是 120M context；router → top-k → sparse attention → interleaving。
   - FLUNG 8B：128-token 并行去噪、variational flow matching、4.8–6.5 tok/forward。
   - Precious3GPT：89.4M MPT + 175B 冻结文本编码器 + 8.2M KG mapper；窄任务 3×，不是通用能力。
5. **闭源体验**：Gemini 4 Carbon/Neon/Live、GPT-6.2 Sol、Claude Opus 5.5/Fable 5.2、GLM-5.4、Step 5 的入口/免费层/地区。
6. **评测证据等级**：vendor-only（0GM-2.0）、论文无复现（FLUNG/DR Tulu 2）、同行评审但窄（P3GPT）、in-domain（Sico-GUI）、独立 meta-eval（闭源旗舰）。

## 文件

- `index.html`：构建产物，单文件报告。
- `src/body.html`、`src/style.css`、`src/app.js`：源文件。
- `build.py`：拼装单文件 HTML。
- `research-notes.md`：研究笔记与来源。
- `local-test/run_p3gpt.py`：本机烟雾测试脚本（模型权重不提交）。
- `local-test/results.json`：实测结果。

## 构建

```bash
python3 build.py
```

## 口径

- 发布日以 HF repo 创建时间、官方 blog/论文、API 首次可用日为准；媒体日只作注意力日期。
- 厂商自测与独立评测分开标注；0GM-2.0、FLUNG、P3GPT、Sico-GUI 的数字均未独立复现。
- 本机数字只代表 4 vCPU / 7.4GB / 无 GPU 环境。
