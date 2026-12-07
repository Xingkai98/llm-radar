/* ==========================================================================
   LLM Radar 2026-12-07 — interactions & self-contained animations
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
     1. CMSA memory pipeline
     ====================================================================== */
  (function cmsa() {
    const root = $('#cmsa-anim');
    if (!root) return;
    const shelf = $('#cmsa-shelf');
    const router = $('#cmsa-router');
    const readout = $('#cmsa-readout');
    const status = $('#cmsa-status');
    const activeEl = $('#cmsa-active');
    const memEl = $('#cmsa-mem');
    const selEl = $('#cmsa-sel');
    const costEl = $('#cmsa-cost');
    const queryBtns = $$('#cmsa-queries button');

    const N = 18;
    const docs = [];
    for (let i = 0; i < N; i++) {
      const d = document.createElement('div');
      d.className = 'mem-doc';
      d.textContent = 'D' + String(i + 1).padStart(2, '0');
      shelf.appendChild(d);
      docs.push(d);
    }
    const queries = [
      { label: '跨文件追踪一个改动', picks: [2, 8, 13], hop: [5, 11] },
      { label: '三周前的产品决策', picks: [1, 6, 15], hop: [9, 16] },
      { label: '多跳人物关系', picks: [4, 10, 17], hop: [2, 13] }
    ];
    const state = { q: 0, stage: 0 };

    const steps = [
      '<b>Step 0 · Query arrives.</b> 120M token 记忆里，只有 262K 工作上下文会进入这次 forward；其余内容等待路由。',
      '<b>Step 1 · Offline encode.</b> 每篇文档切成 chunk，过 backbone 得到 K/V；mean pooling 成压缩的 K̄/V̄，并生成 routing key Kᴿ。',
      '<b>Step 2 · Route.</b> query hidden state 与 18 篇文档的 routing key 做余弦相似度；router 只读 GPU 上的小索引，不读全部内容 KV。',
      '<b>Step 3 · Top-k.</b> 取相似度最高的 3 篇文档；其余 15 篇被 dim。top-k 是学出来的，不是固定关键词匹配。',
      '<b>Step 4 · Sparse attention.</b> 只对 3 篇文档的 KV + 当前 local window 做 attention；softmax 在选中的 token 上重新归一化。',
      '<b>Step 5 · Write + interleave.</b> 新对话写入记忆（4K tokens）；多跳问题触发第二轮 retrieve，取回 hop 文档。'
    ];

    function clear() {
      docs.forEach((d) => d.classList.remove('cold', 'sel', 'hot', 'dim'));
    }

    function render() {
      clear();
      const q = queries[state.q];
      const s = state.stage;
      let active = '0 / 262K';
      let mem = '120M';
      let sel = '0 / 18';
      let cost = '$0.000';
      router.textContent = 'Router：把 query 映射成 routing key，和每篇文档的 routing key 做余弦相似度';

      if (s === 1) {
        docs.forEach((d) => d.classList.add('cold'));
        active = '0 / 262K';
        router.textContent = 'K̄ / V̄ / Kᴿ 已生成：内容 KV 可放 DRAM，routing key 留在 GPU';
      } else if (s === 2) {
        router.textContent = 'cosine(Q, Kᴿ) · 18 篇文档打分中…';
        active = '0 / 262K';
      } else if (s === 3) {
        docs.forEach((d, i) => d.classList.add(q.picks.includes(i) ? 'sel' : 'dim'));
        active = '24K / 262K';
        sel = '3 / 18';
        cost = '$0.000048';
        router.textContent = 'top-3 selected：D' + q.picks.map((i) => String(i + 1).padStart(2, '0')).join(' · D');
      } else if (s === 4) {
        docs.forEach((d, i) => {
          if (q.picks.includes(i)) d.classList.add('hot');
          else d.classList.add('dim');
        });
        active = '96K / 262K';
        sel = '3 / 18';
        cost = '$0.000192';
        router.textContent = 'sparse attention over selected KV + local window';
      } else if (s === 5) {
        docs.forEach((d, i) => {
          if (q.picks.includes(i)) d.classList.add('hot');
          else d.classList.add('dim');
        });
        q.hop.forEach((i) => {
          docs[i].classList.remove('dim');
          docs[i].classList.add('sel');
        });
        active = '128K / 262K';
        sel = '3 + 2 / 18';
        mem = '120M + 4K';
        cost = '$0.000256';
        router.textContent = 'memory write + second hop：retrieve → expand → retrieve';
      }

      activeEl.textContent = active;
      memEl.textContent = mem;
      selEl.textContent = sel;
      costEl.textContent = cost;
      readout.innerHTML = steps[s];
      status.textContent = 'step ' + s + ' / 5 · ' + ['query', 'encode', 'route', 'top-k', 'attend', 'write+hop'][s];
      queryBtns.forEach((b, i) => b.classList.toggle('on', i === state.q));
    }

    queryBtns.forEach((b) => b.addEventListener('click', () => {
      state.q = Number(b.dataset.q);
      state.stage = 1;
      render();
    }));

    makeAnim('cmsa-anim', {
      interval: 2300,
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
     2. FLUNG denoising board
     ====================================================================== */
  (function flung() {
    const root = $('#flung-anim');
    if (!root) return;
    const board = $('#flung-board');
    const stepEl = $('#flung-step');
    const lockedEl = $('#flung-locked');
    const tpfEl = $('#flung-tpf');
    const phaseEl = $('#flung-phase');
    const bar = $('#flung-bar');
    const readout = $('#flung-readout');
    const status = $('#flung-status');

    const tokens = ['THE', 'TRAIN', 'LEAVES', 'AT', '9:40', 'AND', 'ARRIVES', 'AT', '13:15', '.', 'HOW', 'LONG', 'IS', 'THE', 'TRIP', 'IN', 'MINUTES', '?', 'FLOW', 'MATCHING', 'DECODES', 'ALL', 'TOKENS', 'IN', 'PARALLEL', '.', 'EARLY', 'STOP', 'SAVES', 'STEPS', '.', 'END'];
    const order = [4, 0, 8, 2, 12, 6, 16, 10, 20, 14, 24, 18, 28, 22, 1, 5, 9, 13, 17, 21, 25, 29, 3, 7, 11, 15, 19, 23, 27, 31, 26, 30];
    const lockAt = [0, 0, 4, 10, 17, 23, 28, 31, 32];
    const cells = tokens.map(() => {
      const c = document.createElement('div');
      c.className = 'flow-cell noise';
      c.textContent = '░';
      board.appendChild(c);
      return c;
    });
    const texts = [
      '<b>Step 0 · 全噪。</b>32 个位置都是噪声；模型还不知道要写什么。真实 FLUNG 的块大小是 128。',
      '<b>Step 1 · 第一次前向。</b>所有位置同时预测；高置信位置开始锁定，低置信位置继续当噪声。',
      '<b>Step 2 · 并行精修。</b>每个位置都能看到整块上下文（双向），不是从左到右。',
      '<b>Step 3 · 结构浮现。</b>标点、数字、常见词先锁定；语义依赖的位置还在迭代。',
      '<b>Step 4 · 中段。</b>early stop 开始生效：连续 4 步 argmax 不变的位置提前退出。',
      '<b>Step 5 · 大部分锁定。</b>剩余位置只做小幅修正；此时 tok/fwd 已明显高于 1。',
      '<b>Step 6 · 接近完成。</b>32 步设置下，平均 6.5 个 token / forward。',
      '<b>Step 7 · 收尾。</b>所有位置锁定；如果还有位置在抖，说明模型不确定。',
      '<b>Step 8 · 完成。</b>128-token 块一次生成；下一个块重新从噪声开始。'
    ];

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
      lockedEl.textContent = locked;
      tpfEl.textContent = s === 0 ? '—' : (2 + s * 0.56).toFixed(1);
      phaseEl.textContent = s === 0 ? 'noise' : s < 4 ? 'denoise' : s < 8 ? 'early stop' : 'done';
      bar.style.width = (s / 8 * 100) + '%';
      readout.innerHTML = texts[s];
      status.textContent = 'step ' + s + ' / 8 · ' + phaseEl.textContent;
    }
    const state = { stage: 0 };

    makeAnim('flung-anim', {
      interval: 1500,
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
     3. P3GPT modality fusion
     ====================================================================== */
  (function p3gpt() {
    const root = $('#p3-anim');
    if (!root) return;
    const blocksRoot = $('#p3-blocks');
    const s0 = $('#p3-s0'), s1 = $('#p3-s1'), s2 = $('#p3-s2');
    const m0 = $('#p3-m0'), m1 = $('#p3-m1'), m2 = $('#p3-m2');
    const up = $('#p3-up'), down = $('#p3-down');
    const readout = $('#p3-readout');
    const status = $('#p3-status');
    const blocks = [];
    for (let i = 0; i < 36; i++) {
      const b = document.createElement('div');
      b.className = 'p3-block';
      blocksRoot.appendChild(b);
      blocks.push(b);
    }
    blocksRoot.style.gridTemplateColumns = 'repeat(12, 1fr)';
    const state = { stage: 0 };
    const upGenes = 'PTGDR2 CABYR MGAM TMED9 SHOX2 MAT1A MUC5AC GASK1B CYP1A2';
    const downGenes = 'MB OR10V1 OR51H1 GOLGA6L10 OR6M1 CDX4 OR4C45 SPRR2A SPDYE9';
    const texts = [
      '<b>Step 0 · Prompt.</b> 输入是结构化实验元数据；up/down 为空时，模型生成差异基因列表。',
      '<b>Step 1 · Omics tokens.</b> 组织、疾病、化合物、剂量、年龄等被切成特殊 token；这是模型的原生输入。',
      '<b>Step 2 · Text mapper.</b> 基因名先过 GenePT/ada-002 得到 4096 维文本向量，再投影到 360 维；transformer 冻结。',
      '<b>Step 3 · KG mapper.</b> 同一批基因过知识图谱 HGT 得到 360 维向量；两个模态按 gene list 做 mean-pool。',
      '<b>Step 4 · MPT 生成。</b>36 层、360 维的窄 transformer 在 600 token 上下文里生成 up/down 基因 token。',
      '<b>Step 5 · Output.</b> 输出 top-k 基因符号；不是解释、不是置信区间，必须用湿实验验证。'
    ];

    function render() {
      const s = state.stage;
      s0.classList.toggle('active', s <= 1);
      s1.classList.toggle('active', s === 2);
      s2.classList.toggle('active', s === 3);
      m0.classList.toggle('on', s >= 2);
      m1.classList.toggle('on', s >= 3);
      m2.classList.toggle('on', s >= 3);
      blocks.forEach((b, i) => b.classList.toggle('on', s >= 4 && i < 36));
      up.textContent = s >= 4 ? upGenes : '—';
      down.textContent = s >= 5 ? downGenes : '—';
      readout.innerHTML = texts[s];
      status.textContent = 'step ' + s + ' / 5 · ' + ['prompt', 'omics', 'text', 'kg', 'mpt', 'output'][s];
    }

    makeAnim('p3-anim', {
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
      ['Precious3GPT 89M', 0.17, '#00a888', '0.17GB'],
      ['Sico-GUI 0.8B', 1.6, '#00a888', '1.6GB'],
      ['Sico-GUI 4B Q4', 2.5, '#00a888', '2.5GB'],
      ['DR Tulu 2 4B', 9.1, '#e76624', '9.1GB'],
      ['FLUNG 8B', 18.1, '#e76624', '18.1GB'],
      ['0GM-2.0 35B Q4*', 19, '#dc3c3d', '~19GB'],
      ['Qwen4 Q4', 34.5, '#dc3c3d', '34.5GB'],
      ['MiniMax M4 FP4', 1370, '#dc3c3d', '1.37TB'],
      ['Amazon Ergo BF16', 2200, '#dc3c3d', '2.2TB']
    ];
    const W = 860, H = 390, left = 210, right = 800, top = 44, rowH = 35;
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
    svg.appendChild(svgEl('text', { x: 14, y: 22, class: 'muted-label' }, 'weight footprint · log scale · * 0GM Q4 is estimated'));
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
      ['Amazon Ergo', 38, '#338ced'],
      ['Qwen4-35B-A3B', 24.7, '#338ced'],
      ['MiniCPM5-15B', 10.9, '#00a888']
    ];
    const W = 860, H = 460, left = 238, right = 810, top = 32, rowH = 33;
    const maxV = 70;
    const x = (v) => left + (v / maxV) * (right - left);

    [0, 20, 40, 60].forEach((t) => {
      svg.appendChild(svgEl('line', { x1: x(t), y1: top - 8, x2: x(t), y2: H - 34, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(t), y: H - 12, class: 'tick', 'text-anchor': 'middle' }, String(t)));
    });

    data.forEach((d, i) => {
      const y = top + i * rowH;
      svg.appendChild(svgEl('text', { x: left - 12, y: y + 13, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', { x: left, y: y, width: Math.max(2, x(d[1]) - left), height: 17, rx: 4, fill: d[2], opacity: 0.84 }));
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
