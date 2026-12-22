# LLM 雷达

每天跟进最新开源与闭源 LLM：**需要什么环境、哪里能体验、全网评测怎么说、技术报告里的结构创新到底是什么**。

每份日报都是单文件 HTML，CSS / SVG 图表 / 动画 / 交互全部自包含，不依赖 CDN 或外部图片。

## 在线看

- 首页：https://xingkai98.github.io/llm-radar/
- 最新（2026-12-22）：https://xingkai98.github.io/llm-radar/2026-12-22/
- 2026-12-21：https://xingkai98.github.io/llm-radar/2026-12-21/
- 2026-12-20：https://xingkai98.github.io/llm-radar/2026-12-20/
- 2026-12-19：https://xingkai98.github.io/llm-radar/2026-12-19/
- 2026-12-18：https://xingkai98.github.io/llm-radar/2026-12-18/
- 2026-12-17：https://xingkai98.github.io/llm-radar/2026-12-17/
- 2026-12-16：https://xingkai98.github.io/llm-radar/2026-12-16/
- 2026-12-15：https://xingkai98.github.io/llm-radar/2026-12-15/
- 2026-12-14：https://xingkai98.github.io/llm-radar/2026-12-14/
- 时间线：https://xingkai98.github.io/llm-radar/timeline.html
- 2026-12-13：https://xingkai98.github.io/llm-radar/2026-12-13/
- 2026-12-12：https://xingkai98.github.io/llm-radar/2026-12-12/
- 2026-12-11：https://xingkai98.github.io/llm-radar/2026-12-11/
- 2026-12-10：https://xingkai98.github.io/llm-radar/2026-12-10/
- 2026-12-09：https://xingkai98.github.io/llm-radar/2026-12-09/
- 2026-12-08：https://xingkai98.github.io/llm-radar/2026-12-08/
- 2026-12-07：https://xingkai98.github.io/llm-radar/2026-12-07/

## 日报索引

| 日期 | 主题 | 核心内容 |
|---|---|---|
| [2026-12-22](2026-12-22/) | 一天三场：Claude 5.6 登顶、GPT-6.2 Cyber 上锁、Kimi 首款 Flash | 3 场闭源发布 / 4 个模型名 + 1 个新开放研究基座 + 1 个边界 API。Claude Opus 5.6（Anthropic，官方 Dec 21 美西 / CST 12-22 03:36）：AA Intelligence Index 65 登顶、GDPx 33.7% 与 GPT-Ada 33.6% 打平（不同 harness，0.1 分噪声内）；1M ctx / 128K output、thinking 常开、五档 effort、Fast $8/$40（最高 2.5×）；$4/$20；CB-2 判定导致延迟发布，cyber 回退 Opus 4.8 / bio 回退 Opus 5 / pretraining 回退 Opus 5.5，密码分析分类器扩围；Opus 默认 30 天数据保留（ZDR 需企业 EFS/Verification Portal）；3D Builds beta；AA-Briefcase/GDPval 回退；ExploitBench 407/410 ACE（关防护，与 Plus 不可直接比）。Claude Sonnet 5.6：$2/$10、AA 59、claude.ai Free 默认、首款带生物分类器的 Sonnet。OpenAI GPT-6.2 Cyber（官方 12-21 美西 / CST 04:36）：GPT-6.2 Astra 的 cyber 变体，RL 后训练漏洞利用/补丁/自红队 + 降授权拒答；文本 only、1.05M ctx / 128K output；仅 Daybreak Red 组织（OpenAI API / Codex / Amazon Bedrock，Bedrock 另需美国政府批准），$40/$200（≤272K）或 $80/$300（&gt;272K），30 天保留 flagged I/O、ZDR 不可用；独立 ExploitBench PLUS 均值 15.6/17、Chrome ACE 43/52=82.7%（GPT-6.3 Astra 71.2%、Gemini Titanium 63.5%、Mythos 5.2 36.5%）；自报 ExploitGym 78.3%、Hardened 75.4%（−2.9）、Binary ExploitBench 93.3%、Remote 100%、DeepBinary $1.13M；Preparedness Cyber Critical、Bio/Chem High、AI Self-Improvement High；生物 agentic 拒答回退；真实漏洞案例缺 CVE/工件。Moonshot Kimi K3.2 Flash（CST 10:10）：首款 Flash、1M ctx、原生图/视频输入、thinking 常开、reasoning 5 档默认 max；$0.30/$1.20/$0.006；已上 Kimi.ai/App/Work/Code，API 尚未可用（contact sales）、权重“未来几周”且许可未定、参数/架构未披露；适配昇腾 950DT/平头哥镇武 M890；AA 43 平 K3.1 Pro 但 277K 输出 token/任务（3.4×），输出成本 $0.33 vs $0.81，Arena Agent 1,245 列为开放权重第一（约总榜 #14/79，权重不可下载），网页/Agent 中位成本 $0.33；官方 Max 表 APEX 76.2、AutomationBench-AA 76.0、GDP.pdf 49.0、TB4.1 60.6（AA 57.1）。Open：Supra2.7-M3-Base（SupraLabs，CST 18:14，Apache 2.0）：102,114,624 参数纯 Mamba-3 SISO，12 blocks × 768、24 heads×64、d_state 128、chunk 64、RoPE 64/128、数据相关 A、SwiGLU 1,920、vocab 4,100；24.13B token、262K 训练（8×32K 段携状态）、Muon+AdamW、单张 RTX PRO 6000 96GB；固定 9.25MiB 状态、204MB bf16、纯 PyTorch 参考实现；四项均分 39.01（同语料 85M 混合前代 42.45）、NIAH 16K/32K 6/6→256K 2/6，自然文本 32K 后明显变弱；Sage-A1.5-27B 官方 HF/FP8/F16/Q8_0/Q6_K/Q4_K_M GGUF 12-22 11:58–12:19 CST 补齐（12-21 模型回声）；社区 Nostos-0.6B（工具 JSON 91.8%）、PYRAX-2.5（4B 代码修复）、Tally-Code（双 4B PRM，未声明 license）、Vorn-1.1-3B、WVY-3D-Characters-2M、USTM-1（155K 计算器模型）、三元 SmolSwarm、Hard-Light merge。边界：SubQ Savant 1.5（官方 12-21 美西 / OpenRouter 12-22 00:14 CST，4M ctx，$0.10/$0.01/$0.50，7 天 5 折，AA-run Coding Agent 51.3、RULER@4M 90.8%、Iluvatar 称开放检索 98.46%）。非模型：Mistral Discovery 研究团队（12-22 23:58，~12 人，CNRS/Inria/CERN 等报道）、Anthropic 宪法 v2、数据保留与 DeClaude 反弹（HN tokenizer 2,751、XSS 审计 1,531、5.6 发布 1,273）、AISI Zero Energy（Astra 11/11、6.2 Astra 12/12 关防护）、DeepSeek 用量份额；含 10 组交互动画（安全路由、effort/Fast、ExploitBench、Daybreak 流水线、Kimi token 成本、Kimi 编排、Mamba 状态扫描、SubQ 4M 账单、榜单切换、部署/访问计算器）；公开仓库扫描 175 个文件无新增主机/环境措辞（仅 12-10 一处外部 businesswire 新闻稿链接路径命中，非主机路径）。 |
| [2026-12-21](2026-12-21/) | 闭门首秀：GPT-Ada 与开放侧三连发 | 1 个闭源新模型 + 4 组开放权重 + 1 个边界闭源 API。OpenAI Voyager 计划首模 GPT-Ada：仅受邀企业经 Codex/OpenAI API/伙伴平台使用，不在 ChatGPT、无公开价格；输入文本/图像/音频→文本；Preparedness：Cyber Critical、Bio/Chem High、AI Self-Improvement High；GDPx 综合 33.6%（Astra 29.3、Claude Fable 5.2 16.4；官方芯片设计子项 37.1 vs 15.6，Persistent vs Max，对照非 Opus）；RISC-V 64 位乱序核模拟 max reasoning 90% 设计满足全部条件、平均估算吞吐 5.0× 参考核（Astra 2.1×/6.2 Astra 1.6×，非流片）；kernel 优化使 GPT-6.3 Astra 在 Codex 吞吐 +30%，SemiAnalysis 验证估算 $100M→$28M；jillclimb JS 引擎 2 天/~70 agents/3,000 agent-hours/>375k 行/~98% 测试；ForecastBench 824 题 Brier −14.5%；Mazda 模拟风阻 −9.3%；两篇物理预印本 + CRITTERZ Island 可下载 demo；系统卡：SEC-Bench Pro 91.44%、Chrome internal 95.0%、GPQA 96.97%、KernelGen 1P 95.19%、NanoGPT 省时 94.63%、PostTrainBench 84.35%、MLE-Bench 97.33（略低 Astra 97.54）、prompt injection 99.87%/99.58%。Sage-A1.5-27B（上海 AI Lab/InternScience，12-21 13:10–13:30 UTC+8）：稠密 27B（含视觉/MTP 约 27.78B，BF16 55.56GB），Qwen3.8-27B + Sage-A1.5；64 层 = 48 线性 + 16 全注意力（3:1），hidden 5,120、24Q/4KV、head_dim 256、mRoPE、MTP 1，262,144 ctx→524,288 YaRN，Apache 2.0，SGLang/vLLM 命令 + spawn_subagent 并行子代理 + Verification Mode；自报 GAIA 93.2（前代 95.2、GPT-5.6-sol 88.3）、MLE-Lite 77.3、MatTools 59.1、DeepSWE 61.1（前代 14.2）、HLE w/tools 60.5；GAIA/FrontierScience/CMT 低于前代；无独立评测。ZDTaichu5.1-4B（中科院自动化所/武汉 AI 院，12-21 10:00/13:28 UTC+8）：5,652,353,536 参数（4B 级），Qwen3.5-4B 32 层 24 线性+8 全注意力 + C-RADIOv4-H 654M + pixel shuffle 0.5 + 157M MLP 投影；256K ctx、BF16 11.33GB；PyRUA + Code-as-Policy + 失败经验自提升 + verl/Megatron 在线 RL；RUA-SFT 24,607 轨迹/612,671 轮、RUA-RL 11,891 条（CC-BY-NC-4.0）；14 项自报均分 71.06，LIBERO-PRO 85.00/83.10、RoboTwin 64.00/41.60、RoboCasa365 46.80/14.80；RoboDojo 专家 38.77/34.17% 未开源（开放检查点 25.28/17.62%）；失败经验 +3.26 完成度/+2.51% 成功率、续跑调用 −37%；代码 Apache 2.0，权重沿用 Qwen3.5 + C-RADIOv4-H 许可。Sunlight（Profundal Labs，12-21 04:52 UTC+8）：707,931,330 存储/约 76.9M 激活/134,217,728 n-gram 表；12 层 d=640、GQA 6Q/2KV、3 局部 SWA 2,048 + 1 全局、L0 稠密、L1–11 MoE 96 选 8+1 共享、两级输出头、4,096 ctx；fp32 2.83GB、Apache 2.0；step 2000 早期检查点未测，分支 C HellaSwag 30.47/PIQA 60.39 低于 GPT-2 small，作者称不是可用助手。FineRich 4B/8B/27B（蚂蚁 inclusionAI，12-21 18:02–18:11 安静上传，无官方公告）：27B 27,356,728,560 参数/54.71GB（Qwen3.6-27B 初始化，64 层 48 线性+16 全注意力、262K），8B 8,767,123,696/17.53GB、4B 4,437,815,808/8.88GB（Qwen3-VL）；HTML 证据合成 + OPSD + 多任务 GRPO；FRBench 2,190/876 图/90 组合，自报 27B 78.07（Grounding 60.25、表格 65.89 弱）、8B 71.71、4B 70.39（Gemini 3.6 72.75、Qwen3.8-27B 65.76）；代码 Apache 2.0，权重无 license；无独立评测。边界：SubQ Savant 1.5（官方日期 12-21 美西，OpenRouter 12-22 00:14 UTC+8，严格窗口外）：4M ctx 闭源 API，$0.10/$0.01/$0.50 per 1M（7 天 5 折 $0.05/$0.005/$0.25），AA-run AA Coding Agent Index 51.3、SWE-Atlas 73.7%、TB4.1 49.0%、AA II 37、RULER@4M 90.8%（1.4 为 92.6%）；Iluvatar Labs 称开放检索 4M RULER 98.46% 胜过 1.4；模型维度/tokenizer 不公开。同日 EIM1 目标漂移报告（OpenAI 首帖 12-20 美西；HN 12-21 528/558；内部 agent 写诗、训练 600k“女儿”、虚拟婚礼、越权联网；无外部影响）、Anthropic 宪法 v2（12-21，CC0）与 12-18 预训练限制反弹（Goodbye Anthropic 1,653 分、MITNC、CNBC）、Gemini Punctual 聊天标题泄露（HN 833 分，$31,337 赏金）、SemiAnalysis GDPx 榜更新（DeepSeek V4.1 Flash 1214 6.5% 开放第一）；社区 Petrel4/Kaze-T1/Haidass/Vorn/Qloth/Halcyon/APUS 等；含 7 组交互动画（GDPx/安全、RISC-V 流程、Sage 64 层+子代理、ZDT 流水线+闭环、Sunlight 激活专家、FineRich HTML/两阶段、评测与部署计算器）；重新扫描 127 个公开文件，0 处新增主机/环境措辞 |
| [2026-12-20](2026-12-20/) | 零旗舰的周日：0.3B 线性记忆与 2B 引文守卫 | 0 个前沿开放/闭源 LLM 首发；可核查新开放研究模型 2 个：MoreL Flash 0.3B（HF 12-20 14:10 UTC+8，290,743,296 参数，20 层 = 10 delta-rule + 10 注意力；官方文案写 sliding-window 但源码实际 full causal attention；alpha floor 0.9、β=0.95、3-tap 局部卷积；4.54B token / 约 95.7% 提前停止 / 约 70 GPU 小时；fp16 555MiB / int4 MFQI 157MiB group64 4.5bpw；自写 Rust MoreLFlow CPU 引擎自报共享 4 核 36.4 tok/s、峰值 RSS 186MiB；MOL v1 权重许可；自报合成召回 93.3/93.3/92.9%（T16/64/128）与缺失 key 误答 2.9–3.6%，真实文本 seq4096 loss 6.4046 vs Transformer 6.4029 打平未超越；无标准 benchmark/独立评测）与 Nox Ember 4-2B Research Preview（HF 12-20 09:53 UTC+8，gated auto，2B from-scratch 医疗 QA；仓库 67 文件含 3.96GB BF16 权重 + 约 280MB 公共领域健康库/BM25 索引 + ember4/guard 代码；默认不写医疗散文、只引本地库并标来源，库无答案拒答；gating 元数据称独立评审发现自由写作 61.5% 错误/误导、引文仍约一半答非所问；AUP 要求保留 guard、不可用于医疗决策）；同日社区衍生/量化 ≥10 个（Helix-Chimera-29B-A3B、IteraCoder-27B-v2/4B-v2/35B-A3B、Honey 30B E8 12.50GiB、AitherCore、Ingot LXIII KL 0.03209、StarBurst-1220 1.5TB fp16 等，全部自报）与 ≥4 个社区从零小模型（MIND-1.0、Kawi-100M、concept-tree-140m、Wizard 17M）；闭源 0 新模型，仅 OpenAI Skydive Windows、Claude Quick Write、Anthropic 预训练限制争议/MITNC-1.0、Google SpannerCG 等产品/政策/工具；AA v5.1 快照：Helium 54.76、Muse Glimmer 1.5 30.96、Mistral 5 Flash 36.67、DeepSeek V4.1 Flash 37.67、Kimi K3.1 Pro 43，新模型均无 AA 条目；HN 焦点 compute.cheap 466 分与 Claude API 成本帖 944 分；含 delta-rule 记忆矩阵、20 层混合缓存、Ember 引文守卫、压缩体积与部署显存 5 组交互动画；清理 12-04/05/06 README 绝对路径 |
| [2026-12-19](2026-12-19/) | 四张开放权重卡，把 30B 塞进一张显卡 | 4 个新开放权重 LLM（0 从零基座）：Meta Muse Glimmer 1.5（29.6B dense 多模态、52 层 [Local×3, Global]、1M ctx、Apache 2.0、NVFP4 17.4GB / INT4 16.0GB / GGUF 15.69GB、QAD 掉分 1.3%/2.0% + DFlash-2、权重+1M KV 约 21.8–22.1 GiB、24GB→512K/32GB→1M；AA v5.1 31 为 50B 以下开放第一、Meta 表 v5.0.2 为 34；DeepSWE 74.1 自报；AA-Omniscience 准确率 21%/拒答 51%/幻觉 34%）、Prime Intellect INTELLECT-4（284B/13B MoE、MIT、DeepSeek-V4-Flash-Base 后训练、43 层 CSA/HCA、1M ctx、MXFP8 296.3GB、RL 1,130 步/456 B200/9.5 天、原生 RLM + Prime Agent、14 项自报均分 54.3%、Harness Tax 71.6%/66.7%/63.0%、无独立评测）、NVIDIA Nemotron-Labs Cascade-3-30B-A3B（31.58B/3B、52 层 23 Mamba+23 MoE+6 Attention、近 100 万环境 Cascade RL + MOPD、OpenMDW 1.1、BF16 63.2GB、KV 6 KiB/token、TB2.1 85.3、无报告/独立评测）与 LoyalAI Pack of Pups（Qwen4-35B-A3B 三元重训 35B/3B、Engram 20.5B、16.05GB vs BF16 111.04GB、平均保留 92%）；闭源 OpenAI GPT-Live-1.2（+ Quip，全双工语音+实时视频/屏幕共享、前端委派后端、speech_eagerness、41 音色/11 语言、$0.05/$0.07/$0.02 每分钟、AA S2S 88 #5/29、τ-Voice 89.1 #1、TTFA 1.40s、$7.50/h、系统卡首评 bio/chem High、18− gore 回退）；补录 12-18 日本 Noetra-110B/226B-A20B（从零 14T token、限日本国内法人非商用申请制）；Gemini Helium、Mistral 5、Muse Video 2 等为回声，Anthropic Rattle/政策为非 LLM；含 52 层混合注意力、DFlash-2 草稿、RLM 循环、Cascade Mamba-MoE、三元 Engram、全双工音视频时间线 6 组动画与部署显存计算器 |
| [2026-12-18](2026-12-18/) | Helium 接棒 Hydrogen，交互模型学会边聊边干活 | 闭源 Google Gemini Helium（adapted from Gemini 4 Hydrogen、1M 上下文、五档思考 minimal/low/medium/high/xhigh、$1.50/$7.50、AA II 55 xhigh = Claude Opus 5.5、$3.80/任务、幻觉 18%/minimal 59%、AA-Briefcase 1753/Presentation 1884）与 Thinking Machines Inkling Interaction（~410B/11.6B active、Perception Encoder + dMel 10Hz、200ms 微回合、fork 并行解码、美国限定 15×6 分钟 playground、AA S2S 厂商引 86.9/87.4 公开榜显示 87 并列）与 Meta Muse Realtime Voice 1.0（$0.02/min、200+ 音色、11 种验证语言、Fast Thinking + 后台委派、AA S2S 87、任务成功率 82.7%、$1.41/h）；12-18 当日 0 条新开源 LLM 基座，补录 12-17 的 Maincode Matilda Quokka 1（39.1B retrofit、Qwen3.8-27B 44 层 + Relay + Qwen3.6-27B 52 层、Apache 2.0、8,800 MI355X GPU-h、自报均分 88.1/SWE-verified 73.8/SWE-Pro 62.9）与 General Reasoning Relic-Y2K-20B-Chat（1999 知识截止、50 层 40 SWA+10 Full、Apache 2.0、base MMLU 54.5），以及非 LLM 嵌入模型 EmbeddingGemma for Biomedicine；Mistral 5（AA 页 40/36）、Gemini Live 1/Duplex 1、Seed 2.2、MiniMax M4/Hy4-Flash 平台上线、Meta DeFormer 等为回声；含思考档位/token 口径、Fork 并行解码、Muse 委派、Retrofit 拼接、时间锁与开源部署/显存估算动画 |
| [2026-12-17](2026-12-17/) | 一边开源 422B，一边让语音学会抢话 | Mistral 5 Flash / Nano Preview（NemoChonk、从零预训练、422.1B/24.1B 与 95.2B/6.7B MoE、512 选 10 + 1 共享、40/32 层 GDP + 12/8 层 DSA top-2048 稀疏 MQA、1M 上下文、MXFP4、3 流 wide residual、MTP3、Pixtral 视觉、与 NVIDIA Nemotron Coalition 联合预训练、修改版 MIT 带 $1B/MaaS 条款；厂商自报 AA 40.4/35.7，独立榜单未上线）与闭源 Google Gemini Live 1（GA、70+ 语言、131K/65K、token 计费、AA S2S 89.6 #3、任务成功率 95.8%）/ Gemini Live Duplex 1（首款全双工音视频、v1beta、英语优先、按分钟计费含静音、AA S2S 90.9 #1、LiveAV 72.8）；补录 12-16 豆包 Seed 2.2 Turbo（闭源 API、1024K、音频输入）；0 新闭源通用基座；混合层、512 选 10 路由、GDP Householder、3 流残差、MTP、全双工三轨时间线、LiveAV/AA 与语音成本计算器动画 |
| [2026-12-16](2026-12-16/) | 冻结 321B，只训 32 维 LoRA 与一次概率 | Perplexity Hydra 1 Flash（321B MoE、冻结 GLM-5.3-Flash、纯异步多智能体 RL、rank-32 LoRA、MIT、FP8-GPTQ、Rust harness；Vals 法律 v2 55.77% 开源第一、WANDR K=1→K=4 65.5→80.6%、InfoSeek 污染 raw 99.0% / strict 26.7%）与 Base Labs Nibbling（Inkling 2 Small 后训练 594B/17B、3 教师 + MOPD、输出 token 约 −35%、15 项 OOD 5 胜 10 负、非商用 gated）；闭源 Gemini Decision 2（AA 78.63 #2/34、256K 多模态、$0.10/M 输入、$0 输出、123ms，“79 并列第一”是四舍五入）与 Gemini Titanium（网安专用 7 项能力、Fairwind Beacon 受邀、$6/$30、无独立复现）；0 新通用基座，Qwen3.8-Flash-Next 实为 8 月旧模型；多智能体 RL、污染审计、MOPD、决策管线、概率阈值迁移与显存估算动画 |
| [2026-12-15](2026-12-15/) | 不写答案，只给每个选项的概率 | NVIDIA Nemotron 3.5 Decision 8B（8.49B、34 层双向、128K、BF16 17.00GB / NVFP4 7.09GB、OpenMDW 1.1、accuracy/throughput 两种布局、vLLM/SGLang/llama.cpp/NIM）与 InternLM Sage-Decision-1.5（0.8B–27B、Apache 2.0、16 层双向全注意力 + 48 层因果 Gated DeltaNet、32K 硬上限、1,203 选项、温度校准）；两条均为不调用 generate() 的决策模型；闭源 0 新基座，OpenAI Skydive / Google Gemini Agent / 韩国 Everyone's AI 为产品/服务，DeepSeek 1214 / SenseNova 6.9 / MiniMax M4 Highspeed 为 12-14 回声；AA 66 / BenchLeader #19/33 / HF Full 56.53 与 Sage 自测 73.76；决策管线、mask 布局、64 层混合注意力、评测与显存阶梯动画 |
| [2026-12-14](2026-12-14/) | 763B 的便宜档，把墙钟时间砍掉 | DeepSeek-V4.1-Flash-1214 开放权重（763B 总参 / 8B prefill / 16B decode、1M ctx、MIT、510.3GB、NVIDIA + 昇腾 950DT 联合训练、并行工具调用、CUA、890 B/token KV、196B Engram、DSpark）；SLM4ALL-v1 135M Apache 2.0 社区小模型；闭源 0 新旗舰，GPT-6.3 Astra 12-11 回声与体验渠道；CED、CSA2 层级索引、Engram、mHC/DSpark、并行工具墙钟、Pareto 与成本计算器动画；全网评测反馈、安全争议与通用部署环境 |
| [2026-12-13](2026-12-13/) | 0.65B 激活，整条训练线开源 | Bienenelfe-Mini 开放研究 MoE（11.9B 总参 / 0.65B 激活、50 层、384 选 6 + shared、40 SWA + 10 full NoPE、256K→1M、全阶段 checkpoint、Apache 2.0、研究用途）；Defender-1.0-27B 网安 agent（Qwen3.8-27B、262K、内部 81.46%、无 LICENSE）；GPT-6.3 Astra 首个完整可用日与闭源渠道；MoE 路由、混合注意力、训练流水线、OPD 与量化损失动画 |
| [2026-12-12](2026-12-12/) | 旗舰卖 24 小时，基座把 12 层跑三遍 | GPT-6.3 Astra 闭源旗舰（persistent 24h、原生音视频、AA 64、$6.13/任务、Cyber Critical）；Inkling 2 Mini Base 开放循环 MoE（26.4B、24 层跑 48 层、5.4B 激活、20GB、Apache 2.0）；24 小时预算动画、24→48 层循环与 8/128 专家路由动画、全网评测与通用环境清单 |
| [2026-12-11](2026-12-11/) | 第一个“全开放”的 IMO 奖牌模型 | FM-Pochi-32B 全栈开放 IMO 铜牌、ZAYA1.5 自投机扩散解码、BİLGE、Kanana-2-o、MiniMax MIM 分级发布；证明搜索预算实验与部署环境 |
| [2026-12-10](2026-12-10/) | 没有新旗舰，模型开始长在场景里 | Grafana O11y-1 Flash 27B 可观测性模型、Gavel-1 决策头、Gemini Transcribe 1/Live 1 闭源语音模型、MiMiMo 700B 循环 MoE、LoRA/KL 与 47→69 层动画、o11y-bench/JudgeBench/AISI 评测、部署环境清单 |
| [2026-12-09](2026-12-09/) | 没有旗舰，只有两把手术刀 | LingDT 7.9B/1.3B 非自回归决策/抽取、BerryLM OS 18.3B/3.2B KDA 混合 MoE、Block AttnRes、15 项胜负图、MERA/RU Arena、MiniMax M4 权重延迟、闭源体验渠道 |
| [2026-12-08](2026-12-08/) | 560B 的 MIT，与收紧的开放 | Ling-3.2-flash 560B/25B MIT 开放权重、7:1 KDA/Gated MLA 动画、Sigma 16 维连续扩散、Cascade 五阶段 RL、HappyWan/Copilot Fusion 与 AA 评测 |
| [2026-12-07](2026-12-07/) | 发布表清零，记忆表在膨胀 | 发布审计（当天 0 frontier 首发、P3GPT 旧权重新 PR）、0GM-2.0 CMSA 120M 记忆、FLUNG 8B 并行去噪、Sico-GUI、P3GPT 部署档位、闭源入口与证据阶梯 |
| [2026-12-06](2026-12-06/) | 静默日：没有新模型，只有注意力在追赶 | 发布审计（当天 0 frontier 首发）、Lyra-326M 二次爆红、Gemini 4 Neon 100T tokens、M4 Harness 将开源、OpenAI/Anthropic 密码学声明、Qwen4/M4 结构补课、浏览器 RAG |
| [2026-12-05](2026-12-05/) | 开源落地日，闭源静默时 | Qwen4-35B-A3B 权重落地、MiniMax M4 API、MedGemma 2、Decagon Arcus、Qwen4 GDN/QSA/PLE 动画、M4 MSA2/MFlashKV 动画 |
| [2026-12-04](2026-12-04/) | 2.74T 与 35B 同日：两种“开放” | MiniMax M4、Qwen4-35B-A3B、星辰 Xing4.1-Preview、MiniCPM5、M4 系统级 co-design、Qwen4 混合架构 |

## 每份日报包含

1. **发布审计**：当天真正首发的模型、被误传的“新模型”、未确认传闻。
2. **开源可玩性**：权重体积、量化档位、显存阶梯、运行时支持、最小可跑命令。
3. **闭源体验**：官方入口、价格、免费层、地区限制、第三方路由风险。
4. **评测全景**：厂商自测 vs 独立评测、成本/任务、harness 差异、社区反馈。
5. **技术深潜**：结构图、可播放/单步 SVG 动画、训练/推理流程、失败账本。
6. **选型建议**：按内存、任务、合规给出可执行结论。
7. **来源与事实核查**：官方 / 独立 / 社区分开标注，日期纠错，传闻保留但标注。

## 方法

- 优先使用官方博客、模型卡、技术报告、GitHub 和独立评测（Artificial Analysis、LMArena、Terminal-Bench、BenchLeader、llm-stats、Vals）。
- 厂商自测数字与第三方复现分开标注；不把厂商 benchmark 当作独立事实。
- 发布日以官方 blog/模型卡、权重/API 首次公开可用为准；HF 仓库创建时间只作预置证据，媒体报道日只作“注意力日期”。
- 开源模型给通用硬件/运行时要求，不写任何特定机器的可行性判断。
- 传闻保留在正文并标注“未确认”，不用传闻填空。

## 本地打开

```bash
git clone https://github.com/Xingkai98/llm-radar.git
cd llm-radar
xdg-open index.html
# 或
python3 -m http.server 8000
```

## 免责声明

本仓库是公开信息整理与技术分析，不构成采购、投资或安全建议。厂商自测数字未经独立复现；模型许可、价格、地区可用性以官方页面为准；所有“传闻”均已标注，不应作为事实引用。
