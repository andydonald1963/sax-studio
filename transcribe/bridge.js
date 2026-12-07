/* Combined app: talks to the shell (top bar) by postMessage, so each section keeps its own page and state. */
(() => {
  'use strict';
  if (parent === window) return;   // opened on its own: nothing to do
  document.documentElement.classList.add('in-shell');   // the top bar has ? Help and Hints
  const app = location.pathname.includes('/practice/') ? 'practice' : 'transcribe';
  function pause() {
    if (app === 'practice') {
      if (window.__spl && window.__spl.state().on) window.__spl.stop();
      if (window.__lt && window.__lt.running && window.__lt.running()) window.__lt.stop('stopped');
      const S = window.__sax; if (S) { if (S.isPlaying()) S.stopPlayback(); if (S.playStateNow && S.playStateNow() === 'metro') S.stopMetronome(); }
    } else {
      const T = window.__tx, K = window.__takes;
      if (K && K.rec && K.rec()) return;   // never stop a recording behind your back
      if (T && T.player.playing) { T.player.stop(); T.drawNow(); }
      const ds = document.getElementById('dnStop'); if (ds && !ds.disabled) ds.click();
    }
  }
  let breakHeld = null;
  function breakPause() {
    breakHeld = null;
    if (app === 'practice') {
      if (window.__spl && window.__spl.state().on) { breakHeld = { kind: 'list' }; window.__spl.stop(); }
      else if (window.__lt && window.__lt.running && window.__lt.running()) { breakHeld = { kind: 'lt' }; window.__lt.stop('stopped'); }
      else {
        const S = window.__sax;
        if (S && S.playStateNow && S.playStateNow() === 'metro') { breakHeld = { kind: 'metro' }; S.stopMetronome(); }
        else if (S && S.isPlaying()) { breakHeld = { kind: 'play' }; S.stopPlayback(); }
      }
    } else {
      const T = window.__tx, K = window.__takes;
      if (K && K.rec && K.rec()) return;   // never stop a recording behind your back
      const ds = document.getElementById('dnStop'); if (ds && !ds.disabled) ds.click();
      if (window.__icu && window.__icu.pauseForBreak && window.__icu.pauseForBreak()) breakHeld = { kind: 'icu' };
      else if (T && T.player.playing) {
        breakHeld = { kind: 'tx', spec: T.player.spec, pos: T.currentPos() };
        T.player.stop(); if (T.drawNow) T.drawNow();
      }
    }
  }
  function breakResume() {
    const h = breakHeld; breakHeld = null; if (!h) return;
    try {
      if (app === 'practice') {
        if (h.kind === 'list' && window.__spl) window.__spl.play();
        else if (h.kind === 'lt' && window.__lt) window.__lt.start();
        else if (h.kind === 'metro' && window.__sax) window.__sax.startMetronome();
        else if (h.kind === 'play' && window.__sax) window.__sax.startPlayback();
      } else {
        if (h.kind === 'icu' && window.__icu && window.__icu.resumeFromBreak) window.__icu.resumeFromBreak();
        else if (h.kind === 'tx' && window.__tx) {
          const spec = h.spec && h.spec.kind === 'once' ? { kind: 'free' } : (h.spec || { kind: 'free' });
          window.__tx.player.start(spec, h.pos);
          if (window.__tx.drawNow) window.__tx.drawNow();
        }
      }
    } catch (e) { /* */ }
  }
  function status() {
    let playing = false, recording = false;
    if (app === 'practice') { const S = window.__sax; playing = !!(S && S.isPlaying()); }
    else { playing = !!(window.__tx && window.__tx.player.playing); recording = !!(window.__takes && window.__takes.rec && window.__takes.rec()); }
    return { type: 'sax:status', app, playing, recording, hints: !!(window.__help && window.__help.hints()) };
  }
  // "Smoother sound on tablets": the pane you are not looking at parks its audio engine, so only one runs at a time
  const smoothOn = () => !!(window.__smoothAudio && window.__smoothAudio.on());
  const ctxOf = () => (app === 'practice' ? (window.__sax && window.__sax.audioContext && window.__sax.audioContext()) : (window.__tx && window.__tx.audioIfAny && window.__tx.audioIfAny()));
  const busy = () => {
    if (app === 'practice') {
      const S = window.__sax, tn = document.getElementById('tunerOn');
      return !!((S && (S.isPlaying() || S.playStateNow() === 'metro')) || (window.__lt && window.__lt.running && window.__lt.running()) || (window.__spl && window.__spl.state().on) || (tn && tn.checked));
    }
    return !!((window.__takes && window.__takes.rec && window.__takes.rec()) || (window.__tx && window.__tx.player.playing));
  };
  let parkT = null;
  function park() { clearTimeout(parkT); if (!smoothOn()) return; parkT = setTimeout(() => { const c = ctxOf(); if (c && c.state === 'running' && !busy()) c.suspend().catch(() => {}); }, 600); }
  function unpark() { clearTimeout(parkT); const c = ctxOf(); if (c && c.state === 'suspended' && smoothOn()) c.resume().catch(() => {}); }
  window.__parkAudio = { park, unpark };
  window.addEventListener('message', (e) => {
    const d = e.data || {}; if (typeof d !== 'object' || !d.type) return;
    if (d.type === 'sax:pause') park(); else if (d.type === 'sax:focus') unpark();
    if (d.type === 'sax:pause') pause();
    else if (d.type === 'sax:break-pause') breakPause();
    else if (d.type === 'sax:break-resume') breakResume();
    else if (d.type === 'sax:help' && window.__help) window.__help.openHelp();
    else if (d.type === 'sax:tour' && window.__help) window.__help.startTour();
    else if (d.type === 'sax:hints' && window.__help) window.__help.setHints(d.on, true);
    else if (d.type === 'sax:offer-answered' && window.__help) window.__help.hideOffer(false);
    else if (d.type === 'sax:focus') { try { window.focus(); (document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body).focus({ preventScroll: true }); } catch (er) { /* */ } }
  });
  // ---------- Practice log: report what was played; the top bar keeps the log ----------
  const send = (entry) => { try { parent.postMessage({ type: 'sax:log', entry }, '*'); } catch (e) { /* */ } };
  const txt = (id) => { const el = document.getElementById(id); return el && el.selectedOptions && el.selectedOptions[0] ? el.selectedOptions[0].textContent.trim() : ''; };
  if (app === 'practice') {
    let run = null;
    const describe = () => {
      const S = window.__sax, st = S ? S.state : {}, mode = document.body.dataset.mode || 'scales';
      const segOn = (id) => { const b = document.querySelector('#' + id + ' button.on'); return b ? b.textContent.trim() : ''; };
      let what = mode === 'scales' ? txt('scaleSel') : mode === 'chords' ? 'Chords: ' + (txt('chordSel') || segOn('chordSeg') || 'chord') : 'Progression: ' + txt('progSel');
      if (mode === 'scales' && /minor/i.test(what) && st.minorForm && st.minorForm !== 'natural') what += ' (' + st.minorForm + ')';
      const sp = window.__spl && window.__spl.state();
      what = what.replace(/\s*\([^)]*\)\s*$/, '');
      return { kind: 'practice', what, key: txt('keySel').split(' · ')[0], pattern: mode === 'scales' ? txt('patternSel') : '', tempo: st.tempo, keys: st.thruKeys > 1 ? st.thruKeys : 1, list: !!(sp && sp.on) };
    };
    setInterval(() => { const S = window.__sax; if (S && S.isPlaying() && !run) run = { t: Date.now(), d: describe() }; }, 200);
    document.addEventListener('sax:stop', (e) => {
      if (!run) return; const secs = Math.round((Date.now() - run.t) / 1000), nat = !!(e.detail && e.detail.natural);
      if (nat || secs >= 30) send(Object.assign({ t: run.t, secs, reps: 1, done: nat }, run.d));   // played to the end, or looped for 30 s+
      run = null;
    });
  } else {
    let ses = null, wasPlay = false, wasRec = false, tick = Date.now();
    setInterval(() => {
      const T = window.__tx, K = window.__takes; if (!T || !T.S.name) return;
      const now = Date.now(), dt = (now - tick) / 1000; tick = now;
      if (!ses || ses.song !== T.S.name) { ses = { id: 'tx' + now, kind: 'transcribe', t: now, song: T.S.name, secs: 0, loops: [], takes: 0 }; }
      const playing = T.player.playing, rec = !!(K && K.rec && K.rec());
      let dirty = false;
      if (playing || rec) { ses.secs += Math.min(dt, 1); dirty = true; }
      if (playing) {
        const L = T.S.loop, sec = T.S.sel && T.secById ? T.secById(T.S.sel) : null;
        const name = sec ? sec.name : L && L.on && L.b > L.a ? T.fmt(L.a) + '–' + T.fmt(L.b) : '';
        if (name && !ses.loops.includes(name) && ses.loops.length < 30) ses.loops.push(name);
      }
      if (wasRec && !rec) ses.takes++;
      if (dirty || (wasRec && !rec) || (wasPlay && !playing)) { if (ses.secs >= 20 || ses.takes) send(Object.assign({}, ses, { secs: Math.round(ses.secs) })); }
      wasPlay = playing; wasRec = rec;
    }, 1000);
  }
  let last = '';
  setInterval(() => { const s = status(), k = JSON.stringify(s); if (k !== last) { last = k; parent.postMessage(s, '*'); } }, 300);
  window.addEventListener('load', () => parent.postMessage({ type: 'sax:ready', app }, '*'));
})();
