/* Transcribe Studio: Record myself.
   Each take is its own recording, shown as a row (red, 🎤) in the Sections list just below the section it was
   recorded against. It plays instead of the song when its row plays, in loops and in the list. The song file is
   never changed; takes live in this browser (IndexedDB) and as .wav files you save, referenced from the .sax.json. */
(() => {
  'use strict';
  const T = window.__tx, S = T.S, $ = (id) => document.getElementById(id);
  const FILE_MSG = 'Recording needs the app opened from a web address, not straight from the file (browsers only allow the microphone on http://localhost or https). In a terminal, in the transcribe-app folder, run:  python -m http.server 8000  then open http://localhost:8000 in Chrome. Everything else works from the file as before.';
  const msg = (t, warn) => { const e = $('recMsg'); e.textContent = t; e.classList.toggle('warn', !!warn); };
  const fileMode = () => location.protocol === 'file:' || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  // ---------- IndexedDB: the take audio (localStorage only holds ~5 MB of text, far too small for audio) ----------
  let dbP = null;
  function db() {
    if (!dbP) dbP = new Promise((res, rej) => { const r = indexedDB.open('transcribe-studio-takes', 1); r.onupgradeneeded = () => r.result.createObjectStore('takes'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return dbP;
  }
  const idb = (mode, fn) => db().then((d) => new Promise((res, rej) => { const tx = d.transaction('takes', mode), r = fn(tx.objectStore('takes')); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); }));
  const idbPut = (k, v) => idb('readwrite', (st) => st.put(v, k)), idbGet = (k) => idb('readonly', (st) => st.get(k)), idbDel = (k) => idb('readwrite', (st) => st.delete(k));

  // ---------- take audio in memory: key -> {pcm, sr, buf, str: Map(speed factor -> stretched AudioBuffer)} ----------
  const AUD = new Map(), PREP = new Set();
  function attach(key, pcm, sr) {
    const buf = T.audio().createBuffer(1, pcm.length, sr); buf.copyToChannel(pcm, 0);
    const B = 128, nb = Math.ceil(pcm.length / B), pmin = new Float32Array(nb), pmax = new Float32Array(nb);   // for drawing the take lane
    for (let b = 0; b < nb; b++) { let lo = 1, hi = -1; for (let i = b * B, e = Math.min(pcm.length, i + B); i < e; i++) { const v = pcm[i]; if (v < lo) lo = v; if (v > hi) hi = v; } pmin[b] = lo; pmax[b] = hi; }
    AUD.set(key, { pcm, sr, buf, str: new Map(), src: { mono: pcm, sr, pmin, pmax } }); prepAll(); T.drawNow();
  }
  const takeRows = () => S.sections.filter((x) => x.take);
  const eff = (tk) => tk.off - (tk.nudge || 0);   // seconds into the recording where the section starts
  const fkey = (f) => f.toFixed(4);
  function prepAll() {   // stretch each take to the current speed, ready to play (takes are short, so this is quick)
    const sp = T.proc().speed;
    takeRows().forEach((x) => {
      const A = AUD.get(x.take.key); if (!A) return;
      const f = sp / (x.take.rs || 1), k = x.take.key + '|' + fkey(f);
      if (Math.abs(f - 1) < 1e-4 || A.str.has(fkey(f)) || PREP.has(k)) return;
      PREP.add(k);
      TXStretch.run([A.pcm], A.sr, f, 1, () => {}).then((outs) => { const b = T.audio().createBuffer(1, outs[0].length, A.sr); b.copyToChannel(outs[0], 0); A.str.set(fkey(f), b); PREP.delete(k); }).catch(() => PREP.delete(k));
    });
  }
  let lastSp = null; setInterval(() => { const sp = T.proc().speed; if (sp !== lastSp) { lastSp = sp; prepAll(); } }, 300);
  // the player asks for a take segment's audio: [sg.a, sg.b) of the song timeline -> place in the take
  T.hooks.takeSource = (sg, sp) => {
    const row = T.secById(sg.sec), tk = sg.take, A = tk && AUD.get(tk.key); if (!A || !row) return null;
    const f = sp / (tk.rs || 1), tau = eff(tk) + (sg.a - row.a) / (tk.rs || 1);
    if (Math.abs(f - 1) < 1e-4) return { buf: A.buf, off: tau };
    const b = A.str.get(fkey(f)); if (!b) { prepAll(); return null; }
    return { buf: b, off: tau / f };
  };

  // ---------- the take lane under the song, and Play both ----------
  const latestTakeOf = (id) => takeRows().filter((x) => x.take.of === id && AUD.has(x.take.key)).sort((p, q) => String(q.take.made).localeCompare(String(p.take.made)))[0] || null;
  function laneRow() {   // the selected take, or the newest take of the selected section (or of the section under the playhead)
    const sel = S.sel && T.secById(S.sel);
    if (sel && sel.take) return AUD.has(sel.take.key) ? sel : null;
    let base = sel; if (!base) { const p = T.currentPos(); base = S.sections.find((x) => !x.take && p >= x.a && p < x.b); }
    return base ? latestTakeOf(base.id) : null;
  }
  T.hooks.lane = () => {
    const r = laneRow(); if (!r) return null; const A = AUD.get(r.take.key), p = T.secById(r.take.of);
    return { row: r, src: A.src, eff: eff(r.take), label: `My take ${r.take.n || ''}${p ? ` · ${p.name}` : ''}` };
  };
  T.hooks.both = (sg, sp, procBuf) => {
    if (!S.both) return null;
    if (sg.take) return { buf: procBuf, off: sg.a / sp, take: false };   // your take's row plays: add the record
    const r = (sg.sec && latestTakeOf(sg.sec)) || laneRow(); if (!r || !(sg.a < r.b && sg.b > r.a)) return null;   // the record plays: add your take of it
    const x = T.hooks.takeSource({ ...sg, sec: r.id, take: r.take }, sp);
    return x ? { ...x, take: true, key: r.take.key } : null;
  };

  // ---------- making take rows ----------
  const songBase = () => (S.name || 'song').replace(/\.[^.]+$/, '');
  const slug = (t) => String(t).replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim() || 'section';
  const parentOf = (row) => (row.take ? T.secById(row.take.of) || row : row);
  function addTakeRow(parent, pcm, sr, tk) {
    const mine = S.sections.filter((x) => x.take && x.take.of === parent.id);
    const n = 1 + mine.reduce((m, x) => Math.max(m, x.take.n || 0), 0);
    const key = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const take = { key, n, of: parent.id, file: tk.file || `${songBase()}.${slug(parent.name)}.take${n}.wav`, off: +tk.off.toFixed(4), nudge: 0, rs: tk.rs || 1, sr, dur: +(pcm.length / sr).toFixed(3), made: new Date().toISOString(), input: tk.input || '' };
    const row = { id: 's' + S.nextId++, name: `${parent.name} – my take ${n}`, a: parent.a, b: parent.b, on: true, reps: 1, draft: null, take };
    const after = mine.length ? S.sections.indexOf(mine[mine.length - 1]) : S.sections.indexOf(parent);
    S.sections.splice(after + 1, 0, row);
    attach(key, pcm, sr); idbPut(key, { pcm, sr }).catch(() => msg('This browser would not keep the take (storage full or private window): use Save to keep it', true));
    S.sel = row.id; T.syncSections(); T.changed(); sync();
    return row;
  }
  // after a song or a choices file loads: fetch each take's audio from this browser
  function fetchAll() {
    takeRows().forEach((x) => {
      if (AUD.has(x.take.key)) { x.take.missing = false; return; }
      idbGet(x.take.key).then((v) => { x.take.missing = !v; if (v) attach(x.take.key, v.pcm, v.sr); T.syncSections(); sync(); }).catch(() => { x.take.missing = true; T.syncSections(); });
    });
  }
  document.addEventListener('tx:loaded', () => { fetchAll(); sync(); if (fileMode()) msg('🎤 ' + FILE_MSG); });
  document.addEventListener('tx:synced', () => { if (takeRows().some((x) => x.take.missing === undefined)) fetchAll(); sync(); });
  document.addEventListener('tx:untake', (e) => { const k = e.detail.key; if (!S.sections.some((x) => x.take && x.take.key === k)) { AUD.delete(k); idbDel(k).catch(() => {}); } });

  // ---------- recording ----------
  let REC = null;
  function bpmOf(row) { const p = parentOf(row); const d = row.draft || p.draft || (window.__draft && window.__draft.D.bpm ? { bpm: window.__draft.D.bpm } : null); return d && d.bpm ? d.bpm : 100; }
  async function record() {
    if (REC) { stopRec(); return; }
    if (fileMode()) { msg(FILE_MSG, true); return; }
    const row = S.sel && T.secById(S.sel);
    if (!row) { msg('Click a section in the list first: your take is recorded against it', true); return; }
    const parent = parentOf(row), ac = T.audio(); if (ac.state !== 'running') await ac.resume();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, autoGainControl: false, noiseSuppression: false, channelCount: { ideal: 2 } } }); } catch (e) { msg(`The microphone couldn't be opened (${e.name}). Allow it for this page (the icon in the address bar) and check your interface is plugged in.`, true); return; }
    if (T.player.playing) T.player.stop();
    const src = ac.createMediaStreamSource(stream), BS = 4096, sp = ac.createScriptProcessor(BS, 2, 1), mute = ac.createGain(); mute.gain.value = 0;
    src.connect(sp); sp.connect(mute); mute.connect(ac.destination);
    const R = { stream, src, sp, mute, ch: [[], []], t0in: null, sr: ac.sampleRate, parent, a: parent.a, b: parent.b, speed: T.proc().speed, timer: null, guideGain: null };
    sp.onaudioprocess = (e) => { const ib = e.inputBuffer; if (R.t0in === null) R.t0in = e.playbackTime - BS / ac.sampleRate; for (let c = 0; c < 2; c++) R.ch[c].push(new Float32Array(ib.getChannelData(Math.min(c, ib.numberOfChannels - 1)))); };
    const len = (R.b - R.a) / R.speed, bpm = bpmOf(row), beat = 60 / (bpm * R.speed), count = $('recCount').checked;
    R.T0 = ac.currentTime + 0.35 + (count ? 4 * beat : 0); R.end = R.T0 + len + 0.8;
    if (count) for (let k = 4; k >= 1; k--) click(ac, R.T0 - k * beat, k === 4);
    if ($('recGuide').checked) { const m = T.master(); R.guideGain = m.gain.value; m.gain.setValueAtTime(0.3, ac.currentTime); T.player.start({ kind: 'once', b: R.b, label: 'Guide (quiet)', at: R.T0 }, R.a); }
    REC = R; $('recBtn').classList.add('on'); $('recBtn').textContent = '■ Stop recording';
    R.timer = setInterval(() => {
      const now = ac.currentTime;
      if (now >= R.end) { stopRec(); return; }
      msg(now < R.T0 ? `Count-in… recording “${parent.name}” starts in ${Math.ceil(R.T0 - now)}` : `● Recording “${parent.name}”: ${T.fmt(now - R.T0)} of ${T.fmt(len)} (R or the button stops; Ctrl+Z cancels)`);
    }, 100);
  }
  function click(ac, t, hi) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hi ? 1760 : 1320; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); o.connect(g); g.connect(T.master()); o.start(t); o.stop(t + 0.06); }
  function pickChannel(L, Rt, how) {   // the side with signal (Scarlett input 2 is the right channel), or a mix
    const rms = (x) => { let e = 0; for (let i = 0; i < x.length; i += 4) e += x[i] * x[i]; return Math.sqrt(e / Math.max(1, x.length / 4)); };
    const l = rms(L), r = rms(Rt);
    if (how === 'auto') how = l < 0.15 * r ? 'R' : r < 0.15 * l ? 'L' : 'mix';
    if (how === 'L') return { pcm: L, used: 'input 1 (left)' };
    if (how === 'R') return { pcm: Rt, used: 'input 2 (right)' };
    const m = new Float32Array(L.length); for (let i = 0; i < L.length; i++) m[i] = 0.5 * (L[i] + Rt[i]); return { pcm: m, used: 'both inputs mixed' };
  }
  function stopRec(discard) {
    const R = REC; if (!R) return; REC = null; clearInterval(R.timer);
    R.sp.onaudioprocess = null; try { R.src.disconnect(); R.sp.disconnect(); R.mute.disconnect(); } catch (e) { /* */ }
    R.stream.getTracks().forEach((t) => t.stop());
    if (R.guideGain !== null) { T.player.stop(); T.master().gain.setValueAtTime(R.guideGain, T.ctx().currentTime); }
    $('recBtn').classList.remove('on'); $('recBtn').textContent = '● Record myself';
    if (discard === true) { msg('Recording cancelled: nothing kept'); toast('Recording cancelled — nothing kept'); return; }
    const join = (arr) => { const n = arr.reduce((t, x) => t + x.length, 0), o = new Float32Array(n); let p = 0; arr.forEach((x) => { o.set(x, p); p += x.length; }); return o; };
    const L = join(R.ch[0]), Rt = join(R.ch[1]);
    if (R.t0in === null || L.length < R.sr * 0.3) { msg('Nothing was recorded (stopped too soon)', true); return; }
    // keep 0.3 s before the section start, so the take can be moved earlier as well as later
    const i0 = Math.round((R.T0 - R.t0in) * R.sr), start = Math.max(0, i0 - Math.round(0.3 * R.sr));
    const ch = pickChannel(L.subarray(start), Rt.subarray(start), $('recIn').value);
    let pk = 0; for (let i = 0; i < ch.pcm.length; i++) pk = Math.max(pk, Math.abs(ch.pcm[i]));
    const row = addTakeRow(R.parent, new Float32Array(ch.pcm), R.sr, { off: (i0 - start) / R.sr, rs: R.speed, input: ch.used });
    msg(`Kept “${row.name}” (${ch.used}${pk < 0.02 ? ' — very quiet: check the input and gain' : ''}). Click its row to hear it; Save to keep a copy.`, pk < 0.02);
  }

  // ---------- timing: nudge and automatic line-up ----------
  const selTake = () => { const r = S.sel && T.secById(S.sel); return r && r.take ? r : null; };
  function nudge(d) { const r = selTake(); if (!r) return; r.take.nudge = +((r.take.nudge || 0) + d).toFixed(3); T.changed(); sync(); T.drawNow(); restartIfLooping(r); }
  function restartIfLooping() { if (T.player.playing) T.player.start(T.player.spec, T.currentPos(), T.segNow()); }
  function env(x, sr, t0, t1, hop) {   // note-start strength every hop seconds: rises in loudness (dB, with a floor so silence doesn't count)
    const H = Math.round(sr * hop), r = [];
    for (let s = Math.round(t0 * sr); s + H <= Math.min(x.length, Math.round(t1 * sr)); s += H) { let e = 0; if (s >= 0) for (let i = s; i < s + H; i++) e += x[i] * x[i]; r.push(Math.sqrt(e / H)); }
    const pk = Math.max(1e-6, ...r), v = r.map((q) => Math.log(q + 0.02 * pk));
    return v.map((q, i) => (i ? Math.max(0, q - v[i - 1]) : 0));
  }
  function lineUp() {
    const r = selTake(); if (!r) return; const A = AUD.get(r.take.key); if (!A) return;
    const hop = 0.01, rs = r.take.rs || 1, len = r.b - r.a;
    const pre = 0.1;   // start a little before the section so its first note's attack counts
    const e0 = env(S.mono, S.sr, r.a - pre, r.b, hop), e1 = env(A.pcm, A.sr, 0, A.pcm.length / A.sr, hop / rs);   // take frames on the same song-time grid
    const base = Math.round((r.take.off - pre / rs) / (hop / rs)), M = Math.round(1.0 / hop);
    let best = 0, bl = 0; const n0 = Math.sqrt(e0.reduce((t, v) => t + v * v, 0)) || 1;
    for (let lag = -M; lag <= M; lag++) {
      let s = 0, n1 = 0; for (let i = 0; i < e0.length; i++) { const j = base + lag + i; if (j < 0 || j >= e1.length) continue; s += e0[i] * e1[j]; n1 += e1[j] * e1[j]; }
      const c = s / (n0 * (Math.sqrt(n1) || 1)); if (c > best) { best = c; bl = lag; }
    }
    if (best < 0.25) { msg(`Couldn't find a clear match with the original (${best.toFixed(2)}); nudge it by ear with ◀ ▶`, true); return; }
    r.take.nudge = +(-(bl * hop / rs)).toFixed(3); T.changed(); sync(); T.drawNow(); restartIfLooping(r);
    msg(`Lined up “${r.name}”: moved ${Math.abs(Math.round(r.take.nudge * 1000))} ms ${r.take.nudge > 0 ? 'later' : 'earlier'} (match ${best.toFixed(2)}). Fine-tune by ear with ◀ ▶`);
    return { lagS: bl * hop / rs, score: best, len };
  }

  // ---------- save / load take files ----------
  function wav(pcm, sr) {
    const n = pcm.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(pcm[i] * 32767))), true);
    return new Blob([b], { type: 'audio/wav' });
  }
  function saveTake() {
    const r = selTake(), A = r && AUD.get(r.take.key); if (!A) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(wav(A.pcm, A.sr)); a.download = r.take.file;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    msg(`Saved ${r.take.file}: keep it next to the song and its .sax.json (Save choices) so Load… can bring it back`);
  }
  function loadTake(file) {
    if (!file || !S.buffer) return;
    file.arrayBuffer().then((ab) => T.audio().decodeAudioData(ab)).then((buf) => {
      const L = buf.getChannelData(0), Rt = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
      const { pcm } = pickChannel(L, Rt, buf.numberOfChannels > 1 ? $('recIn').value : 'L');
      const match = takeRows().find((x) => x.take.file === file.name && (x.take.missing || !AUD.has(x.take.key))) || takeRows().find((x) => x.take.file === file.name);
      if (match) {
        const p = new Float32Array(pcm); attach(match.take.key, p, buf.sampleRate); match.take.missing = false; match.take.sr = buf.sampleRate;
        idbPut(match.take.key, { pcm: p, sr: buf.sampleRate }).catch(() => {});
        S.sel = match.id; T.syncSections(); sync(); msg(`Loaded ${file.name} back into “${match.name}”`); return;
      }
      const row = S.sel && T.secById(S.sel);
      if (!row) { msg(`Click the section ${file.name} belongs to first, then load it`, true); return; }
      const nr = addTakeRow(parentOf(row), new Float32Array(pcm), buf.sampleRate, { off: 0, rs: 1, file: file.name, input: 'file' });
      msg(`Added ${file.name} as “${nr.name}”, starting at the section start; use Line up or ◀ ▶ if it's out of step`);
    }).catch(() => msg(`Couldn't read ${file.name} as audio`, true));
  }

  // ---------- Ctrl+Z (Cmd+Z on a Mac): throw away the newest take, with Undo for a few seconds ----------
  let undoT = null, undoFn = null;
  function toast(text, undo) {
    let el = $('undoToast');
    if (!el) { el = document.createElement('div'); el.id = 'undoToast'; el.className = 'tx-toast'; el.setAttribute('role', 'status'); el.innerHTML = '<span id="undoText"></span><button type="button" id="undoBtn" class="btn btn-small" title="Put the take back, recording and all">Undo</button>'; document.body.appendChild(el); $('undoBtn').addEventListener('click', () => { const f = undoFn; hideToast(); if (f) f(); }); }
    $('undoText').textContent = text; $('undoBtn').hidden = !undo; undoFn = undo || null; el.hidden = false;
    clearTimeout(undoT); undoT = setTimeout(hideToast, undo ? 6000 : 2500);
  }
  function hideToast() { clearTimeout(undoT); undoFn = null; const el = $('undoToast'); if (el) el.hidden = true; }
  function throwAwayNewest() {
    if (REC) { stopRec(true); return true; }
    const rows = takeRows(); if (!rows.length) return false;
    const row = rows.reduce((m, x) => ((x.take.made || '') >= (m.take.made || '') ? x : m));
    const at = S.sections.indexOf(row), A = AUD.get(row.take.key), wasSel = S.sel === row.id;
    T.delSection(row.id, false); sync();
    toast(`Take removed: “${row.name}”`, () => {
      if (T.secById(row.id)) return;
      S.sections.splice(Math.min(at, S.sections.length), 0, row);
      if (A) { attach(row.take.key, A.pcm, A.sr); idbPut(row.take.key, { pcm: A.pcm, sr: A.sr }).catch(() => {}); }
      if (wasSel || !S.sel) S.sel = row.id;
      T.syncSections(); T.changed(); sync(); T.drawNow(); msg(`Put back “${row.name}”`);
    });
    return true;
  }

  // ---------- controls ----------
  function sync() {
    const has = !!S.buffer, r = selTake(), A = r && AUD.get(r.take.key);
    $('recBtn').disabled = !has || (!S.sel && !REC); $('tkLoad').disabled = !has;
    ['tkEarly', 'tkLate', 'tkAlign', 'tkSave'].forEach((id) => { $(id).disabled = !A; });
    const nd = r ? Math.round((r.take.nudge || 0) * 1000) : null;
    $('tkNudge').textContent = r ? `${nd > 0 ? '+' : nd < 0 ? '−' : '±'}${Math.abs(nd)} ms` : '–';
  }
  $('recBtn').addEventListener('click', record);
  $('tkEarly').addEventListener('click', (e) => nudge(e.shiftKey ? -0.1 : -0.01));
  $('tkLate').addEventListener('click', (e) => nudge(e.shiftKey ? 0.1 : 0.01));
  $('tkAlign').addEventListener('click', lineUp);
  $('tkSave').addEventListener('click', saveTake);
  $('tkLoad').addEventListener('click', () => $('takeFile').click());
  $('takeFile').addEventListener('change', (e) => { loadTake(e.target.files[0]); e.target.value = ''; });
  document.addEventListener('keydown', (e) => {
    if ((e.key !== 'r' && e.key !== 'R') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, select, textarea')) return;
    if (!S.buffer) return; e.preventDefault(); record();
  });
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key !== 'z' && e.key !== 'Z')) return;
    const t = e.target, tag = (t.tagName || '').toLowerCase();
    if ((tag === 'input' && t.type !== 'checkbox' && t.type !== 'range') || tag === 'select' || tag === 'textarea' || t.isContentEditable) return;   // typing: leave the browser's own undo alone
    e.preventDefault(); throwAwayNewest();
  });
  if (fileMode()) { msg('🎤 ' + FILE_MSG); $('recBtn').title = FILE_MSG; }
  sync();
  window.__takes = { AUD, audio: (k) => AUD.get(k), eff, record, stopRec, lineUp, nudge, wav, loadTake, fetchAll, idbGet, FILE_MSG, rec: () => REC, throwAwayNewest };
})();
