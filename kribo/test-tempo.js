// Jalankan: node test-tempo.js. Lagu buatan dengan tempo dan ketukan yang sudah diketahui.
require('./tempo.js');
const assert = require('assert'), SR = 11025;
function make(bpm, at, sec, { hat = 1, noise = .02 } = {}) { // bas di ketukan 1 dan 3, senar di 2 dan 4, desis di antaranya
  const x = new Float32Array(sec * SR), b = 60 / bpm, rnd = () => Math.random() * 2 - 1;
  const add = (t, len, fn) => { const i0 = Math.round(t * SR); for (let i = 0; i < len * SR; i++) if (i0 + i < x.length) x[i0 + i] += fn(i / SR); };
  for (let k = 0; at + k * b < sec - 1; k++) {
    const t = at + k * b, loud = t > sec * .45 ? 1 : .5;
    if (k % 2 === 0) add(t, .18, u => loud * (k % 4 ? .75 : 1) * Math.sin(2 * Math.PI * 62 * u) * Math.exp(-u * 18)); else add(t, .12, u => loud * .6 * rnd() * Math.exp(-u * 30));
    add(t + b / 2, .04, u => .25 * hat * rnd() * Math.exp(-u * 90));
  }
  for (let i = 0; i < x.length; i++) x[i] += noise * rnd();
  return x;
}
(async () => {
  const off = [];
  for (const [bpm, at] of [[128, .37], [93.5, 1.2], [100, 5.01], [116.3, .8], [140, 2.345], [170, .9], [182, .45]]) {
    const x = make(bpm, at, 200), r = await LAGU.analyse(x, SR), g = bpm > 145 ? bpm / 2 : bpm, b = 60 / g;
    assert(Math.abs(r.bpm - g) < .03, `${bpm} terbaca ${r.bpm}`); assert(r.steady > .95);
    const e = ((r.starts[0] - at) / b % 1 + 1.5) % 1 - .5; off.push(Math.round(e * b * 1000)); // selisih ke ketukan terdekat, ms
    if (bpm < 145) assert(Math.abs(((r.starts[0] - at) / (2 * b) + 100.5) % 1 - .5) < .1, 'ketukan bas harus jadi ketukan pertama');
    assert(r.starts[1] > 60 || r.dur - r.len < 90, 'bagian ramai ada di belakang'); assert(r.starts[1] + r.len < r.dur + 1);
    const y = new Float32Array(x.length); y.set(x.subarray(0, x.length - 441), 441); // digeser 40 ms seperti pembaca file lain
    assert(Math.abs(await LAGU.align(y, SR, r.bpm, r.starts[0]) - .04) < .012); assert.strictEqual(await LAGU.align(x, SR, r.bpm, r.starts[1]), 0);
  }
  console.log('selisih ketukan (ms):', off.join(' ')); assert(off.every(e => Math.abs(e) <= 15));
  assert.strictEqual(await LAGU.analyse(new Float32Array(SR * 20), SR), null); // terlalu pendek
  assert.deepStrictEqual([...LAGU.shrink([Float32Array.of(1, 1, 1, 1, 0, 0, 0, 0), new Float32Array(8)], 44100).x], [.5, 0]);
  console.log('Semua tes tempo lulus.');
})().catch(e => { console.error(e); process.exit(1); });
