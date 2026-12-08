/* ==========================================================================
   LLM Radar 2026-12-08 — interactions & self-contained animations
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
    }, { threshold: 0.06, rootMargin: '0px 0px -20px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- progress ---------- */
  const progress = $('#progress');
  function onScroll() {
    const h = document.documentElement;
    const max = h.scrollHeight - window.innerHeight;
    const p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    if (progress) progress.style.width = p.toFixed(2) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- nav active ---------- */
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
      timer = window.setInterval(tick, opts.interval || 1400);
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

    root.querySelectorAll('[data-act="play"]').forEach((b) => b.addEventListener('click', () => {
      if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); }
    }));
    root.querySelectorAll('[data-act="step"]').forEach((b) => b.addEventListener('click', step));
    root.querySelectorAll('[data-act="reset"]').forEach((b) => b.addEventListener('click', reset));

    if ('IntersectionObserver' in window && !reduceMotion) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !userPaused && !playing) play();
          if (!entry.isIntersecting && playing) pause();
        });
      }, { threshold: 0.2 });
      io.observe(root);
    }

    if (opts.reset) opts.reset();
    anims[id] = { play, pause, step, reset, root };
    return anims[id];
  }

  /* ======================================================================
     1. Ling 3.2 flash — 4 dense + 9 × (7 KDA + 1 Gated MLA)
     ====================================================================== */
  (function ling() {
    const root = $('#ling-anim');
    if (!root) return;
    const stack = $('#ling-stack');
    const kvEl = $('#ling-kv');
    const kvBar = $('#ling-kv-bar');
    const readout = $('#ling-readout');
    const status = $('#ling-status');
    const modeBtn = $('#ling-mode');

    const blocks = [];
    // dense prelude
    const dense = document.createElement('div');
    dense.className = 'ling-dense';
    dense.innerHTML = '<span>4 × dense</span><span>input / early features</span>';
    stack.appendChild(dense);

    for (let b = 1; b <= 9; b++) {
      const row = document.createElement('div');
      row.className = 'ling-block';
      row.dataset.block = String(b);
      const label = document.createElement('div');
      label.className = 'lb';
      label.textContent = 'B' + b;
      const cells = document.createElement('div');
      cells.className = 'ling-cells';
      for (let i = 0; i < 8; i++) {
        const c = document.createElement('div');
        const kind = i === 7 ? 'mla' : 'kda';
        c.className = 'ling-cell ' + kind;
        c.dataset.kind = kind;
        cells.appendChild(c);
      }
      row.appendChild(label);
      row.appendChild(cells);
      stack.appendChild(row);
      blocks.push(row);
    }

    const texts = [
      '<b>Step 0 · 4 层 dense。</b>输入 token 先过 4 层 dense；这里还没有 KDA/MLA 的分工，hidden size 4096，64 个 attention heads。',
      '<b>Block 1 · 7 KDA + 1 Gated MLA。</b>7 层 KDA 更新固定大小的 recurrent state；第 8 层 Gated MLA 做全局 softmax attention，并开始积累 KV。',
      '<b>Block 2 · KV-bearing = 2/9。</b>又一组 7 KDA 更新状态；MLA 层的 KV 继续随 context 增长。KDA 层不保存历史 token 的 K/V。',
      '<b>Block 3 · KV-bearing = 3/9。</b>到第三组，仍然只有 3 层需要 context-linear 的 KV；63 层 KDA 的状态大小与 context 无关。',
      '<b>Block 4 · KV-bearing = 4/9。</b>Gated MLA 的输出门控让每个 token 自己决定“读多少全局信息”；KDA 负责局部/中程。',
      '<b>Block 5 · KV-bearing = 5/9。</b>一半的块已经走完；如果把 72 层全换成 MLA，KV-bearing 会是 72，而不是 9。',
      '<b>Block 6 · KV-bearing = 6/9。</b>1M context 的显存曲线在这里开始明显分叉：9 层线性增长，63 层保持平坦。',
      '<b>Block 7 · KV-bearing = 7/9。</b>KDA 的 channel-wise 遗忘门 α_t 让每个特征维度独立衰减；这是它比 GDN 的 scalar gate 更细的地方。',
      '<b>Block 8 · KV-bearing = 8/9。</b>只剩最后一组；9 层 Gated MLA 提供全局检索，补偿线性注意力的有限记忆容量。',
      '<b>Step 9 · 完成 76 层。</b>4 dense + 63 KDA + 9 Gated MLA。只有 9/72 的混合层承担随 context 增长的 KV；但 KDA state 仍占常驻内存，别把“9 层 KV”当成“零成本”。'
    ];

    let allMla = false;
    const state = { stage: 0 };

    function render() {
      const s = state.stage;
      blocks.forEach((row, i) => row.classList.toggle('active', s >= 1 && i === s - 1));
      blocks.forEach((row) => {
        row.querySelectorAll('.ling-cell').forEach((c) => {
          c.className = 'ling-cell ' + (allMla ? 'mla' : c.dataset.kind);
        });
      });
      const kv = allMla ? 72 : s;
      const denom = allMla ? 72 : 9;
      kvEl.textContent = kv + ' / ' + denom;
      kvBar.style.width = (kv / denom * 100).toFixed(1) + '%';
      kvBar.style.background = allMla ? 'var(--orange)' : 'var(--blue)';
      readout.innerHTML = allMla
        ? '<b>对照模式 · 假设 72 层全是 Gated MLA。</b>所有混合层都保存随 context 增长的 KV；1M context 下 KV 体量会大幅上升。真实 Ling 只让 9 层这样做，其余 63 层用 KDA 的固定 state。'
        : texts[s];
      status.textContent = 'step ' + s + ' / 9 · ' + (s === 0 ? 'dense' : 'block ' + s);
    }

    modeBtn.addEventListener('click', () => {
      allMla = !allMla;
      modeBtn.textContent = allMla ? '恢复 7:1 真实配比' : '对照：全 MLA（假设）';
      render();
    });

    makeAnim('ling-anim', {
      interval: 1700,
      tick() {
        state.stage = (state.stage + 1) % 10;
        render();
        return state.stage;
      },
      reset() {
        state.stage = 0;
        allMla = false;
        modeBtn.textContent = '对照：全 MLA（假设）';
        render();
      }
    });
  })();

  /* ======================================================================
     2. Sigma — 32-token block denoising + 16-d latent strip
     ====================================================================== */
  (function sigma() {
    const root = $('#sigma-anim');
    if (!root) return;
    const board = $('#sigma-board');
    const stepEl = $('#sigma-step');
    const nfeEl = $('#sigma-nfe');
    const tpfEl = $('#sigma-tpf');
    const speedEl = $('#sigma-speed');
    const phaseEl = $('#sigma-phase');
    const bar = $('#sigma-bar');
    const readout = $('#sigma-readout');
    const status = $('#sigma-status');
    const latent = $('#sigma-latent');

    const tokens = ['THE', 'QUICK', 'BROWN', 'FOX', 'JUMPS', 'OVER', 'THE', 'LAZY', 'DOG', 'AND', 'THEN', 'RUNS', 'INTO', 'THE', 'FOREST', '.', 'SIGMA', 'DENOISES', 'ALL', 'TOKENS', 'IN', 'PARALLEL', 'WITH', 'A', 'CONTINUOUS', '16-D', 'EMBEDDING', 'AND', 'COMMITS', 'THE', 'BLOCK', '.'];
    const order = [4, 0, 8, 2, 12, 6, 16, 10, 20, 14, 24, 18, 28, 22, 1, 5, 9, 13, 17, 21, 25, 29, 3, 7, 11, 15, 19, 23, 27, 31, 26, 30];
    const lockAt = [0, 4, 10, 17, 23, 28, 31, 32, 32];
    const cells = tokens.map(() => {
      const c = document.createElement('div');
      c.className = 'flow-cell noise';
      c.textContent = '░';
      board.appendChild(c);
      return c;
    });

    const bars = [];
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('i');
      latent.appendChild(b);
      bars.push(b);
    }
    const target = [30, 55, 42, 70, 88, 60, 35, 75, 50, 65, 80, 45, 58, 72, 38, 62];
    const noise = [70, 20, 85, 35, 55, 90, 25, 65, 40, 80, 30, 60, 75, 45, 95, 50];

    const texts = [
      '<b>Step 0 · 全噪。</b>32 个位置都是 16 维高斯噪声；模型还不知道要写什么。Sigma 的块大小是 32–64，这里画 32。',
      '<b>Step 1 · 第一次前向。</b>denoiser 同时预测 32 个位置的干净 embedding；高置信位置开始锁定，低置信位置继续当噪声。',
      '<b>Step 2 · 并行精修。</b>每个位置都能看到整块上下文（双向），不是从左到右；这是块生成与 AR 的根本区别。',
      '<b>Step 3 · 结构浮现。</b>常见词、标点、数字先锁定；语义依赖的位置还在迭代。16 维连续表示逐渐收敛。',
      '<b>Step 4 · 提交块。</b>块内位置基本锁定；整个块写入标准 KV cache，下一个块重新从噪声开始。',
      '<b>Step 5 · 数学 16 token/forward。</b>蒸馏模型在数学任务上一次前向约 16 个 token；代码更难，约 4 个。',
      '<b>Step 6 · 自推测解码。</b>块生成 + 自推测在 GB200 上平均 3.46× 于 AR 解码；注意这是 GB200 口径，不是消费卡。',
      '<b>Step 7 · 接近完成。</b>剩余位置只做小幅修正；速度提升是真的，但 AIME 23/17 说明难推理仍是弱项。',
      '<b>Step 8 · 完成。</b>块提交。风险：一个坏 token 会污染同块其他位置，错误“横向传播”；AR 早错早发现，块扩散晚错晚发现。'
    ];

    const state = { stage: 0 };

    function render() {
      const s = state.stage;
      const locked = lockAt[s];
      cells.forEach((c, i) => {
        c.className = 'flow-cell';
        const rank = order.indexOf(i);
        if (rank < locked) {
          c.classList.add('locked');
          c.textContent = tokens[i];
        } else {
          c.classList.add('noise');
          c.textContent = '░';
        }
        if (rank >= Math.max(0, locked - 3) && rank < locked) c.classList.add('active');
      });
      stepEl.textContent = s;
      nfeEl.textContent = s + ' / 8';
      const tpf = [0, 1, 4, 8, 8, 16, 16, 16, 16][s];
      tpfEl.textContent = s === 0 ? '—' : String(tpf);
      const speed = [1.0, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.46, 3.46][s];
      speedEl.textContent = speed.toFixed(2) + '×';
      phaseEl.textContent = ['noise', 'first fwd', 'denoise', 'denoise', 'commit', 'math 16', 'self-spec', 'near done', 'done'][s];
      bar.style.width = (s / 8 * 100) + '%';
      const p = s / 8;
      bars.forEach((b, i) => {
        const h = target[i] * p + noise[i] * (1 - p);
        b.style.height = Math.max(8, h).toFixed(1) + '%';
        b.style.opacity = (0.45 + 0.55 * p).toFixed(2);
      });
      readout.innerHTML = texts[s];
      status.textContent = 'step ' + s + ' / 8 · ' + phaseEl.textContent;
    }

    makeAnim('sigma-anim', {
      interval: 1600,
      tick() {
        state.stage = (state.stage + 1) % 9;
        render();
        return state.stage;
      },
      reset() {
        state.stage = 0;
        render();
      }
    });
  })();

  /* ======================================================================
     3. Cascade RL — five-stage pipeline + LCB meter
     ====================================================================== */
  (function cascade() {
    const root = $('#cascade-anim');
    if (!root) return;
    const nodes = $$('#cascade-flow .flow-node');
    const lcbEl = $('#cascade-lcb');
    const bar = $('#cascade-bar');
    const teacher = $('#cascade-teacher');
    const readout = $('#cascade-readout');
    const status = $('#cascade-status');

    const values = [63.1, 72.3, 72.3, 72.3, 74.6, 74.6];
    const texts = [
      '<b>Step 0 · SFT baseline。</b>14B 学生从 Qwen3-14B-Base 出发，先做多阶段 SFT；LCB v6 63.1，距离教师 73.3 还很远。',
      '<b>Step 1 · RLHF。</b>人类偏好对齐作为前置阶段；仅这一步就把 LCB v6 从 63.1 拉到 72.3。论文强调：RLHF 不只是“对齐”，它也能提升推理。',
      '<b>Step 2 · IF-RL。</b>严格指令跟随，训练 /think 与 /no_think 双模式；这一阶段主要提升可控性，LCB 保持 72.3。',
      '<b>Step 3 · Math RL。</b>数学领域 RL，长度课程 24K→32K→40K；LCB 保持 72.3，为后面的代码/SWE 阶段保留推理能力。',
      '<b>Step 4 · Code RL。</b>竞赛编程 RL；Codeforces Elo 1932（约 97.2 百分位），LCB v6 升到 74.6，首次超过教师 73.3。',
      '<b>Step 5 · SWE RL。</b>软件工程 RL 收尾；最终 14B-Thinking LCB v6 74.6、v5 77.5，IOI 2025 模拟赛 343.37 分。'
    ];

    const state = { stage: 0 };

    function render() {
      const s = state.stage;
      nodes.forEach((n, i) => n.classList.toggle('active', s >= 1 && i === s - 1));
      const v = values[s];
      lcbEl.textContent = v.toFixed(1);
      bar.style.width = v.toFixed(1) + '%';
      teacher.style.left = '73.3%';
      readout.innerHTML = texts[s];
      status.textContent = 'step ' + s + ' / 5 · ' + ['SFT baseline', 'RLHF', 'IF-RL', 'Math RL', 'Code RL', 'SWE RL'][s];
    }

    makeAnim('cascade-anim', {
      interval: 1900,
      tick() {
        state.stage = (state.stage + 1) % 6;
        render();
        return state.stage;
      },
      reset() {
        state.stage = 0;
        render();
      }
    });
  })();

  /* ======================================================================
     4. Memory ladder chart
     ====================================================================== */
  (function memLadder() {
    const svg = $('#mem-ladder');
    if (!svg) return;
    const data = [
      ['Cascade-8B IQ3', 3.37, '#00a888', '3.4GB'],
      ['Cascade-8B Q4', 5.03, '#00a888', '5.0GB'],
      ['Sigma-8B BF16', 17, '#e76624', '17GB'],
      ['Qwen4 Q4', 34.5, '#e76624', '34.5GB'],
      ['Xing4.1 NVFP4', 143, '#dc3c3d', '~143GB'],
      ['Ling-3.2 Q4*', 280, '#dc3c3d', '~280GB'],
      ['Xing4.1 BF16', 570, '#dc3c3d', '~570GB'],
      ['Ling-3.2 FP8', 575, '#dc3c3d', '575GB'],
      ['Hy4 BF16', 1540, '#dc3c3d', '~1.54TB']
    ];
    const W = 860, H = 400, left = 210, right = 800, top = 44, rowH = 34;
    const minL = -1, maxL = Math.log10(3000);
    const x = (v) => left + ((Math.log10(v) - minL) / (maxL - minL)) * (right - left);

    [0.1, 1, 10, 100, 1000].forEach((t) => {
      const gx = x(t);
      svg.appendChild(svgEl('line', { x1: gx, y1: top - 8, x2: gx, y2: H - 52, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: gx, y: H - 30, class: 'tick', 'text-anchor': 'middle' }, t >= 1000 ? '1TB' : t + 'GB'));
    });

    data.forEach((d, i) => {
      const y = top + i * rowH;
      const w = Math.max(3, x(d[1]) - left);
      svg.appendChild(svgEl('text', { x: left - 10, y: y + 14, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', { x: left, y: y, width: w, height: 18, rx: 4, fill: d[2], opacity: 0.82 }));
      svg.appendChild(svgEl('text', { x: left + w + 7, y: y + 14, class: 'value' }, d[3]));
    });

    const hx = x(7.4);
    svg.appendChild(svgEl('line', { x1: hx, y1: top - 14, x2: hx, y2: H - 52, stroke: '#dc3c3d', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }));
    svg.appendChild(svgEl('text', { x: hx + 6, y: top - 18, class: 'tick', fill: '#ff9b7a' }, 'host 7.4GB'));
    svg.appendChild(svgEl('text', { x: 14, y: 22, class: 'muted-label' }, 'weight footprint · log scale · * Ling Q4 is estimated'));
  })();

  /* ======================================================================
     5. AA bars
     ====================================================================== */
  (function aaBars() {
    const svg = $('#aa-bars');
    if (!svg) return;
    const data = [
      ['Claude Fable 5.2', 64.8, '#e76624'],
      ['Gemini 4 Neon xhigh', 61.6, '#e76624'],
      ['Gemini 4 Carbon high', 60.1, '#e76624'],
      ['Claude Opus 5.5', 59.1, '#e76624'],
      ['GPT-6.2 Sol', 57.3, '#e76624'],
      ['MiniMax M4', 46.7, '#9887ef'],
      ['Kimi K3.1 Pro', 46.6, '#8ea0b5'],
      ['GLM-5.4', 42, '#e76624'],
      ['Step 5', 40, '#e76624'],
      ['Tencent Hy4', 35, '#338ced'],
      ['Ling-3.2-flash', 33, '#338ced'],
      ['DeepSeek V4.1 Flash', 32, '#338ced'],
      ['Qwen4-35B-A3B', 24.7, '#00a888']
    ];
    const W = 860, H = 500, left = 238, right = 810, top = 32, rowH = 33;
    const maxV = 70;
    const x = (v) => left + (v / maxV) * (right - left);

    [0, 20, 40, 60].forEach((t) => {
      svg.appendChild(svgEl('line', { x1: x(t), y1: top - 8, x2: x(t), y2: H - 34, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(t), y: H - 12, class: 'tick', 'text-anchor': 'middle' }, String(t)));
    });

    data.forEach((d, i) => {
      const y = top + i * rowH;
      svg.appendChild(svgEl('text', { x: left - 12, y: y + 13, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', { x: left, y: y, width: Math.max(2, x(d[1]) - left), height: 17, rx: 4, fill: d[2], opacity: d[0].indexOf('Ling') === 0 ? 1 : 0.84 }));
      svg.appendChild(svgEl('text', { x: x(d[1]) + 7, y: y + 13, class: 'value' }, d[1].toFixed(1)));
    });

    svg.appendChild(svgEl('text', { x: 14, y: 20, class: 'muted-label' }, 'AA Intelligence Index v5.0.2 · higher is better'));
  })();

  /* ======================================================================
     6. Timeline filter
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
     7. Table toggles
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

})();
