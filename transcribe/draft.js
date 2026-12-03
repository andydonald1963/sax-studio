/* Transcribe Studio – "Draft notes": a rough stave of a solo line, worked out from the ORIGINAL audio
   (never the slowed copy). Pitch: YIN per 10 ms frame. Notes: split where the pitch moves to a new semitone,
   where the sound stops, or where the level jumps up again (a tongued repeat); blips shorter than the minimum
   are dropped. Tempo: the beat grid (60–200 BPM) that the note starts fit best. Rhythm: starts and ends
   rounded to 8ths / triplet 8ths / 16ths, split at barlines and beats with ties. Drawn with VexFlow. */
(function () {
  'use strict';
  const T = window.__tx, VF = Vex.Flow, $ = (id) => document.getElementById(id);
  const S = T.S;
  const fmt2 = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };

  // ---------- pitch track ----------
  function yin(buf, off, W, sr, tauMin, tauMax, c) {
    let run = 0; c[0] = 1;
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let sum = 0; for (let i = 0; i < W; i++) { const x = buf[off + i] - buf[off + i + tau]; sum += x * x; }
      run += sum; c[tau] = run ? sum * tau / run : 1;
    }
    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) if (c[t] < 0.15) { while (t < tauMax && c[t + 1] < c[t]) t++; tau = t; break; }
    if (tau < 0) return null;
    const a = c[tau - 1], b = c[tau], g = c[tau + 1], den = a - 2 * b + g;
    const sh = den > 0 ? Math.max(-1, Math.min(1, 0.5 * (a - g) / den)) : 0;
    return { f: sr / (tau + sh), q: 1 - b };
  }
  function track(a, b, x = S.mono, sr = S.sr) {
    const hop = Math.round(sr * 0.01), W = Math.round(sr * 0.022);
    const tauMin = Math.floor(sr / 1200), tauMax = Math.ceil(sr / 90), c = new Float32Array(tauMax + 2);
    const s0 = Math.max(0, Math.round(a * sr)), s1 = Math.min(x.length - W - tauMax - 2, Math.round(b * sr));
    const fr = [];
    for (let s = s0; s < s1; s += hop) {
      let e = 0; for (let i = 0; i < W; i++) e += x[s + i] * x[s + i];
      const rms = Math.sqrt(e / W);
      const y = rms > 1e-4 ? yin(x, s, W, sr, tauMin, tauMax, c) : null;
      fr.push({ t: (s + W / 2) / sr, rms, m: y ? 69 + 12 * Math.log2(y.f / 440) : null });
    }
    return fr;
  }
  const median = (arr) => { const v = arr.filter((z) => z !== null).sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : null; };

  // ---------- notes ----------
  function segment(fr, minLen) {
    const sorted = fr.map((f) => f.rms).sort((p, q) => p - q), loud = sorted[Math.floor(sorted.length * 0.9)] || 0;
    const thr = Math.max(0.004, loud * 0.12);   // loud enough to START a note
    const floor = Math.max(0.003, thr * 0.35);  // a note already sounding may fade to here (diminuendo on a held note)
    const n = fr.length;
    const med = fr.map((f, i) => (f.rms > floor && f.m !== null ? median(fr.slice(Math.max(0, i - 2), i + 3).map((g) => (g.rms > floor ? g.m : null))) : null));
    // onsets: the level jumps up by > 4.5 dB on the quietest of the previous few frames
    const onset = fr.map((f, i) => { if (i < 3 || f.rms < thr) return false; const lo = Math.min(fr[i - 1].rms, fr[i - 2].rms, fr[i - 3].rms); return f.rms > lo * 1.7 && f.rms >= fr[i - 1].rms; });
    for (let i = 1, last = -99; i < n; i++) { if (onset[i]) { if (i - last <= 6) onset[i] = false; else last = i; } }   // one per attack
    // an attack starts where the level began to rise (a frame or two before the jump is seen)
    const attackAt = (i) => { let j = i; while (j > 0 && i - j < 3 && fr[j - 1].rms < fr[j].rms * 0.85 && fr[j - 1].rms > floor) j--; return fr[j].t; };
    const notes = []; let cur = null, chg = 0, gapFrom = -1;
    const close = (end) => { if (cur) { cur.t1 = end; notes.push(cur); } cur = null; chg = 0; gapFrom = -1; };
    const begin = (i, t, ms) => { cur = { t0: t, ms, i0: i, peak: fr[i].rms, pk: fr[i].rms, att: onset[i] }; gapFrom = -1; };
    for (let i = 0; i < n; i++) {
      const f = fr[i], m = med[i];
      // the note ends when the sound has really died away: well below its own peak, or near silence
      // the note ends when it is released: the level falls to a quarter of where it was over the last 0.3 s
      // (a slow diminuendo on a held note never does that; the room's echo after the release is ignored), or near silence
      if (cur) { let rec = 0; for (let j = Math.max(cur.i0, i - 30); j < i; j++) rec = Math.max(rec, fr[j].rms); if (f.rms < floor || f.rms < rec * 0.25) close(f.t); }
      if (m === null) {
        // no clear pitch (breathy end of a long note, a growl, key noise): hold the note while it still sounds,
        // up to 1.5 s; a quiet frame or a new pitch decides where it really ends
        if (cur) { if (gapFrom < 0) gapFrom = i; if (f.t - fr[gapFrom].t > 1.5) close(fr[gapFrom].t); }
        continue;
      }
      if (!cur) {
        if (onset[i] || (f.rms >= thr && i >= 3 && f.rms > 1.3 * Math.min(fr[i - 1].rms, fr[i - 2].rms, fr[i - 3].rms))) {   // only a clearly rising sound starts a note (not the wobbly tail of a release)   // out of silence: the note began where the sound first rose above the floor (pitch takes a few ms to settle)
          let j = i; while (j > 0 && i - j < 8 && fr[j - 1].rms > floor && fr[j - 1].rms < fr[j].rms && (!notes.length || fr[j - 1].t >= notes[notes.length - 1].t1)) j--;   // back to where the rise began, not into the last note's tail
          begin(i, Math.min(fr[j].t, onset[i] ? attackAt(i) : f.t), [m]);
        }
        continue;
      }
      const p = Math.round(median(cur.ms.slice(-12)));
      if (onset[i] && i - cur.i0 > 3) { const t = attackAt(i); close(t); begin(i, t, [m]); continue; }
      if (Math.abs(m - p) > 0.6) { chg++; if (chg >= 3) { const st = fr[i - 2].t; cur.ms.splice(-2); close(st); begin(i - 2, st, [med[i - 2], med[i - 1], m].filter((x) => x !== null)); } else cur.ms.push(m); continue; }
      chg = 0; gapFrom = -1; cur.ms.push(m); if (f.rms > cur.pk) cur.pk = f.rms;
    }
    close(fr.length ? fr[fr.length - 1].t : 0);
    // pitch of each note from its middle; merge same-pitch neighbours that aren't re-attacked (a pitch dropout); drop blips
    let out = notes.filter((nt) => nt.ms.length).map((nt) => { const k = nt.ms.length, mid = nt.ms.slice(Math.floor(k * 0.2), Math.max(Math.floor(k * 0.2) + 1, Math.ceil(k * 0.8))); const mf = median(mid); return { t0: nt.t0, t1: nt.t1, midi: Math.round(mf), cents: Math.round((mf - Math.round(mf)) * 100), att: nt.att, pk: nt.pk || 0 }; });
    const merged = [];
    out.forEach((nt) => { const pv = merged[merged.length - 1]; if (pv && pv.midi === nt.midi && !nt.att && nt.t0 - pv.t1 < 0.06) pv.t1 = nt.t1; else merged.push(nt); });
    // a scoop or slide into a note (short, pitch not settled, sliding a semitone or two into the next note without a new
    // attack) belongs to that note: it starts where the scoop starts
    for (let i = merged.length - 2; i >= 0; i--) {
      const a = merged[i], b = merged[i + 1], d = b.midi - a.midi;
      const la = a.t1 - a.t0, lb = b.t1 - b.t0;
      if (la < 0.13 && la < 0.75 * lb && b.t0 - a.t1 < 0.03 && d !== 0 && Math.abs(d) <= 2 && (!b.att || Math.abs(a.cents) > 15 || la < 0.06)) { b.t0 = a.t0; b.att = a.att; merged.splice(i, 1); }
    }
    const pks = merged.map((nt) => nt.pk).sort((p, q) => p - q), pkMed = pks[pks.length >> 1] || 0;
    return merged.filter((nt) => nt.t1 - nt.t0 >= minLen && !(nt.t1 - nt.t0 < 0.12 && nt.pk < 0.3 * pkMed));   // drop ghost blips: short and much quieter than the line
  }

  // ---------- tempo ----------
  function tempo(onsets) {
    if (onsets.length < 3) return { bpm: 120, phase: onsets[0] || 0, score: 0 };
    const res = [];
    for (let bpm = 60; bpm <= 200; bpm += 0.5) {
      const u = 30 / bpm; let best = -1, bp = 0;
      for (let k = 0; k < 16; k++) {
        const ph = onsets[0] + (k / 16 - 0.5) * u * 0.5;
        let sc = 0; for (const t of onsets) { const d = ((t - ph) / u) % 1, dd = Math.min(Math.abs(d), 1 - Math.abs(d)); sc += Math.exp(-(dd / 0.11) * (dd / 0.11)); }
        if (sc > best) { best = sc; bp = ph; }
      }
      res.push({ bpm, phase: bp, score: best / onsets.length });
    }
    const mx = Math.max(...res.map((r) => r.score));
    // the slowest tempo that fits nearly as well as the best (a faster grid always fits at least as well)
    const pick = res.filter((r) => r.score >= mx * 0.93 && r.bpm >= 70).sort((p, q) => p.bpm - q.bpm)[0] || res.find((r) => r.score === mx);
    // refine around it
    let best = pick;
    for (let bpm = pick.bpm - 0.5; bpm <= pick.bpm + 0.5; bpm += 0.05) { const u = 30 / bpm; for (let k = 0; k < 24; k++) { const ph = pick.phase + (k / 24 - 0.5) * u * 0.3; let sc = 0; for (const t of onsets) { const d = ((t - ph) / u) % 1, dd = Math.min(Math.abs(d), 1 - Math.abs(d)); sc += Math.exp(-(dd / 0.08) * (dd / 0.08)); } sc /= onsets.length; if (sc > best.score) best = { bpm, phase: ph, score: sc }; } }
    return { bpm: Math.round(best.bpm * 10) / 10, phase: best.phase, score: pick.score };
  }

  // ---------- rhythm ----------
  // the beat grid: fine-tune the tempo and phase to all the note starts (least squares), then pick which grid line
  // is the beat and which beat is "1"
  function beatGrid(notes, bpm, phase, fixedBpm, R, shift) {
    const ts = notes.map((n) => n.t0); let u = 15 / bpm, a = phase;
    if (!fixedBpm && ts.length >= 4) for (let it = 0; it < 3; it++) {
      const ks = ts.map((t) => Math.round((t - a) / u)); const n = ts.length, mk = ks.reduce((x, y) => x + y, 0) / n, mt = ts.reduce((x, y) => x + y, 0) / n;
      let num = 0, den = 0; ks.forEach((k, i) => { num += (k - mk) * (ts[i] - mt); den += (k - mk) * (k - mk); });
      if (den > 0) { const nu = num / den; if (Math.abs(nu / u - 1) < 0.04) { u = nu; a = mt - u * mk; } }
    } else if (fixedBpm) {   // keep the typed tempo, just line the grid up with the notes
      const offs = ts.map((t) => { const d = ((t - a) / u) % 1; return d < -0.5 ? d + 1 : d > 0.5 ? d - 1 : d; }); a += median(offs) * u;
    }
    const beat = 4 * u, bar = 4 * beat;
    // weight: every note start counts, a note that lasts longer (up to a beat, to the next note) a bit more;
    // capped so one long syncopated note can't outvote the rest
    const w = notes.map((n, i) => { const ioi = (i + 1 < notes.length ? notes[i + 1].t0 : n.t1) - n.t0; return 1 + 0.5 * Math.log(1 + Math.min(4, ioi / u)); });
    // how close a time is to a grid line (soft, so a little rubato still counts): 1 on the line, ~0 a 16th away
    const near = (t, g, step) => { const d = ((t - g) / step) % 1, dd = Math.min(Math.abs(d), 1 - Math.abs(d)) * step / u; return Math.exp(-(dd / 0.5) * (dd / 0.5)); };
    // which 16th line is the beat: long notes and most note starts fall on beats
    let b0 = a, bs = -1;
    for (let j = 0; j < 4; j++) { const g = a + j * u; const sc = notes.reduce((acc, n, i) => acc + near(n.t0, g, beat) * w[i], 0) - (j % 2 ? 0.01 : 0); if (sc > bs) { bs = sc; b0 = g; } }
    // which beat is 1: if the loop/section starts clearly before the first note, the beat nearest its start
    // (people start a loop at a bar line); otherwise the beat that strong, long notes favour
    let db, how;
    const first = ts[0];
    if (R && R.kind !== 'free' && first - R.a > 0.3 * beat && first - R.a < bar + beat) { db = b0 + Math.ceil((R.a - b0) / beat - 0.35) * beat; how = 'loop start'; }   // A is usually set at or just before a bar line, sometimes a touch after
    else {
      const MW = [1, 0.45, 0.75, 0.45]; let best = -1;
      for (let m = 0; m < 4; m++) { const g = b0 + m * beat; const sc = notes.reduce((acc, n, i) => { const k = Math.round((n.t0 - g) / beat), on = near(n.t0, g, beat); return acc + (on * MW[((k % 4) + 4) % 4] + (1 - on) * 0.1) * w[i]; }, 0); if (sc > best) { best = sc; db = g; } }
      how = 'strong beats';
    }
    db += (shift || 0) * beat;
    // bar 1 is the bar that holds the first note
    let origin = db + Math.floor((first + 0.5 * u - db) / bar) * bar;
    return { bpm: 15 / u, origin, how };
  }
  function quantise(notes, bpm, origin, div, auto) {
    const q = 60 / bpm / div;
    // auto: a 16th grid where a note only goes on an "e" or "a" 16th if it is clearly closer to it than to an 8th
    const snap = (x) => { if (!auto) return Math.round(x); const f = Math.floor(x), c = f + 1; const cf = Math.abs(x - f) + (f % 2 ? 0.22 : 0), cc = Math.abs(x - c) + (c % 2 ? 0.22 : 0); return cf <= cc ? f : c; };
    const snapEnd = (x) => (auto ? 2 * Math.round(x / 2) : Math.round(x));
    const ev = [];
    notes.forEach((nt, i) => {
      let s = snap((nt.t0 - origin) / q), e = snapEnd((nt.t1 + 0.04 - origin) / q);   // a sax lets go a little early: allow 40 ms
      const prev = ev[ev.length - 1];
      if (prev && s <= prev.s) s = prev.s + 1;
      if (prev && prev.e > s) prev.e = s;
      if (e <= s) e = s + 1;
      const nx = notes[i + 1];
      if (nx) { const ns = snap((nx.t0 - origin) / q); if (nx.t0 - nt.t1 < Math.min(0.45 * q * (auto ? 2 : 1), 0.09) || e > ns) e = Math.max(s + 1, ns); }   // only a short articulation gap is joined up; a real silence stays a rest
      if (nx) { const ns = snap((nx.t0 - origin) / q), bEnd = (Math.floor(s / div) + 1) * div; if (e < bEnd && ns >= bEnd && (nt.t1 - nt.t0) >= 0.35 * div * q) e = bEnd; }   // a detached note (let go early, then silence to the next beat) is written to the end of its beat, as a transcriber would
      ev.push({ s, e, midi: nt.midi, src: nt });
    });
    return { ev: ev.filter((x) => x.e > x.s && x.s >= 0), q, origin };
  }

  // key from the notes (Krumhansl–Kessler profiles, weighted by length), as the major key with that signature
  const KK_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], KK_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const SIG_OF = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], MINOR_TXT = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  function guessKey(items) {   // items: [{midi, len}]
    const h = new Array(12).fill(0); items.forEach((x) => { h[((x.midi % 12) + 12) % 12] += x.len; });
    const corr = (prof, r) => { const mp = prof.reduce((a, b) => a + b) / 12, mh = h.reduce((a, b) => a + b) / 12; let n = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { const x = prof[(i - r + 12) % 12] - mp, y = h[i] - mh; n += x * y; da += x * x; db += y * y; } return n / Math.sqrt(da * db || 1); };
    let best = { c: -2 };
    for (let r = 0; r < 12; r++) { const cM = corr(KK_MAJ, r), cm = corr(KK_MIN, r); if (cM > best.c) best = { c: cM, sig: SIG_OF[r], name: `${MINOR_TXT[r]} major` }; if (cm > best.c) best = { c: cm, sig: SIG_OF[(r + 3) % 12], name: `${MINOR_TXT[r]} minor` }; }
    return best;
  }

  function pieces(ev, div) {
    const bar = 4 * div, beat = div;
    const VALS = { 2: [8, 6, 4, 3, 2, 1], 3: [12, 9, 6, 3, 2, 1], 4: [16, 12, 8, 6, 4, 3, 2, 1] }[div];
    const DUR = { 2: { 8: 'w', 6: 'hd', 4: 'h', 3: 'qd', 2: 'q', 1: '8' }, 3: { 12: 'w', 9: 'hd', 6: 'h', 3: 'q', 2: 'q', 1: '8' }, 4: { 16: 'w', 12: 'hd', 8: 'h', 6: 'qd', 4: 'q', 3: '8d', 2: '8', 1: '16' } }[div];
    const end = ev.length ? Math.ceil(ev[ev.length - 1].e / bar) * bar : bar;
    // timeline with rests
    const tl = []; let t = 0;
    ev.forEach((x) => { if (x.s > t) tl.push({ s: t, e: x.s, midi: null }); tl.push(x); t = x.e; });
    if (t < end) tl.push({ s: t, e: end, midi: null });
    const bars = Array.from({ length: end / bar }, () => []);
    tl.forEach((x, xi) => {
      let p = x.s;
      while (p < x.e) {
        const bi = Math.floor(p / bar), pb = p - bi * bar, left = Math.min(x.e - p, bar - pb);
        // notes of a beat or longer start on a beat; shorter ones stay inside their beat
        const v = VALS.find((vv) => vv <= left && (vv >= beat ? pb % beat === 0 : pb % beat + vv <= beat)) || 1;
        const pc = { p: pb, v, dur: DUR[v], midi: x.midi, ev: x, s: p, tie: false, trip: div === 3 && v < 3 };
        bars[bi].push(pc); p += v;
        if (x.midi !== null && p < x.e) pc.tie = true;
      }
    });
    return bars;
  }

  // ---------- spelling ----------
  const SHARP_KEYS = { G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7 }, FLAT_KEYS = { F: 1, Bb: 2, Eb: 3, Ab: 4, Db: 5 };
  // concert key -> the key a B♭ tenor reads (up a major 9th, i.e. a tone up): concert E♭ is written F
  const TENOR_KEY = { '': '', C: 'D', G: 'A', D: 'E', A: 'B', E: 'F#', B: 'C#', F: 'G', Bb: 'C', Eb: 'F', Ab: 'Bb', Db: 'Eb' };
  const KEY_TXT = (k) => (k ? k.replace('#', '♯').replace(/^([A-G])b$/, '$1♭') : 'none');
  const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6], FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];   // letter indices C=0 … B=6
  const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], LPC = [0, 2, 4, 5, 7, 9, 11];
  function spell(midi, key, hint) {
    const pc = ((midi % 12) + 12) % 12;
    key = key || hint;   // no key signature: still spell to fit the key the notes suggest
    if (key) {   // a note in the key keeps the key's spelling (so E♯ in F♯ major, not F♮)
      const ka = keyAccs(key);
      for (let L = 0; L < 7; L++) if ((((LPC[L] + ka[L]) % 12) + 12) % 12 === pc) { const acc = ka[L]; return { L, acc, oct: Math.floor((midi - acc) / 12) - 1 }; }
    }
    const useFlats = key ? !!FLAT_KEYS[key] : [3, 8, 10].includes(pc);
    let L = LPC.indexOf(pc), acc = 0;
    if (L < 0) { if (useFlats) { L = LPC.indexOf(pc + 1); acc = -1; } else { L = LPC.indexOf(pc - 1); acc = 1; } }
    const oct = Math.floor((midi - acc) / 12) - 1;
    return { L, acc, oct };
  }
  function keyAccs(key) { const a = new Array(7).fill(0); if (SHARP_KEYS[key]) SHARP_ORDER.slice(0, SHARP_KEYS[key]).forEach((l) => { a[l] = 1; }); if (FLAT_KEYS[key]) FLAT_ORDER.slice(0, FLAT_KEYS[key]).forEach((l) => { a[l] = -1; }); return a; }
  const ACCS = { '-1': 'b', 0: 'n', 1: '#' }, ACC_TXT = { '-1': '♭', 0: '', 1: '♯' };

  // ---------- run + draw ----------
  const D = { notes: [], bars: [], q: 0, origin: 0, bpm: null, detected: null, region: null, els: [], userBpm: false };
  function region() {
    if (S.loop.a !== null && S.loop.b !== null && S.loop.b - S.loop.a >= 0.3) return { a: S.loop.a, b: S.loop.b, what: 'the A–B loop', kind: 'loop' };
    const p = T.currentPos(), sec = T.sectionList().find((s) => p >= s.a && p < s.b);
    if (sec) return { a: sec.a, b: sec.b, what: `section “${sec.name}”`, kind: 'section', id: sec.id };
    return { a: p, b: Math.min(S.dur, p + 20), what: '20 s from the playhead', kind: 'free' };
  }
  function run(keepBpm) {
    if (!S.buffer) return;
    const R = region(); D.region = R;
    const rk = `${R.a.toFixed(2)}-${R.b.toFixed(2)}`; if (D.rk !== rk) { D.rk = rk; D.shift = 0; }   // bar-line nudges belong to one passage
    const t0 = performance.now();
    // a take row (your own recording): read its audio, with times put on the song's timeline
    const sid = secFor(R), row = sid && T.secById(sid), tk = row && row.take, TA = tk && window.__takes && window.__takes.audio(tk.key);
    if (tk && !TA) { $('dnStave').innerHTML = '<p class="dn-empty">This take\'s recording isn\'t in this browser: use Load… to bring the file back.</p>'; status(`${row.name}: recording missing`); return; }
    const parent = tk && T.secById(tk.of), pd = parent && parent.draft;
    let fr;
    if (TA) { const e0 = window.__takes.eff(tk), rs = tk.rs || 1; fr = track(e0, e0 + (R.b - R.a) / rs, TA.pcm, TA.sr).map((f) => ({ ...f, t: R.a + (f.t - e0) * rs })); R.what = `your take “${row.name}”`; }
    else fr = track(R.a, R.b);
    const notes = segment(fr, 0.04);
    D.notes = notes;
    if (!notes.length) { $('dnStave').innerHTML = '<p class="dn-empty">No clear notes found here. Draft notes works on a single line (one instrument playing one note at a time); try a louder or cleaner passage.</p>'; status(`${R.what}: no notes found`); return; }
    const tp = tempo(notes.map((n) => n.t0)); D.detected = tp;
    const userBpm = keepBpm && D.userBpm && +$('dnBpm').value >= 40;
    let grid = beatGrid(notes, userBpm ? +$('dnBpm').value : tp.bpm, userBpm ? notes[0].t0 : tp.phase, userBpm, R, D.shift);
    if (TA && pd && !userBpm) {   // your take is written on the original's beat grid, so the two drafts compare bar for bar
      const barL = 4 * 60 / pd.bpm; grid = { bpm: pd.bpm, origin: pd.origin + Math.floor((notes[0].t0 + 0.05 - pd.origin) / barL) * barL, how: 'original section\'s draft' };
    }
    if (!userBpm) { D.userBpm = false; $('dnBpm').value = Math.round(grid.bpm); }
    const auto = $('dnQ').value === 'auto', div = auto ? 4 : +$('dnQ').value;
    const bpm = userBpm ? +$('dnBpm').value : Math.round(grid.bpm * 10) / 10;
    // minimum note length: Auto = 70 ms, or less at fast tempos so quick 16ths survive (but scoops are merged first)
    const minSel = $('dnMin').value, minLen = minSel === 'auto' ? Math.max(0.04, Math.min(0.07, 0.45 * 15 / bpm)) : +minSel;
    const kept = notes.filter((n) => n.t1 - n.t0 >= minLen);
    if (!kept.length) { $('dnStave').innerHTML = '<p class="dn-empty">No clear notes found here.</p>'; status(`${R.what}: no notes found`); return; }
    const qz = quantise(kept, bpm, grid.origin, div, auto);
    D.notes = kept; D.grid = grid;
    D.q = qz.q; D.origin = qz.origin; D.div = div; D.bpm = Math.round(bpm * 10) / 10; D.ev = qz.ev;
    D.bars = pieces(qz.ev, div);
    let diff = '';
    if (TA && pd && pd.notes) {   // notes that differ from the original's draft (pitch, or start by more than half a step) are shown in orange
      const ot = pd.notes.map(([s0, , midi]) => ({ t: pd.origin + s0 * pd.q, midi }));
      D.ev.forEach((e) => { const t = D.origin + e.s * D.q; e.diff = !ot.some((o) => o.midi === e.midi && Math.abs(o.t - t) < 0.6 * D.q * Math.max(1, 4 / D.div)); });
      const nd = D.ev.filter((e) => e.diff).length; diff = ` · ${nd ? `${nd} of ${D.ev.length} notes differ from the original's draft (orange)` : 'every note matches the original\'s draft'}`;
    } else D.ev.forEach((e) => { e.diff = false; });
    draw();
    const conf = tp.score > 0.85 ? 'fits well' : tp.score > 0.65 ? 'fits fairly well' : 'uncertain';
    playInfo();
    status(`${R.what} (${fmt2(R.a)}–${fmt2(R.b)}) · ${D.ev.length} notes · ${D.userBpm ? 'your tempo' : 'tempo heard'} ${Math.round(D.bpm)} BPM${D.userBpm ? '' : ` (${conf})`} · bar 1 from the ${D.shift ? 'bar-line buttons' : grid.how} · ${Math.round(performance.now() - t0)} ms${diff}${keep()}`);
  }
  function status(t) { $('dnStatus').textContent = t; }

  // ---------- drafts stored with sections (in the .sax.json and the autosave) ----------
  function secFor(R) {   // the section this passage is: the selected one if it matches, else any that matches exactly
    if (R.kind === 'section' && R.id) return R.id;
    const m = T.sectionList().filter((x) => Math.abs(x.a - R.a) < 0.02 && Math.abs(x.b - R.b) < 0.02);
    return (m.find((x) => x.id === S.sel) || m[0] || {}).id || null;
  }
  function pack() {
    return { v: 1, a: +D.region.a.toFixed(3), b: +D.region.b.toFixed(3), bpm: D.bpm, userBpm: !!D.userBpm, div: D.div, q: D.q, origin: +D.origin.toFixed(4),
      quantise: $('dnQ').value, min: $('dnMin').value, key: $('dnKey').value, shift: D.shift || 0, conf: D.detected ? +D.detected.score.toFixed(2) : null,
      notes: D.ev.map((e) => [e.s, e.e, e.midi, +e.src.t0.toFixed(3), +e.src.t1.toFixed(3), ...(e.diff ? [1] : [])]), made: new Date().toISOString() };
  }
  function keep() {
    const id = secFor(D.region); if (!id || !D.ev || !D.ev.length) return '';
    T.storeDraft(id, pack()); const n = T.sectionList().findIndex((x) => x.id === id) + 1;
    return ` · kept with section ${n}`;
  }
  function showStored(id) {
    const sec = T.secById(id), d = sec && sec.draft; if (!d || !d.notes) return false;
    $('dnBpm').value = Math.round(d.bpm); $('dnQ').value = d.quantise || 'auto'; $('dnMin').value = d.min || 'auto'; $('dnKey').value = d.key || '';
    D.userBpm = !!d.userBpm; D.shift = d.shift || 0;
    D.region = { a: d.a, b: d.b, what: `section “${sec.name}”`, kind: 'section', id }; D.rk = `${d.a.toFixed(2)}-${d.b.toFixed(2)}`;
    D.bpm = d.bpm; D.div = d.div; D.q = d.q; D.origin = d.origin; D.detected = { score: d.conf || 0 };
    D.ev = d.notes.map(([s0, e0, midi, t0, t1, df]) => ({ s: s0, e: e0, midi, diff: !!df, src: { t0, t1, midi } })); D.notes = D.ev.map((e) => e.src);
    D.bars = pieces(D.ev, D.div); draw(); playInfo();
    const n = T.sectionList().findIndex((x) => x.id === id) + 1, when = new Date(d.made);
    status(`Stored draft of section ${n} “${sec.name}” (${D.ev.length} notes, ${Math.round(d.bpm)} BPM, made ${isNaN(when) ? '' : when.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}) · Re-run to work it out again`);
    D.shown = id; return true;
  }
  // choosing a section in the list shows its stored draft (opening the panel), or re-drafts it if the panel is open
  document.addEventListener('tx:section', (e) => {
    const id = e.detail.id, sec = T.secById(id); if (!sec) return;
    if (sec.draft) { $('draft').hidden = false; if (!D.opened) { D.opened = true; setNames('tenor'); } showStored(id); }
    else if (!$('draft').hidden) run(true);
  });
  function draw() {
    const el = $('dnStave'); el.innerHTML = '';
    const sel = $('dnShow').value;
    const show = S.names === 'tenor' ? 'tenor' : sel === 'tenor' ? 'c8vb' : sel;   // the stave always follows "Notes as"
    $('dnShow').value = show;
    const tenor = show === 'tenor', bass = show === 'cbass';
    const shift = tenor ? 14 : 0, drawUp = show === 'c8vb' ? 12 : 0;   // treble 8vb: written an octave above the sound
    const clef = bass ? 'bass' : 'treble', restKey = bass ? 'd/3' : 'b/4';
    const kv = $('dnKey').value;
    const g = guessKey(D.ev.map((e) => ({ midi: e.midi + shift, len: e.e - e.s })));   // in the pitch shown
    D.guess = g;
    const ckey = kv === 'auto' ? '' : kv, key = kv === 'auto' ? g.sig : tenor ? TENOR_KEY[ckey] : ckey;
    D.key = key; const hint = key ? null : g.sig;
    D.showLabel = tenor ? 'written for tenor sax in B♭, sounds a major 9th lower' : bass ? 'concert pitch, bass clef' : 'concert pitch, treble 8vb: sounds an octave lower than written';
    const pl = $('dnPitch');
    const kt = kv === 'auto' ? `key ${KEY_TXT(key)} (guessed: ${g.name})` : key ? `key ${KEY_TXT(key)}${tenor && ckey ? ` (concert ${KEY_TXT(ckey)})` : ''}` : `no key signature · spelt for ${g.name}`;
    pl.textContent = tenor ? `Written for tenor sax in B♭ · ${kt}` : `Concert pitch (as it sounds) · ${bass ? 'bass clef' : 'treble clef, 8vb'} · ${kt}`;
    pl.title = tenor ? 'What a B♭ tenor player reads: every note a major 9th (an octave and a tone) above how it sounds, key signature a tone up too. Change "Notes as" or Show for concert pitch' : 'How it really sounds. Treble 8vb: read it in treble clef, it sounds an octave lower. Bass clef: exactly as it sounds';
    const W = Math.max(300, el.clientWidth - 6), maxPer = W > 900 ? 4 : W > 600 ? 3 : 2, lineH = 112;
    // lay bars out by how much is in them (a bar of 16ths needs more room than a bar with one long note)
    const sigW = 11 * (key && key !== 'C' ? (SHARP_KEYS[key] || FLAT_KEYS[key] || 0) : 0);
    const need = D.bars.map((bar) => 30 + bar.reduce((a, pc) => a + (pc.midi === null ? 18 : 24 + (pc.v <= D.div / 2 ? 4 : 0)), 0));
    const lay = []; { let li = 0, i = 0; while (i < D.bars.length) { const head = 40 + sigW + (li === 0 ? 24 : 0), avail = W - 10 - head; let j = i, sum = 0; while (j < D.bars.length && j - i < maxPer && (j === i || sum + need[j] <= avail)) { sum += need[j]; j++; } let x = 5 + head; const scale = j - i === maxPer || j === D.bars.length ? avail / Math.max(sum, avail * (j - i) / maxPer) : avail / sum; for (let b = i; b < j; b++) { const w = need[b] * scale; lay[b] = { li, first: b === i, x: b === i ? 5 : x, w: b === i ? w + head : w }; x += w; } li++; i = j; } }
    const lines = lay.length ? lay[lay.length - 1].li + 1 : 1;
    const ren = new VF.Renderer(el, VF.Renderer.Backends.SVG); ren.resize(W, lines * lineH + 16);
    const ctx = ren.getContext();
    const ks = keyAccs(key), ties = []; D.els = [];
    let lastNote = null;
    D.bars.forEach((bar, bi) => {
      const { li, first, x, w: bw } = lay[bi];
      const st = new VF.Stave(x, 10 + li * lineH, bw);
      if (first) { if (bass) st.addClef('bass'); else if (drawUp) st.addClef('treble', 'default', '8vb'); else st.addClef('treble'); if (key && key !== 'C') st.addKeySignature(key); if (bi === 0) st.addTimeSignature('4/4'); }
      if (bi === D.bars.length - 1) st.setEndBarType(VF.Barline.type.END);
      st.setContext(ctx).draw();
      const state = {};
      const notes = bar.map((pc) => {
        let n;
        if (pc.midi === null) n = new VF.StaveNote({ clef, keys: [restKey], duration: pc.dur + 'r' });
        else {
          const sp = spell(pc.midi + shift, key, hint), id = LET[sp.L] + sp.oct;
          n = new VF.StaveNote({ clef, keys: [`${LET[sp.L].toLowerCase()}/${sp.oct + drawUp / 12}`], duration: pc.dur, auto_stem: true });
          const curAcc = id in state ? state[id] : ks[sp.L];
          const tiedIn = lastNote && lastNote.pc.tie && lastNote.pc.ev === pc.ev;   // a tied continuation never repeats its accidental
          if (!tiedIn && sp.acc !== curAcc) n.addModifier(new VF.Accidental(ACCS[sp.acc]), 0);
          state[id] = sp.acc;
          pc.name = LET[sp.L] + ACC_TXT[sp.acc] + sp.oct;
        }
        if (pc.dur.includes('d')) VF.Dot.buildAndAttach([n], { all: true });
        if (lastNote && lastNote.pc.tie && pc.midi !== null && lastNote.pc.ev === pc.ev) ties.push([lastNote.n, n, lay[lastNote.bar].li !== li]);
        lastNote = { n, pc, bar: bi };
        pc.t0 = D.origin + pc.s * D.q; pc.t1 = pc.t0 + pc.v * D.q; pc.n = n;
        return n;
      });
      const voice = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(notes);
      const tuplets = [];
      if (D.div === 3) { let grp = []; bar.forEach((pc, i) => { if (pc.trip) { grp.push(notes[i]); const sum = bar.filter((z) => grp.includes(z.n)).reduce((a2, z) => a2 + z.v, 0); if (sum === 3) { tuplets.push(new VF.Tuplet(grp, { num_notes: 3, notes_occupied: 2, bracketed: true, ratioed: false })); grp = []; } } else grp = []; }); }
      const beams = VF.Beam.generateBeams(notes.filter((n, i) => !bar[i].trip), { groups: [new VF.Fraction(D.div === 4 ? 1 : 1, 4)] });
      tuplets.forEach((tp) => { const ns = tp.notes.filter((n) => n.getDuration() === '8' && !n.isRest()); if (ns.length > 1) beams.push(new VF.Beam(ns)); });
      new VF.Formatter().joinVoices([voice]).format([voice], st.getNoteEndX() - st.getNoteStartX() - 8);
      voice.draw(ctx, st);
      beams.forEach((b) => b.setContext(ctx).draw()); tuplets.forEach((tp) => tp.setContext(ctx).draw());
      bar.forEach((pc) => { if (pc.midi !== null) { const g = pc.n.getSVGElement(); if (g) { g.dataset.t = pc.t0; g.classList.add('dn-note'); const evx = D.ev.find((z) => pc.s >= z.s && pc.s < z.e); if (evx && evx.diff) g.classList.add('dn-diff'); const ti = document.createElementNS('http://www.w3.org/2000/svg', 'title'); ti.textContent = `${pc.name} (${tenor ? 'tenor written' : 'concert'}) · ${fmt2(pc.t0)} · click to go there`; g.appendChild(ti); D.els.push({ g, t0: pc.t0, t1: pc.t1, s: pc.s, e: pc.s + pc.v }); } } });
    });
    ties.forEach(([a, b, broken]) => {
      if (!broken) new VF.StaveTie({ first_note: a, last_note: b, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
      else {   // the tie crosses to the next line: a half-tie off the end of one line, another into the start of the next
        new VF.StaveTie({ first_note: a, last_note: null, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
        new VF.StaveTie({ first_note: null, last_note: b, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
      }
    });
  }
  function asText() {
    const NM = { w: 'whole', hd: 'dotted half', h: 'half', qd: 'dotted quarter', q: 'quarter', '8d': 'dotted 8th', 8: '8th', 16: '16th' };
    const shown = D.div === 3 ? (pc) => (pc.trip ? (pc.v === 2 ? 'triplet quarter' : 'triplet 8th') : NM[pc.dur]) : (pc) => NM[pc.dur];
    return `Draft notes (${D.showLabel}) · ${S.name} ${fmt2(D.region.a)}–${fmt2(D.region.b)} · ${D.bpm} BPM, 4/4 · rough draft, check by ear\n`
      + D.bars.map((bar, i) => `Bar ${i + 1}: ` + bar.map((pc) => (pc.midi === null ? `rest ${shown(pc)}` : `${pc.name} ${shown(pc)}${pc.tie ? ' ~' : ''}`)).join(', ')).join('\n');
  }

  // ---------- UI ----------
  function open() { $('draft').hidden = false; if (!D.opened) { D.opened = true; setNames('tenor'); } const R = region(), id = secFor(R), sec = id && T.secById(id); if (!(sec && sec.draft && showStored(id))) run(true); }   // Draft notes starts in tenor written pitch
  $('draftBtn').addEventListener('click', () => { if ($('draft').hidden) open(); else run(true); });
  $('dnClose').addEventListener('click', () => { synthStop(); $('draft').hidden = true; });
  $('dnRun').addEventListener('click', () => run(true));
  $('dnBpm').addEventListener('change', () => { D.userBpm = true; run(true); });
  $('dnAuto').addEventListener('click', () => { D.userBpm = false; D.shift = 0; run(false); });
  ['dnBarL', 'dnBarR'].forEach((id) => $(id).addEventListener('click', () => { D.shift = (D.shift || 0) + (id === 'dnBarL' ? -1 : 1); run(true); }));
  ['dnQ', 'dnMin', 'dnKey'].forEach((id) => $(id).addEventListener('change', () => run(true)));
  function setNames(v) { if (S.names === v) return; const el = $('names'); el.value = v; el.dispatchEvent(new Event('change')); }
  $('names').addEventListener('change', () => { if (!$('draft').hidden && D.bars.length) draw(); });
  $('dnShow').addEventListener('change', (e) => { const v = e.target.value; if (v === 'tenor') setNames('tenor'); else setNames('concert'); if (D.bars.length) draw(); });
  let taps = [];
  $('dnTap').addEventListener('click', () => {
    const now = performance.now(); taps = taps.filter((t) => now - t < 3000); taps.push(now);
    if (taps.length >= 4) { const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); $('dnBpm').value = Math.round(60000 / iv); D.userBpm = true; run(true); }
    else status(`Keep tapping… (${taps.length})`);
  });
  $('dnCopy').addEventListener('click', () => {
    if (!D.bars.length) return;
    const txt = asText();
    const done = () => status('Copied the notes as text');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fallback(txt, done)); else fallback(txt, done);
  });
  function fallback(txt, done) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { status('Could not copy here'); } ta.remove(); }
  // a click on a note (or near one: the empty space round a note head counts) moves the playhead there
  $('dnStave').addEventListener('click', (e) => {
    let g = e.target.closest('.dn-note');
    if (!g) {
      let best = null, bd = 1e9;
      for (const x of D.els) { const r = x.g.getBoundingClientRect(); if (e.clientY < r.top - 30 || e.clientY > r.bottom + 30) continue; const d = e.clientX < r.left ? r.left - e.clientX : e.clientX > r.right ? e.clientX - r.right : 0; if (d < bd) { bd = d; best = x.g; } }
      if (best && bd < 14) g = best;
    }
    if (g) T.seek(+g.dataset.t + 0.001);
  });
  // ---------- Play notes: the draft itself on a sax-like synth, at concert pitch and the draft BPM ----------
  const SY = { on: false, start: 0, q: 0, voices: [], sched: [], timer: null };
  function synthStop() {
    if (!SY.on) return;
    const ac = T.ctx(), now = ac.currentTime;
    SY.voices.forEach((v) => { try { v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now); v.g.gain.linearRampToValueAtTime(0, now + 0.005); v.oscs.forEach((o) => o.stop(now + 0.01)); } catch (e) { /* already ended */ } });
    SY.voices = []; SY.on = false; clearTimeout(SY.timer);
    $('dnPlay').classList.remove('on'); $('dnStop').disabled = true;
  }
  function voice(ac, out, midi, t0, t1) {
    const f = 440 * 2 ** ((midi - 69) / 12);
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = f * 1.003;   // a little body
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 0;
    if (t1 - t0 > 0.5) { lg.gain.setValueAtTime(0, t0 + 0.25); lg.gain.linearRampToValueAtTime(f * 0.005, t0 + 0.45); }   // gentle vibrato on long notes
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const m2 = ac.createGain(); m2.gain.value = 0.35; o2.connect(m2);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.5;
    lp.frequency.setValueAtTime(Math.min(9000, f * 2.5), t0); lp.frequency.linearRampToValueAtTime(Math.min(9000, f * 6), t0 + 0.04); lp.frequency.linearRampToValueAtTime(Math.min(9000, f * 4), t0 + 0.2);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t0);
    const rel = Math.max(t0 + 0.02, t1 - 0.03);   // a short gap so repeated notes are re-tongued
    g.gain.linearRampToValueAtTime(0.16, t0 + 0.005); g.gain.setTargetAtTime(0.12, t0 + 0.005, 0.08);
    g.gain.setValueAtTime(0.12, rel); g.gain.linearRampToValueAtTime(0, rel + 0.005);   // 5 ms fades in and out
    o.connect(lp); m2.connect(lp); lp.connect(g); g.connect(out);
    const oscs = [o, o2, lfo]; oscs.forEach((x) => { x.start(t0); x.stop(rel + 0.02); });
    return { g, oscs };
  }
  // Play notes follows the Speed setting, like the recording: at 85% it plays 85% as fast as the draft BPM.
  // "In time" plays the drawn rhythm on the BPM grid; "As heard" plays each note when it was really heard.
  function playInfo() {
    if (!D.bpm) return '';
    const sp = S.speed, heard = $('dnPlayMode').value === 'heard';
    const txt = heard ? `real timing${sp !== 1 ? ` at ${Math.round(sp * 100)}% speed` : ''}` : `${Math.round(D.bpm * sp)} BPM${sp !== 1 ? ` (${D.bpm} at ${Math.round(sp * 100)}%)` : ''}`;
    $('dnPlayInfo').textContent = txt;
    $('dnPlay').title = `Play the drafted notes themselves (not the recording) with a sax-like synth at concert (sounding) pitch, lighting each note as it plays. Now: ${heard ? 'each note when it was actually heard in the recording' : 'the rhythm as drawn, on the beat grid'}, ${txt}. It follows the Speed setting, so it matches the recording as you hear it`;
    return txt;
  }
  function synthPlay() {
    if (!D.ev || !D.ev.length) return;
    synthStop(); if (T.player.playing) T.togglePlay();   // the recording stops while the draft plays
    const ac = T.audio(); if (ac.state === 'suspended') ac.resume();
    const out = T.master(), sp = S.speed, heard = $('dnPlayMode').value === 'heard';
    const q = 60 / D.bpm / D.div / sp;   // seconds per grid step at the draft BPM and current speed
    const start = ac.currentTime + 0.08, t0r = heard ? D.ev[0].src.t0 : 0;
    SY.on = true; SY.start = start; SY.q = q; SY.sp = sp; SY.heard = heard; SY.t0r = t0r; SY.sched = [];
    let end = start;
    D.ev.forEach((ev) => {
      if (ev.midi === null || ev.midi === undefined) return;
      const t0 = heard ? start + (ev.src.t0 - t0r) / sp : start + ev.s * q, t1 = heard ? start + (ev.src.t1 - t0r) / sp : start + ev.e * q;
      SY.voices.push(voice(ac, out, ev.midi, t0, t1)); SY.sched.push({ midi: ev.midi, t0, t1, s: ev.s, e: ev.e, ev }); end = Math.max(end, t1);
    });
    SY.timer = setTimeout(synthStop, (end - ac.currentTime) * 1000 + 150);
    $('dnPlay').classList.add('on'); $('dnStop').disabled = false;
  }
  // grid position (in steps) being played now, for the highlight
  function synthPos() {
    const now = T.ctx().currentTime;
    if (!SY.heard) return (now - SY.start) / SY.q;
    const x = SY.sched.find((z) => now >= z.t0 && now < z.t1);
    return x ? x.s + ((now - x.t0) / (x.t1 - x.t0)) * (x.e - x.s) : -1;
  }
  $('dnPlayMode').addEventListener('change', () => { playInfo(); if (SY.on) synthPlay(); });
  $('speed').addEventListener('input', () => playInfo());
  document.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => setTimeout(playInfo, 0)));
  // ½× / 2×: fix a tempo read at half or double speed, then re-run
  ['dnHalf', 'dnDouble'].forEach((id) => $(id).addEventListener('click', () => {
    const v = Math.round((+$('dnBpm').value || D.bpm || 120) * (id === 'dnHalf' ? 0.5 : 2));
    if (v < 40 || v > 300) return;
    $('dnBpm').value = v; D.userBpm = true; run(true);
  }));
  $('dnPlay').addEventListener('click', synthPlay);
  $('dnStop').addEventListener('click', synthStop);
  $('playBtn').addEventListener('click', synthStop, true);   // starting the recording stops the draft
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' && SY.on && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) synthStop(); }, true);

  // light the note under the playhead (or under the synth while Play notes runs)
  let lit = null;
  (function loop() {
    if (!$('draft').hidden && D.els.length) {
      if (SY.lastSp !== S.speed) { SY.lastSp = S.speed; playInfo(); }   // keep the Play notes label in step with Speed
      let hit;
      if (SY.on) { const u = synthPos(); hit = D.els.find((x) => u >= x.s && u < x.e); }
      else { const pos = T.currentPos(); hit = D.els.find((x) => pos >= x.t0 - 0.005 && pos < x.t1 - 0.005); }
      const g = hit ? hit.g : null;
      if (g !== lit) { if (lit) lit.classList.remove('playing'); if (g) g.classList.add('playing'); lit = g; }
    }
    requestAnimationFrame(loop);
  })();
  window.__draft = { run, showStored, pack, D, SY, synthPos, playInfo, asText, track, segment, tempo, synthPlay, synthStop, TENOR_KEY };
})();
