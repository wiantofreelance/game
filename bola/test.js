// Jalankan: node bola/test.js
'use strict';
const A = require('assert'), S = require('./stik.js'), B = require('./bola.js');
{ // Setengah kiriman hilang dan sebagian terbalik: tidak ada tekanan tombol yang hilang atau dobel
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let round = 0; round < 40; round++) {
    const p = new S.Pad(9), r = new S.Reader(), q = []; let t = 0, n = 0, on = false; r.take(p.pack(t), t);
    for (let i = 0; i < 900; i++) { t += 8; if (rnd() < .12) { if (on) p.lift(2, t); else { p.press(2, t); n++; } on = !on; } if (rnd() < .5) q.push(p.pack(t)); if (q.length > 1 && rnd() < .2) q.push(q.shift()); while (q.length > 2) r.take(q.shift(), t); } if (on) p.lift(2, t + 50); for (const b of q) r.take(b, t); r.take(p.pack(t + 60), t + 60);
    const e = r.ev.filter(x => x.b === 'K'); A.equal(e.filter(x => x.on).length, n); A.equal(e.filter(x => !x.on).length, n); e.forEach((x, i) => A.equal(x.on, i % 2 === 0));
  }
  const p = new S.Pad(3), r = new S.Reader(); r.take(p.pack(0), 0); p.press(0, 10); p.lift(0, 410); r.take(p.pack(411), 411); A.deepEqual(r.ev, [{ b: 'X', on: true }, { b: 'X', on: false, hold: .4 }]); p.press(0, 500); r.take(p.pack(500), 500); A(r.down('X')); r.letGo(); A(!r.down('X'));
  A(!r.take(new ArrayBuffer(3), 1)); A(!r.take('x', 1)); const b = p.pack(1234.5); A(Math.abs(S.stamp(S.pong(b)) - 1234.5) < .11);
}
const run = (g, s, f) => { for (let i = 0; i < s * 120; i++) { if (f) f(i / 120); g.step(); } }, hit = (g, id, k, hold) => { g.down(id, k); run(g, hold); g.up(id, k, hold); };
const at = (x, z, face = 0) => { const g = B.create(), m = g.add(1, 0); Object.assign(m, { x, z, face }); Object.assign(g.ball, { x: x + .5, z }); run(g, .1); A.equal(g.ball.own, 1); return [g, m]; };
{ const g = B.create(), m = g.add(1, 0); m.z = 20; g.stick(1, 1, 0, false, false); run(g, .5); A(m.vx > 5.2, 'cepat mencapai lari: ' + m.vx); g.stick(1, 1, 0, true, false); run(g, 1); A(Math.abs(m.vx - B.RUN) < .05); g.stick(1, -1, 0, true, false); let t = 0; while (m.vx > -5 && t < 2) { g.step(); t += B.STEP; } A(t < .95, 'berbalik arah ' + t); g.stick(1, 0, 0); run(g, .6); A(Math.hypot(m.vx, m.vz) < .01); }
{ const [g] = at(0, 0); let far = 0; run(g, 12, t => { const a = Math.floor(t * 1.5) * 2.1; g.stick(1, Math.cos(a), Math.sin(a), t % 4 > 2, false); A.equal(g.ball.own, 1); far = Math.max(far, Math.hypot(g.ball.x - g.men[0].x, g.ball.z - g.men[0].z)); }); A(far < 2, 'bola lengket saat menggiring ' + far); }
{ const d = [0, .4, .8].map(h => { const [g] = at(-45, 0); hit(g, 1, 'O', h); let y = 0, x = 0; run(g, 5, () => { const b = g.ball; if (b.y > y) y = b.y; if (!x && b.vy > 0 && y > 2 && b.y < .5) x = b.x; }); A(y > 2); return x + 45; }); A(d[0] > 10 && d[0] < 20 && d[2] > 44 && d[2] < 58 && d[1] > d[0] && d[2] > d[1], 'jarak lambung ' + d); }
{ let goals = 0, n = 0; for (const [x, z] of [[40, 0], [38, 8], [36, -12], [30, 5], [44, 14]]) for (const a of [-1, 0, 1]) for (const h of [0, .25, .5]) for (const r of [false, true]) { const [g] = at(x, z); g.stick(1, .7, a * .7, r, false); hit(g, 1, 'K', h); g.stick(1, 0, 0, false, false); run(g, 2); n++; goals += g.score[0]; A.equal(g.score[1], 0); } A(goals / n > .8, `tembakan tanpa kiper ${goals}/${n}`); }
{ const [g] = at(40, 0); hit(g, 1, 'K', .8); run(g, 2); A.equal(g.score[0], 0, 'tenaga penuh melambung di atas mistar'); }
for (const d of [8, 15, 25, 35]) { const [g] = at(-10, 0), o = g.add(2, 0); Object.assign(o, { x: -10 + d * Math.cos(.3), z: d * Math.sin(.3) }); g.stick(1, .2, 0); hit(g, 1, 'X', .1); g.stick(1, 0, 0); run(g, 4); A.equal(g.ball.own, 2, 'operan sampai ke rekan ' + d); }
{ const g = B.create(), m = g.add(1, 0); Object.assign(m, { x: 0, z: 0 }); Object.assign(g.ball, { x: 6, z: 0, vx: -14 }); run(g, .28); g.down(1, 'K'); g.up(1, 'K', .1); run(g, .5); A(g.ev.some(e => e.k === 'kick'), 'tombol diingat sebelum bola sampai'); }
let allGoals = 0; for (const seed of [31, 62, 93]) { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, g = B.create(); for (let i = 1; i < 5; i++) g.add(i, i % 2); for (let i = 0; i < 120 * 240; i++) { if (i % 9 === 0) { const id = 1 + Math.floor(r() * 4), k = 'XOKS'[Math.floor(r() * 4)]; if (r() < .5) g.down(id, k); else g.up(id, k, r()); const m = g.men[id - 1], b = g.ball; g.stick(id, r() < .7 ? b.x - m.x : r() * 2 - 1, r() < .7 ? b.z - m.z : r() * 2 - 1, r() < .5, r() < .2); } g.step(); const b = g.ball; A([b.x, b.y, b.z, b.vx, b.vy, b.vz, ...g.men.flatMap(m => [m.x, m.z, m.face])].every(Number.isFinite)); A(b.y >= B.RB - 1e-9 && Math.abs(b.x) < 90 && Math.abs(b.z) < 70); } allGoals += g.score[0] + g.score[1]; } A(allGoals > 0);
{ // Kehalusan: kecepatan pemain dan bola yang digiring tidak pernah melompat, walaupun kiriman analog datang tidak teratur
  const [g, m] = at(0, 0); let pb = [0, 0], pm = [0, 0], jb = 0, jm = 0, s = 5, next = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647; run(g, 14, t => { if (t >= next) { next = t + .01 + r() * .09; const a = Math.floor(t * 1.2) * 1.9; g.stick(1, Math.cos(a), Math.sin(a), t % 5 > 2, false); } const b = g.ball; if (t > .1) { jb = Math.max(jb, Math.hypot(b.vx - pb[0], b.vz - pb[1])); jm = Math.max(jm, Math.hypot(m.vx - pm[0], m.vz - pm[1])); } pb = [b.vx, b.vz]; pm = [m.vx, m.vz]; A.equal(b.own, 1); }); A(jm < .26 && jb < 1.3, 'lompatan kecepatan ' + [jm, jb]);
  const [h, n] = at(-40, 0); h.stick(1, 1, 0, false, false); let t = 0; while (n.vx < 4.6 && t < 2) { h.step(); t += B.STEP; } A(t < .36, 'mulai lari ' + t); }
{ // Tanda X kuning: titik jatuh yang diramal sama dengan tempat bola benar-benar memantul
  for (let s = 0; s < 80; s++) { const g = B.create(); g.seed(s + 1); Object.assign(g.ball, { x: -10, z: 0, y: .11, vx: (s % 7 - 3) * 5, vz: (s % 5 - 2) * 5, vy: 5 + s % 9, spin: (s % 3 - 1) * .6 }); run(g, .08); const l = g.land(); A(l); let b = null; for (let i = 0; i < 900 && !b; i++) { const v = g.ball.vy; g.step(); if (v < 0 && g.ball.vy >= 0) b = g.ball; } A(Math.hypot(b.x - l[0], b.z - l[1]) < .4, 'tanda jatuh meleset'); }
  const g = B.create(); Object.assign(g.ball, { x: 0, z: 0, y: .11, vx: 9, vy: 0, vz: 0 }); A.equal(g.land(), null);
}
{ // Operan berangkat 0,1 detik sesudah tombol ditekan, lama atau sebentar ditahan
  for (const hold of [.04, .15, .3]) { const [g] = at(0, 0); g.down(1, 'X'); let t = 0; while (g.ball.own === 1 && t < 1) { g.step(); t += B.STEP; if (Math.abs(t - hold) < B.STEP / 2) g.up(1, 'X', hold); } A(t < .115, 'operan telat ' + t); }
}
{ // Rebutan: dari depan bola terjangkau, dari belakang badan lawan menghalangi, dan hasilnya selalu sama
  for (let s = 1; s < 9; s++) for (const [x, ok] of [[1.25, true], [-.45, false]]) { const [g, m] = at(0, 0); g.seed(s); const o = g.add(2, 1); Object.assign(o, { x, z: 0, face: x > 0 ? Math.PI : 0 }); A.equal(g.can(o) > 0, ok); g.tackle(o); A.equal(g.ball.own === 1, !ok); }
}
{ // Menggiring tidak bisa menembus badan lawan, pelan atau sprint, tepat di tengah atau agak menyamping
  for (const fast of [false, true]) for (const z of [0, .1, .25, -.2]) { const [g, m] = at(-8, 0); const o = g.add(2, 1); Object.assign(o, { x: 0, z, ai: true, wx: 0, wz: 0, face: Math.PI }); let min = 9, leg = 9; run(g, 2.5, () => { g.stick(1, 1, 0, fast, false); min = Math.min(min, Math.hypot(o.x - m.x, o.z - m.z)); if (g.ball.own === 1) leg = Math.min(leg, Math.hypot(g.ball.x - o.x, g.ball.z - o.z)); }); A(min > .5, 'badan menembus ' + min); A(leg > .25, 'bola menembus kaki ' + leg); }
}
{ // X saat bola lambung = oper pakai kepala ke teman; □ = sundulan ke gawang
  for (const [key, x] of [['X', 0], ['K', 44]]) { const g = B.create(), m = g.add(1, 0), o = g.add(3, 0); Object.assign(m, { x, z: 0, face: 0 }); Object.assign(o, { x: x + 7, z: 5, ai: true }); Object.assign(g.ball, { x: x - 9, z: 0, y: 1.5, vx: 12, vz: 0, vy: 3.9, own: 0 }); g.ev.length = 0; g.stick(1, 1, key === 'X' ? .5 : 0, false, false); g.stick(1, 0, 0); g.down(1, key); run(g, .1); g.up(1, key, .1); let y = 0; for (let i = 0; i < 200 && !m.nod; i++) { y = g.ball.y; g.step(); } A(m.nod > 0 && y > 1.35, key + ' disundul'); if (key === 'X') { run(g, 2); A.equal(g.ball.own, 3, 'sundulan sampai ke teman'); } else { run(g, 1); A(g.goal || g.ball.x > 52, 'sundulan ke gawang'); } }
}
console.log('Semua tes Liga Kampung lulus');
