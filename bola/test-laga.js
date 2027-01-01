// Tes peraturan dan pertandingan Liga Kampung: node bola/test-laga.js
const assert = require('assert'), B = require('./bola.js'), T = require('./tim.js'), A = require('./laga.js'), { L, W } = B;
const make = (seed = 5, o = {}, lv = ['sedang', 'sedang']) => { const g = B.create(); g.seed(seed); A.install(g, { mins: 8, cheer: 1, ...o }); T.install(g, { level: lv }); g.rule.begin(); return g; };
const run = (g, s, until) => { const ev = []; for (let i = 0; i < s * 120; i++) { g.step(); ev.push(...g.ev.splice(0)); if (until && until(g, ev)) break; } return ev; }, kinds = ev => ev.map(e => e.k);
// Panggung buatan: semua orang dijauhkan dan dibekukan, permainan berjalan
const stage = (o, seed) => { const g = make(seed, o); g.set = null; g.rule.state = 'play'; g.mind.before = () => {}; for (const m of g.men) { Object.assign(m, { ai: true, fix: false, toss: false, x: m.team ? 20 + m.num * .1 : -20 - m.num * .1, z: -30 + m.num * 1.5, wx: 0, wz: 0, ban: false }); if (m.gk) { m.x = g.at(m.team) * -51; m.z = 0; } } g.ball.own = 0; Object.assign(g.ball, { x: 0, z: 20, vx: 0, vz: 0, vy: 0, last: 0 }); return g; }, at = (g, id, x, z) => Object.assign(g.man(id), { x, z, vx: 0, vz: 0 }), own = (g, id) => { const m = g.man(id); g.ball.own = id; g.ball.x = m.x + .5; g.ball.z = m.z; g.ball.y = .11; m.lead = m.face = 0; m.reach = .5; };

{ // offside: penerima di belakang garis bek saat bola ditendang
  const go = (rx, key) => { const g = stage(); at(g, 10, 5, 10); at(g, 11, rx, 10); own(g, 10); g.strike(g.man(10), { key: key || 'X', to: g.man(11), pow: .4 }); return kinds(run(g, 4, (g, e) => e.some(x => x.k === 'offside') || g.ball.own === 11)); };
  assert(go(32).includes('offside'), 'di belakang bek terakhir = offside'); assert(!go(16).includes('offside'), 'sejajar atau di depan bek tidak offside');
  const g = stage(); at(g, 10, -25, 10); at(g, 11, -5, 10); for (const m of g.men) if (m.team && !m.gk) m.x = -30; own(g, 10); g.strike(g.man(10), { key: 'X', to: g.man(11), pow: .4 }); assert(!kinds(run(g, 3)).includes('offside'), 'di separuh lapangan sendiri tidak offside');
}
{ // offside tidak berlaku dari lemparan ke dalam, sepak gawang, dan sepak pojok
  for (const type of ['throw', 'corner', 'goalkick']) { const g = stage(); at(g, 11, 40, 20); g.rule.place({ type, team: 0, x: type === 'corner' ? L : type === 'throw' ? 30 : -47, z: 34 }); const k = g.man(g.set.taker); at(g, 11, 40, 20); g.strike(k, { key: 'O', to: g.man(11), pow: .6 }); assert.strictEqual(g.rule.off, null, type); }
}
{ // bola keluar: lemparan, sepak gawang, sepak pojok, dan semuanya kembali dimainkan
  const go = (last, x, z, vx, vz) => { const g = stage(); Object.assign(g.ball, { x, z, vx, vz, last }); let n = null; run(g, 3, g => (n = g.set) || g.rule.state === 'set'); return g.set; };
  let s = go(5, 0, 33, 0, 12); assert(s.type === 'throw' && s.team === 1); s = go(5, 51, 20, 12, 0); assert(s.type === 'goalkick' && s.team === 1); s = go(105, 51, 20, 12, 0); assert(s.type === 'corner' && s.team === 0 && s.z > 33); s = go(5, -51, 20, -12, 0); assert(s.type === 'corner' && s.team === 1);
}
{ // pelanggaran: di dalam kotak jadi penalti, tekel keras dari belakang kena kartu merah kalau peluang bersih
  let g = stage(); at(g, 10, 42, 3); own(g, 10); g.rule.foul(g.man(103), g.man(10), 1); assert(kinds(run(g, 3, g => g.set)).length && g.set.type === 'penalty' && g.set.team === 0 && Math.abs(g.set.x) === L - 11);
  g = stage(); at(g, 10, 25, 3); own(g, 10); for (const m of g.men) if (m.team && !m.gk) m.x = 0; g.rule.foul(g.man(103), g.man(10), 2); const ev = kinds(run(g, 4, g => g.set)); assert(g.set.type === 'direct' && g.rule.stat.red[1] === 1 && g.men.length === 21, 'pemain keluar lapangan');
  g = stage(); const m = g.man(104); m.yel = 1; for (let i = 0; i < 40 && !m.off; i++) { g.rule.state = 'play'; g.ball.own = 0; at(g, 10, -10, 0); g.rule.foul(m, g.man(10), 2); } assert(m.off && g.rule.stat.red[1] === 1, 'dua kartu kuning jadi merah');
}
{ // advantage: tim yang dilanggar tetap membawa bola, lalu peluit kalau bolanya hilang
  let g = stage(); at(g, 9, 10, 0); at(g, 10, 8, 2); own(g, 9); g.rule.foul(g.man(103), g.man(10), 0); assert(g.rule.adv && g.rule.state === 'play'); g.rule.touched(g.man(105), 'take'); assert(g.rule.state === 'dead' && g.rule.next.type === 'direct' && g.rule.next.team === 0);
}
{ // operan kaki ke kiper sendiri tidak boleh ditangkap; gol langsung dari tendangan tidak langsung tidak sah
  const g = stage(); at(g, 4, -35, 0); own(g, 4); g.man(4).lead = Math.PI; g.strike(g.man(4), { key: 'X', to: g.man(1), pow: .2, dir: Math.PI }); run(g, 4, g => g.ball.own === 1); assert(g.ball.own === 1 && !g.man(1).held, 'kiper memakai kaki');
  const q = stage(); q.rule.place({ type: 'indirect', team: 0, x: 30, z: 0 }); for (const m of q.men) if (m.id !== q.set.taker) m.z = 30; const k = q.man(q.set.taker); k.ai = true; q.strike(k, { key: 'K', tz: 0, pow: .3 }); run(q, 3, q => q.rule.state !== 'play'); assert(q.score[0] === 0 && q.rule.next.type === 'goalkick', 'tidak langsung: bukan gol');
  const d = stage(); d.rule.place({ type: 'direct', team: 0, x: 30, z: 0 }); for (const m of d.men) if (m.id !== d.set.taker) m.z = 30; d.strike(d.man(d.set.taker), { key: 'K', tz: 0, pow: .3 }); run(d, 3, d => d.rule.state !== 'play'); assert(d.score[0] === 1, 'langsung: gol');
}
{ // penendang tidak boleh menyentuh bola dua kali
  const g = stage(); g.rule.place({ type: 'direct', team: 0, x: 0, z: 0 }); const k = g.man(g.set.taker); g.strike(k, { key: 'X', pow: 0, dir: 0 }); assert(k.ban); for (const m of g.men) if (m !== k) m.z = 30; k.ai = true; run(g, 1); Object.assign(g.ball, { x: k.x + .3, z: k.z, vx: 0, vz: 0 }); run(g, .3); assert(g.ball.own !== k.id);
}
{ // lemparan dan tendangan sudut orang tidak bisa diarahkan keluar lapangan
  for (const [type, x, z, ux, uz] of [['throw', 10, 34, 0, 1], ['throw', 10, -34, .2, -1], ['corner', L, 34, 1, 1], ['corner', L, -34, 1, -1]]) { const g = stage(); g.join(1, 0); g.rule.place({ type, team: 0, x, z }); assert.strictEqual(g.users.get(1).man, g.set.taker); for (let i = 0; i < 60; i++) { g.stick(1, ux, uz); g.step(); } g.down(1, 'X'); g.up(1, 'X', .2); for (let i = 0; i < 200 && g.set; i++) { g.stick(1, ux, uz); g.step(); } assert(!g.set, type + ' ditendang'); run(g, .15); assert(Math.abs(g.ball.z) < W && Math.abs(g.ball.x) < L + .1, type + ' masuk lapangan'); }
}
{ // babak, tukar sisi, tambahan waktu, perpanjangan, adu penalti, lama laga bisa diubah
  for (const mins of [2, 6]) { const g = make(3, { mins, et: false }, ['mudah', 'mudah']); let flip = 0, d = g.dir[0]; const ev = run(g, mins * 60 * 3, g => { if (g.dir[0] !== d) { flip++; d = g.dir[0]; } return g.rule.state === 'end'; }); assert.strictEqual(g.rule.state, 'end'); assert.strictEqual(flip, 1, 'tukar sisi sekali'); assert(g.t > mins * 60 && g.t < mins * 60 * 1.5 + 30, 'lama ' + g.t); }
  const g = make(8, { mins: 2 }); g.score = [1, 1]; const real = g.rule.goal; g.rule.goal = t => { if (g.rule.so) return real(t); g.ball.vx *= -1; g.ball.x = Math.sign(g.ball.x) * (L - 1); }; const ev = run(g, 900, g => g.rule.state === 'end'); assert(g.rule.so, 'seri sampai adu penalti'); assert(g.rule.win >= 0 && g.rule.so.kicks[0].length >= 3); console.log('  adu penalti', JSON.stringify(g.rule.so.kicks), 'dtk', g.t | 0);
}
{ // orang memegang stik: pindah ke penerima operan, L1, dan tidak pernah memegang dua orang
  const g = make(11); g.join(1, 0); g.join(2, 0); g.join(3, 1); g.join(4, 1); let swaps = 0, was = g.users.get(1).man; for (let i = 0; i < 120 * 90; i++) { if (i % 40 === 0) for (const u of [1, 2, 3, 4]) { g.stick(u, g.rnd() * 2 - 1, g.rnd() * 2 - 1, g.rnd() < .5, g.rnd() < .2); const k = ['X', 'O', 'K', 'S', 'L1'][Math.floor(g.rnd() * 5)]; g.down(u, k); g.up(u, k, g.rnd() * .7); } g.step(); g.ev.length = 0; const ids = [...g.users.values()].map(u => u.man); assert.strictEqual(new Set(ids).size, 4); for (const u of g.users.values()) { const m = g.man(u.man); assert(m && m.team === u.team && !m.ai); } if (ids[0] !== was) { swaps++; was = ids[0]; } assert(Number.isFinite(g.ball.x + g.ball.y + g.ball.z)); } assert(swaps > 3); g.leave(2); assert.strictEqual(g.men.filter(m => !m.ai).length, 3); run(g, 5);
}
{ // empat orang menekan tombol sembarangan sepanjang laga, keluar masuk room, sampai peluit akhir
  for (let s = 1; s <= 4; s++) { const g = make(s * 77, { mins: 2, hand: true }, ['sulit', 'sulit']), on = new Set([1, 2, 3, 4]), team = u => u > 2 ? 1 : 0; for (const u of on) g.join(u, team(u)); let i = 0; for (; i < 120 * 900 && g.rule.state !== 'end'; i++) { if (i % 25 === 0) for (const u of on) { g.stick(u, g.rnd() * 2 - 1, g.rnd() * 2 - 1, g.rnd() < .5, g.rnd() < .2); const k = ['X', 'O', 'O', 'K', 'S', 'L1'][Math.floor(g.rnd() * 6)]; g.down(u, k); if (g.rnd() < .9) g.up(u, k, g.rnd()); } if (i % 4001 === 4000) { const u = 1 + Math.floor(g.rnd() * 4); if (on.delete(u)) g.leave(u); else { on.add(u); g.join(u, team(u)); } } g.step(); g.ev.length = 0; for (const m of g.men) assert(Number.isFinite(m.x + m.z + m.face + m.ph) && Math.abs(m.x) < 57 && Math.abs(m.z) < 38, 'posisi pemain'); assert(Number.isFinite(g.ball.x + g.ball.y + g.ball.z) && Math.abs(g.ball.x) < 75 && Math.abs(g.ball.z) < 75, 'posisi bola'); const own = [...g.users.values()].map(u => u.man); assert.strictEqual(new Set(own).size, own.length); for (const u of g.users.values()) { const m = g.man(u.man); assert(m && !m.ai && m.team === u.team); } assert.strictEqual(g.men.filter(m => !m.ai).length, own.length, 'pemain tanpa pemegang'); } assert.strictEqual(g.rule.state, 'end', 'laga selesai'); }
}
{ // laga bot: tidak macet, angka masuk akal
  let gol = 0, n = 5, pojok = 0; for (let s = 1; s <= n; s++) { const g = make(s * 101, { mins: 4, et: false }); let idle = 0; for (let i = 0; i < 120 * 600 && g.rule.state !== 'end'; i++) { g.step(); g.ev.length = 0; const b = g.ball; idle = g.rule.state === 'play' && !b.own && Math.hypot(b.vx, b.vz) < .3 ? idle + 1 : 0; assert(idle < 120 * 5, 'bola menganggur'); for (const m of g.men) assert(Number.isFinite(m.x + m.z + m.face)); } assert.strictEqual(g.rule.state, 'end'); gol += g.score[0] + g.score[1]; pojok += g.rule.stat.corner[0] + g.rule.stat.corner[1]; } console.log('  laga bot 4 menit: gol rata-rata', gol / n, 'pojok', pojok / n); assert(gol / n > .4 && gol / n < 6);
}
console.log('Semua tes peraturan lulus');
