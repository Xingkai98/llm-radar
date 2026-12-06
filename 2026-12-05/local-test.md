# 本机实测日志

## 环境

```
CPU:  4 vCPU Intel Xeon Platinum (KVM)
RAM:  7.4 GiB
GPU:  none
Disk: 35 GiB free
OS:   Linux 6.8.0-147-generic x86_64
llama.cpp: b375-51ca9dd (local CPU build, /root/code/cpp-llm-engine/llama-src/build-cpu)
源码时间: 2026-09-26（早于 MedGemma 2 发布约 2 个月）
```

## MedGemma 2 E4B · Q2_K

- 文件：`unsloth/medgemma-2-E4B-it-GGUF` → `medgemma-2-E4B-it-UD-Q2_K_XL.gguf`（3.46 GiB）
- 下载：hf-mirror + aria2c/curl 多连接；最终文件 3,717,111,008 bytes
- 加载：成功；RSS ~3.95 GiB
- 推理：prompt 3.0 t/s，generation 0.5 t/s
- 输出：连续 `<unused32>` token，不可用

## MedGemma 2 E4B · Q4_K_M

- 文件：`ggml-org/medgemma-2-E4B-it-GGUF` → `medgemma-2-E4B-it-Q4_K_M.gguf`（5.65 GB）
- 加载：成功；RSS ~5.0 GiB
- 推理：prompt 1.2 t/s，generation 0.6 t/s
- 输出：同样是连续 `<unused32>` token，不可用

命令：

```bash
llama-cli -m medgemma-2-E4B-it-Q4_K_M.gguf \
  --chat-template gemma \
  -sys "You are a helpful medical AI assistant. Answer in one short sentence." \
  -p "What is MedGemma 2?" -n 24 -t 2 -c 512 -b 32 -ub 32 \
  --temp 0 -st --simple-io --no-warmup --perf
```

## 判断

Q2 和 Q4 都加载成功、都输出退化，说明不是量化问题，而是**本地 llama.cpp b375（2026-09 源码）对 Gemma 4 E4B 的 shared-KV / per-layer embedding 支持不完整**。MedGemma 2 发布于 2026-12，晚于该源码约 2 个月；需要更新 llama.cpp 到包含完整 `gemma4` 支持的版本后重试。

## 结论

| 模型 | 本机可运行？ | 原因 |
|---|---|---|
| Qwen4-35B-A3B | 否（实用意义） | 最小 3-bit resident 17–19GB；Q4 文件 36GB；RAM 7.4GB |
| MiniMax M4 | 否 | 2.74T；FP4 ~1.37TB；无权重 |
| MedGemma 2 26B | 否 | BF16 ~58GB；需 80GB GPU |
| MedGemma 2 E4B | 仅“能加载” | 4–5GB 可塞进 7.4GB；但当前 llama.cpp 工具链输出退化 |
| Prelude 9B / Molmo 3 4B | 勉强 | Q4 ~5.5GB / 16GB GPU；CPU 可慢跑 |
