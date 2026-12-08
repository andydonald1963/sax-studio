/* Tenor Sax Studio · v39 Tempo game (tempo ladder)
 * Tick "Tempo game" (next to the Tuner), then press Play. The scale or pattern plays one pass at a time. A pass is
 * good when every note is heard with a steady pitch inside the intonation tolerance and every note starts within the
 * timing window. Three good passes in a row raise the tempo one step; a bad pass starts the count again.
 * Light by design: it only listens while the game is running. Nothing here runs when the box is unticked. */
(function () {
  'use strict';
  var K = { on: 'saxStudio.tempoGame', cfg: 'saxStudio.tempoGameCfg', ladder: 'saxStudio.tempoLadder' };
  var $ = function (id) { return document.getElementById(id); };
  var ls = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lset = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var NAMES = ['C', 'C\u266F', 'D', 'E\u266D', 'E', 'F', 'F\u266F', 'G', 'A\u266D', 'A', 'B\u266D', 'B'];
  var nm = function (m) { return NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
  var WINS = { relaxed: 90, normal: 60, strict: 35 };
  var cfg = { start: 60, target: 120, step: 4, win: 'normal', mode: 'stay', lat: 0, gap: 1600 };
  try { Object.assign(cfg, JSON.parse(ls(K.cfg) || '{}')); } catch (e) { /* keep defaults */ }
  var fixCfg = function () {
    cfg.start = clamp(Math.round(+cfg.start) || 60, 40, 236); cfg.target = clamp(Math.round(+cfg.target) || 120, cfg.start, 240);
    cfg.step = [2, 4, 6, 10].indexOf(+cfg.step) >= 0 ? +cfg.step : 4; cfg.win = WINS[cfg.win] ? cfg.win : 'normal';
    cfg.mode = cfg.mode === 'move' ? 'move' : 'stay'; cfg.lat = clamp(Math.round(+cfg.lat) || 0, -150, 300); cfg.gap = clamp(+cfg.gap || 1600, 200, 6000);
  };
  fixCfg();
  var G = { on: ls(K.on) === '1', running: false, state: 'idle', keys: [], ki: 0, lad: {}, pass: null, saved: null, timer: null, last: null };
  var S = function () { return window.__sax; };
  var IX = function () { return window.__ix; };

  // ---------- saved results ----------
  function loadStore() { try { var o = JSON.parse(ls(K.ladder) || '{}'); return { ladders: o.ladders || {}, log: Array.isArray(o.log) ? o.log : [] }; } catch (e) { return { ladders: {}, log: [] }; } }
  function saveStore(o) { while (o.log.length > 300) o.log.shift(); lset(K.ladder, JSON.stringify(o)); }
  function record(kid, label, pat, tempo, ev) {
    var o = loadStore(), l = o.ladders[kid] || (o.ladders[kid] = { key: label, pattern: pat, best: 0, done: 0, t: 0 });
    l.key = label; l.pattern = pat; l.t = Date.now();
    if (tempo > l.best) l.best = tempo;
    if (ev === 'done') l.done++;
    o.log.push({ t: Date.now(), kid: kid, key: label, pattern: pat, tempo: tempo, ev: ev });
    saveStore(o); return l;
  }
  var bestFor = function (kid) { var l = loadStore().ladders[kid]; return l ? l.best : 0; };

  // ---------- which key and pattern ----------
  function patternLabel() { var s = $('patternPick') || $('patternSel'); return s && s.selectedOptions && s.selectedOptions[0] ? s.selectedOptions[0].textContent.trim() : (S().state.pattern || 'Straight scale'); }
  function keyLabelNow() { var o = $('keySel') && $('keySel').selectedOptions[0]; return o ? o.textContent.split(' \u00B7 ')[0].trim() : 'this key'; }
  function describe(seg) {
    if (seg) return { kid: seg.value + '|' + (S().state.pattern || ''), label: (seg.label || '').split(' \u00B7 ')[0] || seg.value, pat: patternLabel() };
    return { kid: $('keySel').value + '|' + (S().state.pattern || ''), label: keyLabelNow(), pat: patternLabel() };
  }
  function buildKeys() {
    var segs = [];
    try { if (window.__spl && window.__spl.buildPlaySegs) segs = window.__spl.buildPlaySegs() || []; } catch (e) { segs = []; }
    return segs.length ? segs : [null];
  }

  // ---------- a ring of the microphone signal, for onset timing ----------
  var ring = null;
  function startTaps() {
    var s = S(), tn = s.tunerObj(), ctx = s.audioCtx(); if (!tn.an) return false;
    var sr = ctx.sampleRate;
    ring = { sr: sr, len: Math.ceil(sr * 3), buf: new Float32Array(Math.ceil(sr * 3)), clock: Math.round(ctx.currentTime * sr), tmp: new Float32Array(2048) };
    G.tapTimer = setInterval(function () {
      var r = ring; if (!r || !tn.an) return;
      var clock = Math.round(ctx.currentTime * r.sr), n = clock - r.clock;
      if (n <= 0) return;
      tn.an.getFloatTimeDomainData(r.tmp);
      if (n > 2048) { r.clock = clock - 2048; n = 2048; }
      for (var k = 0; k < n; k++) r.buf[(r.clock + 1 + k) % r.len] = r.tmp[2048 - n + k];
      r.clock = clock;
      pending(false);
    }, 20);
    // extra pitch readings (about every 40 ms) so short notes still get a steady reading
    G.fastTimer = setInterval(function () {
      var r = s.tunerSample(); if (r && r.freq) document.dispatchEvent(new CustomEvent('sax:pitch', { detail: { freq: r.freq, clarity: r.clarity, rms: r.rms } }));
    }, 40);
    return true;
  }
  function stopTaps() { clearInterval(G.tapTimer); clearInterval(G.fastTimer); G.tapTimer = G.fastTimer = null; ring = null; }
  var rx = function (i) { var L = ring.len; return ring.buf[((i % L) + L) % L]; };

  // onset of one expected note: returns { t (audio seconds), via } or null when it cannot be measured
  function onsetOf(n, prev) {
    var sr = ring.sr, s0 = Math.round((n.at - 0.12) * sr), s1 = Math.min(ring.clock, Math.round((n.at + Math.min(n.dur, 0.6)) * sr));
    var tau = sr / (440 * Math.pow(2, (n.midi - 14 - 69) / 12)), W = Math.max(192, Math.round(1.2 * tau));
    var lagLo = Math.round(tau * 0.9), lagHi = Math.round(tau * 1.1), stride = Math.max(1, Math.round((lagHi - lagLo) / 24));
    // the pitch heard in the window that ends at p: the lag with the smallest difference, refined between samples (cents from the expected note)
    var estimate = function (p) {
      var dl = [], lags = [], en = 0, best = -1, bd = 9;
      for (var lag = lagLo; lag <= lagHi; lag += stride) {
        var d = 0, e = 0;
        for (var j = p - W; j < p; j++) { var a = rx(j), b = rx(j - lag), df = a - b; d += df * df; e += a * a + b * b; }
        var c = e > 0 ? d / e : 2; dl.push(c); lags.push(lag); if (e / (2 * W) > en) en = e / (2 * W);
        if (c < bd) { bd = c; best = dl.length - 1; }
      }
      if (best < 0 || Math.sqrt(en) < 0.006) return null;
      var l = lags[best], sh = 0;
      if (best > 0 && best < dl.length - 1) { var A = dl[best - 1], B = dl[best], C = dl[best + 1], den = A - 2 * B + C; if (den > 0) sh = clamp(0.5 * (A - C) / den, -1, 1) * stride; }
      return { cents: 1200 * Math.log2(tau / (l + sh)), c: bd };
    };
    var match = function (p) { var r = estimate(p); return !!r && r.c < 0.12 && Math.abs(r.cents) < 35; };
    var sameAsPrev = prev && ((prev.midi - n.midi) % 12 === 0);
    if (!sameAsPrev) {
      var run = 0, first = -1, STEP = 256;
      for (var p = s0; p <= s1; p += STEP) {
        if (match(p)) { if (first < 0) first = p; if (++run >= 3) break; } else { run = 0; first = -1; }
      }
      if (run >= 3 && first > s0) {
        var q = first; for (var pp = first - STEP + 32; pp < first; pp += 32) if (match(pp)) { q = pp; break; }
        return { t: (q - 0.78 * (W + tau)) / sr, via: 'pitch' };
      }
    }
    // same note again, or already sounding: look for a rise in loudness instead
    var B = 128, prevE = [];
    for (var b0 = s0 - 6 * B; b0 + B <= s1; b0 += B) {
      var ss = 0; for (var i = 0; i < B; i++) { var v = rx(b0 + i); ss += v * v; }
      var rms = Math.sqrt(ss / B);
      if (b0 >= s0 && prevE.length >= 4 && rms > 0.01 && rms > 2 * Math.max(0.0005, Math.min.apply(null, prevE.slice(-6)))) return { t: (b0 + B / 2) / sr, via: 'energy' };
      prevE.push(rms);
    }
    return null;
  }
  function pending(force) {
    var P = G.pass; if (!P || !ring) return;
    for (var i = 0; i < P.notes.length; i++) {
      var n = P.notes[i]; if (n.done) continue;
      var end = Math.round((n.at + Math.min(n.dur, 0.6)) * ring.sr) + 1500;
      if (!force && ring.clock < end) return;
      if (ring.clock - Math.round((n.at - 0.12) * ring.sr) > ring.len - 4096) { n.done = true; n.onset = null; continue; }   // fell out of the ring
      n.done = true; n.onset = onsetOf(n, P.notes[i - 1]);
      if (!force) return;   // one note per tick keeps the page light
    }
  }

  // ---------- judging a pass ----------
  function beatText(n, P) {
    var bs = 60 / n.tempo, rel = (n.at - P.notes[0].at) / bs, whole = Math.floor(rel + 1e-6), frac = rel - whole;
    return 'Beat ' + (whole + 1) + (frac > 0.25 ? '&' : '');
  }
  function judge(P) {
    var tol = IX().cfg.tol, win = WINS[cfg.win], issues = [];
    P.notes.forEach(function (n, i) {
      var r = P.res[n.at], onsetErr = null;
      if (n.onset && n.onset.t != null) onsetErr = (n.onset.t - n.at) * 1000 - cfg.lat;
      n.cents = r ? r.cents : null; n.err = onsetErr;
      if (!r) { issues.push({ i: i, text: nm(n.midi) + ' was not heard clearly' }); return; }
      if (Math.abs(r.cents) > tol) { issues.push({ i: i, text: nm(n.midi) + ' was ' + Math.round(Math.abs(r.cents)) + ' \u00A2 ' + (r.cents > 0 ? 'sharp' : 'flat') }); return; }
      if (onsetErr !== null && Math.abs(onsetErr) > win) issues.push({ i: i, text: beatText(n, P) + (onsetErr > 0 ? ' late' : ' early') + ' by ' + Math.round(Math.abs(onsetErr)) + ' ms' });
    });
    var heard = P.notes.filter(function (n) { return P.res[n.at]; }).length;
    if (!heard) return { good: false, reason: 'No notes heard. Check the microphone and play along.', issues: issues };
    var reason = issues.length ? issues[0].text + (issues.length > 1 ? ' (+' + (issues.length - 1) + ' more)' : '') : '';
    return { good: !issues.length, reason: reason, issues: issues };
  }

  // ---------- the panel ----------
  function panel() {
    var p = $('tgPanel');
    if (p) return p;
    p = document.createElement('div'); p.id = 'tgPanel'; p.className = 'tg-panel'; p.setAttribute('role', 'status'); p.hidden = true;
    p.innerHTML = '<div class="tg-h"><b>Tempo game</b><button type="button" id="tgStop" title="Stop the game">\u25A0 Stop</button></div>'
      + '<div class="tg-row"><span id="tgStreak" class="tg-dots" title="Good passes in a row (3 raises the tempo)">\u25CB\u25CB\u25CB</span><span id="tgTempo" class="tg-tempo">60 bpm</span><span class="tg-to">\u2192 <span id="tgTarget">120</span></span></div>'
      + '<div class="tg-sub">Best <b id="tgBest">\u2013</b> \u00B7 <span id="tgKey"></span></div>'
      + '<div id="tgMsg" class="tg-msg" aria-live="polite"></div>';
    document.body.appendChild(p);
    p.querySelector('#tgStop').addEventListener('click', function () { if (G.running) endGame('Stopped'); else p.hidden = true; });
    return p;
  }
  var cur = function () { return G.keys[G.ki] || null; };
  function lad(seg) { var d = describe(seg), l = G.lad[d.kid]; if (!l) l = G.lad[d.kid] = { tempo: cfg.start, streak: 0, cleared: false, d: d }; l.d = d; return l; }
  function paint(msg, cls) {
    var p = panel(), seg = cur(), l = G.running ? lad(seg) : null, d = describe(seg);
    p.hidden = !G.on && !G.running;
    $('tgStreak').textContent = '\u25CF'.repeat(l ? l.streak : 0) + '\u25CB'.repeat(3 - (l ? l.streak : 0));
    $('tgTempo').textContent = (l ? l.tempo : cfg.start) + ' bpm'; $('tgTarget').textContent = cfg.target;
    var b = bestFor(d.kid); $('tgBest').textContent = b ? b + ' bpm' : '\u2013'; $('tgKey').textContent = d.label + ' \u00B7 ' + d.pat;
    if (msg !== undefined) { var m = $('tgMsg'); m.textContent = msg; m.className = 'tg-msg' + (cls ? ' ' + cls : ''); }
    p.classList.toggle('tg-run', G.running);
  }

  // ---------- running the game ----------
  function setTempoNow(t) {
    var s = S(); s.state.tempo = t;
    if ($('tempo')) $('tempo').value = t; if ($('tempoVal')) $('tempoVal').textContent = '\u2669 = ' + t;   // no 'input' event: the play list's own tempo boxes stay as they are
  }
  async function nextPass() {
    if (!G.running) return;
    var s = S(), seg = cur(), l = lad(seg);
    if (seg && seg.apply) { try { seg.apply(); } catch (e) { /* keep the key on the stave */ } }
    s.state.loopMode = 'off'; setTempoNow(l.tempo);
    G.pass = { notes: [], res: {}, t: Date.now() }; G.state = 'playing';
    paint('Play along: count-in, then the scale.');
    try { await s.startPlayback(); } catch (e) { endGame('Could not start playback'); }
  }
  function finishPass() {
    if (!G.running || !G.pass) return;
    pending(true);
    var P = G.pass, seg = cur(), l = lad(seg), d = l.d, J = judge(P), tempo = l.tempo, ev = 'pass', stepped = false, cleared = false, msg;
    if (J.good) {
      l.streak++;
      if (l.streak >= 3) {
        if (tempo >= cfg.target) { cleared = true; l.cleared = true; ev = 'done'; record(d.kid, d.label, d.pat, tempo, 'done'); }
        else { record(d.kid, d.label, d.pat, tempo, 'step'); l.tempo = Math.min(cfg.target, tempo + cfg.step); l.streak = 0; stepped = true; ev = 'step'; }
      }
      msg = cleared ? '\u2605 Target ' + cfg.target + ' reached on ' + d.label + '!' : stepped ? 'Three in a row. Up to ' + l.tempo + '.' : 'Good pass.';
    } else { l.streak = 0; msg = J.reason; }
    G.last = { good: J.good, reason: J.reason, streak: l.streak, tempo: tempo, next: l.tempo, stepped: stepped, cleared: cleared, issues: J.issues, notes: P.notes.length };
    document.dispatchEvent(new CustomEvent('sax:tgpass', { detail: G.last }));
    G.state = 'between';
    paint(msg, J.good ? (cleared ? 'win' : 'ok') : 'bad');
    if (cleared) { var pn = panel(); pn.classList.add('tg-win'); setTimeout(function () { pn.classList.remove('tg-win'); }, 4000); }
    // which key next
    var more = true;
    if (cleared || (stepped && cfg.mode === 'move')) {
      var n = G.keys.length, nextI = -1;
      for (var k = 1; k <= n; k++) { var j = (G.ki + k) % n; if (!lad(G.keys[j]).cleared && (j !== G.ki || !cleared)) { nextI = j; break; } }
      if (nextI < 0) more = false; else G.ki = nextI;
    }
    if (!more) { setTimeout(function () { if (G.running) endGame(cleared && G.keys.length > 1 ? 'All keys cleared' : 'Target reached'); }, 400); return; }
    if (cleared) { var nm2 = describe(cur()).label; setTimeout(function () { if (G.running && G.state === 'between') paint('Next key: ' + nm2); }, cfg.gap * 0.55); }
    G.timer = setTimeout(nextPass, cleared ? cfg.gap + 1800 : cfg.gap);
  }
  function endGame(why) {
    clearTimeout(G.timer);
    var s = S(), was = G.running; G.running = false; G.state = 'idle'; stopTaps();
    try { if (IX()) { IX().closeNow(); IX().setGame(false); } } catch (e) { /* none */ }
    if (was && G.saved) { s.state.loopMode = G.saved.loop; setTempoNow(G.saved.tempo); }
    G.saved = null;
    try { if (s.isPlaying()) s.stopPlayback(); } catch (e) { /* idle */ }
    paint(why || 'Stopped', '');
  }
  async function beginGame() {
    var s = S();
    if (!s || s.state.mode !== 'scales' || !s.state.key) { paint('The Tempo game plays a scale or pattern: choose Scales first.', 'bad'); return; }
    if (!IX()) { paint('The intonation monitor did not load.', 'bad'); return; }
    paint('Starting the tuner\u2026');
    var ok = false; try { ok = await s.tunerEnsure(); } catch (e) { ok = false; }
    if (!ok || !s.tunerObj().an) { paint('The game listens through the microphone. Allow it (or open the app from https) and press Play again.', 'bad'); return; }
    G.keys = buildKeys(); G.ki = 0; G.lad = {};
    G.saved = { loop: s.state.loopMode, tempo: s.state.tempo };
    G.running = true; IX().setGame(true);
    if (!startTaps()) { endGame('No microphone signal'); return; }
    paint('');
    nextPass();
  }
  // the Play button / Space while the box is ticked
  window.__tgToggle = function () {
    if (!G.on) return false;
    var s = S(); if (!s || s.state.mode !== 'scales') return false;
    if (G.running) { endGame('Stopped'); return true; }
    if (s.isPlaying()) return false;
    beginGame(); return true;
  };

  document.addEventListener('sax:note', function (e) {
    var d = e.detail || {};
    if (!G.running || G.state !== 'playing' || !G.pass || !(d.dur > 0) || typeof d.at !== 'number') return;
    G.pass.notes.push({ midi: d.midi, at: d.at, dur: d.dur, tempo: S().state.tempo, done: false, onset: null });
  });
  document.addEventListener('sax:ixnote', function (e) { if (G.running && G.pass && e.detail && e.detail.at != null) G.pass.res[e.detail.at] = e.detail; });
  document.addEventListener('sax:stop', function (e) {
    if (!G.running || G.state !== 'playing') return;
    var nat = e.detail && e.detail.natural;
    if (nat && G.pass && G.pass.notes.length >= 3) { G.state = 'judging'; try { IX().closeNow(); } catch (err) { /* none */ } setTimeout(finishPass, 350); }
    else endGame('Stopped');
  });

  // ---------- settings + tick box ----------
  function bindUI() {
    var box = $('tempoGame');
    if (box) {
      box.checked = G.on;
      box.addEventListener('change', function () {
        G.on = box.checked; lset(K.on, G.on ? '1' : '0');
        if (G.on) {
          var t = $('tunerOn');
          if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); }   // the game listens through the Tuner
          paint('Press Play to start at ' + cfg.start + ' bpm.', '');
        } else { if (G.running) endGame('Stopped'); panel().hidden = true; }
        accVal();
      });
    }
    var set = function (id, key, num) {
      var el = $(id); if (!el) return;
      el.value = String(cfg[key]);
      el.addEventListener('change', function () { cfg[key] = num ? +el.value : el.value; fixCfg(); lset(K.cfg, JSON.stringify(cfg)); el.value = String(cfg[key]); ['tgStartIn', 'tgTargetIn'].forEach(function (i) { if ($(i)) $(i).value = String(i === 'tgStartIn' ? cfg.start : cfg.target); }); accVal(); if (G.on && !G.running) paint(undefined); });
    };
    set('tgStartIn', 'start', true); set('tgTargetIn', 'target', true); set('tgStepSel', 'step', true); set('tgWinSel', 'win', false); set('tgModeSel', 'mode', false); set('tgLatIn', 'lat', true);
    if ($('tgClear')) $('tgClear').addEventListener('click', function () { if (confirm('Delete every saved best tempo and the tempo ladder record?')) { try { localStorage.removeItem(K.ladder); } catch (e) { /* none */ } paint(undefined); } });
    accVal();
    if (G.on) { paint('Press Play to start at ' + cfg.start + ' bpm.', ''); }
  }
  function accVal() { var v = document.querySelector('[data-acc="acc-tempogame"]'); if (v) v.textContent = G.on ? 'On \u00B7 ' + cfg.start + '\u2013' + cfg.target : 'Off'; }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI); else bindUI();

  window.__tg = { cfg: cfg, WINS: WINS, G: G, judge: judge, beginGame: beginGame, endGame: endGame, last: function () { return G.last; }, loadStore: loadStore, fixCfg: fixCfg,
    setCfg: function (o) { Object.assign(cfg, o); fixCfg(); lset(K.cfg, JSON.stringify(cfg)); }, setOn: function (v) { var b = $('tempoGame'); if (b && b.checked !== !!v) { b.checked = !!v; b.dispatchEvent(new Event('change', { bubbles: true })); } } };
})();
