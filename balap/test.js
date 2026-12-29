// Jalankan: node test.js, atau per bagian supaya bisa bersamaan: node test.js 0 sampai 4 (map) dan node test.js umum
require('./rules.js');
const assert = require('assert');
const { Track, Race, TRACKS, W, WALL, LAPS, STEP, ITEMS, draw, rng, wrap } = BALAP;
const info = {}, part = process.argv[2];
assert.strictEqual(TRACKS.length, 5); assert.strictEqual(BALAP.CHARS.length, 8);
TRACKS.forEach((def, ti) => {
  if (part && part !== String(ti)) return;
  const T = new Track(def);
  let radius = Infinity, apart = Infinity;
  T.pt.forEach((p, i) => {
    radius = Math.min(radius, T.ds * 6 / Math.abs(wrap(T.at((i + 3) * T.ds).a - T.at((i - 3) * T.ds).a)));
    T.pt.forEach((q, j) => { if (Math.abs(T.gap(i * T.ds, j * T.ds)) > 70) apart = Math.min(apart, Math.hypot(p.x - q.x, p.z - q.z)); });
    const l = T.locate(...Object.values(T.at(i * T.ds, 5)).slice(0, 2), i * T.ds); assert(Math.abs(l.lat - 5) < .4 && Math.abs(T.gap(l.s, i * T.ds)) < 1.5, 'lokasi cocok');
  });
  assert(radius > WALL + 1, `tikungan terlalu tajam: ${radius}`); assert(apart > WALL * 2 + 4, `jalan terlalu berdekatan: ${apart}`);

  const times = [], used = {}, hits = {}; let off = 0, ticks = 0, drifts = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const list = [1, 2, 3, 4, 5, 6].map(id => ({ id, name: 'B' + id, char: id - 1, car: id - 1, bot: true })), R = new Race({ track: ti, list, mine: [1, 2, 3, 4, 5, 6], seed });
    while (R.karts.some(k => k.fin === null) && R.time < 300) {
      R.step({}); ticks += 6;
      for (const k of R.karts) { assert(Number.isFinite(k.x + k.z + k.v + k.p) && Math.abs(k.lat) <= WALL + .01); if (Math.abs(k.lat) > W + 1) off++; }
      for (const e of R.ev.splice(0)) { if (e.k === 'use') used[e.it] = (used[e.it] || 0) + 1; if (e.k === 'hit') hits[e.it] = (hits[e.it] || 0) + 1; if (e.k === 'ngebut') drifts++; }
    }
    assert(R.karts.every(k => k.fin !== null), 'semua bot harus finis'); times.push(...R.karts.map(k => k.fin));
  }
  assert(off / ticks < .08, 'bot terlalu sering keluar jalan: ' + off / ticks);
  Object.keys(ITEMS).forEach(k => assert(used[k], 'item terpakai: ' + k)); ['pisang', 'sandal', 'telolet', 'angsa'].forEach(k => assert(hits[k], 'item bisa mengenai: ' + k));
  info[def.name] = { panjang: Math.round(T.len), radius: +radius.toFixed(1), jarak: +apart.toFixed(1), tercepat: Math.min(...times), terlama: Math.max(...times), keluar: +(off / ticks).toFixed(3), drifts, used, hits };
});

if (part && part !== 'umum') { console.log('Tes map lulus.'); console.dir(info, { depth: 4 }); process.exit(); }

// Tanpa menyentuh setir tidak boleh menang, dan pagar tidak boleh menjebak.
const one = (inp, secs) => { const R = new Race({ track: 0, list: [{ id: 1, char: 0, car: 0 }], mine: [1] }); while (R.time < secs) R.step({ 1: typeof inp === 'function' ? inp(R) : inp }); return R.karts[0]; };
assert(one({}, 60).p < LAPS * 1000);
assert(one({ steer: 1 }, 20).p < 200);
assert(one({ brake: true }, 10).p < 0, 'rem ditahan berarti mundur');
// Dorongan drift: lepas terlalu cepat tidak dapat apa-apa.
const drift = hold => { const k = one(R => R.time < 1.6 ? {} : { steer: 1, drift: R.time < 1.6 + hold }, 1.6 + hold + .05); return k.boost; };
assert.strictEqual(drift(.3), 0); assert(drift(.95) > .4);
// Pemimpin tidak pernah mendapat angsa.
const r = rng(5); for (let i = 0; i < 2000; i++) assert(draw(0, 6, r) !== 'angsa');

// Dua HP: masing-masing menghitung kendaraannya sendiri, kabar terlambat 0,2 detik.
const list = [{ id: 1, char: 0, car: 0 }, { id: 2, char: 1, car: 1 }, { id: 3, char: 2, car: 2, bot: true }];
const A = new Race({ track: 0, list, mine: [1, 3], seed: 1 }), B = new Race({ track: 0, list, mine: [2], seed: 2 }), wire = [];
A.kart(1).auto = B.kart(2).auto = true; let worst = 0;
for (let f = 0; f < 60 * 200; f++) {
  for (const [me, he, all] of [[A, B, true], [B, A, false]]) {
    me.step({});
    if (f % 8 === 0) { const s = JSON.stringify(me.pack(all)); wire.push([f + 12, () => he.take(JSON.parse(s))]); }
    for (const e of me.out.splice(0)) { const s = JSON.stringify(e); wire.push([f + 12, () => he.apply(JSON.parse(s))]); }
  }
  while (wire.length && wire[0][0] <= f) wire.shift()[1]();
  if (f > 600 && A.kart(1).fin === null) worst = Math.max(worst, Math.abs(A.kart(1).p - B.kart(1).p));
}
assert(A.karts.every(k => k.fin !== null)); assert.deepStrictEqual(A.order().map(k => k.id), B.order().map(k => k.id), 'urutan finis sama di dua HP');
assert(worst < 14, 'beda posisi terlalu jauh: ' + worst);
A.take([[2, NaN, 0, 0, 0, 0, 0, 0, 0], 'x', null, [2]]); A.take('rusak');
A.adopt(2); assert(A.kart(2).own && A.kart(2).auto);
console.log('Semua tes lulus.'); console.dir({ ...info, 'beda posisi antar-HP': +worst.toFixed(1) + ' m' }, { depth: 4 });
