/* Tenor Sax Studio: top bar, section switching and the practice log. Each section is its own page in a frame, so neither loses its state. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
  const TABKEY = 'saxStudio.tab', HKEY = 'transcribe-studio:hints', LOGKEY = 'saxStudio.log';
  const frames = { practice: $('framePractice'), transcribe: $('frameTranscribe') };
  const panes = { practice: frames.practice, transcribe: frames.transcribe, log: $('logPane') };
  const navs = { practice: $('navPractice'), transcribe: $('navTranscribe'), log: $('navLog') };
  const post = (name, msg) => { const f = frames[name]; try { if (f && f.contentWindow) f.contentWindow.postMessage(msg, '*'); } catch (e) { /* */ } };
  let cur = null;
  const status = { practice: {}, transcribe: {} };
  // Transcribe is its own page (its own copy of the notation library, fonts and an audio engine). On a tablet with
  // "Smoother sound" on, it is only opened the first time you go there, so it does not take memory until it is used.
  const lazyOn = !!(window.__smoothAudio && window.__smoothAudio.on());
  const openFrame = (name) => { const f = frames[name]; if (f && !f.getAttribute('src') && f.dataset.src) f.src = f.dataset.src; };
  if (!lazyOn) openFrame('transcribe');

  function show(name) {
    if (!panes[name]) name = 'practice';
    if (cur && cur !== name && frames[cur]) post(cur, { type: 'sax:pause' });   // pause what was playing; a recording carries on
    cur = name; store.set(TABKEY, name);
    openFrame(name);
    for (const k in panes) { panes[k].classList.toggle('on', k === name); navs[k].classList.toggle('on', k === name); navs[k].setAttribute('aria-selected', k === name); }
    document.body.dataset.tab = name;
    if (name === 'log') renderLog();
    if (frames[name]) { try { frames[name].contentWindow.focus(); } catch (e) { /* */ } post(name, { type: 'sax:focus' }); }
    note();
  }
  for (const k in navs) navs[k].addEventListener('click', () => show(k));
  document.addEventListener('keydown', (e) => { if (e.altKey && /^[123]$/.test(e.key)) { e.preventDefault(); show(['practice', 'transcribe', 'log'][+e.key - 1]); } });

  function note() {
    const t = status.transcribe, p = status.practice;
    navs.practice.classList.toggle('busy', !!p.playing);
    navs.transcribe.classList.toggle('busy', !!t.playing && !t.recording);
    navs.transcribe.classList.toggle('rec', !!t.recording);
    $('navNote').textContent = t.recording && cur !== 'transcribe' ? '● Still recording in Transcribe' : '';
  }

  // ---- help, hints ----
  $('navHelp').addEventListener('click', () => { if (cur === 'log') $('logHelp').showModal(); else post(cur, { type: 'sax:help' }); });
  $('lhClose').addEventListener('click', () => $('logHelp').close());
  $('logHelp').addEventListener('click', (e) => { if (e.target === $('logHelp')) $('logHelp').close(); });
  const hintsOn = () => store.get(HKEY) === '1';
  $('navHints').checked = hintsOn();
  $('navHints').addEventListener('change', () => { const on = $('navHints').checked; store.set(HKEY, on ? '1' : '0'); post('practice', { type: 'sax:hints', on }); post('transcribe', { type: 'sax:hints', on }); if (!on) bubble.hidden = true; });
  const bubble = $('navBubble'); let tipEl = null;
  document.addEventListener('mouseover', (e) => {
    if (!$('navHints').checked) return;
    const el = e.target.closest('[title],[data-tip]'); if (el === tipEl) return;
    if (tipEl && tipEl.dataset.tip && !tipEl.title) { tipEl.title = tipEl.dataset.tip; }
    tipEl = el; if (!el) { bubble.hidden = true; return; }
    if (el.title) { el.dataset.tip = el.title; el.removeAttribute('title'); }
    bubble.textContent = el.dataset.tip; bubble.hidden = false;
    const r = el.getBoundingClientRect(), bw = Math.min(320, bubble.offsetWidth);
    bubble.style.left = Math.max(6, Math.min(innerWidth - bw - 6, r.left)) + 'px';
    bubble.style.top = (r.bottom + 8 + bubble.offsetHeight > innerHeight ? r.top - bubble.offsetHeight - 8 : r.bottom + 8) + 'px';
  });

  window.addEventListener('message', (e) => {
    const d = e.data || {}; if (typeof d !== 'object' || !d.type) return;
    const from = e.source === frames.practice.contentWindow ? 'practice' : e.source === frames.transcribe.contentWindow ? 'transcribe' : null;
    if (!from) return;
    if (d.type === 'sax:status') { status[from] = d; note(); }
    else if (d.type === 'sax:hints') { $('navHints').checked = !!d.on; store.set(HKEY, d.on ? '1' : '0'); post(from === 'practice' ? 'transcribe' : 'practice', { type: 'sax:hints', on: !!d.on }); }
    else if (d.type === 'sax:log' && d.entry) addEntry(d.entry);
    else if (d.type === 'sax:ready' && from === cur) post(from, { type: 'sax:focus' });
  });

  // ---- practice log ----
  let LOG = load();
  function load() { try { const d = JSON.parse(store.get(LOGKEY) || 'null'); if (d && Array.isArray(d.entries)) return { entries: d.entries, notes: d.notes || {} }; } catch (e) { /* */ } return { entries: [], notes: {} }; }
  const save = () => store.set(LOGKEY, JSON.stringify(LOG));
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const weekStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const mins = (s) => { s = Math.round(s || 0); if (s < 60) return s + ' s'; const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
  const str = (v, n) => String(v == null ? '' : v).slice(0, n || 200);
  function clean(x) {
    if (!x || !isFinite(+x.t)) return null;
    const e = { id: str(x.id || ('e' + x.t + Math.random().toString(36).slice(2, 6)), 40), kind: x.kind === 'transcribe' ? 'transcribe' : 'practice', t: +x.t, secs: Math.max(0, Math.round(+x.secs || 0)), note: str(x.note, 300) };
    if (e.kind === 'practice') Object.assign(e, { what: str(x.what, 80), key: str(x.key, 40), pattern: str(x.pattern, 60), tempo: Math.round(+x.tempo || 0), reps: Math.max(1, Math.round(+x.reps || 1)), keys: Math.max(1, Math.round(+x.keys || 1)), list: !!x.list, done: x.done !== false });
    else Object.assign(e, { song: str(x.song, 120), loops: Array.isArray(x.loops) ? x.loops.slice(0, 30).map((y) => str(y, 40)) : [], takes: Math.max(0, Math.round(+x.takes || 0)) });
    return e;
  }
  function addEntry(raw) {
    const e = clean(raw); if (!e) return;
    if (e.kind === 'transcribe') { const i = LOG.entries.findIndex((x) => x.id === e.id); if (i >= 0) { e.note = LOG.entries[i].note; LOG.entries[i] = e; } else LOG.entries.push(e); }
    else {
      const last = [...LOG.entries].reverse().find((x) => x.kind === 'practice');
      const same = last && ['what', 'key', 'pattern', 'tempo', 'keys'].every((k) => last[k] === e[k]) && e.t - (last.t + last.secs * 1000) < 90000 && dayKey(last.t) === dayKey(e.t);
      if (same) { last.reps += e.reps; last.secs += e.secs; last.done = last.done || e.done; last.list = last.list || e.list; } else LOG.entries.push(e);
    }
    if (LOG.entries.length > 5000) LOG.entries.splice(0, LOG.entries.length - 5000);
    save(); if (cur === 'log') renderLog();
  }
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  function describe(e) {
    if (e.kind === 'transcribe') return { b: e.song || 'Song', s: (e.loops.length ? 'Sections: ' + e.loops.join(', ') : 'Listening') + (e.takes ? ' · ' + e.takes + (e.takes === 1 ? ' take' : ' takes') : '') };
    const dup = e.key && e.what && e.key.toLowerCase().includes(e.what.toLowerCase());
    return { b: [e.key, dup ? '' : e.what].filter(Boolean).join(' '), s: [e.pattern, e.keys > 1 ? e.keys + ' keys round the cycle' : '', e.done ? '' : 'looped'].filter(Boolean).join(' · ') };
  }
  // v38: per-note intonation trends, from the sessions the practice page saves in localStorage
  function renderIntonation() {
    const box = $('ixLogBody'); if (!box) return; box.textContent = '';
    let hist = []; try { hist = JSON.parse(localStorage.getItem('saxStudio.intonation') || '[]'); } catch (err) { hist = []; }
    if (!Array.isArray(hist)) hist = [];
    $('ixLogSum').textContent = hist.length ? '· ' + hist.length + (hist.length === 1 ? ' session' : ' sessions') : '· nothing yet';
    if (!hist.length) { box.append(el('p', 'log-small', 'Play a scale with the Tuner ticked and Intonation monitor on (Practice → Settings). Each note\u2019s average, and how it changes from session to session, will appear here.')); return; }
    const NAMES = ['C', 'C\u266F', 'D', 'E\u266D', 'E', 'F', 'F\u266F', 'G', 'A\u266D', 'A', 'B\u266D', 'B'];
    const nn = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
    const per = {};
    hist.forEach((h) => Object.keys(h.notes || {}).forEach((m) => { (per[m] = per[m] || []).push({ avg: h.notes[m][0], n: h.notes[m][1], nIn: h.notes[m][2], tol: h.tol || 10 }); }));
    const fmt = (c) => { const r = Math.round(c); return (r > 0 ? '+' : r < 0 ? '\u2212' : '\u00B1') + Math.abs(r) + ' \u00A2'; };
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const tbl = el('table', 'ix-tbl'), hd = el('tr');
    ['Note', 'Sessions', 'Last', 'Average', 'In tune', 'Trend', 'Recent'].forEach((t) => hd.append(el('th', '', t)));
    tbl.append(hd);
    Object.keys(per).map(Number).sort((a, b) => a - b).forEach((m) => {
      const a = per[m], last = a[a.length - 1], n = a.reduce((x, y) => x + y.n, 0), nIn = a.reduce((x, y) => x + y.nIn, 0);
      let trend = 'new'; if (a.length >= 4) { const k = Math.min(3, Math.floor(a.length / 2)); const early = mean(a.slice(-2 * k, -k).map((x) => Math.abs(x.avg))), late = mean(a.slice(-k).map((x) => Math.abs(x.avg))); trend = late < early - 2 ? '\u2193 closer' : late > early + 2 ? '\u2191 further out' : 'steady'; }
      const r = el('tr'); r.append(el('td', '', nn(m)), el('td', '', String(a.length)), el('td', '', fmt(last.avg)), el('td', '', fmt(mean(a.map((x) => x.avg)))), el('td', '', (n ? Math.round(100 * nIn / n) : 0) + '%'), el('td', 'ix-tr', trend));
      const sp = el('td', 'ix-sp'); a.slice(-10).forEach((x) => { const b = el('i'); const c = Math.abs(x.avg); b.className = c <= x.tol ? 'g' : c <= 25 ? 'a' : 'r'; b.style.height = Math.max(2, Math.min(18, Math.round(c * 0.6))) + 'px'; b.title = fmt(x.avg); sp.append(b); });
      r.append(sp); tbl.append(r);
    });
    box.append(tbl);
    const clr = el('button', 'chip', 'Clear intonation history'); clr.type = 'button';
    clr.addEventListener('click', () => { if (!confirm('Delete the saved intonation history?')) return; try { localStorage.removeItem('saxStudio.intonation'); } catch (err) { /* none */ } renderIntonation(); });
    box.append(clr);
  }
  // v39: best tempo per key and pattern from the Tempo game
  function renderLadder() {
    const box = $('tlLogBody'); if (!box) return; box.textContent = '';
    let o = {}; try { o = JSON.parse(localStorage.getItem('saxStudio.tempoLadder') || '{}'); } catch (err) { o = {}; }
    const lads = Object.values(o.ladders || {}).sort((a, b) => (b.t || 0) - (a.t || 0)), log = Array.isArray(o.log) ? o.log : [];
    $('tlLogSum').textContent = lads.length ? '\u00B7 ' + lads.length + (lads.length === 1 ? ' key and pattern' : ' keys and patterns') : '\u00B7 nothing yet';
    if (!lads.length) { box.append(el('p', 'log-small', 'Tick Tempo game beside the Tuner on Practice and press Play. Your best tempo for each key and pattern is recorded here.')); return; }
    const tbl = el('table', 'ix-tbl'), hd = el('tr');
    ['Key', 'Pattern', 'Best tempo', 'Target reached', 'Last played'].forEach((t) => hd.append(el('th', '', t)));
    tbl.append(hd);
    lads.forEach((l) => {
      const r = el('tr'); r.append(el('td', '', l.key || ''), el('td', '', l.pattern || ''), el('td', '', (l.best || 0) + ' bpm'), el('td', '', l.done ? '\u00D7' + l.done : '\u2013'), el('td', '', l.t ? new Date(l.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''));
      tbl.append(r);
    });
    box.append(tbl);
    const rec = log.slice(-6).reverse();
    if (rec.length) { const p = el('p', 'log-small', 'Recent: ' + rec.map((e) => (e.ev === 'done' ? '\u2605 ' : '\u2191 ') + e.key + ' ' + e.tempo + (e.ev === 'done' ? ' (target)' : ' cleared')).join(' \u00B7 ')); box.append(p); }
    const clr = el('button', 'chip', 'Clear tempo ladder record'); clr.type = 'button';
    clr.addEventListener('click', () => { if (!confirm('Delete every saved best tempo?')) return; try { localStorage.removeItem('saxStudio.tempoLadder'); } catch (err) { /* none */ } renderLadder(); });
    box.append(clr);
  }
  function renderLog() {
    renderIntonation(); renderLadder();
    const box = $('logDays'); box.textContent = '';
    const byDay = new Map();
    [...LOG.entries].sort((a, b) => b.t - a.t).forEach((e) => { const k = dayKey(e.t); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(e); });
    $('logEmpty').hidden = byDay.size > 0;
    for (const [k, list] of byDay) {
      const day = el('section', 'day'); day.dataset.day = k;
      const h = el('div', 'day-h'), d = new Date(list[0].t);
      h.append(el('h3', '', d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })), el('span', 'tot', mins(list.reduce((a, x) => a + x.secs, 0)) + ' · ' + list.length + (list.length === 1 ? ' item' : ' items')));
      const ta = el('textarea', 'day-note'); ta.placeholder = 'Notes for this day: what went well, what to work on next…'; ta.title = 'Your notes for this day (saved as you type)'; ta.value = LOG.notes[k] || '';
      ta.addEventListener('input', () => { if (ta.value.trim()) LOG.notes[k] = ta.value.slice(0, 4000); else delete LOG.notes[k]; save(); });
      day.append(h, ta);
      for (const e of list) {
        const r = el('div', 'ent'); r.dataset.id = e.id;
        const ds = describe(e), wh = el('div', 'wh'); wh.append(el('b', '', ds.b));
        if (e.kind === 'transcribe') wh.append(el('span', 'tag tx', 'Transcribe')); else if (e.list) wh.append(el('span', 'tag', 'list'));
        if (ds.s) { wh.append(document.createElement('br'), el('span', '', ds.s)); }
        const inp = el('input'); inp.value = e.note || ''; inp.placeholder = 'note…'; inp.title = 'A note on this entry';
        inp.addEventListener('input', () => { e.note = inp.value.slice(0, 300); save(); });
        const del = el('button', 'del', '×'); del.type = 'button'; del.title = 'Remove this entry';
        del.addEventListener('click', () => { LOG.entries = LOG.entries.filter((x) => x !== e); save(); renderLog(); });
        r.append(el('span', 'tm', new Date(e.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })), wh,
          el('span', 'n', e.kind === 'practice' ? (e.tempo ? e.tempo + ' bpm' : '') : ''), el('span', 'n', (e.kind === 'practice' ? '×' + e.reps + ' · ' : '') + mins(e.secs)), inp, del);
        day.append(r);
      }
      box.append(day);
    }
    // totals
    const now = Date.now(), ws = weekStart(now), sum = (f) => LOG.entries.filter(f).reduce((a, x) => a + x.secs, 0);
    const tot = $('logTotals'); tot.textContent = '';
    const days7 = new Set(LOG.entries.filter((x) => x.t >= ws).map((x) => dayKey(x.t))).size;
    [['Today', mins(sum((x) => dayKey(x.t) === dayKey(now)))], ['This week', mins(sum((x) => x.t >= ws))], ['Last week', mins(sum((x) => x.t >= ws - 7 * 864e5 && x.t < ws))], ['Days practised this week', days7 + ' of 7'], ['Scales this week', String(LOG.entries.filter((x) => x.t >= ws && x.kind === 'practice').reduce((a, x) => a + x.reps, 0))], ['Transcribe this week', mins(sum((x) => x.t >= ws && x.kind === 'transcribe'))]]
      .forEach(([a, b]) => tot.append(el('dt', '', a), el('dd', '', b)));
    const wk = $('logWeeks'); wk.textContent = '';
    const weeks = []; for (let i = 0; i < 8; i++) { const a = ws - i * 7 * 864e5, b = a + 7 * 864e5; weeks.push({ a, s: sum((x) => x.t >= a && x.t < b) }); }
    const mx = Math.max(60, ...weeks.map((w) => w.s));
    weeks.forEach((w, i) => { const li = el('li'); li.title = 'Week starting ' + new Date(w.a).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); const bar = el('div', 'bar'); bar.style.width = (100 * w.s / mx).toFixed(1) + '%'; const wrap = el('div'); wrap.append(bar); li.append(el('span', '', i === 0 ? 'This week' : new Date(w.a).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })), wrap, el('span', 'v', mins(w.s))); wk.append(li); });
  }
  const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const csvCell = (v) => { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  $('logCsv').addEventListener('click', () => {
    const rows = [['Date', 'Time', 'Section', 'What', 'Key', 'Pattern', 'Tempo (bpm)', 'Times', 'Keys round cycle', 'From play list', 'Minutes', 'Song', 'Sections / loops', 'Takes', 'Entry note', 'Day note']];
    [...LOG.entries].sort((a, b) => a.t - b.t).forEach((e) => { const d = new Date(e.t), k = dayKey(e.t); rows.push(e.kind === 'practice' ? [k, d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), 'Practice', e.what, e.key, e.pattern, e.tempo, e.reps, e.keys, e.list ? 'yes' : '', (e.secs / 60).toFixed(1), '', '', '', e.note, LOG.notes[k] || ''] : [k, d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), 'Transcribe', '', '', '', '', '', '', '', (e.secs / 60).toFixed(1), e.song, e.loops.join('; '), e.takes, e.note, LOG.notes[k] || '']); });
    download('practice-log-' + dayKey(Date.now()) + '.csv', '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
  });
  $('logJson').addEventListener('click', () => download('practice-log-' + dayKey(Date.now()) + '.json', JSON.stringify({ app: 'tenor-sax-studio', kind: 'practice-log', version: 1, entries: LOG.entries, notes: LOG.notes }, null, 1), 'application/json'));
  $('logImport').addEventListener('click', () => $('logFile').click());
  $('logFile').addEventListener('change', async () => {
    const f = $('logFile').files[0]; $('logFile').value = ''; if (!f) return;
    try { const d = JSON.parse(await f.text()); const have = new Set(LOG.entries.map((x) => x.id)); let n = 0;
      (d.entries || []).forEach((x) => { const e = clean(x); if (e && !have.has(e.id)) { LOG.entries.push(e); n++; } });
      Object.entries(d.notes || {}).forEach(([k, v]) => { if (/^\d{4}-\d\d-\d\d$/.test(k) && v && !LOG.notes[k]) LOG.notes[k] = str(v, 4000); });
      save(); renderLog(); alert('Added ' + n + ' log entries.');
    } catch (e) { alert('That file isn’t a practice log saved by this app.'); }
  });
  $('logClear').addEventListener('click', () => { if (!confirm('Delete the whole practice log and all day notes? (Export first if you want a copy.)')) return; LOG = { entries: [], notes: {} }; save(); renderLog(); });
  window.addEventListener('storage', (e) => { if (e.key === LOGKEY) { LOG = load(); if (cur === 'log') renderLog(); } });
  window.addEventListener('storage', (e) => { if ((e.key === 'saxStudio.tempoLadder' || e.key === 'saxStudio.intonation') && cur === 'log') { renderIntonation(); renderLadder(); } });   // v38/v39


  // ---- Micro break (Practice and Transcribe only; hidden on the Log tab) ----
  const BREAKKEY = 'saxStudio.breakSecs';
  // v33: the hourglass break is 20–60 s in 5 s steps, default 40. An older saved length (15 s, 1 min, 2 min) is moved to the nearest step.
  const BREAK_CHOICES = ['20', '25', '30', '35', '40', '45', '50', '55', '60'];
  const snapBreak = (v) => { const n = Math.round((+v || 40) / 5) * 5; return String(Math.max(20, Math.min(60, n))); };
  let hgApp = null;
  const savedBreak = store.get(BREAKKEY);
  if ($('breakSecs')) {
    $('breakSecs').value = savedBreak ? (BREAK_CHOICES.includes(savedBreak) ? savedBreak : snapBreak(savedBreak)) : '40';
    if (savedBreak && !BREAK_CHOICES.includes(savedBreak)) store.set(BREAKKEY, $('breakSecs').value);
  }
  if ($('breakSecs')) $('breakSecs').addEventListener('change', () => {
    store.set(BREAKKEY, $('breakSecs').value);
    if (hgApp) hgApp.setDuration(+$('breakSecs').value);
    if (breakMode === 'run') { breakTotal = +$('breakSecs').value; breakEnds = Date.now() + breakTotal * 1000; }
  });
  let breakTimer = null, breakEnds = 0, breakTotal = 30, breakMode = 'idle', breakHeld = false, breakChimed = false;
  let breakKind = 'rest', breakI = 0, chimeCtx = null;
  const RESTKEY = 'saxStudio.breakRest', KINDKEY = 'saxStudio.breakI';
  if ($('breakRest')) $('breakRest').checked = store.get(RESTKEY) === '1';
  if ($('breakRest')) $('breakRest').addEventListener('change', () => {
    store.set(RESTKEY, $('breakRest').checked ? '1' : '0');
    if (breakMode === 'run') fillInterlude();
  });
  const FACTS = [
    { t: 'Take the A train', b: 'Billy Strayhorn wrote it in a hurry, on the subway out to Harlem. Ellington made it the band’s signature tune.' },
    { t: 'So what', b: 'Miles Davis’s modal blues on Kind of Blue sits on two chords for most of the chorus — a reminder that space can swing.' },
    { t: 'A love supreme', b: 'Coltrane’s four-part suite opens with a four-note bass figure. He later sang those notes as “a love supreme”.' },
    { t: 'Desafinado', b: 'Stan Getz and João Gilberto brought bossa nova to a huge audience. The title just means “slightly out of tune”.' },
    { t: 'Parker’s year', b: 'In 1945, Charlie Parker and Dizzy Gillespie recorded Ko-Ko. Bebop was suddenly on record, fast and complete.' },
    { t: 'Blue train', b: 'Coltrane’s Blue Note session is a masterclass in a singing tenor sound. The title tune is a 12-bar blues in E♭.' }
  ];
  const CHORDS = [
    { q: 'Which notes make a C major 7?', a: 'C, E, G, B' },
    { q: 'Which notes make a Dm7?', a: 'D, F, A, C' },
    { q: 'Which notes make a G7?', a: 'G, B, D, F' },
    { q: 'Which notes make an Fmaj7?', a: 'F, A, C, E' },
    { q: 'Which notes make a B♭7?', a: 'B♭, D, F, A♭' },
    { q: 'Which notes make an Am7?', a: 'A, C, E, G' }
  ];
  const INTERVALS = [
    { q: 'C up to G', a: 'A perfect fifth' },
    { q: 'F up to B♭', a: 'A perfect fourth' },
    { q: 'B♭ up to D', a: 'A major third' },
    { q: 'E up to F', a: 'A minor second' },
    { q: 'D up to A', a: 'A perfect fifth' },
    { q: 'C up to E', a: 'A major third' }
  ];
  const FIFTHS = [
    { q: 'A fifth above C?', a: 'G' },
    { q: 'A fifth above G?', a: 'D' },
    { q: 'A fifth above B♭?', a: 'F' },
    { q: 'A fifth above E♭?', a: 'B♭' },
    { q: 'A fifth above F?', a: 'C' },
    { q: 'A fifth above D?', a: 'A' }
  ];
  const KINDS = ['breathe', 'chord', 'interval', 'fifths', 'fact', 'pattern'];
  function pickKind() {
    if ($('breakRest') && $('breakRest').checked) return 'rest';
    const saved = parseInt(store.get(KINDKEY) || '0', 10) || 0;
    breakI = saved % KINDS.length;
    store.set(KINDKEY, String(breakI + 1));
    return KINDS[breakI];
  }
  function quizCard(title, q, a) {
    const wrap = document.createElement('div');
    wrap.innerHTML = '<h3></h3><p class="q"></p><button type="button" class="reveal">Show the answer</button><p class="answer" hidden></p>';
    wrap.querySelector('h3').textContent = title;
    wrap.querySelector('.q').textContent = q;
    wrap.querySelector('.answer').textContent = a;
    wrap.querySelector('.reveal').addEventListener('click', () => {
      const ans = wrap.querySelector('.answer'), btn = wrap.querySelector('.reveal');
      const on = ans.hidden; ans.hidden = !on; btn.textContent = on ? 'Hide the answer' : 'Show the answer';
    });
    return wrap;
  }
  function fillInterlude() {
    const stage = $('breakStage'), lead = $('breakLead'), title = $('breakTitle');
    if (!stage) return;
    stage.textContent = '';
    const rest = $('breakRest') && $('breakRest').checked;
    const kind = rest ? 'rest' : breakKind;
    breakKind = kind;
    if (title) title.textContent = 'Micro break';
    if (kind === 'rest') {
      if (lead) lead.textContent = 'Just rest. Let the shoulders drop. The chime will call you back.';
      const d = document.createElement('div'); d.className = 'break-blank'; stage.appendChild(d);
      return;
    }
    if (kind === 'breathe') {
      if (lead) lead.textContent = 'Four counts in, four counts out. Easy, no need to force it.';
      const d = document.createElement('div'); d.className = 'break-breathe';
      d.innerHTML = '<div class="break-lung" aria-hidden="true"></div><div class="break-lung-lab">Breathe in · breathe out</div>';
      stage.appendChild(d); return;
    }
    if (kind === 'pattern') {
      if (lead) lead.textContent = 'Let your eyes rest on a slow, simple shape. No puzzle here.';
      const d = document.createElement('div'); d.className = 'break-pattern';
      d.innerHTML = '<span class="p-a"></span><span class="p-b"></span><span class="p-c"></span>';
      stage.appendChild(d); return;
    }
    if (kind === 'fact') {
      const f = FACTS[breakI % FACTS.length];
      if (lead) lead.textContent = 'A small jazz-history card, just to turn the mind over.';
      const d = document.createElement('div');
      const h = document.createElement('h3'); h.textContent = f.t;
      const p = document.createElement('p'); p.textContent = f.b;
      d.appendChild(h); d.appendChild(p); stage.appendChild(d); return;
    }
    if (kind === 'chord') {
      if (lead) lead.textContent = 'A gentle theory teaser — only if you feel like it.';
      const c = CHORDS[breakI % CHORDS.length];
      stage.appendChild(quizCard('Name the chord tones', c.q, c.a)); return;
    }
    if (kind === 'interval') {
      if (lead) lead.textContent = 'Hear it in your head if you like, or just read it.';
      const c = INTERVALS[breakI % INTERVALS.length];
      stage.appendChild(quizCard('Name the interval', c.q, c.a)); return;
    }
    if (kind === 'fifths') {
      if (lead) lead.textContent = 'A step around the circle of fifths.';
      const c = FIFTHS[breakI % FIFTHS.length];
      stage.appendChild(quizCard('Circle of fifths', c.q, c.a)); return;
    }
  }
  function fillBreakArt() {
    const art = $('breakArt'); if (!art) return;
    art.innerHTML = '<span class="ba-slash"></span><span class="ba-bar"></span><span class="ba-dot a"></span><span class="ba-dot b"></span><span class="ba-wedge"></span>';
  }
  function breakClock() {
    const left = breakMode === 'run' ? Math.max(0, breakEnds - Date.now()) : 0;
    const sec = Math.ceil(left / 1000);
    const m = Math.floor(sec / 60), s = sec % 60;
    return { left, label: m + ':' + String(s).padStart(2, '0'), frac: breakTotal > 0 ? Math.max(0, Math.min(1, left / (breakTotal * 1000))) : 0 };
  }
  function updateRing() {
    const arc = $('breakRingArc'), tm = $('breakTime'), clk = breakClock();
    if (tm) tm.textContent = breakMode === 'done' ? '0:00' : clk.label;
    if (arc) arc.style.strokeDashoffset = String(100 * (1 - (breakMode === 'done' ? 0 : clk.frac)));
  }

  function unlockChime() {
    try {
      if (!chimeCtx) chimeCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (chimeCtx.state !== 'running') chimeCtx.resume();
    } catch (e) { /* */ }
  }
  function chime() {
    breakChimed = true;
    try {
      if (!chimeCtx) unlockChime();
      const C = chimeCtx; if (!C) return;
      const now = C.currentTime;
      const beep = (f, t0, d, g) => {
        const o = C.createOscillator(), gn = C.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t0);
        o.connect(gn); gn.connect(C.destination);
        gn.gain.setValueAtTime(0, t0);
        gn.gain.linearRampToValueAtTime(g, t0 + 0.02);
        gn.gain.exponentialRampToValueAtTime(0.001, t0 + d);
        o.start(t0); o.stop(t0 + d + 0.03);
      };
      beep(659.25, now, 0.18, 0.11);
      beep(987.77, now + 0.16, 0.4, 0.12);
    } catch (e) { /* */ }
  }
  function paintBreak() {
    const btn = $('breakBtn'), count = $('breakCount'), ctl = $('breakCtl');
    if (!btn || !ctl) return;
    ctl.classList.toggle('is-run', breakMode === 'run');
    ctl.classList.toggle('is-done', breakMode === 'done');
    if (breakMode === 'run') {
      const clk = breakClock();
      if (count) { count.hidden = true; count.textContent = clk.label; }
      btn.textContent = 'End break';
      btn.title = 'End the break now. You’ll get the chime, then you can press Resume to carry on from where you were.';
    } else if (breakMode === 'done' && breakHeld) {
      if (count) { count.hidden = true; count.textContent = '0:00'; }
      btn.textContent = 'Resume';
      btn.title = 'Start again from where you were, after the break.';
    } else {
      if (count) { count.hidden = true; count.textContent = ''; }
      btn.textContent = 'Micro break';
      btn.title = 'Pause whatever is playing for a short rest. A full-panel interlude opens, with a countdown, then a chime, and you can press Resume.';
      breakMode = 'idle';
    }
    const ov = $('breakOverlay');
    if (ov) {
      const show = breakMode === 'run' || breakMode === 'done';
      ov.hidden = !show;
      document.body.classList.toggle('break-open', show);
      if ($('breakEndBtn')) $('breakEndBtn').hidden = breakMode !== 'run';
      if ($('breakResumeBtn')) $('breakResumeBtn').hidden = breakMode !== 'done';
      updateRing();
    }
  }
  function tickBreak() {
    if (breakMode !== 'run') return;
    // v33: with the hourglass, the break ends when its beads run out (so Pause on the hourglass also holds the break)
    if (hgApp && hgApp.S.mode !== 'finished' && Date.now() >= breakEnds && Date.now() < breakEnds + 600000) { paintBreak(); return; }
    if (Date.now() >= breakEnds) { finishBreak(); return; }
    paintBreak();
  }
  function startBreak(secs) {
    if (breakMode !== 'idle') return;
    unlockChime();
    breakChimed = false;
    post('practice', { type: 'sax:break-pause' });
    post('transcribe', { type: 'sax:break-pause' });
    breakHeld = true;   // always offer Resume; a frame with nothing held simply does nothing
    const n = Math.max(1, Math.min(600, Math.round(secs != null ? +secs : +($('breakSecs') && $('breakSecs').value || 40))));
    breakMode = 'run';
    breakTotal = n;
    breakEnds = Date.now() + n * 1000;
    breakKind = pickKind();
    fillBreakArt();
    fillInterlude();
    clearInterval(breakTimer);
    breakTimer = setInterval(tickBreak, 200);
    paintBreak();
    if (hgApp) {
      hgApp.setDuration(breakTotal);
      hgApp.reset();
      hgApp.start();
      watchHourglass();
    }
  }
  function finishBreak() {
    clearInterval(breakTimer); breakTimer = null;
    breakMode = 'done';
    chime();
    paintBreak();
    if (!breakHeld) setTimeout(() => { if (breakMode === 'done' && !breakHeld) { breakMode = 'idle'; paintBreak(); } }, 1800);
  }
  function endBreak() {
    if (breakMode !== 'run') return;
    breakEnds = Date.now();
    finishBreak();
  }
  function resumeBreak() {
    if (breakMode !== 'done') return;
    post('practice', { type: 'sax:break-resume' });
    post('transcribe', { type: 'sax:break-resume' });
    breakHeld = false;
    breakMode = 'idle';
    paintBreak();
  }
  // v33: the gold-bead hourglass replaces the micro break interlude
  if ($('hgRoot') && window.__bootHourglass) {
    try { hgApp = window.__bootHourglass($('hgRoot')); } catch (e) { hgApp = null; }
    if (hgApp && $('breakSecs')) hgApp.setDuration(+$('breakSecs').value);
  }
  let hgWatch = null;
  function watchHourglass() {
    clearInterval(hgWatch);
    hgWatch = setInterval(() => {
      if (!hgApp) return;
      if (breakMode === 'run' && hgApp.S.mode === 'finished') { clearInterval(hgWatch); finishBreak(); }
      else if (breakMode !== 'run') clearInterval(hgWatch);
    }, 150);
  }
  if ($('hgCloseBtn')) $('hgCloseBtn').addEventListener('click', () => {
    if (breakMode === 'run') endBreak();
    resumeBreak();
  });
  if ($('breakBtn')) $('breakBtn').addEventListener('click', () => {
    if (breakMode === 'idle') startBreak();
    else if (breakMode === 'run') endBreak();
    else resumeBreak();
  });
  if ($('breakEndBtn')) $('breakEndBtn').addEventListener('click', () => endBreak());
  if ($('breakResumeBtn')) $('breakResumeBtn').addEventListener('click', () => resumeBreak());
  paintBreak();

  window.__shell = { show, cur: () => cur, log: () => LOG, addEntry, renderLog, status, startBreak, endBreak, resumeBreak, breakState: () => ({ mode: breakMode, held: breakHeld, chimed: breakChimed, kind: breakKind, left: breakMode === 'run' ? Math.max(0, breakEnds - Date.now()) : 0 }) };

  // Installable offline copy. Only on http or https, so opening the
  // folder as a file still works (a service worker is not allowed on file://).
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    const go = () => navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go);
  }

  show(store.get(TABKEY) || 'practice');
})();
