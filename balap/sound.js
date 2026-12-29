/* Musik, deru mesin, dan efek suara, semuanya dibuat langsung oleh browser. */
const SOUND = (() => {
  let ctx = null, out = null, noise = null, on = true, timer = 0, eng = null;
  function open() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') ctx.resume();
    } catch { ctx = null; }
  }
  for (const e of ['pointerup', 'keydown']) document.addEventListener(e, open, true);
  function env(vol, t, len) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; }
  function tone(f, t, len, vol, type = 'triangle', to = f) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(env(vol, t, len)); o.start(t); o.stop(t + len + .02); }
  function hiss(f, t, len, vol, q = 1) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(vol, t, len)); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
  const hz = n => 440 * 2 ** ((n - 69) / 12), run = () => on && ctx && ctx.state === 'running';
  // Lagu pendek yang berulang. Tiap map punya nada dasar dan melodi sendiri, putaran terakhir lebih cepat.
  const SONGS = [
    [60, 152, [0, 4, 7, 9, 7, 4, 2, 4, 5, 9, 12, 9, 7, 5, 4, 2], [0, 5, 7, 0]], [62, 144, [7, 9, 11, 14, 11, 9, 7, 4, 5, 7, 9, 12, 11, 7, 4, 2], [0, 9, 5, 7]],
    [57, 138, [0, 3, 7, 8, 7, 3, 2, 0, 3, 5, 8, 12, 11, 8, 7, 2], [0, 5, 8, 7]], [65, 148, [12, 7, 4, 7, 9, 7, 4, 0, 5, 9, 12, 14, 12, 7, 4, 2], [0, 5, 0, 7]], [64, 160, [0, 7, 4, 7, 12, 7, 9, 11, 12, 9, 5, 9, 7, 4, 2, 7], [0, 9, 5, 7]]];
  let fast = 1;
  function music(n) {
    stop(); fast = 1; let i = 0, next = 0; const [key, bpm, tune, bass] = SONGS[n % SONGS.length];
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      if (next < ctx.currentTime) next = ctx.currentTime + .05;
      while (next < ctx.currentTime + .25) {
        const bar = Math.floor(i / 8), root = key + bass[bar % 4], d = 30 / bpm / fast, t = next;
        if (on) {
          if (i % 2 === 0) tone(hz(root - (i % 4 ? 17 : 24)), t, d * 1.5, .15, 'triangle');
          if (i % 4 === 0) tone(130, t, .13, .28, 'sine', 45);
          if (i % 4 === 2) hiss(1900, t, .09, .11); hiss(8500, t, .025, .04);
          if (i % 32 < 28 && (i * 5 + bar) % 7 !== 3) tone(hz(key + 12 + tune[(i + bar * 3) % 16]), t, d * .85, .05, 'square');
          if (i % 2) for (const c of [0, 4, 7]) tone(hz(root + c), t, d * .4, .022, 'triangle');
        }
        next += d; i++;
      }
    }, 60);
  }
  function stop() { clearInterval(timer); timer = 0; }
  // Mesin: nada mengikuti kecepatan.
  function engine(v, boost, drift) {
    if (!ctx || ctx.state !== 'running') return;
    if (!eng) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(out); o.start(); o2.start(); eng = { o, o2, f, g }; }
    const t = ctx.currentTime, h = 48 + Math.abs(v) * 3.4 + (boost ? 26 : 0);
    eng.o.frequency.setTargetAtTime(h, t, .05); eng.o2.frequency.setTargetAtTime(h * .502, t, .05); eng.f.frequency.setTargetAtTime(260 + Math.abs(v) * 20 + (boost ? 500 : 0), t, .05); eng.g.gain.setTargetAtTime(on ? .045 : 0, t, .08);
    if (on && drift && Math.random() < .3) hiss(2600, t, .09, .05, 3);
  }
  function hush() { if (eng) eng.g.gain.setTargetAtTime(0, ctx.currentTime, .05); }
  const FX = {
    siap: t => tone(440, t, .22, .2, 'square'), go: t => tone(880, t, .6, .22, 'square'),
    drift: t => hiss(1400, t, .12, .12), ngebut: t => { hiss(900, t, .4, .3, .6); tone(220, t, .35, .12, 'sawtooth', 880); },
    turbo: t => { hiss(1200, t, .4, .3, .6); tone(330, t, .3, .13, 'square', 1200); }, lompat: t => tone(260, t, .3, .16, 'sine', 780), mendarat: t => tone(120, t, .12, .25, 'sine', 50),
    kotak: t => [784, 988, 1319].forEach((f, i) => tone(f, t + i * .05, .1, .1, 'square')), dapat: t => [988, 1319].forEach((f, i) => tone(f, t + i * .08, .16, .13, 'square')),
    lempar: t => tone(700, t, .22, .13, 'triangle', 240), telolet: t => [[0, 659], [.13, 523], [.26, 659], [.42, 784], [.55, 659], [.68, 523]].forEach(([d, f]) => { tone(f, t + d, .13, .13, 'sawtooth'); tone(f * 1.26, t + d, .13, .09, 'sawtooth'); }),
    angsa: t => [0, .18, .4].forEach(d => tone(520, t + d, .14, .16, 'sawtooth', 330)), awas: t => [0, .14].forEach(d => tone(1100, t + d, .08, .12, 'square')),
    kena: t => { tone(600, t, .6, .18, 'sawtooth', 90); hiss(700, t, .25, .3); }, senggol: t => tone(170, t, .09, .2, 'square', 90),
    akhir: t => [784, 784, 1047].forEach((f, i) => tone(f, t + i * .12, .14, .15, 'square')), menang: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * .12, i === 5 ? .7 : .16, .16, 'square')), kalah: t => [392, 440, 392, 523].forEach((f, i) => tone(f, t + i * .15, .2, .13)),
    pilih: t => tone(660, t, .07, .1, 'square', 880)
  };
  return { open, music, stop, engine, hush, speed(v) { fast = v; }, play(k) { if (run()) FX[k](ctx.currentTime); }, get on() { return on; }, set on(v) { on = v; if (!v) hush(); } };
})();
