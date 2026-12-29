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

  // Tiap gerakan punya nada sendiri, sehingga contoh Bu Yayuk juga bisa diikuti dengan telinga.
  const VOICE = [392, 784, 523];
  function voice(lane, t, vol) {
    tone(VOICE[lane], t, .2, vol, 'square', VOICE[lane] * (lane === 1 ? 1.12 : 1));
    tone(lane === 1 ? 330 : 210, t, .13, vol * 1.6, 'sine', lane === 1 ? 190 : 110);
  }
  const whistle = (t, len) => { for (let i = 0; i * .045 < len; i++) tone(i % 2 ? 2350 : 2120, t + i * .045, .055, .1, 'square'); };
  const TUNE = [57, 60, 64, 62, 57, 64, 67, 64];
  // Daftar bunyi seluruh permainan, karena temponya berubah di setiap ronde.
  function score(course) {
    const ev = [], add = (t, fn) => ev.push([t, fn]), b0 = course.rounds[0].beat;
    for (let i = 4; i > 0; i--) add(-i * b0, t => tone(i === 1 ? 1175 : 880, t, .1, .16, 'square'));
    for (const R of course.rounds) {
      const b = R.beat;
      for (let k = 0; k < 12; k++) {
        const t0 = R.start + k * b, part = Math.floor(k / 4);
        add(t0, t => tone(120, t, .2, .42, 'sine', 46));
        add(t0 + b / 2, t => hiss(8000, t, .03, .09));
        if (k % 2) add(t0, t => hiss(1700, t, .1, part === 1 ? .12 : .2));
        if (part !== 1) add(t0, t => tone(hz([33, 40, 36, 38][k % 4]), t, b * .7, .17, 'triangle'));
        if (part === 2) { add(t0, t => tone(hz(TUNE[(R.r * 3 + k) % 8] + 12), t, .16, .07)); if (k < 10) add(t0 + b / 2, t => tone(hz(TUNE[(R.r * 3 + k + 3) % 8] + 12), t, .12, .05)); }
        if (k >= 10) add(t0, t => tone(k === 11 ? 1175 : 880, t, .07, .11, 'square'));
      }
      for (const n of R.notes) add(R.start + n.at, t => voice(n.lane, t, .17));
    }
    return ev.sort((x, y) => x[0] - y[0]);
  }
  // t0: performance.now() saat ketukan pertama.
  function music(t0, course) {
    stop();
    const ev = score(course);
    let i = 0;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      const song = (performance.now() - t0) / 1000, lag = Math.min(.2, ctx.outputLatency || ctx.baseLatency || 0);
      while (i < ev.length && ev[i][0] < song - .03) i++; // lewati yang sudah lewat
      for (; i < ev.length && ev[i][0] < song + .25; i++) if (on) ev[i][1](ctx.currentTime + Math.max(0, ev[i][0] - song - lag));
      if (i >= ev.length) stop();
    }, 60);
  }
  function stop() { clearInterval(timer); }
  const FX = {
    g0: t => voice(0, t, .13), g1: t => voice(1, t, .13), g2: t => voice(2, t, .13),
    salah: t => tone(180, t, .2, .15, 'sawtooth', 90),
    peluit: t => whistle(t, .6),
    puff: t => { hiss(500, t, .35, .5, .7); tone(140, t, .4, .35, 'sine', 620); [659, 880, 1175].forEach((f, i) => tone(f, t + .16 + i * .07, .16, .12)); },
    menang: t => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * .12, i === 5 ? .7 : .16, .17, 'square')); },
    kalah: t => { [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * .2, .3, .14, 'sawtooth')); }
  };
  return {
    open, music, stop,
    play(k) { if (on && ctx && ctx.state === 'running') FX[k](ctx.currentTime); },
    get on() { return on; }, set on(v) { on = v; }
  };
})();
