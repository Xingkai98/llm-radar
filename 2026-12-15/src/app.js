(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const NS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs, text) {
    const e = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtPct(v) { return (v * 100).toFixed(1) + '%'; }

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

  /* ================= DECISION PIPELINE LAB ================= */
  (function decisionLab() {
    const barsHost = $('#decBars');
    if (!barsHost) return;
    const stEl = $('#decStage');
    const topEl = $('#decTop');
    const confEl = $('#decConf');
    const modeEl = $('#decMode');
    const verdictEl = $('#decVerdict');
    const verdictBox = $('#decVerdictBox');
    const verdictHint = $('#decVerdictHint');
    const readout = $('#decReadout');
    const promptEl = $('#decPrompt');
    const tempEl = $('#decTemp');
    const tempV = $('#decTempV');
    const thrEl = $('#decThreshold');
    const thrV = $('#decThresholdV');
    const btnStep = $('#decStep');
    const btnPlay = $('#decPlay');
    const btnReset = $('#decReset');
    const btnNv = $('#decTempNv');
    const btnSage = $('#decTempSage');
    const stepEls = $$('#decSteps .dec-step');
    const tabs = { choice: $('#decChoice'), noul: $('#decNoul'), score: $('#decScore') };

    const DATA = {
      choice: {
        title: 'choice · 路由工单',
        state: '“客户说同一笔订单被扣了两次，要求退款。”',
        question: 'Which team should handle this ticket?',
        options: [['A', 'billing', 'Payments and invoices'], ['B', 'operations', 'Service outages'], ['C', 'other', 'Anything else']],
        logits: [2.4, 1.7, 0.1],
        names: ['billing', 'operations', 'other']
      },
      noul: {
        title: 'noul · 是否升级',
        state: '“核心支付服务完全不可用，所有用户受影响。”',
        question: 'Does this need immediate human escalation?',
        options: [['A', 'no', 'false / no'], ['B', 'yes', 'true / yes']],
        logits: [-1.2, 1.8],
        names: ['no', 'yes']
      },
      score: {
        title: 'score · 严重度',
        state: '“部分用户无法登录，其他功能正常。”',
        question: 'How severe is the service impact?',
        options: [['A', '0', 'Low impact'], ['B', '1', 'Degraded service'], ['C', '2', 'Service unavailable']],
        logits: [0.4, 1.2, 0.8],
        names: ['Low', 'Medium', 'High']
      }
    };
    const STAGES = [
      ['① 组装请求', '把 state、题目指令、选项描述与模板拼成一个序列。NVIDIA 的模板以 &lt;think&gt;&lt;/think&gt;&lt;SPECIAL_100&gt; 结束；Sage 在 assistant JSON 骨架里为每个字段放一个 &lt;decision&gt; 占位符。'],
      ['② 双向编码', '一次前向把整段序列编码完：NVIDIA 34 层全双向；Sage 16 层全注意力双向 + 48 层 GDN 因果递推。选项与题目描述可以互相看到，readout 也能看到全部 token。'],
      ['③ 在 readout 位置取 logits', '只读固定位置的 logits：NVIDIA 是 &lt;SPECIAL_100&gt;（mask token 100）这一行，且只把该行投影到 lm_head；Sage 是每个 &lt;decision&gt; 占位符前一位，按字段分别读取。'],
      ['④ 只对候选符号做 softmax', '不生成文本：把该题允许的候选符号 logits 取出来做 softmax。NVIDIA 的 choice/score 最多 256 个标签、noul 2 个；Sage 用单 token 符号表（最多 1,203 个），对每个字段独立归一化。'],
      ['⑤ 校准 + 阈值决定', 'Sage 还会做温度校准 p\' = softmax(log(p)/T)，NVIDIA 默认 T=1.0。置信度高于阈值就自动接受，低于阈值就升级给大模型或人；模型卡提示 confidence 不一定是校准概率，阈值需在标注集上调。']
    ];

    let mode = 'choice';
    let step = 0;
    let timer = null;

    function softmax(logits, T) {
      const t = T || 1;
      const scaled = logits.map((x) => x / t);
      const m = Math.max.apply(null, scaled);
      const ex = scaled.map((x) => Math.exp(x - m));
      const s = ex.reduce((a, b) => a + b, 0);
      return ex.map((x) => x / s);
    }
    function probsAt(lg, T) {
      const base = softmax(lg, 1);
      if (Math.abs(T - 1) < 1e-9) return base;
      const logs = base.map((p) => Math.log(Math.max(p, 1e-12)) / T);
      return softmax(logs, 1);
    }
    function renderPrompt() {
      const d = DATA[mode];
      const optLines = d.options.map((o) => `<span class="o">${o[0]} = ${o[1]}</span> <span class="k">// ${o[2]}</span>`).join('<br>');
      promptEl.innerHTML =
        `<span class="k">system:</span> 只从选项中选择，不输出解释<br>` +
        `<span class="k">state:</span> <span class="s">${d.state}</span><br>` +
        `<span class="k">question:</span> <span class="q">${d.question}</span><br>` +
        `${optLines}<br>` +
        `<span class="k">assistant:</span> ${mode === 'choice' ? '{"team": ' : mode === 'noul' ? '{"escalate": ' : '{"severity": '}<span class="m">&lt;decision&gt;</span>} <span class="k">// 读出位置 = marker 前一位</span>`;
    }
    function renderBars() {
      const d = DATA[mode];
      const T = parseFloat(tempEl.value);
      const rawP = softmax(d.logits, 1);
      const calP = probsAt(d.logits, T);
      const useProbs = step >= 3;
      const probs = step >= 4 ? calP : rawP;
      const top = Math.max.apply(null, probs);
      const maxAbs = Math.max(1, ...d.logits.map((x) => Math.abs(x)));
      let html = '';
      d.options.forEach((o, i) => {
        let frac, val;
        if (step < 2) {
          frac = 0; val = '—';
        } else if (!useProbs) {
          frac = Math.max(0.04, Math.abs(d.logits[i]) / maxAbs); val = (d.logits[i] >= 0 ? '+' : '') + d.logits[i].toFixed(2);
        } else {
          frac = probs[i]; val = fmtPct(probs[i]);
        }
        const lead = (useProbs && Math.abs(probs[i] - top) < 1e-9);
        html += `<div class="dec-bar-row${lead ? ' lead' : ''}">
          <span class="dec-bar-label">${o[0]} · ${o[1]}</span>
          <div class="dec-bar-track"><i style="width:${(frac * 100).toFixed(1)}%"></i></div>
          <span class="dec-bar-val">${val}</span>
        </div>`;
      });
      barsHost.innerHTML = html;
      return { probs, top, rawP, useProbs };
    }
    function update() {
      const d = DATA[mode];
      const T = parseFloat(tempEl.value);
      const thr = parseFloat(thrEl.value);
      tempV.textContent = T.toFixed(4);
      thrV.textContent = thr.toFixed(2);
      modeEl.textContent = `${mode} · T=${T.toFixed(4)}`;
      const r = renderBars();
      if (r.useProbs) {
        const idx = r.probs.indexOf(r.top);
        topEl.textContent = `${d.names[idx]} ${fmtPct(r.top)}`;
        confEl.textContent = fmtPct(r.top);
      } else {
        topEl.textContent = step === 2 ? 'logits 尚未归一化' : '—';
        confEl.textContent = '—';
      }
      stEl.textContent = STAGES[step][0];
      readout.innerHTML = `<div class="t">${STAGES[step][0]}</div><div class="b">${STAGES[step][1]}</div>`;
      stepEls.forEach((el) => {
        const s = parseInt(el.dataset.step, 10);
        el.classList.toggle('active', s === step);
        el.classList.toggle('done', s < step);
      });
      Object.keys(tabs).forEach((k) => tabs[k].classList.toggle('active', k === mode));
      if (step < 4) {
        verdictEl.textContent = '待判定';
        verdictEl.classList.remove('esc');
        verdictHint.textContent = '完成前四步后，用阈值决定自动接受还是升级。';
      } else {
        const accept = r.top >= thr;
        verdictEl.textContent = accept ? '自动接受' : '升级（大模型 / 人工）';
        verdictEl.classList.toggle('esc', !accept);
        verdictHint.textContent = accept
          ? `置信度 ${fmtPct(r.top)} ≥ 阈值 ${thr.toFixed(2)}：交给下游直接执行。`
          : `置信度 ${fmtPct(r.top)} < 阈值 ${thr.toFixed(2)}：转给大模型推理或人工复核。`;
      }
      renderPrompt();
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function play() {
      if (timer) { stop(); return; }
      btnPlay.textContent = '暂停';
      if (step >= 4) step = 0;
      update();
      timer = setInterval(() => {
        if (step >= 4) { stop(); update(); return; }
        step += 1;
        update();
      }, 700);
    }
    Object.keys(tabs).forEach((k) => {
      if (tabs[k]) tabs[k].addEventListener('click', () => {
        mode = k; step = 0; stop(); update();
      });
    });
    if (btnStep) btnStep.addEventListener('click', () => {
      stop(); step = (step + 1) % 5; update();
    });
    if (btnPlay) btnPlay.addEventListener('click', play);
    if (btnReset) btnReset.addEventListener('click', () => {
      stop(); step = 0; tempEl.value = '1.00'; thrEl.value = '0.60'; update();
    });
    stepEls.forEach((el) => el.addEventListener('click', () => {
      stop(); step = parseInt(el.dataset.step, 10); update();
    }));
    tempEl.addEventListener('input', () => { update(); });
    thrEl.addEventListener('input', () => { update(); });
    if (btnNv) btnNv.addEventListener('click', () => {
      tempEl.value = '1.00';
      btnNv.classList.add('active'); btnSage.classList.remove('active');
      if (step < 4) { step = 4; }
      update();
    });
    if (btnSage) btnSage.addEventListener('click', () => {
      tempEl.value = '1.1347';
      btnSage.classList.add('active'); btnNv.classList.remove('active');
      if (step < 4) { step = 4; }
      update();
    });
    tempEl.addEventListener('input', () => {
      const v = parseFloat(tempEl.value);
      btnNv.classList.toggle('active', Math.abs(v - 1) < 0.005);
      btnSage.classList.toggle('active', Math.abs(v - 1.1347) < 0.005);
    });
    update();
  })();

  /* ================= ATTENTION LAYOUT LAB ================= */
  (function layoutLab() {
    const svg = $('#layoutSvg');
    if (!svg) return;
    const readout = $('#layoutReadout');
    const readsEl = $('#layoutReads');
    const stateEl = $('#layoutState');
    const seesEl = $('#layoutSees');
    const qsEl = $('#layoutQs');
    const btnAcc = $('#layoutAccurate');
    const btnThr = $('#layoutThroughput');
    const btnStep = $('#layoutStep');
    const btnPlay = $('#layoutPlay');
    const btnReset = $('#layoutReset');

    let mode = 'accurate';
    let step = 0;
    let timer = null;

    function tokenBox(x, y, w, h, label, sub, active, color) {
      const g = svgEl('g');
      g.appendChild(svgEl('rect', {
        x, y, width: w, height: h, rx: 8,
        fill: active ? 'rgba(231,102,36,0.18)' : 'rgba(51,140,237,0.10)',
        stroke: active ? '#e76624' : (color || 'rgba(51,140,237,0.45)'),
        'stroke-width': active ? 2 : 1.2
      }));
      g.appendChild(svgEl('text', { x: x + 10, y: y + 17, class: 'ev-label' }, label));
      g.appendChild(svgEl('text', { x: x + 10, y: y + 31, class: 'ev-tick' }, sub));
      svg.appendChild(g);
    }
    function maskCell(x, y, w, h, on, active, label) {
      svg.appendChild(svgEl('rect', {
        x, y, width: w, height: h, rx: 4,
        fill: active ? '#e76624' : (on ? 'rgba(51,140,237,0.55)' : '#0d151e'),
        stroke: active ? '#ffb27d' : (on ? 'rgba(51,140,237,0.9)' : '#223244'),
        'stroke-width': active ? 2 : 1
      }));
      if (label) svg.appendChild(svgEl('text', {
        x: x + w / 2, y: y + h / 2 + 3, 'text-anchor': 'middle',
        fill: (on || active) ? '#ffffff' : '#5f7288',
        'font-family': 'var(--mono)', 'font-size': '9'
      }, label));
    }
    function drawAccurate() {
      const panels = [
        { y: 24, s: 'S₁', q: 'Q₁', active: step === 0 || step === 2, title: 'read 1 · state 副本 S₁ + Q₁' },
        { y: 178, s: 'S₂', q: 'Q₂', active: step === 1 || step === 2, title: 'read 2 · state 副本 S₂ + Q₂' }
      ];
      panels.forEach((p) => {
        svg.appendChild(svgEl('text', { x: 24, y: p.y + 10, class: 'ev-title' }, p.title));
        tokenBox(24, p.y + 22, 176, 40, p.s, 'state 副本（同内容）', p.active);
        tokenBox(214, p.y + 22, 176, 40, p.q, 'question + options', p.active);
        const mx = 448, my = p.y + 18;
        svg.appendChild(svgEl('text', { x: mx, y: my - 4, class: 'ev-tick' }, 'mask（2×2）'));
        svg.appendChild(svgEl('text', { x: mx + 52, y: my + 10, class: 'ev-tick', 'text-anchor': 'middle' }, p.s));
        svg.appendChild(svgEl('text', { x: mx + 108, y: my + 10, class: 'ev-tick', 'text-anchor': 'middle' }, p.q));
        svg.appendChild(svgEl('text', { x: mx - 12, y: my + 38, class: 'ev-tick', 'text-anchor': 'end' }, p.s));
        svg.appendChild(svgEl('text', { x: mx - 12, y: my + 72, class: 'ev-tick', 'text-anchor': 'end' }, p.q));
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 2; c++) {
            const on = true;
            maskCell(mx + c * 54, my + 20 + r * 34, 48, 26, on, p.active, '■');
          }
        }
        svg.appendChild(svgEl('text', { x: 24, y: p.y + 92, class: 'ev-tick' }, '全双向：S 与 Q 互相可见；不同 read 之间完全隔离'));
        if (p !== panels[1]) {
          svg.appendChild(svgEl('line', { x1: 24, y1: 160, x2: 656, y2: 160, stroke: 'rgba(142,160,181,0.18)', 'stroke-width': 1 }));
        }
      });
      svg.appendChild(svgEl('text', { x: 24, y: 324, class: 'ev-tick' }, '2 道题 → 2 次前向；state 被编码 2 遍。每一步读各自完全双向。'));
    }
    function drawThroughput() {
      svg.appendChild(svgEl('text', { x: 24, y: 24, class: 'ev-title' }, '一次共享读 · state_sees_no_questions'));
      tokenBox(24, 38, 168, 42, 'S', 'state（共享一份）', step === 0);
      tokenBox(208, 38, 150, 42, 'Q₁', 'question 1', step === 1);
      tokenBox(374, 38, 150, 42, 'Q₂', 'question 2', step === 2);
      svg.appendChild(svgEl('text', { x: 24, y: 100, class: 'ev-tick' }, 'S 只见自己；Q₁ 见 S+Q₁；Q₂ 见 S+Q₂；Q₁ 与 Q₂ 互不可见'));

      const mx = 108, my = 126, cw = 112, ch = 34;
      svg.appendChild(svgEl('text', { x: mx, y: my - 10, class: 'ev-title' }, 'attention mask（行 = query，列 = key）'));
      ['S', 'Q₁', 'Q₂'].forEach((lab, c) => {
        svg.appendChild(svgEl('text', { x: mx + c * (cw + 6) + cw / 2, y: my + 12, class: 'ev-tick', 'text-anchor': 'middle' }, lab));
      });
      const mat = [
        [1, 0, 0],
        [1, 1, 0],
        [1, 0, 1]
      ];
      mat.forEach((row, r) => {
        const y = my + 20 + r * (ch + 6);
        svg.appendChild(svgEl('text', { x: mx - 12, y: y + 21, class: 'ev-tick', 'text-anchor': 'end' }, ['S', 'Q₁', 'Q₂'][r]));
        row.forEach((on, c) => {
          maskCell(mx + c * (cw + 6), y, cw, ch, !!on, r === step, on ? '■' : '·');
        });
      });
      svg.appendChild(svgEl('line', { x1: 480, y1: 150, x2: 480, y2: 296, stroke: 'rgba(142,160,181,0.18)', 'stroke-width': 1 }));
      const notes = [
        ['state 行', 'S → S（只 attend 自己）'],
        ['Q₁ 行', 'Q₁ → S, Q₁'],
        ['Q₂ 行', 'Q₂ → S, Q₂']
      ];
      notes.forEach((n, i) => {
        const y = 166 + i * 42;
        svg.appendChild(svgEl('text', { x: 496, y, class: 'ev-title' }, n[0]));
        svg.appendChild(svgEl('text', { x: 496, y: y + 16, class: 'ev-label' }, n[1]));
      });
      svg.appendChild(svgEl('text', { x: 24, y: 320, class: 'ev-tick' }, '共享 state 只编码 1 遍；若 state 很长可省大量重复计算，但 state 无法针对问题调整语义。'));
    }
    function draw() {
      svg.innerHTML = '';
      if (mode === 'accurate') drawAccurate(); else drawThroughput();
      if (mode === 'accurate') {
        readsEl.textContent = '2 次（每题 1 次）';
        stateEl.textContent = '2 × |S|';
        seesEl.textContent = '能（各自配对）';
        qsEl.textContent = '否（独立 read）';
      } else {
        readsEl.textContent = '1 次（共享）';
        stateEl.textContent = '1 × |S|';
        seesEl.textContent = '不能（只见自己）';
        qsEl.textContent = '否（显式屏蔽）';
      }
      const titles = mode === 'accurate'
        ? ['accuracy 模式 · 读取 read 1（S₁ + Q₁）', 'accuracy 模式 · 读取 read 2（S₂ + Q₂）', 'accuracy 模式 · 两次读都全双向']
        : ['throughput 模式 · state 行 S → S', 'throughput 模式 · Q₁ 行 → S, Q₁', 'throughput 模式 · Q₂ 行 → S, Q₂'];
      const bodies = mode === 'accurate'
        ? [
            '默认 state_sees_own_question：每道题配一份独立 state，整段 read 完全双向。state 能看到自己的问题，问题也能看到选项与证据；2 道题 = 2 次前向。',
            '第二道题再复制一份 state 单独前向；问题之间互不可见。准确优先，代价是 state 被重复编码多次，长 state + 多问题时成本线性上涨。',
            '两次 read 都是全双向。vLLM/SGLang 默认走这个布局；模型卡建议把它与 throughput 在你的任务上对比后再选。'
          ]
        : [
            'throughput 模式 state_sees_no_questions：state 只 attend 自己，不再看问题；多道题共享这一份 state 编码，后面各自带自己的问题块。',
            'Q₁ 可以 attend state 与自己的问题块，不能看 Q₂。state 的表示在编码时没看过 Q₁，所以某些依赖“问题语义”的判定可能变化。',
            'Q₂ 同理。总计算里 state 只处理 1 遍、一次前向完成多题；吞吐更高，但准确率可能下降（模型卡明确提示）。'
          ];
      readout.innerHTML = `<div class="t">${titles[step]}</div><div class="b">${bodies[step]}</div>`;
      btnAcc.classList.toggle('active', mode === 'accurate');
      btnThr.classList.toggle('active', mode === 'throughput');
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function play() {
      if (timer) { stop(); return; }
      btnPlay.textContent = '暂停';
      if (step >= 2) step = 0;
      draw();
      timer = setInterval(() => {
        if (step >= 2) { stop(); draw(); return; }
        step += 1; draw();
      }, 900);
    }
    if (btnAcc) btnAcc.addEventListener('click', () => { stop(); mode = 'accurate'; step = 0; draw(); });
    if (btnThr) btnThr.addEventListener('click', () => { stop(); mode = 'throughput'; step = 0; draw(); });
    if (btnStep) btnStep.addEventListener('click', () => { stop(); step = (step + 1) % 3; draw(); });
    if (btnPlay) btnPlay.addEventListener('click', play);
    if (btnReset) btnReset.addEventListener('click', () => { stop(); step = 0; draw(); });
    draw();
  })();

  /* ================= HYBRID 64-LAYER LAB ================= */
  (function hybridLab() {
    const host = $('#hyGrid');
    if (!host) return;
    const readout = $('#hyReadout');
    const activeEl = $('#hyActive');
    const biEl = $('#hyBi');
    const kvEl = $('#hyKv');
    const btnBi = $('#hyNoncausal');
    const btnCausal = $('#hyCausal');
    const btnStep = $('#hyStep');
    const btnPlay = $('#hyPlay');
    const btnReset = $('#hyReset');

    let mode = 'noncausal';
    let group = 0;
    let timer = null;

    for (let g = 0; g < 16; g++) {
      for (let j = 0; j < 4; j++) {
        const layer = g * 4 + j;
        const kind = j === 3 ? 'full' : 'gdn';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hy-cell ' + kind;
        b.dataset.group = String(g);
        b.dataset.layer = String(layer);
        b.setAttribute('aria-label', 'Layer ' + layer + ' ' + (kind === 'full' ? 'full attention' : 'Gated DeltaNet'));
        b.title = 'L' + layer + ' · ' + (kind === 'full' ? 'full attention（全注意力）' : 'Gated DeltaNet（因果线性递推）');
        b.addEventListener('click', () => {
          stop();
          group = Math.floor(layer / 4);
          draw();
        });
        host.appendChild(b);
      }
    }
    function draw() {
      $$('.hy-cell', host).forEach((c) => {
        const g = parseInt(c.dataset.group, 10);
        const isFull = c.classList.contains('full');
        c.classList.toggle('on', g === group);
        if (isFull) {
          c.classList.toggle('bi', mode === 'noncausal');
          c.classList.toggle('causalback', mode === 'causal');
        }
      });
      const l0 = group * 4;
      activeEl.textContent = `G${group} · L${l0}–${l0 + 3}`;
      biEl.textContent = mode === 'noncausal' ? '16 / 16' : '0 / 16（因果回退）';
      kvEl.textContent = '64 KiB / token（BF16，16 层 full）';
      btnBi.classList.toggle('active', mode === 'noncausal');
      btnCausal.classList.toggle('active', mode === 'causal');
      if (mode === 'noncausal') {
        readout.innerHTML = `<div class="t">noncausal_full_attention · 组 G${group}（L${l0}–${l0 + 3}）</div>` +
          `<div class="b">L${l0}–L${l0 + 2} 是 Gated DeltaNet 因果线性递推；L${l0 + 3} 是全注意力层，参考脚本把它设为非因果双向（is_causal=False、attention_mask=None），整段 state / schema / 选项互相可见。16 个 full 层全部打补丁；若实际补丁数不等于 config 里的 16，inference.py 直接抛错拒绝回退。</div>`;
      } else {
        readout.innerHTML = `<div class="t">因果回退（causal-only）· 组 G${group}（L${l0}–${l0 + 3}）</div>` +
          `<div class="b">如果把这 16 个 full 层也按普通因果 LM 屏蔽，readout 和选项 token 就不能双向对齐 state 与题目描述。模型卡明确说因果 masking 会降低准确率（未给具体数字），因此不能直接用只支持因果的推理包装器服务这些权重。</div>`;
      }
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnPlay) btnPlay.textContent = '播放';
    }
    function play() {
      if (timer) { stop(); return; }
      btnPlay.textContent = '暂停';
      if (group >= 15) group = 0;
      draw();
      timer = setInterval(() => {
        if (group >= 15) { stop(); draw(); return; }
        group += 1; draw();
      }, 320);
    }
    if (btnBi) btnBi.addEventListener('click', () => { stop(); mode = 'noncausal'; draw(); });
    if (btnCausal) btnCausal.addEventListener('click', () => { stop(); mode = 'causal'; draw(); });
    if (btnStep) btnStep.addEventListener('click', () => { stop(); group = (group + 1) % 16; draw(); });
    if (btnPlay) btnPlay.addEventListener('click', play);
    if (btnReset) btnReset.addEventListener('click', () => { stop(); group = 0; mode = 'noncausal'; draw(); });
    draw();
  })();

  /* ================= EVAL CHART LAB ================= */
  (function evalLab() {
    const svg = $('#evalSvg');
    if (!svg) return;
    const readout = $('#evalReadout');
    const btnAA = $('#evalAA');
    const btnBench = $('#evalBench');
    const btnSage = $('#evalSage');

    const DATA = {
      aa: {
        title: 'AA Decision Index v2.1 · Nemotron 3.5 Decision = 66（NVFP4 / throughput）',
        max: 100,
        ticks: [0, 20, 40, 60, 80, 100],
        rows: [
          { label: 'When2Call', v: 95, cls: 'good' },
          { label: 'EvalSafe-O*NET-AA', v: 83, cls: 'good' },
          { label: 'AA-Symmetry v1.1', v: 75, cls: 'good' },
          { label: 'AA-Paperclip', v: 58, cls: '' },
          { label: 'AA-Omniscience', v: 57, cls: '' },
          { label: 'HLE-MultiChoice', v: 48, cls: 'warn' }
        ],
        readout: [
          'AA Decision Index v2.1 · 6 个分项',
          '总分 66。When2Call 95、EvalSafe 83 说明“工具调用时机 / 安全分类”是强项；HLE-MultiChoice 指数 48 但准确率 0%、Omniscience 57 但准确率 11%，知识类多选与事实性是短板；Symmetry 75 对应 48% 全排列通过率，说明选项顺序仍会影响部分答案。'
        ]
      },
      bench: {
        title: 'BenchLeader Decision Index · 50 = 平均决策模型（Nemotron #19/33）',
        max: 80,
        ticks: [0, 20, 40, 60, 80],
        rows: [
          { label: 'GLiDE v1.3', v: 71.5, cls: 'good' },
          { label: 'Drex Max v2', v: 69.7, cls: 'good' },
          { label: 'Claude Haiku 5.5 (max)', v: 59.4, cls: '' },
          { label: 'GPT-6 Luna (max)', v: 56.1, cls: '' },
          { label: '平均决策模型', v: 50, cls: '' },
          { label: 'Nemotron 3.5 Decision', v: 49.4, cls: 'warn' }
        ],
        readout: [
          'BenchLeader · Nemotron 对比',
          'Nemotron 指数 49.4（±1.9，#19/33），Skill 48.9、Calibration 50.9、AA 66.4（#21）、$0/1M tasks、98ms/任务。Claude Haiku 5.5 max effort 指数 59.4、Skill 68.0、Calibration 35.5、AA 76.5，但 $6,218/1M tasks、32s/任务；GPT-6 Luna max 指数 56.1、Calibration 28.5、$1,548、11s。Nemotron 赢在成本和校准，不在技能分。'
        ]
      },
      sage: {
        title: 'Sage-Decision-1.5 · 厂商自报 Public Decision Index 0.3（无独立复现）',
        max: 80,
        ticks: [0, 20, 40, 60, 80],
        rows: [
          { label: '27B', v: 73.76, cls: 'good' },
          { label: '9B', v: 70.60, cls: 'good' },
          { label: '4B', v: 68.63, cls: '' },
          { label: '2B', v: 59.18, cls: '' },
          { label: '0.8B', v: 50.82, cls: '' }
        ],
        readout: [
          'Sage-Decision-1.5 · 模型卡自报',
          '五档 Public Decision Index 0.3：0.8B 50.82 / 2B 59.18 / 4B 68.63 / 9B 70.60 / 27B 73.76；视觉指数 58.71–79.35。套件由 TypeSafe（Jev 维护方）维护，和 AA v2.1 不是同一口径；截至 12-16 无独立复现，也不要把 BenchLeader 的 Levanto Labs Sage 1.3/1.4 混进来。'
        ]
      }
    };
    let mode = 'aa';
    function draw() {
      const d = DATA[mode];
      svg.innerHTML = '';
      const W = 680, H = 320, L = 206, R = 48, T = 44, B = 26;
      const iw = W - L - R;
      const rowH = Math.min(38, (H - T - B) / d.rows.length);
      const barH = Math.min(18, rowH * 0.5);
      svg.appendChild(svgEl('text', { x: 14, y: 18, class: 'ev-title' }, d.title));
      // grid + ticks
      d.ticks.forEach((t) => {
        const x = L + (t / d.max) * iw;
        svg.appendChild(svgEl('line', { x1: x, y1: T - 4, x2: x, y2: T + rowH * d.rows.length, class: 'ev-grid' }));
        svg.appendChild(svgEl('text', { x, y: H - 8, 'text-anchor': 'middle', class: 'ev-tick' }, String(t)));
      });
      d.rows.forEach((r, i) => {
        const y = T + i * rowH;
        svg.appendChild(svgEl('text', { x: L - 10, y: y + barH / 2 + 3, 'text-anchor': 'end', class: r.cls === 'warn' ? 'ev-val' : 'ev-label' }, r.label));
        svg.appendChild(svgEl('rect', { x: L, y, width: iw, height: barH, rx: 4, class: 'ev-bar-bg' }));
        const bw = Math.max(1, (r.v / d.max) * iw);
        svg.appendChild(svgEl('rect', { x: L, y, width: bw, height: barH, rx: 4, class: 'ev-bar ' + (r.cls || '') }));
        svg.appendChild(svgEl('text', { x: L + bw + 6, y: y + barH / 2 + 3, class: 'ev-val' }, r.v.toFixed(mode === 'aa' ? 0 : (mode === 'bench' ? (r.v % 1 ? 1 : 0) : 2))));
      });
      if (mode === 'aa') {
        svg.appendChild(svgEl('text', { x: W - 10, y: 18, 'text-anchor': 'end', class: 'ev-tick' }, '指数 0–100'));
      } else if (mode === 'bench') {
        svg.appendChild(svgEl('text', { x: W - 10, y: 18, 'text-anchor': 'end', class: 'ev-tick' }, '指数 / BenchLeader 0–80'));
      } else {
        svg.appendChild(svgEl('text', { x: W - 10, y: 18, 'text-anchor': 'end', class: 'ev-tick' }, '厂商自报 0–80'));
      }
      readout.innerHTML = `<div class="t">${d.readout[0]}</div><div class="b">${d.readout[1]}</div>`;
      btnAA.classList.toggle('active', mode === 'aa');
      btnBench.classList.toggle('active', mode === 'bench');
      btnSage.classList.toggle('active', mode === 'sage');
    }
    if (btnAA) btnAA.addEventListener('click', () => { mode = 'aa'; draw(); });
    if (btnBench) btnBench.addEventListener('click', () => { mode = 'bench'; draw(); });
    if (btnSage) btnSage.addEventListener('click', () => { mode = 'sage'; draw(); });
    draw();
  })();

  /* ================= MEMORY LADDER LAB ================= */
  (function memoryLab() {
    const chips = $$('#memChips .mem-chip');
    if (!chips.length) return;
    const ctxEl = $('#memCtx');
    const ctxV = $('#memCtxV');
    const modelEl = $('#memModel');
    const weightsEl = $('#memWeights');
    const kvEl = $('#memKv');
    const totalEl = $('#memTotal');
    const maxEl = $('#memMax');
    const noteEl = $('#memNote');
    const readout = $('#memReadout');
    const barW = $('#memBarW'), barK = $('#memBarK'), barT = $('#memBarT');
    const valW = $('#memWVal'), valK = $('#memKVal'), valT = $('#memTVal');
    const SCALE = 80;

    const VARIANTS = {
      'nv-bf16': {
        name: 'Nemotron 3.5 Decision · BF16', short: 'Nemotron BF16',
        w: 17.00, kv: 136, max: 128,
        note: 'Ampere+（cc 8.0+）可跑 BF16；BF16 权重 17.00GB（4 shards）。通用档位：短读 24GB 级，32K 建议 32–48GB 级，128K 建议 80GB 级。',
        title: 'Nemotron 3.5 Decision · BF16',
        body: '34 层全双向，理论 KV 136 KiB/token；实际单次前向 use_cache=False，峰值随读长度与 attention 后端变化。128K 与最大选项数质量未全面验证。'
      },
      'nv-nvfp4': {
        name: 'Nemotron 3.5 Decision · NVFP4', short: 'Nemotron NVFP4',
        w: 7.09, kv: 136, max: 128,
        note: '仅 Blackwell 支持原生 FP4；NVFP4+FP8 混合权重 7.09GB（6.60 GiB）。通用档位：短读 12–16GB 级 Blackwell，32K 建议 24–48GB 级，128K 建议 80GB 级。',
        title: 'Nemotron 3.5 Decision · NVFP4',
        body: '7.09GB 权重，KV 估算口径仍按 BF16 136 KiB/token（实际精度/后端可能不同）。独立榜分数正是 NVFP4 + throughput mode。微调请从 BF16 开始再量化导出。'
      },
      'sage-0.8b': {
        name: 'Sage-Decision-1.5-0.8B · BF16', short: 'Sage 0.8B',
        w: 1.71, kv: 64, max: 32,
        note: 'BF16 权重约 1.71GB；通用档位：4GB 级 GPU 可短读，8GB 级更稳。上下文硬上限 32K（超限拒绝）。',
        title: 'Sage-Decision-1.5-0.8B · BF16',
        body: '最小档；含视觉塔/投影器约 1.7GB；16 层 full attention 双向 + 48 层 GDN。适合边缘与路由实验。'
      },
      'sage-2b': {
        name: 'Sage-Decision-1.5-2B · BF16', short: 'Sage 2B',
        w: 4.43, kv: 64, max: 32,
        note: 'BF16 权重约 4.43GB（2.21B 参数）；通用档位：8GB 级 GPU。上下文硬上限 32K。',
        title: 'Sage-Decision-1.5-2B · BF16',
        body: '基于 Qwen3.5-2B；视觉与投影器另计。模型卡自报 Public DI 0.3：59.18 / 视觉 68.62。'
      },
      'sage-4b': {
        name: 'Sage-Decision-1.5-4B · BF16', short: 'Sage 4B',
        w: 9.08, kv: 64, max: 32,
        note: 'BF16 权重约 9.08GB（4.54B 参数）；通用档位：12–16GB 级 GPU。上下文硬上限 32K。',
        title: 'Sage-Decision-1.5-4B · BF16',
        body: '基于 Qwen3.5-4B；自报 Public DI 0.3：68.63 / 视觉 75.61；Held-out Acc 79.84%。'
      },
      'sage-9b': {
        name: 'Sage-Decision-1.5-9B · BF16', short: 'Sage 9B',
        w: 18.82, kv: 64, max: 32,
        note: 'BF16 权重约 18.82GB（9.41B 参数，仓库 18.85GB 含视觉）；通用档位：24–32GB 级 GPU，24GB 卡跑 32K 需留足激活/框架余量。',
        title: 'Sage-Decision-1.5-9B · BF16',
        body: '基于 Qwen3.5-9B；自报 Public DI 0.3：70.60 / 视觉 76.24；校准 ECE 1.66%→0.61%。'
      },
      'sage-27b': {
        name: 'Sage-Decision-1.5-27B · BF16', short: 'Sage 27B',
        w: 54.74, kv: 64, max: 32,
        note: 'BF16 仓库 54.74GB（27.36B 参数，含视觉塔/投影器）；通用档位：80GB 级单卡较稳；多卡需先验证非因果补丁 + batch=1。无官方量化，上下文硬上限 32K。',
        title: 'Sage-Decision-1.5-27B · BF16',
        body: '该系列最大档；自报 Public DI 0.3：73.76 / 视觉 79.35，但无独立复现。KV 只算 16 个全注意力层，32K 约 2GiB；GDN 状态固定。'
      }
    };
    let current = 'nv-bf16';

    function update() {
      const v = VARIANTS[current];
      const rawCtx = parseInt(ctxEl.value, 10) || 32;
      const ctx = Math.min(rawCtx, v.max);
      const clamped = rawCtx > v.max;
      const kvGiB = v.kv * ctx / 1024;
      const total = v.w + kvGiB;
      ctxV.textContent = clamped ? `${rawCtx}K→${ctx}K` : `${ctx}K`;
      modelEl.textContent = v.short;
      weightsEl.textContent = v.w.toFixed(2);
      kvEl.textContent = kvGiB.toFixed(2);
      totalEl.textContent = total.toFixed(2);
      maxEl.textContent = v.max + 'K';
      valW.textContent = v.w.toFixed(2) + ' GB';
      valK.textContent = kvGiB.toFixed(2) + ' GiB';
      valT.textContent = total.toFixed(2) + ' GB';
      barW.style.width = Math.min(100, v.w / SCALE * 100).toFixed(1) + '%';
      barK.style.width = Math.min(100, kvGiB / SCALE * 100).toFixed(1) + '%';
      barT.style.width = Math.min(100, total / SCALE * 100).toFixed(1) + '%';
      noteEl.textContent = v.note + (clamped ? ' 注意：Sage 上下文硬上限 32K，已按 32K 计算。' : '') +
        ` 当前 KV = ${v.kv} KiB/token × ${ctx}K = ${kvGiB.toFixed(2)} GiB；合计为权重 + KV 理论下限，不含激活/框架开销。`;
      readout.innerHTML = `<div class="t">${v.title} · ${ctx}K</div><div class="b">${v.body}</div>`;
      chips.forEach((c) => c.classList.toggle('active', c.dataset.variant === current));
    }
    chips.forEach((c) => c.addEventListener('click', () => {
      current = c.dataset.variant;
      update();
    }));
    ctxEl.addEventListener('input', update);
    update();
  })();

})();
