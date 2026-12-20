#!/usr/bin/env python3
"""Build the single-file HTML report from src/ parts."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

css = (SRC / "style.css").read_text(encoding="utf-8")
extra = (SRC / "extra.css").read_text(encoding="utf-8")
custom = (SRC / "custom.css").read_text(encoding="utf-8")
day = (SRC / "day20.css").read_text(encoding="utf-8")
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

TITLE = "LLM 雷达 · 2026-12-20 窗口 | 零旗舰的周日：0.3B 线性记忆与 2B 医疗引文守卫"
DESC = (
    "2026-12-20 LLM 雷达：0 个前沿开放/闭源旗舰发布。可核查的新开放权重研究模型 2 个——"
    "MoreL Flash 0.3B（290.7M 参数、20 层 10 delta + 10 因果注意力、alpha floor 0.9 衰减门控、"
    "4.54B token 训练/约 70 GPU 小时、int4 157MiB、MoreLFlow CPU 推理、MOL 许可、自报召回 93%/"
    "真实文本 loss 打平 Transformer）与 Nox AI Ember 4-2B Research Preview（gated、2B 从零医疗 QA、"
    "默认只引用本地公共领域健康库、独立评审发现自由写作 61.5% 错误/误导、必须保留安全 guard）；"
    "另有社区衍生与量化波（Helix-Chimera 29B-A3B、IteraCoder v2 27B/35B/4B、Honey E8、"
    "AitherCore、Ingot LXIII、StarBurst-1220 等）；闭源 0 新模型，仅产品/政策（Skydive Windows、"
    "Claude Quick Write、Anthropic 预训练限制争议、SpannerCG）；独立评测 AA v5.1 快照：Helium 55、"
    "Muse Glimmer 1.5 31、Mistral 5 Flash 37、DeepSeek V4.1 Flash 38、Kimi K3.1 Pro 43；"
    "含 delta-rule 记忆矩阵、混合层缓存、Ember 引文守卫、压缩对比与显存计算器 5 组交互动画。"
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
