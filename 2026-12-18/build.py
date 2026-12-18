#!/usr/bin/env python3
"""Build the single-file HTML report from src/ parts."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

css = (SRC / "style.css").read_text(encoding="utf-8")
extra = (SRC / "extra.css").read_text(encoding="utf-8")
custom = (SRC / "custom.css").read_text(encoding="utf-8")
day = (SRC / "day18.css").read_text(encoding="utf-8")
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

TITLE = "LLM 雷达 · 2026-12-18 窗口 | Helium 接棒 Hydrogen，交互模型学会边聊边干活"
DESC = (
    "2026-12-18 LLM 雷达：闭源 Google Gemini Helium（Gemini 4 Hydrogen 继任、1M 上下文、"
    "五档思考 minimal/low/medium/high/xhigh、$1.50/$7.50、AA 智能指数 55 追平 Claude Opus 5.5 "
    "且每任务成本约 1/3、幻觉率 18%）、Thinking Machines Inkling Interaction（~410B/11.6B active、"
    "10Hz 音频、200ms 微回合、fork 并行解码、美国限定 playground、AA S2S 86.9/87.4 自报、"
    "独立榜 Display 87 并列）与 Meta Muse Realtime Voice 1.0（$0.02/min、200+ 音色、11 种验证语言、"
    "Fast Thinking + 后台委派、AA S2S 87、任务成功率 82.7%）；12-18 当日 0 个新开源 LLM 基座，"
    "补录 12-17 开源 Matilda Quokka 1（39.1B retrofit transformer，Qwen 44+52 层 + Relay，"
    "Apache 2.0，8,800 MI355X GPU-h）与 Relic-Y2K-20B-Chat（1999 知识截止、50 层 4 SWA+1 全注意力、"
    "Apache 2.0），以及非 LLM 的 EmbeddingGemma for Biomedicine；含思考档位实验室、token 口径对照、"
    "Fork 并行解码动画、Muse 委派时间线、Retrofit 拼接与时间锁动画、开源部署/量化/显存估算、"
    "AA 评分与全网反馈。"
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
