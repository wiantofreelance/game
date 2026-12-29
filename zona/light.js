/* Peta cahaya: tiap sisi balok yang terlihat mendapat petak di satu gambar (cahaya.png).
   Tata letaknya dihitung ulang dari denah, jadi kalau map.js berubah jalankan: node zona/bake.js */
const LIGHT = (() => {
  'use strict';
  const M = typeof MAP !== 'undefined' ? MAP : require('./map.js'), W = 512, CELL = .25, RANGE = 4, FACES = [];
  const PROBE = { x0: -27, z0: -10.5, d: 1.5, nx: 37, nz: 15, ys: [1.2, 4.8, 8.2] }, HEAD = Math.ceil(PROBE.nx * PROBE.nz * 3 / W);
  const n = Math.hypot(.36, 1, .44), SUN = { dir: [.36 / n, 1 / n, .44 / n], col: [6.2, 4.7, 3.1] };
  // Lampu dinding: [x, y, z, arah x, arah z]
  const LAMPS = []; const lamp = (x, y, z, nx, nz) => LAMPS.push([x, y, z, nx, nz], [-x, y, -z, -nx, -nz]);
  for (const x of [-10.4, -3.4, 3.4, 10.4]) lamp(x, 2.05, M.HZ, 0, -1);
  for (const x of [-9.4, -3.1, 3.1, 9.4]) { lamp(x, 5.7, M.HZ, 0, -1); lamp(x, 8.7, M.HZ, 0, -1); }
  lamp(M.HX, 2.05, -2.7, -1, 0); lamp(M.HX, 2.05, 8.9, -1, 0); lamp(M.HX, 5.7, -4.1, -1, 0); lamp(22, 5.7, -M.RZ, 0, 1); lamp(M.HX + .4, 5.7, -2, 1, 0); lamp(M.ROOM, 5.7, 4, -1, 0); lamp(22.4, 8.9, M.RZ, 0, -1); lamp(M.HX, 8.7, 8.6, -1, 0);
  const inside = (x, y, z) => { if (y < 0 || Math.abs(x) > M.ROOM || Math.abs(z) > M.HZ || y > M.TOP + .5 || (Math.abs(x) > M.HX + .4 && (Math.abs(z) > M.RZ || y < M.G))) return true; for (const b of M.solid) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1) return true; return false; };
  // Sisi: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z. a dan b dua sumbu di bidangnya.
  const AX = [['x', 'z', 'y'], ['x', 'z', 'y'], ['y', 'x', 'z'], ['y', 'x', 'z'], ['z', 'x', 'y'], ['z', 'x', 'y']];
  function at(f, u, v, off) { const b = f.b, [n, p, q] = AX[f.f], o = {}, s = f.f % 2 ? -1 : 1; o[n] = (s > 0 ? b[n + '1'] : b[n + '0']) + s * off; o[p] = b[p + '0'] + (b[p + '1'] - b[p + '0']) * u; o[q] = b[q + '0'] + (b[q + '1'] - b[q + '0']) * v; return [o.x, o.y, o.z]; }
  M.solid.forEach((b, i) => { b.i = i; b.face = []; for (let f = 0; f < 6; f++) { const F = { b, f }, [, p, q] = AX[f]; let seen = false; for (let u = 0; u < 9 && !seen; u++) for (let v = 0; v < 9; v++) if (!inside(...at(F, (u + .5) / 9, (v + .5) / 9, .01))) { seen = true; break; } if (!seen) continue; F.w = Math.min(200, Math.ceil((b[p + '1'] - b[p + '0']) / CELL) + 1); F.h = Math.ceil((b[q + '1'] - b[q + '0']) / CELL) + 1; b.face[f] = F; FACES.push(F); } });
  let x = 0, y = HEAD, row = 0; for (const f of [...FACES].sort((a, b) => b.h - a.h || b.w - a.w)) { if (x + f.w > W) { x = 0; y += row; row = 0; } f.x = x; f.y = y; x += f.w; row = Math.max(row, f.h); }
  const H = Math.ceil((y + row) / 4) * 4;
  // Letak titik p pada petak sisi f, untuk koordinat tekstur
  function uv(f, x, y, z) { const b = f.b, P = { x, y, z }, [, p, q] = AX[f.f], c = (v, k) => Math.min(1, Math.max(0, (v - b[k + '0']) / (b[k + '1'] - b[k + '0']))); return [(f.x + .5 + c(P[p], p) * (f.w - 1)) / W, (f.y + .5 + c(P[q], q) * (f.h - 1)) / H]; }
  return { W, H, HEAD, RANGE, FACES, PROBE, SUN, LAMPS, AX, at, uv, inside };
})();
if (typeof module !== 'undefined') module.exports = LIGHT;
