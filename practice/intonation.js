/* Tenor Sax Studio · v38 intonation monitor
 * While a scale or pattern plays with the Tuner ticked, each expected note is compared with the pitch the
 * microphone hears. Only the steady, sustained part of a note counts (attacks, slides between notes and
 * low-confidence readings are ignored). Results colour the stave and keyboard, give a summary after each pass
 * and on Stop, and are kept per note per session in localStorage for the Log tab.
 * Light by design: it only does any work while the tuner is feeding it readings, and it has an off switch. */
(function () {
  'use strict';
  var KEYS = { on: 'saxStudio.ixOn', tol: 'saxStudio.ixTol', hist: 'saxStudio.intonation' };
  var TR = -14;                                   // written → concert (a major 9th down), as in the tuner
  var NAMES = ['C', 'C\u266F', 'D', 'E\u266D', 'E', 'F', 'F\u266F', 'G', 'A\u266D', 'A', 'B\u266D', 'B'];
  var $ = function (id) { return document.getElementById(id); };
  var ls = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lset = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  var nm = function (m) { return NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
  var cfg = { on: ls(KEYS.on) !== '0', tol: [5, 10, 15].indexOf(+ls(KEYS.tol)) >= 0 ? +ls(KEYS.tol) : 10 };
  var LATENCY = 70;                               // ms between a sound and its reading (analyser window + poll)
  var slot = null, run = null, summaryTimer = null, game = false, passCount = 0, railSlot = null;   // game: the Tempo game is measuring (forced on, no pop-up or history)

  var median = function (a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
  // green within the tolerance, amber up to 25 cents, red beyond
  var classify = function (c, tol) { var a = Math.abs(c); return a <= (tol == null ? cfg.tol : tol) ? 'g' : a <= 25 ? 'a' : 'r'; };
  var fmt = function (c) { var r = Math.round(c); return (r > 0 ? '+' : r < 0 ? '\u2212' : '\u00B1') + Math.abs(r) + '\u00A0\u00A2'; };
  var expectedHz = function (written) { return 440 * Math.pow(2, (written + TR - 69) / 12); };

  // ---------- painting (stave notehead, keyboard key, small arrow) ----------
  function paint(s, cents, final) {
    var cls = classify(cents), up = cents > 0;
    if (s.el && s.el.classList) {
      s.el.classList.remove('ix-g', 'ix-a', 'ix-r'); s.el.classList.add('ix-' + cls);
      var svg = s.el.ownerSVGElement;
      if (svg && cls !== 'g') {
        try {
          if (!s.arrow) {
            var bb = s.el.getBBox(), t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            t.setAttribute('class', 'ix-arrow'); t.setAttribute('x', bb.x + bb.width / 2); t.setAttribute('y', Math.max(8, bb.y - 6));   // v40: bigger arrow, a little higher
            t.setAttribute('text-anchor', 'middle'); svg.appendChild(t); s.arrow = t;
            var ctm = svg.getScreenCTM(), k = ctm && ctm.a ? 1 / ctm.a : 1;   // v40: about 26 screen px whatever the stave's scale
            t.style.fontSize = (26 * Math.min(3, Math.max(1, k))).toFixed(1) + 'px';
          }
          s.arrow.textContent = up ? '\u2191' : '\u2193'; s.arrow.setAttribute('data-c', cls);
        } catch (e) { /* not drawn */ }
      } else if (s.arrow) { s.arrow.remove(); s.arrow = null; }
    }
    var k = document.querySelector('.key[data-midi="' + s.midi + '"]');
    if (k) {
      k.classList.remove('ix-g', 'ix-a', 'ix-r', 'ix-up', 'ix-dn'); k.classList.add('ix-' + cls);
      if (cls !== 'g') k.classList.add(up ? 'ix-up' : 'ix-dn');
      k.title = nm(s.midi) + ' ' + fmt(cents) + (final ? '' : ' (listening)');
    }
  }
  function clearMarks() {
    document.querySelectorAll('.key.ix-g,.key.ix-a,.key.ix-r').forEach(function (k) { k.classList.remove('ix-g', 'ix-a', 'ix-r', 'ix-up', 'ix-dn'); });
    document.querySelectorAll('#stave .ix-g,#stave .ix-a,#stave .ix-r').forEach(function (e) { e.classList.remove('ix-g', 'ix-a', 'ix-r'); });
    document.querySelectorAll('#stave .ix-arrow').forEach(function (e) { e.remove(); });
  }

  // ---------- per-note measuring ----------
  function newRun(keepMarks) { run = { t: Date.now(), slots: [], pass: [], passNo: null }; if (!keepMarks) clearMarks(); }
  function closeSlot() {
    if (!slot) return;
    var s = slot; slot = null;
    if (s.devs.length >= 2 && run) {
      var tol = cfg.tol, res = { midi: s.midi, cents: median(s.devs), n: s.devs.length, nIn: s.devs.filter(function (x) { return Math.abs(x) <= tol; }).length, t0: s.t0, at: s.at };
      run.slots.push(res); run.pass.push(res); paint(s, res.cents, true);
      document.dispatchEvent(new CustomEvent('sax:ixnote', { detail: res }));
    }
  }
  function onNote(e) {
    var d = e.detail || {};
    if ((!cfg.on && !game) || !(d.dur > 0) || typeof d.midi !== 'number') return;
    closeSlot();
    if (!run) newRun();
    // v40: the engine counts cycles (set loop, zone, looped scale, next playlist key/repeat): a new cycle is a new pass
    if (d.pass != null) {
      if (run.passNo == null) run.passNo = d.pass;
      else if (d.pass !== run.passNo) { run.passNo = d.pass; if (run.pass.length >= 3 && !game) endPass('loop'); }
    } else if (d.key === '0:0' && run.pass.length >= 3 && !game) endPass('pass');
    slot = { midi: d.midi, at: d.at, t0: performance.now(), dur: d.dur * 1000, devs: [], prev: null, el: document.querySelector('#stave svg .vf-stavenote.playing'), arrow: null };
  }
  // one reading from the tuner: { freq, clarity, rms }
  function onPitch(e) {
    var r = e.detail;
    if ((!cfg.on && !game) || !slot || !r || r.clarity < 0.85 || r.rms < 0.008) return;
    var since = performance.now() - LATENCY - slot.t0;
    if (since < (game ? Math.max(90, 0.2 * slot.dur) : Math.max(110, 0.25 * slot.dur)) || since > 0.92 * slot.dur) return;   // attack / transition: ignore
    var dev = 1200 * Math.log2(r.freq / expectedHz(slot.midi));
    if (Math.abs(dev) > 80) { slot.prev = null; return; }                               // a different note, not an intonation fault
    if (slot.prev !== null && Math.abs(dev - slot.prev) <= 12) {                        // two readings agree: stable
      if (!slot.devs.length) slot.devs.push(slot.prev);
      slot.devs.push(dev);
    }
    slot.prev = dev;
    if (slot.devs.length >= 2) paint(slot, median(slot.devs), false);
  }

  // ---------- summary ----------
  function aggregate(list) {
    var by = {};
    list.forEach(function (s) { var a = by[s.midi] || (by[s.midi] = { midi: s.midi, sum: 0, k: 0, n: 0, nIn: 0 }); a.sum += s.cents; a.k++; a.n += s.n; a.nIn += s.nIn; });
    return Object.keys(by).map(function (m) { var a = by[m]; return { midi: a.midi, avg: a.sum / a.k, pct: a.n ? Math.round(100 * a.nIn / a.n) : 0, reps: a.k, n: a.n, nIn: a.nIn }; }).sort(function (x, y) { return x.midi - y.midi; });
  }
  function tips(notes) {
    var out = [], by = {}; notes.forEach(function (n) { by[n.midi] = n; });
    var mean = function (lo, hi) { var v = notes.filter(function (n) { return n.midi >= lo && n.midi <= hi; }); return v.length ? v.reduce(function (a, n) { return a + n.avg; }, 0) / v.length : null; };
    if (by[73] && by[73].avg >= 8) out.push('Middle C\u266F (C\u266F5) is often sharp on tenor. Try relaxing the embouchure and keeping the throat open on that note, and check it against the tuner.');
    var low = mean(58, 62); if (low !== null && low <= -8) out.push('Low notes often go flat, especially when played quietly. Try a little more air support, and check you are not biting down.');
    var palm = mean(86, 89); if (palm !== null && palm >= 8) out.push('The palm keys (D6 to F6) often run sharp. A more relaxed embouchure and a gentler, steadier air stream may bring them down.');
    var all = notes.length ? notes.reduce(function (a, n) { return a + n.avg; }, 0) / notes.length : 0;
    if (all >= 8) out.push('Overall you were a little sharp. If it happens on every note, the mouthpiece may need to go out a touch.');
    else if (all <= -8) out.push('Overall you were a little flat. If it happens on every note, the mouthpiece may need to go in a touch, or the horn may still be cold.');
    if (!out.length && notes.length && notes.every(function (n) { return Math.abs(n.avg) <= cfg.tol; })) out.push('Every note was close to the middle. Nicely centred.');
    return out.slice(0, 3);
  }
  var esc = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  function box() {
    var b = $('ixSummary');
    if (!b) {
      b = document.createElement('div'); b.id = 'ixSummary'; b.className = 'ix-summary'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Intonation summary'); b.hidden = true;
      (railSlot || document.body).appendChild(b);
      b.classList.toggle('ix-in-rail', !!railSlot);
      b.addEventListener('click', function (e) { if (e.target.closest('.ix-x')) { b.dataset.userClosed = '1'; hideSummary(); } });
    }
    return b;
  }
  function hideSummary() { var b = $('ixSummary'); if (b) b.hidden = true; clearTimeout(summaryTimer); }
  function showSummary(list, title, keep) {
    var notes = aggregate(list); if (list.length < 3) return null;
    var tolN = 0, allN = 0; notes.forEach(function (n) { tolN += n.nIn; allN += n.n; });
    var pct = allN ? Math.round(100 * tolN / allN) : 0;
    var worst = notes.slice().sort(function (a, b) { return Math.abs(b.avg) - Math.abs(a.avg); }).slice(0, 3);
    var h = '<div class="ix-h"><b>' + esc(title) + '</b><span>' + pct + '% in tune \u00B7 \u00B1' + cfg.tol + '\u00A0\u00A2 \u00B7 ' + notes.length + ' notes</span><button type="button" class="ix-x" aria-label="Close" title="Close">\u00D7</button></div>';
    h += '<div class="ix-worst"><i>Furthest out</i>' + worst.map(function (n) { var c = classify(n.avg); return '<span class="ix-c' + c + '">' + nm(n.midi) + ' ' + fmt(n.avg) + (Math.abs(n.avg) > cfg.tol ? (n.avg > 0 ? ' \u2191' : ' \u2193') : '') + '</span>'; }).join('') + '</div>';
    h += '<div class="ix-grid">' + notes.map(function (n) { return '<span class="ix-c' + classify(n.avg) + '" title="' + nm(n.midi) + ': average ' + fmt(n.avg) + ', in tune ' + n.pct + '% of the time"><b>' + nm(n.midi) + '</b> ' + fmt(n.avg) + ' <em>' + n.pct + '%</em></span>'; }).join('') + '</div>';
    var t = tips(notes); if (t.length) h += '<ul class="ix-tips">' + t.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    h += '<p class="ix-foot">Saved for the Log tab (Intonation) when you stop.</p>';
    var b = box();
    // v40: the close button is kept (moved), so its id and listeners survive each update
    var oldX = b.querySelector('.ix-x');
    if (oldX) oldX.remove();
    b.innerHTML = h;
    var newX = b.querySelector('.ix-x');
    if (oldX && newX) newX.replaceWith(oldX);
    b.hidden = false;
    clearTimeout(summaryTimer); if (!keep) summaryTimer = setTimeout(hideSummary, 14000);
    return { notes: notes, pct: pct, worst: worst, tips: t };
  }
  function endPass(kind) {
    closeSlot();
    var list = run ? run.pass : []; if (run) run.pass = [];
    if (list.length >= 3) { passCount++; showSummary(list, 'Pass ' + passCount + ' done', true); }   // v40: stays until the next loop replaces it
  }

  // ---------- history ----------
  function loadHist() { try { var a = JSON.parse(ls(KEYS.hist) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveSession(notes) {
    if (!notes.length) return;
    var a = loadHist(), o = {};
    notes.forEach(function (n) { o[n.midi] = [Math.round(n.avg * 10) / 10, n.n, n.nIn]; });
    a.push({ t: Date.now(), tol: cfg.tol, notes: o });
    while (a.length > 150) a.shift();
    lset(KEYS.hist, JSON.stringify(a));
  }
  function endRun() {
    closeSlot();
    var r = run; run = null;
    if (game) return null;
    passCount = 0;
    if (!r || r.slots.length < 3) return null;
    var sum = showSummary(r.slots, r.slots.length === r.pass.length ? 'Intonation' : 'Whole session', true);
    saveSession(aggregate(r.slots));
    return sum;
  }

  // ---------- wiring ----------
  document.addEventListener('sax:note', onNote);
  document.addEventListener('sax:pitch', onPitch);
  document.addEventListener('sax:play', function () {
    if (!cfg.on || game) return;
    if (run && run.pass.length >= 3) endPass('key');     // a new key at the barline: the previous pass is complete
    else if (!run) newRun(true);   // v40: the last result stays on show until the new one replaces it
  });
  document.addEventListener('sax:stop', function () {
    // a key change in a play list can fire a stop and an instant restart: only treat it as the end if nothing is playing shortly after
    setTimeout(function () {
      var playing = false; try { playing = !!(window.__sax && window.__sax.isPlaying && window.__sax.isPlaying()); } catch (e) { /* none */ }
      if (!playing) endRun();
    }, 180);
  });

  function setOn(v) {
    cfg.on = !!v; lset(KEYS.on, cfg.on ? '1' : '0'); if ($('ixOn')) $('ixOn').checked = cfg.on;
    if ($('ixMain')) $('ixMain').checked = cfg.on;
    if (cfg.on) { var t = $('tunerOn'); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); } }
    if (!cfg.on) { slot = null; run = null; clearMarks(); hideSummary(); }
    accVal();
  }
  function accVal() { var v = document.querySelector('[data-acc="acc-intonation"]'); if (v) v.textContent = cfg.on ? 'On \u00B7 \u00B1' + cfg.tol + ' \u00A2' : 'Off'; }
  // v40: the results box lives in the black circle rail, below the circle (on wide screens)
  function placeBox() {
    var wheel = document.querySelector('.cover59 .c-wheel'), b = $('ixSummary');
    railSlot = wheel;
    if (b && railSlot && b.parentNode !== railSlot) { railSlot.appendChild(b); }
    if (b) b.classList.toggle('ix-in-rail', !!railSlot);
    var tg = $('tgPanel'); if (tg && railSlot && tg.parentNode !== railSlot) railSlot.appendChild(tg);
  }
  function bindUI() {
    var on = $('ixOn'), tol = $('ixTol'), clr = $('ixClear');
    if (on) { on.checked = cfg.on; on.addEventListener('change', function () { setOn(on.checked); }); }
    var main = $('ixMain');
    if (main) { main.checked = cfg.on; main.addEventListener('change', function () { setOn(main.checked); }); }   // v40: same saved setting as Settings
    if (tol) { tol.value = String(cfg.tol); tol.addEventListener('change', function () { cfg.tol = +tol.value; lset(KEYS.tol, String(cfg.tol)); accVal(); }); }
    if (clr) clr.addEventListener('click', function () { if (confirm('Delete the saved intonation history?')) { try { localStorage.removeItem(KEYS.hist); } catch (e) { /* none */ } } });
    accVal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bindUI(); placeBox(); }); else { bindUI(); placeBox(); }

  window.__ix = {
    cfg: cfg, classify: classify, aggregate: aggregate, tips: tips, expectedHz: expectedHz, nm: nm, loadHist: loadHist, KEYS: KEYS,
    run: function () { return run; }, endRun: endRun, closeNow: closeSlot, setGame: function (v) { game = !!v; if (game) { hideSummary(); } if (game && !run) newRun(); }, isGame: function () { return game; }, showSummary: showSummary, hideSummary: hideSummary,
    setTol: function (t) { cfg.tol = t; lset(KEYS.tol, String(t)); if ($('ixTol')) $('ixTol').value = String(t); accVal(); },
    setOn: setOn
  };
})();
