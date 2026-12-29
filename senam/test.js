// Jalankan: node test.js
require('./rules.js');
const assert = require('assert');
const { course, Player, Bot, ROUNDS } = SENAM;
function run(c, plan) {
  const p = new Player(c), out = [];
  const step = t => { for (let d; (d = p.tick(t));) out.push(d); };
  for (const R of c.rounds) for (const a of plan(R)) { step(a.t); p.press(a.lane, a.t); }
  step(c.len + 1);
  return { p, out };
}
let bots = 0, even = 0, seeds = 300;
for (let seed = 1; seed <= seeds; seed++) {
  const c = course(seed);
  assert.deepStrictEqual(c, course(seed), 'kedua pemain harus mendapat contoh yang sama');
  assert.strictEqual(c.rounds.length, ROUNDS);
  for (const R of c.rounds) {
    const gaps = R.notes.slice(1).map((n, i) => +((n.at - R.notes[i].at) / R.beat).toFixed(2));
    assert(R.notes[0].at === 0 && new Set(gaps).size > 1 && Math.min(...gaps) >= .5, 'jeda harus bervariasi');
    assert(R.notes.every(n => n.at < 4 * R.beat && [0, 1, 2].includes(n.lane)));
    if (R.fake) assert(!R.notes.some(n => Math.abs(n.at - R.fake.at) < .001), 'jebakan tidak menimpa gerakan asli');
    assert(R.to < R.end && R.from > R.start);
  }
  const copy = (R, f = x => x) => R.notes.map((n, i) => ({ t: R.resp + f(n.at, i, R), lane: n.lane }));
  const lv = plan => run(c, plan).p.lv;

  assert.strictEqual(lv(R => copy(R)), ROUNDS, 'tiruan persis selalu berhasil');
  assert.strictEqual(lv(R => copy(R, x => x + .2)), ROUNDS, 'mulai sedikit telat tetapi jedanya sama tetap berhasil');
  assert.strictEqual(lv(R => copy(R, (x, i) => x + (i % 2 ? .1 : 0))), ROUNDS, 'meleset kecil masih diterima');
  assert.strictEqual(lv(R => copy(R, (x, i) => x + (i === 1 ? .2 : 0))), 0, 'satu jeda salah berarti gagal');
  assert.strictEqual(lv(R => copy(R).map((a, i) => i === 1 ? { ...a, lane: (a.lane + 1) % 3 } : a)), 0, 'satu gerakan salah berarti gagal');
  assert.strictEqual(lv(R => copy(R).slice(0, -1)), 0, 'gerakan kurang berarti gagal');
  assert.strictEqual(lv(R => [...copy(R), { t: R.to - .02, lane: 0 }]), 0, 'gerakan lebih berarti gagal');
  assert.strictEqual(lv(() => []), 0);
  // Urutan benar tetapi ditekan rata tanpa meniru jedanya.
  even += lv(R => R.notes.map((n, i) => ({ t: R.resp + i * R.beat, lane: n.lane })));

  const why = run(c, R => copy(R, (x, i) => i ? x - .2 : x)).out[0], slow = run(c, R => copy(R, (x, i) => i ? x + .2 : x)).out[0];
  assert.deepStrictEqual([why.why, why.where, slow.why], ['cepat', 2, 'lambat']);
  const early = new Player(c);
  assert.strictEqual(early.press(0, c.rounds[0].start + .1).k, 'tunggu');
  assert.strictEqual(early.st[0].fail, null, 'menekan saat contoh tidak menghukum');

  const b = new Bot(c);
  for (let t = -1; t < c.len + 1; t += 1 / 60) b.tick(t);
  bots += b.p.lv;
}
assert(even / seeds < 1, 'tekanan rata tidak boleh berhasil: ' + even / seeds);
console.log('Semua tes lulus.', { panjang: Math.round(course(1).len) + ' detik', 'rata-rata bot': +(bots / seeds).toFixed(1), 'tekan rata': +(even / seeds).toFixed(2) });
