/* Interleaved click-up plan, after Molly Gebrian's "Booster pack: Interleaved clicking up".
   Each row is one pass at one speed. Even rows (2nd, 4th, …) are the newest chunk alone.
   Odd rows are a chain from start-chunk s through the newest, where s cycles 1, k−1, k−2, …, 2, then 1 again.
   Each cycle starts again at the start speed and climbs to the target, one increment per row. */
(function (root) {
  'use strict';
  function oddStarts(k) {
    k = Math.max(1, Math.round(+k || 1));
    if (k <= 1) return [1];
    const s = [1];
    for (let x = k - 1; x >= 2; x--) s.push(x);
    return s;
  }
  function rowPattern(k) {
    k = Math.max(1, Math.round(+k || 1));
    if (k <= 1) return [{ from: 1, to: 1 }];
    const out = [];
    oddStarts(k).forEach((s) => {
      out.push({ from: s, to: k });
      out.push({ from: k, to: k });
    });
    return out;
  }
  function tempos(start, by, target) {
    let a = Math.round(+start), t = Math.round(+target), d = Math.round(+by) || 1;
    if (d < 1) d = 1;
    if (t < a) { const x = a; a = t; t = x; }
    const out = [];
    for (let v = a; v <= t + 1e-6; v += d) out.push(Math.round(v));
    if (!out.length || out[out.length - 1] !== t) out.push(t);
    return out;
  }
  function rowsForCycle(k, start, by, target) {
    const tm = tempos(start, by, target);
    const pat = rowPattern(k);
    return tm.map((tempo, i) => {
      const p = pat[i % pat.length];
      return { cycle: k, tempo, from: p.from, to: p.to };
    });
  }
  function compact(rows) {
    return rows.map((r) => r.tempo + ':' + (r.from === r.to ? String(r.from) : r.from + '-' + r.to));
  }
  const ICUPlan = { oddStarts, rowPattern, tempos, rowsForCycle, compact };
  root.ICUPlan = ICUPlan;
  if (typeof module !== 'undefined' && module.exports) module.exports = ICUPlan;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
