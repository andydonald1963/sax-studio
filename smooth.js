/* "Smoother sound on tablets": one place that decides whether the gentler audio mode is on.
   Saved as saxStudio.smoothAudio ('1' on, '0' off). With nothing saved it is automatic:
   on for a touch screen with 8 or fewer processor cores (a typical tablet), off on a desktop.
   The shell, Practice and Transcribe all read it here, so they always agree. */
(() => {
  'use strict';
  const KEY = 'saxStudio.smoothAudio';
  const stored = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  function auto() {
    let touch = false;
    try { touch = (navigator.maxTouchPoints || 0) > 0 || (!!window.matchMedia && matchMedia('(pointer: coarse)').matches); } catch (e) { /* */ }
    const cores = navigator.hardwareConcurrency || 4;
    return touch && cores <= 8;
  }
  function on() { const s = stored(); return s === '1' ? true : s === '0' ? false : auto(); }
  function set(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* */ } }
  window.__smoothAudio = { KEY, stored, auto, on, set };
})();
