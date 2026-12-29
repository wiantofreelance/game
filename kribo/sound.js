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

  // Irama joget pasar malam: bas, ketipung, dan petikan. Satu langkah = seperempat ketukan.
  const ROOT = [45, 45, 50, 48, 45, 45, 52, 48];
  const BASS = [0, -1, -1, 0, -1, -1, 7, -1, 0, -1, 12, -1, 7, -1, 10, -1];
  const LEAD = [[76, 0, 0, 79, 0, 0, 81, 0, 0, 79, 0, 76, 0, 0, 74, 0], [0, 0, 72, 0, 74, 0, 76, 0, 0, 0, 81, 0, 79, 0, 76, 0]];
  function note(s, t, beat) {
    if (s < 0) { if (s % 4 === 0) { tone(880, t, .09, .16, 'square'); } return; }
    const bar = Math.floor(s / 16), k = s % 16, root = ROOT[bar % 8], mash = [9, 10, 18, 19].includes(bar);
    if (k % 4 === 0) { tone(130, t, .22, .55, 'sine', 45); }
    if (k === 4 || k === 12) { hiss(1800, t, .12, .28); }
    if (k % 2 === 0) hiss(8000, t, .035, k % 4 === 2 ? .14 : .06);
    if ([3, 6, 11, 14, 15].includes(k)) tone(k % 2 ? 330 : 250, t, .11, .2, 'sine', k % 2 ? 250 : 150);
    if (BASS[k] >= 0) tone(hz(root + BASS[k]), t, beat * .42, .2, 'sawtooth');
    if (k % 8 === 4) for (const i of [12, 15, 19]) tone(hz(root + i), t, .1, .05, 'square');
    const l = LEAD[bar % 2][k];
    if (l && bar % 8 > 1) tone(hz(l + (mash ? 12 : 0)), t, .17, .085, 'square');
    if (mash) hiss(3000 + k * 250, t, .05, .1);
  }
  // t0: performance.now() saat ketukan pertama.
  function music(t0, beat, bars) {
    stop();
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
  function stop() { clearInterval(timer); }
  const FX = {
    pas: t => { tone(1175, t, .09, .13); tone(1568, t + .04, .12, .12); },
    oke: t => tone(880, t, .09, .11),
    salah: t => tone(190, t, .22, .16, 'sawtooth', 90),
    sasak: t => hiss(2400 + Math.random() * 1500, t, .05, .22),
    kipas: t => { hiss(700, t, 1.2, .4, .6); tone(300, t, .5, .1, 'sine', 700); },
    kirim: t => { [659, 880, 1175].forEach((f, i) => tone(f, t + i * .06, .12, .13, 'square')); },
    naik: t => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .05, .16, .1)); },
    menang: t => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * .12, i === 5 ? .7 : .16, .17, 'square')); },
    kalah: t => { [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * .2, .3, .14, 'sawtooth')); }
  };
  return {
    open, music, stop,
    play(k) { if (on && ctx && ctx.state === 'running') FX[k](ctx.currentTime); },
    get on() { return on; }, set on(v) { on = v; }
  };
})();
