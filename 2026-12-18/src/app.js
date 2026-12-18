(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- progress + reveal + tooltip ---------- */
  function onScroll() {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? h.scrollTop / max : 0;
    const bar = $('#progress');
    if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.06 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  const tip = document.createElement('div');
  tip.className = 'tooltip';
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

  /* ---------- 1. Helium thinking-level lab ---------- */
  (function heliumLab() {
    const host = $('#heliumLab');
    if (!host) return;
    const DATA = {
      minimal: {
        name: 'minimal（最低档）', score: null, cost: null, halluc: 59, tokens: null,
        title: 'minimal · 最低档：为延迟/成本牺牲可靠性',
        body: 'AA 未给出 minimal 的智能指数与每任务成本；AA-Omniscience 幻觉率 59%。它面向延迟敏感的路由、分类、标注与高吞吐简单任务，不适合知识问答、长链推理或需要可靠事实的 agent。'
      },
      low: {
        name: 'low（低档）', score: null, cost: 0.21, halluc: 30, tokens: null,
        title: 'low · 低档：$0.21/任务，幻觉率 30%',
        body: 'AA 给出每任务成本 $0.21，智能指数未公开；幻觉率 30%（Hydrogen 8%）。Google 称 Helium low 比 Hydrogen 同档高 3 分、成本约一半；适合成本敏感的简单任务，但知识类输出需要校验。'
      },
      medium: {
        name: 'medium（中档）', score: null, cost: 0.91, halluc: null, tokens: null,
        title: 'medium · 中档：$0.91/任务，实时编码降本 20–30%',
        body: 'AA 给出每任务成本 $0.91；智能指数与幻觉率未单独公开。Google 内部实时编码测试称中档成本降低 20–30%。这是编码与日常 agent 的性价比档，但不要把未公开的分数当作承诺。'
      },
      high: {
        name: 'high（默认档）', score: 50, cost: 2.28, halluc: null, tokens: null,
        title: 'high · 默认档：50 分 = Hydrogen 最高档，便宜约 37%',
        body: 'AA 给出 50 分（与 Hydrogen xhigh 的 50 相同），每任务成本 $2.28（Hydrogen xhigh $3.61，约低 37%）。high 档的幻觉率与输出 token 未单独公布。默认档适合大多数生产流量。'
      },
      xhigh: {
        name: 'xhigh（最高档）', score: 55, cost: 3.80, halluc: 18, tokens: 166000,
        title: 'xhigh · 最高档：智能 = Opus 5.5，成本约 1/3',
        body: 'AA 给出 55 分（= Claude Opus 5.5 max），每任务成本 $3.80（Opus $11.99 的 32%）；输出 token ~166K（Hydrogen ~169K，基本持平）；AA-Omniscience 幻觉率 18%（Hydrogen 8%），准确率 56%（Hydrogen 50%）。'
      }
    };
    const ORDER = ['minimal', 'low', 'medium', 'high', 'xhigh'];
    const els = {
      score: $('#hScore'), cost: $('#hCost'), halluc: $('#hHalluc'), tokens: $('#hTokens'),
      bs: $('#hBarScore'), bc: $('#hBarCost'), bh: $('#hBarHalluc'), bt: $('#hBarTokens'),
      badge: $('#hLevelBadge'), title: $('#hLevelName'), body: $('#hReadoutBody'),
      play: $('#hPlay'), reset: $('#hReset')
    };
    const btns = {
      minimal: $('#hMinimal'), low: $('#hLow'), medium: $('#hMedium'), high: $('#hHigh'), xhigh: $('#hXhigh')
    };
    let cur = 'xhigh';
    let playing = false;
    let timer = null;

    function fmt(n) { return n === null || n === undefined ? '—' : String(n); }
    function render(level) {
      cur = level;
      const d = DATA[level];
      els.score.textContent = fmt(d.score);
      els.cost.textContent = d.cost === null ? '—' : '$' + d.cost.toFixed(2);
      els.halluc.textContent = d.halluc === null ? '—' : d.halluc + '%';
      els.tokens.textContent = d.tokens === null ? '—' : '~' + Math.round(d.tokens / 1000) + 'K';
      els.bs.style.width = d.score === null ? '0%' : Math.min(100, d.score / 60 * 100).toFixed(1) + '%';
      els.bc.style.width = d.cost === null ? '0%' : Math.min(100, d.cost / 12 * 100).toFixed(1) + '%';
      els.bh.style.width = d.halluc === null ? '0%' : Math.min(100, d.halluc / 60 * 100).toFixed(1) + '%';
      els.bt.style.width = d.tokens === null ? '0%' : Math.min(100, d.tokens / 200000 * 100).toFixed(1) + '%';
      els.badge.textContent = '当前：' + d.name;
      els.title.textContent = d.title;
      els.body.textContent = d.body;
      Object.keys(btns).forEach((k) => {
        if (btns[k]) btns[k].classList.toggle('active', k === level);
      });
    }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (els.play) els.play.textContent = '播放';
    }
    function tick() {
      const i = ORDER.indexOf(cur);
      render(ORDER[(i + 1) % ORDER.length]);
    }
    Object.keys(btns).forEach((k) => {
      if (btns[k]) btns[k].addEventListener('click', () => { stop(); render(k); });
    });
    if (els.play) els.play.addEventListener('click', () => {
      if (playing) { stop(); return; }
      playing = true;
      els.play.textContent = '暂停';
      timer = setInterval(tick, 1100);
    });
    if (els.reset) els.reset.addEventListener('click', () => { stop(); render('xhigh'); });
    render('xhigh');
  })();

  /* ---------- 2. Token claim lab ---------- */
  (function tokenLab() {
    const host = $('#tokenLab');
    if (!host) return;
    const els = {
      v: $('#tcVendor'), a: $('#tcAA'), la: $('#tcLabelA'), lb: $('#tcLabelB'),
      ba: $('#tcBarA'), bb: $('#tcBarB'), va: $('#tcValA'), vb: $('#tcValB'),
      mode: $('#tcMode'), readout: $('#tcReadout')
    };
    function renderAA() {
      els.la.textContent = 'Hydrogen（xhigh，~169K）';
      els.lb.textContent = 'Helium（xhigh，~166K）';
      els.va.textContent = '~169K';
      els.vb.textContent = '~166K';
      els.ba.style.width = '100%';
      els.bb.style.width = (166 / 169 * 100).toFixed(1) + '%';
      els.mode.textContent = '当前口径：AA 独立实测（xhigh 对 xhigh）';
      els.readout.innerHTML = '<b>AA 实测：</b>同档位比较，Helium xhigh 输出 token 约 <b>166K</b>，Hydrogen xhigh 约 <b>169K</b>，几乎持平（约少 1.8%），不是 &gt;40%。AA 同时指出 Helium 在每个共享档位都比 Hydrogen 高 3–5 分、成本相近或更低——省的是“每分所需成本”，而不是同档 token 数。';
      els.a.classList.add('active'); els.v.classList.remove('active');
    }
    function renderVendor() {
      els.la.textContent = 'Hydrogen（最高档）';
      els.lb.textContent = 'Helium（默认档）';
      els.va.textContent = '100%';
      els.vb.textContent = '−40%+';
      els.ba.style.width = '100%';
      els.bb.style.width = '58%';
      els.mode.textContent = '当前口径：Google 自报（默认思考档 vs Hydrogen 最高档）';
      els.readout.innerHTML = '<b>Google 自报：</b>默认思考档下与 Hydrogen 最高智能分持平，输出 token 减少 <b>&gt;40%</b>；内部实时编码测试中档成本降 <b>20–30%</b>，xhigh 编码回合最快 <b>2×</b>，重复读文件少 54%，取消/回滚编辑少 40%。这是“默认档 vs 最高档”的跨档比较，不是同档对照。';
      els.v.classList.add('active'); els.a.classList.remove('active');
    }
    if (els.v) els.v.addEventListener('click', renderVendor);
    if (els.a) els.a.addEventListener('click', renderAA);
    renderVendor();
  })();

  /* ---------- 3. Fork lab ---------- */
  (function forkLab() {
    const host = $('#forkLab');
    if (!host) return;
    const FRAMES = 10;
    const USER = ['订单?', '我的订单', '#W123', '（等）', '', '', '', '', '', ''];
    const MAIN_FORK = ['听', '听', '听/看', '说：我查一下', 'CALL token → fork', '继续听/说', '听', '说：周五发货', '继续聊', '听'];
    const MAIN_SYNC = ['听', '听', '听/看', '说：我查一下', 'CALL → 等工具', '等待…', '等待…', '说：周五发货', '继续聊', '听'];
    const BRANCH = ['', '', '', '', 'fork（按引用）', '写 JSON', 'get_order 运行', '结果 → merge', '结束', '结束'];
    const VIDEO = ['视频帧', '', '', '', '', '视频帧', '', '', '', ''];
    const READ_FORK = [
      '帧 0：用户发问“我的订单到哪了？”；主流在听，视频帧到达。',
      '帧 1：用户继续说明订单；主流继续听/看，200ms 微回合滚动。',
      '帧 2：用户说出 #W123；主流已理解要查订单。',
      '帧 3：主流开口“我查一下”，不打断后续微回合。',
      '帧 4：主流只花 1 个 token 发出 CALL 意图；fork 分支按引用从 radix tree 分叉（0 节点复制）。',
      '帧 5：主流继续听/说；分支开始写工具 JSON（get_order(id=W123)）。',
      '帧 6：分支调用工具/后端运行中；主流仍在听，视频帧到达。',
      '帧 7：结果并回主流 → 主流说出“周五发货”；对话没有停顿。',
      '帧 8：主流继续对话；分支结束。',
      '帧 9：一次工具调用完成，主循环 0 帧阻塞。'
    ];
    const READ_SYNC = [
      '帧 0：用户发问“我的订单到哪了？”；主流在听。',
      '帧 1：用户继续说明订单；主流继续听。',
      '帧 2：用户说出 #W123；主流理解意图。',
      '帧 3：主流开口“我查一下”。',
      '帧 4（阻塞式）：主流发出 CALL 后停住等工具；分支开始运行。',
      '帧 5：主流仍在等待…（已阻塞 1 帧）；分支写 JSON / 调工具。',
      '帧 6：主流仍在等待…（已阻塞 2 帧）；分支继续运行。',
      '帧 7：结果返回，主流才说出“周五发货”——比 Fork 少说了 3 帧（600ms）。',
      '帧 8：主流继续对话；分支结束。',
      '帧 9：一次工具调用完成，但主循环阻塞了 3 帧。'
    ];
    const els = {
      user: $('#fkUser'), main: $('#fkMain'), branch: $('#fkBranch'), video: $('#fkVideo'),
      sync: $('#fkSync'), fork: $('#fkFork'), step: $('#fkStep'), play: $('#fkPlay'), reset: $('#fkReset'),
      mode: $('#fkMode'), status: $('#fkStatus'), modeStat: $('#fkModeStat'),
      turn: $('#fkTurn'), latency: $('#fkLatency'), copied: $('#fkCopied'), audio: $('#fkAudio')
    };
    let mode = 'fork';
    let turn = 0;
    let playing = false;
    let timer = null;

    function makeCells(container, arr, row) {
      container.innerHTML = '';
      for (let i = 0; i < FRAMES; i++) {
        const c = document.createElement('div');
        c.className = 'fk-cell';
        c.textContent = arr[i] || '·';
        container.appendChild(c);
      }
    }
    function render() {
      const mainArr = mode === 'fork' ? MAIN_FORK : MAIN_SYNC;
      ['user', 'main', 'branch', 'video'].forEach((row) => {
        const arr = row === 'user' ? USER : row === 'main' ? mainArr : row === 'branch' ? BRANCH : VIDEO;
        const container = els[row];
        if (!container.children.length) makeCells(container, arr, row);
        Array.from(container.children).forEach((cell, i) => {
          cell.textContent = arr[i] || '·';
          cell.className = 'fk-cell';
          if (i > turn) cell.classList.add('dim');
          if (i === turn) {
            if (row === 'user') cell.classList.add('user-on');
            if (row === 'main') {
              const txt = mainArr[i];
              if (txt.indexOf('CALL') >= 0) cell.classList.add('call');
              else if (txt.indexOf('等待') >= 0) cell.classList.add('wait');
              else if (txt.indexOf('周五') >= 0) cell.classList.add('merge');
              else cell.classList.add('main-on');
            }
            if (row === 'branch' && arr[i]) {
              if (arr[i].indexOf('merge') >= 0 || arr[i].indexOf('结果') >= 0) cell.classList.add('merge');
              else cell.classList.add('branch-on');
            }
            if (row === 'video' && arr[i]) cell.classList.add('video-tick');
            cell.classList.add('pop');
          } else if (i < turn) {
            if (row === 'branch' && arr[i]) cell.classList.add(arr[i].indexOf('merge') >= 0 || arr[i].indexOf('结果') >= 0 ? 'merge' : 'branch-on');
            if (row === 'video' && arr[i]) cell.classList.add('video-tick');
          }
        });
      });
      const syncBlocked = mode === 'sync' && turn >= 4 ? Math.min(turn - 3, 3) : 0;
      els.mode.textContent = mode === 'fork' ? 'Fork 并行 · 主流不阻塞' : '阻塞式对照 · 主流等待工具';
      els.modeStat.textContent = mode === 'fork' ? 'Fork 并行' : '阻塞式';
      els.status.textContent = (mode === 'fork' ? READ_FORK : READ_SYNC)[turn];
      els.turn.textContent = '帧 ' + turn + ' / 9';
      els.latency.textContent = mode === 'fork' ? '0 帧' : (syncBlocked === 0 ? '0 帧' : syncBlocked + ' 帧' + (syncBlocked === 3 ? '（600ms）' : ''));
      els.copied.textContent = '0 节点（按引用）';
      els.audio.textContent = '2 入 + 2 出 tok/200ms · 1 FPS';
      els.fork.classList.toggle('active', mode === 'fork');
      els.sync.classList.toggle('active', mode === 'sync');
    }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (els.play) els.play.textContent = '播放';
    }
    function step() {
      turn = Math.min(turn + 1, 9);
      render();
      if (turn >= 9) stop();
    }
    ['user', 'main', 'branch', 'video'].forEach((row) => {
      els[row].innerHTML = '';
    });
    if (els.fork) els.fork.addEventListener('click', () => { stop(); mode = 'fork'; render(); });
    if (els.sync) els.sync.addEventListener('click', () => { stop(); mode = 'sync'; render(); });
    if (els.step) els.step.addEventListener('click', () => { stop(); step(); });
    if (els.play) els.play.addEventListener('click', () => {
      if (playing) { stop(); return; }
      if (turn >= 9) turn = 0;
      playing = true;
      els.play.textContent = '暂停';
      render();
      timer = setInterval(step, 680);
    });
    if (els.reset) els.reset.addEventListener('click', () => { stop(); mode = 'fork'; turn = 0; render(); });
    render();
  })();

  /* ---------- 4. Delegation lab ---------- */
  (function delegateLab() {
    const host = $('#delegateLab');
    if (!host) return;
    const FRAMES = 9;
    const DATA = {
      off: {
        user: ['改签?', '航班 A', '要周五', '', '', '', '', '', ''],
        voice: ['Fast Thinking', '我先帮您…', '查一下…', '（凭知识答）', '可能编造细节', '对话继续', '', '', ''],
        agent: ['—', '—', '—', '—', '—', '—', '—', '—', '—'],
        result: ['', '', '', '', '', '', '', '', ''],
        title: '模式：默认 · 无委派'
      },
      on: {
        user: ['改签?', '航班 A', '要周五', '', '', '', '', '', ''],
        voice: ['Fast Thinking', '我先帮您看', '稍等，我查一下', '继续聊：票价规则…', '和您确认时间', '', '', '收到，改到…', '还有别的吗'],
        agent: ['', '', '启动委派', '查票价规则', '搜索航班', '运行工具', '返回结果', '', ''],
        result: ['', '', '', '', '', '', '结果进入下一轮', '已并入对话', ''],
        title: '模式：开启委派 · 后台 agent 运行'
      }
    };
    const STATUS = {
      off: [
        't = 0s：用户询问改签。语音层用 Fast Thinking 直接回答（无法查实时票价/库存，可能编造细节）。',
        't = 1s：语音层凭自身知识回应，未调用任何后端。',
        't = 2s：没有工具与实时数据；答案只能泛泛而谈。',
        't = 3s：继续对话；若用户追问具体票价/余票，模型可能编造。',
        't = 4s：对话可以很流畅，但任务是否办成没有保证。',
        't = 5s：委派默认关闭，适合纯闲聊或低风险问答。',
        't = 6s：若需要查航班/改签，应开启委派或使用服务端 Muse 模型。',
        't = 7s：无委派时成本只有 $0.02/min 语音层。',
        't = 8s：任务成功率不能只看语气——AA 公开行 82.7%。'
      ],
      on: [
        't = 0s：用户询问改签；语音层开始 Fast Thinking。',
        't = 1s：语音层回应“我先帮您看”，同时准备委派。',
        't = 2s：后台 agent 启动（客户端自建 agent 或服务端 Muse Ember）；语音层继续说“稍等，我查一下”。',
        't = 3s：agent 查票价规则；语音层继续与用户对话，不中断。',
        't = 4s：agent 搜索航班；语音层和用户确认时间。',
        't = 5s：agent 运行工具/整理结果；语音层保持对话。',
        't = 6s：agent 返回结果；不抢话，结果安排在下一轮进入。',
        't = 7s：下一轮语音层说出改签方案；结果已并入对话。',
        't = 8s：语音层继续服务；后端 token 按用量计费。'
      ]
    };
    const els = {
      user: $('#dlUser'), voice: $('#dlVoice'), agent: $('#dlAgent'), result: $('#dlResult'),
      off: $('#dlOff'), on: $('#dlOn'), step: $('#dlStep'), play: $('#dlPlay'), reset: $('#dlReset'),
      mode: $('#dlMode'), status: $('#dlStatus'), modeStat: $('#dlModeStat'),
      time: $('#dlTime'), backend: $('#dlBackend')
    };
    let mode = 'off';
    let turn = 0;
    let playing = false;
    let timer = null;

    function render() {
      const d = DATA[mode];
      ['user', 'voice', 'agent', 'result'].forEach((row) => {
        const container = els[row];
        const arr = d[row];
        if (container.children.length !== FRAMES) {
          container.innerHTML = '';
          for (let i = 0; i < FRAMES; i++) {
            const c = document.createElement('div');
            c.className = 'dl-cell';
            container.appendChild(c);
          }
        }
        Array.from(container.children).forEach((cell, i) => {
          cell.textContent = arr[i] || '·';
          cell.className = 'dl-cell';
          if (i > turn) cell.classList.add('idle');
          if (i === turn) {
            if (row === 'user' || row === 'voice') cell.classList.add(arr[i] && arr[i].indexOf('Fast') >= 0 ? 'fast' : 'on');
            if (row === 'agent' && arr[i] && arr[i] !== '—') cell.classList.add('agent');
            if (row === 'result' && arr[i]) cell.classList.add('result');
            if (row === 'agent' && arr[i] === '—') cell.classList.add('idle');
          } else if (i < turn) {
            if (row === 'agent' && arr[i] && arr[i] !== '—') cell.classList.add('agent');
            if (row === 'result' && arr[i]) cell.classList.add('result');
          }
        });
      });
      els.mode.textContent = d.title;
      els.modeStat.textContent = mode === 'off' ? '无委派' : '开启委派';
      els.status.textContent = STATUS[mode][turn];
      els.time.textContent = 't = ' + turn + 's';
      els.backend.textContent = mode === 'off' ? '关闭（$0）' : '按后端计费（Ember/自建 agent）';
      els.off.classList.toggle('active', mode === 'off');
      els.on.classList.toggle('active', mode === 'on');
    }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (els.play) els.play.textContent = '播放';
    }
    function step() {
      turn = Math.min(turn + 1, FRAMES - 1);
      render();
      if (turn >= FRAMES - 1) stop();
    }
    if (els.off) els.off.addEventListener('click', () => { stop(); mode = 'off'; turn = 0; render(); });
    if (els.on) els.on.addEventListener('click', () => { stop(); mode = 'on'; turn = 0; render(); });
    if (els.step) els.step.addEventListener('click', () => { stop(); step(); });
    if (els.play) els.play.addEventListener('click', () => {
      if (playing) { stop(); return; }
      if (turn >= FRAMES - 1) turn = 0;
      playing = true;
      els.play.textContent = '暂停';
      render();
      timer = setInterval(step, 800);
    });
    if (els.reset) els.reset.addEventListener('click', () => { stop(); mode = 'off'; turn = 0; render(); });
    render();
  })();

  /* ---------- 5. Quokka retrofit lab ---------- */
  (function quokkaLab() {
    const host = $('#quokkaLab');
    if (!host) return;
    const els = {
      diagram: $('#qkDiagram'), title: $('#qkReadoutTitle'), body: $('#qkReadoutBody'),
      view: $('#qkViewLabel'), stage: $('#qkStage'), layers: $('#qkLayers'),
      params: $('#qkParams'), cursor: $('#qkCursor'),
      stitch: $('#qkStitch'), pattern: $('#qkPatternBtn'), train: $('#qkTrain'),
      step: $('#qkStep'), play: $('#qkPlay'), reset: $('#qkReset')
    };
    const STAGES = [
      { name: '① Relay 闭式拟合', body: '先闭式求出 Relay（W, b），把 Qwen3.8-27B 第 43 层的隐状态映射到 Qwen3.6-27B 后段期望的输入分布；不经过梯度训练，拟合后拼接模型在留出文本上已接近第二个源模型。Relay 保持 float32。' },
      { name: '② Midtraining 续训', body: '在通用文本、数学、代码与推理数据上继续预训练，让前 44 层 + Relay + 后 52 层真正作为一个模型协同；base 阶段（①②）合计约 8,800 AMD MI355X GPU-h（~8 天）。' },
      { name: '③ SFT 监督微调', body: '用可验证的推理轨迹做 SFT，把 base 变成聊天/推理模型；多数轨迹由更大的开源模型生成，但只保留能验证答案正确的样本。' },
      { name: '④ RL 强化学习', body: '自研异步 RL 引擎，多环境并行；奖励来自可检查结果（如编码任务的测试），在沙箱中编辑并运行代码。RL 本身贡献约 +5.1 分，不能把均分领先全部归因于拼接结构。' }
    ];
    let view = 'stitch';
    let cursor = -1;
    let playing = false;
    let timer = null;

    function renderStitch() {
      els.diagram.innerHTML =
        '<div class="qk-block-row">' +
          '<div class="qk-block front"><h5>Qwen3.8-27B · layers 0–43（前 44 层）</h5><div class="qk-cells">' +
          Array.from({ length: 44 }, (_, i) => '<div class="qk-cell" data-cur="front" data-i="' + i + '"></div>').join('') +
          '</div></div>' +
          '<div class="qk-block relay" id="qkRelayBlock"><div class="rb">Relay</div><div class="rs">y = Wx + b<br>float32 · 闭式拟合<br>挂在 layer 43 后</div></div>' +
          '<div class="qk-block rear"><h5>Qwen3.6-27B · layers 12–63（后 52 层）</h5><div class="qk-cells rear-grid">' +
          Array.from({ length: 52 }, (_, i) => '<div class="qk-cell rear" data-cur="rear" data-i="' + i + '"></div>').join('') +
          '</div></div>' +
        '</div>' +
        '<div class="qk-sum">44 + 52 = <b>96</b> decoder 层；Relay 不计入层数 · 隐藏维 5120 · 词表 248,320 · 上下文 262,144 · BF16 <b>78.3GB</b></div>';
    }
    function renderPattern() {
      let html = '<div class="qk-pattern-grid">';
      for (let g = 0; g < 24; g++) {
        html += '<div class="qk-group" data-g="' + g + '"><div class="ghead">组 ' + (g + 1) + '</div><div class="gcells">' +
          '<div class="qk-gcell gdn"></div><div class="qk-gcell gdn"></div><div class="qk-gcell gdn"></div><div class="qk-gcell attn"></div>' +
          '</div></div>';
      }
      html += '</div><div class="qk-sum">24 组 ×（3 层 Gated DeltaNet + 1 层 Gated Attention）= <b>72 GDN + 24 Gated Attention = 96 层</b></div>' +
        '<div class="qk-legend"><span><i style="background:rgba(51,140,237,.6)"></i>Gated DeltaNet（线性注意力，常量状态）</span><span><i style="background:rgba(231,102,36,.8)"></i>Gated Attention（全注意力，24 Q / 4 KV，head_dim 256）</span></div>';
      els.diagram.innerHTML = html;
    }
    function renderTrain() {
      let html = '<div class="qk-train-grid">';
      STAGES.forEach((s, i) => {
        html += '<div class="qk-stage" data-s="' + i + '"><div class="sn">STAGE ' + (i + 1) + ' / 4</div><h5>' + s.name + '</h5><p>' + s.body + '</p></div>';
      });
      html += '</div><div class="qk-sum">四阶段都在 Maincode 自有的 AMD Instinct MI355X 集群完成；前两阶段计入 <b>8,800 GPU-h</b>，后两阶段不计入。</div>';
      els.diagram.innerHTML = html;
    }
    function renderView() {
      if (view === 'stitch') renderStitch();
      else if (view === 'pattern') renderPattern();
      else renderTrain();
      renderCursor();
    }
    function renderCursor() {
      els.stitch.classList.toggle('active', view === 'stitch');
      els.pattern.classList.toggle('active', view === 'pattern');
      els.train.classList.toggle('active', view === 'train');
      els.view.textContent = view === 'stitch' ? '拼接视图' : view === 'pattern' ? '层型视图' : '训练阶段';
      if (view === 'stitch') {
        els.stage.textContent = cursor < 0 ? '拼接总览' : cursor <= 43 ? '前段 forward' : cursor === 44 ? 'Relay' : '后段 forward';
        els.layers.textContent = '44 + 52 = 96';
        els.params.textContent = '39.1B · 78.3GB BF16';
        if (cursor < 0) {
          els.cursor.textContent = '—';
          els.title.textContent = '拼接视图：两个 27B 的部分层 + 一个闭式 Relay';
          els.body.textContent = '前段 44 层来自 Qwen3.8-27B（含 tokenizer 与 chat template），后段 52 层来自 Qwen3.6-27B 的 layers 12–63。Relay 先闭式拟合把前段隐状态映射到后段期望的输入分布，再做 midtraining/SFT/RL；两段都已有训练好的权重，模型从“接近可用”而不是随机初始化开始。';
        } else if (cursor <= 43) {
          els.cursor.textContent = 'layer ' + cursor + ' · 前段';
          els.title.textContent = 'Qwen3.8-27B 前段 layer ' + cursor + '（' + (cursor + 1) + '/44）';
          els.body.textContent = '前段 44 层（0–43）按 4 层周期运行：多数是 Gated DeltaNet + FFN（线性注意力、常量状态），每 4 层出现 1 层门控全注意力。第 43 层输出随后进入 Relay。';
        } else if (cursor === 44) {
          els.cursor.textContent = 'Relay（float32）';
          els.title.textContent = 'Relay：y = Wx + b，float32，闭式拟合';
          els.body.textContent = 'Relay 是挂在第 43 层后的 affine map（forward hook），不是第 97 层 decoder；_keep_in_fp32_modules_strict 保证它始终 float32。它把前段隐状态翻译成后段训练时习惯的分布，是唯一新增参数（标量级小，hidden×hidden）。';
        } else {
          const idx = cursor - 45;
          els.cursor.textContent = 'layer ' + (12 + idx) + ' · 后段';
          els.title.textContent = 'Qwen3.6-27B 后段 layer ' + (12 + idx) + '（' + (idx + 1) + '/52）';
          els.body.textContent = '后段 52 层来自 Qwen3.6-27B 的 layers 12–63，接收 Relay 映射后的隐状态继续计算；层型同样是每 4 层 1 次门控全注意力，最终输出头与 tokenizer 来自前段模型。';
        }
        const front = $$('.qk-cell[data-cur="front"]', els.diagram);
        const rear = $$('.qk-cell[data-cur="rear"]', els.diagram);
        front.forEach((c, i) => {
          c.classList.toggle('cur', cursor === i);
          c.classList.toggle('done', cursor > i);
        });
        rear.forEach((c, i) => {
          c.classList.toggle('cur', cursor === 45 + i);
          c.classList.toggle('done', cursor > 45 + i);
        });
        const relay = $('#qkRelayBlock');
        if (relay) {
          relay.style.borderColor = cursor === 44 ? '#ffb27d' : '';
          relay.style.boxShadow = cursor === 44 ? '0 0 0 2px rgba(231,102,36,.35)' : '';
        }
      } else if (view === 'pattern') {
        els.stage.textContent = cursor < 0 ? '24 组混合层' : '组 ' + (cursor + 1) + ' / 24';
        els.layers.textContent = '72 GDN + 24 Gated Attention';
        els.params.textContent = '39.1B · 78.3GB BF16';
        els.cursor.textContent = cursor < 0 ? '—' : 'group ' + (cursor + 1);
        els.title.textContent = cursor < 0 ? '层型视图：每 4 层 3 × GDN + 1 × 门控全注意力' : '第 ' + (cursor + 1) + ' / 24 组：3 层 GDN + 1 层 Gated Attention';
        els.body.textContent = '每 4 层里有 3 层 Gated DeltaNet（线性注意力，维护常量大小循环状态）和 1 层 Gated Attention（24 Q / 4 KV、head_dim 256、partial RoPE 0.25 + mRoPE）；全模型 72 GDN + 24 Gated Attention。线性层不随上下文增长 KV，全注意力 KV 按配置约 96KiB/token。';
        const groups = $$('.qk-group', els.diagram);
        groups.forEach((g, i) => g.classList.toggle('cur', i === cursor));
      } else {
        els.stage.textContent = cursor < 0 ? '四阶段总览' : STAGES[cursor].name;
        els.layers.textContent = '96 = 44 + 52（+Relay hook）';
        els.params.textContent = '39.1B · 8,800 MI355X GPU-h';
        els.cursor.textContent = cursor < 0 ? '—' : '阶段 ' + (cursor + 1) + ' / 4';
        els.title.textContent = cursor < 0 ? '训练阶段：Relay 闭式拟合 → Midtraining → SFT → RL' : STAGES[cursor].name;
        els.body.textContent = cursor < 0 ? '四个阶段：先闭式求 Relay，使拼接模型起点接近可用；再做 midtraining 续训把两段磨合；最后 SFT（验证推理轨迹）与 RL（可验证奖励）。前两阶段约 8,800 GPU-h；技术报告尚未发布。' : STAGES[cursor].body;
        const stages = $$('.qk-stage', els.diagram);
        stages.forEach((s, i) => s.classList.toggle('cur', i === cursor));
      }
    }
    function maxCursor() { return view === 'stitch' ? 96 : view === 'pattern' ? 23 : 3; }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (els.play) els.play.textContent = '播放';
    }
    function setView(v) {
      stop();
      view = v;
      cursor = v === 'train' ? 0 : -1;
      renderView();
    }
    function step() {
      if (cursor < maxCursor()) cursor += 1;
      renderCursor();
      if (cursor >= maxCursor()) stop();
    }
    if (els.stitch) els.stitch.addEventListener('click', () => setView('stitch'));
    if (els.pattern) els.pattern.addEventListener('click', () => setView('pattern'));
    if (els.train) els.train.addEventListener('click', () => setView('train'));
    if (els.step) els.step.addEventListener('click', () => { stop(); step(); });
    if (els.play) els.play.addEventListener('click', () => {
      if (playing) { stop(); return; }
      if (cursor >= maxCursor()) cursor = -1;
      playing = true;
      els.play.textContent = '暂停';
      const delay = view === 'stitch' ? 120 : view === 'pattern' ? 420 : 900;
      timer = setInterval(step, delay);
    });
    if (els.reset) els.reset.addEventListener('click', () => { stop(); view = 'stitch'; cursor = -1; renderView(); });
    renderView();
  })();

  /* ---------- 6. Relic time-lock lab ---------- */
  (function relicLab() {
    const host = $('#relicLab');
    if (!host) return;
    const els = {
      diagram: $('#rlDiagram'), title: $('#rlReadoutTitle'), body: $('#rlReadoutBody'),
      view: $('#rlViewLabel'), cursor: $('#rlCursor'), layersStat: $('#rlLayersStat'),
      kvStat: $('#rlKVStat'), trainStat: $('#rlTrainStat'),
      time: $('#rlTime'), layers: $('#rlLayers'), train: $('#rlTrain'),
      step: $('#rlStep'), play: $('#rlPlay'), reset: $('#rlReset')
    };
    const initialTime = els.diagram.innerHTML;
    const FACTS = [
      { t: 'Lehman 报道续写（2008）', b: '给出“道指跌了大约 ___ 点”让模型续写，Relic 中位预测 140 点，仅 3% 回答 ≥500；真实 504 点。GLM-5.3 Flash（见过答案）93% 回答 ≥500。' },
      { t: 'Higgs 玻色子质量（2012 发现）', b: '带搜索的答案 11% 落在 125.3±5 GeV；44% 直接采用 1999 年 LEP 下界。1999 年的文献给的外界约 106–230 GeV，标准模型不能预测质量本身。' },
      { t: '人类基因数量', b: '中位回答 100,000（1999 年共识）；今天约 20,000–25,000。多数科学问题只复述 1999 年研究状态——这既说明时间锁有效，也说明能力有限。' }
    ];
    const STAGES = [
      { t: 'Pre-training：约 1T token 的 2000 年前文本', b: '公开领域书籍、早期网页、政府文档、科学文献与源代码；近 1990 年代样本过采样，让语言与知识贴近 1999。泄漏过滤四层：来源日期归因（写作日优先、丢不可定年）、后 1999 分类器、时代错位词表、人工审计回流。GR 自称“瑞士奶酪”，没有单一完美防线。' },
      { t: 'Mid-training：28.2B token 的行为对齐', b: '6.2B agentic traces（现代模型在 1999 配置沙箱里重解 2000 年前数学/代码问题，过滤后 2000 知识与时代错位词）+ 7.6B 预训练回放 + 其余未见高质量文本；上下文扩到 131K。Tokenstrom 引述：后 1999 词条回答 1.5%→0.5%，后 2000 事实回忆 7.9%→2.8%。' },
      { t: 'Post-training：RL 跨 74 个环境', b: '1999 语境的年份过滤数学；代码移植到 Perl 5.005、C、Pascal；1999 网页档案 BackSearch 上的研究任务；角色内对话；预测任务。奖励来自单元测试、rubric 与 AI judge；对话版本额外做安全/风格对齐。' }
    ];
    let view = 'time';
    let cursor = 0;
    let playing = false;
    let timer = null;

    function renderTime() {
      els.diagram.innerHTML = initialTime;
      const facts = $$('.rl-fact', els.diagram);
      facts.forEach((f, i) => f.classList.toggle('cur', i === cursor % 3));
      els.title.textContent = '时间锁：1999-12-31 之后的世界对模型是“未来”';
      els.body.textContent = 'Relic 只用 2000 年前文本预训练，因此在 2000 年后的文本上惊讶度（bits/byte）显著升高；这让“预测未来”可以用 2000–2026 的真实历史直接打分，而现代模型已经看过答案，只能作参照。当前案例：' + FACTS[cursor % 3].t + '——' + FACTS[cursor % 3].b;
      els.cursor.textContent = '案例 ' + ((cursor % 3) + 1) + ' / 3';
    }
    function renderLayers() {
      let html = '<div class="rl-pattern">';
      for (let g = 0; g < 10; g++) {
        html += '<div class="rl-group" data-g="' + g + '">' +
          '<div class="rl-gcell swa"></div><div class="rl-gcell swa"></div><div class="rl-gcell swa"></div><div class="rl-gcell swa"></div><div class="rl-gcell full"></div>' +
          '</div>';
      }
      html += '</div><div class="qk-sum">10 组 ×（4 层 SWA 1,024 + 1 层全注意力）= <b>40 SWA + 10 Full = 50 层</b>；RoPE 全局 1e6 / 滑窗 1e4；KV 约 <b>5.16 GiB / 序列 @131K</b></div>' +
        '<div class="qk-legend"><span><i style="background:rgba(51,140,237,.6)"></i>sliding_attention（窗口 1,024）</span><span><i style="background:rgba(231,102,36,.8)"></i>full_attention（每 5 层第 5 层）</span></div>';
      els.diagram.innerHTML = html;
      const groups = $$('.rl-group', els.diagram);
      groups.forEach((g, i) => g.classList.toggle('cur', i === cursor));
      els.title.textContent = '层型：40 层 SWA(1024) + 10 层全注意力，每 5 层 1 次全局';
      els.body.textContent = '第 ' + (cursor + 1) + ' / 10 组：4 层仅看最近 1,024 token（局部 RoPE 1e4），第 5 层看全前缀（RoPE 1e6，GQA 64 Q / 8 KV，head_dim 128）。KV 估算：全局 10 层 × 40KiB/token = 5.0GiB @131K；滑窗 40 层 × 1,024 token 约 160MiB，总约 5.16GiB——前提是框架正确只保留滑窗缓存。';
      els.cursor.textContent = '组 ' + (cursor + 1) + ' / 10';
    }
    function renderTrain() {
      let html = '<div class="rl-stages">';
      STAGES.forEach((s, i) => {
        html += '<div class="rl-stage" data-s="' + i + '"><div class="sn">STAGE ' + (i + 1) + ' / 3</div><h5>' + s.t + '</h5><p>' + s.b + '</p></div>';
      });
      html += '</div><div class="rl-chips"><span class="rl-chip">来源日期归因</span><span class="rl-chip">后 1999 分类器</span><span class="rl-chip">时代错位词表</span><span class="rl-chip">人工审计回流</span><span class="rl-chip">Pheno-Training 6.2B traces</span><span class="rl-chip">长上下文 131K</span><span class="rl-chip">74 RL 环境</span></div>';
      els.diagram.innerHTML = html;
      const stages = $$('.rl-stage', els.diagram);
      stages.forEach((s, i) => s.classList.toggle('cur', i === cursor));
      els.title.textContent = STAGES[cursor].t;
      els.body.textContent = STAGES[cursor].b;
      els.cursor.textContent = '阶段 ' + (cursor + 1) + ' / 3';
    }
    function render() {
      els.time.classList.toggle('active', view === 'time');
      els.layers.classList.toggle('active', view === 'layers');
      els.train.classList.toggle('active', view === 'train');
      els.view.textContent = view === 'time' ? '时间锁' : view === 'layers' ? '层型视图' : '训练阶段';
      els.layersStat.textContent = '40 SWA(1024) + 10 Full';
      els.kvStat.textContent = '~5.16 GiB / 序列 @131K';
      els.trainStat.textContent = '1T / 28.2B / 74 env';
      if (view === 'time') renderTime();
      else if (view === 'layers') renderLayers();
      else renderTrain();
    }
    function maxCursor() { return view === 'time' ? 2 : view === 'layers' ? 9 : 2; }
    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (els.play) els.play.textContent = '播放';
    }
    function setView(v) { stop(); view = v; cursor = 0; render(); }
    function step() {
      if (cursor < maxCursor()) cursor += 1;
      render();
      if (cursor >= maxCursor()) stop();
    }
    if (els.time) els.time.addEventListener('click', () => setView('time'));
    if (els.layers) els.layers.addEventListener('click', () => setView('layers'));
    if (els.train) els.train.addEventListener('click', () => setView('train'));
    if (els.step) els.step.addEventListener('click', () => { stop(); step(); });
    if (els.play) els.play.addEventListener('click', () => {
      if (playing) { stop(); return; }
      if (cursor >= maxCursor()) cursor = 0;
      playing = true;
      els.play.textContent = '暂停';
      timer = setInterval(step, view === 'layers' ? 620 : 1200);
    });
    if (els.reset) els.reset.addEventListener('click', () => { stop(); view = 'time'; cursor = 0; render(); });
    render();
  })();

  /* ---------- 7. Memory lab ---------- */
  (function memLab() {
    const host = $('#memLab');
    if (!host) return;
    const GIB = 1.073741824;
    const Q_WEIGHTS = { bf16: 78.3, q8: 41.64, q6: 32.18, q5: 28.14, q4: 24.33 };
    const Q_LABEL = { bf16: 'BF16（safetensors）', q8: 'Q8_0（GGUF，需补丁）', q6: 'Q6_K（GGUF，需补丁）', q5: 'Q5_K_M（GGUF，需补丁）', q4: 'Q4_K_M（GGUF，需补丁）' };
    const R_WEIGHTS = 40.7;
    const els = {
      q: $('#memQuokka'), r: $('#memRelic'),
      qb: $('#memQbf16'), q8: $('#memQ8'), q6: $('#memQ6'), q5: $('#memQ5'), q4: $('#memQ4'),
      ctx: $('#memCtx'), ctxLabel: $('#memCtxLabel'), weights: $('#memWeights'), kv: $('#memKV'),
      bw: $('#memBarW'), bk: $('#memBarKV'), note: $('#memNote'), total: $('#memTotal'),
      totalBody: $('#memTotalBody'), formula: $('#memFormula'), model: $('#memModel'),
      qlabel: $('#memQuantLabel'), wstat: $('#memWeightsStat'), ctxmax: $('#memCtxMax'), runtime: $('#memRuntime')
    };
    const quantBtns = { bf16: els.qb, q8: els.q8, q6: els.q6, q5: els.q5, q4: els.q4 };
    let model = 'quokka';
    let quant = 'q4';
    let ctxK = 32;

    function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function render() {
      let weightsGB, kvGiB, tokens, maxK, runtime, note;
      if (model === 'quokka') {
        maxK = 256;
        tokens = Math.min(ctxK, maxK) * 1024;
        weightsGB = Q_WEIGHTS[quant];
        kvGiB = (96 * 1024 * tokens + 72 * 48 * 128 * 128 * 4) / (1024 * 1024 * 1024);
        runtime = 'vLLM/SGLang 插件 · llama.cpp 补丁 · Transformers trust_remote_code';
        note = quant === 'bf16'
          ? 'Quokka 1 BF16 78.3GB（72.9GiB）：单卡 141GB 级或 80GB 卡 TP=2；vLLM/SGLang 插件或 Transformers trust_remote_code；Relay 固定 float32。'
          : 'Quokka 1 ' + quant.toUpperCase() + ' ' + weightsGB.toFixed(2) + 'GB（' + (weightsGB / GIB).toFixed(2) + 'GiB）+ ' + fmtInt(tokens) + ' 上下文 KV/状态 ' + kvGiB.toFixed(2) + 'GiB；需要带 quokka 架构补丁的 llama.cpp / Ollama 替代构建。各量化档无官方质量对比。';
        els.qlabel.textContent = Q_LABEL[quant];
        els.formula.textContent = '公式：KV = 24 full-attn layers × 2 × 4 KV heads × 256 dim × 2 B × ctx；GDN = 72 × 48 × 128 × 128 × 4 B ≈ 216 MiB';
        els.totalBody.textContent = '权重 ' + (weightsGB / GIB).toFixed(2) + 'GiB + KV/GDN 状态 ' + kvGiB.toFixed(2) + 'GiB。实际部署还需加激活、框架与并发余量；多并发时 KV 按序列线性增长，GDN 状态每序列固定 216MiB。';
      } else {
        maxK = 128;
        tokens = Math.min(ctxK, maxK) * 1024;
        weightsGB = R_WEIGHTS;
        kvGiB = (40960 * tokens + 167772160) / (1024 * 1024 * 1024);
        runtime = 'Transformers trust_remote_code · SGLang 包 · vLLM 0.35 插件';
        note = 'Relic-Y2K BF16 40.7GB（37.90GiB）+ ' + fmtInt(tokens) + ' 上下文 KV ' + kvGiB.toFixed(2) + 'GiB；需 SWA-aware 缓存与仓库内置 modeling_relic.py / SGLang / vLLM 插件。社区 GGUF/MLX 非官方。';
        els.qlabel.textContent = 'BF16（官方仓库；社区 GGUF/MLX 非官方）';
        els.formula.textContent = '公式：KV = 10 full layers × 2 × 8 KV heads × 128 dim × 2 B × ctx + 40 SWA layers × 2 × 8 × 128 × 2 B × 1,024';
        els.totalBody.textContent = '权重 37.90GiB + KV ' + kvGiB.toFixed(2) + 'GiB（估算，假设 40 个滑窗层各只保留 1,024 token）。若框架不利用滑窗缓存，KV 会大得多；实际部署还需加激活与框架余量。';
      }
      const totalGiB = weightsGB / GIB + kvGiB;
      els.ctxLabel.textContent = fmtInt(tokens) + ' tokens';
      els.weights.textContent = weightsGB.toFixed(2) + ' GB';
      els.kv.textContent = kvGiB.toFixed(2) + ' GiB';
      els.bw.style.width = Math.min(100, weightsGB / GIB / 80 * 100).toFixed(1) + '%';
      els.bk.style.width = Math.min(100, kvGiB / 80 * 100).toFixed(1) + '%';
      els.note.textContent = note;
      els.total.textContent = '≈ ' + totalGiB.toFixed(1) + ' GiB / 序列（' + fmtInt(tokens) + ' tokens）';
      els.model.textContent = model === 'quokka' ? 'Matilda Quokka 1' : 'Relic-Y2K-20B';
      els.wstat.textContent = weightsGB.toFixed(2) + ' GB（' + (weightsGB / GIB).toFixed(2) + ' GiB）';
      els.ctxmax.textContent = fmtInt(maxK * 1024) + ' tokens';
      els.runtime.textContent = runtime;
      els.q.classList.toggle('active', model === 'quokka');
      els.r.classList.toggle('active', model === 'relic');
      Object.keys(quantBtns).forEach((k) => {
        if (quantBtns[k]) {
          quantBtns[k].classList.toggle('active', model === 'quokka' && k === quant);
          quantBtns[k].disabled = model !== 'quokka';
          quantBtns[k].style.opacity = model === 'quokka' ? '' : '.35';
        }
      });
    }
    if (els.q) els.q.addEventListener('click', () => {
      model = 'quokka'; ctxK = Math.min(ctxK, 256); els.ctx.max = 256; els.ctx.value = ctxK; render();
    });
    if (els.r) els.r.addEventListener('click', () => {
      model = 'relic'; ctxK = 32; els.ctx.max = 128; els.ctx.value = 32; render();
    });
    Object.keys(quantBtns).forEach((k) => {
      if (quantBtns[k]) quantBtns[k].addEventListener('click', () => {
        if (model !== 'quokka') return;
        quant = k; render();
      });
    });
    if (els.ctx) els.ctx.addEventListener('input', () => {
      ctxK = parseInt(els.ctx.value, 10) || 1;
      render();
    });
    render();
  })();

  /* ---------- 8. S2S leaderboard lab ---------- */
  (function s2sLab() {
    const host = $('#s2sLab');
    if (!host) return;
    const DATA = [
      { name: 'Gemini Live Duplex 1 (Medium)', idx: 90.9, task: 94.7, ttfa: 0.58, cost: 8.12 },
      { name: 'Phonic 1.1 (High)', idx: 90.2, task: 93.2, ttfa: 0.80, cost: 4.20 },
      { name: 'Gemini Live 1 (High)', idx: 89.6, task: 95.8, ttfa: 0.55, cost: 3.59 },
      { name: 'Gemini 4 Live (High)', idx: 86.6, task: 90.7, ttfa: 0.41, cost: 4.15 },
      { name: 'Muse Realtime Voice', idx: 86.6, task: 82.7, ttfa: 0.88, cost: 1.41 },
      { name: 'Inkling Interaction*', idx: 86.9, task: 90.4, ttfa: 0.63, cost: null },
      { name: 'Inkling + Inkling 2*', idx: 87.4, task: 88.8, ttfa: 0.79, cost: null },
      { name: 'Grok Voice 3.0', idx: 85.5, task: 94.8, ttfa: 0.81, cost: 4.80 },
      { name: 'GPT-Live-1 (Astra, med)', idx: 83.6, task: 89.6, ttfa: 1.34, cost: 5.83 }
    ];
    const els = {
      bars: $('#s2sBars'), readout: $('#s2sReadout'),
      idx: $('#s2sIndex'), task: $('#s2sTask'), ttfa: $('#s2sTTFA'), cost: $('#s2sCost')
    };
    const MODES = {
      idx: {
        title: '综合指数', higher: true, key: 'idx', min: 75, max: 95,
        fmt: (v) => v.toFixed(1).replace(/\.0$/, ''),
        rows: DATA.slice().sort((a, b) => b.idx - a.idx),
        t: '综合指数：Duplex 1 91 居首，Muse 87 / Inkling 87* 并列',
        b: 'AA 公开榜显示：Gemini Live Duplex 1 90.9（91）第一，Phonic 1.1 90.2、Gemini Live 1 89.6，Gemini 4 Live 86.6、Muse Realtime Voice 86.6（显示 87）、Inkling Interaction 87（厂商引 AA 86.9 / 87.4，AA 显示 87）。Inkling 厂商表未列 Duplex 1 与 Live 1；AA 公开榜的 Inkling τ-Voice 与成本格为空。'
      },
      task: {
        title: '任务成功率', higher: true, key: 'task', min: 75, max: 100,
        fmt: (v) => v.toFixed(1) + '%',
        rows: DATA.slice().sort((a, b) => b.task - a.task),
        t: '任务成功率：Gemini Live 1 95.8% 最高，Muse 82.7% 垫底',
        b: 'Gemini Live 1 95.8%、Grok Voice 3.0 94.8%、Gemini Live Duplex 1 94.7%、Phonic 1.1 93.2%、Gemini 4 Live 90.7%、Inkling 90.4% / 88.8%（带后端）、GPT-Live-1 Astra 89.6%、Muse 82.7%。Muse 的“听众偏好”不错，但把事办成的比例明显落后于同分的 Gemini 4 Live。'
      },
      ttfa: {
        title: '首次音频延迟', higher: false, key: 'ttfa', min: 0, max: 1.5,
        fmt: (v) => v.toFixed(2) + 's',
        rows: DATA.slice().sort((a, b) => a.ttfa - b.ttfa),
        t: '首次音频延迟：Gemini 4 Live 0.41s 最快，Muse 0.88s 偏慢',
        b: 'Gemini 4 Live 0.41s、Gemini Live 1 0.55s、Duplex 1 0.58s、Inkling 0.63s（厂商图表引 0.55s）/ 带后端 0.79s、Phonic 1.1 0.80s、Grok Voice 3 0.81s、Muse 0.88s、GPT-Live-1 Astra 1.34s。注意 Inkling 的 0.55s 与 AA 公开榜 0.63s 有快照/聚合差异。'
      },
      cost: {
        title: '实测成本/h', higher: false, key: 'cost', min: 0, max: 9,
        fmt: (v) => v === null ? '—' : '$' + v.toFixed(2),
        rows: DATA.slice().sort((a, b) => (a.cost === null ? 999 : a.cost) - (b.cost === null ? 999 : b.cost)),
        t: '实测成本：Muse $1.41/h 最低（可见项），Duplex 1 $8.12/h 最高',
        b: 'Muse Realtime Voice $1.41/h（$1.20 语音层 + $0.21 Ember tokens）、Gemini Live 1 $3.59、Gemini 4 Live $4.15、Phonic 1.1 $4.20、Grok Voice 3 $4.80、GPT-Live-1 Astra $5.83、Gemini Live Duplex 1 $8.12；Inkling 未公布成本。Muse 的成本优势建立在语音层 + 委派后端的分层上。'
      }
    };
    let mode = 'idx';
    function render() {
      const m = MODES[mode];
      els.bars.innerHTML = m.rows.map((r, i) => {
        const val = r[m.key];
        let pct = 0, disp = '—';
        if (val !== null && val !== undefined) {
          const span = m.max - m.min;
          let p = m.higher ? (val - m.min) / span * 100 : (m.max - val) / span * 100;
          pct = Math.max(4, Math.min(100, p));
          disp = m.fmt(val);
        }
        const cls = i === 0 ? 'hi' : (r.name.indexOf('Inkling') >= 0 ? 'warn' : '');
        return '<div class="s2s-row ' + cls + '"><span class="sl" title="' + r.name + '">' + r.name + '</span>' +
          '<div class="st"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
          '<span class="sv">' + disp + '</span></div>';
      }).join('');
      els.readout.innerHTML = '<div class="t">' + m.t + '</div><div class="b">' + m.b + '</div>';
      [['idx', els.idx], ['task', els.task], ['ttfa', els.ttfa], ['cost', els.cost]].forEach(([k, b]) => {
        if (b) b.classList.toggle('active', k === mode);
      });
    }
    if (els.idx) els.idx.addEventListener('click', () => { mode = 'idx'; render(); });
    if (els.task) els.task.addEventListener('click', () => { mode = 'task'; render(); });
    if (els.ttfa) els.ttfa.addEventListener('click', () => { mode = 'ttfa'; render(); });
    if (els.cost) els.cost.addEventListener('click', () => { mode = 'cost'; render(); });
    render();
  })();

  /* ---------- 9. Quokka benchmark lab ---------- */
  (function quokkaBench() {
    const host = $('#quokkaBench');
    if (!host) return;
    const DATA = {
      avg: {
        title: '24 项基准均分（Maincode 自测）',
        min: 75, max: 90,
        rows: [['Matilda Quokka 1', 88.1, true], ['Qwen3.8-27B', 87.1], ['Qwen3.5-397B-A17B', 86.1], ['Qwen3.6-27B', 86.0], ['Qwen3.5-122B-A10B', 85.2], ['GLM-4.7', 84.2], ['Qwen4-35B-A3B', 84.1], ['Qwen3-235B', 83.3]],
        readout: '<b>24 项均分：</b>Quokka 88.1，领先 Qwen3.8-27B 1.0 分（95% bootstrap 区间 0.5–1.5）、Qwen3.6-27B 2.2 分（1.6–2.8）。同一 harness：T=1.0、top_p 0.95、top_k 20、thinking on、≤64K 输出、严格 boxed answer。全部自测，无独立复现；单项差距未做显著性检验。'
      },
      math: {
        title: '数学（5 项平均）',
        min: 80, max: 95,
        rows: [['Matilda Quokka 1', 93.8, true], ['GLM-4.7', 91.4], ['Qwen3.8-27B', 91.2], ['Qwen3.6-27B', 91.1], ['Qwen3.5-122B-A10B', 90.2], ['MiMo-V2-Flash', 90.0], ['Qwen4-35B-A3B', 89.9]],
        readout: '<b>数学：</b>Quokka 93.8，AIME 2025 96.7、HMMT 2025 98.3；但 MATH-500 96.0 低于 Qwen3.8（97.4）与 Qwen3.6（97.6），并非全面领先。Qwen3.5-397B-A17B 常漏写 boxed 答案导致 AIME/HMMT 低分，严格评分对其不利。'
      },
      code: {
        title: '代码与工具（5 项平均）',
        min: 78, max: 92,
        rows: [['Matilda Quokka 1', 90.7, true], ['Qwen3.5-397B-A17B', 89.8], ['GLM-4.7', 89.6], ['Qwen3.8-27B', 89.3], ['Qwen3.6-27B', 88.8], ['MiMo-V2-Flash', 85.6], ['Qwen3.5-122B-A10B', 85.5], ['GLM-4.6', 85.2], ['Qwen4-35B-A3B', 82.2]],
        readout: '<b>代码与工具：</b>Quokka 90.7，BFCL 85.8、CRUXEval 98.8、LiveCodeBench 93.3 领先；但 HumanEval+ 92.7 低于 Qwen3.8/Qwen3.6 的 95.7，MBPP+ 82.8 也低于 Qwen3.8 的 83.6。'
      },
      reason: {
        title: '推理（2 项平均：BBEH + ZebraLogic）',
        min: 65, max: 90,
        rows: [['Matilda Quokka 1', 86.7, true], ['Qwen3.8-27B', 85.6], ['Qwen3.5-397B-A17B', 83.6], ['Qwen3.5-122B-A10B', 81.1], ['Qwen3.6-27B', 80.7], ['GLM-4.6', 78.0], ['Qwen4-35B-A3B', 77.8], ['Qwen3-235B', 77.7], ['GLM-4.7', 69.3]],
        readout: '<b>推理：</b>Quokka 86.7（BBEH 74.3、ZebraLogic 99.0），领先 Qwen3.8-27B 1.1 分。RL 单独贡献约 +5.1 分，说明后训练对推理分数影响很大，不能全归功于 retrofit 拼接。'
      },
      swe: {
        title: 'SWE-bench Verified（% resolved）',
        min: 55, max: 80,
        rows: [['Matilda Quokka 1', 73.8, true], ['Qwen4-35B-A3B', 72.6], ['Qwen3.6-27B', 66.2], ['Qwen3.5-397B-A17B', 65.0]],
        readout: '<b>SWE-bench Verified：</b>Quokka 73.8% vs Qwen4-35B-A3B 72.6%（+1.2，未做显著性检验）。但评测条件不对等：Quokka 的 prompt 多一句“通过改代码解决”，其他模型只有裸问题描述；AIChatDaily 等媒体把 Terminal-Bench 的 71.2 误写成了 SWE-bench Verified。'
      },
      tb: {
        title: 'Terminal-Bench 2.1（89 tasks，3 attempts）',
        min: 45, max: 80,
        rows: [['Matilda Quokka 1', 71.2, true], ['Qwen4-35B-A3B', 70.0], ['Qwen3.8-27B', 68.2], ['Qwen3.6-27B', 59.2], ['Qwen3.5-397B-A17B', 52.1]],
        readout: '<b>Terminal-Bench 2.1：</b>Quokka 71.2% vs Qwen4 70.0%（差 1.2 分 ≈ 1 题）。3 次尝试、每次 300K 输出预算；Quokka 的尝试没有对手首次运行的 10 分钟单次调用上限——条件差异足以解释小差距。'
      },
      pro: {
        title: 'SWE-bench Pro（731 tasks）',
        min: 35, max: 80,
        rows: [['Qwen4-35B-A3B', 75.2], ['Matilda Quokka 1', 62.9, true], ['Qwen3.6-27B', 47.1], ['Qwen3.5-397B-A17B', 44.7]],
        readout: '<b>SWE-bench Pro：</b>Quokka 62.9% 落后 Qwen4-35B-A3B 的 75.2% 达 12.3 分。这是 Quokka 最明显的短板，也说明“均分最高”不等于“agentic coding 最强”；官方模型卡同样承认该结果。'
      }
    };
    const els = { bars: $('#qbBars'), readout: $('#qbReadout') };
    const btns = { avg: $('#qbAvg'), math: $('#qbMath'), code: $('#qbCode'), reason: $('#qbReason'), swe: $('#qbSwe'), tb: $('#qbTb'), pro: $('#qbPro') };
    let mode = 'avg';
    function render() {
      const d = DATA[mode];
      const span = d.max - d.min;
      els.bars.innerHTML = d.rows.map(([name, val, self]) => {
        const pct = Math.max(4, Math.min(100, (val - d.min) / span * 100));
        return '<div class="qb-row ' + (self ? 'self' : 'rival') + '"><span class="ql">' + name + '</span>' +
          '<div class="qt"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
          '<span class="qv">' + val.toFixed(1) + '</span></div>';
      }).join('');
      els.readout.innerHTML = d.readout;
      Object.keys(btns).forEach((k) => { if (btns[k]) btns[k].classList.toggle('active', k === mode); });
    }
    Object.keys(btns).forEach((k) => {
      if (btns[k]) btns[k].addEventListener('click', () => { mode = k; render(); });
    });
    render();
  })();
})();
