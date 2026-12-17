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
<title>LLM 雷达 · 2026-12-17 窗口 | 一边开源 422B，一边让语音学会抢话</title>
<meta name="description" content="2026-12-17 LLM 雷达：Mistral 5 Flash Preview 与 Mistral 5 Nano Preview（NemoChonk 家族、从零预训练、422.1B/24.1B 与 95.2B/6.7B MoE、1M 上下文、MXFP4 路由专家、GDP 线性注意力 + DSA top-2048 稀疏 MQA + shortcut 潜空间 MoE + 3 流 wide residual + MTP depth 3、Pixtral 视觉、修改版 MIT 许可，与 NVIDIA Nemotron Coalition 联合预训练）；闭源 Google Gemini Live 1（GA、70+ 语言、128K 上下文、token 计费）与 Gemini Live Duplex 1（首款全双工音视频模型、v1beta、AA S2S 90.9 #1、LiveAV-Bench 72.8）。补录 12-16 豆包 Seed 2.2 Turbo（闭源 API、1M 上下文、音频输入）；0 条新闭源通用基座；Qwen4-35B-A3B / Qwen3.8-Flash-Next / GPT-6.3 Astra / DeepSeek 1214 / Hydra / Titanium 等回声已纠错。含混合层结构动画、MoE 路由、GDP Householder 更新、3 流残差、MTP 投机、全双工三轨时间线、LiveAV/AA 评测与语音成本计算器。" />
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
