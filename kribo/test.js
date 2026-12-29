// Jalankan: node test.js
require('./rules.js');
const assert = require('assert');
const { chart, Player, Bot, LEN, OKE } = KRIBO;
const run = (c, fn) => { const p = new Player(c); fn(p); p.tick(LEN + 1); return p; };
const avg = {};
const add = (k, v) => (avg[k] = (avg[k] || 0) + v / 200);

for (let seed = 1; seed <= 200; seed++) {
  const c = chart(seed), again = chart(seed);
  assert.deepStrictEqual(c, again, 'kedua pemain harus mendapat gerakan yang sama');
  c.notes.forEach((n, i) => {
    assert(n.t >= 0 && n.t < LEN && [0, 1, 2].includes(n.lane));
    assert(!c.zones.some(z => n.t >= z.from && n.t < z.to), 'tidak ada gerakan di bagian sasak');
    if (i) assert(n.t > c.notes[i - 1].t);
  });

  const perfect = run(c, p => c.notes.forEach(n => assert.strictEqual(p.press(n.lane, n.t).k, 'pas')));
  assert.strictEqual(perfect.best, c.notes.length);
  assert.strictEqual(perfect.salah, 0);

  const late = run(c, p => c.notes.forEach(n => assert.strictEqual(p.press(n.lane, n.t + .1).k, 'oke')));
  const wrong = run(c, p => c.notes.forEach(n => assert.strictEqual(p.press((n.lane + 1) % 3, n.t).k === 'pas', false)));
  const idle = run(c, () => {});
  assert.strictEqual(idle.salah, c.notes.length);
  assert.strictEqual(idle.h, 10);

  // Menekan semua tombol tanpa melihat tidak boleh menang.
  const spam = run(c, p => { for (let t = 0, i = 0; t < LEN; t += .08) p.press(i++ % 3, t); });
  const bot = new Bot(c);
  for (let t = -2; t < LEN + 1; t += 1 / 60) bot.tick(t);
  assert(spam.h < bot.p.h, `spam ${spam.h} mengalahkan bot ${bot.p.h}`);
  assert(perfect.h > bot.p.h && perfect.h > late.h);

  // Batas waktu
  const n = c.notes[0], p = new Player(c);
  assert.strictEqual(p.tick(n.t + OKE - .001), 0);
  assert.strictEqual(p.tick(n.t + OKE + .001), 1);

  add('gerakan', c.notes.length); add('sempurna', perfect.h); add('telat', late.h); add('bot', bot.p.h); add('spam', spam.h); add('salah', wrong.h);
}
for (const k in avg) avg[k] = Math.round(avg[k]);
console.log('Semua tes lulus. Rata-rata tinggi (cm):', avg);
