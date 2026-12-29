// Jalankan: node test.js
require('./rules.js');
const assert = require('assert');
const { song, Player, Bot, ROUNDS, flip, WINDOW, TEMPO } = JOGET;
const want = a => a.red ? flip(a.d) : a.d;
// Memainkan satu ronde: semua panah lalu JOGET dengan selisih d detik.
function play(p, R, d = 0, skip = 0) {
  p.tick(R.start + .01);
  R.arrows.slice(0, R.arrows.length - skip).forEach((a, i) => assert.strictEqual(p.press(want(a), R.start + .1 + i * .1).k, 'panah'));
  return p.hit(R.hit + d);
}
for (let seed = 1; seed <= 300; seed++) for (let tempo = 0; tempo < TEMPO.length; tempo++) {
  const s = song(seed, tempo);
  assert.deepStrictEqual(s, song(seed, tempo));
  assert.strictEqual(s.rounds.length, ROUNDS);
  const p = new Player(s);
  for (const R of s.rounds) assert.strictEqual(play(p, R).g, 0);
  assert.strictEqual(p.score, s.max); assert.strictEqual(p.best, ROUNDS);
  assert(s.rounds.slice(0, 12).every(R => R.arrows.every(a => !a.red)) && s.rounds[13].arrows.some(a => a.red));
}
{ // Pilihan tanpa panah merah: deretannya bersih dan nilai maksimumnya tetap sama.
  const x = song(7, 1, false); assert(x.rounds.every(R => R.arrows.every(a => !a.red))); assert.strictEqual(x.max, song(7, 1).max);
}
{ // Tempo lagu sendiri: deretan panah dan nilainya sama, hanya jaraknya yang berubah.
  const x = song(7, 1, true, 85.5); assert.deepStrictEqual(x.rounds.map(R => R.arrows), song(7, 1).rounds.map(R => R.arrows)); assert.strictEqual(x.max, song(7, 1).max);
  assert(Math.abs(x.len - 160 * 60 / 85.5) < 1e-6);
}
const s = song(7, 1), R = s.rounds[0], one = (d, skip) => play(new Player(s), R, d, skip);
assert.deepStrictEqual([0, .09, -.15, .24, -.4].map(d => one(d).g), [0, 1, 2, 3, 4]);
assert.strictEqual(one(-.4).why, 'cepat'); assert.strictEqual(one(0, 1).why, 'kurang');
assert.strictEqual(new Player(s).hit(R.start + .1).k, 'diam'); // tertekan jauh sebelum waktunya
{ // Salah panah mengulang deretan dari awal, lalu masih bisa diselesaikan.
  const p = new Player(s); p.press(want(R.arrows[0]), .1);
  assert.strictEqual(p.press((want(R.arrows[1]) + 1) % 4, .2).k, 'ulang'); assert.strictEqual(p.typed, 0);
  assert.strictEqual(play(p, R).g, 0);
}
{ // Panah merah harus dibalik.
  const M = s.rounds[13], p = new Player(s); p.tick(M.start + .01); let i = M.arrows.findIndex(a => a.red);
  M.arrows.slice(0, i).forEach(a => p.press(want(a), M.start + .1));
  assert.strictEqual(p.press(M.arrows[i].d, M.start + .2).k, 'ulang');
}
{ // Diam saja: semua Miss dan skor 0. Setelah dinilai, tekan lagi tidak dihitung.
  const p = new Player(s); p.tick(s.len); assert.strictEqual(p.count[4], ROUNDS); assert.strictEqual(p.score, 0);
  const q = new Player(s); play(q, R); assert.strictEqual(q.hit(R.hit + WINDOW[0] + .01).k, 'diam'); assert.strictEqual(q.now, 1);
}
const avg = skill => { let x = 0; for (let i = 0; i < 300; i++) { const b = new Bot(s, skill); for (let t = 0; t < s.len; t += .1) b.tick(t); assert.strictEqual(b.p.now, ROUNDS); x += b.p.score / s.max; } return +(x / 300).toFixed(2); };
console.log('Semua tes lulus.', { detik: TEMPO.map((_, i) => Math.round(song(1, i).len)), bot: [.95, .7, .45].map(avg) });
