/* ==========================================================================
   LLM Radar 2026-12-09 — interactions & self-contained animations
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
      timer = window.setInterval(tick, opts.interval || 1500);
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

    setPlaying(false);
    if (opts.reset) opts.reset();
    anims[id] = { play, pause, step, reset, root };
    return anims[id];
  }

  /* ======================================================================
     1. LingDT — pointer head vs span head
     ====================================================================== */
  (function lingdt() {
    const root = $('#lingdt-anim');
    if (!root) return;
    const prompt = $('#ld-prompt');
    const options = $('#ld-options');
    const spanBox = $('#ld-span');
    const cost = $('#ld-cost');
    const readout = $('#ld-readout');
    const status = $('#ld-status');
    const status2 = $('#ld-status-2');
    const backbone = $('#ld-backbone');
    const head = $('#ld-head');
    const output = $('#ld-output');
    const headTitle = $('#ld-head-title');
    const headSub = $('#ld-head-sub');
    const outTitle = $('#ld-out-title');
    const outSub = $('#ld-out-sub');
    const btnChoice = $('#ld-mode-choice');
    const btnSpan = $('#ld-mode-span');

    const choices = [
      { id: 'A', text: '转人工客服', logit: -0.4 },
      { id: 'B', text: '查询订单状态', logit: 1.2 },
      { id: 'C', text: '申请退款', logit: 2.6 },
      { id: 'D', text: '修改收货地址', logit: 0.7 }
    ];
    const probs = (() => {
      const ex = choices.map((c) => Math.exp(c.logit));
      const s = ex.reduce((a, b) => a + b, 0);
      return ex.map((v) => v / s);
    })();
    const winner = probs.indexOf(Math.max.apply(null, probs));

    const spanTokens = ['Schedule', 'a', 'meeting', 'with', 'Alex', 'tomorrow', 'in', 'Shanghai'];
    const spanSlots = [
      { name: 'person', idx: 4, value: 'Alex' },
      { name: 'date', idx: 5, value: 'tomorrow' },
      { name: 'location', idx: 7, value: 'Shanghai' }
    ];

    const choicePrompt = '<b>state</b>: 用户说「我的订单三天没发货」<br><b>instruction</b>: 选择最合适的工具<br>' +
      '<span class="opt">&lt;jev_option&gt;</span>转人工客服<span class="opt">&lt;/jev_option&gt;</span> ' +
      '<span class="opt">&lt;jev_option&gt;</span>查询订单状态<span class="opt">&lt;/jev_option&gt;</span> ' +
      '<span class="opt">&lt;jev_option&gt;</span>申请退款<span class="opt">&lt;/jev_option&gt;</span> ' +
      '<span class="opt">&lt;jev_option&gt;</span>修改收货地址<span class="opt">&lt;/jev_option&gt;</span> ' +
      '<span class="ctl">&lt;single_decide&gt;</span>';

    const spanPrompt = '<span class="content">&lt;arg_value&gt;</span>Schedule a meeting with Alex tomorrow in Shanghai<span class="content">&lt;/arg_value&gt;</span> ' +
      '<span class="opt">&lt;arg_key&gt;</span>person<span class="ctl">&lt;slot_decide&gt;</span> ' +
      '<span class="opt">&lt;arg_key&gt;</span>date<span class="ctl">&lt;slot_decide&gt;</span> ' +
      '<span class="opt">&lt;arg_key&gt;</span>location<span class="ctl">&lt;slot_decide&gt;</span>';

    const textsChoice = [
      '<b>Step 0 · packed prompt。</b>状态、指令、4 个选项和 &lt;single_decide&gt; 被拼成一条序列；还没有前向。',
      '<b>Step 1 · 一次 backbone 前向。</b>24 层 Ling-3.0-tiny 处理整条 prompt；7.9B total，但每 token 只激活 1.3B。',
      '<b>Step 2 · 取 q / k。</b>决策 token 的 hidden state 过 W_q 得到 query；每个 &lt;/jev_option&gt; 的 hidden state 过 W_k 得到 key。',
      '<b>Step 3 · 点积打分。</b>4 个候选各得一个 logit；这一步只有 4×256 维点积，计算量可以忽略。',
      '<b>Step 4 · softmax + argmax。</b>「申请退款」以 69.2% 胜出。没有生成任何自然语言 token。',
      '<b>Step 5 · 成本对比。</b>AR 方案要生成「答案是 C」等若干 token，需要多次 decode；LingDT 只做 1 次前向 + 1.57M 参数的头。'
    ];

    const textsSpan = [
      '<b>Step 0 · packed prompt。</b>原文放进 &lt;arg_value&gt;，三个槽位查询放在后面；每个槽位以 &lt;slot_decide&gt; 结尾。',
      '<b>Step 1 · 一次 backbone 前向。</b>所有 token 共享同一份 hidden states；content 窗口是 &lt;arg_value&gt; 到 &lt;/arg_value&gt; 之间。',
      '<b>Step 2 · 每个槽位一个 query。</b>slot_decide 的 hidden state 过 W_q 得到 query；不同槽位只换 query，不重复跑 backbone。',
      '<b>Step 3 · 逐 token BIO。</b>query 与 content hidden state 做 element-wise 乘法 + GELU，再映射到 B/I/O 三类。',
      '<b>Step 4 · 解码 span。</b>person→Alex、date→tomorrow、location→Shanghai；一次前向抽完三个字段。',
      '<b>Step 5 · 成本对比。</b>生成式抽取要让模型把字段值逐 token 写出来；LingDT 只输出 3 类标签，输出长度与字段值长度无关。'
    ];

    let mode = 'choice';
    let stage = 0;

    function clearActive() {
      [backbone, head, output].forEach((el) => el.classList.remove('active'));
    }

    function renderChoice() {
      prompt.innerHTML = choicePrompt;
      options.style.display = 'grid';
      spanBox.classList.remove('show');
      headTitle.textContent = 'pointer head';
      headSub.textContent = '4 tensors · 1.57M params';
      outTitle.textContent = 'argmax';
      outSub.textContent = '不生成 token';
      clearActive();
      if (stage >= 1) backbone.classList.add('active');
      if (stage >= 2) head.classList.add('active');
      if (stage >= 4) output.classList.add('active');

      const maxAbs = Math.max.apply(null, choices.map((c) => Math.abs(c.logit)));
      options.innerHTML = choices.map((c, i) => {
        const showScore = stage >= 3;
        const win = stage >= 4 && i === winner;
        const pct = stage >= 4 ? (probs[i] * 100).toFixed(1) + '%' : (showScore ? c.logit.toFixed(1) : '—');
        const bar = stage >= 3 ? Math.max(6, (Math.abs(c.logit) / maxAbs) * 100) : 0;
        return '<div class="ld-option' + (win ? ' winner' : '') + '">' +
          '<span class="oid">' + c.id + '</span>' +
          '<span class="otext">' + c.text + '</span>' +
          '<span class="oscore">' + pct + '</span>' +
          '<span class="obar"><i style="width:' + bar + '%"></i></span>' +
          '</div>';
      }).join('');

      cost.classList.toggle('show', stage >= 5);
      if (stage >= 5) {
        cost.innerHTML = '<div class="cbox"><strong>AR 生成</strong><span>prefill + N 次 decode；N = 输出 token 数</span><div class="big">N × forward</div></div>' +
          '<div class="cbox win"><strong>LingDT</strong><span>1 次 prefill + 4×256 点积 + softmax</span><div class="big">1 × forward</div></div>';
      }
      readout.innerHTML = '<div class="anim-readout-title">' + ['Step 0 · packed prompt', 'Step 1 · backbone forward', 'Step 2 · q / k', 'Step 3 · dot product', 'Step 4 · softmax + argmax', 'Step 5 · cost'][stage] + '</div><div class="anim-readout-body">' + textsChoice[stage] + '</div>';
      status.textContent = 'step ' + stage + ' / 5 · ' + ['prompt', 'prefill', 'q/k', 'score', 'argmax', 'cost'][stage];
      status2.textContent = 'choice mode · 5 steps';
    }

    function renderSpan() {
      prompt.innerHTML = spanPrompt;
      options.style.display = 'none';
      spanBox.classList.add('show');
      headTitle.textContent = 'span head';
      headSub.textContent = '6 tensors · query-conditioned BIO';
      outTitle.textContent = 'BIO → spans';
      outSub.textContent = '输出长度与字段值无关';
      clearActive();
      if (stage >= 1) backbone.classList.add('active');
      if (stage >= 2) head.classList.add('active');
      if (stage >= 4) output.classList.add('active');

      const tags = spanTokens.map((_, i) => {
        if (stage < 3) return '·';
        if (spanSlots.some((s) => s.idx === i)) return 'B';
        return 'O';
      });
      const tokenHtml = spanTokens.map((t, i) => {
        const cls = stage >= 3 ? tags[i] : '';
        return '<span class="ld-token ' + cls + '">' + t + '</span>';
      }).join('');
      const rows = spanSlots.map((s) => {
        const val = stage >= 4 ? s.value : '—';
        return '<div class="ld-slot-row"><span class="sname">' + s.name + '</span><span class="sval">' + val + '</span></div>';
      }).join('');
      spanBox.innerHTML = '<div class="ld-span-line">' + tokenHtml + '</div>' +
        '<div class="ld-slot-row" style="margin-top:2px"><span class="sname">slot</span><span class="sval">query → B/I/O → span</span></div>' + rows;

      cost.classList.toggle('show', stage >= 5);
      if (stage >= 5) {
        cost.innerHTML = '<div class="cbox"><strong>生成式抽取</strong><span>字段值越长，decode 越久；还要解析格式</span><div class="big">O(output)</div></div>' +
          '<div class="cbox win"><strong>LingDT span head</strong><span>K 个槽位 × L 个 token × 3 类；一次前向</span><div class="big">1 × forward</div></div>';
      }
      readout.innerHTML = '<div class="anim-readout-title">' + ['Step 0 · packed prompt', 'Step 1 · backbone forward', 'Step 2 · slot queries', 'Step 3 · BIO logits', 'Step 4 · decode spans', 'Step 5 · cost'][stage] + '</div><div class="anim-readout-body">' + textsSpan[stage] + '</div>';
      status.textContent = 'step ' + stage + ' / 5 · ' + ['prompt', 'prefill', 'queries', 'BIO', 'spans', 'cost'][stage];
      status2.textContent = 'span mode · 5 steps';
    }

    function render() {
      if (mode === 'choice') renderChoice(); else renderSpan();
    }

    btnChoice.addEventListener('click', () => {
      mode = 'choice';
      stage = 0;
      btnChoice.classList.add('active');
      btnSpan.classList.remove('active');
      render();
    });
    btnSpan.addEventListener('click', () => {
      mode = 'span';
      stage = 0;
      btnSpan.classList.add('active');
      btnChoice.classList.remove('active');
      render();
    });

    makeAnim('lingdt-anim', {
      interval: 1600,
      tick() {
        stage = (stage + 1) % 6;
        render();
        return stage;
      },
      reset() {
        stage = 0;
        render();
      }
    });
  })();

  /* ======================================================================
     2. BerryLM — 40-layer 3:1 stack
     ====================================================================== */
  (function berryStack() {
    const root = $('#berry-anim');
    if (!root) return;
    const board = $('#berry-board');
    const kdaEl = $('#berry-kda');
    const fullEl = $('#berry-full');
    const kvEl = $('#berry-kv');
    const kdaBar = $('#berry-kda-bar');
    const fullBar = $('#berry-full-bar');
    const kvBar = $('#berry-kv-bar');
    const readout = $('#berry-readout');
    const status = $('#berry-status');
    const status2 = $('#berry-status-2');

    const cells = [];
    for (let i = 0; i < 40; i++) {
      const c = document.createElement('div');
      const kind = (i % 4 === 3) ? 'full' : 'kda';
      c.className = 'berry-cell ' + kind;
      c.textContent = String(i + 1);
      c.setAttribute('data-tip', 'Layer ' + (i + 1) + ' · ' + (kind === 'full' ? 'GQA full attention' : 'KDA linear attention') + ' · block ' + (Math.floor(i / 8) + 1));
      board.appendChild(c);
      cells.push(c);
    }

    const texts = [
      '<b>Step 0 · 40 层全灰。</b>每个块 8 层：3 层 KDA + 1 层全注意力，重复 10 次，共 5 个块。全注意力只占 10/40。',
      '<b>Block 1 · 6 KDA + 2 full。</b>前 8 层里只有第 4、8 层保存随 context 增长的 KV；其余 6 层用固定大小的 KDA state。',
      '<b>Block 2 · 12 KDA + 4 full。</b>累计 4 层全注意力；256K 上下文下 KV 约 2.1GB。KDA state 仍约 60MiB/sequence。',
      '<b>Block 3 · 18 KDA + 6 full。</b>累计 6 层全注意力；KV 约 3.1GB。3:1 的节奏没有变：每 4 层只有 1 层全注意力。',
      '<b>Block 4 · 24 KDA + 8 full。</b>累计 8 层全注意力；KV 约 4.2GB。KDA 负责中程记忆，全注意力负责全局检索。',
      '<b>Block 5 · 30 KDA + 10 full。</b>40 层完成：30 KDA + 10 GQA。256K 上下文 KV 约 5.2GB；线性 state 约 60MiB/sequence。'
    ];

    let stage = 0;

    function render() {
      const revealedBlocks = stage;
      cells.forEach((c, i) => {
        const block = Math.floor(i / 8);
        c.classList.toggle('dim', block >= revealedBlocks);
        c.classList.toggle('active', stage > 0 && block === revealedBlocks - 1);
      });
      const kda = stage * 6;
      const full = stage * 2;
      const kv = stage * 1.05;
      kdaEl.textContent = kda + ' / 30';
      fullEl.textContent = full + ' / 10';
      kvEl.textContent = kv.toFixed(1) + ' GB';
      kdaBar.style.width = (kda / 30 * 100).toFixed(1) + '%';
      fullBar.style.width = (full / 10 * 100).toFixed(1) + '%';
      kvBar.style.width = (kv / 5.24 * 100).toFixed(1) + '%';
      readout.innerHTML = '<div class="anim-readout-title">Step ' + stage + ' · ' + (stage === 0 ? '40 layers' : 'block ' + stage) + '</div><div class="anim-readout-body">' + texts[stage] + '</div>';
      status.textContent = 'step ' + stage + ' / 5 · ' + (stage === 0 ? '40 layers' : 'block ' + stage);
      status2.textContent = '5 blocks · 3:1';
    }

    makeAnim('berry-anim', {
      interval: 1700,
      tick() {
        stage = (stage + 1) % 6;
        render();
        return stage;
      },
      reset() {
        stage = 0;
        render();
      }
    });
  })();

  /* ======================================================================
     3. KDA — per-channel decay + delta write + query read
     ====================================================================== */
  (function kda() {
    const root = $('#kda-anim');
    if (!root) return;
    const matrix = $('#kda-matrix');
    const alphaBox = $('#kda-alpha');
    const op = $('#kda-op');
    const readout = $('#kda-readout');
    const status = $('#kda-status');
    const status2 = $('#kda-status-2');
    const btnChannel = $('#kda-mode-channel');
    const btnScalar = $('#kda-mode-scalar');

    const N = 6;
    const cells = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = document.createElement('div');
        cell.className = 'kda-cell';
        cell.textContent = '0';
        cell.setAttribute('data-tip', 'state[' + r + '][' + c + ']');
        matrix.appendChild(cell);
        cells.push(cell);
      }
    }

    const channelAlpha = [0.92, 0.78, 0.64, 0.50, 0.36, 0.22];
    let mode = 'channel';
    let stage = 0;

    function alpha() {
      return mode === 'channel' ? channelAlpha : [0.55, 0.55, 0.55, 0.55, 0.55, 0.55];
    }

    function render() {
      const a = alpha();
      // reset
      cells.forEach((c) => {
        c.className = 'kda-cell';
        c.style.opacity = '1';
      });
      alphaBox.innerHTML = a.map((v, i) => '<div class="row"><span>c' + (i + 1) + '</span><i><em style="width:' + (v * 100).toFixed(0) + '%"></em></i><span>' + v.toFixed(2) + '</span></div>').join('');

      if (stage >= 1) {
        cells.forEach((c, i) => {
          c.style.opacity = String(0.25 + 0.75 * a[Math.floor(i / N)]);
        });
      }
      if (stage === 2) {
        // delta write: highlight one column
        cells.forEach((c, i) => {
          if (i % N === 3) c.classList.add('write');
          c.textContent = (i % N === 3) ? 'k' : '·';
        });
        op.textContent = 'Δ = β_t (v_t − S_{t−1}ᵀ k_t)';
      } else if (stage >= 3) {
        cells.forEach((c, i) => {
          const r = Math.floor(i / N), col = i % N;
          const v = Math.max(0, Math.sin((r + 1) * (col + 2) + stage) * 0.5 + 0.5);
          c.textContent = v.toFixed(1).replace('0.', '.');
          c.classList.add('hot');
          if (stage === 4) c.classList.add('read');
          if (stage >= 2 && col === 3) c.classList.add('write');
        });
        op.textContent = stage === 4 ? 'o_t = q_tᵀ S_t' : 'S_t = S_{t−1}·exp(g_t) + k_t Δᵀ';
      } else {
        cells.forEach((c) => { c.textContent = '0'; });
        op.textContent = 'S₀ = 0';
      }

      const texts = [
        '<b>Step 0 · 空状态。</b>KDA 的 recurrent state 是一个 d_k × d_v 矩阵；这里用 6×6 示意，实际每头 128×128。',
        '<b>Step 1 · 按通道遗忘。</b>每一行（一个 key 通道）有自己的 decay α；per-channel 模式下 α 从 0.92 到 0.22，标量门则所有行相同。',
        '<b>Step 2 · delta 写入。</b>先算当前状态对 value 的预测 Sᵀk，再只写入预测误差 β(v − Sᵀk)；不是覆盖，是修正。',
        '<b>Step 3 · 状态更新。</b>旧状态按通道衰减后，加上 kΔᵀ。这样每个通道可以保留不同时间尺度的记忆。',
        '<b>Step 4 · query 读取。</b>输出 o = qᵀS；读取不改变状态。整个流程没有随 context 增长的 KV cache。'
      ];
      readout.innerHTML = '<div class="anim-readout-title">Step ' + stage + ' · ' + ['S₀', 'decay', 'delta write', 'update', 'read'][stage] + '</div><div class="anim-readout-body">' + texts[stage] + '</div>';
      status.textContent = 'step ' + stage + ' / 4 · ' + ['S₀', 'decay', 'write', 'update', 'read'][stage];
      status2.textContent = mode === 'channel' ? 'per-channel gate' : 'scalar gate (contrast)';
    }

    btnChannel.addEventListener('click', () => {
      mode = 'channel';
      stage = 0;
      btnChannel.classList.add('active');
      btnScalar.classList.remove('active');
      render();
    });
    btnScalar.addEventListener('click', () => {
      mode = 'scalar';
      stage = 0;
      btnScalar.classList.add('active');
      btnChannel.classList.remove('active');
      render();
    });

    makeAnim('kda-anim', {
      interval: 1700,
      tick() {
        stage = (stage + 1) % 5;
        render();
        return stage;
      },
      reset() {
        stage = 0;
        render();
      }
    });
  })();

  /* ======================================================================
     4. AttnRes — block summaries + pseudo-query + gate
     ====================================================================== */
  (function attnres() {
    const root = $('#attnres-anim');
    if (!root) return;
    const lanesBox = $('#ar-lanes');
    const weightsBox = $('#ar-weights');
    const readout = $('#ar-readout');
    const status = $('#ar-status');
    const status2 = $('#ar-status-2');

    const names = ['B0', 'B1', 'B2', 'B3', 'B4', 'stream'];
    const logits = [0.2, 0.5, 1.2, 0.8, 0.3, 1.5];
    const ex = logits.map((v) => Math.exp(v));
    const sum = ex.reduce((a, b) => a + b, 0);
    const probs = ex.map((v) => v / sum);

    const lanes = names.map((name, i) => {
      const row = document.createElement('div');
      row.className = 'ar-lane' + (name === 'stream' ? ' current' : '');
      row.innerHTML = '<span>' + name + '</span><span class="lane-bar"><i></i></span><span class="lane-w">—</span>';
      lanesBox.appendChild(row);
      return row;
    });

    let stage = 0;

    function render() {
      lanes.forEach((row, i) => {
        row.classList.toggle('on', stage === 0 ? i === 5 : true);
        const bar = row.querySelector('.lane-bar i');
        const w = row.querySelector('.lane-w');
        if (stage >= 2) {
          bar.style.width = (probs[i] * 100).toFixed(1) + '%';
          w.textContent = (probs[i] * 100).toFixed(1) + '%';
        } else {
          bar.style.width = '0%';
          w.textContent = '—';
        }
      });
      weightsBox.innerHTML = stage >= 2
        ? names.map((n, i) => '<span class="w' + (probs[i] > 0.2 ? ' hot' : '') + '">' + n + ' · ' + (probs[i] * 100).toFixed(1) + '%</span>').join('')
        : '<span class="w">softmax over block summaries + current</span>';

      const texts = [
        '<b>Step 0 · 只有当前流。</b>标准残差：每层只接收上一层的结果，历史 block 不参与。',
        '<b>Step 1 · 提交 block summary。</b>每 8 层把 residual stream 提交为一个 summary；40 层共 5 个 block summary，加上当前流共 6 个候选。',
        '<b>Step 2 · pseudo-query 打分。</b>对 6 个候选做 RMSNorm，再与 learned pseudo-query 点积；softmax 得到深度方向的混合权重。',
        '<b>Step 3 · gate 拉回 identity。</b>out = stream + tanh(g) · (mixed − stream)；g 初始为 0，所以训练开始时等价于标准残差。'
      ];
      readout.innerHTML = '<div class="anim-readout-title">Step ' + stage + ' · ' + ['current stream', 'block summaries', 'softmax weights', 'gated mix'][stage] + '</div><div class="anim-readout-body">' + texts[stage] + '</div>';
      status.textContent = 'step ' + stage + ' / 3 · ' + ['current stream', 'block summaries', 'softmax', 'gated mix'][stage];
      status2.textContent = 'gate init = identity';
    }

    makeAnim('attnres-anim', {
      interval: 1700,
      tick() {
        stage = (stage + 1) % 4;
        render();
        return stage;
      },
      reset() {
        stage = 0;
        render();
      }
    });
  })();

  /* ======================================================================
     5. Memory ladder
     ====================================================================== */
  (function memLadder() {
    const svg = $('#mem-ladder');
    if (!svg) return;
    const data = [
      ['LingDT BF16', 15.8, '#00a888', '15.8GB'],
      ['BerryLM Q4', 11.27, '#338ced', '11.3GB'],
      ['BerryLM FP8', 17.8, '#338ced', '17.8GB'],
      ['BerryLM BF16', 36.6, '#338ced', '36.6GB']
    ];
    const W = 860, H = 360, left = 190, right = 790, top = 46, rowH = 46;
    const minL = 0, maxL = 2;
    const x = (v) => left + ((Math.log10(v) - minL) / (maxL - minL)) * (right - left);

    [1, 3, 10, 30, 100].forEach((t) => {
      const gx = x(t);
      svg.appendChild(svgEl('line', { x1: gx, y1: top - 12, x2: gx, y2: H - 64, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: gx, y: H - 42, class: 'tick', 'text-anchor': 'middle' }, t + 'GB'));
    });

    data.forEach((d, i) => {
      const y = top + i * rowH;
      const w = Math.max(3, x(d[1]) - left);
      svg.appendChild(svgEl('text', { x: left - 10, y: y + 14, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', { x: left, y: y, width: w, height: 20, rx: 4, fill: d[2], opacity: 0.85, 'data-tip': d[0] + ' · ' + d[3] }));
      svg.appendChild(svgEl('text', { x: left + w + 7, y: y + 14, class: 'value' }, d[3]));
    });

    const hx = x(7.4);
    svg.appendChild(svgEl('line', { x1: hx, y1: top - 18, x2: hx, y2: H - 64, stroke: '#dc3c3d', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }));
    svg.appendChild(svgEl('text', { x: hx + 6, y: top - 24, class: 'tick', fill: '#ff9b7a' }, 'host RAM 7.4GiB'));

    const dx = x(13);
    svg.appendChild(svgEl('line', { x1: dx, y1: top - 18, x2: dx, y2: H - 64, stroke: '#8ea0b5', 'stroke-width': 1, 'stroke-dasharray': '3 5' }));
    svg.appendChild(svgEl('text', { x: dx + 6, y: H - 70, class: 'tick', fill: '#8ea0b5' }, 'disk free 13GB'));

    svg.appendChild(svgEl('text', { x: 14, y: 20, class: 'muted-label' }, 'weight footprint · log scale · GB'));
  })();

  /* ======================================================================
     6. LingDT win/loss chart
     ====================================================================== */
  (function winloss() {
    const svg = $('#lingdt-winloss');
    if (!svg) return;
    const data = [
      ['SemIf-144', -4.17],
      ['Scienthoon', 2.86],
      ['WANLI-256', -4.69],
      ['TypeSafe-102', -3.93],
      ['JevBench-231', 7.36],
      ['BANKING77', 13.45],
      ['Transfer-v9', 2.97],
      ['Decision-v7-dev', 0.55],
      ['Decision-v7-test', 1.50],
      ['Transfer-v4-dev', 0.46],
      ['Transfer-v4-test', -0.61],
      ['MASSIVE-en', -0.29],
      ['Nimble-282', -4.61],
      ['JEVal', 19.09],
      ['OpenDecision', -15.34]
    ];
    const W = 860, H = 470, left = 148, right = 790, top = 42, rowH = 26;
    const minV = -20, maxV = 20;
    const x = (v) => left + ((v - minV) / (maxV - minV)) * (right - left);

    [ -20, -10, 0, 10, 20 ].forEach((t) => {
      svg.appendChild(svgEl('line', { x1: x(t), y1: top - 10, x2: x(t), y2: H - 42, class: t === 0 ? 'axis' : 'grid' }));
      svg.appendChild(svgEl('text', { x: x(t), y: H - 22, class: 'tick', 'text-anchor': 'middle' }, (t > 0 ? '+' : '') + t));
    });
    svg.appendChild(svgEl('text', { x: left, y: 18, class: 'muted-label' }, '← LingDT worse    Δ vs SII-Decision-27B    LingDT better →'));

    data.forEach((d, i) => {
      const y = top + i * rowH;
      const v = d[1];
      const barW = Math.abs(x(v) - x(0));
      const bx = v >= 0 ? x(0) : x(v);
      svg.appendChild(svgEl('text', { x: left - 10, y: y + 12, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', {
        x: bx, y: y, width: Math.max(2, barW), height: 14, rx: 3,
        fill: v >= 0 ? '#00a888' : '#e76624', opacity: 0.85,
        'data-tip': d[0] + ' · ' + (v > 0 ? '+' : '') + v.toFixed(2) + ' pts vs SII-Decision-27B'
      }));
      svg.appendChild(svgEl('text', { x: v >= 0 ? x(v) + 6 : x(v) - 6, y: y + 12, class: 'value', 'text-anchor': v >= 0 ? 'start' : 'end' }, (v > 0 ? '+' : '') + v.toFixed(1)));
    });

    svg.appendChild(svgEl('text', { x: 14, y: 18, class: 'muted-label' }, '8 wins · 7 losses · macro +0.98'));
  })();

  /* ======================================================================
     7. BerryLM MERA chart
     ====================================================================== */
  (function meraChart() {
    const svg = $('#berry-mera');
    if (!svg) return;
    const data = [
      ['Gemma 4 26B-A4B', 45.2],
      ['BerryLM-OS', 40.7],
      ['Qwen3.6-35B-A3B', 39.1],
      ['Qwen3.5-35B-A3B', 33.0],
      ['gpt-oss-20b', 27.4],
      ['Nemotron 3.5 30B-A3B', 23.9],
      ['Qwen3.5-9B', 18.6],
      ['LFM2.5-2.6B', 12.0],
      ['Qwen3.5-4B', 9.3]
    ];
    const W = 860, H = 420, left = 210, right = 790, top = 34, rowH = 38;
    const maxV = 50;
    const x = (v) => left + (v / maxV) * (right - left);

    [0, 10, 20, 30, 40, 50].forEach((t) => {
      svg.appendChild(svgEl('line', { x1: x(t), y1: top - 10, x2: x(t), y2: H - 34, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(t), y: H - 14, class: 'tick', 'text-anchor': 'middle' }, String(t)));
    });

    data.forEach((d, i) => {
      const y = top + i * rowH;
      const hi = d[0] === 'BerryLM-OS';
      svg.appendChild(svgEl('text', { x: left - 10, y: y + 13, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', {
        x: left, y: y, width: Math.max(2, x(d[1]) - left), height: 17, rx: 4,
        fill: hi ? '#00a888' : '#338ced', opacity: hi ? 1 : 0.55,
        'data-tip': d[0] + ' · MERA v2 ' + d[1].toFixed(1)
      }));
      svg.appendChild(svgEl('text', { x: x(d[1]) + 7, y: y + 13, class: 'value' }, d[1].toFixed(1)));
    });

    svg.appendChild(svgEl('text', { x: 14, y: 18, class: 'muted-label' }, 'MERA v2 overall · think mode · vendor-run with official harness'));
  })();

  /* ======================================================================
     8. BerryLM RU Arena chart
     ====================================================================== */
  (function ruArenaChart() {
    const svg = $('#berry-ruarena');
    if (!svg) return;
    const data = [
      ['Gemma 4 26B-A4B', 69.2],
      ['Qwen3.6-35B-A3B', 66.6],
      ['BerryLM-OS', 49.2],
      ['gpt-oss-20b', 44.2],
      ['Qwen3.5-35B-A3B', 38.1],
      ['Qwen3.5-9B', 18.1],
      ['Nemotron 3.5 30B-A3B', 16.7],
      ['Qwen3.5-4B', 8.4],
      ['LFM2.5-2.6B', 5.9]
    ];
    const W = 860, H = 420, left = 210, right = 790, top = 34, rowH = 38;
    const maxV = 80;
    const x = (v) => left + (v / maxV) * (right - left);

    [0, 20, 40, 60, 80].forEach((t) => {
      svg.appendChild(svgEl('line', { x1: x(t), y1: top - 10, x2: x(t), y2: H - 34, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(t), y: H - 14, class: 'tick', 'text-anchor': 'middle' }, String(t)));
    });

    data.forEach((d, i) => {
      const y = top + i * rowH;
      const hi = d[0] === 'BerryLM-OS';
      svg.appendChild(svgEl('text', { x: left - 10, y: y + 13, class: 'label', 'text-anchor': 'end' }, d[0]));
      svg.appendChild(svgEl('rect', {
        x: left, y: y, width: Math.max(2, x(d[1]) - left), height: 17, rx: 4,
        fill: hi ? '#00a888' : '#338ced', opacity: hi ? 1 : 0.55,
        'data-tip': d[0] + ' · RU Arena-Hard ' + d[1].toFixed(1)
      }));
      svg.appendChild(svgEl('text', { x: x(d[1]) + 7, y: y + 13, class: 'value' }, d[1].toFixed(1)));
    });

    svg.appendChild(svgEl('text', { x: 14, y: 18, class: 'muted-label' }, 'RU Arena-Hard · win rate vs fixed baseline · higher is better'));
  })();

})();
