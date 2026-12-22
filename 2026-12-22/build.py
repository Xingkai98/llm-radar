#!/usr/bin/env python3
"""Build the single-file HTML report from src/ parts."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

css_parts = ["style.css", "extra.css", "custom.css", "components.css", "day22.css"]
css = "\n".join((SRC / name).read_text(encoding="utf-8") for name in css_parts)

if (SRC / "body.html").exists():
    body = (SRC / "body.html").read_text(encoding="utf-8")
else:
    parts = sorted((SRC / "parts").glob("*.html"))
    body = "\n".join(p.read_text(encoding="utf-8") for p in parts)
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

TITLE = "LLM 雷达 · 2026-12-22 窗口 | 一天三场：Claude 5.6 登顶、GPT-6.2 Cyber 上锁、Kimi 首款 Flash"
DESC = (
    "2026-12-22 LLM 雷达：3 场闭源发布 / 4 个模型名——Anthropic Claude Opus 5.6（AA Index 65 登顶、"
    "GDPx 33.7% 与 GPT-Ada 33.6% 打平；$4/$20；1M ctx；CB-2 阈值、发布前加固防护；Fast $8/$40）与 "
    "Claude Sonnet 5.6（$2/$10、Free 默认；AA 59）；OpenAI GPT-6.2 Cyber（Daybreak Red 限定的网络专才，"
    "ExploitBench Plus 82.7% ACE、ExploitGym 78.3%；$40/$200，需审批+30 天保留）；Moonshot Kimi K3.2 Flash"
    "（首款 Flash，1M ctx+图/视频，$0.30/$1.20；AA 43 但 277K 输出 token/任务，权重与 API 待开放）；"
    "边界 SubQ Savant 1.5（4M ctx，12-22 00:14 CST）；新开放研究基座 Supra2.7-M3-Base（102M 纯 Mamba-3 SISO，"
    "Apache 2.0，262K 训练，固定 9.25MiB 状态，四项均分 39.01）+ Sage-A1.5-27B 官方 HF/FP8/GGUF 补齐；"
    "Mistral Discovery 研究团队；含 10 组交互动画。"
)

html = f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{TITLE}</title>
<meta name="description" content="{DESC}" />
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
