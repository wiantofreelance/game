// Jalankan: node test.js
require('./rules.js'); require('./net.js');
const assert = require('assert');
const { KIRI, KANAN, LOMPAT, TINJU, TENDANG, JURUS, JONGKOK, BANTING, LEN, WINS, MV, GULAT, PAM, JELMA, MOVE, CH, newMatch, clone, step, Bot, winner, HALF } = JAGOAN;
const ready = (a = 0, b = 0, x = 7000) => { const s = newMatch(a, b); while (s.phase !== 'tarung') step(s, 0, 0); s.p[0].x = -x / 2; s.p[1].x = x / 2; return s; };
const run = (s, n, a = 0, b = 0) => { const ev = []; for (let i = 0; i < n; i++) { step(s, typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b); ev.push(...s.ev); } return ev; };
const tap = b => i => i < 3 ? b : 0, has = (ev, k) => ev.some(e => e.k === k);

{ const s = ready(); const ev = run(s, 30, tap(TINJU)); assert(has(ev, 'tahan') && s.p[1].hp === 100, 'diam harus menahan'); assert(s.p[1].guard < 100); }
{ const s = ready(); const ev = run(s, 30, tap(TINJU), KANAN); assert(has(ev, 'kena') && s.p[1].hp < 100, 'berjalan mundur tidak menahan'); }
{ const s = ready(); run(s, 30, tap(TENDANG), KIRI); assert(s.p[1].hp <= 92); }
{ const s = ready(); const ev = run(s, 60, tap(BANTING)); assert(has(ev, 'banting') && s.p[1].hp < 100, 'bantingan menembus pertahanan'); }
{ const s = ready(0, 0, 30000); const ev = run(s, 90, tap(JURUS)); assert(has(ev, 'tembak') && has(ev, 'tahan') && s.p[1].hp === 99); assert(s.p[0].meter < 30); assert(has(run(s, 5, tap(JURUS)), 'kosong')); }
{ const s = ready(0, 0, 30000); s.p[0].meter = 100; assert(!has(run(s, 40, tap(JURUS), KIRI), 'pamungkas'), 'darah penuh belum boleh pamungkas'); }
{ const s = ready(0, 0, 30000); s.p[0].hp = 29; s.p[0].meter = 0; const ev = run(s, 130, tap(JURUS), KIRI); assert(has(ev, 'pamungkas') && s.p[1].hp <= 91 && s.p[0].kuat > 0, 'pamungkas saat darah tipis'); assert(!JAGOAN.last(s.p[0]), 'sekali tiap ronde'); const hit = k => { const s = ready(0, 1); s.p[0].kuat = k; run(s, 30, tap(TENDANG), KIRI); return CH[1].hp - s.p[1].hp; }; assert(hit(300) > hit(0), 'pamungkas memperkuat'); }
{ const s = ready(); let n = 0; while (!has(run(s, 1, s.f % 22 < 3 ? TENDANG : KANAN & (s.p[1].x - s.p[0].x > 8000 ? 2 : 0)), 'pecah')) assert(n++ < 900, 'pertahanan harus bisa jebol'); }
{ const s = ready(); const ev = run(s, 90, i => i % 8 < 3 ? TINJU : 0, KANAN); assert(ev.filter(e => e.k === 'kena').some(e => e.c >= 2), 'pukulan bisa disambung'); }
// Tiap rangkaian: semua pukulan masuk berurutan kalau pukulan pertama kena, dari jarak dekat dan sedang, hadap kanan maupun kiri.
const BTN = { T: TINJU, K: TENDANG, B: BANTING };
function perform(s, seq, side) { // menekan tombol cepat, tiap 6 frame
  const dir = s.p[side].dir > 0 ? [KANAN, KIRI] : [KIRI, KANAN], pre = 'fbd'.includes(seq[0]) ? { f: dir[0], b: dir[1], d: JONGKOK }[seq[0]] : 0, keys = seq.replace(/^[fbdsuv]/, '');
  if ('suv'.includes(seq[0])) Object.assign(s.p[side], { st: 'kuda', t: 3, seq: seq[0] });
  return i => { const k = Math.floor(i / 6), b = keys[k]; return b ? (k ? 0 : pre) | (i % 6 < 3 ? BTN[b] : 0) : 0; };
}
const bad = [];
for (let c = 0; c < CH.length; c++) for (const seq in MV[c]) for (const x of [5400, 6800]) for (const side of [0, 1]) {
  const s = ready(side ? 1 : c, side ? c : 1, x); s.p[1 - side].idle = 0;
  const go = perform(s, seq, side), back = side ? KIRI : KANAN, ev = run(s, 90, side ? back : go, side ? go : back), n = seq.replace(/^[fbdsuv]/, '').length;
  const hits = ev.filter(e => e.k === 'kena'), chain = [...Array(n).keys()].map(j => MV[c][seq.slice(0, seq.length - j)]).filter(Boolean);
  if (chain.some(m => m.diam || m.ulang || m.cekal)) continue; // mengelak, Seribu Tinju, dan bantingan Barong diperiksa sendiri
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
    if (!q.length && free && k < list.length) { const g = list[k++], [cmd, wait] = g.split(':'); q = Array(+wait || 0).fill(0); const seq = p.st === 'kuda' ? cmd.replace(/^[suv]/, '') : cmd, f = perform({ p: [p, 0] }, seq, 0); for (let i = 0; i < seq.replace(/[fbd]/, '').length * 6; i++) q.push(f(i)); }
    step(s, q.length ? q.shift() : 0, KANAN); ev.push(...s.ev); if (k >= list.length && !q.length && idle++ > 150) break;
  }
  const hits = ev.filter(e => e.k === 'kena'); return { s, ev, hits, c: Math.max(0, ...hits.map(h => h.c)), lost: CH[o].hp - s.p[1].hp, nm: hits.map(h => h.c + (h.nm || '-')) };
}
// Combo utama: pembuka, isian, gasing, penutup. Kerusakannya terasa tetapi tidak lebih dari 45% darah.
for (const [c, list, min] of [[0, ['dTT', 'T', 'fT', 'TTB'], 6], [4, ['bK', 'KKKK'], 4], [4, ['bK', 'KKK', 'fK'], 4], ...[1, 2, 3, 5, 6, 7, 8, 9, 10].map(c => [c, CH[c].combo, 4])]) {
  const r = route(c, 1, 6000, list); console.log(CH[c].name, list.join(' '), r.nm.join(' '), r.lost); assert(r.c >= min && (c === 1 || r.ev.filter(e => e.gs).length === 1) && r.lost >= 20 && r.lost <= 45, 'combo utama');
}
for (let c = 0; c < CH.length; c++) for (const a of Object.keys(MV[c]).filter(k => MV[c][k].lift && !/^[suv]/.test(k))) for (const b of Object.keys(MV[c]).filter(k => !/^[suv]/.test(k))) { const r = route(c, 1, 5600, [a, b, b, b]); assert((r.c <= 10 || c === 8) && r.lost <= 62, CH[c].name + a + b + r.c + ' ' + r.lost); }
{ const r = route(0, 1, 6000, ['TTT', 'fT'], 1); assert(has(r.ev, 'tembok') && r.ev.filter(e => e.k === 'tembok').length === 1, 'terlempar ke tembok harus menempel'); assert(r.c >= 4, 'yang menempel bisa dipukul lagi ' + r.nm); }
// Memotong serangan lawan lebih sakit dan sundulan helm melambungkannya.
{ const s = ready(4, 2, 7000); const ev = run(s, 40, perform(s, 'fT', 0), i => i >= 4 && i < 7 ? TENDANG : 0); assert(ev.some(e => e.k === 'kena' && e.cb && e.lift), 'pukulan balasan'); }
// Jerat menarik lawan sampai dekat.
{ const s = ready(0, 1, 11000); run(s, 60, perform(s, 'bB', 0), i => i < 20 ? KANAN : 0); assert(s.p[1].x - s.p[0].x < 7500, 'jerat ' + (s.p[1].x - s.p[0].x)); }
// Tarik gas: makin lama ditahan makin sakit dan makin jauh, dan bisa direm.
{ const go = n => { const s = ready(4, 1, 6000); s.p[1].x = s.p[0].x + 8500 + n * 260; run(s, 120, i => i < 2 + n ? KANAN | TENDANG : 0, KANAN); return CH[1].hp - s.p[1].hp; }; assert(go(34) > go(2), 'gas ' + go(34) + ' ' + go(2)); const s = ready(4, 1, 30000), ev = run(s, 40, i => i < 20 ? KANAN | TENDANG : KIRI | TENDANG); assert(has(ev, 'rem') && !has(ev, 'kena')); }
// Kibasan sarung menghalau lemparan.
{ let ok = 0; for (let w = 0; w < 50; w++) { const s = ready(0, 1, 24000); s.p[1].meter = 60; const g = i => i < w ? KIRI : i < w + 3 ? KIRI | TENDANG : KIRI; const ev = run(s, 70, g, tap(JURUS)); if (has(ev, 'tabrak') && s.p[0].hp === CH[0].hp) ok++; } assert(ok > 4, 'tepis ' + ok); }
// Salam Binjai: empat kali tinju jadi Seribu Tinju, terus ditekan makin banyak, dan tidak punya tendangan.
{ const go = more => { const s = ready(8, 1, 6000), ev = run(s, 170, i => i < (more ? 110 : 24) && i % 6 < 3 ? TINJU : 0, KANAN); return ev.filter(e => e.k === 'kena').length; }; assert(go(0) >= 10 && go(1) > go(0) + 4, 'seribu tinju ' + go(0) + ' ' + go(1)); for (const k in MV[8]) if (/K$/.test(k)) assert(MV[8][k].diam, k); }
{ const s = ready(8, 1, 6000), ev = run(s, 40, i => i < 3 ? TENDANG : 0, i => i >= 1 && i < 4 ? TINJU : 0); assert(!has(ev, 'kena') && !has(ev, 'tahan'), 'elak'); }
// Pak Ded: Siaga menangkap pukulan, dan borgol bisa dilepas.
{ const s = ready(2, 1, 6000); Object.assign(s.p[0], { st: 'kuda', t: 3, seq: 's' }); const ev = run(s, 50, 0, tap(TENDANG)); assert(has(ev, 'tangkis') && s.p[0].hp === CH[2].hp && s.p[1].hp < CH[1].hp, 'siaga'); }
{ const go = lepas => { const s = ready(2, 1, 5600), ev = run(s, 110, i => i < 3 || (i > 8 && i % 8 < 3) ? BANTING : 0, i => lepas && i > 12 && i % 6 < 3 ? BANTING : 0); return [ev.filter(e => e.k === 'borgol').length, CH[1].hp - s.p[1].hp]; }; const a = go(0), b = go(1); assert(a[0] === 2 && b[0] < 2 && b[1] < a[1], 'borgol ' + a + ' ' + b); }
// Mbak Jamu: melambungkan memberi botol, diminum menambah darah, ditumpahkan membuat yang lari terpeleset.
{ const s = ready(5, 1, 6000); run(s, 40, perform(s, 'bT', 0), KANAN); assert.strictEqual(s.p[0].botol, 1); const t = ready(5, 1, 30000); t.p[0].botol = 2; t.p[0].hp = 40; const ev = run(t, 50, perform(t, 'bB', 0)); assert(has(ev, 'minum') && t.p[0].hp === 46 && t.p[0].botol === 1); run(t, 40, perform(t, 'dB', 0)); assert(t.shots.some(x => x.licin)); t.p[1].x = t.p[0].x + 12500; const e2 = run(t, 70, 0, i => i % 40 < 3 || (i > 6 && i < 60) ? KIRI : 0); assert(e2.some(e => e.nm === 'Terpeleset'), 'licin'); }
// Mang Bakso tetap maju, Bu Yayuk mengejar hitungan.
{ const s = ready(6, 1, 6400), ev = run(s, 40, perform(s, 'fT', 0), i => i >= 2 && i < 5 ? TINJU : 0); assert(ev.some(e => e.kebal) && s.p[1].hp < CH[1].hp, 'badan badak'); }
{ const s = ready(1, 0, 6000); let ev = [], q = 0; for (let i = 0; i < 60; i++) { const p = s.p[0], m = MOVE[p.st]; if (m && p.t === m.s + m.a && !s.stop) q = 3; step(s, i < 3 || q-- > 0 ? TINJU : 0, KANAN); ev.push(...s.ev); } assert(has(ev, 'pas'), 'hitungan'); }
// Acek Kue Gunting: keempat kue keluar, tidak berurutan sama, dan yang dilempar tergantung keadaan (acak).
{ const all = new Set(), first = new Set(); for (let w = 0; w < 24; w++) { const s = ready(9, 1, 30000); run(s, w); let last = ''; for (let k = 0; k < 5; k++) { s.p[0].meter = 100; s.shots = []; const e = run(s, 60, tap(JURUS)).find(e => e.k === 'kue'); assert(e && e.nm !== last, 'kue berulang'); last = e.nm; all.add(last); if (!k) first.add(last); } } assert.strictEqual(all.size, 4); assert(first.size >= 3, 'kue kurang acak'); }
{ for (const [n, kue] of JAGOAN.KUE.entries()) { let ok = 0; for (let w = 0; w < 60 && !ok; w++) { const s = ready(9, 1, 20000); run(s, w); const ev = run(s, 90, tap(JURUS), KANAN); ok = ev.some(e => e.k === 'kena' && e.nm === kue.nama); } assert(ok, kue.nama + ' tidak pernah kena'); } }
// Barong: semua rangkaian banting bisa dilakukan, lawan lepas hanya kalau tebakannya tepat, dan kerusakannya dibatasi.
{
  const nama = Object.values(GULAT).map(g => g.nama); assert.strictEqual(new Set([...nama, ...MV.flatMap(l => Object.values(l).map(m => m.nama || ''))]).size, nama.length + new Set(MV.flatMap(l => Object.values(l).map(m => m.nama || ''))).size, 'nama bantingan kembar');
  const main = (key, tebak, o = 1, x = 6000, side = 0, wall = 0) => {
    const s = ready(side ? o : 10, side ? 10 : o, x), ks = key.replace(/^[fbd]/, ''), buka = 'TTB TKB KB'.split(' ').includes(key) ? ks.length : 1, f = perform(s, key.slice(0, key.length - ks.length + buka), side), ev = []; let k = buka; if (wall) { s.p[0].x = HALF - 6000; s.p[1].x = HALF; }
    for (let i = 0; i < 420; i++) {
      const p = s.p[side], v = s.p[1 - side]; let a = i < 40 && p.st !== 'gulat' && k === buka && !ev.some(e => e.k === 'banting') ? f(i) : 0, b = key[0] === 'd' ? JONGKOK : 0;
      if (key[0] === 'b' && i >= 4 && i < 7) b = TINJU;
      if (p.st === 'gulat' && !p.hit && ks[k] && p.gl === key.slice(0, key.length - ks.length + k)) { if (p.t >= 6 && p.t < 9) a = BTN[ks[k]]; if (tebak && p.t >= 6 && p.t < 9) b = BTN[tebak]; if (p.t === 9 && !s.stop) k++; }
      step(s, side ? b : a, side ? a : b); ev.push(...s.ev); for (const p of s.p) assert(Number.isInteger(p.x) && Number.isInteger(p.y) && Math.abs(p.x) <= HALF, key);
    }
    for (const p of s.p) assert(['diam', 'jongkok'].includes(p.st) && p.y === 0, key + ' tertinggal: ' + p.st); return { nm: ev.filter(e => e.k === 'banting' && e.nm).map(e => e.nm), lepas: has(ev, 'lepas'), lost: CH[o].hp - s.p[1 - side].hp };
  };
  for (const key in GULAT) if (key !== 'P') {
    const pre = /^[fbd]/.test(key) ? 2 : 'TTB TKB KB'.split(' ').includes(key) ? key.length : 1, want = []; for (let n = pre; n <= key.length; n++) want.push(GULAT[key.slice(0, n)].nama);
    for (const side of [0, 1]) for (const wall of [0, 1]) { if (side && wall) continue; const r = main(key, '', 1, 6000, side, wall); assert.deepStrictEqual(r.nm, want, key + ' sisi ' + side); assert(!r.lepas && r.lost >= 6 && r.lost <= 45, key + ' ' + r.lost); }
    if (key.length > pre) { const akhir = key[key.length - 1]; for (const b of 'TKB') { const r = main(key, b); assert.strictEqual(r.lepas, key.slice(pre).includes(b), key + ' ditebak ' + b); } assert(akhir); }
  }
  { const s = ready(10, 1, 6000); assert(!has(run(s, 40, perform(s, 'B', 0), JONGKOK), 'tangkap'), 'cengkeraman biasa tidak mengenai yang jongkok'); const t = ready(10, 1, 6000); assert(!has(run(t, 40, perform(t, 'dB', 0), 0), 'tangkap'), 'Angkat Penjor hanya untuk yang jongkok'); }
  // Tombol jurus: bola api biasa yang bisa ditahan. Pamungkas: lari menangkap, tidak bisa ditahan atau dipukul, hanya bisa dilompati.
  const jurus = (pam, lawan, side = 0) => { const s = ready(side ? 1 : 10, side ? 10 : 1, 20000), a = tap(JURUS); if (pam) s.p[side].hp = 20; const ev = run(s, 240, side ? lawan : a, side ? a : lawan); for (const p of s.p) assert(['diam', 'jongkok', 'jalan'].includes(p.st) && p.y === 0, 'jurus tertinggal ' + p.st); return { nm: ev.filter(e => e.k === 'banting').map(e => e.nm).join(), lost: CH[1].hp - s.p[1 - side].hp, sendiri: s.p[side].hp, ev }; };
  for (const side of [0, 1]) {
    { const r = jurus(0, 0, side), t = jurus(0, side ? KIRI : KANAN, side); assert(has(r.ev, 'tembak') && has(r.ev, 'tahan') && !r.nm && r.lost === 1, 'bola api bisa ditahan'); assert(has(t.ev, 'kena') && t.lost >= 10, 'bola api kena ' + t.lost); }
    for (const tahan of [0, JONGKOK]) { const r = jurus(1, tahan, side); assert.strictEqual(r.nm, 'Smackdown Barong', 'pamungkas menembus pertahanan'); assert(r.lost === 22 && !has(r.ev, 'tahan') && !has(r.ev, 'tembak'), 'kerusakan pamungkas ' + r.lost); }
  }
  { let lolos = 0; for (let w = 0; w < 50; w++) { if (!jurus(1, i => i >= w && i < w + 3 ? LOMPAT : 0).nm) lolos++; assert.strictEqual(jurus(1, i => i >= w && i < w + 3 ? TENDANG : 0).sendiri, 20, 'pamungkas tidak bisa dipukul'); } assert(lolos >= 3, 'pamungkas bisa dilompati ' + lolos); }
  { const s = ready(10, 10, 20000); s.p[0].hp = s.p[1].hp = 20; const ev = run(s, 200, tap(JURUS), tap(JURUS)); assert(!has(ev, 'banting') && has(ev, 'tahan'), 'dua Barong saling tangkap: lepas'); }
  { const r = route(10, 1, 6000, CH[10].combo); assert(r.ev.some(e => e.k === 'banting' && e.nm === 'Comot Bintang'), 'combo udara berakhir dengan bantingan'); }
  { const s = ready(10, 0, 9000); s.shots.push({ o: 1, ch: 0, big: 0, x: 14000, y: 8600, vx: -300, vy: 0, g: 0, r: 1500, dmg: 10, t: 0, stun: 24 }); s.p[1].x = s.p[0].x + 6000; run(s, 120, perform(s, 'B', 0), KANAN); assert(s.p[1].st !== 'dibanting', 'korban tidak tertinggal saat ada lemparan'); }
}
// Mpu Macan: jurus biasa bola ungu, pamungkas menjelma lalu menembakkan laser yang hanya bisa dilompati, sesudahnya kembali jadi petapa.
{
  const main = (pam, lawan, side = 0, x = 24000) => { const s = ready(side ? 1 : 11, side ? 11 : 1, x), a = tap(JURUS); if (pam) s.p[side].hp = 20; const ev = run(s, 260, side ? lawan : a, side ? a : lawan); for (const p of s.p) assert(['diam', 'jongkok', 'jalan'].includes(p.st) && p.y === 0, 'macan tertinggal ' + p.st); return { ev, lost: CH[1].hp - s.p[1 - side].hp, hp: s.p[side].hp }; };
  for (const side of [0, 1]) {
    const mundur = side ? KIRI : KANAN, b = main(0, mundur, side), l = main(1, mundur, side), t = main(1, 0, side);
    assert(has(b.ev, 'tembak') && !has(b.ev, 'jelma') && b.lost >= 9, 'bola ungu tanpa menjelma'); assert(!has(l.ev, 'tembak') && ['jelma', 'isi', 'laser', 'kembali'].every(k => l.ev.filter(e => e.k === k).length === 1) && l.lost === 30, 'laser ' + l.lost);
    for (const u of [t, main(1, JONGKOK, side)]) assert(!has(u.ev, 'tahan') && u.lost === 30, 'laser menembus pertahanan ' + u.lost); assert(main(1, mundur, side, 36000).lost > 15, 'laser sepanjang arena');
  }
  let lolos = 0; for (let w = 30; w < 100; w++) { if (!main(1, i => i >= w && i < w + 3 ? LOMPAT : 0).lost) lolos++; assert.strictEqual(main(1, i => i >= w - 30 && i < w - 27 ? TENDANG : 0, 0, 6000).hp, 20, 'harimau tidak bisa dipukul'); } console.log('Mpu Macan', lolos); assert(lolos >= 6, 'laser bisa dilompati ' + lolos);
  { const s = ready(11, 9, 24000); s.p[0].hp = 20; s.shots.push({ o: 1, ch: 9, big: 0, x: 30000, y: 8600, vx: -250, vy: 0, g: 0, r: 1700, dmg: 10, t: 0, stun: 24, kue: 1 }); run(s, 160, tap(JURUS)); assert(!s.shots.length && s.p[0].hp === 20, 'laser menghapus lemparan'); }
  { const s = ready(11, 11, 20000); s.p[0].hp = s.p[1].hp = 20; run(s, 260, tap(JURUS), tap(JURUS)); assert(s.p.every(p => p.st === 'diam'), 'dua harimau'); }
}
// Dua jagoan di titik tembok yang sama: salah satu digeser ke dalam arena.
for (const z of [-1, 1]) for (const k of [0, 1]) { const s = ready(0, 10); for (const p of s.p) p.x = z * HALF; const n = s.p[k]; n.st = 'nempel'; n.t = 0; n.y = 4000; n.nt = 1; step(s, 0, 0); for (const p of s.p) assert(Math.abs(p.x) <= HALF, 'keluar arena ' + p.x); assert(Math.abs(s.p[0].x - s.p[1].x) >= 5200, 'tidak bertumpuk'); }
// Pamungkas khas sepuluh jagoan.
{
  const main = (c, lawan, { side = 0, x = 16000, o = 1, n = 320, hp = 0, mau = 0 } = {}) => {
    const s = ready(side ? o : c, side ? c : o, x), a = i => tap(JURUS)(i) || mau; s.p[side].hp = 20; if (hp) s.p[1 - side].hp = hp; const ev = [], lama = { pusing: 0, pedas: 0 };
    for (let i = 0; i < n; i++) { const g = typeof lawan === 'function' ? lawan(i) : lawan; step(s, side ? g : a(i), side ? a(i) : g); ev.push(...s.ev); const v = s.p[1 - side]; if (v.st === 'pecah') lama.pusing++; if (v.pedas && v.st !== 'kena') lama.pedas++; for (const p of s.p) assert(Number.isInteger(p.x) && Number.isInteger(p.y) && p.y >= 0 && Math.abs(p.x) <= HALF, CH[c].name); }
    if (!hp && n >= 300) for (const p of s.p) assert(['diam', 'jongkok', 'jalan'].includes(p.st) && p.y === 0, CH[c].name + ' tertinggal ' + p.st); return { s, ev, lama, v: s.p[1 - side], p: s.p[side], lost: (hp || CH[o].hp) - s.p[1 - side].hp, nm: ev.filter(e => e.k === 'kena').map(e => e.nm) };
  };
  const hasil = []; for (const k in PAM) { const c = +k, x = c === 7 ? 9000 : c === 9 ? 13000 : 16000;
    for (const side of [0, 1]) for (const wall of [0, 1]) { const mundur = i => i < 150 ? side ? KIRI : KANAN : 0, tahan = c === 3 ? JONGKOK : 0, r = main(c, c === 3 || c === 8 ? tahan : mundur, { side, x: wall ? x * .8 : x, mau: c === 7 ? side ? KIRI : KANAN : 0 }); assert(r.nm.includes(PAM[c].nama) && r.lost >= 6 && r.lost <= 42, CH[c].name + ' sisi ' + side + ' ' + r.nm + ' ' + r.lost); if (!side && !wall) hasil.push(CH[c].name + ' ' + r.lost); }
    for (const t of [0, JONGKOK].map(g => main(c, g, { x, mau: c === 7 ? KANAN : 0 }))) { assert(!has(t.ev, 'tahan') && t.nm.includes(PAM[c].nama) && t.lost >= 6 && t.lost <= 42, CH[c].name + ' menembus pertahanan ' + t.lost); if (c === 5) assert(t.v.oleng); }
    // Cara menghindar yang tertulis di daftar gerakan: melompat di tempat, atau berjalan menjauh.
    if (![3, 6, 7, 8, 9].includes(c)) { let n = 0; for (let w = 0; w < 90; w++) if (!main(c, i => i >= w && i < w + 3 ? LOMPAT : 0, { x }).lost) n++; console.log(CH[c].name, n); assert(n >= 5, CH[c].name + ' bisa dilompati ' + n); } else { let n = 0; for (let w = 0; w < 90; w++) if (!main(c, i => i >= w && i < w + 40 ? KANAN : 0, { x: c === 9 ? 15000 : x }).lost) n++; console.log(CH[c].name, n); assert(n >= 5, CH[c].name + ' bisa dijauhi ' + n); }
    let lolos = 0; for (const arah of [0, KANAN, KIRI]) for (let w = 0; w < 90; w++) { const e = main(c, i => i >= w && i < w + 3 ? LOMPAT | arah : i >= w && i < w + 40 ? arah : 0, { x }).ev; if (!has(e, 'kena') && !has(e, 'tahan')) lolos++; } assert(lolos >= 3, CH[c].name + ' bisa dihindari ' + lolos);
    const ko = main(c, c === 3 ? JONGKOK : c === 8 ? 0 : KANAN, { x, hp: 1, n: 150, mau: c === 7 ? KANAN : 0 }); assert(ko.v.hp === 0 && has(ko.ev, 'ko'), CH[c].name + ' ko');
    const kembar = ready(c, c, 14000); kembar.p[0].hp = kembar.p[1].hp = 25; run(kembar, 400, tap(JURUS), tap(JURUS)); assert(kembar.phase !== 'tarung' || kembar.p.every(p => p.st === 'diam' && p.y === 0), CH[c].name + ' kembar');
  } console.log('Kerusakan pamungkas:', hasil.join(', '));
  for (const x of [6000, 9000, 12000, 16000, 20000, 25000, 30000]) for (const c of [0, 1, 2, 5, 6, 8]) for (const g of [0, JONGKOK]) { const t = main(c, g, { x }); assert(t.lost >= 6, CH[c].name + ' tidak boleh lewat begitu saja dari jarak ' + x + (g ? ' jongkok' : '')); }
  for (const c of [0, 2, 3, 4]) for (const g of [0, JONGKOK]) assert.strictEqual(main(c, g).lost, c === 2 ? 39 : 30, 'kerusakan ' + CH[c].name);
  for (const side of [0, 1]) for (const x of [6000, 9000, 14000]) for (const g of [0, JONGKOK]) assert.strictEqual(main(7, g, { side, x, mau: side ? KIRI : KANAN }).lost, 30, 'jumlah pusaran ' + x);
  const geser = i => i < 150 ? KANAN : 0;
  { const r = main(1, geser); assert(r.lama.pusing >= 80 && r.lama.pusing <= 100, 'pusing ' + r.lama.pusing); }
  for (const side of [0, 1]) for (const [x, g] of [[3000, 0], [16000, 0], [16000, side ? KANAN : KIRI], [30000, 0]]) { // tusukan samurai menembus lawan sampai ujung
    const s = ready(side ? 1 : 2, side ? 2 : 1, x), p = s.p[side], o = s.p[1 - side], d = p.dir; p.hp = 20; let e; for (let i = 0; i < 120 && !e; i++) { step(s, side ? g : tap(JURUS)(i), side ? tap(JURUS)(i) : g); e = s.ev.find(e => e.k === 'tuntas'); }
    assert(e && (p.x - o.x) * d > 0 && (p.x * d === HALF || (p.x - o.x) * d >= 33000), 'tusukan sampai ujung ' + side + ' ' + x + ' ' + p.x + ' ' + o.x); run(s, 120); assert(p.st === 'diam' && p.dir === -d && o.hp < CH[1].hp, 'berbalik menghadap lawan'); }
  { const r = main(7, 0, { x: 9000, mau: KANAN }), n = r.ev.filter(e => e.k === 'pusaran').length; assert.strictEqual(n, 6); assert.strictEqual(PAM[7].a, 90, 'berputar satu setengah detik'); const g = main(7, geser, { x: 7000, mau: KANAN }); assert(g.nm.length >= 4, 'pusaran berkali-kali ' + g.nm.length); }
  { const r = main(4, geser, { n: 75 }); assert(r.ev.some(e => e.k === 'kena' && e.lift) , 'tersundul ke atas'); const t = main(8, 0, { n: 75 }); assert(t.ev.some(e => e.k === 'kena' && e.lift), 'terangkat pohon'); }
  { const biasa = ready(6, 1, 16000); run(biasa, 120, tap(JURUS), KANAN); const a = CH[1].hp - biasa.p[1].hp, b = main(6, geser).lost; assert.deepStrictEqual([a, b], [11, 34], 'bakso bom 34'); }
  for (const side of [0, 1]) for (const x of [4000, 16000, 30000, 36000]) for (const g of [0, JONGKOK, side ? KIRI : KANAN]) { // sarung menarik lawan sampai ke depan Bang Jago
    const s = ready(side ? 1 : 0, side ? 0 : 1, x), p = s.p[side], o = s.p[1 - side], asal = p.x; p.hp = 20; let kait = 0, n = 0; for (let i = 0; i < 160 && !(kait && p.st !== 'pamungkas'); i++) { step(s, side ? g : tap(JURUS)(i), side ? tap(JURUS)(i) : g); if (s.ev.some(e => e.k === 'kait')) kait = 1; }
    assert(kait && o.st === 'pecah' && Math.abs(p.x - o.x) <= 7000 && Math.abs(p.x - asal) < 6000, 'tertarik ' + side + ' ' + x + ' ' + o.st + ' ' + (o.x - p.x)); while (o.st === 'pecah') { run(s, 1); n++; } assert(n >= 30 && n <= 50, 'sempat memukul ' + n); }
  { const r = main(9, geser, { x: 13000 }); assert(r.lama.pedas >= 115 && r.lama.pedas <= 125, 'pedas ' + r.lama.pedas); const s = ready(1, 1, 6000); s.p[0].pedas = 120; const ev = run(s, 100, i => [TINJU, TENDANG, BANTING, JURUS][i >> 2 & 3]); assert(!ev.length || !['ayun', 'tangkap', 'jurus'].some(k => has(ev, k)), 'tombol serang terkunci'); const x = s.p[0].x; run(s, 15, KIRI); assert(s.p[0].x < x, 'tetap bisa bergerak'); run(s, 30); assert(has(run(s, 10, tap(TINJU)), 'ayun'), 'kembali bisa menyerang'); }
  { const r = main(5, geser); assert(r.v.oleng && !r.p.oleng, 'oleng'); const s = r.s, v = s.p[1], x = v.x; run(s, 10, 0, KANAN); assert(v.x < x, 'kanan jadi kiri'); run(s, 20); run(s, 2, 0, TINJU); assert(/K$/.test(v.st), 'tinju jadi tendang ' + v.st); run(s, 60); run(s, 2, 0, TENDANG); assert(/T$/.test(v.st), 'tendang jadi tinju'); run(s, 60); run(s, 3, 0, JONGKOK); assert(v.y > 0, 'jongkok jadi lompat'); run(s, 80); run(s, 8, 0, LOMPAT); assert.strictEqual(v.st, 'jongkok', 'lompat jadi jongkok'); s.p[0].hp = 0; while (s.phase !== 'siap') step(s, 0, 0); assert(!s.p[1].oleng && !s.p[0].oleng, 'oleng hanya satu ronde'); }
  { const s = ready(7, 0, 24000); s.p[0].hp = 20; s.p[1].meter = 60; run(s, 120, tap(JURUS), i => i >= 30 && i < 33 ? JURUS : 0); assert(s.p[0].hp === 20, 'pusaran menepis lemparan'); }
}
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
  globalThis.matchMedia = () => ({ matches: false }); require('./gerak.js'); require('./gerak2.js');
  const SCENE = new Function(require('fs').readFileSync(__dirname + '/scene.js', 'utf8') + ';return SCENE')();
  // Semua kejadian bisa digambar, dan app.js selalu mengirim keadaan permainannya.
  { const lihat = new Set(); for (let c = 0; c < CH.length; c++) for (let k = 0; k < 4; k++) { const s = newMatch(c, (c + k + 1) % CH.length), x = new Bot(2), y = new Bot(2); while (s.phase !== 'tamat') { step(s, x.next(s, 0), y.next(s, 1)); for (const e of s.ev) { SCENE.event(e, s); lihat.add(e.k); } } } for (const c in PAM) { const s = ready(+c, 1, c === '7' ? 7000 : 12000); s.p[0].hp = 20; for (let i = 0; i < 200; i++) { step(s, tap(JURUS)(i), c === '3' ? JONGKOK : c === '8' ? 0 : KANAN); for (const e of s.ev) { SCENE.event(e, s); lihat.add(e.k); } } } for (const k of ['pamungkas', 'kue', 'gas', 'sambung', 'banting', 'jelma', 'laser', 'ledak', 'pohon', 'pusaran', 'siram', 'oleng', 'pusing', 'pedas', 'hentak', 'tali', 'kait', 'tusuk', 'tuntas', 'seruduk', 'terbang', 'tukik']) assert(lihat.has(k), 'kejadian ' + k); assert(!/SCENE\.event\(e\)/.test(require('fs').readFileSync(__dirname + '/app.js', 'utf8')), 'keadaan permainan harus ikut dikirim'); SCENE.reset(); }
  const look = new Map(), body = (q, r) => GERAK.LIMB.reduce((n, k) => n + Math.hypot(q[k][0] - r[k][0], q[k][1] - r[k][1]), 0) + Math.abs(q.hip - r.hip) + Math.abs(q.al - r.al) * 25 + Math.abs(q.rot - r.rot) * 60 + Math.abs(q.up - r.up) + Math.abs(q.ex - r.ex) * 25 + (q.h > .5 ? Math.abs(q.tx - r.tx) + Math.abs(q.ty - r.ty) : 0);
  for (const st in MOVE) { const m = MOVE[st], ch = parseInt(st) || 0, p = t => ({ st, t, x: 0, y: 0, ch, dir: 1, isi: 0 });
    assert(GERAK.ANIM[m.anim], st + ' belum digambar: ' + m.anim); assert(body(SCENE.pose(p(m.s), {}, 1), SCENE.pose({ ...p(0), st: 'diam' }, {}, 1)) > (m.diam ? 25 : 50), st + ' terlalu mirip sikap diam');
    if (/^\d/.test(st)) look.set(m.anim, SCENE.pose(p(m.s), {}, 1));
    let q = SCENE.pose(p(0), {}, 1); for (let t = .5; t < m.s + m.a + m.r; t += .5) { const r = SCENE.pose(p(t), {}, 1); for (const k of GERAK.LIMB) assert(r[k].every(Number.isFinite) && Math.hypot(r[k][0] - q[k][0], r[k][1] - q[k][1]) < 44, st + ' melompat di ' + t + ' ' + k); q = r; }
    if (/K$|gU/.test(st) && !m.diam && !['2dK', '7dK', '9fK', '9sK'].includes(st) && SCENE.pose(p(m.s), {}, 1).h < .5) for (const late of [0, 8, m.s + m.a + 4]) { SCENE.reset(); let n = 0; for (let t = late; t < m.s + m.a + m.r; t++) { const a = p(t), v = SCENE.show(0, a, t, 1); const r = SCENE.pose({ ...a, t: v }, {}, 1); if (Math.max(r.ff[0], r.fb[0]) >= 50 || Math.max(r.ff[1], r.fb[1]) > 28) n++; } assert(n >= (late > m.s ? 2 : 4), st + ' kakinya tidak keluar, terlambat ' + late + ': ' + n); }
  }
  for (const id in GULAT) { // pose Barong dan korbannya mengalir di tiap bantingan
    const g = GULAT[id], f = [t => GERAK.GAYA[10].gulat({ gl: id, t }, 1), t => GERAK.korban(id, t)]; assert(GERAK.GULAT[id], id + ' belum digambar');
    f.forEach((fn, w) => { let q = fn(0); for (let t = .5; t < g.s + 8 + g.r * (1 - w); t += .5) { const r = fn(t); for (const k of GERAK.LIMB) assert(r[k].every(Number.isFinite) && Math.hypot(r[k][0] - q[k][0], r[k][1] - q[k][1]) < 44, id + ' melompat di ' + t + ' ' + k); q = r; } });
  }
  // Semua jagoan tidak berbagi gerakan dengan siapa pun, dan tiap gerakannya berbeda saat kena.
  for (let c = 0; c < CH.length; c++) { const mine = new Set(Object.values(MV[c]).map(m => m.anim)); assert(mine.size >= 15, CH[c].name + ' ' + mine.size); MV.forEach((l, o) => { if (o !== c) for (const k in l) assert(!mine.has(l[k].anim), l[k].anim); }); }
  const L = [...look], same = []; L.forEach(([a, q], i) => L.slice(i + 1).forEach(([b, r]) => { if (body(q, r) <= 22) same.push(a + ' mirip ' + b + ' ' + Math.round(body(q, r))); })); assert(!same.length, same.join('\n'));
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
