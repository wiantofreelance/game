/* Musik dan efek suara, semuanya dibuat langsung oleh browser. */
const SOUND = (() => {
  let ctx = null, out = null, noise = null, on = true, timer = 0;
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
  function env(vol, t, len) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; }
  function tone(f, t, len, vol, type = 'triangle', to = f) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(env(vol, t, len)); o.start(t); o.stop(t + len + .02); }
  function hiss(f, t, len, vol, q = 1) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(vol, t, len)); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  // Gendang dan bas minor yang berputar, dengan melodi pendek tiap empat birama.
  const BASS = [38, 38, 41, 38, 43, 41, 38, 36], TUNE = [62, 0, 65, 67, 0, 69, 67, 65, 62, 0, 60, 62, 0, 57, 60, 0];
  function step(i, t) {
    const bar = Math.floor(i / 16) % 8, k = i % 16;
    if (k % 4 === 0) tone(125, t, .16, .34, 'sine', 45);
    if (k === 4 || k === 12) hiss(1800, t, .1, .15);
    if (k % 2 === 0) hiss(8000, t, .03, .05);
    if ([3, 6, 11, 14].includes(k)) tone(210, t, .07, .13, 'sine', 150);
    if ([0, 3, 6, 10, 13].includes(k)) tone(hz(BASS[bar]), t, .15, .14, 'sawtooth');
    if (bar > 3 && k % 2 === 0) { const n = TUNE[(k / 2 + (bar % 2) * 8) % 16]; if (n) tone(hz(n + 12), t, .13, .045, 'square'); }
  }
  function music() {
    stop(); let i = 0, next = 0;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      if (next < ctx.currentTime) next = ctx.currentTime + .05;
      for (; next < ctx.currentTime + .25; next += 60 / 138 / 4) { if (on) step(i, next); i++; }
    }, 60);
  }
  function stop() { clearInterval(timer); }
  const FX = {
    ayun: t => hiss(900, t, .09, .16, .8),
    lompat: t => tone(240, t, .13, .1, 'sine', 460),
    lari: t => hiss(420, t, .13, .16),
    kena: t => { hiss(1100, t, .09, .5, .6); tone(190, t, .13, .42, 'sine', 55); },
    keras: t => { hiss(700, t, .2, .7, .5); tone(150, t, .28, .55, 'sine', 38); tone(90, t, .2, .2, 'square', 40); },
    tahan: t => { tone(520, t, .06, .14, 'square', 380); hiss(2600, t, .05, .18); },
    pecah: t => { [1900, 1400, 2600].forEach((f, i) => hiss(f, t + i * .05, .16, .4, 3)); tone(700, t, .4, .2, 'sawtooth', 90); },
    tangkap: t => hiss(500, t, .08, .3),
    banting: t => { tone(120, t, .35, .6, 'sine', 32); hiss(300, t, .25, .6, .5); },
    hentak: t => { tone(90, t, .25, .5, 'sine', 36); hiss(300, t, .2, .4); }, pohon: t => { tone(70, t, .4, .6, 'sine', 180); hiss(500, t, .4, .6, .5); tone(300, t + .05, .25, .14, 'triangle', 760); }, ledak: t => { hiss(260, t, .7, .9, .4); hiss(1400, t, .25, .5, .5); tone(75, t, .6, .7, 'sine', 24); },
    tali: t => { hiss(1600, t, .32, .35, .7); tone(320, t, .3, .1, 'triangle', 900); }, kait: t => { hiss(2600, t, .07, .6, .6); tone(190, t, .2, .35, 'sine', 70); tone(900, t + .04, .25, .08, 'triangle', 260); },
    tuntas: t => { tone(3400, t, .4, .1, 'triangle', 2900); hiss(6000, t, .12, .35, .8); tone(2100, t + .1, .5, .07, 'sine', 2050); },
    tusuk: t => { tone(2600, t, .5, .12, 'triangle', 5200); tone(3900, t, .6, .06, 'sine', 4300); hiss(5200, t, .18, .4, .8); hiss(900, t + .03, .3, .35, .6); },
    seruduk: t => { hiss(1200, t, .3, .35, .6); tone(140, t, .35, .2, 'sawtooth', 420); }, terbang: t => { tone(220, t, .35, .18, 'sine', 900); hiss(900, t, .3, .25); }, tukik: t => { tone(1100, t, .28, .16, 'sine', 180); hiss(2200, t, .25, .25); }, pusaran: t => { hiss(700, t, .2, .32, .7); tone(260, t, .16, .1, 'triangle', 180); },
    siram: t => { hiss(3200, t, .35, .4, .8); hiss(1500, t + .05, .3, .3, 1.2); }, pusing: t => { tone(1250, t, .5, .22, 'triangle', 1180); tone(1870, t, .4, .1, 'triangle', 1800); }, oleng: t => [0, 1, 2, 3, 4].forEach(n => tone(n % 2 ? 300 : 460, t + n * .11, .13, .16, 'sine', n % 2 ? 460 : 300)), pedas: t => { tone(600, t, .5, .16, 'sawtooth', 1500); hiss(2400, t + .1, .4, .25, 1.5); },
    jelma: t => { tone(70, t, .7, .5, 'sawtooth', 150); tone(48, t + .05, .8, .45, 'sawtooth', 92); hiss(300, t, .6, .5, .6); }, isi: t => { tone(110, t, .6, .2, 'sawtooth', 880); tone(165, t, .6, .14, 'sine', 1320); }, // auman dan mengumpulkan tenaga
    laser: t => { hiss(1800, t, .55, .6, .4); tone(900, t, .55, .3, 'sawtooth', 120); tone(60, t, .6, .6, 'sine', 30); }, kembali: t => hiss(700, t, .25, .25, .6),
    sambung: t => { tone(310, t, .07, .3, 'sine', 180); tone(430, t + .07, .1, .28, 'sine', 240); }, lepas: t => { tone(600, t, .08, .16, 'square', 900); hiss(2600, t, .08, .3); }, // kendang dan lepas
    jatuh: t => { tone(95, t, .18, .35, 'sine', 40); hiss(250, t, .12, .25); },
    jurus: t => tone(330, t, .2, .12, 'square', 660),
    tembak: t => { hiss(1500, t, .18, .25); tone(700, t, .2, .12, 'sawtooth', 240); },
    pantul: t => tone(260, t, .08, .1, 'sine', 420),
    tabrak: t => { hiss(2000, t, .2, .4); tone(400, t, .25, .2, 'square', 100); },
    kosong: t => tone(150, t, .1, .1, 'square', 120),
    gas: t => tone(90, t, .35, .2, 'sawtooth', 240), rem: t => hiss(3200, t, .18, .2, 6), tembok: t => { tone(80, t, .25, .5, 'sine', 35); hiss(500, t, .18, .5, .5); },
    kue: t => hiss(2600, t, .06, .2, 2), klakson: t => [0, .16].forEach(z => { tone(415, t + z, .13, .16, 'square'); tone(523, t + z, .13, .12, 'square'); }),
    pas: t => [988, 1319].forEach((f, i) => tone(f, t + i * .05, .12, .12, 'square')), tangkis: t => { tone(1500, t, .3, .2, 'triangle', 1450); hiss(4000, t, .1, .3, 3); },
    borgol: t => { tone(1900, t, .06, .15, 'square'); tone(1500, t + .08, .08, .15, 'square'); }, minum: t => [420, 520, 640].forEach((f, i) => tone(f, t + i * .09, .08, .16, 'sine', f * 1.4)), habis: t => tone(200, t, .15, .1, 'square', 130), tumpah: t => hiss(1200, t, .3, .3, 1.5),
    pamungkas: t => { tone(180, t, .45, .22, 'sawtooth', 1100); [523, 784, 1047].forEach((f, i) => tone(f, t + .1 + i * .08, .25, .12, 'square')); },
    ronde: t => { tone(440, t, .2, .14, 'square'); tone(587, t + .16, .3, .14, 'square'); },
    mulai: t => { tone(880, t, .5, .22, 'triangle', 860); hiss(5000, t, .4, .12, 4); },
    ko: t => { tone(880, t, .8, .3, 'triangle', 840); tone(1320, t, .7, .15, 'triangle', 1280); tone(110, t, .6, .5, 'sine', 30); },
    waktu: t => { tone(660, t, .3, .2, 'square'); tone(660, t + .35, .5, .2, 'square'); },
    menang: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * .12, i === 5 ? .7 : .16, .16, 'square')),
    kalah: t => [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * .2, .3, .13, 'sawtooth'))
  };
  return { open, music, stop, play(k) { if (on && FX[k] && ctx && ctx.state === 'running') FX[k](ctx.currentTime); }, get on() { return on; }, set on(v) { on = v; } };
})();
