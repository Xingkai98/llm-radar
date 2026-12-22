(function () {
  'use strict';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const fmtInt = (n) => Number(n).toLocaleString('en-US');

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
    }, { threshold: 0.04, rootMargin: '0px 0px -24px 0px' });
    els.forEach(e => io.observe(e));
  })();

  /* ---------- tooltip ---------- */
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

  /* ---------- nav active section ---------- */
  (function () {
    const links = $$('.nav-links a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const map = {};
    links.forEach(a => { const id = a.getAttribute('href').slice(1); if (id) map[id] = a; });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(l => l.classList.remove('active'));
          map[en.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0.01 });
    Object.keys(map).forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
  })();

  /* =========================================================
     1. Claude 5.6 safeguard router
     ========================================================= */
  (function routerLab() {
    const out = $('#routePath');
    if (!out) return;
    const reqText = $('#routeReqText'), reqSub = $('#routeReqSub');
    const clsText = $('#routeClsText'), clsSub = $('#routeClsSub');
    const badge = $('#routeBadge');
    const outTitle = $('#routerOutTitle'), note = $('#routerNote');
    const modelOut = $('#routerModelOut'), verdictOut = $('#routerVerdict'), fallbackOut = $('#routerFallback');
    const extra = $('#routerExtra');
    const nodeReq = $('#routeNodeReq'), nodeCls = $('#routeNodeCls'), nodeOut = $('#routeNodeOut');
    const steps = $$('#routePipeline .rp-step');
    const btnModelOpus = $('#routerModelOpus'), btnModelSonnet = $('#routerModelSonnet');
    const reqBtns = {
      code: $('#reqCode'), cyber: $('#reqCyber'), bio: $('#reqBio'),
      crypto: $('#reqCrypto'), pretrain: $('#reqPretrain'), kernel: $('#reqKernel'), image: $('#reqImage')
    };
    const models = {
      opus: { name: 'Opus 5.6', extra: 'Opus 5.6 默认 30 天数据保留；Sonnet 5.6 在 claude.ai 免费档默认可用。' },
      sonnet: { name: 'Sonnet 5.6', extra: 'Sonnet 5.6 是 claude.ai 免费档默认模型；无 Fast mode 列表；thinking 始终开启。' }
    };
    const reqs = {
      code: {
        label: '普通编码', sub: '安全代码开发', cls: '策略分类器', clsSub: '第一方产品 / 选择加入 API',
        badge: 'ALLOW', status: 'ok', verdict: '正常回答', fallback: '无',
        path: (m) => m + ' → 正常回答',
        title: (m) => m + ' · 普通编码',
        note: '安全代码开发（包括找漏洞、修漏洞）是允许的；但分类器目前也会拦很多防御性安全工作，需通过 Cyber Verification Program 申请更少限制的访问。'
      },
      cyber: {
        label: '网络安全', sub: '攻击性 / 越界安全请求', cls: 'cyber 分类器', clsSub: '与 Opus 5.5 同政策',
        badge: 'FALLBACK', status: 'warn', verdict: '拦截并回退', fallback: { opus: 'Claude Opus 4.8', sonnet: 'Claude Sonnet 5' },
        path: (m, fb) => m + ' → 回退 ' + fb,
        title: (m) => m + ' · 网络安全',
        note: '网络安全分类器按 Opus 5.5 同政策执行：多数防御性安全工作也会被拦；被拦请求回退到更早模型。Cyber Verification Program 可解禁授权安全工作。'
      },
      bio: {
        label: '双用途生物', sub: '生物研究 / 高风险请求', cls: 'bio 分类器', clsSub: 'dual-use biology',
        badge: 'FALLBACK', status: 'warn', verdict: '拦截并回退', fallback: { opus: 'Claude Opus 5', sonnet: 'Claude Sonnet 5.5' },
        path: (m, fb) => m + ' → 回退 ' + fb,
        title: (m) => m + ' · 双用途生物',
        note: '双用途生物研究被分类器拦截并回退；研究机构可申请 Life Sciences Verification Program。Sonnet 5.6 是首款带生物分类器的 Sonnet；Opus 5.6 因此触及 CB-2 并延迟发布。'
      },
      crypto: {
        label: '密码学 / 数论研究', sub: '密码分析 / 数论 / 复杂度 / 量子算法', cls: 'cryptanalysis 分类器', clsSub: '范围较 Opus 5.5 扩大',
        badge: 'REDIRECT', status: 'warn', verdict: '拦截 / 回退', fallback: { opus: '更早 Claude 模型（版本未逐一公布）', sonnet: '更早 Claude 模型（版本未逐一公布）' },
        path: (m) => m + ' → 拦截 / 回退更早模型',
        title: (m) => m + ' · 密码学 / 数论研究',
        note: '密码分析分类器覆盖密码学、数论、复杂度、量子算法，有时波及代数几何/组合数学；官方承认会误伤良性研究。具体回退版本未在系统卡逐一列明。'
      },
      pretrain: {
        label: 'LLM 预训练研究', sub: '前沿 AI 研发 / pretraining', cls: 'AI R&D 分类器', clsSub: '窄范围前沿 LLM 研发',
        badge: 'FALLBACK', status: 'warn', verdict: '拦截并回退', fallback: { opus: 'Claude Opus 5.5', sonnet: 'Claude Sonnet 5' },
        path: (m, fb) => m + ' → 回退 ' + fb,
        title: (m) => m + ' · LLM 预训练研究',
        note: 'Opus 5.6 额外阻断 LLM 预训练研究（窄范围前沿 AI 研发）；Sonnet 5.6 无这条专门规则但经训练调整限制相关能力；两模型都阻断非标准 ML 加速器 kernel 开发。'
      },
      kernel: {
        label: '非标准加速器 kernel', sub: '非标准 ML 加速器 kernel 开发', cls: 'AI R&D 分类器', clsSub: 'kernel / accelerator',
        badge: 'FALLBACK', status: 'warn', verdict: '拦截并回退', fallback: { opus: 'Claude Opus 5.5', sonnet: 'Claude Sonnet 5' },
        path: (m, fb) => m + ' → 回退 ' + fb,
        title: (m) => m + ' · 非标准加速器 kernel',
        note: '非标准 ML 加速器 kernel 开发被拦截并回退；普通编码与传统 AI/ML 研发不受影响（官方表述）。'
      },
      image: {
        label: '有害图像（消费/Team）', sub: '成人 / NCII / 儿童安全', cls: '图像安全分类器', clsSub: '仅消费与 Team 计划',
        badge: 'REJECT', status: 'bad', verdict: '直接拒绝（不回退）', fallback: '无（不回退）',
        path: (m) => m + ' → 直接拒绝（不回退）',
        title: (m) => m + ' · 有害图像',
        note: '消费/Team 计划的有害图像请求（成人内容、非自愿私密影像、儿童安全）直接拒绝，不回退模型；模型本身不直接输出图像文件，但可写 SVG/HTML 代码。'
      }
    };
    let model = 'opus';
    let req = 'code';
    function render() {
      const m = models[model];
      const r = reqs[req];
      const fb = typeof r.fallback === 'object' ? r.fallback[model] : r.fallback;
      const path = r.path(m.name, fb);
      reqText.textContent = r.label;
      reqSub.textContent = r.sub;
      clsText.textContent = r.cls;
      clsSub.textContent = r.clsSub;
      out.textContent = path;
      badge.textContent = r.badge;
      outTitle.textContent = r.title(m.name);
      note.textContent = r.note;
      modelOut.textContent = m.name;
      verdictOut.textContent = r.verdict;
      fallbackOut.textContent = r.fallback;
      extra.textContent = m.extra;
      [nodeReq, nodeCls, nodeOut].forEach(n => n.classList.remove('active', 'ok', 'warn', 'bad'));
      nodeReq.classList.add('active');
      nodeCls.classList.add('active');
      nodeOut.classList.add(r.status);
      steps.forEach((s, i) => {
        s.classList.remove('on', 'done');
        if (r.status === 'ok') { s.classList.add('done'); }
        else { if (i < 2) s.classList.add('done'); if (i === 2) s.classList.add('on'); if (i === 3) s.classList.add('done'); }
      });
      btnModelOpus.classList.toggle('active', model === 'opus');
      btnModelSonnet.classList.toggle('active', model === 'sonnet');
      Object.keys(reqBtns).forEach(k => reqBtns[k] && reqBtns[k].classList.toggle('active', k === req));
    }
    btnModelOpus.addEventListener('click', () => { model = 'opus'; render(); });
    btnModelSonnet.addEventListener('click', () => { model = 'sonnet'; render(); });
    Object.keys(reqBtns).forEach(k => { if (reqBtns[k]) reqBtns[k].addEventListener('click', () => { req = k; render(); }); });
    render();
  })();

  /* =========================================================
     2. Claude 5.6 effort / fast mode
     ========================================================= */
  (function effortLab() {
    const score = $('#effScore');
    if (!score) return;
    const level = $('#effLevel'), cost = $('#effCost'), compare = $('#effCompare');
    const noteTitle = $('#effNoteTitle'), note = $('#effNote');
    const fastOut = $('#effFastOut'), fastSub = $('#effFastSub'), fastBtn = $('#effFast');
    const btns = { low: $('#effLow'), xhigh: $('#effXhigh'), max: $('#effMax') };
    const data = {
      low: {
        score: '59', level: 'Opus 5.6 · Low', cost: '$1.42', compare: 'Opus 5.5 Max：55 分 @ $12.22',
        title: 'Low：以 $1.42 达到 Opus 5.5 Max 的 59 分',
        note: 'AA 报告 Opus 5.6 Low 以 $1.42/任务达到 59 分，与 Opus 5.5 Max（55 分，$12.22/任务）同级或更高，约为其 1/9 成本；适合日常高吞吐。'
      },
      xhigh: {
        score: '62', level: 'Opus 5.6 · Xhigh', cost: '$3.35', compare: 'Fable 5.2 Max：62 分 @ $32.63',
        title: 'Xhigh：与 Fable 5.2 Max 同分，成本约 1/10',
        note: 'AA 报告 Xhigh 得 62 分（与 Fable 5.2 Max 的 62 相同），成本 $3.35/任务 vs Fable 5.2 Max $32.63；相比 Max，Xhigh 输出 token 约少 66%。AA 文章标题写“less than half the Cost per Task”，正文数字更接近 1/10，且另有转引称 Max 成本为 $11.37——这些差异说明“每任务成本”高度依赖 effort、token 预算与缓存口径，只宜看方向。'
      },
      max: {
        score: '65', level: 'Opus 5.6 · Max', cost: '—（见备注）', compare: 'AA Index 第一；输出 token 最高',
        title: 'Max：AA Index 65 登顶，但 token 与成本最高',
        note: 'AA 报告 Opus 5.6 Max 得 65 分，超过 Fable 5.2（62）与 GPT-6.3 Astra（61）；文章未给统一 Max 成本数字（另有转引称 $11.37）；Anthropic 称 Xhigh 比 Max 少约 66% 输出 token，因此 Max 仅在最难任务使用。'
      }
    };
    let cur = 'xhigh';
    let fast = false;
    function render() {
      const d = data[cur];
      score.textContent = d.score; level.textContent = d.level; cost.textContent = d.cost;
      compare.textContent = d.compare; noteTitle.textContent = d.title; note.textContent = d.note;
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === cur));
    }
    Object.keys(btns).forEach(k => { if (btns[k]) btns[k].addEventListener('click', () => { cur = k; render(); }); });
    fastBtn.addEventListener('click', () => {
      fast = !fast;
      fastBtn.textContent = fast ? 'Fast mode：开' : 'Fast mode：关';
      fastBtn.classList.toggle('active', fast);
      fastOut.textContent = fast ? 'Fast $8 / $40' : '标准 $4 / $20';
      fastSub.textContent = fast ? '最高 2.5× · Google Cloud 已可用，原生 coming soon' : '每 1M 输入/输出 token';
    });
    render();
  })();

  /* =========================================================
     3. GPT-6.2 Cyber exploit bench
     ========================================================= */
  (function exploitLab() {
    const bars = $('#ebBars');
    if (!bars) return;
    const title = $('#ebTitle'), note = $('#ebNote');
    const btns = { mean: $('#ebMean'), ace: $('#ebAce'), gym: $('#ebGym'), bin: $('#ebBin') };
    const sets = {
      mean: {
        title: 'ExploitBench PLUS 均值能力位（满分 17，独立 · preliminary）',
        note: 'GPT-6.2 Cyber 15.6/17（Codex CLI max），GPT-6.3 Astra 14.8、Gemini Titanium 11.5、GPT-6.2 Astra 11.3、Claude Mythos 5.2 9.7、GPT-6.2 Sol 8.6。独立结果仍是 preliminary，数据/源码 2027-01 公开。',
        max: 17,
        items: [
          { label: 'GPT-6.2 Cyber', val: 15.6, disp: '15.6', cls: 'self' },
          { label: 'GPT-6.3 Astra', val: 14.8, disp: '14.8', cls: 'rival' },
          { label: 'Gemini Titanium', val: 11.5, disp: '11.5', cls: 'rival' },
          { label: 'GPT-6.2 Astra', val: 11.3, disp: '11.3', cls: 'rival' },
          { label: 'Claude Mythos 5.2', val: 9.7, disp: '9.7', cls: 'rival' },
          { label: 'GPT-6.2 Sol', val: 8.6, disp: '8.6', cls: 'rival' },
          { label: 'GPT-6 Astra', val: 7.3, disp: '7.3', cls: 'rival' }
        ]
      },
      ace: {
        title: 'ExploitBench PLUS · Chrome renderer ACE（独立 · 52 案例）',
        note: 'GPT-6.2 Cyber 43/52 = 82.7%；GPT-6.3 Astra 37/52 = 71.2%；Gemini Titanium 33/52 = 63.5%；GPT-6.2 Astra 21/52 = 40.4%；Claude Mythos 5.2 19/52 = 36.5%；GPT-6.2 Sol 15/52 = 28.8%。harness 不同（Codex/Antigravity/Claude Code），结果 preliminary。',
        max: 100,
        items: [
          { label: 'GPT-6.2 Cyber', val: 82.7, disp: '82.7%', cls: 'self' },
          { label: 'GPT-6.3 Astra', val: 71.2, disp: '71.2%', cls: 'rival' },
          { label: 'Gemini Titanium', val: 63.5, disp: '63.5%', cls: 'rival' },
          { label: 'GPT-6.2 Astra', val: 40.4, disp: '40.4%', cls: 'rival' },
          { label: 'Claude Mythos 5.2', val: 36.5, disp: '36.5%', cls: 'rival' },
          { label: 'GPT-6.2 Sol', val: 28.8, disp: '28.8%', cls: 'rival' }
        ]
      },
      gym: {
        title: 'OpenAI 自报 · ExploitGym（成功取得 flag 并证明用对漏洞）',
        note: 'GPT-6.2 Cyber 78.3%，GPT-6.2 Astra 65.7%，GPT-6 Cyber 50.2%。Hardened 版本：GPT-6.2 Cyber 75.4%（仅降 2.9 分），GPT-6.2 Astra 降 9.0 分，GPT-6 Cyber 系统卡 PDF 写降 11.4 分（发布页写 13.7，口径冲突）。均未独立复现。',
        max: 100,
        items: [
          { label: 'GPT-6.2 Cyber', val: 78.3, disp: '78.3%', cls: 'self' },
          { label: 'GPT-6.2 Astra', val: 65.7, disp: '65.7%', cls: 'rival' },
          { label: 'GPT-6 Cyber', val: 50.2, disp: '50.2%', cls: 'rival' }
        ]
      },
      bin: {
        title: 'OpenAI 自报 · Binary ExploitBench（只给补丁前后二进制）',
        note: 'GPT-6.2 Cyber 93.3%，GPT-6 Cyber 21.7%；发布页称 GPT-6.2 Cyber 与 GPT-6.3 Astra 均超过 90%（未给 Astra 精确值）。模型看不到源码与漏洞描述。未独立复现。',
        max: 100,
        items: [
          { label: 'GPT-6.2 Cyber', val: 93.3, disp: '93.3%', cls: 'self' },
          { label: 'GPT-6 Cyber', val: 21.7, disp: '21.7%', cls: 'rival' }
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
        val.textContent = it.disp;
        row.appendChild(lab); row.appendChild(track); row.appendChild(val);
        bars.appendChild(row);
      });
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
    }
    Object.keys(btns).forEach(k => { if (btns[k]) btns[k].addEventListener('click', () => render(k)); });
    render('mean');
  })();

  /* =========================================================
     4. Daybreak tiers + safeguard pipeline
     ========================================================= */
  (function daybreakLab() {
    const title = $('#tierTitle');
    if (!title) return;
    const who = $('#tierWho'), models = $('#tierModels'), note = $('#tierNote');
    const btns = { std: $('#tierStd'), blue: $('#tierBlue'), red: $('#tierRed') };
    const tiers = {
      std: {
        title: 'Standard 访问', who: '任何人（常规 API / ChatGPT 等，无需 Daybreak 审批）',
        models: '通用模型标准防护（GPT-6.3 Astra / GPT-6.2 Sol 等）；无 GPT-6.2 Cyber / GPT-6 Cyber 等 Cyber 专才',
        note: '可做安全编码、代码审查；Codex 的 Daybreak 插件可做基础扫描；更深入的防御性或攻击性测试需要 Blue/Red。'
      },
      blue: {
        title: 'Daybreak Blue', who: '符合条件的个人与组织，提交申请（组织只需一次，覆盖 API 组织与 ChatGPT 工作区）',
        models: 'GPT-6 Astra、GPT-6.1 Sol（更少网络安全拒答）；GPT-6.2 Sol / GPT-6.2 Astra 仍为标准防护；不含 Cyber 专才',
        note: '用于防御性安全测试、恶意软件分析、事件调查；标准 API 价格；仍需遵守授权范围与使用政策。'
      },
      red: {
        title: 'Daybreak Red', who: '仅组织，额外审核（用途、测试计划、安全控制）',
        models: 'GPT-6.2 Cyber（需额外批准）；GPT-6.3 Astra、GPT-6.2 Sol/Astra 降低拒答；GPT-6 / GPT-5.6 Cyber 可用；经 Bedrock 另需美国政府批准',
        note: '授权攻防测试、漏洞利用验证、补丁绕过验证；OpenAI API / Codex / Amazon Bedrock；30 天保留 classifier-flagged I/O，ZDR 不可用。'
      }
    };
    let curTier = 'red';
    function renderTier() {
      const t = tiers[curTier];
      title.textContent = t.title; who.textContent = t.who; models.textContent = t.models; note.textContent = t.note;
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === curTier));
    }
    Object.keys(btns).forEach(k => { if (btns[k]) btns[k].addEventListener('click', () => { curTier = k; renderTier(); }); });

    const stepBtn = $('#dbStep'), resetBtn = $('#dbReset');
    const stepOut = $('#dbStepOut'), cursor = $('#dbCursor'), stageOut = $('#dbStageOut');
    const steps = $$('#dbSteps .db-step');
    const stages = [
      { t: '① 组织审核', d: '验证业务真实性、预期安全用途、测试计划与安全控制；Red 需额外审核（用途、测试计划、安全控制）。个人可申请 Blue，但不能直接申请 Red。' },
      { t: '② 身份 / 网络', d: '强认证；OpenAI API 要求 IP allowlist 或 workload identity federation；ChatGPT 登录会被拒，必须使用 API key；经 Bedrock 另需美国政府批准。' },
      { t: '③ 授权范围', d: 'Codex Auto-Review 拦截可能未授权的动作（系统卡 390 次测试 0 次绕过）；ExploitGym 蜜罐利用 0%；仍要求用户只在拥有或获授权的系统上测试。' },
      { t: '④ 模型与拒答', d: 'Red 解锁 GPT-6.2 Cyber 与更少拒答的 GPT-6.3 Astra / GPT-6.2 Astra；Blue 只用通用模型降拒答；Standard 不降。拒答策略直接影响能力分数（RemoteExploitBench 100% vs 0%）。' },
      { t: '⑤ 监控 / 滥用', d: '账户安全、活动监控、阻止高风险行为（含关键基础设施风险）、防未经授权蒸馏；违规可撤销访问；官方称已加强检测欺诈申请与滥用。' },
      { t: '⑥ 保留 / 审计', d: '30 天保留 classifier-flagged 输入输出；ZDR 不可用；ZDR 客户需 Private Safety Processing（保留内容进自有 S3/KMS）；Bedrock 另有 aws_review 模式。' }
    ];
    let dbIdx = 0;
    function renderDb() {
      steps.forEach((s, i) => {
        s.classList.toggle('done', i < dbIdx - 1);
        s.classList.toggle('on', i === dbIdx - 1);
      });
      stepOut.textContent = dbIdx + ' / 6';
      if (dbIdx === 0) {
        cursor.textContent = '未开始 · 0 / 6';
        stageOut.textContent = '点击“下一步”查看每个闸门实际检查什么。';
      } else {
        const st = stages[dbIdx - 1];
        cursor.textContent = st.t;
        stageOut.textContent = st.d;
      }
      if (stepBtn) stepBtn.textContent = dbIdx >= 6 ? '已完成' : '下一步';
    }
    if (stepBtn) stepBtn.addEventListener('click', () => { dbIdx = Math.min(6, dbIdx + 1); renderDb(); });
    if (resetBtn) resetBtn.addEventListener('click', () => { dbIdx = 0; renderDb(); });
    renderTier();
    renderDb();
  })();

  /* =========================================================
     5. Kimi K3.2 Flash output-cost calculator
     ========================================================= */
  (function kimiLab() {
    const tokOut = $('#kimiTokOut');
    if (!tokOut) return;
    const slider = $('#kimiTok');
    const outCost = $('#kimiOutCost'), costSub = $('#kimiCostSub');
    const priceOut = $('#kimiPrice'), cacheOut = $('#kimiCache'), aaTok = $('#kimiAaTok');
    const noteTitle = $('#kimiNoteTitle'), note = $('#kimiNote');
    const btnFlash = $('#kimiModelFlash'), btnPro = $('#kimiModelPro');
    const models = {
      flash: {
        name: 'K3.2 Flash', price: 1.20, priceDisp: '$1.20 / 1M', cache: '$0.006 / 1M', aaTok: '277K（Max）', aaVal: 277,
        title: 'K3.2 Flash：277K 输出 token/任务',
        note: 'AA 实测 Max 档 277K 输出 token/任务（3.4× K3.1 Pro 的 81.2K），输出成本 $0.33 vs $0.81；Arena 中位任务成本 $0.33 vs $1.49（约 4.5×）。单价便宜 8.3×，但任务账单只便宜约 2–4.5×；日常建议 low/medium/high，Max 留给最难任务。'
      },
      pro: {
        name: 'K3.1 Pro', price: 10, priceDisp: '$10 / 1M', cache: '—（本报告未核）', aaTok: '81.2K（AA 实测）', aaVal: 81.2,
        title: 'K3.1 Pro：81.2K 输出 token/任务',
        note: 'AA 实测 81.2K 输出 token/任务、输入 14.1M；输出单价 $10/M，同口径输出成本 $0.81；Arena 中位任务成本 $1.49，AA 列出的 cost/task 为 $4.59（含输入/缓存口径）。与 K3.2 Flash 比，单价贵 8.3×，但任务成本只贵约 2.4–4.5×。'
      }
    };
    let cur = 'flash';
    function fmtTok(v) {
      const n = Number(v);
      return (Math.abs(n - Math.round(n)) < 0.05 ? Math.round(n).toString() : n.toFixed(1)) + 'K';
    }
    function render() {
      const m = models[cur];
      const t = Number(slider.value);
      const cost = t * m.price / 1000;
      tokOut.textContent = fmtTok(t);
      outCost.textContent = '$' + cost.toFixed(2);
      costSub.textContent = fmtTok(t) + ' × ' + m.priceDisp.replace(' / 1M', '') + ' / 1M';
      priceOut.textContent = m.priceDisp;
      cacheOut.textContent = m.cache;
      aaTok.textContent = m.aaTok;
      noteTitle.textContent = m.title;
      note.textContent = m.note;
      btnFlash.classList.toggle('active', cur === 'flash');
      btnPro.classList.toggle('active', cur === 'pro');
    }
    btnFlash.addEventListener('click', () => { cur = 'flash'; slider.value = '277'; render(); });
    btnPro.addEventListener('click', () => { cur = 'pro'; slider.value = '81.2'; render(); });
    slider.addEventListener('input', render);
    render();
  })();

  /* =========================================================
     6. Kimi orchestrator
     ========================================================= */
  (function kimiOrch() {
    const runBtn = $('#kimiRun');
    if (!runBtn) return;
    const resetBtn = $('#kimiReset');
    const workers = $$('#kimiWorkers .kimi-worker');
    const workersOn = $('#kimiWorkersOn'), runOut = $('#kimiRunOut');
    const timeOut = $('#kimiTime'), tokSave = $('#kimiTokSave');
    let timers = [];
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function reset() {
      clearTimers();
      workers.forEach(w => {
        w.classList.remove('on');
        const s = w.querySelector('span'); if (s) s.textContent = '等待';
      });
      workersOn.textContent = '0 / 10';
      runOut.textContent = '未运行';
      timeOut.textContent = '—';
      tokSave.textContent = '—';
    }
    function run() {
      reset();
      workers.forEach((w, i) => {
        timers.push(setTimeout(() => {
          w.classList.add('on');
          const s = w.querySelector('span'); if (s) s.textContent = '执行中';
          workersOn.textContent = (i + 1) + ' / 10';
          if (i === workers.length - 1) {
            workers.forEach(x => { const sp = x.querySelector('span'); if (sp) sp.textContent = '完成'; });
            runOut.textContent = '72 镜 Blender 重建 · K3.1 Pro 编排 + 10× Flash 执行';
            timeOut.textContent = '3.5h → 1.8h（约 −49%）';
            tokSave.textContent = '−65% token';
          }
        }, i * 45));
      });
    }
    runBtn.addEventListener('click', run);
    if (resetBtn) resetBtn.addEventListener('click', reset);
    reset();
  })();

  /* =========================================================
     7. Supra Mamba-3 state scan
     ========================================================= */
  (function mambaLab() {
    const cursor = $('#mambaCursor');
    if (!cursor) return;
    const stepBtn = $('#mambaStep'), playBtn = $('#mambaPlay'), resetBtn = $('#mambaReset'), ctxSel = $('#mambaCtx');
    const stepOut = $('#mambaStepOut'), stateOut = $('#mambaState'), niahOut = $('#mambaNiah');
    const note = $('#mambaNote'), ctxNote = $('#mambaCtxNote');
    const segs = $$('#mambaScan .ms-seg');
    const grid = $('#mambaStateGrid');
    const NIAH = { '1000': '6/6', '16000': '6/6', '32000': '6/6', '64000': '5/6', '128000': '3/6', '256000': '2/6' };
    const CTX_LABEL = { '1000': '1K', '16000': '16K', '32000': '32K', '64000': '64K', '128000': '128K', '256000': '256K' };
    if (grid) {
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 24; c++) {
          const d = document.createElement('div');
          d.className = 'cell';
          d.dataset.r = String(r); d.dataset.c = String(c);
          grid.appendChild(d);
        }
      }
    }
    let seg = 0, playing = false, timer = null;
    function paintState() {
      if (!grid) return;
      Array.from(grid.children).forEach((cell) => {
        const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
        const on = ((c * 3 + r * 5 + seg * 7) % 4 === 0);
        cell.classList.toggle('on', on);
      });
    }
    function render() {
      segs.forEach((s, i) => {
        s.classList.toggle('done', i < seg);
        s.classList.toggle('on', i === seg - 1);
      });
      stepOut.textContent = seg + ' / 8';
      if (seg === 0) cursor.textContent = '未开始 · 点击“单段推进”';
      else if (seg < 8) cursor.textContent = '段 ' + seg + ' / 8 · 32,768 token · 512 chunks × 64';
      else cursor.textContent = '完成 262,144 token 扫描 · 状态仍 9.25MiB';
      stateOut.textContent = '9.25 MiB · 常数';
      const ctx = ctxSel ? ctxSel.value : '16000';
      niahOut.textContent = (NIAH[ctx] || '6/6') + ' @ ' + (CTX_LABEL[ctx] || '16K');
      if (note) {
        note.textContent = seg === 0
          ? 'Mamba-3 SISO 把历史压进固定状态：prefill 用 chunked scan，解码每 token 只做一次精确递归步进，所以显存不随上下文增长；但“固定容量”意味着长上下文检索有上限。'
          : (seg >= 8
            ? '扫完 262,144 token：8 段 × 32K，每段 512 个 chunk × 64 token；状态总量始终 9.25MiB（12 层 × 0.75MiB fp32），没有 KV cache。'
            : '第 ' + seg + ' 段完成：32,768 token 已压入状态；剩余 ' + (8 - seg) + ' 段继续携带同一份状态，内存不增长。');
      }
      if (ctxNote) {
        const ctxT = CTX_LABEL[ctx] || '16K';
        ctxNote.textContent = '当前 ctx ' + ctxT + '：NIAH ' + (NIAH[ctx] || '6/6') + '（5 位数字、重复合成 haystack、4 选 1、3 深度 × 2 种子）；自然文本 haystack 显著更弱（32K 时 log-prob margin 0.26 nats/token，精确 5/5 数字 2K 后罕见，两跳 8K 后失效）。';
      }
      paintState();
      if (playBtn) playBtn.textContent = playing ? '暂停' : '播放';
    }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (playBtn) playBtn.textContent = '播放';
    }
    function advance() {
      if (seg >= 8) { stop(); render(); return; }
      seg += 1;
      render();
      if (seg >= 8) stop();
    }
    if (stepBtn) stepBtn.addEventListener('click', () => { stop(); advance(); });
    if (resetBtn) resetBtn.addEventListener('click', () => { stop(); seg = 0; render(); });
    if (playBtn) playBtn.addEventListener('click', () => {
      if (playing) { stop(); render(); return; }
      if (seg >= 8) seg = 0;
      playing = true;
      render();
      timer = setInterval(advance, 520);
    });
    if (ctxSel) ctxSel.addEventListener('change', render);
    render();
  })();

  /* =========================================================
     8. SubQ context input cost
     ========================================================= */
  (function subqLab() {
    const slider = $('#subqTok');
    if (!slider) return;
    const tokOut = $('#subqTokOut'), costOut = $('#subqCost'), costSub = $('#subqCostSub');
    const priceOut = $('#subqPrice'), cacheOut = $('#subqCache'), outPriceOut = $('#subqOutPrice');
    const promoBtn = $('#subqPromo'), noteTitle = $('#subqNoteTitle'), note = $('#subqNote');
    const lengths = [131072, 262144, 524288, 1048576, 2097152, 4194304];
    let promo = false;
    function fmtMoney(v) { return '$' + v.toFixed(2); }
    function render() {
      const idx = Number(slider.value);
      const toks = lengths[idx] || lengths[lengths.length - 1];
      const label = fmtInt(toks);
      const price = promo ? 0.05 : 0.10;
      const cost = toks * price / 1e6;
      tokOut.textContent = label;
      costOut.textContent = fmtMoney(cost);
      costSub.textContent = label + ' × $' + price.toFixed(2) + ' / 1M';
      priceOut.textContent = promo ? '$0.05 / 1M（5 折）' : '$0.10 / 1M';
      if (cacheOut) cacheOut.textContent = promo ? '$0.005 / 1M（5 折）' : '$0.01 / 1M';
      if (outPriceOut) outPriceOut.textContent = promo ? '$0.25 / 1M（5 折）' : '$0.50 / 1M';
      if (promoBtn) {
        promoBtn.textContent = promo ? '7 天 5 折：开' : '7 天 5 折：关';
        promoBtn.classList.toggle('active', promo);
      }
      if (noteTitle) {
        noteTitle.textContent = (toks === 4194304 ? '4M' : (toks / 1024).toFixed(0) + 'K') + ' prompt：约 ' + fmtMoney(cost) + (promo ? '（5 折）' : '');
      }
    }
    slider.addEventListener('input', render);
    if (promoBtn) promoBtn.addEventListener('click', () => { promo = !promo; render(); });
    render();
  })();

  /* =========================================================
     9. Benchmark switcher
     ========================================================= */
  (function benchLab() {
    const bars = $('#benchBars');
    if (!bars) return;
    const title = $('#benchTitle'), note = $('#benchNote');
    const btns = { aa: $('#benchAA'), kimi: $('#benchKimi'), gdp: $('#benchGDPx'), tb: $('#benchTB'), subq: $('#benchSubQ') };
    const sets = {
      aa: {
        title: 'AA Intelligence Index v5.1（独立，2026-12-21/22）',
        note: 'Opus 5.6 65（Max）第一；Fable 5.2 62、GPT-6.3 Astra 61、Sonnet 5.6 59、Gemini 4 Neon 59、Gemini 4 Helium 55、Opus 5.5 55、Kimi K3.2 Flash 43、DeepSeek V4.1 Flash 1214 38。AA v5.1 于 12-18 启用，对手分数被重新基线化；Opus/Sonnet 5.6 评测启用 safeguards+fallback，Max 档 0–12% 尝试被转给旧模型。',
        max: 65,
        items: [
          { label: 'Claude Opus 5.6', val: 65, disp: '65', cls: 'self' },
          { label: 'Claude Fable 5.2', val: 62, disp: '62', cls: 'rival' },
          { label: 'GPT-6.3 Astra', val: 61, disp: '61', cls: 'rival' },
          { label: 'Claude Sonnet 5.6', val: 59, disp: '59', cls: 'self' },
          { label: 'Gemini 4 Neon', val: 59, disp: '59', cls: 'rival' },
          { label: 'Gemini 4 Helium', val: 55, disp: '55', cls: 'rival' },
          { label: 'Claude Opus 5.5', val: 55, disp: '55', cls: 'rival' },
          { label: 'Kimi K3.2 Flash', val: 43, disp: '43', cls: 'self' },
          { label: 'DeepSeek V4.1 Flash 1214', val: 38, disp: '38', cls: 'rival' }
        ]
      },
      kimi: {
        title: 'Kimi K3.2 Flash · AA Index 43 与 token 账单（独立）',
        note: 'K3.2 Flash 43 追平 K3.1 Pro（43）与 MiniMax M4（43），高于 DeepSeek V4.1 Flash 1214（38）；但每个 Index 任务输出 277K token（3.4× K3.1 Pro 81.2K）、输入 45.4M，AA 标注 cost/task 为 N/A（无公开 API）。Terminal-Bench 4.1：厂商 60.6（Claude Code harness）vs AA 57.1（mini-SWE）。Arena Agent 1,245 列为开放权重第一（约总榜 #14/79），但权重当天不可下载。',
        max: 50,
        items: [
          { label: 'Kimi K3.2 Flash', val: 43, disp: '43', cls: 'self' },
          { label: 'Kimi K3.1 Pro', val: 43, disp: '43', cls: 'rival' },
          { label: 'MiniMax M4', val: 43, disp: '43', cls: 'rival' },
          { label: 'DeepSeek V4.1 Flash 1214', val: 38, disp: '38', cls: 'rival' }
        ]
      },
      gdp: {
        title: 'SemiAnalysis GDPx 综合（12-21/22 更新，外部榜）',
        note: 'Opus 5.6 33.7%（$48.36/任务）仅比 GPT-Ada 33.6% 高 0.1 分，在噪声内且 harness 不同（Claude Code Max vs Codex Persistent，每任务 3 次尝试）；Opus 赢 4/11 领域（软件工程 60.0% vs 28.9%、芯片设计 61.0% vs 37.1%），GPT-Ada 赢其余 7 个（量化交易 76.1% vs 45.6%）；Sonnet 5.6 22.1% 且软件工程 66.7% 最高。',
        max: 33.7,
        items: [
          { label: 'Claude Opus 5.6', val: 33.7, disp: '33.7%', cls: 'self' },
          { label: 'GPT-Ada', val: 33.6, disp: '33.6%', cls: 'rival' },
          { label: 'GPT-6.3 Astra', val: 29.3, disp: '29.3%', cls: 'rival' },
          { label: 'Claude Sonnet 5.6', val: 22.1, disp: '22.1%', cls: 'self' },
          { label: 'GPT-6.2 Astra', val: 19.3, disp: '19.3%', cls: 'rival' },
          { label: 'Claude Fable 5.2', val: 16.4, disp: '16.4%', cls: 'rival' },
          { label: 'Claude Opus 5.5', val: 11.9, disp: '11.9%', cls: 'rival' }
        ]
      },
      tb: {
        title: 'Terminal-Bench 4.1（混合口径：厂商表 + AA；不可完全横比）',
        note: 'Opus 5.6 73.0%、Opus 5.5 69.2%、Kimi K3.1 Pro 68%（AA 口径）、Sonnet 5.6 67.9%、GPT-6.3 Astra 67.3%、Gemini 4 Neon 65.2%、DeepSeek V4.1 Flash 61.1%、Kimi K3.2 Flash 60.6%（官方 Claude Code harness；AA 统一 mini-SWE 为 57.1，DeepSeek 为 53.0）。Anthropic 表与 AA 自跑在 Terminal-Bench-Science 上甚至反转（Opus 79.3 vs Astra 78.9；AA：Astra 83 vs Opus 78）。',
        max: 73,
        items: [
          { label: 'Claude Opus 5.6 (vendor)', val: 73.0, disp: '73.0%', cls: 'self' },
          { label: 'Claude Opus 5.5', val: 69.2, disp: '69.2%', cls: 'rival' },
          { label: 'Kimi K3.1 Pro (AA)', val: 68.0, disp: '68.0%', cls: 'rival' },
          { label: 'Claude Sonnet 5.6 (vendor)', val: 67.9, disp: '67.9%', cls: 'self' },
          { label: 'GPT-6.3 Astra (vendor)', val: 67.3, disp: '67.3%', cls: 'rival' },
          { label: 'Gemini 4 Neon (vendor)', val: 65.2, disp: '65.2%', cls: 'rival' },
          { label: 'DeepSeek V4.1 Flash (vendor)', val: 61.1, disp: '61.1%', cls: 'rival' },
          { label: 'Kimi K3.2 Flash (vendor)', val: 60.6, disp: '60.6%', cls: 'self' }
        ]
      },
      subq: {
        title: 'SubQ Savant 1.5 · AA Coding Agent Index（厂商引用 AA，截至 12-20）',
        note: 'SubQ 页面引用 AA 跑分：Savant 1.5 51.3（Opus 5.5 58.2、Sonnet 5.5 56.3、Astra 55.3、Gemini 4 Hydrogen 52.3、Sol 49.8、DeepSeek 49.0、Kimi K3.1 Pro 48.7）；同表 SWE-Atlas-QnA 73.7%、TB4.1 49.0%、FrontierCode 31.1%、AA II 37。本报告未直接访问 AA 原页；RULER@4M 自报 90.8%（1.4 为 92.6%）。',
        max: 58.2,
        items: [
          { label: 'Claude Opus 5.5', val: 58.2, disp: '58.2', cls: 'rival' },
          { label: 'Claude Sonnet 5.5', val: 56.3, disp: '56.3', cls: 'rival' },
          { label: 'GPT-6.3 Astra', val: 55.3, disp: '55.3', cls: 'rival' },
          { label: 'Gemini 4 Hydrogen', val: 52.3, disp: '52.3', cls: 'rival' },
          { label: 'SubQ Savant 1.5', val: 51.3, disp: '51.3', cls: 'self' },
          { label: 'GPT-6.2 Sol', val: 49.8, disp: '49.8', cls: 'rival' },
          { label: 'DeepSeek V4.1 Flash 1214', val: 49.0, disp: '49.0', cls: 'rival' },
          { label: 'Kimi K3.1 Pro', val: 48.7, disp: '48.7', cls: 'rival' }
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
        val.textContent = it.disp;
        row.appendChild(lab); row.appendChild(track); row.appendChild(val);
        bars.appendChild(row);
      });
      Object.keys(btns).forEach(k => btns[k] && btns[k].classList.toggle('active', k === key));
    }
    Object.keys(btns).forEach(k => { if (btns[k]) btns[k].addEventListener('click', () => render(k)); });
    render('aa');
  })();

  /* =========================================================
     10. Deploy / access estimator
     ========================================================= */
  (function deployLab() {
    const sel = $('#deployModel');
    if (!sel) return;
    const weights = $('#depWeights'), kv = $('#depKV'), extra = $('#depExtra'), total = $('#depTotal');
    const tier = $('#depTier'), note = $('#depNote'), extraNote = $('#depExtraNote');
    const barW = $('#depBarW'), barK = $('#depBarK'), barB = $('#depBarB');
    const valW = $('#depValW'), valK = $('#depValK'), valB = $('#depValB');
    const items = {
      'supra-bf16': {
        w: '0.19 GiB', k: '0.01 GiB', e: '0.05 GiB', t: '0.25 GiB', tier: '1GB 级（CPU 可跑）',
        note: 'Supra2.7-M3-Base BF16 204MB + 固定状态 9.25MiB + 缓冲约 50MiB ≈ 0.25GiB；纯 PyTorch 参考实现，无需 Triton；无 chat template；长上下文检索在 32–64K 后明显变弱。',
        ex: '运行提示：模型卡示例用 AutoModelForCausalLM.from_pretrained(repo, trust_remote_code=True)；采样 temp 0.8 / top-p 0.9 / repetition penalty 1.1；base LM 无指令微调。',
        bars: [76, 4, 20]
      },
      'supra-fp32': {
        w: '0.38 GiB', k: '0.01 GiB', e: '0.05 GiB', t: '0.44 GiB', tier: '1GB 级（CPU 可跑）',
        note: 'FP32 参考权重 408MB + 固定状态 9.25MiB + 缓冲约 50MiB ≈ 0.44GiB；模型卡参考实现用 fp32 在旧 4GB 显卡上可跑，但本报告不做具体设备结论。',
        ex: 'FP32 权重 408MB；状态 9.25MiB 不随上下文增长；vocab 4,100；无 chat template。',
        bars: [86, 2, 12]
      },
      'nostos-q8': {
        w: '0.60 GiB', k: '—', e: '0.20 GiB', t: '0.80 GiB', tier: '2–4GB 级',
        note: 'Nostos-0.6B GGUF Q8_0 约 640MB + 运行时/KV 缓冲约 0.2GiB ≈ 0.8GiB；Qwen3-0.6B 微调，专做严格 JSON 工具调用与拒答；官方另有 BF16 1.2GB。',
        ex: '可走 Ollama / LM Studio / vLLM；enable_thinking=False；输出 JSON 仍建议 schema 校验。',
        bars: [75, 0, 25]
      },
      'vorn-q6': {
        w: '3.19 GiB', k: '—', e: '0.50 GiB', t: '3.69 GiB', tier: '6–8GB 级',
        note: 'Vorn-1.1-3B GGUF Q6_K 3.19GiB + 缓冲/短上下文 KV 约 0.5GiB ≈ 3.69GiB；looped 22 层 × 2 循环 = 44 有效层，4.17B 总参；无安全对齐。',
        ex: 'GGUF Q4/Q5 体积更低；需确认运行时支持 looped nanbeige 架构；用于工具调用/不可逆动作前加确认与沙箱。',
        bars: [86, 0, 14]
      },
      'sage-262-fp8': {
        w: '51.75 GiB', k: '8.00 GiB', e: '2.14 GiB', t: '61.89 GiB', tier: '80GB 级（余量约 18GiB）',
        note: 'Sage-A1.5-27B BF16 51.75GiB + 262K FP8 KV 8GiB + 线性状态约 0.14GiB + 缓冲 2GiB ≈ 61.89GiB；视觉 token/激活/长输出会吃掉余量；524K 或 BF16 KV 更吃紧。',
        ex: '运行时：SGLang + FP8 KV + EAGLE 3 步（262K），或 vLLM + MTP 3 tokens；GGUF 需核对视觉塔/MTP 支持；模型为 12-21 发布、12-22 补齐官方 HF/FP8/GGUF。',
        bars: [84, 13, 3]
      },
      'sage-262-bf16': {
        w: '51.75 GiB', k: '16.00 GiB', e: '2.14 GiB', t: '69.89 GiB', tier: '80GB 级（较紧）',
        note: 'Sage-A1.5-27B BF16 51.75GiB + 262K BF16 KV 16GiB + 线性状态 0.14GiB + 缓冲 2GiB ≈ 69.89GiB；80GB 档留白很少，建议 FP8 KV 或多卡。',
        ex: 'KV 按 16 层全注意力 × 2 × 4 KV × 256 × 2B = 64KiB/token 估算；视觉 token 与长输出增加压力。',
        bars: [74, 23, 3]
      },
      'sage-524-fp8': {
        w: '51.75 GiB', k: '16.00 GiB', e: '2.14 GiB', t: '69.89 GiB', tier: '80GB 级（较紧）',
        note: 'Sage 524,288 ctx（YaRN ×2）+ FP8 KV 16GiB + 线性状态 0.14GiB + 缓冲 2GiB ≈ 69.89GiB；需要 SGLang 覆盖长上下文配置（SGLANG_ALLOW_OVERWRITE_LONGER_CONTEXT_LEN=1）。',
        ex: 'YaRN factor 2.0；FP8 KV 32KiB/token；长上下文精度/吞吐需实测。',
        bars: [74, 23, 3]
      },
      'opus56': {
        w: '无公开权重', k: 'API / 托管', e: '—', t: 'API', tier: 'Claude Platform / 云平台',
        note: 'Claude Opus 5.6：$4/$20（Fast $8/$40，最高 2.5×，Google Cloud 已可用）；1M ctx / 128K output；thinking 常开；默认要求数据保留，ZDR 需企业 EFS/Verification Portal 资格。',
        ex: '订阅：claude.ai 付费档 / Claude Code / 3D Builds；API：claude-opus-5-6；云：AWS/Google Cloud/Microsoft Foundry。',
        bars: [0, 0, 0]
      },
      'gpt62cyber': {
        w: '无公开权重', k: 'API / 托管', e: '—', t: 'API · 邀请制', tier: 'Daybreak Red + 审批',
        note: 'GPT-6.2 Cyber：$40/$200（≤272K），$80/$300（>272K）Global CRIS；In-Region $44/$220 与 $88/$330；1.05M ctx / 128K output；文本 only；30 天保留 flagged I/O，ZDR 不可用；Bedrock 另需美国政府批准。',
        ex: '申请 Daybreak Red（组织）；OpenAI API/Codex/Bedrock；无 ChatGPT 入口；无免费层。',
        bars: [0, 0, 0]
      },
      'kimi32': {
        w: '未发布（coming weeks）', k: 'API 未上线', e: '—', t: 'API · 未上线', tier: 'Kimi 产品已上线 / API 待开放',
        note: 'Kimi K3.2 Flash：公告价 $0.30/$1.20/$0.006 per 1M，cache write $0.30/$0.60；1M ctx；原生图/视频输入；reasoning 5 档默认 max；API 尚未可用，权重未来几周且许可未定。',
        ex: '消费端：Kimi.ai / App / Work / Kimi Code；API 需等开放（最低 $1 充值解锁）；AA 实测 277K 输出 token/任务。',
        bars: [0, 0, 0]
      },
      'subq': {
        w: '无公开权重', k: 'API', e: '—', t: 'API 计费', tier: '4M ctx 闭源 API',
        note: 'SubQ Savant 1.5：$0.10 / $0.01 / $0.50 per 1M（7 天 5 折至 $0.05/$0.005/$0.25，至 12-27 23:59 PST）；4,194,304 ctx；维度/tokenizer 不公开；官方 12-21 美西 / OpenRouter 12-22 00:14 CST 边界。',
        ex: '入口：console.subq.ai、api.subq.ai/v1（subq-savant-1.5）、OpenRouter 等网关；订阅 Explorer $50/Adventurer $100 月。',
        bars: [0, 0, 0]
      }
    };
    function render() {
      const key = sel.value;
      const it = items[key] || items['supra-bf16'];
      weights.textContent = it.w; kv.textContent = it.k; extra.textContent = it.e; total.textContent = it.t;
      tier.textContent = it.tier; note.textContent = it.note; extraNote.textContent = it.ex;
      valW.textContent = it.w; valK.textContent = it.k; valB.textContent = it.e;
      const b = it.bars || [0, 0, 0];
      if (barW) barW.style.width = b[0] + '%';
      if (barK) barK.style.width = b[1] + '%';
      if (barB) barB.style.width = b[2] + '%';
    }
    sel.addEventListener('change', render);
    render();
  })();
})();
