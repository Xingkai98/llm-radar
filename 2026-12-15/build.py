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
<title>LLM 雷达 · 2026-12-15 窗口 | 不写答案，只给每个选项的概率</title>
<meta name="description" content="2026-12-15 LLM 雷达：NVIDIA Nemotron 3.5 Decision 8B（8.49B 双向注意力、128K、BF16 17GB / NVFP4 7.09GB、OpenMDW 1.1）与 InternLM 静默上传的 Sage-Decision-1.5 家族（0.8B–27B、Apache 2.0、16 层双向全注意力 + 48 层 Gated DeltaNet、32K、温度校准）；两条都是不调用 generate() 的决策模型。闭源 0 新基座；OpenAI Skydive、Google Gemini Agent、韩国 Everyone's AI 是产品/服务发布；DeepSeek-V4.1-Flash-1214、SenseNova 6.9 Flash、MiniMax M4 Highspeed 是 12-14 回声。含决策管线、注意力布局、64 层混合注意力、评测与显存阶梯 SVG 动画。">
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
