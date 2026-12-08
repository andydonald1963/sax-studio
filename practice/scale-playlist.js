/* Tenor Sax Studio: Scale play list.
   Groups (scale + pattern + tempo + repeats + direction) with one row per key, like Transcribe's sections list.
   Tick, reorder (drag or ↑↓), then Play runs ticked keys in the order shown. Old lists with “N keys round the cycle”
   are opened as groups. Kept in localStorage; Export / Import as .json. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), S = window.__sax, st = S.state;
  const KEY = 'saxStudio.scalePlaylist';
  let items = [], loopList = false, cursor = 0, activeId = null;
  const P = { on: false, listRun: false, qi: 0, rep: 0, switching: false, saved: null, id: null, curValue: null, curId: null, curKi: null };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const DIR = {
    fourths:    { step: -7, label: '♭ 4ths',  title: 'Cycle of 4ths: C F B♭ E♭ A♭ D♭ F♯/G♭ …' },
    fifths:     { step: 7,  label: '♯ 5ths',  title: 'Cycle of 5ths: C G D A E B F♯/G♭ …' },
    'chrom-up': { step: 1,  label: 'Chrom ↑', title: 'Chromatic up: C D♭ D E♭ E F …' },
    'chrom-down':{ step: -1, label: 'Chrom ↓', title: 'Chromatic down: C B B♭ A A♭ G …' },
    random:     { step: 0,  label: 'Random',  title: 'The keys of this group in a shuffled order' },
  };
  const DIRS = Object.keys(DIR);
  const HOW = [
    { v: 'just', label: 'Just this key' },
    { v: 'fourths', label: 'All 12 in 4ths (C F B♭ …)' },
    { v: 'fifths', label: 'All 12 in 5ths (C G D …)' },
    { v: 'chrom-up', label: 'All 12 chromatic up (C D♭ D …)' },
    { v: 'chrom-down', label: 'All 12 chromatic down (C B B♭ …)' },
    { v: 'random', label: 'All 12 in random order' },
  ];

  const parseKey = (v) => { const [mode, letter, acc] = String(v).split(':'); return { mode, letter: +letter, acc: +acc }; };
  const pcOf = (v) => S.rootPcOf(parseKey(v));
  const keyOpt = (v) => [...$('keySel').options].find((o) => o.value === v);
  const tonicOf = (v) => { try { return (S.tonicLabel || S.tonicName)(parseKey(v)); } catch (e) { const o = keyOpt(v); return o ? o.textContent.split(' · ')[0].split(' ')[0] : v; } };
  const modeNameOf = (v) => {
    const k = parseKey(v), M = S.MODE_INFO && S.MODE_INFO[k.mode];
    if (k.mode === 'major') return 'major';
    if (k.mode === 'mixo') return 'Mixolydian';
    return (M && M.name) ? M.name.replace(/^./, (c) => c.toUpperCase()) : k.mode;
  };
  const keyRowMain = (g, k) => {
    if (g && g.modesOf) {
      const parent = g.start || 'major:0:0';
      const pk = parseKey(parent);
      return pk.mode === 'major' ? (tonicOf(parent) + ' major') : (tonicOf(parent) + (pk.mode ? ' ' + modeNameOf(parent) : ''));
    }
    const pk = parseKey(k.key);
    if (pk.mode === 'major') return tonicOf(k.key) + ' major';
    if (g && g.modeEvery) return tonicOf(k.key) + ' ' + modeNameOf(k.key);
    if (pk.mode === 'minor') {
      const f = (g && g.form) || st.minorForm || 'natural';
      const r = tonicOf(k.key);
      if (f === 'harmonic') return r + ' harmonic minor';
      if (f === 'melodic') return r + ' melodic minor';
      if (f === 'dorian') return r + ' Dorian minor';
      return r + ' minor';
    }
    return tonicOf(k.key);
  };
  const keyRowBadge = (g, k) => {
    if (g && g.modeEvery) return '';
    if (g && g.modesOf) {
      // Row 1 is the parent major itself: just "C major", never "C Ionian".
      if (String(k.key).split(':')[0] === 'major') return '';
      return tonicOf(k.key) + ' ' + modeNameOf(k.key);
    }
    if (!(st.startDeg >= 2) || !S.startOnInfoFor) return '';
    const info = S.startOnInfoFor(parseKey(k.key), st.startDeg);
    return info ? info.badge : '';
  };
  const keyRowName = (g, k) => {
    const main = keyRowMain(g, k), badge = keyRowBadge(g, k);
    return badge ? (main + ' · ' + badge) : main;
  };
  function pickKey(mode, pc) {
    const c = S.keyChoice(mode, pc);
    return c ? c.value : null;
  }
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function makeKeys(start, dir, n) {
    const mode = String(start).split(':')[0];
    n = Math.max(1, Math.min(12, n || 12));
    const use = dir === 'random' ? 'fifths' : dir;
    const step = (DIR[use] || DIR.fifths).step;
    const startPc = pcOf(start);
    const out = [];
    for (let i = 0; i < n; i++) {
      const v = pickKey(mode, ((startPc + step * i) % 12 + 12) % 12);
      if (v) out.push({ id: uid(), on: true, key: v, tempo: null });
    }
    return dir === 'random' ? shuffle(out) : out;
  }
  function reorderKeys(keys, dir, start) {
    if (dir === 'random') return shuffle(keys.slice());
    const step = (DIR[dir] || DIR.fifths).step;
    const origin = start && keys.some((k) => k.key === start) ? start : keys[0].key;
    const oPc = pcOf(origin);
    // how many steps along this cycle from the start key (0–11)
    const idx = (pc) => { for (let i = 0; i < 12; i++) if ((((oPc + step * i) % 12) + 12) % 12 === pc) return i; return 0; };
    return keys.slice().sort((a, b) => idx(pcOf(a.key)) - idx(pcOf(b.key)));
  }
  const formOf = (mode, form) => mode === 'minor' ? (['natural', 'harmonic', 'melodic'].includes(form) ? form : 'natural') : mode === 'dim' ? (form === 'wh' ? 'wh' : 'hw') : null;
  const patOk = (p) => !!(S.PATTERNS && S.PATTERNS[p]);

  function cleanKey(x) {
    if (!x || typeof x !== 'object' || typeof x.key !== 'string') return null;
    let key = x.key; if (!keyOpt(key)) { const g = $('keySel').querySelector(`optgroup[data-mode="${String(key).split(':')[0]}"]`); if (!g || !g.querySelector('option')) return null; key = g.querySelector('option').value; }
    const tempo = x.tempo == null || x.tempo === '' ? null : Math.max(40, Math.min(240, Math.round(+x.tempo)));
    const repsIn = x.reps == null || x.reps === '' ? null : Math.max(1, Math.min(8, Math.round(+x.reps)));
    return { id: typeof x.id === 'string' ? x.id : uid(), on: x.on !== false, key, tempo: Number.isFinite(tempo) ? tempo : null, reps: Number.isFinite(repsIn) ? repsIn : null };
  }
  function cleanGroup(x) {
    if (!x || typeof x !== 'object') return null;
    if (x.kind === 'longtones') return cleanLong(x);
    // old row (version 1): a single key plus “how many keys” and a direction — become a group
    if (!Array.isArray(x.keys) && (typeof x.key === 'string')) {
      let key = x.key; if (!keyOpt(key)) { const g = $('keySel').querySelector(`optgroup[data-mode="${String(key).split(':')[0]}"]`); if (!g || !g.querySelector('option')) return null; key = g.querySelector('option').value; }
      const n = Math.max(1, Math.min(12, Math.round(+x.keys || 1)));
      const dir = x.dir === 'sharps' ? 'fifths' : x.dir === 'flats' ? 'fourths' : (DIRS.includes(x.dir) ? x.dir : 'fourths');
      x = { ...x, kind: 'group', start: key, dir, keys: makeKeys(key, dir, n).map((k, i) => ({ ...k, on: x.on !== false })) };
    }
    const keys = (Array.isArray(x.keys) ? x.keys : []).map(cleanKey).filter(Boolean);
    if (!keys.length) return null;
    const start = typeof x.start === 'string' && keyOpt(x.start) ? x.start : keys[0].key;
    const mode = start.split(':')[0];
    const reps = Math.max(1, Math.min(8, Math.round(+x.reps || 1)));
    keys.forEach((k) => { if (k.reps == null) k.reps = reps; });
    return {
      id: typeof x.id === 'string' ? x.id : uid(), kind: 'group', on: x.on !== false, open: x.open !== false,
      mode, form: formOf(mode, x.form), pattern: patOk(x.pattern) ? x.pattern : 'straight',
      tempo: Math.max(40, Math.min(240, Math.round(+x.tempo || 100))),
      upDown: x.upDown !== false, reps,
      dir: DIRS.includes(x.dir) ? x.dir : 'fourths', shuffleOnLoop: !!x.shuffleOnLoop, customOrder: !!x.customOrder,
      start, keys, modesOf: !!x.modesOf, modeEvery: !!x.modeEvery,
    };
  }
  function cleanLong(x) {
    const notes = (Array.isArray(x.notes) ? x.notes : []).map((n) => {
      if (typeof n === 'number' && n >= 58 && n <= 96) return { id: uid(), on: true, midi: n };
      if (n && typeof n === 'object' && isFinite(+n.midi)) return { id: typeof n.id === 'string' ? n.id : uid(), on: n.on !== false, midi: Math.round(+n.midi) };
      return null;
    }).filter(Boolean);
    if (!notes.length) return null;
    return {
      id: typeof x.id === 'string' ? x.id : uid(), kind: 'longtones', on: x.on !== false, open: x.open !== false,
      hold: Math.max(4, Math.min(30, Math.round(+x.hold || 8))), rest: Math.max(0, Math.min(15, +x.rest || 3)),
      drone: !!x.drone, messa: ['steady', 'swell', 'cresc', 'dim'].includes(x.messa) ? x.messa : 'steady',
      centsBand: Math.max(4, Math.min(40, +x.centsBand || 10)), dbBand: Math.max(1, Math.min(12, +x.dbBand || 3)),
      notes,
    };
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && Array.isArray(d.items)) {
        items = d.items.map(cleanGroup).filter(Boolean);
        loopList = !!d.loop;
        if (typeof d.active === 'string' && items.some((g) => g.id === d.active)) activeId = d.active;
        else if (Number.isInteger(d.active) && items[d.active]) activeId = items[d.active].id;
        else if (items[0]) activeId = items[0].id;
        const ver = Number(d.version) || 0;
        if (migratePlaylistOrder(ver)) save();
      }
    } catch (e) { /* none yet */ }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ app: 'Tenor Sax Studio', kind: 'scale play list', version: LIST_VER, loop: loopList, active: activeId, items })); } catch (e) { /* storage blocked */ }
  }
  function activeIndex() {
    const i = items.findIndex((g) => g.id === activeId);
    return i >= 0 ? i : (items.length ? 0 : -1);
  }
  function setActive(gi, quiet) {
    const g = items[gi];
    activeId = g ? g.id : null;
    if (g) g.open = true;
    if (!quiet) { save(); render(); }
  }

  const patName = (p) => (S.PATTERNS[p] || {}).label || p;
  const formTag = (g) => {
    if (g.mode === 'dim') return g.form === 'wh' ? ' (whole-half)' : ' (half-whole)';
    if (g.mode !== 'minor' || !g.form || g.form === 'natural') return '';
    if (g.form === 'harmonic') return ' (harmonic)';
    if (g.form === 'melodic') return ' (jazz melodic)';
    if (g.form === 'dorian') return ' (Dorian)';
    return ' (' + g.form + ')';
  };
  const scaleName = (g) => { const M = S.MODE_INFO[g.mode]; return ((M && M.label) || g.mode).replace(/\s*\(.*\)/, '') + formTag(g); };
  const modeEveryTitle = (mode) => {
    if (mode === 'major') return 'Major';
    if (mode === 'mixo') return 'Mixolydian';
    const M = S.MODE_INFO && S.MODE_INFO[mode];
    return (M && M.name) ? (M.name[0].toUpperCase() + M.name.slice(1)) : 'Mode';
  };
  const groupTitle = (g) => g.kind === 'longtones' ? longTitle(g) : (g.modesOf ? `Modes of ${tonicOf(g.start)}` : (g.modeEvery ? `${modeEveryTitle(g.mode)} on every root` : `${scaleName(g)} · ${patName(g.pattern)}`));
  const longTitle = (g) => `Long tones · ${g.hold} s hold` + (g.notes.length ? ` · ${g.notes.length} note${g.notes.length === 1 ? '' : 's'}` : '');
  const label = (g) => groupTitle(g);
  const noteName = (m) => { try { return S.spelledName(S.writtenSpell(m)); } catch (e) { return String(m); } };

  function currentHow() { return ($('splAddHow') && $('splAddHow').value) || ($('splAddHowHere') && $('splAddHowHere').value) || 'just'; }
  function currentGroup(how) {
    if (!st.key) return null;
    how = how || currentHow();
    const start = $('keySel').value;
    const dir = how === 'just' ? 'fourths' : how;
    const n = how === 'just' ? 1 : 12;
    const form = st.key.mode === 'minor' ? st.minorForm : st.key.mode === 'dim' ? st.dimForm : null;
    return cleanGroup({ key: start, start, form, pattern: st.pattern, tempo: st.tempo, upDown: st.upDown, reps: 1, dir, keys: makeKeys(start, dir, n) });
  }
  function thruDirId() {
    const chrom = window.__keyWheel && window.__keyWheel.order() === 'chrom';
    if (st.thruRandom) return 'random';
    if (chrom) return st.thruDir === 'flats' ? 'chrom-down' : 'chrom-up';
    return st.thruDir === 'flats' ? 'fourths' : 'fifths';
  }
  const ORDER_STORE = 'saxStudio.keyWheelOrder';
  const LIST_VER = 4;   // v20: one-time reset of list order saved by the pre-v20 rotation bug
  function savedWheelOrder() {
    try {
      const o = localStorage.getItem(ORDER_STORE);
      if (o === 'chrom' || o === 'fourths' || o === 'fifths') return o;
    } catch (e) { /* storage blocked */ }
    return null;
  }
  function wheelDir() {
    const o = (window.__keyWheel && window.__keyWheel.order()) || savedWheelOrder();
    if (o === 'chrom') return st.thruDir === 'flats' ? 'chrom-down' : 'chrom-up';
    return o === 'fourths' ? 'fourths' : 'fifths';
  }
  function officialDir(g) {
    if (g && (g.dir === 'fourths' || g.dir === 'fifths' || g.dir === 'chrom-up' || g.dir === 'chrom-down')) return g.dir;
    return wheelDir();
  }
  // Put a group back on the standard C-anchored cycle for its order toggle (or degree order for Modes of a key).
  // Existing tick / tempo / reps on each key are kept (used by the one-time v20 migration).
  function applyStandardOrder(g, opts) {
    opts = opts || {};
    if (!g || g.kind === 'longtones') return false;
    if (g.modesOf) {
      const parent = g.start || 'major:0:0';
      const built = makeModesKeys(parent);
      if (!built.length) return false;
      const byMode = new Map();
      g.keys.forEach((k) => { if (k && k.key) byMode.set(String(k.key).split(':')[0], k); });
      g.keys = built.map((nk) => {
        const old = byMode.get(String(nk.key).split(':')[0]);
        return old ? { ...old, key: nk.key } : nk;
      });
      g.start = parent;
      g.customOrder = true;   // stops the wheel from rewriting degree order
      if (opts.tickAll) g.keys.forEach((k) => { k.on = true; });
      g.on = true;
      return true;
    }
    const mode = g.mode || (g.keys[0] && String(g.keys[0].key).split(':')[0]);
    const dir = officialDir(g);
    const origin = startKeyFor(mode) || (mode + ':0:0');
    g.start = origin;
    g.dir = dir;
    g.customOrder = false;
    if (typeof reorderKeys === 'function') g.keys = reorderKeys(g.keys, dir, origin);
    if (opts.tickAll) g.keys.forEach((k) => { k.on = true; });
    g.on = true;
    return true;
  }
  function migratePlaylistOrder(ver) {
    if (ver >= LIST_VER) return false;
    let changed = false;
    items.forEach((g) => {
      if (!g || g.kind === 'longtones') return;
      if (applyStandardOrder(g, { tickAll: false })) changed = true;
    });
    return changed;
  }
  function resetGroup(g) {
    if (!g || g.kind === 'longtones') return false;
    applyStandardOrder(g, { tickAll: true });
    g.open = true;
    save();
    // Live edit: do not stop playback; the new order and ticks are picked up at the next key boundary.
    queueChanged();
    note('Reset to the standard order, every key ticked');
    return true;
  }
  function findScaleGroup(mode, form) {
    const hits = items.map((g, i) => ({ g, i })).filter(({ g }) => g.kind !== 'longtones' && !g.modesOf && !g.modeEvery && g.mode === mode);
    if (!hits.length) return null;
    const byForm = (form == null) ? hits : hits.filter(({ g }) => g.form === form);
    const pool = byForm.length ? byForm : hits;
    return pool.find(({ g }) => g.id === activeId) || pool[0];
  }
  function makeModesKeys(start) {
    const parentVal = start && String(start).indexOf('major:') === 0 ? start : (pickKey('major', start ? pcOf(start) : 0) || 'major:0:0');
    const parent = parseKey(parentVal);
    if (!S.scaleDegrees || !S.MAJOR_MODE_CYCLE) return [];
    const degs = S.scaleDegrees({ letter: parent.letter, acc: parent.acc, mode: 'major' });
    return S.MAJOR_MODE_CYCLE.map((nm, i) => {
      const d = degs[i];
      if (!d) return null;
      return { id: uid(), on: true, key: `${nm.id}:${d.letter}:${d.acc}`, tempo: null, reps: 1 };
    }).filter(Boolean);
  }
  function fillModeEvery(modeId, opts) {
    opts = opts || {};
    const ids = (S.MAJOR_MODE_CYCLE || []).map((m) => m.id);
    const mid = (modeId && ids.includes(modeId)) ? modeId : (ids.includes(st.modeEveryId) ? st.modeEveryId : 'dorian');
    st.modeEvery = true;
    st.modesOfKey = false;
    st.modeEveryId = mid;
    st.startDeg = 1;
    st.startDegUser = false;
    try {
      localStorage.setItem('saxStudio.modeEveryId', mid);
      localStorage.setItem('saxStudio.startDeg', '1');
      localStorage.setItem('saxStudio.startDegUser', '0');
    } catch (e) { /* storage blocked */ }
    const pat = patOk(st.pattern) ? st.pattern : 'straight';
    let g = items.find((x) => x.modeEvery && x.kind !== 'longtones');
    const keepCustom = !!(g && g.customOrder && !opts.reorder);
    const keepRandom = !!(g && g.dir === 'random' && !opts.reorder);
    const dir = keepRandom ? 'random' : (opts.dir && DIRS.includes(opts.dir) && opts.dir !== 'random' ? opts.dir : wheelDir());
    if (opts.metaOnly && g && g.mode === mid) {
      g.pattern = pat;
      if (st.tempo) g.tempo = st.tempo;
      g.upDown = st.upDown !== false;
      save(); render();
      if (S.fillStartOn) S.fillStartOn();
      return g;
    }
    if (g && !opts.reorder) {
      g.pattern = pat;
      if (st.tempo) g.tempo = st.tempo;
      g.upDown = st.upDown !== false;
      if (g.mode !== mid) {
        // Mode changed (Dorian → Mixolydian): rewrite each row’s scale type, keep the same order and ticks.
        g.mode = mid;
        g.keys = g.keys.map((k) => ({ ...k, key: pickKey(mid, pcOf(k.key)) || k.key }));
      }
      save(); render();
      if (S.fillStartOn) S.fillStartOn();
      return g;
    }
    const start = cycleOrigin(g, mid) || startKeyFor(mid) || (mid + ':0:0');
    const cycleDir = dir === 'random' ? 'fifths' : dir;
    const fresh = makeKeys(start, cycleDir, 12);
    const byPc = new Map();
    if (g) g.keys.forEach((k) => { if (k && k.key && !byPc.has(pcOf(k.key))) byPc.set(pcOf(k.key), k); });
    const seen = new Set();
    const seq = [];
    if ((keepRandom || keepCustom) && g) {
      g.keys.forEach((k) => { if (k && k.key) { const p = pcOf(k.key); if (!seen.has(p)) { seq.push(pickKey(mid, p) || k.key); seen.add(p); } } });
    }
    fresh.forEach((k) => { const p = pcOf(k.key); if (!seen.has(p)) { seq.push(k.key); seen.add(p); } });
    const built = seq.map((v) => {
      const old = byPc.get(pcOf(v));
      if (old) return { ...old, key: v };
      return { id: uid(), on: true, key: v, tempo: null, reps: (g && g.reps) || 1 };
    });
    if (g) {
      if (!keepRandom && !keepCustom) g.start = start;
      g.dir = dir;
      g.mode = mid;
      g.modeEvery = true;
      g.modesOf = false;
      g.pattern = pat;
      if (st.tempo) g.tempo = st.tempo;
      g.upDown = st.upDown !== false;
      g.keys = built;
      if (dir !== 'random' && !keepCustom) g.customOrder = false;
      g.on = true; g.open = true;
      activeId = g.id;
    } else {
      g = cleanGroup({ start, pattern: pat, tempo: st.tempo || 100, upDown: st.upDown !== false, reps: 1, dir, keys: built, customOrder: false, modeEvery: true });
      if (!g) return null;
      g.modeEvery = true;
      g.mode = mid;
      items.push(g);
      activeId = g.id;
      g.open = true;
    }
    save();
    render();
    if ($('keySel') && $('keySel').value !== start) {
      $('keySel').value = start;
      if (S.applyKeyValue) S.applyKeyValue(start);
    } else if (S.refreshAll) S.refreshAll();
    if (S.fillStartOn) S.fillStartOn();
    if (window.__keyWheel && window.__keyWheel.render) window.__keyWheel.render();
    return g;
  }
  function fillModesOfKey(parentVal) {
    const raw = parentVal || ($('keySel') && $('keySel').value) || 'major:0:0';
    const parent = String(raw).indexOf('major:') === 0 ? raw : (pickKey('major', pcOf(raw)) || 'major:0:0');
    const built = makeModesKeys(parent);
    if (!built.length) return null;
    let g = items.find((x) => x.modesOf && x.kind !== 'longtones');
    const byMode = new Map();
    if (g) g.keys.forEach((k) => { if (k && k.key) byMode.set(String(k.key).split(':')[0], k); });
    const keys = built.map((nk) => {
      const old = byMode.get(String(nk.key).split(':')[0]);
      return old ? { ...old, key: nk.key } : nk;
    });
    if (g) {
      g.start = parent; g.mode = 'major'; g.keys = keys; g.modesOf = true; g.customOrder = true; g.on = true; g.open = true; g.pattern = patOk(st.pattern) ? st.pattern : g.pattern;
      if (st.tempo) g.tempo = st.tempo;
      activeId = g.id;
    } else {
      g = cleanGroup({ start: parent, mode: 'major', pattern: patOk(st.pattern) ? st.pattern : 'straight', tempo: st.tempo || 100, upDown: st.upDown !== false, reps: 1, dir: wheelDir(), keys, customOrder: true, modesOf: true });
      if (!g) return null;
      g.modesOf = true;
      items.push(g);
      activeId = g.id;
      g.open = true;
    }
    st.modesOfKey = true;
    st.modeEvery = false;
    save(); render();
    const show = tickedKeys(g)[0] || g.keys[0];
    if (show) applyKeyItem(g, show);
    return g;
  }
  // Fill or update the Scale chosen list for the scale now on the Practise tab:
  // every key of that type, in the wheel’s Order, all ticked (existing on/off is kept by pitch).
  function syncChosenList(opts) {
    opts = opts || {};
    if (st.mode && st.mode !== 'scales' && !opts.force) { render(); return null; }
    if (st.modesOfKey) return fillModesOfKey(($('keySel') && $('keySel').value) || '');
    if (st.modeEvery) return fillModeEvery(st.modeEveryId, opts);
    if (!st.key) { render(); return null; }
    const mode = st.key.mode;
    const form = mode === 'minor' ? st.minorForm : mode === 'dim' ? st.dimForm : null;
    const pat = patOk(st.pattern) ? st.pattern : 'straight';
    const hit = findScaleGroup(mode, form);
    let g = hit && hit.g;
    const start = cycleOrigin(g, mode) || startKeyFor(mode);
    if (!start) { render(); return null; }
    const keepCustom = !!(g && g.customOrder && !opts.reorder);
    const keepRandom = !!(g && g.dir === 'random' && !opts.reorder);
    const dir = keepRandom ? 'random' : (opts.dir && DIRS.includes(opts.dir) && opts.dir !== 'random' ? opts.dir : wheelDir());
    if ((opts.metaOnly || (g && !opts.reorder)) && g) {
      g.pattern = pat;
      g.form = form;
      if (st.tempo) g.tempo = st.tempo;
      g.upDown = st.upDown !== false;
      g.on = true;
      g.open = true;
      activeId = g.id;
      save(); render();
      return g;
    }
    const n = nKeysFor(mode);
    const cycleDir = dir === 'random' ? 'fifths' : dir;
    const fresh = makeKeys(start, cycleDir, n);
    const byPc = new Map();
    const prev = (items[activeIndex()] && items[activeIndex()].kind !== 'longtones') ? items[activeIndex()] : null;
    const inherit = g || prev;
    if (inherit) inherit.keys.forEach((k) => { if (k && k.key && !byPc.has(pcOf(k.key))) byPc.set(pcOf(k.key), k); });
    const seen = new Set();
    const seq = [];
    if ((keepRandom || keepCustom) && g) {
      g.keys.forEach((k) => { if (k && k.key) { const pc = pcOf(k.key); if (!seen.has(pc)) { seq.push(k.key); seen.add(pc); } } });
    }
    fresh.forEach((k) => { const pc = pcOf(k.key); if (!seen.has(pc)) { seq.push(k.key); seen.add(pc); } });
    const built = seq.map((v) => {
      const old = byPc.get(pcOf(v));
      if (old) return { ...old, key: v };
      return { id: uid(), on: true, key: v, tempo: null, reps: (g && g.reps) || 1 };
    });
    if (g) {
      if (!keepRandom && !keepCustom) g.start = start;
      g.dir = dir;
      g.form = form;
      g.pattern = pat;
      if (st.tempo) g.tempo = st.tempo;
      g.upDown = st.upDown !== false;
      g.keys = built;
      if (dir !== 'random' && !keepCustom) g.customOrder = false;
      g.on = true;
      g.open = true;
      activeId = g.id;
    } else {
      g = cleanGroup({ start, form, pattern: pat, tempo: st.tempo || 100, upDown: st.upDown !== false, reps: 1, dir, keys: built, customOrder: false });
      if (!g) return null;
      items.push(g);
      activeId = g.id;
      g.open = true;
    }
    save();
    render();
    return g;
  }
  function applyThruRange(opts) {
    const jump = !!(opts && opts.jump);
    if (!st.key || st.mode !== 'scales') return null;
    const dir = DIRS.includes(thruDirId()) && thruDirId() !== 'random' ? thruDirId() : null;
    const g = syncChosenList({ reorder: true, dir: dir || undefined });
    if (g && jump) showChosen();
    return g;
  }
  function showChosen() {
    if (window.__sidePanel && window.__sidePanel.open) window.__sidePanel.open();
    tab(true);
    const g = items[activeIndex()];
    if (g) g.open = true;
    render();
    requestAnimationFrame(() => {
      const el = list && list.querySelector('.spl-g');
      if (!el) return;
      el.classList.add('spl-jump');
      const panel = $('splPanel') || $('selectCol');
      if (panel) {
        const er = el.getBoundingClientRect(), pr = panel.getBoundingClientRect();
        if (er.top < pr.top || er.bottom > pr.bottom) el.scrollIntoView({ block: 'nearest' });
      }
      clearTimeout(showChosen._t);
      showChosen._t = setTimeout(() => { el.classList.remove('spl-jump'); }, 1800);
    });
  }
  function add(it, quiet) {
    const g = it && it.kind === 'longtones' ? cleanLong(it) : (it && (it.kind === 'group' || it.keys || it.key) ? cleanGroup(it) : null);
    if (!g) { note('Choose a scale first (Single note can’t go in the list)'); return; }
    items.push(g); activeId = g.id; g.open = true; save(); render();
    if (!quiet) note(g.kind === 'longtones' ? `Added “${longTitle(g)}”` : `Added “${groupTitle(g)}” · ${g.keys.length} key${g.keys.length === 1 ? '' : 's'}`);
    return g;
  }
  function addCurrent(how) { add(currentGroup(how)); tab(true); }

  const PRESETS = [
    { name: 'Major scales round the cycle of 4ths (all 12 keys)', make: () => cleanGroup({ start: 'major:0:0', pattern: 'straight', tempo: 100, dir: 'fourths', keys: makeKeys('major:0:0', 'fourths', 12) }) },
    { name: 'Major scales round the cycle of 5ths (all 12 keys)', make: () => cleanGroup({ start: 'major:0:0', pattern: 'straight', tempo: 100, dir: 'fifths', keys: makeKeys('major:0:0', 'fifths', 12) }) },
    { name: 'Major in 4ths round the 4ths', make: () => cleanGroup({ start: 'major:0:0', pattern: 'fourths', tempo: 90, dir: 'fourths', keys: makeKeys('major:0:0', 'fourths', 12) }) },
    { name: 'Whole-half diminished in its 3 keys (C, F, B♭)', make: () => cleanGroup({ start: 'dim:0:0', form: 'wh', pattern: 'straight', tempo: 90, dir: 'fourths', keys: makeKeys('dim:0:0', 'fourths', 3) }) },
    { name: 'Dorian in thirds round the cycle of 4ths', make: () => cleanGroup({ start: 'dorian:1:0', pattern: 'thirds', tempo: 90, dir: 'fourths', keys: makeKeys('dorian:1:0', 'fourths', 12) }) },
    { name: 'Blues warm-up: blues scale in C, F and G', make: () => cleanGroup({ start: 'blues:0:0', pattern: 'straight', tempo: 110, reps: 2, dir: 'fourths', customOrder: true, keys: ['blues:0:0', 'blues:3:0', 'blues:4:0'].map((key) => ({ id: uid(), on: true, key, tempo: null })) }) },
  ];

  function fillHow(sel) {
    if (!sel || sel.options.length) return;
    HOW.forEach((h) => { const o = document.createElement('option'); o.value = h.v; o.textContent = h.label; sel.appendChild(o); });
  }
  fillHow($('splAddHow')); fillHow($('splAddHowHere'));
  const syncHow = (from, to) => { if (from && to && to.value !== from.value) to.value = from.value; };
  if ($('splAddHow') && $('splAddHowHere')) {
    $('splAddHow').addEventListener('change', () => syncHow($('splAddHow'), $('splAddHowHere')));
    $('splAddHowHere').addEventListener('change', () => syncHow($('splAddHowHere'), $('splAddHow')));
  }
  PRESETS.forEach((p, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = p.name; $('splPreset').appendChild(o); });
  $('splPreset').addEventListener('change', (e) => { const p = PRESETS[+e.target.value]; e.target.value = ''; if (!p) return; add(p.make(), true); note(`Added “${p.name}”`); e.target.blur(); tab(true); });

  // ---------- list ----------
  const list = $('splList');
  function tickedKeys(g) { return (g.keys || []).filter((k) => k.on); }
  function tickedNotes(g) { return (g.notes || []).filter((n) => n.on); }
  function queue() {
    const out = [];
    const gi = activeIndex(), g = items[gi];
    if (!g) return out;   // (v27: the ticked rows decide; the group tick is only a summary of them)
    if (g.kind === 'longtones') tickedNotes(g).forEach((n, i, a) => out.push({ type: 'lt', gi, ki: g.notes.indexOf(n), g, n, first: i === 0, last: i === a.length - 1 }));
    else tickedKeys(g).forEach((k, i, a) => out.push({ type: 'key', gi, ki: g.keys.indexOf(k), g, k, first: i === 0, last: i === a.length - 1 }));
    return out;
  }
  function keyCount() {
    const g = items[activeIndex()];
    if (!g) return 0;
    return g.kind === 'longtones' ? tickedNotes(g).length : tickedKeys(g).length;
  }
  // Find a playlist row by unique id or stored row index. Do not match on key/value
  // alone when more than one row could share a parent key (Modes of a key).
  function findKeyIndex(g, id, value, ki) {
    if (!g || !g.keys) return -1;
    if (id) {
      const i = g.keys.findIndex((k) => k.id === id);
      if (i >= 0) return i;
    }
    if (ki != null && ki >= 0 && g.keys[ki]) return ki;
    if (value) {
      const hits = [];
      g.keys.forEach((k, i) => { if (k.key === value) hits.push(i); });
      if (hits.length === 1) return hits[0];
    }
    return -1;
  }
  function currentRow() {
    const gi = activeIndex(), g = items[gi];
    if (!g || g.kind === 'longtones' || !(P.on || P.listRun)) return null;
    if (P.curId || P.curValue || P.curKi != null) {
      const ki = findKeyIndex(g, P.curId, P.curValue, P.curKi);
      if (ki >= 0) return { type: 'key', gi, ki, g, k: g.keys[ki] };
    }
    return queue()[P.qi] || null;
  }
  function playingAt() { return currentRow(); }
  // Next ticked key after the one just played (or now playing), walking the full list in its stored order.
  // Continuous / Whole wrap around; Repeat Off stops at the end. All-unticked returns null.
  function nextTickedAfter(value, id, ki) {
    const gi = activeIndex(), g = items[gi];
    if (!g || g.kind === 'longtones' || !g.keys || !g.keys.length) return null;
    const wrap = st.loopMode !== 'off' || loopList;   // v37: "Loop this scale" also starts the list again
    let i = findKeyIndex(g, id, value, ki);
    if (i < 0) i = -1;
    const n = g.keys.length;
    for (let step = 1; step <= n; step++) {
      const j = i + step;
      if (j >= n && !wrap) return null;
      const k = g.keys[j % n];
      if (k && k.on) return { type: 'key', gi, ki: j % n, g, k };
    }
    return null;
  }
  function nextUp() {
    if (!(P.on || P.listRun)) return null;
    const cur = currentRow();
    return nextTickedAfter(cur ? cur.k.key : P.curValue, cur ? cur.k.id : P.curId, cur ? cur.ki : P.curKi);
  }
  let segsCache = null;
  function invalidatePlaySegs() { segsCache = null; }
  function computeSeq(g, k) {
    if (!S.scaleSequence) return [];
    const saved = {
      key: st.key, startDeg: st.startDeg, startDegUser: st.startDegUser,
      pattern: st.pattern, upDown: st.upDown, modesOfKey: st.modesOfKey, modeEvery: st.modeEvery,
    };
    try {
      if (g.modesOf) {
        st.key = parseKey(g.start || 'major:0:0');
        st.startDeg = Math.max(1, g.keys.indexOf(k) + 1);
        st.modesOfKey = true;
        st.modeEvery = false;
      } else {
        st.key = parseKey(k.key);
        st.modesOfKey = false;
        if (!g.modeEvery) { /* keep the Mode dropdown’s startDeg for every major key */ }
        else { st.startDeg = 1; st.modeEvery = true; }
      }
      if (g.pattern && patOk(g.pattern)) st.pattern = g.pattern;
      if (g.upDown != null) st.upDown = g.upDown;
      return S.scaleSequence().all;
    } finally {
      st.key = saved.key;
      st.startDeg = saved.startDeg;
      st.startDegUser = saved.startDegUser;
      st.pattern = saved.pattern;
      st.upDown = saved.upDown;
      st.modesOfKey = saved.modesOfKey;
      st.modeEvery = saved.modeEvery;
    }
  }
  function buildPlaySegs() {
    const gi = activeIndex(), g = items[gi];
    if (!g || g.kind === 'longtones') return [];
    const out = [];
    g.keys.forEach((k, ki) => {
      if (!k.on) return;
      const value = g.modesOf ? (g.start || 'major:0:0') : k.key;
      const key = parseKey(value);
      const reps = keyReps({ type: 'key', k, g });
      const seq = computeSeq(g, k);
      const label = keyRowName(g, k);
      out.push({
        key, value, seq, label, id: k.id, ki, reps,
        rowKey: k.key,
        apply: () => applyKeyItem(g, k),
      });
    });
    return out;
  }
  function playSegs() {
    if (!P.listRun) return null;
    if (!segsCache) segsCache = buildPlaySegs();
    return segsCache;
  }
  function onPlayKey(sg) {
    if (!sg) return;
    P.curId = sg.id || null;
    P.curKi = sg.ki != null ? sg.ki : null;
    const q = queue();
    const i = q.findIndex((x) => x.k && (
      (sg.id && x.k.id === sg.id) ||
      (sg.ki != null && x.ki === sg.ki) ||
      (sg.rowKey && x.k.key === sg.rowKey)
    ));
    if (i >= 0) {
      P.qi = i;
      P.curValue = q[i].k.key;
      P.curKi = q[i].ki;
      P.curId = q[i].k.id;
    } else {
      P.curValue = sg.rowKey || null;
    }
    status();
    render();
  }
  function isListRun() { return !!P.listRun; }
  function queueChanged() {
    invalidatePlaySegs();
    if (S.setPlayLabel) S.setPlayLabel();
    render();
  }

  const SEC_COLS = ['#6FC9D2', '#E8B04B', '#E58A73', '#8FBF7A', '#B39DDB', '#F2C14E', '#7FB3D5', '#D98CB3'];
  function colOf(i) { return SEC_COLS[i % SEC_COLS.length]; }

  function typeLabel(g) {
    if (!g) return '';
    if (g.kind === 'longtones') return longTitle(g);
    if (g.modesOf) return groupTitle(g);
    const dir = DIR[g.dir] ? ' · ' + DIR[g.dir].label : '';
    return groupTitle(g) + dir;
  }
  function typeShort(mode) {
    const M = (S.MODE_INFO || {})[mode];
    return (M && M.label) ? M.label.replace(/\s*\(.*\)/, '') : mode;
  }
  const MODE_EXPLAIN = 'A mode is the major scale started on a different note. Same notes, new home note — so each one sounds different and has its own name. C major started on D = D Dorian.';
  const MODE_EVERY_EXPLAIN = ' Here each mode starts on the same root, so you hear what changes (shown in amber).';
  const STEP_STORE = 'saxStudio.scaleStep';
  const STEP_SUB_STORE = 'saxStudio.scaleStepSub';
  const SCALE_STEPS = [
    { id: 1, value: 'step:major', label: '1 · Major keys' },
    { id: 2, value: 'step:minor', label: '2 · Minor keys' },
    { id: 3, value: 'step:intervals', label: '3 · Intervals in the key' },
    { id: 4, value: 'step:shapes', label: '4 · Shapes in the key' },
    { id: 5, value: 'step:modes', label: '5 · Modes' },
    { id: 6, value: 'step:colours', label: '6 · More colours' },
  ];
  const STEP_SUBS = {
    2: [
      { value: 'natural', label: 'Natural minor', title: '♭3 ♭6 ♭7 against the same root’s major, marked in amber.' },
      { value: 'harmonic', label: 'Harmonic minor', title: '♭3 ♭6 against the same root’s major, marked in amber.' },
      { value: 'melodic', label: 'Melodic minor (jazz)', title: '♭3 only; same notes up and down. The classical version comes down as natural minor.' },
      { value: 'dorian', label: 'Dorian minor', title: '♭3 ♭7 — the everyday jazz minor sound over a minor 7th chord. See Step 5 Modes.' },
    ],
    3: [
      { value: 'thirds', label: '3rds' },
      { value: 'fourths', label: '4ths' },
      { value: 'fifths', label: '5ths' },
      { value: 'sixths', label: '6ths' },
    ],
    4: [
      { value: 'triads', label: 'Triads' },
      { value: 'sevenths', label: '7th arpeggios' },
      { value: 'fives', label: '5-note groups' },
    ],
    5: [
      { value: 'modesof', label: 'Modes of a key' },
      { value: 'modevery', label: 'Mode on every root' },
    ],
    6: [
      { value: 'majpent', label: 'Major pentatonic' },
      { value: 'minpent', label: 'Minor pentatonic' },
      { value: 'blues', label: 'Blues' },
      { value: 'whole', label: 'Whole tone' },
      { value: 'dim-hw', label: 'Diminished (half-whole)' },
      { value: 'dim-wh', label: 'Diminished (whole-half)' },
    ],
  };
  const DEFAULT_SUB = { 2: 'natural', 3: 'thirds', 4: 'triads', 5: 'modesof', 6: 'majpent' };
  const STEP_DEFAULT_PATTERN = { 1: 'straight', 2: 'straight', 3: 'thirds', 4: 'triads', 5: 'straight', 6: 'straight' };
  const RELATED_PAT = {
    thirds: ['thirds', 'altThirds'],
    fourths: ['fourths', 'altFourths'],
    fifths: ['fifths'],
    sixths: ['sixths', 'altSixths'],
    triads: ['triads', 'triadsAlt'],
    sevenths: ['sevenths', 'seventhsAlt'],
    fives: ['fives'],
  };
  const STEP_WHY = {
    1: 'The twelve major keys — your home base. Play the straight scale, then go round the cycle.',
    3: 'Playing in 3rds and 4ths trains your fingers and ears to jump, not just step — the start of melodic playing. Shown on the major keys.',
    4: 'These are the shapes tunes are made from — triads, 7th arpeggios, and 5-note groups — practised up the major scale. Shown on the major keys.',
    6: 'Pentatonic, blues, whole tone and diminished scales add colour on top of the major and minor you have already practised.',
  };
  const MINOR_WHY = {
    natural: 'Each minor is the same root’s major with a few notes lowered — marked in amber (♭3 ♭6 ♭7). Natural minor is also the relative minor of a major key (C major and A minor share a key signature).',
    harmonic: 'Each minor is the same root’s major with a few notes lowered — marked in amber (♭3 ♭6). Harmonic minor raises the 7th of natural minor.',
    melodic: 'Each minor is the same root’s major with a lowered 3rd — marked in amber (♭3). Jazz melodic minor uses the same notes up and down. The classical version comes down as natural minor.',
    dorian: 'Each minor is the same root’s major with a few notes lowered — marked in amber (♭3 ♭7). Dorian minor is the everyday jazz minor sound over a minor 7th chord — see Step 5 Modes.',
  };
  let applyingStep = false;

  function persistStep() {
    try {
      localStorage.setItem(STEP_STORE, String(st.scaleStep || 1));
      if (st.scaleStepSub != null) localStorage.setItem(STEP_SUB_STORE, String(st.scaleStepSub));
    } catch (e) { /* storage blocked */ }
  }
  function currentTypeMode() {
    const gi = activeIndex(), g = gi >= 0 ? items[gi] : null;
    if (st.modeEvery || (g && g.modeEvery)) return 'modevery';
    if (st.modesOfKey || (g && g.modesOf)) return 'modesof';
    if (g && g.kind !== 'longtones' && !g.modesOf && !g.modeEvery && g.mode) return g.mode;
    if (st.key && st.key.mode) return st.key.mode;
    return 'major';
  }
  function inferScaleStep() {
    const mode = currentTypeMode();
    const pat = st.pattern || 'straight';
    const form = st.minorForm || 'natural';
    const dim = st.dimForm || 'hw';
    if (mode === 'modesof' || mode === 'modevery') return { step: 5, sub: mode };
    if (mode === 'minor') {
      const sub = (form === 'harmonic' || form === 'melodic' || form === 'dorian') ? form : 'natural';
      return { step: 2, sub: sub };
    }
    if (mode === 'majpent' || mode === 'minpent' || mode === 'blues' || mode === 'majblues' || mode === 'whole' || mode === 'dim' || mode === 'chrom') {
      let sub = mode;
      if (mode === 'dim') sub = dim === 'wh' ? 'dim-wh' : 'dim-hw';
      return { step: 6, sub: sub };
    }
    if (mode && mode !== 'major' && S.MODE_INFO && S.MODE_INFO[mode]) {
      return { step: 5, sub: 'modevery' };
    }
    const imap = { thirds: 'thirds', altThirds: 'thirds', fourths: 'fourths', altFourths: 'fourths', fifths: 'fifths', sixths: 'sixths', altSixths: 'sixths' };
    const smap = { triads: 'triads', triadsAlt: 'triads', sevenths: 'sevenths', seventhsAlt: 'sevenths', fives: 'fives' };
    if (imap[pat]) return { step: 3, sub: imap[pat] };
    if (smap[pat]) return { step: 4, sub: smap[pat] };
    return { step: 1, sub: null };
  }
  function migrateScaleStep() {
    let step = 0, sub = null, had = false;
    try {
      const s = localStorage.getItem(STEP_STORE);
      const u = localStorage.getItem(STEP_SUB_STORE);
      if (s && +s >= 1 && +s <= 6) { step = +s; sub = u; had = true; }
    } catch (e) { /* */ }
    if (!had) {
      const inf = inferScaleStep();
      step = inf.step;
      sub = inf.sub;
    }
    st.scaleStep = step || 1;
    st.scaleStepSub = sub || DEFAULT_SUB[st.scaleStep] || null;
    persistStep();
  }
  function typeFamilyStep(mode) {
    if (mode === 'modesof' || mode === 'modevery') return { step: 5, sub: mode };
    if (mode === 'minor') {
      const form = st.minorForm || 'natural';
      const sub = (form === 'harmonic' || form === 'melodic' || form === 'dorian') ? form : 'natural';
      return { step: 2, sub: sub };
    }
    if (mode === 'majpent' || mode === 'minpent' || mode === 'blues' || mode === 'majblues' || mode === 'whole' || mode === 'dim' || mode === 'chrom') {
      let sub = mode;
      if (mode === 'dim') sub = (st.dimForm === 'wh') ? 'dim-wh' : 'dim-hw';
      return { step: 6, sub: sub };
    }
    if (mode && mode !== 'major' && S.MODE_INFO && S.MODE_INFO[mode]) return { step: 5, sub: 'modevery' };
    return null;
  }
  function softSyncStep() {
    if (applyingStep) return;
    const mapped = typeFamilyStep(currentTypeMode());
    if (!mapped) return;
    if (mapped.step !== st.scaleStep) {
      st.scaleStep = mapped.step;
      st.scaleStepSub = mapped.sub;
      persistStep();
    } else if (mapped.sub && mapped.sub !== st.scaleStepSub) {
      st.scaleStepSub = mapped.sub;
      persistStep();
    }
  }
  function stepWhy(step, sub) {
    if (step === 2) return MINOR_WHY[sub] || MINOR_WHY.natural;
    if (step === 5) {
      const modeEvery = sub === 'modevery' || !!(st.modeEvery);
      return MODE_EXPLAIN + (modeEvery ? MODE_EVERY_EXPLAIN : '');
    }
    return STEP_WHY[step] || '';
  }
  function syncModeHint() {
    const el = $('splModeHint'); if (!el) return;
    const step = st.scaleStep || 1;
    const sub = st.scaleStepSub || DEFAULT_SUB[step] || null;
    const text = stepWhy(step, sub);
    el.textContent = text || '';
    el.hidden = !text;
  }
  function fillStepSub() {
    const sub = $('splStepSub'); if (!sub) return;
    const step = st.scaleStep || 1;
    const opts = (STEP_SUBS[step] || []).slice();
    if (step === 6) {
      const mode = currentTypeMode();
      if (mode === 'chrom' && !opts.some((o) => o.value === 'chrom')) opts.push({ value: 'chrom', label: 'Chromatic' });
      if (mode === 'majblues' && !opts.some((o) => o.value === 'majblues')) opts.push({ value: 'majblues', label: 'Major blues' });
    }
    if (!opts.length) { sub.hidden = true; sub.innerHTML = ''; return; }
    sub.innerHTML = '';
    opts.forEach((s) => {
      const o = document.createElement('option');
      o.value = s.value;
      o.textContent = s.label;
      if (s.title) o.title = s.title;
      sub.appendChild(o);
    });
    const want = st.scaleStepSub || DEFAULT_SUB[step];
    if (want && Array.from(sub.options).some((o) => o.value === want)) sub.value = want;
    sub.hidden = false;
  }
  function syncFormSeg(form) {
    const fs = $('formSeg');
    if (!fs) return;
    fs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.getAttribute('data-v') === form));
  }
  function syncDimSeg(form) {
    const ds = $('dimSeg');
    if (!ds) return;
    ds.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.getAttribute('data-v') === form));
  }
  function applyScaleStep(step, sub, opts) {
    if (applyingStep) return;
    applyingStep = true;
    opts = opts || {};
    try {
      step = +step;
      if (!(step >= 1 && step <= 6)) step = 1;
      const prevStep = st.scaleStep;
      const prevSub = st.scaleStepSub;
      st.scaleStep = step;
      sub = sub || DEFAULT_SUB[step] || null;
      st.scaleStepSub = sub;
      persistStep();

      const defaultPat = (step === 3 || step === 4) ? (sub || STEP_DEFAULT_PATTERN[step]) : STEP_DEFAULT_PATTERN[step];
      if (!opts.skipPattern && defaultPat && S.setPattern) {
        const keep = RELATED_PAT[sub] && RELATED_PAT[sub].indexOf(st.pattern) >= 0;
        if (!keep) S.setPattern(defaultPat, { silent: true });
      }

      if (step === 1) {
        ensureType('major');
      } else if (step === 2) {
        const form = (sub === 'harmonic' || sub === 'melodic' || sub === 'dorian') ? sub : 'natural';
        st.minorForm = form;
        st.scaleStepSub = form;
        syncFormSeg(form);
        ensureType('minor');
      } else if (step === 3 || step === 4) {
        ensureType('major');
      } else if (step === 5) {
        if (sub === 'modevery') ensureType('modevery');
        else ensureType('modesof');
      } else if (step === 6) {
        if (sub === 'dim-hw' || sub === 'dim-wh') {
          st.dimForm = sub === 'dim-wh' ? 'wh' : 'hw';
          syncDimSeg(st.dimForm);
          ensureType('dim');
        } else {
          ensureType(sub || 'majpent');
        }
      }
      if (typeof S.fillStartOn === 'function') S.fillStartOn();
      if (typeof S.refreshAll === 'function') S.refreshAll();
      fillType();
    } finally {
      applyingStep = false;
    }
  }
  function fillType() {
    const sel = $('splType'); if (!sel) return;
    if (!st.scaleStep) migrateScaleStep();
    softSyncStep();
    const gi = activeIndex(), g = gi >= 0 ? items[gi] : null;
    sel.innerHTML = '';
    SCALE_STEPS.forEach((s) => {
      const o = document.createElement('option');
      o.value = s.value;
      o.textContent = s.label;
      sel.appendChild(o);
    });
    if (g && g.kind === 'longtones') {
      const o = document.createElement('option');
      o.value = 'g:' + g.id;
      o.textContent = typeLabel(g);
      sel.appendChild(o);
      sel.value = 'g:' + g.id;
    } else {
      const want = 'step:' + (SCALE_STEPS[st.scaleStep - 1] && SCALE_STEPS[st.scaleStep - 1].value.slice(5));
      sel.value = want;
    }
    fillStepSub();
    syncModeHint();
  }

  function nKeysFor(mode) {
    if (mode === 'dim') return 3;
    if (mode === 'whole') return 2;
    if (mode === 'chrom') return 1;
    return 12;
  }
  // Official cycle start for this scale type (C for major, and so on). Never the key now on the stave,
  // or ticking / playing a key would rotate the list so that key jumps to the top.
  function startKeyFor(mode) {
    const v = pickKey(mode, 0);
    if (v) return v;
    const og = $('keySel') && $('keySel').querySelector('optgroup[data-mode="' + mode + '"]');
    if (og && og.querySelector('option')) return og.querySelector('option').value;
    return mode + ':0:0';
  }
  function cycleOrigin(g, mode) {
    const m = mode || (g && g.mode);
    if (g && g.start && m && String(g.start).split(':')[0] === String(m)) {
      // Only trust a stored start if it is the official tonic (pc 0). A previous bug
      // saved the playing key as g.start, which then rotated the list on the next reorder.
      try { if (pcOf(g.start) === 0) return g.start; } catch (e) { /* */ }
    }
    return startKeyFor(m);
  }
  function ensureType(mode) {
    const ss = $('scaleSel');
    if (mode === 'modesof') {
      if (ss && ss.value !== 'modesof') { ss.value = 'modesof'; ss.dispatchEvent(new Event('change', { bubbles: true })); }
      else fillModesOfKey();
      return items.find((x) => x.modesOf) || null;
    }
    if (mode === 'modevery') {
      if (ss && ss.value !== 'modevery') { ss.value = 'modevery'; ss.dispatchEvent(new Event('change', { bubbles: true })); }
      else fillModeEvery(st.modeEveryId);
      return items.find((x) => x.modeEvery) || null;
    }
    if (!S.MODE_INFO || !S.MODE_INFO[mode]) return null;
    if (ss && ss.value !== mode) {
      ss.value = mode;
      ss.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return syncChosenList();
  }
  function render() {
    setTimeout(() => { if (S.setPlayLabel) S.setPlayLabel(); }, 0);
    const gi = activeIndex();
    if (gi >= 0 && items[gi]) activeId = items[gi].id;
    fillType();
    const nG = items.length, g = gi >= 0 ? items[gi] : null;
    if ($('splCount')) { $('splCount').textContent = ''; $('splCount').hidden = true; }
    $('splEmpty').hidden = nG > 0;
    const now = playingAt();
    list.innerHTML = !g ? '' : (g.kind === 'longtones' ? renderLong(g, gi, now) : renderGroup(g, gi, now));
  }
  function dirOptions(g) {
    return DIRS.map((d) => `<option value="${d}"${d === g.dir ? ' selected' : ''}>${DIR[d].label}</option>`).join('');
  }
  function dirToggle(g) {
    const cur = (g.dir === 'random' || g.customOrder) ? wheelDir() : g.dir;
    const fifthsOn = cur === 'fifths';
    const fourthsOn = cur === 'fourths';
    const chromOn = cur === 'chrom-up' || cur === 'chrom-down';
    const chromLab = cur === 'chrom-down' ? 'Chrom ↓' : 'Chrom ↑';
    return `<div class="spl-dirseg" role="group" title="The key order: Fifths (C G D …), Fourths (C F B♭ …), or Chromatic. This stays in step with the Order buttons under the key wheel.">
        <button type="button" data-a="gdirpick" data-dir="fifths" class="${fifthsOn ? 'on' : ''}" title="Cycle of 5ths: C G D A E B F♯/G♭ …">♯ 5ths</button>
        <button type="button" data-a="gdirpick" data-dir="fourths" class="${fourthsOn ? 'on' : ''}" title="Cycle of 4ths: C F B♭ E♭ A♭ D♭ F♯/G♭ …">♭ 4ths</button>
        <button type="button" data-a="gdirpick" data-dir="${cur === 'chrom-down' ? 'chrom-down' : 'chrom-up'}" class="${chromOn ? 'on' : ''}" title="Chromatic order: C D♭ D … or C B B♭ …">${esc(chromLab)}</button>
      </div>`;
  }
  function renderGroup(g, gi, now) {
    // Keep the group's order (and the "♭ 4ths" / "♯ 5ths" label) in step with the wheel, unless the user set a custom or random order, or this is a Modes-of-a-key list (always in degree order).
    if (g.dir !== 'random' && !g.customOrder && !g.modesOf) {
      const w = wheelDir();
      if (w && g.dir !== w) {
        g.dir = w;
        if (typeof reorderKeys === 'function') g.keys = reorderKeys(g.keys, w, cycleOrigin(g, g.mode));
        save();
      }
    }
    const nOn = tickedKeys(g).length, mixed = nOn > 0 && nOn < g.keys.length;
    const litG = now && now.gi === gi;
    const names = g.keys.filter((k) => k.on).map((k) => keyRowMain(g, k)).join(', ') || 'none ticked';
    const fold = g.open ? '▾' : '▸';
    return `<li class="spl-g${litG ? ' now' : ''}${!nOn ? ' off' : ''}${g.open ? ' open' : ''}" data-gi="${gi}" data-kind="group" draggable="true">
      <div class="spl-ghd r1">
        <span class="grip" title="Drag to change the order">⋮⋮</span>
        <button type="button" class="spl-ib spl-fold ib" data-a="fold" title="${g.open ? 'Hide the keys of this group' : 'Show the keys of this group'}">${fold}</button>
        <input type="checkbox" data-a="gon" ${nOn ? 'checked' : ''} ${mixed ? 'data-mixed="1"' : ''} title="Tick or untick every key in this group">
        <span class="spl-name" data-a="gpick" title="${esc(typeLabel(g))}: ${esc(names)}">${esc(typeLabel(g))}</span>
        <button type="button" class="spl-ib ib" data-a="gup" title="Move this group up"${gi === 0 ? ' disabled' : ''}>↑</button>
        <button type="button" class="spl-ib ib" data-a="gdown" title="Move this group down"${gi === items.length - 1 ? ' disabled' : ''}>↓</button>
        <button type="button" class="spl-ib ib" data-a="gset" title="Replace this group’s scale, pattern and tempo with the settings on the Practise tab (the keys stay as they are)">⟳</button>
        <button type="button" class="spl-ib ib del" data-a="gdel" title="Remove this group from the list">×</button>
      </div>
      <div class="spl-g2">
        <span title="Tempo for every key in this group, unless a key has its own">♩</span>
        <input type="number" min="40" max="240" step="1" data-a="gtempo" value="${g.tempo}" title="Tempo for this group (40–240 beats per minute)">
        <select data-a="greps" title="Set every key in this scale to this many repeats. This is an override: it updates each key’s own setting.">${[1,2,3,4,5,6,7,8].map((n) => `<option value="${n}"${n === g.reps ? ' selected' : ''}>×${n}</option>`).join('')}</select>
        <select id="splDir" hidden data-a="gdir" title="${esc((DIR[g.dir] || {}).title || '')}">${dirOptions(g)}</select>
        ${g.modesOf ? `<span class="spl-dirlab" title="The seven modes stay in degree order, from the 1st to the 7th of the parent key.">by degree</span>` : dirToggle(g)}
        <button type="button" id="plReset" class="pill spl-reset" data-a="plreset" title="Put the keys back into the standard order and tick every row. A custom drag order is cleared. If a list is playing, this takes effect at the next key.">Reset</button>
        ${g.modesOf ? '' : (g.dir === 'random' ? `<button type="button" class="spl-ib" data-a="reshuffle" title="Shuffle the keys of this group into a new random order">🔀</button><button type="button" class="pill spl-follow" data-a="followorder" title="Put the keys back into the Order set on the wheel">Follow Order</button>` : `<button type="button" class="pill spl-follow" data-a="userandom" title="Shuffle these keys into a random order">Random</button>`)}
        <span class="spl-ud" title="${g.upDown ? 'Up and back down' : 'Up only'}">${g.upDown ? '⇅' : '↑'}</span>
      </div>
      ${g.dir === 'random' ? `<label class="spl-shuff" title="When the list loops, shuffle this group’s keys again"><input type="checkbox" data-a="shuffleloop" ${g.shuffleOnLoop ? 'checked' : ''}> Shuffle each time the list loops</label>` : ''}
      ${g.open ? '' : `<div class="spl-sum">${esc(names)} · ${nOn} of ${g.keys.length}</div>`}
      ${g.open ? `<ol class="spl-keys">${g.keys.map((k, ki) => renderKey(g, gi, k, ki, now, nextUp())).join('')}</ol>` : ''}
    </li>`;
  }
  function renderKey(g, gi, k, ki, now, next) {
    const lit = now && now.type === 'key' && now.gi === gi && now.ki === ki;
    const nxt = !lit && next && next.type === 'key' && next.gi === gi && next.ki === ki;
    const last = ki === g.keys.length - 1;
    const c = colOf(ki);
    return `<li class="spl-k${lit ? ' now' : ''}${nxt ? ' next' : ''}${k.on ? '' : ' off'}" data-gi="${gi}" data-ki="${ki}" data-kind="key" draggable="true" style="--c:${c}">
      <div class="r1">
        <span class="grip" title="Drag to change the order">⋮⋮</span>
        <span class="spl-n sn" title="Key ${ki + 1} in this group">${ki + 1}:</span>
        <input type="checkbox" data-a="on" ${k.on ? 'checked' : ''} title="Play this key in the list (untick to skip it)">
        <span class="spl-keyline" data-a="pick" title="${esc(keyRowName(g, k))}: click to show it on the stave (or jump to it while the list plays)"><span class="spl-name">${esc(keyRowMain(g, k))}</span>${keyRowBadge(g, k) ? `<span class="spl-from"> · ${esc(keyRowBadge(g, k))}</span>` : ''}</span>
        <button type="button" class="spl-ib ib kplay" data-a="kplay" title="Play just this key">▶</button>
        <select class="reps" data-a="kreps" title="How many times to play this key before moving on">${[1,2,3,4,5,6,7,8].map((n) => `<option value="${n}"${n === (k.reps || 1) ? ' selected' : ''}>×${n}</option>`).join('')}</select>
      </div>
      <div class="r2">
        <input type="number" min="40" max="240" step="1" data-a="ktempo" value="${k.tempo == null ? '' : k.tempo}" placeholder="—" title="Leave blank to use the group’s tempo, or set a tempo just for this key">
        <button type="button" class="spl-ib ib" data-a="up" title="Move this key up"${ki === 0 ? ' disabled' : ''}>↑</button>
        <button type="button" class="spl-ib ib" data-a="down" title="Move this key down"${last ? ' disabled' : ''}>↓</button>
        <button type="button" class="spl-ib ib del" data-a="del" title="Remove this key from the group">×</button>
      </div>
    </li>`;
  }
  function renderLong(g, gi, now) {
    const nOn = tickedNotes(g).length, mixed = nOn > 0 && nOn < g.notes.length;
    const litG = now && now.gi === gi;
    const names = g.notes.filter((n) => n.on).map((n) => noteName(n.midi)).join(', ') || 'none ticked';
    return `<li class="spl-g spl-lt${litG ? ' now' : ''}${!nOn ? ' off' : ''}${g.open ? ' open' : ''}" data-gi="${gi}" data-kind="longtones" draggable="true">
      <div class="spl-ghd r1">
        <span class="grip" title="Drag to change the order">⋮⋮</span>
        <button type="button" class="spl-ib spl-fold ib" data-a="fold" title="${g.open ? 'Hide the notes' : 'Show the notes'}">${g.open ? '▾' : '▸'}</button>
        <input type="checkbox" data-a="gon" ${nOn ? 'checked' : ''} title="Tick or untick every note in this exercise">
        <span class="spl-name" data-a="lpick" title="${esc(longTitle(g))}">${esc(longTitle(g))}</span>
        <button type="button" class="spl-ib ib" data-a="gup" title="Move this group up"${gi === 0 ? ' disabled' : ''}>↑</button>
        <button type="button" class="spl-ib ib" data-a="gdown" title="Move this group down"${gi === items.length - 1 ? ' disabled' : ''}>↓</button>
        <button type="button" class="spl-ib ib del" data-a="gdel" title="Remove this long-tones exercise from the list">×</button>
      </div>
      ${g.open ? '' : `<div class="spl-sum">${esc(names)}</div>`}
      ${g.open ? `<ol class="spl-keys">${g.notes.map((n, ki) => `<li class="spl-k${now && now.gi === gi && now.ki === ki ? ' now' : ''}${n.on ? '' : ' off'}" data-gi="${gi}" data-ki="${ki}" data-kind="ltnote" draggable="true" style="--c:${colOf(ki)}">
        <div class="r1">
          <span class="grip" title="Drag to change the order">⋮⋮</span>
          <span class="spl-n sn" title="Note ${ki + 1} in this exercise">${ki + 1}:</span>
          <input type="checkbox" data-a="on" ${n.on ? 'checked' : ''} title="Play this note (untick to skip it)">
          <span class="spl-name" data-a="pick">${esc(noteName(n.midi))}</span>
        </div>
        <div class="r2">
          <button type="button" class="spl-ib ib" data-a="up" title="Move this note up"${ki === 0 ? ' disabled' : ''}>↑</button>
          <button type="button" class="spl-ib ib" data-a="down" title="Move this note down"${ki === g.notes.length - 1 ? ' disabled' : ''}>↓</button>
          <button type="button" class="spl-ib ib del" data-a="del" title="Remove this note">×</button>
        </div>
      </li>`).join('')}</ol>` : ''}
    </li>`;
  }

  const giOf = (el) => { const li = el.closest('[data-gi]'); return li ? +li.dataset.gi : -1; };
  const kiOf = (el) => { const li = el.closest('[data-ki]'); return li && li.dataset.ki !== undefined ? +li.dataset.ki : -1; };

  list.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a, gi = giOf(a), ki = kiOf(a); if (gi < 0) return;
    const g = items[gi];
    if (act === 'fold') { g.open = !g.open; save(); render(); }
    else if (act === 'gup' && gi > 0) moveGroup(gi, gi - 1);
    else if (act === 'gdown' && gi < items.length - 1) moveGroup(gi, gi + 2);
    else if (act === 'gdel') { if (!window.confirm(`Remove “${groupTitle(g)}” from Scale chosen?`)) return; if (P.on && queue()[P.qi] && queue()[P.qi].gi === gi) stopList('Stopped (scale removed)'); items.splice(gi, 1); if (!items.some((x) => x.id === activeId)) activeId = items[Math.min(gi, items.length - 1)] ? items[Math.min(gi, items.length - 1)].id : null; save(); render(); }
    else if (act === 'gset') { const c = currentGroup('just'); if (!c) { note('Choose a scale on the Practise tab first'); return; } g.mode = c.mode; g.form = c.form; g.pattern = c.pattern; g.tempo = c.tempo; g.upDown = c.upDown; save(); render(); note(`Group is now “${groupTitle(g)}”`); }
    else if (act === 'reshuffle') { g.keys = shuffle(g.keys.slice()); g.customOrder = false; save(); render(); note('Keys shuffled'); }
    else if (act === 'userandom') setDir(g, 'random', { force: true });
    else if (act === 'followorder') setDir(g, wheelDir(), { force: true });
    else if (act === 'plreset') resetGroup(g);
    else if (act === 'gdirpick') {
      const dir = a.dataset.dir;
      const want = dir === 'fourths' ? 'fourths' : dir === 'fifths' ? 'fifths' : (dir === 'chrom-down' ? 'chrom-down' : 'chrom-up');
      const btnId = dir === 'fourths' ? 'kwOrderFourths' : dir === 'fifths' ? 'kwOrderFifths' : 'kwOrderChrom';
      const b = $(btnId);
      // Clicking an order button, even the one already on, always restores the standard C-anchored cycle and clears a drag order.
      if (b && !b.classList.contains('on')) b.click();
      else setDir(g, want, { force: true });
    }
    else if (act === 'kplay' && g.kind !== 'longtones' && ki >= 0) playOneKey(g, g.keys[ki]);
    else if (act === 'pick' && g.kind !== 'longtones' && ki >= 0) chooseRow(g, ki);   // v34
    else if (act === 'gpick' && g.kind !== 'longtones') { if (!P.on) { applyKeyItem(g, tickedKeys(g)[0] || g.keys[0]); render(); } }
    else if (act === 'lpick' && window.__lt) { if (!P.on) window.__lt.openFromList(g); }
    else if (act === 'up' && ki > 0) moveChild(g, ki, ki - 1);
    else if (act === 'down' && ki >= 0 && ki < kids(g).length - 1) moveChild(g, ki, ki + 2);
    else if (act === 'del' && ki >= 0) {
      const arr = kids(g);
      if (arr.length <= 1) { if (!window.confirm(`Remove “${groupTitle(g)}” from Scale chosen?`)) return; items.splice(gi, 1); if (!items.some((x) => x.id === activeId)) activeId = items[Math.min(gi, items.length - 1)] ? items[Math.min(gi, items.length - 1)].id : null; }
      else arr.splice(ki, 1);
      if (g.kind !== 'longtones') g.customOrder = true;
      save(); render();
    }
  });
  list.addEventListener('change', (e) => {
    const a = e.target.dataset.a, gi = giOf(e.target), ki = kiOf(e.target); if (gi < 0 || !a) return;
    const g = items[gi];
    if (a === 'gon') { const on = e.target.checked; g.on = on; kids(g).forEach((k) => { k.on = on; }); }
    else if (a === 'on' && ki >= 0) kids(g)[ki].on = e.target.checked;
    else if (a === 'gtempo') {
      g.tempo = Math.max(40, Math.min(240, Math.round(+e.target.value || g.tempo)));
      e.target.value = g.tempo;
      // v31: the group's tempo box and the Practise tab tempo are one tempo
      // v34: a tempo typed for this group is the newest tempo, so it also replaces any tempo set just for a key
      if (g.kind !== 'longtones') listTempoTo(g, g.tempo);
      if (gi === activeIndex() && g.kind !== 'longtones') S.setTempo(g.tempo, { fromList: true });
    }
    else if (a === 'greps') { g.reps = Math.max(1, Math.min(8, +e.target.value || 1)); g.keys.forEach((k) => { k.reps = g.reps; }); }
    else if (a === 'kreps' && ki >= 0) g.keys[ki].reps = Math.max(1, Math.min(8, +e.target.value || 1));
    else if (a === 'gdir') setDir(g, e.target.value);
    else if (a === 'shuffleloop') g.shuffleOnLoop = e.target.checked;
    else if (a === 'ktempo' && ki >= 0) {
      const v = e.target.value; g.keys[ki].tempo = v === '' ? null : Math.max(40, Math.min(240, Math.round(+v)));
      // v31: a tempo just for this key becomes the tempo on the Practise tab when that key is the one on show
      // v34: whichever tempo box was changed last wins: a tempo typed for any key becomes the one tempo everywhere
      if (gi === activeIndex() && g.kind !== 'longtones') { const t = g.keys[ki].tempo != null ? g.keys[ki].tempo : g.tempo; listTempoTo(g, t); S.setTempo(t, { fromList: true }); }
    }
    if (a === 'on' || a === 'gon') g.on = kids(g).some((x) => x.on);   // v27: a group with any ticked row is on, so one tick alone plays
    save();
    if (a === 'on' || a === 'gon' || a === 'kreps' || a === 'greps') queueChanged();
    else render();
    if (a === 'on' && ki >= 0) {
      // v34: while the list plays, ticking a row moves playback on to it at the next barline; unticking the row that
      // is playing moves on to the next ticked row, or stops at the next barline if none are left.
      if (g.kind !== 'longtones' && listPlaying()) liveTick(g, ki, e.target.checked);
      else showTicked(g, ki, e.target.checked);
    }
    // restore mixed checkboxes after render
    requestAnimationFrame(markMixed);
  });
  // v34: one tempo. Write t into a group's tempo and into every tempo set just for one of its keys, so no row can
  // bring back an older tempo when Play starts. Only the tempo boxes are redrawn (no redraw of the list, so nothing
  // jumps while the slider moves).
  function listTempoTo(g, t) {
    if (!g || g.kind === 'longtones' || !(t >= 40 && t <= 240)) return;
    let changed = false;
    if (g.tempo !== t) { g.tempo = t; changed = true; }
    (g.keys || []).forEach((k) => { if (k && k.tempo != null && k.tempo !== t) { k.tempo = t; changed = true; } });
    if (changed) save();
    const gi = items.indexOf(g);
    if (!list) return;
    list.querySelectorAll('input[data-a="gtempo"]').forEach((el) => { if (giOf(el) === gi && +el.value !== t) el.value = t; });
    list.querySelectorAll('li.spl-k input[data-a="ktempo"]').forEach((el) => {
      const ki = kiOf(el);
      if (giOf(el) === gi && g.keys[ki] && g.keys[ki].tempo != null && +el.value !== t) el.value = t;
    });
  }
  // v31: the tempo on the Practise tab changed (slider or Tap tempo): the active group's tempo box follows, and so
  // does a tempo set just for the key on show, which would otherwise win when Play starts.
  // v34: every key's own tempo in the active group follows too (a ticked key that was not on show kept its old one).
  document.addEventListener('sax:tempo', (e) => {
    const t = e.detail && e.detail.tempo; if (!(t >= 40 && t <= 240)) return;
    listTempoTo(items[activeIndex()], t);
  });
  function kids(g) { return g.kind === 'longtones' ? g.notes : g.keys; }
  function markMixed() {
    list.querySelectorAll('input[data-a="gon"]').forEach((box) => {
      const gi = giOf(box), g = items[gi]; if (!g) return;
      const arr = kids(g), n = arr.filter((x) => x.on).length;
      box.indeterminate = n > 0 && n < arr.length;
    });
  }
  function setDir(g, dir, opts) {
    if (!DIRS.includes(dir) || g.kind === 'longtones') return false;
    if (g.customOrder && dir !== 'random' && !(opts && opts.force)) {
      if (!window.confirm('This will put the keys back into ' + DIR[dir].title.split(':')[0].toLowerCase() + ' order and lose the order you set. Continue?')) { render(); return false; }
    }
    g.dir = dir;
    if (dir !== 'random') g.start = cycleOrigin(g, g.mode);
    g.keys = dir === 'random' ? shuffle(g.keys.slice()) : reorderKeys(g.keys, dir, g.start);
    g.customOrder = false;
    save(); render();
    return true;
  }
  function moveGroup(from, to) {
    const it = items.splice(from, 1)[0]; if (to > from) to--; items.splice(Math.max(0, to), 0, it);
    save(); render();
  }
  function moveChild(g, from, to) {
    const arr = kids(g), it = arr.splice(from, 1)[0]; if (to > from) to--; arr.splice(Math.max(0, to), 0, it);
    if (g.kind !== 'longtones') g.customOrder = true;
    save(); render();
  }
  function qIndex(gi, ki) { const q = queue(); const i = q.findIndex((x) => x.gi === gi && x.ki === ki); return i < 0 ? 0 : i; }

  // drag: groups move among groups; keys move within their group (or long-tone notes within theirs)
  let drag = null;
  const rows = (sel) => [...list.querySelectorAll(sel)];
  list.addEventListener('dragstart', (e) => {
    const li = e.target.closest('li'); if (!li || e.target.closest('input, select, button')) { e.preventDefault(); return; }
    drag = { kind: li.dataset.kind, gi: +li.dataset.gi, ki: li.dataset.ki === undefined ? -1 : +li.dataset.ki };
    li.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', JSON.stringify(drag)); } catch (er) { /* */ }
  });
  list.addEventListener('dragend', () => { list.querySelectorAll('.dragging, .over-top, .over-bot').forEach((x) => x.classList.remove('dragging', 'over-top', 'over-bot')); drag = null; });
  list.addEventListener('dragover', (e) => {
    if (!drag) return; e.preventDefault();
    list.querySelectorAll('.over-top, .over-bot').forEach((x) => x.classList.remove('over-top', 'over-bot'));
    const li = e.target.closest('li'); if (!li) return;
    const r = li.getBoundingClientRect();
    li.classList.add(e.clientY < r.top + r.height / 2 ? 'over-top' : 'over-bot');
  });
  list.addEventListener('drop', (e) => {
    if (!drag) return; e.preventDefault();
    const li = e.target.closest('li');
    const edge = (el) => (el && e.clientY >= el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2 ? 1 : 0);
    if (drag.kind === 'group' || drag.kind === 'longtones') {
      const target = e.target.closest('li[data-kind="group"], li[data-kind="longtones"]') || list.lastElementChild;
      let to = items.length;
      if (target && (target.dataset.kind === 'group' || target.dataset.kind === 'longtones')) to = +target.dataset.gi + edge(target);
      const from = drag.gi; drag = null; moveGroup(from, to);
    } else {
      const t = e.target.closest('li[data-kind="key"], li[data-kind="ltnote"]');
      const gi = t ? +t.dataset.gi : drag.gi;
      if (gi !== drag.gi) { drag = null; render(); return; }   // keys stay in their group
      const g = items[gi]; const arr = kids(g);
      let to = arr.length;
      if (t && +t.dataset.gi === gi) to = +t.dataset.ki + edge(t);
      const from = drag.ki; drag = null; moveChild(g, from, to);
    }
  });

  // ---------- apply & play ----------
  function clickSeg(id, v) { const b = document.querySelector(`#${id} button[data-v="${v}"]`); if (b && !b.classList.contains('on')) b.click(); }
  // v27: while stopped, the stave and wheel always show a ticked row. Index of the row on show, or -1.
  function shownIdx(g) {
    if (!g || g.kind === 'longtones' || !g.keys) return -1;
    const v = $('keySel').value;
    if (g.modesOf) { if (v !== (g.start || 'major:0:0')) return -1; const d = Math.max(1, st.startDeg || 1) - 1; return d < g.keys.length ? d : -1; }
    return g.keys.findIndex((k) => k.key === v);
  }
  // A row was just ticked: show it. A row was just unticked: if it was the one on show, show the first ticked row.
  // Nothing changes while a list or scale is playing (the live tick rules of v19 handle that).
  function showTicked(g, ki, on) {
    if (P.on || P.listRun || S.isPlaying()) return;
    if (!g || g.kind === 'longtones' || st.mode !== 'scales' || st.scaleKind === 'patterns' || g !== items[activeIndex()]) return;
    const t = tickedKeys(g); if (!t.length) return;
    let k = null;
    if (on && g.keys[ki] && g.keys[ki].on) k = g.keys[ki];
    else if (!on) { const di = shownIdx(g); if (di >= 0 && !g.keys[di].on) k = t[0]; }
    if (!k) return;
    applyKeyItem(g, k); cursor = qIndex(items.indexOf(g), g.keys.indexOf(k)); render();
  }
  // Where a stopped Play starts: the ticked row on show, else the first ticked row. Never an unticked one.
  function startQi(t) {
    const g = items[activeIndex()], di = shownIdx(g);
    if (di >= 0) { const i = g.keys[di].on ? t.findIndex((x) => x.ki === di) : -1; return i >= 0 ? i : 0; }
    return t[cursor] ? cursor : 0;   // the key on show is not in this list: carry on from where the list was
  }
  function applyKeyItem(g, k) {
    const prevSwitch = P.switching;
    P.switching = true;   // a key change would otherwise fire sax:stop and abort the playlist
    try {
      if (st.mode !== 'scales' || st.scaleKind === 'patterns') clickSeg('modeSeg', 'scales');
      if (g && g.modesOf && k) {
        st.modesOfKey = true;
        const parent = g.start || 'major:0:0';
        if ($('keySel').value !== parent) {
          $('keySel').value = parent;
          if (S.applyKeyValue) S.applyKeyValue(parent);
          else $('keySel').dispatchEvent(new Event('change'));
        }
        const deg = Math.max(1, g.keys.indexOf(k) + 1);
        if (S.setStartDeg) S.setStartDeg(deg, { user: deg >= 2 });
        else {
          st.startDeg = deg;
          st.startDegUser = deg >= 2;
          try { localStorage.setItem('saxStudio.startDeg', String(deg)); } catch (e) { /* storage blocked */ }
        }
        if (S.fillStartOn) S.fillStartOn();
        if (S.refreshAll) S.refreshAll();
        if (window.__keyWheel) window.__keyWheel.render();
      } else if (k && k.key && $('keySel').value !== k.key) {
        $('keySel').value = k.key;
        if (S.applyKeyValue) S.applyKeyValue(k.key);
        else $('keySel').dispatchEvent(new Event('change'));
        if (window.__keyWheel) window.__keyWheel.render();
      }
      if (g.mode === 'minor') clickSeg('formSeg', g.form); else if (g.mode === 'dim') clickSeg('dimSeg', g.form);
      if (st.pattern !== g.pattern) { $('patternSel').value = g.pattern; $('patternSel').dispatchEvent(new Event('change')); }
      if (st.upDown !== g.upDown) { $('upDown').checked = g.upDown; $('upDown').dispatchEvent(new Event('change')); }
      // v31: one tempo. A row with its own tempo box still sets it; otherwise the tempo on the Practise tab (the
      // slider or Tap tempo) is kept, and the group's tempo box follows it, so Play never resets the tempo.
      // v34: the tempo on the Practise tab is the one tempo. A row's own tempo only differs if it was saved before
      // v34; it is brought into line rather than pushed onto the slider.
      if (g && g.kind !== 'longtones') listTempoTo(g, st.tempo);
      // Keep Repeat Continuous / Whole exercise on the ticked key. Only force Off when
      // the playlist will walk from one key to the next (Repeat: Off).
      if (P.on) {
        S.clearLoop();
        st.thruKeys = 1;
        if (st.loopMode !== 'cont' && st.loopMode !== 'whole') st.loopMode = 'off';
        S.syncThru();
      }
    } finally { P.switching = prevSwitch; }
  }
  function startItem() {
    const q = queue(), it = q[P.qi]; if (!it) { stopList('Finished this scale'); return; }
    P.id = it.type === 'key' ? it.k.id : it.n.id;
    if (it.type === 'lt') {
      render(); status();
      if (!window.__lt) { note('Long tones is not available'); stopList('Stopped'); return; }
      window.__lt.run(it.g, { fromList: true, noteIndex: it.ki, onDone: (why) => {
        if (!P.on || P.switching) return;
        if (why !== 'natural') { stopList('Stopped'); return; }
        advance();
      } });
      return;
    }
    applyKeyItem(it.g, it.k);
    st.countIn = (P.rep === 0) ? P.saved.countIn : 0;
    render(); status();
    S.startPlayback();
  }
  // The main Play button (and Space) plays the playlist: all ticked keys in order. A single key plays from its own ▶.
  function mainPlay() {
    if (P.on || P.listRun) {
      if (S.isPlaying() && st.loopMode === 'cont' && st.finishRoot && !st.finishing && !(S.loopRange && S.loopRange())) {
        st.finishing = true;
        if (S.setPlayLabel) S.setPlayLabel();
        return true;
      }
      stopList('Stopped');
      return true;
    }
    if (S.isPlaying()) { S.stopPlayback(); return true; }  // Stop, including a one-key ▶
    if (queue().length) { play(); return true; }
    return false;
  }
  // v34: the row chosen in the play list (clicked, ticked or its ▶) is the key that plays.
  const refOf = (g, k) => ({ id: k.id, ki: g.keys.indexOf(k), rowKey: k.key, value: g.modesOf ? (g.start || 'major:0:0') : k.key });
  function setCur(g, k) {
    P.curId = k ? k.id : null; P.curKi = k ? g.keys.indexOf(k) : null; P.curValue = k ? k.key : null;
    const qi = queue().findIndex((x) => x.k === k); if (qi >= 0) P.qi = qi;
  }
  function listPlaying() { return !!((P.on || P.listRun) && S.isPlaying()); }
  // While the list plays: the chosen row starts at the next barline (or when the pattern ends), on the beat grid.
  function queueRow(g, k) {
    invalidatePlaySegs();
    if (S.jumpToSeg) S.jumpToSeg(refOf(g, k));
  }
  function chooseRow(g, ki) {
    const k = g && g.keys ? g.keys[ki] : null; if (!k) return;
    if (listPlaying()) {
      if (!k.on) { k.on = true; g.on = true; save(); invalidatePlaySegs(); }
      queueRow(g, k);
      render();
      return;
    }
    if (!k.on && queue().length) { k.on = true; g.on = true; save(); }   // v34: the chosen row is one that plays
    applyKeyItem(g, k); cursor = qIndex(items.indexOf(g), ki); render();
  }
  function liveTick(g, ki, on) {
    const k = g.keys[ki]; if (!k) return;
    invalidatePlaySegs();
    if (on) { queueRow(g, k); return; }
    const cur = currentRow();
    if (!cur || cur.k !== k) return;            // another row was unticked: the list carries on
    const n = nextTickedAfter(k.key, k.id, ki);
    const t = queue();
    if (n && n.k && t.some((x) => x.k === n.k)) queueRow(g, n.k);
    else if (t.length) queueRow(g, t[0].k);      // wrapping list (Continuous / Whole)
    else if (S.stopAtBar) S.stopAtBar();
  }
  function playOneKey(g, k) {
    if (listPlaying()) {
      // v34: while the list plays, the row's ▶ moves the list on to that key instead of dropping out of the list
      if (!k.on) { k.on = true; g.on = true; save(); invalidatePlaySegs(); }
      queueRow(g, k); render();
      return;
    }
    if (P.on) { stopList('Stopped'); }
    if (S.isPlaying()) { S.stopPlayback(); return; }
    if (!k.on) { k.on = true; g.on = true; save(); }   // v34: the row whose ▶ was pressed is one that plays
    applyKeyItem(g, k);
    cursor = qIndex(items.indexOf(g), g.keys.indexOf(k)); render();
    if (k.on && queue().length) {
      // v34: the row's ▶ plays it as part of the list, from that row, so choosing another row later can move on to it
      P.saved = { loopMode: st.loopMode, thruKeys: st.thruKeys, thruDir: st.thruDir, countIn: st.countIn, loopA: st.loopA, loopB: st.loopB };
      P.on = true; P.listRun = true; P.rep = 0;
      setCur(g, k);
      invalidatePlaySegs();
      $('splPlay').textContent = '■ Stop'; $('splPlay').classList.add('on');
      if (S.setPlayLabel) S.setPlayLabel();
    }
    S.startPlayback();
  }
  function play() {
    if (P.on) { stopList('Stopped'); return; }
    const t = queue(); if (!t.length) { note(items.length ? 'Tick at least one key (or long-tones note) to play' : 'Pick a scale first'); return; }
    P.qi = startQi(t);
    const it0 = t[P.qi];
    // Put the first ticked key on the stave *before* playback starts, so Repeat
    // Continuous / Whole exercise (and a delayed sample load) cannot keep playing the previous key.
    if (it0 && it0.type === 'key') applyKeyItem(it0.g, it0.k);
    if (it0 && it0.type === 'lt') {
      P.saved = { loopMode: st.loopMode, thruKeys: st.thruKeys, thruDir: st.thruDir, countIn: st.countIn, loopA: st.loopA, loopB: st.loopB };
      P.on = true; P.rep = 0;
      $('splPlay').textContent = '■ Stop'; $('splPlay').classList.add('on');
      startItem();
      return;
    }
    P.saved = { loopMode: st.loopMode, thruKeys: st.thruKeys, thruDir: st.thruDir, countIn: st.countIn, loopA: st.loopA, loopB: st.loopB };
    P.on = true; P.listRun = true; P.rep = 0;
    P.curValue = it0 && it0.k ? it0.k.key : null;
    P.curId = it0 && it0.k ? it0.k.id : null;
    P.curKi = it0 && it0.ki != null ? it0.ki : null;
    invalidatePlaySegs();
    $('splPlay').textContent = '■ Stop'; $('splPlay').classList.add('on');
    if (S.setPlayLabel) S.setPlayLabel();
    render();
    status();
    P.switching = true;
    S.startPlayback();
    P.switching = false;
  }
  function statusLooping(it) {
    if (!it || it.type !== 'key') return;
    const name = tonicOf(it.k.key);
    $('splNow').textContent = `Playing ${name} · ${st.loopMode === 'cont' ? 'continuous loop' : 'whole exercise'} · ${queue().length} ticked key${queue().length === 1 ? '' : 's'}`;
  }
  function stopList(msg) {
    if (!P.on && !P.listRun) return;
    P.on = false; P.listRun = false; P.curValue = null; P.curId = null; P.curKi = null; invalidatePlaySegs();
    P.switching = true;
    if (window.__lt && window.__lt.running && window.__lt.running()) window.__lt.stop('stopped');
    if (S.isPlaying()) S.stopPlayback();
    P.switching = false;
    const sv = P.saved; if (sv) { st.loopMode = sv.loopMode; st.thruKeys = sv.thruKeys; st.thruDir = sv.thruDir; st.countIn = sv.countIn; S.syncThru(); }
    cursor = P.qi; $('splPlay').textContent = '▶ Play'; $('splPlay').classList.remove('on');
    render(); note(msg || 'Stopped');
  }
  function step(dir) {
    const t = queue(); if (!t.length) return null;
    // v34: while the list plays, count from the row being played (a row chosen in the list may have moved it)
    const now = P.on ? currentRow() : null;
    const ni = now && now.k ? t.findIndex((x) => x.k === now.k) : -1;
    const from = P.on ? (ni >= 0 ? ni : P.qi) : startQi(t);
    if (dir > 0) { const n = t.findIndex((_, i) => i > from); return n >= 0 ? n : (loopList ? 0 : null); }
    let p = -1; t.forEach((_, i) => { if (i < from) p = i; }); return p >= 0 ? p : (loopList ? t.length - 1 : null);
  }
  function jump(qi) { P.switching = true; if (window.__lt && window.__lt.running && window.__lt.running()) window.__lt.stop('stopped'); if (S.isPlaying()) S.stopPlayback(); P.switching = false; P.qi = qi; P.rep = 0; startItem(); }
  function jumpTo(gi, ki) { jump(qIndex(gi, ki)); }
  function nextPrev(dir) {
    const t = queue(); if (!t.length) return;
    let i = step(dir); if (i === null) i = dir > 0 ? 0 : t.length - 1;
    // v34: while the list plays, Next / Previous move on to that key at the next barline, on the beat grid
    if (listPlaying() && t[i] && t[i].type === 'key') { queueRow(t[i].g, t[i].k); render(); return; }
    if (P.on) jump(i); else { cursor = i; const it = t[i]; if (it && it.type === 'key') applyKeyItem(it.g, it.k); render(); }
  }
  function maybeReshuffleOnLoop(from, to) {
    if (from === null || to === null || to >= from) return;
    items.forEach((g) => { if (g.kind !== 'longtones' && g.dir === 'random' && g.shuffleOnLoop) g.keys = shuffle(g.keys.slice()); });
    save();
  }
  const keyReps = (it) => {
    if (!it || it.type !== 'key') return 1;
    const r = it.k && it.k.reps != null ? it.k.reps : (it.g && it.g.reps);
    return Math.max(1, Math.min(8, r || 1));
  };
  function advance() {
    if (!P.on) return;
    const cur = queue()[P.qi];
    P.rep++;
    const reps = keyReps(cur);
    if (P.rep < reps) { startItem(); return; }
    const from = P.qi, n = step(1);
    if (n === null) { stopList('Finished this scale'); return; }
    maybeReshuffleOnLoop(from, n);
    P.qi = n; P.rep = 0; startItem();
  }
  document.addEventListener('sax:stop', (e) => {
    if ((!P.on && !P.listRun) || P.switching) return;
    const it = queue()[P.qi];
    if (it && it.type === 'lt') return;   // long tones reports through onDone
    if (!(e.detail && e.detail.natural)) { stopList('Stopped'); return; }
    // A list run is one transport covering every ticked key; a natural end means the list is finished.
    if (P.listRun) { stopList('Finished this scale'); return; }
    setTimeout(() => { if (P.on) advance(); }, 0);
  });
  function status() {
    if (!P.on) return;
    const t = queue();
    const now = currentRow();
    const it = (now && now.type === 'key' && t.find((x) => x.k && x.k.id === now.k.id)) || t[P.qi];
    if (!it) return;
    if (now && now.type === 'key') {
      const qi = t.findIndex((x) => x.k && x.k.id === now.k.id);
      if (qi >= 0) P.qi = qi;
    }
    const name = it.type === 'lt' ? noteName(it.n.midi) : (it.g && it.g.modesOf ? (tonicOf(it.k.key) + ' ' + modeNameOf(it.k.key)) : tonicOf(it.k.key));
    const gname = it.type === 'lt' ? 'Long tones' : tonicOf(it.g.start || (it.g.keys[0] && it.g.keys[0].key)) + ' ' + scaleName(it.g);
    const reps = keyReps(it);
    $('splNow').textContent = `Playing ${P.qi + 1} of ${t.length} · ${name}${it.type === 'key' && reps > 1 ? ` · time ${P.rep + 1} of ${reps}` : ''} · ${groupTitle(it.g)}`;
  }
  let noteT = 0;
  function note(t) { if (P.on && /^Added|^Group|^Keys/.test(t)) { clearTimeout(noteT); const keep = $('splNow').textContent; $('splNow').textContent = t; noteT = setTimeout(status, 2500); return; } $('splNow').textContent = t; }

  // ---------- controls ----------
  if ($('splType')) $('splType').addEventListener('change', (e) => {
    const v = e.target.value;
    if (P.on) stopList('Stopped');
    if (v.slice(0, 5) === 'step:') {
      const id = SCALE_STEPS.find((s) => s.value === v);
      applyScaleStep(id ? id.id : 1, (id && st.scaleStep === id.id) ? st.scaleStepSub : (id ? DEFAULT_SUB[id.id] : null));
    } else if (v.slice(0, 5) === 'type:') ensureType(v.slice(5));
    else if (v.slice(0, 2) === 'g:') { activeId = v.slice(2); const g = items[activeIndex()]; if (g) g.open = true; save(); render(); }
  });
  if ($('splStepSub')) $('splStepSub').addEventListener('change', (e) => {
    if (P.on) stopList('Stopped');
    applyScaleStep(st.scaleStep || 1, e.target.value);
  });
  $('splAdd').addEventListener('click', () => addCurrent(currentHow()));
  $('splAddHere').addEventListener('click', () => addCurrent(($('splAddHowHere') && $('splAddHowHere').value) || currentHow()));
  $('splPlay').addEventListener('click', play);
  $('splNext').addEventListener('click', () => nextPrev(1));
  $('splPrev').addEventListener('click', () => nextPrev(-1));
  $('splLoop').addEventListener('change', (e) => { loopList = e.target.checked; save(); });
  $('splExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ app: 'Tenor Sax Studio', kind: 'scale play list', version: 3, loop: loopList, active: activeId, items }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'scale-play-list.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('splImport').addEventListener('click', () => $('splFile').click());
  $('splFile').addEventListener('change', (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    f.text().then((t) => { const d = JSON.parse(t); const arr = Array.isArray(d) ? d : d.items; if (!Array.isArray(arr)) throw new Error('no items'); stopList(); items = arr.map(cleanGroup).filter(Boolean); if (typeof d.loop === 'boolean') { loopList = d.loop; $('splLoop').checked = loopList; } cursor = 0; activeId = (typeof d.active === 'string' && items.some((g) => g.id === d.active)) ? d.active : (items[0] && items[0].id); save(); render(); note(`Loaded ${items.length} group${items.length === 1 ? '' : 's'} from ${f.name}`); }).catch(() => note(`Couldn’t read ${f.name} as a scale play list`));
  });
  function tab(which) {
    const listOn = which === true || which === 'list';
    const prefsOn = which === 'prefs' || which === 'settings';
    const setOn = !listOn && !prefsOn;
    const col = $('selectCol');
    col.classList.toggle('spl-on', listOn);
    col.classList.toggle('spl-prefs', prefsOn);
    $('splPanel').hidden = !(listOn && st.mode === 'scales' && st.scaleKind !== 'patterns');
    const block = $('settingsBlock');
    if (block) block.hidden = !prefsOn;
    $('splTabList').classList.toggle('on', listOn);
    $('splTabSet').classList.toggle('on', setOn);
    const prefsTab = $('splTabPrefs');
    if (prefsTab) prefsTab.classList.toggle('on', prefsOn);
    $('splTabList').setAttribute('aria-selected', listOn ? 'true' : 'false');
    $('splTabSet').setAttribute('aria-selected', setOn ? 'true' : 'false');
    if (prefsTab) prefsTab.setAttribute('aria-selected', prefsOn ? 'true' : 'false');
    if (!prefsOn) {
      document.querySelectorAll('#selectCol details.acc').forEach((d) => { d.open = false; });
      document.body.classList.remove('acc-open');
    }
    syncPlNone();
    try { localStorage.setItem('saxStudio.splTab', listOn ? 'list' : prefsOn ? 'prefs' : 'set'); } catch (e) { /* */ }
  }
  // The Playlist tab shows the list for the current mode. Chord drills have none, so say so.
  function syncPlNone() {
    const none = $('plNone'); if (!none) return;
    const listOn = $('selectCol').classList.contains('spl-on');
    const card = st.mode === 'chords' ? $('chordInvCard') : null;
    const soon = listOn && st.mode === 'scales' && st.scaleKind === 'patterns';
    const empty = soon || (listOn && st.mode === 'chords' && !!card && card.hidden);
    none.hidden = !empty;
    if (empty) none.textContent = soon ? 'Patterns that aren’t tied to a scale are coming next.' : 'This chord view has no playlist. Choose a single chord under Settings to list its inversions here.';
  }
  if ($('chordInvCard') && window.MutationObserver) new MutationObserver(syncPlNone).observe($('chordInvCard'), { attributes: true, attributeFilter: ['hidden'] });
  // choosing something on the Practise tab moves straight to its playlist
  $('modeSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.v !== 'patterns') tab(true); else if (b) tab(false); });
  $('splTabSet').addEventListener('click', () => tab(false));
  $('splTabList').addEventListener('click', () => tab(true));
  if ($('splTabPrefs')) $('splTabPrefs').addEventListener('click', () => tab('prefs'));

  // The list fills itself from the scale you pick, so the old add/preset controls are unused. Ids are kept.
  ['splAdd', 'splAddHow', 'splPreset', 'splAddHere', 'splAddHowHere'].forEach((id) => { const n = $(id); if (n) n.hidden = true; });
  document.querySelectorAll('.spl-top, .spl-add-row').forEach((n) => { n.hidden = true; });
  document.body.classList.add('spl-noadd');

  const afterUi = (fn) => () => setTimeout(fn, 0);
  if ($('scaleSel')) $('scaleSel').addEventListener('change', afterUi(() => syncChosenList({ reorder: true })));
  if ($('keySel')) $('keySel').addEventListener('change', afterUi(() => { if (st.modesOfKey) fillModesOfKey(); else syncChosenList({ metaOnly: true }); }));
  if ($('patternSel')) $('patternSel').addEventListener('change', afterUi(() => syncChosenList({ metaOnly: true })));
  ['formSeg', 'dimSeg'].forEach((id) => { const n = $(id); if (n) n.addEventListener('click', afterUi(() => syncChosenList({ metaOnly: true }))); });
  if ($('kwOrderSeg')) $('kwOrderSeg').addEventListener('click', afterUi(() => syncChosenList({ reorder: true })));
  document.addEventListener('sax:wheelorder', afterUi(() => syncChosenList({ reorder: true })));
  if ($('thruDir')) $('thruDir').addEventListener('change', afterUi(() => syncChosenList({ reorder: true })));
  if ($('upDown')) $('upDown').addEventListener('change', afterUi(() => syncChosenList({ metaOnly: true })));

  load(); migrateScaleStep(); $('splLoop').checked = loopList; if (items[activeIndex()]) items[activeIndex()].open = true; render(); requestAnimationFrame(markMixed);
  // v31: first run after the update (no saved Practise-tab tempo yet): take the tempo of the active group, or of
  // the key on show if it has its own, so opening the page does not change a tempo set in the play list.
  try {
    if (localStorage.getItem('saxStudio.tempo') == null) {
      const g = items[activeIndex()];
      if (g && g.kind !== 'longtones') { const di = shownIdx(g); const t = di >= 0 && g.keys[di].tempo != null ? g.keys[di].tempo : g.tempo; if (t >= 40 && t <= 240) S.setTempo(t, { fromList: true }); }
    }
    // v34: a saved Practise-tab tempo is the one tempo: play-list tempo boxes saved with another value follow it
    items.forEach((g) => { if (g && g.kind !== 'longtones') listTempoTo(g, st.tempo); });
  } catch (e) { /* storage blocked */ }
  if (st.mode === 'scales' && st.key) syncChosenList();
  setTimeout(() => { const g = items[activeIndex()]; if (g) showTicked(g, -1, false); }, 500);   // v27: a saved list whose key on show is unticked opens on its first ticked row
  try {
    const saved = localStorage.getItem('saxStudio.splTab');
    if (saved === 'list') tab(true);
    else if (saved === 'prefs' || saved === 'settings') tab('prefs');
  } catch (e) { /* */ }

  window.__spl = {
    items: () => items, add: (x) => add(x, true), clear: () => { stopList(); items = []; save(); render(); },
    play, stop: () => stopList('Stopped'), next: () => nextPrev(1), prev: () => nextPrev(-1),
    state: () => ({ on: P.on, idx: P.qi, qi: P.qi, rep: P.rep, cursor, curId: P.curId, curKi: P.curKi, curValue: P.curValue, queue: queue().map((x) => x.type === 'key' ? x.k.key : x.n.midi) }),
    tab, syncPlNone, mainPlay, playOneKey, label, current: () => currentGroup(currentHow()), setDir, moveChild, moveGroup, keyCount, queue, render, cleanGroup, save, fillModesOfKey, fillModeEvery, makeModesKeys,
    activeId: () => activeId, activeIndex, setActive, ensureType, keyReps, applyThruRange, showChosen, syncChosenList, wheelDir, applyScaleStep, inferScaleStep, migrateScaleStep, fillType, SCALE_STEPS,
    rememberLoopMode: (v) => { if (P.saved) P.saved.loopMode = v; },   // v37
    loopList: () => loopList,   // v37: "Loop this scale"
    playSegs, buildPlaySegs, nextTickedAfter, nextUp, isListRun, onPlayKey, currentRow, findKeyIndex, invalidatePlaySegs, queueChanged, resetGroup, applyStandardOrder, listOrder: () => {
      const g = items[activeIndex()];
      return g && g.keys ? g.keys.map((k) => k.key) : [];
    }, tickKey: (value, on) => {
      const g = items[activeIndex()]; if (!g || !g.keys) return false;
      const hits = g.keys.filter((x) => x.key === value);
      if (hits.length !== 1) return false;
      hits[0].on = !!on; g.on = kids(g).some((x) => x.on); save(); queueChanged(); showTicked(g, g.keys.indexOf(hits[0]), !!on); return true;
    }, tickRow: (ki, on) => {
      const g = items[activeIndex()]; if (!g || !g.keys || !g.keys[ki]) return false;
      g.keys[ki].on = !!on; g.on = kids(g).some((x) => x.on); save(); queueChanged(); showTicked(g, ki, !!on); return true;
    },
  };
})();
