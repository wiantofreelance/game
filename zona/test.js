// Uji aturan tanpa layar: node zona/test.js
const assert = require('assert'), M = require('./map.js'), R = require('./rules.js');
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Hanya lantai dan balkon di dalam gedung; atas rak dan meja memang tidak harus terjangkau
const N = M.build().filter(n => (n.y < .1 || Math.abs(n.y - M.G) < .1 || Math.abs(n.y - M.G2) < .1) && (Math.abs(n.x) < M.HX + .4 || (Math.abs(n.z) < M.RZ && n.y > 1))), top3 = N.filter(n => n.ok && n.y > 6), ok = N.filter(n => n.ok), up = ok.filter(n => n.y > 3.5);
assert(ok.length / N.length > .97, `titik tersambung hanya ${ok.length}/${N.length}`); assert(up.length > 150, 'balkon tidak terjangkau'); assert(top3.length > 40, 'lantai 3 tidak terjangkau ' + top3.length);
for (const t of [0, 1]) for (const [x, z] of M.SPAWN[t]) { for (const [name, to] of [['jembatan', { x: 0, y: M.G, z: 0 }], ['lantai 3', { x: 6, y: M.G2, z: 9 }], ['lantai 3 seberang', { x: -6, y: M.G2, z: -9 }], ['lantai 1', { x: 0, y: 0, z: 4 }]]) { const p = M.path({ x, y: M.G, z }, to); assert(p.length > 5, name + ' tidak terjangkau dari ruang mulai'); } }
for (const n of ok) assert(N.some(m => m.ok && Math.abs(m.x + n.x) < .1 && Math.abs(m.z + n.z) < .1 && Math.abs(m.y - n.y) < .1), `denah tidak simetris di ${n.x},${n.y},${n.z}`);
let wins = [0, 0, 0], kills = 0, heads = 0, still = 0, secs = 0;
for (let g = 0; g < 8; g++) {
  const m = new R.Match({ solo: false, level: 'sedang', rand: seeded(g + 1) }), last = m.men.map(k => [k.x, k.z, 0]);
  while (!m.over) {
    m.step(); for (const e of m.ev) if (e.k === 'mati') { kills++; heads += e.head; } m.ev = [];
    for (const k of m.men) { assert(Number.isFinite(k.x + k.y + k.z + k.yaw + k.pitch)); assert(Math.abs(k.x) < 27 && Math.abs(k.z) < 11 && k.y > -.01 && k.y < 9.2, `${k.name} keluar map ${k.x},${k.y},${k.z}`); const l = last[k.id]; if (Math.hypot(k.x - l[0], k.z - l[1]) > .6 || k.hp <= 0 || k.ai.foe) { l[0] = k.x; l[1] = k.z; l[2] = 0; } else if ((l[2] += R.DT) > 4) { still++; l[2] = 0; } }
  }
  secs += m.time; wins[m.over.win < 0 ? 2 : m.over.win]++;
}
console.log({ titik: ok.length, balkon: up.length, menang: wins, killPerMenit: +(kills / secs * 60).toFixed(1), kepala: heads, macet: still });
assert(kills > 60, 'bot jarang bertemu'); assert(still < 12, 'bot sering macet');
// Pemain: lompat ke meja, naik tangga, menembak kepala
const m = new R.Match({ rand: seeded(5) }), me = m.me, foe = m.men.find(k => k.team); m.men.forEach(k => { if (k !== me) k.hp = 0, k.dead = 999; });
Object.assign(me, { x: 12, y: 0, z: 6.8 }); for (let i = 0; i < 160; i++) m.step({ 0: { mx: 0, mz: 1, yaw: Math.PI / 2, pitch: 0 } }); assert(me.y > 3.5, 'tangga tidak bisa dinaiki ' + me.y);
Object.assign(foe, { hp: 100, x: 0, y: 3.6, z: 8.8, duck: 0, safe: 0, bot: false }); Object.assign(me, { x: 6, y: 3.6, z: 8.8, vx: 0, vz: 0, ads: 1 }); for (let i = 0; i < 40 && foe.hp > 0; i++) m.step({ 0: { mx: 0, mz: 0, yaw: Math.PI / 2, pitch: Math.atan2(.02, 6), ads: true, fire: true } }); assert(foe.hp <= 0 && m.score[0] === 1, 'tembakan kepala tidak kena');
// Senjata dan granat
const duel = (gun, d, opt = {}) => { const g = new R.Match({ rand: seeded(9), main: gun }), a = g.me, b = g.men.find(k => k.team); g.men.forEach(k => { if (k !== a && k !== b) k.hp = 0, k.dead = 999; }); b.bot = false; Object.assign(a, { x: d / 2, y: 3.6, z: 9.2, yaw: Math.PI / 2, ads: 1, safe: 0 }); Object.assign(b, { x: -d / 2, y: 3.6, z: 9.2, safe: 0 }); return { g, a, b, run(n, i) { for (let j = 0; j < n; j++) g.step({ 0: { mx: 0, mz: 0, yaw: Math.PI / 2, pitch: Math.atan2(-.42, d), ads: true, ...i(j) } }); }, ...opt }; };
{ const t = duel(3, 3); t.run(1, () => ({ fire: true })); assert(t.b.hp <= 0, 'shotgun dekat harus menjatuhkan ' + t.b.hp); }
{ const t = duel(3, 15); t.run(1, () => ({ fire: true })); assert(t.b.hp > 60, 'shotgun jauh terlalu kuat ' + t.b.hp); t.run(95, () => ({ reload: true })); assert.equal(t.a.ammo[3], 7, 'isi satu per satu'); }
{ const t = duel(4, 15); t.run(1, () => ({ fire: true })); assert(t.b.hp <= 0, 'sniper ke badan harus menjatuhkan'); t.run(30, () => ({ fire: true })); assert.equal(t.a.ammo[4], 4, 'sniper menembak terlalu cepat'); }
{ const t = duel(0, 14), z = t.b.z; t.run(200, j => ({ nade: j < 5, pitch: .02 })); assert.equal(t.a.nade, 0); assert.equal(t.g.nades.length, 0); assert(t.g.ev.some(e => e.k === 'ledak'), 'granat tidak meledak'); void z; }
{ const t = duel(0, 14); t.g.nades.push({ x: -5.5, y: 3.7, z: 9.2, vx: 0, vy: 0, vz: 0, t: .02, by: 0 }); t.run(3, () => ({})); assert(t.b.hp < 40 && t.a.hp === 100, 'ledakan dekat ' + t.b.hp); }
{ const t = duel(0, 14); t.g.nades.push({ x: -7, y: .2, z: 9.2, vx: 0, vy: 0, vz: 0, t: .02, by: 0 }); t.run(3, () => ({})); assert.equal(t.b.hp, 100, 'lantai balkon harus menahan ledakan'); }
{ const g = new R.Match({ rand: seeded(3) }), a = g.me; a.safe = 0; g.nades.push({ x: a.x, y: M.G + .2, z: a.z + .5, vx: 0, vy: 0, vz: 0, t: .01, by: 0 }); g.step({}); assert(a.hp <= 0 && a.kills === 0 && g.score[0] === 0, 'granat sendiri tidak boleh menambah skor'); }
// Mode bebas, dan sumbangan tiap senjata
const by = {}; let free = 0; for (let g = 0; g < 4; g++) { const m = new R.Match({ solo: false, mode: 'bebas', rand: seeded(g + 40) }); while (!m.over) { m.step(); for (const e of m.ev) if (e.k === 'mati') { const n = e.gun < 0 ? 'granat' : R.GUNS[e.gun].short; by[n] = (by[n] || 0) + 1; free++; } m.ev = []; for (const k of m.men) assert(Math.abs(k.x) < 27 && Math.abs(k.z) < 11 && k.y > -.01 && Number.isFinite(k.x + k.yaw)); } assert.equal(m.score.length, 6); if (m.over.win >= 0) assert.equal(m.score[m.over.win], Math.max(...m.score)); }
console.log('mode bebas', free, by); assert(free > 60);
console.log('Semua tes lulus.');
// Semua suara harus bisa dipanggil tanpa error
{ const P = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === 'state' ? 'running' : k === 'currentTime' ? 1 : k === 'sampleRate' ? 100 : k === 'getChannelData' ? () => new Float32Array(200) : P(), apply: () => P(), construct: () => P(), set: () => true }); global.window = { AudioContext: P() }; global.RULES = R; const src = require('fs').readFileSync(__dirname + '/sound.js', 'utf8'), S = new Function(src + ';return SOUND')(); S.init(); const at = { x: 3, y: 0, z: 2 }; for (const p of [null, at]) { for (let g = 0; g < R.GUNS.length; g++) { S.play('tembak', p, g); S.play('isi', p, g); } S.play('langkah', p, true); S.play('lempar', p); } S.play('ledak', at); S.play('pantul', at, 4); S.play('benda', at, true); S.play('benda', at, false); for (const n of ['mendarat', 'kosong', 'ganti', 'roboh', 'luka', 'mati', 'tombol']) S.play(n); S.play('kena', true); S.play('selesai', true); S.play('selesai', false); console.log('suara lengkap'); }
// Pisau, granat di tangan, dan assist
{ const t = duel(0, 1.5); t.b.yaw = -Math.PI / 2; t.run(30, () => ({ gun: 5, fire: true })); assert(t.b.hp <= 41 && t.b.hp > 0, 'pisau dari depan ' + t.b.hp); t.b.yaw = t.a.yaw; t.b.hp = 100; t.run(36, () => ({ fire: true })); assert(t.b.hp <= 0, 'pisau dari belakang'); }
{ const t = duel(0, 5); t.run(60, () => ({ gun: 5, fire: true })); assert.equal(t.b.hp, 100, 'pisau terlalu panjang'); }
{ const t = duel(0, 14); t.run(1, () => ({ gun: 6 })); assert.equal(t.a.gun, 6); t.run(30, () => ({})); t.run(2, () => ({ fire: true })); assert.equal(t.a.nade, 0); assert.equal(t.g.nades.length, 1); t.run(60, () => ({})); assert.equal(t.a.gun, 0, 'kembali ke senjata utama'); t.run(5, () => ({ gun: 6 })); assert.equal(t.a.gun, 0, 'granat habis tidak bisa dipilih'); }
{ const t = duel(0, 6), c = t.g.men.find(k => k.team === t.a.team && k !== t.a); t.g.hurt(t.b, c, 40, 'badan'); t.g.hurt(t.b, t.a, 90, 'badan'); assert.equal(c.assists, 1); assert.equal(t.a.assists, 0); assert.equal(t.a.kills, 1); }
