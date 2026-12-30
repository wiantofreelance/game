// Jalankan: node test.js
require('./bank2.js');
require('./bank3.js');
require('./bank.js');
const assert = require('assert');
const { all, cats, pick, options } = BANK;
const bad = [];
const ids = new Map(), text = new Map();
for (const q of all) {
  if (![1, 2, 3].includes(q.l) || !q.q || !q.a) bad.push(['rusak', q.q]);
  if (ids.has(q.id)) bad.push(['id kembar', q.q, ids.get(q.id)]);
  ids.set(q.id, q.q);
  const t = q.q + '|' + q.a;
  if (text.has(t)) bad.push(['soal kembar', q.q]);
  text.set(t, 1);
  if (!q.year && (q.pool.length < 3 || new Set(q.pool).size !== q.pool.length || q.pool.includes(q.a) || q.pool.some(x => !x))) bad.push(['pengecoh', q.q, q.pool]);
  if (/undefined|NaN|#/.test(q.q + q.a) && q.a !== '=') bad.push(['templat', q.q]);
  for (let i = 0; i < 5; i++) { const o = options(q); if (o.length !== 4 || new Set(o).size !== 4 || !o.includes(q.a)) bad.push(['pilihan', q.q, o]); }
}
if (bad.length) { console.log(bad.length, JSON.stringify(bad.slice(0, 12)).slice(0, 2500)); process.exit(1); }
assert(all.length > 1000);
// Main terus sampai habis: tidak ada soal yang berulang selama masih ada stok.
const used = new Set(); let games = 0;
for (;;) {
  const { list, reset } = pick(15, '', used);
  assert.strictEqual(list.length, 15);
  if (reset.length) break;
  for (const q of list) { assert(!used.has(q.id), 'berulang'); used.add(q.id); }
  assert(list.every((q, i) => !i || q.l >= list[i - 1].l));
  games++;
}
// Tujuh kuis campuran pertama masing-masing memuat soal titipan.
{ const u = new Set(); for (let i = 0; i < 7; i++) { const { list } = pick(10, '', u); assert(list.length === 10 && new Set(list).size === 10 && list.some(q => q.c === 'Murni Teguh')); list.forEach(q => u.add(q.id)); } }
for (const c of cats) for (const n of [10, 15, 20]) { const { list } = pick(n, c, new Set()); assert(list.length === n, `${c} ${n}: ${list.length}`); }
// Penilaian.
require('./rules.js');
assert.deepStrictEqual([1, 2, 3].map(l => KUIS.points(l, 0)), [100, 200, 300]);
assert.deepStrictEqual([1, 2, 3].map(l => KUIS.points(l, 1e9)), [50, 100, 150]);
{
  const r = KUIS.score(3, 2, [{ id: 1, k: 2, ms: 10000 }, { id: 2, k: 2, ms: 5000 }, { id: 3, k: 0, ms: 100 }]);
  assert.deepStrictEqual(r.map(x => x.pts), [225, 323, 0]); // salah tetap 0 walau paling cepat
  assert.deepStrictEqual(r.map(x => x.fast), [false, true, false]);
  assert.deepStrictEqual(KUIS.score(3, 2, [{ id: 1, k: 2, ms: 10000, x2: true }, { id: 2, k: 0, ms: 5, x2: true }]).map(x => x.pts), [570, 0]); // dobel: 2 x (225 + 60)
  assert(KUIS.score(1, 0, [{ id: 1, k: 1, ms: 5 }]).every(x => x.pts === 0));
}
const by = k => all.reduce((m, q) => (m[q[k]] = (m[q[k]] || 0) + 1, m), {});
console.log('Semua tes lulus.', all.length, 'soal,', games, 'permainan berisi 15 soal tanpa ulangan.', by('l'), by('c'));
