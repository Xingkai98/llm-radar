(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- progress + nav ---------- */
  function onScroll() {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? (h.scrollTop / max) : 0;
    const bar = $('#progress');
    if (bar) bar.style.width = (p * 100).toFixed(2) + '%';

    let current = '';
    $$('.section').forEach((sec) => {
      if (sec.offsetTop <= h.scrollTop + 120) current = sec.id;
    });
    $$('.nav-links a').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal ---------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- tooltip for radar nodes ---------- */
  const tip = document.createElement('div');
  tip.className = 'tooltip';
  document.body.appendChild(tip);

  function showTip(target, x, y) {
    const text = target.getAttribute('data-tip');
    if (!text) return;
    tip.textContent = text;
    tip.classList.add('show');
    const pad = 14;
    const w = tip.offsetWidth || 260;
    const h = tip.offsetHeight || 80;
    let left = x + pad;
    let top = y + pad;
    if (left + w > window.innerWidth - 8) left = x - w - pad;
    if (top + h > window.innerHeight - 8) top = y - h - pad;
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = Math.max(8, top) + 'px';
  }
  function hideTip() { tip.classList.remove('show'); }

  $$('[data-tip]').forEach((el) => {
    el.addEventListener('mouseenter', (e) => showTip(el, e.clientX, e.clientY));
    el.addEventListener('mousemove', (e) => showTip(el, e.clientX, e.clientY));
    el.addEventListener('mouseleave', hideTip);
    el.addEventListener('focus', () => {
      const r = el.getBoundingClientRect();
      showTip(el, r.left + r.width / 2, r.top + r.height / 2);
    });
    el.addEventListener('blur', hideTip);
  });

  /* ---------- layer cycle (static) ---------- */
  (function layerCycle() {
    const host = $('#layerCycle');
    if (!host) return;
    for (let g = 0; g < 10; g++) {
      const group = document.createElement('div');
      group.className = 'layer-group';
      for (let i = 0; i < 5; i++) {
        const layer = g * 5 + i + 1;
        const cell = document.createElement('div');
        cell.className = 'layer-cell ' + (i === 4 ? 'full' : 'swa');
        cell.title = 'Layer ' + layer + ' · ' + (i === 4 ? 'Full attention + NoPE' : 'SWA 512 + RoPE');
        group.appendChild(cell);
      }
      host.appendChild(group);
    }
  })();

  /* ---------- MoE lab ---------- */
  (function moeLab() {
    const grid = $('#moeGrid');
    if (!grid) return;
    const layerEl = $('#moeLayer');
    const expertsEl = $('#moeExperts');
    const unionEl = $('#moeUnion');
    const readout = $('#moeReadout');
    const btnPlay = $('#moePlay');
    const btnStep = $('#moeStep');
    const btnReset = $('#moeReset');
    const TOTAL = 384;
    const ACTIVE = 6;
    const cells = [];
    const union = new Set();
    let layer = 0;
    let playing = false;
    let timer = null;
    let selected = [];

    for (let i = 0; i < TOTAL; i++) {
      const c = document.createElement('div');
      c.className = 'moe-cell';
      c.title = 'Expert ' + i;
      grid.appendChild(c);
      cells.push(c);
    }

    function mulberry32(a) {
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function pick(layerIdx) {
      const rand = mulberry32(0x9e3779b9 ^ (layerIdx * 2654435761));
      const set = new Set();
      while (set.size < ACTIVE) set.add(Math.floor(rand() * TOTAL));
      return Array.from(set).sort((a, b) => a - b);
    }

    function setReadout(title, body) {
      readout.innerHTML = '<div class="t">' + title + '</div><div class="b">' + body + '</div>';
    }

    function paint() {
      cells.forEach((c) => c.classList.remove('on', 'union'));
      union.forEach((i) => cells[i].classList.add('union'));
      selected.forEach((i) => cells[i].classList.add('on'));
      if (layerEl) layerEl.textContent = layer + ' / 50';
      if (expertsEl) expertsEl.textContent = selected.length ? selected.map((i) => 'E' + i).join(' · ') : '—';
      if (unionEl) unionEl.textContent = union.size + ' / ' + TOTAL;
      if (!layer) {
        setReadout('等待开始', '点“播放”或“单步”，看 token 逐层经过 router。每一层会重新选 6 个专家，选择会随层变化。');
      } else if (layer < 50) {
        setReadout(
          '第 ' + layer + ' 层 · 6 routed + 1 shared',
          '当前层选中 ' + selected.map((i) => 'E' + i).join('、') + '；shared expert 每层都参与。累计不同 routed experts：' + union.size + ' / 384。'
        );
      } else {
        setReadout(
          '50 层完成 · 350 次专家计算 / token',
          '每层 6 routed + 1 shared，50 层共 50 × 7 = 350 次专家计算；累计访问 ' + union.size + ' 个不同 routed experts。权重池仍是 50 × 384 个 routed 槽位。'
        );
      }
    }

    function step() {
      if (layer >= 50) return;
      layer += 1;
      selected = pick(layer);
      selected.forEach((i) => union.add(i));
      paint();
    }

    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }

    function play() {
      if (playing) { stop(); return; }
      if (layer >= 50) reset();
      playing = true;
      if (btnPlay) btnPlay.textContent = '暂停';
      timer = setInterval(() => {
        step();
        if (layer >= 50) stop();
      }, 150);
      step();
    }

    function reset() {
      stop();
      layer = 0;
      selected = [];
      union.clear();
      paint();
    }

    if (btnPlay) btnPlay.addEventListener('click', play);
    if (btnStep) btnStep.addEventListener('click', () => { stop(); step(); });
    if (btnReset) btnReset.addEventListener('click', reset);
    paint();
  })();

  /* ---------- attention lab ---------- */
  (function attentionLab() {
    const track = $('#attnTrack');
    if (!track) return;
    const cycle = $('#attnCycle');
    const readout = $('#attnReadout');
    const btnPlay = $('#attnPlay');
    const btnStep = $('#attnStep');
    const btnReset = $('#attnReset');
    const btnCtx = $('#attnCtx');
    const modeEl = $('#attnMode');
    const N = 64;
    const WINDOW = 8;
    const blocks = [];
    let layer = 0;
    let playing = false;
    let timer = null;
    let extrapolate = false;

    for (let i = 0; i < N; i++) {
      const b = document.createElement('div');
      b.className = 'attn-block';
      b.title = 'chunk ' + (i + 1);
      track.appendChild(b);
      blocks.push(b);
    }
    for (let i = 0; i < 5; i++) {
      const d = document.createElement('div');
      d.className = 'attn-layer ' + (i === 4 ? 'full' : 'swa');
      d.textContent = 'L' + (i + 1) + ' ' + (i === 4 ? 'FULL' : 'SWA');
      cycle.appendChild(d);
    }
    const layerCards = Array.from(cycle.children);

    function setReadout(title, body) {
      readout.innerHTML = '<div class="t">' + title + '</div><div class="b">' + body + '</div>';
    }

    function paint() {
      blocks.forEach((b) => b.classList.remove('ctx', 'window', 'full'));
      layerCards.forEach((c) => c.classList.remove('active'));
      if (!layer) {
        blocks.forEach((b, i) => { if (i >= N - WINDOW) b.classList.add('ctx'); });
        setReadout('等待开始', '点“单步”走一层。蓝色层是 SWA 512 + RoPE；橙色层是 full attention + NoPE。每 5 层一个周期。');
        return;
      }
      const pos = (layer - 1) % 5;
      layerCards.forEach((c, i) => c.classList.toggle('active', i === pos));
      const isFull = pos === 4;
      if (isFull) {
        blocks.forEach((b) => b.classList.add('full'));
        setReadout(
          '第 ' + layer + ' 层 · Full attention + NoPE',
          '这一层看全序列，不做位置编码。每 5 层出现一次，负责跨段检索和全局信息混合。' + (extrapolate ? ' 当前展示 1M 外推：训练 256K，RULER 1M 仍有 55.6。' : ' 当前展示 256K 训练上下文。')
        );
      } else {
        blocks.forEach((b, i) => {
          if (i < N - WINDOW) b.classList.add('ctx');
          else b.classList.add('window');
        });
        setReadout(
          '第 ' + layer + ' 层 · SWA 512 + RoPE',
          '这一层只回看最近 512 个 token（图中最后 8 个 chunk 为示意），KV 按窗口截断；RoPE base 2,000，负责局部相对位置。' + (extrapolate ? ' 外推 1M 时局部窗口不变。' : '')
        );
      }
    }

    function step() {
      if (layer >= 50) return;
      layer += 1;
      paint();
    }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function play() {
      if (playing) { stop(); return; }
      if (layer >= 50) reset();
      playing = true;
      if (btnPlay) btnPlay.textContent = '暂停';
      timer = setInterval(() => {
        step();
        if (layer >= 50) stop();
      }, 230);
      step();
    }
    function reset() {
      stop();
      layer = 0;
      paint();
    }
    function toggleCtx() {
      extrapolate = !extrapolate;
      if (modeEl) modeEl.textContent = extrapolate ? '1M extrapolated' : '256K trained';
      if (btnCtx) btnCtx.textContent = extrapolate ? '切回 256K' : '切到 1M 外推';
      paint();
    }

    if (btnPlay) btnPlay.addEventListener('click', play);
    if (btnStep) btnStep.addEventListener('click', () => { stop(); step(); });
    if (btnReset) btnReset.addEventListener('click', reset);
    if (btnCtx) btnCtx.addEventListener('click', toggleCtx);
    paint();
  })();

  /* ---------- training pipeline ---------- */
  (function pipeline() {
    const flow = $('#pipeFlow');
    if (!flow) return;
    const detail = $('#pipeDetail');
    const nodes = $$('.pipe-node');
    let idx = -1;
    let timer = null;

    function show(node) {
      if (!node) return;
      nodes.forEach((n) => n.classList.remove('active'));
      node.classList.add('active');
      const title = (node.querySelector('.pn-v') || {}).textContent || '阶段';
      const body = node.getAttribute('data-detail') || '';
      detail.innerHTML = '<div class="t">' + title + '</div><div class="b">' + body + '</div>';
    }

    nodes.forEach((node) => {
      node.addEventListener('click', () => {
        if (timer) { clearInterval(timer); timer = null; }
        show(node);
      });
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(node); }
      });
    });

    if (detail) {
      detail.innerHTML = '<div class="t">点一个阶段</div><div class="b">每个节点都有 token 数、序列长度、checkpoint 状态和关键超参。先点 Base 看 model soup，再点 SFT / RL 看后训练账本。</div>';
    }
  })();

  /* ---------- OPD schematic chart ---------- */
  (function opdChart() {
    const svg = $('#opdChart');
    if (!svg) return;
    const W = 640, H = 250;
    const M = { left: 46, right: 18, top: 18, bottom: 36 };
    const plotW = W - M.left - M.right;
    const plotH = H - M.top - M.bottom;
    const xMax = 2000, yMax = 1;
    const x = (v) => M.left + (v / xMax) * plotW;
    const y = (v) => M.top + (1 - v / yMax) * plotH;

    const ns = 'http://www.w3.org/2000/svg';
    function el(name, attrs, text) {
      const e = document.createElementNS(ns, name);
      Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
      if (text != null) e.textContent = text;
      svg.appendChild(e);
      return e;
    }

    // grid
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      el('line', { x1: M.left, y1: y(v), x2: W - M.right, y2: y(v), stroke: '#1a2532', 'stroke-width': 1 });
      el('text', { x: M.left - 8, y: y(v) + 3, fill: '#5f7288', 'font-size': 9, 'text-anchor': 'end', 'font-family': 'monospace' }, v.toFixed(2));
    });
    [0, 600, 1000, 2000].forEach((v) => {
      el('text', { x: x(v), y: H - 12, fill: '#5f7288', 'font-size': 9, 'text-anchor': 'middle', 'font-family': 'monospace' }, String(v));
    });
    [100, 600].forEach((v) => {
      el('line', { x1: x(v), y1: M.top, x2: x(v), y2: H - M.bottom, stroke: '#243140', 'stroke-width': 1, 'stroke-dasharray': '3 4' });
    });
    el('text', { x: W - M.right, y: M.top - 4, fill: '#5f7288', 'font-size': 9, 'text-anchor': 'end', 'font-family': 'monospace' }, 'training step →');

    const rlOnly = [[0, 0.55], [50, 0.45], [100, 0.25], [200, 0.13], [400, 0.22], [600, 0.38], [1000, 0.48], [1500, 0.52], [2000, 0.54]];
    const opd = [[0, 0.58], [50, 0.52], [100, 0.45], [200, 0.35], [400, 0.44], [600, 0.55], [1000, 0.61], [1500, 0.65], [2000, 0.67]];

    function pathD(points) {
      return points.map((p, i) => (i === 0 ? 'M' : 'L') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ');
    }

    const p1 = el('path', { d: pathD(rlOnly), fill: 'none', stroke: '#e76624', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    const p2 = el('path', { d: pathD(opd), fill: 'none', stroke: '#00a888', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });

    // labels
    el('text', { x: x(2000) - 4, y: y(0.54) - 8, fill: '#ffc09c', 'font-size': 10, 'text-anchor': 'end', 'font-family': 'monospace' }, 'RL 0.54');
    el('text', { x: x(2000) - 4, y: y(0.67) - 8, fill: '#9fe3c4', 'font-size': 10, 'text-anchor': 'end', 'font-family': 'monospace' }, 'OPD 0.67');
    el('text', { x: x(100), y: M.top + 10, fill: '#5f7288', 'font-size': 9, 'text-anchor': 'middle', 'font-family': 'monospace' }, 'step 100');
    el('text', { x: x(600), y: M.top + 10, fill: '#5f7288', 'font-size': 9, 'text-anchor': 'middle', 'font-family': 'monospace' }, 'step 600');

    function animate() {
      [p1, p2].forEach((p) => {
        const len = p.getTotalLength();
        p.style.transition = 'none';
        p.style.strokeDasharray = len + ' ' + len;
        p.style.strokeDashoffset = len;
        // force reflow
        p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset 1.8s ease';
        p.style.strokeDashoffset = '0';
      });
    }
    function reset() {
      [p1, p2].forEach((p) => {
        const len = p.getTotalLength();
        p.style.transition = 'none';
        p.style.strokeDasharray = len + ' ' + len;
        p.style.strokeDashoffset = len;
      });
    }
    const play = $('#opdPlay');
    const rst = $('#opdReset');
    if (play) play.addEventListener('click', animate);
    if (rst) rst.addEventListener('click', reset);
    reset();
    // auto play once when scrolled into view
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { animate(); io.disconnect(); } });
      }, { threshold: 0.35 });
      io.observe(svg);
    }
  })();

  /* ---------- benchmark bars ---------- */
  (function benchBars() {
    const host = $('#benchBars');
    if (!host) return;
    const bars = $$('.bench-fill', host);
    bars.forEach((b) => {
      const w = Number(b.getAttribute('data-w')) || 0;
      b.style.width = '0%';
      b.dataset.target = w + '%';
    });
    function run() {
      bars.forEach((b, i) => {
        setTimeout(() => { b.style.width = b.dataset.target; }, i * 90);
      });
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { run(); io.disconnect(); } });
      }, { threshold: 0.3 });
      io.observe(host);
    } else {
      run();
    }
  })();

})();
