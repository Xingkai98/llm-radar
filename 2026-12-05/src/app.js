/* ==========================================================================
   LLM Radar 2026-12-05 — interactions & self-contained animations
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  /* ---------- generic animation controller ---------- */
  function makeAnim(opts) {
    const root = typeof opts.root === 'string' ? $(opts.root) : opts.root;
    if (!root) return null;
    const playBtn = opts.playBtn ? (typeof opts.playBtn === 'string' ? $(opts.playBtn) : opts.playBtn) : null;
    const stepBtn = opts.stepBtn ? (typeof opts.stepBtn === 'string' ? $(opts.stepBtn) : opts.stepBtn) : null;
    const resetBtn = opts.resetBtn ? (typeof opts.resetBtn === 'string' ? $(opts.resetBtn) : opts.resetBtn) : null;
    const interval = opts.interval || 900;
    let timer = null;
    let playing = false;
    let userPaused = false;
    let visible = false;

    function setPlaying(v) {
      playing = v;
      if (playBtn) {
        playBtn.textContent = v ? '暂停' : '播放';
        playBtn.setAttribute('aria-pressed', String(v));
      }
    }

    function tick() {
      try { opts.tick(); } catch (err) { /* keep page alive */ }
    }

    function play() {
      if (playing) return;
      if (reduceMotion) {
        opts.tick();
        setPlaying(false);
        return;
      }
      setPlaying(true);
      timer = window.setInterval(tick, interval);
      tick();
    }

    function pause() {
      if (timer) window.clearInterval(timer);
      timer = null;
      setPlaying(false);
    }

    function step() {
      pause();
      userPaused = true;
      opts.tick();
    }

    function reset() {
      pause();
      userPaused = false;
      if (opts.reset) opts.reset();
    }

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (playing) {
          userPaused = true;
          pause();
        } else {
          userPaused = false;
          play();
        }
      });
    }
    if (stepBtn) stepBtn.addEventListener('click', step);
    if (resetBtn) resetBtn.addEventListener('click', reset);

    if ('IntersectionObserver' in window && !reduceMotion) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          visible = entry.isIntersecting;
          if (visible && !userPaused && !playing) play();
          if (!visible && playing) pause();
        });
      }, { threshold: 0.2 });
      io.observe(root);
    } else if (!reduceMotion && opts.autoplay !== false) {
      play();
    }

    if (opts.reset) opts.reset();
    return { play, pause, step, reset };
  }

  /* ======================================================================
     1. Qwen4 layer stack
     ====================================================================== */
  (function qwenStack() {
    const layersEl = $('#qstack-layers');
    if (!layersEl) return;
    const total = 40;
    const layers = [];
    for (let i = 0; i < total; i++) {
      const isQsa = i % 4 === 3;
      const div = document.createElement('div');
      div.className = 'qlayer ' + (isQsa ? 'qsa' : 'gdn');
      div.innerHTML = '<span class="tag">L' + String(i + 1).padStart(2, '0') + ' ' + (isQsa ? 'QSA' : 'GDN') + '</span><span>MoE</span>';
      layersEl.appendChild(div);
      layers.push(div);
    }

    const layerLabel = $('#qstack-layer-label');
    const layerBar = $('#qstack-layer-bar');
    const stateEl = $('#qstack-state');
    const stateBar = $('#qstack-state-bar');
    const kvEl = $('#qstack-kv');
    const kvBar = $('#qstack-kv-bar');
    const expertsEl = $('#qstack-experts');
    const expertGrid = $('#qstack-expert-grid');
    const statusEl = $('#qstack-status');

    // 32 expert squares for visualisation
    const expertCells = [];
    for (let i = 0; i < 32; i++) {
      const c = document.createElement('i');
      expertGrid.appendChild(c);
      expertCells.push(c);
    }

    let idx = 0;
    let gdnCount = 0;
    let qsaCount = 0;
    let hold = 0;

    function render() {
      layers.forEach((el, i) => el.classList.toggle('active', i === idx));
      if (idx < total) {
        const active = layers[idx];
        const target = active.offsetTop - layersEl.clientHeight / 2 + active.offsetHeight / 2;
        layersEl.scrollTop = Math.max(0, target);
      }
      const cur = layers[Math.max(0, Math.min(total - 1, idx))];
      const isQsa = cur && cur.classList.contains('qsa');
      const type = idx >= total ? 'output' : (isQsa ? 'QSA' : 'GDN');
      layerLabel.textContent = idx >= total ? 'output · LM head' : 'layer ' + (idx + 1) + ' · ' + type;
      layerBar.style.width = Math.min(100, (idx + 1) / total * 100).toFixed(1) + '%';

      const stateMB = gdnCount * 1; // 1 MB per GDN layer (approx, BF16)
      stateEl.textContent = stateMB + ' MB';
      stateBar.style.width = Math.min(100, stateMB / 30 * 100).toFixed(1) + '%';

      const kvKB = qsaCount * 2; // 2 KB/token per QSA layer (BF16)
      kvEl.textContent = kvKB + ' KB / token';
      kvBar.style.width = Math.min(100, kvKB / 20 * 100).toFixed(1) + '%';

      // deterministic pseudo-random 4 experts for this layer
      const seed = (idx + 1) * 2654435761 % 4294967296;
      const picked = new Set();
      let s = seed;
      while (picked.size < 4) {
        s = (s * 1664525 + 1013904223) % 4294967296;
        picked.add(s % 32);
      }
      const shared = 31;
      expertCells.forEach((c, i) => c.classList.toggle('hot', picked.has(i) || i === shared));
      expertsEl.textContent = '4 routed + 1 shared';
      if (idx >= total) {
        statusEl.textContent = '40 层完成：30MB GDN 状态 + 20KB/token KV；1M ≈ 20GB BF16 / 10GB FP8';
      } else if (isQsa) {
        statusEl.textContent = 'QSA @ L' + (idx + 1) + '：KV +2KB/token；indexer 选 top-512 块';
      } else {
        statusEl.textContent = 'GDN @ L' + (idx + 1) + '：固定状态 +1MB；不存 KV';
      }
    }

    function reset() {
      idx = 0; gdnCount = 0; qsaCount = 0; hold = 0;
      render();
      statusEl.textContent = '点“播放”看 token 如何穿过 GDN / QSA / MoE';
    }

    function tick() {
      if (idx >= total) {
        hold++;
        if (hold < 16) return; // 停留约 2.5s，让“完成”状态可读
        idx = 0; gdnCount = 0; qsaCount = 0; hold = 0;
      }
      const isQsa = idx % 4 === 3;
      if (isQsa) qsaCount++; else gdnCount++;
      idx++;
      render();
    }

    makeAnim({
      root: '#qwen-stack-anim',
      playBtn: '#qstack-play',
      stepBtn: '#qstack-step',
      resetBtn: '#qstack-reset',
      interval: 160,
      tick,
      reset,
    });
  })();

  /* ======================================================================
     2. GDN delta update
     ====================================================================== */
  (function gdn() {
    const grid = $('#gdn-grid');
    if (!grid) return;
    const cells = [];
    for (let i = 0; i < 64; i++) {
      const c = document.createElement('div');
      c.className = 'gdn-cell';
      grid.appendChild(c);
      cells.push(c);
    }
    const status = $('#gdn-status');
    const stepEls = [0, 1, 2, 3].map((i) => $('#gdn-step-' + i));
    let step = 0;

    const msgs = [
      '① decay：S ← αS，远距离信息按 α 衰减；状态大小不变。',
      '② erase：k kᵀ 找到与当前 key 相关的旧关联，用 (I − βkkᵀ) 减掉。',
      '③ write：β v kᵀ 把当前 value 写入状态。',
      '④ read：o = S q，query 从状态里读出；30 层状态合计 ~30MB。',
    ];

    function reset() {
      cells.forEach((c) => c.className = 'gdn-cell');
      stepEls.forEach((el) => el && el.classList.remove('on'));
      step = 0;
      apply();
    }

    function apply() {
      cells.forEach((c) => c.className = 'gdn-cell');
      stepEls.forEach((el, i) => el && el.classList.toggle('on', i === step));
      if (step === 0) {
        cells.forEach((c, i) => { if ((i * 7 + 3) % 11 < 4) c.classList.add('decay'); });
      } else if (step === 1) {
        cells.forEach((c, i) => { if (Math.floor(i / 8) === 3) c.classList.add('erase'); });
      } else if (step === 2) {
        cells.forEach((c, i) => { if (i % 8 === 4) c.classList.add('write'); });
      } else {
        cells.forEach((c, i) => { if (Math.floor(i / 8) === 3 && i % 8 === 4) c.classList.add('read'); });
        cells.forEach((c, i) => { if (i % 9 === 0) c.classList.add('read'); });
      }
      status.textContent = msgs[step];
    }

    function tick() {
      step = (step + 1) % 4;
      apply();
    }

    makeAnim({
      root: '#gdn-grid',
      playBtn: '#gdn-play',
      stepBtn: '#gdn-step-btn',
      interval: 1100,
      tick,
      reset,
    });
  })();

  /* ======================================================================
     3. QSA block selection
     ====================================================================== */
  (function qsa() {
    const seq = $('#qsa-seq');
    const bars = $('#qsa-bars');
    if (!seq || !bars) return;
    const scores = [3, 7, 2, 9, 5, 8, 1, 4, 6, 10, 3, 7, 2, 8, 5, 9];
    const blocks = [];
    const barEls = [];
    for (let b = 0; b < 16; b++) {
      const block = document.createElement('div');
      block.className = 'qsa-block';
      for (let t = 0; t < 4; t++) {
        const i = document.createElement('i');
        block.appendChild(i);
      }
      block.setAttribute('data-tip', 'block ' + (b + 1) + ' · 4 tokens · score ' + scores[b]);
      seq.appendChild(block);
      blocks.push(block);
      const bar = document.createElement('i');
      bar.style.height = Math.max(4, scores[b] / 10 * 52) + 'px';
      bar.setAttribute('data-tip', 'block ' + (b + 1) + ' score ' + scores[b]);
      bars.appendChild(bar);
      barEls.push(bar);
    }
    // top 4 for demo
    const top = scores.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => x[1]);
    const status = $('#qsa-status');
    let step = 0;

    function reset() {
      blocks.forEach((b) => b.classList.remove('scored', 'selected', 'tail'));
      barEls.forEach((b) => b.classList.remove('top'));
      step = 0;
      apply();
    }

    function apply() {
      if (step === 0) {
        blocks.forEach((b) => { b.classList.add('scored'); b.classList.remove('selected', 'tail'); });
        barEls.forEach((b) => b.classList.remove('top'));
        status.textContent = '① indexer 给 16 个块打分（每块 4 token 平均；真实 top-512）';
      } else if (step === 1) {
        blocks.forEach((b) => { b.classList.add('scored'); b.classList.remove('selected'); });
        top.forEach((i) => { blocks[i].classList.add('selected'); barEls[i].classList.add('top'); });
        status.textContent = '② 选 top-4 块（演示；真实 top-512 = 2048 tokens）';
      } else {
        blocks.forEach((b) => { b.classList.add('scored'); b.classList.remove('tail'); });
        top.forEach((i) => { blocks[i].classList.add('selected'); barEls[i].classList.add('top'); });
        blocks[15].classList.add('tail');
        status.textContent = '③ 主注意力读取选中块 + 未完成块（≤3 token）；短序列退化为 dense';
      }
    }

    function tick() {
      step = (step + 1) % 3;
      apply();
    }

    makeAnim({
      root: '#qsa-seq',
      playBtn: '#qsa-play',
      stepBtn: '#qsa-step-btn',
      interval: 1300,
      tick,
      reset,
    });
  })();

  /* ======================================================================
     4. PLE 16-row lookup
     ====================================================================== */
  (function ple() {
    const grid = $('#ple-grid');
    const tokensEl = $('#ple-tokens');
    if (!grid || !tokensEl) return;
    const chars = ['大', '语', '言', '模', '型', '，', '开', '源'];
    const tokenEls = [];
    chars.forEach((ch, i) => {
      const t = document.createElement('span');
      t.className = 'ple-token';
      t.textContent = 't' + (i + 1) + ' ' + ch;
      tokensEl.appendChild(t);
      tokenEls.push(t);
    });
    const cells = [];
    for (let i = 0; i < 256; i++) {
      const c = document.createElement('div');
      c.className = 'ple-cell';
      grid.appendChild(c);
      cells.push(c);
    }
    const status = $('#ple-status');
    let cur = 0;

    function hash(i) { return (i * 73 + 19) % 256; }

    function reset() {
      cells.forEach((c) => c.className = 'ple-cell');
      tokenEls.forEach((t) => t.classList.remove('ctx', 'cur'));
      cur = 0;
      apply();
    }

    function apply() {
      tokenEls.forEach((t, i) => {
        t.classList.toggle('cur', i === cur);
        t.classList.toggle('ctx', i === cur - 1 || i === cur - 2);
      });
      cells.forEach((c) => c.className = 'ple-cell');
      const picked = new Set();
      for (let j = 0; j < 16; j++) {
        let h = hash(cur * 17 + j);
        while (picked.has(h)) h = (h + 1) % 256;
        picked.add(h);
        cells[h].classList.add(j < 8 ? 'bi' : 'tri');
      }
      // flash a few
      picked.forEach((h, n) => {
        if (n < 3) {
          cells[h].classList.add('flash');
          setTimeout(() => cells[h] && cells[h].classList.remove('flash'), 180);
        }
      });
      status.textContent = 'token ' + (cur + 1) + '：8 bigram + 8 trigram → 16×128 = 2048 维；整表 20.5B 参数，可放 SSD';
    }

    function tick() {
      cur = (cur + 1) % chars.length;
      apply();
    }

    makeAnim({
      root: '#ple-grid',
      playBtn: '#ple-play',
      stepBtn: '#ple-step-btn',
      interval: 1500,
      tick,
      reset,
    });
  })();

  /* ======================================================================
     5. MSA2 lookahead
     ====================================================================== */
  (function msa2() {
    const indexEl = $('#msa2-index');
    const mainEl = $('#msa2-main');
    if (!indexEl || !mainEl) return;
    const n = 64;
    const idxBlocks = [];
    const mainBlocks = [];
    for (let i = 0; i < n; i++) {
      const a = document.createElement('div'); a.className = 'msa2-block'; a.setAttribute('data-tip', '16-token block ' + (i + 1)); indexEl.appendChild(a); idxBlocks.push(a);
      const b = document.createElement('div'); b.className = 'msa2-block'; b.setAttribute('data-tip', 'main block ' + (i + 1)); mainEl.appendChild(b); mainBlocks.push(b);
    }
    // demo selection: every 4th block, 16 total
    const selected = [];
    for (let i = 3; i < n; i += 4) selected.push(i);
    const phases = [0, 1, 2].map((i) => $('#msa2-phase-' + i));
    const status = $('#msa2-status');
    let step = 0;

    function reset() {
      idxBlocks.forEach((b) => b.className = 'msa2-block');
      mainBlocks.forEach((b) => b.className = 'msa2-block');
      phases.forEach((p) => p && p.classList.remove('on'));
      step = 0;
      apply();
    }

    function apply() {
      phases.forEach((p, i) => p && p.classList.toggle('on', i === step));
      if (step === 0) {
        idxBlocks.forEach((b) => b.classList.add('idx'));
        mainBlocks.forEach((b) => b.classList.remove('sel', 'hot'));
        status.textContent = '① Index Branch @ n−2：16 Q / 1 K，给 16-token 块打分；4× 压缩 index key';
      } else if (step === 1) {
        idxBlocks.forEach((b) => { b.classList.add('idx'); b.classList.remove('hot'); });
        selected.forEach((i) => { idxBlocks[i].classList.add('hot'); mainBlocks[i].classList.add('sel'); });
        status.textContent = '② top-128 块（演示 16）+ lookahead 预取；SSD 读藏在 layer n−2 后面';
      } else {
        idxBlocks.forEach((b) => b.classList.add('idx'));
        selected.forEach((i) => { idxBlocks[i].classList.add('hot'); mainBlocks[i].classList.add('sel'); });
        status.textContent = '③ Main Branch @ n：128 Q / 1 shared KV head，在 2048 tokens 上精确 attention';
      }
    }

    function tick() { step = (step + 1) % 3; apply(); }

    makeAnim({
      root: '#msa2-index',
      playBtn: '#msa2-play',
      stepBtn: '#msa2-step-btn',
      interval: 1400,
      tick,
      reset,
    });
  })();

  /* ======================================================================
     6. MFlashKV
     ====================================================================== */
  (function flashkv() {
    const hbm = $('#fkv-hbm');
    const ssd = $('#fkv-ssd');
    if (!hbm || !ssd) return;
    const hCells = [], sCells = [];
    for (let i = 0; i < 32; i++) {
      const h = document.createElement('div'); h.className = 'fkv-cell'; h.setAttribute('data-tip', 'HBM slot ' + (i + 1)); hbm.appendChild(h); hCells.push(h);
      const s = document.createElement('div'); s.className = 'fkv-cell cold'; s.setAttribute('data-tip', 'SSD page ' + (i + 1) + ' · 4KiB'); ssd.appendChild(s); sCells.push(s);
    }
    const status = $('#fkv-status');
    const move = [4, 9, 17];
    let step = 0;

    function reset() {
      hCells.forEach((c) => c.className = 'fkv-cell');
      sCells.forEach((c) => c.className = 'fkv-cell cold');
      step = 0;
      apply();
    }

    function apply() {
      if (step === 0) {
        hCells.forEach((c) => c.classList.remove('hot'));
        sCells.forEach((c) => c.classList.remove('move'));
        status.textContent = '① 完整历史在 SSD；HBM 只保留 index + sink/local + 热 KV';
      } else if (step === 1) {
        move.forEach((i) => { sCells[i].classList.add('move'); });
        status.textContent = '② lookahead 选中 3 个历史块；每块 16 tokens × 256 dim × 1B = 4KiB';
      } else if (step === 2) {
        move.forEach((i) => { sCells[i].classList.remove('move'); hCells[i].classList.add('hot'); });
        status.textContent = '③ GPU 异步读入 HBM；completion kernel 在 attention 前校验可见性';
      } else {
        move.forEach((i) => { hCells[i].classList.remove('hot'); sCells[i].classList.add('move'); });
        status.textContent = '④ 用完释放/回写；没有常驻 polling kernel';
      }
    }

    function tick() { step = (step + 1) % 4; apply(); }

    makeAnim({
      root: '#fkv-hbm',
      playBtn: '#fkv-play',
      stepBtn: '#fkv-step-btn',
      interval: 1300,
      tick,
      reset,
    });
  })();

  /* ======================================================================
     7. MoE routing + MOPD
     ====================================================================== */
  (function moe() {
    const expertGrid = $('#moe-experts');
    const tokenList = $('#moe-token-list');
    const teachersEl = $('#mopd-teachers');
    if (!expertGrid || !tokenList) return;
    const expertCells = [];
    for (let i = 0; i < 48; i++) {
      const c = document.createElement('div');
      c.className = 'moe-expert' + (i === 47 ? ' shared' : '');
      c.setAttribute('data-tip', i === 47 ? 'shared expert' : 'routed expert ' + (i + 1));
      expertGrid.appendChild(c);
      expertCells.push(c);
    }
    const tokens = ['def solve()', 'return x', 'assert ok'];
    const tokenEls = tokens.map((t) => {
      const d = document.createElement('div'); d.className = 'moe-token'; d.textContent = t; tokenList.appendChild(d); return d;
    });
    const teacherEls = [];
    if (teachersEl) {
      for (let i = 0; i < 28; i++) {
        const d = document.createElement('div');
        d.className = 'mopd-t';
        d.textContent = 'E' + String(i + 1).padStart(2, '0');
        teachersEl.appendChild(d);
        teacherEls.push(d);
      }
    }
    const status = $('#moe-status');
    const picks = [[2, 7, 13, 21], [5, 11, 18, 30], [1, 9, 24, 33]];
    let step = 0;

    function reset() {
      expertCells.forEach((c) => c.classList.remove('sel', 'dim'));
      tokenEls.forEach((t) => t.classList.remove('on'));
      teacherEls.forEach((t) => t.classList.remove('on'));
      step = 0;
      apply();
    }

    function apply() {
      tokenEls.forEach((t, i) => t.classList.toggle('on', i === step));
      expertCells.forEach((c, i) => {
        const isShared = i === 47;
        const picked = picks[step].includes(i);
        c.classList.toggle('sel', picked);
        c.classList.toggle('dim', !picked && !isShared);
      });
      teacherEls.forEach((t, i) => t.classList.toggle('on', i % 3 === step || i < 4));
      status.textContent = 'token ' + (step + 1) + ' → experts [' + picks[step].join(', ') + '] + shared · 28 个领域 expert 最终 MOPD 成 1 个模型';
    }

    function tick() { step = (step + 1) % 3; apply(); }

    makeAnim({
      root: '#moe-experts',
      playBtn: '#moe-play',
      stepBtn: '#moe-step-btn',
      interval: 1600,
      tick,
      reset,
    });
  })();

})();
