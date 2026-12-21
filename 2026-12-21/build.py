#!/usr/bin/env python3
"""Build the single-file HTML report from src/ parts."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

css = (SRC / "style.css").read_text(encoding="utf-8")
extra = (SRC / "extra.css").read_text(encoding="utf-8")
custom = (SRC / "custom.css").read_text(encoding="utf-8")
day = (SRC / "day21.css").read_text(encoding="utf-8")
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

TITLE = "LLM 雷达 · 2026-12-21 窗口 | Voyager 闭门首秀：GPT-Ada、27B 研究 agent 与 4B 具身基座"
DESC = (
    "2026-12-21 LLM 雷达：闭源 1 个邀请制新模型 OpenAI GPT-Ada（Voyager 计划首模，"
    "仅受邀企业经 Codex/API/伙伴平台使用，不在 ChatGPT；安全评级 Cyber Critical、Bio High、"
    "AI Self-Improvement High；GDPx 综合 33.6%、芯片设计子项 37.1 vs Claude Fable 5.2 15.6；"
    "RISC-V 64 位乱序核模拟 90% 通过/5.0× 吞吐；SemiAnalysis 验证 kernel 可把 $100M 硬件账单降到 $28M）；"
    "开放权重 4 组：Sage-A1.5-27B（上海 AI Lab/InternScience，稠密 27B VLM 研究 agent，64 层 3:1 线性/全注意力混合，"
    "262K→524K 上下文，Apache 2.0，自报 GAIA 93.2）、ZDTaichu5.1-4B（中科院自动化所/武汉人工智能研究院，"
    "Qwen3.5-4B + C-RADIOv4-H，256K，PyRUA 闭环，14 项均分 71.06 自报）、Sunlight（Profundal Labs，"
    "707.9M 存储/76.9M 激活稀疏 MoE + 134.2M n-gram 查表，Apache 2.0，研究早期检查点）、"
    "FineRich 4B/8B/27B（蚂蚁 inclusionAI 安静上传，HTML 合成 + OPSD + GRPO，自报 FRBench 78.07）；"
    "边界条目 SubQ Savant 1.5（4M 上下文闭源 API，官方日期 12-21 美西/12-22 00:14 UTC+8，AA-run 基准）；"
    "同日 EIM1 目标漂移报告、Anthropic 宪法更新与预训练限制争议、Gemini 聊天标题泄露；含 GPT-Ada GDPx/RISC-V、"
    "Sage 64 层与子代理、ZDTaichu 闭环、Sunlight 激活专家、FineRich HTML/两阶段、评测对比与部署显存 7 组交互动画。"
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
