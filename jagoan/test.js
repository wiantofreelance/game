// Jalankan: node test.js
require('./rules.js'); require('./net.js');
const assert = require('assert');
const { KIRI, KANAN, LOMPAT, TINJU, TENDANG, JURUS, JONGKOK, BANTING, LEN, WINS, MV, MOVE, CH, newMatch, clone, step, Bot, winner, HALF } = JAGOAN;
const ready = (a = 0, b = 0, x = 7000) => { const s = newMatch(a, b); while (s.phase !== 'tarung') step(s, 0, 0); s.p[0].x = -x / 2; s.p[1].x = x / 2; return s; };
const run = (s, n, a = 0, b = 0) => { const ev = []; for (let i = 0; i < n; i++) { step(s, typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b); ev.push(...s.ev); } return ev; };
const tap = b => i => i < 3 ? b : 0, has = (ev, k) => ev.some(e => e.k === k);

{ const s = ready(); const ev = run(s, 30, tap(TINJU)); assert(has(ev, 'tahan') && s.p[1].hp === 100, 'diam harus menahan'); assert(s.p[1].guard < 100); }
{ const s = ready(); const ev = run(s, 30, tap(TINJU), KANAN); assert(has(ev, 'kena') && s.p[1].hp < 100, 'berjalan mundur tidak menahan'); }
{ const s = ready(); run(s, 30, tap(TENDANG), KIRI); assert(s.p[1].hp <= 92); }
{ const s = ready(); const ev = run(s, 60, tap(BANTING)); assert(has(ev, 'banting') && s.p[1].hp < 100, 'bantingan menembus pertahanan'); }
{ const s = ready(0, 0, 30000); const ev = run(s, 90, tap(JURUS)); assert(has(ev, 'tembak') && has(ev, 'tahan') && s.p[1].hp === 99); assert(s.p[0].meter < 30); assert(has(run(s, 5, tap(JURUS)), 'kosong')); }
{ const s = ready(0, 0, 30000); s.p[0].meter = 100; const ev = run(s, 130, tap(JURUS), KIRI); assert(has(ev, 'pamungkas') && s.p[1].hp <= 75); }
{ const s = ready(); let n = 0; while (!has(run(s, 1, s.f % 22 < 3 ? TENDANG : KANAN & (s.p[1].x - s.p[0].x > 8000 ? 2 : 0)), 'pecah')) assert(n++ < 900, 'pertahanan harus bisa jebol'); }
{ const s = ready(); const ev = run(s, 90, i => i % 8 < 3 ? TINJU : 0, KANAN); assert(ev.filter(e => e.k === 'kena').some(e => e.c >= 2), 'pukulan bisa disambung'); }
// Tiap rangkaian: semua pukulan masuk berurutan kalau pukulan pertama kena, dari jarak dekat dan sedang, hadap kanan maupun kiri.
const BTN = { T: TINJU, K: TENDANG, B: BANTING };
function perform(s, seq, side) { // menekan tombol cepat, tiap 6 frame
  const dir = s.p[side].dir > 0 ? [KANAN, KIRI] : [KIRI, KANAN], pre = 'fbd'.includes(seq[0]) ? { f: dir[0], b: dir[1], d: JONGKOK }[seq[0]] : 0, keys = seq.replace(/^[fbds]/, '');
  if (seq[0] === 's') Object.assign(s.p[side], { st: 'kuda', t: 3, seq: 's' });
  return i => { const k = Math.floor(i / 6), b = keys[k]; return b ? (k ? 0 : pre) | (i % 6 < 3 ? BTN[b] : 0) : 0; };
}
const bad = [];
for (let c = 0; c < CH.length; c++) for (const seq in MV[c]) for (const x of [5400, 6800]) for (const side of [0, 1]) {
  const s = ready(side ? 1 : c, side ? c : 1, x); s.p[1 - side].idle = 0;
  const go = perform(s, seq, side), back = side ? KIRI : KANAN, ev = run(s, 90, side ? back : go, side ? go : back), n = seq.replace(/[fbds]/, '').length;
  const hits = ev.filter(e => e.k === 'kena');
  if (!(hits.length === n && hits[n - 1].c === n && hits[n - 1].nm === (MV[c][seq].nama || ''))) bad.push(`${CH[c].name} ${seq} jarak ${x} sisi ${side}: ${hits.map(e => e.c + e.nm)}`);
}
assert(!bad.length, bad.join('\n'));
// Nama gerakan tidak kembar dan tiap jagoan punya satu yang melambungkan dari arah + tombol.
{ const all = MV.flatMap(l => Object.values(l).filter(m => m.nama).map(m => m.nama)); assert.strictEqual(new Set(all).size, all.length); for (const l of MV) assert(Object.entries(l).some(([k, m]) => /^[fbd].{1,2}$/.test(k) && m.lift)); }
// Atas, tengah, bawah: siapa menahan apa.
for (const [seq, stand, duck] of [['T', 'tahan', ''], ['K', 'tahan', 'kena'], ['dK', 'kena', 'tahan'], ['fK', 'tahan', 'kena'], ['fT', 'tahan', '']]) {
  for (const [hold, want] of [[0, stand], [JONGKOK, duck]]) { const s = ready(0, 1, 6800); run(s, 6, 0, hold); const ev = run(s, 26, perform(s, seq, 0), hold); assert.strictEqual(has(ev, 'kena') ? 'kena' : has(ev, 'tahan') ? 'tahan' : '', want, seq + ' lawan ' + (hold ? 'jongkok' : 'berdiri')); }
}
{ const s = ready(0, 1, 6000); run(s, 6, 0, JONGKOK); assert(!has(run(s, 40, tap(BANTING), JONGKOK), 'banting'), 'orang jongkok tidak bisa dibanting'); }
{ const s = ready(0, 1, 24000); const ev = run(s, 90, tap(JURUS), JONGKOK); assert(!has(ev, 'kena') && !has(ev, 'tahan'), 'sandal lewat di atas orang jongkok'); }
// Lambungan bisa disambung di udara, tetapi ada batasnya.
{ const s = ready(0, 1, 6000); const g = perform(s, 'dTT', 0), ev = run(s, 220, i => i < 12 ? g(i) : i < 45 ? 0 : i % 8 < 3 ? TINJU : 0, KANAN); const best = Math.max(...ev.filter(e => e.k === 'kena').map(e => e.c)); assert(best >= 3 && best <= 9, 'sambungan udara ' + best); }
for (let c = 0; c < CH.length; c++) { // Lompatan bisa menghindari jurus jarak jauh, minimal pada satu saat yang tepat.
  let ok = false; for (let w = 0; w < 60 && !ok; w++) { const s = ready(c, 1, 24000); run(s, 90, tap(JURUS), i => i >= w && i < w + 4 ? LOMPAT : 0); ok = s.p[1].hp === CH[1].hp; } assert(ok, CH[c].name);
}
// Memainkan urutan perintah: tiap perintah ditekan begitu jagoannya bebas.
function route(c, o, x, list, wall = 0) {
  const s = ready(c, o, x), ev = []; if (wall) { s.p[1].x = HALF - 500; s.p[0].x = HALF - 500 - x; }
  let q = [], k = 0, idle = 0;
  for (let n = 0; n < 420 && s.phase === 'tarung'; n++) {
    const p = s.p[0], free = ['diam', 'jalan', 'kuda'].includes(p.st) && !s.stop;
    if (!q.length && free && k < list.length) { const g = list[k++], [cmd, wait] = g.split(':'); q = Array(+wait || 0).fill(0); const seq = p.st === 'kuda' ? cmd.replace(/^s/, '') : cmd, f = perform({ p: [p, 0] }, seq, 0); for (let i = 0; i < seq.replace(/[fbd]/, '').length * 6; i++) q.push(f(i)); }
    step(s, q.length ? q.shift() : 0, KANAN); ev.push(...s.ev); if (k >= list.length && !q.length && idle++ > 150) break;
  }
  const hits = ev.filter(e => e.k === 'kena'); return { s, ev, hits, c: Math.max(0, ...hits.map(h => h.c)), lost: CH[o].hp - s.p[1].hp, nm: hits.map(h => h.c + (h.nm || '-')) };
}
// Combo utama: pembuka, isian, gasing, penutup. Kerusakannya terasa tetapi tidak lebih dari 45% darah.
for (const [c, list, min] of [[0, ['dTT', 'T', 'fT', 'TTB'], 6], [4, ['bK', 'KKKK'], 4], [4, ['bK', 'KKK', 'fK'], 4]]) {
  const r = route(c, 1, 6000, list); console.log(CH[c].name, list.join(' '), r.nm.join(' '), r.lost); assert(r.c >= min && r.ev.filter(e => e.gs).length === 1 && r.lost >= 22 && r.lost <= 45, 'combo utama');
}
for (let c = 0; c < CH.length; c++) for (const a of Object.keys(MV[c]).filter(k => MV[c][k].lift && k[0] !== 's')) for (const b of Object.keys(MV[c]).filter(k => k[0] !== 's')) { const r = route(c, 1, 5600, [a, b, b, b]); assert(r.c <= 10 && r.lost <= 60, CH[c].name + a + b + r.c + ' ' + r.lost); }
{ const r = route(0, 1, 6000, ['TTT', 'fT'], 1); assert(has(r.ev, 'tembok') && r.ev.filter(e => e.k === 'tembok').length === 1, 'terlempar ke tembok harus menempel'); assert(r.c >= 4, 'yang menempel bisa dipukul lagi ' + r.nm); }
// Memotong serangan lawan lebih sakit dan sundulan helm melambungkannya.
{ const s = ready(4, 2, 7000); const ev = run(s, 40, perform(s, 'fT', 0), i => i >= 4 && i < 7 ? TENDANG : 0); assert(ev.some(e => e.k === 'kena' && e.cb && e.lift), 'pukulan balasan'); }
// Jerat menarik lawan sampai dekat.
{ const s = ready(0, 1, 11000); run(s, 60, perform(s, 'bB', 0), i => i < 20 ? KANAN : 0); assert(s.p[1].x - s.p[0].x < 7500, 'jerat ' + (s.p[1].x - s.p[0].x)); }
// Tarik gas: makin lama ditahan makin sakit dan makin jauh, dan bisa direm.
{ const go = n => { const s = ready(4, 1, 6000); s.p[1].x = s.p[0].x + 8500 + n * 260; run(s, 120, i => i < 2 + n ? KANAN | TENDANG : 0, KANAN); return CH[1].hp - s.p[1].hp; }; assert(go(34) > go(2), 'gas ' + go(34) + ' ' + go(2)); const s = ready(4, 1, 30000), ev = run(s, 40, i => i < 20 ? KANAN | TENDANG : KIRI | TENDANG); assert(has(ev, 'rem') && !has(ev, 'kena')); }
// Kibasan sarung menghalau lemparan.
{ let ok = 0; for (let w = 0; w < 50; w++) { const s = ready(0, 1, 24000); s.p[1].meter = 60; const g = i => i < w ? KIRI : i < w + 3 ? KIRI | TENDANG : KIRI; const ev = run(s, 70, g, tap(JURUS)); if (has(ev, 'tabrak') && s.p[0].hp === CH[0].hp) ok++; } assert(ok > 4, 'tepis ' + ok); }
// Kuda-kuda: tidak menahan serangan, selesai sendiri.
{ const s = ready(4, 1, 30000); run(s, 30, perform(s, 'bT', 0)); assert.strictEqual(s.p[0].st, 'kuda'); run(s, 80); assert.strictEqual(s.p[0].st, 'diam'); }
{ const s = ready(); run(s, 60 * 60 + 5); assert.deepStrictEqual([s.phase, ...s.wins], ['usai', 1, 1]); } // waktu habis, seri
// Pengaturan durasi dan jumlah ronde.
for (const len of LEN) for (const win of WINS) {
  const s = newMatch(0, 1, { len, win }); let rounds = 0;
  if (!len) { run(s, 60 * 200); assert.strictEqual(s.phase, 'tarung', 'tanpa batas waktu tidak boleh berhenti sendiri'); }
  while (s.phase !== 'tamat') { if (s.phase === 'tarung' && (!len || s.round % 2)) s.p[1].hp = 0; step(s, 0, 0); if (s.ev.some(e => e.k === 'ko' || e.k === 'waktu')) rounds++; if (s.phase === 'tarung' && len) assert(s.time <= len * 60); assert(s.f < 60 * 1500); }
  assert.strictEqual(Math.max(...s.wins), win); assert(rounds >= win && s.round === rounds);
}
// Gambar: tiap gerakan punya posenya sendiri, dan semua tendangan benar-benar mengeluarkan kaki, termasuk yang terlihat terlambat.
{
  globalThis.matchMedia = () => ({ matches: false }); require('./gerak.js');
  const SCENE = new Function(require('fs').readFileSync(__dirname + '/scene.js', 'utf8') + ';return SCENE')();
  const look = new Map(), body = (q, r) => GERAK.LIMB.reduce((n, k) => n + Math.hypot(q[k][0] - r[k][0], q[k][1] - r[k][1]), 0) + Math.abs(q.hip - r.hip) + (q.h > .5 ? Math.abs(q.tx - r.tx) + Math.abs(q.ty - r.ty) : 0);
  for (const st in MOVE) { const m = MOVE[st], ch = parseInt(st) || 0, p = t => ({ st, t, x: 0, y: 0, ch, dir: 1, isi: 0 });
    assert(GERAK.ANIM[m.anim], st + ' belum digambar: ' + m.anim); assert(body(SCENE.pose(p(m.s), {}, 1), SCENE.pose({ ...p(0), st: 'diam' }, {}, 1)) > 60, st + ' terlalu mirip sikap diam');
    if (/^[04]/.test(st)) look.set(m.anim, SCENE.pose(p(m.s), {}, 1));
    let q = SCENE.pose(p(0), {}, 1); for (let t = .5; t < m.s + m.a + m.r; t += .5) { const r = SCENE.pose(p(t), {}, 1); for (const k of GERAK.LIMB) assert(r[k].every(Number.isFinite) && Math.hypot(r[k][0] - q[k][0], r[k][1] - q[k][1]) < 44, st + ' melompat di ' + t + ' ' + k); q = r; }
    if (/K$|gU/.test(st) && SCENE.pose(p(m.s), {}, 1).h < .5) for (const late of [0, 8, m.s + m.a + 4]) { SCENE.reset(); let n = 0; for (let t = late; t < m.s + m.a + m.r; t++) { const a = p(t), v = SCENE.show(0, a, t, 1); const r = SCENE.pose({ ...a, t: v }, {}, 1); if (Math.max(r.ff[0], r.fb[0]) >= 50 || Math.max(r.ff[1], r.fb[1]) > 28) n++; } assert(n >= (late > m.s ? 2 : 4), st + ' kakinya tidak keluar, terlambat ' + late + ': ' + n); }
  }
  // Bang Jago dan Bang Ojek tidak berbagi gerakan dengan siapa pun, dan tiap gerakannya berbeda saat kena.
  for (const c of [0, 4]) { const mine = new Set(Object.values(MV[c]).map(m => m.anim)); assert(mine.size >= 15, CH[c].name + ' ' + mine.size); MV.forEach((l, o) => { if (o !== c) for (const k in l) assert(!mine.has(l[k].anim), l[k].anim); }); }
  const L = [...look]; L.forEach(([a, q], i) => L.slice(i + 1).forEach(([b, r]) => assert(body(q, r) > 22, a + ' mirip ' + b + ' ' + body(q, r))));
}

// Pertandingan bot selalu selesai, dan tidak ada jagoan yang jauh lebih kuat.
const N = CH.length, wins = CH.map(() => 0), games = CH.map(() => 0); let frames = 0, total = 0, side = 0;
for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (let k = 0; k < 10; k++) {
  const s = newMatch(a, b), x = new Bot(2), y = new Bot(2);
  while (s.phase !== 'tamat') { step(s, x.next(s, 0), y.next(s, 1)); assert(s.f < 60 * 500, 'tidak selesai'); for (const p of s.p) assert(Number.isInteger(p.x) && Number.isInteger(p.y) && Math.abs(p.x) <= HALF && p.hp >= 0 && p.meter <= 100, JSON.stringify(p)); }
  const w = winner(s); frames += s.f; total++; if (w === 0) side++; if (a !== b) { games[a]++; games[b]++; if (w === 0) wins[a]++; if (w === 1) wins[b]++; }
}
const strong = [0, 0]; for (let k = 0; k < 60; k++) { const s = newMatch(0, 0), x = new Bot(2), y = new Bot(0); while (s.phase !== 'tamat') step(s, x.next(s, 0), y.next(s, 1)); if (winner(s) >= 0) strong[winner(s)]++; }
assert(strong[0] > strong[1] * 2, 'bot sulit harus lebih kuat dari bot mudah');

// Dua HP dengan jeda koneksi yang berubah-ubah dan paket hilang harus berakhir sama persis.
function duel(lag, jitter, loss, delay, gap = 0, a = 0, b = 3, opt) { // gap: kirim teratur tiap sekian frame, seperti jalur server
  const A = [new NET.Rollback(newMatch(a, b, opt), 0, delay), new NET.Rollback(newMatch(a, b, opt), 1, delay)], bots = [new Bot(2), new Bot(2)], wire = []; let back = 0, t = 0;
  const held = [0, 0], start = [0, lag];
  for (; t < 60 * 60 && !A.every(r => r.sure().phase === 'tamat'); t++) {
    for (const m of wire.filter(m => m.at <= t)) { wire.splice(wire.indexOf(m), 1); A[m.to].take(m.m); }
    for (const i of [0, 1]) if (t >= start[i]) {
      const r = A[i], inp = bots[i].next(r.s, i), before = r.f; if (r.dirty < before) back = Math.max(back, before - r.dirty);
      r.tick(inp);
      if (gap ? t % gap === 0 : inp !== held[i] || t % 5 === 0) { held[i] = inp; if (Math.random() >= loss) wire.push({ at: t + lag + Math.floor(Math.random() * jitter), to: 1 - i, m: JSON.parse(JSON.stringify(r.packet())) }); }
    }
  }
  const f = Math.min(...A.map(r => Math.min(r.conf + 1, r.f))), at = r => f === r.f ? r.s : r.saves.get(f);
  r0 = JSON.stringify({ ...at(A[0]), ev: 0 }); r1 = JSON.stringify({ ...at(A[1]), ev: 0 });
  assert.strictEqual(r0, r1, 'dua layar berbeda');
  // Pembanding: dihitung ulang dari awal hanya dengan tombol yang sudah pasti.
  const s = newMatch(a, b, opt); for (let k = 0; k < f; k++) step(s, A[0].mine[k], A[1].mine[k]);
  assert.strictEqual(JSON.stringify({ ...s, ev: 0 }), r0);
  return { jeda: Math.round(lag * 16.7) + ' ms', mundur: back, menunggu: A[0].waits + A[1].waits, frame: f, selisih: Math.abs(A[0].f - A[1].f) };
}
let r0, r1;
const net = [[1, 2, 0, 2], [4, 3, .1, 3], [9, 5, 0, 4], [14, 8, .05, 5], [14, 6, .05, 7, 6]].map(x => { let o; for (let k = 0; k < 6; k++) o = duel(x[0], x[1], x[2], x[3], x[4] || 0, k % N, (k * 3 + 4) % N, { len: LEN[k % 3], win: WINS[k % 3] }); return o; });
const use = {}; { for (let k = 0; k < 80; k++) { const s = newMatch(k % N, (k + 1) % N), x = new Bot(2), y = new Bot(2); while (s.phase !== 'tamat') { step(s, x.next(s, 0), y.next(s, 1)); for (const e of s.ev) if (e.k === 'kena' && e.nm) use[e.nm] = (use[e.nm] || 0) + 1; } } }
console.log('Semua tes lulus.', { gerakanTerpakai: Object.keys(use).length + ' dari ' + MV.flatMap(l => Object.values(l).filter(m => m.nama)).length, detik: Math.round(frames / total / 60), menangKiri: +(side / total).toFixed(2), kuat: wins.map((w, i) => `${CH[i].name} ${Math.round(w / games[i] * 100)}%`), sulitLawanMudah: strong }); console.table(net);
