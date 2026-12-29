// Menghitung cahaya.png dari denah: langit, jendela, matahari, lampu, dan pantulannya. Jalankan: node zona/bake.js
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), M = require('./map.js'), L = require('./light.js'), { W, H, FACES } = L;
const SKY = [1.75, 2.1, 2.6], WIN = [2.7, 2.55, 2.3], LAMP = [1, .62, .3], ALB = { lantai: [.3, .27, .23], dinding: [.66, .58, .46], atap: [.24, .15, .09], balkon: [.33, .2, .12], tangga: [.3, .18, .11], papan: [.3, .18, .11], rak: [.2, .12, .08], tiang: [.32, .2, .12], meja: [.27, .16, .1], peti: [.2, .21, .15], puing: [.4, .33, .25] };
const S = L.SUN.dir, sunAt = (x, y, z, n) => { const c = n[0] * S[0] + n[1] * S[1] + n[2] * S[2]; return c > 0 && !M.ray(x, y, z, S[0], S[1], S[2], 60) ? c : 0; };
const NOR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function lamps(x, y, z, n, out) { for (const l of L.LAMPS) { const dx = l[0] + l[3] * .3 - x, dy = l[1] + .1 - y, dz = l[2] + l[4] * .3 - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 100) continue; const d = Math.sqrt(d2), c = n ? (n[0] * dx + n[1] * dy + n[2] * dz) / d : .4; if (c <= 0 || M.ray(x, y, z, dx / d, dy / d, dz / d, d)) continue; const k = c * .62 / (d2 + .12); for (let i = 0; i < 3; i++) out[i] += LAMP[i] * k; } }
if (!isMainThread) {
  const { map, dir, id, of, rays, last } = workerData, G = map && new Float32Array(map), D = new Float32Array(dir), out = [], acc = [0, 0, 0];
  let seed = id * 7919 + 13; const rnd = () => { seed = seed * 1664525 + 1013904223 >>> 0; return seed / 4294967296; };
  function shoot(x, y, z, dx, dy, dz) {
    const h = M.ray(x, y, z, dx, dy, dz, 90); if (!h) { if (dy > 0) for (let i = 0; i < 3; i++) acc[i] += SKY[i]; return; }
    const px = x + dx * h.t, py = y + dy * h.t, pz = z + dz * h.t, b = h.b; if (b.k === 'dinding' && h.nz && Math.abs(px) < M.HX) for (const w of M.WINDOWS) if (px > w[0] && px < w[1] && py > w[2] && py < w[3] && pz * w[4] > 0) { for (let i = 0; i < 3; i++) acc[i] += WIN[i]; return; }
    const f = b.face[h.nx > 0 ? 0 : h.nx < 0 ? 1 : h.ny > 0 ? 2 : h.ny < 0 ? 3 : h.nz > 0 ? 4 : 5]; if (!f) return; const t = L.uv(f, px, py, pz), k = (Math.floor(t[1] * H) * W + Math.floor(t[0] * W)) * 3, a = ALB[b.k]; for (let i = 0; i < 3; i++) acc[i] += a[i] * (D[k + i] + (G ? G[k + i] : 0));
  }
  FACES.forEach((f, q) => {
    if (q % of !== id) return; const n = NOR[f.f];
    for (let v = 0; v < f.h; v++) for (let u = 0; u < f.w; u++) {
      const e = 1e-3, p = L.at(f, Math.min(1 - e, Math.max(e, u / (f.w - 1))), Math.min(1 - e, Math.max(e, v / (f.h - 1))), .02), k = (f.y + v) * W + f.x + u; if (L.inside(...p)) { out.push(k, -1, 0, 0); continue; }
      acc[0] = acc[1] = acc[2] = 0; const j = rnd(), J = rnd(); for (let i = 0; i < rays; i++) { const r = Math.sqrt((i + j) / rays), a = i * 2.39996 + J * 6.283, c = Math.cos(a) * r, s = Math.sin(a) * r, m = Math.sqrt(1 - r * r); if (n[0]) shoot(...p, n[0] * m, c, s); else if (n[1]) shoot(...p, c, n[1] * m, s); else shoot(...p, c, s, n[2] * m); }
      out.push(k, acc[0] / rays, acc[1] / rays, acc[2] / rays);
    }
  });
  if (last && !id) { const P = L.PROBE; for (let y = 0; y < P.ys.length; y++) for (let z = 0; z < P.nz; z++) for (let x = 0; x < P.nx; x++) { const p = [P.x0 + x * P.d, P.ys[y], P.z0 + z * P.d], k = (y * P.nz + z) * P.nx + x; if (L.inside(...p)) { out.push(k, -1, 0, 0); continue; } acc[0] = acc[1] = acc[2] = 0; const N = 500; for (let i = 0; i < N; i++) { const c = 1 - 2 * (i + .5) / N, s = Math.sqrt(1 - c * c), a = i * 2.39996; shoot(...p, Math.cos(a) * s, c, Math.sin(a) * s); } const l = [0, 0, 0]; lamps(...p, null, l); out.push(k, ...acc.map((v, i) => v / N + l[i])); } }
  parentPort.postMessage(out);
} else (async () => {
  const t0 = Date.now(), N = W * H * 3, D = new Float32Array(new SharedArrayBuffer(N * 4)), lampOnly = new Float32Array(N), of = Math.max(2, Math.min(6, require('os').cpus().length - 2));
  for (const f of FACES) { const n = NOR[f.f]; for (let v = 0; v < f.h; v++) for (let u = 0; u < f.w; u++) { const p = L.at(f, Math.min(.999, Math.max(.001, u / (f.w - 1))), Math.min(.999, Math.max(.001, v / (f.h - 1))), .02), k = ((f.y + v) * W + f.x + u) * 3, l = [0, 0, 0], s = sunAt(...p, n); lamps(...p, n, l); for (let i = 0; i < 3; i++) { lampOnly[k + i] = l[i]; D[k + i] = l[i] + s * L.SUN.col[i]; } } }
  let map = null;
  for (const [i, rays] of [64, 96, 400].entries()) {
    const G = new Float32Array(new SharedArrayBuffer(N * 4)), bad = new Uint8Array(W * H); const res = await Promise.all(Array.from({ length: of }, (_, id) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { map: map && map.buffer, dir: D.buffer, id, of, rays, last: i === 2 } }); w.on('message', ok); w.on('error', no); })));
    for (const o of res) for (let j = 0; j < o.length; j += 4) { const k = o[j]; if (o[j + 1] < 0) bad[k] = 1; else for (let c = 0; c < 3; c++) G[k * 3 + c] = o[j + 1 + c]; }
    // Titik yang tertutup benda lain meminjam cahaya dari tetangganya
    const grow = (x0, y0, w, h, W2) => { for (let pass = 0; pass < 60; pass++) { const fix = []; for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const k = (y0 + v) * W2 + x0 + u; if (!bad[k]) continue; let c = 0, s = [0, 0, 0, 0, 0, 0]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (u + a < 0 || u + a >= w || v + b < 0 || v + b >= h) continue; const m = k + a + b * W2; if (bad[m]) continue; c++; for (let i = 0; i < 3; i++) { s[i] += G[m * 3 + i]; s[i + 3] += lampOnly[m * 3 + i]; } } if (c) fix.push([k, s.map(v => v / c)]); } if (!fix.length) return; for (const [k, s] of fix) { bad[k] = 0; for (let i = 0; i < 3; i++) { G[k * 3 + i] = s[i]; lampOnly[k * 3 + i] = s[i + 3]; } } } };
    for (const f of FACES) grow(f.x, f.y, f.w, f.h, W); if (i === 2) for (const y of [0, 1, 2]) grow(0, y * L.PROBE.nz, L.PROBE.nx, L.PROBE.nz, L.PROBE.nx); map = G; console.log('putaran', i + 1, ((Date.now() - t0) / 1000).toFixed(1) + ' dtk');
  }
  const zlib = require('zlib'), raw = Buffer.alloc(H * (W * 3 + 1)); let peak = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let i = 0; i < 3; i++) { const k = (y * W + x) * 3 + i, v = map[k] + (y < L.HEAD ? 0 : lampOnly[k]); peak = Math.max(peak, v); raw[y * (W * 3 + 1) + 1 + x * 3 + i] = Math.min(255, Math.round(Math.sqrt(Math.min(1, v / L.RANGE)) * 255)); }
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; }, chunk = (t, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }, h = Buffer.alloc(13); h.writeUInt32BE(W); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); require('fs').writeFileSync(__dirname + '/cahaya.png', png); console.log({ ukuran: W + 'x' + H, sisi: FACES.length, KB: Math.round(png.length / 1024), puncak: peak.toFixed(2) });
})();
