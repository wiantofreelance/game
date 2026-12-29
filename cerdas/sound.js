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
  const TUNES = {
    siap: () => { note(523, 0, .14); note(659, .14, .2); },
    mulai: () => note(988, 0, .28),
    pilih: () => note(700, 0, .08, 'square', .07),
    detik: () => note(1250, 0, .05, 'square', .05),
    benar: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .08, .3)),
    salah: () => { note(196, 0, .22, 'sawtooth', .09); note(147, .18, .4, 'sawtooth', .09); },
    menang: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => note(f, i * .13, .34))
  };
  function play(n) { if (S.on && ctx && ctx.state === 'running') TUNES[n](); }
  root.SOUND = S;
})(globalThis);
