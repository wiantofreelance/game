/* Mengukur tempo dan letak ketukan sebuah lagu, langsung di HP pemain. Menerima suara mono (sekitar 11 kHz). */
(function (root) {
  'use strict';
  const N = 512, HALF = N / 2, BEATS = 160; // satu permainan = 160 ketukan
  const LEAD = .032;                        // letak bunyi di dalam jendela hitungan, hasil kalibrasi di test.js
  const WIN = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
  const COS = Float32Array.from({ length: HALF }, (_, i) => Math.cos(2 * Math.PI * i / N)), SIN = Float32Array.from({ length: HALF }, (_, i) => -Math.sin(2 * Math.PI * i / N));
  const REV = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 1; b < N; b <<= 1) r = r << 1 | (i & b ? 1 : 0); return r; });
  function fft(re, im) {
    for (let len = 2; len <= N; len <<= 1) {
      const h = len >> 1, st = N / len;
      for (let i = 0; i < N; i += len) for (let k = 0; k < h; k++) {
        const c = COS[k * st], s = SIN[k * st], a = i + k, b = a + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  }
  // Seberapa kuat bunyi baru muncul di tiap 1/100 detik: semua nada, dan khusus nada rendah.
  async function onsets(x, sr, rest) {
    const hop = Math.round(sr / 100), n = Math.max(0, Math.floor((x.length - N) / hop)), full = new Float32Array(n), low = new Float32Array(n);
    const prev = new Float32Array(HALF), re = new Float32Array(N), im = new Float32Array(N), bass = Math.round(160 / sr * N);
    for (let f = 0; f < n; f++) {
      for (let i = 0; i < N; i++) { re[i] = x[f * hop + REV[i]] * WIN[REV[i]]; im[i] = 0; }
      fft(re, im);
      for (let k = 2; k < HALF; k++) { const m = Math.log1p(20 * Math.hypot(re[k], im[k])), d = m - prev[k]; if (d > 0) { full[f] += d; if (k <= bass) low[f] += d; } prev[k] = m; }
      if (rest && f % 1500 === 1499) await rest();
    }
    return { full: flat(full), low: flat(low), fps: sr / hop };
  }
  // Mengurangi rata-rata sekitarnya, lalu menyamakan skalanya.
  function flat(a) {
    const n = a.length, W = 50, o = new Float32Array(n); let sum = 0, tot = 0;
    for (let i = 0; i < n + W; i++) { if (i < n) sum += a[i]; if (i > 2 * W) sum -= a[i - 2 * W - 1]; if (i >= W) { o[i - W] = Math.max(0, a[i - W] - sum / (2 * W + 1)); tot += o[i - W]; } }
    if (tot) for (let i = 0; i < n; i++) o[i] *= n / tot;
    return o;
  }
  function wave(o, bpm, fps, a, b) { // kekuatan irama pada satu tempo
    const w = 2 * Math.PI * bpm / 60 / fps, cw = Math.cos(w), sw = Math.sin(w); let c = Math.cos(w * a), s = Math.sin(w * a), x = 0, y = 0;
    for (let i = a; i < b; i++) { x += o[i] * c; y += o[i] * s; const t = c * cw - s * sw; s = s * cw + c * sw; c = t; }
    return [x, y];
  }
  const mag = v => Math.hypot(v[0], v[1]);
  const pulse = (a, from, step, to) => { let q = 0; for (let t = from; t < to; t += step) { const i = Math.floor(t), u = t - i; if (i >= 0 && i + 1 < a.length) q += a[i] * (1 - u) + a[i + 1] * u; } return q; };
  // Letak puncak di antara titik-titik hitungan.
  function peak(score, lo, hi) {
    let b = lo, bq = -1; for (let p = lo; p <= hi; p++) { const q = score(p); if (q > bq) { bq = q; b = p; } }
    const l = score(b - 1), r = score(b + 1), d = l - 2 * bq + r;
    return b + (d < 0 ? Math.max(-.5, Math.min(.5, (l - r) / (2 * d))) : 0);
  }

  async function analyse(x, sr, rest) {
    const { full, low, fps } = await onsets(x, sr, rest), n = full.length, dur = x.length / sr, S = Math.round(12 * fps), segs = [];
    for (let a = 0; a + S <= n; a += S) segs.push(a);
    if (segs.length < 3) return null;
    let best = [0, 0];
    for (let b = 70; b < 186; b += .5) {
      let q = 0; for (const a of segs) q += mag(wave(full, b, fps, a, a + S)) + .7 * mag(wave(full, b * 2, fps, a, a + S)) + .3 * mag(wave(full, b * 4, fps, a, a + S));
      q *= Math.exp(-.5 * (Math.log2(b / 125) / .6) ** 2); if (q > best[1]) best = [b, q];
      if (rest && b % 10 === 0) await rest();
    }
    let fine = [0, 0]; for (let b = best[0] - .8; b <= best[0] + .8; b += .01) { const q = mag(wave(full, b, fps, 0, n)) + mag(wave(full, b * 2, fps, 0, n)); if (q > fine[1]) fine = [b, q]; }
    if (rest) await rest();
    let raw = fine[0]; if (Math.abs(raw - Math.round(raw)) < .04) raw = Math.round(raw);
    let c = 0, s = 0, tot = 0; for (const a of segs) { const v = wave(full, raw * 2, fps, a, a + S); c += v[0]; s += v[1]; tot += mag(v); }
    const steady = Math.hypot(c, s) / (tot || 1);
    // Lagu yang sangat cepat dimainkan di separuh temponya, supaya jarinya sempat.
    const bpm = raw > 145 ? raw / 2 : raw < 72.5 ? raw * 2 : raw, T = 60 / bpm * fps;
    const p = peak(q => pulse(full, q, T, n) + 3 * pulse(low, q, T, n), 0, Math.ceil(T));
    let bar = [0, -1]; for (let d = 0; d < 4; d++) { const q = pulse(low, p + d * T, 4 * T, n) + .5 * pulse(low, p + (d + 2) * T, 4 * T, n); if (q > bar[1]) bar = [d, q]; }
    const beat = 60 / bpm, zero = (p + bar[0] * T) / fps + LEAD, len = BEATS * beat;
    let top = 0; for (let i = 0; i < x.length; i += 7) top = Math.max(top, Math.abs(x[i]));
    let first = 0; while (first < x.length && Math.abs(x[first]) < top * .08) first++;
    const snap = t => { let k = Math.ceil((t - zero) / (4 * beat) - .02); while (zero + k * 4 * beat < 0) k++; return zero + k * 4 * beat; };
    const start = snap(first / sr);
    // Bagian ramai: sepanjang satu permainan dengan suara paling keras.
    const step = 4 * beat, power = []; for (let t = start; t + step < dur; t += step) { let e = 0; for (let i = Math.floor(t * sr); i < (t + step) * sr; i += 5) e += x[i] * x[i]; power.push(e); }
    let loud = [0, -1]; for (let k = 0; k + BEATS / 4 <= power.length; k++) { let e = 0; for (let j = 0; j < BEATS / 4; j++) e += power[k + j]; if (e > loud[1] * 1.02) loud = [k, e]; }
    return { bpm: +bpm.toFixed(3), raw: +raw.toFixed(2), steady: +steady.toFixed(2), starts: [start, start + loud[0] * step].map(t => +t.toFixed(3)), dur, len };
  }
  // File yang sama bisa sedikit bergeser di HP lain. Mengembalikan geserannya dalam detik.
  async function align(x, sr, bpm, at) {
    const a = Math.max(0, Math.floor((at - 1) * sr)), part = x.subarray(a, Math.min(x.length, Math.floor((at + 40) * sr))), { full, low, fps } = await onsets(part, sr);
    const T = 60 / bpm * fps, want = (at - a / sr - LEAD) * fps, base = Math.round(want);
    const d = (peak(q => pulse(full, q, T, full.length) + 3 * pulse(low, q, T, low.length), base - 7, base + 7) - want) / fps;
    return Math.abs(d) < .015 ? 0 : d;
  }
  // Mengecilkan suara asli menjadi mono sekitar 11 kHz untuk dihitung.
  function shrink(channels, rate) {
    const k = Math.max(1, Math.round(rate / 11025)), n = Math.floor(channels[0].length / k), x = new Float32Array(n);
    for (const c of channels) for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < k; j++) v += c[i * k + j]; x[i] += v / k / channels.length; }
    return { x, sr: rate / k };
  }
  root.LAGU = { analyse, align, shrink, BEATS };
})(globalThis);
