# Precious3GPT CPU smoke test

This directory contains the script and result for the 2026-12-07 report's local test.
Model weights are **not** committed; download them via Hugging Face:

```bash
cd local-test
python3 -m venv --system-site-packages .venv
.venv/bin/pip install "transformers==4.57.6" einops sentencepiece
HF_ENDPOINT=https://hf-mirror.com .venv/bin/python - <<'PY'
from huggingface_hub import snapshot_download
snapshot_download("insilicomedicine/precious3-gpt-multi-modal", local_dir="p3gpt")
PY
HF_HUB_OFFLINE=1 .venv/bin/python run_p3gpt.py
```

The snapshot is ~171MB. `run_p3gpt.py` stays outside `p3gpt/` so the model
repo's Python files are never the interpreter's working directory.

Caveats: the official config pins `init_device=cuda`; the script rewrites a CPU
config and stubs a Llama rotary class removed by newer transformers. The model
has `rope=false`, so the stub is not used in the forward pass.
