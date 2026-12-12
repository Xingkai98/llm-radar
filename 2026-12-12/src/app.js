/* ==========================================================================
   LLM Radar 2026-12-12 — interactions & self-contained animations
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

  /* ---------- persistent mode: max vs 24h ---------- */
  (function persistentLab() {
    const lab = $('#persist-lab');
    if (!lab) return;
    const fill = $('#pm-fill');
    const now = $('#pm-now');
    const phases = $$('#pm-phases span', lab);
    const axis = $$('#pm-axis span', lab);
    const iterations = $('#pm-iterations');
    const readout = $('#pm-readout');
    const btnMax = $('#pm-mode-max');
    const btnPersist = $('#pm-mode-persist');
    const btnPlay = $('#pm-play');
    const btnReset = $('#pm-reset');
    let mode = 'max';
    let playing = false;
    let raf = null;
    let start = 0;
    let progressVal = 0;

    const axisLabels = {
      max: ['0', '12m', '24m', '36m', '48m', '60m'],
      persist: ['0h', '2h', '6h', '12h', '18h', '24h']
    };
    const phaseLabels = {
      max: ['plan', 'reason', 'answer', '', '', ''],
      persist: ['plan', 'build', 'test', 'refine', 'verify', 'deadline']
    };

    function setAxis(next) {
      axis.forEach((el, i) => { el.textContent = axisLabels[next][i]; });
      phases.forEach((el, i) => { el.textContent = phaseLabels[next][i]; });
    }

    function setReadout(title, body) {
      if (readout) readout.innerHTML = '<div class="anim-readout-title">' + title + '</div><div class="anim-readout-body">' + body + '</div>';
    }

    function resetIterations(n) {
      if (!iterations) return;
      iterations.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const dot = document.createElement('i');
        dot.dataset.i = String(i);
        iterations.appendChild(dot);
      }
    }

    function paint(p) {
      progressVal = p;
      const pct = Math.max(0, Math.min(100, p * 100));
      if (fill) fill.style.width = pct + '%';
      if (now) {
        now.style.left = Math.max(4, Math.min(96, pct)) + '%';
        if (mode === 'max') {
          now.textContent = Math.round(p * 60) + 'm';
        } else {
          now.textContent = (p * 24).toFixed(1) + 'h';
        }
      }
      const localHours = mode === 'max' ? p * 1.0 : p * 24;
      phases.forEach((el, i) => {
        const at = Number(el.dataset.at);
        const maxOn = i < 3 && p >= (i + 1) / 3 - 0.001;
        el.classList.toggle('on', mode === 'max' ? maxOn : localHours >= at - 0.01);
      });
      if (iterations) {
        const dots = $$('i', iterations);
        const n = mode === 'max' ? 4 : 24;
        dots.forEach((d, i) => {
          const threshold = mode === 'max' ? (i + 1) / n : (i + 1) / n;
          d.classList.toggle('on', p >= threshold - 0.001);
        });
      }
      if (mode === 'max') {
        if (p < 0.34) setReadout('max effort · plan', '在一个回答里尽量多想，先拆解问题，再决定策略。成本记为 1×。');
        else if (p < 0.7) setReadout('max effort · reason', '集中生成 reasoning token；适合单次可完成、无需外部反馈的任务。');
        else setReadout('max effort · answer', '官方数学研究难题 67.3%，KernelGen 1P 60.8%；AA 综合指数 64，是当前最高档。');
      } else {
        if (localHours < 2) setReadout('persistent · plan', '先写计划、建环境、明确成功判定。模型可以在 2 小时内反复试。');
        else if (localHours < 6) setReadout('persistent · build', '开始产出第一版；失败不会立刻交卷，而是进入下一轮。');
        else if (localHours < 12) setReadout('persistent · test', '跑测试 / 模拟 / 验证；用失败信息改方案。官方说它会“questioning its assumptions”。');
        else if (localHours < 18) setReadout('persistent · refine', '在已有结果上继续优化；数学研究难题从 67.3% 升到 78.5% 就发生在这个阶段。');
        else if (localHours < 23.5) setReadout('persistent · verify', '接近 deadline，做最终验证与收敛；AA 的 persistent 综合分 63，成本约 3× max。');
        else setReadout('persistent · deadline', '24 小时到，交卷。不是所有任务都值得：Terminal-Bench-Science 79%，低于 max 的 83%。');
      }
    }

    function stop() {
      playing = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }

    function tick(ts) {
      if (!playing) return;
      if (!start) start = ts;
      const duration = mode === 'max' ? 2600 : 9200;
      const p = Math.min(1, (ts - start) / duration);
      paint(p);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        playing = false;
        raf = null;
        if (btnPlay) btnPlay.textContent = '重播';
      }
    }

    function play() {
      stop();
      if (reduceMotion) {
        paint(1);
        return;
      }
      start = 0;
      playing = true;
      if (btnPlay) btnPlay.textContent = '暂停';
      raf = requestAnimationFrame(tick);
    }

    function reset(auto) {
      stop();
      paint(0);
      if (btnPlay) btnPlay.textContent = '播放';
      if (auto) play();
    }

    function setMode(next) {
      mode = next;
      if (btnMax) btnMax.classList.toggle('active', mode === 'max');
      if (btnPersist) btnPersist.classList.toggle('active', mode === 'persist');
      setAxis(mode);
      resetIterations(mode === 'max' ? 4 : 24);
      reset(true);
    }

    if (btnMax) btnMax.addEventListener('click', () => setMode('max'));
    if (btnPersist) btnPersist.addEventListener('click', () => setMode('persist'));
    if (btnPlay) btnPlay.addEventListener('click', () => {
      if (playing) { stop(); btnPlay.textContent = '继续'; }
      else { start = 0; play(); }
    });
    if (btnReset) btnReset.addEventListener('click', () => reset(false));

    // initial state: max, fully painted so the section is readable without JS interaction
    setAxis(mode);
    resetIterations(4);
    paint(1);
  })();

  /* ---------- looped transformer: 24 weights -> 48 applications ---------- */
  (function loopLab() {
    const lab = $('#loop-lab');
    if (!lab) return;
    const stack = $('#loop-stack');
    const seq = $('#loop-seq');
    const counter = $('#loop-counter');
    const readout = $('#loop-readout');
    const passReadout = $('#loop-pass-readout');
    const btnPlay = $('#loop-play');
    const btnStep = $('#loop-step');
    const btnReset = $('#loop-reset');
    if (!stack || !seq) return;

    // 48 applications: 6 pre + 12 core x3 + 6 post
    const sequence = [];
    for (let i = 0; i < 6; i++) sequence.push({ layer: i, group: 'pre', pass: 0 });
    for (let pass = 1; pass <= 3; pass++) {
      for (let i = 6; i < 18; i++) sequence.push({ layer: i, group: 'core', pass: pass });
    }
    for (let i = 18; i < 24; i++) sequence.push({ layer: i, group: 'post', pass: 0 });

    // left stack: 24 weight blocks
    for (let i = 0; i < 24; i++) {
      const group = i < 6 ? 'pre' : (i < 18 ? 'core' : 'post');
      const b = document.createElement('div');
      b.className = 'loop-block ' + group;
      b.id = 'loop-blk-' + i;
      b.innerHTML = '<span class="lb-idx">' + String(i).padStart(2, '0') + '</span><span>L' + i + '</span>' +
        (group === 'core' ? '<span class="lb-badge">×3</span>' : '');
      stack.appendChild(b);
    }

    // right sequence: 5 rows
    const rows = [
      { label: 'pre 0–5', items: sequence.slice(0, 6) },
      { label: 'core pass 1', items: sequence.slice(6, 18) },
      { label: 'core pass 2', items: sequence.slice(18, 30) },
      { label: 'core pass 3', items: sequence.slice(30, 42) },
      { label: 'post 18–23', items: sequence.slice(42, 48) }
    ];
    const cells = [];
    rows.forEach((row) => {
      const r = document.createElement('div');
      r.className = 'loop-row';
      const labEl = document.createElement('span');
      labEl.className = 'loop-row-label';
      labEl.textContent = row.label;
      const wrap = document.createElement('div');
      wrap.className = 'loop-row-cells';
      row.items.forEach((item) => {
        const c = document.createElement('span');
        c.className = 'loop-cell ' + item.group;
        c.textContent = item.layer;
        c.title = 'layer ' + item.layer + (item.pass ? ' · pass ' + item.pass : '');
        wrap.appendChild(c);
        cells.push({ el: c, item });
      });
      r.appendChild(labEl);
      r.appendChild(wrap);
      seq.appendChild(r);
    });

    let idx = -1;
    let timer = null;
    let playing = false;

    function setReadout(title, body) {
      if (readout) readout.innerHTML = '<div class="anim-readout-title">' + title + '</div><div class="anim-readout-body">' + body + '</div>';
    }

    function clear() {
      cells.forEach((c) => c.el.classList.remove('done', 'active'));
      $$('.loop-block', stack).forEach((b) => b.classList.remove('active'));
      if (passReadout) passReadout.textContent = '等待播放：核心 12 层会被同一套权重访问 3 次。';
    }

    function paint() {
      clear();
      for (let i = 0; i <= idx && i < cells.length; i++) cells[i].el.classList.add('done');
      if (idx >= 0 && idx < cells.length) {
        const cur = cells[idx];
        cur.el.classList.add('active');
        const blk = $('#loop-blk-' + cur.item.layer);
        if (blk) blk.classList.add('active');
        const appNo = idx + 1;
        if (counter) counter.textContent = 'layer application ' + appNo + ' / 48';
        if (cur.item.group === 'pre') {
          if (passReadout) passReadout.textContent = 'pre 0–5 · 第 ' + appNo + ' 次应用：标准层，只跑 1 遍。';
          setReadout('前 6 层', 'pre 段只应用一次；token 进入核心段前，先做局部特征提取。');
        } else if (cur.item.group === 'post') {
          if (passReadout) passReadout.textContent = 'post 18–23 · 第 ' + appNo + ' 次应用：收尾层，只跑 1 遍。';
          setReadout('后 6 层', 'post 段只应用一次；把核心段三遍累积的表示映射回输出空间。');
        } else {
          if (passReadout) passReadout.textContent = 'core L' + cur.item.layer + ' · pass ' + cur.item.pass + ' · 第 ' + appNo + ' 次应用；权重与另外两遍相同。';
          setReadout('核心 12 层 · pass ' + cur.item.pass, '同一套 W6–W17 被重复调用；每一遍都从当前 hidden state 继续，等效深度 +12。参数没有增加。');
        }
      } else {
        if (counter) counter.textContent = 'layer application 0 / 48';
        setReadout('24 层权重 → 48 层应用', '前 6 层和后 6 层各跑 1 遍；中间 12 层跑 3 遍。等效深度 48，但参数量仍是 24 层的 26.4B。');
      }
    }

    function step() {
      if (idx >= cells.length - 1) { stop(); return; }
      idx++;
      paint();
    }

    function stop() {
      playing = false;
      if (timer) { clearTimeout(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }

    function auto() {
      if (playing) { stop(); return; }
      if (idx >= cells.length - 1) idx = -1;
      playing = true;
      if (btnPlay) btnPlay.textContent = '暂停';
      const run = () => {
        if (!playing) return;
        step();
        if (idx >= cells.length - 1) { stop(); return; }
        timer = setTimeout(run, reduceMotion ? 20 : 90);
      };
      run();
    }

    if (btnPlay) btnPlay.addEventListener('click', auto);
    if (btnStep) btnStep.addEventListener('click', () => { stop(); step(); });
    if (btnReset) btnReset.addEventListener('click', () => { stop(); idx = -1; paint(); });
    paint();
  })();

  /* ---------- MoE routing: 8 of 128 per pass, union grows ---------- */
  (function moeLab() {
    const grid = $('#moe-grid');
    if (!grid) return;
    const unionEl = $('#moe-union');
    const activeEl = $('#moe-active');
    const readout = $('#moe-readout');
    const buttons = $$('.moe-controls [data-pass]');
    const total = 128;
    const sets = {
      1: [4, 17, 29, 42, 58, 71, 93, 110],
      2: [12, 17, 33, 42, 66, 81, 99, 118],
      3: [4, 12, 51, 66, 77, 93, 104, 121]
    };
    const cells = [];
    for (let i = 0; i < total; i++) {
      const c = document.createElement('span');
      c.className = 'moe-cell';
      c.title = 'expert ' + i;
      grid.appendChild(c);
      cells.push(c);
    }

    function setReadout(title, body) {
      if (readout) readout.innerHTML = '<div class="anim-readout-title">' + title + '</div><div class="anim-readout-body">' + body + '</div>';
    }

    function paint(pass) {
      const current = new Set(sets[pass]);
      const previous = new Set();
      for (let p = 1; p < pass; p++) sets[p].forEach((i) => previous.add(i));
      cells.forEach((c, i) => {
        c.classList.toggle('on', current.has(i));
        c.classList.toggle('union', previous.has(i) && !current.has(i));
      });
      buttons.forEach((b) => b.classList.toggle('active', Number(b.dataset.pass) === pass));
      const union = new Set([...previous, ...current]).size;
      if (unionEl) unionEl.textContent = String(union);
      const activeParams = pass === 1 ? '3.4B' : (pass === 2 ? '4.4B' : '5.4B');
      if (activeEl) activeEl.textContent = activeParams;
      if (pass === 1) setReadout('pass 1 · 8 个专家', '第一个 pass 激活约 3.4B 参数。8/128 的稀疏路由让每个 token 只算一小部分专家。');
      else if (pass === 2) setReadout('pass 2 · 并集 15 个专家', '同一 token 再次经过核心层，路由到部分新专家；累计激活约 4.4B。权重复用，但计算路径变宽。');
      else setReadout('pass 3 · 并集 23 个专家', '第三个 pass 继续访问新专家；累计激活约 5.4B。动画只示意单层，全模型 24 层的并集才是 5.4B。');
    }

    buttons.forEach((b) => b.addEventListener('click', () => paint(Number(b.dataset.pass))));
    paint(1);
  })();
})();
