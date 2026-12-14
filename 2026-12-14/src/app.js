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
      if (sec.offsetTop <= h.scrollTop + 130) current = sec.id;
    });
    $$('.nav-links a').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal + bar animation ---------- */
  function animateBars(root) {
    $$('[data-w]', root || document).forEach((el) => {
      const w = Math.max(0, Math.min(100, parseFloat(el.getAttribute('data-w')) || 0));
      requestAnimationFrame(() => { el.style.width = w + '%'; });
    });
  }

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          animateBars(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
    animateBars(document);
  }

  /* ---------- tooltip (event delegation for dynamic nodes) ---------- */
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

  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) showTip(t, e.clientX, e.clientY);
  });
  document.addEventListener('mousemove', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) showTip(t, e.clientX, e.clientY);
  });
  document.addEventListener('mouseout', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) {
      const r = t.getBoundingClientRect();
      showTip(t, r.left + r.width / 2, r.top + r.height / 2);
    }
  });
  document.addEventListener('focusout', hideTip);

  /* ---------- shared layer model ---------- */
  const KV_SRC = [2, 8, 14, 20];
  const IDX_SRC = [2, 8, 14, 20, 24, 28, 32, 36];
  function layerSpec(i) {
    if (i < 2) return { i, zone: 'enc', mode: 'swa', ratio: null, kv: false, idx: false };
    if (i < 20) {
      const mode = (i === 2 || i === 8 || i === 14) ? 'full' : 'reuse';
      return { i, zone: 'enc', mode, ratio: 2, kv: KV_SRC.includes(i), idx: IDX_SRC.includes(i) };
    }
    let mode = 'reuse';
    if (i === 20) mode = 'full';
    else if ([24, 28, 32, 36].includes(i)) mode = 'reindex';
    return { i, zone: 'dec', mode, ratio: 1, kv: KV_SRC.includes(i), idx: IDX_SRC.includes(i) };
  }
  function layerText(i) {
    const s = layerSpec(i);
    const base = 'L' + i + ' · ';
    if (s.mode === 'swa') return base + '纯 SWA（window 128），无 global KV';
    if (s.mode === 'full') {
      return base + 'CSA2 Full，ratio ' + s.ratio + '；计算 main KV 与 indexer K，产出 Top-512' + (i === 20 ? '；main KV 由 encoder 末层 H20 投影' : '');
    }
    if (s.mode === 'reindex') return base + 'CSA2 Reindex，ratio 1；复用 main KV/indexer K，只重算 Top-512';
    return base + 'CSA2 Reuse，ratio ' + s.ratio + '；复用最近 main KV、indexer K 与 Top-K 索引';
  }

  /* ---------- CED lab ---------- */
  (function cedLab() {
    const enc = $('#cedEncoder');
    const dec = $('#cedDecoder');
    if (!enc || !dec) return;
    const phaseEl = $('#cedPhase');
    const layerEl = $('#cedLayer');
    const activeEl = $('#cedActive');
    const readout = $('#cedReadout');
    const btnPlay = $('#cedPlay');
    const btnPrefill = $('#cedPrefill');
    const btnDecode = $('#cedDecode');
    const btnReset = $('#cedReset');
    const cells = [];
    const layers = [];
    for (let i = 0; i < 40; i++) {
      const s = layerSpec(i);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ced-cell ' + s.mode + (s.kv ? ' kvsrc' : '');
      b.dataset.layer = String(i);
      b.setAttribute('data-tip', layerText(i));
      b.setAttribute('aria-label', layerText(i));
      b.textContent = 'L' + i;
      (s.zone === 'enc' ? enc : dec).appendChild(b);
      cells.push(b);
      layers.push(s);
    }

    let mode = null;
    let step = 0;
    let timer = null;
    let playing = false;

    function setReadout(t, b) {
      readout.innerHTML = '<div class="t">' + t + '</div><div class="b">' + b + '</div>';
    }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function clearPaint() {
      cells.forEach((c) => c.classList.remove('active', 'replay', 'passed'));
    }
    function paint() {
      clearPaint();
      if (!mode) {
        phaseEl.textContent = '待开始';
        layerEl.textContent = '—';
        activeEl.textContent = '—';
        setReadout('等待开始', '点“Prefill”或“Decode”。Prefill 路径强调 encoder 全量 + decoder 末 128 位 SWA 回放；Decode 路径强调新 token 逐层经过 40 层并使用缓存的全局 KV。');
        return;
      }
      if (mode === 'prefill') {
        activeEl.textContent = '≈ 8B active';
        if (step < 20) {
          const i = step;
          cells[i].classList.add('active');
          phaseEl.textContent = 'Prefill · encoder';
          layerEl.textContent = 'L' + i + ' / L19';
          const s = layerSpec(i);
          if (s.mode === 'swa') {
            setReadout('Prefill · Encoder L' + i + ' · 纯 SWA', '输入 token 的完整序列经过 encoder。前两层只做 128-token 滑动窗口注意力，不做全局 KV；每层计算量仍计入 8B 激活。');
          } else if (s.mode === 'full') {
            setReadout('Prefill · Encoder L' + i + ' · Full 源层', '该层计算自己的 main KV（每 2 个位置压成 1 个 entry）与 indexer K，跑 indexer 产出 Top-512，并成为后续 Reuse 层的 KV 来源。');
          } else {
            setReadout('Prefill · Encoder L' + i + ' · Reuse', '复用最近 Full 层的 main KV、indexer K 和 Top-K 索引，不重复存 KV；这是 890 B/token 能成立的关键。');
          }
        } else {
          const i = Math.min(39, step);
          cells[i].classList.add('active', 'replay');
          cells.forEach((c, idx) => {
            if (idx >= 20) c.classList.add('replay');
          });
          if (i === 20) cells[20].classList.add('active');
          phaseEl.textContent = 'Prefill · decoder SWA 回放';
          layerEl.textContent = 'L' + i + ' / L39';
          if (i === 20) {
            setReadout('Prefill · Decoder L20 · 全局 KV 投影', 'decoder 的 global KV 不是从 L20 自己的 hidden 算，而是从 encoder 末层 H20 用各层 W_KV/W_Z 投影；L20 自己只做 Full 模式与 SWA。');
          } else {
            setReadout('Prefill · Decoder L' + i + ' · 仅回放最后 128 token', 'decoder 只对 prompt 的最后 n_win=128 个 token 跑 SWA 路径来重建局部 KV；不完整重跑 L20–L39 的全序列。前文 global KV 已由 encoder 产好。');
          }
        }
        if (step >= 39) {
          cells.forEach((c, idx) => { if (idx >= 20) c.classList.add('replay'); });
          phaseEl.textContent = 'Prefill 完成';
          readout.innerHTML = '<div class="t">Prefill 完成 · 约 8B active</div><div class="b">decoder 全局 KV 已由 encoder 末层 hidden 投影，SWA 只回放最后 128 token；prefill 复杂度从 O(N·L) 降到约 O(N·L/2 + n<sub>win</sub>·L/2)。1M 上下文仍要按显存/并发裁剪 batch。</div>';
        }
      } else {
        activeEl.textContent = '≈ 16B active';
        const i = Math.min(39, step);
        cells[i].classList.add('active');
        phaseEl.textContent = 'Decode · 新 token';
        layerEl.textContent = 'L' + i + ' / L39';
        const s = layerSpec(i);
        if (s.mode === 'swa') {
          setReadout('Decode · L' + i + ' · SWA', '新 token 从 L0 进入。前两层只做滑动窗口注意力；这里开始激活完整的 40 层路径。');
        } else if (s.mode === 'full') {
          setReadout('Decode · L' + i + ' · Full', '新 token 走 Full 路径：算 Q 与 SWA KV，读取共享 main KV 的 Top-512 位置做注意力，并更新自己的 KV。');
        } else if (s.mode === 'reindex') {
          setReadout('Decode · L' + i + ' · Reindex', '复用 L20 的 main KV 与 indexer K，但用自己的 indexer Q 在候选池（≤16,384 位置）里重排 Top-512。');
        } else {
          setReadout('Decode · L' + i + ' · Reuse', '复用最近索引层的 Top-K 与共享 main KV；不算 indexer，只算自己的 Q 和 SWA KV。融合后 Reuse 层 decode 只有约 11 个 kernel。');
        }
        if (step >= 39) {
          readout.innerHTML = '<div class="t">Decode 一步完成 · 约 16B active</div><div class="b">一个新 token 依次经过 40 层，复用已缓存的 global KV 与各层 SWA KV。decode 激活参数比 prefill 多一倍，但每步只处理 1 个 token，适合用 DSpark 投机解码进一步摊薄。</div>';
        }
      }
    }
    function advance() {
      if (!mode) return;
      const maxStep = 39;
      if (step >= maxStep) { stop(); return; }
      step += 1;
      paint();
      if (step >= maxStep) stop();
    }
    function start(m) {
      stop();
      mode = m;
      step = 0;
      if (btnPrefill) btnPrefill.classList.toggle('active', m === 'prefill');
      if (btnDecode) btnDecode.classList.toggle('active', m === 'decode');
      paint();
    }
    function play() {
      if (!mode) mode = 'prefill';
      if (playing) { stop(); return; }
      if (step >= 39) { step = 0; paint(); }
      playing = true;
      if (btnPlay) btnPlay.textContent = '暂停';
      timer = setInterval(advance, 230);
    }
    function reset() {
      stop();
      mode = null;
      step = 0;
      if (btnPrefill) btnPrefill.classList.remove('active');
      if (btnDecode) btnDecode.classList.remove('active');
      paint();
    }
    if (btnPrefill) btnPrefill.addEventListener('click', () => start('prefill'));
    if (btnDecode) btnDecode.addEventListener('click', () => start('decode'));
    if (btnPlay) btnPlay.addEventListener('click', play);
    if (btnReset) btnReset.addEventListener('click', reset);
    cells.forEach((c) => {
      c.addEventListener('click', () => {
        const i = parseInt(c.dataset.layer, 10);
        stop();
        clearPaint();
        cells[i].classList.add('active');
        const s = layerSpec(i);
        phaseEl.textContent = '单层检查';
        layerEl.textContent = 'L' + i;
        activeEl.textContent = s.zone === 'enc' ? 'encoder' : 'decoder';
        setReadout('L' + i + ' · ' + s.mode.toUpperCase() + (s.ratio ? ' · ratio ' + s.ratio : ''), layerText(i) + '。' + (s.kv ? ' 该层是 global KV 来源层。' : ' 该层不新建 global KV。') + (s.idx ? ' 该层产/用索引。' : ''));
      });
    });
    paint();
  })();

  /* ---------- CSA2 lab ---------- */
  (function csaLab() {
    const host = $('#csaBlocks');
    if (!host) return;
    const modeLabel = $('#csaModeLabel');
    const scannedEl = $('#csaScanned');
    const topKEl = $('#csaTopK');
    const readout = $('#csaReadout');
    const btnFull = $('#csaFull');
    const btnReindex = $('#csaReindex');
    const btnReuse = $('#csaReuse');
    const btnPlay = $('#csaPlay');
    const btnReset = $('#csaReset');
    const N = 96;
    const CAND = 16;
    const TOPK = 8;
    const blocks = [];
    for (let i = 0; i < N; i++) {
      const b = document.createElement('div');
      b.className = 'csa-block';
      b.title = 'block ' + i;
      host.appendChild(b);
      blocks.push(b);
    }
    function rand(seed) {
      let a = seed >>> 0;
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const rf = rand(0x1214);
    const rl = rand(0x2428);
    const fullScores = Array.from({ length: N }, (_, i) => ({ i, s: rf() }));
    const cand = fullScores.slice().sort((a, b) => b.s - a.s).slice(0, CAND).map((x) => x.i).sort((a, b) => a - b);
    const candSet = new Set(cand);
    const fullTop = fullScores.slice().sort((a, b) => b.s - a.s).slice(0, TOPK).map((x) => x.i);
    const reindexScores = cand.map((i) => ({ i, s: rl() + (candSet.has(i) ? 0 : 0) }));
    const reindexTop = reindexScores.slice().sort((a, b) => b.s - a.s).slice(0, TOPK).map((x) => x.i);
    const reuseTop = fullTop.slice();
    const fullTopSet = new Set(fullTop);
    const reindexTopSet = new Set(reindexTop);
    const reuseTopSet = new Set(reuseTop);

    let timers = [];
    let token = 0;
    function clearTimers() {
      token += 1;
      timers.forEach((t) => clearInterval(t));
      timers = [];
    }
    function resetPaint(keepCand) {
      blocks.forEach((b) => { b.className = 'csa-block' + (keepCand && candSet.has(blocks.indexOf(b)) ? ' cand' : ''); });
    }
    function setReadout(t, b) {
      readout.innerHTML = '<div class="t">' + t + '</div><div class="b">' + b + '</div>';
    }
    function paintTop(set, label) {
      set.forEach((i) => { if (blocks[i]) blocks[i].classList.add('sel'); });
      modeLabel.textContent = label;
      topKEl.textContent = '示意 ' + set.size + ' 块 / 真实 512 positions';
    }
    function runFull(animated, done) {
      clearTimers();
      const my = token;
      resetPaint(false);
      modeLabel.textContent = 'Full · L20';
      scannedEl.textContent = animated ? '扫描中…' : '全部 96 块（示意）';
      topKEl.textContent = '示意 8 块 / 真实 512 positions';
      if (btnFull) btnFull.classList.add('active');
      if (btnReindex) btnReindex.classList.remove('active');
      if (btnReuse) btnReuse.classList.remove('active');
      setReadout('Full · L20 · 建池', '第一个 decoder Full 层扫描全部因果可见位置，选出自己的 Top-512，同时按 block 最高分选 2,048 块（每块 8 位，共 16,384 候选），作为后面 Reindex 层的搜索域。');
      if (!animated) {
        cand.forEach((i) => blocks[i].classList.add('cand'));
        fullTop.forEach((i) => blocks[i].classList.add('sel'));
        if (done) done();
        return;
      }
      let k = 0;
      const t = setInterval(() => {
        if (my !== token) { clearInterval(t); return; }
        if (k > 0) blocks[k - 1].classList.remove('scan');
        if (k >= 48) { // 只动画展示前 48 块，避免等待过久
          clearInterval(t);
          resetPaint(false);
          cand.forEach((i) => blocks[i].classList.add('cand'));
          fullTop.forEach((i) => blocks[i].classList.add('sel'));
          scannedEl.textContent = '全部 96 块（示意）';
          if (done) done();
          return;
        }
        blocks[k].classList.add('scan');
        k += 1;
      }, 20);
      timers.push(t);
    }
    function runReindex(animated, done) {
      clearTimers();
      const my = token;
      resetPaint(false);
      cand.forEach((i) => blocks[i].classList.add('cand'));
      modeLabel.textContent = 'Reindex · L24';
      topKEl.textContent = '示意 8 块 / 真实 512 positions';
      if (btnFull) btnFull.classList.remove('active');
      if (btnReindex) btnReindex.classList.add('active');
      if (btnReuse) btnReuse.classList.remove('active');
      setReadout('Reindex · L24 · 池内重排', '不新建 main KV：复用 L20 的 main KV 与 indexer K；用自己的 indexer Q 只在 16,384 候选位置里打分，选出新的 Top-512。索引计算从与上下文长度线性相关变成有界。');
      if (!animated) {
        reindexTop.forEach((i) => blocks[i].classList.add('sel'));
        scannedEl.textContent = '仅 16 块候选（示意）';
        if (done) done();
        return;
      }
      let k = 0;
      const t = setInterval(() => {
        if (my !== token) { clearInterval(t); return; }
        if (k > 0) blocks[cand[k - 1]].classList.remove('scan');
        if (k >= cand.length) {
          clearInterval(t);
          reindexTop.forEach((i) => blocks[i].classList.add('sel'));
          scannedEl.textContent = '仅 16 块候选（示意）';
          if (done) done();
          return;
        }
        blocks[cand[k]].classList.add('scan');
        k += 1;
      }, 55);
      timers.push(t);
    }
    function runReuse(animated, done) {
      clearTimers();
      resetPaint(false);
      cand.forEach((i) => blocks[i].classList.add('cand'));
      reuseTop.forEach((i) => blocks[i].classList.add('sel'));
      modeLabel.textContent = 'Reuse · L21';
      scannedEl.textContent = '0 次索引计算';
      topKEl.textContent = '沿用 L20 Top-K';
      if (btnFull) btnFull.classList.remove('active');
      if (btnReindex) btnReindex.classList.remove('active');
      if (btnReuse) btnReuse.classList.add('active');
      setReadout('Reuse · L21 · 直接复用', 'Reuse 层不计算 indexer Q，也不重新打分；直接复用最近 Full/Reindex 层的 Top-K 索引和共享 main KV。融合后 prefill 约 15 个 kernel、decode 约 11 个 kernel。');
      if (done) done();
    }
    function reset() {
      clearTimers();
      resetPaint(false);
      modeLabel.textContent = '等待';
      scannedEl.textContent = '—';
      topKEl.textContent = '512 positions';
      [btnFull, btnReindex, btnReuse].forEach((b) => { if (b) b.classList.remove('active'); });
      setReadout('等待开始', '选一个模式或点“播放”。Full 扫全上下文并建候选池；Reindex 只在候选池里重排；Reuse 直接复用前一层 Top-K，不做新索引。');
    }
    if (btnFull) btnFull.addEventListener('click', () => runFull(true));
    if (btnReindex) btnReindex.addEventListener('click', () => runReindex(true));
    if (btnReuse) btnReuse.addEventListener('click', () => runReuse(true));
    if (btnReset) btnReset.addEventListener('click', reset);
    if (btnPlay) btnPlay.addEventListener('click', () => {
      runFull(true, () => {
        const my = token;
        setTimeout(() => { if (my === token) runReindex(true, () => { if (my === token) setTimeout(() => { if (my === token) runReuse(true); }, 900); }); }, 900);
      });
    });
    reset();
  })();

  /* ---------- FP4 demo ---------- */
  (function fp4Demo() {
    const grid = $('#fp4Grid');
    if (!grid) return;
    const btn = $('#fp4Toggle');
    const readout = $('#fp4Readout');
    const vals = [0.82, -0.45, 1.7, -2.4, 0.3, 3.1, -1.1, 0.95, -0.08, 2.2, -3.6, 1.25, 0.55, -1.9, 4.2, -0.7];
    const e2m1 = [0, 0.5, 1, 1.5, 2, 3, 4, 6];
    let fp4 = false;
    const maxAbs = Math.max(...vals.map(Math.abs));
    const scale = maxAbs / 6;
    function quant(v) {
      const sign = v < 0 ? -1 : 1;
      const a = Math.abs(v) / scale;
      let best = 0, bd = Infinity;
      e2m1.forEach((x) => { const d = Math.abs(a - x); if (d < bd) { bd = d; best = x; } });
      return sign * best * scale;
    }
    function render() {
      grid.innerHTML = '';
      let err = 0;
      vals.forEach((v) => {
        const q = fp4 ? quant(v) : v;
        err += Math.abs(q - v);
        const cell = document.createElement('div');
        cell.className = 'fp4-cell';
        const ratio = Math.min(1, Math.abs(v) / maxAbs);
        const alpha = 0.12 + ratio * 0.55;
        cell.style.background = 'rgba(' + (fp4 ? '231,102,36' : '51,140,237') + ',' + alpha.toFixed(2) + ')';
        cell.innerHTML = '<span class="v">' + (v >= 0 ? '+' : '') + v.toFixed(1) + '</span><span class="v">→ ' + q.toFixed(2) + '</span>';
        cell.title = '原始 ' + v + ' → ' + (fp4 ? 'FP4 量化 ' : 'FP8 示意 ') + q.toFixed(3);
        grid.appendChild(cell);
      });
      if (fp4) {
        const mae = err / vals.length;
        readout.innerHTML = '<strong>当前：FP4 E2M1 示意。</strong> 16 通道共享 1 个 scale ≈ ' + scale.toFixed(3) + '（用 max/6 演示），每通道 4-bit；平均绝对误差约 ' + mae.toFixed(3) + '。真实配置是每 16 通道一个 E4M3 scale、省略二级 global scale，且经过 QAT；SWA KV 仍保持 FP8。';
      } else {
        readout.innerHTML = '<strong>当前：FP8 示意。</strong> 每通道 8-bit；主 KV 用 FP4 后每通道有效 4-bit，外加每 16 通道一个 scale。实际模型 512 维 latent 还要叠加跨层共享与 ratio=2，才得到 890 B/token 的总账。';
      }
    }
    if (btn) btn.addEventListener('click', () => {
      fp4 = !fp4;
      btn.textContent = fp4 ? '切回 FP8' : '切到 FP4 E2M1';
      render();
    });
    render();
  })();

  /* ---------- Engram lab ---------- */
  (function engramLab() {
    const tokensEl = $('#engTokens');
    const tableEl = $('#engTable');
    if (!tokensEl || !tableEl) return;
    const readout = $('#engReadout');
    const modeEl = $('#engMode');
    const btnPlay = $('#engPlay');
    const btnStep = $('#engStep');
    const btnReset = $('#engReset');
    const btnOffload = $('#engOffload');
    const stageEls = $$('.eng-stage');
    const tokEls = $$('.eng-tok');
    const N = 64;
    const cells = [];
    for (let i = 0; i < N; i++) {
      const c = document.createElement('div');
      c.className = 'eng-cell';
      tableEl.appendChild(c);
      cells.push(c);
    }
    const hits1 = [3, 10, 17, 24, 33, 41, 50, 58];
    const hits2 = [6, 13, 21, 29, 37, 45, 53, 61];
    let stage = 0;
    let timer = null;
    let offload = false;
    const texts = [
      ['0 · 归一化', '把 token 映射到压缩词表（99,092 ids）：NFKC、去重音、小写、合并空白；" The" / "the" / "THE" 落到同一 id，避免同一 n-gram 分叉成多行。'],
      ['1 · n-gram', '取 2/3/4-gram（max n-gram size 4）；每个位置生成 3 个阶的局部短语键，下一步分别哈希。'],
      ['2 · 8 头哈希', '每个 (order, head) 用独立的乘性 XOR 哈希，落进不同素数大小的桶区间；碰撞不会在同一个 pair 内重复。'],
      ['3 · 查表', offload ? '从 pinned host RAM 经 UVA/RDMA 预取；L1 的查表可与第一个 Transformer block 的计算重叠。输出不变，只是表不在 HBM。' : '从 GPU HBM 查 L1 / L14 的 FP8 表（约 200GB）；每行 256 维，8 个 head 的结果拼接成该位置的记忆向量。'],
      ['4 · 门控 + 残差', '门控用当前 hidden 与 key 的归一化点积做 sigmoid；上下文一致则写入，冲突则压低（示意 gate≈0.64 vs 0.12）。然后加回 4 条 mHC 残差流。']
    ];
    function paint() {
      stageEls.forEach((el) => {
        const s = parseInt(el.dataset.stage, 10);
        el.classList.toggle('active', s === stage);
        el.classList.toggle('done', s < stage);
      });
      tokEls.forEach((el, idx) => {
        el.classList.remove('cur', 'ng', 'mask');
        if (stage === 0) el.classList.add('cur');
        if (stage === 1 && idx >= 2) el.classList.add('ng');
        if (offload && stage >= 3) el.classList.add('ng');
      });
      cells.forEach((c) => c.classList.remove('hit', 'hit2'));
      if (stage >= 2) {
        hits1.forEach((i) => cells[i].classList.add('hit'));
        hits2.forEach((i) => cells[i].classList.add('hit2'));
      }
      readout.innerHTML = '<div class="t">' + texts[stage][0] + ' · ' + (offload ? 'Host RAM offload' : 'GPU HBM') + '</div><div class="b">' + texts[stage][1] + '</div>';
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function next() {
      if (stage >= 4) { stop(); return; }
      stage += 1;
      paint();
      if (stage >= 4) stop();
    }
    if (btnPlay) btnPlay.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (stage >= 4) stage = 0;
      paint();
      btnPlay.textContent = '暂停';
      timer = setInterval(next, 1500);
    });
    if (btnStep) btnStep.addEventListener('click', () => { stop(); next(); });
    if (btnReset) btnReset.addEventListener('click', () => { stop(); stage = 0; paint(); });
    if (btnOffload) btnOffload.addEventListener('click', () => {
      offload = !offload;
      btnOffload.textContent = offload ? '表放在 Host RAM' : '表放在 GPU HBM';
      modeEl.textContent = offload ? 'Host RAM · UVA / RDMA 预取' : 'GPU HBM';
      paint();
    });
    paint();
  })();

  /* ---------- mHC lab ---------- */
  (function mhcLab() {
    const lanes = $$('#mhcStreams .mhc-track');
    const matrix = $('#mhcMatrix');
    if (!lanes.length || !matrix) return;
    const rows = [
      [0.55, 0.20, 0.15, 0.10],
      [0.15, 0.50, 0.20, 0.15],
      [0.20, 0.15, 0.45, 0.20],
      [0.10, 0.15, 0.20, 0.55]
    ];
    const mCells = [];
    rows.forEach((r) => r.forEach((v, j) => {
      const c = document.createElement('div');
      c.className = 'mhc-cell';
      c.textContent = v.toFixed(2);
      c.dataset.r = String(mCells.length / 4 | 0);
      c.dataset.c = String(j);
      matrix.appendChild(c);
      mCells.push(c);
    }));
    matrix.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
    const readout = $('#mhcReadout');
    const btnPlay = $('#mhcPlay');
    const btnReset = $('#mhcReset');
    const btnOld = $('#mhcOld');
    const btnNew = $('#mhcNew');
    let mode = 'new';
    let step = 0;
    let timer = null;
    const steps = [
      ['读 4 条残差流', '每个 token 有 4 条并行 residual stream（n=4）；传统做法要把残差更新、系数预测、输入混合拆成多个 kernel。'],
      ['Sinkhorn 20 次迭代', 'A、B、C 由当前 hidden 预测；B 是 4×4 双随机矩阵，行/列和接近 1。这里用示意矩阵展示。'],
      ['预测混合系数', 'A 是 1×4 输入混合向量，C 是 4×1 输出混合向量；H 的归一化权重离线折叠，RMS 除法在投影后做。'],
      ['V4 多趟 vs Mega-mHC', 'V4 用多个 kernel 串行，激活流量 (4n+4)d；Single-Pass 把输入混合系数错后一层用 A_{l-1}，让一个 tile 读一次就完成混合与预测。'],
      ['融合内核', 'Mega-mHC 把 residual update、input mixing、coefficient prediction、pre-norm 与 FP8 转换融进一个 kernel，达到接近 (2n+2)d 的理想读写，激活流量约减半。']
    ];
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function paint() {
      lanes.forEach((lane, li) => {
        const dot = lane.querySelector('i');
        lane.classList.toggle('mix', step >= 1 && !(li === 0 && step === 0));
        if (dot) {
          const pct = [6, 28, 52, 78, 94][Math.min(step, 4)];
          dot.style.left = pct + '%';
          dot.style.background = mode === 'old' && step >= 3 ? 'var(--muted)' : (step >= 1 ? 'var(--orange)' : 'var(--blue)');
        }
      });
      mCells.forEach((c, idx) => {
        const li = Math.floor(idx / 4);
        c.classList.toggle('on', step >= 1 && (step >= 4 || li === 0));
      });
      const oldMode = mode === 'old';
      const s = steps[Math.min(step, 4)];
      readout.innerHTML = '<div class="t">' + (oldMode ? 'V4 多趟 · ' : 'Mega-mHC · ') + s[0] + '</div><div class="b">' + s[1] + (oldMode ? ' <strong>当前选择多趟：4 个 kernel 串行，激活流量 (4n+4)d。</strong>' : ' <strong>当前选择 Single-Pass：1 个融合 kernel，(2n+2)d。</strong>') + '</div>';
      if (btnOld) btnOld.classList.toggle('active', oldMode);
      if (btnNew) btnNew.classList.toggle('active', !oldMode);
    }
    function next() {
      if (step >= 4) { stop(); return; }
      step += 1;
      paint();
      if (step >= 4) stop();
    }
    if (btnPlay) btnPlay.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (step >= 4) step = 0;
      paint();
      btnPlay.textContent = '暂停';
      timer = setInterval(next, 1500);
    });
    if (btnReset) btnReset.addEventListener('click', () => { stop(); step = 0; mode = 'new'; paint(); });
    if (btnOld) btnOld.addEventListener('click', () => { stop(); mode = 'old'; step = 3; paint(); });
    if (btnNew) btnNew.addEventListener('click', () => { stop(); mode = 'new'; step = 3; paint(); });
    paint();
  })();

  /* ---------- DSpark lab ---------- */
  (function dsparkLab() {
    const drafts = $$('#dsDrafts .ds-cell');
    const verifies = $$('#dsVerify .ds-vcell');
    const slider = $('#dsConf');
    if (!drafts.length || !slider) return;
    const confVal = $('#dsConfVal');
    const acceptEl = $('#dsAccept');
    const verifyLenEl = $('#dsVerifyLen');
    const readout = $('#dsReadout');
    const btnPlay = $('#dsPlay');
    const btnStep = $('#dsStep');
    const btnReset = $('#dsReset');
    let step = 0;
    let timer = null;
    function conf() { return parseInt(slider.value, 10) || 0; }
    function acceptLen() {
      return Math.max(1, Math.min(5, Math.round(1 + (conf() / 100) * 4)));
    }
    function verifyLen() { return Math.min(5, acceptLen() + 1); }
    function paint() {
      const c = conf();
      const a = acceptLen();
      const v = verifyLen();
      if (confVal) confVal.textContent = String(c);
      if (acceptEl) acceptEl.textContent = a + ' / 5';
      if (verifyLenEl) verifyLenEl.textContent = v + ' 位';
      drafts.forEach((el, idx) => {
        el.classList.toggle('draft', step >= 0);
        el.classList.toggle('dim', idx >= v);
      });
      verifies.forEach((el, idx) => {
        el.classList.remove('accepted', 'rejected', 'bonus');
        el.textContent = '·';
        if (step < 3) return;
        if (idx < a) { el.classList.add('accepted'); el.textContent = '✓'; }
        else if (idx === a && a < 5) { el.classList.add('rejected'); el.textContent = '↻'; }
        else if (idx === 4 && a === 5) { el.classList.add('accepted'); el.textContent = '✓+'; }
      });
      const texts = [
        ['0 · 一次起草 5 位', '3 个 draft block（SWA 128）一次 forward 产生 5 个位置的基础 logits；草稿位标为 t1–t5。这里不是逐 token 自回归。'],
        ['1 · Markov head', '轻量 Markov head（rank 256）建模草稿 token 间的依赖，修正并行输出的联合分布；draft block size = 5。'],
        ['2 · confidence + 调度', 'confidence head 估计逐位置条件接受概率，调度器结合前缀存活率与引擎吞吐曲线决定验证长度。当前置信度 ' + c + ' → 选验证 ' + v + ' 位。'],
        ['3 · target 并行验证', '目标模型一次前向验证这 ' + v + ' 位；接受最长前缀 ' + a + ' 位，遇到第一个拒绝位就重采样修正。'],
        ['4 · 提交 + 下一步', '把接受的 ' + a + ' 位写回上下文，继续下一轮。实际加速取决于接受长度与 DSpark 单步额外成本。']
      ];
      const s = texts[Math.min(step, 4)];
      readout.innerHTML = '<div class="t">' + s[0] + '</div><div class="b">' + s[1] + ' SGLang 文档提醒：数学/代码接受率较高，开放聊天与 agent 轨迹较低；投机在高吞吐大 batch 下反而关闭。</div>';
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function next() {
      if (step >= 4) { stop(); return; }
      step += 1;
      paint();
      if (step >= 4) stop();
    }
    if (slider) slider.addEventListener('input', () => { if (step < 2) step = 2; paint(); });
    if (btnPlay) btnPlay.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (step >= 4) step = 0;
      paint();
      btnPlay.textContent = '暂停';
      timer = setInterval(next, 1600);
    });
    if (btnStep) btnStep.addEventListener('click', () => { stop(); next(); });
    if (btnReset) btnReset.addEventListener('click', () => { stop(); step = 0; slider.value = '72'; paint(); });
    paint();
  })();

  /* ---------- parallel tool race ---------- */
  (function toolRace() {
    const serial = $$('#raceSerial i');
    const parallel = $$('#raceParallel i');
    const clock = $('#raceClock');
    const serialTime = $('#raceSerialTime');
    const parallelTime = $('#raceParallelTime');
    const readout = $('#raceReadout');
    const btnPlay = $('#toolPlay');
    const btnReset = $('#toolReset');
    if (!serial.length || !parallel.length) return;
    const TOOL = 0.8;
    const TURN = 0.3;
    const N = 6;
    const serialTotal = N * TOOL + 5 * TURN; // 6.3s
    const parallelTotal = TOOL + 2 * TURN; // 1.4s
    let raf = null;
    let running = false;
    let elapsed = 0;
    const realDur = 2600;
    function reset() {
      if (raf) cancelAnimationFrame(raf);
      raf = null; running = false; elapsed = 0;
      serial.forEach((x) => { x.className = ''; });
      parallel.forEach((x) => { x.className = ''; });
      if (clock) clock.textContent = '0.0 s';
      if (serialTime) serialTime.textContent = '—';
      if (parallelTime) parallelTime.textContent = '—';
      readout.innerHTML = '<div class="t">等待开始</div><div class="b">点“播放”。官方 Pareto 图显示：DeepSWE v1.1 上 1214 Low 约 0.24h 达到 1017 Max 约 0.79h 的 80.5 分；Terminal-Bench 4.1 上 1214 Max 61.1 用时约 0.97h，1017 Max 39.2 用时约 1.47h（读图近似值）。</div>';
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function start() {
      if (running) return;
      if (raf) cancelAnimationFrame(raf);
      running = true;
      if (btnPlay) btnPlay.textContent = '暂停';
      const t0 = performance.now() - elapsed;
      function frame(now) {
        elapsed = now - t0;
        const p = Math.min(1, elapsed / realDur);
        const vs = p * serialTotal;
        const vp = p * parallelTotal;
        if (clock) clock.textContent = Math.min(vs, p >= 1 ? serialTotal : vs).toFixed(1) + ' s';
        if (serialTime) serialTime.textContent = vs.toFixed(1) + ' s';
        if (parallelTime) parallelTime.textContent = Math.min(vp, parallelTotal).toFixed(1) + ' s';
        serial.forEach((el, i) => {
          const done = vs >= (i + 1) * TOOL + i * TURN;
          const active = vs >= i * (TOOL + TURN) && !done;
          el.className = 'tool' + (done ? ' done' : '') + (active ? ' model' : '');
        });
        parallel.forEach((el, i) => {
          const done = vp >= TOOL;
          const active = vp < TOOL;
          el.className = 'tool' + (done ? ' done' : '') + (active ? ' model' : '');
        });
        if (p < 1) {
          raf = requestAnimationFrame(frame);
        } else {
          running = false;
          elapsed = realDur;
          if (btnPlay) btnPlay.textContent = '播放';
          readout.innerHTML = '<div class="t">示意结果：串行约 ' + serialTotal.toFixed(1) + 's，并行约 ' + parallelTotal.toFixed(1) + 's</div><div class="b">这里假设 6 次工具调用、每次 0.8s、模型轮 0.3s，仅用于说明“等待次数”如何放大墙钟；不是官方实测。官方只给 Pareto 相对位置与“输出长度相近、墙钟显著缩短”的定性说法。</div>';
        }
      }
      raf = requestAnimationFrame(frame);
    }
    if (btnPlay) btnPlay.addEventListener('click', () => {
      if (running) {
        if (raf) cancelAnimationFrame(raf);
        raf = null; running = false;
        if (btnPlay) btnPlay.textContent = '继续';
      } else {
        if (elapsed >= realDur) reset();
        start();
      }
    });
    if (btnReset) btnReset.addEventListener('click', reset);
    reset();
  })();

  /* ---------- CUA loop ---------- */
  (function cuaLoop() {
    const stepEls = $$('#cuaSteps .cua-step');
    const readout = $('#cuaReadout');
    if (!stepEls.length) return;
    const btnPlay = $('#cuaPlay');
    const btnStep = $('#cuaStep');
    const btnReset = $('#cuaReset');
    let step = 0;
    let timer = null;
    const texts = [
      ['1 · 观察', '客户端截取当前应用窗口/屏幕，或读取可访问性树；模型据此判断当前状态。不同应用暴露的信息不同，视觉兜底很重要。'],
      ['2 · 计划', '模型把任务拆成下一步：点击哪里、输入什么、滚动多少；长程任务会多次循环，每步都重新观察。'],
      ['3 · 操作', '客户端在已授权应用内执行动作；默认后台模拟键鼠，部分应用需要前台或系统键鼠权限。'],
      ['4 · 验证', '回读屏幕确认结果，失败则重试；付款、发送、删除、提交表单等不可逆动作应在此处加人工确认。']
    ];
    function paint() {
      stepEls.forEach((el, i) => {
        el.classList.toggle('active', i === step);
        el.classList.toggle('done', i < step);
      });
      const s = texts[step];
      readout.innerHTML = '<div class="t">' + s[0] + '</div><div class="b">' + s[1] + ' CUA 是慢循环：适合多步骤桌面任务，不适合毫秒级交互。</div>';
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '自动';
    }
    function next() {
      step = (step + 1) % 4;
      paint();
    }
    if (btnPlay) btnPlay.addEventListener('click', () => {
      if (timer) { stop(); return; }
      btnPlay.textContent = '暂停';
      timer = setInterval(next, 1500);
    });
    if (btnStep) btnStep.addEventListener('click', () => { stop(); next(); });
    if (btnReset) btnReset.addEventListener('click', () => { stop(); step = 0; paint(); });
    paint();
  })();

  /* ---------- Pareto lab ---------- */
  (function paretoLab() {
    const svg = $('#paretoSvg');
    if (!svg) return;
    const readout = $('#paretoReadout');
    const btnDeep = $('#paretoDeepSWE');
    const btnTB = $('#paretoTB');
    const effortBtns = $$('#paretoEfforts .effort-btn');
    const NS = 'http://www.w3.org/2000/svg';
    const data = {
      deep: {
        title: 'DeepSWE v1.1', xMin: 0, xMax: 0.9, yMin: 70, yMax: 86, xStep: 0.2, yStep: 5,
        s1214: { Low: [0.24, 80.4], High: [0.32, 83.2], Max: [0.36, 83.0] },
        s1017: { Low: [0.48, 74.0], High: [0.56, 76.2], Max: [0.79, 80.5] }
      },
      tb: {
        title: 'Terminal-Bench 4.1', xMin: 0.4, xMax: 1.6, yMin: 28, yMax: 64, xStep: 0.2, yStep: 10,
        s1214: { Low: [0.66, 48.0], High: [0.84, 51.3], Max: [0.97, 61.1] },
        s1017: { Low: [1.13, 34.0], High: [1.37, 34.0], Max: [1.47, 39.2] }
      }
    };
    let bench = 'deep';
    let effort = 'Low';
    function el(name, attrs, text) {
      const e = document.createElementNS(NS, name);
      Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
      if (text != null) e.textContent = text;
      return e;
    }
    function draw() {
      const d = data[bench];
      const W = 680, H = 340, L = 52, R = 20, T = 26, B = 42;
      const iw = W - L - R, ih = H - T - B;
      const sx = (x) => L + (x - d.xMin) / (d.xMax - d.xMin) * iw;
      const sy = (y) => T + (1 - (y - d.yMin) / (d.yMax - d.yMin)) * ih;
      svg.innerHTML = '';
      // grid + ticks
      for (let y = d.yMin; y <= d.yMax; y += d.yStep) {
        const yy = sy(y);
        svg.appendChild(el('line', { x1: L, y1: yy, x2: W - R, y2: yy, class: 'p-grid' }));
        svg.appendChild(el('text', { x: L - 8, y: yy + 3, 'text-anchor': 'end', class: 'p-tick' }, String(y)));
      }
      for (let x = d.xMin; x <= d.xMax + 1e-9; x += d.xStep) {
        const xx = sx(x);
        svg.appendChild(el('line', { x1: xx, y1: T, x2: xx, y2: H - B, class: 'p-grid' }));
        svg.appendChild(el('text', { x: xx, y: H - B + 15, 'text-anchor': 'middle', class: 'p-tick' }, x.toFixed(1)));
      }
      svg.appendChild(el('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, class: 'p-axis' }));
      svg.appendChild(el('line', { x1: L, y1: T, x2: L, y2: H - B, class: 'p-axis' }));
      svg.appendChild(el('text', { x: W - R, y: H - 8, 'text-anchor': 'end', class: 'p-title' }, '端到端用时（小时，读图约数）'));
      svg.appendChild(el('text', { x: L, y: 15, class: 'p-title' }, d.title + ' · Pass@1 vs wall-clock'));
      // legend
      svg.appendChild(el('line', { x1: W - 180, y1: 14, x2: W - 160, y2: 14, stroke: 'var(--blue)', 'stroke-width': 2 }));
      svg.appendChild(el('text', { x: W - 154, y: 17, class: 'p-label-strong' }, '1214'));
      svg.appendChild(el('line', { x1: W - 104, y1: 14, x2: W - 84, y2: 14, stroke: 'var(--muted)', 'stroke-width': 2, 'stroke-dasharray': '4 4' }));
      svg.appendChild(el('text', { x: W - 78, y: 17, class: 'p-label' }, '1017'));
      // lines
      const efforts = ['Low', 'High', 'Max'];
      [['s1017', 'p-series-1017'], ['s1214', 'p-series-1214']].forEach(([key, cls]) => {
        const pts = efforts.map((e) => sx(d[key][e][0]) + ',' + sy(d[key][e][1])).join(' ');
        svg.appendChild(el('polyline', { points: pts, class: cls }));
      });
      // points
      [['s1017', 'p-point-1017', '1017'], ['s1214', 'p-point-1214', '1214']].forEach(([key, cls, label]) => {
        efforts.forEach((e) => {
          const [x, y] = d[key][e];
          const cx = sx(x), cy = sy(y);
          const active = e === effort;
          const c = el('circle', { cx: cx, cy: cy, r: active ? 6 : 4, class: cls + (active ? ' p-point-active' : '') });
          svg.appendChild(c);
          if (active) {
            svg.appendChild(el('text', { x: cx + 8, y: cy - 5, class: 'p-label-strong' }, label + ' ' + e + ' ' + y.toFixed(1) + ' / ' + x.toFixed(2) + 'h'));
          }
        });
      });
      svg.setAttribute('aria-label', d.title + ' Pareto 图：1214 与 1017 的 Pass@1 和墙钟时间');
      if (btnDeep) btnDeep.classList.toggle('active', bench === 'deep');
      if (btnTB) btnTB.classList.toggle('active', bench === 'tb');
      effortBtns.forEach((b) => b.classList.toggle('active', b.dataset.effort === effort));
      const a = d.s1214[effort];
      const b = d.s1017[effort];
      let extra = '';
      if (bench === 'deep' && effort === 'Low') extra = ' 相同质量档，1214 Low 的墙钟约是 1017 Max（80.5 分 / 0.79h）的 30%。';
      if (bench === 'deep' && effort === 'High') extra = ' 1214 High（83.2）已高于 1017 Max（80.5），而墙钟只有其约 40%。';
      if (bench === 'deep' && effort === 'Max') extra = ' 1214 Max 与 High 分数接近，说明该任务上继续加 effort 收益递减。';
      if (bench === 'tb' && effort === 'Low') extra = ' 1214 Low 的分数已高于 1017 Max（39.2），而用时不到一半。';
      if (bench === 'tb' && effort === 'High') extra = ' 1017 High 与 Low 几乎持平，说明其在该任务上低 effort 已饱和。';
      readout.innerHTML = '<div class="t">' + d.title + ' · ' + effort + '</div><div class="b">1214：约 ' + a[1].toFixed(1) + ' 分 / ' + a[0].toFixed(2) + 'h；1017：约 ' + b[1].toFixed(1) + ' 分 / ' + b[0].toFixed(2) + 'h。' + extra + ' 数值从官方 Pareto 图读数，约数。</div>';
    }
    if (btnDeep) btnDeep.addEventListener('click', () => { bench = 'deep'; draw(); });
    if (btnTB) btnTB.addEventListener('click', () => { bench = 'tb'; draw(); });
    effortBtns.forEach((b) => b.addEventListener('click', () => { effort = b.dataset.effort; draw(); }));
    draw();
  })();

  /* ---------- cost calculator ---------- */
  (function costLab() {
    const inEl = $('#costIn');
    const outEl = $('#costOut');
    const cacheEl = $('#costCache');
    const peakBtn = $('#costPeak');
    if (!inEl || !outEl || !cacheEl) return;
    const inV = $('#costInV'), outV = $('#costOutV'), cacheV = $('#costCacheV');
    const dsEl = $('#costDS'), dsDetail = $('#costDSDetail');
    const astraEl = $('#costAstra'), astraDetail = $('#costAstraDetail');
    const ratioEl = $('#costRatio');
    let peak = false;
    function fmt(v) {
      if (v >= 1000) return '$' + v.toFixed(0);
      if (v >= 1) return '$' + v.toFixed(2);
      return '$' + v.toFixed(3);
    }
    function calc() {
      const inM = parseFloat(inEl.value);
      const outM = parseFloat(outEl.value);
      const hit = parseFloat(cacheEl.value) / 100;
      if (inV) inV.textContent = inM + 'M';
      if (outV) outV.textContent = outM + 'M';
      if (cacheV) cacheV.textContent = Math.round(hit * 100) + '%';
      const hitP = peak ? 0.006 : 0.003;
      const missP = peak ? 0.30 : 0.15;
      const outP = peak ? 1.20 : 0.60;
      const ds = inM * (hit * hitP + (1 - hit) * missP) + outM * outP;
      const astra = inM * (hit * 0.40 + (1 - hit) * 8.00) + outM * 40.00;
      if (dsEl) dsEl.textContent = fmt(ds);
      if (dsDetail) dsDetail.textContent = (peak ? 'peak' : 'off-peak') + '：输入 $' + missP.toFixed(2) + '（缓存 $' + hitP.toFixed(3) + '）/ 输出 $' + outP.toFixed(2) + ' per M；仅 1214 主模型，不含 search/OCR 等附加。';
      if (astraEl) astraEl.textContent = fmt(astra);
      if (astraDetail) astraDetail.textContent = '按 ≤272K 档：$8 input / $0.40 cached / $40 output；假设同 cache 命中率，未计 >272K 跳档、Batch/Fast 与缓存写入费。';
      if (ratioEl) ratioEl.textContent = ds > 0 ? (astra / ds).toFixed(1) + '×' : '—';
    }
    [inEl, outEl, cacheEl].forEach((el) => el.addEventListener('input', calc));
    if (peakBtn) peakBtn.addEventListener('click', () => {
      peak = !peak;
      peakBtn.classList.toggle('active', peak);
      peakBtn.textContent = peak ? '按闲时价' : '按高峰价';
      calc();
    });
    calc();
  })();

})();
