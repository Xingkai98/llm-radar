# 本机可行性审计 · 2026-12-08

环境：4 vCPU、7.4GB RAM（采集时 available ~3.8GB）、4GB swap、无 GPU、15GB 可用磁盘、llama.cpp build 375（CPU）。

## 1. 今天的大模型：全部不可行

| 模型 | 权重 | 本机判定 | 原因 |
|---|---|---|---|
| Ling-3.2-flash | 575GB FP8；~290GB Q4 估算 | 不可 | 磁盘/内存/GPU 都差一个数量级以上 |
| Xing4.1-Preview | ~570GB BF16；~143GB NVFP4 | 不可 | 多卡级 |
| Qwen4-35B-A3B | 33–36GB Q4 | 不可 | 权重超过 RAM 4–5 倍 |
| Sigma-8B | ~17GB BF16 | 不可 | CUDA bf16 + 自定义代码；无 CPU/GGUF |
| Cascade-8B | 5.0GB Q4 / 3.37GB IQ3 | 理论边缘 | Q4 运行约 6.8GB；7.4GB 需极限腾内存 |

## 2. 下载测试

尝试从 HF 镜像下载 `bartowski/nvidia_Nemotron-Cascade-8B-GGUF` 的 IQ3_XXS（3.37GB）：

```bash
curl -sSL "https://hf-mirror.com/bartowski/nvidia_Nemotron-Cascade-8B-GGUF/resolve/main/nvidia_Nemotron-Cascade-8B-IQ3_XXS.gguf?download=true" -o cascade-8b-iq3xxs.gguf
```

采集窗口内只到 ~69MB（约 1.1MB/s），未完成；已停止，未提交权重。因此本报告没有 Cascade 的实测 tok/s，只给内存/运行时推算。

## 3. 4B Q2 基线（有实测）

为了给“7.4GB 能干什么”一个锚点，用已有的 MedGemma 2 E4B Q2（3.5GB）跑 24-token 冒烟：

```bash
llama-cli -m /root/models/medgemma-2-E4B-it-UD-Q2_K_XL.gguf \
  -c 2048 -n 24 -t 4 --temp 0 --no-warmup -st \
  -p "Answer in one short sentence: what is 2+2?"
```

结果：

- 峰值 RSS：3.47GB
- Prompt：1.0 t/s
- Generation：0.2 t/s
- 总耗时：4 分钟（24 token）
- 输出：`<unused32>` × 24；MedGemma 是医疗多模态模型，纯文本输入缺少图像/模板，输出不可用。

结论：即使 4B Q2，本机也只适合“能不能加载”的冒烟，不适合交互；7.4GB 跑 8B Q4 会非常紧，跑今天的大模型没有现实路径。

## 4. 如果要继续

- Cascade-8B IQ3/Q4：先确保磁盘 ≥5GB、关闭浏览器/桌面，用 2K ctx、`-t 3`，接受 swap。
- Sigma-3B：需要 12GB 级 NVIDIA GPU + CUDA bf16，不能在本机。
- Ling/Xing4.1/Qwen4：租 8×141GB / 48GB GPU，或直接用 API。
