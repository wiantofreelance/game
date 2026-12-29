/* Musik dan efek suara, semuanya dibuat langsung oleh browser. */
const SOUND = (() => {
  let ctx = null, out = null, noise = null, on = true, timer = 0;
  function open() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') ctx.resume();
    } catch { ctx = null; }
  }
  for (const e of ['pointerup', 'keydown']) document.addEventListener(e, open, true);
  function env(vol, t, len) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    g.connect(out); return g;
  }
  function tone(f, t, len, vol, type = 'triangle', to = f) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    o.connect(env(vol, t, len)); o.start(t); o.stop(t + len + .02);
  }
  function hiss(f, t, len, vol, q = 1) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    s.connect(b).connect(env(vol, t, len)); s.start(t, Math.random() * .5); s.stop(t + len + .02);
  }
  const hz = n => 440 * 2 ** ((n - 69) / 12);

  // Tiga lagu buatan sendiri, satu untuk tiap tempo. Satu langkah = seperempat ketukan.
  const ROOTS = [[41, 41, 46, 48, 38, 38, 46, 48], [45, 45, 50, 48, 45, 45, 52, 48], [40, 40, 43, 45, 40, 40, 47, 45]];
  const BASSES = [[0, -1, -1, -1, 7, -1, 12, -1, 0, -1, -1, 7, -1, -1, 10, -1], [0, -1, -1, 0, -1, -1, 7, -1, 0, -1, 12, -1, 7, -1, 10, -1], [0, -1, 12, -1, 0, -1, 12, -1, 0, -1, 12, -1, 0, 7, 10, 12]];
  const LEADS = [[[72, 0, 0, 0, 77, 0, 76, 0, 72, 0, 0, 0, 0, 0, 0, 0], [74, 0, 0, 72, 0, 0, 69, 0, 0, 0, 0, 0, 72, 0, 74, 0]],
    [[76, 0, 0, 79, 0, 0, 81, 0, 0, 79, 0, 76, 0, 0, 74, 0], [0, 0, 72, 0, 74, 0, 76, 0, 0, 0, 0, 0, 79, 0, 76, 0]],
    [[71, 0, 74, 0, 76, 0, 0, 74, 0, 71, 0, 0, 76, 0, 79, 0], [83, 0, 81, 0, 79, 0, 76, 0, 0, 0, 0, 0, 74, 0, 76, 0]]];
  let ROOT, BASS, LEAD;
  function note(s, t, beat) {
    if (s < 0) { if (s % 4 === 0) { tone(880, t, .09, .16, 'square'); } return; }
    const bar = Math.floor(s / 16), k = s % 16, root = ROOT[bar % 8], joget = bar % 2 === 1;
    if (k % 4 === 0) { tone(130, t, .22, .55, 'sine', 45); }
    if (k === 4 || (k === 12 && !joget)) hiss(1800, t, .12, .28);
    if (joget && k === 8) { hiss(1500, t, .3, .5, .7); tone(hz(root + 36), t, .3, .12, 'square'); tone(hz(root + 43), t, .3, .09, 'square'); } // saatnya JOGET
    if (joget && k >= 4 && k < 8) hiss(2600, t, .05, .06 + (k - 4) * .035);
    if (k % 2 === 0) hiss(8000, t, .035, k % 4 === 2 ? .14 : .06);
    if ([3, 6, 11, 14, 15].includes(k)) tone(k % 2 ? 330 : 250, t, .11, .2, 'sine', k % 2 ? 250 : 150);
    if (BASS[k] >= 0) tone(hz(root + BASS[k]), t, beat * .42, .2, 'sawtooth');
    if (k % 8 === 4) for (const i of [12, 15, 19]) tone(hz(root + i), t, .1, .05, 'square');
    const l = LEAD[bar % 2][k];
    if (l && bar % 8 > 1) tone(hz(l), t, .17, .085, 'square');
  }
  // t0: performance.now() saat ketukan pertama.
  function music(t0, beat, bars, song) {
    stop(); ROOT = ROOTS[song]; BASS = BASSES[song]; LEAD = LEADS[song];
    let s = -16;
    const q = beat / 4;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      const song = (performance.now() - t0) / 1000, lag = Math.min(.2, ctx.outputLatency || ctx.baseLatency || 0);
      while (s * q < song - .02) s++;                     // lewati yang sudah lewat
      for (; s * q < song + .22 && s < bars * 16; s++) if (on) note(s, ctx.currentTime + Math.max(0, s * q - song - lag), beat);
      if (s >= bars * 16) stop();
    }, 60);
  }
  // Memutar lagu milik pemain. at = detik di dalam file saat ketukan pertama permainan, bars = panjang permainan.
  let src = null;
  function track(t0, buf, at, beat, bars, clicks, slow) {
    stop(); ROOT = ROOTS[1]; BASS = BASSES[1]; LEAD = LEADS[1];
    let s = -16, began = 0, from = 0, gain = null, setAt = 0, resets = 0;
    const q = beat / 4, len = bars * 16 * q;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      const song = (performance.now() - t0) / 1000, lag = Math.min(.2, ctx.outputLatency || ctx.baseLatency || 0), now = ctx.currentTime;
      if (song > len + .5) return stop();
      const want = at + song + lag; // posisi file yang harus keluar sekarang
      // Jam suara bisa menyimpang, misalnya setelah halaman tertutup sebentar. Kalau meleset, lagunya disetel ulang.
      if (on && want > -.1 && want < buf.duration - .1 && (!src || (Math.abs(from + now - began - want) > .05 && performance.now() - setAt > 2000))) {
        // Suara perangkat ini terus tertinggal: lagu utuh akan putus-putus, jadi pakai irama bawaan.
        if (src && ++resets > 3 && !clicks) { music(t0, beat, bars, 1); return slow && slow(); }
        setAt = performance.now();
        const wait = Math.max(0, -want) + .03;
        if (src) { try { src.stop(now + wait); } catch { /* sudah berhenti */ } }
        src = ctx.createBufferSource(); src.buffer = buf; gain = ctx.createGain(); src.connect(gain).connect(out);
        gain.gain.setValueAtTime(.0001, now); gain.gain.linearRampToValueAtTime(.75, now + wait + (song < -.5 ? 1.2 : .02));
        const left = len - song; if (left > 1.5) { gain.gain.setValueAtTime(.75, now + left - 1.2); gain.gain.linearRampToValueAtTime(.0001, now + left); }
        began = now + wait; from = want + wait; src.start(began, Math.max(0, from));
      }
      while (s * q < song - .02) s++;
      for (; s * q < song + .22 && s < bars * 16; s++) if (on) {
        const t = now + Math.max(0, s * q - song - lag), k = ((s % 32) + 32) % 32;
        if (clicks) { if (s % 4 === 0) tone(s % 16 === 0 ? 1568 : 1047, t, .06, .3, 'square'); } // dipakai saat mencoba lagu
        else if (s < 0 || at + s * q > buf.duration - .2) note(s, t, beat);                       // hitungan awal, atau lagunya sudah habis
        else if (k === 24) hiss(1500, t, .16, .2, .7);                                            // tanda halus saat JOGET
      }
    }, 60);
  }
  // Hitungan awal dan tanda JOGET di atas lagu YouTube. Jam permainan mengikuti videonya, jadi t0 selalu ditanya ulang.
  function guide(t0, beat, bars, clicks) {
    stop(); ROOT = ROOTS[1]; BASS = BASSES[1]; LEAD = LEADS[1];
    let s = -16; const q = beat / 4;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      const song = (performance.now() - t0()) / 1000, lag = Math.min(.2, ctx.outputLatency || ctx.baseLatency || 0);
      while (s * q < song - .02) s++;
      for (; s * q < song + .22 && s < bars * 16; s++) if (on) {
        const t = ctx.currentTime + Math.max(0, s * q - song - lag);
        if (clicks) { if (s % 4 === 0) tone(s % 16 === 0 ? 1568 : 1047, t, .06, .3, 'square'); }
        else if (s < 0) note(s, t, beat);
        else if (s % 32 === 24) hiss(1500, t, .16, .2, .7);
      }
      if (s >= bars * 16) clearInterval(timer);
    }, 60);
  }
  const decode = async bytes => { open(); if (!ctx) throw Error('suara'); return ctx.decodeAudioData(bytes); };
  function stop() { clearInterval(timer); if (src) { try { src.stop(); } catch { /* sudah berhenti */ } src = null; } }
  const FX = {
    p0: t => tone(587, t, .07, .1), p1: t => tone(494, t, .07, .1), p2: t => tone(880, t, .07, .1), p3: t => tone(698, t, .07, .1),
    ulang: t => tone(190, t, .14, .13, 'sawtooth', 110),
    n0: t => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * .04, .2, .12)); },
    n1: t => { tone(1047, t, .12, .13); tone(1319, t + .06, .16, .12); },
    n2: t => tone(880, t, .14, .12),
    n3: t => tone(440, t, .16, .12),
    n4: t => tone(190, t, .3, .16, 'sawtooth', 80),
    menang: t => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * .12, i === 5 ? .7 : .16, .17, 'square')); },
    kalah: t => { [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * .2, .3, .14, 'sawtooth')); }
  };
  return {
    open, music, track, guide, decode, stop,
    play(k) { if (on && ctx && ctx.state === 'running') FX[k](ctx.currentTime); },
    get on() { return on; }, set on(v) { on = v; }
  };
})();
