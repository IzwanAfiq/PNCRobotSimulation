// Student identity and progress reporting to the teacher's Google Sheet.
(function () {
  const LS = {
    get(k) { try { return localStorage.getItem('pnc.' + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('pnc.' + k, v); } catch (e) { /* ignore */ } },
  };

  // A ?sheet=… link from the teacher overrides config.js and is remembered.
  const params = new URLSearchParams(location.search);
  if (params.get('sheet')) LS.set('sheetUrl', params.get('sheet'));
  if (params.get('class')) LS.set('studentClass', params.get('class').slice(0, 40));

  function sheetUrl() {
    const u = LS.get('sheetUrl') || (window.PNC_CONFIG && PNC_CONFIG.sheetUrl) || '';
    return /^https:\/\/script\.google(usercontent)?\.com\//.test(u) ? u : '';
  }

  let device = LS.get('device');
  if (!device) {
    device = Math.random().toString(36).slice(2, 10);
    LS.set('device', device);
  }

  function loadQueue() { try { return JSON.parse(LS.get('queue') || '[]'); } catch (e) { return []; } }
  function saveQueue(q) { LS.set('queue', JSON.stringify(q.slice(-500))); }

  let flushing = false;
  const listeners = [];

  async function flush() {
    const url = sheetUrl();
    if (!url || flushing) return;
    const q = loadQueue();
    if (!q.length) { notify(); return; }
    flushing = true;
    const batch = q.slice(0, 100);
    try {
      // text/plain keeps this a "simple" request, so no CORS preflight.
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ events: batch }),
      });
      const data = await res.json();
      if (data && data.ok) saveQueue(loadQueue().slice(batch.length));
    } catch (e) {
      // Offline or blocked: keep the queue and try again later.
    }
    flushing = false;
    notify();
    if (loadQueue().length && loadQueue().length < q.length) flush();
  }

  function notify() { listeners.forEach((fn) => fn(Tracker.state())); }

  const Tracker = {
    enabled() { return !!sheetUrl(); },
    student() { return { name: LS.get('studentName') || '', cls: LS.get('studentClass') || '' }; },
    setStudent(name, cls) {
      LS.set('studentName', name.trim().slice(0, 60));
      LS.set('studentClass', cls.trim().slice(0, 40));
      notify();
    },
    record(ev) {
      const s = this.student();
      if (!this.enabled() || !s.name) return;
      const q = loadQueue();
      q.push(Object.assign({ time: new Date().toISOString(), name: s.name, cls: s.cls, device }, ev));
      saveQueue(q);
      flush();
    },
    state() { return { enabled: this.enabled(), pending: loadQueue().length }; },
    onChange(fn) { listeners.push(fn); },
  };

  setInterval(flush, 30000);
  window.addEventListener('online', flush);
  setTimeout(flush, 1500);
  window.Tracker = Tracker;
})();
