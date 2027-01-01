// Main bareng dengan jaringan tiruan yang lambat dan tidak rata. Jalankan: node zona/test-room.js
if (!process.argv[2]) { const { spawn } = require('child_process'); for (const p of ['0', '1', '2', '3']) spawn(process.execPath, [__filename, p], { stdio: 'inherit' }).on('exit', c => { if (c) process.exitCode = 1; }); return; }
const assert = require('assert'), R = require('./rules.js');
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
function run(seed, mode, n, lag, jit, lost = 0, slots = 6, off = []) {
  const rand = seeded(seed), list = Array.from({ length: slots }, (_, i) => i % 2 === 0 && i / 2 < n ? { name: 'Orang' + i, bot: false, main: [0, 2, 4, 3, 0][i / 2] } : off.includes(i) ? { off: true } : { bot: true });
  const host = new R.Match({ list, mine: 0, host: true, mode, rand }), full = JSON.parse(JSON.stringify(host.full())); host.out = [];
  const guests = list.map((p, i) => [p, i]).filter(([p, i]) => !p.bot && i).map(([, i]) => { const g = new R.Match({ list: full.men, mine: i, host: false, mode, rand: seeded(seed + i) }); g.adopt(full); g.out = []; g.time = 40 * i; return { g, i, down: [], up: [], kills: 0 }; });
  const push = (q, t, m) => { if (rand() < lost) return; const l = q.length ? q[q.length - 1].t : 0; q.push({ t: Math.max(l, t + lag + rand() * jit), m: JSON.stringify(m) }); };
  const auto = g => g.me.hp > 0 ? { [g.mine]: R.Match.prototype.think.call(g, g.me, R.DT) } : {}, hist = [], err = []; let t = 0, bytes = 0, mark = 0, sure = 0, claims = 0; const why = {};
  while (!host.over && t < 430) {
    t += R.DT; host.step(auto(host)); host.ev = []; hist.push(host.men.map(k => [k.x, k.z, k.n, k.hp])); if (hist.length > 90) hist.shift();
    for (const c of guests) { while (c.down.length && c.down[0].t <= t) { const m = JSON.parse(c.down.shift().m); c.g.take(m.s); m.e.forEach(e => c.g.recv(e)); } c.g.step(auto(c.g)); for (const e of c.g.ev) { if (e.guess) mark++; if (e.late) sure++; } c.g.ev = []; while (c.up.length && c.up[0].t <= t) { const m = JSON.parse(c.up.shift().m); host.take(m.s, c.i); m.e.forEach(e => { const o = e.k === 'klaim' && host.men[e.foe], h = o && o.hp, w = !o ? '' : o.hp <= 0 || o.n !== e.n ? 'sudahJatuh' : o.safe > 0 ? 'terlindung' : 'aneh'; host.recv(e, c.i); if (o) { claims++; if (o.hp === h) why[w] = (why[w] || 0) + 1; } }); } }
    if (Math.round(t * 60) % 6 === 0) { const m = { s: host.pack(), e: host.out.splice(0) }; bytes += JSON.stringify(m).length; for (const c of guests) { push(c.down, t, m); push(c.up, t, { s: c.g.pack(), e: c.g.out.splice(0) }); } }
    // Bot di layar tamu harus mengikuti jejak bot yang sebenarnya
    if (t > 3) for (const c of guests) for (const k of c.g.men) if (k.bot && k.hp > 0 && k.q && k.q.s.length > 1) { let d = 9; for (const h of hist) if (h[k.id][2] === k.n) d = Math.min(d, Math.hypot(h[k.id][0] - k.x, h[k.id][1] - k.z)); if (d < 9) err.push(d); }
  }
  err.sort((a, b) => a - b); const last = JSON.parse(JSON.stringify(host.full())); for (const c of guests) { c.g.adopt(last); c.g.men.forEach((k, i) => { assert.equal(k.kills, host.men[i].kills); assert.deepEqual(k.vs, host.men[i].vs); assert.equal(k.n, host.men[i].n); assert(Number.isFinite(k.x + k.y + k.z + k.yaw)); }); assert.deepEqual(c.g.score, host.score); }
  assert(host.over, 'tidak selesai'); const people = host.men.filter(k => !k.bot && !k.off);
  return { mode, lag, lost, skor: host.score.join(' '), orang: people.map(k => k.kills + '/' + k.deaths).join(' '), meleset95: +err[err.length * .95 | 0].toFixed(2), tandaKena: mark, sah: sure, klaim: claims, ditolak: why, KBperDetik: +(bytes / t / 1024).toFixed(1), jeda: +Math.max(...guests.flatMap(c => c.g.men.map(k => k.q ? k.q.lag : 0))).toFixed(2) };
}
for (const a of [[1, 'regu', 3, .06, .03], [2, 'regu', 3, .15, .1], [3, 'bebas', 3, .15, .1], [4, 'regu', 2, .1, .1, .03], [5, 'regu', 5, .1, .08, 0, 10], [6, 'regu', 4, .1, .08, 0, 10, [1, 3, 7, 9]]].filter((_, i) => i % 3 === +process.argv[2])) { const r = run(...a); console.log(r); assert(r.meleset95 < .35, 'gerak bot tersendat'); assert((r.ditolak.terlindung || 0) + (r.ditolak.aneh || 0) <= r.klaim * .05, 'banyak kena yang ditolak'); assert(r.KBperDetik < (a[6] ? 20 : 12), 'terlalu boros data'); }
if (process.argv[2] !== '3') return;
// Kabar aneh tidak boleh merusak pertandingan
{
  const list = [{ name: 'A', bot: false }, { name: 'B', bot: false }, { bot: true }, { bot: true }, { bot: true }, { bot: true }], h = new R.Match({ list, mine: 0, mode: 'regu', rand: seeded(8) }), foe = h.men[4], b = h.men[1]; foe.safe = 0;
  for (const e of [null, 5, {}, { k: 'klaim' }, { k: 'klaim', foe: 99, gun: 0, dmg: 5, n: 1 }, { k: 'klaim', foe: 4, gun: 0, dmg: 'x', n: 1 }, { k: 'klaim', foe: 0, gun: 0, dmg: 50, n: 1 }, { k: 'klaim', foe: 4, gun: 0, dmg: 50, n: 9 }, { k: 'lempar', b: [1] }, { k: 'lempar', b: [0, 0, 0, 999, 0, 0] }, { k: 'sync' }, { k: 'senjata', main: 77 }]) h.recv(e, 1);
  for (const s of [null, 3, [null], [[1]], [[0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, []]], [[1, 1, 0, 1, 1, NaN, 0, 0, 0, 0, 0, 0, []]], [[1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 9, 0, []]]]) h.take(s, 1);
  h.step({}); assert.equal(foe.hp, 100); assert.equal(h.men[0].hp, 100); assert.equal(h.nades.length, 0); assert(!b.q);
  h.recv({ k: 'klaim', foe: 4, gun: 0, dmg: 9999, part: 'badan', n: foe.n }, 1); assert.equal(Math.round(foe.hp), 22, 'kekuatan peluru harus dibatasi ' + foe.hp);
  h.recv({ k: 'klaim', foe: 4, gun: 0, dmg: 60, part: 'kepala', n: foe.n }, 1); assert.equal(b.kills, 1); assert.equal(h.score[0], 1);
  h.role(1, '', true); assert(b.bot && !b.far); for (let i = 0; i < 300; i++) h.step({}); h.role(1, 'C', false, 3); assert(b.far && b.name === 'C' && b.main === 3 && b.hp === 100); h.reset(1); assert.equal(b.kills, 0);
}
// Pisau tamu: diperiksa pembuat room, terlihat di semua layar, dan tidak berlaku dari jauh
{
  const list = [{ name: 'A', bot: false }, { name: 'B', bot: false }, { bot: true }, { bot: true }, { bot: true }, { bot: true }], h = new R.Match({ list, mine: 0, host: true, mode: 'regu', rand: seeded(8) }), full = JSON.parse(JSON.stringify(h.full())), g = new R.Match({ list: full.men, mine: 1, host: false, mode: 'regu', rand: seeded(9) }); g.adopt(full); h.out = []; g.out = [];
  h.think = () => ({ mx: 0, mz: 0 }); const id = h.men.find(k => k.bot && k.team !== h.men[1].team).id, at = { x: 5, y: 3.6, z: 1.1, vx: 0, vz: 0, yaw: Math.PI / 2, safe: 0 }, seen = []; Object.assign(h.men[id], at); g.men[id].safe = 0; Object.assign(g.me, at, { x: 6.4 });
  for (let i = 0; i < 90; i++) { h.step({}); Object.assign(h.men[id], { yaw: Math.PI / 2 }); g.step({ 1: { mx: 0, mz: 0, yaw: Math.PI / 2, pitch: 0, gun: 5, fire: i > 40 } }); if (i % 6 === 0) { const a = JSON.parse(JSON.stringify([h.pack(), h.out.splice(0), g.pack(), g.out.splice(0)])); g.take(a[0]); a[1].forEach(e => g.recv(e)); h.take(a[2], 1); a[3].forEach(e => h.recv(e, 1)); } seen.push(...h.ev.splice(0).map(e => e.k)); g.ev = []; }
  assert.equal(h.men[1].kills, 1, 'tebasan tamu tidak sah'); assert.equal(g.me.kills, 1); assert(seen.includes('tebas'), 'tebasan tamu tidak terlihat'); assert.equal(h.men[1].gun, 5);
  const o = h.men.find(k => k.bot && k.team !== h.men[1].team && k.hp > 0 && Math.hypot(k.x - 6.4, k.z - 1.1) > 6); o.safe = 0; const hp = o.hp; h.recv({ k: 'klaim', foe: o.id, gun: 5, dmg: 120, part: 'badan', n: o.n }, 1); assert.equal(o.hp, hp, 'pisau kena dari jauh');
}
// Tempat kosong diisi teman yang datang belakangan, lalu kosong lagi saat dia pergi
{
  const list = Array.from({ length: 10 }, (_, i) => i === 0 || i === 5 ? { name: 'P' + i, bot: false } : i === 6 ? { bot: true } : { off: true }), h = new R.Match({ list, mine: 0, host: true, mode: 'regu', rand: seeded(8) }), full = JSON.parse(JSON.stringify(h.full())), g = new R.Match({ list: full.men, mine: 5, host: false, mode: 'regu', rand: seeded(9) }); g.adopt(full); h.out = []; g.out = [];
  const go = n => { for (let i = 0; i < n; i++) { h.step({}); g.step({}); if (i % 6 === 0) { const a = JSON.parse(JSON.stringify([h.pack(), h.out.splice(0), g.pack(), g.out.splice(0)])); g.take(a[0]); a[1].forEach(e => g.recv(e)); h.take(a[2], 5); a[3].forEach(e => h.recv(e, 5)); } } };
  go(30); assert.equal(g.men.filter(k => !k.off).length, 3); h.role(1, 'Baru', false, 2); go(90); assert(!g.men[1].off && g.men[1].name === 'Baru' && g.men[1].hp === 100 && g.men[1].far && g.men[1].y > 3, 'teman baru tidak terlihat'); h.leave(1); go(90); assert(g.men[1].off && g.men[1].hp === 0);
  // Smoke dari tamu terlihat di semua layar
  Object.assign(g.me, { gun: 7, swap: 0 }); for (let i = 0; i < 20; i++) g.step({ 5: { mx: 0, mz: 0, yaw: Math.PI / 2, pitch: 0, fire: i < 10 } }); go(120); assert.equal(h.smokes.length, 1, 'smoke tidak sampai ke pembuat room'); assert.equal(g.smokes.length, 1, 'smoke tidak terlihat tamu'); assert.equal(h.men[5].smoke, 0);
}
console.log('kabar aneh, pisau, tempat kosong, dan smoke lulus');
// Batas kill dan durasi pilihan pembuat room, termasuk yang tak terhingga
{
  const make = (goal, mins) => { const list = Array.from({ length: 10 }, (_, i) => i === 0 || i === 5 ? { name: 'P' + i, bot: false } : { off: true }), h = new R.Match({ list, mine: 0, host: true, goal, mins, rand: seeded(3) }), g = new R.Match({ list: h.full().men, mine: 5, host: false }); g.adopt(JSON.parse(JSON.stringify(h.full()))); return [h, g]; };
  let [h, g] = make(0, 5); assert(g.goal === 0 && !g.endless && g.left === 300); h.score = [500, 499]; h.step({}); assert(!h.over, 'kill tak terhingga berhenti sendiri'); h.left = .001; h.step({}); assert.deepEqual(h.over, { win: 0 });
  [h, g] = make(50, 0); assert(g.goal === 50 && g.endless && g.left === 0); for (let i = 0; i < 120; i++) { h.step({}); g.step({}); } assert(!h.over && h.left > 1.9 && g.left > 1.9, 'jam harus maju'); h.score = [2, 50]; h.step({}); assert.deepEqual(h.over, { win: 1 });
  [h, g] = make(0, 0); h.score = [900, 900]; for (let i = 0; i < 600; i++) h.step({}); assert(!h.over); h.finish(); assert.deepEqual(h.over, { win: -1 });
}
// Lobi: jumlah slot tetap, orang menempati slot kosong dulu, baru menggantikan bot
{
  global.RULES = R; const { lay } = require('./room.js'), a = { id: 1 }, b = { id: 2 };
  assert.deepEqual(lay(0, [], 5), [null, null, null, null, null]); assert.deepEqual(lay(0b10010, [a, b], 5), [a, 'bot', b, null, 'bot']); assert.deepEqual(lay(0b11111, [a, b], 5), [a, b, 'bot', 'bot', 'bot']); assert.equal(lay(0b11111, [a, b], 5).length, 5);
}
console.log('batas kill, durasi, dan slot lobi lulus'); process.exit();
