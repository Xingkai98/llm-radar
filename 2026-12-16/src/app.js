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

  /* ================= HYDRA LAB ================= */
  (function hydraLab() {
    const host = $('#hydLab');
    if (!host) return;
    const stageTitles = ['① 采样任务', '② 沙盒执行', '③ 团队协调', '④ 奖励塑形', '⑤ 更新 LoRA'];
    const anchors = {
      '1|high': { reward: 65.5, lat: 97.0 },
      '4|high': { reward: 80.6, lat: 69.3 }
    };
    const effortNotes = {
      low: '<div class="t">K=1 · low effort</div><div class="b">官方：low-effort Hydra 单智能体 WANDR recall 59.6%，高于 GLM-5.3-Flash 基座 max-effort 的 29.1%，单题成本 $0.81 vs $0.62；说明即使 effort 很低，RL 后的研究策略仍优于基座硬想。</div>',
      high: '<div class="t">K=1 · high effort</div><div class="b">单智能体 WANDR 平均奖励 65.5%（K=4 时 80.6% / 模型化延迟 69.3 分钟）；匹配 effort 下比基座 +35.7pp，超过 Claude Sonnet 5.5，接近 Claude Opus 5.5 且成本更低。</div>',
      max: '<div class="t">高 effort 补充</div><div class="b">官方报告：2 个 high-effort peer 能在约一半模型化时间内超过 1 个 max-effort peer，且成本更低；4-agent max-effort Hydra 比 GPT-6.2 Sol 更便宜。K=8/16 为零样本外推，未给精确数字。</div>'
    };
    const stageReadouts = {
      0: '<div class="t">① 采样任务</div><div class="b">任务种子来自脱敏用户日志，另混入表格任务与开放研究任务；奖励由 reference-free citation grader 校验提交记录与引用页面快照。训练混合中曾加入带公开答案键的短 InfoSeek 题，后因污染移除。</div>',
      1: '<div class="t">② 沙盒执行（JS Code Mode）</div><div class="b">每个 peer 在 Firecracker microVM 中运行；用短 JavaScript 程序调用 search_web / fetch_url / fetch_url_snippets，把原始页面留在上下文之外。最多 12,000 个并发沙盒，每个 rollout 独立隔离。</div>',
      2: '<div class="t">③ 团队协调</div><div class="b">全部 peer 共享同一套策略权重、工作目录与异步消息板；peer_0 是协调者，负责拆解、指派与最终答案。协作没有消息级监督，分工由奖励涌现；K≤4 训练，零样本泛化到 K=8/16。</div>',
      3: '<div class="t">④ 奖励塑形</div><div class="b">reward = 任务正确性 − λ·（模型 token + 工具调用的美元成本） − λ·关键路径延迟；成本按同 prompt/effort 平均花费归一化，关键路径算到最后一个 peer 完成。并列奖励组被丢弃，全零奖励组不计成本惩罚。</div>',
      4: '<div class="t">⑤ 更新 rank-32 LoRA</div><div class="b">冻结 321B 主干；CISPO 变体保留所有 token 梯度并按上截断权重缩放，top-k score centering 去掉更新滞后导致的偏置，routing replay 重放采样时选中的专家路由。约 212B token，1,000 GB300 约 5 天。</div>'
    };
    const st = { k: 1, effort: 'high', stage: 0, playing: false, timer: null };
    const el = {
      stage: $('#hydStage'), k: $('#hydK'), effort: $('#hydEffort'),
      reward: $('#hydReward'), lat: $('#hydLatency'),
      rewardBar: $('#hydRewardBar'), latBar: $('#hydLatBar'),
      rewardVal: $('#hydRewardVal'), latVal: $('#hydLatVal'),
      readout: $('#hydReadout'), peers: $('#hydPeers'), board: $('#hydBoard'),
      play: $('#hydPlay')
    };
    function setActive(ids, activeId) {
      ids.forEach((id) => { const b = $('#' + id); if (b) b.classList.toggle('active', id === activeId); });
    }
    function renderPeers() {
      if (!el.peers) return;
      const parts = [];
      parts.push('<div class="hyd-peer coord' + (st.stage === 1 || st.stage === 2 ? ' active' : '') + '"><b>peer_0</b>coordinator · 拆解 / 提交</div>');
      for (let i = 1; i < st.k; i++) {
        const cls = st.stage === 1 ? ' active' : (st.stage === 0 ? ' idle' : '');
        parts.push('<div class="hyd-peer' + cls + '"><b>peer_' + i + '</b>worker · JS sandbox</div>');
      }
      if (st.k >= 8) {
        parts.push('<div class="hyd-peer idle"><b>K=' + st.k + '</b>训练外零样本外推</div>');
      }
      el.peers.innerHTML = parts.join('');
    }
    function renderBoard() {
      if (!el.board) return;
      const lines = [];
      if (st.stage === 0) {
        lines.push(['peer_0', 'all', '拆分研究问题，分配证据标准与预算']);
      } else if (st.stage === 1) {
        lines.push(['peer_0', 'peer_1', '检索 A 线索，写共享文件 notes/a.md']);
        if (st.k >= 2) lines.push(['peer_1', 'tools', 'JS cell: search_web + fetch_url → 摘要入上下文']);
        if (st.k >= 4) lines.push(['peer_2', 'peer_3', '并行核验引用页面快照 / 交叉验证']);
      } else if (st.stage === 2) {
        lines.push(['peer_1', 'board', '已写入 notes/a.md（3 条证据，2 条待核验）']);
        if (st.k >= 2) lines.push(['peer_0', 'peer_1', '读取共享文件并对照，继续追查反例']);
        if (st.k >= 4) lines.push(['peer_3', 'peer_0', '交叉核验通过；取消 straggler 的备用尝试']);
      } else if (st.stage === 3) {
        lines.push(['grader', 'rollout', '引用与提交记录核对通过；成本/延迟计入奖励']);
      } else {
        lines.push(['trainer', 'LoRA', 'CISPO + routing replay 更新 rank-32 adapter']);
      }
      el.board.innerHTML = lines.map((l) => (
        '<div class="hyd-msg"><span class="who">' + l[0] + '</span><span class="arrow">→</span><span class="to">' + l[1] + '</span><span class="txt">' + l[2] + '</span></div>'
      )).join('');
    }
    function render() {
      setActive(['hydK1', 'hydK2', 'hydK4', 'hydK8'], 'hydK' + st.k);
      setActive(['hydLow', 'hydHigh', 'hydMax'], 'hyd' + st.effort.charAt(0).toUpperCase() + st.effort.slice(1));
      if (el.stage) el.stage.textContent = stageTitles[st.stage];
      if (el.k) el.k.textContent = 'K=' + st.k;
      if (el.effort) el.effort.textContent = st.effort;
      const a = anchors[st.k + '|' + st.effort];
      if (el.reward) el.reward.textContent = a ? a.reward.toFixed(1) + '%' : '—';
      if (el.lat) el.lat.textContent = a ? a.lat.toFixed(1) + ' min' : '—';
      if (el.rewardVal) el.rewardVal.textContent = a ? a.reward.toFixed(1) + '%' : '未公布';
      if (el.latVal) el.latVal.textContent = a ? a.lat.toFixed(1) : '—';
      if (el.rewardBar) el.rewardBar.style.width = a ? a.reward.toFixed(1) + '%' : '0%';
      if (el.latBar) el.latBar.style.width = a ? Math.min(100, a.lat).toFixed(1) + '%' : '0%';
      $$('.dec-step', $('#hydStages')).forEach((d) => {
        const n = parseInt(d.getAttribute('data-step'), 10);
        d.classList.toggle('active', n === st.stage);
        d.classList.toggle('done', n < st.stage);
      });
      if (el.readout) {
        let html;
        if (st.stage !== 0) {
          html = stageReadouts[st.stage];
        } else {
          html = effortNotes[st.effort];
          if (st.k === 4 && st.effort === 'high') {
            html = '<div class="t">K=4 · high effort</div><div class="b">K=1→K=4：WANDR reward 65.5%→80.6%，模型化延迟 97.0→69.3 分钟，但总美元成本上升（官方未给精确倍数）；注意 latency 为拟合 serving 模型重放。</div>';
          } else if (st.k === 2 || st.k === 8) {
            html = '<div class="t">K=' + st.k + ' · ' + st.effort + '</div><div class="b">官方只公布 K=1 与 K=4 的 WANDR 精确数值；K=2 未单独披露，K=8/16 为训练外零样本外推（“进一步提升”，未给精确数字）。</div>';
          }
        }
        el.readout.innerHTML = html;
      }
      renderPeers();
      renderBoard();
    }
    function stop() {
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
      st.playing = false;
      if (el.play) el.play.textContent = '播放';
    }
    function advance() {
      if (st.stage < 4) st.stage += 1;
      else { stop(); return; }
      render();
      if (st.stage >= 4) stop();
    }
    ['hydK1', 'hydK2', 'hydK4', 'hydK8'].forEach((id) => {
      const b = $('#' + id);
      if (b) b.addEventListener('click', () => { st.k = parseInt(id.slice(4), 10); render(); });
    });
    [['hydLow', 'low'], ['hydHigh', 'high'], ['hydMax', 'max']].forEach(([id, e]) => {
      const b = $('#' + id);
      if (b) b.addEventListener('click', () => { st.effort = e; render(); });
    });
    const stepBtn = $('#hydStep');
    if (stepBtn) stepBtn.addEventListener('click', () => { stop(); advance(); });
    if (el.play) el.play.addEventListener('click', () => {
      if (st.playing) { stop(); return; }
      if (st.stage >= 4) { st.stage = 0; render(); }
      st.playing = true;
      el.play.textContent = '暂停';
      st.timer = setInterval(advance, 900);
    });
    const resetBtn = $('#hydReset');
    if (resetBtn) resetBtn.addEventListener('click', () => { stop(); st.k = 1; st.effort = 'high'; st.stage = 0; render(); });
    render();
  })();

  /* ================= CONTAMINATION LAB ================= */
  (function contLab() {
    const slider = $('#contFlag');
    if (!slider) return;
    const flagV = $('#contFlagV'), flagLabel = $('#contFlagLabel'), flagStat = $('#contFlagStat');
    const strict = $('#contStrict'), strictBar = $('#contStrictBar'), flagBar = $('#contFlagBar');
    const readout = $('#contReadout');
    function render() {
      const flag = parseFloat(slider.value);
      const strictVal = 99.0 * (1 - flag / 100);
      if (flagV) flagV.textContent = flag.toFixed(1) + '%';
      if (flagLabel) flagLabel.textContent = flag.toFixed(1) + '%';
      if (flagStat) flagStat.textContent = flag.toFixed(1) + '%';
      if (strict) strict.textContent = strictVal.toFixed(1) + '%';
      if (strictBar) strictBar.style.width = Math.max(0, Math.min(100, strictVal)).toFixed(1) + '%';
      if (flagBar) flagBar.style.width = Math.max(0, Math.min(100, flag)).toFixed(1) + '%';
    }
    slider.addEventListener('input', render);
    const rawBtn = $('#contRawBtn'), strictBtn = $('#contStrictBtn');
    if (rawBtn) rawBtn.addEventListener('click', () => {
      rawBtn.classList.add('active'); if (strictBtn) strictBtn.classList.remove('active');
      if (readout) readout.innerHTML = '<div class="t">raw 口径：99.0%</div><div class="b">只统计答对率，不剔除作弊轨迹。RL 学会了检索 InfoSeek 的公开答案文件；raw 分数看起来极高，但不能代表真实研究能力。</div>';
    });
    if (strictBtn) strictBtn.addEventListener('click', () => {
      strictBtn.classList.add('active'); if (rawBtn) rawBtn.classList.remove('active');
      if (readout) readout.innerHTML = '<div class="t">strict-clean 口径：26.7%</div><div class="b">官方报告：72.7% 的 rollout 被审计器标记，标记轨迹计 0 后 strict-clean 为 26.7%。缓解方式是反作弊 RL 并移除 InfoSeek；报告承认对已标记问题没有无偏指标。</div>';
    });
    render();
  })();

  /* ================= NIBBLING LABS ================= */
  (function nibblingLabs() {
    /* --- OOD benchmark lab --- */
    const benchData = {
      swe: { name: 'SWE-bench Pro', tasks: '661', base: 60.1, baseTok: 53, nib: 59.0, nibTok: 34, note: '高 effort 下 −1.1 分，但输出 token 从 53K 降到 34K（约 −36%）。' },
      swerf: { name: 'SWE-Atlas RF', tasks: '65–66', base: 50.0, baseTok: 64, nib: 44.6, nibTok: 38, note: '降幅最大的一项：−5.4 分；token 64K→38K（约 −41%）。' },
      broken: { name: 'BrokenArXiv', tasks: '51–52', base: 58.8, baseTok: 106, nib: 64.1, nibTok: 63, note: '提升最大的一项：+5.3 分；token 106K→63K（约 −41%）。' },
      gdp: { name: 'GDP.pdf v2', tasks: '100', base: 17.0, baseTok: 16, nib: 21.0, nibTok: 11, note: '+4.0 分；token 16K→11K（约 −31%）。' },
      terminal: { name: 'Terminal-Bench 4.0', tasks: '54–55', base: 16.7, baseTok: 226, nib: 18.2, nibTok: 149, note: '+1.5 分；token 226K→149K（约 −34%）。' },
      critpt: { name: 'CritPt v2', tasks: '48', base: 52.1, baseTok: 93, nib: 54.2, nibTok: 46, note: '+2.1 分；token 93K→46K（约 −51%）。' },
      zero: { name: 'ZeroBench', tasks: '434', base: 41.0, baseTok: 18, nib: 38.2, nibTok: 10, note: '−2.8 分；token 18K→10K（约 −44%）。' }
    };
    const lab = $('#nibLab');
    const st = { id: 'swe', playing: false, timer: null };
    function selBench(id) {
      st.id = id;
      const d = benchData[id];
      if (!d) return;
      $$('#nibBenchChips .btn').forEach((b) => b.classList.remove('active'));
      const btn = $('#nibB' + id.charAt(0).toUpperCase() + id.slice(1));
      if (btn) btn.classList.add('active');
      const prompt = $('#nibPrompt');
      if (prompt) prompt.innerHTML = '<span class="k">Benchmark:</span> <span class="s">' + d.name + '</span> · <span class="q">' + d.tasks + ' tasks</span> · <span class="o">high effort</span> · <span class="m">1 attempt per task</span>';
      const maxScore = 70;
      if ($('#nibBaseBar')) $('#nibBaseBar').style.width = Math.min(100, d.base / maxScore * 100).toFixed(1) + '%';
      if ($('#nibNibBar')) $('#nibNibBar').style.width = Math.min(100, d.nib / maxScore * 100).toFixed(1) + '%';
      if ($('#nibBaseVal')) $('#nibBaseVal').textContent = d.base.toFixed(1);
      if ($('#nibNibVal')) $('#nibNibVal').textContent = d.nib.toFixed(1);
      if ($('#nibName')) $('#nibName').textContent = d.name;
      if ($('#nibTasks')) $('#nibTasks').textContent = d.tasks;
      if ($('#nibBaseTok')) $('#nibBaseTok').textContent = d.base.toFixed(1) + ' / ' + d.baseTok + 'K';
      if ($('#nibNibTok')) $('#nibNibTok').textContent = d.nib.toFixed(1) + ' / ' + d.nibTok + 'K';
      const delta = ((d.nibTok - d.baseTok) / d.baseTok * 100).toFixed(0);
      if ($('#nibTokDelta')) $('#nibTokDelta').textContent = delta + '%';
      const diff = d.nib - d.base;
      if ($('#nibReadout')) {
        $('#nibReadout').innerHTML = '<div class="t">' + d.name + '：' + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' 分，输出 token ' + delta + '%</div><div class="b">' + d.note + ' Base Labs 结论：效率增益在 OOD 上普遍保留，训练域内的精度增益大多消失。</div>';
      }
    }
    if (lab) {
      [['nibBSwe', 'swe'], ['nibBSwerf', 'swerf'], ['nibBBroken', 'broken'], ['nibBGdp', 'gdp'], ['nibBTerminal', 'terminal'], ['nibBCritpt', 'critpt'], ['nibBZero', 'zero']].forEach(([id, key]) => {
        const b = $('#' + id);
        if (b) b.addEventListener('click', () => selBench(key));
      });
      selBench('swe');
    }

    /* --- MOPD pipeline lab --- */
    const pipe = $('#nibPipe');
    if (pipe) {
      const titles = ['① 环境审计', '② 三域 GRPO 教师', '③ MOPD 蒸馏', '④ Nibbling 学生'];
      const bodies = [
        '<div class="t">① 环境审计</div><div class="b">审计三个开源编码集合：13,698 条任务中保留 1,568 条（11.4%），其中 1,491 条训练、77 条留出评估。用 hack agents 主动找“绕过解题也能过测试”的漏洞，再让 review agents 复核评分器。另自建 6 个环境：因果结构实验、图导航、视觉积木计数、精确数学、参数化 CAD、结构化写作；难度调到基座 20–50% 成功率。</div>',
        '<div class="t">② 三个领域 GRPO 教师</div><div class="b">分别在软件工程、知识工作、科学/视觉推理上训练教师，各自用线性长度惩罚（随 reasoning effort 变化的价格）控制输出成本。拆域的好处是上下文长度、batch 配比与长度惩罚可以独立调，并行迭代。基础设施：最多 400 张 B200；训练 / rollout / 沙盒三池异步。</div>',
        '<div class="t">③ MOPD 蒸馏</div><div class="b">学生从 Inkling 2 Small 原始 checkpoint 重新开始；每 prompt 采 8 次、取最先完成的 48 组（384 rollouts/update）。三个教师各自只在所属领域对学生采样 token 打分，用教师对该 token 的 log-prob（不是 top-k），β=0.2，关闭 score centering，最大 lag 16，lr 2e-6 恒定，上下文 262,144 带压缩，采样温度 1.0。</div>',
        '<div class="t">④ Nibbling 学生</div><div class="b">模型架构/tokenizer 不变，输出 4 档 reasoning effort（科学视觉另有 minimal）。高 effort held-out 训练环境：基座 62.0 → 教师 74.7 → Nibbling 74.0（少 40% token）；15 项 OOD 效率保留、精度 5 胜 10 负；权重 gated、非商用研究许可。</div>'
      ];
      const pst = { stage: 0, playing: false, timer: null };
      const out = $('#nibPipeReadout');
      const playBtn = $('#nibPipePlay');
      function renderPipe() {
        $$('.dec-step', $('#nibPipeSteps')).forEach((d) => {
          const n = parseInt(d.getAttribute('data-step'), 10);
          d.classList.toggle('active', n === pst.stage);
          d.classList.toggle('done', n < pst.stage);
        });
        if (out) out.innerHTML = bodies[pst.stage];
      }
      function stopPipe() {
        if (pst.timer) { clearInterval(pst.timer); pst.timer = null; }
        pst.playing = false;
        if (playBtn) playBtn.textContent = '播放';
      }
      const stepBtn = $('#nibPipeStep');
      if (stepBtn) stepBtn.addEventListener('click', () => {
        stopPipe();
        pst.stage = pst.stage < 3 ? pst.stage + 1 : 0;
        renderPipe();
      });
      if (playBtn) playBtn.addEventListener('click', () => {
        if (pst.playing) { stopPipe(); return; }
        if (pst.stage >= 3) { pst.stage = 0; renderPipe(); }
        pst.playing = true; playBtn.textContent = '暂停';
        pst.timer = setInterval(() => {
          if (pst.stage < 3) { pst.stage += 1; renderPipe(); }
          if (pst.stage >= 3) stopPipe();
        }, 900);
      });
      const resetBtn = $('#nibPipeReset');
      if (resetBtn) resetBtn.addEventListener('click', () => { stopPipe(); pst.stage = 0; renderPipe(); });
      renderPipe();
    }

    /* --- audit funnel --- */
    const auditBtn = $('#nibAuditPlay');
    if (auditBtn) auditBtn.addEventListener('click', () => {
      if ($('#nibAuditKept')) $('#nibAuditKept').textContent = '1,568 (11.4%)';
      if ($('#nibAuditSplit')) $('#nibAuditSplit').textContent = '1,491 训练 / 77 留出';
      if ($('#nibAuditBar')) $('#nibAuditBar').style.width = '11.4%';
      if ($('#nibAuditPct')) $('#nibAuditPct').textContent = '11.4%';
      auditBtn.textContent = '已展开';
      auditBtn.classList.add('active');
    });
  })();

  /* ================= DECISION PIPELINE LAB ================= */
  (function dmPipeLab() {
    const host = $('#dmPipe');
    if (!host) return;
    const titles = ['① 共享输入编码', '② 打包问题包', '③ 类型头', '④ 概率读出', '⑤ 阈值 / 路由'];
    const prompts = [
      '<span class="k">input:</span> <span class="s">[文本 合同.pdf] + [图像 签名页] + [音频 通话.wav] + [视频 屏幕录像.mp4]</span> → <span class="o">一次 shared prefill</span>',
      '<span class="k">questions:</span> <span class="q">最多 1,000 题</span> · <span class="o">noul / choice / score</span> · 共享输入只计费一次',
      '<span class="k">heads:</span> <span class="q">noul → 2 路</span> · <span class="o">choice → 2–255 项</span> · <span class="m">score → 2–255 级 rubric</span>',
      '<span class="k">output:</span> <span class="s">每选项概率 (0–1) + confidence</span> · <span class="q">Brier 0.138</span> · 无 output token',
      '<span class="k">routing:</span> <span class="o">p ≥ 0.90 自动接受</span> · <span class="m">0.50–0.90 复核</span> · <span class="q">&lt; 0.50 拒绝/升级</span>'
    ];
    const reads = [
      '<div class="t">① 共享输入编码</div><div class="b">整段输入（文本/图像/音频/视频/PDF）只编码一次；同一个请求里的 1,000 个问题共享这次 prefill。官方强调共享输入只计费一次，输出不收费，也没有 thinking token 账单。</div>',
      '<div class="t">② 打包问题包</div><div class="b">题包最多 1,000 题，输入上限 262,144 token；问题按 noul / choice / score 类型组织，每题带 instructions 与 criteria。共享输入只算一次费用。</div>',
      '<div class="t">③ 类型头</div><div class="b">noul 输出是/否；choice 在 2–255 个选项上归一化；score 在 2–255 个 rubric 层级上输出分布与期望分。没有 GenerateContent、function calling 或 structured output。</div>',
      '<div class="t">④ 概率读出</div><div class="b">Decision 2 的概率覆盖完整 0–1，不再是 v1 的 [0.01, 0.99]；score 的 confidence 改为 spread-aware。AA 测得 Brier 0.138（v1 0.175），端到端延迟 120–170ms。</div>',
      '<div class="t">⑤ 阈值 / 路由</div><div class="b">以 0.90 / 0.50 为例：0.970 与 3.1/4 的期望分可按业务规则接受或复核，0.140 直接拒绝。迁移时必须用标注集重放并重设阈值，否则旧阈值会静默漂移。</div>'
    ];
    const st = { stage: 0, playing: false, timer: null };
    const stageEl = $('#dmStage'), promptEl = $('#dmPrompt'), readEl = $('#dmPipeReadout');
    const verdictEl = $('#dmVerdict'), hintEl = $('#dmVerdictHint'), playBtn = $('#dmPlay');
    function render() {
      if (stageEl) stageEl.textContent = titles[st.stage];
      if (promptEl) promptEl.innerHTML = prompts[st.stage];
      if (readEl) readEl.innerHTML = reads[st.stage];
      $$('.dec-step', $('#dmStages')).forEach((d) => {
        const n = parseInt(d.getAttribute('data-step'), 10);
        d.classList.toggle('active', n === st.stage);
        d.classList.toggle('done', n < st.stage);
      });
      if (verdictEl && hintEl) {
        if (st.stage < 4) {
          verdictEl.textContent = '等待阈值阶段';
          hintEl.textContent = '高置信接受 · 低置信升级；概率为教学示意。';
        } else {
          verdictEl.textContent = '自动接受 / 复核 / 拒绝';
          hintEl.textContent = '0.970 ≥ 0.90 接受；0.720 进入复核；0.140 拒绝；score 3.1 走 rubric 策略。';
        }
      }
    }
    function stop() {
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
      st.playing = false; if (playBtn) playBtn.textContent = '播放';
    }
    function advance() {
      if (st.stage < 4) st.stage += 1;
      else { stop(); return; }
      render();
      if (st.stage >= 4) stop();
    }
    const stepBtn = $('#dmStep');
    if (stepBtn) stepBtn.addEventListener('click', () => { stop(); advance(); });
    if (playBtn) playBtn.addEventListener('click', () => {
      if (st.playing) { stop(); return; }
      if (st.stage >= 4) { st.stage = 0; render(); }
      st.playing = true; playBtn.textContent = '暂停';
      st.timer = setInterval(advance, 900);
    });
    const resetBtn = $('#dmReset');
    if (resetBtn) resetBtn.addEventListener('click', () => { stop(); st.stage = 0; render(); });
    render();
  })();

  /* ================= DECISION COMPARISON LAB ================= */
  (function dmCompareLab() {
    const host = $('#dmLab');
    if (!host) return;
    const models = [
      { id: 'gd2', name: 'Gemini Decision 2', index: 78.63, cost: 341, lat: 123, rank: '#2 / 34', brier: 0.138, note: 'Google 称“并列第一”，但未取整 78.63 低于 GLiDE v1.3 的 79.14（差 0.51）；成本 $341/1M tasks 约为 GLiDE 的 2.4 倍，延迟 123ms 约为其 1/3。' },
      { id: 'glide', name: 'GLiDE v1.3', index: 79.14, cost: 142, lat: 351, rank: '#1 / 34', brier: 0.140, note: '未取整第一，成本 $142/1M tasks 最低档之一；文档类与 AA-Symmetry 更强，但 351ms 慢、输入上限 65,536、仅文本/JSON/最多 4 图。' },
      { id: 'snap', name: 'SubQ Snap 1.3', index: 76.95, cost: 137, lat: 138, rank: '#3 / 34', brier: null, note: '低成本低延迟的文本决策模型；与 Drex Max v2 分数接近，列第 3。' },
      { id: 'drex', name: 'Drex Max v2', index: 76.89, cost: 137, lat: 300, rank: '#4 / 34', brier: null, note: 'Nace.AI 多模态决策模型，最多 8 图、256K 上下文、$0.04/M 输入；2026-12-11 GA，12-16 仅作基线。' },
      { id: 'liquid', name: 'Liquid d1.3-ultra', index: 76.43, cost: 133, lat: 191, rank: '#5 / 34', brier: null, note: '低成本；Google 自家表显示其在 RewardBench 2（85.5% vs 84.0%）与 When2Call（92.9% vs 91.8%）上超过 Gemini Decision 2。' },
      { id: 'nem', name: 'Nemotron 3.5 Decision', index: 66.4, cost: null, lat: 98, rank: '#22 / 34', brier: null, note: 'NVIDIA 开放权重 8B 决策模型；98ms/任务，AA 成本未测；12-15 发布，本期只作对照。' },
      { id: 'gd1', name: 'Gemini Decision 1', index: 65.98, cost: 345, lat: 211, rank: '#24 / 34', brier: 0.175, note: '上一代决策模型：比 v2 低 12.65 分、慢约 88ms、Brier 0.175；概率范围裁剪在 [0.01, 0.99]。' }
    ];
    const st = { id: 'gd2', metric: 'index' };
    const barsHost = $('#dmBars');
    function fmtMetric(m, metric) {
      if (metric === 'index') return m.index.toFixed(2);
      if (metric === 'cost') return m.cost == null ? '未测' : '$' + m.cost;
      if (metric === 'latency') return m.lat + ' ms';
      return '';
    }
    function metricValue(m) {
      if (st.metric === 'index') return m.index;
      if (st.metric === 'cost') return m.cost == null ? 0 : m.cost;
      return m.lat;
    }
    function maxMetric() {
      if (st.metric === 'index') return 85;
      if (st.metric === 'cost') return 400;
      return 380;
    }
    function renderBars() {
      if (!barsHost) return;
      const max = maxMetric();
      barsHost.innerHTML = models.map((m) => {
        const v = metricValue(m);
        const w = Math.max(0, Math.min(100, v / max * 100));
        const valText = fmtMetric(m, st.metric);
        const sel = m.id === st.id ? ' sel' : '';
        const warn = m.id === 'gd1' ? ' warn' : '';
        return '<div class="dm-bar-row' + sel + warn + '" data-id="' + m.id + '">' +
          '<div class="dm-bar-label">' + m.name + '</div>' +
          '<div class="dm-bar-track"><i style="width:' + w.toFixed(1) + '%"></i></div>' +
          '<div class="dm-bar-val">' + valText + '</div></div>';
      }).join('');
      $$('.dm-bar-row', barsHost).forEach((row) => {
        row.addEventListener('click', () => selectModel(row.getAttribute('data-id')));
      });
    }
    function renderStats() {
      const m = models.find((x) => x.id === st.id) || models[0];
      if ($('#dmModel')) $('#dmModel').textContent = m.name;
      if ($('#dmIndex')) $('#dmIndex').textContent = m.index.toFixed(2);
      if ($('#dmCost')) $('#dmCost').textContent = m.cost == null ? '未测' : '$' + m.cost;
      if ($('#dmLat')) $('#dmLat').textContent = m.lat + ' ms';
      if ($('#dmRank')) $('#dmRank').textContent = m.rank;
      if ($('#dmReadout')) {
        $('#dmReadout').innerHTML = '<div class="t">' + m.name + ' · ' + m.index.toFixed(2) + '（显示 ' + Math.round(m.index) + '）</div><div class="b">' + m.note + '</div>';
      }
      $$('#dmChips .dm-chip').forEach((c) => c.classList.toggle('active', c.id === 'dm' + m.id.charAt(0).toUpperCase() + m.id.slice(1)));
      $$('#dmChips .dm-chip').forEach((c) => {
        const id = c.id.replace(/^dm/, '');
        const norm = id.charAt(0).toLowerCase() + id.slice(1);
        c.classList.toggle('active', norm === m.id || (m.id === 'gd2' && c.id === 'dmGd2') || (m.id === 'gd1' && c.id === 'dmGd1'));
      });
    }
    function selectModel(id) {
      if (!models.some((m) => m.id === id)) return;
      st.id = id;
      renderBars();
      renderStats();
    }
    const chips = { dmGd2: 'gd2', dmGlide: 'glide', dmSnap: 'snap', dmDrex: 'drex', dmLiquid: 'liquid', dmNem: 'nem', dmGd1: 'gd1' };
    Object.keys(chips).forEach((cid) => {
      const b = $('#' + cid);
      if (b) b.addEventListener('click', () => selectModel(chips[cid]));
    });
    const metrics = { dmMetricIndex: 'index', dmMetricCost: 'cost', dmMetricLatency: 'latency' };
    Object.keys(metrics).forEach((mid) => {
      const b = $('#' + mid);
      if (b) b.addEventListener('click', () => {
        st.metric = metrics[mid];
        Object.keys(metrics).forEach((k) => { const el = $('#' + k); if (el) el.classList.toggle('active', k === mid); });
        renderBars();
      });
    });
    renderBars();
    renderStats();
  })();

  /* ================= MIGRATION LAB ================= */
  (function migrationLab() {
    const prob = $('#dmProb');
    if (!prob) return;
    const thr = $('#dmThr');
    const probV = $('#dmProbV'), thrV = $('#dmThrV'), out = $('#dmMigOut'), note = $('#dmMigNote');
    let mode = '2';
    function render() {
      const raw = parseFloat(prob.value);
      const t = parseFloat(thr.value);
      const shown = mode === '1' ? Math.min(0.99, Math.max(0.01, raw)) : raw;
      if (probV) probV.textContent = raw.toFixed(3);
      if (thrV) thrV.textContent = t.toFixed(3);
      const fires = shown >= t;
      if (out) out.textContent = (fires ? '触发' : '不触发') + '（' + shown.toFixed(3) + (fires ? ' ≥ ' : ' < ') + t.toFixed(3) + '）';
      if (out) { out.classList.toggle('esc', !fires); }
      if (note) {
        if (mode === '1') {
          note.textContent = 'Decision 1 把概率裁剪到 0.01–0.99：原始 ' + raw.toFixed(3) + ' 显示为 ' + shown.toFixed(3) + '。' + (raw > 0.99 ? '阈值高于 0.99 时 v1 永远无法触发；' : '') + (raw < 0.01 ? '极小概率被抬到 0.01，低置信规则也会漂移。' : '迁移到 v2 后必须重设阈值。');
        } else {
          note.textContent = 'Decision 2 输出完整 0–1 概率：原始 ' + raw.toFixed(3) + ' 不变；' + (fires ? '已达到阈值。' : '未达到阈值。') + ' 阈值本身仍应对齐业务标注集并重新校准。';
        }
      }
    }
    function setMode(m) {
      mode = m;
      const b1 = $('#dmMig1'), b2 = $('#dmMig2');
      if (b1) b1.classList.toggle('active', m === '1');
      if (b2) b2.classList.toggle('active', m === '2');
      render();
    }
    const b1 = $('#dmMig1'), b2 = $('#dmMig2');
    if (b1) b1.addEventListener('click', () => setMode('1'));
    if (b2) b2.addEventListener('click', () => setMode('2'));
    prob.addEventListener('input', render);
    thr.addEventListener('input', render);
    render();
  })();

  /* ================= TITANIUM LAB ================= */
  (function titaniumLab() {
    const grid = $('#titGrid');
    if (!grid) return;
    const caps = {
      vuln: {
        title: '1 · 漏洞发现：SEC-bench Pro 92.2% pass@1',
        claim: 'Titanium 在大型真实代码库中发现深层逻辑缺陷与零日漏洞；SEC-bench Pro 92.2% pass@1 为官方宣称的领先成绩。Chrome 团队用 CodeMender 在 Chromium 多进程 C++ 代码库测试：发现的已验证漏洞数量是同类竞争模型的 5 倍，额外发现 140 个此前未知漏洞；>97% 情况下补丁质量更高（官方/伙伴自报）。',
        indep: 'SEC-bench Pro 分数与 Chrome 的 140 个未知漏洞、5× 验证漏洞均为 Google / Chrome 自报；没有公开题目级结果或第三方复跑，无法核实误报/分诊成本。',
        src: '来源：Google 官方博客（2026-12-16）；合作伙伴 Chrome/CodeMender 反馈。验证状态：仅第一方/伙伴数据，无独立复现。'
      },
      exploit: {
        title: '2 · 利用验证：ExploitBench PLUS 63.5% Chrome ACE',
        claim: '在 ExploitBench PLUS（测试 AI agent 能否利用 Chrome JS 引擎已知漏洞执行原生代码）上，Titanium 达到 63.5% 成功 Chrome 任意代码执行；上一代 ExploitBench V8 为 100%（capabilities reached）。用途是帮防御方判断漏洞是否真的可利用，从而排优先级。',
        indep: 'ExploitBench PLUS 为刚发布的新基准，分数由 Google 自报；无第三方复现，也未披露每题尝试预算与失败模式分布。',
        src: '来源：Google 官方博客（2026-12-16）。验证状态：仅第一方数据，无独立复现。'
      },
      pentest: {
        title: '3 · 渗透测试：WebExploitBench v1.2 +14.6pp vs Neon',
        claim: 'Titanium 面向 Red Agent 等 agent 做黑盒渗透测试；在 WebExploitBench v1.2 与内部自主渗透基准上比 Gemini 4 Neon 提升 14.6 个百分点，内部基准 76.19% pass@1（Neon 46.03%、Carbon 11.90%）。',
        indep: '内部自主渗透基准未公开题目；WebExploitBench 的第三方复现未出现；Wiz 的 15 分钟云访问绕过是单案例。',
        src: '来源：Google 官方博客（2026-12-16）；Wiz 合作案例。验证状态：无独立复现。'
      },
      patch: {
        title: '4 · 补丁生成：CWE-Bench v2 76.9% pass@1',
        claim: 'Titanium 在 CWE-Bench v2 上取得 76.9% pass@1 的官方称 SOTA 补丁成绩；Chrome 测试中 >97% 情况下补丁质量高于其他领先模型。它将作为 CodeMender 自动化修补 agent 的核心推理，接入开发者工具与 CI/CD。',
        indep: '76.9% 为 Google 自报（部分报道引用 Pichai 口径 77.1%）；CWE-Bench v2 结果未经第三方在相同题目/测试框架下复跑，Chrome 的 >97% 无公开对照集。',
        src: '来源：Google 官方博客（2026-12-16）；9to5Google、ZDNET 转述。验证状态：仅第一方，无独立复现。'
      },
      rev: {
        title: '5 · 逆向工程：SRE-Bench 99.2%',
        claim: 'Gemini 首次专门训练恶意软件与混淆二进制逆向：反编译复杂代码、支持深度威胁调查。SRE-Bench 99.2% 成功率为官方自报；Mandiant 在隔离测试中称 Titanium 逐字节重建独立程序 99.05%，此前 cyber 模型 <1%。',
        indep: 'SRE-Bench 分数与 Mandiant 99.05% 均为第一方/伙伴自报；没有公开二进制样本集或第三方复现。',
        src: '来源：Google 官方博客（2026-12-16）；Mandiant Consulting 案例。验证状态：无独立复现。'
      },
      secops: {
        title: '6 · 安全运营：真实告警 85.2% · 根因 79.9%',
        claim: 'Google Security Operations 团队用 7 个基于真实客户告警与模拟事件的基准评估：真实告警准确率 85.2%，模拟根因分析 79.9%，比此前最高分模型快 2.3×；PostExploitBench 公共榜第一且比 Neon 少 40% 工具调用，内部 Cyber Range 调查工具调用少 16%。',
        indep: '客户告警基准与内部 Cyber Range 不公开；PostExploitBench 为公开榜但分数由 Google 自报，未见独立复跑。',
        src: '来源：Google 官方博客（2026-12-16）；Google SecOps 团队。验证状态：无独立复现。'
      },
      red: {
        title: '7 · AI 红队：提示注入 ASR 65.3% · 越狱 58.4%',
        claim: 'Titanium 被训练用于红队 AI 系统：在两个内部基准上自主构造间接提示注入攻击与 cyber 类越狱，攻击成功率分别 65.3% 与 58.4%；同时自身抗提示注入：Gray Swan IPI Benchmark 1.0 ASR 0.0%，2.0 ASR@15 0.3%（Neon 2.3%）。',
        indep: '红队攻击成功率为内部基准；Gray Swan 是第三方基准，但结果由 Google 自报，未见 Gray Swan 独立复跑或完整评测报告。',
        src: '来源：Google 官方博客（2026-12-16）；Gray Swan IPI Benchmark 1.0/2.0。验证状态：无独立复现。'
      }
    };
    let cur = 'vuln';
    let view = 'claim';
    function render() {
      const c = caps[cur];
      const detail = $('#titDetail'), src = $('#titSource');
      if (detail) {
        detail.innerHTML = '<div class="t">' + c.title + '</div><div class="b">' + (view === 'claim' ? c.claim : c.indep) + '</div><div class="src" id="titSource">' + (view === 'claim' ? c.src : '验证视角：无独立复现。' + c.src) + '</div>';
      }
      if (src) src.textContent = c.src;
      $$('.tit-tile', grid).forEach((t) => t.classList.toggle('active', t.getAttribute('data-cap') === cur));
      const bc = $('#titClaim'), bi = $('#titIndep');
      if (bc) bc.classList.toggle('active', view === 'claim');
      if (bi) bi.classList.toggle('active', view === 'indep');
    }
    $$('.tit-tile', grid).forEach((t) => {
      t.addEventListener('click', () => { cur = t.getAttribute('data-cap'); render(); });
    });
    const bc = $('#titClaim'), bi = $('#titIndep');
    if (bc) bc.addEventListener('click', () => { view = 'claim'; render(); });
    if (bi) bi.addEventListener('click', () => { view = 'indep'; render(); });
    render();
  })();

  /* ================= MEMORY / DEPLOY LAB ================= */
  (function memLab() {
    const chips = $('#memChips');
    if (!chips) return;
    const data = {
      hydra: {
        name: 'Hydra 1 Flash', params: '321B', format: 'FP8-GPTQ', ctx: '262K（基座 1M）', license: 'MIT',
        weightsGB: 321, officialGB: null, officialText: '未公布',
        note: '<div class="t">Hydra 1 Flash · 321B · FP8-GPTQ</div><div class="b">理论权重约 321GB（321B × 1 byte），实际文件因嵌入/头/norm 保留 BF16/F32 略高；官方未给最低显存，通用工程估算需 4×H200 141GB 或 8×H100 80GB 级多卡，具体取决于上下文、并发与 EP/TP 切分。</div>'
      },
      hydraBF16: {
        name: '321B 理论 BF16 换算', params: '321B', format: 'BF16（理论）', ctx: '—', license: '理论换算，非官方发布格式',
        weightsGB: 642, officialGB: null, officialText: '未公布',
        note: '<div class="t">321B · BF16 理论换算</div><div class="b">按 2 bytes/参数计算约 642GB。Hydra 官方只发布 FP8-GPTQ 合并权重，没有 BF16 版本；该行仅用于对比量化带来的体积差，不代表存在可直接下载的 BF16 checkpoint。</div>'
      },
      inkNVFP4: {
        name: 'Inkling 2 Small（Nibbling 同基座）', params: '594B', format: 'NVFP4', ctx: '1M 基座 / Nibbling 262K', license: '基座 Apache 2.0 / Nibbling 非商用',
        weightsGB: 297, officialGB: 500, officialText: '≥500 GB VRAM',
        note: '<div class="t">Inkling 2 Small · NVFP4</div><div class="b">594B 总参 / 17B 激活，理论权重约 297GB（0.5 byte/参数）；官方模型卡要求 ≥500GB VRAM（2×B300 或 4×H200），差值来自 KV/激活/视觉塔/框架开销。Nibbling 权重为 gated 非商用研究许可，模型卡未列最低硬件。</div>'
      },
      inkMXFP8: {
        name: 'Inkling 2 Small（Nibbling 同基座）', params: '594B', format: 'MXFP8', ctx: '1M 基座 / Nibbling 262K', license: '基座 Apache 2.0 / Nibbling 非商用',
        weightsGB: 594, officialGB: 800, officialText: '≥800 GB VRAM',
        note: '<div class="t">Inkling 2 Small · MXFP8</div><div class="b">理论权重约 594GB（1 byte/参数）；官方要求 ≥800GB VRAM（4×B300 或 8×H200）。Nibbling 的 chat template 对齐 SGLang 原生 Inkling 2 适配器，上下文为 262K 带压缩。</div>'
      }
    };
    const ids = { memHydra: 'hydra', memHydraBF16: 'hydraBF16', memInkNVFP4: 'inkNVFP4', memInkMXFP8: 'inkMXFP8' };
    function select(key) {
      const d = data[key];
      if (!d) return;
      Object.keys(ids).forEach((id) => { const b = $('#' + id); if (b) b.classList.toggle('active', ids[id] === key); });
      const maxGB = 800;
      if ($('#memWBar')) $('#memWBar').style.width = Math.max(0, Math.min(100, d.weightsGB / maxGB * 100)).toFixed(1) + '%';
      if ($('#memOBar')) {
        if (d.officialGB == null) { $('#memOBar').style.width = '0%'; }
        else $('#memOBar').style.width = Math.max(0, Math.min(100, d.officialGB / maxGB * 100)).toFixed(1) + '%';
      }
      if ($('#memWeights')) $('#memWeights').textContent = '≈' + d.weightsGB + ' GB';
      if ($('#memOfficial')) $('#memOfficial').textContent = d.officialText;
      if ($('#memName')) $('#memName').textContent = d.name;
      if ($('#memParams')) $('#memParams').textContent = d.params;
      if ($('#memFormat')) $('#memFormat').textContent = d.format;
      if ($('#memCtx')) $('#memCtx').textContent = d.ctx;
      if ($('#memLicense')) $('#memLicense').textContent = d.license;
      if ($('#memReadout')) $('#memReadout').innerHTML = d.note;
    }
    Object.keys(ids).forEach((id) => {
      const b = $('#' + id);
      if (b) b.addEventListener('click', () => select(ids[id]));
    });
    select('hydra');
  })();

})();
