#!/usr/bin/env python3
"""Build the single-file HTML report from src/ parts."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

css = (SRC / "style.css").read_text(encoding="utf-8")
extra = (SRC / "extra.css").read_text(encoding="utf-8")
css = css + "\n" + extra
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
<title>LLM 雷达 · 2026-12-12 窗口 | 旗舰卖 24 小时，基座把 12 层跑三遍</title>
<meta name="description" content="2026-12-12 LLM 雷达：OpenAI GPT-6.3 Astra 闭源旗舰（persistent 24h、原生音视频、AA 指数 64、$6.13/任务、Cyber Critical）；Thinking Machines Inkling 2 Mini Base 开放基座（26.4B 循环 MoE、24 层跑 48 层、5.4B 激活、20GB、Apache 2.0）；含 24 小时预算动画、循环 Transformer/MoE 路由动画、全网评测与部署环境。">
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
