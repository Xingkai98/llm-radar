# Lyra-326M 本机实测

测试日期：2026-12-07 03:00 UTC（报告窗口 2026-12-06 之后）
测试对象：`luka0x12/Lyra-326M-Instruct`（2026-12-02 发布，CC BY-NC 4.0 权重）
测试目的：回答“当前 4 vCPU / 7.4GiB / 无 GPU 的环境到底能不能跑一个真实 LLM”。

## 环境

| 项目 | 值 |
|---|---|
| CPU | 4 vCPU |
| RAM | 7.4 GiB（测试时可用约 4.6 GiB） |
| GPU | 无 |
| Disk | 28 GiB free |
| Python | 3.12 |
| PyTorch | 2.15.0+cpu |
| 权重 | `model.safetensors` 652,342,120 bytes（BF16，652MB） |
| 推理 | 仓库自带 `model.py` + `chat.py`，greedy decode，无 KV cache 复用（每 token 全量前向） |

## 复现命令

```bash
# 1. 权重（652MB）
git clone https://huggingface.co/luka0x12/Lyra-326M-Instruct
cd Lyra-326M-Instruct

# 2. 依赖
python3 -m venv .venv
. .venv/bin/activate
pip install torch sentencepiece safetensors numpy

# 3. 对话
python chat.py
```

本次实测使用独立脚本加载 `model.py`/`lyra_tokenizer.py`，以便记录 prefill、生成吞吐和峰值 RSS。仓库原版 `chat.py` 在 CPU 上同样可运行，只是没有 benchmark 输出。

## 结果

| 任务 | Prompt | Prefill | 生成 32 tokens | 吞吐 | 输出（截断） |
|---|---|---|---:|---:|---|
| 事实 | `The capital of France is` | 1.71s | 32.93s | 0.97 tok/s | “The capital of France is the city of Paris. The capital of the United States is the city of Washington, D.C…” |
| 科学 | `Explain in one sentence why the sky is blue.` | 1.70s | 28.47s | 1.12 tok/s | “The sky is blue because of a process called Rayleigh scattering…” |
| 代码 | `Write a Python function that adds two numbers.` | 1.59s | 28.53s | 1.12 tok/s | “def add(x, y): return x + y Title: \"Multiplication of Two Numbers\"…” |

- 模型加载：9.40s（冷启动首轮曾 11.96s）。
- 峰值 RSS：2,095 MiB（约 2.1 GiB），包含 PyTorch、权重、tokenizer 和激活。
- `torch` 线程默认使用多核；`/usr/bin/time -v` 显示 147% CPU 利用率，说明不是单线程瓶颈。
- 首轮 24-token 冷启动测试为 0.50–0.70 tok/s；预热后稳定在 0.97–1.12 tok/s。报告采用预热后的 32-token 数字。
- 代码任务出现了小模型典型的“跑题”伪影：函数定义正确，但随后开始生成无关的 “Title: Multiplication of Two Numbers”。

## 结论

1. **能跑，但不能生产。** 326M dense + 2.1GiB RSS 在这台机器上可以加载、可以对话；1 tok/s 意味着 200 token 的回答约 3–4 分钟。
2. **价值在管线，不在权重。** Lyra 的架构、训练脚本、SFT、失败账本都是可读的；权重本身没有标准 benchmark，事实性不可靠。
3. **不要用“能加载”冒充“能使用”。** Qwen4 最小 3-bit resident 17–19GB、MiniCPM5 Q4 9.12GB，都超过本机 7.4GB 物理内存；M4 FP4 约 1.37TB，完全不在同一数量级。

## 边界

- 只测了 Instruct checkpoint，未测 base。
- 只测了 greedy decode，未测采样/top-k/重复惩罚对速度的影响。
- 没有 GGUF/llama.cpp 版本；自定义 QK-norm、learned absolute position、自定义 tokenizer 需要专门移植。
- 数字只代表本机、本版本 PyTorch、本权重；不代表 Lyra 在其他硬件上的表现。
- Lyra 权重为 CC BY-NC 4.0，不可商用；代码为 Apache 2.0。
