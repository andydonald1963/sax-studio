/* Transcribe Studio – slow down, loop and learn a recorded solo. Plain JS, works from file://.
   The audio file is only ever read; every choice (sections, loop, list order, speed, pitch, stored drafts) lives in a separate
   .sax.json "sidecar" file and in this browser's localStorage. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (t) => { if (!isFinite(t) || t < 0) t = 0; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };
  const fmt2 = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };

  // ---------------- state ----------------
  const S = {
    name: null, dur: 0, sr: 44100, chans: 0, buffer: null, peaksMin: null, peaksMax: null, mono: null,
    speed: 1, semis: 0, cents: 0, names: 'concert',
    loop: { a: null, b: null, on: false }, gap: 0,
    sections: [], nextId: 1, plLoop: false, sel: null, markFrom: null,   // sections: [{id, name, a, b, on, reps, draft}] in list order
    pos: 0, view: { t0: 0, span: 0 }, follow: true, loopSnap: true, softStart: true, icu: null,
    mute: { song: false, take: false }, both: false,   // lane mute buttons and Play both
  };
  const BLOCK = 128;
  const hooks = { takeSource: null, lane: null, both: null };   // filled in by takes.js: plays a take row from its own recording

  // ---------------- audio graph ----------------
  let ctx = null, master = null, analyser = null, songBus = null, takeBus = null;
  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); analyser = ctx.createAnalyser(); analyser.fftSize = 4096;
      master.connect(analyser); analyser.connect(ctx.destination);
      songBus = ctx.createGain(); takeBus = ctx.createGain(); songBus.connect(master); takeBus.connect(master);   // one per lane, for the mute buttons
      songBus.gain.value = S.mute.song ? 0 : 1; takeBus.gain.value = S.mute.take ? 0 : 1;
    }
    return ctx;
  }

  // processed copies (speed + pitch) are cached; the original buffer is used as-is at 100% / no shift
  const cache = new Map();
  let proc = { buf: null, speed: 1, ratio: 1 };
  let prepToken = 0;
  const ratioNow = () => Math.pow(2, (S.semis * 100 + S.cents) / 1200);
  const keyOf = (sp, r) => `${sp.toFixed(3)}|${r.toFixed(6)}`;
  function prepare() {
    if (!S.buffer) return;
    const sp = S.speed, r = ratioNow(), k = keyOf(sp, r), tok = ++prepToken;
    if (proc.buf && Math.abs(proc.speed - sp) < 1e-6 && Math.abs(proc.ratio - r) < 1e-6) { showPrep(''); return; }   // already playing these settings
    if (Math.abs(sp - 1) < 1e-6 && Math.abs(r - 1) < 1e-6) { switchProc({ buf: S.buffer, speed: 1, ratio: 1 }); showPrep(''); return; }
    if (cache.has(k)) { switchProc({ buf: cache.get(k), speed: sp, ratio: r }); showPrep(''); return; }
    showPrep(`Preparing ${Math.round(sp * 100)}%${r !== 1 ? ' + pitch' : ''}… 0%`, true);
    const chans = []; for (let c = 0; c < S.buffer.numberOfChannels; c++) chans.push(S.buffer.getChannelData(c));
    const t0 = performance.now();
    TXStretch.run(chans, S.sr, sp, r, (f) => { if (tok === prepToken) showPrep(`Preparing ${Math.round(sp * 100)}%${r !== 1 ? ' + pitch' : ''}… ${Math.round(f * 100)}%`, true); })
      .then((outs) => {
        const b = audio().createBuffer(outs.length, outs[0].length, S.sr);
        outs.forEach((o, i) => b.copyToChannel(o, i));
        cache.set(k, b); if (cache.size > 6) cache.delete(cache.keys().next().value);
        lastPrepMs = performance.now() - t0;
        if (tok !== prepToken) return;
        switchProc({ buf: b, speed: sp, ratio: r }); showPrep('');
      })
      .catch((err) => { if (tok === prepToken) showPrep('Could not prepare that speed: ' + err.message); });
  }
  let lastPrepMs = 0;
  function showPrep(t, busy) { const p = $('prep'); if (p.textContent !== t) p.textContent = t; p.classList.toggle('busy', !!busy); }
  function switchProc(p) {
    const wasPlaying = player.playing, at = currentPos(), cur = segNow();
    if (wasPlaying) stopSources();
    proc = p;
    if (wasPlaying) player.start(player.spec, at, cur);
  }

  // ---------------- player: a queue of segments scheduled ahead on the audio clock ----------------
  // a segment is a stretch of the ORIGINAL timeline [a, b); it plays from the processed copy at times / speed
  const SOFT_DEFAULT = 0.012, AHEAD = 0.5;   // 12 ms in/out on a playback gain only — the audio itself is never changed
  function fadeSec() { return S.softStart === false ? 0 : SOFT_DEFAULT; }

  const player = {
    playing: false, spec: null, gen: null, segs: [], nextAt: 0, endAt: null, timer: null, cur: null, log: [],
    start(spec, from, resume) {
      if (!S.buffer) return;
      audio(); if (ctx.state !== 'running') ctx.resume();
      stopSources();
      this.spec = spec; this.gen = segments(spec, from, resume); this.segs = []; this.endAt = null;
      this.nextAt = spec.live ? ctx.currentTime : (spec.at && spec.at > ctx.currentTime + 0.02 ? spec.at : ctx.currentTime + 0.06); this.playing = true;
      this.pump(); clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 40);
      uiPlaying();
    },
    pump() {
      if (!this.playing) return;
      const now = ctx.currentTime;
      while (this.endAt === null && this.nextAt < now + AHEAD) {
        const n = this.gen.next();
        if (n.done) { this.endAt = this.nextAt; break; }
        const sg = n.value;
        if (sg.b - sg.a < 0.01) continue;
        schedule(sg, this.nextAt);
        this.nextAt += (sg.b - sg.a) / proc.speed + (sg.gapAfter || 0);
      }
      this.segs = this.segs.filter((x) => x.end > now - 1);
      if (this.endAt !== null && now >= this.endAt) { this.stop(); S.pos = this.lastB != null ? Math.min(this.lastB, S.dur) : S.pos; draw(); }
    },
    stop() {
      if (!this.playing) return;
      S.pos = currentPos(); stopSources(); this.playing = false; clearInterval(this.timer); uiPlaying();
    },
  };
  function schedule(sg, when) {
    const tk = sg.take && hooks.takeSource ? hooks.takeSource(sg, proc.speed) : null;   // your take: {buf, off} lined up with the section
    const len = (sg.b - sg.a) / proc.speed;
    // each source has its own fade in/out and goes to its lane's bus (song or take), so each lane can be muted
    const startOn = (buf, off, bus, silent) => {
      const sx = ctx.createBufferSource(); sx.buffer = buf; const g = ctx.createGain(); sx.connect(g); g.connect(bus);
      if (silent) g.gain.value = 0;
      else {
        const fade0 = fadeSec();
        if (fade0 <= 0 || len < 0.004) { g.gain.setValueAtTime(1, when); player.lastFade = 0; }
        else {
          const f = Math.min(fade0, Math.max(0.003, len * 0.45));
          g.gain.setValueAtTime(0, when);
          g.gain.linearRampToValueAtTime(1, when + f);
          g.gain.setValueAtTime(1, Math.max(when + f, when + len - f));
          g.gain.linearRampToValueAtTime(0, when + len);
          player.lastFade = f;
        }
      }
      if (off < 0) sx.start(when - off, 0, Math.max(0.001, len + off));   // a take that starts a little after the section start
      else sx.start(when, Math.min(off, buf.duration - 0.001), len);
      return { sx, g };
    };
    const main = sg.take ? (tk ? startOn(tk.buf, tk.off, takeBus) : startOn(proc.buf, sg.a / proc.speed, takeBus, true))   // take not ready: keep the time, silent
      : startOn(proc.buf, sg.a / proc.speed, songBus);
    const other = hooks.both ? hooks.both(sg, proc.speed, proc.buf) : null;   // Play both: the record and your take together, lined up
    const two = other ? startOn(other.buf, other.off, other.take ? takeBus : songBus) : null;
    const rec = { src: main.sx, src2: two ? two.sx : null, g: main.g, when, len, end: when + len, a: sg.a, b: sg.b, label: sg.label, item: sg.item, rep: sg.rep, sec: sg.sec, take: sg.take ? sg.take.key : null, speed: proc.speed };
    player.segs.push(rec); player.lastB = sg.b;
    player.log.push({ when, a: sg.a, b: sg.b, label: sg.label, item: sg.item, rep: sg.rep, sec: sg.sec, take: sg.take ? sg.take.key : null, ready: !sg.take || !!tk, both: other ? { take: !!other.take, off: other.off, key: other.key || null } : null, mainOff: tk ? tk.off : sg.a / proc.speed, len, gap: sg.gapAfter || 0, speed: proc.speed }); if (player.log.length > 400) player.log.shift();
  }
  function stopSources() { player.segs.forEach((x) => { [x.src, x.src2].forEach((sx) => { if (!sx) return; try { sx.stop(); } catch (e) { /* not started */ } sx.disconnect(); }); }); player.segs = []; }
  function segNow() {
    if (!player.playing || !ctx) return null;
    const now = ctx.currentTime;
    let best = null;
    for (const x of player.segs) if (x.when <= now + 1e-4) best = x;
    return best;
  }
  function currentPos() {
    const x = segNow(); if (!x) return S.pos;
    const now = ctx.currentTime;
    if (now >= x.end) return x.b;   // in a gap
    return x.a + Math.max(0, now - x.when) * x.speed;
  }
  // segment generators
  const sectionList = () => S.sections.map((x, i) => ({ id: x.id, name: x.name, a: x.a, b: x.b, n: i + 1, on: x.on, reps: x.reps, inIcu: !!x.inIcu, hasDraft: !!x.draft, take: x.take || null }));
  const loopValid = () => S.loop.a !== null && S.loop.b !== null && S.loop.b - S.loop.a >= 0.05;
  function* segments(spec, from, resume) {
    if (spec.kind === 'playlist') {   // the ticked sections, top to bottom, each repeated, with the gap between plays
      let first = true;
      do {
        const items = sectionList().filter((x) => x.on && x.b - x.a >= 0.05);
        if (!items.length) return;
        let i0 = 0, r0 = 0;
        if (first && resume && resume.item !== undefined) { i0 = resume.item; r0 = resume.rep; }
        for (let i = i0; i < items.length; i++) {
          const sec = items[i];
          for (let r = i === i0 ? r0 : 0; r < sec.reps; r++) {
            const a = first && resume && i === i0 && r === r0 && from > sec.a && from < sec.b ? from : sec.a;
            first = false;
            yield { a, b: sec.b, gapAfter: S.gap, label: `${sec.n}: ${sec.name}${sec.reps > 1 ? ` (${r + 1}/${sec.reps})` : ''}`, item: i, rep: r, sec: sec.id, take: sec.take };
          }
        }
        first = false;
      } while (S.plLoop);
      return;
    }
    if (spec.kind === 'once') { yield { a: from, b: spec.b, label: spec.label }; return; }
    if (spec.kind === 'custom') { yield* spec.gen(from); return; }
    // free play: plays on to the end, but follows the loop whenever the loop is switched on
    let p = from;
    for (;;) {
      if (S.loop.on && loopValid()) {
        const a = S.loop.a, b = S.loop.b;
        const st = p >= a && p < b - 0.02 ? p : a;
        const sx = S.sel && secById(S.sel), tk = sx && sx.take && Math.abs(sx.a - a) < 1e-6 && Math.abs(sx.b - b) < 1e-6 ? sx.take : null;   // a take row selected: its loop plays your take
        yield { a: st, b, gapAfter: S.gap, label: tk ? `Loop · ${sx.name}` : 'Loop A–B', take: tk, sec: tk ? sx.id : undefined };
        p = a;
      } else {
        if (p >= S.dur - 0.01) return;
        // stop at the loop start if a loop might be switched on later? no: play to the end in one go
        yield { a: p, b: S.dur, label: 'Playing' };
        return;
      }
    }
  }
  function play(fromPos) {
    if (!S.buffer) return;
    const p = fromPos !== undefined ? fromPos : (S.pos >= S.dur - 0.02 ? 0 : S.pos);
    player.start({ kind: 'free' }, p);
  }
  function togglePlay() { if (window.__icu && window.__icu.consumeToggle && window.__icu.consumeToggle()) { draw(); return; } if (player.playing) player.stop(); else play(); draw(); }
  function seek(t) {
    t = clamp(t, 0, S.dur);
    if (player.playing) { const spec = player.spec; if (spec.kind === 'playlist') { player.stop(); S.pos = t; play(t); } else { player.start(spec.kind === 'once' ? { kind: 'free' } : spec, t); } }
    else S.pos = t;
    keepInView(t, true); draw();
  }

  // ---------------- note readout (YIN on what you hear) ----------------
  function yinPitch(buf, sr) {
    const n = buf.length, W = Math.floor(n / 2);
    const tauMin = Math.max(2, Math.floor(sr / 1500)), tauMax = Math.min(W - 2, Math.floor(sr / 60));
    let rms = 0; for (let i = 0; i < n; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / n);
    if (rms < 0.003) return null;
    const c = new Float32Array(tauMax + 2); c[0] = 1;
    let run = 0;
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let sum = 0; for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; sum += x * x; }
      run += sum; c[tau] = run ? sum * tau / run : 1;
    }
    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) if (c[t] < 0.12) { while (t < tauMax && c[t + 1] < c[t]) t++; tau = t; break; }
    if (tau < 0) { let best = Infinity; for (let t = tauMin; t <= tauMax; t++) if (c[t] < best) { best = c[t]; tau = t; } if (best > 0.3) return null; }
    const a = c[tau - 1], b = c[tau], g = c[tau + 1], den = a - 2 * b + g;
    const shift = den > 0 ? Math.max(-1, Math.min(1, 0.5 * (a - g) / den)) : 0;
    return { freq: sr / (tau + shift), clarity: 1 - b, rms };
  }
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const noteName = (midi) => NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  let nbuf = null, noteHist = [];
  function readNote() {
    if (!player.playing || !analyser) { setText('noteNow', '–'); return; }
    if (!nbuf) nbuf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(nbuf);
    const r = yinPitch(nbuf, ctx.sampleRate);
    if (!r) { noteHist = []; setText('noteNow', '–'); return; }
    noteHist.push(r.freq); if (noteHist.length > 3) noteHist.shift();
    const f = [...noteHist].sort((x, y) => x - y)[Math.floor(noteHist.length / 2)];
    const m = 69 + 12 * Math.log2(f / 440), n = Math.round(m), cents = Math.round((m - n) * 100);
    const shown = S.names === 'tenor' ? n + 14 : n;
    setText('noteNow', `${noteName(shown)} ${cents >= 0 ? '+' : '−'}${Math.abs(cents)}¢`);
  }
  setInterval(readNote, 120);
  function setText(id, t) { const e = $(id); if (e && e.textContent !== t) e.textContent = t; }

  // ---------------- loading audio ----------------
  function openAudioFile(file) {
    if (!file) return;
    setStatus(`Opening ${file.name}…`);
    const fr = new FileReader();
    fr.onload = () => {
      audio().decodeAudioData(fr.result.slice(0)).then((buf) => loaded(file.name, buf)).catch(() => setStatus(`Couldn't read ${file.name}: is it an MP3 or WAV?`, true));
    };
    fr.onerror = () => setStatus(`Couldn't open ${file.name}`, true);
    fr.readAsArrayBuffer(file);
  }
  function loaded(name, buf) {
    player.stop(); cache.clear(); prepToken++;
    S.name = name; S.buffer = buf; S.dur = buf.duration; S.sr = buf.sampleRate; S.chans = buf.numberOfChannels;
    S.pos = 0; S.loop = { a: null, b: null, on: false }; S.sections = []; S.sel = null; S.markFrom = null; S.nextId = 1; S.icu = null;
    // mono copy + min/max per block for drawing
    const n = buf.length, mono = new Float32Array(n);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buf.numberOfChannels; }
    const nb = Math.ceil(n / BLOCK), mn = new Float32Array(nb), mx = new Float32Array(nb);
    for (let b = 0; b < nb; b++) { let lo = 1, hi = -1; const e = Math.min(n, (b + 1) * BLOCK); for (let i = b * BLOCK; i < e; i++) { const v = mono[i]; if (v < lo) lo = v; if (v > hi) hi = v; } mn[b] = lo; mx[b] = hi; }
    S.mono = mono; S.peaksMin = mn; S.peaksMax = mx; makeMini();
    S.view = { t0: 0, span: S.dur };
    proc = { buf, speed: 1, ratio: 1 };
    const restored = restoreLocal();
    $('fileInfo').textContent = `${name} · ${fmt(S.dur)} · ${S.chans > 1 ? 'stereo' : 'mono'}`;
    $('fileInfo').title = `Loaded: ${name}, ${fmt2(S.dur)} long (played at ${S.sr} Hz), ${S.chans} channel${S.chans > 1 ? 's' : ''}. The file is only read, never changed.`;
    $('timeDur').textContent = fmt(S.dur);
    document.body.classList.add('has-song');
    $('heroHint').textContent = name;
    ['playBtn', 'homeBtn', 'saveBtn', 'loadBtn', 'markBtn', 'loopOn', 'setA', 'setB', 'loopClear', 'draftBtn', 'loopStep'].forEach((id) => { $(id).disabled = false; });
    syncAll(); resetLoopHist(); prepare(); draw();
    document.dispatchEvent(new Event('tx:loaded'));
    setStatus(restored ? 'Restored your sections, loop and settings for this song from last time' : 'Choices are kept automatically in this browser');
  }
  function setStatus(t, warn) { const e = $('autosaveNote'); e.textContent = t; e.classList.toggle('warn', !!warn); }

  // ---------------- sidecar: save / load / autosave ----------------
  const sideName = () => `${S.name}.sax.json`;
  function snapshot() {
    return {
      app: 'Transcribe Studio', version: 2,
      audio: { name: S.name, duration: +S.dur.toFixed(3), sampleRate: S.sr, channels: S.chans },
      speed: S.speed, semitones: S.semis, cents: S.cents, noteNames: S.names,
      loop: { a: S.loop.a, b: S.loop.b, on: S.loop.on, ...(S.loop.icu ? { icu: S.loop.icu } : {}) }, gap: S.gap,
      loopSnap: S.loopSnap !== false,
      softStart: S.softStart !== false,
      icu: S.icu || (S.loop && S.loop.icu) || undefined,
      sections: S.sections.map((x) => ({ id: x.id, name: x.name, start: +x.a.toFixed(3), end: +x.b.toFixed(3), inList: x.on, repeats: x.reps, ...(x.inIcu ? { inIcu: true } : { inIcu: false }), ...(x.draft ? { draft: x.draft } : {}), ...(x.take ? { take: { ...x.take, missing: undefined } } : {}) })),
      selected: S.sel, playlistRepeat: S.plLoop,
      savedAt: new Date().toISOString(),
    };
  }
  function apply(d) {
    if (!d || typeof d !== 'object') throw new Error('not a choices file');
    S.speed = clamp(+d.speed || 1, 0.25, 1.5); S.semis = clamp(Math.round(+d.semitones || 0), -12, 12); S.cents = clamp(Math.round(+d.cents || 0), -50, 50);
    S.names = d.noteNames === 'tenor' ? 'tenor' : 'concert';
    const L = d.loop || {}; S.loop = { a: L.a ?? null, b: L.b ?? null, on: !!L.on && L.a != null && L.b != null, icu: L.icu && typeof L.icu === 'object' ? L.icu : (d.icu && typeof d.icu === 'object' ? d.icu : null) };
    S.gap = +d.gap || 0;
    S.loopSnap = d.loopSnap !== false;
    S.softStart = d.softStart !== false;
    S.icu = (d.icu && typeof d.icu === 'object') ? d.icu : (S.loop.icu || null);
    if (Array.isArray(d.sections)) {
      S.sections = d.sections.filter((x) => isFinite(+x.start) && isFinite(+x.end)).map((x) => ({ id: String(x.id), name: String(x.name || 'Section'), a: clamp(+x.start, 0, S.dur), b: clamp(+x.end, 0, S.dur), on: x.inList !== false, reps: clamp(Math.round(+x.repeats || 1), 1, 50), inIcu: typeof x.inIcu === 'boolean' ? x.inIcu : x.icu === true, draft: x.draft && typeof x.draft === 'object' ? x.draft : null, take: x.take && typeof x.take === 'object' && x.take.key ? x.take : null })).filter((x) => x.b - x.a >= 0.05);
    } else {   // version 1 files: markers (each section ran to the next marker) and a playlist of them
      const ms = (d.markers || []).filter((m) => isFinite(+m.time)).map((m) => ({ id: String(m.id), t: clamp(+m.time, 0, S.dur), name: String(m.name || 'Section') })).sort((p, q) => p.t - q.t);
      const pl = d.playlist || [];
      S.sections = ms.map((m, i) => { const it = pl.find((p) => String(p.marker) === m.id); return { id: m.id, name: m.name, a: m.t, b: i + 1 < ms.length ? ms[i + 1].t : S.dur, on: pl.length ? !!it : true, reps: it ? clamp(Math.round(+it.repeats || 1), 1, 50) : 1, draft: null }; }).filter((x) => x.b - x.a >= 0.05);
    }
    S.nextId = 1 + S.sections.reduce((mx, m) => Math.max(mx, parseInt(String(m.id).replace(/\D/g, ''), 10) || 0), 0);
    S.sel = S.sections.some((x) => x.id === d.selected) ? d.selected : null; S.markFrom = null;
    S.plLoop = !!d.playlistRepeat;
    migrateIcuChunks(d);
    resetLoopHist();
    if ($('loopSnap')) $('loopSnap').checked = S.loopSnap !== false;
    if ($('softStart')) $('softStart').checked = S.softStart !== false;
  }
  const localKey = () => `transcribe-studio:${S.name}|${S.dur.toFixed(2)}`;
  let saveTimer = null;
  // ---- loop history for ↶ Undo last loop change (A/B only, last 20 changes, including drags) ----
  let LH = [], LC = null;
  const loopKey = (L) => `${L.a}|${L.b}`;
  function syncUndo() { const u = $('loopUndo'); if (u) { u.disabled = !LH.length; u.title = LH.length ? `Undo last loop change (back to ${LH[LH.length - 1].a === null ? 'no loop' : `A ${fmt2(LH[LH.length - 1].a)} · B ${LH[LH.length - 1].b === null ? '–' : fmt2(LH[LH.length - 1].b)}`}). ${LH.length} step${LH.length > 1 ? 's' : ''} kept` : 'Undo last loop change (nothing to undo yet)'; } }
  function noteLoop() { const cur = { ...S.loop }; if (LC && loopKey(LC) !== loopKey(cur)) { LH.push(LC); if (LH.length > 20) LH.shift(); } LC = cur; syncUndo(); }
  function resetLoopHist() { LH = []; LC = { ...S.loop }; syncUndo(); }
  function undoLoop() {
    const L = LH.pop(); if (!L) return;
    S.loop = { ...L }; LC = { ...L }; syncLoop(); draw(); changed(); syncUndo();
    if (typeof liveLoopPlay === 'function') liveLoopPlay();
    setStatus(L.a === null ? 'Loop change undone (no loop now)' : `Loop change undone: A ${fmt2(L.a)} · B ${L.b === null ? '–' : fmt2(L.b)}`);
  }
  function changed() { noteLoop(); clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { if (S.name) localStorage.setItem(localKey(), JSON.stringify(snapshot())); } catch (e) { /* storage full or blocked */ } }, 400); }
  function restoreLocal() { try { const t = localStorage.getItem(localKey()); if (!t) return false; apply(JSON.parse(t)); return true; } catch (e) { return false; } }
  function saveSidecar() {
    if (!S.name) return;
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = sideName();
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setStatus(`Saved ${sideName()}: keep it next to the song`);
  }
  function loadSidecar(file) {
    if (!file) return;
    if (!S.buffer) { setStatus('Open the song first, then load its choices file', true); return; }
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const d = JSON.parse(fr.result);
        const au = d.audio || {}, sameName = au.name === S.name, sameLen = Math.abs((+au.duration || 0) - S.dur) < 0.05;
        player.stop(); apply(d); syncAll(); prepare(); draw(); changed();
        setStatus(sameName && sameLen ? `Loaded choices from ${file.name}` : `Loaded ${file.name}, but it was saved for “${au.name || '?'}” (${fmt(+au.duration || 0)}): check the sections line up`, !(sameName && sameLen));
      } catch (e) { setStatus(`${file.name} isn't a choices file this app can read`, true); }
    };
    fr.readAsText(file);
  }

  // ---------------- sections: one ordered list, which is also the playlist ----------------
  const SEC_COLS = ['#6FC9D2', '#E8B04B', '#E58A73', '#8FBF7A', '#B39DDB', '#F2C14E', '#7FB3D5', '#D98CB3'];
  const colOf = (i) => SEC_COLS[i % SEC_COLS.length];
  const secById = (id) => S.sections.find((x) => x.id === id);
  const nearT = (a, b) => Math.abs(a - b) < 0.02;
  // Older sidecars stored ICU as even/tapped splits of one A–B loop. Turn those chunks into ordinary sections and tick them for ICU.
  function migrateIcuChunks(d) {
    const raw = (d && d.icu && typeof d.icu === 'object') ? d.icu : (d && d.loop && d.loop.icu && typeof d.loop.icu === 'object' ? d.loop.icu : null);
    if (!raw) return;
    const already = Array.isArray(d && d.sections) && d.sections.some((x) => typeof x.inIcu === 'boolean');
    if (already) return;   // new-format file: the ticks are already set
    const L = S.loop;
    const hasGeom = (Array.isArray(raw.splits) && raw.splits.length) || (raw.n >= 2 && L && L.a != null && L.b != null);
    if (hasGeom && L && L.a != null && L.b != null && L.b - L.a >= 0.1) {
      const cuts = [L.a];
      if (Array.isArray(raw.splits) && raw.splits.length) {
        raw.splits.map(Number).filter((t) => isFinite(t) && t > L.a + 0.04 && t < L.b - 0.04).sort((a, b) => a - b).forEach((t) => { if (t - cuts[cuts.length - 1] >= 0.05) cuts.push(t); });
      } else {
        const n = Math.max(2, Math.min(12, Math.round(+raw.n || 4)));
        for (let i = 1; i < n; i++) cuts.push(L.a + (L.b - L.a) * i / n);
      }
      if (L.b - cuts[cuts.length - 1] < 0.05 && cuts.length > 1) cuts.pop();
      cuts.push(L.b);
      const ranges = [];
      for (let i = 0; i < cuts.length - 1; i++) ranges.push({ a: cuts[i], b: cuts[i + 1] });
      const matchAll = ranges.every((r) => S.sections.some((s) => !s.take && nearT(s.a, r.a) && nearT(s.b, r.b)));
      if (matchAll) {
        ranges.forEach((r) => { const s = S.sections.find((x) => !x.take && nearT(x.a, r.a) && nearT(x.b, r.b)); if (s) s.inIcu = true; });
      } else {
        const parent = S.sections.filter((s) => !s.take && nearT(s.a, L.a) && nearT(s.b, L.b));
        const inside = S.sections.filter((s) => !s.take && s.a >= L.a - 0.02 && s.b <= L.b + 0.02);
        if (inside.length <= parent.length) {   // only the whole loop (or nothing): replace with chunk sections
          const keepOn = parent[0] ? parent[0].on : true;
          S.sections = S.sections.filter((s) => !parent.includes(s));
          ranges.forEach((r, i) => {
            const exist = S.sections.find((s) => !s.take && nearT(s.a, r.a) && nearT(s.b, r.b));
            if (exist) exist.inIcu = true;
            else {
              const id = 's' + S.nextId++;
              S.sections.push({ id, name: 'Section ' + (S.sections.filter((x) => !x.take).length + 1), a: r.a, b: r.b, on: keepOn, reps: 1, inIcu: true, draft: null, take: null });
            }
          });
        } else {
          inside.forEach((s) => { s.inIcu = true; });
        }
      }
    }
    if (S.icu && typeof S.icu === 'object' && 'splits' in S.icu) { const c = { ...S.icu }; delete c.splits; delete c.n; S.icu = c; }
    if (S.loop && S.loop.icu && typeof S.loop.icu === 'object') { const c = { ...S.loop.icu }; delete c.splits; delete c.n; S.loop.icu = c; }
  }
  // a small picture of the whole song, used behind each row's "where is it" strip
  let miniUrl = '';
  function makeMini() {
    const c = document.createElement('canvas'); c.width = 240; c.height = 24; const g = c.getContext('2d');
    const nb = S.peaksMax.length, per = nb / c.width;
    g.fillStyle = 'rgba(240,235,220,.38)';
    for (let x = 0; x < c.width; x++) { let lo = 0, hi = 0; for (let b = Math.floor(x * per); b < Math.floor((x + 1) * per); b++) { lo = Math.min(lo, S.peaksMin[b]); hi = Math.max(hi, S.peaksMax[b]); } const y0 = 12 - hi * 11, y1 = 12 - lo * 11; g.fillRect(x, y0, 1, Math.max(1, y1 - y0)); }
    miniUrl = c.toDataURL();
  }
  function addSection(a, b, name) {
    if (!S.buffer) return null;
    a = clamp(a, 0, S.dur); b = clamp(b, 0, S.dur); if (b - a < 0.05) return null;
    const id = 's' + S.nextId++;
    S.sections.push({ id, name: name || `Section ${S.sections.length + 1}`, a, b, on: true, reps: 1, inIcu: true, draft: null, take: null });
    syncSections(); draw(); changed();
    return id;
  }
  // M: first press marks a start; each press after that ends a section there and starts the next
  function markAt(t) {
    if (!S.buffer) return;
    if (S.markFrom === null || t <= S.markFrom + 0.3) { S.markFrom = t; setStatus(`Section start marked at ${fmt2(t)}: press M again where it ends`); draw(); return; }
    const id = addSection(S.markFrom, t); S.markFrom = t;
    if (id) setStatus(`Made “${secById(id).name}” (${fmt2(secById(id).a)}–${fmt2(t)}); the next one starts here`);
    draw();
  }
  function selectSection(id, opts = {}) {
    const x = secById(id); if (!x) return;
    S.sel = id; S.loop = { a: x.a, b: x.b, on: true, icu: S.icu || S.loop.icu || null }; syncLoop(); fitView(x.a, x.b);
    if (opts.play || (player.playing && player.spec.kind === 'free')) player.start({ kind: 'free' }, x.a);
    else if (!player.playing) S.pos = x.a;
    syncSections(); draw(); changed();
    document.dispatchEvent(new CustomEvent('tx:section', { detail: { id } }));
  }
  function delSection(id, ask = true) {
    const x = secById(id); if (!x) return;
    if (ask && !window.confirm(`Delete ${x.take ? 'your take' : 'section'} ${S.sections.indexOf(x) + 1}, “${x.name}”${x.draft ? ' and its stored draft' : ''}? ${x.take ? `Its recording is removed from this browser (a ${x.take.file} you saved stays).` : 'The song itself isn\'t touched.'}`)) return;
    S.sections = S.sections.filter((y) => y !== x); if (S.sel === id) S.sel = null;
    if (x.take) document.dispatchEvent(new CustomEvent('tx:untake', { detail: { key: x.take.key } }));
    syncSections(); draw(); changed();
  }
  function dupSection(id) {
    const x = secById(id); if (!x) return;
    const c = { ...x, id: 's' + S.nextId++, name: x.name + ' (copy)', draft: x.draft ? JSON.parse(JSON.stringify(x.draft)) : null, take: x.take ? { ...x.take } : null };
    S.sections.splice(S.sections.indexOf(x) + 1, 0, c); syncSections(); draw(); changed(); return c.id;
  }
  function moveSection(from, to) {
    if (from === to || from < 0 || from >= S.sections.length) return;
    to = clamp(to, 0, S.sections.length - 1);
    const [x] = S.sections.splice(from, 1); S.sections.splice(to, 0, x); syncSections(); draw(); changed();
  }
  function storeDraft(id, d) { const x = secById(id); if (!x) return; x.draft = d; syncSections(); changed(); }
  function playSection(id, loop) {
    const x = secById(id); if (!x) return;
    if (loop) selectSection(id, { play: true });
    else player.start({ kind: 'once', b: x.b, label: x.name }, x.a);
    draw();
  }
  const listLen = () => sectionList().filter((x) => x.on).reduce((t, x) => t + x.reps * ((x.b - x.a) / S.speed + S.gap), 0);
  function syncSections() {
    const ol = $('secList'), secs = sectionList();
    $('secEmpty').hidden = secs.length > 0;
    const ticked = secs.filter((x) => x.on).length;
    $('plPlayBtn').disabled = !ticked;
    setText('plSum', secs.length ? `${ticked} of ${secs.length} ticked · ${fmt(listLen())}` : '');
    // rebuild only when the list changes shape; keep focus in a name box while typing
    const sig = secs.map((x) => [x.id, x.a.toFixed(3), x.b.toFixed(3), x.on, x.reps, x.inIcu ? 1 : 0, x.hasDraft, x.take ? x.take.key + (x.take.missing ? '!' : '') : ''].join(':')).join('|') + '#' + miniUrl.length + (document.body.classList.contains('icu-on') ? '#icu' : '');
    if (ol.dataset.sig !== sig) {
      ol.dataset.sig = sig; ol.innerHTML = '';
      secs.forEach((x, i) => {
        const li = document.createElement('li'); li.dataset.id = x.id; li.className = 'sec-item' + (x.take ? ' take-row' : '') + (x.take && x.take.missing ? ' missing' : ''); li.draggable = true;
        const L = (x.a / S.dur * 100).toFixed(2), W = Math.max(0.6, (x.b - x.a) / S.dur * 100).toFixed(2), C = x.take ? '#F0643C' : colOf(i);
        let reps = ''; for (let r = 1; r <= 8; r++) reps += `<option value="${r}"${r === x.reps ? ' selected' : ''}>×${r}</option>`;
        if (x.reps > 8) reps += `<option value="${x.reps}" selected>×${x.reps}</option>`;
        li.innerHTML = `<div class="r1"><span class="grip" title="Drag to change the order">⋮⋮</span>`
          + `<span class="sn" style="--c:${x.take ? '#F0643C' : colOf(i)}" title="${x.take ? 'Your take' : 'Section'} ${i + 1}${i < 9 ? `: press ${i + 1} to loop it` : ''}">${i + 1}:</span>`
          + (x.take ? `<span class="mic" title="${x.take.missing ? `Your recording ${x.take.file} isn't in this browser: use Load… to bring the file back` : `Your own recording (${x.take.file}), lined up with ${fmt2(x.a)}–${fmt2(x.b)} of the song. It plays instead of the song when this row plays`}">🎤</span>` : '')
          + `<input type="checkbox" class="on"${x.on ? ' checked' : ''} title="Tick to include this section when you press Play list" aria-label="Include in the list">`
          + (x.take ? '' : `<label class="icu-tick" title="Tick to include this section in the interleaved click-up (list order). Only used when Use interleaved click-up is on."><input type="checkbox" class="icu"${x.inIcu ? ' checked' : ''} aria-label="Include in interleaved click-up"><span>ICU</span></label>`)
          + `<input class="nm" value="" aria-label="Section name" title="Name this section (e.g. Head, Solo chorus 1, Bridge)">`
          + (x.hasDraft ? `<span class="dr" title="This section has Draft notes stored with it: click the row to see them">♪</span>` : '')

          + `<select class="reps" title="How many times to play this section in the list before moving on" aria-label="Repeats">${reps}</select></div>`
          + `<div class="r2"><span class="mini" style="background-image:url(${miniUrl})" title="Where this section sits in the whole song (${fmt2(x.a)} – ${fmt2(x.b)})"><i style="left:${L}%;width:${W}%;--c:${C}"></i></span>`
          + `<span class="tm" title="Start – end (${(x.b - x.a).toFixed(2)} s long)">${fmt(x.a)}–${fmt(x.b)}</span>`
          + `<button type="button" class="ib" data-act="up" title="Move up the list"${i === 0 ? ' disabled' : ''}>↑</button>`
          + `<button type="button" class="ib" data-act="down" title="Move down the list"${i === secs.length - 1 ? ' disabled' : ''}>↓</button>`
          + `<button type="button" class="ib" data-act="dup" title="Duplicate this section (a copy goes just below it)">⧉</button>`
          + `<button type="button" class="ib del" data-act="del" title="Delete this section (asks first)">×</button></div>`;
        li.querySelector('.nm').value = x.name;
        ol.appendChild(li);
      });
    } else secs.forEach((x) => { const inp = ol.querySelector(`[data-id="${x.id}"] .nm`); if (inp && document.activeElement !== inp && inp.value !== x.name) inp.value = x.name; });
    markRows(); document.dispatchEvent(new Event('tx:synced'));
  }
  // highlight the selected row, and the row playing in the list
  function markRows() {
    const cur = player.playing && player.spec && (player.spec.kind === 'playlist' || player.spec.icu) ? segNow() : null;
    const extra = (window.__icu && window.__icu.currentIds) ? window.__icu.currentIds() : [];
    const playingIds = new Set(extra);
    if (cur && cur.sec) playingIds.add(cur.sec);
    const playingId = cur && cur.sec || extra[0] || null;
    [...$('secList').children].forEach((li) => { li.classList.toggle('sel', li.dataset.id === S.sel); li.classList.toggle('now', playingIds.has(li.dataset.id)); });
    if (playingId && playingId !== markRows.last) { const li = $('secList').querySelector(`[data-id="${playingId}"]`); if (li) li.scrollIntoView({ block: 'nearest' }); }
    markRows.last = playingId;
  }
  $('secList').addEventListener('input', (e) => {
    const li = e.target.closest('li'); if (!li || !e.target.classList.contains('nm')) return;
    const x = secById(li.dataset.id); if (x) { x.name = e.target.value || 'Section'; draw(); changed(); }
  });
  $('secList').addEventListener('change', (e) => {
    const li = e.target.closest('li'), x = li && secById(li.dataset.id); if (!x) return;
    if (e.target.classList.contains('on')) { x.on = e.target.checked; syncSections(); changed(); }
    else if (e.target.classList.contains('icu')) { x.inIcu = e.target.checked; syncSections(); changed(); if (window.__icu && window.__icu.sync) window.__icu.sync({ join: true }); }
    else if (e.target.classList.contains('reps')) { x.reps = clamp(+e.target.value || 1, 1, 50); syncSections(); changed(); }
  });
  $('secList').addEventListener('click', (e) => {
    const li = e.target.closest('li'); if (!li) return;
    const id = li.dataset.id, act = e.target.closest('[data-act]') ? e.target.closest('[data-act]').dataset.act : null, i = S.sections.findIndex((x) => x.id === id);
    if (act === 'up') moveSection(i, i - 1);
    else if (act === 'down') moveSection(i, i + 1);
    else if (act === 'dup') dupSection(id);
    else if (act === 'del') delSection(id);
    else if (!e.target.closest('input, select, button')) selectSection(id);
  });
  // drag to reorder
  let dragI = null;
  const rows = () => [...$('secList').children];
  $('secList').addEventListener('dragstart', (e) => { const li = e.target.closest('li'); if (!li || e.target.closest('input, select')) { e.preventDefault(); return; } dragI = rows().indexOf(li); li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragI)); } catch (er) { /* */ } });
  $('secList').addEventListener('dragend', (e) => { const li = e.target.closest('li'); if (li) li.classList.remove('dragging'); rows().forEach((x) => x.classList.remove('over-top', 'over-bot')); dragI = null; });
  $('secList').addEventListener('dragover', (e) => {
    if (dragI === null) return; e.preventDefault();
    const li = e.target.closest('li'); rows().forEach((x) => x.classList.remove('over-top', 'over-bot'));
    if (li) { const r = li.getBoundingClientRect(); li.classList.add(e.clientY < r.top + r.height / 2 ? 'over-top' : 'over-bot'); }
  });
  $('secList').addEventListener('drop', (e) => {
    if (dragI === null) return; e.preventDefault(); e.stopPropagation();
    const li = e.target.closest('li'); let to = S.sections.length;
    if (li) { const r = li.getBoundingClientRect(); to = rows().indexOf(li) + (e.clientY < r.top + r.height / 2 ? 0 : 1); }
    if (to > dragI) to--; const from = dragI; dragI = null; moveSection(from, to);
  });
  function playPlaylist() { if (!S.sections.some((x) => x.on)) return; player.start({ kind: 'playlist' }, 0); draw(); }

  // ---------------- controls ----------------
  function syncLoop() {
    const L = S.loop;
    $('loopOn').checked = L.on;
    setText('aVal', L.a === null ? '–' : fmt2(L.a)); setText('bVal', L.b === null ? '–' : fmt2(L.b));
    document.querySelectorAll('.nudge').forEach((b) => { b.disabled = (b.dataset.edge === 'a' ? L.a : L.b) === null; });
    $('loopToSec').disabled = !loopValid(); $('secFromLoop').disabled = !loopValid();
    if ($('loopSnap') && document.activeElement !== $('loopSnap')) $('loopSnap').checked = S.loopSnap !== false;
    syncStep();
    if (window.__icu && window.__icu.sync) window.__icu.sync();
  }
  function syncSpeed() {
    $('speed').value = Math.round(S.speed * 100); setText('speedVal', Math.round(S.speed * 100) + '%');
    document.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('on', +b.dataset.speed === Math.round(S.speed * 100)));
    $('semi').value = S.semis; $('cents').value = S.cents; $('names').value = S.names; $('gap').value = String(S.gap); $('plLoop').checked = S.plLoop;
  }
  function syncAll() { syncSpeed(); syncLoop(); syncSections(); }
  function setLoopEdge(edge, t) {
    t = clamp(t, 0, S.dur);
    S.loop[edge] = t;
    if (S.loop.a !== null && S.loop.b !== null && S.loop.a > S.loop.b) { const x = S.loop.a; S.loop.a = S.loop.b; S.loop.b = x; }
    if (loopValid() && edge === 'b') S.loop.on = true;
    syncLoop(); draw(); changed();
    if (typeof liveLoopPlay === 'function') liveLoopPlay();
  }
  // ---- Step: how far ◀ ▶ (and Alt/Ctrl + ← →) move A or B ----
  function tempoNow() {   // beats per minute from a draft: the section the loop sits in, the selected one, or the last Draft notes run
    const L = S.loop, mid = L.a !== null && L.b !== null ? (L.a + L.b) / 2 : (L.a ?? L.b);
    const ok = (d) => d && +d.bpm > 20 && +d.bpm < 400 ? +d.bpm : null;
    const inSec = mid !== null && S.sections.find((x) => x.draft && mid >= x.a && mid <= x.b);
    const sel = S.sel && secById(S.sel);
    return ok(inSec && inSec.draft) || ok(sel && sel.draft) || (window.__draft && ok(window.__draft.D)) || null;
  }
  function syncStep() {
    const sel = $('loopStep'); if (!sel) return;
    const bpm = tempoNow();
    [...sel.options].forEach((o) => {
      if (o.value !== 'beat' && o.value !== 'bar') return;
      o.disabled = !bpm;
      const n = o.value === 'beat' ? 1 : 4;
      o.textContent = o.value === 'beat' ? '1 beat' : '1 bar';
      o.title = bpm ? `${o.textContent} = ${(n * 60 / bpm).toFixed(3)} s at ${Math.round(bpm * 10) / 10} BPM (from Draft notes${o.value === 'bar' ? ', 4 beats to the bar' : ''})` : 'Needs the tempo: run ♪ Draft notes on this passage first';
    });
    if (!bpm && (sel.value === 'beat' || sel.value === 'bar')) sel.value = '0.1';
    sel.title = `How far ◀ ▶ move A or B (also Alt + ← → for A, Ctrl + ← → for B; hold Shift for a fine 0.01 s step).${bpm ? ` Tempo ${Math.round(bpm * 10) / 10} BPM.` : ' 1 beat / 1 bar need the tempo: run ♪ Draft notes first.'}`;
  }
  function stepSize() { const v = $('loopStep') ? $('loopStep').value : '0.1', bpm = tempoNow(); if (v === 'beat' && bpm) return 60 / bpm; if (v === 'bar' && bpm) return 240 / bpm; return +v || 0.1; }
  function nudge(edge, dir, fine) {
    if (S.loop[edge] === null) return;
    const d = fine ? 0.01 : stepSize(), L = S.loop, other = edge === 'a' ? L.b : L.a;
    let t = Math.round((L[edge] + dir * d) * 1e6) / 1e6;
    t = clamp(t, 0, S.dur);
    if (other !== null) t = edge === 'a' ? Math.min(t, other - 0.05) : Math.max(t, other + 0.05);   // keep at least 50 ms
    t = Math.round(clamp(t, 0, S.dur) * 1e6) / 1e6;
    if (Math.abs(t - L[edge]) < 1e-9) return;
    setLoopEdge(edge, t);
  }
  function setSpeed(v) { S.speed = clamp(Math.round(v * 100) / 100, 0.25, 1.5); syncSpeed(); changed(); clearTimeout(setSpeed.t); setSpeed.t = setTimeout(prepare, 250); }
  function setPitch() { S.semis = clamp(Math.round(+$('semi').value || 0), -12, 12); S.cents = clamp(Math.round(+$('cents').value || 0), -50, 50); syncSpeed(); changed(); clearTimeout(setSpeed.t); setSpeed.t = setTimeout(prepare, 300); }

  $('openBtn').addEventListener('click', () => $('audioFile').click());
  $('audioFile').addEventListener('change', (e) => { openAudioFile(e.target.files[0]); e.target.value = ''; });
  $('saveBtn').addEventListener('click', saveSidecar);
  $('loadBtn').addEventListener('click', () => $('sideFile').click());
  $('sideFile').addEventListener('change', (e) => { loadSidecar(e.target.files[0]); e.target.value = ''; });
  $('playBtn').addEventListener('click', togglePlay);
  $('homeBtn').addEventListener('click', () => seek(S.loop.on && loopValid() ? S.loop.a : 0));
  $('markBtn').addEventListener('click', () => markAt(currentPos()));
  $('plPlayBtn').addEventListener('click', playPlaylist);
  $('plLoop').addEventListener('change', (e) => { S.plLoop = e.target.checked; changed(); });
  $('speed').addEventListener('input', (e) => setSpeed(+e.target.value / 100));
  document.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => setSpeed(+b.dataset.speed / 100)));
  $('semi').addEventListener('change', setPitch); $('cents').addEventListener('change', setPitch);
  $('pitchReset').addEventListener('click', () => { $('semi').value = 0; $('cents').value = 0; setPitch(); });
  $('names').addEventListener('change', (e) => { S.names = e.target.value; changed(); });
  $('loopOn').addEventListener('change', (e) => {
    if (e.target.checked && !loopValid()) { e.target.checked = false; setStatus('Set A and B first (or drag across the waveform)', true); return; }
    S.loop.on = e.target.checked; changed(); draw();
    if (player.playing && player.spec.kind === 'free') player.start({ kind: 'free' }, currentPos());
  });
  $('setA').addEventListener('click', () => setLoopEdge('a', currentPos()));
  $('setB').addEventListener('click', () => setLoopEdge('b', currentPos()));
  document.querySelectorAll('.nudge').forEach((b) => b.addEventListener('click', (e) => nudge(b.dataset.edge, +b.dataset.d, e.shiftKey)));
  $('gap').addEventListener('change', (e) => { S.gap = +e.target.value; changed(); });
  $('loopClear').addEventListener('click', () => { S.loop = { a: null, b: null, on: false, icu: S.loop.icu }; syncLoop(); draw(); changed(); });
  if ($('loopSnap')) {
    $('loopSnap').checked = S.loopSnap !== false;
    $('loopSnap').addEventListener('change', () => { S.loopSnap = $('loopSnap').checked; changed(); });
  }
  if ($('softStart')) {
    $('softStart').checked = S.softStart !== false;
    $('softStart').addEventListener('change', () => { S.softStart = $('softStart').checked; changed(); });
  }
  $('loopUndo').addEventListener('click', undoLoop);
  $('loopStep').addEventListener('focus', syncStep); $('loopStep').addEventListener('pointerdown', syncStep);
  $('loopStep').addEventListener('change', (e) => { e.target.blur(); });
  const fromLoop = () => { if (!loopValid()) return; const id = addSection(S.loop.a, S.loop.b); if (id) { S.sel = id; syncSections(); setStatus(`Kept the loop as “${secById(id).name}”: rename it in the list`); } };
  $('loopToSec').addEventListener('click', fromLoop);
  $('secFromLoop').addEventListener('click', fromLoop);
  $('follow').addEventListener('change', (e) => { S.follow = e.target.checked; });
  // keyboard help
  const kh = $('keysHelp');
  $('keysBtn').addEventListener('click', () => kh.showModal());
  kh.querySelector('.ch-close').addEventListener('click', () => kh.close());
  kh.addEventListener('click', (e) => { if (e.target === kh) kh.close(); });

  // ---------------- waveform views ----------------
  const ov = $('ov'), dv = $('dv');
  const DPR = () => Math.max(1, Math.round(window.devicePixelRatio || 1));
  function fitCanvas(c) { const r = c.getBoundingClientRect(), d = DPR(), w = Math.max(10, Math.round(r.width * d)), h = Math.max(10, Math.round(r.height * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return { w, h, d }; }
  // zoom slider: 0 = whole song, 1000 = 0.5 s
  const MINSPAN = 0.5;
  const spanFromZoom = (z) => S.dur <= MINSPAN ? S.dur : S.dur * Math.pow(MINSPAN / S.dur, z / 1000);
  const zoomFromSpan = (sp) => S.dur <= MINSPAN ? 0 : Math.round(1000 * Math.log(sp / S.dur) / Math.log(MINSPAN / S.dur));
  function setView(t0, span) { span = clamp(span, Math.min(MINSPAN, S.dur), S.dur); t0 = clamp(t0, 0, Math.max(0, S.dur - span)); S.view = { t0, span }; $('zoom').value = zoomFromSpan(span); draw(); }
  function fitView(a, b) { const pad = (b - a) * 0.06; setView(a - pad, b - a + 2 * pad); }
  function keepInView(t, centre) { const v = S.view; if (t < v.t0 || t > v.t0 + v.span) setView(centre ? t - v.span / 2 : t - v.span * 0.05, v.span); }
  $('zoom').addEventListener('input', (e) => { const p = currentPos(), sp = spanFromZoom(+e.target.value); setView(p - sp / 2, sp); });
  $('zoomIn').addEventListener('click', () => zoomBy(0.5));
  $('zoomOut').addEventListener('click', () => zoomBy(2));
  $('zoomLoop').addEventListener('click', () => {
    const s = icuMode() && icuSpan();
    if (s && s.b - s.a >= 0.05) fitView(s.a, s.b);
    else if (loopValid()) fitView(S.loop.a, S.loop.b);
    else setView(0, S.dur);
  });
  function zoomBy(f, at) { const v = S.view, c = at !== undefined ? at : currentPos(); const sp = clamp(v.span * f, Math.min(MINSPAN, S.dur), S.dur); const rel = (c - v.t0) / v.span; setView(c - rel * sp, sp); }

  function drawWave(g, w, h, t0, t1, col, src, k = 1, c = 0) {
    src = src || { mono: S.mono, sr: S.sr, pmin: S.peaksMin, pmax: S.peaksMax };
    if (!src.mono) return;
    const M = src.mono, PN = src.pmin, PX = src.pmax, sr = src.sr;
    const n = M.length, spp = (t1 - t0) * k * sr / w, base = (k * t0 + c) * sr, mid = h / 2, amp = h / 2 * 0.92;
    g.fillStyle = col; g.beginPath();
    for (let x = 0; x < w; x++) {
      const s0 = Math.floor(base + x * spp), s1 = Math.max(s0 + 1, Math.floor(base + (x + 1) * spp));
      if (s1 <= 0 || s0 >= n) continue;
      let lo = 1, hi = -1;
      if (spp >= BLOCK * 2) { for (let b = Math.floor(Math.max(0, s0) / BLOCK); b < Math.min(PN.length, Math.ceil(s1 / BLOCK)); b++) { if (PN[b] < lo) lo = PN[b]; if (PX[b] > hi) hi = PX[b]; } }
      else for (let i = Math.max(0, s0); i < Math.min(n, s1); i++) { const v = M[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi < lo) continue;
      const y0 = mid - hi * amp, y1 = mid - lo * amp;
      g.rect(x, y0, 1, Math.max(1, y1 - y0));
    }
    g.fill();
  }
  function niceStep(span, px) { const target = span / Math.max(2, px / 90); const steps = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]; return steps.find((s) => s >= target) || 600; }
  let raf = 0;
  function draw() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
  function render() {
    const pos = currentPos();
    setText('timeNow', fmt(pos));
    // overview
    {
      const { w, h, d } = fitCanvas(ov), g = ov.getContext('2d');
      g.clearRect(0, 0, w, h);
      if (S.buffer) {
        const X = (t) => t / S.dur * w;
        sectionList().forEach((s, i) => { g.fillStyle = colOf(i) + '55'; g.fillRect(X(s.a), 0, X(s.b) - X(s.a), h); });
        if (loopValid() && !hideLoopOverlay()) { g.fillStyle = S.loop.on ? 'rgba(62,174,72,.30)' : 'rgba(62,174,72,.14)'; g.fillRect(X(S.loop.a), 0, X(S.loop.b) - X(S.loop.a), h); }
        if (window.__icu && window.__icu.paint) window.__icu.paint(g, X, 0, h, 0, S.dur, 'ov');
        paintIcuHandles(g, X, 0, h, 0, S.dur, d);
        drawWave(g, w, h, 0, S.dur, '#2b2a26');
        g.strokeStyle = '#141413'; g.lineWidth = 1 * d; g.strokeRect(X(S.view.t0) + 0.5, 0.5, Math.max(2, X(S.view.t0 + S.view.span) - X(S.view.t0)) - 1, h - 1);
        g.fillStyle = '#E03A28'; g.fillRect(Math.round(X(pos)) - d, 0, 2 * d, h);
      }
    }
    // detail
    {
      const { w, h, d } = fitCanvas(dv), g = dv.getContext('2d');
      g.clearRect(0, 0, w, h);
      if (!S.buffer) return;
      if (player.playing && S.follow && !waveDrag) { const v = S.view; if (pos > v.t0 + v.span * 0.92 || pos < v.t0) { S.view.t0 = clamp(pos - v.span * 0.08, 0, Math.max(0, S.dur - v.span)); } }
      const { t0, span } = S.view, t1 = t0 + span, X = (t) => (t - t0) / span * w;
      const flagH = Math.round(16 * d), rulerH = Math.round(14 * d), wy = flagH, wh = h - flagH - rulerH;
      // sections
      const secs = sectionList();
      secs.forEach((s, i) => { if (s.b < t0 || s.a > t1) return; g.fillStyle = colOf(i) + '38'; g.fillRect(X(s.a), wy, X(s.b) - X(s.a), wh); });
      // loop (hidden in ICU when it sits on the ticked group, so only the sections show)
      if (!hideLoopOverlay() && (S.loop.a !== null || S.loop.b !== null)) {
        const a = S.loop.a ?? S.loop.b, b = S.loop.b ?? S.loop.a;
        g.fillStyle = S.loop.on ? 'rgba(62,174,72,.26)' : 'rgba(62,174,72,.12)'; g.fillRect(X(a), wy, X(b) - X(a), wh);
        g.fillStyle = '#2E8A37';
        [['A', S.loop.a], ['B', S.loop.b]].forEach(([nm, t]) => { if (t === null) return; const x = Math.round(X(t)); g.fillRect(x - d, wy, 2 * d, wh); g.font = `700 ${11 * d}px 'Archivo Narrow', sans-serif`; g.fillText(nm, x + (nm === 'A' ? 3 * d : -10 * d), wy + wh - 4 * d); });
      }
      if (window.__icu && window.__icu.paint) window.__icu.paint(g, X, wy, wh, t0, t1, 'dv', d);
      paintIcuHandles(g, X, wy, wh, t0, t1, d);
      // waveform
      g.save(); g.translate(0, wy); drawWave(g, w, wh, t0, t1, '#1d1c19'); g.restore();
      g.fillStyle = 'rgba(20,20,19,.25)'; g.fillRect(0, wy + wh / 2, w, d);
      // marker flags
      g.font = `700 ${10.5 * d}px 'Archivo Narrow', sans-serif`;
      secs.forEach((s, i) => {
        if (s.take || s.a < t0 - span * 0.3 || s.a > t1) return;   // takes share their section's flag
        const x = Math.round(X(s.a));
        g.fillStyle = '#141413'; g.fillRect(x, 0, d, h - rulerH);
        const label = `${i + 1} ${s.name}`, tw = g.measureText(label).width + 8 * d;
        g.fillStyle = colOf(i); g.fillRect(x, 0, tw, flagH - 2 * d);
        g.fillStyle = '#141413'; g.fillText(label, x + 4 * d, flagH - 5 * d);
        if (s.b >= t0 && s.b <= t1) { const xb = Math.round(X(s.b)); g.fillStyle = colOf(i); g.fillRect(xb - d, 0, 2 * d, flagH - 2 * d); }
      });
      if (S.markFrom !== null && S.markFrom >= t0 && S.markFrom <= t1) { const xm = Math.round(X(S.markFrom)); g.fillStyle = '#F2C14E'; g.fillRect(xm - d, 0, 2 * d, h - rulerH); }
      // ruler
      g.fillStyle = '#EFEBE0'; g.fillRect(0, h - rulerH, w, rulerH);
      g.fillStyle = '#3a3833'; g.font = `600 ${10 * d}px 'Archivo Narrow', sans-serif`;
      const st = niceStep(span, w / d);
      for (let t = Math.ceil(t0 / st) * st; t <= t1; t += st) { const x = Math.round(X(t)); g.fillRect(x, h - rulerH, d, 4 * d); g.fillText(st < 1 ? fmt2(t) : fmt(t).replace(/\.0$/, ''), x + 2 * d, h - 3 * d); }
      // playhead
      g.fillStyle = '#E03A28'; g.fillRect(Math.round(X(pos)) - d, 0, 2 * d, h - rulerH);
    }
    renderLane(pos);
  }
  // ---------------- my-take lane: the take for this section, under the song, on the same timeline and zoom ----------------
  const tv = $('tv'), lane = $('lane');
  let laneState = '';
  function renderLane(pos) {
    const L = S.buffer && hooks.lane ? hooks.lane() : null, st = L ? 'take' : 'hint';
    if (st !== laneState) { laneState = st; lane.dataset.state = st; lane.classList.toggle('has-take', !!L); $('bothBtn').hidden = !L; $('muteTake').hidden = !L; }
    tv.title = L ? `${L.row.name}: your recording, lined up with the song above (same time and zoom). Click to play your take from there; click the song above to hear the record. Timing ◀ ▶ / Line up move it` : 'Your recording of the selected section shows here, under the song, once you have one (● Record myself)';
    const { w, h, d } = fitCanvas(tv), g = tv.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.font = `700 ${10.5 * d}px 'Archivo Narrow', sans-serif`;
    if (!L) {
      g.fillStyle = '#6b665b';
      g.fillText(S.buffer ? (S.sel ? 'MY TAKE · no take of this section yet: ● Record myself (R) to make one, and it shows here under the song' : 'MY TAKE · click a section, then ● Record myself (R): your take shows here under the song') : 'MY TAKE', 8 * d, h / 2 + 4 * d);
      return;
    }
    const { t0, span } = S.view, t1 = t0 + span, X = (t) => (t - t0) / span * w;
    const tk = L.row.take, k = 1 / (tk.rs || 1), c = L.eff - L.row.a / (tk.rs || 1);   // take seconds = eff + (t - a) / rs
    const ta = L.row.a + (0 - L.eff) * (tk.rs || 1), tb = L.row.a + (L.src.mono.length / L.src.sr - L.eff) * (tk.rs || 1);   // what the recording covers, in song time
    g.fillStyle = 'rgba(240,100,60,.08)'; g.fillRect(X(ta), 0, X(tb) - X(ta), h);
    g.fillStyle = 'rgba(240,100,60,.22)'; g.fillRect(X(L.row.a), 0, X(L.row.b) - X(L.row.a), h);
    if (S.loop.on && loopValid() && !hideLoopOverlay()) { g.fillStyle = 'rgba(62,174,72,.14)'; g.fillRect(X(S.loop.a), 0, X(S.loop.b) - X(S.loop.a), h); }
    drawWave(g, w, h, t0, t1, '#B8321C', L.src, k, c);
    g.fillStyle = 'rgba(184,50,28,.3)'; g.fillRect(0, h / 2, w, d);
    g.fillStyle = '#B8321C'; [L.row.a, L.row.b].forEach((t) => { if (t >= t0 && t <= t1) g.fillRect(Math.round(X(t)) - d / 2, 0, d, h); });
    const nd = Math.round((tk.nudge || 0) * 1000), label = `🎤 ${L.label}${nd ? ` · timing ${nd > 0 ? '+' : '−'}${Math.abs(nd)} ms` : ''}`, tw = g.measureText(label).width + 10 * d;
    g.fillStyle = '#F0643C'; g.fillRect(0, 0, tw, 15 * d); g.fillStyle = '#fff'; g.fillText(label, 5 * d, 11 * d);
    g.fillStyle = '#E03A28'; g.fillRect(Math.round(X(pos)) - d, 0, 2 * d, h);
    lane.dataset.ta = L.eff.toFixed(4);
  }
  // click the lane: play your take from there (the take's row becomes the selected loop); drag scrolls nothing
  tv.addEventListener('pointerdown', (e) => {
    const L = S.buffer && hooks.lane ? hooks.lane() : null; if (!L) return;
    const t = clamp(tOf(tv, e, S.view.t0, S.view.span), L.row.a, L.row.b - 0.02);
    if (S.sel !== L.row.id) { S.sel = L.row.id; S.loop = { a: L.row.a, b: L.row.b, on: true }; syncLoop(); syncSections(); changed(); document.dispatchEvent(new CustomEvent('tx:section', { detail: { id: L.row.id, quiet: true } })); }
    if (player.playing && player.spec.kind === 'free') player.start({ kind: 'free' }, t); else { S.pos = t; play(t); }
    draw();
  });
  function setMute(which, on) {
    S.mute[which] = on; const bus = which === 'song' ? songBus : takeBus;
    if (bus) bus.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.004);
    const bt = $(which === 'song' ? 'muteSong' : 'muteTake'); bt.classList.toggle('on', on); bt.setAttribute('aria-pressed', on);
    bt.title = `${which === 'song' ? 'The record (song)' : 'Your take'} is ${on ? 'MUTED: click to hear it again' : 'on: click to mute it'}${which === 'song' ? ' — mute it to hear only your take when playing both' : ' — mute it to hear only the record when playing both'}`;
  }
  function setBoth(on) {
    S.both = on; const bt = $('bothBtn'); bt.classList.toggle('on', on); bt.setAttribute('aria-pressed', on);
    if (player.playing) player.start(player.spec, currentPos(), segNow());   // takes effect straight away
  }
  $('muteSong').addEventListener('click', () => setMute('song', !S.mute.song));
  $('muteTake').addEventListener('click', () => setMute('take', !S.mute.take));
  $('bothBtn').addEventListener('click', () => setBoth(!S.both));
  tv.addEventListener('wheel', (e) => { if (!S.buffer) return; e.preventDefault(); zoomBy(e.deltaY > 0 ? 1.25 : 0.8, tOf(tv, e, S.view.t0, S.view.span)); }, { passive: false });
  function tick() {
    if (player.playing) { render(); syncPlaylistNow(); }
    requestAnimationFrame(tick);
  }
  function syncPlaylistNow() {
    const x = segNow();
    const label = x ? (x.label || 'Playing') : 'Starting…';
    setText('playMode', label + (S.speed !== 1 ? ` · ${Math.round(proc.speed * 100)}%` : ''));
    markRows();
  }
  requestAnimationFrame(tick);
  function uiPlaying() {
    $('playBtn').textContent = player.playing ? '❚❚' : '▶'; $('playBtn').classList.toggle('on', player.playing);
    $('playBtn').title = player.playing ? 'Pause (Space)' : 'Play (Space)';
    if (!player.playing) { setText('playMode', 'Stopped'); markRows(); }
    document.dispatchEvent(new CustomEvent('tx:uiPlaying', { detail: { playing: player.playing, kind: player.spec && player.spec.kind } }));
  }
  window.addEventListener('resize', draw);
  new ResizeObserver(draw).observe(dv); new ResizeObserver(draw).observe(tv);

  // pointer: overview seeks (and can resize or slide a loop); detail seeks, drags a new loop, resizes or slides the loop, moves marker flags
  const tOf = (c, ev, t0, span) => { const r = c.getBoundingClientRect(); return t0 + clamp((ev.clientX - r.left) / r.width, 0, 1) * span; };
  const MINLOOP = 0.05;   // edges must not cross: the loop stays at least 50 ms
  const MINICU = 0.1;    // in ICU, a section cannot be dragged shorter than this
  const SNAP_PX = 8;     // snap if the pointer is within this many pixels of a neighbour
  function icuMode() { return document.body.classList.contains('icu-on'); }
  function icuSections() {
    return (S.sections || []).filter((x) => !x.take && x.inIcu && x.b - x.a >= 0.05).slice().sort((a, b) => a.a - b.a || a.b - b.b);
  }
  function icuSpan() {
    const xs = icuSections();
    return xs.length ? { a: xs[0].a, b: xs[xs.length - 1].b } : null;
  }
  function inIcuSpan(t, eps) {
    const s = icuSpan(); if (!s) return false;
    eps = eps || 0;
    return t >= s.a - eps && t <= s.b + eps;
  }
  function hideLoopOverlay() {
    if (!icuMode() || !loopValid()) return false;
    const s = icuSpan(); if (!s) return false;
    return !(S.loop.b <= s.a + 1e-3 || S.loop.a >= s.b - 1e-3);
  }
  function icuBoundHit(t, pxT) {
    if (!icuMode()) return null;
    const xs = icuSections(); if (!xs.length) return null;
    const z = Math.max(6 * pxT, 0.02);
    let best = null, bestD = z;
    const consider = (d, hit) => { if (d < bestD) { best = hit; bestD = d; } };
    consider(Math.abs(t - xs[0].a), { kind: 'outer-a', left: null, right: xs[0] });
    consider(Math.abs(t - xs[xs.length - 1].b), { kind: 'outer-b', left: xs[xs.length - 1], right: null });
    for (let i = 0; i < xs.length - 1; i++) consider(Math.abs(t - xs[i].b), { kind: 'shared', left: xs[i], right: xs[i + 1] });
    return best;
  }
  function applyIcuBound(hit, tt) {
    if (!hit) return;
    if (hit.kind === 'shared') {
      const lo = hit.left.a + MINICU, hi = hit.right.b - MINICU;
      const x = clamp(tt, lo, hi);
      hit.left.b = x; hit.right.a = x;
    } else if (hit.kind === 'outer-a') {
      hit.right.a = clamp(tt, 0, hit.right.b - MINICU);
    } else if (hit.kind === 'outer-b') {
      hit.left.b = clamp(tt, hit.left.a + MINICU, S.dur);
    }
    const sel = S.sel && secById(S.sel);
    if (sel && (sel === hit.left || sel === hit.right)) { S.loop.a = sel.a; S.loop.b = sel.b; }
    syncSections();
    if (window.__icu && window.__icu.sync) window.__icu.sync();
    draw();
  }
  function paintIcuHandles(g, X, y, h, t0, t1, d) {
    if (!icuMode()) return;
    const xs = icuSections(); if (!xs.length) return;
    g.fillStyle = '#2E8A37';
    const times = [xs[0].a].concat(xs.map((s) => s.b));
    times.forEach((tm) => {
      if (tm < t0 - 1e-4 || tm > t1 + 1e-4) return;
      const x = Math.round(X(tm));
      g.fillRect(x - d, y, 2 * d, h);
    });
  }
  function snapOn(ev) { return S.loopSnap !== false && !(ev && ev.altKey); }
  function snapSkipId(mode, a0, b0) {   // when resizing the section that is the current loop, don't snap to itself
    if (mode === 'drag') return null;
    const a = a0, b = b0;
    if (a == null || b == null) return null;
    const x = (S.sel && secById(S.sel)) || S.sections.find((s) => !s.take && Math.abs(s.a - a) < 1e-3 && Math.abs(s.b - b) < 1e-3);
    return x ? x.id : null;
  }
  function nearestEdge(t, values, thresh) {
    let best = null, bestD = thresh;
    values.forEach((v) => { const d = Math.abs(t - v); if (d < bestD) { best = v; bestD = d; } });
    return best;
  }
  function snapEdge(which, t, pxT, ev, skipId) {
    if (!snapOn(ev) || !S.sections.length) return t;
    const thresh = SNAP_PX * pxT;
    const others = S.sections.filter((s) => !s.take && s.id !== skipId && s.b - s.a >= 0.05);
    if (which === 'a') {
      const hit = nearestEdge(t, others.map((s) => s.b), thresh);
      return hit != null ? hit : t;
    }
    const hit = nearestEdge(t, others.map((s) => s.a), thresh);
    return hit != null ? hit : t;
  }
  function snapLoop(mode, a, b, tt, pxT, ev, a0, b0, origin) {
    const skip = snapSkipId(mode, a0, b0);
    if (mode === 'drag') {
      let A = snapEdge('a', a, pxT, ev, skip), B = snapEdge('b', b, pxT, ev, skip);
      if (B - A < MINLOOP) { A = a; B = b; }
      return { a: A, b: B };
    }
    if (mode === 'edge') {
      if (origin === 'a') {
        const A = snapEdge('a', a, pxT, ev, skip);
        return { a: Math.min(A, b - MINLOOP), b };
      }
      const B = snapEdge('b', b, pxT, ev, skip);
      return { a, b: Math.max(B, a + MINLOOP) };
    }
    if (mode === 'slide') {
      const len = b - a;
      const As = snapEdge('a', a, pxT, ev, skip);
      if (As !== a && As + len <= S.dur + 1e-6) return { a: As, b: As + len };
      const Bs = snapEdge('b', b, pxT, ev, skip);
      if (Bs !== b && Bs - len >= -1e-6) return { a: Math.max(0, Bs - len), b: Math.max(0, Bs - len) + len };
      return { a, b };
    }
    return { a, b };
  }
  function loopHit(c, ev, t0, span) {   // 'a' / 'b' near an edge (anywhere down the height), 'body' inside the loop, otherwise null. Works whether the loop is on or off
    if (!S.buffer || !loopValid()) return null;
    const r = c.getBoundingClientRect(), pxT = span / r.width, t = tOf(c, ev, t0, span), a = S.loop.a, b = S.loop.b;
    const inner = Math.min(6 * pxT, (b - a) / 3);   // narrow loop: the edge zones inside it stop short, so the middle third still slides
    if (t >= a - 6 * pxT && t <= a + inner) return 'a';
    if (t >= b - inner && t <= b + 6 * pxT) return 'b';
    return (t > a && t < b) ? 'body' : null;
  }
  function waveCursor(c, hit, drag) {
    const edge = drag === 'edge' || drag === 'icu-edge' || hit === 'a' || hit === 'b' || (hit && hit.kind);
    c.style.cursor = edge ? 'ew-resize' : (drag === 'slide' ? 'grabbing' : (hit === 'body' ? 'grab' : ''));
  }
  let liveT = 0, waveDrag = false;
  function liveLoopPlay(opts) {   // playback follows the new A–B straight away, even while it is already playing
    opts = opts || {};
    if (!(player.playing && player.spec && player.spec.kind === 'free')) return;
    const run = () => {
      if (!(player.playing && player.spec && player.spec.kind === 'free')) return;
      const p = opts.from !== undefined ? opts.from : currentPos();
      const go = (S.loop.on && loopValid() && (p < S.loop.a || p >= S.loop.b - 0.02)) ? S.loop.a : p;
      S.pos = go;
      player.start({ kind: 'free', live: true }, go);
    };
    clearTimeout(liveT);
    if (opts.soon) liveT = setTimeout(run, 40); else run();
  }
  function bindWave(c, kind) {   // kind 'dv' = zoomed view (new-loop drag, marker flags); 'ov' = whole-song strip (seek / pan otherwise)
    const range = () => kind === 'ov' ? { t0: 0, span: S.dur } : { t0: S.view.t0, span: S.view.span };
    c.addEventListener('pointermove', (e) => {
      if (waveDrag || e.buttons || !S.buffer) return;
      const { t0, span } = range(), r = c.getBoundingClientRect(), pxT = span / r.width, tm = tOf(c, e, t0, span);
      const ih = icuBoundHit(tm, pxT);
      if (ih) waveCursor(c, ih, 'icu-edge');
      else if (icuMode() && inIcuSpan(tm, 6 * pxT)) c.style.cursor = '';
      else waveCursor(c, loopHit(c, e, t0, span));
    });
    c.addEventListener('pointerleave', () => { if (!waveDrag) c.style.cursor = ''; });
    c.addEventListener('pointerdown', (e) => {
      if (!S.buffer) return; c.setPointerCapture(e.pointerId); waveDrag = true;
      const r0 = c.getBoundingClientRect(), { t0: t0down, span: spanDown } = range(), pxT = spanDown / r0.width;
      const t = tOf(c, e, t0down, spanDown), y = e.clientY - r0.top;
      let mode = 'click', target = null, lastEv = e, autoRaf = 0, lastTick = 0;
      const near = (tt) => tt !== null && Math.abs(tt - t) < 6 * pxT;
      const startedInIcu = icuMode() && inIcuSpan(t);
      const icuHit = icuBoundHit(t, pxT);
      const hit = loopHit(c, e, t0down, spanDown);   // loop edges come first, before marker flags and the loop body — except inside the ICU group
      if (icuHit) { mode = 'icu-edge'; target = icuHit; }
      else if (hit === 'a' || hit === 'b') {
        if (!(icuMode() && inIcuSpan(t, 6 * pxT))) { mode = 'edge'; target = hit; }
      }
      else if (kind === 'dv' && y < 16 && !startedInIcu) { const m = S.sections.find((x) => !x.take && near(x.a)) || S.sections.find((x) => !x.take && x.a <= t && t - x.a < 60 * pxT); if (m) { mode = 'marker'; target = m; } }
      const x0 = e.clientX, a0 = S.loop.a, b0 = S.loop.b;
      waveCursor(c, icuHit || hit, mode === 'icu-edge' ? 'icu-edge' : (mode === 'edge' ? 'edge' : null));
      const apply = (ev) => {   // time under the pointer uses the current view, so the loop can grow as the view auto-scrolls
        const { t0, span } = range();
        const tt = tOf(c, ev, t0, span);
        const pxNow = span / c.getBoundingClientRect().width;
        if (mode === 'click' && Math.abs(ev.clientX - x0) > 4) {
          if (startedInIcu) mode = 'icu-hold';   // inside the ticked group: never start a new A–B loop
          else mode = hit === 'body' ? 'slide' : (kind === 'dv' ? 'drag' : 'pan');
        }
        if (mode === 'icu-edge') { applyIcuBound(target, tt); waveCursor(c, target, 'icu-edge'); }
        else if (mode === 'drag') { let a = Math.min(t, tt), b = Math.max(t, tt); const sn = snapLoop('drag', a, b, tt, pxNow, ev, a0, b0); S.loop = { a: sn.a, b: sn.b, on: true, icu: S.loop.icu }; syncLoop(); draw(); liveLoopPlay({ soon: true }); }
        else if (mode === 'edge') { let na = target === 'a' ? clamp(tt, 0, S.loop.b - MINLOOP) : S.loop.a, nb = target === 'b' ? clamp(tt, S.loop.a + MINLOOP, S.dur) : S.loop.b; const sn = snapLoop('edge', na, nb, tt, pxNow, ev, a0, b0, target); S.loop.a = sn.a; S.loop.b = sn.b; syncLoop(); draw(); liveLoopPlay({ soon: true }); waveCursor(c, target, 'edge'); }
        else if (mode === 'slide') { const len = b0 - a0, a = clamp(a0 + (tt - t), 0, Math.max(0, S.dur - len)); const sn = snapLoop('slide', a, a + len, tt, pxNow, ev, a0, b0); S.loop.a = sn.a; S.loop.b = sn.b; syncLoop(); draw(); liveLoopPlay({ soon: true }); waveCursor(c, 'body', 'slide'); }
        else if (mode === 'marker') { target.a = clamp(tt, 0, target.b - 0.05); syncSections(); draw(); }
        else if (mode === 'pan') { const ts = tOf(c, ev, 0, S.dur); S.view.t0 = clamp(ts - S.view.span / 2, 0, Math.max(0, S.dur - S.view.span)); if (!player.playing) S.pos = ts; draw(); }
      };
      const edgeDir = (ev) => {   // 30 px inside either end of the zoomed view, and anywhere past it
        if (kind !== 'dv' || (mode !== 'edge' && mode !== 'slide' && mode !== 'drag' && mode !== 'marker' && mode !== 'icu-edge')) return { dir: 0, dist: 0 };
        const r = c.getBoundingClientRect(), x = ev.clientX, z = 30;
        if (x < r.left + z) return { dir: -1, dist: r.left + z - x };
        if (x > r.right - z) return { dir: 1, dist: x - (r.right - z) };
        return { dir: 0, dist: 0 };
      };
      const stopAuto = () => { if (autoRaf) cancelAnimationFrame(autoRaf); autoRaf = 0; lastTick = 0; };
      const tickAuto = (now) => {
        autoRaf = 0;
        if (!waveDrag) return;
        const { dir, dist } = edgeDir(lastEv);
        if (!dir) return;   // pointer back inside the middle: stop; a later move can start it again
        const dt = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 0;
        lastTick = now;
        if (dt) {
          const k = Math.min(1, dist / 90), max0 = Math.max(0, S.dur - S.view.span);
          const t0 = clamp(S.view.t0 + dir * k * 2.5 * S.view.span * dt, 0, max0);
          if (t0 !== S.view.t0) { S.view.t0 = t0; apply(lastEv); }   // the dragged edge / loop / flag stays under the (clamped) pointer
        }
        autoRaf = requestAnimationFrame(tickAuto);
      };
      const mv = (ev) => {
        lastEv = ev; apply(ev);
        if (edgeDir(ev).dir) { if (!autoRaf) autoRaf = requestAnimationFrame(tickAuto); }
        else stopAuto();
      };
      const up = (ev) => {
        c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
        stopAuto(); waveDrag = false;
        if (mode === 'click') {
          const runningIcu = window.__icu && window.__icu.running && window.__icu.running();
          if (startedInIcu && runningIcu) { /* a click inside the group does not interrupt a running routine */ }
          else if (kind === 'ov') { const ts = tOf(c, ev, 0, S.dur); S.view.t0 = clamp(ts - S.view.span / 2, 0, Math.max(0, S.dur - S.view.span)); seek(ts); }
          else if (y >= 16 || !target) { const sx = S.sel && secById(S.sel); if (sx && sx.take && secById(sx.take.of)) { S.sel = sx.take.of; syncSections(); changed(); } seek(t); }   // the song lane plays the record
        } else if (mode === 'icu-hold') {
          /* drag started inside the ticked group: no new loop */
        } else if (mode === 'icu-edge') {
          syncSections(); changed(); draw();
        } else if (mode === 'drag' || mode === 'edge' || mode === 'slide') {
          if (mode === 'drag' && S.loop.a > S.loop.b) { const x = S.loop.a; S.loop.a = S.loop.b; S.loop.b = x; }
          if (!loopValid()) S.loop.on = false;
          syncLoop(); changed(); draw();
          liveLoopPlay({ from: mode === 'drag' ? S.loop.a : undefined });
        } else if (mode === 'marker') { changed(); syncSections(); }
        else if (mode === 'pan') { seek(tOf(c, ev, 0, S.dur)); }
        const { t0: t1, span: s1 } = range(); waveCursor(c, loopHit(c, ev, t1, s1));
      };
      c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    });
  }
  bindWave(dv, 'dv'); bindWave(ov, 'ov');
  dv.addEventListener('dblclick', (e) => {
    const r = dv.getBoundingClientRect(); if (e.clientY - r.top >= 16) return;
    const t = tOf(dv, e, S.view.t0, S.view.span), m = [...S.sections].sort((p, q) => p.a - q.a).filter((x) => x.a <= t).pop();
    if (m) { const inp = document.querySelector(`#secList [data-id="${m.id}"] .nm`); if (inp) { inp.focus(); inp.select(); } }
  });
  dv.addEventListener('wheel', (e) => { if (!S.buffer) return; e.preventDefault(); if (e.shiftKey) setView(S.view.t0 + (e.deltaY + e.deltaX) / 500 * S.view.span, S.view.span); else zoomBy(e.deltaY > 0 ? 1.25 : 0.8, tOf(dv, e, S.view.t0, S.view.span)); }, { passive: false });

  // ---------------- keyboard ----------------
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' && e.target.type !== 'checkbox' && e.target.type !== 'range' || tag === 'select' || tag === 'textarea') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveSidecar(); return; }
    if (e.key === '?') { e.preventDefault(); kh.open ? kh.close() : kh.showModal(); return; }
    if (!S.buffer) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) return;   // Ctrl/Cmd+Z: throw away the newest take (takes.js)
    let done = true;
    if (k === ' ') togglePlay();
    else if (k === 'Home') seek(S.loop.on && loopValid() ? S.loop.a : 0);
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && e.altKey) nudge('a', k === 'ArrowLeft' ? -1 : 1, e.shiftKey);
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && (e.ctrlKey || e.metaKey)) nudge('b', k === 'ArrowLeft' ? -1 : 1, e.shiftKey);
    else if (k === 'ArrowLeft' || k === 'ArrowRight') seek(currentPos() + (k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
    else if (k === 'ArrowUp' || k === 'ArrowDown') setSpeed(S.speed + (k === 'ArrowUp' ? 0.05 : -0.05));
    else if (k === '[') setLoopEdge('a', currentPos());
    else if (k === ']') setLoopEdge('b', currentPos());
    else if (k === 'l' || k === 'L') { if (loopValid()) { $('loopOn').checked = !S.loop.on; $('loopOn').dispatchEvent(new Event('change')); } }
    else if (k === 'm' || k === 'M') markAt(currentPos());
    else if (k === 'p' || k === 'P') playPlaylist();
    else if (k === 'n' || k === 'N') $('draftBtn').click();
    else if (k === 'Escape' && !$('draft').hidden) $('dnClose').click();
    else if (k === 'z' || k === 'Z') zoomBy(2);
    else if (k === 'x' || k === 'X') zoomBy(0.5);
    else if (/^[1-9]$/.test(k)) { const s = sectionList()[+k - 1]; if (s) playSection(s.id, true); }
    else done = false;
    if (done) e.preventDefault();
  });

  // ---------------- drag and drop files anywhere ----------------
  let dragDepth = 0;
  const isFiles = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  window.addEventListener('dragenter', (e) => { if (!isFiles(e)) return; dragDepth++; $('dropVeil').hidden = false; });
  window.addEventListener('dragleave', (e) => { if (!isFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; $('dropVeil').hidden = true; } });
  window.addEventListener('dragover', (e) => { if (isFiles(e)) e.preventDefault(); });
  window.addEventListener('drop', (e) => {
    if (!isFiles(e)) return; e.preventDefault(); dragDepth = 0; $('dropVeil').hidden = true;
    const f = e.dataTransfer.files[0]; if (!f) return;
    if (/\.json$/i.test(f.name)) loadSidecar(f); else openAudioFile(f);
  });

  // ---------------- sleeve: square on its own; full width and height in the combined app (whole pixels) ----------------
  const FULL = document.documentElement.classList.contains('tx-full');
  function sizeSleeve() {
    const slot = document.querySelector('.sleeve-slot'), r = slot.getBoundingClientRect();
    const side = Math.floor(Math.min(r.width, r.height));
    const w = FULL ? Math.floor(r.width) : side, h = FULL ? Math.floor(r.height) : side;
    const sl = $('sleeve'); sl.style.width = w + 'px'; sl.style.height = h + 'px';
    sl.style.fontSize = (FULL ? Math.min(h / 62, w / 72) : side / 62).toFixed(2) + 'px';
    draw();
  }
  new ResizeObserver(sizeSleeve).observe(document.querySelector('.sleeve-slot'));
  sizeSleeve(); syncAll(); draw();

  // hooks for automated tests
  window.__tx = { audioIfAny: () => ctx, snapEdge, snapLoop, snapOn, fadeSec, fitView, icuBoundHit, icuSections, icuSpan, applyIcuBound, hideLoopOverlay, icuMode, undoLoop, loopHist: () => LH.map((x) => ({ ...x })), stepSize, tempoNow, nudge, hooks, drawNow: render, setMute, setBoth, buses: () => ({ song: songBus, take: takeBus }), view: () => S.view, changed, syncSections, localKey, fmt, loopValid, segNow, secById, setStatus, audio, master: () => master, planOf: (spec, n) => { const g = segments(spec, 0); const out = []; for (let i = 0; i < n; i++) { const x = g.next(); if (x.done) break; out.push(x.value); } return out; }, S, player, prepare, proc: () => proc, cache, currentPos, seek, play, togglePlay, playPlaylist, playSection, addSection, selectSection, delSection, dupSection, moveSection, storeDraft, markAt, setLoopEdge, setSpeed, snapshot, apply, syncAll, yinPitch, sectionList, lastPrepMs: () => lastPrepMs, loadedFromBuffer: loaded, ctx: () => ctx };
})();
