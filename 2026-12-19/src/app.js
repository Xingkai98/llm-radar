(function () {
  'use strict';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const fmt2 = (n) => Number(n).toFixed(2);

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
      const w = tip.offsetWidth || 280;
      const h = tip.offsetHeight || 80;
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
     1) Muse hybrid layer + KV lab
     ========================================================= */
  (function museLab() {
    const host = $('#museLab');
    if (!host) return;
    const grid = $('#museGrid');
    const cells = [];
    for (let i = 0; i < 52; i++) {
      const d = document.createElement('div');
      const isGlobal = (i % 4 === 3);
      d.className = 'muse-cell' + (isGlobal ? ' global' : '');
      d.textContent = isGlobal ? 'G' : 'L';
      d.title = 'layer ' + i + ' · ' + (isGlobal ? 'Global / NoPE' : 'Local SWA 2,048');
      grid.appendChild(d);
      cells.push(d);
    }
    const els = {
      cursor: $('#museCursor'), readout: $('#museReadout'),
      precBtn: $('#musePrec'), precOut: $('#musePrecOut'),
      oneM: $('#muse1MOut'), total: $('#museTotalOut'),
      step: $('#museStep'), play: $('#musePlay'), reset: $('#museReset'), globalBtn: $('#museGlobalBtn')
    };
    let cursor = -1, timer = null, prec = 'bf16', globalOnly = false;
    // init KV bars widths (relative to 20 KiB/token)
    const barVals = { museBarBf16: 13 / 20 * 100, museBar4: 3.66 / 20 * 100, museBarCas: 6 / 20 * 100, museBarQ4: 100 };
    Object.keys(barVals).forEach((id) => { const el = $('#' + id); if (el) el.style.width = barVals[id].toFixed(1) + '%'; });

    function render() {
      cells.forEach((c, i) => {
        const isGlobal = (i % 4 === 3);
        c.classList.toggle('active', i === cursor);
        c.classList.toggle('done', cursor >= 0 && i < cursor);
        c.classList.toggle('kv-off', globalOnly && !isGlobal);
        c.classList.toggle('kv-on', globalOnly && isGlobal);
      });
      if (cursor < 0) {
        els.cursor.textContent = globalOnly ? '只看全局层 · 13 / 52 层需要 1M KV' : '未开始 · 点击“单步”';
        els.readout.textContent = globalOnly
          ? '高亮层 3、7、11、…、51 共 13 个全局 NoPE 层；它们保存全长 KV（BF16 13 KiB/token，NVFP4 约 3.66 KiB/token）。其余 39 层只看最近 2,048 token。'
          : '52 层中 39 层只保留 2,048 token 窗口，13 层保存全上下文 KV。全局 KV 的精度决定 1M 上下文的内存上限。';
      } else {
        const isGlobal = (cursor % 4 === 3);
        els.cursor.textContent = 'layer ' + cursor + ' · ' + (isGlobal ? 'Global / NoPE' : 'Local SWA 2,048') + '（第 ' + (Math.floor(cursor / 4) + 1) + ' 组）';
        els.readout.textContent = isGlobal
          ? '全局层：看全部上下文，无 RoPE（NoPE）。它是 13 个需要 1M KV 的层之一：BF16 13 KiB/token → NVFP4 约 3.66 KiB/token；1M token 时全局 KV 约 13 GiB（BF16）/ 3.66 GiB（NVFP4）。'
          : '局部层：滑动窗口 2,048 token，RoPE θ=500,000。KV 被窗口截断，不随总上下文线性增长；39 个局部层共同负责精确局部位置。';
      }
      const is4 = prec === '4bit';
      els.precBtn.textContent = 'KV：' + (is4 ? '4-bit' : 'BF16');
      els.precOut.textContent = is4 ? '4-bit 全局 KV · ≈3.66 KiB/token' : 'BF16 · 13.00 KiB/token';
      els.oneM.textContent = is4 ? '3.66 GiB' : '13.00 GiB';
      els.total.textContent = is4 ? '≈21.7 GiB（NVFP4 权重+draft+1M KV）' : '≈25.6 GiB（BF16 权重+1M KV，未含缓冲）';
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } els.play.textContent = '播放'; }
    function step() { stop(); cursor = cursor < 51 ? cursor + 1 : 51; render(); }
    els.step.addEventListener('click', step);
    els.play.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (cursor >= 51) cursor = -1;
      els.play.textContent = '暂停';
      timer = setInterval(() => {
        cursor += 1; render();
        if (cursor >= 51) stop();
      }, 110);
    });
    els.reset.addEventListener('click', () => { stop(); cursor = -1; prec = 'bf16'; globalOnly = false; els.globalBtn.classList.remove('active'); render(); });
    els.precBtn.addEventListener('click', () => { prec = prec === 'bf16' ? '4bit' : 'bf16'; render(); });
    els.globalBtn.addEventListener('click', () => { globalOnly = !globalOnly; els.globalBtn.classList.toggle('active', globalOnly); render(); });
    render();
  })();

  /* =========================================================
     2) DFlash-2 / QAD lab
     ========================================================= */
  (function draftLab() {
    const host = $('#draftLab');
    if (!host) return;
    const tokens = $('#drTokens');
    const els = {
      cursor: $('#drCursor'), readout: $('#drReadout'), modeOut: $('#drModeOut'),
      sizeOut: $('#drSizeOut'), accepted: $('#drAccepted'), speedOut: $('#drSpeedOut'),
      modeDraft: $('#drModeDraft'), modeQad: $('#drModeQad'), step: $('#drStep'), play: $('#drPlay'), reset: $('#drReset')
    };
    const DRAFT_FRAMES = [
      { cls: ['', '', '', '', '', '', '', ''], txt: ['·', '·', '·', '·', '·', '·', '·', '·'], cur: '未开始 · 点击“单步”', acc: 0, read: '草稿模型一次并行预测整块；目标模型一次前向验证。接受的前缀保留，第一个错误位置之后全部丢弃并由目标模型补 1 个 token，然后进入下一轮。M5 Max 每步验证 8 个，其他设备 16 个。' },
      { cls: ['draft', 'draft', 'draft', 'draft', 'draft', 'draft', 'draft', 'draft'], txt: ['候1', '候2', '候3', '候4', '候5', '候6', '候7', '候8'], cur: '第 1 步 · DFlash-2 并行草稿', acc: 0, read: 'DFlash-2 草稿器（约 2.8B、5 层、W4A16）一次前向并行生成 8 个候选位置——不是逐 token 自回归。' },
      { cls: ['verify', 'verify', 'verify', 'verify', 'verify', 'verify', 'verify', 'verify'], txt: ['验1', '验2', '验3', '验4', '验5', '验6', '验7', '验8'], cur: '第 2 步 · 目标模型单次验证整块', acc: 0, read: '目标模型用一次 forward 验证整块（verify 8/16 token）；所有位置的 logits 并行算出，接受率取决于草稿质量。' },
      { cls: ['ok', 'ok', 'ok', 'ok', 'ok', 'bad', 'bad', 'bad'], txt: ['✓1', '✓2', '✓3', '✓4', '✓5', '✗6', '✗7', '✗8'], cur: '第 3 步 · 接受前缀 5 个，丢弃错误后缀', acc: 5, read: '前 5 个候选被接受，第 6 个位置首个不匹配，后 3 个候选丢弃；目标模型会在第 6 位采样正确 token，然后从下一位进入下一轮草稿。' },
      { cls: ['ok', 'ok', 'ok', 'ok', 'ok', 'verify', 'ok', 'ok'], txt: ['✓1', '✓2', '✓3', '✓4', '✓5', '补6', '✓7', '✓8'], cur: '第 4 步 · 目标模型补 1 个 token 并继续', acc: 6, read: '目标模型在首个错误位置输出 1 个 token（补6），本次验证共推进 6 个 token；下一轮草稿从第 7 位继续。接受率越高，单次 forward 产出越多。' },
      { cls: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'], txt: ['✓1', '✓2', '✓3', '✓4', '✓5', '✓6', '✓7', '✓8'], cur: '第 5 步 · 进入下一轮（最好情况 8/8）', acc: 8, read: '最好情况 8/8 全部接受，一次验证推进 8 个 token；Muse 官方吞吐数字（RTX 5090 INT4 271.8 tok/s）正是单请求、批量 1、开启 DFlash-2、128 token 输入的最好情况。' }
    ];
    const QAD_FRAMES = [
      { cur: 'QAD · BF16 基准', read: 'BF16：59.6GB + drafter 5.5GB；16 项基准作为 0 掉分基准；1M 全局 KV 13 GiB。', mode: 'QAD · 量化感知蒸馏', size: '16 项平均掉分：0%', acc: '—', speed: 'BF16 59.6GB' },
      { cur: 'QAD · NVFP4', read: 'NVFP4：17.4GB + 1.9GB drafter；1×16 块、FP8 block scale + FP32 tensor scale；FFN 激活 NVFP4，注意力/lm_head 保持 BF16；全局 KV NVFP4；16 项平均掉分 1.3%。', mode: 'QAD · NVFP4', size: '16 项平均掉分：1.3%', acc: '—', speed: 'NVFP4 17.4GB · Blackwell 原生' },
      { cur: 'QAD · INT4', read: 'INT4（INT4w/INT8a）：16.0GB + 1.8GB drafter；非对称 INT4 group 256 + 动态 per-token INT8；全局 KV INT4 group 32；16 项平均掉分 2.0%；面向 M5+/pre-Blackwell/AMD/Intel/CPU。', mode: 'QAD · INT4', size: '16 项平均掉分：2.0%', acc: '—', speed: 'INT4 16.0GB · 通用硬件' }
    ];
    let mode = 'draft', frame = 0, timer = null;
    function render() {
      els.modeDraft.classList.toggle('active', mode === 'draft');
      els.modeQad.classList.toggle('active', mode === 'qad');
      if (mode === 'draft') {
        const f = DRAFT_FRAMES[frame] || DRAFT_FRAMES[0];
        tokens.innerHTML = f.cls.map((c, i) => '<div class="dr-tok ' + c + '">' + f.txt[i] + '</div>').join('');
        els.cursor.textContent = f.cur;
        els.readout.textContent = f.read;
        els.modeOut.textContent = 'DFlash-2 并行块草稿';
        els.sizeOut.textContent = '8 / 16 token';
        els.accepted.textContent = f.acc + ' token';
        els.speedOut.textContent = 'RTX 5090 INT4 271.8 tok/s';
      } else {
        const q = QAD_FRAMES[Math.min(frame, QAD_FRAMES.length - 1)];
        tokens.innerHTML = ['BF16 59.6GB', 'NVFP4 17.4GB', 'INT4 16.0GB'].map((t, i) =>
          '<div class="dr-tok ' + (i === Math.min(frame, QAD_FRAMES.length - 1) ? 'verify' : '') + '" style="grid-column: span 2">' + t + '</div>'
        ).join('');
        els.cursor.textContent = q.cur;
        els.readout.textContent = q.read;
        els.modeOut.textContent = q.mode;
        els.sizeOut.textContent = q.size;
        els.accepted.textContent = q.acc;
        els.speedOut.textContent = q.speed;
      }
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } els.play.textContent = '播放'; }
    function maxFrame() { return mode === 'draft' ? DRAFT_FRAMES.length - 1 : QAD_FRAMES.length - 1; }
    function step() {
      stop();
      if (mode === 'draft' && frame === 0) frame = 1;
      else if (frame < maxFrame()) frame += 1;
      render();
    }
    els.modeDraft.addEventListener('click', () => { stop(); mode = 'draft'; frame = 0; render(); });
    els.modeQad.addEventListener('click', () => { stop(); mode = 'qad'; frame = 0; render(); });
    els.step.addEventListener('click', step);
    els.play.addEventListener('click', () => {
      if (timer) { stop(); return; }
      els.play.textContent = '暂停';
      timer = setInterval(() => {
        if (mode === 'draft' && frame === 0) frame = 1;
        else if (frame < maxFrame()) frame += 1;
        else { stop(); return; }
        render();
      }, 650);
    });
    els.reset.addEventListener('click', () => { stop(); mode = 'draft'; frame = 0; render(); });
    render();
  })();

  /* =========================================================
     3) RLM lab
     ========================================================= */
  (function rlmLab() {
    const host = $('#rlmLab');
    if (!host) return;
    const nodes = $$('.rlm-node', host);
    const els = {
      cursor: $('#rlmCursor'), readout: $('#rlmReadout'), modeOut: $('#rlmModeOut'),
      passOut: $('#rlmPassOut'), costOut: $('#rlmCostOut'), relOut: $('#rlmRelOut'),
      modeRlm: $('#rlmModeRlm'), modeChat: $('#rlmModeChat'), step: $('#rlmStep'), play: $('#rlmPlay'), reset: $('#rlmReset')
    };
    const RLM_TEXT = [
      ['① TASK · 任务进入 Engine', '用户任务被写成 append-only 日志；Engine 负责模型循环、重试与上下文压缩，API key 等凭证留在 Engine，不进入 Python 内核。'],
      ['② KERNEL · 持久 IPython 内核', '模型写 Python 操作文件、运行 shell、处理数据。变量、导入、数据与 helper 函数跨回合、跨上下文压缩保留。'],
      ['③ TOOLS · 程序化工具调用', '原生工具只有 ipython 与 wait；其他工具都是内核里的 Python 函数（含按需 MCP）。环境返回放入 <|environment|> 块，用户/工具文本无法注入结构标签。'],
      ['④ COMPACT · 上下文压缩', '接近窗口上限时，Engine 压缩历史并继续；Supervisor 在核外存活，任务状态不会因压缩或内核崩溃丢失。'],
      ['⑤ SUBAGENT · 派生子代理', 'Supervisor 启动 sub-agent（depth FIFO 4 槽、10M token 预算、独立 session ID 与 session-sticky KV 前缀），它有自己的内核与账本。'],
      ['⑥ MERGE · 结果回父 inbox', 'sub-agent 报告回父 inbox；结果合并后继续写代码/调用工具，直至完成。训练时 nano-rlm 保留持久内核、程序化工具与递归子代理，但省略交互消费功能。']
    ];
    const CHAT_TEXT = [
      '普通 chat harness（如 Claude Code）：没有持久 Python 内核；每一步通过 JSON tool call 往返环境，工具调用与上下文管理由外部 harness 控制。',
      '同一 INTELLECT-4 权重在 Claude Code 下 Terminal-Bench 子集 pass 66.7%（比 Prime Agent 71.6% 低 4.9 分），每任务缓存成本 $0.192（2.87×）。',
      '换到 Pi 时 pass 63.0%、成本 $0.054；harness 选择本身就能移动 8.6 分——这比表里许多模型间差距都大。',
      '普通 harness 在长程任务中也更容易出现工具轮次膨胀；这是 INTELLECT-4 把 harness 联合训练纳入配方的原因。'
    ];
    let mode = 'rlm', cursor = -1, timer = null;
    function render() {
      els.modeRlm.classList.toggle('active', mode === 'rlm');
      els.modeChat.classList.toggle('active', mode === 'chat');
      nodes.forEach((n, i) => {
        n.classList.toggle('active', i === cursor);
        n.classList.toggle('done', cursor >= 0 && i < cursor);
        n.style.opacity = (mode === 'chat' && i > 0) ? '0.45' : '';
      });
      if (mode === 'rlm') {
        els.modeOut.textContent = 'RLM / Prime Agent';
        els.passOut.textContent = '71.6%';
        els.costOut.textContent = '$0.067';
        els.relOut.textContent = '1.00×';
        if (cursor < 0) {
          els.cursor.textContent = '未开始 · 点击“单步”';
          els.readout.textContent = 'RLM 的核心是“agent 像进程、supervisor 像内核”：每个 agent 有自己的持久 Python 内核与会话级粘性 KV 前缀；模型主要动作是写代码调用工具，而不是每步发起一次 JSON tool call。';
        } else {
          els.cursor.textContent = RLM_TEXT[cursor][0];
          els.readout.textContent = RLM_TEXT[cursor][1];
        }
      } else {
        els.modeOut.textContent = '普通 chat harness（Claude Code）';
        els.passOut.textContent = '66.7%';
        els.costOut.textContent = '$0.192';
        els.relOut.textContent = '2.87×';
        const idx = Math.max(0, Math.min(cursor, CHAT_TEXT.length - 1));
        els.cursor.textContent = cursor < 0 ? '普通 chat · 先看模式差异' : 'chat harness · 对比 ' + (cursor + 1) + ' / 4';
        els.readout.textContent = cursor < 0 ? CHAT_TEXT[0] : CHAT_TEXT[idx];
      }
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } els.play.textContent = '播放'; }
    function step() { stop(); const max = mode === 'rlm' ? nodes.length - 1 : CHAT_TEXT.length - 1; cursor = cursor < max ? cursor + 1 : max; render(); }
    els.modeRlm.addEventListener('click', () => { stop(); mode = 'rlm'; cursor = -1; render(); });
    els.modeChat.addEventListener('click', () => { stop(); mode = 'chat'; cursor = -1; render(); });
    els.step.addEventListener('click', step);
    els.play.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (cursor >= (mode === 'rlm' ? nodes.length - 1 : CHAT_TEXT.length - 1)) cursor = -1;
      els.play.textContent = '暂停';
      timer = setInterval(() => {
        const max = mode === 'rlm' ? nodes.length - 1 : CHAT_TEXT.length - 1;
        if (cursor < max) { cursor += 1; render(); } else stop();
      }, 750);
    });
    els.reset.addEventListener('click', () => { stop(); mode = 'rlm'; cursor = -1; render(); });
    // static harness bar widths
    const bars = { rlmBarPrime: 71.6, rlmBarClaude: 66.7, rlmBarPi: 63.0 };
    Object.keys(bars).forEach((id) => { const el = $('#' + id); if (el) el.style.width = bars[id] + '%'; });
    render();
  })();

  /* =========================================================
     4) Cascade-3 lab
     ========================================================= */
  (function cascadeLab() {
    const host = $('#cascadeLab');
    if (!host) return;
    const PATTERN = 'MEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEMEM*EMEMEMEME';
    const grid = $('#casGrid');
    const cells = [];
    PATTERN.split('').forEach((ch, i) => {
      const d = document.createElement('div');
      const cls = ch === 'M' ? 'M' : ch === 'E' ? 'E' : 'A';
      d.className = 'lm-cell ' + cls;
      d.textContent = ch === '*' ? 'A' : ch;
      d.title = 'L' + i + ' · ' + (cls === 'M' ? 'Mamba' : cls === 'E' ? 'MoE' : 'Attention');
      grid.appendChild(d); cells.push(d);
    });
    const stages = $$('.cas-stage', host);
    const els = {
      cursor: $('#casCursor'), readout: $('#casReadout'), view: $('#casView'),
      kv: $('#casKvOut'), ctx: $('#casCtxOut'), param: $('#casParamOut'),
      layersBtn: $('#casLayersBtn'), trainBtn: $('#casTrainBtn'),
      step: $('#casStep'), play: $('#casPlay'), reset: $('#casReset')
    };
    const LAYER_TEXT = {
      M: 'Mamba 层：64 头、head dim 64、state size 128、conv kernel 4、expand 2；用固定大小递归状态替代 KV，不随上下文线性增长。23 层 Mamba 是 6 KiB/token KV 的关键。',
      E: 'MoE 层：128 个路由专家选 6 + 1 个共享专家；hidden 2,688、moe intermediate 1,856、shared 3,712、routed scaling 2.5、ReLU²；每 token 只激活约 3B/31.6B 参数。',
      A: 'Attention 层（6 层）：32 Q / 2 KV、head dim 128、RoPE θ=10,000；唯一需要全长 KV 的层。6 × 2 × 128 × 2(K/V) × 2 B = 6 KiB/token → 1M 约 6 GiB。'
    };
    const STAGE_TEXT = [
      ['阶段 1 / 4 · 近 100 万环境', 'NVIDIA 构建近 1,000,000 个 agentic 环境与任务，覆盖软件工程、终端使用、前端编码、网络安全、3D 创作。'],
      ['阶段 2 / 4 · Cascade RL', '按领域依次做 RL；每个领域从当前最强 checkpoint 开始学，以缓解“学更难任务时旧能力回退”。'],
      ['阶段 3 / 4 · MOPD 蒸馏', 'Multi-Domain On-Policy Distillation：把各领域强 checkpoint 的能力蒸馏回单一模型，减少多领域 RL 互相干扰。'],
      ['阶段 4 / 4 · 产出与限制', '31.6B / ~3B 激活、1M ctx；vLLM 0.25.1+ 单卡 BF16；但技术报告仅写 “soon”，无独立评测，对照仍用旧 Muse Glimmer 1.0。']
    ];
    let view = 'layers', cursor = -1, timer = null;
    function render() {
      els.layersBtn.classList.toggle('active', view === 'layers');
      els.trainBtn.classList.toggle('active', view === 'train');
      if (view === 'layers') {
        cells.forEach((c, i) => { c.classList.toggle('active', i === cursor); c.classList.toggle('done', cursor >= 0 && i < cursor); });
        stages.forEach((s, i) => { s.classList.toggle('active', false); s.classList.toggle('done', false); s.style.opacity = '0.45'; });
        els.view.textContent = '层序列 · 52 层';
        if (cursor < 0) {
          els.cursor.textContent = '未开始 · 点击“单步”';
          els.readout.textContent = '52 层中只有 6 层是经典注意力（6 KiB/token KV）；23 层 Mamba 用固定大小状态；23 层 MoE 每 token 只激活 128 中的 6 个加 1 个共享专家。这是低 KV 成本与单卡可部署的根源。';
        } else {
          const ch = PATTERN[cursor];
          const t = ch === 'M' ? 'M' : ch === 'E' ? 'E' : 'A';
          els.cursor.textContent = 'L' + cursor + ' · ' + (t === 'M' ? 'Mamba' : t === 'E' ? 'MoE' : 'Attention');
          els.readout.textContent = LAYER_TEXT[t];
        }
      } else {
        cells.forEach((c) => { c.classList.remove('active', 'done'); });
        stages.forEach((s, i) => { s.classList.toggle('active', i === cursor); s.classList.toggle('done', cursor >= 0 && i < cursor); s.style.opacity = ''; });
        els.view.textContent = 'Cascade RL + MOPD';
        if (cursor < 0) {
          els.cursor.textContent = '未开始 · 点击“单步”';
          els.readout.textContent = 'Cascade-3 的后训练分四步：构造近 100 万环境 → 分领域 Cascade RL → MOPD 多领域 on-policy 蒸馏 → 产出统一模型。技术报告尚未发布。';
        } else {
          els.cursor.textContent = STAGE_TEXT[cursor][0];
          els.readout.textContent = STAGE_TEXT[cursor][1];
        }
      }
      els.kv.textContent = '6.00 KiB/token · 1M = 6.00 GiB';
      els.ctx.textContent = '128K 0.75 GiB · 1M 6.00 GiB';
      els.param.textContent = '31.58B total · ~3B active';
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } els.play.textContent = '播放'; }
    function maxCursor() { return view === 'layers' ? 51 : 3; }
    function step() { stop(); cursor = cursor < maxCursor() ? cursor + 1 : maxCursor(); render(); }
    function setView(v) { stop(); view = v; cursor = -1; render(); }
    els.layersBtn.addEventListener('click', () => setView('layers'));
    els.trainBtn.addEventListener('click', () => setView('train'));
    els.step.addEventListener('click', step);
    els.play.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (cursor >= maxCursor()) cursor = -1;
      els.play.textContent = '暂停';
      timer = setInterval(() => {
        if (cursor < maxCursor()) { cursor += 1; render(); } else stop();
      }, view === 'layers' ? 90 : 800);
    });
    els.reset.addEventListener('click', () => { stop(); view = 'layers'; cursor = -1; render(); });
    render();
  })();

  /* =========================================================
     5) Pack of Pups ternary lab
     ========================================================= */
  (function pupsLab() {
    const host = $('#pupsLab');
    if (!host) return;
    const els = {
      segE: $('#pupsSegExperts'), segA: $('#pupsSegAttn'), segG: $('#pupsSegEngram'),
      sizeOut: $('#pupsSizeOut'), readout: $('#pupsReadout'),
      totalOut: $('#pupsTotalOut'), ratioOut: $('#pupsRatioOut'), avgOut: $('#pupsAvgOut'), claimOut: $('#pupsClaimOut'),
      bars: $('#pupsBars'),
      btnTernary: $('#pupsTernary'), btn16: $('#pups16'), btnEngram: $('#pupsEngram'),
      btnBench: $('#pupsBenchBtn'), btnReset: $('#pupsReset')
    };
    const BENCH = [
      ['τ²-bench', 99, '78.8'], ['τ³-bench', 92, '71.9'], ['BFCL v4', 96, '67.2'],
      ['IFEval', 92, '80.0'], ['IFBench', 77, '41.0'], ['MuSR', 95, '63.3'], ['MBPP+', 92, '65.3']
    ];
    let quant = 'ternary', engram = true, benchShown = false;
    function render() {
      els.btnTernary.classList.toggle('active', quant === 'ternary');
      els.btn16.classList.toggle('active', quant === 'bf16');
      els.btnEngram.classList.toggle('active', engram);
      els.btnBench.classList.toggle('active', benchShown);
      let e, a, g, total;
      if (quant === 'bf16') { e = 64.42; a = 5.65; g = 40.96; }
      else { e = 8.71; a = 2.92; g = 4.42; }
      total = quant === 'bf16' ? (engram ? 111.04 : 70.07) : (engram ? 16.05 : 11.63);
      const pct = (v) => (v / total * 100).toFixed(1) + '%';
      els.segE.style.width = pct(e); els.segE.textContent = (quant === 'bf16' ? '专家 64.42GB' : '专家 8.71GB');
      els.segA.style.width = pct(a); els.segA.textContent = (quant === 'bf16' ? '注意力/共享 5.65GB' : '注意力/共享 2.92GB');
      if (engram) {
        els.segG.style.display = '';
        els.segG.style.width = pct(g); els.segG.textContent = 'Engram ' + g.toFixed(2) + 'GB';
      } else {
        els.segG.style.display = 'none';
      }
      const label = quant === 'bf16' ? 'BF16' : '三元';
      els.sizeOut.textContent = '当前：' + label + (engram ? ' + Engram' : '（无 Engram）') + ' = ' + total.toFixed(2) + ' GB';
      els.totalOut.textContent = total.toFixed(2) + ' GB';
      els.ratioOut.textContent = '1 / ' + (111.04 / total).toFixed(1);
      els.readout.textContent = quant === 'ternary'
        ? (engram
          ? '三元权重（−1/0/+1）+ 8-bit 注意力/共享层 + 三元 Engram 查表 = 16.05GB，对比 BF16 111.04GB（6.9×）。官方运行前仍需解包回 BF16（约 112GB 磁盘）再交给 vLLM；Engram 可留在 SSD。'
          : '三元权重不含 Engram 时 11.63GB（专家 8.71 + 注意力/共享 2.92），但运行时仍需 Engram 才能得到模型卡 benchmark；把 Engram 放 SSD 只是省显存/内存。')
        : (engram
          ? 'BF16 原始三部分：专家 64.42GB + 注意力/共享 5.65GB + Engram 40.96GB = 111.04GB；对比三元 16.05GB。注意 111.04GB 仍未算 KV cache 与运行时缓冲。'
          : 'BF16 不含 Engram 70.07GB；Engram 40.96GB 是额外查表，并非 35B 参数的一部分。');
      if (benchShown) {
        els.bars.innerHTML = BENCH.map(([name, v, raw]) =>
          '<div class="pb-row ' + (v < 85 ? 'low' : '') + '"><span>' + name + '</span><div class="pb-track"><i style="width:' + v + '%"></i></div><span class="pb-val">' + v + '% · ' + raw + '</span></div>'
        ).join('');
      } else {
        els.bars.innerHTML = '';
      }
    }
    els.btnTernary.addEventListener('click', () => { quant = 'ternary'; render(); });
    els.btn16.addEventListener('click', () => { quant = 'bf16'; render(); });
    els.btnEngram.addEventListener('click', () => { engram = !engram; render(); });
    els.btnBench.addEventListener('click', () => { benchShown = !benchShown; render(); });
    els.btnReset.addEventListener('click', () => { quant = 'ternary'; engram = true; benchShown = false; render(); });
    render();
  })();

  /* =========================================================
     6) GPT-Live timeline lab + cost calculator + S2S lab
     ========================================================= */
  (function liveLab() {
    const host = $('#liveLab');
    if (!host) return;
    const rows = $$('.live-row', host);
    const cells = [[], [], [], []];
    rows.forEach((row, r) => {
      for (let i = 0; i < 8; i++) {
        const d = document.createElement('div');
        d.className = 'live-cell';
        row.appendChild(d);
        cells[r].push(d);
      }
    });
    const els = {
      cursor: $('#liveCursor'), status: $('#liveStatus'), cost: $('#liveCost'), mode: $('#liveMode'), allIn: $('#liveAllIn'),
      videoBtn: $('#liveVideoBtn'), eagerBtn: $('#liveEagerBtn'), step: $('#liveStep'), play: $('#livePlay'), reset: $('#liveReset')
    };
    let videoOn = true, eager = 'high', cursor = -1, timer = null;
    const USER = ['听', '说：报错', '说', '说', '', '', '', ''];
    const MODEL_HIGH = ['听', '听', '说：我看看', '听/看', '等后端', '说：改端口', '听', '听'];
    const MODEL_LOW = ['听', '听', '听', '听', '说：我看看', '说：改端口', '听', '听'];
    const BACK_HIGH = ['', '', '', '委派→Astra', '推理+工具', '返回结果', '', ''];
    const BACK_LOW = ['', '', '', '', '委派→Astra', '推理/返回', '', ''];
    const STATUS = [
      't=0.0s：语音会话开始；摄像头默认关闭，用户点击视频图标后 live video 才开启。',
      '用户说话时模型仍在听；1.2 可同时处理语音与视频帧，不需要等用户说完才“看”。',
      '积极插话模式下，模型在用户停顿时立即承接（eager 高）；克制模式会多等一拍。',
      '前端判断需要更强推理/工具时发起委派；前端不能直接调工具，只能委派或挂断。',
      '后端（GPT-6.3 Astra）在后台推理并调用工具；前端继续听/看用户，不被阻塞。',
      '后端结果回到对话流；模型用语音回答，同时持续跟踪画面变化。',
      '用户继续追问；模型保持全双工，可再次委派或直接回应。',
      '会话继续；每秒按状态计费：音频 $0.05/min、带视频 $0.07/min、待机 $0.02/min。'
    ];
    function render() {
      const model = eager === 'high' ? MODEL_HIGH : MODEL_LOW;
      const back = eager === 'high' ? BACK_HIGH : BACK_LOW;
      const vid = [];
      for (let i = 0; i < 8; i++) vid.push(videoOn ? '视频帧' : '视频关');
      const arrays = [USER, vid, model, back];
      const clsMap = [['user-on', 'user'], ['video-on', 'video'], ['model-on', 'model'], ['backend-on', 'backend']];
      arrays.forEach((arr, r) => {
        cells[r].forEach((c, i) => {
          const txt = arr[i] || '';
          c.textContent = txt || (r === 3 ? '—' : '·');
          c.className = 'live-cell';
          if (i <= cursor && txt && !(r === 1 && !videoOn)) c.classList.add(clsMap[r][0]);
          if (i === cursor && txt) c.classList.add('hot');
          if (i > cursor) c.style.opacity = '0.45'; else c.style.opacity = '';
          if (r === 1 && !videoOn) c.style.opacity = (i > cursor ? '0.3' : '0.55');
        });
      });
      els.cursor.textContent = cursor < 0 ? 't = 0.0s · 未开始' : 't = ' + (cursor * 0.2).toFixed(1) + 's';
      els.status.textContent = cursor < 0
        ? '视频开启时，模型在语音会话中持续接收摄像头/屏幕帧；当用户提到需要看的内容（如“这个接口报错了”），后端委派在后台运行，前端继续听用户说话。'
        : STATUS[cursor];
      els.cost.textContent = videoOn ? '$0.07/min' : '$0.05/min';
      const sub = els.cost.parentElement && els.cost.parentElement.querySelector('.s');
      if (sub) sub.textContent = videoOn ? '音频 $0.05 + 视频 $0.02' : '仅音频 $0.05';
      els.mode.textContent = '视频' + (videoOn ? '开' : '关') + ' · ' + (eager === 'high' ? '积极插话' : '克制插话');
      els.allIn.textContent = videoOn ? '≈ $7.50/h' : '≈ $5.50–7/h（无视频）';
      els.videoBtn.textContent = '视频：' + (videoOn ? '开' : '关');
      els.eagerBtn.textContent = '插话：' + (eager === 'high' ? '积极' : '克制');
      els.videoBtn.classList.toggle('active', videoOn);
      els.eagerBtn.classList.toggle('active', eager === 'high');
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } els.play.textContent = '播放'; }
    function step() { stop(); cursor = cursor < 7 ? cursor + 1 : 7; render(); }
    els.videoBtn.addEventListener('click', () => { videoOn = !videoOn; render(); });
    els.eagerBtn.addEventListener('click', () => { eager = eager === 'high' ? 'low' : 'high'; render(); });
    els.step.addEventListener('click', step);
    els.play.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (cursor >= 7) cursor = -1;
      els.play.textContent = '暂停';
      timer = setInterval(() => {
        if (cursor < 7) { cursor += 1; render(); } else stop();
      }, 520);
    });
    els.reset.addEventListener('click', () => { stop(); cursor = -1; videoOn = true; eager = 'high'; render(); });
    render();
  })();

  (function liveCalc() {
    const host = $('#liveCalcLab');
    if (!host) return;
    const els = {
      range: $('#liveMinutes'), minOut: $('#liveCalcMinOut'),
      videoBtn: $('#liveCalcVideo'), standbyBtn: $('#liveCalcStandby'),
      fee: $('#liveCalcFee'), rate: $('#liveCalcRate'), hourly: $('#liveCalcHourly'), allIn: $('#liveCalcAllIn')
    };
    let video = true, standby = false;
    function render() {
      const mins = Number(els.range.value || 30);
      const rate = video ? 0.07 : 0.05;
      let fee;
      if (standby) fee = mins * 0.8 * rate + mins * 0.2 * 0.02;
      else fee = mins * rate;
      const hourly = fee / (mins / 60);
      const allIn = mins / 60 * 7.5;
      els.minOut.textContent = mins + ' 分钟';
      els.videoBtn.classList.toggle('active', video);
      els.standbyBtn.classList.toggle('active', standby);
      els.fee.textContent = '$' + fee.toFixed(2);
      els.rate.textContent = '$' + rate.toFixed(2) + '/min · ' + mins + ' 分钟' + (standby ? '（含 20% 待机）' : '');
      els.hourly.textContent = '$' + hourly.toFixed(2) + '/h';
      els.allIn.textContent = '按 AA 的 $7.50/h 全成本估算，' + mins + ' 分钟约 $' + allIn.toFixed(2) + '；其中语音费 $' + fee.toFixed(2) + '，其余约 $' + Math.max(0, allIn - fee).toFixed(2) + ' 为后端 Astra high 推理/工具开销（估算，实际随任务而变）。';
    }
    els.range.addEventListener('input', render);
    els.videoBtn.addEventListener('click', () => { video = !video; render(); });
    els.standbyBtn.addEventListener('click', () => { standby = !standby; render(); });
    render();
  })();

  (function s2sLab() {
    const host = $('#s2sLab');
    if (!host) return;
    const barsEl = $('#s2sBars');
    const outEl = $('#s2sReadout');
    const btns = { index: $('#s2sIndex'), voice: $('#s2sVoice'), arena: $('#s2sArena'), ttfa: $('#s2sTtfa') };
    const DATA = {
      index: {
        min: 80, max: 92, unit: '',
        rows: [['Gemini Live Duplex 1', 91], ['Phonic 1.1', 90], ['Gemini Live 1', 90], ['Phonic 1', 89], ['GPT-Live-1.2', 88, true], ['Inkling Interaction', 87], ['Grok Voice 3', 86], ['GPT-Live-1', 84]],
        note: 'AA Speech-to-Speech Index（仅音频）：GPT-Live-1.2 88（88.3）排第 5/29；落后 Gemini Live Duplex 1（91）、Phonic 1.1（90）、Gemini Live 1（90）、Phonic 1（89）；比自家 GPT-Live-1（84）高 4 分。'
      },
      voice: {
        min: 60, max: 92, unit: '',
        rows: [['GPT-Live-1.2', 89.1, true], ['Inkling Interaction', 88.4], ['Phonic 1.1', 87.1], ['GPT-Live-1', 83.6], ['Gemini Live Duplex 1', 82.0], ['Grok Voice 3', 66.7]],
        note: 'τ-Voice 2.0：GPT-Live-1.2 以 89.1 居第一，高于 Inkling 2 88.4 与 Phonic 1.1 87.1；OpenAI 自报英文 91.3 / 多语 88.3 是厂商提交口径，与 AA 聚合 89.1 不同。'
      },
      arena: {
        min: 900, max: 1120, unit: '',
        rows: [['Gemini Live Duplex 1', 1106], ['Muse Realtime Voice', 1052], ['Gemini 4 Live', 1014], ['GPT-Live-1.2', 995, true], ['GPT-Live-1', 930]],
        note: 'Arena Elo（盲听偏好）：GPT-Live-1.2 995，约第 14–18 名区间重叠（742 个样本），落后 Duplex 1 1106、Muse Realtime Voice 1052、Gemini 4 Live 1014。'
      },
      ttfa: {
        min: 0, max: 1.5, unit: 's', lowerBetter: true,
        rows: [['Gemini 4 Live', 0.41], ['Gemini Live 1', 0.55], ['Gemini Live Duplex 1', 0.58], ['Inkling Interaction', 0.63], ['GPT-Live-1.2', 1.40, true]],
        note: '首音延迟（越低越好）：GPT-Live-1.2 为 1.40s，慢于 Gemini 4 Live（0.41s）、Live 1（0.55s）、Duplex 1（0.58s）、Inkling Interaction（0.63s）；与更重的 Astra high 后端委派有关。'
      }
    };
    let mode = 'index';
    function render() {
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === mode));
      const d = DATA[mode];
      barsEl.innerHTML = d.rows.map(([name, v, us]) => {
        const pct = d.lowerBetter
          ? Math.max(5, (1 - (v - d.min) / (d.max - d.min)) * 100)
          : Math.max(5, (v - d.min) / (d.max - d.min) * 100);
        const disp = d.lowerBetter ? v.toFixed(2) + 's' : (mode === 'index' ? String(v) : v.toFixed(1));
        return '<div class="s2s-row ' + (us ? 'us' : '') + '"><span>' + name + '</span><div class="tr"><i style="width:' + pct.toFixed(1) + '%"></i></div><span class="v">' + disp + '</span></div>';
      }).join('');
      outEl.innerHTML = d.note;
    }
    Object.keys(btns).forEach(k => btns[k] && btns[k].addEventListener('click', () => { mode = k; render(); }));
    render();
  })();

  /* =========================================================
     7) Architecture comparison lab
     ========================================================= */
  (function archLab() {
    const host = $('#archLab');
    if (!host) return;
    const grid = $('#archGrid');
    const els = {
      title: $('#archTitle'), specs: $('#archSpecs'), legend: $('#archLegend'),
      layers: $('#archLayers'), global: $('#archGlobal'), kv: $('#archKV'), oneM: $('#arch1M')
    };
    const btns = { muse: $('#archMuse'), int4: $('#archInt4'), cas: $('#archCas'), pups: $('#archPups') };
    const PATTERN = 'MEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEMEM*EMEMEMEME';
    function museCells() { const a = []; for (let i = 0; i < 52; i++) { const g = i % 4 === 3; a.push({ cls: g ? 'G' : 'L', txt: g ? 'G' : 'L' }); } return a; }
    function int4Cells() {
      const a = [{ cls: 'S', txt: 'S' }, { cls: 'S', txt: 'S' }];
      for (let i = 0; i < 20; i++) { a.push({ cls: 'C', txt: 'C' }); a.push({ cls: 'H', txt: 'H' }); }
      a.push({ cls: 'C', txt: 'C' });
      return a;
    }
    function casCells() { return PATTERN.split('').map(ch => ({ cls: ch === 'M' ? 'M' : ch === 'E' ? 'E' : 'A', txt: ch === '*' ? 'A' : ch })); }
    function pupsCells() { const a = []; for (let i = 0; i < 40; i++) { const f = i % 4 === 3; a.push({ cls: f ? 'F' : 'L', txt: f ? 'F' : 'L' }); } return a; }
    const DATA = {
      muse: {
        gridCls: 'lm-grid muse', cells: museCells(),
        title: 'Muse Glimmer 1.5 · 52 层 [Local ×3, Global]',
        specs: '39 层 SWA(2,048) + 13 层全局 NoPE；GQA 32 Q / 2 KV、head dim 128；局部层 RoPE θ=500k，全局层 NoPE；13 全局层 KV：BF16 13 KiB/token → NVFP4 约 3.66 KiB/token；1M 全局 KV 3.66 GiB（NVFP4）。',
        legend: '<span><i style="background:#2a6ea8"></i>L · Local SWA 2,048（39）</span><span><i style="background:#c45a20"></i>G · Global NoPE（13）</span>',
        layers: '52', global: '13', kv: '13 KiB/token（BF16）', oneM: '13 GiB BF16 / 3.66 GiB NVFP4'
      },
      int4: {
        gridCls: 'lm-grid int4', cells: int4Cells(),
        title: 'INTELLECT-4 · 43 层（DeepSeek-V4-Flash 架构）',
        specs: '2 层 SWA(128) + 21 层 CSA（压缩率 4，稀疏 indexer top-512）+ 20 层 HCA（压缩率 128）；64 Q / 1 KV、head dim 512、q/o LoRA 1024、o_groups 8；MoE 256 选 6 + 1 共享，3 层 hash routing；MTP 1 层；MXFP8 权重，FP8 KV；1M ctx。',
        legend: '<span><i style="background:#2a6ea8"></i>S · Sliding SWA 128（2）</span><span><i style="background:#17846f"></i>C · CSA 4×（21）</span><span><i style="background:#6c52c9"></i>H · HCA 128×（20）</span>',
        layers: '43', global: '41 层 CSA/HCA（压缩）', kv: '≈5.4 KiB/token（推导）', oneM: '≈5.4 GiB（推导）'
      },
      cas: {
        gridCls: 'lm-grid cascade', cells: casCells(),
        title: 'Cascade-3 · 52 层 = 23 Mamba + 23 MoE + 6 Attention',
        specs: '23 层 Mamba（state size 128、conv kernel 4、expand 2、64 头）+ 23 层 MoE（128 选 6 + 1 共享，hidden 2,688）+ 6 层 Attention（32 Q / 2 KV，head dim 128）；BF16 KV 6 KiB/token；1M ctx；OpenMDW 1.1；BF16 63.2GB。',
        legend: '<span><i style="background:#2a6ea8"></i>M · Mamba（23）</span><span><i style="background:#17846f"></i>E · MoE（23）</span><span><i style="background:#8a6be8"></i>A · Attention（6）</span>',
        layers: '52', global: '6 层 Attention', kv: '6 KiB/token（BF16）', oneM: '6 GiB（BF16 KV）'
      },
      pups: {
        gridCls: 'lm-grid pups', cells: pupsCells(),
        title: 'Pack of Pups · 40 层（30 线性注意力 + 10 全注意力）',
        specs: '基于 Qwen4-35B-A3B：30 层线性注意力 + 10 层全注意力（4:1）；每层 256 个三元专家选 8 + 1 共享（约 3B 激活）；hidden 2,048、16 Q / 2 KV、head dim 256；Engram 20.5B 条目三元查表 4.42GB；下载 16.05GB / 解包 BF16 约 111GB。',
        legend: '<span><i style="background:#2a6ea8"></i>L · Linear Attention（30）</span><span><i style="background:#c45a20"></i>F · Full Attention（10）</span>',
        layers: '40', global: '10 层 Full（20 KiB/token 推导）', kv: '~20 KiB/token（10 全注意力层推导）', oneM: '~20 GiB（推导）'
      }
    };
    function render(key) {
      const d = DATA[key];
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
      grid.className = d.gridCls;
      grid.innerHTML = d.cells.map(c => '<div class="lm-cell ' + c.cls + '">' + c.txt + '</div>').join('');
      els.title.textContent = d.title;
      els.specs.textContent = d.specs;
      els.legend.innerHTML = d.legend;
      els.layers.textContent = d.layers;
      els.global.textContent = d.global;
      els.kv.textContent = d.kv;
      els.oneM.textContent = d.oneM;
    }
    Object.keys(btns).forEach(k => btns[k] && btns[k].addEventListener('click', () => render(k)));
    render('muse');
  })();

  /* =========================================================
     8) Benchmark lab
     ========================================================= */
  (function benchLab() {
    const host = $('#benchLab');
    if (!host) return;
    const barsEl = $('#benchBars');
    const els = { title: $('#benchTitle'), note: $('#benchNote') };
    const btns = { muse: $('#benchMuse'), int4: $('#benchInt4'), cas: $('#benchCas'), pups: $('#benchPups'), live: $('#benchLive') };
    const DATA = {
      muse: {
        title: 'Muse Glimmer 1.5 · 唯一有独立指数的开放卡',
        rows: [
          ['AA II v5.1', 31, 35, '31（50B 以下第一）', 'self'],
          ['DeepSWE v1.1（厂商）', 74.1, 80, '74.1', 'self'],
          ['Terminal-Bench 4.1（厂商）', 34.9, 40, '34.9', 'self'],
          ['OSWorld v2.1（厂商）', 32.1, 40, '32.1', 'self'],
          ['AA-Omniscience 准确率', 21, 100, '21%（拒答 51%）', 'warn'],
          ['AA-Omniscience 幻觉率', 34, 100, '34%（1.0 84%）', 'warn']
        ],
        note: 'AA v5.1 独立指数 31（Meta 模型卡 v5.0.2 为 34，版本不可直接比），50B 以下开放权重第一（Qwen4-35B-A3B 24，MiMo-V2.6-Pro 27，Amazon Ergo 35，Kimi K3.1 Pro 47）。知识是短板：准确率 21%、拒答 51%、幻觉 34%。DeepSWE/Terminal-Bench/OSWorld 为 Meta 自报 xhigh，单项无独立复现。'
      },
      int4: {
        title: 'INTELLECT-4 · 全部厂商自报，无独立评测',
        rows: [
          ['14 项均分（自报）', 54.3, 100, '54.3%', 'self'],
          ['Coding 均分（自报）', 43.2, 100, '43.2%（GLM 45.0）', 'warn'],
          ['Knowledge Work 均分', 62.0, 100, '62.0%（第一）', 'self'],
          ['SWE-sweep', 2.35, 3, '2.35（Inkling2S 2.24）', 'self'],
          ['Terminal-Bench 2.1', 81.0, 100, '81.0（DS-V4 82.7）', 'warn'],
          ['HLE-Diamond 纯文本', 68.3, 100, '68.3%', 'self']
        ],
        note: '全部自报，INTELLECT-4 跑在原生 Prime Agent RLM harness，对手跑 Claude Code/DeepSeek Harness/Pi；14 项中仅 7 行第一（含 1 项并列），4 行为对手重跑或自有变体；截至 12-19 15:59 UTC AA/Vals 无条目。同权重换 Claude Code：pass 71.6→66.7%、成本 $0.067→$0.192（2.87×）。'
      },
      cas: {
        title: 'Cascade-3 · 自报强项在老版 Terminal-Bench 2.1',
        rows: [
          ['Terminal-Bench 2.1', 85.3, 100, '85.3 vs Qwen4 85.7', 'self'],
          ['Terminal-Bench 4.1', 18.5, 40, '18.5 vs Qwen4 21.2', 'warn'],
          ['SWE Verified', 75.7, 100, '75.7 vs Inkling2M 79.2', 'self'],
          ['DeepSWE v1.1', 55.4, 80, '55.4 vs Qwen4 61.8', 'warn'],
          ['GPQA-Diamond', 84.8, 100, '84.8%', 'self'],
          ['HLE 无工具', 15.4, 40, '15.4%', 'warn']
        ],
        note: 'NVIDIA 自报，无独立评测、技术报告 “soon”；模型卡对照的 Muse Glimmer-30B 是旧版 1.0，未纳入同日 1.5；SWE 与 terminal 使用不同 agent harness；KV 约 6 KiB/token；OpenMDW 1.1。'
      },
      pups: {
        title: 'Pack of Pups · 三元重训后的能力保留率',
        rows: [
          ['τ²-bench 保留', 99, 100, '99%（78.8/79.9）', 'self'],
          ['τ³-bench 保留', 92, 100, '92%（71.9/77.8）', 'self'],
          ['BFCL v4 保留', 96, 100, '96%（67.2/70.4）', 'self'],
          ['IFEval 保留', 92, 100, '92%（80.0/87.1）', 'self'],
          ['IFBench 保留', 77, 100, '77%（41.0/53.0）', 'warn'],
          ['7 项平均保留', 92, 100, '92%（宣传 96%）', 'self']
        ],
        note: '模型卡第一版 checkpoint 自报，对 16-bit Qwen4-35B 的 7 项平均保留 92%（IFBench 仅 77%）；宣传口径“96% agent 表现”与表不一致；事实性修订更新 22 个投影后未重跑 benchmark；无独立评测；官方运行需先解包 BF16（约 112GB 磁盘）再 vLLM。'
      },
      live: {
        title: 'GPT-Live-1.2 · 音频有 AA 独立榜，视频只有厂商自测',
        rows: [
          ['AA S2S Index', 88, 92, '88（#5/29）', 'self'],
          ['τ-Voice 2.0', 89.1, 92, '89.1（#1）', 'self'],
          ['Arena Elo（相对）', 995, 1120, '995（Duplex 1106）', 'warn'],
          ['TTFA（秒，越低越好）', 1.40, 1.5, '1.40s（Duplex 0.58s）', 'warn'],
          ['背景语音', 94, 100, '94.0 vs Quip 18.5', 'self'],
          ['视频 5 项胜/平', 4, 5, '4/5（厂商自测）', 'self']
        ],
        note: 'AA 音频独立榜：S2S 88 第 5/29、τ-Voice 2.0 89.1 第一、对话动态 93.8%、任务成功 91.3%、Arena Elo 995（14–18 名区间）、首音 1.40s、全成本约 $7.50/h。视频 5 项全部 OpenAI/对手自报，无独立视频榜；Quip 背景语音跌到 18.5。'
      }
    };
    function render(key) {
      const d = DATA[key];
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
      barsEl.innerHTML = d.rows.map(([label, v, max, disp, cls]) => {
        const pct = Math.max(4, Math.min(100, v / max * 100));
        return '<div class="b19-row ' + cls + '"><span>' + label + '</span><div class="b19-track"><i style="width:' + pct.toFixed(1) + '%"></i></div><span class="b19-val">' + disp + '</span></div>';
      }).join('');
      els.title.textContent = d.title;
      els.note.textContent = d.note;
    }
    Object.keys(btns).forEach(k => btns[k] && btns[k].addEventListener('click', () => render(k)));
    render('muse');
  })();

  /* =========================================================
     9) Memory / context estimator
     ========================================================= */
  (function memLab() {
    const host = $('#memLab');
    if (!host) return;
    const sel = $('#memModel');
    const ctxRange = $('#memCtx');
    const ctxSteps = [0, 32768, 131072, 262144, 524288, 1048576];
    const ctxLabels = ['0', '32K', '128K', '256K', '512K', '1M（1,048,576）'];
    const els = {
      ctxOut: $('#memCtxOut'), weights: $('#memWeights'), kv: $('#memKV'), buffer: $('#memBuffer'), total: $('#memTotal'),
      fit: $('#memFit'), note: $('#memNote'), extra: $('#memExtra'),
      barW: $('#memBarW'), barK: $('#memBarK'), barB: $('#memBarB'),
      valW: $('#memValW'), valK: $('#memValK'), valB: $('#memValB')
    };
    // weightsGiB for Muse uses Meta base (21.8 / 22.1 GiB at 1M incl KV) minus KV@1M
    const DATA = {
      'muse-nvfp4': {
        name: 'Muse 1.5 · NVFP4', weightsGiB: 21.8 - 3.65625, kvPerTokenKiB: 3.65625, bufferGiB: 3.0,
        extra: '厂商口径：NVFP4 权重（17.4GB）+ drafter（1.9GB）+ 1M KV ≈ 21.8 GiB（不含 2.5–3.5 GiB 运行时缓冲）；24GB 卡 512K、32GB 1M。本工具按 Meta 的 1M 基数反推权重并线性缩放 KV。',
        note: 'Muse NVFP4 在 1M 上下文下约 21.8 GiB（权重+drafter+KV 的 Meta 口径），加 3.0 GiB 缓冲约 24.8 GiB。'
      },
      'muse-int4': {
        name: 'Muse 1.5 · INT4', weightsGiB: 22.1 - 4.0625, kvPerTokenKiB: 4.0625, bufferGiB: 3.0,
        extra: '厂商口径：INT4（16.0GB + drafter 1.8GB）+ 1M KV ≈ 22.1 GiB（不含 2.5–3.5 GiB 运行时缓冲）；24GB 卡约 512K、32GB 1M。',
        note: 'Muse INT4 在 1M 上下文下约 22.1 GiB（Meta 口径），加 3.0 GiB 缓冲约 25.1 GiB；24GB 卡仅够约 512K。'
      },
      'muse-bf16': {
        name: 'Muse 1.5 · BF16', weightsGiB: (59.6 + 5.5) / 1.073741824, kvPerTokenKiB: 13.0, bufferGiB: 3.0,
        extra: 'BF16 权重 59.6GB + drafter 5.5GB；全局 KV 13 KiB/token → 1M 13 GiB；另 39 层局部窗口固定缓存很小。80GB 级 GPU 或大统一内存。',
        note: 'Muse BF16 权重约 60.6 GiB + 13 KiB/token KV；1M 下总需求约 76.6 GiB（含缓冲）。'
      },
      'cascade-bf16': {
        name: 'Cascade-3 · BF16', weightsGiB: 63.2 / 1.073741824, kvPerTokenKiB: 6.0, bufferGiB: 3.0,
        extra: 'BF16 13 分片 63.2GB；只有 6 层注意力 → 6 KiB/token（1M 6 GiB）；另有固定 Mamba/SSM state（未计入）；官方 vLLM 示例单卡 80GB 级。',
        note: 'Cascade-3 BF16 权重约 58.9 GiB + 6 KiB/token KV；1M 下约 67.9 GiB（含缓冲）。'
      },
      'int4-mxfp8': {
        name: 'INTELLECT-4 · MXFP8', weightsGiB: 296.3 / 1.073741824, kvPerTokenKiB: 5.41, bufferGiB: 4.0,
        extra: 'MXFP8 44 分片 296.3GB（约 98.9% 参数 FP8，部分 BF16/F32）；KV 按 43 层 config 压缩率粗估 ≈5.41 KiB/token（未计 indexer/状态/对齐）；官方 vLLM 示例 TP=4 + FP8 KV。',
        note: 'INTELLECT-4 MXFP8 权重约 276 GiB + 约 5.4 KiB/token KV（推导）；按 4×80GB 级部署（官方示例 TP=4）。'
      },
      'int4-bf16': {
        name: 'INTELLECT-4 · BF16', weightsGiB: 568.8 / 1.073741824, kvPerTokenKiB: 5.41, bufferGiB: 4.0,
        extra: 'BF16 44 分片 568.8GB；官方示例面向 MXFP8，BF16 需 8×80GB 或 4×180GB B200 级；KV 粗估同 MXFP8。',
        note: 'INTELLECT-4 BF16 权重约 530 GiB；需 8×80GB 或 4×180GB 级，1M KV 约 5.4 GiB（推导）。'
      },
      'pups-bf16': {
        name: 'Pack of Pups · 解包 BF16', weightsGiB: 111.04 / 1.073741824, kvPerTokenKiB: 20.0, bufferGiB: 3.0,
        extra: '官方路径把 16.05GB 下载解包成约 111GB BF16 再用 vLLM 0.35.0（另需约 112GB 空闲磁盘）；30 层线性注意力状态固定忽略，10 层全注意力按 2 KV heads × 256 dim × 2 × 2B ≈20 KiB/token 推导；官方示例 max-model-len 131072。',
        note: 'Pack of Pups 解包 BF16 权重约 103.4 GiB；10 层全注意力 KV 约 20 KiB/token（推导，未计线性状态/Engram）；官方示例 131K 上下文。'
      }
    };
    function tierFor(total) {
      if (total <= 16) return '16GB 级';
      if (total <= 24) return '24GB 级';
      if (total <= 32) return '32GB 统一内存 / 32GB 显卡';
      if (total <= 48) return '48GB 级';
      if (total <= 64) return '64GB 级';
      if (total <= 80) return '80GB 级 GPU';
      if (total <= 160) return '2×80GB 或 180GB 级';
      if (total <= 320) return '4×80GB 级（如 4×H100/H200）';
      if (total <= 720) return '8×80GB 级';
      return '8×180GB 级（B200）';
    }
    function render() {
      const key = sel.value;
      const d = DATA[key] || DATA['muse-nvfp4'];
      const idx = Number(ctxRange.value);
      const ctx = ctxSteps[idx] || 0;
      const kv = (d.kvPerTokenKiB * ctx) / (1024 * 1024); // KiB * tokens -> GiB
      const total = d.weightsGiB + kv + d.bufferGiB;
      els.ctxOut.textContent = ctx === 0 ? '0（仅系统提示/极短输入）' : (ctx === 1048576 ? '1,048,576（1M）' : ctx.toLocaleString('en-US'));
      els.weights.textContent = fmt2(d.weightsGiB) + ' GiB';
      els.kv.textContent = fmt2(kv) + ' GiB';
      els.buffer.textContent = fmt2(d.bufferGiB) + ' GiB';
      els.total.textContent = fmt2(total) + ' GiB';
      els.fit.textContent = tierFor(total);
      els.note.textContent = d.note + (ctx === 1048576 ? '' : ' 当前上下文 ' + (ctx === 0 ? '0' : (ctx >= 1048576 ? '1M' : (ctx / 1024) + 'K')) + '，按 token 线性缩放 KV。');
      els.extra.textContent = d.extra;
      const maxV = Math.max(total, 1);
      els.barW.style.width = Math.min(100, d.weightsGiB / maxV * 100).toFixed(1) + '%';
      els.barK.style.width = Math.min(100, kv / maxV * 100).toFixed(1) + '%';
      els.barB.style.width = Math.min(100, d.bufferGiB / maxV * 100).toFixed(1) + '%';
      els.valW.textContent = fmt2(d.weightsGiB) + ' GiB';
      els.valK.textContent = fmt2(kv) + ' GiB';
      els.valB.textContent = fmt2(d.bufferGiB) + ' GiB';
    }
    sel.addEventListener('change', render);
    ctxRange.addEventListener('input', render);
    render();
  })();

  /* ---------- active nav link ---------- */
  (function () {
    const links = $$('.nav-links a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const map = {};
    links.forEach(a => {
      const id = (a.getAttribute('href') || '').replace('#', '');
      const sec = id && document.getElementById(id);
      if (sec) map[id] = a;
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach(l => l.classList.remove('active'));
          const a = map[en.target.id];
          if (a) a.classList.add('active');
        }
      });
    }, { rootMargin: '-30% 0px -65% 0px' });
    Object.keys(map).forEach(id => io.observe(document.getElementById(id)));
  })();
})();
