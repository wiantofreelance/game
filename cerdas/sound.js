/* Semua bunyi dibuat langsung di browser, tanpa file rekaman. */
(function (root) {
  'use strict';
  let ctx = null;
  const S = { on: true, open, play };
  function open() {
    try { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* tanpa suara */ }
  }
  function note(f, at, len, type = 'triangle', vol = .16) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
  }
  // Desis untuk tepuk tangan, genderang, dan tomat pecah.
  function hiss(at, len, freq, vol) {
    const t = ctx.currentTime + at, n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(ctx.destination); s.start(t);
  }
  const claps = n => { for (let i = 0; i < n; i++) hiss(.25 + Math.random() * 1.3, .05, 900 + Math.random() * 900, .22); };
  const TUNES = {
    detak: () => note(110, 0, .13, 'sine', .16),
    putar: () => { for (let i = 0; i < 9; i++) note(420 + i % 3 * 90, i * .1, .05, 'square', .035); note(880, .95, .25); },
    genderang: () => { for (let i = 0; i < 14; i++) hiss(i * .055, .06, 240, .12 + i * .02); },
    lempar: () => { for (let i = 0; i < 6; i++) note(300 + i * 90, i * .05, .07, 'sine', .08); hiss(.62, .25, 500, .8); },
    lap: () => hiss(0, .12, 1800, .3),
    jurus: () => [440, 660, 880].forEach((f, i) => note(f, i * .06, .16, 'square', .05)),
    celetuk: () => { note(620, 0, .06, 'sine', .1); note(860, .06, .09, 'sine', .1); },
    siap: () => { note(523, 0, .14); note(659, .14, .2); },
    mulai: () => note(988, 0, .28),
    pilih: () => note(700, 0, .08, 'square', .07),
    detik: () => note(1250, 0, .05, 'square', .05),
    benar: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .08, .3)) || claps(26),
    salah: () => { note(196, 0, .22, 'sawtooth', .09); note(147, .18, .4, 'sawtooth', .09); },
    menang: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => note(f, i * .13, .34)) || claps(60)
  };
  function play(n) { if (S.on && ctx && ctx.state === 'running') TUNES[n](); }
  root.SOUND = S;
})(globalThis);
