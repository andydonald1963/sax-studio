/* Transcribe Studio – time-stretch and pitch-shift, done offline on a copy of the audio (the original is never changed).
   Time: WSOLA (waveform-similarity overlap-add). Each ~46 ms Hann-windowed grain is taken from near its nominal place in the
   original, at the offset (within ±12 ms) whose waveform best matches the natural continuation of the previous grain
   (normalised cross-correlation, coarse search on a decimated copy, then refined sample by sample). Because it copies real
   stretches of waveform in step with the pitch period, a single line (sax, trumpet, voice) keeps its tone and vibrato with
   none of the "phasey" smear of a plain phase vocoder.
   Pitch: stretch by the pitch ratio as well, then resample with a windowed-sinc (anti-aliased) interpolator.
   Runs in a Web Worker made from a Blob, so it works from file:// and the page stays responsive. */
(function () {
  function wsola(chans, sr, alpha, prog) {
    const inLen = chans[0].length, outLen = Math.max(1, Math.round(inLen * alpha));
    let N = 2 * Math.round(sr * 0.0232); if (N < 256) N = 256;
    const Hs = N / 2, Ha = Hs / alpha, Dlt = Math.round(sr * 0.012);
    const D = sr >= 32000 ? 8 : 4;
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    // mono guide and its decimated copy for the coarse search
    const mono = new Float32Array(inLen);
    for (const c of chans) for (let i = 0; i < inLen; i++) mono[i] += c[i] / chans.length;
    const dl = Math.floor(inLen / D), dec = new Float32Array(dl);
    for (let j = 0; j < dl; j++) { let s = 0; const b = j * D; for (let k = 0; k < D; k++) s += mono[b + k]; dec[j] = s / D; }
    const outs = chans.map(() => new Float32Array(outLen + N));
    const frames = Math.ceil(outLen / Hs) + 1;
    let prev = 0;
    const Lc = Math.floor(Hs / D);
    for (let k = 0; k < frames; k++) {
      const nominal = Math.round(k * Ha);
      let pos = Math.min(nominal, Math.max(0, inLen - N));
      if (k > 0) {
        const target = prev + Hs;
        if (target + Hs < inLen) {
          const lo = Math.max(0, nominal - Dlt), hi = Math.min(inLen - N, nominal + Dlt);
          if (hi > lo) {
            // coarse: decimated normalised cross-correlation
            const tj = Math.floor(target / D);
            let best = -Infinity, bp = Math.min(Math.max(nominal, lo), hi);
            let te = 0; for (let i = 0; i < Lc && tj + i < dl; i++) te += dec[tj + i] * dec[tj + i];
            for (let p = lo; p <= hi; p += D) {
              const pj = Math.floor(p / D); if (pj + Lc >= dl) break;
              let s = 0, e = 0;
              for (let i = 0; i < Lc; i++) { const v = dec[pj + i]; s += v * dec[tj + i]; e += v * v; }
              const sc = s / Math.sqrt(e * te + 1e-12);
              if (sc > best) { best = sc; bp = p; }
            }
            // fine: full rate around the coarse winner
            let fb = -Infinity, fp = bp;
            for (let p = Math.max(lo, bp - D); p <= Math.min(hi, bp + D); p++) {
              let s = 0, e = 0;
              for (let i = 0; i < Hs; i += 2) { const v = mono[p + i]; s += v * mono[target + i]; e += v * v; }
              const sc = s / Math.sqrt(e + 1e-12);
              if (sc > fb) { fb = sc; fp = p; }
            }
            pos = fp;
          }
        } else pos = Math.min(Math.max(0, nominal), Math.max(0, inLen - N));
      }
      const o = k * Hs;
      for (let c = 0; c < chans.length; c++) {
        const x = chans[c], y = outs[c];
        for (let i = 0; i < N; i++) {
          const si = pos + i; if (si >= inLen) break;
          const w = k === 0 && i < Hs ? 1 : win[i];   // no fade-in on the very first grain
          y[o + i] += x[si] * w;
        }
      }
      prev = pos;
      if (prog && (k & 1023) === 0) prog(k / frames);
    }
    return outs.map((y) => y.subarray(0, outLen));
  }
  // windowed-sinc resampler: read the input r times faster (r > 1 raises the pitch); low-passed when r > 1
  function resample(x, r) {
    const outLen = Math.floor(x.length / r), y = new Float32Array(outLen);
    const fc = Math.min(1, 1 / r), K = Math.ceil(8 / fc), T = 2 * K, P = 512;
    // kernel table: P fractional positions × T taps (windowed sinc, normalised to unity gain)
    const tab = new Float32Array(P * T);
    for (let p = 0; p < P; p++) {
      const frac = p / P; let ws = 0;
      for (let t = 0; t < T; t++) {
        const d = frac - (t - K + 1), a = Math.PI * fc * d;
        const v = (d === 0 ? 1 : Math.sin(a) / a) * (0.5 + 0.5 * Math.cos(Math.PI * d / (K + 1)));
        tab[p * T + t] = v; ws += v;
      }
      for (let t = 0; t < T; t++) tab[p * T + t] /= ws;
    }
    const n = x.length;
    for (let i = 0; i < outLen; i++) {
      const pos = i * r, base = Math.floor(pos), o = Math.min(P - 1, Math.round((pos - base) * P)) * T, j0 = base - K + 1;
      let s = 0;
      if (j0 >= 0 && j0 + T <= n) { for (let t = 0; t < T; t++) s += x[j0 + t] * tab[o + t]; }
      else { for (let t = 0; t < T; t++) { const j = j0 + t; if (j >= 0 && j < n) s += x[j] * tab[o + t]; } }
      y[i] = s;
    }
    return y;
  }
  // speed: 0.25–1.5 (1 = original tempo); ratio: pitch factor (2 = an octave up)
  function processAudio(chans, sr, speed, ratio, prog) {
    const alpha = ratio / speed;
    let outs = Math.abs(alpha - 1) < 1e-6 ? chans.map((c) => c.slice()) : wsola(chans, sr, alpha, (f) => prog && prog(Math.abs(ratio - 1) < 1e-6 ? f : f * 0.75));
    if (Math.abs(ratio - 1) > 1e-6) outs = outs.map((c, i) => { const r = resample(c, ratio); if (prog) prog(0.75 + 0.25 * (i + 1) / outs.length); return r; });
    return outs;
  }

  const SRC = `${wsola.toString()}\n${resample.toString()}\n${processAudio.toString()}\n` +
    `self.onmessage = (e) => { const d = e.data; const outs = processAudio(d.chans, d.sr, d.speed, d.ratio, (f) => self.postMessage({ progress: f })); self.postMessage({ outs }, outs.map((o) => o.buffer)); };`;
  let workerURL = null;
  function run(chans, sr, speed, ratio, onProgress) {
    return new Promise((resolve, reject) => {
      let w = null;
      try { workerURL = workerURL || URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); w = new Worker(workerURL); } catch (err) { w = null; }
      if (!w) {   // no workers (very old browser or locked-down file://): do it here, the page will pause meanwhile
        setTimeout(() => { try { resolve(processAudio(chans, sr, speed, ratio, onProgress)); } catch (err) { reject(err); } }, 30);
        return;
      }
      w.onmessage = (e) => { if (e.data.progress !== undefined) { if (onProgress) onProgress(e.data.progress); } else { w.terminate(); resolve(e.data.outs); } };
      w.onerror = (e) => { w.terminate(); try { resolve(processAudio(chans, sr, speed, ratio, onProgress)); } catch (err) { reject(err); } e.preventDefault && e.preventDefault(); };
      w.postMessage({ chans: chans.map((c) => c.slice()), sr, speed, ratio });
      run.cancel = () => { try { w.terminate(); } catch (err) { /* gone */ } };
    });
  }
  window.TXStretch = { run, processAudio, wsola, resample };
})();
