/* Interleaved click-up (ICU) practice, after Molly Gebrian.
   Chunks are the ticked sections in the side list, always attached and always
   practised forwards. When “Use interleaved click-up” is off, ordinary looping
   is unchanged and these routine controls stay hidden. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const T = () => window.__tx;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const GAPS = [0, 0.5, 1, 2, 4];

  function clean(d) {
    const c = (d && typeof d === 'object') ? d : {};
    return {
      use: !!c.use,
      dir: 'fwd',
      reps: clamp(Math.round(+c.reps || 1), 1, 8),
      start: clamp(Math.round(+c.start || 50), 25, 150),
      step: clamp(Math.round(+c.step || 5), 1, 25),
      target: clamp(Math.round(+c.target || 100), 25, 150),
      gap: GAPS.includes(+c.gap) ? +c.gap : 0,
      advance: c.advance === 'auto' ? 'auto' : 'ready',
    };
  }
  let cfg = clean();
  let sess = null;

  function songReady() { const tx = T(); return !!(tx && tx.S && tx.S.buffer); }
  function chunks() {
    const tx = T(); if (!tx) return [];
    return (tx.S.sections || []).filter((x) => !x.take && x.inIcu && x.b - x.a >= 0.05)
      .map((x, i) => {
        const n = (tx.S.sections || []).indexOf(x) + 1;
        return { i: i + 1, n, a: x.a, b: x.b, id: x.id, name: x.name };
      });
  }
  function cyclePattern(k, n, dir) {
    // Kept for older callers. The live routine uses ICUPlan.rowPattern / rowsForCycle (one pass per speed).
    if (window.ICUPlan && dir !== 'back') return window.ICUPlan.rowPattern(k);
    k = Math.max(1, Math.min(n, k));
    if (dir === 'fwd') return (window.ICUPlan ? window.ICUPlan.rowPattern(k) : [{ from: 1, to: k }]);
    const s = n - k + 1;
    if (k === 1) return [{ from: n, to: n }];
    const p = [{ from: s, to: n }, { from: s, to: s }];
    for (let first = s + 1; first < n; first++) { p.push({ from: first, to: n }); p.push({ from: s, to: s }); }
    return p;
  }
  function tempos() {
    const P = window.ICUPlan;
    if (P) return P.tempos(cfg.start, cfg.step, cfg.target);
    let a = cfg.start, t = cfg.target, d = cfg.step;
    if (t < a) { const x = a; a = t; t = x; }
    const out = [];
    for (let v = a; v <= t + 1e-6; v += d) out.push(Math.round(v));
    if (out[out.length - 1] !== Math.round(t)) out.push(Math.round(t));
    return out;
  }
  function plan() {
    const ch = chunks(), n = ch.length;
    if (!n) return [];
    const out = [];
    const P = window.ICUPlan;
    for (let k = 1; k <= n; k++) {
      const rows = P ? P.rowsForCycle(k, cfg.start, cfg.step, cfg.target) : tempos().map((tempo) => ({ cycle: k, tempo, from: 1, to: k }));
      rows.forEach((row) => {
        out.push({ cycle: k, cycles: n, tempo: row.tempo, from: row.from, to: row.to, reps: cfg.reps, gap: cfg.gap });
      });
    }
    out.forEach((s, i) => { s.i = i; s.steps = out.length; });
    return out;
  }

  const ATTACH = 0.02;
  let snapSaved = null;
  function forceSnap(on) {
    const tx = T(); if (!tx) return;
    if (on) {
      if (snapSaved == null) snapSaved = tx.S.loopSnap !== false;
      tx.S.loopSnap = true;
      if ($('loopSnap')) { $('loopSnap').checked = true; $('loopSnap').disabled = true; }
    } else {
      if (snapSaved != null) { tx.S.loopSnap = snapSaved; snapSaved = null; }
      if ($('loopSnap')) { $('loopSnap').checked = tx.S.loopSnap !== false; $('loopSnap').disabled = false; }
    }
  }
  function blockingBetween(prev, cur, all) {
    return all.filter((s) => s !== prev && s !== cur && !s.take && s.a < cur.a - ATTACH && s.b > prev.b + ATTACH);
  }
  function attachment(ch) {
    const tx = T();
    if (!ch || ch.length < 2 || !tx) return { ok: false, reason: 'need', gaps: [], blocked: [], outOfOrder: false };
    const secs = tx.S.sections || [];
    const objs = ch.map((c) => secs.find((s) => s.id === c.id)).filter(Boolean);
    const byTime = objs.slice().sort((a, b) => a.a - b.a || a.b - b.b);
    const outOfOrder = objs.some((s, i) => i && objs[i - 1].a - s.a > ATTACH);
    const gaps = [], blocked = [];
    for (let i = 1; i < byTime.length; i++) {
      const prev = byTime[i - 1], cur = byTime[i];
      if (Math.abs(cur.a - prev.b) <= ATTACH) continue;
      const mid = blockingBetween(prev, cur, secs);
      if (mid.length) blocked.push({ prev, cur, mid });
      else gaps.push({ prev, cur });
    }
    return { ok: !gaps.length && !blocked.length, gaps, blocked, outOfOrder, byTime };
  }
  function joinAttached() {
    const tx = T(); if (!tx) return { changed: 0, blocked: [] };
    const info = attachment(chunks());
    let n = 0;
    info.gaps.forEach(({ prev, cur }) => {
      const gap = cur.a - prev.b;
      if (gap > 0) {
        if (cur.b - prev.b >= 0.05) { cur.a = prev.b; n++; }
        else if (cur.a - prev.a >= 0.05) { prev.b = cur.a; n++; }
      } else if (cur.b - prev.b >= 0.05) { cur.a = prev.b; n++; }
      else if (cur.a - prev.a >= 0.05) { prev.b = cur.a; n++; }
    });
    if (n) {
      if (tx.syncSections) tx.syncSections();
      if (tx.drawNow) tx.drawNow();
      if (tx.changed) tx.changed();
      if (tx.setStatus) tx.setStatus(n === 1 ? 'Joined a gap so the sections sit end to end' : 'Joined ' + n + ' gaps so the sections sit end to end');
    }
    return { changed: n, blocked: attachment(chunks()).blocked };
  }
  function fitIcuView() {
    const tx = T(), ch = chunks();
    if (!tx || !tx.fitView || ch.length < 1) return;
    const a = Math.min.apply(null, ch.map((c) => c.a)), b = Math.max.apply(null, ch.map((c) => c.b));
    if (b - a >= 0.05) tx.fitView(a, b);
  }

  function persist() {
    const tx = T(); if (!tx) return;
    const slim = clean(cfg);
    tx.S.icu = slim;
    if (tx.S.loop) tx.S.loop.icu = slim;
    if (tx.changed) tx.changed();
  }
  function loadFromSidecar() {
    const tx = T(); if (!tx) return;
    const src = tx.S.icu || (tx.S.loop && tx.S.loop.icu) || null;
    cfg = clean(src || cfg);
    sess = null;
    if (cfg.use) { forceSnap(true); ensureTicks(); joinAttached(); fitIcuView(); }
    paintForm();
  }
  function ensureTicks() {
    const tx = T(); if (!tx) return;
    const secs = (tx.S.sections || []).filter((x) => !x.take);
    if (!secs.length) return;
    if (!secs.some((x) => x.inIcu)) {
      secs.forEach((x) => { x.inIcu = true; });
      if (tx.syncSections) tx.syncSections();
    }
  }

  function paintForm() {
    const ready = songReady(), on = cfg.use && ready, ch = chunks();
    document.body.classList.toggle('icu-on', on);
    if ($('icuOn')) { $('icuOn').disabled = !ready; $('icuOn').checked = !!on; }
    if ($('icuNeed')) $('icuNeed').hidden = !ready || (on && ch.length >= 2) || (ready && !on && (T().S.sections || []).some((x) => !x.take));
    if ($('icuPanel')) $('icuPanel').hidden = !on;
    if (on && T() && T().syncSections) T().syncSections();
    if (!on) { forceSnap(false); renderProgress(); if (T() && T().drawNow) T().drawNow(); return; }
    forceSnap(true);
    if ($('icuDir')) $('icuDir').value = 'fwd';
    if ($('icuReps')) $('icuReps').value = String(cfg.reps);
    if ($('icuStart')) $('icuStart').value = cfg.start;
    if ($('icuStep')) $('icuStep').value = cfg.step;
    if ($('icuTarget')) $('icuTarget').value = cfg.target;
    if ($('icuGap')) $('icuGap').value = String(cfg.gap);
    if ($('icuAdvance')) $('icuAdvance').value = cfg.advance === 'auto' ? 'auto' : 'ready';
    const att = ch.length >= 2 ? attachment(ch) : null;
    if ($('icuWhich')) {
      $('icuWhich').textContent = ch.length >= 2
        ? (att && att.ok ? (ch.length + ' attached sections') : (ch.length + ' sections — they should sit end to end'))
        : (ch.length === 1 ? 'Tick one more section in the list.' : 'Tick two or more sections in the list.');
    }
    renderChips(); status(); renderProgress();
    const redraw = () => { if (T() && T().drawNow) T().drawNow(); };
    redraw();
    requestAnimationFrame(redraw);
  }
  function chipLabel(c) { return String(c.n); }
  function renderChips() {
    const box = $('icuChips'); if (!box) return;
    const ch = chunks(), cur = sess && sess.plan[sess.i];
    box.textContent = '';
    ch.forEach((c) => {
      const b = document.createElement('span');
      b.className = 'icu-chip';
      const col = (T() && T().S && /* use same colours as the list */ true);
      b.style.borderColor = colorOf(c);
      b.textContent = chipLabel(c);
      b.title = `${c.n}: ${c.name} (${T() ? T().fmt(c.a) : c.a}–${T() ? T().fmt(c.b) : c.b})`;
      if (cur && c.i >= cur.from && c.i <= cur.to) b.classList.add('on');
      box.appendChild(b);
    });
  }
  function colorOf(c) {
    const cols = ['#6FC9D2', '#E8B04B', '#E58A73', '#8FBF7A', '#B39DDB', '#F2C14E', '#7FB3D5', '#D98CB3'];
    const list = T() && T().sectionList ? T().sectionList() : [];
    const idx = c && list.findIndex((s) => s.id === c.id);
    const i = idx >= 0 ? idx : Math.max(0, (c && c.n ? c.n : 1) - 1);
    return cols[i % cols.length];
  }
  function rangeLabel(st) {
    if (!st) return '';
    const ch = chunks();
    const a = ch[st.from - 1], b = ch[st.to - 1];
    if (!a || !b) return '';
    if (st.from === st.to) return `${a.n} ${a.name}`;
    return `${a.n}–${b.n}`;
  }
  function status() {
    const el = $('icuStatus'); if (!el) return;
    const ch = chunks();
    if (!cfg.use || !songReady()) { el.textContent = ''; renderProgress(); return; }
    if (ch.length < 2) { el.textContent = 'Tick two or more sections in the list, then press Start.'; renderProgress(); return; }
    const att = attachment(ch);
    if (att.blocked.length) {
      el.textContent = 'Ticked sections should sit end to end, with no other section in the gaps. Tick the ones in between, or move the ends so they touch.';
      renderProgress(); return;
    }
    if (!sess) {
      el.textContent = att.ok
        ? (ch.length + ' sections \u00b7 from the start \u00b7 ' + tempos()[0] + '% to ' + tempos()[tempos().length - 1] + '% in steps of ' + cfg.step + '% \u00b7 ' + plan().length + ' steps in all.')
        : 'There is a gap between ticked sections \u2014 it will be joined when you Start, if nothing sits in between.';
      renderProgress(); return;
    }
    const st = sess.plan[sess.i];
    if (!st) { el.textContent = 'Finished the click-up.'; renderProgress(); return; }
    const turn = sess.yourTurn ? 'Your turn to play' : (sess.playingStep ? 'Playing' : '');
    const ready = cfg.advance !== 'auto';
    el.textContent = 'Cycle ' + st.cycle + ' of ' + st.cycles
      + (st.reps > 1 ? ' \u00b7 \u00d7' + st.reps : '')
      + (ready ? ' \u00b7 this speed repeats until Next tempo' : '')
      + (turn ? ' \u00b7 ' + turn : '');
    renderProgress();
  }
  function rungColor(i, n) {
    const stops = [[0, 200, 53, 42], [0.35, 217, 137, 59], [0.65, 201, 164, 76], [1, 62, 174, 72]];
    const u0 = n <= 1 ? 1 : i / (n - 1);
    let a = stops[0], b = stops[stops.length - 1];
    for (let k = 1; k < stops.length; k++) if (u0 >= stops[k - 1][0] && u0 <= stops[k][0]) { a = stops[k - 1]; b = stops[k]; }
    const u = (u0 - a[0]) / Math.max(1e-6, b[0] - a[0]);
    const chn = (j) => Math.round(a[j] + (b[j] - a[j]) * u);
    return 'rgb(' + chn(1) + ',' + chn(2) + ',' + chn(3) + ')';
  }
  function renderProgress() {
    const lab = $('icuStepLabel'), now = $('icuNowPct'), lad = $('icuLadder');
    const tm = tempos();
    const st = sess && sess.plan[sess.i];
    const curT = st ? st.tempo : (cfg.use && tm.length ? tm[0] : null);
    if (now) {
      now.textContent = curT != null ? curT + '%' : '\u2014';
      now.classList.toggle('is-go', !!(sess && sess.playingStep));
      now.title = curT != null ? ('Current speed ' + curT + '%') : 'The speed of the current step';
    }
    if (lab) {
      if (!cfg.use || !songReady()) lab.textContent = '';
      else if (chunks().length < 2) lab.textContent = 'Tick two or more attached sections';
      else if (!sess) {
        const p0 = plan()[0];
        lab.textContent = 'Press Start to begin \u00b7 starts here' + (p0 ? ' \u00b7 Step 1 of ' + p0.steps : '');
      }
      else if (!st) lab.textContent = 'Finished';
      else lab.textContent = 'Step ' + (st.i + 1) + ' of ' + st.steps + ' \u00b7 ' + rangeLabel(st);
    }
    if (!lad) return;
    lad.textContent = '';
    tm.forEach((pct, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'icu-rung';
      b.dataset.tempo = String(pct);
      b.setAttribute('role', 'listitem');
      const col = rungColor(i, tm.length);
      const isNow = curT === pct && !!sess;
      const isDone = !!sess && st && pct < curT;
      b.classList.add(isNow ? 'now' : isDone ? 'done' : 'todo');
      if (isNow || isDone) { b.style.background = col; b.style.borderColor = isNow ? '#141413' : col; }
      b.textContent = pct + '%';
      b.title = isNow ? ('This step is at ' + pct + '%') : ('Jump to ' + pct + '%');
      b.addEventListener('click', () => jumpToTempo(pct));
      lad.appendChild(b);
    });
    renderGrid();
  }

  function renderGrid() {
    const box = $('icuGrid'); if (!box) return;
    const on = cfg.use && songReady();
    box.hidden = !on;
    box.textContent = '';
    if (!on) return;
    const ch = chunks(), n = ch.length;
    if (n < 1) return;
    const P = window.ICUPlan;
    const readyPlan = sess ? sess.plan : plan();
    const preview = !sess && readyPlan[0];
    const st = (sess && sess.plan[sess.i]) || preview || null;
    const starting = !!preview;
    for (let k = 1; k <= n; k++) {
      const col = document.createElement('div');
      col.className = 'icu-gcol';
      col.setAttribute('role', 'listitem');
      col.style.setProperty('--slots', String(k));
      if (st && st.cycle === k) col.classList.add(starting ? 'is-start' : 'is-now');
      const head = document.createElement('div');
      head.className = 'icu-gcol-h';
      head.textContent = 'Step ' + k;
      if (starting && st && st.cycle === k) head.title = 'The routine starts here';
      col.appendChild(head);
      const rows = P ? P.rowsForCycle(k, cfg.start, cfg.step, cfg.target) : [];
      rows.forEach((rowSpec) => {
        const pct = rowSpec.tempo, from = rowSpec.from, to = rowSpec.to;
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'icu-grow';
        row.dataset.cycle = String(k);
        row.dataset.tempo = String(pct);
        row.dataset.from = String(from);
        row.dataset.to = String(to);
        const step = readyPlan.find((s) => s.cycle === k && s.tempo === pct && s.from === from && s.to === to);
        const curHere = !!(st && step && st.i === step.i);
        const doneHere = !!(sess && st && step && step.i < st.i && !curHere);
        const todoHere = !curHere && !doneHere;
        if (curHere) row.classList.add(starting ? 'is-start' : 'is-now');
        else if (doneHere) row.classList.add('is-done');
        else if (todoHere) row.classList.add('is-todo');
        const chain = document.createElement('span');
        chain.className = 'icu-chain icu-chain-stagger';
        chain.style.setProperty('--slots', String(k));
        chain.style.gridTemplateColumns = 'repeat(' + k + ', var(--arr-w) var(--cell-w))';
        if (curHere) chain.classList.add(starting ? 'is-start' : 'is-now');
        else if (doneHere) chain.classList.add('is-done');
        else if (todoHere) chain.classList.add('is-todo');
        // Fixed grid: every row in this column has k arrow+cell tracks, so the newest chunk is one vertical line.
        for (let slot = 1; slot <= k; slot++) {
          const arrSlot = document.createElement('span');
          arrSlot.className = 'icu-arr-slot';
          const cellSlot = document.createElement('span');
          if (slot < from) {
            cellSlot.className = 'icu-slot icu-slot-empty';
          } else {
            if (slot > from) {
              const arr = document.createElement('span');
              arr.className = 'icu-arr';
              arr.textContent = '→';
              arrSlot.appendChild(arr);
            }
            cellSlot.className = 'icu-cell';
            const ck = ch[slot - 1];
            cellSlot.style.background = ck ? colorOf(ck) : '#ccc';
            if (ck) cellSlot.title = ck.n + ': ' + ck.name;
            if (slot === from) {
              cellSlot.classList.add('is-first');
              const num = document.createElement('span');
              num.className = 'icu-tempo-in';
              num.textContent = String(pct);
              cellSlot.appendChild(num);
            }
            if (curHere) cellSlot.classList.add(starting ? 'is-start' : 'is-now');
          }
          chain.appendChild(arrSlot);
          chain.appendChild(cellSlot);
        }
        row.appendChild(chain);
        if (curHere && starting) {
          const tag = document.createElement('span');
          tag.className = 'icu-start-tag';
          tag.textContent = 'Starts here';
          row.appendChild(tag);
        }
        row.title = starting && curHere
          ? 'The routine starts here: cycle ' + k + ' at ' + pct + '%'
          : 'Jump to cycle ' + k + ' at ' + pct + '%';
        row.addEventListener('click', () => jumpToCycleTempo(k, pct, from, to));
        col.appendChild(row);
      });
      box.appendChild(col);
    }
    requestAnimationFrame(() => {
      sizeGrid();
      lightPlayingCell();
      const nowRow = box.querySelector('.icu-grow.is-now, .icu-grow.is-start');
      if (nowRow && typeof nowRow.scrollIntoView === 'function') {
        try { nowRow.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* */ }
      }
    });
  }
  function sizeGrid() {
    const box = $('icuGrid');
    if (!box || box.hidden || box.clientWidth < 40 || box.clientHeight < 24) return;
    const cs = getComputedStyle(box);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const W = Math.max(0, box.clientWidth - padX);
    const H = Math.max(0, box.clientHeight - padY);
    const cols = box.querySelectorAll('.icu-gcol');
    const nCol = cols.length;
    const nRow = cols[0] ? cols[0].querySelectorAll('.icu-grow').length : 0;
    if (!nCol || !nRow || W < 40 || H < 24) return;
    // Column k is a fixed grid of k (arrow + cell) tracks. Shrink to fit every row; scroll only as a last resort.
    const minCell = 8, maxCellW = 72, maxCellH = 48, minHead = 12, minArr = 5;
    const colGap = 8;
    const innerW = Math.max(0, W - colGap * Math.max(0, nCol - 1));
    let slots = 0;
    for (let k = 1; k <= nCol; k++) slots += k;
    const arrRatio = 0.4;
    const units = slots * (1 + arrRatio);
    let cellW = innerW / Math.max(1, units);
    let headH = Math.max(minHead, Math.min(20, Math.round(H * 0.1)));
    let rowH = (H - headH) / nRow;
    let cellH = rowH - 1;
    let needScroll = false;
    if (cellH < minCell) {
      cellH = minCell;
      rowH = cellH + 1;
      const need = headH + rowH * nRow;
      if (need > H + 0.5) needScroll = true;
    } else {
      cellH = Math.min(maxCellH, cellH);
      rowH = (H - headH) / nRow; // exact fit so no row is clipped
    }
    cellW = Math.max(minCell, Math.min(maxCellW, cellW));
    if (cellW * units + colGap * Math.max(0, nCol - 1) > W + 0.5) {
      cellW = Math.max(minCell, innerW / Math.max(1, units));
    }
    const arrW = Math.max(minArr, Math.min(14, cellW * arrRatio));
    const font = Math.max(7, Math.min(13, Math.min(cellH * 0.72, cellW * 0.38)));
    const head = Math.max(9, Math.min(14, headH * 0.72));
    box.style.setProperty('--cell-w', cellW.toFixed(1) + 'px');
    box.style.setProperty('--cell-h', cellH.toFixed(1) + 'px');
    box.style.setProperty('--row-h', rowH.toFixed(1) + 'px');
    box.style.setProperty('--lab', font.toFixed(1) + 'px');
    box.style.setProperty('--head', head.toFixed(1) + 'px');
    box.style.setProperty('--arr', Math.max(6, font * 0.95).toFixed(1) + 'px');
    box.style.setProperty('--arr-w', arrW.toFixed(1) + 'px');
    box.style.setProperty('--head-h', headH + 'px');
    box.style.setProperty('--col-gap', colGap + 'px');
    box.style.overflow = needScroll ? 'auto' : 'hidden';
  }

  let gridObs = null;
  function watchGrid() {
    const box = $('icuGrid');
    if (!box || gridObs || typeof ResizeObserver !== 'function') return;
    gridObs = new ResizeObserver(() => sizeGrid());
    gridObs.observe(box);
  }

  function lightPlayingCell() {
    const box = $('icuGrid'); if (!box || box.hidden) return;
    box.querySelectorAll('.icu-cell.is-sounding').forEach((el) => el.classList.remove('is-sounding'));
    const st = sess && sess.plan[sess.i];
    const row = box.querySelector('.icu-grow.is-now') || box.querySelector('.icu-grow.is-start');
    if (!row) return;
    const cells = [...row.querySelectorAll('.icu-cell')];
    if (!cells.length) return;
    let idx = 0;
    if (st && sess && sess.playingStep && T() && T().currentPos) {
      const pos = T().currentPos(), ch = chunks();
      const from = st.from;
      for (let i = st.from; i <= st.to; i++) {
        const c = ch[i - 1]; if (!c) continue;
        if (pos >= c.a - 1e-3 && pos < c.b - 0.02) { idx = i - from; break; }
        if (pos >= c.b - 0.02) idx = Math.min(st.to - from, i - from + 1);
      }
    }
    const cell = cells[Math.max(0, Math.min(cells.length - 1, idx))];
    if (cell) cell.classList.add('is-sounding');
  }
  function readyMode() { return cfg.advance !== 'auto'; }
  function firstAt(plan, cycle, tempo) {
    return plan.findIndex((s) => s.cycle === cycle && s.tempo === tempo);
  }
  async function goTo(i) {
    const p = sess ? sess.plan : plan();
    if (i == null || i < 0 || i >= p.length) return;
    const tx = T();
    if (!sess) {
      if (chunks().length < 2) return;
      joinAttached();
      if (attachment(chunks()).blocked.length) { status(); return; }
      sess = { plan: p, i: i, homeSpeed: tx.S.speed, auto: true, playingStep: false, startedAt: Date.now(), manual: false, yourTurn: false, gapTimer: null };
      syncBtns();
    } else {
      clearTimeout(sess.gapTimer); sess.yourTurn = false;
      if (sess.playingStep && tx.player.playing) { sess.manual = true; tx.player.stop(); sess.playingStep = false; }
      sess.i = i; sess.manual = false;
    }
    await playStep();
  }
  async function jumpToCycleTempo(k, pct, from, to) {
    const readyPlan = sess ? sess.plan : plan();
    let i = -1;
    if (from != null && to != null) i = readyPlan.findIndex((s) => s.cycle === k && s.tempo === pct && s.from === from && s.to === to);
    if (i < 0) i = firstAt(readyPlan, k, pct);
    if (i < 0) return;
    await goTo(i);
  }
  async function nextTempo() {
    // Each chart row is one pass at one speed, so Next tempo is simply the next row.
    await next();
  }
  function stayOnRow() {
    if (!sess) return;
    if (!sess.plan[sess.i]) return finish(true);
    sess.manual = false;
    playStep();
  }
  function stayOnTempo() { stayOnRow(); }

  async function jumpToTempo(pct) {

    const readyPlan = sess ? sess.plan : plan();
    if (!readyPlan.length) return;
    const st = sess && sess.plan[sess.i];
    let i = -1;
    if (st) {
      i = readyPlan.findIndex((s) => s.cycle === st.cycle && s.from === st.from && s.to === st.to && s.tempo === pct);
      if (i < 0) i = readyPlan.findIndex((s) => s.cycle === st.cycle && s.tempo === pct);
    }
    if (i < 0) i = readyPlan.findIndex((s) => s.tempo === pct);
    if (i < 0) return;
    const tx = T();
    if (!sess) {
      if (chunks().length < 2) return;
      joinAttached();
      if (attachment(chunks()).blocked.length) { status(); return; }
      sess = { plan: plan(), i: i, homeSpeed: tx.S.speed, auto: true, playingStep: false, startedAt: Date.now(), manual: false, yourTurn: false, gapTimer: null };
      syncBtns();
      await playStep();
      return;
    }
    clearTimeout(sess.gapTimer); sess.yourTurn = false;
    if (sess.playingStep && tx.player.playing) { sess.manual = true; tx.player.stop(); sess.playingStep = false; }
    sess.i = i;
    sess.manual = false;
    await playStep();
  }

  function readForm() {
    cfg.dir = 'fwd';
    if ($('icuReps')) cfg.reps = clamp(Math.round(+$('icuReps').value || 1), 1, 8);
    if ($('icuStart')) cfg.start = clamp(Math.round(+$('icuStart').value || 50), 25, 150);
    if ($('icuStep')) cfg.step = clamp(Math.round(+$('icuStep').value || 5), 1, 25);
    if ($('icuTarget')) cfg.target = clamp(Math.round(+$('icuTarget').value || 100), 25, 150);
    if ($('icuGap')) cfg.gap = GAPS.includes(+$('icuGap').value) ? +$('icuGap').value : 0;
    if ($('icuAdvance')) cfg.advance = $('icuAdvance').value === 'auto' ? 'auto' : 'ready';
    persist(); paintForm();
  }

  function waitPrepared(sp) {
    const tx = T();
    return new Promise((res) => {
      const t0 = Date.now();
      const tick = () => {
        const p = tx.proc && tx.proc();
        if (p && Math.abs(p.speed - sp) < 1e-6) return res(true);
        if (Date.now() - t0 > 20000) return res(false);
        setTimeout(tick, 40);
      };
      tick();
    });
  }
  async function setTempo(pct) {
    const tx = T(), sp = clamp(pct / 100, 0.25, 1.5);
    tx.setSpeed(sp);
    try { clearTimeout(tx.setSpeed.t); } catch (e) { /* */ }
    if (tx.prepare) tx.prepare();
    return waitPrepared(sp);
  }
  function stepParts(st) {
    const ch = chunks();
    return ch.slice(st.from - 1, st.to).filter(Boolean);
  }
  async function playStep() {
    const tx = T(); if (!tx || !sess) return;
    const st = sess.plan[sess.i]; if (!st) return finish(true);
    const parts = stepParts(st);
    if (!parts.length) return next();
    sess.manual = false; sess.yourTurn = false; sess.playingStep = true;
    status(); renderChips(); syncBtns();
    if (tx.drawNow) tx.drawNow();
    await setTempo(st.tempo);
    if (!sess || sess.manual) return;
    const reps = st.reps, gap = st.gap || 0;
    const label = `ICU · ${rangeLabel(st)} · ${st.tempo}%`;
    const mono = parts.every((p, i) => i === 0 || p.a >= parts[i - 1].b - 0.03);
    function* gen() {
      for (let r = 0; r < reps; r++) {
        if (mono) yield { a: parts[0].a, b: parts[parts.length - 1].b, gapAfter: 0, label: label + (reps > 1 ? ` (${r + 1}/${reps})` : ''), item: st.i, rep: r, sec: parts[0].id };
        else {
          for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            yield { a: p.a, b: p.b, gapAfter: 0, label: label, item: st.i, rep: r, sec: p.id };
          }
        }
      }
    }
    tx.player.start({ kind: 'custom', gen, icu: true }, parts[0].a);
    if (tx.drawNow) tx.drawNow();
    sess.pendingGap = gap;
  }
  function onStopped() {
    if (!sess || sess.manual || !sess.playingStep) return;
    const tx = T();
    if (tx.player && tx.player.playing) return;
    sess.playingStep = false;
    const gap = sess.pendingGap || 0;
    sess.pendingGap = 0;
    const after = () => { if (readyMode()) stayOnRow(); else next(); };
    if (gap > 0) {
      sess.yourTurn = true; status(); syncBtns();
      sess.gapTimer = setTimeout(() => { if (sess && sess.yourTurn && !sess.manual) after(); }, gap * 1000);
      return;
    }
    after();
  }
  async function start() {
    const tx = T(); if (!tx) return;
    if (chunks().length < 2) { if (tx.setStatus) tx.setStatus('Tick two or more sections in the list for ICU, then press Start', true); paintForm(); return; }
    joinAttached();
    const att = attachment(chunks());
    if (att.blocked.length) { if (tx.setStatus) tx.setStatus('Ticked sections should sit end to end, with no other section in the gaps', true); paintForm(); return; }
    const p = plan(); if (!p.length) return;
    if (sess && sess.playingStep) { stop(false); return; }
    if (sess && !sess.playingStep && sess.plan[sess.i]) { playStep(); return; }
    sess = { plan: p, i: 0, homeSpeed: tx.S.speed, auto: true, playingStep: false, startedAt: Date.now(), manual: false, yourTurn: false, gapTimer: null };
    syncBtns();
    await playStep();
  }
  function stop(clearSession) {
    const tx = T();
    if (sess) { sess.manual = true; sess.yourTurn = false; clearTimeout(sess.gapTimer); sess.playingStep = false; }
    if (tx && tx.player.playing && tx.player.spec && tx.player.spec.icu) tx.player.stop();
    if (clearSession) {
      if (sess && sess.homeSpeed != null && tx) { tx.setSpeed(sess.homeSpeed); if (tx.prepare) tx.prepare(); }
      sess = null;
    }
    syncBtns(); status(); renderChips();
    if (tx && tx.drawNow) tx.drawNow();
  }
  async function next() {
    if (!sess) return;
    clearTimeout(sess.gapTimer); sess.yourTurn = false;
    if (sess.playingStep && T().player.playing) { sess.manual = true; T().player.stop(); sess.playingStep = false; }
    sess.i++;
    if (sess.i >= sess.plan.length) { finish(true); return; }
    sess.manual = false;
    await playStep();
  }
  async function prev() {
    if (!sess) return;
    clearTimeout(sess.gapTimer); sess.yourTurn = false;
    if (sess.playingStep && T().player.playing) { sess.manual = true; T().player.stop(); sess.playingStep = false; }
    sess.i = Math.max(0, sess.i - 1);
    sess.manual = false;
    await playStep();
  }
  async function repeat() {
    if (!sess) return;
    clearTimeout(sess.gapTimer); sess.yourTurn = false;
    if (sess.playingStep && T().player.playing) { sess.manual = true; T().player.stop(); sess.playingStep = false; }
    sess.manual = false;
    await playStep();
  }
  function finish(ok) {
    const s = sess;
    stop(true);
    if (ok && s) logSession(s);
    if (T() && T().setStatus) T().setStatus(ok ? 'Finished the interleaved click-up' : 'Click-up stopped');
  }
  function logSession(s) {
    const tx = T(), ch = chunks();
    const secs = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
    const names = ch.map((c) => `${c.n}: ${c.name}`);
    const entry = {
      id: 'icu' + (s.startedAt || Date.now()), kind: 'transcribe', t: s.startedAt || Date.now(), secs,
      song: (tx.S && tx.S.name) || 'Song',
      loops: [`ICU: ${names.join(', ')}`.slice(0, 200)], takes: 0,
      note: `${s.plan.length} steps · ${ch.length} sections · ${cfg.dir === 'back' ? 'from the end' : 'from the start'} · ${cfg.start}–${cfg.target}%`,
    };
    try { if (parent !== window) parent.postMessage({ type: 'sax:log', entry }, '*'); } catch (e) { /* */ }
  }
  function consumeToggle() {
    if (!sess) return false;
    if (sess.playingStep || sess.yourTurn) { stop(false); return true; }
    playStep(); return true;
  }
  function pauseForBreak() {
    if (!sess) return false;
    clearTimeout(sess.gapTimer); sess.yourTurn = false;
    sess.manual = true;
    const tx = T();
    if (sess.playingStep && tx && tx.player.playing && tx.player.spec && tx.player.spec.icu) tx.player.stop();
    sess.playingStep = false;
    syncBtns(); status(); renderProgress();
    if (tx && tx.drawNow) tx.drawNow();
    return true;
  }
  function resumeFromBreak() {
    if (!sess) return;
    sess.manual = false;
    playStep();
  }
  function syncBtns() {
    const run = !!sess, playing = !!(sess && sess.playingStep);
    if ($('icuGo')) { $('icuGo').textContent = playing ? '■ Stop' : (run ? '▶ Resume' : '▶ Start'); $('icuGo').classList.toggle('on', playing); $('icuGo').disabled = !run && chunks().length < 2; }
    if ($('icuPrev')) $('icuPrev').disabled = !run || sess.i <= 0;
    if ($('icuNext')) $('icuNext').disabled = !run;
    if ($('icuRepeat')) $('icuRepeat').disabled = !run;
    if ($('icuNextTempo')) $('icuNextTempo').disabled = !run;
  }
  function currentIds() {
    if (!sess || !sess.plan[sess.i]) return [];
    return stepParts(sess.plan[sess.i]).map((c) => c.id);
  }

  function paint(g, X, y, h, t0, t1, which, d) {
    lightPlayingCell();
    if (!cfg.use) return;
    const ch = chunks(); if (!ch.length) return;
    const cur = sess && sess.plan[sess.i];
    d = d || 1;
    ch.forEach((c) => {
      if (c.b < t0 || c.a > t1) return;
      const on = cur && c.i >= cur.from && c.i <= cur.to;
      const col = colorOf(c);
      g.fillStyle = on ? col + '55' : col + '18';
      const x0 = X(c.a), x1 = X(c.b);
      g.fillRect(x0, y, Math.max(1, x1 - x0), h);
      if (on) { g.fillStyle = col; g.fillRect(Math.round(x0) - d, y, d, h); g.fillRect(Math.round(x1) - d, y, d, h); }
    });
  }

  function sync(opts) {
    if (!songReady()) { if (sess) stop(true); paintForm(); return; }
    if (cfg.use && opts && opts.join) joinAttached();
    const tx = T();
    const stored = tx.S.icu || (tx.S.loop && tx.S.loop.icu);
    if (stored && typeof stored === 'object' && stored.use != null && !sess) {
      const useNow = $('icuOn') ? $('icuOn').checked : cfg.use;
      const next = clean(stored);
      if (stored.use == null && useNow) next.use = true;
      // don't clobber an in-progress tick of the checkbox with stale stored.use mid-click
      cfg = next;
    }
    paintForm();
  }

  function bind() {
    if (!$('icuOn')) return;
    $('icuOn').addEventListener('change', () => {
      if ($('icuOn').disabled) { $('icuOn').checked = false; return; }
      cfg.use = $('icuOn').checked;
      if (cfg.use) { forceSnap(true); ensureTicks(); joinAttached(); fitIcuView(); }
      else { if (sess) stop(true); forceSnap(false); }
      persist(); paintForm();
    });
    ['icuDir', 'icuReps', 'icuStart', 'icuStep', 'icuTarget', 'icuGap', 'icuAdvance'].forEach((id) => {
      const el = $(id); if (el) el.addEventListener('change', readForm);
    });
    if ($('icuGo')) $('icuGo').addEventListener('click', () => { if (sess && sess.playingStep) stop(false); else start(); });
    if ($('icuPrev')) $('icuPrev').addEventListener('click', () => prev());
    if ($('icuNext')) $('icuNext').addEventListener('click', () => next());
    if ($('icuRepeat')) $('icuRepeat').addEventListener('click', () => repeat());
    if ($('icuNextTempo')) $('icuNextTempo').addEventListener('click', () => nextTempo());
    document.addEventListener('tx:uiPlaying', (e) => { if (sess && sess.playingStep && !(e.detail && e.detail.playing)) onStopped(); });
    watchGrid();
    document.addEventListener('tx:section', paintForm);
    document.addEventListener('tx:loaded', loadFromSidecar);
    document.addEventListener('tx:synced', () => { if (cfg.use) { renderChips(); status(); syncBtns(); } });
    paintForm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

  window.__icu = {
    cfg: () => clean(cfg), set: (d) => { cfg = clean({ ...cfg, ...d }); if (cfg.use) { forceSnap(true); ensureTicks(); joinAttached(); fitIcuView(); } persist(); paintForm(); },
    goTo,
    chunks, plan, cyclePattern, start, stop: () => stop(true), next, prev, repeat, playStep, jumpToTempo, jumpToCycleTempo, nextTempo, pauseForBreak, resumeFromBreak, joinAttached, attachment, fitIcuView,

    paint, sync, loadForLoop: loadFromSidecar, consumeToggle, currentIds,
    state: () => ({ use: cfg.use, advance: cfg.advance, sess: sess && { i: sess.i, n: sess.plan.length, step: sess.plan[sess.i], playing: sess.playingStep, yourTurn: !!sess.yourTurn }, chunks: chunks(), plan: plan() }),
    running: () => !!(sess && sess.playingStep),
    addSplitAt: () => false, clearSplits: () => {},
  };
})();
