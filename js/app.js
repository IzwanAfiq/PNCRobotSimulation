// App: level menu, Blockly workspace, program runner, progress.
(function () {
  const t = I18N.t, pick = I18N.pick;
  const JS = javascript.javascriptGenerator;
  const PY = python.pythonGenerator;
  const $ = (sel) => document.querySelector(sel);
  const MAX_STEPS = 2000;

  // ---------- storage (wrapped: may be unavailable) ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pnc.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pnc.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    clearAll() { try { Object.keys(localStorage).filter((k) => k.startsWith('pnc.') && k !== 'pnc.lang').forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ } },
  };
  let progress = store.get('progress', {}); // id -> stars
  let teacher = store.get('teacher', false);

  // ---------- static text ----------
  function applyText() {
    document.documentElement.lang = I18N.lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.title = t('appName');
  }

  // ---------- menu ----------
  function isUnlocked(i) {
    if (teacher || i === 0) return true;
    const lv = LEVELS[i];
    if (lv.sandbox) return true;
    return progress[LEVELS[i - 1].id] > 0;
  }

  function renderMenu() {
    const grid = $('#level-grid');
    grid.innerHTML = '';
    LEVELS.forEach((lv, i) => {
      const btn = document.createElement('button');
      btn.className = 'level-card';
      const unlocked = isUnlocked(i);
      const stars = progress[lv.id] || 0;
      if (!unlocked) { btn.classList.add('locked'); btn.title = t('locked'); }
      if (stars) btn.classList.add('done');
      btn.innerHTML =
        `<span class="num">${lv.sandbox ? '★' : i + 1}</span>` +
        `<span class="name"></span>` +
        `<span class="stars" aria-label="${stars} / 3">${lv.sandbox ? '' : starHtml(stars)}</span>`;
      btn.querySelector('.name').textContent = pick(lv.title);
      btn.disabled = !unlocked;
      btn.addEventListener('click', () => openLevel(i));
      grid.appendChild(btn);
    });
    $('#teacher').checked = teacher;
  }

  function starHtml(n) {
    return [0, 1, 2].map((i) => `<span class="star${i < n ? ' on' : ''}">★</span>`).join('');
  }

  function showScreen(name) {
    $('#menu').hidden = name !== 'menu';
    $('#play').hidden = name !== 'play';
    if (name === 'play') {
      requestAnimationFrame(() => { Blockly.svgResize(ws); world.resize(); });
    }
  }

  // ---------- level / workspace ----------
  let ws = null, world = null, levelIndex = 0, level = null;
  let running = false, stepMode = false, stepResolve = null, stopRequested = false;

  function openLevel(i) {
    stop();
    levelIndex = i;
    level = LEVELS[i];
    location.hash = level.id;
    $('#lv-num').textContent = level.sandbox ? '★' : t('level') + ' ' + (i + 1);
    $('#lv-title').textContent = pick(level.title);
    $('#lv-concept').textContent = pick(level.concept);
    $('#lv-goal').textContent = pick(level.goal);
    $('#lv-hint').textContent = pick(level.hint);
    $('#lv-hint').hidden = true;
    $('#btn-hint').textContent = t('hint');
    $('#prev-level').disabled = i === 0;
    $('#next-level').disabled = i === LEVELS.length - 1 || !isUnlocked(i + 1);

    if (ws) ws.dispose();
    ws = Blockly.inject('blockly', {
      toolbox: RobotBlocks.toolbox(level.toolbox),
      media: 'vendor/blockly/media/',
      maxBlocks: level.maxBlocks || Infinity,
      trashcan: true,
      zoom: { controls: true, wheel: true, startScale: 1.0, maxScale: 2, minScale: 0.5 },
      move: { scrollbars: true, drag: true, wheel: false },
      grid: { spacing: 24, length: 2, colour: 'rgba(127,127,127,0.25)', snap: true },
      renderer: 'zelos',
      theme: blocklyTheme(),
      sounds: true,
    });
    const saved = store.get('ws.' + level.id, null);
    if (saved) {
      try { Blockly.serialization.workspaces.load(saved, ws); } catch (e) { ws.clear(); }
    }
    ws.addChangeListener((e) => {
      if (e.isUiEvent) return;
      updateCount();
      updateCode();
      if (!running) store.set('ws.' + level.id, Blockly.serialization.workspaces.save(ws));
    });

    world = new Sim.World(level, $('#stage'));
    world.speed = Number($('#speed').value);
    renderLegend();
    updateCount();
    updateCode();
    setStatus(t('ready'));
    showScreen('play');
  }

  function blocklyTheme() {
    const dark = document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    return Blockly.Theme.defineTheme(dark ? 'pnc-dark' : 'pnc-light', {
      base: Blockly.Themes.Classic,
      componentStyles: dark ? {
        workspaceBackgroundColour: '#1b1f27',
        toolboxBackgroundColour: '#232833',
        toolboxForegroundColour: '#e6e8ee',
        flyoutBackgroundColour: '#2a303c',
        flyoutForegroundColour: '#e6e8ee',
        flyoutOpacity: 0.95,
        scrollbarColour: '#555c6b',
        insertionMarkerColour: '#fff',
      } : {
        workspaceBackgroundColour: '#f7f8fb',
        toolboxBackgroundColour: '#eef1f6',
        flyoutBackgroundColour: '#e6eaf2',
        flyoutOpacity: 0.95,
      },
      fontStyle: { family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', weight: '500', size: 12 },
    });
  }

  function renderLegend() {
    const items = [['lgRobot', 'robot']];
    if (world.hasGoal()) items.push(['lgFlag', 'flag']);
    if (world.totalGems) items.push(['lgGem', 'gem']);
    if (world.boxes.size) items.push(['lgBox', 'box']);
    if (world.pads.size) items.push(['lgPad', 'pad']);
    $('#legend').innerHTML = items.map(([k, c]) => `<span><i class="sw ${c}"></i>${t(k)}</span>`).join('');
  }

  function blockCount() {
    return ws.getAllBlocks(false).filter((b) => !b.isShadow()).length;
  }

  function updateCount() {
    const n = blockCount();
    const lim = level.maxBlocks ? ` / ${level.maxBlocks} ${t('blockLimit')}` : '';
    $('#count').textContent = `${t('blocksUsed')}: ${n}${lim}`;
  }

  function generate(runMode) {
    JS.RUN_MODE = runMode;
    JS.STATEMENT_PREFIX = runMode ? 'await robot.highlight(%1);\n' : null;
    JS.INFINITE_LOOP_TRAP = runMode ? 'robot.tick();\n' : null;
    let code;
    try {
      code = JS.workspaceToCode(ws);
    } finally {
      JS.RUN_MODE = false;
      JS.STATEMENT_PREFIX = null;
      JS.INFINITE_LOOP_TRAP = null;
    }
    // Functions that contain robot actions need to be async when running.
    if (runMode) code = code.replace(/^function /gm, 'async function ');
    return code;
  }

  function updateCode() {
    const tab = document.querySelector('.tab.active').dataset.tab;
    if (tab === 'js') $('#code').textContent = generate(false) || '// …';
    if (tab === 'py') $('#code').textContent = PY.workspaceToCode(ws) || '# …';
  }

  // ---------- runner ----------
  class Stop extends Error {}

  function makeApi() {
    let loopTicks = 0;
    const act = async (fn) => {
      if (stopRequested) throw new Stop();
      if (++world.steps > MAX_STEPS) throw new Sim.RobotError('errSteps');
      await fn();
    };
    return {
      highlight: async (id) => {
        if (stopRequested) throw new Stop();
        ws.highlightBlock(id);
        if (stepMode) {
          setStatus(t('stepping'));
          await new Promise((r) => { stepResolve = r; });
          stepResolve = null;
          if (stopRequested) throw new Stop();
        } else {
          // Let the page breathe so long sensor-only loops stay responsive.
          if (++loopTicks % 50 === 0) await new Promise((r) => setTimeout(r, 0));
        }
      },
      tick: () => {
        if (++loopTicks > 20000) throw new Sim.RobotError('errLoop');
      },
      moveForward: () => act(() => world.move()),
      turnLeft: () => act(() => world.turn(-1)),
      turnRight: () => act(() => world.turn(1)),
      pickUp: () => act(() => world.pick()),
      drop: () => act(() => world.drop()),
      pathAhead: () => world.relFree(0),
      pathLeft: () => world.relFree(-1),
      pathRight: () => world.relFree(1),
      atGoal: () => world.atGoal(),
      itemHere: () => world.itemHere(),
      isCarrying: () => world.carrying,
      onPad: () => world.onPad(),
    };
  }

  async function run(asStep) {
    if (running) {
      if (stepMode && stepResolve) stepResolve();
      if (asStep && !stepMode) { stepMode = true; }
      else if (!asStep && stepMode) { stepMode = false; if (stepResolve) stepResolve(); setStatus(t('running')); }
      return;
    }
    if (blockCount() === 0) { setStatus(t('errEmpty'), 'bad'); return; }

    world.reset();
    running = true;
    stepMode = asStep;
    stopRequested = false;
    setRunningUi(true);
    setStatus(asStep ? t('stepping') : t('running'));
    ws.highlightBlock(null);

    const code = generate(true);
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    let error = null;
    try {
      const fn = new AsyncFunction('robot', '"use strict";\n' + code);
      await fn(makeApi());
    } catch (e) {
      error = e;
    }
    ws.highlightBlock(null);
    running = false;
    stepMode = false;
    setRunningUi(false);

    if (error instanceof Stop) { setStatus(t('stopped')); return; }
    if (error instanceof Sim.RobotError) {
      const msg = t(error.key, { n: MAX_STEPS });
      report('fail', 0, error.key);
      setStatus(msg, 'bad');
      showResult(false, msg);
      return;
    }
    if (error) {
      console.error(error, code);
      const msg = t('errCode', { msg: error.message });
      report('fail', 0, 'error: ' + error.message);
      setStatus(msg, 'bad');
      showResult(false, msg);
      return;
    }
    evaluate();
  }

  function evaluate() {
    if (level.sandbox) { report('run', 0, ''); setStatus(t('sandboxDone'), 'good'); return; }
    const problems = [];
    if (world.hasGoal() && !world.atGoal()) problems.push(t('needGoal'));
    if (world.gems.size) problems.push(t('needGems', { n: world.gems.size }));
    const left = world.boxesLeft();
    if (left) problems.push(t('needBoxes', { n: left }));
    if (problems.length) {
      report('fail', 0, problems.join(' '));
      setStatus(problems[0], 'bad');
      showResult(false, problems.join(' '));
      return;
    }
    const n = blockCount();
    const stars = n <= level.best ? 3 : n <= level.best + 2 ? 2 : 1;
    if (stars > (progress[level.id] || 0)) {
      progress[level.id] = stars;
      store.set('progress', progress);
    }
    report('win', stars, '');
    $('#next-level').disabled = levelIndex === LEVELS.length - 1;
    setStatus(t('winTitle'), 'good');
    showResult(true, t('winBody', { n }) + ' ' + (stars === 3 ? t('winPerfect') : t('winBest', { n: level.best })), stars);
  }

  function report(result, stars, message) {
    Tracker.record({
      level: level.id, levelNum: levelIndex + 1, result, stars,
      blocks: blockCount(), message: String(message).slice(0, 200),
    });
  }

  // ---------- student name ----------
  function renderWho() {
    const s = Tracker.student(), st = Tracker.state();
    $('#who').hidden = !st.enabled;
    $('#who-name').textContent = s.name || t('changeName');
    $('#who').title = t('changeName') + ' · ' + (st.pending ? t('syncPending', { n: st.pending }) : t('syncOk'));
    $('#sync').className = 'sync' + (st.pending ? ' pending' : '');
  }

  function askName() {
    const s = Tracker.student();
    $('#in-name').value = s.name;
    $('#in-class').value = s.cls;
    const d = $('#signin');
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }

  function stop() {
    if (!running) return;
    stopRequested = true;
    if (stepResolve) stepResolve();
  }

  function resetWorld() {
    stop();
    if (world) { world.reset(); setStatus(t('ready')); }
    if (ws) ws.highlightBlock(null);
  }

  function setRunningUi(on) {
    $('#btn-stop').disabled = !on;
    document.body.classList.toggle('is-running', on);
  }

  function setStatus(msg, kind) {
    const el = $('#status');
    el.textContent = msg;
    el.className = 'status' + (kind ? ' ' + kind : '');
  }

  // ---------- result dialog ----------
  function showResult(win, body, stars) {
    const dlg = $('#result');
    $('#res-title').textContent = win ? t('winTitle') : t('failTitle');
    $('#res-stars').innerHTML = win ? starHtml(stars) : '';
    $('#res-body').textContent = body;
    $('#res-next').hidden = !win || levelIndex === LEVELS.length - 1;
    dlg.classList.toggle('win', win);
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    (win && !$('#res-next').hidden ? $('#res-next') : $('#res-again')).focus();
  }
  function closeResult() { const d = $('#result'); if (d.open) d.close(); }

  // ---------- wiring ----------
  function init() {
    applyText();
    $('#lang').addEventListener('click', () => I18N.setLang(I18N.lang === 'en' ? 'ms' : 'en'));
    $('#teacher').addEventListener('change', (e) => { teacher = e.target.checked; store.set('teacher', teacher); renderMenu(); });
    $('#reset-progress').addEventListener('click', () => {
      if (confirm(t('confirmReset'))) { store.clearAll(); progress = {}; teacher = false; renderMenu(); }
    });
    $('#home').addEventListener('click', () => { stop(); renderMenu(); showScreen('menu'); history.replaceState(null, '', location.pathname); });
    $('#prev-level').addEventListener('click', () => openLevel(levelIndex - 1));
    $('#next-level').addEventListener('click', () => openLevel(levelIndex + 1));
    $('#btn-run').addEventListener('click', () => run(false));
    $('#btn-step').addEventListener('click', () => run(true));
    $('#btn-stop').addEventListener('click', stop);
    $('#btn-reset').addEventListener('click', resetWorld);
    $('#btn-clear').addEventListener('click', () => { if (blockCount() && confirm(t('confirmClear'))) { resetWorld(); ws.clear(); } });
    $('#btn-hint').addEventListener('click', () => {
      const h = $('#lv-hint');
      h.hidden = !h.hidden;
      $('#btn-hint').textContent = h.hidden ? t('hint') : t('hideHint');
    });
    $('#speed').addEventListener('input', (e) => { if (world) world.speed = Number(e.target.value); });
    document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === tab));
      const isBlocks = tab.dataset.tab === 'blocks';
      $('#code-view').hidden = isBlocks;
      updateCode();
    }));
    $('#res-next').addEventListener('click', () => { closeResult(); openLevel(levelIndex + 1); });
    $('#res-again').addEventListener('click', () => { closeResult(); resetWorld(); });
    $('#res-menu').addEventListener('click', () => { closeResult(); $('#home').click(); });

    window.addEventListener('resize', () => { if (!$('#play').hidden) { Blockly.svgResize(ws); world.resize(); } });
    new ResizeObserver(() => { if (world && !$('#play').hidden) world.resize(); }).observe($('#stage-wrap'));

    $('#who').addEventListener('click', askName);
    $('#signin-form').addEventListener('submit', () => {
      Tracker.setStudent($('#in-name').value, $('#in-class').value);
    });
    // A name is needed when progress sharing is on.
    $('#signin').addEventListener('cancel', (e) => { if (!Tracker.student().name) e.preventDefault(); });
    Tracker.onChange(renderWho);
    renderWho();
    if (Tracker.enabled() && !Tracker.student().name) askName();

    renderMenu();
    const fromHash = LEVELS.findIndex((l) => l.id === location.hash.slice(1));
    if (fromHash >= 0 && isUnlocked(fromHash)) openLevel(fromHash); else showScreen('menu');
  }

  window.PNCApp = { init };
})();
