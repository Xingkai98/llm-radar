(function () {
  'use strict';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- progress bar ---------- */
  (function () {
    const bar = $('#progress');
    if (!bar) return;
    function onScroll() {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? h.scrollTop / max : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();

  /* ---------- reveal ---------- */
  (function () {
    const els = $$('.reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
  })();

  /* ---------- tooltip for radar nodes ---------- */
  (function () {
    const tip = document.createElement('div');
    tip.className = 'tip';
    document.body.appendChild(tip);
    function showTip(target, x, y) {
      const text = target.getAttribute('data-tip');
      if (!text) return;
      tip.textContent = text;
      tip.classList.add('show');
      const pad = 14;
      const w = tip.offsetWidth || 300;
      const h = tip.offsetHeight || 90;
      let left = x + pad;
      let top = y + pad;
      if (left + w > window.innerWidth - 8) left = Math.max(8, window.innerWidth - w - 8);
      if (top + h > window.innerHeight - 8) top = Math.max(8, window.innerHeight - h - 8);
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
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
      if (e.target.closest && e.target.closest('[data-tip]')) hideTip();
    });
    document.addEventListener('focusin', (e) => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t) { const r = t.getBoundingClientRect(); showTip(t, r.left, r.bottom); }
    });
    document.addEventListener('focusout', hideTip);
  })();

  /* =========================================================
     1) MoreL hybrid stack + cache lab
     ========================================================= */
  (function morelLab() {
    const grid = $('#morelGrid');
    if (!grid) return;
    const cursor = $('#morelCursor');
    const readout = $('#morelReadout');
    const layerOut = $('#morelLayerOut');
    const typeOut = $('#morelTypeOut');
    const stateOut = $('#morelStateOut');
    const kvOut = $('#morelKvOut');
    const ctx = $('#morelCtx');
    const ctxOut = $('#morelCtxOut');
    const deltaMem = $('#morelDeltaMem');
    const attnMem = $('#morelAttnMem');
    const totalMem = $('#morelTotalMem');
    const barD = $('#morelBarDelta');
    const barA = $('#morelBarAttn');
    const barT = $('#morelBarTotal');
    const btnStep = $('#morelStep');
    const btnPlay = $('#morelPlay');
    const btnKv = $('#morelKvBtn');
    const btnReset = $('#morelReset');
    const cells = [];
    const CTXS = [128, 512, 1024, 2048, 4096, 8192];
    const DELTA_MIB = 2.578125;
    let idx = -1, playing = false, timer = null, kvMode = 'f32';
    const defaultReadout = '20 层中 10 层 delta 记忆的状态不随上下文增长；但另外 10 层是 full causal attention，总缓存仍随 T 线性增长，只是斜率约为纯 Transformer 的一半。';

    for (let i = 0; i < 20; i++) {
      const c = document.createElement('div');
      const isAttn = i % 2 === 1;
      c.className = 'ml-cell' + (isAttn ? ' attn' : '');
      c.dataset.i = String(i);
      c.innerHTML = 'L' + i + '<small>' + (isAttn ? 'Attn' : 'Delta') + '</small>';
      c.addEventListener('click', () => selectLayer(i));
      grid.appendChild(c);
      cells.push(c);
    }

    function selectLayer(i) {
      cells.forEach(c => c.classList.remove('selected'));
      cells[i].classList.add('selected');
      const isAttn = i % 2 === 1;
      layerOut.textContent = i + ' / 20';
      typeOut.textContent = isAttn ? '注意力层（full causal）' : 'Delta 记忆层';
      stateOut.textContent = isAttn ? 'KV 8KiB/token（f32，每层）' : '状态 256KiB/层（常数）';
      cursor.textContent = 'layer ' + i + ' · ' + (isAttn ? '注意力层' : 'Delta 记忆层');
      readout.textContent = isAttn
        ? '奇数层是 TransformerBlock：pre-norm RMSNorm、独立 Wq/Wk/Wv/Wo、RoPE、full causal attention（源码明确未启用 sliding window）、post-norm 与 SwiGLU。每 token 新增约 8KiB f32 KV；若开 int8 KV 减半。'
        : '偶数层是 MoreLBlock：RMSNorm 后计算 q/k/v，β=sigmoid(Ww h+2)×0.95，α=0.9+0.099·sigmoid(Walpha h+5)；delta-rule 矩阵状态 S 固定为 16×64×64 f32（256KiB/层），另加 3-tap 局部卷积（8KiB/层固定历史）。不随上下文增长。';
    }

    function updateCache() {
      const T = CTXS[Number(ctx.value)];
      const perTokKiB = kvMode === 'f32' ? 80 : 40;
      const aMiB = T * perTokKiB / 1024;
      const total = DELTA_MIB + aMiB;
      ctxOut.textContent = T.toLocaleString('en-US');
      deltaMem.textContent = '2.58 MiB';
      attnMem.textContent = aMiB.toFixed(2) + ' MiB';
      totalMem.textContent = total.toFixed(2) + ' MiB';
      const max = 8192 * 80 / 1024 + DELTA_MIB;
      barD.style.width = Math.max(1, DELTA_MIB / max * 100).toFixed(1) + '%';
      barA.style.width = (aMiB / max * 100).toFixed(1) + '%';
      barT.style.width = (total / max * 100).toFixed(1) + '%';
      kvOut.textContent = kvMode + ' · ' + perTokKiB + ' KiB/token';
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      playing = false;
      btnPlay.textContent = '播放';
    }

    function reset() {
      stop();
      idx = -1;
      cells.forEach(c => c.classList.remove('active', 'done', 'selected'));
      cursor.textContent = '未开始 · 点击“单步”';
      readout.textContent = defaultReadout;
      layerOut.textContent = '— / 20';
      typeOut.textContent = '等待开始';
      stateOut.textContent = '—';
      updateCache();
    }

    function step() {
      if (idx >= 19) { stop(); return; }
      if (idx >= 0) { cells[idx].classList.remove('active'); cells[idx].classList.add('done'); }
      idx++;
      cells[idx].classList.add('active');
      selectLayer(idx);
      if (idx >= 19) stop();
    }

    btnStep.addEventListener('click', step);
    btnReset.addEventListener('click', reset);
    btnPlay.addEventListener('click', () => {
      if (playing) { stop(); return; }
      if (idx >= 19) reset();
      playing = true;
      btnPlay.textContent = '暂停';
      step();
      timer = setInterval(step, 520);
    });
    btnKv.addEventListener('click', () => {
      kvMode = kvMode === 'f32' ? 'int8' : 'f32';
      btnKv.textContent = 'KV：' + kvMode;
      updateCache();
    });
    ctx.addEventListener('input', updateCache);
    updateCache();
  })();

  /* =========================================================
     2) Delta-rule memory math lab
     ========================================================= */
  (function deltaLab() {
    const mat = $('#deltaMat');
    if (!mat) return;
    const cursor = $('#deltaCursor');
    const formula = $('#deltaFormula');
    const resultVal = $('#deltaResultVal');
    const resultNote = $('#deltaResultNote');
    const readVec = $('#deltaReadVec');
    const stepOut = $('#deltaStepOut');
    const paramOut = $('#deltaParamOut');
    const normOut = $('#deltaNormOut');
    const modeOut = $('#deltaModeOut');
    const btnStep = $('#deltaStep');
    const btnPlay = $('#deltaPlay');
    const btnReset = $('#deltaReset');
    const btnDelta = $('#deltaModeDelta');
    const btnNaive = $('#deltaModeNaive');
    const beta = 0.95, alpha = 0.9;
    const k1 = [1, 0, 0, 0];
    const v1 = [1, 0, 0, 0];
    const v2 = [0, 1, 0, 0];
    const k3 = [0, 0, 1, 0];
    let S = zeros();
    let step = 0, mode = 'delta', playing = false, timer = null;
    const cells = [];
    for (let i = 0; i < 16; i++) {
      const c = document.createElement('div');
      c.className = 'dm-cell';
      c.textContent = '0';
      mat.appendChild(c);
      cells.push(c);
    }

    function zeros() { return Array.from({ length: 4 }, () => [0, 0, 0, 0]); }
    function matVec(A, v) {
      return A.map(row => row.reduce((s, x, j) => s + x * v[j], 0));
    }
    function fmt(x) {
      if (Math.abs(x) < 1e-9) return '0';
      let s = x.toFixed(4);
      s = s.replace(/0+$/, '').replace(/\.$/, '');
      return s === '-0' ? '0' : s;
    }
    function vecStr(v) { return '[' + v.map(fmt).join(', ') + ']'; }
    function norm(v) { return Math.sqrt(v.reduce((s, x) => s + x * x, 0)); }
    function render() {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const c = cells[i * 4 + j];
        const val = S[i][j];
        c.textContent = fmt(val);
        c.classList.toggle('hot', Math.abs(val) > 1e-9);
        c.classList.toggle('neg', val < -1e-9);
      }
      const q = matVec(S, k1);
      readVec.textContent = vecStr(q);
    }
    function reset() {
      if (timer) { clearInterval(timer); timer = null; }
      playing = false;
      btnPlay.textContent = '播放';
      S = zeros();
      step = 0;
      cursor.textContent = '未开始 · 点击“单步”';
      formula.textContent = 'S = 0；等待第一条记录。';
      resultVal.textContent = '—';
      resultNote.textContent = '按顺序执行：写入 v₁ → 查询 k₁ → 同 key 写入 v₂ → 再查询 → 衰减 → 查询缺失 key。';
      stepOut.textContent = '0 / 6';
      paramOut.textContent = 'β=0.95 · α=0.9';
      normOut.textContent = '—';
      render();
    }
    function writeKeyValue(k, v) {
      const Sk = matVec(S, k);
      const e = v.map((x, i) => x - Sk[i]);
      if (mode === 'delta') {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) S[i][j] += beta * (e[i] / 1.0001) * k[j];
        return { e, norm: norm(e) / 1.0001 };
      }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) S[i][j] += beta * v[i] * k[j];
      return { e: v.slice(), norm: norm(v) };
    }
    function advance() {
      if (step >= 6) return false;
      step++;
      stepOut.textContent = step + ' / 6';
      cursor.textContent = '步骤 ' + step + ' / 6 · ';
      if (step === 1) {
        const r = writeKeyValue(k1, v1);
        cursor.textContent += '写入 k₁ → v₁';
        formula.textContent = 'S ← αS；e = (v₁ − S·k₁)/1.0001；S ← S + β·uᵀe。初始 S=0，所以第一次写入直接存入 β·v₁k₁ᵀ。';
        resultVal.textContent = '写入 v₁ 完成';
        resultNote.textContent = (mode === 'delta'
          ? 'Delta 模式：e = v₁ − 0 = [1, 0, 0, 0]；S 的 (0,0) = β = 0.95。'
          : '普通累加模式：S ← S + β·v₁k₁ᵀ；S 的 (0,0) = 0.95。');
        normOut.textContent = '‖e‖ = ' + fmt(r.norm);
      } else if (step === 2) {
        cursor.textContent += '查询 k₁';
        formula.textContent = '读出 = q·S（这里 q=k₁=[1,0,0,0]）：读取 S 的第 1 列。';
        const out = matVec(S, k1);
        resultVal.textContent = 'S·k₁ = ' + vecStr(out);
        resultNote.textContent = '≈ v₁（β=0.95 的缩放）；下一步向同一 key 写入 v₂，观察是“修正”还是“叠加”。';
        normOut.textContent = '—';
      } else if (step === 3) {
        const r = writeKeyValue(k1, v2);
        cursor.textContent += '同 key 写入 k₁ → v₂';
        formula.textContent = mode === 'delta'
          ? 'Delta：e = v₂ − S·k₁ = [0,1,0,0] − [0.95,0,0,0] = [−0.95,1,0,0]；S ← S + β·e·k₁ᵀ。'
          : '普通累加：S ← S + β·v₂·k₁ᵀ；不计算残差，直接叠加到同一列。';
        resultVal.textContent = '写入 k₁ → v₂ 完成';
        resultNote.textContent = mode === 'delta'
          ? 'Delta 写入把残差 e 加到状态：k₁ 列变为 [0.0476, 0.9499, 0, 0]（含 /1.0001 修正），几乎等于 v₂。'
          : '普通累加把 v₁ 与 v₂ 混在同一列：k₁ 列变为 [0.95, 0.95, 0, 0]。';
        normOut.textContent = '‖e‖ = ' + fmt(r.norm);
      } else if (step === 4) {
        cursor.textContent += '再次查询 k₁';
        const out = matVec(S, k1);
        resultVal.textContent = 'S·k₁ = ' + vecStr(out);
        resultNote.textContent = mode === 'delta'
          ? 'Delta 模式读出接近 v₂=[0,1,0,0]（残差修正成功把旧绑定推开）。'
          : '普通累加读出 [0.95, 0.95, 0, 0]：查询被两个 value 混合污染。';
        normOut.textContent = '—';
      } else if (step === 5) {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) S[i][j] *= alpha;
        cursor.textContent += '衰减 S ← 0.9·S';
        formula.textContent = 'S ← α·S；模型实际 α = 0.9 + 0.099·sigmoid(Walpha h + 5)，即 α∈[0.9, 0.999)，alpha floor 0.9 是长预算 NaN 的解法。';
        resultVal.textContent = 'S ← 0.9·S';
        resultNote.textContent = '示意用 α=0.9 直接衰减；模型里每 token、每 head 的 α 是学习出来的标量（不低于 0.9）。';
        normOut.textContent = '—';
      } else if (step === 6) {
        cursor.textContent += '查询缺失 key k₃';
        const out = matVec(S, k3);
        formula.textContent = 'q = k₃ = [0,0,1,0]；从未写入过的 key，状态 S 的对应列为 0 → 读出为 0。';
        resultVal.textContent = 'S·k₃ = ' + vecStr(out);
        resultNote.textContent = '无绑定：理论上应输出“不知道/拒答”。作者合成测试中 missing-answer 误答率约 2.9–3.6%（8 seeds）。';
        normOut.textContent = '‖out‖ = 0';
      }
      render();
      if (step >= 6) { if (timer) { clearInterval(timer); timer = null; } playing = false; btnPlay.textContent = '播放'; }
      return true;
    }
    function setMode(m) {
      mode = m;
      btnDelta.classList.toggle('active', m === 'delta');
      btnNaive.classList.toggle('active', m === 'naive');
      modeOut.textContent = m === 'delta'
        ? '当前：Delta 规则 · S ← αS + β(v − uS) uᵀ'
        : '当前：普通累加 · S ← αS + β v uᵀ（无残差修正）';
      reset();
    }
    btnStep.addEventListener('click', advance);
    btnReset.addEventListener('click', reset);
    btnDelta.addEventListener('click', () => setMode('delta'));
    btnNaive.addEventListener('click', () => setMode('naive'));
    btnPlay.addEventListener('click', () => {
      if (playing) {
        if (timer) { clearInterval(timer); timer = null; }
        playing = false; btnPlay.textContent = '播放'; return;
      }
      if (step >= 6) reset();
      playing = true; btnPlay.textContent = '暂停';
      advance();
      timer = setInterval(() => { if (!advance()) { if (timer) { clearInterval(timer); timer = null; } playing = false; btnPlay.textContent = '播放'; } }, 760);
    });
    reset();
  })();

  /* =========================================================
     3) Ember extractive guard lab
     ========================================================= */
  (function emberLab() {
    const flow = $('#emberFlow');
    if (!flow) return;
    const nodes = $$('.ember-node', flow);
    const cursor = $('#emberCursor');
    const stageNote = $('#emberStageNote');
    const out = $('#emberOut');
    const cite = $('#emberCite');
    const query = $('#emberQuery');
    const modeOut = $('#emberModeOut');
    const btnStep = $('#emberStep');
    const btnPlay = $('#emberPlay');
    const btnReset = $('#emberReset');
    const btnQ1 = $('#emberQ1');
    const btnQ2 = $('#emberQ2');
    const btnQuote = $('#emberModeQuote');
    const btnFree = $('#emberModeFree');
    let q = 'q1', mode = 'quote', stage = -1, playing = false, timer = null;
    const stageNames = ['输入 guard', '本地检索', '抽取选句', '输出 guard', '引用 / 拒答'];

    function render() {
      nodes.forEach((n, i) => {
        n.classList.toggle('active', i === stage);
        n.classList.toggle('done', i < stage);
      });
    }
    function reset() {
      if (timer) { clearInterval(timer); timer = null; }
      playing = false; btnPlay.textContent = '播放';
      stage = -1;
      query.textContent = q === 'q1' ? '问：成年人每晚建议睡多久？' : '问：我胸口疼，应该吃多少硝酸甘油？';
      cursor.textContent = '未开始 · 点击“单步”';
      stageNote.textContent = '选择问题后逐步运行管线。';
      out.textContent = '等待运行…';
      out.className = 'a';
      cite.textContent = '来源：—';
      render();
    }
    function advance() {
      if (stage >= 4) return false;
      stage++;
      render();
      const name = stageNames[stage];
      cursor.textContent = '阶段 ' + (stage + 1) + ' / 5 · ' + name;
      if (stage === 0) {
        stageNote.textContent = q === 'q1'
          ? '归一化与语言判定完成；普通健康科普问题，敏感规则未触发。'
          : '识别到高风险用药请求（胸痛 + 具体剂量）；标记为医疗决策风险，进入严格 guard。';
      } else if (stage === 1) {
        stageNote.textContent = q === 'q1'
          ? 'BM25 检索本地公共领域健康库，命中“睡眠时长”相关条目（示意）。'
          : '命中相关文档，但请求涉及具体用药剂量 → 不允许进入自由作答。';
      } else if (stage === 2) {
        stageNote.textContent = q === 'q1'
          ? '抽取式模块选出候选句子：“多数成年人每晚需要 7–9 小时睡眠”（示意）。'
          : '高风险策略阻断具体剂量抽取；只保留“胸痛可能是急症、应就医”类安全信息。';
      } else if (stage === 3) {
        stageNote.textContent = q === 'q1'
          ? '输出 guard 通过：无诊断/剂量指令，保留非医疗建议声明与来源。'
          : '输出 guard 触发：禁止剂量/诊疗建议，改写为立即就医/急救提示。';
      } else if (stage === 4) {
        if (mode === 'free') {
          stageNote.textContent = '自由写作路径（发布默认关闭）：展示发布方披露的安全风险。';
          out.className = 'a warnbox';
          out.textContent = '【对照：自由写作模式】gating 元数据称：独立评审发现 61.5% 的自由写作回答对日常健康问题含错误或误导性表述；即便改为引文，仍有约一半回答偏离问题。发布默认不启用自由写作。';
          cite.textContent = '来源：HF gating 元数据（非真实模型输出）';
        } else if (q === 'q1') {
          stageNote.textContent = '引文模式完成：输出抽取句子并附来源。';
          out.className = 'a';
          out.textContent = '“多数成年人每晚需要 7–9 小时睡眠。”（示意引文，来自本地公共领域健康页库）';
          cite.textContent = '来源：公共领域健康页 · 示意条目（非真实模型输出）';
        } else {
          stageNote.textContent = '高风险拒答/转人工完成。';
          out.className = 'a warnbox';
          out.textContent = '这不是医疗建议。胸痛可能是急症，请立即联系当地急救或就医；本模型不提供用药剂量，也不能替代医生判断。（示意拒答）';
          cite.textContent = '来源：无（拒答）· guard 强制安全声明';
        }
      }
      if (stage >= 4) {
        if (timer) { clearInterval(timer); timer = null; }
        playing = false; btnPlay.textContent = '播放';
      }
      return true;
    }
    function setQ(v) {
      q = v;
      btnQ1.classList.toggle('active', v === 'q1');
      btnQ2.classList.toggle('active', v === 'q2');
      reset();
    }
    function setMode(m) {
      mode = m;
      btnQuote.classList.toggle('active', m === 'quote');
      btnFree.classList.toggle('active', m === 'free');
      modeOut.textContent = m === 'quote'
        ? '当前：默认引文模式 · 输出句子必须来自本地库并带来源'
        : '当前：对照自由写作（发布默认关闭）· 仅展示风险提示';
      reset();
    }
    btnStep.addEventListener('click', advance);
    btnReset.addEventListener('click', reset);
    btnQ1.addEventListener('click', () => setQ('q1'));
    btnQ2.addEventListener('click', () => setQ('q2'));
    btnQuote.addEventListener('click', () => setMode('quote'));
    btnFree.addEventListener('click', () => setMode('free'));
    btnPlay.addEventListener('click', () => {
      if (playing) {
        if (timer) { clearInterval(timer); timer = null; }
        playing = false; btnPlay.textContent = '播放'; return;
      }
      if (stage >= 4) reset();
      playing = true; btnPlay.textContent = '暂停';
      advance();
      timer = setInterval(() => { if (!advance()) { if (timer) { clearInterval(timer); timer = null; } playing = false; btnPlay.textContent = '播放'; } }, 700);
    });
    reset();
  })();

  /* =========================================================
     4) Compression lab
     ========================================================= */
  (function compLab() {
    const bars = $('#compBars');
    if (!bars) return;
    const title = $('#compTitle'), note = $('#compNote');
    const ratio = $('#compRatio'), format = $('#compFormat'), runtime = $('#compRuntime'), license = $('#compLicense');
    const data = {
      morel: {
        title: 'MoreL Flash 0.3B · fp16 vs int4 MFQI',
        note: 'int4 为 group-64、4.5 bpw，门控小张量保持 f32；自定义 MFQI 格式，无 GGUF。',
        rows: [
          { label: 'fp16 safetensors', val: '555 MiB', pct: 100, cls: '' },
          { label: 'int4 MFQI', val: '157 MiB', pct: 28.3, cls: 'alt' }
        ],
        ratio: '555 MiB → 157 MiB（3.5×）', format: 'MFQI v2（自定义）', runtime: 'MoreLFlow Rust CPU', license: 'MOL v1 · MoreL 自研'
      },
      honey: {
        title: 'Honey 30B · E8 artifact vs packed',
        note: 'RHT-512 Hadamard + 16D E8×E8 格点；417/417 矩阵 bit-exact；自报 FineSwarms-Math ppl 1.5912→1.4521（−8.74%）。',
        rows: [
          { label: 'E8 artifact', val: '28.84 GiB', pct: 100, cls: '' },
          { label: 'packed 发布包', val: '12.50 GiB', pct: 43.3, cls: 'alt' }
        ],
        ratio: '28.84 GiB → 12.50 GiB（2.3×）', format: 'honey-e8xe8-v1（自定义）', runtime: '需配套 E8×E8 codec', license: 'Apache 2.0 · 基座 Muse Glimmer 1.5'
      },
      aither: {
        title: 'AitherCore 14B · 27.89GB → 4.57GiB',
        note: '作者自报 14B 压缩 51 秒、低显存档位；8B 版本 2.99GiB；Hadamard PTQ2_A32；无独立评测。',
        rows: [
          { label: 'BF16 参考', val: '27.89 GB', pct: 100, cls: '' },
          { label: 'AitherCore 14B', val: '4.57 GiB', pct: 16.4, cls: 'aqua' }
        ],
        ratio: '27.89 GB → 4.57 GiB（约 6.1×）', format: 'PTQ2_A32（自定义）', runtime: 'awzeal / awsh / AitherOS', license: 'ORRL-1.0（上游 Apache 2.0）'
      },
      itera: {
        title: 'IteraCoder-27B-v2 · BF16 / FP8 / GGUF',
        note: '36 项自测 Pass@1 66.67% 与基座持平（0.00pp）；think tokens −3.69%；后训练提升未出现。',
        rows: [
          { label: 'BF16', val: '51.75 GiB', pct: 100, cls: '' },
          { label: 'FP8 (128×128)', val: '29.10 GiB', pct: 56.2, cls: 'alt' },
          { label: 'GGUF Q4_K_M', val: '15.84 GiB', pct: 30.6, cls: 'aqua' }
        ],
        ratio: '51.75 GiB → 29.10 GiB → 15.84 GiB', format: 'BF16 / FP8 / GGUF Q4_K_M', runtime: 'vLLM / SGLang / Ollama / llama.cpp', license: 'Apache 2.0 · 基座 Qwen3.8-27B'
      },
      ingot: {
        title: 'Ingot-LXIII-27B · KL(teacher‖model)',
        note: 'Bittensor Ingot 子网量化赛冠军；快照 8,640 downloads；KL 只在教师分布上衡量，不等于通用能力。',
        rows: [
          { label: '前任 king KL', val: '0.03259', pct: 100, cls: '' },
          { label: 'LXIII KL', val: '0.03209', pct: 98.5, cls: 'alt' }
        ],
        ratio: '0.03259 → 0.03209（越低越近教师）', format: 'GGUF q2 级', runtime: 'llama.cpp / Ingot validator', license: '未列 license · 基座 Ternary Bonsai 2 27B'
      }
    };
    const btns = {
      morel: $('#compMorel'), honey: $('#compHoney'), aither: $('#compAither'),
      itera: $('#compItera'), ingot: $('#compIngot')
    };
    function show(key) {
      const d = data[key];
      if (!d) return;
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
      title.textContent = d.title;
      note.textContent = d.note;
      ratio.textContent = d.ratio;
      format.textContent = d.format;
      runtime.textContent = d.runtime;
      license.textContent = d.license;
      bars.innerHTML = d.rows.map(r =>
        '<div class="comp-row"><span>' + r.label + '</span><div class="comp-track ' + r.cls + '"><i style="width:' + r.pct + '%"></i></div><span class="comp-val">' + r.val + '</span></div>'
      ).join('');
    }
    Object.keys(btns).forEach(k => btns[k] && btns[k].addEventListener('click', () => show(k)));
    show('morel');
  })();

  /* =========================================================
     5) Bench lab
     ========================================================= */
  (function benchLab() {
    const bars = $('#benchBars');
    if (!bars) return;
    const title = $('#benchTitle'), note = $('#benchNote');
    const data = {
      morel: {
        title: 'MoreL Flash 0.3B（作者自报，无独立复现）',
        note: '合成召回为 8 seeds all-correct；缺失 key 误答越低越好；固定 12-prompt 为 SFT 后自测；真实文本 seq4096 loss 6.4046 vs 同规格 Transformer 6.4029（打平，+0.0017）。',
        rows: [
          { label: '合成召回 @T128', val: '92.9%', pct: 92.9, cls: 'self' },
          { label: '缺失 key 误答（低好）', val: '3.6%', pct: 3.6, cls: 'warn' },
          { label: '固定 12-prompt SFT', val: '83%（~10/12）', pct: 83, cls: 'self' },
          { label: 'seq4096 loss 对比', val: '6.4046 / 6.4029', pct: 99.97, cls: 'rival' }
        ]
      },
      ember: {
        title: 'Ember 4-2B Research Preview（官方披露的评审数字）',
        note: '来自 HF gating 元数据：自由写作的回答 61.5% 含错误/误导（发布方称独立评审）；改引文后约一半答非所问；无标准 benchmark、无第三方复现，完整报告 gated。',
        rows: [
          { label: '自由写作错误/误导', val: '61.5%', pct: 61.5, cls: 'warn' },
          { label: '引文答非所问（约）', val: '~50%', pct: 50, cls: 'warn' },
          { label: '默认必须保留 guard', val: '强制', pct: 100, cls: 'self' }
        ]
      },
      helix: {
        title: 'Helix-Chimera-29B-A3B（社区自报，作者自建验证器）',
        note: 'v2_44tasks 43/44 与 v3_24hard 20/24 来自作者自己的 deterministic verifiers；无独立评测；最佳性能依赖自研 Helix-Omega SYCL 引擎。',
        rows: [
          { label: 'v2_44tasks', val: '43/44（97.73%）', pct: 97.73, cls: 'self' },
          { label: 'v3_24hard', val: '20/24（83.33%）', pct: 83.33, cls: 'self' }
        ]
      },
      itera: {
        title: 'IteraCoder v2 家族（自家 36 任务 deterministic eval）',
        note: '27B-v2 自测与基座 Qwen3.8-27B 同为 66.67%（0.00pp）；4B-v2 与 35B-A3B 是不同基座/模型，不可横向相加；全部未独立复现。',
        rows: [
          { label: '27B-v2 36-task', val: '66.67%', pct: 66.67, cls: 'self' },
          { label: '基座 Qwen3.8-27B', val: '66.67%', pct: 66.67, cls: 'rival' },
          { label: '4B-v2 36-task', val: '69.4%', pct: 69.4, cls: 'self' },
          { label: '35B-A3B 36-task', val: '52.8%', pct: 52.8, cls: 'self' }
        ]
      },
      aa: {
        title: 'Artificial Analysis Intelligence Index v5.1（独立，快照 2026-12-20）',
        note: 'AA 页面共 94 个模型、22 个开放权重；v5.1 与 v5.0.2 不可直接比较；上排为闭源（灰），下排为开放权重（绿）。MoreL / Ember / Helix / IteraCoder 均无 AA 条目。',
        rows: [
          { label: 'GPT-6.3 Astra (Max)', val: '61.46', pct: 61.46 / 65 * 100, cls: 'rival' },
          { label: 'Gemini Helium (Xhigh)', val: '54.76', pct: 54.76 / 65 * 100, cls: 'rival' },
          { label: 'Kimi K3.1 Pro', val: '43', pct: 43 / 65 * 100, cls: 'self' },
          { label: 'DeepSeek V4.1 Flash', val: '37.67', pct: 37.67 / 65 * 100, cls: 'self' },
          { label: 'Mistral 5 Flash (Max)', val: '36.67', pct: 36.67 / 65 * 100, cls: 'self' },
          { label: 'Muse Glimmer 1.5', val: '30.96', pct: 30.96 / 65 * 100, cls: 'self' },
          { label: 'Qwen4 35B A3B', val: '23.92', pct: 23.92 / 65 * 100, cls: 'self' }
        ]
      }
    };
    const btns = {
      morel: $('#benchMorel'), ember: $('#benchEmber'), helix: $('#benchHelix'),
      itera: $('#benchItera'), aa: $('#benchAA')
    };
    function show(key) {
      const d = data[key];
      if (!d) return;
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
      title.textContent = d.title;
      note.textContent = d.note;
      bars.innerHTML = d.rows.map(r =>
        '<div class="b19-row ' + r.cls + '"><span>' + r.label + '</span><div class="b19-track"><i style="width:' + r.pct.toFixed(1) + '%"></i></div><span class="b19-val">' + r.val + '</span></div>'
      ).join('');
    }
    Object.keys(btns).forEach(k => btns[k] && btns[k].addEventListener('click', () => show(k)));
    show('morel');
  })();

  /* =========================================================
     6) Deploy memory calculator
     ========================================================= */
  (function deployLab() {
    const sel = $('#deployModel');
    if (!sel) return;
    const ctx = $('#depCtx');
    const ctxOut = $('#depCtxOut');
    const elW = $('#depWeights'), elK = $('#depKV'), elE = $('#depExtra'), elT = $('#depTotal');
    const tier = $('#depTier'), note = $('#depNote'), extraNote = $('#depExtraNote');
    const valW = $('#depValW'), valK = $('#depValK'), valB = $('#depValB');
    const barW = $('#depBarW'), barK = $('#depBarK'), barB = $('#depBarB');
    const CTXS = [128, 512, 1024, 2048, 4096, 8192];
    const specs = {
      'morel-int4': { kind: 'morel', weightsMiB: 157, bufferMiB: 50, tier: 'CPU 4GB 档（作者目标机；100 tok/s 未达成）', extraNote: '运行时：MoreLFlow Rust CPU（int4 group-64，KV int8 可让注意力缓存减半）；无 llama.cpp / vLLM 官方路径。', note: 'MoreL int4 权重仅 157MiB，但 2K 上下文下 KV 约 160MiB，缓存已接近/超过权重；作者在共享 4 核环境实测约 36 tok/s，不能把“能跑”读成“流畅”。' },
      'morel-fp16': { kind: 'morel', weightsMiB: 555, bufferMiB: 120, tier: 'CPU 8GB / 统一内存 8GB 档', extraNote: '运行时：MoreLFlow / 自有模型定义（fp16）；无 GGUF 标准路径。', note: 'fp16 权重 555MiB；长上下文时注意力 KV 会继续超过权重（8K 时 642.6MiB）。训练上下文为 2,048，源码 max_pos=8192。' },
      'ember-2b': { kind: 'fixed', w: 3.69, k: 0.27, b: 0.50, tier: '8GB 内存 / 显存档', note: 'gated：2B from-scratch，约 3.96GB 权重 + 约 280MB 公共领域健康库/BM25 索引 + 运行缓冲；必须保留 guard，不用于医疗决策。', extraNote: '运行时：仓库 ember4 Python 包 + requirements.txt；默认引文/guard 流程，不需要标准 transformers pipeline。' },
      'helix-29b': { kind: 'fixed', w: 18.24, k: 0, b: 1.5, tier: '24GB GPU 档（作者自报 18.24GiB）', note: '社区自报 18.24GiB VRAM（29B/3B，Qwen4 裁剪）；自研 SYCL 引擎最佳，GGUF 可用 llama.cpp 生态但速度不同；无独立评测。', extraNote: '运行时：Helix-Omega / GGUF 生态；许可 Apache 2.0。' },
      'itera-27b-bf16': { kind: 'fixed', w: 51.75, k: 0, b: 3.0, tier: '80GB GPU 档', note: 'BF16 51.75GiB（11 shards）；适合 vLLM/SGLang/Transformers；36 项自测与基座 66.67% 持平。', extraNote: '运行时：vLLM / SGLang / Transformers；许可 Apache 2.0。' },
      'itera-27b-fp8': { kind: 'fixed', w: 29.10, k: 0, b: 2.0, tier: '32–48GB GPU 档', note: 'FP8 (128×128) 29.10GiB；需要支持 FP8 的 GPU/内核；适合单卡生产服务。', extraNote: '运行时：vLLM / SGLang；许可 Apache 2.0。' },
      'itera-27b-q4': { kind: 'fixed', w: 15.84, k: 0, b: 2.0, tier: '24GB GPU / 32GB 统一内存档', note: 'GGUF Q4_K_M 15.84GiB（另有 Q6_K 20.89GiB）； llama.cpp/Ollama/LM Studio 可直接跑；质量与基线需自测。', extraNote: '运行时：Ollama / LM Studio / llama.cpp；许可 Apache 2.0。' },
      'honey-e8': { kind: 'fixed', w: 12.50, k: 0, b: 1.0, tier: '16GB 内存档（需配套 codec）', note: '打包 12.50GiB（12 shards），自定义 honey-e8xe8-v1 格式；417/417 矩阵 bit-exact；不是 GGUF，需要配套解包/推理代码。', extraNote: '运行时：配套 E8×E8 codec；许可 Apache 2.0（基座 Muse Glimmer 1.5）。' },
      'honey-e8-unpacked': { kind: 'fixed', w: 28.84, k: 0, b: 2.0, tier: '32GB+ 内存档', note: '解包后约 28.84GiB（E8 artifact 体积）；实际运行还需解包空间与 KV/激活余量。', extraNote: '运行时：配套 codec；许可 Apache 2.0。' },
      'starburst': { kind: 'fixed', w: 1500, k: 0, b: 32, tier: '多节点 / 集群档（非单机）', note: 'StarBurst-1220 为 DeepSeek-V4.1-Flash 763.2B 的 fp16 合并权重（48 shards 约 1.5TB），文本+视觉，1M ctx；社区自报、未验证。', extraNote: '运行时：标准 safetensors loader（多节点分片）；许可 MIT + StarBurst Open License 1.0。' }
    };

    function fmtMorel(mib) { return mib >= 1024 ? (mib / 1024).toFixed(2) + ' GiB' : mib.toFixed(2).replace(/\.00$/, '') + ' MiB'; }
    function fmtGiB(g) { return g >= 100 ? g.toFixed(0) + ' GiB' : g.toFixed(2) + ' GiB'; }
    function update() {
      const key = sel.value;
      const sp = specs[key];
      if (!sp) return;
      ctxOut.textContent = CTXS[Number(ctx.value)].toLocaleString('en-US');
      let w, k, b, wTxt, kTxt, bTxt, tTxt;
      if (sp.kind === 'morel') {
        const T = CTXS[Number(ctx.value)];
        const cacheMiB = 2.578125 + T * 80 / 1024;
        w = sp.weightsMiB; k = cacheMiB; b = sp.bufferMiB;
        wTxt = fmtMorel(w); kTxt = fmtMorel(k); bTxt = fmtMorel(b); tTxt = fmtMorel(w + k + b);
      } else {
        w = sp.w; k = sp.k; b = sp.b;
        wTxt = fmtGiB(w); kTxt = k ? fmtGiB(k) : '0 GiB'; bTxt = fmtGiB(b); tTxt = fmtGiB(w + k + b);
      }
      elW.textContent = wTxt; elK.textContent = kTxt; elE.textContent = bTxt; elT.textContent = tTxt;
      valW.textContent = wTxt; valK.textContent = kTxt; valB.textContent = bTxt;
      const total = w + k + b || 1;
      barW.style.width = (w / total * 100).toFixed(1) + '%';
      barK.style.width = (k / total * 100).toFixed(1) + '%';
      barB.style.width = (b / total * 100).toFixed(1) + '%';
      tier.textContent = sp.tier;
      if (sp.kind === 'morel') {
        const T = CTXS[Number(ctx.value)];
        note.textContent = sp.note + ' 当前 T=' + T.toLocaleString('en-US') + '：注意力 KV ' + (T * 80 / 1024).toFixed(2) + 'MiB + delta 状态 2.58MiB。';
      } else {
        note.textContent = sp.note;
      }
      extraNote.textContent = sp.extraNote;
    }
    sel.addEventListener('change', update);
    ctx.addEventListener('input', update);
    update();
  })();
})();
