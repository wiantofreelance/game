// Uji aturan tanpa layar: node zona/test.js
const assert = require('assert'), M = require('./map.js'), R = require('./rules.js');
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Hanya lantai dan balkon di dalam gedung; atas rak dan meja memang tidak harus terjangkau
// Tanpa pilihan, semua bagian dijalankan bersamaan supaya cepat selesai
const PART = process.argv[2]; if (!PART) { const { spawn } = require('child_process'); for (const p of ['denah', 'bot', 'pemain', 'bebas']) spawn(process.execPath, [__filename, p], { stdio: 'inherit' }).on('exit', c => { if (c) process.exitCode = 1; }); return; }
if (PART === 'denah') {
const air = n => M.AIR.some(r => n.x > r[0] && n.x < r[1] && n.z > r[2] && n.z < r[3] && n.y > r[4] - .1), N = M.build().filter(n => (n.y < .1 || Math.abs(n.y - M.G) < .1 || Math.abs(n.y - M.G2) < .1) && air(n)), top3 = N.filter(n => n.ok && n.y > 6), ok = N.filter(n => n.ok), up = ok.filter(n => n.y > 3.5);
assert(ok.length / N.length > .97, `titik tersambung hanya ${ok.length}/${N.length}`); assert(up.length > 150, 'balkon tidak terjangkau'); assert(top3.length > 50, 'lantai 3 tidak terjangkau ' + top3.length);
// Jalur sesuai denah: s = sisi regu. Kiri biru adalah -z.
for (const t of [0, 1]) for (const [x, z] of M.SPAWN[t]) { const s = t ? 1 : -1, go = (to, avoid) => M.path({ x, y: M.G, z }, to, avoid), at = (x, y, z) => ({ x, y, z }); for (const [name, to] of [['jembatan', at(0, M.G, 1)], ['balkon sniper', at(s * 11, M.G2, 8)], ['pintu lantai 1', at(s * 12, 0, -11)], ['bordes tangga panjang', at(0, 1.6, 14)], ['base lawan', at(-s * 26, M.G, 1)]]) assert(go(to).length > 5, name + ' tidak terjangkau dari base'); }
{ // Lantai 3 hanya bisa dicapai dari ruang tangga regunya sendiri, dan kedua balkon sniper tidak tersambung di atas
  for (const s of [1, -1]) assert(M.path({ x: s * 11, y: M.G, z: -14 }, { x: -s * 11, y: M.G, z: -14 }).every(n => Math.abs(n.y - M.G) < .1 && n.z < -12), 'jembatan kiri terputus');
  const seen = new Set(), q = [M.nearest({ x: -11, y: M.G2, z: 0 }).id]; while (q.length) { const i = q.pop(), n = N.find(k => k.id === i); if (!n || seen.has(n.id) || n.y < 6) continue; seen.add(n.id); q.push(...n.to); } assert(seen.size > 25 && [...seen].every(i => N.find(k => k.id === i).x < 0), 'lantai 3 tersambung ke seberang'); }
// Lorong lantai 3: bisa dimasuki dari dua pintu, dan bagian tengahnya tidak terlihat dari balkon lawan
for (const s of [1, -1]) { const c = { x: s * 13.7, y: M.G2, z: 1.5 }, hall = n => Math.abs(n.x) > 12.9; for (const z of [-2, 5]) { const p = M.path({ x: s * 11, y: M.G2, z }, c); assert(p.length && p.length < 9 && Math.abs(p[p.length - 1].y - M.G2) < .1 && hall(p[p.length - 1]), 'lorong lantai 3 ' + z); } for (let z = -15; z <= 15; z += .5) assert(!M.clear(c, M.G2 + 1.6, { x: -s * 11, z }, M.G2 + 1.6), 'lorong terlihat dari seberang'); }
// Balkon dalam lantai 3 terbuka ke ruang depan base: yang berdiri di pagarnya terlihat dan bisa ditembak dari bawah
for (const s of [1, -1]) for (const z of [-2, 1.5, 5]) assert(M.clear({ x: s * 18.5, z: 1.5 }, M.G + 1.6, { x: s * 14.4, z }, M.G2 + 1.4) && M.clear({ x: s * 18.9, z: 1.5 }, M.G + 1.6, { x: s * 14.4, z: 1.5 }, M.G2 + .9), 'balkon dalam tertutup ' + z);
for (const a of M.SPAWN[0]) for (const b of M.SPAWN[1]) assert(!M.clear({ x: a[0], z: a[1] }, M.G + 1.6, { x: b[0], z: b[1] }, M.G + 1.6), 'base saling terlihat');
for (const n of ok) assert(N.some(m => m.ok && Math.abs(m.x + n.x) < .1 && Math.abs(m.z - n.z) < .1 && Math.abs(m.y - n.y) < .1), `denah tidak simetris di ${n.x},${n.y},${n.z}`);
console.log('denah', { titik: ok.length, balkon: up.length, lantai3: top3.length });
}
if (PART === 'bot') {
let wins = [0, 0, 0], kills = 0, heads = 0, still = 0, secs = 0;
for (let g = 0; g < 8; g++) {
  const m = new R.Match({ solo: false, level: 'sedang', rand: seeded(g + 1) }), last = m.men.map(k => [k.x, k.z, 0]);
  while (!m.over) {
    m.step(); for (const e of m.ev) if (e.k === 'mati') { kills++; heads += e.head; } m.ev = [];
    for (const k of m.men) { assert(Number.isFinite(k.x + k.y + k.z + k.yaw + k.pitch)); assert(Math.abs(k.x) < 28 && Math.abs(k.z) < 15.5 && k.y > -.01 && k.y < 9.2, `${k.name} keluar map ${k.x},${k.y},${k.z}`); const l = last[k.id]; if (Math.hypot(k.x - l[0], k.z - l[1]) > .6 || k.hp <= 0 || k.ai.foe) { l[0] = k.x; l[1] = k.z; l[2] = 0; } else if ((l[2] += R.DT) > 4) { still++; l[2] = 0; } }
  }
  secs += m.time; wins[m.over.win < 0 ? 2 : m.over.win]++;
}
console.log({ menang: wins, killPerMenit: +(kills / secs * 60).toFixed(1), kepala: heads, macet: still });
assert(kills > 60, 'bot jarang bertemu'); assert(still < 12, 'bot sering macet');
}
if (PART === 'pemain') {
// Pemain: lompat ke meja, naik tangga, menembak kepala
const m = new R.Match({ rand: seeded(5) }), me = m.me, foe = m.men.find(k => k.team); m.men.forEach(k => { if (k !== me) k.hp = 0, k.dead = 999; });
const walk = (n, yaw) => { for (let i = 0; i < n; i++) m.step({ 0: { mx: 0, mz: 1, yaw, pitch: 0 } }); };
Object.assign(me, { x: 0, y: 0, z: 9.5 }); walk(75, Math.PI); assert(Math.abs(me.y - 1.6) < .01, 'bordes ' + me.y); walk(150, -Math.PI / 2); assert(Math.abs(me.y - M.G) < .01 && me.x > 9.9, 'tangga panjang ' + me.y);
Object.assign(me, { x: -14.2, y: M.G, z: -2.5, vx: 0, vz: 0 }); walk(125, 0); assert(me.y < .01, 'tangga ke lantai 1 ' + me.y); Object.assign(me, { x: -17, y: M.G, z: -2.9, vx: 0, vz: 0 }); walk(125, 0); assert(Math.abs(me.y - M.G2) < .01, 'tangga ke lantai 3 ' + me.y);
Object.assign(foe, { hp: 100, x: 0, y: 3.6, z: 1.1, duck: 0, safe: 0, bot: false }); Object.assign(me, { x: 6, y: 3.6, z: 1.1, vx: 0, vz: 0, ads: 1 }); for (let i = 0; i < 40 && foe.hp > 0; i++) m.step({ 0: { mx: 0, mz: 0, yaw: Math.PI / 2, pitch: Math.atan2(.02, 6), ads: true, fire: true } }); assert(foe.hp <= 0 && m.score[0] === 1, 'tembakan kepala tidak kena');
// Senjata dan granat
const duel = (gun, d, opt = {}) => { const g = new R.Match({ rand: seeded(9), main: gun }), a = g.me, b = g.men.find(k => k.team); g.men.forEach(k => { if (k !== a && k !== b) k.hp = 0, k.dead = 999; }); b.bot = false; Object.assign(a, { x: d / 2, y: 3.6, z: 1.1, yaw: Math.PI / 2, ads: 1, safe: 0 }); Object.assign(b, { x: -d / 2, y: 3.6, z: 1.1, safe: 0 }); return { g, a, b, run(n, i) { for (let j = 0; j < n; j++) g.step({ 0: { mx: 0, mz: 0, yaw: Math.PI / 2, pitch: Math.atan2(-.42, d), ads: true, ...i(j) } }); }, ...opt }; };
{ const t = duel(3, 3); t.run(1, () => ({ fire: true })); assert(t.b.hp <= 0, 'shotgun dekat harus menjatuhkan ' + t.b.hp); }
{ const t = duel(3, 15); t.run(1, () => ({ fire: true })); assert(t.b.hp > 30, 'shotgun jauh terlalu kuat ' + t.b.hp); t.run(95, () => ({ reload: true })); assert.equal(t.a.ammo[3], 7, 'isi satu per satu'); }
{ const t = duel(4, 15); t.run(1, () => ({ fire: true })); assert(t.b.hp > 0 && t.b.hp < 50, 'sniper ke badan tidak boleh sekali tembak ' + t.b.hp); t.run(30, () => ({ fire: true })); assert.equal(t.a.ammo[4], 4, 'sniper menembak terlalu cepat'); t.run(60, () => ({})); t.run(1, () => ({ fire: true })); assert(t.b.hp <= 0, 'dua tembakan badan harus menjatuhkan'); }
{ const t = duel(4, 15); t.run(1, () => ({ fire: true, pitch: Math.atan2(.02, 15) })); assert(t.b.hp <= 0, 'headshot sniper harus sekali tembak'); }
{ const t = duel(0, 14), z = t.b.z; t.run(200, j => ({ nade: j < 5, pitch: .02 })); assert.equal(t.a.nade, 0); assert.equal(t.g.nades.length, 0); assert(t.g.ev.some(e => e.k === 'ledak'), 'granat tidak meledak'); void z; }
{ const t = duel(0, 14); t.g.nades.push({ x: -5.5, y: 3.7, z: 1.1, vx: 0, vy: 0, vz: 0, t: .02, by: 0 }); t.run(3, () => ({})); assert(t.b.hp < 40 && t.a.hp === 100, 'ledakan dekat ' + t.b.hp); }
{ const t = duel(0, 14); t.g.nades.push({ x: -7, y: .2, z: 1.1, vx: 0, vy: 0, vz: 0, t: .02, by: 0 }); t.run(3, () => ({})); assert.equal(t.b.hp, 100, 'lantai balkon harus menahan ledakan'); }
{ const g = new R.Match({ rand: seeded(3) }), a = g.me; a.safe = 0; g.nades.push({ x: a.x, y: M.G + .2, z: a.z + .5, vx: 0, vy: 0, vz: 0, t: .01, by: 0 }); g.step({}); assert(a.hp <= 0 && a.kills === 0 && g.score[0] === 0, 'granat sendiri tidak boleh menambah skor'); }
// Semua suara harus bisa dipanggil tanpa error
{ const P = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === 'state' ? 'running' : k === 'currentTime' ? 1 : k === 'sampleRate' ? 100 : k === 'getChannelData' ? () => new Float32Array(200) : P(), apply: () => P(), construct: () => P(), set: () => true }); global.window = { AudioContext: P() }; global.RULES = R; const src = require('fs').readFileSync(__dirname + '/sound.js', 'utf8'), S = new Function(src + ';return SOUND')(); S.init(); const at = { x: 3, y: 0, z: 2 }; for (const p of [null, at]) { for (let g = 0; g < R.GUNS.length; g++) { S.play('tembak', p, g); S.play('isi', p, g); } S.play('langkah', p, true); S.play('lempar', p); } S.play('ledak', at); S.play('asap', at); S.play('pantul', at, 4); S.play('benda', at, true); S.play('benda', at, false); for (const n of ['mendarat', 'kosong', 'ganti', 'roboh', 'luka', 'mati', 'tombol']) S.play(n); S.play('kena', true); S.play('selesai', true); S.play('selesai', false); console.log('suara lengkap'); }
// Pisau, granat di tangan, dan assist
{ const t = duel(0, 1.5); t.b.yaw = -Math.PI / 2; t.run(30, () => ({ gun: 5, fire: true })); assert(t.b.hp <= 41 && t.b.hp > 0, 'pisau dari depan ' + t.b.hp); t.b.yaw = t.a.yaw; t.b.hp = 100; t.run(36, () => ({ fire: true })); assert(t.b.hp <= 0, 'pisau dari belakang'); }
{ const t = duel(0, 5); t.run(60, () => ({ gun: 5, fire: true })); assert.equal(t.b.hp, 100, 'pisau terlalu panjang'); }
{ const t = duel(0, 14); t.run(1, () => ({ gun: 6 })); assert.equal(t.a.gun, 6); t.run(30, () => ({})); t.run(90, () => ({ fire: true, ads: false })); assert.equal(t.a.nade, 1, 'granat terlempar padahal masih ditahan'); assert(t.a.hold && t.g.arc(t.a).length > 5); t.run(2, () => ({ fire: true, ads: true })); t.run(2, () => ({ ads: false })); assert.equal(t.a.nade, 1, 'klik kanan harus membatalkan'); t.run(5, () => ({ fire: true, ads: false })); t.run(1, () => ({ ads: false })); assert.equal(t.a.nade, 0); assert.equal(t.g.nades.length, 1); t.run(60, () => ({})); assert.equal(t.a.gun, 0, 'kembali ke senjata utama'); t.run(5, () => ({ gun: 6 })); assert.equal(t.a.gun, 0, 'granat habis tidak bisa dipilih'); }
{ const t = duel(0, 6), c = t.g.men.find(k => k.team === t.a.team && k !== t.a); t.g.hurt(t.b, c, 40, 'badan'); t.g.hurt(t.b, t.a, 90, 'badan'); assert.equal(c.assists, 1); assert.equal(t.a.assists, 0); assert.equal(t.a.kills, 1); }
// Hitungan duel per lawan, ikut terkirim ke tamu, dan hilang saat slot diganti orang
{ const t = duel(0, 6), { g, a, b } = t; g.hurt(b, a, 200, 'badan'); b.hp = 100; g.hurt(b, a, 200, 'badan'); g.hurt(a, b, 200, 'badan'); assert.equal(a.vs[b.id], 2); assert.equal(b.vs[a.id], 1); const h = new R.Match({ rand: seeded(2) }), f = JSON.parse(JSON.stringify(g.full())); f.men[1].vs = { 0: 'x', 99: 4, 2: -1 }; h.adopt(f); assert.deepEqual(h.men[a.id].vs, { [b.id]: 2 }); assert.deepEqual(h.men[1].vs, {}); g.reset(a.id); assert.deepEqual([a.vs, b.vs], [{}, {}]); }
// Senjata yang dipilih saat mati dipakai begitu muncul lagi
{ const g = new R.Match({ rand: seeded(5) }), k = g.me; g.hurt(k, g.men.find(o => o.team), 200, 'badan'); k.next = 4; for (let i = 0; i < 60 * R.BACK + 2; i++) g.step({}); assert(k.hp > 0 && k.gun === 4 && k.main === 4); }
// Smoke: menutup pandangan, lalu hilang
{ const t = duel(0, 14); t.b.yaw = 0; assert(t.g.sees(t.a, t.b)); t.run(1, () => ({ gun: 7 })); t.run(30, () => ({})); t.run(10, () => ({ fire: true, ads: false, pitch: -.1 })); t.run(1, () => ({ ads: false, pitch: -.1 })); assert.equal(t.a.smoke, 0); assert.equal(t.a.nade, 1); t.run(140, () => ({})); assert.equal(t.g.smokes.length, 1); assert(!t.g.sees(t.a, t.b), 'smoke tembus pandang ' + JSON.stringify(t.g.smokes)); assert.equal(t.b.hp, 100); t.run(840, () => ({})); assert.equal(t.g.smokes.length, 0); assert(t.g.sees(t.a, t.b)); }
// Kebal 3 detik setelah muncul, hilang begitu menembak
{ const t = duel(0, 8); t.b.safe = R.SAFE; const hp = t.b.hp; t.run(60, () => ({ fire: true })); assert.equal(R.SAFE, 3); assert.equal(t.b.hp, hp, 'kebal tembus peluru'); assert(t.b.safe > 1.9 && t.b.safe < 2.1); const g = new R.Match({ rand: seeded(5) }); assert.equal(g.me.safe, 3); g.step({ [g.me.id]: { mx: 0, mz: 0, yaw: 0, pitch: 0, fire: true } }); assert.equal(g.me.safe, 0, 'menembak harus menghilangkan kebal'); }
// Pagar lantai 3 menahan orang yang berjalan, tetapi bisa dilompati dan mendarat di jembatan kiri
for (const jump of [false, true]) { const g = new R.Match({ rand: seeded(5), bots: [0, 1] }), k = g.me; Object.assign(k, { x: -11.6, y: M.G2, z: -14.2, vx: 0, vz: 0, hp: 100 }); for (let i = 0; i < 110; i++) g.step({ [k.id]: { mx: 0, mz: 1, yaw: -Math.PI / 2, pitch: 0, jump } }); if (!jump) { assert(k.y === M.G2 && k.x < -10, 'pagar lantai 3 bolong'); continue; } for (let i = 0; i < 40; i++) g.step({}); assert(Math.abs(k.y - M.G) < .01 && k.x > -9.9 && k.z < -12.9 && k.hp === 100, 'tidak mendarat di jembatan ' + [k.x, k.y, k.z]); console.log('kebal dan lompatan lulus'); }
// Melompat sambil naik tangga tidak boleh membuat orang jatuh ke dalam tangga. [x, z, y awal, arah, y tujuan]
{ const r = seeded(11); let n = 0; for (const s of [1, -1]) for (const [x, z, y, yaw, goal] of [[14.2, -9.5, 0, Math.PI, M.G], [17, -2.8, M.G, 0, M.G2], [3.5, 14.3, 1.6, -s * Math.PI / 2, M.G], [0, 9.8, 0, Math.PI, 1.6]]) for (let q = 0; q < 25; q++) { const g = new R.Match({ rand: seeded(3), bots: [0, 1] }), k = g.me; Object.assign(k, { x: s * x, y, z, vx: 0, vz: 0 }); let mx = 0, top = y; for (let i = 0; i < 260; i++) { if (i % 25 === 0) mx = (r() - .5) * .8; g.step({ [k.id]: { mx, mz: 1, yaw, pitch: 0, run: q % 2 === 0, jump: r() < .12 } }); if (!k.air) { assert(k.y > top - .7 || top > goal - .05, 'sangkut di dalam tangga ' + [k.x, k.y, k.z, top]); top = Math.max(top, k.y); } } assert(top > goal - .05, 'tidak sampai atas ' + [k.x, k.y, k.z]); n++; } console.log('tangga sambil melompat', n); }
// Jumlah bot bebas diatur, slot lain kosong
{ const g = new R.Match({ bots: [0, 4], rand: seeded(4) }), on = g.men.filter(k => !k.off); assert.equal(on.length, 5); assert.equal(on.filter(k => k.team === 1).length, 4); assert.equal(g.goal, R.BIG); for (let i = 0; i < 3000 && !g.over; i++) g.step({}); assert(g.men.filter(k => k.off).every(k => k.hp === 0 && k.deaths === 0)); }
{ const list = Array.from({ length: 10 }, (_, i) => i === 0 ? { name: 'A', bot: false } : i === 5 || i === 6 ? { bot: true } : { off: true }), h = new R.Match({ list, mine: 0, host: true, rand: seeded(2) }); assert.equal(h.goal, R.GOAL); assert.equal(h.men.filter(k => k.off).length, 7); h.role(1, 'B', false, 0); assert(!h.men[1].off && h.men[1].hp === 100); h.leave(1); assert(h.men[1].off && h.men[1].hp === 0); }
console.log('pemain dan senjata lulus');
}
if (PART === 'bebas') {
// Mode bebas, dan sumbangan tiap senjata
const by = {}; let free = 0; for (let g = 0; g < 4; g++) { const m = new R.Match({ solo: false, mode: 'bebas', rand: seeded(g + 40) }); while (!m.over) { m.step(); for (const e of m.ev) if (e.k === 'mati') { const n = e.gun < 0 ? 'granat' : R.GUNS[e.gun].short; by[n] = (by[n] || 0) + 1; free++; } m.ev = []; for (const k of m.men) assert(Math.abs(k.x) < 28 && Math.abs(k.z) < 15.5 && k.y > -.01 && Number.isFinite(k.x + k.yaw)); } assert.equal(m.score.length, 6); if (m.over.win >= 0) assert.equal(m.score[m.over.win], Math.max(...m.score)); }
console.log('mode bebas', free, by); assert(free > 60);
}
