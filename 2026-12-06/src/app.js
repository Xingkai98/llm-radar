/* ==========================================================================
   LLM Radar 2026-12-06 — interactions & self-contained animations
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVGNS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, text) {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- tooltip ---------- */
  const tooltip = document.createElement('div');
  tooltip.className = 'tooltip';
  document.body.appendChild(tooltip);

  function showTip(target, x, y) {
    const text = target.getAttribute('data-tip');
    if (!text) return;
    tooltip.textContent = text;
    tooltip.classList.add('show');
    const pad = 14;
    const rect = tooltip.getBoundingClientRect();
    let left = x + pad;
    let top = y + pad;
    if (left + rect.width > window.innerWidth - 8) left = x - rect.width - pad;
    if (top + rect.height > window.innerHeight - 8) top = y - rect.height - pad;
    tooltip.style.left = Math.max(8, left) + 'px';
    tooltip.style.top = Math.max(8, top) + 'px';
  }

  function hideTip() { tooltip.classList.remove('show'); }

  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]');
    if (t) showTip(t, e.clientX, e.clientY);
  });
  document.addEventListener('mousemove', (e) => {
    const t = e.target.closest('[data-tip]');
    if (t) showTip(t, e.clientX, e.clientY);
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('[data-tip]')) hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target.closest('[data-tip]');
    if (t) {
      const r = t.getBoundingClientRect();
      showTip(t, r.left + r.width / 2, r.top);
    }
  });
  document.addEventListener('focusout', hideTip);

  /* ---------- reveal ---------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- progress + active nav ---------- */
  const progress = $('#progress');
  function onScroll() {
    const h = document.documentElement;
    const max = h.scrollHeight - window.innerHeight;
    const p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    if (progress) progress.style.width = p.toFixed(2) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.nav-links a');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
      });
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
    sections.forEach((s) => navIO.observe(s));
  }

  /* ---------- animation registry ---------- */
  const anims = {};

  function makeAnim(id, opts) {
    const root = document.getElementById(id);
    if (!root) return null;
    let timer = null;
    let playing = false;
    let userPaused = false;
    let index = 0;

    function setPlaying(v) {
      playing = v;
      const btn = root.querySelector('[data-act="play"]');
      if (btn) {
        btn.textContent = v ? '暂停' : '播放';
        btn.setAttribute('aria-pressed', String(v));
      }
    }

    function tick() {
      try {
        index = opts.tick(index);
      } catch (err) {
        /* keep page alive */
      }
    }

    function play() {
      if (playing) return;
      if (reduceMotion) { tick(); setPlaying(false); return; }
      setPlaying(true);
      timer = window.setInterval(tick, opts.interval || 1200);
    }

    function pause() {
      if (timer) window.clearInterval(timer);
      timer = null;
      setPlaying(false);
    }

    function step() {
      pause();
      userPaused = true;
      tick();
    }

    function reset() {
      pause();
      userPaused = false;
      index = 0;
      if (opts.reset) opts.reset();
    }

    const scope = root.closest('.card, .chart-card, .anim-stage, .train-stage, .cache-stage, .swarm-stage, .rag-stage') || root;
    scope.querySelectorAll('[data-act="play"]').forEach((b) => b.addEventListener('click', () => {
      if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); }
    }));
    scope.querySelectorAll('[data-act="step"]').forEach((b) => b.addEventListener('click', step));
    scope.querySelectorAll('[data-act="reset"]').forEach((b) => b.addEventListener('click', reset));

    if ('IntersectionObserver' in window && !reduceMotion) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !userPaused && !playing) play();
          if (!entry.isIntersecting && playing) pause();
        });
      }, { threshold: 0.18 });
      io.observe(root);
    }

    if (opts.reset) opts.reset();
    anims[id] = { play, pause, step, reset, root };
    return anims[id];
  }

  /* ======================================================================
     1. Lyra flow
     ====================================================================== */
  (function lyraFlow() {
    const root = $('#lyra-flow');
    if (!root) return;
    const stages = [
      ['Token IDs', '输入文本先被 SentencePiece 切成 16,384 词表里的 ID；5 个保留 ID 分别表示 unk/bos/eos/user/assistant。1,024 token 是硬上限。'],
      ['Token + Position Embedding', 'token embedding 与 learned absolute position embedding 相加。Lyra 没有用 RoPE，而是学出来的 1,024 个位置向量——简单，但不能外推。'],
      ['24 × Transformer Block', '每层先 RMSNorm，再进 attention：Q/K 各自做 per-head RMSNorm（QK-norm），防止 logits 爆炸；残差加回后再 RMSNorm，进 SwiGLU：SiLU(xW1) ⊙ (xW2) → W3。每个分支更新都乘以 1/√24，控制 24 层残差流的方差。'],
      ['Final RMSNorm', '最后一层 RMSNorm 把残差流归一化，准备映射到词表。'],
      ['Tied LM Head', 'lm_head 与 token embedding 共享权重（326M 是 tied 后的数字）；输出 16,384 维 logits，采样下一个 token。']
    ];
    const nodes = $$('.flow-node', root);
    const title = $('#lyra-stage-title');
    const body = $('#lyra-stage-body');

    function render(i) {
      nodes.forEach((n, k) => n.classList.toggle('active', k === i));
      title.textContent = stages[i][0];
      body.textContent = stages[i][1];
    }

    makeAnim('lyra-flow', {
      interval: 1700,
      tick(i) {
        const next = (i + 1) % stages.length;
        render(next);
        return next;
      },
      reset() { render(0); }
    });
  })();

  /* ======================================================================
     2. QK-norm toggle
     ====================================================================== */
  (function qkToggle() {
    const btn = $('#qk-toggle');
    if (!btn) return;
    let on = false;
    const before = $('#qk-before');
    const after = $('#qk-after');
    btn.addEventListener('click', () => {
      on = !on;
      before.setAttribute('opacity', on ? '.25' : '1');
      after.setAttribute('opacity', on ? '1' : '.25');
      btn.textContent = on ? '回到 QK-norm 前' : '切换 QK-norm';
    });
  })();

  /* ======================================================================
     3. Lyra training animation
     ====================================================================== */
  (function lyraTrain() {
    const root = $('#lyra-train');
    if (!root) return;
    const curve = $('#tr-curve');
    const dot = $('#tr-dot');
    const anno = $('#tr-anno');
    const stepEl = $('#tr-step');
    const tokEl = $('#tr-tokens');
    const lossEl = $('#tr-loss');
    const phaseEl = $('#tr-phase');
    let totalLen = 900;
    try { totalLen = curve.getTotalLength() || 900; } catch (e) { totalLen = 900; }
    curve.style.strokeDasharray = String(totalLen);
    curve.style.strokeDashoffset = String(totalLen);

    function lossAt(p) {
      if (p < 0.15) return 9.704 - (9.704 - 4.4) * (p / 0.15);
      if (p < 0.35) return 4.4 - (4.4 - 3.0) * ((p - 0.15) / 0.2);
      if (p < 0.7) return 3.0 - (3.0 - 2.55) * ((p - 0.35) / 0.35);
      return 2.55 - (2.55 - 2.3213) * ((p - 0.7) / 0.3);
    }

    function render(p) {
      p = Math.max(0, Math.min(1, p));
      const step = Math.round(p * 195312);
      stepEl.textContent = step.toLocaleString('en-US');
      tokEl.textContent = (step * 32768 / 1e9).toFixed(2) + 'B';
      lossEl.textContent = lossAt(p).toFixed(3);
      let phase = 'uniform guess';
      if (p >= 0.15) phase = 'syntax emerges';
      if (p >= 0.28) phase = 'drunk phase';
      if (p >= 0.5) phase = 'fact binding';
      if (p >= 0.9) phase = 'converged';
      phaseEl.textContent = phase;
      curve.style.strokeDashoffset = String(totalLen * (1 - p));
      try {
        const pt = curve.getPointAtLength(totalLen * p);
        dot.setAttribute('cx', pt.x);
        dot.setAttribute('cy', pt.y);
      } catch (e) { /* noop */ }
      if (p < 0.1) anno.textContent = 'ln(16384) = 9.704';
      else if (p < 0.35) anno.textContent = '~1.5B tokens：法国首都是卢森堡';
      else if (p < 0.7) anno.textContent = '事实开始绑定，loss 仍抖';
      else anno.textContent = '2.3213 nats / ppl 10.19';
    }

    makeAnim('lyra-train', {
      interval: 120,
      tick(i) {
        const next = i + 1;
        if (next > 70) { render(1); return 70; }
        render(next / 70);
        return next;
      },
      reset() { render(0); }
    });
  })();

  /* ======================================================================
     4. Implicit cache demo
     ====================================================================== */
  (function cacheDemo() {
    const root = $('#cache-demo');
    if (!root) return;
    const blocks = $$('.cache-block', root);
    const hitEl = $('#cache-hit');
    const bar = $('#cache-bar');
    const costEl = $('#cache-cost');
    const note = $('#cache-note');
    const rounds = [
      { hit: 0, cost: 0.078, msg: '冷启动：26,000 tokens 全部按 $3/M 计费，没有缓存。' },
      { hit: 23000, cost: 0.01125, msg: '第二轮：前 23,000 tokens 命中缓存（$0.15/M），只有 2,600 新 tokens 全价。' },
      { hit: 23000, cost: 0.01125, msg: '第三轮：前缀没变，仍命中；但注意新增必须 ≥2,050 tokens 才会整体复用。' },
      { hit: 0, cost: 0.078, msg: '长思考 >105s：缓存过期，命中率跌回 0，成本回到全价。' }
    ];
    let i = 0;

    function render() {
      const r = rounds[i];
      const pct = r.hit / 26000;
      hitEl.textContent = (pct * 100).toFixed(1) + '%';
      bar.style.width = (pct * 100).toFixed(1) + '%';
      costEl.textContent = '$' + r.cost.toFixed(4);
      note.textContent = r.msg;
      blocks.forEach((b, k) => {
        b.classList.remove('hit', 'miss', 'expired');
        if (i === 0) { b.classList.add('miss'); return; }
        if (i === 3) { b.classList.add(k < 3 ? 'expired' : 'miss'); return; }
        b.classList.add(k < 3 ? 'hit' : 'miss');
      });
    }

    makeAnim('cache-demo', {
      interval: 2400,
      tick() { i = (i + 1) % rounds.length; render(); return i; },
      reset() { i = 0; render(); }
    });
  })();

  /* ======================================================================
     5. Thinking levels
     ====================================================================== */
  (function thinkingDemo() {
    const root = $('#thinking-demo');
    if (!root) return;
    const levels = {
      low:    { iq: 44, depth: 18, lat: 12, out: 12, latTxt: '最快', outTxt: '—', desc: '最快最便宜；适合分类、抽取、简单改写，不适合多步 agent。' },
      medium: { iq: 55, depth: 45, lat: 35, out: 32, latTxt: '较快', outTxt: '—', desc: '平衡档；比 high 少思考，适合日常问答和轻量 coding。' },
      high:   { iq: 60, depth: 70, lat: 55, out: 45, latTxt: '32.8s', outTxt: '90M', desc: '默认档。AA 60 分，成本和延迟约为 xhigh 的一半；适合大多数 coding/agent 任务。' },
      xhigh:  { iq: 62, depth: 100, lat: 100, out: 100, latTxt: '64.3s', outTxt: '283M', desc: '最深档。AA 62 分，但 first-answer ~64s、26.6 min/task、283M output tokens；适合难题，不适合日常。' }
    };
    const chips = $$('.chip', root);
    const iq = $('#th-iq'), depth = $('#th-depth'), lat = $('#th-lat'), out = $('#th-out');
    const iqV = $('#th-iq-v'), depthV = $('#th-depth-v'), latV = $('#th-lat-v'), outV = $('#th-out-v');
    const desc = $('#th-desc');

    function render(level) {
      const d = levels[level];
      iq.style.width = (d.iq / 65 * 100) + '%';
      depth.style.width = d.depth + '%';
      lat.style.width = d.lat + '%';
      out.style.width = d.out + '%';
      iqV.textContent = d.iq;
      depthV.textContent = level;
      latV.textContent = d.latTxt;
      outV.textContent = d.outTxt;
      desc.textContent = d.desc;
      chips.forEach((c) => c.classList.toggle('active', c.dataset.level === level));
    }

    chips.forEach((c) => c.addEventListener('click', () => render(c.dataset.level)));
    render('high');
  })();

  /* ======================================================================
     6. Swarm animation
     ====================================================================== */
  (function swarmDemo() {
    const root = $('#swarm-demo');
    if (!root) return;
    const workers = $$('.swarm-worker', root);
    const orch = $('.swarm-orch', root);
    const verifier = $('.swarm-verifier', root);
    const steps = [
      ['Orchestrator', 'Neon 把任务拆成可并行子任务，决定每个 worker 的模型与工具。'],
      ['worker A', '改代码：在隔离 workspace 里实现一个子任务。'],
      ['worker B', '跑测试：执行测试套件，把失败日志回传。'],
      ['worker C', '查文档：检索 repo/文档，补齐上下文。'],
      ['@verifier', '读 diff、跑测试、检查是否满足验收条件。'],
      ['打回重做', '失败的任务回到 worker，verifier 不通过就不合并。'],
      ['汇总', 'Orchestrator 汇总 diff、测试结果和风险，返回最终答案。']
    ];
    let i = 0;

    function clear() {
      orch.classList.remove('active');
      verifier.classList.remove('active');
      workers.forEach((w) => w.classList.remove('active'));
    }

    function render() {
      clear();
      const s = steps[i][0];
      if (s === 'Orchestrator' || s === '汇总') orch.classList.add('active');
      else if (s === '@verifier') verifier.classList.add('active');
      else if (s === '打回重做') { workers.forEach((w) => w.classList.add('active')); verifier.classList.add('active'); }
      else {
        const idx = s === 'worker A' ? 0 : s === 'worker B' ? 1 : 2;
        workers[idx].classList.add('active');
      }
      const readout = root.querySelector('.anim-readout-body');
      if (readout) readout.textContent = steps[i][1];
      const title = root.querySelector('.anim-readout-title');
      if (title) title.textContent = steps[i][0];
    }

    // inject a readout if absent
    if (!root.querySelector('.anim-readout')) {
      const div = document.createElement('div');
      div.className = 'anim-readout';
      div.innerHTML = '<div class="anim-readout-title">Orchestrator</div><div class="anim-readout-body">Neon 把任务拆成可并行子任务，决定每个 worker 的模型与工具。</div>';
      root.insertBefore(div, root.querySelector('.anim-controls'));
    }

    makeAnim('swarm-demo', {
      interval: 1500,
      tick() { i = (i + 1) % steps.length; render(); return i; },
      reset() { i = 0; render(); }
    });
  })();

  /* ======================================================================
     7. Browser RAG animation
     ====================================================================== */
  (function ragDemo() {
    const root = $('#rag-demo');
    if (!root) return;
    const nodes = $$('.rag-node', root);
    const title = $('#rag-title');
    const body = $('#rag-body');
    const steps = [
      ['Document', '文档先进入浏览器。整个管线不需要把原文上传到服务器；这是它和“云端 embedding API”最大的区别。'],
      ['Chunk', '按 ~500 tokens 切块，保留一定 overlap，避免答案被切断。chunk 策略比模型大小更影响检索质量。'],
      ['ONNX Embed', '300M q4 模型在 WebGPU/WASM 里把每个 chunk 变成 768 维向量；不需要 GPU，也不需要网络。'],
      ['IndexedDB', '向量和原文一起存进 IndexedDB；10 万级向量可以在本地做 cosine 检索。'],
      ['Query', '用户问题用同一个 embedding 模型、同一个 prompt prefix 编码。'],
      ['Cosine top-k', '本地计算 cosine 相似度，取 top-k；可选 rerank 或 MMR 去重。'],
      ['Context', '把 top chunks 拼成 context；这一步仍然在本地。'],
      ['LLM', '生成阶段可接本地 llama.cpp 小模型，也可接云端 API；只有这一步可能出网。']
    ];
    let i = 0;

    function render() {
      nodes.forEach((n, k) => n.classList.toggle('active', k === i));
      title.textContent = steps[i][0];
      body.textContent = steps[i][1];
    }

    makeAnim('rag-demo', {
      interval: 1800,
      tick() { i = (i + 1) % steps.length; render(); return i; },
      reset() { i = 0; render(); }
    });
  })();

  /* ======================================================================
     8. Timeline filter
     ====================================================================== */
  (function timelineFilter() {
    const buttons = $$('.timeline-controls .chip');
    const items = $$('#timeline-list .tl-item');
    buttons.forEach((btn) => btn.addEventListener('click', () => {
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      const f = btn.dataset.filter;
      items.forEach((it) => it.classList.toggle('filtered', f !== 'all' && it.dataset.kind !== f));
    }));
  })();

  /* ======================================================================
     9. Table toggles
     ====================================================================== */
  $$('.table-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const show = target.hasAttribute('hidden');
      if (show) target.removeAttribute('hidden'); else target.setAttribute('hidden', '');
      btn.textContent = show ? '图表视图' : '表格视图';
    });
  });

  /* ======================================================================
     10. Memory chart
     ====================================================================== */
  (function memChart() {
    const svg = $('#mem-chart');
    if (!svg) return;
    const data = [
      ['EmbeddingGemma q4', 0.2, '#00a888'],
      ['Lyra-326M fp32', 1.3, '#00a888'],
      ['MiniCPM5 Q4', 9.12, '#e76624'],
      ['Qwen4 3-bit', 18, '#e76624'],
      ['Qwen4 Q4 file', 36, '#e76624'],
      ['M4 FP4', 1402.88, '#dc3c3d']
    ];
    const W = 760, H = 330, left = 150, right = 720, top = 42, rowH = 38;
    const minL = -1, maxL = 3.3;
    const x = (v) => left + ((Math.log10(v) - minL) / (maxL - minL)) * (right - left);

    // grid + ticks
    [0.1, 1, 10, 100, 1000].forEach((t) => {
      const gx = x(t);
      svg.appendChild(svgEl('line', { x1: gx, y1: top - 6, x2: gx, y2: H - 38, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: gx, y: H - 20, class: 'tick', 'text-anchor': 'middle' }, t >= 1000 ? '1TB' : t + 'GB'));
    });

    data.forEach((d, i) => {
      const y = top + i * rowH;
      const w = Math.max(2, x(d[1]) - left);
      svg.appendChild(svgEl('text', { x: left - 10, y: y + 14, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', { x: left, y: y, width: w, height: 20, rx: 4, fill: d[2], opacity: 0.82 }));
      svg.appendChild(svgEl('text', { x: left + w + 6, y: y + 14, class: 'value' }, d[1] >= 1000 ? '1.37TB' : d[1] + 'GB'));
    });

    // host line
    const hx = x(7.4);
    svg.appendChild(svgEl('line', { x1: hx, y1: top - 12, x2: hx, y2: H - 38, stroke: '#dc3c3d', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }));
    svg.appendChild(svgEl('text', { x: hx + 6, y: top - 14, class: 'tick', fill: '#ff9b7a' }, 'host 7.4GB'));
  })();

  /* ======================================================================
     11. Lyra local benchmark chart
     ====================================================================== */
  (function lyraBench() {
    const svg = $('#lyra-bench-chart');
    if (!svg) return;
    const data = [['fact', 0.97], ['science', 1.12], ['code', 1.12]];
    const W = 760, H = 280, left = 90, bottom = H - 55, top = 35, maxV = 1.3;
    const usable = bottom - top;
    const bw = 110, gap = 90;

    [0, 0.5, 1.0].forEach((t) => {
      const y = bottom - (t / maxV) * usable;
      svg.appendChild(svgEl('line', { x1: left - 10, y1: y, x2: 720, y2: y, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: left - 18, y: y + 3, class: 'tick', 'text-anchor': 'end' }, t.toFixed(1)));
    });

    data.forEach((d, i) => {
      const x0 = left + 60 + i * (bw + gap);
      const h = (d[1] / maxV) * usable;
      svg.appendChild(svgEl('rect', { x: x0, y: bottom - h, width: bw, height: h, rx: 6, fill: '#338ced', opacity: 0.82 }));
      svg.appendChild(svgEl('text', { x: x0 + bw / 2, y: bottom - h - 8, class: 'value', 'text-anchor': 'middle' }, d[1].toFixed(2) + ' tok/s'));
      svg.appendChild(svgEl('text', { x: x0 + bw / 2, y: bottom + 20, class: 'tick', 'text-anchor': 'middle' }, d[0]));
    });

    svg.appendChild(svgEl('text', { x: 20, y: 22, class: 'muted-label' }, 'generation throughput · higher is better'));
  })();

  /* ======================================================================
     12. AA scatter
     ====================================================================== */
  (function aaScatter() {
    const svg = $('#aa-scatter');
    if (!svg) return;
    const data = [
      { n: 'Fable 5.2', iq: 64.8, cost: 26.54, c: '#e76624', dx: -10, dy: -10, anchor: 'end' },
      { n: 'Neon xhigh', iq: 61.6, cost: 6.44, c: '#e76624', dx: 10, dy: -8, anchor: 'start' },
      { n: 'Carbon high', iq: 60.1, cost: 4.9, c: '#e76624', dx: 10, dy: 14, anchor: 'start' },
      { n: 'Opus 5.5', iq: 59.1, cost: 10.04, c: '#e76624', dx: 10, dy: -8, anchor: 'start' },
      { n: 'GPT-6.2 Sol', iq: 57.3, cost: 1.01, c: '#e76624', dx: 10, dy: -8, anchor: 'start' },
      { n: 'MiniMax M4', iq: 46.7, cost: 1.74, c: '#9887ef', dx: 10, dy: -8, anchor: 'start' },
      { n: 'Kimi K3.1 Pro', iq: 46.6, cost: 3.68, c: '#338ced', dx: 10, dy: 14, anchor: 'start' },
      { n: 'Amazon Ergo', iq: 38.0, cost: 1.68, c: '#338ced', dx: 10, dy: -8, anchor: 'start' },
      { n: 'Qwen4-35B-A3B', iq: 24.7, cost: 0.55, c: '#338ced', dx: 10, dy: -8, anchor: 'start' }
    ];
    const W = 820, H = 430, left = 70, right = 770, top = 30, bottom = H - 55;
    const minC = 0.4, maxC = 40;
    const x = (v) => left + ((Math.log10(v) - Math.log10(minC)) / (Math.log10(maxC) - Math.log10(minC))) * (right - left);
    const y = (v) => bottom - (v / 70) * (bottom - top);

    [0, 20, 40, 60].forEach((t) => {
      svg.appendChild(svgEl('line', { x1: left, y1: y(t), x2: right, y2: y(t), class: 'grid' }));
      svg.appendChild(svgEl('text', { x: left - 10, y: y(t) + 3, class: 'tick', 'text-anchor': 'end' }, String(t)));
    });
    [0.5, 1, 3, 10, 30].forEach((t) => {
      const gx = x(t);
      svg.appendChild(svgEl('line', { x1: gx, y1: top, x2: gx, y2: bottom, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: gx, y: bottom + 20, class: 'tick', 'text-anchor': 'middle' }, '$' + t));
    });
    svg.appendChild(svgEl('text', { x: (left + right) / 2, y: H - 12, class: 'tick', 'text-anchor': 'middle' }, 'cost per task (USD, log scale)'));
    svg.appendChild(svgEl('text', { x: 16, y: 22, class: 'muted-label' }, 'AA Intelligence Index'));

    // sweet spot shading
    svg.appendChild(svgEl('rect', { x: left, y: top, width: x(3) - left, height: y(50) - top, fill: '#00a888', opacity: 0.04 }));
    svg.appendChild(svgEl('text', { x: left + 8, y: top + 16, class: 'muted-label' }, 'cheap & capable'));

    data.forEach((d) => {
      svg.appendChild(svgEl('circle', { cx: x(d.cost), cy: y(d.iq), r: 8, fill: d.c, opacity: 0.9, stroke: '#070b10', 'stroke-width': 2 }));
      svg.appendChild(svgEl('text', { x: x(d.cost) + d.dx, y: y(d.iq) + d.dy, class: 'value', 'text-anchor': d.anchor }, d.n));
    });
  })();

  /* ======================================================================
     13. Benchmark dumbbell
     ====================================================================== */
  (function benchChart() {
    const svg = $('#bench-chart');
    if (!svg) return;
    const data = [
      { n: 'Neon / Terminal-Bench', vendor: 65.2, indep: 61.2 },
      { n: 'Neon / SWE-sweep', vendor: 39.0, indep: 12.8 },
      { n: 'M4 / Terminal-Bench', vendor: 56.6, indep: 56.1 },
      { n: 'Neon / AA Index', vendor: 61.0, indep: 61.6 }
    ];
    const W = 820, H = 360, left = 210, right = 760, top = 35, bottom = H - 55;
    const x = (v) => left + (v / 100) * (right - left);

    [0, 20, 40, 60, 80, 100].forEach((t) => {
      svg.appendChild(svgEl('line', { x1: x(t), y1: top - 8, x2: x(t), y2: bottom, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(t), y: bottom + 20, class: 'tick', 'text-anchor': 'middle' }, String(t)));
    });

    data.forEach((d, i) => {
      const yy = top + 38 + i * 62;
      svg.appendChild(svgEl('text', { x: left - 14, y: yy + 4, class: 'label', 'text-anchor': 'end' }, d.n));
      svg.appendChild(svgEl('line', { x1: x(d.vendor), y1: yy, x2: x(d.indep), y2: yy, stroke: '#5f7288', 'stroke-width': 2 }));
      svg.appendChild(svgEl('circle', { cx: x(d.vendor), cy: yy, r: 6, fill: '#8ea0b5', opacity: 0.85 }));
      svg.appendChild(svgEl('circle', { cx: x(d.indep), cy: yy, r: 7, fill: '#00a888' }));
      svg.appendChild(svgEl('text', { x: x(d.vendor), y: yy - 10, class: 'tick', 'text-anchor': 'middle' }, d.vendor.toFixed(1)));
      svg.appendChild(svgEl('text', { x: x(d.indep), y: yy + 22, class: 'value', 'text-anchor': 'middle' }, d.indep.toFixed(1)));
    });

    // legend
    svg.appendChild(svgEl('circle', { cx: 600, cy: 20, r: 5, fill: '#8ea0b5' }));
    svg.appendChild(svgEl('text', { x: 610, y: 24, class: 'tick' }, 'vendor'));
    svg.appendChild(svgEl('circle', { cx: 680, cy: 20, r: 5, fill: '#00a888' }));
    svg.appendChild(svgEl('text', { x: 690, y: 24, class: 'tick' }, 'independent'));
  })();

  /* ======================================================================
     14. Qwen4 layer stack
     ====================================================================== */
  (function qwenStack() {
    const root = $('#qwen-stack');
    if (!root) return;
    const total = 40;
    const cells = [];
    for (let i = 0; i < total; i++) {
      const isQsa = i % 4 === 3;
      const c = document.createElement('div');
      c.className = 'layer-cell ' + (isQsa ? 'qsa' : 'gdn');
      c.textContent = 'L' + (i + 1);
      root.appendChild(c);
      cells.push(c);
    }
    const title = $('#qwen-readout-title');
    const body = $('#qwen-readout-body');
    let idx = -1;

    function render(i) {
      cells.forEach((c, k) => c.classList.toggle('active', k === i));
      const isQsa = i % 4 === 3;
      title.textContent = 'L' + (i + 1) + ' · ' + (isQsa ? 'QSA' : 'GDN');
      if (isQsa) {
        body.textContent = 'Qwen Sparse Attention：16 个 Q heads / 2 个 KV heads，head dim 256，partial RoPE 64；4-token block 平均，top-512 blocks（约 2048 tokens）。只有这 10 层保留 KV cache，1M 上下文的 KV 成本主要在这里。';
      } else {
        body.textContent = 'Gated DeltaNet：32 个 V heads / 16 个 QK heads，head dim 128，conv kernel 4。每层维护固定大小的 recurrent state，不随上下文增长，所以这 30 层没有 KV cache。';
      }
    }

    makeAnim('qwen-stack', {
      interval: 420,
      tick(i) {
        idx = (i + 1) % total;
        render(idx);
        return idx;
      },
      reset() { idx = 0; render(0); }
    });
  })();

  /* ======================================================================
     15. M4 tier animation
     ====================================================================== */
  (function m4Tier() {
    const root = $('#m4-tier');
    if (!root) return;
    const tiers = $$('.tier', root);
    const title = $('#m4-readout-title');
    const body = $('#m4-readout-body');
    const steps = [
      ['HBM · hot KV', 'HBM 只保留最近/热的 KV blocks、pinned sinks 和压缩 index；完整历史不在 HBM。'],
      ['Compressed index', '1M context 被切成 65,536 个候选 block；每个 block 只存 16-bit block ID + FP16 selection score，index 很小。'],
      ['SSD · cold KV', '完整历史放在 local/remote SSD；16-token × 256-dim × 1 byte = 4KiB，正好一个 SSD page，适合按 block 随机读。'],
      ['Async prefetch', 'MSA2 lookahead：layer n 用 layer n−2 的 pre-MoE state 算 block selection，提前预取 KV；前 2 层不用 lookahead，GPU-driven async I/O 没有常驻 polling kernel。']
    ];
    let i = 0;

    function render() {
      tiers.forEach((t, k) => t.classList.toggle('active', k === i));
      title.textContent = steps[i][0];
      body.textContent = steps[i][1];
    }

    makeAnim('m4-tier', {
      interval: 2200,
      tick() { i = (i + 1) % steps.length; render(); return i; },
      reset() { i = 0; render(); }
    });
  })();


})();
