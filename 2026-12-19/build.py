#!/usr/bin/env python3
"""Build the single-file HTML report from src/ parts."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

css = (SRC / "style.css").read_text(encoding="utf-8")
extra = (SRC / "extra.css").read_text(encoding="utf-8")
custom = (SRC / "custom.css").read_text(encoding="utf-8")
day = (SRC / "day19.css").read_text(encoding="utf-8")
css = css + "\n" + extra + "\n" + custom + "\n" + day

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

TITLE = "LLM 雷达 · 2026-12-19 窗口 | 四张开放权重卡，把 30B 塞进一张显卡"
DESC = (
    "2026-12-19 LLM 雷达：4 个新开放权重 LLM——Meta Muse Glimmer 1.5（29.6B dense 多模态、"
    "1M 上下文、Apache 2.0、NVFP4/INT4 QAD、24GB 跑 512K、AA II v5.1 31 为 50B 以下开放第一、"
    "Omega 知识弱但拒答 51% 把幻觉从 84% 降到 34%）、Prime Intellect INTELLECT-4（284B/13B MoE、"
    "MIT、DeepSeek-V4-Flash-Base 后训练、原生 RLM + Prime Agent、456 B200 9.5 天）、"
    "NVIDIA Nemotron-Labs Cascade-3-30B-A3B（52 层 23 Mamba+23 MoE+6 Attn、OpenMDW 1.1、"
    "Terminal-Bench 2.1 85.3）、LoyalAI Pack of Pups（Qwen4-35B-A3B 三元重训 35B/3B、16.05GB、"
    "Apache 2.0）；闭源 OpenAI GPT-Live-1.2（全双工语音+实时视频、$0.05/$0.07/$0.02 每分钟、"
    "AA S2S 88 #5、τ-Voice 2.0 89.1 #1、系统卡首评 High bio/chem）；补录 12-18 日本 Noetra-110B/"
    "226B-A20B（14T token、申请制国内法人非商用）；含混合注意力、DFlash-2 草稿、RLM 循环、"
    "Cascade Mamba-MoE、三元 Engram、全双工音视频时间线 6 组动画与部署显存计算器。"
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
