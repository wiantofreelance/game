/* Denah aula: semua benda padat adalah balok sejajar sumbu, dipakai untuk tabrakan, peluru, jalan bot, dan gambar.
   Aula simetris putar, jadi kedua regu mendapat medan yang sama. Satuan meter. */
const MAP = (() => {
  'use strict';
  const HX = 17, HZ = 11, G = 3.6, TOP = 8.4, ROOM = 27, RZ = 7, B = [];
  // thin: menahan orang tetapi tidak menahan peluru, misalnya jeruji pagar.
  const add = (k, x0, y0, z0, x1, y1, z1, o) => { const b = { k, x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), ...o }; B.push(b); return b; };
  const both = (k, x0, y0, z0, x1, y1, z1, o) => { add(k, x0, y0, z0, x1, y1, z1, o); add(k, -x0, y0, -z0, -x1, y1, -z1, o); };
  // Bidang berlubang: dipotong menjadi balok di sekitar lubangnya. holes: [a0, a1, b0, b1]
  function holed(a0, a1, b0, b1, holes, emit) {
    const cut = [...new Set([a0, a1, ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q);
    for (let i = 0; i < cut.length - 1; i++) {
      const p = cut[i], q = cut[i + 1]; let y = b0; if (p < a0 || q > a1) continue;
      for (const h of holes.filter(h => h[0] <= p && h[1] >= q).sort((m, n) => m[2] - n[2])) { if (h[2] > y) emit(p, q, y, h[2]); y = Math.max(y, h[3]); }
      if (y < b1) emit(p, q, y, b1);
    }
  }
  add('lantai', -28, -.4, -12, 28, 0, 12);
  // Dinding panjang, dinding ujung dengan pintu, dan ruang mulai
  both('dinding', -HX, 0, HZ, HX, TOP, HZ + .4);
  const DOORS = [[-1.6, 1.6, 0, 2.7], [-6.4, -4.4, 0, 2.5], [4.9, 6.8, G, G + 2.5]];
  holed(-HZ - .4, HZ + .4, 0, TOP, DOORS, (a, b, c, d) => both('dinding', HX, c, a, HX + .4, d, b));
  both('dinding', ROOM, 0, -RZ - .4, ROOM + .4, 7.6, RZ + .4); both('dinding', HX + .4, 0, RZ, ROOM, 7.6, RZ + .4); both('dinding', HX + .4, 0, -RZ - .4, ROOM, 7.6, -RZ);
  // Atap dengan lubang kaca
  const SKY = [-10.5, 0, 10.5].map(x => [x - 2.9, x + 2.9, -3.6, 3.6]), RSKY = [20.2, 24.6, -2.6, 2.6];
  holed(-HX - .4, HX + .4, -HZ - .4, HZ + .4, SKY, (a, b, c, d) => add('atap', a, TOP, c, b, TOP + .35, d));
  holed(HX + .4, ROOM + .4, -RZ - .4, RZ + .4, [RSKY], (a, b, c, d) => both('atap', a, 7.6, c, b, 7.95, d));
  // Balkon keliling dan jembatan
  both('balkon', -HX, G - .28, 7.8, HX, G, HZ); both('balkon', 13.8, G - .28, -7.8, HX, G, 7.8); add('balkon', -1.3, G - .28, -7.8, 1.3, G, 7.8);
  // Tangga: anak tangga setinggi 20 cm. dir: arah naik di sumbu x
  const STAIRS = [];
  function stairs(x, z0, z1, dir) { for (let i = 0; i < 18; i++) both('tangga', x + dir * i * .32, 0, z0, x + dir * (i + 1) * .32, (i + 1) * .2, z1, { i }); STAIRS.push([x, z0, z1, dir], [-x, -z1, -z0, -dir]); }
  stairs(11.5, 5.85, 7.8, -1); both('balkon', 5.74, 0, 5.85, 3.7, G, 7.8, { blok: true });
  stairs(25.3, 4.8, 7, -1); both('balkon', 19.54, 0, 4.8, HX + .4, G, 7, { blok: true });
  // Pagar: bawahnya papan padat, atasnya jeruji
  const rail = (x0, z0, x1, z1) => { const a = x0 === x1 ? .07 : 0, b = z0 === z1 ? .07 : 0; both('papan', x0 - a, G, z0 - b, x1 + a, G + .68, z1 + b); both('jeruji', x0 - a, G + .68, z0 - b, x1 + a, G + 1.08, z1 + b, { thin: true }); };
  rail(-13.8, 7.87, -1.3, 7.87); rail(1.3, 7.87, 3.7, 7.87); rail(5.74, 7.87, 13.8, 7.87); rail(13.87, -7.8, 13.87, 7.8); rail(1.23, -7.8, 1.23, 7.8);
  rail(3.77, 5.85, 3.77, 7.8); rail(3.7, 5.92, 5.74, 5.92); rail(17.47 + 2, 4.87, 17.4, 4.87);
  for (const x of [-14, -8, -2.2, 2.2, 8, 14]) both('tiang', x - .2, 0, 7.95, x + .2, G - .28, 8.35);
  // Rak buku di aula. [x, z, lebar x, lebar z, tinggi]
  for (const [x, z, w, d, h] of [[-9, -2.7, .56, 2.7, 2.15], [-9.7, 2.3, 2.7, .56, 1.25], [-5.3, .5, .56, 2.6, 1.25], [-5.7, -4.6, 2.7, .56, 2.15], [-4.5, 4.2, .56, 2.4, 2.15], [-12.4, -.6, .56, 2.4, 1.25], [-12.3, 5.3, 2.4, .56, 2.15], [-2.7, -2.4, 1.9, .56, 1.25]]) both('rak', x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
  // Rak dinding di bawah balkon dan di balkon, di bawah jendela
  for (const [a, b] of [[-16.6, -11.2], [-9.6, -4.2], [-2.6, 2.6], [4.2, 9.6], [11.2, 16.6]]) { both('rak', a, 0, HZ - .42, b, 2.9, HZ); both('rak', a, G, HZ - .4, b, G + 1.05, HZ); }
  both('rak', HX - .42, 0, 2.4, HX, 2.9, 7.4); both('rak', HX - .42, G, -3.4, HX, G + 2.3, 3.4); both('rak', ROOM - .42, 0, -3, ROOM, 2.9, 3);
  // Meja, peti, dan puing sebagai perlindungan
  const table = (x, z, w, d, y = 0) => both('meja', x - w / 2, y, z - d / 2, x + w / 2, y + .8, z + d / 2);
  add('meja', -.85, 0, -1.6, .85, .8, 1.6); table(-15.4, -4.6, .9, 2.2); table(-9, 10.15, 2, .85, G); table(8.4, 10.15, 2, .85, G); table(16.1, -5.6, .9, 1.9, G); table(22, -1.2, 2.2, 1); both('peti', 20.6, 0, 2.2, 21.8, 1.1, 3.2); both('peti', -7.6, 0, 9, -6.5, 1.1, 10); both('puing', 9.2, 0, 4.1, 10.6, .4, 5.1); both('puing', 2.9, 0, 1.2, 3.9, .38, 2.4);
  const WINDOWS = [-12.5, -6.25, 0, 6.25, 12.5].map(x => [x - 1.25, x + 1.25, 4.95, 7.6]);
  const SPAWN = [[], []]; for (const [x, z] of [[25, -1.6], [25, 1.2], [23.6, -4.8], [25.4, -5.2], [24.2, 2.6], [22.2, -3.4]]) { SPAWN[1].push([x, z]); SPAWN[0].push([-x, -z]); }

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
    for (let i = -27; i <= 27; i++) for (let j = -11; j <= 11; j++) {
      const l = []; for (let y = 6; y > -1;) { const f = floor(i, j, y - STEP, .1); if (f < -1) break; y = f - .01; if (f > 4) continue; const p = { x: i, y: f, z: j }; if (roof(i, j, f, 1.8) < f + 1.8) continue; if (blocked(p)) continue; const n = { x: i, y: f, z: j, id: nodes.length, to: [] }; nodes.push(n); l.push(n); }
      by.set(key(i, j), l);
    }
    for (const n of nodes) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) for (const m of by.get(key(n.x + a, n.z + b)) || []) if (Math.abs(m.y - n.y) < 1.05 && walk(n, m)) n.to.push(m.id);
    // Buang titik yang tidak tersambung dengan ruang mulai
    const seen = new Set(), q = [nearest({ x: 25, y: 0, z: -1 }).id]; while (q.length) { const i = q.pop(); if (seen.has(i)) continue; seen.add(i); q.push(...nodes[i].to); } nodes.forEach(n => { n.ok = seen.has(n.id); }); return nodes;
  }
  const blocked = p => { for (let j = 0; j < nM * 6; j += 6) if (M[j + 4] > p.y + STEP && M[j + 1] < p.y + 1.7 && p.x + R > M[j] && p.x - R < M[j + 3] && p.z + R > M[j + 2] && p.z - R < M[j + 5]) return true; return false; };
  function walk(a, b) { const p = { x: a.x, y: a.y, z: a.z }; for (let i = 0; i < 8; i++) { if (slide(p, (b.x - a.x) / 8, (b.z - a.z) / 8, 1.7)) return false; const f = floor(p.x, p.z, p.y); if (f < p.y - .5) return false; p.y = f; } return Math.abs(p.y - b.y) < .3; }
  function nearest(p) { let best = null, d = 1e9; for (const n of nodes) { if (n.ok === false) continue; const e = (n.x - p.x) ** 2 + (n.z - p.z) ** 2 + 9 * (n.y - p.y) ** 2; if (e < d) { d = e; best = n; } } return best; }
  function path(from, to, spice) { // A*, spice membuat jalurnya tidak selalu sama
    build(); const a = nearest(from), b = nearest(to), g = new Float32Array(nodes.length).fill(1e9), prev = new Int32Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length), open = [a.id], f = new Float32Array(nodes.length); g[a.id] = 0;
    while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[k]]) k = i; const i = open.splice(k, 1)[0]; if (i === b.id) break; if (done[i]) continue; done[i] = 1; const n = nodes[i]; for (const t of n.to) { if (done[t]) continue; const m = nodes[t], c = g[i] + Math.hypot(m.x - n.x, m.z - n.z) * (1 + (spice ? spice(m) : 0)); if (c < g[t]) { g[t] = c; prev[t] = i; f[t] = c + Math.hypot(m.x - b.x, m.z - b.z); open.push(t); } } }
    const out = []; for (let i = b.id; i >= 0; i = prev[i]) out.push(nodes[i]); return out[out.length - 1] === a ? out.reverse() : [];
  }
  return { B, solid, HX, HZ, G, TOP, ROOM, RZ, R, SKY, RSKY, WINDOWS, DOORS, STAIRS, SPAWN, ray, clear, floor, roof, slide, build, path, nearest };
})();
if (typeof module !== 'undefined') module.exports = MAP;
