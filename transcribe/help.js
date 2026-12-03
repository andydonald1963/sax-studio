/* Tenor Sax Studio (Practice and Transcribe): ? Help instruction sheet, Hints (hover bubbles from each control's own tooltip, remembered), and the Quick tour. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
  const OFFER = window.__helpOfferKey || 'transcribe-studio:tour-offered';
  // ---------- Help sheet ----------
  const hs = $('helpSheet');
  function openHelp() {
    const src = document.querySelector('#keysHelp .ch-tab');
    if (src && $('hsKeys')) { $('hsKeys').innerHTML = ''; $('hsKeys').appendChild(src.cloneNode(true)); }
    hideBubble(); if (!hs.open) hs.showModal(); hs.querySelector('.ch-card').scrollTop = 0;
  }
  if ($('helpBtn')) $('helpBtn').addEventListener('click', openHelp);
  hs.querySelector('.ch-close').addEventListener('click', () => hs.close());
  hs.addEventListener('click', (e) => { if (e.target === hs) hs.close(); });
  $('tourBtn').addEventListener('click', () => { hs.close(); startTour(); });

  // ---------- Hints: a bubble straight away when hovering anything with a tooltip ----------
  const bub = $('hintBubble'), hintsBox = $('hintsOn'), HKEY = 'transcribe-studio:hints';   // one Hints setting for both sections
  let hints = store.get(HKEY) === '1', cur = null;
  if (hintsBox) { hintsBox.checked = hints; hintsBox.addEventListener('change', () => setHints(hintsBox.checked)); }
  function setHints(on, fromShell) { hints = !!on; if (hintsBox) hintsBox.checked = hints; store.set(HKEY, hints ? '1' : '0'); if (!hints) leave(); if (!fromShell && parent !== window) try { parent.postMessage({ type: 'sax:hints', on: hints }, '*'); } catch (e) { /* */ } }
  window.addEventListener('storage', (e) => { if (e.key === HKEY) { hints = e.newValue === '1'; if (hintsBox) hintsBox.checked = hints; if (!hints) leave(); } if (e.key === OFFER && e.newValue) $('tourOffer').hidden = true; });
  function hideBubble() { bub.hidden = true; }
  function leave() { if (cur) { if (!cur.hasAttribute('title') && cur.dataset.tipStash) cur.setAttribute('title', cur.dataset.tipStash); delete cur.dataset.tipStash; cur = null; } hideBubble(); }
  function show(el) {
    const tip = el.getAttribute('title'); if (!tip) return;
    el.dataset.tipStash = tip; el.removeAttribute('title'); cur = el;   // stops the browser's slow tooltip doubling up
    bub.textContent = tip; bub.hidden = false;
    const r = el.getBoundingClientRect(), b = bub.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    let x = clampN(r.left + r.width / 2 - b.width / 2, 6, W - b.width - 6), y = r.bottom + 8;
    if (el.tagName === 'CANVAS' || r.height > 120) { x = clampN(lastX + 14, 6, W - b.width - 6); y = lastY + 18; }
    if (y + b.height > H - 6) y = Math.max(6, (el.tagName === 'CANVAS' || r.height > 120 ? lastY : r.top) - b.height - 8);
    bub.style.left = x + 'px'; bub.style.top = y + 'px';
  }
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  let lastX = 0, lastY = 0;
  document.addEventListener('mousemove', (e) => { lastX = e.clientX; lastY = e.clientY; if (cur && (cur.tagName === 'CANVAS' || cur.getBoundingClientRect().height > 120) && !bub.hidden) { const b = bub.getBoundingClientRect(); bub.style.left = clampN(lastX + 14, 6, innerWidth - b.width - 6) + 'px'; bub.style.top = (lastY + 18 + b.height > innerHeight - 6 ? lastY - b.height - 8 : lastY + 18) + 'px'; } }, true);
  document.addEventListener('mouseover', (e) => {
    if (!hints || e.buttons) return;
    const el = e.target.closest && e.target.closest('[title], [data-tip-stash]');
    if (el === cur) return;
    leave(); if (el && !el.closest('dialog, .tour') && el.getAttribute('title')) show(el);
  });
  document.addEventListener('mouseout', (e) => { if (cur && (!e.relatedTarget || !cur.contains(e.relatedTarget))) leave(); });
  document.addEventListener('pointerdown', () => leave(), true);

  // ---------- Quick tour ----------
  const STEPS = window.__helpSteps || [
    { el: () => $('openBtn'), t: 'Open a song', x: 'Open an MP3 or WAV here (or drop it on the window). The file is only read, never changed.' },
    { el: () => $('secList').closest('.card'), t: 'Sections & play list', x: 'Your sections live here: click one to loop it, tick and set repeats, then Play list. Your takes appear as red 🎤 rows.' },
    { el: () => $('loopOn').closest('.row'), t: 'Loop controls', x: 'Set A and B, tick On to repeat. ◀ ▶ move A or B by the Step you pick (0.01 s to 1 bar); ↶ undoes loop changes.' },
    { el: () => $('icuOn').closest('.row') || $('icuToggleRow'), t: 'Interleaved click-up', x: 'Tick Use interleaved click-up, then tick ICU on sections that sit end to end in the list. The routine always runs forwards. The chart above the waveform, in the section colours, shows where you are — click a row to jump there. Advance starts as When I’m ready, so a speed keeps repeating until you press Next tempo. Leave ICU unticked for ordinary looping.' },
    { el: () => document.querySelector('.lanes'), t: 'The waveform', x: 'Click to move the playhead, drag to make a loop, drag a loop edge to resize, drag inside to slide. Your take shows in the lane underneath.' },
    { el: () => $('recBtn'), t: 'Record myself', x: 'Click a section, then record yourself playing it. Ctrl + Z throws away the newest take (Undo for a few seconds).' },
    { el: () => $('helpBtn'), t: 'Help any time', x: '? Help has the full instructions and shortcut keys. Tick Hints to see what any control does when you hover over it.' },
  ];
  let step = 0;
  function place() {
    const s = STEPS[step], el = s.el(); if (!el) return;
    const r = el.getBoundingClientRect(), pad = 6, hole = $('tourHole'), card = $('tourCard');
    Object.assign(hole.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + 2 * pad) + 'px', height: (r.height + 2 * pad) + 'px' });
    $('tourStep').textContent = `Step ${step + 1} of ${STEPS.length}`; $('tourTitle').textContent = s.t; $('tourText').textContent = s.x;
    $('tourBack').disabled = step === 0; $('tourNext').textContent = step === STEPS.length - 1 ? 'Done' : 'Next ▶';
    const cw = 300, ch = card.getBoundingClientRect().height || 160, W = innerWidth, H = innerHeight;
    let x = r.right + 16, y = r.top;
    if (x + cw > W - 8) { x = r.left - cw - 16; }
    if (x < 8) { x = clampN(r.left, 8, W - cw - 8); y = r.bottom + 16; if (y + ch > H - 8) y = r.top - ch - 16; }
    card.style.left = clampN(x, 8, W - cw - 8) + 'px'; card.style.top = clampN(y, 8, H - ch - 8) + 'px';
  }
  function startTour() { hideOffer(true); leave(); step = 0; $('tour').hidden = false; place(); $('tourNext').focus(); }
  function endTour() { $('tour').hidden = true; }
  $('tourNext').addEventListener('click', () => { if (step >= STEPS.length - 1) endTour(); else { step++; place(); } });
  $('tourBack').addEventListener('click', () => { if (step > 0) { step--; place(); } });
  $('tourClose').addEventListener('click', endTour);
  window.addEventListener('resize', () => { if (!$('tour').hidden) place(); });
  document.addEventListener('keydown', (e) => {
    if ($('tour').hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endTour(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); $('tourNext').click(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); $('tourBack').click(); }
    else e.stopPropagation();
  }, true);
  // first run: offer the tour until it's taken or turned down; hidden (not answered) once a song is loaded
  const OFFER_ = window.__helpOfferKey || 'transcribe-studio:tour-offered';
  function hideOffer(answered) { $('tourOffer').hidden = true; if (answered) store.set(OFFER_, '1'); }
  $('tourStart').addEventListener('click', startTour);
  $('tourNo').addEventListener('click', () => hideOffer(true));
  if (!store.get(OFFER_) && !(window.__tx && window.__tx.S.buffer)) $('tourOffer').hidden = false;
  document.addEventListener('tx:loaded', () => hideOffer(false));
  window.__help = { openHelp, startTour, endTour, setHints, hideOffer, step: () => step, steps: STEPS.length, hints: () => hints };
})();
