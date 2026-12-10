> 工作笔记，部分条目在写作过程中已被更正；最终结论以 index.html 与 README.md 为准。

# Research notes — LLM releases 2026-12-04

## MiniMax M4
- Released 2026-12-03/04. Official blog: https://www.minimax.io/blog/m4
- Tech report: https://github.com/MiniMax-AI/MiniMax-M4 (docs/MiniMax_M4_Technical_Report.pdf, 78 pp)
- 2.74T total / 66B active MoE, 68 attention layers, 384 routed experts (top-4) + 1 shared, 1M context, native multimodal, 631M ViT.
- MSA2: KV-sharing MQA (128 Q heads -> 1 shared KV head, dim 256, values only 192 non-rotary dims), block-sparse 16-token blocks, k=128 blocks (2048 tokens), indexer 16 Q heads / 1 shared K head dim 128, 4x key compression via learned pooling, indexer lookahead m=2. KV cache 4x smaller than MSA; prefill +4.48x, decode +8x FP8.
- MFlashKV: cold KV on SSD, hot blocks/indices in HBM; 16-token block * 256 dim * 1 byte = 4KiB page alignment; GPU-driven async I/O, no polling kernel; overlap via lookahead. 1M context => 65,536 candidates, 16-bit block IDs.
- Multimodal: dynamic res multiples of 28; 2x14x14 spatiotemporal patch; 2-frame temporal merge; 2x2 spatial merge; 4x image / 8x video token reduction; 3D RoPE 26 dims/axis of 80.
- Training: Muon (matrix params) + AdamW (embeddings/LM head/ViT); per-head QK-Norm; QAT from 1M mid-training, FP4 block-scaled routed experts, FP8 attention/shared experts; MTP + 5-layer DSpark draft; 1M context via YaRN.
- Post-training: 28 domain RL experts in parallel; MOPD multi-teacher on-policy distillation to one model; CISPO; RL = 20-21% of pretraining compute; mid-training 20%; MSynth task synthesis; Forge infra; claims non-saturating RL gains.
- Benchmarks (Table 2, selected): FrontierCode-AA 2.0 33.0 (Kimi 25.5, DeepSeek 28.2, GLM 21.6, Claude Opus 5.5 46.9/48.8 Fable, GPT-6.2 Sol 44.4, Gemini 4 Neon 44.4); Terminal Bench 4.1 56.6 (Kimi 68.2); SWE-Marathon 44.0 (Kimi 39.2, Opus 72.5); OSWorld v2.1 80.0 (Opus 81.8); Agent Arena 1194 (Opus 1350); Finance Agent v2 66.7 (Opus 67.9); 27/30 open-weight SOTA.
- Pricing: $0.80/M input, $3.10/M output, $0.05/M cached input. API platform.minimax.io; MiniMax Code code.minimax.io; M Plan.
- Weights: "soon", pending internal + third-party safety evals; open-weight but license TBD. Cyber edition restricted.
- Hardware: Huawei Ascend 950DT (144GB HBM, 4TB/s, 13% GB300 FP4 compute), T-Head Zhenwu M890; 1,589 tok/s/chip at 100 tok/s/user, ~3x Kimi K3.1 on GB300.
- Limitations (report §7): gap to frontier proprietary; effort/token allocation; computer-use slower than human; 3D/video realism; science breadth; teacher conflicts in MOPD.

## Qwen4-35B-A3B
- Released 2026-12-04. HF: https://huggingface.co/Qwen/Qwen4-35B-A3B (Apache 2.0)
- HF blog: https://huggingface.co/blog/qwen4 ; vLLM: https://vllm.ai/blog/2026-12-04-qwen4-35b-a3b
- 35B main + 20.5B PLE + 2B MTP (~56-57B stored), 3.8B active (Qwen says 3B in card). 40 layers = 10 x [3 x (Gated DeltaNet -> MoE) + 1 x (Qwen Sparse Attention -> MoE)]. Hidden 2048. MoE 256 routed, 8 routed + 1 shared, expert width 512.
- GDN: 32 V heads, 16 QK heads, head dim 128, conv kernel 4, fixed-size state, no KV cache (30 layers).
- QSA: 16 Q heads, 2 KV heads, dim 256, RoPE 64; indexer MQA 4 Q heads + 1 shared K head dim 128; 4-token blocks averaged; top 512 blocks = 2048 tokens + incomplete block; only 10 layers keep KV; NVFP4 KV.
- Gated residual: 4 streams, rank-256 low-rank mixer, elementwise gates.
- PLE: 10M bigram/trigram entries, 512 shards, each token reads 16 rows (8 bigram + 8 trigram), dilated depthwise conv kernel 4, layer 2.
- MTP: 1 layer, 3 draft tokens.
- Sizes: BF16 113.68GB total; FP8 39.7GB model + 20.5GB n-gram table; BF16 72.7GB + 41GB; GGUF Q2_K 27.86GB, Q4_K_M 32.90GB (+mtp 1.07GB + mmproj 0.61GB), Q8_0 49.0GB; 3-bit Unsloth ~18GB.
- KV: 8GiB NVFP4 per 1M context (vs 80GiB BF16 full attention).
- vLLM: 514 tok/s single request on B300 FP8, 2.25 accepted MTP tokens/step; 4 concurrent 336 tok/s each; 32 concurrent 151 tok/s each, TPOT 1.9ms, TTFT 46ms. 1M context on one GPU with PLE in host memory. GB200 RL rollout 6,322 tok/s BI on (92.7%).
- Benchmarks: DeepSWE 61.8 vs Qwen3.8-Flash-Next 58.7 vs Qwen3.8-27B 42.2; Terminal Bench 4.1 21.2 vs 24.2; FrontierCode 16.1 vs 27.1; NL2Repo 51.7 vs 48.1; Work360 42.9 vs 43.7; APEX 59.0 vs 61.0; AA-Briefcase 1486 vs 1567; Automation 57.9 vs 55.9; HealthBench 47.4 vs 34.8; GPQA 86.9 vs 91.7; Chartography 27.8 vs 24.6; VideoIndex 52.9 vs 51.4. Inkling2 Mini in grey.
- Artificial Analysis 25 (search claim, needs independent confirmation).
- Qwen Cloud: $0.06/M input, $0.36/M output, 95% cache discount (search claim).
- Day-0: transformers, vLLM, SGLang, llama.cpp, Ollama, MLX, Unsloth, TokenSpeed, LiteRT-LM.

## Other releases (pending agent verification)
- Gemini 4 family (Neon/Carbon/Hydrogen, Live) — Dec 4, 2026?
- Google MedGemma 2 — 26B-A4B MoE + E4B, open medical.
- China Telecom Xing4.1-Preview — 285B total/17B active, Dec 4.
- OpenBMB MiniCPM5-15B-A2.5B — on-device, open.
- Amazon Ergo — ~1.1T open-weight MoE, 55B active, 1M context, Dec 1 re:Invent.
- OpenAI GPT-6.2 Astra/Sol — unverified aggregator claim.
- Mistral Crashtral, Salesforce SOV-Omni-1-Mini, Baidu PaddleOCR-VL-1.8 — minor.

## Current host
- Deployment sizing is derived from weight footprint and quant tiers; no specific host is recorded.
- No API keys. HF mirror throughput ~1.2MB/s (33GB ~7.6h).
- Verdict: cannot run Qwen4-35B-A3B any quant (min 27.9GB > RAM, disk); cannot run M4. Can run tokenizer/config inspection, API clients, hosted chat.
