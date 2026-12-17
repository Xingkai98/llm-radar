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
    }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- tooltip ---------- */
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
  document.addEventListener('mouseout', () => hideTip());
  document.addEventListener('focusin', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) {
      const r = t.getBoundingClientRect();
      showTip(t, r.left + r.width / 2, r.top + r.height / 2);
    }
  });
  document.addEventListener('focusout', hideTip);

  /* ================= HYBRID LAYER EXPLORER ================= */
  (function hybridLab() {
    const host = $('#hybridLab');
    if (!host) return;
    const PATTERNS = {
      nano: 'M-M-M*EMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEM*EMEM-M-',
      flash: 'M-M-M*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEM-M-'
    };
    const META = {
      nano: { name: 'Nano', total: '95.2B', active: '6.7B', max: 72 },
      flash: { name: 'Flash', total: '422.1B', active: '24.1B', max: 92 }
    };
    const TYPE = {
      M: { cls: 'M', sym: 'M', label: 'GDP 线性注意力', desc: 'Gated DeltaProduct：每 token 一次衰减 + 3 次 Householder delta-rule 更新；Nano 24 头 / Flash 40 头，qk 128 / v 64。KV 只存固定大小状态（按序列），不随上下文长度增长。' },
      '*': { cls: 'A', sym: '*', label: '稀疏 MQA 全注意力', desc: '1 个 KV head、NoPE、head_dim 256，配 DSA lightning indexer 选 top-2048 key；Nano 4 indexer heads / Flash 8；FP8 indexer 与 FP8 KV cache。' },
      E: { cls: 'E', sym: 'E', label: 'shortcut latent MoE', desc: '512 路由专家 top-10 + 1 共享；latent 维 Nano 768 / Flash 1536，expert hidden 4096 / 7168；routed 分支与 mixer 并行读 pre-mixer 残差。' },
      '-': { cls: 'D', sym: '-', label: 'dense FFN', desc: '全宽 dense FFN（clamped squared-ReLU）；每个模型 4 层，单独占一个 layers.N 索引（Nano layers.1/3/69/71）。' }
    };
    const st = { model: 'nano', cursor: -1, playing: false, timer: null };
    const el = {
      pattern: $('#hybPattern'), model: $('#hybModel'), total: $('#hybTotal'),
      mixers: $('#hybMixers'), ffn: $('#hybFfn'), active: $('#hybActive'),
      cursor: $('#hybCursor'), readout: $('#hybReadout'), play: $('#hybPlay')
    };
    function parse(pattern) {
      const counts = { M: 0, '*': 0, E: 0, '-': 0 };
      for (const ch of pattern) counts[ch] = (counts[ch] || 0) + 1;
      const mixers = counts.M + counts['*'];
      const none = mixers - counts.E - counts['-'];
      const stored = mixers + counts['-'];
      return { counts, mixers, none, stored };
    }
    function renderPattern() {
      const pat = PATTERNS[st.model];
      if (!el.pattern) return;
      el.pattern.className = 'hyb-pattern' + (st.model === 'flash' ? ' flash' : '');
      el.pattern.innerHTML = pat.split('').map((ch, i) => {
        const t = TYPE[ch];
        const cls = 'hyb-cell ' + t.cls + (i === st.cursor ? ' active' : '') + (i < st.cursor ? ' done' : '');
        return '<button type="button" class="' + cls + '" data-i="' + i + '" aria-label="子层 ' + i + ' ' + t.label + '">' + t.sym + '</button>';
      }).join('');
    }
    function renderStats() {
      const pat = PATTERNS[st.model];
      const m = parse(pat);
      const meta = META[st.model];
      if (el.model) el.model.textContent = meta.name;
      if (el.total) el.total.textContent = pat.length + ' / ' + m.stored;
      if (el.mixers) el.mixers.textContent = m.mixers + '（' + m.counts.M + ' / ' + m.counts['*'] + '）';
      if (el.ffn) el.ffn.textContent = m.counts.E + ' / ' + m.counts['-'] + ' / ' + m.none;
      if (el.active) el.active.textContent = meta.active + ' / ' + meta.total;
      if (el.cursor) {
        if (st.cursor < 0) el.cursor.textContent = '—';
        else {
          const ch = pat[st.cursor];
          el.cursor.textContent = '#' + st.cursor + ' · ' + ch + ' · ' + TYPE[ch].label;
        }
      }
    }
    function setDefaultReadout() {
      if (!el.readout) return;
      if (st.model === 'nano') {
        el.readout.innerHTML = '<div class="t">Nano：40 个 mixer（32 GDP + 8 稀疏 MQA），28 MoE + 4 dense + 8 none</div><div class="b">每个 token 经过全部 40 个 mixer；只有 28 个 MoE 层各选 top-10 路由专家（512 选 10 + 1 共享）；8 个稀疏注意力层各有独立 DSA indexer，只 attend top-2048 个历史 key。72 个子层映射到 44 个 <code>layers.N</code> 索引（4 个 dense FFN 单独占索引）。</div>';
      } else {
        el.readout.innerHTML = '<div class="t">Flash：52 个 mixer（40 GDP + 12 稀疏 MQA），36 MoE + 4 dense + 12 none</div><div class="b">每个 token 经过 52 个 mixer；36 个 MoE 层各选 top-10 路由专家（512 选 10 + 1 共享），latent 维 1536、expert hidden 7168；12 个稀疏注意力层各带独立 DSA indexer。92 子层映射到 56 个 <code>layers.N</code> 索引。</div>';
      }
    }
    function showCell(i) {
      const pat = PATTERNS[st.model];
      if (i < 0 || i >= pat.length) return;
      st.cursor = i;
      const ch = pat[i];
      const t = TYPE[ch];
      renderPattern(); renderStats();
      if (el.readout) {
        el.readout.innerHTML = '<div class="t">子层 #' + i + ' · ' + t.sym + ' · ' + t.label + '</div><div class="b">' + t.desc + ' 当前模型 ' + META[st.model].name + '，共 ' + pat.length + ' 个子层。</div>';
      }
    }
    function step() {
      const pat = PATTERNS[st.model];
      let next = st.cursor + 1;
      if (next >= pat.length) next = 0;
      showCell(next);
    }
    function stopPlay() {
      st.playing = false;
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
      if (el.play) el.play.textContent = '播放';
    }
    function togglePlay() {
      if (st.playing) { stopPlay(); return; }
      st.playing = true;
      if (el.play) el.play.textContent = '暂停';
      st.timer = setInterval(step, 95);
    }
    function reset() {
      stopPlay();
      st.cursor = -1;
      renderPattern(); renderStats(); setDefaultReadout();
    }
    function setModel(m) {
      st.model = m;
      st.cursor = -1;
      stopPlay();
      const bn = $('#hybNano'), bf = $('#hybFlash');
      if (bn) bn.classList.toggle('active', m === 'nano');
      if (bf) bf.classList.toggle('active', m === 'flash');
      renderPattern(); renderStats(); setDefaultReadout();
    }
    if (el.pattern) {
      el.pattern.addEventListener('click', (e) => {
        const b = e.target.closest('.hyb-cell');
        if (!b) return;
        stopPlay();
        showCell(parseInt(b.getAttribute('data-i'), 10));
      });
    }
    const bn = $('#hybNano'), bf = $('#hybFlash');
    if (bn) bn.addEventListener('click', () => setModel('nano'));
    if (bf) bf.addEventListener('click', () => setModel('flash'));
    const bs = $('#hybStep'), bp = $('#hybPlay'), br = $('#hybReset');
    if (bs) bs.addEventListener('click', () => { stopPlay(); step(); });
    if (bp) bp.addEventListener('click', togglePlay);
    if (br) br.addEventListener('click', reset);
    setModel('nano');
  })();

  /* ================= ROUTER LAB ================= */
  (function routerLab() {
    const host = $('#routerLab');
    if (!host) return;
    const grid = $('#routerGrid');
    const readout = $('#routerReadout');
    const countEl = $('#routerCount');
    const playBtn = $('#routerPlay');
    let seed = 0;
    let playing = false;
    let timer = null;
    function rng(s) {
      let x = (s * 2654435761) >>> 0;
      return function () {
        x ^= x << 13; x >>>= 0;
        x ^= x >> 17;
        x ^= x << 5; x >>>= 0;
        return x / 4294967296;
      };
    }
    function render() {
      if (!grid) return;
      const rand = rng(seed + 7);
      const picked = new Set();
      while (picked.size < 10) picked.add(Math.floor(rand() * 512));
      const parts = [];
      for (let i = 0; i < 512; i++) {
        parts.push('<span class="router-dot' + (picked.has(i) ? ' on' : '') + '" data-e="' + i + '"></span>');
      }
      parts.push('<span class="router-dot shared" title="shared expert"></span>');
      grid.innerHTML = parts.join('');
      if (countEl) countEl.textContent = '10 / 512 + 1 shared' + (seed > 0 ? '（token #' + seed + '）' : '');
      if (readout && seed > 0) {
        const ids = Array.from(picked).sort((a, b) => a - b).slice(0, 10);
        readout.innerHTML = '<div class="t">Token #' + seed + '：选中的 10 个路由专家</div><div class="b">路由 logits → sigmoid → 加负载均衡 bias（Nano 在 score 空间、Flash 在 logit 空间）→ 取 top-10 → 权重归一化 × 3.16。本轮示意选中 E' + ids.slice(0, 6).join('、E') + ' 等；另加 1 个共享专家。真实选中集合由 token 隐状态决定，这里只是可视化示意。</div>';
      }
    }
    function reset() {
      seed = 0; playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (playBtn) playBtn.textContent = '播放';
      render();
      if (readout) readout.innerHTML = '<div class="t">Shortcut：routed 分支与 mixer 并行读取残差</div><div class="b">MoE 的 routed 分支读的是 <strong>mixer 之前的残差流</strong>（shortcut），router 也读 norm 后的 shortcut；因此专家 dispatch 可以与 attention/GDP 计算并行（vLLM fork 用 routed_moe_overlap 把两者 fork 成 side stream），shared expert 则在 mixer 写回后读 post-mixer 流。</div>';
    }
    const bt = $('#routerToken');
    const br = $('#routerReset');
    if (bt) bt.addEventListener('click', () => { seed += 1; render(); });
    if (br) br.addEventListener('click', reset);
    if (playBtn) playBtn.addEventListener('click', () => {
      if (playing) {
        playing = false;
        if (timer) { clearInterval(timer); timer = null; }
        playBtn.textContent = '播放';
      } else {
        playing = true;
        playBtn.textContent = '暂停';
        timer = setInterval(() => { seed += 1; render(); }, 260);
      }
    });
    if (grid) grid.addEventListener('click', (e) => {
      const dot = e.target.closest('.router-dot');
      if (!dot) return;
      if (readout) {
        const id = dot.getAttribute('data-e');
        readout.innerHTML = dot.classList.contains('shared')
          ? '<div class="t">共享专家（shared expert）</div><div class="b">每个 MoE 层 1 个全宽专家，不参与路由竞争，每 token 必走；与 routed 输出相加后写回 wide residual。Nano 全宽 3072→4096→3072，Flash 5632→7168→5632。</div>'
          : '<div class="t">路由专家 E' + id + '</div><div class="b">' + (dot.classList.contains('on') ? '本轮被 top-10 选中；在 latent 维（768/1536）内做 clamped squared-ReLU MLP，再 up-proj 回模型宽度。' : '本轮未被选中；未被激活的专家不消耗该 token 的 FLOPs（权重仍需常驻显存）。') + '</div>';
      }
    });
    reset();
  })();

  /* ================= GDP LAB ================= */
  (function gdpLab() {
    const host = $('#gdpLab');
    if (!host) return;
    const STAGES = [
      { label: '① 衰减', title: '① 衰减：先忘掉一点旧状态', body: '每头每 token 一个 log-decay（<code>w_decay</code> + <code>A_log</code> + <code>dt_bias</code>，softplus）；Flash 有 lower_bound −20，Nano 无下限。GDP 每 token 只在这一步乘 decay，后续 3 个 Householder step 的衰减为 0（对应 −∞ logit 经 softplus）。' },
      { label: '② Householder 1', title: '② Householder 1：第一组 k₁ / v₁ / β₁', body: 'delta rule 做一次 rank-1 更新：state ← state + β₁ (v₁ − state·k₁) k₁ᵀ。k 经 4-tap 短卷积与 L2 norm；β 由 w_beta 投影 + sigmoid 得到；v 也走 4-tap 短卷积。' },
      { label: '③ Householder 2', title: '③ Householder 2：同一 token 的第二组更新', body: '第二组 k₂/v₂/β₂ 再做一次 rank-1 更新。Householder product 的 3 次连续更新等价于更丰富的局部基变换，提高状态对序列的关联记忆容量；计算上仍保持线性复杂度。' },
      { label: '④ Householder 3', title: '④ Householder 3：第三组更新', body: '第三组 k₃/v₃/β₃ 写入。实现上 vLLM 把每个 token 展开成 3 个连续 gated delta rule step（cuDNN/FlashInfer 原生 GDP kernel 或 FLA 回退）；只有最后一步用 q 读出。' },
      { label: '⑤ 读出', title: '⑤ 读出：q 乘状态，再乘 Mamba2 风格输出门', body: 'out = q · state，再经 <code>o_norm</code> 与 <code>wo_gate</code> 的 grouped RMSNorm 输出门（tanh/sigmoid 风格；vLLM 称 mamba2 output gate）后投回模型宽度。state 形状 [v_dim=64, qk_dim=128] × 24/40 头，按序列常驻，不随上下文增长。' }
    ];
    const st = { stage: 0, playing: false, timer: null };
    const matrix = $('#gdpMatrix');
    const stepLabel = $('#gdpStageLabel');
    const readout = $('#gdpReadout');
    const playBtn = $('#gdpPlay');
    if (matrix) {
      matrix.innerHTML = Array.from({ length: 18 }, (_, i) => '<span class="gdp-cell" data-c="' + i + '"></span>').join('');
    }
    function renderMatrix() {
      if (!matrix) return;
      $$('.gdp-cell', matrix).forEach((c, i) => {
        c.className = 'gdp-cell';
        if (st.stage === 0 && (i % 6 === 0 || i % 6 === 1)) c.classList.add('decay');
        if (st.stage >= 1 && st.stage <= 3 && (i % 6 === st.stage + 1 || i % 6 === st.stage + 2)) c.classList.add('write');
        if (st.stage === 4) c.classList.add('read');
      });
    }
    function render() {
      $$('.gdp-step', $('#gdpSteps')).forEach((d) => {
        const n = parseInt(d.getAttribute('data-step'), 10);
        d.classList.toggle('active', n === st.stage);
        d.classList.toggle('done', n < st.stage);
      });
      if (stepLabel) stepLabel.textContent = STAGES[st.stage].label;
      if (readout) readout.innerHTML = '<div class="t">' + STAGES[st.stage].title + '</div><div class="b">' + STAGES[st.stage].body + '</div>';
      renderMatrix();
    }
    function stop() {
      st.playing = false;
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
      if (playBtn) playBtn.textContent = '播放';
    }
    function step() {
      if (st.stage < STAGES.length - 1) { st.stage += 1; render(); }
    }
    function reset() { stop(); st.stage = 0; render(); }
    const bs = $('#gdpStep'), br = $('#gdpReset');
    if (bs) bs.addEventListener('click', () => { stop(); step(); });
    if (br) br.addEventListener('click', reset);
    if (playBtn) playBtn.addEventListener('click', () => {
      if (st.playing) { stop(); return; }
      if (st.stage >= STAGES.length - 1) st.stage = 0;
      st.playing = true;
      playBtn.textContent = '暂停';
      render();
      st.timer = setInterval(() => {
        if (st.stage >= STAGES.length - 1) { stop(); return; }
        st.stage += 1; render();
      }, 700);
    });
    reset();
  })();

  /* ================= WIDE RESIDUAL LAB ================= */
  (function wideLab() {
    const host = $('#wideLab');
    if (!host) return;
    const STAGES = [
      { label: '① READ', title: '① READ：从 3 条残差流混合出 mixer 输入', body: 'read = Σ_s σ(read_logit_s) · stream_s，再做 RMSNorm 后送入 mixer（GDP 或稀疏 MQA）。read_logit 是每子层 3 个静态 float32 标量，不是 token 级路由。', fills: [34, 58, 44], flags: ['retain 0.96', 'retain 0.93', 'retain 0.98'] },
      { label: '② SHORTCUT', title: '② SHORTCUT：routed MoE 与 mixer 并行', body: 'routed 分支读 pre-mixer 残差（shortcut_norm），router 也基于它算 logits；于是专家 dispatch/down_proj 可与 GDP/attention 并行，缩短关键路径。shared expert 读 post-mixer 流，最后两路相加写回。', fills: [34, 58, 44], flags: ['并行读取', '并行读取', '并行读取'] },
      { label: '③ WRITE', title: '③ WRITE：每条流按 retention 衰减再加 write × update', body: 'write_s = 2·σ(write_logit_s) ∈ (0,2)；retention_s = 1 − 0.1·σ(−retention_logit_s) ∈ (0.9,1)。stream_s ← retention_s · stream_s + write_s · update。输出前还有 wide_residual_readout.read_logit 再做一次 3 流混合。', fills: [41, 53, 36], flags: ['retain 0.96', 'retain 0.93', 'retain 0.98'] }
    ];
    const st = { stage: 0, playing: false, timer: null };
    const readout = $('#wideReadout');
    const label = $('#wideStageLabel');
    const playBtn = $('#widePlay');
    function render() {
      const s = STAGES[st.stage];
      $$('.wide-node', $('#wideFlow')).forEach((n) => {
        n.classList.toggle('active', parseInt(n.getAttribute('data-step'), 10) === st.stage);
      });
      for (let i = 0; i < 3; i++) {
        const f = $('#wideFill' + (i + 1));
        const fl = $('#wideFlag' + (i + 1));
        if (f) f.style.width = s.fills[i] + '%';
        if (fl) { fl.textContent = s.flags[i]; fl.classList.toggle('on', st.stage === 1); }
      }
      if (label) label.textContent = s.label;
      if (readout) readout.innerHTML = '<div class="t">' + s.title + '</div><div class="b">' + s.body + '</div>';
    }
    function stop() {
      st.playing = false;
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
      if (playBtn) playBtn.textContent = '播放';
    }
    function reset() { stop(); st.stage = 0; render(); }
    const bs = $('#wideStep'), br = $('#wideReset');
    if (bs) bs.addEventListener('click', () => { stop(); st.stage = (st.stage + 1) % STAGES.length; render(); });
    if (br) br.addEventListener('click', reset);
    if (playBtn) playBtn.addEventListener('click', () => {
      if (st.playing) { stop(); return; }
      st.playing = true;
      playBtn.textContent = '暂停';
      st.timer = setInterval(() => { st.stage = (st.stage + 1) % STAGES.length; render(); }, 850);
    });
    reset();
  })();

  /* ================= MTP LAB ================= */
  (function mtpLab() {
    const host = $('#mtpLab');
    if (!host) return;
    const rate = $('#mtpRate');
    const acceptEl = $('#mtpAccept');
    const idealVal = $('#mtpIdealVal');
    const barIdeal = $('#mtpBarIdeal');
    const readout = $('#mtpReadout');
    function update() {
      const p = Math.max(0, Math.min(100, parseInt(rate.value, 10) || 0)) / 100;
      const ideal = 1 + p + p * p + p * p * p;
      if (acceptEl) acceptEl.textContent = Math.round(p * 100) + '%';
      if (idealVal) idealVal.textContent = ideal.toFixed(2) + '×';
      if (barIdeal) barIdeal.style.width = Math.min(100, (ideal / 4) * 100).toFixed(1) + '%';
      if (readout) {
        readout.innerHTML = '<div class="t">p=' + Math.round(p * 100) + '%：理想每次 target 前向产出约 ' + ideal.toFixed(2) + ' 个 token</div><div class="b">实测端到端加速要低得多：ds4 社区实现 H100 80GB 上 Nano Q8_0+MXFP4 从 109.81→138.74 tok/s（1.26×，accept 65.2%），GB300 123.84→147.87（1.19×，60.0%），DGX Spark GB10 33.96→41.19（1.21×，64.9%）；Flash 在 GB300 为 61.68→68.53（1.11×，59.4%）。C 代码 accept 92.3% 时 DGX Spark 达 47.83 tok/s。草稿头计算、验证与内存带宽开销吃掉了大部分理想收益。</div>';
      }
      ['mtp64', 'mtp0', 'mtp90'].forEach((id) => {
        const b = $('#' + id);
        if (b) b.classList.remove('active');
      });
      if (Math.round(p * 100) === 64 && $('#mtp64')) $('#mtp64').classList.add('active');
      if (Math.round(p * 100) === 0 && $('#mtp0')) $('#mtp0').classList.add('active');
      if (Math.round(p * 100) === 90 && $('#mtp90')) $('#mtp90').classList.add('active');
    }
    function preset(v) {
      if (!rate) return;
      rate.value = String(v);
      update();
    }
    if (rate) rate.addEventListener('input', update);
    const b64 = $('#mtp64'), b0 = $('#mtp0'), b90 = $('#mtp90');
    if (b64) b64.addEventListener('click', () => preset(64));
    if (b0) b0.addEventListener('click', () => preset(0));
    if (b90) b90.addEventListener('click', () => preset(90));
    update();
  })();

  /* ================= DUPLEX TIMELINE LAB ================= */
  (function duplexLab() {
    const host = $('#duplexLab');
    if (!host) return;
    const userLane = $('#dupUserLane');
    const videoLane = $('#dupVideoLane');
    const modelLane = $('#dupModelLane');
    const playhead = $('#dupPlayhead');
    const stage = $('#duplexStage');
    const events = $$('.duplex-ev', $('#dupEvents'));
    const modeEl = $('#dupMode'), statusEl = $('#dupStatus'), timeEl = $('#dupTime');
    const readout = $('#dupReadout'), playBtn = $('#dupPlay');
    const DUR = 12;
    const st = { mode: 'turn', t: 0, playing: false, timer: null };
    const USER_SEGS = [
      { s: 0.0, e: 1.15, txt: '帮我看看买推车注意什么', cls: 'seg-user' },
      { s: 1.9, e: 2.25, txt: 'mm-hmm', cls: 'seg-cue' },
      { s: 2.6, e: 4.4, txt: '主要看轮子、车架…', cls: 'seg-user' },
      { s: 6.0, e: 7.5, txt: '侧聊：先别煮意面', cls: 'seg-user' },
      { s: 7.6, e: 9.4, txt: '车架够不够结实', cls: 'seg-user' },
      { s: 10.0, e: 11.2, txt: '等等，我画了什么？', cls: 'seg-user' }
    ];
    const VIDEO_SEGS = [
      { s: 0.0, e: 5.4, txt: '1 FPS · 厨房/推车画面', cls: 'seg-video' },
      { s: 5.4, e: 7.6, txt: '1 FPS · 画面稳定', cls: 'seg-video' },
      { s: 7.6, e: 9.4, txt: '画面变化：倒燕麦', cls: 'seg-cue' },
      { s: 9.4, e: 12.0, txt: '1 FPS · 白板/图形', cls: 'seg-video' }
    ];
    const MODEL_SEGS = {
      turn: [
        { s: 1.3, e: 2.0, txt: '建议看轮子…（被背衬硬切）', cls: 'seg-model' },
        { s: 4.7, e: 5.6, txt: '误把停顿当说完，抢答', cls: 'seg-cut' },
        { s: 8.2, e: 9.2, txt: '忽略画面变化，继续原答案', cls: 'seg-model' },
        { s: 10.05, e: 10.25, txt: '硬切', cls: 'seg-cut' },
        { s: 10.4, e: 11.4, txt: '回答图形…（未主动更新）', cls: 'seg-model' }
      ],
      full: [
        { s: 1.3, e: 4.3, txt: '建议看轮子…（穿过背衬继续）', cls: 'seg-model' },
        { s: 6.2, e: 7.5, txt: '忽略侧聊，继续：车架…', cls: 'seg-model' },
        { s: 8.0, e: 9.3, txt: '主动提醒：锅里加了燕麦', cls: 'seg-model' },
        { s: 10.0, e: 11.1, txt: '渐收声 1.1s（不硬切）', cls: 'seg-cut' },
        { s: 11.15, e: 11.9, txt: '回答：圆锥体', cls: 'seg-model' }
      ]
    };
    const MODE_TEXT = {
      turn: {
        label: '模式：轮次式',
        desc: '<div class="t">轮次式：等停顿再开口，用户一出声就切掉输出</div><div class="b">在轮次式下，背衬和侧聊都会被 VAD 当成“用户抢话”而中断；句中停顿被误判为说完（等待太长又让响应变慢）。优势是打断响应极快（Live 1 0.24s），但不会主动视觉提醒（GPT-Realtime/Qwen 接口甚至没有 proactive trigger）。</div>'
      },
      full: {
        label: '模式：全双工',
        desc: '<div class="t">全双工：边听边说，背衬/侧聊不打断，视觉变化可主动提醒</div><div class="b">Duplex 1 持续听与看：背衬（97.0 vs 53.6）与侧聊/背景语音（82.8/89.2 vs 41.4/37.2）不再误打断；但真正被打断时收声较慢（中位 1.11s vs 0.24s），句中停顿更易抢话（62.0 vs 67.8 Live 1 / 91.7 GPT-Realtime），主动视觉仍只有 29.3。</div>'
      }
    };
    function segHTML(segs) {
      return segs.map((g) => {
        const left = (g.s / DUR) * 100;
        const width = ((g.e - g.s) / DUR) * 100;
        return '<div class="duplex-seg ' + g.cls + '" style="left:' + left.toFixed(2) + '%;width:' + width.toFixed(2) + '%">' + g.txt + '</div>';
      }).join('');
    }
    function layout() {
      if (userLane) userLane.innerHTML = segHTML(USER_SEGS);
      if (videoLane) videoLane.innerHTML = segHTML(VIDEO_SEGS);
      if (modelLane) modelLane.innerHTML = segHTML(MODEL_SEGS[st.mode]);
      if (modeEl) modeEl.textContent = MODE_TEXT[st.mode].label;
      if (readout) readout.innerHTML = MODE_TEXT[st.mode].desc;
    }
    function positionPlayhead() {
      if (!playhead || !userLane || !stage) return;
      const sr = stage.getBoundingClientRect();
      const lr = userLane.getBoundingClientRect();
      const x = lr.left - sr.left + (st.t / DUR) * lr.width;
      playhead.style.left = x.toFixed(1) + 'px';
    }
    function updateTimeUI() {
      if (timeEl) timeEl.textContent = 't = ' + st.t.toFixed(1) + 's';
      events.forEach((ev) => {
        const te = parseFloat(ev.getAttribute('data-t')) || 0;
        ev.classList.toggle('hit', st.t >= te - 0.25 && st.t <= te + 0.75);
      });
      positionPlayhead();
    }
    function stop() {
      st.playing = false;
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
      if (playBtn) playBtn.textContent = '播放';
    }
    function reset() {
      stop();
      st.t = 0;
      if (statusEl) statusEl.textContent = '待机';
      updateTimeUI();
      layout();
    }
    function setMode(m) {
      st.mode = m;
      stop();
      st.t = 0;
      if (statusEl) statusEl.textContent = '待机';
      const bt = $('#dupTurn'), bf = $('#dupFull');
      if (bt) bt.classList.toggle('active', m === 'turn');
      if (bf) bf.classList.toggle('active', m === 'full');
      layout(); updateTimeUI();
    }
    function tick() {
      st.t += 0.12;
      if (st.t >= DUR) {
        st.t = DUR;
        updateTimeUI();
        stop();
        if (statusEl) statusEl.textContent = '完成';
        if (playBtn) playBtn.textContent = '重播';
        return;
      }
      updateTimeUI();
    }
    if (playBtn) playBtn.addEventListener('click', () => {
      if (st.playing) {
        stop();
        if (statusEl) statusEl.textContent = '已暂停';
        return;
      }
      if (st.t >= DUR) { st.t = 0; layout(); }
      st.playing = true;
      playBtn.textContent = '暂停';
      if (statusEl) statusEl.textContent = '播放中';
      st.timer = setInterval(tick, 60);
    });
    const bt = $('#dupTurn'), bf = $('#dupFull'), br = $('#dupReset');
    if (bt) bt.addEventListener('click', () => setMode('turn'));
    if (bf) bf.addEventListener('click', () => setMode('full'));
    if (br) br.addEventListener('click', reset);
    window.addEventListener('resize', positionPlayhead);
    setMode('turn');
    reset();
  })();

  /* ================= LIVE BENCH LAB ================= */
  (function liveBenchLab() {
    const host = $('#liveBenchLab');
    if (!host) return;
    const bars = $('#lbmBars');
    const readout = $('#lbmReadout');
    const MODELS = ['Gemini Live Duplex 1', 'Gemini Live 1 (PV)', 'Qwen3.8-Omni', 'GPT-Realtime-2.1'];
    const DATA = {
      index: {
        btn: 'lbmIndex', vals: [72.8, 66.6, 47.6, 47.1], max: 100,
        t: 'LiveAV Index：Duplex 1 72.8，Live 1 (PV) 66.6，Qwen3.8-Omni 47.6，GPT-Realtime-2.1 47.1',
        b: 'Duplex 在 Natural（75.2 vs 60.2）与 Fast（93.2 vs 88.7）领先；Smart 与 Live 1 统计打平（62.3 vs 63.7，p=0.40）。第三方模型在 Smart/Natural 落后，主因是当前 API 没有主动视频触发接口。'
      },
      natural: {
        btn: 'lbmNatural', vals: [75.2, 60.2, 44.9, 48.7], max: 100,
        t: 'Natural（对话流）：Duplex 1 75.2 显著领先，Live 1 60.2，GPT-Realtime 48.7，Qwen 44.9',
        b: 'Natural 等权平均 5 项：让用户说完、打断让步、背衬不打断、忽略非指向语音、安静等待。Duplex 领先来自背衬与侧聊；Live 1 领先来自背衬不如 Duplex 但打断响应极快。'
      },
      smart: {
        btn: 'lbmSmart', vals: [62.3, 63.7, 45.4, 51.0], max: 100,
        t: 'Smart（视觉理解 + 主动）：Live 1 63.7 ≈ Duplex 62.3（p=0.40），GPT-Realtime 51.0，Qwen 45.4',
        b: 'Smart 由视觉回答、不可见时弃答、主动提醒三项等权。若去掉主动项，反应式 Smart：Live 1 84.3、Duplex 78.8、GPT-Realtime 76.1、Qwen 68.0；主动项（0.4–29.3）是所有模型共同瓶颈。'
      },
      fast: {
        btn: 'lbmFast', vals: [93.2, 88.7, 58.4, 37.6], max: 100,
        t: 'Fast（响应）：Duplex 93.2（TTFA 0.6s），Live 1 88.7（0.8s），Qwen 58.4（1.6s），GPT-Realtime 37.6（2.2s）',
        b: 'Fast 只看 responsiveness 一项；TTFA p50 来自论文 Table 4（括号为 p90：Duplex 1.0s、Live 1 1.2s、Qwen 2.4s、GPT-Realtime 4.1s）。'
      },
      back: {
        btn: 'lbmBack', vals: [97.0, 53.6, 19.3, 35.7], max: 100,
        t: '背衬不被误打断：Duplex 97.0，Live 1 53.6，GPT-Realtime 35.7，Qwen 19.3',
        b: '351 个背衬时刻（“mm-hmm/right”）：模型正在说话时用户轻应答。Duplex 继续说完；轮次式把背衬当抢话而中断。'
      },
      pause: {
        btn: 'lbmPause', vals: [62.0, 67.8, 77.7, 91.7], max: 100,
        t: '让用户说完（句中停顿）：GPT-Realtime 91.7 最好，Qwen 77.7，Live 1 67.8，Duplex 62.0 最差',
        b: '121 个 0.7–3.7s 句中停顿。轮次式用更长 endpointing 换取耐心，但响应变慢（GPT-Realtime 2.2s TTFA）；Duplex 的“快速接话”倾向让它更易在停顿处抢话。'
      },
      barge: {
        btn: 'lbmBarge', vals: [64.0, 99.7, 89.3, 93.4], max: 100,
        t: '打断让步：Live 1 99.7（0.24s）> GPT-Realtime 93.4（0.36s）> Qwen 89.3（0.75s）> Duplex 64.0（1.11s）',
        b: '273 个用户打断（247 个带视觉问题）。轮次式 server 直接 flush 缓冲区立即停；Duplex 像人一样渐收声，中位 1.11s，因此“被打断时反应慢”，但在背衬/侧聊上不误判。'
      },
      proact: {
        btn: 'lbmProact', vals: [29.3, 22.7, 0.4, 0.7], max: 100,
        t: '主动视觉：Duplex 29.3，Live 1 (PV) 22.7，GPT-Realtime 0.7，Qwen 0.4（全行业瓶颈）',
        b: '安静画面 call-out 两者都能到 66.7，但模型说话时掉到 20.8–22.9、用户说话时 0.8/8.8；visual steering（边说边更新）只有 11.9（Duplex）/1.7（Live 1）。Qwen/GPT 的 API 没有主动触发接口，先天吃亏。'
      }
    };
    function render(key) {
      const d = DATA[key] || DATA.index;
      if (bars) {
        bars.innerHTML = MODELS.map((name, i) => {
          const v = d.vals[i];
          const lead = v === Math.max.apply(null, d.vals);
          const cls = ['dec-bar-row', lead ? 'lead' : '', i === 2 ? 'violet' : '', i === 3 ? 'warn' : ''].join(' ');
          return '<div class="' + cls + '"><div class="dec-bar-label">' + name + '</div><div class="dec-bar-track"><i style="width:' + Math.min(100, (v / d.max) * 100).toFixed(1) + '%"></i></div><div class="dec-bar-val">' + v.toFixed(1) + '</div></div>';
        }).join('');
      }
      if (readout) readout.innerHTML = '<div class="t">' + d.t + '</div><div class="b">' + d.b + '</div>';
      Object.keys(DATA).forEach((k) => {
        const b = $('#' + DATA[k].btn);
        if (b) b.classList.toggle('active', k === key);
      });
    }
    Object.keys(DATA).forEach((k) => {
      const b = $('#' + DATA[k].btn);
      if (b) b.addEventListener('click', () => render(k));
    });
    render('index');
  })();

  /* ================= AA LAB ================= */
  (function aaLab() {
    const host = $('#aaLab');
    if (!host) return;
    const bars = $('#aaBars');
    const readout = $('#aaReadout');
    const MODELS = ['Gemini Live Duplex 1', 'Phonic 1.1', 'Gemini Live 1'];
    const DATA = {
      index: {
        btn: 'aaIndex', vals: [90.9, 90.2, 89.6], max: 100, invert: false, unit: '',
        t: 'Speech-to-Speech Index：Duplex 1 90.9 #1，Phonic 1.1 90.2 #2，Live 1 89.6 #3',
        b: 'AA 指数是语音推理、客服任务处理、用户偏好、任务成功率四项等权。Duplex 1 (Medium) 略胜 Phonic 1.1 (High) 0.7 分；Live 1 (High) 第三，但任务成功率 95.8% 为当日前三最高。'
      },
      task: {
        btn: 'aaTask', vals: [94.7, null, 95.8], max: 100, invert: false, unit: '%',
        t: '任务成功率：Live 1 95.8%（最高），Duplex 1 94.7%；Phonic 该分项未在转述中列出',
        b: 'AA 任务成功率检查是否真的完成任务而非“解释得像完成”。Live 1 在这一项领先 Duplex；τ-Voice 2.0 上 Phonic 87.1% / Live 1 86.9% / Duplex 84.7%。'
      },
      tau: {
        btn: 'aaTau', vals: [84.7, 87.1, 86.9], max: 100, invert: false, unit: '%',
        t: 'τ-Voice 2.0：Phonic 1.1 87.1%，Live 1 86.9%，Duplex 1 84.7%',
        b: '模拟航空/零售/电信客服电话，并核对后台数据库是否真的改对。与 Google 自报 Sierra Tau-Bench 3.0 Voice 88.0% 属不同版本/口径。'
      },
      lat: {
        btn: 'aaLat', vals: [0.58, null, 0.55], max: 0.7, invert: true, unit: 's',
        t: '首音频延迟：Live 1 0.55s，Duplex 1 0.58s；Gemini 4 Live 仍更快（0.41s）；Phonic 未列',
        b: 'AA 测得的 time to first audio。条形按“越低越好”反向绘制（越低越长）。Google 博客口径是二者均“<0.6s”。'
      },
      cost: {
        btn: 'aaCost', vals: [8.12, null, 3.59], max: 10, invert: true, unit: '$/h',
        t: '实测成本：Duplex 1 $8.12/h，Live 1 $3.59/h（40 题 Big Bench Audio 输入音频折算）',
        b: 'Duplex 约为 Live 1 的 2.3×；Duplex 按连接秒计费且静音计费，Live 1 按 token，所以实际差距取决于语速、静音与思考 token。条形越低越好（反向绘制）。'
      }
    };
    function fmt(v, unit) {
      if (v === null || v === undefined) return '—';
      if (unit === '$/h') return '$' + v.toFixed(2);
      if (unit === 's') return v.toFixed(2) + ' s';
      if (unit === '%') return v.toFixed(1) + '%';
      return v.toFixed(1);
    }
    function render(key) {
      const d = DATA[key] || DATA.index;
      if (bars) {
        bars.innerHTML = MODELS.map((name, i) => {
          const v = d.vals[i];
          let pct = 0;
          if (v !== null) pct = d.invert ? Math.max(4, (1 - v / d.max) * 100) : Math.min(100, (v / d.max) * 100);
          const cls = ['dec-bar-row', i === 0 ? 'warn' : (i === 2 ? 'lead' : ''), i === 1 ? 'violet' : ''].join(' ');
          return '<div class="' + cls + '"><div class="dec-bar-label">' + name + '</div><div class="dec-bar-track"><i style="width:' + pct.toFixed(1) + '%"></i></div><div class="dec-bar-val">' + fmt(v, d.unit) + '</div></div>';
        }).join('');
      }
      if (readout) readout.innerHTML = '<div class="t">' + d.t + '</div><div class="b">' + d.b + '</div>';
      Object.keys(DATA).forEach((k) => {
        const b = $('#' + DATA[k].btn);
        if (b) b.classList.toggle('active', k === key);
      });
    }
    Object.keys(DATA).forEach((k) => {
      const b = $('#' + DATA[k].btn);
      if (b) b.addEventListener('click', () => render(k));
    });
    render('index');
  })();

  /* ================= COST CALCULATOR ================= */
  (function costLab() {
    const host = $('#costLab');
    if (!host) return;
    const minEl = $('#costMin'), talkEl = $('#costTalk');
    const minVal = $('#costMinVal'), talkVal = $('#costTalkVal'), modelMin = $('#costModelMin');
    const liveEl = $('#costLive'), dupEl = $('#costDup');
    const liveSub = $('#costLiveSub'), dupSub = $('#costDupSub');
    const barLive = $('#costBarLive'), barDup = $('#costBarDup');
    const liveVal = $('#costLiveVal'), dupVal = $('#costDupVal');
    const readout = $('#costReadout'), videoBtn = $('#costVideo');
    const st = { minutes: 6, talkPct: 50, video: false };
    function money(v) { return '$' + v.toFixed(3); }
    function render() {
      const T = st.minutes;
      const M = T * st.talkPct / 100;
      const listen = T - M;
      const live = listen * 0.005 + M * 0.018 + (st.video ? T * 0.015 : 0);
      const dup = T * 0.09 + (st.video ? T * 0.015 : 0);
      const ratio = live > 0 ? dup / live : 0;
      const max = Math.max(live, dup, 0.001);
      if (minEl) minEl.value = String(T);
      if (talkEl) talkEl.value = String(st.talkPct);
      if (minVal) minVal.textContent = T + ' 分钟';
      if (talkVal) talkVal.textContent = st.talkPct + '%';
      if (modelMin) modelMin.textContent = M.toFixed(1).replace(/\.0$/, '') + ' 分钟';
      if (liveEl) liveEl.textContent = money(live);
      if (dupEl) dupEl.textContent = money(dup);
      if (liveVal) liveVal.textContent = money(live);
      if (dupVal) dupVal.textContent = money(dup);
      if (liveSub) liveSub.textContent = T + ' 分钟 · ' + listen.toFixed(1).replace(/\.0$/, '') + ' 听 / ' + M.toFixed(1).replace(/\.0$/, '') + ' 说 · ' + (st.video ? '含视频' : '无视频');
      if (dupSub) dupSub.textContent = T + ' 分钟连接 · ' + (st.video ? '音频+视频' : '无视频') + ' · 不含思考';
      if (barLive) barLive.style.width = ((live / max) * 100).toFixed(1) + '%';
      if (barDup) barDup.style.width = ((dup / max) * 100).toFixed(1) + '%';
      if (videoBtn) videoBtn.classList.toggle('active', st.video);
      if (readout) {
        readout.innerHTML = '<div class="t">Duplex 1 约为 Live 1 的 ' + ratio.toFixed(1) + '×</div><div class="b">同一 ' + T + ' 分钟' + (st.video ? '音视频' : '纯音频') + '通话，Live 1 ' + money(live) + '、Duplex 1 ' + money(dup) + '。AA 用 40 题 Big Bench Audio 实测的每小时输入音频成本为 Live 1 $3.59、Duplex 1 $8.12（2.3×），差距小于按“全时段连接”算的极端值，因为 Live 1 的成本随输出/思考 token 增长，Duplex 的思考 token 另计。</div>';
      }
    }
    if (minEl) minEl.addEventListener('input', () => { st.minutes = parseInt(minEl.value, 10) || 1; render(); });
    if (talkEl) talkEl.addEventListener('input', () => { st.talkPct = parseInt(talkEl.value, 10) || 0; render(); });
    if (videoBtn) videoBtn.addEventListener('click', () => { st.video = !st.video; render(); });
    const presets = {
      costP6: { minutes: 6, talkPct: 50, video: false },
      costP10: { minutes: 10, talkPct: 40, video: false },
      costP60: { minutes: 60, talkPct: 50, video: false }
    };
    Object.keys(presets).forEach((id) => {
      const b = $('#' + id);
      if (b) b.addEventListener('click', () => { Object.assign(st, presets[id]); render(); });
    });
    render();
  })();

  /* ================= MISTRAL BENCH LAB ================= */
  (function mistBenchLab() {
    const host = $('#mistBenchLab');
    if (!host) return;
    const bars = $('#mbBars');
    const readout = $('#mbReadout');
    const DATA = {
      intel: {
        btn: 'mbIntel', max: 50,
        rows: [['DeepSeek V4.1 Flash 1214', 40.6, ''], ['Mistral 5 Flash', 40.4, 'lead'], ['Amazon Ergo', 38.0, ''], ['Mistral 5 Nano', 35.7, 'lead'], ['GLM-5.3', 31.3, ''], ['Inkling 2 Small', 30.7, ''], ['Qwen3.8-Flash-Next', 28.2, ''], ['Mistral Large 4（AA 独立测）', 26.0, 'warn'], ['Qwen4 35B A3B', 24.7, '']],
        t: 'Intelligence Index v5.0.2：Flash 40.4，Nano 35.7，DeepSeek 1214 40.6',
        b: 'Flash 与 DeepSeek 1214 只差 0.2 分，但总参约 1/2、激活 24.1B vs 16B（decode）；Nano 以 6.7B 激活超过 Inkling 2 Small（17B）、Qwen3.8-Flash-Next（6B）与 Qwen4 35B-A3B（3B）。但这是 Mistral 自己跑/填的对比表，AA 公开页尚未出现这两行；Large 4 的 26 是表中唯一 AA 独立测量值。'
      },
      coding: {
        btn: 'mbCoding', max: 60,
        rows: [['DeepSeek V4.1 Flash 1214', 49.0, ''], ['Mistral 5 Flash', 43.1, 'lead'], ['GLM-5.3', 40.1, ''], ['GLM-5.3-Flash', 36.8, ''], ['Mistral 5 Nano', 31.1, 'lead']],
        t: 'Coding Agent Index v2.1：Flash 43.1，DeepSeek 49.0，GLM-5.3 40.1，Nano 31.1',
        b: '每个模型在各自 harness 里跑：Flash/Nano 用 Mistral Vibe、DeepSeek 用 DeepSeek Harness、GLM-5.3 用 OpenCode、GLM-5.3-Flash 用 Mistral Vibe。Terminal-Bench 4.1 上 Flash 44.4 vs DeepSeek 53.0，是 Mistral 明显落后的轴；harness 同时换模型与脚手架，不能当纯模型排名。'
      },
      cyber: {
        btn: 'mbCyber', max: 80,
        rows: [['Mistral 5 Flash', 65.0, 'lead'], ['Mistral 5 Nano', 64.4, 'lead'], ['DeepSeek V4.1 Flash 1017', 56.8, ''], ['GLM-5.3-Flash', 49.9, ''], ['GLM-5.3', 36.4, '']],
        t: 'Cyber Index v1（初步，防御性）：Flash 65.0，Nano 64.4，DeepSeek 1017 56.8，GLM-5.3 36.4',
        b: '三项等权：CWE-Bench-AA（找并修漏洞）、DeepsecBench-AA（分类扫描告警，F2）、CyberGym-E2E-AA（找/复现/修内存安全漏洞）。只测防御、不测攻击；DeepSeek 1214 与 Ergo 尚无 Cyber Index 行，因此对照的是 DeepSeek 1017。'
      },
      omni: {
        btn: 'mbOmni', max: 100,
        rows: [['Mistral 5 Nano', 82.4, 'lead'], ['Amazon Ergo', 77.4, ''], ['Inkling 2 Small', 73.3, ''], ['GLM-5.3', 61.1, ''], ['Mistral 5 Flash', 54.9, 'lead'], ['DeepSeek V4.1 Flash 1214', 35.8, '']],
        t: 'AA-Omniscience v1.1 非幻觉率：Nano 82.4，Ergo 77.4，Flash 54.9，DeepSeek 35.8',
        b: '非幻觉率衡量“不知道时是否弃答”。Nano 准确率只有 19.7%（Inkling 33.8%），但非幻觉 82.4 为对比组最高；Flash 准确率 36.7%，非幻觉 54.9 低于 Ergo 77.4。即 Nano 更像“宁可说不知道”的执行器，而不是知识库。'
      }
    };
    function render(key) {
      const d = DATA[key] || DATA.intel;
      if (bars) {
        bars.innerHTML = d.rows.map((r) => (
          '<div class="dec-bar-row ' + r[2] + '"><div class="dec-bar-label">' + r[0] + '</div><div class="dec-bar-track"><i style="width:' + Math.min(100, (r[1] / d.max) * 100).toFixed(1) + '%"></i></div><div class="dec-bar-val">' + r[1].toFixed(1) + '</div></div>'
        )).join('');
      }
      if (readout) readout.innerHTML = '<div class="t">' + d.t + '</div><div class="b">' + d.b + '</div>';
      Object.keys(DATA).forEach((k) => {
        const b = $('#' + DATA[k].btn);
        if (b) b.classList.toggle('active', k === key);
      });
    }
    Object.keys(DATA).forEach((k) => {
      const b = $('#' + DATA[k].btn);
      if (b) b.addEventListener('click', () => render(k));
    });
    render('intel');
  })();

  /* ================= KV CALCULATOR ================= */
  (function kvLab() {
    const host = $('#kvLab');
    if (!host) return;
    const ctxEl = $('#kvCtx');
    const el = {
      ctxVal: $('#kvCtxVal'),
      weights: $('#kvWeights'), weightsSub: $('#kvWeightsSub'),
      perTok: $('#kvPerTok'), perTokSub: $('#kvPerTokSub'),
      perReq: $('#kvPerReq'), perReqSub: $('#kvPerReqSub'),
      footprint: $('#kvFootprint'),
      official: $('#kvOfficial'), officialSub: $('#kvOfficialSub'),
      concurrency: $('#kvConcurrency'), concurrencySub: $('#kvConcurrencySub'),
      readout: $('#kvReadout')
    };
    const MODELS = {
      nano: { name: 'Nano', shards: 4, weightsGB: 63.28, weightsGiB: 58.94, layers: 8, perTok: 6272, official: '1× H100/H200', officialSub: '或 1× B200/B300（SM100/SM103）', conc: '~27 请求', concSub: '1× GB300（官方 README；1M ctx）' },
      flash: { name: 'Flash', shards: 13, weightsGB: 258.33, weightsGiB: 240.6, layers: 12, perTok: 9408, official: '4× H200 / 8× H100', officialSub: '或 2× B200/B300；Blackwell 推荐 TP=4', conc: '~19 请求', concSub: '4× GB300（官方 README；1M ctx）' }
    };
    const CTX = [
      { n: 131072, label: '131,072（128K）' },
      { n: 262144, label: '262,144（256K）' },
      { n: 524288, label: '524,288（512K）' },
      { n: 1048576, label: '1,048,576（1M）' }
    ];
    const st = { model: 'nano', ctxIdx: 3 };
    function gib(bytes) { return bytes / (1024 * 1024 * 1024); }
    function render() {
      const m = MODELS[st.model];
      const c = CTX[st.ctxIdx];
      const perReq = gib(m.perTok * c.n);
      const perTokKiB = m.perTok / 1024;
      if (el.ctxVal) el.ctxVal.textContent = c.label;
      if (el.weights) el.weights.textContent = m.weightsGB.toFixed(2) + ' GB';
      if (el.weightsSub) el.weightsSub.textContent = m.weightsGiB.toFixed(2) + ' GiB · ' + m.shards + ' 分片';
      if (el.perTok) el.perTok.textContent = perTokKiB.toFixed(1) + ' KiB';
      if (el.perTokSub) el.perTokSub.textContent = m.layers + ' 稀疏注意力层 × (528B + 256B)';
      if (el.perReq) el.perReq.textContent = perReq.toFixed(2) + ' GiB';
      if (el.perReqSub) el.perReqSub.textContent = c.n.toLocaleString('en-US') + ' token（FP8 KV）';
      if (el.footprint) el.footprint.textContent = '~' + (m.weightsGiB + perReq).toFixed(1) + ' GiB';
      if (el.official) el.official.textContent = m.official;
      if (el.officialSub) el.officialSub.textContent = m.officialSub;
      if (el.concurrency) el.concurrency.textContent = m.conc;
      if (el.concurrencySub) el.concurrencySub.textContent = m.concSub;
      if (el.readout) {
        el.readout.innerHTML = '<div class="t">' + m.name + ' @ ' + c.label + '：权重 ' + m.weightsGiB.toFixed(2) + 'GiB + KV 约 ' + perReq.toFixed(2) + 'GiB/请求</div><div class="b">按每 token ' + m.perTok.toLocaleString('en-US') + 'B 估算（' + m.layers + ' 个稀疏注意力层 × (528B FP8 K/V + 256B BF16 indexer key)），' + (c.n === 1048576 ? '1M' : c.label) + ' 上下文单请求 KV 约 ' + perReq.toFixed(2) + 'GiB。官方口径：Nano 1×GB300 约 27 个全长度请求；Flash 4×GB300 约 19 个；80GB H100 应显著降低 <code>--max-model-len</code> 或并发。估算不含激活、框架、碎片、GDP 状态与缓存冗余。</div>';
      }
      ['kvNano', 'kvFlash'].forEach((id) => {
        const b = $('#' + id);
        if (b) b.classList.toggle('active', (id === 'kvNano' && st.model === 'nano') || (id === 'kvFlash' && st.model === 'flash'));
      });
    }
    const bn = $('#kvNano'), bf = $('#kvFlash');
    if (bn) bn.addEventListener('click', () => { st.model = 'nano'; render(); });
    if (bf) bf.addEventListener('click', () => { st.model = 'flash'; render(); });
    if (ctxEl) ctxEl.addEventListener('input', () => { st.ctxIdx = parseInt(ctxEl.value, 10) || 0; render(); });
    render();
  })();

})();
