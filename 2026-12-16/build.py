#!/usr/bin/env python3
"""Build the single-file HTML report from src/ parts."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

css = (SRC / "style.css").read_text(encoding="utf-8")
extra = (SRC / "extra.css").read_text(encoding="utf-8")
custom = (SRC / "custom.css").read_text(encoding="utf-8")
css = css + "\n" + extra + "\n" + custom
body = (SRC / "body.html").read_text(encoding="utf-8")
js = (SRC / "app.js").read_text(encoding="utf-8")

favicon = (
    "data:image/svg+xml,"
    "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
    "%3Crect width='64' height='64' rx='14' fill='%23070b10'/%3E"
    "%3Ccircle cx='32' cy='32' r='20' fill='none' stroke='%23338ced' stroke-width='2'/%3E"
    "%3Ccircle cx='32' cy='32' r='10' fill='none' stroke='%2300a888' stroke-width='2'/%3E"
    "%3Ccircle cx='32' cy='32' r='3' fill='%23e76624'/%3E"
    "%3C/svg%3E"
)

html = f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LLM 雷达 · 2026-12-16 窗口 | 冻结 321B，只训 rank-32 LoRA 与一次概率</title>
<meta name="description" content="2026-12-16 LLM 雷达：Perplexity Hydra 1 Flash（321B MoE、冻结 GLM-5.3-Flash、纯异步多智能体 RL、rank-32 LoRA、MIT、FP8-GPTQ、Rust harness）与 Base Labs Nibbling（Inkling 2 Small 后训练、594B/17B active、3 个 GRPO 教师 + MOPD、输出 token 约 -35%、非商用许可）；闭源 Google Gemini Decision 2（AA Decision Index 78.63 #2/34、256K 多模态、$0.10/M 输入、$0 输出、123ms）与 Gemini Titanium（网络安全专用模型、Fairwind Beacon 受邀制、$6/$30）。0 条新通用基座；Qwen3.8-Flash-Next 实为 8 月旧模型，DeepSeek 1214 / GPT-6.3 Astra / Ergo 等均为回声。含多智能体 RL、污染审计、MOPD 蒸馏、决策一次前向、概率阈值迁移与显存估算动画。">
<meta name="color-scheme" content="dark">
<link rel="icon" href="{favicon}">
<noscript><style>.reveal{{opacity:1;transform:none}}</style></noscript>
<style>
{css}
</style>
</head>
<body>
{body}
<script>
{js}
</script>
</body>
</html>
"""

out = ROOT / "index.html"
out.write_text(html, encoding="utf-8")
print(f"wrote {out} ({out.stat().st_size/1024:.1f} KiB)")
