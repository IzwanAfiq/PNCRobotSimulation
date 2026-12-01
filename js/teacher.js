// Teacher dashboard: reads progress rows from the Google Apps Script and shows
// one row per student, one column per level.
(function () {
  const $ = (s) => document.querySelector(s);
  const LS = {
    get(k) { try { return localStorage.getItem('pnc.teacher.' + k) || ''; } catch (e) { return ''; } },
    set(k, v) { try { localStorage.setItem('pnc.teacher.' + k, v); } catch (e) { /* ignore */ } },
  };
  const levels = LEVELS.map((l, i) => ({ id: l.id, num: i + 1, title: I18N.pick(l.title), sandbox: !!l.sandbox }));

  let rows = [], students = [], timer = null, sortBy = 'name', sortDir = 1;

  $('#url').value = LS.get('url') || (window.PNC_CONFIG && PNC_CONFIG.sheetUrl) || '';
  $('#key').value = LS.get('key');

  $('#connect').addEventListener('submit', (e) => {
    e.preventDefault();
    LS.set('url', $('#url').value.trim());
    LS.set('key', $('#key').value);
    load(true);
  });
  $('#refresh').addEventListener('click', () => load(false));
  $('#f-class').addEventListener('change', render);
  $('#f-name').addEventListener('input', render);
  $('#f-auto').addEventListener('change', schedule);
  $('#csv').addEventListener('click', downloadCsv);
  $('#share').addEventListener('click', (e) => {
    e.preventDefault();
    const base = location.href.replace(/teacher\.html.*$/, '');
    const link = base + '?sheet=' + encodeURIComponent($('#url').value.trim());
    const done = () => { $('#share').textContent = 'Link copied'; setTimeout(() => { $('#share').textContent = 'Copy student link'; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, () => prompt('Student link:', link));
    else prompt('Student link:', link);
  });

  async function load(showErrors) {
    const url = $('#url').value.trim(), key = $('#key').value;
    if (!url || !key) return;
    const msg = $('#conn-msg');
    msg.className = 'conn-msg';
    msg.textContent = 'Loading…';
    try {
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(key));
      const data = await res.json();
      if (!data.ok) throw new Error(data.error === 'wrong key' ? 'The teacher key is wrong.' : (data.error || 'Unknown error'));
      rows = data.rows || [];
      msg.textContent = 'Connected.';
      $('#board').hidden = false;
      aggregate();
      fillClasses();
      render();
      $('#updated').textContent = 'Updated ' + new Date().toLocaleTimeString();
    } catch (err) {
      msg.className = 'conn-msg bad';
      msg.textContent = 'Could not load progress: ' + (err.message || err) +
        (err instanceof TypeError ? ' Check the URL, and that the script is deployed with access “Anyone”.' : '');
      if (!showErrors) $('#updated').textContent = 'Refresh failed at ' + new Date().toLocaleTimeString();
    }
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if ($('#f-auto').checked && !$('#board').hidden) timer = setTimeout(() => load(false), 30000);
  }

  function aggregate() {
    const map = new Map();
    for (const r of rows) {
      const name = String(r.name || '').trim();
      if (!name) continue;
      const cls = String(r.class || '').trim();
      const k = name.toLowerCase() + '|' + cls.toLowerCase();
      let s = map.get(k);
      if (!s) { s = { name, cls, levels: {}, runs: 0, last: '' }; map.set(k, s); }
      s.runs++;
      if (String(r.time) > s.last) s.last = String(r.time);
      const lv = s.levels[r.level] || (s.levels[r.level] = { tries: 0, stars: 0, won: false, bestBlocks: 0, lastMsg: '', runs: 0 });
      lv.tries++;
      if (r.result === 'win') {
        lv.won = true;
        lv.stars = Math.max(lv.stars, Number(r.stars) || 0);
        lv.bestBlocks = lv.bestBlocks ? Math.min(lv.bestBlocks, Number(r.blocks)) : Number(r.blocks);
      } else if (r.result === 'run') {
        lv.runs++;
      } else if (r.message) {
        lv.lastMsg = String(r.message);
      }
    }
    students = [...map.values()];
    for (const s of students) {
      s.done = levels.filter((l) => !l.sandbox && s.levels[l.id] && s.levels[l.id].won).length;
      s.stars = levels.reduce((n, l) => n + ((s.levels[l.id] && s.levels[l.id].stars) || 0), 0);
    }
  }

  function fillClasses() {
    const sel = $('#f-class'), cur = sel.value;
    const classes = [...new Set(students.map((s) => s.cls).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">All classes</option>' + classes.map((c) => `<option>${esc(c)}</option>`).join('');
    sel.value = classes.includes(cur) ? cur : '';
  }

  function visible() {
    const cls = $('#f-class').value, q = $('#f-name').value.trim().toLowerCase();
    const list = students.filter((s) => (!cls || s.cls === cls) && (!q || s.name.toLowerCase().includes(q)));
    const val = (s) => (sortBy === 'name' ? s.name.toLowerCase() : s[sortBy]);
    return list.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sortDir);
  }

  function render() {
    const list = visible();
    const now = Date.now();
    $('#t-students').textContent = list.length;
    $('#t-active').textContent = list.filter((s) => now - Date.parse(s.last) < 10 * 60000).length;
    $('#t-avg').textContent = list.length ? (list.reduce((n, s) => n + s.done, 0) / list.length).toFixed(1) : '0';
    $('#t-runs').textContent = list.reduce((n, s) => n + s.runs, 0);

    const arrow = (k) => (sortBy === k ? (sortDir > 0 ? ' ▲' : ' ▼') : '');
    $('#grid thead').innerHTML = '<tr>' +
      `<th class="name" data-sort="name">Student${arrow('name')}</th>` +
      `<th data-sort="cls">Class${arrow('cls')}</th>` +
      `<th data-sort="done">Done${arrow('done')}</th>` +
      `<th data-sort="stars">Stars${arrow('stars')}</th>` +
      levels.map((l) => `<th class="lv" title="${esc(l.title)}">${l.sandbox ? '★' : l.num}</th>`).join('') +
      `<th data-sort="last">Last active${arrow('last')}</th></tr>`;
    $('#grid thead').querySelectorAll('[data-sort]').forEach((th) => th.addEventListener('click', () => {
      const k = th.dataset.sort;
      if (sortBy === k) sortDir = -sortDir; else { sortBy = k; sortDir = k === 'name' || k === 'cls' ? 1 : -1; }
      render();
    }));

    $('#grid tbody').innerHTML = list.length ? list.map((s) => {
      const active = now - Date.parse(s.last) < 10 * 60000;
      const cells = levels.map((l) => {
        const v = s.levels[l.id];
        if (!v) return '<td></td>';
        if (l.sandbox) return `<td><span class="cell run" title="${v.tries} program(s) run">${v.tries}</span></td>`;
        if (v.won) {
          const tip = `${l.title}: solved, ${v.stars}★, best ${v.bestBlocks} blocks, ${v.tries} attempt(s)`;
          return `<td><span class="cell win" title="${esc(tip)}">${'★'.repeat(v.stars)}${'☆'.repeat(3 - v.stars)}</span></td>`;
        }
        const tip = `${l.title}: not solved yet, ${v.tries} attempt(s)` + (v.lastMsg ? `. Last problem: ${v.lastMsg}` : '');
        return `<td><span class="cell fail" title="${esc(tip)}">✗ ${v.tries}</span></td>`;
      }).join('');
      return `<tr><td class="name">${active ? '<i class="dot" title="Active in the last 10 minutes"></i>' : ''}${esc(s.name)}</td>` +
        `<td class="muted">${esc(s.cls)}</td><td>${s.done}/${levels.length - 1}</td><td>${s.stars}</td>${cells}` +
        `<td class="muted">${s.last ? ago(s.last) : ''}</td></tr>`;
    }).join('') : `<tr><td class="muted" colspan="${levels.length + 5}">No progress yet. Results appear here when students run a program.</td></tr>`;
  }

  function ago(iso) {
    const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    const d = new Date(iso);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function downloadCsv() {
    const head = ['Student', 'Class', 'Levels done', 'Stars', ...levels.map((l) => (l.sandbox ? 'Free play runs' : 'L' + l.num + ' ' + l.title)), 'Last active'];
    const lines = [head];
    for (const s of visible()) {
      lines.push([s.name, s.cls, s.done, s.stars, ...levels.map((l) => {
        const v = s.levels[l.id];
        if (!v) return '';
        if (l.sandbox) return v.tries;
        return v.won ? v.stars + ' stars' : 'tried ' + v.tries;
      }), s.last]);
    }
    const csv = lines.map((r) => r.map((c) => '"' + String(c).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = 'class-progress-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  if ($('#url').value && $('#key').value) load(false);
})();
