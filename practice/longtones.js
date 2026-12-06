/* Tenor Sax Studio: Long tones. A timed hold-and-rest exercise with an optional drone and, when the
   microphone is available, a live pitch and volume trace plus a plain-English steadiness score. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), S = window.__sax;
  const STORE = 'saxStudio.longTones';
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11], LETTERS = 'CDEFGAB';
  let cfg = load();
  let run = null;          // { notes, i, phase, t0, hold, rest, samples, scores, fromList, onDone, noteIndex }
  let drone = null, raf = 0, traces = { pitch: [], db: [] };

  function load() {
    const d = { hold: 8, rest: 3, count: 8, seq: 'chrom-up', start: 60, custom: 'C4 D4 E4 F4 G4', drone: true, messa: 'steady', centsBand: 10, dbBand: 3, dyn: 8, monitor: true, kind: 'long', partials: 5, ovHold: 5, ovRest: 2 };
    try { const s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (s && typeof s === 'object') Object.assign(d, s); } catch (e) { /* */ }
    d.hold = Math.max(4, Math.min(30, +d.hold || 8)); d.rest = Math.max(0, Math.min(15, +d.rest || 3));
    d.kind = d.kind === 'over' ? 'over' : 'long'; d.partials = Math.max(3, Math.min(5, +d.partials || 5));
    d.ovHold = Math.max(4, Math.min(30, +d.ovHold || 5)); d.ovRest = Math.max(0, Math.min(15, isNaN(+d.ovRest) ? 2 : +d.ovRest));
    d.count = Math.max(1, Math.min(24, +d.count || 8)); d.start = Math.max(S.LOW, Math.min(S.HIGH, +d.start || 60));
    return d;
  }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(cfg)); } catch (e) { /* */ } };

  // ---------- overtones: the fingered low note, then its harmonics (partials) without changing the fingering ----------
  // Written offsets above the fingered note for partials 1 to 5: the note itself, octave, octave + fifth, two octaves, two octaves + major third.
  const OV_NOTES = [58, 59, 60, 61, 62];                 // written low B♭, B, C, C♯, D on tenor
  const OV_SEMI = [0, 12, 19, 24, 28];
  const OV_CENTS = [0, 0, 2, 0, -14];                    // true harmonics sit a touch off the piano's notes (5th partial about 14 cents flat)
  const OV_WORDS = ['the fingered note', 'the octave', 'the octave and a fifth', 'two octaves', 'two octaves and a major third'];
  const isOver = () => cfg.kind === 'over';
  const holdOf = () => (isOver() ? cfg.ovHold : cfg.hold), restOf = () => (isOver() ? cfg.ovRest : cfg.rest);
  const partialNotes = (m, P) => OV_SEMI.slice(0, P || cfg.partials).map((s) => m + s);
  const LT_HINT_LONG = ($('ltScore') && $('ltScore').textContent) || '', LT_HINT_OVER = 'A pitch and volume report follows each hold.';
  const LEAD_LONG = ($('ltLead') && $('ltLead').textContent) || '';
  // overtones are spelled for the exercise (B♭ not A♯; the major third above C♯ shown as F), whatever key the scale page is in
  const OV_SP = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0]];
  const ovSp = (m) => { const q = OV_SP[((m % 12) + 12) % 12]; return { letter: q[0], acc: q[1], midi: m }; };
  const ovCtx = () => (run && run.phase ? !!run.over : isOver());
  function midiName(m) { try { return S.spelledName(ovCtx() ? ovSp(m) : S.writtenSpell(m)); } catch (e) { return String(m); } }
  function parseName(t) {
    const m = String(t).trim().match(/^([A-Ga-g])([#♯b♭]*)(-1|[0-8])$/);
    if (!m) return null;
    const letter = LETTERS.indexOf(m[1].toUpperCase()); if (letter < 0) return null;
    let acc = 0; for (const c of m[2]) acc += (c === '#' || c === '♯') ? 1 : -1;
    const midi = (Number(m[3]) + 1) * 12 + LETTER_PC[letter] + acc;
    return (midi >= S.LOW - 2 && midi <= S.HIGH + 6) ? midi : null;
  }
  function buildNotes(src) {
    const c = src || cfg;
    if (!src && isOver()) return OV_NOTES.slice();
    if (c.kind === 'longtones' && Array.isArray(c.notes)) return c.notes.filter((n) => n.on !== false).map((n) => +n.midi);
    const n = Math.max(1, Math.min(24, +(c.count || cfg.count) || 8));
    const seq = c.seq || cfg.seq;
    if (seq === 'custom' || (c.custom && seq === 'custom')) {
      return String(c.custom || cfg.custom).split(/[\s,;]+/).map(parseName).filter((x) => x != null).slice(0, 24);
    }
    if (seq === 'scale') {
      const keyVal = c.scaleKey || ($('keySel') && $('keySel').value);
      if (!keyVal || !S.exSpelling) return [];
      const [mode, letter, acc] = keyVal.split(':');
      const key = { mode, letter: +letter, acc: +acc };
      const pcs = [...S.exSpelling(key).keys()].sort((a, b) => a - b);
      if (!pcs.length) return [];
      const start = Math.max(S.LOW, Math.min(S.HIGH, +(c.start || cfg.start)));
      let m = start; while (m >= S.LOW && !pcs.includes(((m % 12) + 12) % 12)) m--;
      if (m < S.LOW) { m = start; while (m <= S.HIGH && !pcs.includes(((m % 12) + 12) % 12)) m++; }
      const out = [];
      for (let i = 0; i < n && m <= S.HIGH; ) { if (pcs.includes(((m % 12) + 12) % 12)) { out.push(m); i++; } m++; }
      return out;
    }
    const start = Math.max(S.LOW, Math.min(S.HIGH, +(c.start || cfg.start)));
    const step = seq === 'chrom-down' ? -1 : 1;
    const out = [];
    for (let i = 0; i < n; i++) { const m = start + step * i; if (m < S.LOW || m > S.HIGH) break; out.push(m); }
    return out;
  }

  function fillStart() {
    const sel = $('ltStart'); if (!sel || sel.dataset.filled) return;
    sel.dataset.filled = '1';
    for (let m = S.LOW; m <= S.HIGH; m++) { const o = document.createElement('option'); o.value = m; o.textContent = midiName(m); sel.appendChild(o); }
    sel.value = String(cfg.start);
  }
  function syncForm() {
    if (!$('ltHold')) return;
    $('ltHold').value = holdOf(); $('ltHoldN').textContent = holdOf() + ' s';
    $('ltRest').value = restOf(); $('ltRestN').textContent = restOf() + ' s';
    if ($('ltPartials')) $('ltPartials').value = String(cfg.partials);
    syncKind();
    $('ltCount').value = cfg.count;
    $('ltSeq').value = cfg.seq; $('ltStart').value = String(cfg.start);
    $('ltCustom').value = cfg.custom; $('ltDrone').checked = cfg.drone;
    $('ltMessa').value = cfg.messa; $('ltCents').value = cfg.centsBand; $('ltDb').value = cfg.dbBand;
    $('ltMonitor').checked = cfg.monitor;
    const custom = cfg.seq === 'custom', scale = cfg.seq === 'scale';
    $('ltCustomRow').hidden = !custom; $('ltStartRow').hidden = custom;
    $('ltCount').disabled = custom;
    preview();
  }
  function readForm() {
    if (isOver()) { cfg.ovHold = +$('ltHold').value; cfg.ovRest = +$('ltRest').value; } else { cfg.hold = +$('ltHold').value; cfg.rest = +$('ltRest').value; }
    if ($('ltPartials')) cfg.partials = Math.max(3, Math.min(5, +$('ltPartials').value || 5));
    cfg.count = Math.max(1, Math.min(24, +$('ltCount').value || 8));
    cfg.seq = $('ltSeq').value; cfg.start = +$('ltStart').value; cfg.custom = $('ltCustom').value;
    cfg.drone = $('ltDrone').checked; cfg.messa = $('ltMessa').value;
    cfg.centsBand = +$('ltCents').value; cfg.dbBand = +$('ltDb').value; cfg.monitor = $('ltMonitor').checked;
    save();
    $('ltHoldN').textContent = holdOf() + ' s'; $('ltRestN').textContent = restOf() + ' s';
    const custom = cfg.seq === 'custom'; $('ltCustomRow').hidden = !custom; $('ltStartRow').hidden = custom; $('ltCount').disabled = custom;
    preview();
  }
  function syncKind() {
    const over = isOver();
    document.body.dataset.ltKind = over ? 'over' : 'long';
    document.querySelectorAll('#ltKindSeg button').forEach((b) => b.classList.toggle('on', (b.dataset.v === 'over') === over));
    const h = $('ltCardTitle'); if (h) h.textContent = over ? 'Overtones' : 'Long tones';
    const lead = $('ltLead');
    if (lead) lead.textContent = over ? 'Finger a low note and keep that fingering down. Play the fingered note, then let the note climb to its next partials: the octave, the octave and a fifth, and on. Each partial is held, then a short rest. The reference tone and timer work anywhere. The pitch trace needs the microphone, which needs a secure page (https or localhost), not a file opened directly.' : LEAD_LONG;
    const tip = $('ltOvTip');
    if (tip) { tip.hidden = !over; if (over) tip.innerHTML = '<b>Tip:</b> keep the low-note fingering down. Change partials with your throat, tongue and air (say \u201Coh\u201D, then \u201Cee\u201D), not by biting. Match the reference tone: keep Drone on.'; }
    const sc = $('ltScore');
    if (sc && !running()) { if (over && /^Press Start, then hold/.test(sc.textContent)) sc.textContent = LT_HINT_OVER; else if (!over && sc.textContent === LT_HINT_OVER) sc.textContent = LT_HINT_LONG; }
    const bt = $('ltBoardTitle'); if (bt) bt.textContent = over ? 'Fingered notes' : 'Notes';
  }
  function setKind(v) {
    v = v === 'over' ? 'over' : 'long';
    if (cfg.kind === v) { syncKind(); return; }
    if (running()) stop('stopped');
    cfg.kind = v; save(); rowSig = ''; syncForm(); renderList(true); resize();
  }
  function preview() {
    const notes = buildNotes(), el = $('ltPreview'); if (!el) return;
    if (isOver()) { el.textContent = 'Fingered: ' + notes.map(midiName).join('  \u00B7  ') + '. Each one plays partials 1 to ' + cfg.partials + '.'; if (typeof renderList === 'function' && !running()) renderList(); return; }
    el.textContent = notes.length ? notes.map(midiName).join('  ·  ') : 'No notes yet — pick a start note or type a list (for example C4 D4 E4).';
    if (typeof renderList === 'function' && !running()) renderList();
  }

  // ---------- playlist: one row per note (drag handle, number, tick, name, repeats, play, up/down) ----------
  // The stave above the traces shows the same notes, one bar each: the selected row's bar is tinted when stopped,
  // the note being held is red and its bar tinted while the exercise runs.
  const LT_COLS = ['#6FC9D2', '#E8B04B', '#E58A73', '#8FBF7A', '#B39DDB', '#F2C14E', '#7FB3D5', '#D98CB3'];
  let rows = [], rowSig = '', rowSel = 0, rowLit = -1, rowTarget = null, rowPage = -1;
  const repsMap = {}, onMap = {};
  const PER_PAGE = 8;
  function syncRows() {
    const base = buildNotes(), seen = {};
    const ids = base.map((m) => { seen[m] = (seen[m] || 0) + 1; return m + '#' + seen[m]; });
    const sig = cfg.kind + ':' + ids.join(',');
    if (sig === rowSig && rows.length === base.length) return false;
    rowSig = sig;
    rows = base.map((m, i) => ({ id: ids[i], midi: m, on: onMap[ids[i]] !== false, reps: Math.max(1, Math.min(8, +repsMap[ids[i]] || 1)) }));
    if (rowSel >= rows.length) rowSel = Math.max(0, rows.length - 1);
    return true;
  }
  // the notes to play, in order: all ticked rows (each repeated), or one row
  function plan(target) {
    const all = target == null || target === 'all';
    const pick = all ? rows.map((r, i) => ({ r, i })).filter((x) => x.r.on) : [{ r: rows[target], i: target }].filter((x) => x.r);
    const notes = [], rowOf = [], parts = [], fing = [], adj = [], over = isOver();
    pick.forEach(({ r, i }) => {
      for (let k = 0; k < (all ? r.reps : 1); k++) {
        if (over) partialNotes(r.midi).forEach((m, q) => { notes.push(m); rowOf.push(i); parts.push(q + 1); fing.push(r.midi); adj.push(OV_CENTS[q]); });
        else { notes.push(r.midi); rowOf.push(i); }
      }
    });
    return { notes, rowOf, single: !all, over, parts, fing, adj };
  }
  function renderList(force) {
    const list = $('ltList'); if (!list) return;
    if ($('ltListCard')) $('ltListCard').hidden = false;
    const changed = syncRows();
    const title = $('ltBoardTitle'); if (title) title.textContent = isOver() ? 'Fingered notes' : 'Notes';
    const greps = $('ltGroupReps');
    if (greps && rows.length && rows.every((r) => r.reps === rows[0].reps)) greps.value = String(rows[0].reps);
    const sig = rowSig + '|' + rows.map((r) => (r.on ? 1 : 0) + ':' + r.reps).join('') + '|' + holdOf() + '|' + restOf() + '|' + cfg.partials;
    if (force || changed || list.dataset.sig !== sig) {
      list.dataset.sig = sig;
      const sub = isOver() ? 'Partials 1\u2013' + cfg.partials + ', hold ' + holdOf() + ' s each' : 'Hold ' + cfg.hold + ' s' + (cfg.rest ? ', then rest ' + cfg.rest + ' s' : '');
      list.innerHTML = rows.length ? rows.map((r, i) => {
        const nm = midiName(r.midi), col = LT_COLS[i % LT_COLS.length];
        return '<li class="sec-item' + (r.on ? '' : ' off') + (i === rowSel ? ' sel' : '') + (running() && rowLit === i ? ' now' : '') + '" data-i="' + i + '" style="--c:' + col + '" draggable="false">'
          + '<div class="r1">'
          + '<span class="grip" title="Drag to change the order" aria-label="Drag to reorder">\u22EE\u22EE</span>'
          + '<span class="sn" style="--c:' + col + '">' + (i + 1) + ':</span>'
          + '<input type="checkbox" class="on" ' + (r.on ? 'checked ' : '') + 'data-a="on" title="Tick to include this note when you press Play all" aria-label="Include in Play all">'
          + '<span class="nm" title="Written for tenor sax">' + nm + '' + '</span>'
          + '<button type="button" class="ib" data-a="play" data-state="play" title="' + (isOver() ? 'Play the partials of just this fingered note (no count-in).' : 'Hold just this note (no count-in).') + '">\u25B6</button>'
          + '<select class="reps" data-a="reps" title="How many times this ' + (isOver() ? 'set of partials is played' : 'note is held') + ' when you press Play all." aria-label="Repeats for ' + nm + '">' + S.repsSelectHTML(r.reps) + '</select>'
          + '</div>'
          + '<div class="r2"><span class="ch-spell">' + sub + '</span>'
          + '<button type="button" class="ib" data-act="up" title="Move up the list"' + (i === 0 ? ' disabled' : '') + '>\u2191</button>'
          + '<button type="button" class="ib" data-act="down" title="Move down the list"' + (i === rows.length - 1 ? ' disabled' : '') + '>\u2193</button>'
          + '</div></li>';
      }).join('') : '<li class="sec-empty" style="padding:.4rem;color:var(--mist);font-size:.82em">No notes yet: pick a start note, or type a list.</li>';
    }
    markList(); drawStaveStrip(); showIdleNote(); setListLabels();
  }
  function markList() {
    const list = $('ltList'); if (!list) return;
    [...list.children].forEach((li) => {
      const i = +li.dataset.i;
      li.classList.toggle('sel', i === rowSel); li.classList.toggle('now', running() && i === rowLit);
    });
    const row = list.querySelector('.sec-item.now') || list.querySelector('.sec-item.sel');
    if (row) row.scrollIntoView({ block: 'nearest' });
  }
  function setListLabels() {
    const b = $('ltPlayAll');
    if (b) { const on = running() && (rowTarget === 'all' || rowTarget == null); b.dataset.state = on ? 'stop' : 'play'; b.textContent = on ? '\u25A0 Stop' : '\u25B6 Play all'; }
    document.querySelectorAll('#ltList [data-a="play"]').forEach((btn) => {
      const li = btn.closest('.sec-item'); if (!li) return;
      const on = running() && rowTarget === +li.dataset.i;
      btn.dataset.state = on ? 'stop' : 'play'; btn.textContent = on ? '\u25A0' : '\u25B6';
    });
  }
  function showIdleNote() {
    if (running() || !rows.length) return;
    const n = $('ltNow'); if (n && rows[rowSel]) n.textContent = midiName(rows[rowSel].midi);
    const nx = $('ltNext'); if (nx) { if (isOver() && rows[rowSel]) nx.textContent = 'Then partials 2 to ' + cfg.partials; else if (/^Then partials/.test(nx.textContent)) nx.textContent = ''; }
  }
  function selectRow(i, quiet) {
    if (i < 0 || i >= rows.length) return;
    rowSel = i; markList(); drawStaveStrip(); if (!quiet) showIdleNote();
  }
  function moveRow(from, to) {
    if (from < 0 || to < 0 || from >= rows.length || to >= rows.length || from === to) return;
    const selId = rows[rowSel] && rows[rowSel].id;
    const [x] = rows.splice(from, 1); rows.splice(to, 0, x);
    rowSel = Math.max(0, rows.findIndex((r) => r.id === selId));
    renderList(true);
  }
  function markNow(i) {   // the row being held (-1: none)
    rowLit = i; if (i >= 0) rowSel = i;
    markList(); drawStaveStrip(); setListLabels();
  }
  function playRow(i) {
    if (running() && rowTarget === i) { stop('stopped'); return; }
    if (running()) stop('stopped');
    rowTarget = i; selectRow(i, true); start();
  }
  function playAll() {
    if (running() && (rowTarget === 'all' || rowTarget == null)) { stop('stopped'); return; }
    if (running()) stop('stopped');
    rowTarget = 'all'; start();
  }
  // ---- the stave strip: one whole note per row, eight bars at a time ----
  function drawStaveStrip() {
    const el = $('ltStave'); if (!el || typeof Vex === 'undefined') return;
    const fromList = !!(run && run.fromList);
    const over = running() ? !!run.over : isOver();
    let notes = fromList ? run.notes : rows.map((r) => r.midi), idx = running() ? (fromList ? run.i : rowLit) : rowSel;
    if (over) {   // overtones: the bars are the partials of the fingered note being played (or selected)
      const ri = running() ? Math.max(0, rowLit) : rowSel, row = rows[ri];
      notes = row ? partialNotes(row.midi, running() && run.P ? run.P : cfg.partials) : [];
      idx = running() && run.parts ? run.parts[run.i] - 1 : 0;
    }
    const page = Math.max(0, Math.floor(Math.max(0, idx) / PER_PAGE));
    const W = Math.max(200, el.clientWidth), VF = Vex.Flow;
    const sig = [notes.join(','), page, W, fromList, over].join('|');
    if (el.dataset.sig !== sig) {
      el.dataset.sig = sig; el.innerHTML = ''; stNotes = [];
      const a = page * PER_PAGE, b = Math.min(notes.length, a + PER_PAGE), n = b - a;
      const cap = $('ltStaveCap'); if (cap) cap.textContent = over ? (notes.length ? 'Bar 1 is the fingered note; the others are its partials 2 to ' + notes.length : '') : notes.length ? (n === notes.length ? notes.length + ' note' + (notes.length === 1 ? '' : 's') : 'Notes ' + (a + 1) + '\u2013' + b + ' of ' + notes.length) : '';
      if (n > 0) {
        const H = Math.max(80, el.clientHeight || 108);
        const r = new VF.Renderer(el, VF.Renderer.Backends.SVG); r.resize(W, H);
        const ctx = r.getContext(), clefX = 46, bw = (W - 14 - clefX) / n, line0 = Math.round(H * 0.34);
        const svg = el.querySelector('svg'); svg.setAttribute('class', 'lt-stave-svg');
        for (let k = 0; k < n; k++) {
          const m = notes[a + k], sp = over ? ovSp(m) : S.writtenSpell(m);
          const w = bw + (k === 0 ? clefX : 0), x = 6 + (k === 0 ? 0 : clefX + k * bw);
          const st = new VF.Stave(x, 0, w, { space_above_staff_ln: line0 / 10, space_below_staff_ln: (H - line0 - 40) / 10 }); if (k === 0) st.addClef('treble');
          st.setContext(ctx).draw();
          const oct = Math.floor((m - sp.acc - LETTER_PC[sp.letter]) / 12) - 1;
          const sn = new VF.StaveNote({ clef: 'treble', keys: [LETTERS[sp.letter].toLowerCase() + '/' + oct], duration: 'w' });
          if (sp.acc) sn.addModifier(new VF.Accidental({ '-2': 'bb', '-1': 'b', '1': '#', '2': '##' }[sp.acc]), 0);
          const v = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables([sn]);
          new VF.Formatter().joinVoices([v]).format([v], Math.max(20, w - (k === 0 ? clefX : 0) - 16));
          v.draw(ctx, st);
          const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          const bx = k === 0 ? x + clefX - 6 : x, by = 2;
          Object.entries({ x: bx, y: by, width: w - (k === 0 ? clefX - 6 : 0), height: H - 4, rx: 5, class: 'lt-bar', 'data-i': a + k }).forEach(([q, val]) => rect.setAttribute(q, val));
          svg.insertBefore(rect, svg.firstChild);
          if (over) {
            const tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            tx.setAttribute('x', bx + (w - (k === 0 ? clefX - 6 : 0)) - 7); tx.setAttribute('y', H - 8); tx.setAttribute('class', 'lt-bar-lab'); tx.setAttribute('text-anchor', 'end');
            tx.textContent = String(k + 1); svg.appendChild(tx);
          }
          stNotes.push({ i: a + k, note: sn });
        }
      }
    }
    // marks: one red note and one tinted bar while running; the selected bar when stopped
    const svg = el.querySelector('svg'); if (!svg) return;
    svg.querySelectorAll('.lt-bar').forEach((r) => {
      const i = +r.getAttribute('data-i');
      r.classList.toggle('on', running() && i === idx); r.classList.toggle('sel', !running() && i === idx);
    });
    svg.querySelectorAll('.vf-stavenote.playing').forEach((x) => x.classList.remove('playing'));
    if (running()) { const hit = stNotes.find((s) => s.i === idx); const g = hit && hit.note.getSVGElement && hit.note.getSVGElement(); if (g) g.classList.add('playing'); }
  }
  let stNotes = [];
  function bindList() {
    if (!$('ltList') || $('ltList').dataset.wired) return;
    $('ltList').dataset.wired = '1';
    S.wireRowList({
      list: $('ltList'), select: (i) => selectRow(i), play: playRow, move: moveRow,
      reps: (i, n) => { const r = rows[i]; if (r) { r.reps = n; repsMap[r.id] = n; } },
      tick: (i, on) => { const r = rows[i]; if (r) { r.on = on; onMap[r.id] = on; } },
    });
    $('ltGroupReps').addEventListener('change', (e) => {
      const n = Math.max(1, Math.min(8, +e.target.value || 1));
      rows.forEach((r) => { r.reps = n; repsMap[r.id] = n; }); renderList(true);
    });
    $('ltPlayAll').addEventListener('click', playAll);
    const st = $('ltStave');
    if (st) st.addEventListener('click', (e) => { const r = e.target.closest && e.target.closest('.lt-bar'); if (r && !running() && !isOver()) selectRow(+r.getAttribute('data-i')); });
  }

  // ---------- drone (a quiet sine at concert pitch of the written target) ----------
  function droneOn(midi, adj) {
    droneOff();
    if (!cfg.drone && !(run && run.drone)) return;
    try {
      const concert = midi + S.TRANSPOSE, freq = 440 * Math.pow(2, (concert - 69 + (adj || 0) / 100) / 12);
      drone = new Tone.Oscillator({ type: 'sine', frequency: freq, volume: -26 }).toDestination();
      drone.start();
    } catch (e) { drone = null; }
  }
  function droneOff() { if (drone) { try { drone.stop(); drone.dispose(); } catch (e) { /* */ } drone = null; } }

  // ---------- monitor traces ----------
  const fileHint = () => (S.micHint ? S.micHint('lt') : (typeof isSecureContext === 'boolean' && isSecureContext ? '' : 'The microphone needs a secure page (https or localhost), not a file opened directly. The timer and drone still work here.'));
  function setMicMsg(t, cls) { const m = $('ltMic'); if (!m) return; m.hidden = !t; m.textContent = t || ''; m.className = 'lt-mic' + (cls ? ' ' + cls : ''); }

  function targetDb(phaseT, hold, messa, base) {
    const p = Math.max(0, Math.min(1, phaseT / hold)), dyn = cfg.dyn || 8;
    if (messa === 'cresc') return base + dyn * p;
    if (messa === 'dim') return base + dyn * (1 - p);
    if (messa === 'swell') return base + dyn * (p < 0.5 ? p * 2 : (1 - p) * 2);
    return base;
  }
  function scoreNote(samples, midi, hold, messa, centsBand, dbBand) {
    const settle = 0.5, used = samples.filter((s) => s.t >= settle && s.t <= hold + 0.15);
    const pitched = used.filter((s) => s.cents != null && Math.abs(s.cents) < 200);
    if (pitched.length < 8) return { text: 'Not enough sound on this one to score', ok: false, pitch: null, db: null };
    const cents = pitched.map((s) => s.cents);
    const abs = cents.map(Math.abs).sort((a, b) => a - b);
    const p90 = abs[Math.min(abs.length - 1, Math.floor(abs.length * 0.9))];
    const dbs = used.filter((s) => s.db > -70).map((s) => s.db);
    let volTxt = '', volDev = 0, okVol = true;
    if (dbs.length >= 8) {
      if (messa && messa !== 'steady') {
        const base = dbs.slice(0, Math.max(3, Math.floor(dbs.length * 0.15))).reduce((a, b) => a + b, 0) / Math.max(1, Math.floor(dbs.length * 0.15) || 1);
        const devs = used.filter((s) => s.db > -70).map((s) => Math.abs(s.db - targetDb(s.t, hold, messa, base)));
        volDev = devs.reduce((a, b) => a + b, 0) / devs.length;
        volTxt = `followed the swell within ${Math.round(volDev)} dB`;
        okVol = volDev <= dbBand + 2;
      } else {
        const early = dbs.slice(0, Math.max(3, Math.floor(dbs.length * 0.25)));
        const late = dbs.slice(-Math.max(3, Math.floor(dbs.length * 0.25)));
        const e = early.reduce((a, b) => a + b, 0) / early.length, l = late.reduce((a, b) => a + b, 0) / late.length;
        const drop = e - l;
        volDev = Math.abs(drop);
        volTxt = Math.abs(drop) < 1.5 ? 'volume held steady' : drop > 0 ? `volume dropped ${Math.round(drop)} dB at the end` : `volume rose ${Math.round(-drop)} dB at the end`;
        okVol = Math.abs(drop) <= dbBand + 1;
      }
    }
    const pitchTxt = p90 <= 5 ? `Pitch very steady ±${Math.round(p90)} cents` : p90 <= centsBand ? `Pitch steady ±${Math.round(p90)} cents` : `Pitch wandered ±${Math.round(p90)} cents`;
    const text = pitchTxt + (volTxt ? ', ' + volTxt : '');
    return { text, ok: p90 <= centsBand + 2 && okVol, pitch: p90, db: volDev };
  }

  function sizeCanvas(c) {
    const r = c.getBoundingClientRect(), dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const w = Math.max(80, Math.floor(r.width * dpr)), h = Math.max(40, Math.floor(r.height * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return { w, h, dpr };
  }
  function drawTrace(c, series, yMin, yMax, band, targetFn, color) {
    const ctx = c.getContext('2d'), { w, h } = sizeCanvas(c);
    ctx.clearRect(0, 0, w, h);
    const hold = (run && run.hold) || cfg.hold, x = (t) => (t / hold) * w, y = (v) => h - ((v - yMin) / (yMax - yMin)) * h;
    // zone
    ctx.fillStyle = 'rgba(62,174,72,.18)';
    const y0 = y(band), y1 = y(-band);
    ctx.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
    ctx.strokeStyle = 'rgba(20,20,19,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y(0)); ctx.lineTo(w, y(0)); ctx.stroke();
    if (targetFn) {
      ctx.strokeStyle = 'rgba(31,127,134,.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath();
      for (let t = 0; t <= hold; t += 0.05) { const yy = y(targetFn(t)); t === 0 ? ctx.moveTo(x(t), yy) : ctx.lineTo(x(t), yy); }
      ctx.stroke(); ctx.setLineDash([]);
    }
    if (!series.length) return;
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
    let started = false;
    series.forEach((s) => {
      if (s.v == null) { started = false; return; }
      const xx = x(s.t), yy = y(Math.max(yMin, Math.min(yMax, s.v)));
      if (!started) { ctx.moveTo(xx, yy); started = true; } else ctx.lineTo(xx, yy);
    });
    ctx.stroke();
  }
  function redraw() {
    const hold = (run && run.hold) || cfg.hold;
    const pc = $('ltPitchC'), dc = $('ltDbC'); if (!pc || !dc) return;
    drawTrace(pc, traces.pitch, -50, 50, cfg.centsBand, null, '#C8352A');
    let targetFn = null, dbMid = -24;
    if (run && run.baseDb != null && cfg.messa !== 'steady') {
      dbMid = run.baseDb;
      targetFn = (t) => targetDb(t, hold, cfg.messa, run.baseDb) - dbMid;
    }
    const dbSeries = traces.db.map((s) => ({ t: s.t, v: s.v == null ? null : s.v - (run && run.baseDb != null ? run.baseDb : dbMid) }));
    drawTrace(dc, dbSeries, -18, 18, cfg.dbBand, targetFn, '#1F7F86');
  }

  // ---------- run loop ----------
  function concertFreq(written) { return 440 * Math.pow(2, ((written + S.TRANSPOSE) - 69) / 12); }
  function setPhase(ph, midi) {
    markNow(run.rowOf ? run.rowOf[Math.min(run.i, run.rowOf.length - 1)] : -1);
    run.phase = ph; run.t0 = performance.now(); traces = { pitch: [], db: [] }; run.samples = []; run.baseDb = null;
    const ring = $('ltArc'), lab = $('ltPhase'), name = $('ltNow'), nxt = $('ltNext');
    if (name) name.textContent = midiName(midi);
    const q = run.notes, i = run.i;
    if (nxt && run.over && run.parts) nxt.textContent = 'Fingering ' + midiName(run.fing[Math.min(i, q.length - 1)]) + ' \u00B7 partial ' + run.parts[Math.min(i, q.length - 1)] + ' of ' + run.P;
    else if (nxt) nxt.textContent = i + 1 < q.length ? 'Next ' + midiName(q[i + 1]) : (i + 1 === q.length && ph !== 'done' ? 'Last note' : '');
    if (lab) lab.textContent = ph === 'count' ? 'Get ready' : ph === 'hold' ? 'Hold' : ph === 'rest' ? 'Rest' : 'Done';
    $('ltStage').dataset.phase = ph;
    if (ph === 'hold') droneOn(midi, run.adj ? run.adj[run.i] : 0); else droneOff();
    setArc(ph === 'count' ? 0 : 0);
    const sc = $('ltScore'); if (sc && ph === 'hold') sc.textContent = 'Listening…';
  }
  function setArc(pct) {
    const a = $('ltArc'); if (!a) return;
    a.style.strokeDashoffset = String(100 - Math.max(0, Math.min(100, pct * 100)));
  }
  function setTime(s) { const el = $('ltTime'); if (el) el.textContent = Math.max(0, s).toFixed(1) + ' s'; }

  async function start() {
    if (run && run.phase && run.phase !== 'done') { stop('stopped'); return; }
    const own = !(run && run.src);
    if (own) { syncRows(); if (rowTarget == null) rowTarget = 'all'; }
    const pl = own ? plan(rowTarget) : null;
    const notes = own ? pl.notes : buildNotes(run.src);
    if (!notes.length) { setMicMsg('Add some notes first (pick a start note, a scale, or type a list).', 'err'); return; }
    try { await Tone.start(); } catch (e) { /* */ }
    const src = run && run.src ? run.src : cfg;
    run = { notes, i: (run && run.noteIndex >= 0 ? run.noteIndex : 0), phase: 'count', t0: performance.now(), hold: (own && pl.over) ? cfg.ovHold : +(src.hold || cfg.hold), rest: (own && pl.over) ? cfg.ovRest : +(src.rest || cfg.rest), over: !!(own && pl.over), parts: pl ? pl.parts : null, fing: pl ? pl.fing : null, adj: (pl && pl.over) ? pl.adj : null, P: cfg.partials, drone: !!(src.drone ?? cfg.drone), messa: src.messa || cfg.messa, centsBand: +(src.centsBand || cfg.centsBand), dbBand: +(src.dbBand || cfg.dbBand), samples: [], scores: (run && run.scores) || [], rowOf: pl ? pl.rowOf : null, skipCount: !!(pl && pl.single), fromList: !!(run && run.fromList), onDone: run && run.onDone, src, startedAt: Date.now() };
    cfg.drone = run.drone; cfg.messa = run.messa;
    $('ltGo').textContent = '■ Stop'; $('ltGo').classList.add('on');
    if (cfg.monitor) {
      const ok = await S.tunerEnsure();
      if (!ok) setMicMsg(fileHint() || 'Microphone not available. The timer and drone will still run.', 'err');
      else setMicMsg('', '');
    } else setMicMsg('', '');
    setPhase(run.i === 0 && !run.skipCount ? 'count' : 'hold', run.notes[run.i]);
    if (run.i > 0) setPhase('hold', run.notes[run.i]); // playlist mid-group starts on that note, no count-in
    tick();
  }
  function stop(why) {
    if (!run) return;
    const cb = run.onDone, fromList = run.fromList, scores = run.scores, notes = run.notes, hold = run.hold, startedAt = run.startedAt, over = run.over ? { P: run.P, fing: [...new Set(run.fing)] } : null;
    droneOff(); cancelAnimationFrame(raf); raf = 0;
    run = null;
    $('ltGo').textContent = '▶ Start'; $('ltGo').classList.remove('on');
    $('ltStage').dataset.phase = 'idle';
    rowTarget = null; rowLit = -1; renderList(true);
    $('ltPhase').textContent = why === 'done' ? 'Finished' : 'Stopped';
    setArc(0);
    if (why === 'done') logSession(notes, hold, scores, startedAt, fromList, over);
    if (fromList && cb) cb(why === 'done' ? 'natural' : 'stopped');
  }
  function logSession(notes, hold, scores, startedAt, fromList, over) {
    const ok = scores.filter((s) => s.pitch != null);
    const avgP = ok.length ? ok.reduce((a, s) => a + s.pitch, 0) / ok.length : null;
    const avgD = ok.length ? ok.reduce((a, s) => a + (s.db || 0), 0) / ok.length : null;
    const summary = avgP == null ? 'No scored notes' : `Average steadiness: pitch ±${Math.round(avgP)} cents` + (avgD != null ? `, volume ${Math.round(avgD)} dB` : '');
    const entry = { kind: 'practice', t: startedAt || Date.now(), secs: Math.round(((Date.now() - (startedAt || Date.now())) / 1000)), what: over ? 'Overtones' : 'Long tones', key: over ? over.fing.map(midiName).join(' ') + ' (partials 1\u2013' + over.P + ')' : notes.map(midiName).join(' '), pattern: hold + ' s holds', tempo: 0, reps: notes.length, keys: 1, list: !!fromList, done: true, note: summary };
    try { if (parent !== window) parent.postMessage({ type: 'sax:log', entry }, '*'); } catch (e) { /* */ }
    const sc = $('ltScore'); if (sc) sc.textContent = 'Session: ' + summary;
  }
  function finishNote() {
    const scored = scoreNote(run.samples, run.notes[run.i], run.hold, run.messa, run.centsBand, run.dbBand);
    run.scores.push(scored);
    const sc = $('ltScore'); if (sc) sc.textContent = (run.over && run.parts ? 'Partial ' + run.parts[run.i] + ' (' + midiName(run.notes[run.i]) + ')' : midiName(run.notes[run.i])) + ': ' + scored.text;
    run.i++;
    if (run.i >= run.notes.length) { setPhase('done', run.notes[run.i - 1]); stop('done'); return; }
    if (run.fromList && run.noteIndex >= 0) { // playlist asked for a single note; let the list advance
      const cb = run.onDone; run.onDone = null; stop('done'); return;
    }
    if (run.rest > 0) setPhase('rest', run.notes[run.i]); else setPhase('hold', run.notes[run.i]);
  }
  function sample() {
    if (!cfg.monitor || !S.tunerSample) return;
    const r = S.tunerSample(); if (!r) return;
    const t = (performance.now() - run.t0) / 1000;
    let cents = null;
    if (r.freq) {
      const target = concertFreq(run.notes[run.i]) * Math.pow(2, (run.adj ? run.adj[run.i] : 0) / 1200);
      cents = 1200 * Math.log2(r.freq / target);
      if (!isFinite(cents) || Math.abs(cents) > 500) cents = null;
    }
    const db = r.db;
    run.samples.push({ t, cents, db });
    if (run.baseDb == null && t > 0.45 && db > -70) run.baseDb = db;
    traces.pitch.push({ t, v: cents }); traces.db.push({ t, v: db > -70 ? db : null });
  }
  function tick() {
    if (!run) return;
    const now = performance.now(), t = (now - run.t0) / 1000;
    if (run.phase === 'count') {
      const left = 3 - t;
      setTime(Math.max(0, left)); setArc(Math.min(1, t / 3));
      $('ltPhase').textContent = left > 0 ? String(Math.ceil(left)) : 'Go';
      if (t >= 3) setPhase('hold', run.notes[run.i]);
    } else if (run.phase === 'hold') {
      setTime(Math.max(0, run.hold - t)); setArc(Math.min(1, t / run.hold));
      sample(); redraw();
      if (t >= run.hold) finishNote();
    } else if (run.phase === 'rest') {
      setTime(Math.max(0, run.rest - t)); setArc(1 - Math.min(1, t / Math.max(0.01, run.rest)));
      if (t >= run.rest) setPhase('hold', run.notes[run.i]);
    }
    if (run) raf = requestAnimationFrame(tick);
  }

  function toggle() { if (running()) stop('stopped'); else start(); }
  function running() { return !!(run && run.phase && run.phase !== 'done'); }

  function runFromList(g, opts) {
    if (isOver()) { cfg.kind = 'long'; save(); rowSig = ''; }
    const notes = (g.notes || []).filter((n) => n.on !== false).map((n) => n.midi);
    if (!notes.length) { if (opts && opts.onDone) opts.onDone('natural'); return; }
    if (stMode() !== 'longtones') { const b = document.querySelector('#modeSeg button[data-v="longtones"]'); if (b) b.click(); }
    cfg.hold = g.hold; cfg.rest = g.rest; cfg.drone = g.drone; cfg.messa = g.messa; cfg.centsBand = g.centsBand; cfg.dbBand = g.dbBand;
    if ($('ltHold')) syncForm();
    run = { src: g, notes, noteIndex: opts && opts.noteIndex >= 0 ? opts.noteIndex : 0, fromList: true, onDone: opts && opts.onDone, scores: [] };
    start();
  }
  function stMode() { return (S.state && S.state.mode) || document.body.dataset.mode; }
  function openFromList(g) {
    if (isOver()) { cfg.kind = 'long'; save(); rowSig = ''; }
    if (stMode() !== 'longtones') { const b = document.querySelector('#modeSeg button[data-v="longtones"]'); if (b) b.click(); }
    cfg.hold = g.hold; cfg.rest = g.rest; cfg.drone = g.drone; cfg.messa = g.messa; cfg.centsBand = g.centsBand; cfg.dbBand = g.dbBand;
    cfg.seq = 'custom'; cfg.custom = (g.notes || []).map((n) => midiName(n.midi)).join(' '); cfg.count = (g.notes || []).length;
    syncForm();
  }
  function addToList() {
    syncRows();
    const notes = plan('all').notes;
    if (!notes.length) { setMicMsg('Add some notes first.', 'err'); return; }
    if (!window.__spl) return;
    window.__spl.add({ kind: 'longtones', hold: cfg.hold, rest: cfg.rest, drone: cfg.drone, messa: cfg.messa, centsBand: cfg.centsBand, dbBand: cfg.dbBand, notes: notes.map((midi) => ({ on: true, midi })) });
    if (window.__spl.tab) window.__spl.tab(true);
  }

  function enter() { fillStart(); bindList(); syncForm(); renderList(true); resize(); }
  function leave() { if (running() && !(run && run.fromList)) stop('stopped'); }
  function resize() { if ($('ltPitchC')) { sizeCanvas($('ltPitchC')); sizeCanvas($('ltDbC')); redraw(); } if ($('ltStave')) { $('ltStave').dataset.sig = ''; drawStaveStrip(); } }

  function bind() {
    if (!$('ltHold')) return;
    fillStart(); bindList();
    if ($('ltKindSeg')) $('ltKindSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setKind(b.dataset.v); });
    ['ltPartials', 'ltHold', 'ltRest', 'ltCount', 'ltSeq', 'ltStart', 'ltCustom', 'ltDrone', 'ltMessa', 'ltCents', 'ltDb', 'ltMonitor'].forEach((id) => {
      const el = $(id); if (!el) return;
      el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' || el.type === 'number' ? 'change' : 'input', readForm);
    });
    $('ltGo').addEventListener('click', () => toggle());
    $('ltAddList').addEventListener('click', addToList);
    window.addEventListener('resize', resize);
    syncForm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

  window.__lt = { rows: () => rows, selected: () => rowSel, playRow, playAll, moveRow, selectRow, toggle, start, stop, run: runFromList, enter, leave, running, openFromList, buildNotes, setKind, cfg: () => cfg, scores: () => (run && run.scores) || [], phase: () => (run && run.phase) || 'idle', now: () => (run ? run.notes[run.i] : null) };
})();
