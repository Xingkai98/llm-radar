#!/usr/bin/env python3
"""Minimal CPU smoke test for Precious3GPT (89M). Model code is imported from
the downloaded snapshot at ./p3gpt; this script stays outside that directory."""
import json
import os
import resource
import sys
import time

import torch

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(HERE, "p3gpt")
sys.path.insert(0, MODEL_DIR)

from transformers import AutoTokenizer  # noqa: E402
import transformers.models.llama.modeling_llama as _llama  # noqa: E402

# MPT's vendored code imports Llama rotary classes removed in newer transformers.
# This model has rope=False, so stubs are enough for CPU inference.
for _name in (
    "LlamaDynamicNTKScalingRotaryEmbedding",
    "LlamaLinearScalingRotaryEmbedding",
    "LlamaRotaryEmbedding",
):
    if not hasattr(_llama, _name):
        class _Stub(torch.nn.Module):
            def __init__(self, *a, **k):
                super().__init__()
        _Stub.__name__ = _name
        setattr(_llama, _name, _Stub)

from precious3_gpt_multi_modal import Precious3MPTForCausalLM  # noqa: E402

# The shipped config pins init_device=cuda; rewrite a CPU copy of the config.
with open(os.path.join(MODEL_DIR, "config.json"), encoding="utf-8") as f:
    cfg = json.load(f)
cfg["init_device"] = "cpu"
cfg["torch_dtype"] = "float32"
cfg_path = os.path.join(HERE, "p3gpt_cpu_config.json")
with open(cfg_path, "w", encoding="utf-8") as f:
    json.dump(cfg, f)

t0 = time.time()
tok = AutoTokenizer.from_pretrained(MODEL_DIR, trust_remote_code=True)
t1 = time.time()
model = Precious3MPTForCausalLM.from_pretrained(
    MODEL_DIR,
    config=cfg_path,
    torch_dtype=torch.float32,
    low_cpu_mem_usage=True,
)
model.eval()
t2 = time.time()
n_params = sum(p.numel() for p in model.parameters())

prompt = (
    "[BOS]<age_group2diff2age_group><tissue>whole blood </tissue>"
    "<cell></cell><efo></efo><datatype>expression </datatype><drug></drug>"
    "<dose></dose><time></time><case>70.0-80.0 </case><control></control>"
    "<dataset_type></dataset_type><gender>m </gender><species>human </species><up>"
)
ids = tok(prompt, return_tensors="pt")["input_ids"]
print("prompt_tokens", ids.shape[-1], "vocab", len(tok))

# One forward pass, then greedy decode 8 tokens to measure per-token latency.
with torch.no_grad():
    t3 = time.time()
    out = model.forward(input_ids=ids)
    logits = out[0] if isinstance(out, tuple) else out.logits
    t4 = time.time()
    cur = ids
    gen = []
    for _ in range(8):
        nxt = logits[0, -1].argmax(-1, keepdim=True)
        gen.append(int(nxt))
        cur = torch.cat([cur, nxt.view(1, 1)], dim=-1)
        logits = model.forward(input_ids=cur)[0]
    t5 = time.time()

print(json.dumps({
    "params_m": round(n_params / 1e6, 2),
    "load_s": round(t2 - t1, 2),
    "prompt_tokens": int(ids.shape[-1]),
    "prefill_s": round(t4 - t3, 3),
    "decode_8_tokens_s": round(t5 - t4, 3),
    "tok_per_s": round(8 / (t5 - t4), 2) if t5 > t4 else None,
    "peak_rss_mb": round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024, 1),
    "generated_token_ids": gen,
    "generated_text": tok.decode(gen),
}, ensure_ascii=False, indent=2))
