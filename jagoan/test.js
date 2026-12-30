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
const BTN = { T: TINJU, K: TENDANG };
function perform(s, seq, side) { // menekan tombol cepat, tiap 6 frame
  const dir = s.p[side].dir > 0 ? [KANAN, KIRI] : [KIRI, KANAN], pre = 'fbd'.includes(seq[0]) ? { f: dir[0], b: dir[1], d: JONGKOK }[seq[0]] : 0, keys = pre ? seq.slice(1) : seq;
  return i => { const k = Math.floor(i / 6), b = keys[k]; return b ? (k ? 0 : pre) | (i % 6 < 3 ? BTN[b] : 0) : 0; };
}
const bad = [];
for (let c = 0; c < CH.length; c++) for (const seq in MV[c]) for (const x of [5400, 6800]) for (const side of [0, 1]) {
  const s = ready(side ? 1 : c, side ? c : 1, x); s.p[1 - side].idle = 0;
  const go = perform(s, seq, side), back = side ? KIRI : KANAN, ev = run(s, 90, side ? back : go, side ? go : back), n = seq.replace(/[fbd]/, '').length;
  const hits = ev.filter(e => e.k === 'kena');
  if (!(hits.length === n && hits[n - 1].c === n && hits[n - 1].nm === (MV[c][seq].nama || ''))) bad.push(`${CH[c].name} ${seq} jarak ${x} sisi ${side}: ${hits.map(e => e.c + e.nm)}`);
}
assert(!bad.length, bad.join('\n'));
// Nama gerakan tidak kembar dan tiap jagoan punya satu yang melambungkan dari arah + tombol.
{ const all = MV.flatMap(l => Object.values(l).filter(m => m.nama).map(m => m.nama)); assert.strictEqual(new Set(all).size, all.length); for (const l of MV) assert(Object.entries(l).some(([k, m]) => /^[fbd].$/.test(k) && m.lift)); }
// Atas, tengah, bawah: siapa menahan apa.
for (const [seq, stand, duck] of [['T', 'tahan', ''], ['K', 'tahan', 'kena'], ['dK', 'kena', 'tahan'], ['fT', 'tahan', 'kena'], ['bK', 'tahan', '']]) {
  for (const [hold, want] of [[0, stand], [JONGKOK, duck]]) { const s = ready(0, 1, 6800); run(s, 6, 0, hold); const ev = run(s, 26, perform(s, seq, 0), hold); assert.strictEqual(has(ev, 'kena') ? 'kena' : has(ev, 'tahan') ? 'tahan' : '', want, seq + ' lawan ' + (hold ? 'jongkok' : 'berdiri')); }
}
{ const s = ready(0, 1, 6000); run(s, 6, 0, JONGKOK); assert(!has(run(s, 40, tap(BANTING), JONGKOK), 'banting'), 'orang jongkok tidak bisa dibanting'); }
{ const s = ready(0, 1, 24000); const ev = run(s, 90, tap(JURUS), JONGKOK); assert(!has(ev, 'kena') && !has(ev, 'tahan'), 'sandal lewat di atas orang jongkok'); }
// Lambungan bisa disambung di udara, tetapi ada batasnya.
{ const s = ready(0, 1, 6000); const g = perform(s, 'bT', 0), ev = run(s, 200, i => i < 6 ? g(i) : i < 27 ? 0 : i % 8 < 3 ? TINJU : 0, KANAN); const best = Math.max(...ev.filter(e => e.k === 'kena').map(e => e.c)); assert(best >= 3 && best <= 6, 'sambungan udara ' + best); }
for (let c = 0; c < CH.length; c++) { // Lompatan bisa menghindari jurus jarak jauh, minimal pada satu saat yang tepat.
  let ok = false; for (let w = 0; w < 60 && !ok; w++) { const s = ready(c, 1, 24000); run(s, 90, tap(JURUS), i => i >= w && i < w + 4 ? LOMPAT : 0); ok = s.p[1].hp === CH[1].hp; } assert(ok, CH[c].name);
}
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
  globalThis.matchMedia = () => ({ matches: false });
  const SCENE = new Function(require('fs').readFileSync(__dirname + '/scene.js', 'utf8') + ';return SCENE')();
  const idle = JSON.stringify(SCENE.pose({ st: 'entah', t: 0, x: 0, ch: 0, dir: 1 }, {}, 1));
  for (const st in MOVE) { const m = MOVE[st], p = t => ({ st, t, x: 0, y: 0, ch: 0, dir: 1 });
    assert.notStrictEqual(JSON.stringify(SCENE.pose(p(m.s), {}, 1)), idle, st + ' belum digambar: ' + m.anim);
    if (/K$|gU/.test(st)) for (const late of [0, 8, m.s + m.a + 4]) { SCENE.reset(); let n = 0; for (let t = late; t < m.s + m.a + m.r; t++) if (SCENE.pose(SCENE.hold(0, p(t)), {}, 1).ff[0] >= 50) n++; assert(n >= 5, st + ' kakinya tidak keluar, terlambat ' + late); }
  }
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
