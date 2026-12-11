/* ==========================================================================
   LLM Radar 2026-12-10 — interactions & self-contained animations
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

  function fmt(n, d) { return Number(n).toFixed(d == null ? 1 : d); }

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
  document.addEventListener('mouseover', (e) => { const t = e.target.closest('[data-tip]'); if (t) showTip(t, e.clientX, e.clientY); });
  document.addEventListener('mousemove', (e) => { const t = e.target.closest('[data-tip]'); if (t) showTip(t, e.clientX, e.clientY); });
  document.addEventListener('mouseout', (e) => { if (e.target.closest('[data-tip]')) hideTip(); });
  document.addEventListener('focusin', (e) => {
    const t = e.target.closest('[data-tip]');
    if (t) { const r = t.getBoundingClientRect(); showTip(t, r.left + r.width / 2, r.top); }
  });
  document.addEventListener('focusout', hideTip);

  /* ---------- reveal ---------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- progress + nav ---------- */
  const progress = $('#progress');
  function onScroll() {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? h.scrollTop / max : 0) + ')';
    const y = h.scrollTop + 120;
    let current = '';
    $$('.section').forEach((sec) => { if (sec.offsetTop <= y) current = sec.id; });
    $$('.nav-links a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  }
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- generic horizontal bar chart ---------- */
  function hBarChart(svg, data, opts) {
    if (!svg) return;
    opts = opts || {};
    const W = 860, H = 360;
    const left = opts.left || 210, right = W - 76, top = 44, rowH = opts.rowH || 42;
    const max = opts.max || Math.max.apply(null, data.map((d) => d.value)) * 1.12;
    const x = (v) => left + (v / max) * (right - left);
    svg.innerHTML = '';
    [0, 0.25, 0.5, 0.75, 1].forEach((p) => {
      const v = max * p;
      const xx = x(v);
      svg.appendChild(svgEl('line', { x1: xx, y1: top - 16, x2: xx, y2: top + data.length * rowH - 8, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: xx, y: H - 16, class: 'tick', 'text-anchor': 'middle' }, fmt(v, opts.decimals == null ? 0 : opts.decimals)));
    });
    data.forEach((d, i) => {
      const y = top + i * rowH;
      svg.appendChild(svgEl('text', { x: left - 12, y: y + 15, class: 'label', 'text-anchor': 'end' }, d.label));
      svg.appendChild(svgEl('rect', {
        x: left, y: y, width: Math.max(2, x(d.value) - left), height: 20, rx: 5,
        fill: d.color || '#338ced', opacity: d.opacity == null ? 0.9 : d.opacity,
        'data-tip': d.tip || (d.label + ' · ' + d.display)
      }));
      svg.appendChild(svgEl('text', { x: x(d.value) + 8, y: y + 15, class: 'value' }, d.display));
    });
    if (opts.note) {
      svg.appendChild(svgEl('text', { x: left, y: 20, class: 'muted-label' }, opts.note));
    }
  }

  /* ---------- O11y chart ---------- */
  (function o11yChart() {
    const svg = $('#o11y-chart');
    if (!svg) return;
    hBarChart(svg, [
      { label: 'Qwen3.8-27B · low', value: 64.1, display: '41/64 · 64.1%', color: '#338ced' },
      { label: 'Qwen3.8-27B · high', value: 60.9, display: '39/64 · 60.9%', color: '#338ced', opacity: .55 },
      { label: 'O11y-1 Flash · medium', value: 73.4, display: '47/64 · 73.4%', color: '#00a888' },
      { label: 'O11y-1 Flash · high', value: 81.3, display: '52/64 · 81.3%', color: '#00a888' },
      { label: 'Muse Spark Open · high', value: 85.9, display: '85.9%', color: '#9887ef', opacity: .75 },
      { label: 'Claude Opus 5.5', value: 93.8, display: '60/64 · 93.8%', color: '#8ea0b5', opacity: .55 }
    ], { left: 230, max: 100, decimals: 0, note: 'Pass^3 · 64 tasks · all three attempts must pass' });
  })();

  /* ---------- WER chart ---------- */
  (function werChart() {
    const svg = $('#wer-chart');
    if (!svg) return;
    hBarChart(svg, [
      { label: 'ElevenLabs Scribe v3', value: 1.95, display: '1.95% · AA-WER', color: '#9887ef' },
      { label: 'Gemini Transcribe 1', value: 2.2, display: '2.2% · batch', color: '#338ced' },
      { label: 'Gemini 3.5 Transcribe', value: 2.6, display: '2.6% · prior gen', color: '#338ced', opacity: .5 },
      { label: 'Gemini Transcribe Live 1', value: 2.6, display: '2.6% · streaming', color: '#338ced' },
      { label: 'Cohere Transcribe 2', value: 4.39, display: '4.39% · English avg', color: '#00a888' },
      { label: 'Deepgram Nova-3 era', value: 5.2, display: '≈5.2% · AA-WER', color: '#9887ef', opacity: .55 }
    ], { left: 230, max: 6.2, decimals: 1, note: 'WER · lower is better · different datasets, not directly comparable' });
  })();

  /* ---------- MiMiMo panels ---------- */
  (function mimimoChart() {
    const svg = $('#mimimo-chart');
    if (!svg) return;
    svg.innerHTML = '';
    const panels = [
      { title: 'DeepSWE pass rate', max: 60, unit: '%', bars: [
        { label: 'Vanilla', value: 23.0, color: '#5f7288' },
        { label: 'MiMiMo', value: 44.0, color: '#00a888' },
        { label: 'Upcycling', value: 45.1, color: '#9887ef' }
      ] },
      { title: 'Generated tokens / rollout', max: 120, unit: '%', bars: [
        { label: 'Vanilla', value: 100, color: '#5f7288' },
        { label: 'MiMiMo', value: 76, color: '#00a888' },
        { label: 'Upcycling', value: 100, color: '#9887ef' }
      ] },
      { title: 'Added parameters', max: 42, unit: '%', bars: [
        { label: 'Vanilla', value: 0, color: '#5f7288' },
        { label: 'MiMiMo', value: 0.74, color: '#00a888' },
        { label: 'Upcycling', value: 38, color: '#9887ef' }
      ] },
      { title: 'Validation loss delta', max: 12, unit: '', bars: [
        { label: 'Vanilla', value: 0, color: '#5f7288' },
        { label: 'MiMiMo', value: -11, color: '#00a888' },
        { label: 'Upcycling', value: 0, color: '#9887ef' }
      ] }
    ];
    const W = 860, H = 400;
    const pw = 400, ph = 158, gapX = 28, gapY = 30, left = 20, top = 18;
    panels.forEach((p, pi) => {
      const ox = left + (pi % 2) * (pw + gapX);
      const oy = top + Math.floor(pi / 2) * (ph + gapY);
      svg.appendChild(svgEl('text', { x: ox, y: oy + 14, fill: '#e8eef5', 'font-size': 13, 'font-weight': 600 }, p.title));
      const baseY = oy + ph - 22;
      const bw = 62, bgap = 26;
      const zeroY = p.title === 'Validation loss delta' ? oy + 58 : baseY;
      if (p.title === 'Validation loss delta') {
        svg.appendChild(svgEl('line', { x1: ox, y1: zeroY, x2: ox + pw - 20, y2: zeroY, stroke: '#474747' }));
      }
      p.bars.forEach((b, bi) => {
        const bx = ox + 26 + bi * (bw + bgap);
        let h;
        if (p.title === 'Validation loss delta') {
          h = Math.abs(b.value) / p.max * 60;
          const by = b.value < 0 ? zeroY : zeroY - h;
          svg.appendChild(svgEl('rect', { x: bx, y: by, width: bw, height: Math.max(2, h), rx: 4, fill: b.color, opacity: .9 }));
          svg.appendChild(svgEl('text', { x: bx + bw / 2, y: b.value < 0 ? by + h + 14 : by - 6, 'text-anchor': 'middle', fill: '#e8eef5', 'font-size': 11, 'font-family': 'var(--mono)' }, b.value === 0 ? '0' : (b.value < 0 ? '−11%' : '+' + b.value + '%')));
        } else {
          h = Math.max(2, b.value / p.max * (baseY - oy - 24));
          const by = baseY - h;
          svg.appendChild(svgEl('rect', { x: bx, y: by, width: bw, height: h, rx: 4, fill: b.color, opacity: .9 }));
          const disp = p.unit === '%' ? (p.title === 'Added parameters' ? (b.value === 0 ? '0%' : b.value + '%') : b.value + '%') : String(b.value);
          svg.appendChild(svgEl('text', { x: bx + bw / 2, y: by - 6, 'text-anchor': 'middle', fill: '#e8eef5', 'font-size': 11, 'font-family': 'var(--mono)' }, disp));
        }
        svg.appendChild(svgEl('text', { x: bx + bw / 2, y: baseY + 16, 'text-anchor': 'middle', fill: '#8ea0b5', 'font-size': 10 }, b.label));
      });
      svg.appendChild(svgEl('line', { x1: ox, y1: baseY, x2: ox + pw - 20, y2: baseY, stroke: '#303030' }));
    });
  })();

  /* ---------- LoRA ---------- */
  (function lora() {
    const box = $('#lora-anim');
    const btn = $('#lora-play');
    const status = $('#lora-status');
    if (!box || !btn) return;
    btn.addEventListener('click', () => {
      box.classList.remove('run');
      void box.offsetWidth;
      box.classList.add('run');
      if (status) status.innerHTML = '<div class="anim-readout-title">正在训练 adapter</div><div class="anim-readout-body">前向走冻结的 27B 基座；LoRA 只更新 q/k/v/o 与 Gated DeltaNet 投影。两个 KL 项把输出拉回基座，防止通用能力漂移。</div>';
      setTimeout(() => box.classList.remove('run'), 2200);
    });
  })();

  /* ---------- Gavel readout ---------- */
  (function gavel() {
    const svg = $('#gavel-svg');
    const btn = $('#gavel-play');
    const status = $('#gavel-status');
    if (!svg) return;
    const tokens = $('#gavel-tokens');
    const probs = $('#gavel-probs');
    const bars = $('#gavel-bars');
    const labels = ['user', 'asst', 'tool', 'result', 'user', 'asst', 'tool', 'result', 'asst', 'end'];
    labels.forEach((lab, i) => {
      const x = 20 + i * 54;
      tokens.appendChild(svgEl('rect', { x, y: 42, width: 48, height: 26, rx: 5, fill: 'rgba(51,140,237,.12)', stroke: 'rgba(51,140,237,.35)' }));
      tokens.appendChild(svgEl('text', { x: x + 24, y: 59, 'text-anchor': 'middle', class: 'g-token' }, lab));
    });
    const rows = [
      { name: 'fail', value: 0.18, color: '#dc3c3d', y: 112 },
      { name: 'partial', value: 0.22, color: '#d28e05', y: 150 },
      { name: 'pass', value: 0.60, color: '#00a888', y: 188 }
    ];
    rows.forEach((r) => {
      probs.appendChild(svgEl('text', { x: 548, y: r.y + 5, 'text-anchor': 'start', class: 'g-label' }, 'P(' + r.name + ')'));
      bars.appendChild(svgEl('rect', { x: 620, y: r.y - 8, width: 190, height: 16, rx: 4, fill: 'rgba(255,255,255,.04)', stroke: 'rgba(255,255,255,.06)' }));
      bars.appendChild(svgEl('rect', { x: 620, y: r.y - 8, width: r.value * 190, height: 16, rx: 4, fill: r.color, opacity: .9, id: 'gbar-' + r.name }));
      bars.appendChild(svgEl('text', { x: 626 + r.value * 190, y: r.y + 4, class: 'g-label', id: 'gtxt-' + r.name }, fmt(r.value, 2)));
    });
    function play() {
      rows.forEach((r) => {
        const bar = $('#gbar-' + r.name);
        const txt = $('#gtxt-' + r.name);
        if (!bar) return;
        let start = null;
        const target = r.value * 190;
        bar.setAttribute('width', 0);
        if (txt) txt.textContent = '0.00';
        function step(ts) {
          if (!start) start = ts;
          const p = Math.min(1, (ts - start) / 900);
          const w = target * (1 - Math.pow(1 - p, 3));
          bar.setAttribute('width', w);
          if (txt) { txt.textContent = fmt(r.value * (1 - Math.pow(1 - p, 3)), 2); txt.setAttribute('x', 626 + w); }
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
      if (status) status.innerHTML = '<div class="anim-readout-title">判定：pass 0.60</div><div class="anim-readout-body">模型认为 agent 完成了用户要求，但仍有 18% 概率失败、22% 概率部分完成。阈值怎么定，取决于你把“误放行”和“误拦截”哪个看得更重。</div>';
    }
    if (btn) btn.addEventListener('click', play);
    if (reduceMotion) play();
  })();

  /* ---------- ASR batch/live ---------- */
  (function asr() {
    const svg = $('#asr-svg');
    if (!svg) return;
    const wave = $('#asr-wave');
    const chunks = $('#asr-chunks');
    const out = $('#asr-out');
    const stage = $('#asr-stage');
    const modeLabel = $('#asr-mode-label');
    const price = $('#asr-price');
    const note = $('#asr-note');
    const status = $('#asr-status');
    const clock = $('#asr-clock');
    const btnBatch = $('#asr-batch');
    const btnLive = $('#asr-live');
    let timer = null;
    let mode = 'batch';

    function buildWave(live) {
      wave.innerHTML = '';
      const n = 72;
      for (let i = 0; i < n; i++) {
        const h = 8 + Math.abs(Math.sin(i * 0.55) * 18) + Math.abs(Math.cos(i * 0.21) * 10);
        wave.appendChild(svgEl('rect', {
          x: 20 + i * 11.3, y: 84 - h / 2, width: 6, height: h, rx: 2,
          class: 'bar' + (live ? ' live' : '')
        }));
      }
    }
    function buildChunks(live) {
      chunks.innerHTML = '';
      out.innerHTML = '';
      if (live) {
        for (let i = 0; i < 12; i++) {
          chunks.appendChild(svgEl('rect', { x: 20 + i * 68, y: 112, width: 58, height: 30, rx: 6, class: 'chunk', opacity: 0, id: 'chunk-' + i }));
        }
        for (let i = 0; i < 5; i++) {
          out.appendChild(svgEl('rect', { x: 20 + i * 160, y: 262, width: 140, height: 20, rx: 4, fill: 'rgba(0,168,136,.12)', stroke: 'rgba(0,168,136,.35)', opacity: 0, id: 'out-' + i }));
          out.appendChild(svgEl('text', { x: 28 + i * 160, y: 276, class: 'a-token', opacity: 0, id: 'outtxt-' + i }, 'live transcript ' + (i + 1)));
        }
      } else {
        chunks.appendChild(svgEl('rect', { x: 20, y: 112, width: 820, height: 30, rx: 6, class: 'chunk' }));
        for (let i = 0; i < 5; i++) {
          out.appendChild(svgEl('rect', { x: 20 + i * 160, y: 262, width: 140, height: 20, rx: 4, fill: 'rgba(0,168,136,.12)', stroke: 'rgba(0,168,136,.35)' }));
          out.appendChild(svgEl('text', { x: 28 + i * 160, y: 276, class: 'a-token' }, 'batch segment ' + (i + 1)));
        }
      }
    }
    function setMode(next) {
      mode = next;
      const live = mode === 'live';
      if (timer) { clearInterval(timer); timer = null; }
      btnBatch.setAttribute('aria-pressed', String(!live));
      btnLive.setAttribute('aria-pressed', String(live));
      modeLabel.textContent = live ? 'LIVE · 8kHz 电话音频 · 88 语言 · 流式' : 'BATCH · 最长 8 小时 · 词级时间戳 · 8 说话人';
      stage.textContent = live ? '音频分块 → 流式编码 → 增量解码 → 实时字幕' : '上传整段音频 → 编码 → 解码 → 结构化文本';
      price.textContent = live ? '$0.38 / 小时 · live' : '$0.19 / 小时 · batch';
      note.textContent = live ? '8kHz 电话音频；适合语音 agent / 呼叫中心' : '8 小时音频一次请求；适合离线';
      status.innerHTML = live
        ? '<div class="anim-readout-title">流式模式</div><div class="anim-readout-body">音频按块送入，模型增量输出；首字延迟低，但单价约为批量两倍。适合实时语音 agent、电话客服、直播字幕。</div>'
        : '<div class="anim-readout-title">批量模式</div><div class="anim-readout-body">一次上传整段音频，吞吐高、单价低；代价是等待时间和 8 小时上限。适合会议纪要、播客、合规归档。</div>';
      buildWave(live);
      buildChunks(live);
      if (live) {
        let i = 0;
        clock.textContent = '0.00s';
        timer = setInterval(() => {
          const ch = $('#chunk-' + i);
          if (ch) ch.setAttribute('opacity', '1');
          const oi = Math.floor(i / 2.4);
          const ob = $('#out-' + oi);
          const ot = $('#outtxt-' + oi);
          if (ob) ob.setAttribute('opacity', '1');
          if (ot) ot.setAttribute('opacity', '1');
          clock.textContent = (i * 0.8).toFixed(2) + 's';
          i++;
          if (i >= 12) { clearInterval(timer); timer = null; clock.textContent = '9.60s · streamed'; }
        }, 260);
      } else {
        clock.textContent = '0.00s';
      }
    }
    if (btnBatch) btnBatch.addEventListener('click', () => setMode('batch'));
    if (btnLive) btnLive.addEventListener('click', () => setMode('live'));
    setMode('batch');
  })();

  /* ---------- MiMiMo stack ---------- */
  (function mimimoStack() {
    const svg = $('#mimimo-stack');
    const btn = $('#mimimo-play');
    const status = $('#mimimo-status');
    const readout = $('#mimimo-stack-status');
    if (!svg) return;
    const rows = $('#stack-rows');
    const labels = $('#stack-labels');
    const kv = $('#stack-kv');
    const token = $('#stack-token');
    const X = 150, W = 420, TOP = 46, RH = 10.4, GAP = 2.1;
    let activeTimer = null;

    for (let i = 0; i < 47; i++) {
      const y = TOP + i * (RH + GAP);
      let fill = 'rgba(51,140,237,.25)';
      let stroke = 'rgba(51,140,237,.35)';
      if (i >= 24) { fill = 'rgba(0,168,136,.18)'; stroke = 'rgba(0,168,136,.32)'; }
      if (i >= 2 && i <= 23) { fill = 'rgba(51,140,237,.38)'; stroke = 'rgba(51,140,237,.7)'; }
      if (i === 11 || i === 23) { fill = 'rgba(231,102,36,.55)'; stroke = 'rgba(231,102,36,.9)'; }
      const r = svgEl('rect', {
        x: X, y, width: W, height: RH, rx: 2.5, fill, stroke,
        class: 'layer-row' + (i >= 2 && i <= 23 ? ' loop' : ''), 'data-layer': i
      });
      rows.appendChild(r);
      if (i % 4 === 0 || i === 11 || i === 23 || i === 24 || i === 46) {
        labels.appendChild(svgEl('text', { x: X - 10, y: y + 7.5, 'text-anchor': 'end', fill: '#5f7288', 'font-size': 9 }, 'L' + i));
      }
    }
    labels.appendChild(svgEl('text', { x: X + W + 14, y: TOP + 26, fill: '#8ea0b5', 'font-size': 10 }, 'self-decoder 0–23'));
    labels.appendChild(svgEl('text', { x: X + W + 14, y: TOP + 30 + 24 * (RH + GAP), fill: '#8ea0b5', 'font-size': 10 }, 'cross-decoder 24–46'));
    labels.appendChild(svgEl('text', { x: X + W + 14, y: TOP + 12 * (RH + GAP) + 4, fill: '#ffb27d', 'font-size': 9 }, 'global L11'));
    labels.appendChild(svgEl('text', { x: X + W + 14, y: TOP + 24 * (RH + GAP) + 4, fill: '#ffb27d', 'font-size': 9 }, 'global L23'));
    // KV bridging arrows
    [[11, 30], [23, 38]].forEach((pair) => {
      const y1 = TOP + pair[0] * (RH + GAP) + RH / 2;
      const y2 = TOP + pair[1] * (RH + GAP) + RH / 2;
      kv.appendChild(svgEl('path', { d: 'M' + (X + W + 4) + ' ' + y1 + ' C' + (X + W + 70) + ' ' + y1 + ', ' + (X + W + 70) + ' ' + y2 + ', ' + (X + W + 4) + ' ' + y2, fill: 'none', stroke: 'rgba(51,140,237,.35)', 'stroke-dasharray': '3 3' }));
    });

    function reset() {
      $$('.layer-row', svg).forEach((r) => { r.classList.remove('active', 'dim'); });
    }
    function play() {
      if (activeTimer) clearInterval(activeTimer);
      reset();
      const seq = [];
      for (let i = 0; i <= 23; i++) seq.push({ i, pass: 1 });
      for (let i = 2; i <= 23; i++) seq.push({ i, pass: 2 });
      for (let i = 24; i <= 46; i++) seq.push({ i, pass: 3 });
      let k = 0;
      if (reduceMotion) k = seq.length;
      activeTimer = setInterval(() => {
        if (k >= seq.length) {
          clearInterval(activeTimer); activeTimer = null;
          if (readout) readout.innerHTML = '<div class="anim-readout-title">完成：47 → 69 层执行</div><div class="anim-readout-body">第一次 pass 覆盖 self-decoder 0–23；第二次只回到 2–23；最后进入 cross-decoder 24–46。多出来的 22 层执行，就是 MiMiMo 的“深度红利”。</div>';
          if (status) status.textContent = 'done · 69 executions';
          return;
        }
        const step = seq[k++];
        $$('.layer-row.active', svg).forEach((r) => r.classList.remove('active'));
        const row = svg.querySelector('[data-layer="' + step.i + '"]');
        if (row) row.classList.add('active');
        if (token.firstChild) token.removeChild(token.firstChild);
        const y = TOP + step.i * (RH + GAP) + RH / 2;
        token.appendChild(svgEl('circle', { cx: X + 22, cy: y, r: 5, fill: '#fff', class: 'token-dot' }));
        if (status) status.textContent = (step.pass === 1 ? 'pass 1 · L' + step.i : step.pass === 2 ? 'pass 2 · L' + step.i : 'cross · L' + step.i);
        if (readout) {
          const phase = step.pass === 1 ? '第一遍 self-decoder' : step.pass === 2 ? '第二遍 self-decoder（回到 L2）' : 'cross-decoder（KV bridging / reuse）';
          readout.innerHTML = '<div class="anim-readout-title">' + phase + ' · L' + step.i + '</div><div class="anim-readout-body">' + (step.pass === 2 ? '第二遍只共享 routed experts；attention、router、norm 都是第二套权重。' : step.pass === 1 ? 'self-decoder 用滑动窗口注意力；L11、L23 是 global，负责把全局信息写入 KV。' : 'cross-decoder 不自己算 K/V：global 层从 L11/L23 建 KV，sparse 层复用下方 global 层的 KV。') + '</div>';
        }
      }, reduceMotion ? 1 : 46);
    }
    if (btn) btn.addEventListener('click', play);
  })();

  /* ---------- loop variants ---------- */
  (function loopVariants() {
    const grid = $('#loop-grid');
    const btnPlay = $('#loop-play');
    const status = $('#loop-status');
    const added = $('#loop-added');
    if (!grid) return;
    const buttons = $$('.loop-variant');
    let variant = 'vanilla';
    let timer = null;

    function orderFor(v) {
      const seq = [];
      if (v === 'vanilla') {
        for (let i = 0; i < 47; i++) seq.push({ i, pass: 1 });
        return seq;
      }
      seq.push({ i: 0, pass: 1 }, { i: 1, pass: 1 });
      if (v === 'layer') {
        for (let i = 2; i <= 23; i++) { seq.push({ i, pass: 1 }, { i, pass: 2 }); }
      } else {
        for (let i = 2; i <= 23; i++) seq.push({ i, pass: 1 });
        for (let i = 2; i <= 23; i++) seq.push({ i, pass: 2 });
      }
      for (let i = 24; i <= 46; i++) seq.push({ i, pass: 1 });
      return seq;
    }
    const meta = {
      vanilla: { name: 'Vanilla', added: '+0% params', text: '47 层执行，没有循环，没有额外参数。这是基线。' },
      layer: { name: 'Layer loop', added: '+0% params', text: '每一层原地跑两遍：L2,L2,L3,L3… 权重完全共享，但破坏了“先低层后高层”的块顺序，第二遍看不到第一遍的完整输出。' },
      model: { name: 'Model loop', added: '+0% params', text: '整块 2–23 跑两遍，第二遍读取第一遍输出；两遍共享全部权重。顺序对了，但第二遍没有独立容量。' },
      expert: { name: 'Expert-tied loop（MiMiMo）', added: '+0.74% params', text: '整块跑两遍，只共享 routed experts；attention、router、norm 各有一份。既保留第二遍的独立路由，又不用复制 98% 的参数。' },
      upcycle: { name: 'Depth upcycling', added: '+38% params', text: '整块跑两遍，但第二遍是完整复制：所有重量都不共享。容量最大，参数也最贵。' }
    };
    function render(v, animate) {
      variant = v;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.variant === v)));
      const seq = orderFor(v);
      grid.innerHTML = '';
      seq.forEach((s, idx) => {
        const cell = document.createElement('span');
        cell.className = 'loop-cell ' + (s.pass === 1 ? 'pass1' : 'pass2');
        cell.dataset.idx = idx;
        cell.dataset.layer = s.i;
        cell.title = 'L' + s.i + ' · pass ' + s.pass;
        if (v === 'expert' && s.pass === 2) cell.classList.add('shared', 'copied');
        if (v === 'model' && s.pass === 2) cell.classList.add('shared');
        if (v === 'upcycle' && s.pass === 2) cell.classList.add('copied');
        grid.appendChild(cell);
      });
      const m = meta[v];
      if (status) status.innerHTML = '<div class="anim-readout-title">' + m.name + '</div><div class="anim-readout-body">' + m.text + '</div>';
      if (added) added.textContent = m.added;
      if (animate) play();
    }
    function play() {
      if (timer) clearInterval(timer);
      const cells = $$('.loop-cell', grid);
      cells.forEach((c) => c.classList.remove('pulse'));
      let i = 0;
      timer = setInterval(() => {
        if (i >= cells.length) { clearInterval(timer); timer = null; return; }
        cells.forEach((c) => c.classList.remove('pulse'));
        cells[i].classList.add('pulse');
        i++;
      }, 18);
    }
    buttons.forEach((b) => b.addEventListener('click', () => render(b.dataset.variant, true)));
    if (btnPlay) btnPlay.addEventListener('click', play);
    render('vanilla', false);
  })();

})();

/* ==========================================================================
   2026-12-11 — FM-Pochi pipeline, budget meters, charts, ZAYA diffusion canvas
   ========================================================================== */
(function () {
  'use strict';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs, text) => {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
    if (text != null) n.textContent = text;
    return n;
  };

  /* ---------- FM-Pochi pipeline stage switcher ---------- */
  (function pochiStages() {
    const svg = $('#pochi-pipe');
    if (!svg) return;
    const text = $('#pochi-stage-text');
    const stages = $$('.stage', svg);
    const detail = [
      '阶段 1：把 OLMo 的身体放进 DeepSeek 的词表，并给每个注意力头一个可学习的 sink logit。embedding / LM head 因词表变化而重拟合。',
      '阶段 2：约 20B tokens 的 proof SFT，最大长度 12,288。目标是先学会证明的格式、数学风格和长 <think> 轨迹。',
      '阶段 3：离线全词表软蒸馏。教师 DeepSeek-V4-Flash 的 hidden states 被缓存，再通过 LM head 重建完整 logits，用 KL/JSD 对齐；上下文提到 128K。',
      '阶段 4：on-policy 全词表蒸馏。学生自己 rollout，按 prover / verifier / refiner / selector 四个角色轮换，对完整 next-token 分布做反向 KL。',
      '阶段 5：generate–verify–refine 搜索。每轮并行证明、逐份验证、挑父代 refine，最后 selector 提交；分数主要由这里“买”出来。'
    ];
    function select(i) {
      stages.forEach((s) => s.classList.toggle('active', Number(s.dataset.stage) === i));
      if (text) text.textContent = detail[i];
    }
    stages.forEach((s) => {
      s.addEventListener('click', () => select(Number(s.dataset.stage)));
      s.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(Number(s.dataset.stage)); }
      });
    });
    select(0);
  })();

  /* ---------- FM-Pochi budget meters ---------- */
  (function pochiBudget() {
    const grid = $('#pochi-meters');
    if (!grid) return;
    const presets = {
      medium: { proofs: 32, verifs: 16, top: 8, refine: '4 × 3', rounds: 4, tokens: '—', title: 'medium · 配置预算', body: '32 份证明 / 16 次验证 / 保留 8 / 4 个父代 × 3 次评审 / 4 轮。模型卡预设；没有公开的逐题 token 记录。' },
      high: { proofs: 64, verifs: 32, top: 16, refine: '4 × 3', rounds: 8, tokens: '158M', title: 'high · 实际 IMO 2026 口径', body: '6 题共 523.48M output / 158.41M prompt；验证占 76.2%。P1/P4/P5 一到两轮就停，P2/P3/P6 用满 8 轮。' },
      xhigh: { proofs: 128, verifs: 64, top: 32, refine: '4 × 3', rounds: 8, tokens: '—', title: 'xhigh · 配置预算', body: '128 份证明 / 64 次验证 / 保留 32 / 8 轮。用于 IMO 2026 的稳定性重跑，只覆盖部分题目，没有完整 token 记录。' }
    };
    const fields = { proofs: '#m-proofs', verifs: '#m-verifs', top: '#m-top', refine: '#m-refine', rounds: '#m-rounds', tokens: '#m-tokens' };
    const note = $('#pochi-budget-note');
    function set(name) {
      const p = presets[name];
      Object.keys(fields).forEach((k) => {
        const el = $(fields[k]);
        if (!el) return;
        el.textContent = p[k];
        el.classList.remove('flash');
        void el.offsetWidth;
        el.classList.add('flash');
      });
      if (note) note.innerHTML = '<div class="anim-readout-title">' + p.title + '</div><div class="anim-readout-body">' + p.body + '</div>';
      $$('.budget-btn').forEach((b) => b.classList.toggle('active', b.dataset.budget === name));
    }
    $$('.budget-btn').forEach((b) => b.addEventListener('click', () => set(b.dataset.budget)));
    set('high');
  })();

  /* ---------- FM-Pochi chart ---------- */
  (function pochiChart() {
    const svg = $('#pochi-chart');
    if (!svg) return;
    const data = [
      { group: 'AIME 2025', bars: [['FM-Pochi-32B', 85.42, '#338ced'], ['Olmo-3.1-32B-Think', 76.25, '#5f7288'], ['DeepSeek-V4-Flash', 95.83, '#e76624']] },
      { group: 'AIME 2026', bars: [['FM-Pochi-32B', 91.67, '#338ced'], ['Olmo-3.1-32B-Think', 80.83, '#5f7288'], ['DeepSeek-V4-Flash', 96.25, '#e76624']] },
      { group: 'HMMT Feb 2026', bars: [['FM-Pochi-32B', 73.86, '#338ced'], ['Olmo-3.1-32B-Think', 50.00, '#5f7288'], ['DeepSeek-V4-Flash', 87.88, '#e76624']] }
    ];
    const W = 860, H = 330, left = 132, right = 812, top = 42, groupH = 88, barH = 15, gap = 6;
    svg.innerHTML = '';
    const x = (v) => left + (v / 100) * (right - left);
    [0, 25, 50, 75, 100].forEach((v) => {
      svg.appendChild(svgEl('line', { x1: x(v), y1: top - 12, x2: x(v), y2: top + 3 * groupH - 18, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(v), y: H - 14, class: 'tick', 'text-anchor': 'middle' }, v + '%'));
    });
    data.forEach((g, gi) => {
      const y0 = top + gi * groupH;
      svg.appendChild(svgEl('text', { x: left - 12, y: y0 + 10, class: 'label', 'text-anchor': 'end' }, g.group));
      g.bars.forEach((b, bi) => {
        const y = y0 + bi * (barH + gap) + 2;
        svg.appendChild(svgEl('rect', {
          x: left, y, width: Math.max(2, x(b[1]) - left), height: barH, rx: 4,
          fill: b[2], opacity: .88, 'data-tip': b[0] + ' · ' + b[1].toFixed(2) + '%'
        }));
        svg.appendChild(svgEl('text', { x: x(b[1]) + 7, y: y + 11.5, class: 'value' }, b[1].toFixed(1)));
      });
    });
  })();

  /* ---------- ZAYA chart ---------- */
  (function zayaChart() {
    const svg = $('#zaya-chart');
    if (!svg) return;
    const data = [
      { label: 'ZAYA1.5-8B-Diffusion', v: 49.5, c: '#00a888' },
      { label: 'Nemotron 3.5 Lightning', v: 49.5, c: '#5f7288' },
      { label: 'Laguna XS 2.1', v: 41.8, c: '#5f7288' },
      { label: 'LFM2.5-24B-A2B', v: 40.9, c: '#5f7288' },
      { label: 'Ling-3.0-Tiny', v: 40.5, c: '#5f7288' },
      { label: 'Qwen3.5-4B', v: 37.2, c: '#5f7288' }
    ];
    const W = 860, H = 330, left = 214, right = 780, top = 46, rowH = 42;
    svg.innerHTML = '';
    const x = (v) => left + (v / 60) * (right - left);
    [0, 15, 30, 45, 60].forEach((v) => {
      svg.appendChild(svgEl('line', { x1: x(v), y1: top - 12, x2: x(v), y2: top + data.length * rowH - 14, class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(v), y: H - 14, class: 'tick', 'text-anchor': 'middle' }, v));
    });
    data.forEach((d, i) => {
      const y = top + i * rowH;
      svg.appendChild(svgEl('text', { x: left - 12, y: y + 15, class: 'label', 'text-anchor': 'end' }, d.label));
      svg.appendChild(svgEl('rect', { x: left, y, width: Math.max(2, x(d.v) - left), height: 20, rx: 5, fill: d.c, opacity: .9, 'data-tip': d.label + ' · 16 项平均 ' + d.v }));
      svg.appendChild(svgEl('text', { x: x(d.v) + 8, y: y + 15, class: 'value' }, d.v.toFixed(1)));
    });
    svg.appendChild(svgEl('text', { x: left, y: 22, class: 'muted-label' }, '16 evals · average score (%) · 厂商自测'));
  })();

  /* ---------- ZAYA diffusion canvas animation ---------- */
  (function diffusionAnim() {
    const svg = $('#diff-svg');
    if (!svg) return;
    const playBtn = $('#diff-play');
    const autoBtn = $('#diff-auto');
    const status = $('#diff-status');
    const readout = $('#diff-readout');
    if (!svg) return;

    const x0 = 24, yTop = 62, yCommitted = 34, yCanvas = 168, cell = 34, gap = 4, nVerify = 8, nCanvas = 16;
    const w = (n) => n * cell + (n - 1) * gap;
    const vx = x0 + w(nVerify) + 70;
    const draftLabels = ['的', '定', '义', '域', '是', '实', '数'];
    const canvasLabels = ['在', '实', '数', '域', '上', '，', '每', '个', '柯', '西', '列', '都', '收', '敛', '到', 'L'];
    const ACCEPT = 3;
    let committed = ['设', 'f', '为'];
    let committedTotal = 3;
    let drafts = draftLabels.slice();
    let canvas = canvasLabels.slice();
    let phase = 0;            // 0 verify scan, 1 reject marked, 2 commit+canvas, 3 roll to next pass
    let scanPos = -1;         // -1 idle, 0..6 draft being checked, 7 rejected
    let accepted = 0;
    let auto = false;
    let timer = null;

    const gStatic = svgEl('g');
    const gCells = svgEl('g');
    const gOverlay = svgEl('g');
    svg.appendChild(gStatic); svg.appendChild(gCells); svg.appendChild(gOverlay);

    gStatic.appendChild(svgEl('text', { x: x0, y: 20, class: 'phase-label' }, 'committed'));
    gStatic.appendChild(svgEl('text', { x: vx, y: 20, class: 'phase-label' }, 'verify row · 1 anchor + 7 drafts · causal'));
    gStatic.appendChild(svgEl('text', { x: x0, y: yCanvas - 16, class: 'phase-label' }, 'shared draft canvas · 16 masks · bidirectional'));
    const phaseText = svgEl('text', { x: x0, y: 244, class: 'phase-label' }, '');
    gStatic.appendChild(phaseText);
    const scanRect = svgEl('rect', { x: 0, y: yTop - 5, width: 3, height: cell + 10, rx: 1.5, fill: '#8cc4ff', opacity: 0 });
    gOverlay.appendChild(scanRect);

    function tone(t) {
      if (t === 'verified') return { fill: 'rgba(0,168,136,.42)', stroke: 'rgba(0,168,136,.9)', dash: '0' };
      if (t === 'draft') return { fill: 'rgba(51,140,237,.24)', stroke: 'rgba(51,140,237,.8)', dash: '4 3' };
      if (t === 'reject') return { fill: 'rgba(220,60,61,.26)', stroke: 'rgba(220,60,61,.9)', dash: '0' };
      if (t === 'canvas') return { fill: 'rgba(152,135,239,.14)', stroke: 'rgba(152,135,239,.55)', dash: '4 3' };
      if (t === 'predicted') return { fill: 'rgba(152,135,239,.46)', stroke: 'rgba(152,135,239,.9)', dash: '0' };
      if (t === 'dim') return { fill: 'rgba(13,20,27,.6)', stroke: 'rgba(36,49,64,.8)', dash: '2 3' };
      return { fill: 'rgba(13,20,27,.85)', stroke: '#243140', dash: '0' };
    }
    function drawCell(x, y, label, toneName, idx, row) {
      const c = tone(toneName);
      gCells.appendChild(svgEl('rect', {
        x, y, width: cell, height: cell, rx: 6, fill: c.fill, stroke: c.stroke,
        'stroke-dasharray': c.dash, class: 'cell-rect', 'data-row': row, 'data-idx': idx
      }));
      gCells.appendChild(svgEl('text', {
        x: x + cell / 2, y: y + cell / 2 + 5, 'text-anchor': 'middle',
        fill: toneName === 'canvas' || toneName === 'dim' ? '#b6a9ff' : '#e8eef5',
        'font-size': toneName === 'canvas' || toneName === 'dim' ? 12 : 15, class: 'cell-text'
      }, label));
    }
    function render() {
      gCells.innerHTML = '';
      // committed strip (last 8 tokens)
      committed.slice(-8).forEach((l, i) => drawCell(x0 + i * (cell + gap), yCommitted, l, 'verified', i, 'commit'));
      // verify row
      drawCell(vx, yTop, '锚', 'verified', 0, 'verify');
      drafts.forEach((l, i) => {
        let t = 'draft';
        if (phase >= 1) {
          if (i < accepted) t = 'verified';
          else if (i === accepted) t = 'reject';
        }
        drawCell(vx + (i + 1) * (cell + gap), yTop, l, t, i + 1, 'verify');
      });
      // canvas
      canvas.forEach((l, i) => {
        let t = 'canvas';
        if (phase >= 2 && i <= accepted) t = 'dim';
        else if (phase >= 2 && i > accepted && i <= accepted + 7) t = 'predicted';
        drawCell(x0 + i * (cell + gap), yCanvas, t === 'dim' ? '·' : l, t, i, 'canvas');
      });
      const limit = phase === 0 ? scanPos : accepted + 1;
      if (limit >= 0 && limit <= 7) {
        scanRect.setAttribute('x', vx + (limit + 1) * (cell + gap) - 2);
        scanRect.setAttribute('opacity', phase === 0 ? '.9' : '0');
      } else {
        scanRect.setAttribute('opacity', '0');
      }
      phaseText.textContent =
        phase === 0 ? '① verify · 逐位比对 next-token 分布' :
        phase === 1 ? '② reject at draft ' + (accepted + 1) + ' · 之后全部丢弃' :
        phase === 2 ? '③ commit ' + (accepted + 1) + ' tokens · 画布跳过前 ' + (accepted + 1) + ' 位' :
        '④ roll · 下一批 7 个草稿已就位';
    }
    function readoutSet(title, body) {
      if (readout) readout.innerHTML = '<div class="anim-readout-title">' + title + '</div><div class="anim-readout-body">' + body + '</div>';
    }
    function statusSet(t) { if (status) status.textContent = t; }
    function clearTimer() { if (timer) { clearTimeout(timer); timer = null; } }
    function step() {
      clearTimer();
      if (phase === 0) {
        if (scanPos < 6) {
          scanPos++;
          render();
          statusSet('verify · draft ' + (scanPos + 1) + ' / 7');
          readoutSet('① 验证草稿', '8 个验证位按因果注意力读取：1 个 anchor + 7 个草稿。每个草稿都要通过模型自己的 next-token 分布检验；扫描线每前进一步，就多一个 token 被接受。');
          timer = setTimeout(step, reduceMotion ? 40 : 320);
        } else {
          // end of scan: accept 3, reject 4th
          scanPos = 7; accepted = ACCEPT; phase = 1; render();
          statusSet('reject at draft 4 · stop');
          readoutSet('② 第一个拒绝点', '前 3 个草稿通过；第 4 个未通过。拒绝点之后即使还有“看起来对”的草稿也全部丢弃——这是保证输出分布与自回归一致的关键。');
          timer = setTimeout(step, reduceMotion ? 60 : 1100);
        }
      } else if (phase === 1) {
        phase = 2; render();
        statusSet('commit · ' + (accepted + 1) + ' tokens');
        readoutSet('③ 提交 + 画布取料', '验证器在第 4 位给出修正 token，与前 3 个草稿一起提交，共 4 个。画布的 16 个位置已在同一次 forward 里算好：前 4 位对应已提交文本，跳过；从第 5 位取 7 个 token 作为下一批草稿。');
        timer = setTimeout(step, reduceMotion ? 60 : 1500);
      } else if (phase === 2) {
        phase = 3; render();
        statusSet('roll · committed ' + committedTotal + ' tokens');
        readoutSet('④ 滚动到下一轮', '提交的 4 个 token 进入 committed；新草稿已经就位。下一轮 forward 会验证它们，同时用同一套权重再画一张 16 格画布。Markov head（rank-256）在画布 logits 上做修正，提高接受率。');
        timer = setTimeout(step, reduceMotion ? 60 : 1200);
      } else {
        // roll state forward and restart cycle
        committed = committed.concat(drafts.slice(0, ACCEPT), ['∎']);
        committedTotal += ACCEPT + 1;
        drafts = canvas.slice(ACCEPT + 1, ACCEPT + 8);
        canvas = canvasLabels.slice();
        phase = 0; scanPos = -1; accepted = 0;
        render();
        statusSet('pass done · committed ' + committedTotal + ' tokens');
        if (auto) timer = setTimeout(step, reduceMotion ? 60 : 700);
      }
    }
    function reset() {
      clearTimer();
      committed = ['设', 'f', '为']; committedTotal = 3;
      drafts = draftLabels.slice(); canvas = canvasLabels.slice();
      phase = 0; scanPos = -1; accepted = 0;
      render();
      statusSet(auto ? 'auto · running' : 'idle · 等待播放');
      readoutSet('一轮 = 1 次 forward', '草稿逐位验证；第一个拒绝之后全部丢弃；画布已经同时算好下一批候选。平均 2.2/7 个草稿被接受，提交 3.2 个 token。');
      if (playBtn) playBtn.textContent = '播放一轮';
    }
    if (playBtn) playBtn.addEventListener('click', () => {
      auto = false; if (autoBtn) { autoBtn.setAttribute('aria-pressed', 'false'); autoBtn.textContent = '自动循环'; }
      reset(); if (playBtn) playBtn.textContent = '重播'; step();
    });
    if (autoBtn) autoBtn.addEventListener('click', () => {
      auto = !auto;
      autoBtn.setAttribute('aria-pressed', String(auto));
      autoBtn.textContent = auto ? '停止循环' : '自动循环';
      if (auto) { reset(); step(); } else { clearTimer(); statusSet('paused'); }
    });
    reset();
  })();
})();
