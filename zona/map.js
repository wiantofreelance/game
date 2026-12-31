/* Denah aula: semua benda padat adalah balok sejajar sumbu, dipakai untuk tabrakan, peluru, jalan bot, dan gambar.
   Aula simetris cermin di sumbu x: base biru di -x, base merah di +x. Dilihat dari base biru ke arah merah, kiri adalah -z.
   Lantai 1 (0): aula rak buku. Lantai 2 (G): base, balkon depan base, jembatan tengah, jembatan kiri. Lantai 3 (G2): balkon sniper tiap regu, dengan balkon dalam di balik tengahnya.
   Kiri base: ruang tangga, naik ke lantai 3 dan turun ke pintu lantai 1. Kanan base: tangga panjang ke seberang,
   di tengahnya ada bordes dengan tangga turun ke lantai 1. Satuan meter. */
const MAP = (() => {
  'use strict';
  const HX = 12.5, HZ = 15.5, GX = 9.9, G = 3.6, G2 = 7, TOP = 10.6, RT = 10.2, VX = 19.5, ROOM = 28, B = [];
  // thin: menahan orang tetapi tidak menahan peluru, misalnya jeruji pagar.
  const add = (k, x0, y0, z0, x1, y1, z1, o) => { const b = { k, x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), ...o }; B.push(b); return b; };
  // Benda di sisi merah dan cerminannya di sisi biru
  const both = (k, x0, y0, z0, x1, y1, z1, o) => { add(k, x0, y0, z0, x1, y1, z1, o); add(k, -x0, y0, z0, -x1, y1, z1, { ...o, ...(o && o.dir ? { dir: [-o.dir[0], o.dir[1]] } : {}) }); };
  // Bidang berlubang: dipotong menjadi balok di sekitar lubangnya. holes: [a0, a1, b0, b1]
  function holed(a0, a1, b0, b1, holes, emit) {
    const cut = [...new Set([a0, a1, ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q);
    for (let i = 0; i < cut.length - 1; i++) {
      const p = cut[i], q = cut[i + 1]; let y = b0; if (p < a0 || q > a1) continue;
      for (const h of holes.filter(h => h[0] <= p && h[1] >= q).sort((m, n) => m[2] - n[2])) { if (h[2] > y) emit(p, q, y, h[2]); y = Math.max(y, h[3]); }
      if (y < b1) emit(p, q, y, b1);
    }
  }
  // Ruang di belakang dinding ujung aula: [x0, x1, z0, z1, lantai]
  const HALL = [-HX - .4, HX + .4, -HZ, HZ, 0], VEST = [HX + .4, VX, -3.2, 6.2, G], WELL = [HX + .4, 18.3, -12.6, -3.2, 0], SIDE = [HX + .4, 17.6, 6.6, HZ, G], BASE = [VX + .4, ROOM, -4.8, 8, G];
  const AIR = [HALL, ...[VEST, WELL, SIDE, BASE, [14.2, 16.6, 6.2, 6.6, G], [VX, VX + .4, -3, -1.4, G], [VX, VX + .4, 4.6, 6.2, G]].flatMap(r => [r, [-r[1], -r[0], r[2], r[3], r[4]]])];
  add('lantai', -19, -.4, -HZ - .4, 19, 0, HZ + .4);
  add('dinding', -HX - .4, 0, HZ, HX + .4, TOP, HZ + .4); add('dinding', -HX - .4, 0, -HZ - .4, HX + .4, TOP, -HZ);
  // Pintu: [z0, z1, y0, y1, x dinding]
  const DOORS = [[-12, -10, 0, 2.5, HX], [-1.6, .6, G, G + 2.6, HX], [2.6, 4.8, G, G + 2.6, HX], [12.4, 14.6, G, G + 2.6, HX], [-12, -10, G2, G2 + 2.4, HX], [-2.8, -1.2, G2, G2 + 2.4, HX], [4.2, 5.8, G2, G2 + 2.4, HX], [-3, -1.4, G, G + 2.6, VX], [4.6, 6.2, G, G + 2.6, VX]];
  holed(-HZ, HZ, 0, TOP, DOORS.filter(d => d[4] === HX), (a, b, c, d) => both('dinding', HX, c, a, HX + .4, d, b));
  holed(-4.8, 8, G, RT, DOORS.filter(d => d[4] === VX), (a, b, c, d) => both('dinding', VX, c, a, VX + .4, d, b));
  both('dinding', ROOM, G, -5.2, ROOM + .4, RT, 8.4); both('dinding', VX, G, 8, ROOM, RT, 8.4); both('dinding', VX, G, -5.2, ROOM, RT, -4.8);
  holed(HX + .4, VX, G, RT, [[14.2, 16.6, G, G + 2.6]], (a, b, c, d) => both('dinding', a, c, 6.2, b, d, 6.6)); both('dinding', 17.6, G, 6.6, 18, RT, HZ); both('dinding', HX + .4, G, HZ, 18, RT, HZ + .4);
  both('dinding', 18.3, 0, -13, 18.7, RT, -3.6); both('dinding', HX + .4, 0, -13, 18.3, RT, -12.6); both('dinding', 18.3, G, -3.6, VX, RT, -3.2);
  // Lantai ruang di belakang aula
  both('balkon', HX + .4, G - .4, -3.2, VX, G, 6.2, { kamar: true }); both('balkon', HX + .4, G - .4, 6.2, 18, G, HZ, { kamar: true }); both('balkon', VX, G - .4, -4.8, ROOM, G, 8, { kamar: true }); both('dinding', HX + .4, 0, -3.2, 18.7, G - .4, -2.8);
  // Balkon dalam di tengah lantai 3, di balik dinding, dengan dua pintu. Sisi ruang depan base sengaja terbuka, hanya berpagar.
  both('balkon', HX + .4, G2 - .28, -3.2, 14.9, G2, 6.2);
  // Atap dengan lubang kaca
  const SKY = [-6.6, 0, 6.6].map(x => [x - 2.3, x + 2.3, -4.6, 4.6]), RSKY = [22, 26, -.6, 3.8], VSKY = [14, 17.6, -.4, 3.6];
  holed(-HX - .4, HX + .4, -HZ - .4, HZ + .4, SKY, (a, b, c, d) => add('atap', a, TOP, c, b, TOP + .35, d));
  holed(HX + .4, ROOM + .4, -13, HZ + .4, [RSKY, VSKY], (a, b, c, d) => both('atap', a, RT, c, b, RT + .35, d));
  // Lantai 2: balkon depan base dan jembatan tengah dengan anjungan. Lantai 3: balkon di atas balkon base.
  both('balkon', GX, G - .28, -HZ, HX, G, HZ); both('balkon', 6.9, G - .28, -3, GX, G, 6.2); add('balkon', -6.9, G - .28, .2, 6.9, G, 3); both('balkon', GX, G2 - .28, -HZ, HX, G2, HZ);
  // Jembatan kiri menempel di dinding jendela. Dari balkon lantai 3 bisa dilompati lewat atas pagar.
  add('balkon', -GX, G - .28, -HZ, GX, G, -12.7);
  // Tangga. dir: arah naik [x, z]
  const step = (n, y0, y1, f) => { for (let i = 0; i < n; i++) f(i, y0 + (y1 - y0) * (i + 1) / n); }, W = 2.4, LAND = 1.6;
  step(10, LAND, G, (i, y) => both('tangga', 3.2 + i * .67, 0, 13.1, 3.2 + (i + 1) * .67, y, HZ, { i, dir: [1, 0] })); add('balkon', -3.2, 0, 13.1, 3.2, LAND, HZ, { blok: true });
  step(8, 0, LAND, (i, y) => add('tangga', -W, 0, 10.54 + i * .32, W, y, 10.54 + (i + 1) * .32, { i, dir: [0, 1] }));
  // Ruang tangga: sisi aula turun ke lantai 1, sisi luar naik ke lantai 3
  step(18, 0, G, (i, y) => both('tangga', HX + .4, 0, -8.96 + i * .32, 15.4, y, -8.96 + (i + 1) * .32, { i, dir: [0, 1] }));
  step(17, G, G2, (i, y) => both('tangga', 15.6, 0, -3.2 - (i + 1) * .32, 18.3, y, -3.2 - i * .32, { i, dir: [0, -1] }));
  both('balkon', HX + .4, G2 - .28, -12.6, 18.3, G2, -8.64); both('papan', 15.4, 0, -8.96, 15.6, G + .9, -3.2);
  // Pagar: bawahnya papan padat, atasnya jeruji
  const rail = (x0, z0, x1, z1, y = G, one) => { const a = x0 === x1 ? .07 : 0, b = z0 === z1 ? .07 : 0, f = one ? add : both; f('papan', x0 - a, y, z0 - b, x1 + a, y + .68, z1 + b); f('jeruji', x0 - a, y + .68, z0 - b, x1 + a, y + 1.08, z1 + b, { thin: true }); };
  // Pagar terbuka: tiang jarang dan papan atas, jadi orang di baliknya terlihat dan bisa ditembak
  const bare = (x0, z0, x1, z1, y = G, one) => { const a = x0 === x1 ? .07 : 0, b = z0 === z1 ? .07 : 0; (one ? add : both)('palang', x0 - a, y, z0 - b, x1 + a, y + .95, z1 + b, { thin: true }); };
  rail(GX + .07, -12.7, GX + .07, -3); bare(-GX, -12.77, GX, -12.77, G, 1); rail(GX + .07, 6.2, GX + .07, 13.1); rail(6.9, -2.93, GX, -2.93); rail(6.9, 6.13, GX, 6.13); rail(6.97, -2.86, 6.97, .2); rail(6.97, 3, 6.97, 6.06); rail(-6.9, .27, 6.9, .27, G, 1); rail(-6.9, 2.93, 6.9, 2.93, G, 1);
  rail(GX + .07, -HZ, GX + .07, HZ, G2); bare(14.83, -3.13, 14.83, 6.2, G2); bare(HX + .4, -3.13, 14.83, -3.13, G2); rail(HX + .4, -8.71, 15.6, -8.71, G2);
  // Pegangan tangga: menahan orang, digambar miring. [x0, y0, z0, x1, y1, z1]
  const SLOPES = [], slope = (x0, y0, z0, x1, y1, z1, n) => { for (let i = 0; i < n; i++) { const f = i / n, g = (i + 1) / n, y = y0 + (y1 - y0) * f; both('lereng', x0 + (x1 - x0) * f - .04, Math.min(y, y0 + (y1 - y0) * g) - .1, z0 + (z1 - z0) * f - .04, x0 + (x1 - x0) * g + .04, Math.max(y, y0 + (y1 - y0) * g) + .95, z0 + (z1 - z0) * g + .04, { thin: true }); } SLOPES.push([x0, y0, z0, x1, y1, z1], [-x0, y0, z0, -x1, y1, z1]); };
  slope(3.2, LAND, 13.14, GX, G, 13.14, 10); slope(W - .04, 0, 10.54, W - .04, LAND, 13.1, 8); slope(15.65, G, -3.3, 15.65, G2, -8.64, 17); slope(18.22, G, -3.3, 18.22, G2, -8.64, 17);
  // Tiang
  for (const z of [-12.5, -9, -4.5, 8, 11.5]) { both('tiang', GX + .1, 0, z - .2, GX + .5, G - .28, z + .2); both('tiang', GX + .16, G, z - .15, GX + .46, G2 - .28, z + .15); }
  both('dinding', 2.3, 0, 1, 3.5, G - .28, 2.2); both('tiang', 7.1, 0, -2.8, 7.5, G - .28, -2.4); both('tiang', 7.1, 0, 5.6, 7.5, G - .28, 6);
  // Rak buku di aula sesuai denah. [x, z, lebar x, lebar z, tinggi]
  for (const [x, z, w, d, h] of [[7.6, 8.9, 2.6, .6, 2.1], [4, 8.9, 2.2, .6, 2.1], [4.2, 5, 2.2, .6, 1.25], [2.7, -4.4, .6, 2.6, 2.1], [6.6, -5, .6, 2.6, 1.25], [2.7, -9.6, .6, 2.6, 1.25], [6.6, -9.8, .6, 2.6, 2.1]]) both('rak', x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
  // Rak dinding di sepanjang ujung aula, tiap lantai
  for (const [a, b, y, h] of [[-8.9, -5.8, 0, 2.7], [-4.8, -1, 0, 2.7], [4, 7.4, 0, 2.7], [8.6, 12, 0, 2.7], [-15, -9.6, G, 2.6], [-8.6, -2.6, G, 2.6], [5.8, 11.4, G, 2.6], [-9, -4, G2, 2.6], [-.6, 3.6, G2, 2.6], [7.2, 14, G2, 2.6]]) both('rak', HX - .4, y, a, HX, y + h, b);
  for (const [a, b] of [[-9, -5], [-2, 2], [5, 9]]) add('rak', a, 0, -HZ, b, 2.7, -HZ + .4);
  both('rak', ROOM - .4, G, -2, ROOM, G + 2.7, 5);
  // Meja, etalase, dan peti sebagai perlindungan
  const table = (x, z, w, d, y = 0) => both('meja', x - w / 2, y, z - d / 2, x + w / 2, y + .8, z + d / 2);
  table(8.4, -1.2, 1, 2, 0); table(16.2, 1.6, .9, 2, G); table(17.6, -2.4, 1.4, .7, G); table(15.2, 12, .9, 2, G); table(23.6, -2.2, 2.2, 1, G); table(23.6, 5.4, 2.2, 1, G); add('meja', -1, 0, -7.6, 1, .8, -6.4); add('meja', -1.1, 0, 5, 1.1, .8, 6.2);
  both('peti', 7.3, G, 4.6, 8.4, G + 1.1, 5.7); both('peti', 3.5, G, 1.9, 4.6, G + 1.1, 2.86); both('peti', 3.4, G, -13.8, 4.5, G + 1.1, -12.84); both('tiang', 3.8, 0, -13.1, 4.2, G - .28, -12.7); both('peti', 16.6, 0, -12.3, 17.7, 1.1, -11.2); both('peti', 5.2, 0, -13.6, 6.3, 1.1, -12.5); both('puing', 5, 0, 1.4, 6.4, .4, 2.6); both('puing', 4, 0, -7.6, 5, .36, -6.6);
  // Jendela tinggi: [x0, x1, y0, y1, sisi]
  const WINDOWS = [1, -1].flatMap(s => [-6.6, -2.2, 2.2, 6.6].map(x => [x - 1.35, x + 1.35, 4.8, 9.6, s]));
  const SPAWN = [[], []]; for (const [x, z] of [[26, 1.6], [26, -1.4], [26, 4.4], [24.4, .4], [24.4, 3], [21.8, -3.6], [21.8, 6.8], [22, 1.6]]) { SPAWN[1].push([x, z, G]); SPAWN[0].push([-x, z, G]); }

  /* ---------- Sinar: dipakai peluru, penglihatan bot, dan perhitungan cahaya ---------- */
  const solid = B.filter(b => !b.thin), pack = l => { const a = new Float64Array(l.length * 6); l.forEach((b, i) => a.set([b.x0, b.y0, b.z0, b.x1, b.y1, b.z1], i * 6)); return a; }, S = pack(solid), M = pack(B), nS = solid.length, nM = B.length, hit = { t: 0, i: -1, nx: 0, ny: 0, nz: 0 };
  function ray(ox, oy, oz, dx, dy, dz, max) {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let best = max, at = -1, ax = 0;
    for (let i = 0, j = 0; i < nS; i++, j += 6) {
      let a = (S[j] - ox) * ix, b = (S[j + 3] - ox) * ix, n = a < b ? a : b, f = a < b ? b : a, e = 0;
      a = (S[j + 1] - oy) * iy; b = (S[j + 4] - oy) * iy; let p = a < b ? a : b, q = a < b ? b : a; if (p > n) { n = p; e = 1; } if (q < f) f = q; if (n > f || n >= best) continue;
      a = (S[j + 2] - oz) * iz; b = (S[j + 5] - oz) * iz; p = a < b ? a : b; q = a < b ? b : a; if (p > n) { n = p; e = 2; } if (q < f) f = q;
      if (n <= f && n > 1e-6 && n < best) { best = n; at = i; ax = e; }
    }
    if (at < 0) return null; hit.t = best; hit.i = at; hit.b = solid[at]; hit.nx = ax === 0 ? -Math.sign(dx) : 0; hit.ny = ax === 1 ? -Math.sign(dy) : 0; hit.nz = ax === 2 ? -Math.sign(dz) : 0; return hit;
  }
  const clear = (a, ay, b, by) => { const dx = b.x - a.x, dy = by - ay, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1; return !ray(a.x, ay, a.z, dx / l, dy / l, dz / l, l); };

  /* ---------- Berjalan ---------- */
  const R = .34, STEP = .45;
  // Tinggi pijakan tertinggi yang masih bisa dilangkahi dari ketinggian y
  function floor(x, z, y, r = R * .7) { let top = -9; for (let i = 0, j = 0; i < nM; i++, j += 6) if (x + r > M[j] && x - r < M[j + 3] && z + r > M[j + 2] && z - r < M[j + 5]) { const t = M[j + 4]; if (t <= y + STEP + 1e-6 && t > top) top = t; } return top; }
  // Atas benda padat yang sudah dimasuki kaki dari samping saat melompat. Tanpa ini orang jatuh ke dalam tangga atau peti dan terkurung.
  function perch(x, z, y, r = R * .7) { let top = -9; for (let i = 0, j = 0; i < nS; i++, j += 6) if (S[j + 1] <= y && S[j + 4] > top && S[j + 4] <= y + STEP + 1e-6 && x + r > S[j] && x - r < S[j + 3] && z + r > S[j + 2] && z - r < S[j + 5]) top = S[j + 4]; return top; }
  const roof = (x, z, y, h) => { let low = 99; for (let i = 0, j = 0; i < nM; i++, j += 6) if (x + R * .7 > M[j] && x - R * .7 < M[j + 3] && z + R * .7 > M[j + 2] && z - R * .7 < M[j + 5] && M[j + 1] >= y + h - .3 && M[j + 1] < low) low = M[j + 1]; return low; };
  function slide(p, dx, dz, h) { // geser per sumbu, berhenti di benda padat
    const lo = p.y + STEP, hi = p.y + h; let stop = false;
    if (dx) { let x = p.x + dx; for (let j = 0; j < nM * 6; j += 6) if (M[j + 4] > lo && M[j + 1] < hi && p.z + R > M[j + 2] && p.z - R < M[j + 5] && x + R > M[j] && x - R < M[j + 3]) { const c = dx > 0 ? M[j] - R - 1e-4 : M[j + 3] + R + 1e-4; if (dx > 0 ? c >= p.x - .05 : c <= p.x + .05) { x = c; stop = true; } } p.x = x; }
    if (dz) { let z = p.z + dz; for (let j = 0; j < nM * 6; j += 6) if (M[j + 4] > lo && M[j + 1] < hi && p.x + R > M[j] && p.x - R < M[j + 3] && z + R > M[j + 2] && z - R < M[j + 5]) { const c = dz > 0 ? M[j + 2] - R - 1e-4 : M[j + 5] + R + 1e-4; if (dz > 0 ? c >= p.z - .05 : c <= p.z + .05) { z = c; stop = true; } } p.z = z; }
    return stop;
  }

  /* ---------- Jalan untuk bot: titik tiap 1 m, dihubungkan kalau benar-benar bisa dilewati ---------- */
  let nodes = null;
  function build() {
    if (nodes) return nodes; nodes = []; const by = new Map(), key = (i, j) => i * 100 + j;
    for (let i = -28; i <= 28; i++) for (let j = -15; j <= 15; j++) {
      const l = []; for (let y = 9; y > -1;) { const f = floor(i, j, y - STEP, .1); if (f < -1) break; y = f - .01; if (f > 7.2) continue; const p = { x: i, y: f, z: j }; if (roof(i, j, f, 1.8) < f + 1.8) continue; if (blocked(p)) continue; const n = { x: i, y: f, z: j, id: nodes.length, to: [] }; nodes.push(n); l.push(n); }
      by.set(key(i, j), l);
    }
    for (const n of nodes) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) for (const m of by.get(key(n.x + a, n.z + b)) || []) if (Math.abs(m.y - n.y) < 1.05 && walk(n, m)) n.to.push(m.id);
    // Buang titik yang tidak tersambung dengan ruang mulai
    const seen = new Set(), q = [nearest({ x: 25, y: G, z: -1 }).id]; while (q.length) { const i = q.pop(); if (seen.has(i)) continue; seen.add(i); q.push(...nodes[i].to); } nodes.forEach(n => { n.ok = seen.has(n.id); }); return nodes;
  }
  const blocked = p => { for (let j = 0; j < nM * 6; j += 6) if (M[j + 4] > p.y + STEP && M[j + 1] < p.y + 1.7 && p.x + R > M[j] && p.x - R < M[j + 3] && p.z + R > M[j + 2] && p.z - R < M[j + 5]) return true; return false; };
  function walk(a, b) { const p = { x: a.x, y: a.y, z: a.z }; for (let i = 0; i < 8; i++) { if (slide(p, (b.x - a.x) / 8, (b.z - a.z) / 8, 1.7)) return false; const f = floor(p.x, p.z, p.y); if (f < p.y - .5) return false; p.y = f; } return Math.abs(p.y - b.y) < .3; }
  function nearest(p) { let best = null, d = 1e9; for (const n of nodes) { if (n.ok === false) continue; const e = (n.x - p.x) ** 2 + (n.z - p.z) ** 2 + 9 * (n.y - p.y) ** 2; if (e < d) { d = e; best = n; } } return best; }
  function path(from, to, spice) { // A*, spice membuat jalurnya tidak selalu sama
    build(); const a = nearest(from), b = nearest(to), g = new Float32Array(nodes.length).fill(1e9), prev = new Int32Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length), open = [a.id], f = new Float32Array(nodes.length); g[a.id] = 0;
    // Antrean berupa tumpukan biner supaya pencarian jalur tidak menyendatkan gambar
    const up = i => { const v = open[i]; while (i) { const p = i - 1 >> 1; if (f[open[p]] <= f[v]) break; open[i] = open[p]; i = p; } open[i] = v; }, take = () => { const top = open[0], v = open.pop(), n = open.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && f[open[c + 1]] < f[open[c]]) c++; if (f[open[c]] >= f[v]) break; open[i] = open[c]; i = c; } open[i] = v; } return top; };
    while (open.length) { const i = take(); if (i === b.id) break; if (done[i]) continue; done[i] = 1; const n = nodes[i]; for (const t of n.to) { if (done[t]) continue; const m = nodes[t], c = g[i] + Math.hypot(m.x - n.x, m.z - n.z) * (1 + (spice ? spice(m) : 0)); if (c < g[t]) { g[t] = c; prev[t] = i; f[t] = c + Math.hypot(m.x - b.x, m.z - b.z); open.push(t); up(open.length - 1); } } }
    const out = []; for (let i = b.id; i >= 0; i = prev[i]) out.push(nodes[i]); return out[out.length - 1] === a ? out.reverse() : [];
  }
  return { B, solid, HX, HZ, GX, VX, G, G2, RT, TOP, ROOM, AIR, R, SKY, RSKY, VSKY, WINDOWS, DOORS, SLOPES, SPAWN, ray, clear, floor, perch, roof, slide, build, path, nearest };
})();
if (typeof module !== 'undefined') module.exports = MAP;
