(function () {
  'use strict';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const fmtInt = (n) => Number(n).toLocaleString('en-US');
  const round2 = (n) => Math.round(n * 100) / 100;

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
    }, { threshold: 0.05, rootMargin: '0px 0px -30px 0px' });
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
     GPT-Ada: GDPx / safety bars
     ========================================================= */
  (function gdpLab() {
    const bars = $('#gdpBars');
    if (!bars) return;
    const title = $('#gdpTitle');
    const note = $('#gdpNote');
    const btns = { comp: $('#gdpComp'), chip: $('#gdpChip'), cyber: $('#gdpCyber'), self: $('#gdpSelf') };
    const sets = {
      comp: {
        title: 'SemiAnalysis GDPx 综合（12-20/21 更新，外部榜）',
        note: 'GPT-Ada 以 33.6% 登顶，GPT-6.3 Astra 29.3%，Claude Fable 5.2 16.4%；开放权重最高为 DeepSeek V4.1 Flash 1214 的 6.5%（Kimi K3.1 Pro 6.3%）。官方博客另给的 37.1 / 15.6 是芯片设计子项，不是这一列的综合分。',
        items: [
          { label: 'GPT-Ada', val: 33.6, disp: '33.6%', cls: 'self' },
          { label: 'GPT-6.3 Astra', val: 29.3, disp: '29.3%', cls: 'rival' },
          { label: 'Claude Fable 5.2', val: 16.4, disp: '16.4%', cls: 'rival' },
          { label: 'Claude Opus 5.5', val: 11.9, disp: '11.9%', cls: 'rival' },
          { label: 'GPT-6.2 Sol', val: 11.5, disp: '11.5%', cls: 'rival' },
          { label: 'Gemini 4 Neon', val: 10.1, disp: '10.1%', cls: 'rival' },
          { label: 'Qwen 4 Max', val: 7.4, disp: '7.4%', cls: 'rival' },
          { label: 'DeepSeek V4.1 Flash 1214', val: 6.5, disp: '6.5%', cls: 'self' },
          { label: 'Kimi K3.1 Pro', val: 6.3, disp: '6.3%', cls: 'self' }
        ],
        max: 33.6
      },
      chip: {
        title: 'GDPx 芯片设计子项（OpenAI 官方博客口径）',
        note: 'OpenAI 称 GPT-Ada 在芯片设计子项得 37.1（Persistent mode），Claude Fable 5.2 得 15.6（Max reasoning）。两者设置不同、对照是 Fable 而非 Opus 5.5；SemiAnalysis 还称 GPT-Ada 因网络安全拒答偏严被压低分数。',
        items: [
          { label: 'GPT-Ada（Persistent）', val: 37.1, disp: '37.1', cls: 'self' },
          { label: 'Claude Fable 5.2（Max）', val: 15.6, disp: '15.6', cls: 'rival' }
        ],
        max: 37.1
      },
      cyber: {
        title: '网络安全评测（GPT-Ada 系统卡，越高越强）',
        note: 'SEC-Bench Pro 91.44% vs Astra 89.89%；ExploitBench V8 两者均 100%；Chrome renderer 任意代码执行 95.0% vs 90.0%。OpenAI 据此把 GPT-Ada 的网络安全定为 Critical 阈值，只通过邀请制企业预览部署。',
        items: [
          { label: 'GPT-Ada · SEC-Bench Pro', val: 91.44, disp: '91.44%', cls: 'self' },
          { label: 'Astra · SEC-Bench Pro', val: 89.89, disp: '89.89%', cls: 'rival' },
          { label: 'GPT-Ada · ExploitBench V8', val: 100, disp: '100%', cls: 'self' },
          { label: 'Astra · ExploitBench V8', val: 100, disp: '100%', cls: 'rival' },
          { label: 'GPT-Ada · Chrome internal', val: 95.0, disp: '95.0%', cls: 'self' },
          { label: 'Astra · Chrome internal', val: 90.0, disp: '90.0%', cls: 'rival' }
        ],
        max: 100
      },
      self: {
        title: 'AI 自我改进评测（GPT-Ada 系统卡）',
        note: 'KernelGen 1P 95.19% vs 90.04%；NanoGPT 训练时间节省 94.63% vs 89.43%（人类最佳 72.38%）；PostTrainBench Lite 84.35% vs 73.22%；MLE-Bench Revised 97.33 vs 97.54（略低于 Astra）。整体评为 High 阈值。',
        items: [
          { label: 'GPT-Ada · KernelGen 1P', val: 95.19, disp: '95.19%', cls: 'self' },
          { label: 'Astra · KernelGen 1P', val: 90.04, disp: '90.04%', cls: 'rival' },
          { label: 'GPT-Ada · NanoGPT 省时', val: 94.63, disp: '94.63%', cls: 'self' },
          { label: 'Astra · NanoGPT 省时', val: 89.43, disp: '89.43%', cls: 'rival' },
          { label: 'GPT-Ada · PostTrainBench', val: 84.35, disp: '84.35%', cls: 'self' },
          { label: 'Astra · PostTrainBench', val: 73.22, disp: '73.22%', cls: 'rival' },
          { label: 'GPT-Ada · MLE-Bench Rev.', val: 97.33, disp: '97.33', cls: 'self' },
          { label: 'Astra · MLE-Bench Rev.', val: 97.54, disp: '97.54', cls: 'rival' }
        ],
        max: 100
      }
    };
    function render(key) {
      const s = sets[key];
      if (!s) return;
      title.textContent = s.title;
      note.textContent = s.note;
      bars.innerHTML = '';
      s.items.forEach(it => {
        const row = document.createElement('div');
        row.className = 'b19-row ' + (it.cls || '');
        const lab = document.createElement('span');
        lab.textContent = it.label;
        const track = document.createElement('div');
        track.className = 'b19-track';
        const fill = document.createElement('i');
        fill.style.width = Math.max(0, Math.min(100, it.val / s.max * 100)).toFixed(1) + '%';
        track.appendChild(fill);
        const val = document.createElement('span');
        val.className = 'b19-val';
        val.textContent = it.disp;
        row.appendChild(lab); row.appendChild(track); row.appendChild(val);
        bars.appendChild(row);
      });
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
    }
    Object.keys(btns).forEach(k => btns[k] && btns[k].addEventListener('click', () => render(k)));
    render('comp');
  })();

  /* =========================================================
     GPT-Ada: RISC-V 7-step flow
     ========================================================= */
  (function riscvLab() {
    const flow = $('#riscvFlow');
    if (!flow) return;
    const nodes = $$('.flow-node', flow);
    const cursor = $('#riscvCursor');
    const readout = $('#riscvReadout');
    const detail = $('#riscvDetail');
    const stepOut = $('#riscvStepOut');
    const btnStep = $('#riscvStep'), btnPlay = $('#riscvPlay'), btnReset = $('#riscvReset');
    const stages = [
      { t: '规格', d: '输入是一份书面规格：64 位 RV64GC、乱序执行、固定芯片面积上限，目标是在 held-out workload 上超过参考乱序核；微架构由模型自行决定。', c: 'step 1 / 7 · 规格' },
      { t: '微架构 / RTL', d: '模型自行选择微架构并编写 RTL 代码实现；人类没有给出微架构模板。这是“从零设计”与“改现成设计”的分界。', c: 'step 2 / 7 · 微架构 / RTL' },
      { t: 'EDA 检查', d: '用电子设计自动化（EDA）工具检查设计的功能与估计性能：综合、时序、面积、吞吐估算，筛掉不满足约束的设计。', c: 'step 3 / 7 · EDA 检查' },
      { t: 'Spike 模拟', d: '在模拟中把设计行为与 Spike（RISC-V 参考模拟器）逐项比对；官方演示称生成的核心能在模拟中启动 Linux 并通过内存测试。', c: 'step 4 / 7 · Spike 模拟' },
      { t: '通过判定', d: '在 maximum reasoning effort 下，90% 的生成设计同时满足三项条件（正确执行 RV64GC、面积约束、性能超过参考核），并在每个 held-out workload 上胜出。', c: 'step 5 / 7 · 通过判定' },
      { t: '吞吐估算', d: '估算吞吐 = 模拟中每周期指令数（IPC）× 估算最高时钟频率。通过设计平均为参考核的 5.0×；GPT-6.3 Astra 为 2.1×，GPT-6.2 Astra 为 1.6×。', c: 'step 6 / 7 · 吞吐估算' },
      { t: '边界条件', d: '这是模拟与 EDA 估算，不是流片实测；GDPx 对照用了不同的 reasoning 设置（GPT-Ada Persistent vs Claude Fable 5.2 Max），且原文只给了芯片设计子项 37.1 vs 15.6，综合榜是 33.6% vs 16.4%。', c: 'step 7 / 7 · 边界条件' }
    ];
    let idx = -1, playing = false, timer = null;
    function render() {
      nodes.forEach((n, i) => {
        n.classList.toggle('active', i === idx);
        n.classList.toggle('done', idx >= 0 && i < idx);
      });
      if (idx < 0) {
        cursor.textContent = '未开始 · 点击“单步”';
        readout.textContent = '先用“单步”理解流程，再点“播放”自动走完。第 7 步会标出哪些数字是官方估计而非实测。';
        detail.textContent = '点击“单步”开始；每一步会解释该环节实际上测了什么。';
        stepOut.textContent = '0 / 7';
      } else {
        const s = stages[idx];
        cursor.textContent = s.c;
        readout.textContent = s.d;
        detail.textContent = s.t + '：' + s.d;
        stepOut.textContent = (idx + 1) + ' / 7';
      }
    }
    function stopPlay() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      btnPlay.textContent = '播放';
    }
    function advance() {
      if (idx < stages.length - 1) idx += 1;
      render();
      if (idx >= stages.length - 1) stopPlay();
    }
    btnStep.addEventListener('click', () => { stopPlay(); advance(); });
    btnPlay.addEventListener('click', () => {
      if (playing) { stopPlay(); return; }
      if (idx >= stages.length - 1) idx = -1;
      playing = true;
      btnPlay.textContent = '暂停';
      advance();
      timer = setInterval(advance, 1100);
    });
    btnReset.addEventListener('click', () => { stopPlay(); idx = -1; render(); });
    render();
  })();

  /* =========================================================
     Sage: 64-layer hybrid stack + memory
     ========================================================= */
  (function sageLab() {
    const grid = $('#sageGrid');
    if (!grid) return;
    const layerOut = $('#sageLayerOut');
    const layerNote = $('#sageLayerNote');
    const ctx = $('#sageCtx'), ctxOut = $('#sageCtxOut');
    const kvBtn = $('#sageKvBtn'), resetBtn = $('#sageReset');
    const kvMem = $('#sageKvMem'), weightsEl = $('#sageWeights'), totalEl = $('#sageTotal');
    const kvOut = $('#sageKvOut'), fit = $('#sageFit');
    const barKv = $('#sageBarKv'), barW = $('#sageBarW'), barT = $('#sageBarTotal');
    const CTXS = [131072, 262144, 524288];
    const W = 51.75, STATE = 0.14, BUF = 2.0;
    let selected = -1, kvMode = 'fp8';
    const cells = [];
    for (let i = 0; i < 64; i++) {
      const full = (i + 1) % 4 === 0;
      const c = document.createElement('div');
      c.className = 'sage-cell' + (full ? ' full' : '');
      c.dataset.i = String(i);
      c.textContent = 'L' + i;
      c.title = 'layer ' + i + ' · ' + (full ? '全注意力' : '线性注意力');
      c.addEventListener('click', () => select(i));
      grid.appendChild(c);
      cells.push(c);
    }
    function select(i) {
      selected = i;
      cells.forEach((c, j) => c.classList.toggle('selected', j === i));
      const full = (i + 1) % 4 === 0;
      layerOut.textContent = 'layer ' + i + ' · ' + (full ? '全注意力（16 层之一）' : '线性注意力（48 层之一）');
      layerNote.textContent = full
        ? '全注意力层：保留完整 KV，按 4 KV heads × 256 head_dim 估算 4KiB/token/层（BF16）；16 层共 64KiB/token。支持完整上下文检索，但 KV 随 T 线性增长；MTP/EAGLE 投机可降低解码步数。'
        : '线性注意力层（Gated DeltaNet 式）：用常数大小的递推状态保存历史，不随上下文增长；48 层合计约 144MiB（f32 近似）。它压缩长上下文成本，但精确检索仍依赖每 4 层一次的全注意力。';
    }
    function updateMem() {
      const T = CTXS[Number(ctx.value)];
      ctxOut.textContent = fmtInt(T);
      const perKiB = kvMode === 'fp8' ? 32 : 64;
      const kv = round2(T * perKiB / (1024 * 1024));
      const total = round2(W + STATE + kv + BUF);
      kvMem.textContent = kv.toFixed(2) + ' GiB';
      weightsEl.textContent = W.toFixed(2) + ' GiB';
      totalEl.textContent = total.toFixed(2) + ' GiB';
      kvOut.textContent = (kvMode === 'fp8' ? 'FP8' : 'BF16') + ' · ' + perKiB + ' KiB/token';
      const scale = 90;
      barKv.style.width = Math.min(100, kv / scale * 100).toFixed(1) + '%';
      barW.style.width = Math.min(100, W / scale * 100).toFixed(1) + '%';
      barT.style.width = Math.min(100, total / scale * 100).toFixed(1) + '%';
      if (total > 80) fit.textContent = '超过 80GB 档（约 ' + total.toFixed(1) + 'GiB）→ 多卡 / 更大显存';
      else if (total > 72) fit.textContent = '80GB 档很紧（约 ' + total.toFixed(1) + 'GiB）';
      else fit.textContent = '80GB 档可放（约 ' + total.toFixed(1) + 'GiB）';
    }
    ctx.addEventListener('input', updateMem);
    kvBtn.addEventListener('click', () => {
      kvMode = kvMode === 'fp8' ? 'bf16' : 'fp8';
      kvBtn.textContent = 'KV：' + (kvMode === 'fp8' ? 'FP8' : 'BF16');
      updateMem();
    });
    resetBtn.addEventListener('click', () => {
      selected = -1;
      cells.forEach(c => c.classList.remove('selected'));
      ctx.value = '1';
      kvMode = 'fp8';
      kvBtn.textContent = 'KV：FP8';
      layerOut.textContent = '点击任意层查看类型';
      layerNote.textContent = '48 层线性注意力用常数状态保存历史（类似 Gated DeltaNet），16 层全注意力保留完整 KV；262K 原生上下文，YaRN×2 到 524K。混合架构把长上下文 KV 成本压到“纯 64 层全注意力”的 1/4，但线性状态本身也占约 144MiB。';
      updateMem();
    });
    updateMem();
  })();

  /* =========================================================
     Sage: orchestration + verification
     ========================================================= */
  (function sageSpawnLab() {
    const btn = $('#sageSpawn');
    if (!btn) return;
    const verifyBtn = $('#sageVerify'), resetBtn = $('#sageSubReset');
    const subs = $$('#sageSubs .sage-sub');
    const title = $('#sageSubTitle'), out = $('#sageSubOut');
    const tag = $('#sageOrch .so-tags span:nth-child(2)');
    let spawned = 0, verify = false;
    function render() {
      subs.forEach((s, i) => {
        const on = i < spawned;
        s.classList.toggle('on', on);
        const span = s.querySelector('span');
        if (on) {
          span.textContent = '独立上下文 · ≤20 轮';
          if (!s.querySelector('.ret')) {
            const ret = document.createElement('span');
            ret.className = 'ret';
            ret.textContent = 'answer/status/evidence';
            s.appendChild(ret);
          }
        } else {
          span.textContent = '等待派发';
          const ret = s.querySelector('.ret');
          if (ret) ret.remove();
        }
      });
      btn.textContent = spawned >= 5 ? '已满 5 / 5' : '派发子任务（' + spawned + ' / 5）';
      verifyBtn.classList.toggle('active', verify);
      verifyBtn.textContent = verify ? 'Verification Mode：开' : '开启 Verification Mode';
      if (tag) tag.textContent = 'verification: ' + (verify ? 'on' : 'off');
      title.textContent = '已派发 ' + spawned + ' 个并行子任务' + (verify ? ' · Verification Mode 已开启' : '');
      let msg = spawned === 0
        ? '点击“派发子任务”逐个创建并行子代理；每个子代理只能看到主模型写入的 task/context/expected_output，看不到主对话。返回字段：answer、status、evidence、unresolved_issues。'
        : '主模型一次最多派发 5 个独立子任务；每个子代理独立上下文（默认最多 20 轮），可继承主工具或用 subagent_tools 限制工具集。子代理返回 JSON，主模型按原顺序合并。';
      if (verify) msg += ' Verification Mode 会把验证协议触发器追加到 system message 末尾，模型在 reasoning_content 内自检；system 消息不能为空，参数必须是 JSON 布尔 true。';
      out.textContent = msg;
    }
    btn.addEventListener('click', () => { if (spawned < 5) { spawned += 1; render(); } });
    verifyBtn.addEventListener('click', () => { verify = !verify; render(); });
    resetBtn.addEventListener('click', () => { spawned = 0; verify = false; render(); });
    render();
  })();

  /* =========================================================
     ZDTaichu: pipeline + resolution + closed loop
     ========================================================= */
  (function zdtLab() {
    const flow = $('#zdtFlow');
    if (!flow) return;
    const nodes = $$('.flow-node', flow);
    const cursor = $('#zdtCursor'), readout = $('#zdtReadout'), stepOut = $('#zdtStepOut');
    const btnStep = $('#zdtStep'), btnPlay = $('#zdtPlay'), btnReset = $('#zdtReset');
    const stages = [
      { t: '输入', d: '接收文本、单/多视角图像与短时视频；图像/视频先进入动态分辨率处理器，文本进入 Qwen3.5 分词器（词表 248,320）。', c: 'step 1 / 6 · 输入' },
      { t: '视觉编码', d: 'C-RADIOv4-H（约 654M 参数，patch 16）按动态分辨率切 patch（每图 1,024–13,312 个），提取高分辨率空间特征；去掉 class token。', c: 'step 2 / 6 · C-RADIOv4-H 视觉编码' },
      { t: 'Pixel Shuffle', d: '2×2 pixel shuffle（downsample_ratio 0.5）把 4 个 patch 的 1280 维特征拼成 1 个 5,120 维视觉 token，token 数变为 patch 数 1/4。', c: 'step 3 / 6 · Pixel Shuffle 压缩' },
      { t: 'MLP 投影', d: 'RMSNorm → Linear 5,120→20,480 → SquaredReLU → Linear 20,480→2,560，把视觉 token 注入 Qwen3.5 的 &lt;image_pad&gt; 占位符位置（共 157M 参数）。', c: 'step 4 / 6 · MLP 投影' },
      { t: 'Qwen3.5 解码', d: '32 层混合解码器（24 线性注意力 + 8 全注意力，mRoPE，256K 上下文）联合建模空间位置、指令、工具与历史，输出推理、计划或可执行 Python 控制代码。', c: 'step 5 / 6 · Qwen3.5 解码' },
      { t: 'PyRUA 执行', d: '生成代码经 PyRUA 调用 VLA 技能（如 LingBot-VLA）或直接 EEF 控制；执行后读取视觉反馈，若失败则按条件分支重抓/回撤/切换控制方式，形成闭环。', c: 'step 6 / 6 · PyRUA 执行与闭环' }
    ];
    let idx = -1, playing = false, timer = null;
    function render() {
      nodes.forEach((n, i) => {
        n.classList.toggle('active', i === idx);
        n.classList.toggle('done', idx >= 0 && i < idx);
      });
      if (idx < 0) {
        cursor.textContent = '未开始 · 点击“单步”';
        readout.textContent = '先用单步理解 6 个阶段；第 6 步会展示 PyRUA 如何执行生成的代码并把执行结果作为下一轮观测。';
        stepOut.textContent = '0 / 6';
      } else {
        const s = stages[idx];
        cursor.textContent = s.c;
        readout.textContent = s.d.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        stepOut.textContent = (idx + 1) + ' / 6';
      }
    }
    function stopPlay() { playing = false; if (timer) { clearInterval(timer); timer = null; } btnPlay.textContent = '播放'; }
    function advance() {
      if (idx < stages.length - 1) idx += 1;
      render();
      if (idx >= stages.length - 1) stopPlay();
    }
    btnStep.addEventListener('click', () => { stopPlay(); advance(); });
    btnPlay.addEventListener('click', () => {
      if (playing) { stopPlay(); return; }
      if (idx >= stages.length - 1) idx = -1;
      playing = true; btnPlay.textContent = '暂停'; advance();
      timer = setInterval(advance, 1000);
    });
    btnReset.addEventListener('click', () => { stopPlay(); idx = -1; render(); });
    render();

    // resolution calculator
    const res = $('#zdtRes'), resOut = $('#zdtResOut'), patchOut = $('#zdtPatchOut'), tokOut = $('#zdtTokOut');
    const SIZES = [512, 768, 1024, 1280, 1536];
    function updateRes() {
      const s = SIZES[Number(res.value)];
      const patches = Math.pow(s / 16, 2);
      resOut.textContent = s + ' × ' + s;
      patchOut.textContent = fmtInt(patches);
      tokOut.textContent = fmtInt(patches / 4);
    }
    if (res) { res.addEventListener('input', updateRes); updateRes(); }

    // closed loop scenarios
    const scBtns = { normal: $('#zdtNormal'), slip: $('#zdtSlip'), blocked: $('#zdtBlocked') };
    const codeOut = $('#zdtCodeOut'), loopTitle = $('#zdtLoopTitle'), loopOut = $('#zdtLoopOut');
    const sc = {
      normal: {
        code: 'plan = pick_then_place(target)\nif not object_moves_with_gripper(obs):\n    replan_grasp(estimate_pose(obs))\nelif insertion_blocked(state):\n    retract_and_realign_eef(delta_pose)\nreturn run_code(plan)',
        title: '正常执行',
        out: '视觉反馈确认物体随夹爪移动、目标位置对齐；PyRUA 直接完成后续子目标，无需再调用主模型即可完成当前段动作。'
      },
      slip: {
        code: 'plan = pick_then_place(target)\nif not object_moves_with_gripper(obs):\n    replan_grasp(estimate_pose(obs))  # 滑脱：重新估计位姿并重抓\n...\nreturn run_code(plan)',
        title: '抓取滑脱 → 重新估计位姿并重抓',
        out: '模型用视觉反馈发现夹爪闭合后物体没有移动，走滑脱分支：重新估计位姿、重抓；官方示例中连续 4 次调用抓取技能失败后，模型主动切换控制方式并调整夹爪角度完成任务。'
      },
      blocked: {
        code: 'plan = pick_then_place(target)\n...\nelif insertion_blocked(state):\n    retract_and_realign_eef(delta_pose)  # 插入受阻：回撤并重新对齐\nreturn run_code(plan)',
        title: '插入受阻 → 回撤并重新对齐',
        out: '状态检测到插入受阻后，模型生成回撤与末端位姿对齐代码，再重试放置；这类条件分支在一次推理中写成 Python，减少重复调用主模型的轮次与 token。'
      }
    };
    function setSc(key) {
      Object.keys(scBtns).forEach(k => scBtns[k] && scBtns[k].classList.toggle('active', k === key));
      if (!codeOut) return;
      codeOut.textContent = sc[key].code;
      loopTitle.textContent = sc[key].title;
      loopOut.textContent = sc[key].out;
    }
    Object.keys(scBtns).forEach(k => scBtns[k] && scBtns[k].addEventListener('click', () => setSc(k)));
    setSc('normal');
  })();

  /* =========================================================
     Sunlight: sparse experts / active params
     ========================================================= */
  (function sunLab() {
    const host = $('#sunLayers');
    if (!host) return;
    const btnToken = $('#sunToken'), btnMode = $('#sunMode'), btnReset = $('#sunReset');
    const cursor = $('#sunCursor'), readout = $('#sunReadout'), stepOut = $('#sunStepOut');
    const rows = [];
    const pick = [];
    for (let l = 0; l < 12; l++) {
      const row = document.createElement('div');
      row.className = 'sun-row';
      const label = document.createElement('div');
      label.className = 'sun-label';
      label.textContent = l === 0 ? 'L0 dense' : 'L' + l + ' MoE';
      const cellsWrap = document.createElement('div');
      cellsWrap.className = 'sun-cells';
      cellsWrap.dataset.layer = String(l);
      const chosen = new Set();
      if (l > 0) {
        for (let k = 0; k < 8; k++) chosen.add((l * 11 + k * 13 + 5) % 95);
      }
      for (let e = 0; e < 96; e++) {
        const c = document.createElement('span');
        c.className = 'sun-cell' + (l === 0 ? ' dense' : '');
        if (l > 0 && chosen.has(e)) c.classList.add('on');
        if (l > 0 && e === 95) c.classList.add('shared', 'on');
        cellsWrap.appendChild(c);
      }
      const state = document.createElement('div');
      state.className = 'sun-state';
      state.textContent = l === 0 ? 'dense' : '8 + 1 shared';
      row.appendChild(label); row.appendChild(cellsWrap); row.appendChild(state);
      host.appendChild(row);
      rows.push({ row, cellsWrap, label, state, layer: l });
      pick.push(chosen);
    }
    let step = -1, mode = 'store';
    function render() {
      rows.forEach((r, i) => {
        r.row.classList.toggle('current', i === step);
        r.cellsWrap.classList.toggle('act', mode === 'act');
        r.state.textContent = mode === 'act'
          ? (i === 0 ? 'dense 全开' : 'top-8 + 1')
          : (i === 0 ? 'dense' : '96 experts');
      });
      btnMode.textContent = mode === 'act' ? '切换：存储视角' : '切换：激活视角';
      if (step < 0) {
        cursor.textContent = '未开始 · 点击“下一个 token”';
      } else {
        cursor.textContent = 'token #1 · layer ' + step + ' · ' + (step === 0 ? '稠密层（全部激活）' : 'top-8 + 1 共享专家');
      }
      stepOut.textContent = (step + 1) + ' / 12';
      if (mode === 'store') {
        readout.textContent = '存储视角：707.93M 参数全部驻留（fp32 2.83GB）。其中 134.2M 在 2/3-gram 哈希表（每 token 只读 4 行 × 128 维），其余 573.7M 在 12 层 Transformer 与 11×96 个专家中。切到激活视角并单步，查看每 token 实际只用多少。';
      } else {
        readout.textContent = '激活视角：layer 0 稠密全开；layers 1–11 每层 96 选中只点亮 8 个路由专家 + 1 个共享专家（紫色），其余 88 个不参与本 token 计算。按配置估算每 token 激活约 76.9M（约 1/9），这是“存储容量大、单 token 计算小”的来源。';
      }
    }
    btnToken.addEventListener('click', () => {
      if (step < 0) { mode = 'act'; }
      if (step < 11) step += 1;
      render();
    });
    btnMode.addEventListener('click', () => { mode = mode === 'act' ? 'store' : 'act'; render(); });
    btnReset.addEventListener('click', () => { step = -1; mode = 'store'; render(); });
    render();
  })();

  /* =========================================================
     FineRich: 5-step synthesis + OPSD/GRPO
     ========================================================= */
  (function fineLab() {
    const flow = $('#fineFlow');
    if (!flow) return;
    const nodes = $$('.flow-node', flow);
    const cursor = $('#fineCursor'), readout = $('#fineReadout'), stepOut = $('#fineStepOut');
    const btnStep = $('#fineStep'), btnPlay = $('#finePlay'), btnReset = $('#fineReset');
    const stages = [
      { t: 'HTML 合成', c: 'step 1 / 5 · HTML 合成', d: '源图先用 Kimi-K2.6 转成 HTML/DOM；查询相关证据区域被编辑以提高局部信息密度（生成新 DOM），再重渲染；测试与训练标注分别用 Kimi-K2.6 与 Qwen3.8-27B。' },
      { t: 'FRBench 构建', c: 'step 2 / 5 · FRBench 构建', d: '合成 2,500 个样本，人工复核保留 2,190（87.6%），覆盖 876 张图、6 类图 × 5 任务 × 3 粒度 = 90 组合；平均证据区仅占图 1.15% 面积，最细档 ≤0.2%。' },
      { t: 'OPSD 自蒸馏', c: 'step 3 / 5 · OPSD 区域到图像自蒸馏', d: '冻结 teacher 看证据区域 crop，student 看全图；前 K=4 个 token 用 teacher top-1 做前缀检查，匹配时用 teacher top-100 分布在 25% 稀疏 token 上蒸馏，prefix loss 权重 λ=0.1；学生/教师同源初始化。' },
      { t: '多任务 GRPO', c: 'step 4 / 5 · 多任务 GRPO', d: '从 OPSD 检查点开始，针对 Understanding/Grounding/Recognition/Referring/Parsing 设任务特定奖励；clip 0.8–1.2、KL 系数 β=0.01；每次 64 prompts × 8 responses，拆成两个 256 response 的 actor minibatch；最大 prompt 8,192 / response 4,096 token。' },
      { t: '规模与结果', c: 'step 5 / 5 · 规模与结果', d: '4B/8B 从 Qwen3-VL-4B/8B 初始化，27B 从 Qwen3.6-27B 初始化；veRL 训练，4B/27B 1 epoch、8B 2 epochs，lr 1e-6；自报 FRBench 70.39 / 71.71 / 78.07（Gemini 3.6 72.75），表格类 27B 65.89 是短板。' }
    ];
    let idx = -1, playing = false, timer = null;
    function render() {
      nodes.forEach((n, i) => { n.classList.toggle('active', i === idx); n.classList.toggle('done', idx >= 0 && i < idx); });
      if (idx < 0) {
        cursor.textContent = '未开始 · 点击“单步”';
        readout.textContent = '按论文第 3–4 节与实现细节：HTML 合成用 Kimi-K2.6 做图→HTML，Qwen3.8-27B/Kimi-K2.6 做测试/训练标注；训练用 veRL，4B/27B 1 epoch、8B 2 epochs、lr 1e-6。';
        stepOut.textContent = '0 / 5';
      } else {
        cursor.textContent = stages[idx].c;
        readout.textContent = stages[idx].d;
        stepOut.textContent = (idx + 1) + ' / 5';
      }
    }
    function stopPlay() { playing = false; if (timer) { clearInterval(timer); timer = null; } btnPlay.textContent = '播放'; }
    function advance() { if (idx < stages.length - 1) idx += 1; render(); if (idx >= stages.length - 1) stopPlay(); }
    btnStep.addEventListener('click', () => { stopPlay(); advance(); });
    btnPlay.addEventListener('click', () => {
      if (playing) { stopPlay(); return; }
      if (idx >= stages.length - 1) idx = -1;
      playing = true; btnPlay.textContent = '暂停'; advance();
      timer = setInterval(advance, 1100);
    });
    btnReset.addEventListener('click', () => { stopPlay(); idx = -1; render(); });
    render();
  })();

  /* =========================================================
     Evals: benchmark explorer
     ========================================================= */
  (function benchLab() {
    const bars = $('#benchBars');
    if (!bars) return;
    const title = $('#benchTitle'), note = $('#benchNote');
    const btns = {
      gdpx: $('#benchGDPx'), sage: $('#benchSage'), zdt: $('#benchZdt'),
      fine: $('#benchFine'), subq: $('#benchSubQ'), sun: $('#benchSun')
    };
    const sets = {
      gdpx: {
        title: 'SemiAnalysis GDPx 综合（外部榜，12-20/21 更新）',
        note: 'GPT-Ada 33.6% vs GPT-6.3 Astra 29.3% vs Claude Fable 5.2 16.4%；开放权重最高 DeepSeek V4.1 Flash 1214 6.5%。官方博客的芯片设计子项 37.1 vs 15.6 是另一口径。',
        max: 33.6, suffix: '%',
        items: [
          { label: 'GPT-Ada', val: 33.6, cls: 'self' },
          { label: 'GPT-6.3 Astra', val: 29.3, cls: 'rival' },
          { label: 'Claude Fable 5.2', val: 16.4, cls: 'rival' },
          { label: 'Claude Opus 5.5', val: 11.9, cls: 'rival' },
          { label: 'GPT-6.2 Sol', val: 11.5, cls: 'rival' },
          { label: 'Qwen 4 Max', val: 7.4, cls: 'rival' },
          { label: 'DeepSeek V4.1 Flash 1214', val: 6.5, cls: 'self' },
          { label: 'Kimi K3.1 Pro', val: 6.3, cls: 'self' }
        ]
      },
      sage: {
        title: 'Sage-A1.5 · GAIA（厂商自报，非统一 harness）',
        note: 'Sage-A1.5-27B 自报 93.2，高于 GPT-5.6-sol 88.3 / Kimi-K3 92.2，但低于上一代 35B MoE Sage-A1.5 的 95.2；对手分数来自各自报告或作者补跑，无独立评测。',
        max: 95.2, suffix: '%',
        items: [
          { label: 'Sage-A1.5-27B', val: 93.2, cls: 'self' },
          { label: 'Sage-A1.5（旧 35B）', val: 95.2, cls: 'self' },
          { label: 'Kimi-K3', val: 92.2, cls: 'rival' },
          { label: 'GLM-5.3', val: 92.2, cls: 'rival' },
          { label: 'GPT-5.6-sol', val: 88.3, cls: 'rival' },
          { label: 'Qwen3.8-27B', val: 87.4, cls: 'rival' }
        ]
      },
      zdt: {
        title: 'ZDTaichu5.1-4B · 14 项通用/空间均分（厂商自报）',
        note: '14 项均分 71.06（通用 7 项 83.90 / 空间与具身 7 项 58.21），高于前代 9B 的 69.36 与 Gemini-4-Hydrogen 的 70.02；但复杂空间推理仍低于 Qwen4-35B-A3B / GPT-6.2 Astra，规则控制分数见正文表。',
        max: 71.06, suffix: '',
        items: [
          { label: 'ZDTaichu5.1-4B', val: 71.06, disp: '71.06', cls: 'self' },
          { label: 'Gemini-4-Hydrogen', val: 70.02, disp: '70.02', cls: 'rival' },
          { label: 'ZDTaichu5.0-9B', val: 69.36, disp: '69.36', cls: 'rival' },
          { label: 'GPT-6-Luna', val: 69.27, disp: '69.27', cls: 'rival' },
          { label: 'Gemma-4-31B', val: 66.13, disp: '66.13', cls: 'rival' },
          { label: 'Qwen3.5-4B', val: 62.13, disp: '62.13', cls: 'rival' }
        ]
      },
      fine: {
        title: 'FineRich · FRBench Overall（作者自建基准）',
        note: '27B 78.07、8B 71.71、4B 70.39；对比 Gemini 3.6 72.75、Qwen3.8-27B 65.76、Qwen3.6-27B 61.42。作者自报、无独立复现；27B 在表格类仅 65.89，弱于 Gemini 3.6 与 4B。',
        max: 78.07, suffix: '',
        items: [
          { label: 'FineRich-27B', val: 78.07, disp: '78.07', cls: 'self' },
          { label: 'Gemini 3.6', val: 72.75, disp: '72.75', cls: 'rival' },
          { label: 'FineRich-8B', val: 71.71, disp: '71.71', cls: 'self' },
          { label: 'FineRich-4B', val: 70.39, disp: '70.39', cls: 'self' },
          { label: 'Qwen3.8-27B', val: 65.76, disp: '65.76', cls: 'rival' },
          { label: 'Qwen3.6-27B', val: 61.42, disp: '61.42', cls: 'rival' }
        ]
      },
      subq: {
        title: 'SubQ Savant 1.5 · AA Coding Agent Index（厂商引 AA 数据，截至 12-20）',
        note: 'Savant 1.5 51.3，领先 Haiku 5.5（29.6）与 GPT-6 Luna（25.9），低于 Opus 5.5（58.2）、Sonnet 5.5（56.3）、GPT-6.3 Astra（55.3）。同页还给出 SWE-Atlas-QnA 73.7%、AA Intelligence Index 37、RULER@4M 90.8%。属于 12-22 UTC+8 边界条目。',
        max: 58.2, suffix: '',
        items: [
          { label: 'Claude Opus 5.5', val: 58.2, disp: '58.2', cls: 'rival' },
          { label: 'Claude Sonnet 5.5', val: 56.3, disp: '56.3', cls: 'rival' },
          { label: 'GPT-6.3 Astra', val: 55.3, disp: '55.3', cls: 'rival' },
          { label: 'Gemini 4 Hydrogen', val: 52.3, disp: '52.3', cls: 'rival' },
          { label: 'SubQ Savant 1.5', val: 51.3, disp: '51.3', cls: 'self' },
          { label: 'GPT-6.2 Sol', val: 49.8, disp: '49.8', cls: 'rival' },
          { label: 'DeepSeek V4.1 Flash 1214', val: 49.0, disp: '49.0', cls: 'rival' },
          { label: 'Kimi K3.1 Pro', val: 48.7, disp: '48.7', cls: 'rival' },
          { label: 'Claude Haiku 5.5', val: 29.6, disp: '29.6', cls: 'rival' },
          { label: 'GPT-6 Luna', val: 25.9, disp: '25.9', cls: 'rival' }
        ]
      },
      sun: {
        title: 'Sunlight · 分支 C vs GPT-2 small（自测，非当前检查点）',
        note: '当前发布的 marrow_step2000.pt 尚未做基准；表中是最接近的已测分支 C。HellaSwag 30.47 vs 约 31.3、PIQA 60.39 vs 约 63.1、LAMBADA 26.99 vs 约 33.7、ARC-Easy 44.23 vs 约 43.9；MMLU 24.83 为随机水平。',
        max: 65, suffix: '',
        items: [
          { label: 'Sunlight · HellaSwag', val: 30.47, disp: '30.47', cls: 'self' },
          { label: 'GPT-2 small · HellaSwag', val: 31.3, disp: '~31.3', cls: 'rival' },
          { label: 'Sunlight · PIQA', val: 60.39, disp: '60.39', cls: 'self' },
          { label: 'GPT-2 small · PIQA', val: 63.1, disp: '~63.1', cls: 'rival' },
          { label: 'Sunlight · LAMBADA', val: 26.99, disp: '26.99', cls: 'self' },
          { label: 'GPT-2 small · LAMBADA', val: 33.7, disp: '~33.7', cls: 'rival' },
          { label: 'Sunlight · ARC-Easy', val: 44.23, disp: '44.23', cls: 'self' },
          { label: 'GPT-2 small · ARC-Easy', val: 43.9, disp: '~43.9', cls: 'rival' }
        ]
      }
    };
    function render(key) {
      const s = sets[key];
      if (!s) return;
      title.textContent = s.title;
      note.textContent = s.note;
      bars.innerHTML = '';
      s.items.forEach(it => {
        const row = document.createElement('div');
        row.className = 'b19-row ' + (it.cls || '');
        const lab = document.createElement('span');
        lab.textContent = it.label;
        const track = document.createElement('div');
        track.className = 'b19-track';
        const fill = document.createElement('i');
        fill.style.width = Math.max(0, Math.min(100, it.val / s.max * 100)).toFixed(1) + '%';
        track.appendChild(fill);
        const val = document.createElement('span');
        val.className = 'b19-val';
        val.textContent = it.disp || (it.val + (s.suffix || ''));
        row.appendChild(lab); row.appendChild(track); row.appendChild(val);
        bars.appendChild(row);
      });
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
    }
    Object.keys(btns).forEach(k => btns[k] && btns[k].addEventListener('click', () => render(k)));
    render('gdpx');
  })();

  /* =========================================================
     Deploy memory calculator
     ========================================================= */
  (function deployLab() {
    const sel = $('#deployModel');
    if (!sel) return;
    const ctxOut = $('#depCtxOut');
    const wEl = $('#depWeights'), kvEl = $('#depKV'), exEl = $('#depExtra'), totEl = $('#depTotal');
    const tierEl = $('#depTier'), noteEl = $('#depNote'), extraNote = $('#depExtraNote');
    const barW = $('#depBarW'), barK = $('#depBarK'), barB = $('#depBarB');
    const valW = $('#depValW'), valK = $('#depValK'), valB = $('#depValB');
    const M = {
      'sage-262-fp8': { w: 51.75, kv: 32, ctx: 262144, st: 0.14, ex: 2.0, name: 'Sage-A1.5-27B · 262K · FP8 KV',
        note: 'Sage-A1.5-27B BF16 权重 51.75GiB + 262K FP8 KV 8GiB + 线性状态约 0.14GiB + 缓冲 2GiB。80GB 级可放，但视觉 token/激活与长输出会吃掉余量；524K 或 BF16 KV 需要更大显存或多卡。',
        extra: '运行时建议：SGLang + FP8 KV + EAGLE 3 步投机（262K），或 vLLM + MTP 3 tokens；512K 需 YaRN factor 2.0 覆盖配置。' },
      'sage-262-bf16': { w: 51.75, kv: 64, ctx: 262144, st: 0.14, ex: 2.0, name: 'Sage-A1.5-27B · 262K · BF16 KV',
        note: 'BF16 KV 16GiB，合计约 69.9GiB；80GB 级可放但余量约 10GiB，长输出/视觉输入需谨慎。',
        extra: '若显存紧张，优先把 KV 切换到 FP8（需内核支持）或缩短上下文。' },
      'sage-524-fp8': { w: 51.75, kv: 32, ctx: 524288, st: 0.14, ex: 2.0, name: 'Sage-A1.5-27B · 524K YaRN · FP8 KV',
        note: '524K YaRN 需要覆盖 rope 参数（factor 2.0、original_max_position_embeddings 262144）；FP8 KV 16GiB，合计约 69.9GiB，80GB 档很紧。',
        extra: 'SGLang 需 SGLANG_ALLOW_OVERWRITE_LONGER_CONTEXT_LEN=1 与 --context-length 524288；vLLM 用 --max-model-len 524288 + --hf-overrides。' },
      'sage-524-bf16': { w: 51.75, kv: 64, ctx: 524288, st: 0.14, ex: 2.0, name: 'Sage-A1.5-27B · 524K YaRN · BF16 KV',
        note: '524K BF16 KV 32GiB，合计约 85.9GiB，超过单张 80GB 可用空间 → 需要多卡 TP 或更大显存设备。',
        extra: '优先使用 FP8 KV；否则按 vLLM/SGLang 的 TP 支持拆到多卡。' },
      'zdt-8k': { w: 10.53, kv: 32, ctx: 8192, st: 0.05, ex: 1.5, name: 'ZDTaichu5.1-4B · 8K ctx',
        note: 'BF16 权重 10.53GiB + 8K KV 0.25GiB + 线性状态约 48MiB + 缓冲 1.5GiB ≈ 12.33GiB；16GB 级可跑短上下文/中等图像。',
        extra: 'Transformers（SDPA）或官方 vLLM Docker；图像会额外占视觉 token，高分辨率/视频需留余量。' },
      'zdt-32k': { w: 10.53, kv: 32, ctx: 32768, st: 0.05, ex: 1.5, name: 'ZDTaichu5.1-4B · 32K ctx',
        note: '32K KV 1GiB，合计约 13.08GiB；24GB 级更稳妥。',
        extra: '多图/视频输入会增加视觉 token 与激活，建议以实际分辨率预留 1–3GiB。' },
      'zdt-256k': { w: 10.53, kv: 32, ctx: 262144, st: 0.05, ex: 1.5, name: 'ZDTaichu5.1-4B · 256K ctx',
        note: '满 256K KV 约 8GiB，合计约 20.08GiB；24GB 级可放但余量有限（视觉/激活/碎片），32GB 级更稳。',
        extra: '256K 上下文中大部分是文本或大量图像 token；实际使用建议按需截断并监控显存。' },
      'sun-fp32': { w: 2.64, kv: 0, ctx: 4096, st: 0, ex: 0.5, name: 'Sunlight · FP32 权重（4K ctx）',
        note: 'FP32 权重 2.64GiB + 通用缓冲 0.5GiB ≈ 3.14GiB；只给权重/缓冲估算，4K 上下文 KV 与运行时未单列。',
        extra: '自定义 PyTorch 推理（infer.py），不兼容 transformers/vLLM/llama.cpp；不是可用助手。' },
      'fine27-8k': { w: 50.96, kv: 64, ctx: 8192, st: 0, ex: 2.0, name: 'FineRich-27B · 8K ctx',
        note: 'BF16 权重 50.96GiB + 8K KV 0.5GiB + 缓冲 2GiB ≈ 53.46GiB；80GB 级可放。',
        extra: 'transformers>=5.2,<6；Qwen3_5ForConditionalGeneration；<code>enable_thinking=False</code>；权重无 license。' },
      'fine27-32k': { w: 50.96, kv: 64, ctx: 32768, st: 0, ex: 2.0, name: 'FineRich-27B · 32K ctx',
        note: '32K KV 2GiB，合计约 54.96GiB；80GB 级可放。',
        extra: '长表格输出需要更大 <code>max_new_tokens</code>，会占用更多激活/显存。' },
      'fine27-262k': { w: 50.96, kv: 64, ctx: 262144, st: 0, ex: 2.0, name: 'FineRich-27B · 262K ctx',
        note: '满 262K KV 约 16GiB，合计约 68.96GiB；80GB 级很紧，96GB+/多卡更稳。',
        extra: '27B 为 16 层全注意力，262K 长文档输入建议评估 FP8 KV/多卡或先做页面切分。' },
      'fine8-8k': { w: 16.33, kv: 144, ctx: 8192, st: 0, ex: 1.5, name: 'FineRich-8B · 8K ctx',
        note: 'BF16 权重 16.33GiB + 8K KV 1.13GiB + 缓冲 1.5GiB ≈ 18.96GiB；24GB 级可放。',
        extra: 'Qwen3VLForConditionalGeneration；36 层全注意力，KV 144KiB/token，长上下文成本高于 27B 混合模型。' },
      'fine8-32k': { w: 16.33, kv: 144, ctx: 32768, st: 0, ex: 1.5, name: 'FineRich-8B · 32K ctx',
        note: '32K KV 4.5GiB，合计约 22.33GiB；24GB 级很紧。',
        extra: '满 262K KV 36GiB，24GB 卡无法承载；长文档建议缩短上下文或换 27B 混合架构。' },
      'fine8-262k': { w: 16.33, kv: 144, ctx: 262144, st: 0, ex: 1.5, name: 'FineRich-8B · 262K ctx',
        note: '满 262K KV 36GiB，合计约 53.83GiB；需要 80GB 级 GPU。',
        extra: '4B/8B 是 36 层全注意力（Qwen3-VL），长上下文 KV 比 27B 混合架构贵得多。' },
      'fine4-8k': { w: 8.27, kv: 90, ctx: 8192, st: 0, ex: 1.0, name: 'FineRich-4B · 8K ctx',
        note: 'BF16 权重 8.27GiB + 8K KV 0.70GiB + 缓冲 1GiB ≈ 9.97GiB；12GB 级可放。',
        extra: 'Qwen3VLForConditionalGeneration；24 层 ViT；无官方量化。' },
      'fine4-32k': { w: 8.27, kv: 90, ctx: 32768, st: 0, ex: 1.0, name: 'FineRich-4B · 32K ctx',
        note: '32K KV 2.81GiB，合计约 12.08GiB；16GB 级更稳妥。',
        extra: '满 262K KV 约 23GiB，需要 32–48GB 级设备。' },
      'gptada': { api: true, name: 'GPT-Ada',
        note: 'OpenAI Voyager 邀请制：不在 ChatGPT、无公开 API 与权重、未公布价格；需企业/研究机构通过资格、地区与预览条款审核。',
        extra: '公开可看：CRITTERZ Island 游戏 demo（约 1.8GB）、两篇物理预印本、GPT-6.3 Astra 系统卡附录。' },
      'subq': { api: true, ctx: 4194304, name: 'SubQ Savant 1.5',
        note: '闭源 API：4M 上下文，$0.10 输入 / $0.01 缓存 / $0.50 输出 每 1M token（发布后 7 天 5 折至 $0.05/$0.005/$0.25）；订阅 Explorer $50/月、Adventurer $100/月。',
        extra: '渠道：console.subq.ai、api.subq.ai/v1、OpenRouter、OpenCode、Vercel、Baseten、Command Code、TrueFoundry、Hopscotch；12-22 UTC+8 边界条目。' }
    };
    function tierOf(total) {
      if (total <= 8) return '8GB 级';
      if (total <= 12) return '12GB 级';
      if (total <= 16) return '16GB 级';
      if (total <= 24) return '24GB 级';
      if (total <= 48) return '48GB 级';
      if (total <= 80) return '80GB 级';
      return '多卡 / 大内存';
    }
    function update() {
      const k = sel.value;
      const m = M[k];
      if (!m) return;
      if (m.api) {
        ctxOut.textContent = m.ctx ? fmtInt(m.ctx) : '—';
        wEl.textContent = '无公开权重';
        kvEl.textContent = m.ctx ? '4M ctx' : '—';
        exEl.textContent = '—';
        totEl.textContent = m.ctx ? 'API 计费' : 'API / 邀请制';
        tierEl.textContent = m.ctx ? 'API 计费（$0.10/$0.50 per 1M）' : '邀请制企业预览';
        noteEl.textContent = m.note;
        extraNote.textContent = m.extra;
        valW.textContent = '—'; valK.textContent = '—'; valB.textContent = '—';
        barW.style.width = '0%'; barK.style.width = '0%'; barB.style.width = '0%';
        return;
      }
      ctxOut.textContent = fmtInt(m.ctx);
      const kv = round2(m.ctx * m.kv / (1024 * 1024));
      const kvState = round2(kv + m.st);
      const total = round2(m.w + kv + m.st + m.ex);
      wEl.textContent = m.w.toFixed(2) + ' GiB';
      kvEl.textContent = kvState.toFixed(2) + ' GiB';
      exEl.textContent = m.ex.toFixed(2) + ' GiB';
      totEl.textContent = total.toFixed(2) + ' GiB';
      const tier = tierOf(total);
      tierEl.textContent = tier + (tier === '80GB 级' ? '（余量约 ' + Math.round(80 - total) + 'GiB）' : '（估算）');
      noteEl.textContent = m.note;
      extraNote.textContent = m.extra;
      valW.textContent = m.w.toFixed(2) + ' GiB';
      valK.textContent = kvState.toFixed(2) + ' GiB';
      valB.textContent = m.ex.toFixed(2) + ' GiB';
      barW.style.width = (m.w / total * 100).toFixed(1) + '%';
      barK.style.width = (kvState / total * 100).toFixed(1) + '%';
      barB.style.width = (m.ex / total * 100).toFixed(1) + '%';
    }
    sel.addEventListener('change', update);
    update();
  })();
})();
