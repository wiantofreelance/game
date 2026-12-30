// Jalankan: node test-papan.js
const assert = require('assert');
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, v) };
require('./papan.js');
const a = PAPAN.create('a', 'Nilai'), b = PAPAN.create('b', 'Nilai');
const r = a.record([{ name: 'Budi', score: 900, win: true }, { name: 'Ani', score: 300, win: false }]);
assert.strictEqual(a.record([{ name: 'Budi', score: 1, win: true }]), null); // sendirian tidak dicatat
b.record([{ name: 'ani', score: 500, win: true }, { name: 'BUDI', score: 100, win: false }]);
b.record([{ name: 'Ani', score: 50, win: false }, { name: 'Ani', score: 70, win: true }]); // nama kembar dipisah
a.share(m => b.merge(m.recs)); b.share(m => a.merge(m.recs)); a.share(m => assert.strictEqual(b.merge(m.recs).length, 0)); // digabung sekali saja
assert.deepStrictEqual(PAPAN.rows(a.all()), PAPAN.rows(b.all()));
assert.deepStrictEqual(PAPAN.rows([r]).map(x => [x.name, x.wins, x.games, x.best]), [['Budi', 1, 1, 900], ['Ani', 0, 1, 300]]);
assert.strictEqual(PAPAN.rows(a.all()).find(x => x.name.toLowerCase() === 'ani').games, 3);
for (const bad of [null, {}, { id: 'abc', at: 1, p: [] }, { ...r, id: '<b>' }, { ...r, p: [{ n: 'x', s: -1, w: 0 }, { n: 'y', s: 1, w: 0 }] }, { ...r, p: [{ n: 'x', s: 1, w: 9 }, { n: 'y', s: 1, w: 0 }] }]) assert.strictEqual(PAPAN.clean(bad), null);
mem.set('a', '{rusak'); assert(Array.isArray(a.all()));
const c = PAPAN.create('c', 'x'); for (let i = 0; i < 1600; i++) if (i % 400 === 0) c.merge(Array.from({ length: 400 }, (_, k) => ({ ...r, id: `id-${i + k}`, at: i + k })));
assert.strictEqual(c.all().length, 1500);
console.log('Semua tes leaderboard lulus.');
