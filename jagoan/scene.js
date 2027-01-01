/* Menggambar arena, jagoan, jurus, dan efek. Hanya membaca keadaan permainan, tidak pernah mengubahnya. */
const SCENE = (() => {
  const INK = '#24131f', still = matchMedia('(prefers-reduced-motion: reduce)');
  const LOOK = [
    { skin: '#b97445', dark: '#8f5530', top: '#fff6e0', trim: '#d9412c', pants: '#2f4a86', shoe: '#d9412c' },
    { skin: '#d99a6c', dark: '#a9683f', top: '#e0457b', trim: '#ffc93c', pants: '#7b2a62', shoe: '#fff6e0' },
    { skin: '#c4855a', dark: '#8f5a37', top: '#2b2935', trim: '#c9d2d6', pants: '#201e29', shoe: '#4a4757' },
    { skin: '#8f5530', dark: '#6b3c20', top: '#f08a24', trim: '#2fb7c4', pants: '#fff1c9', shoe: '#7b3fa0' },
    { skin: '#c98a5b', dark: '#9a6038', top: '#17808c', trim: '#ffe14d', pants: '#3b3f52', shoe: '#e9e2d2' },
    { skin: '#e0a878', dark: '#b27848', top: '#2f9e6b', trim: '#ffc93c', pants: '#7a4326', shoe: '#d9412c' },
    { skin: '#a9683f', dark: '#7d4828', top: '#f4efe2', trim: '#c8321f', pants: '#5a4a7a', shoe: '#2fb7c4' },
    { skin: '#bd8157', dark: '#8f5a37', top: '#2b2438', trim: '#d9412c', pants: '#2b2438', shoe: '#c98f4a' },
    { skin: '#c08a5c', dark: '#91613b', top: '#241f33', trim: '#ffc93c', pants: '#7b3fa0', shoe: '#f4efe2' },
    { skin: '#e2b184', dark: '#b27f55', top: '#f7f3e6', trim: '#d9301f', pants: '#3f6a96', shoe: '#2f9e6b' },
    { skin: '#b5713f', dark: '#8a5029', top: '#b5713f', trim: '#f0b429', pants: '#f7f1e1', shoe: '#b5713f' },
    { skin: '#a8693c', dark: '#7c4a28', top: '#a8693c', trim: '#7b3fa0', pants: '#a8693c', shoe: '#a8693c' }
  ];
  const KAIN = { 0: ['#d9412c', '#fff6e0', '#7d1f2a'], 5: ['#e0457b', '#ffc93c', '#9a2454'], 6: ['#ffd866', '#fff1c9', '#e0a83a'], 9: ['#fbf8ee', '#6cae54', '#dcd5c0'] };
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const { P, k: key, gaya, jalur, gerakan, LIMB, KEYS, mix, smooth } = GERAK;

  /* ---------- Gerakan halus ----------
     Permainan maju 60 kali sedetik, gambar mengikuti layar. show() memberi waktu pecahan di antara dua langkah.
     Saat online, serangan lawan bisa baru diketahui di tengah jalan: gerakannya dimulai dari ayunan lalu mengejar dengan cepat. */
  const seen = [{}, {}], off = [{ x: 0, y: 0 }, { x: 0, y: 0 }], face = [1, -1];
  function show(i, p, t, frames) {
    const m = JAGOAN.MOVE[p.st], h = seen[i];
    h.fresh = h.st !== p.st || p.t < h.t - 6; h.t = p.t;
    if (h.fresh) { h.st = p.st; h.v = m && t > m.s * .5 ? Math.min(t, Math.max(0, m.s - 3)) : t; return h.v; }
    h.v = Math.min(t, h.v + frames * 2.4); if (t - h.v < .02 || t < h.v) h.v = t; return h.v;
  }
  const JATUH = { 0: [[-4, 60], [-24, 66], [14, 0], [-16, 0], { hip: 34, lean: .5, hx: -4 }], 1: [[14, 58], [6, 54], [20, 0], [-14, 0], { hip: 42, lean: .62, hd: .3, hx: -9 }], 2: [[-14, 70], [-32, 86], [20, 0], [-12, 0], { hip: 46, lean: -.5, hd: -.5, hx: -5 }] };
  function pose(p, s, sec) { const q = pose0(p, s, sec); if (!q.al && !JAGOAN.MOVE[p.st]) { q.al = { 2: 1.1, 6: .8, 7: -.6, 9: .5 }[p.ch] || 0; } return q; }
  function pose0(p, s, sec) {
    const t = p.t, m = JAGOAN.MOVE[p.st], bob = Math.sin(sec * 6 + p.x / 9000) * 1.6;
    if (m) return gerakan(m, p.ch, t, sec, m.isi && t < m.s ? p.isi : 0);
    switch (p.st) {
      case 'diam': case 'jalan': case 'banting': case 'menang': case 'kuda': case 'gulat': case 'terjang': case 'macan': return (gaya(p.ch, p.st) || gaya(p.ch, 'diam'))(p, sec);
      case 'jongkok': return P([24, 60 + bob * .5], [16, 54], [18, 0], [-18, 0], { hip: 25, lean: .16 });
      case 'melayang': return P([26, 96], [-26, 104], [26, 26], [6, 14], { hip: 50, lean: -.3, rot: p.pus ? -.5 - t * .34 : -Math.min(1.25, .5 + t * .03), up: 4 });
      case 'nempel': return P([34, 118 - t * .5], [-14, 122 - t * .5], [18, 8], [-10, 4], { hip: 48 - t * .12, lean: -.24 + Math.min(.3, t * .01), hd: Math.min(.5, t * .02), hx: -8 });
      case 'tahan': { const j = Math.exp(-t * .22) * 5; return p.low ? P([25, 62], [20, 48], [18, 0], [-20, 0], { hip: 24, lean: -.02 - j * .02, hx: -j }) : P([23 - j, 97], [20 - j, 84], [16, 0], [-19, 0], { hip: 44, lean: -.1 - j * .03, hx: -j }); }
      case 'lari': return P([-14, 66], [-24, 70], [26, 4], [-28, 12], { hip: 44, lean: p.g === p.dir ? .4 : -.3 });
      case 'lompat': { const v = clamp(p.vy / 1500, -1, 1); return P([22, 92 - v * 14], [-18, 92 + v * 6], [12 + v * 2, 16 + Math.abs(v) * -8 + 8], [-10, 9 + (1 - Math.abs(v)) * 12], { hip: 52, lean: .1 }); }
      case 'pamungkas': if (JAGOAN.PAM[p.ch]) return gaya(p.ch, 'pamungkas')(p, sec); // falls through
      case 'jurus': return jalur([key(0, [10, 80], [0, 74], [18, 0], [-18, 0], { hip: 45 }), key(9, [-22, 68], [-30, 60], [22, 0], [-24, 0], { hip: 38, lean: -.16, tw: -.7, hx: -5 }), key(12.5, [60, 92], [52, 80], [32, 0], [-26, 0], { hip: 41, lean: .28, tw: .4, hx: 7 }), key(19, [58, 86], [50, 76], [32, 0], [-26, 0], { hip: 41, lean: .3, tw: .4, hx: 8 }), key(34, [26, 84], [16, 76], [18, 0], [-17, 0], { hip: 46, lean: .06 })], t);
      case 'kena': { const [a, b, f, g, o] = JATUH[p.kt === undefined ? 2 : p.kt], w = 1 - smooth((t - 4) / 16) * .7, q = P(a, b, f, g, o), r = gaya(p.ch, 'diam')(p, sec); for (const n of LIMB) q[n] = [mix(r[n][0], q[n][0], w), mix(r[n][1], q[n][1], w)]; for (const n of KEYS) q[n] = mix(r[n], q[n], w); return q; }
      case 'pecah': return P([12 + Math.sin(sec * 7) * 6, 44], [-14 + Math.sin(sec * 7) * 6, 44], [13, 0], [-13, 0], { hip: 46, lean: Math.sin(sec * 5) * .2, hd: Math.sin(sec * 5 + 1) * .3 });
      case 'dibanting': if (p.gl) return GERAK.korban(p.gl, t); { const u = smooth(t / 14); return P([16, 60], [-16, 110], [14, 6 + u * 10], [-10, 0], { hip: 50, rot: -u * 1.5, up: u * 92 }); }
      case 'jatuh': { const u = smooth(p.g / 6); return P([24, 96], [-22, 100], [mix(18, 12, u), mix(14, 2, u)], [-6, 0], { hip: 50, rot: -Math.min(1.5, .3 + t * .09), up: mix(-14, -34, p.y > 0 ? 0 : u) }); }
      case 'bangun': return jalur([key(0, [20, 34], [-14, 8], [20, 0], [-8, 0], { hip: 14, lean: -.4 }), key(6, [22, 40], [-6, 30], [18, 0], [-14, 0], { hip: 24, lean: .5 }), key(14, [24, 78], [14, 70], [16, 0], [-15, 0], { hip: 42, lean: .15 })], t);
    }
    return P([19, 90], [15, 82], [15, 0], [-15, 0], {});
  }
  // Pindah gerakan: pose terakhir melebur ke gerakan baru, jadi tidak pernah melompat.
  const rig = [null, null], copy = q => { const o = {}; for (const n of LIMB) o[n] = [q[n][0], q[n][1]]; for (const n of KEYS) o[n] = q[n]; return o; };
  const LEBUR = { kena: .05, nempel: .05, tahan: .06, melayang: .07, jatuh: .1, dibanting: .1, lompat: .08, diam: .17, jalan: .13, jongkok: .1 };
  function rigged(i, p, q, dt) {
    let r = rig[i]; if (!r) { r = rig[i] = { cur: copy(q), from: copy(q), age: 9, dur: 1 }; return r.cur; }
    if (seen[i].fresh) { const m = JAGOAN.MOVE[p.st]; r.from = copy(r.cur); r.from.rot -= Math.round((r.from.rot - q.rot) / 6.283) * 6.283; r.age = 0; r.dur = m ? Math.min(.11, m.s / 60 * .75) : LEBUR[p.st] || .12; }
    r.age += dt; const w = smooth(r.age / r.dur), o = r.cur;
    for (const n of LIMB) for (const j of [0, 1]) o[n][j] = lerp(r.from[n][j], q[n][j], w);
    for (const n of KEYS) o[n] = lerp(r.from[n], q[n], w);
    return o;
  }

  /* ---------- Sarung: rantai titik yang jatuh dan terayun sendiri, atau ditarik tegang saat dipakai menyerang ---------- */
  const RUAS = 10, cloth = [null, null];
  function sway(i, ax, ay, tip, q, dir, dt) {
    let C = cloth[i]; const seg = q.l / (RUAS - 1);
    if (!C || Math.hypot(C[0].x - ax, C[0].y - ay) > 160) C = cloth[i] = Array.from({ length: RUAS }, (_, n) => ({ x: ax - dir * n, y: ay - n * seg, px: ax - dir * n, py: ay - n * seg }));
    const old = C.map(n => [n.x, n.y]), steps = Math.max(1, Math.min(6, Math.round(dt * 120))), h = dt / steps;
    for (let z = 0; z < steps; z++) {
      for (let n = 1; n < RUAS; n++) { const a = C[n], vx = (a.x - a.px) * .96, vy = (a.y - a.py) * .96; a.px = a.x; a.py = a.y; a.x += vx; a.y += vy - 1100 * h * h; }
      C[0].x = ax; C[0].y = ay;
      for (let r = 0; r < 4; r++) for (let n = 1; n < RUAS; n++) {
        const a = C[n - 1], b = C[n], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - seg) / d; if (e <= 0 && r) continue;
        if (n === 1) { b.x -= dx * e; b.y -= dy * e; } else { a.x += dx * e * .5; a.y += dy * e * .5; b.x -= dx * e * .5; b.y -= dy * e * .5; }
      }
      for (const a of C) if (a.y < 2) a.y = 2;
    }
    if (q.g > .01) { // kain tegang: lengkung dari tangan ke ujung
      const dx = tip[0] - ax, dy = tip[1] - ay, d = Math.hypot(dx, dy) || 1, mx = (ax + tip[0]) / 2 - dy / d * q.b * dir, my = (ay + tip[1]) / 2 + dx / d * q.b * dir;
      for (let n = 1; n < RUAS; n++) { const u = n / (RUAS - 1), v = 1 - u, a = C[n], w = Math.min(1, q.g); a.x = lerp(a.x, v * v * ax + 2 * u * v * mx + u * u * tip[0], w); a.y = lerp(a.y, v * v * ay + 2 * u * v * my + u * u * tip[1], w); a.px = a.x - (a.x - old[n][0]) * .35 / steps; a.py = a.y - (a.y - old[n][1]) * .35 / steps; }
    }
    return C;
  }
  function sarung(c, C, w, X, [dasar, garis, tepi] = KAIN[0]) { // X: titik dunia ke titik gambar
    const pt = C.map(a => X(a.x, a.y)), L = [], R = [];
    pt.forEach(([x, y], n) => { const a = pt[Math.max(0, n - 1)], b = pt[Math.min(pt.length - 1, n + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, half = w / 2 * (.55 + .75 * Math.sin(Math.min(1, n / 6) * 1.57)), nx = -(b[1] - a[1]) / d * half, ny = (b[0] - a[0]) / d * half; L.push([x + nx, y + ny]); R.push([x - nx, y - ny]); });
    const line = (A, on) => A.forEach(([x, y], n) => { if (!n) return on ? c.lineTo(x, y) : c.moveTo(x, y); const [qx, qy] = A[n - 1]; c.quadraticCurveTo(qx, qy, (x + qx) / 2, (y + qy) / 2); if (n === A.length - 1) c.lineTo(x, y); });
    c.lineJoin = c.lineCap = 'round'; c.beginPath(); line(L); line(R.slice().reverse(), 1); c.closePath(); c.fillStyle = dasar; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    c.save(); c.clip(); c.strokeStyle = garis; c.lineWidth = Math.max(1.4, w * .12); c.beginPath(); for (const n of [2, 4, 6, 8]) { c.moveTo(...L[n]); c.lineTo(...R[n]); } c.stroke();
    c.strokeStyle = tepi; c.lineWidth = Math.max(1.6, w * .18); c.beginPath(); line(pt); c.stroke(); c.restore();
  }

  /* ---------- Jejak ayunan ---------- */
  const trail = [[], []];
  function swoosh(c, T, color, X) {
    if (T.length < 3) return; c.lineCap = 'round'; c.strokeStyle = color;
    for (let n = 1; n < T.length; n++) { const a = X(T[n - 1].x, T[n - 1].y), b = X(T[n].x, T[n].y), u = (n / T.length) * (1 - T[n].a / .13); if (u <= 0) continue; c.globalAlpha = .5 * u; c.lineWidth = 3 + 13 * u; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    c.globalAlpha = 1;
  }

  // Lengan atau kaki dari dua ruas. bend menentukan arah siku dan lutut.
  function limb(c, x0, y0, x1, y1, len, bend, w, color) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.max(1, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, len * len - d * d / 4)) * bend;
    const mx = (x0 + x1) / 2 - dy / d * h, my = (y0 + y1) / 2 + dx / d * h;
    c.lineCap = c.lineJoin = 'round';
    for (const [lw, st] of [[w + 5, INK], [w, color]]) { c.lineWidth = lw; c.strokeStyle = st; c.beginPath(); c.moveTo(x0, y0); c.lineTo(mx, my); c.lineTo(x1, y1); c.stroke(); }
    return [mx, my];
  }
  const blob = (c, x, y, rx, ry, fill, line = 2.5) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
  const shapes = new Map(), shape = d => { let q = shapes.get(d); if (!q) { if (shapes.size > 700) shapes.clear(); shapes.set(d, q = new Path2D(d)); } return q; };
  const path = (c, d, fill, line = 0, stroke = INK) => { const q = shape(d); if (fill) { c.fillStyle = fill; c.fill(q); } if (line) { c.lineWidth = line; c.strokeStyle = stroke; c.lineCap = c.lineJoin = 'round'; c.stroke(q); } };

  // Topeng barong Bali: muka merah, taring, mahkota kulit berukir emas dengan cermin, rambut putih lebat, dan janggut hitam berbunga kamboja. ex = rambut mengembang.
  function kamboja(c, x, y, r) { for (let n = 0; n < 5; n++) { const g = n * 1.257 - 1.57; blob(c, x + Math.cos(g) * r, y + Math.sin(g) * r, r * .8, r * .8, '#fffaf0', 1); } blob(c, x, y, r * .75, r * .75, '#ffc93c', 0); }
  function barong(c, mood, ex) {
    const ke = 1 + ex * .09;
    c.save(); c.translate(-7, -2); c.rotate(-ex * .05); c.scale(ke, 1 + ex * .04);
    path(c, 'M8-34-10-38-14-30-27-31-26-20-38-16-32-7-43 1-34 7-43 17-33 21-39 33-28 33-29 45-18 38-13 47-6 36 4 41 12 20Z', '#f6ecd4', 2.5);
    path(c, 'M-20-22Q-32-4-32 10M-16-10Q-28 8-30 26M-12 4Q-20 20-22 36M-8 14Q-10 26-12 38M-24-26Q-30-20-31-12', null, 2, '#cdb98a'); c.restore();
    path(c, 'M-22-6Q-33-16-29-29-20-28-15-17Z', '#f0b429', 2.3); path(c, 'M-21-11Q-26-17-25-23-20-21-18-15Z', '#c8321f');
    path(c, 'M-19-12-23-27-15-29-16-39-7-37-4-48 3-56 10-48 13-37 22-38 21-28 28-25 23-11Z', '#f0b429', 2.5); path(c, 'M-14-16-16-24-9-27-7-34 0-35 3-43 7-35 14-34 15-27 21-23 19-16Z', '#c8321f', 1.4, '#a8761a');
    path(c, 'M-19-16Q2-29 24-15L22-9Q2-21-18-10Z', '#ffd34d', 2); for (const [x, y, r] of [[3, -37, 3.2], [-7, -25, 2.8], [13, -25, 2.8], [3, -27, 3.6]]) blob(c, x, y, r, r, '#d9f4f7', 1.5); for (const x of [-12, -4, 5, 13, 20]) blob(c, x, -17 + Math.abs(x - 4) * .16, 1.7, 1.7, '#2f9e6b', .8);
    path(c, 'M-17-9Q2-21 23-9 26 1 23 9H-11Q-19 2-17-9Z', '#d4301f', 2.5);
    const buka = mood === 'biasa' ? 1 : mood === 'pusing' ? 3 : 7;
    path(c, `M-9 ${19 + buka}Q-12 ${33 + buka}-3 ${41 + buka} 2 ${34 + buka} 7 ${45 + buka} 11 ${34 + buka} 17 ${39 + buka} 23 ${30 + buka} 20 ${19 + buka}Z`, '#1d151c', 2);
    path(c, `M-10 7H26Q28 ${20 + buka} 19 ${23 + buka}H1Q-11 ${21 + buka}-10 7Z`, '#c8321f', 2.5); path(c, `M-5 9H23V${17 + buka}H-5Z`, '#4d0f12');
    path(c, 'M-5 9H23V15H-5Z', '#fffaf0', 1.5); path(c, 'M1 9V15M7 9V15M13 9V15M18 9V15', null, 1.3); path(c, `M-3 ${18 + buka}V${14 + buka}H21V${18 + buka}Z`, '#fffaf0', 1.4); path(c, `M4 ${14 + buka}V${18 + buka}M10 ${14 + buka}V${18 + buka}M16 ${14 + buka}V${18 + buka}`, null, 1.2);
    path(c, `M-6 ${19 + buka}Q-11 12-9 4-3 10-1 ${18 + buka}ZM20 ${19 + buka}Q28 13 27 4 20 9 17 ${18 + buka}Z`, '#fffaf0', 1.8);
    path(c, 'M3-1H18Q23 5 18 8H3Q-2 5 3-1Z', '#e8553a', 2.1); blob(c, 7, 5, 1.8, 1.5, '#4d0f12', 0); blob(c, 14.500, 5, 1.8, 1.5, '#4d0f12', 0);
    path(c, 'M-4 8Q-10 1-15 5M24 8Q28 2 31 5', null, 2.2, '#ffd34d');
    if (mood === 'sakit') path(c, 'M-4-8 4-4-4 0M25-8 17-4 25 0', null, 3);
    else for (const x of [0, 19]) { blob(c, x, -4, 6.8, 6.6, '#1d151c', 0); blob(c, x, -4, 5.4, 5.400, '#fffaf0', 0); if (mood === 'pusing') path(c, `M${x} -4a1.5 1.5 0 1 1-2 2 3 3 0 1 0 1-5`, null, 1.2); else blob(c, x + 1.3, -3.4, 2.4, 2.7, INK, 0); }
    path(c, mood === 'sakit' || mood === 'pusing' ? 'M-8-9 6-14M14-14 27-9' : 'M-9-14Q0-14 7-8M13-8Q20-14 28-13', null, 4.6); path(c, mood === 'sakit' || mood === 'pusing' ? 'M-8-9 6-14M14-14 27-9' : 'M-9-14Q0-14 7-8M13-8Q20-14 28-13', null, 2.2, '#ffd34d'); blob(c, 10, -11, 2.2, 2.2, '#fffaf0', 1.2);
    kamboja(c, -21, -7, 3.2); kamboja(c, 6, 32 + buka, 2.8);
  }
  // Kepala menghadap kanan, pusatnya di (0,0). mood: biasa | sakit | marah | senang | pusing
  function head(c, ch, L, mood, ex = 0) {
    if (ch === 10) return barong(c, mood, ex);
    if (ch === 3) { c.save(); c.translate(ex * 22, Math.abs(ex) * -3); c.scale(1 + Math.abs(ex) * .16, 1 - Math.abs(ex) * .08); }
    if (ch === 3) for (const [x, y, r] of [[-6, -12, 27], [-24, -4, 14], [-22, -24, 15], [-2, -34, 16], [17, -27, 14], [21, -11, 9]]) blob(c, x, y, r, r, '#34201c');
    if (ch === 3) for (const [x, y, r] of [[-6, -14, 26], [-23, -4, 12], [-21, -24, 13], [-2, -33, 14], [16, -26, 12]]) blob(c, x, y, r, r, '#34201c', 0);
    if (ch === 3) c.restore();
    if (ch === 8) for (const [x, y, r] of [[-15, -12, 10], [-17, -1, 7], [-9, -21, 10]]) blob(c, x, y, r, r, '#e8b44a', 2);
    if (ch === 1) blob(c, -13, -27, 11, 11, '#3a2430');
    if (ch === 11) { path(c, 'M-4-22Q-26-24-29-4-32 14-27 26-34 34-29 44-22 40-20 46-11 38-10 22L-6 6Z', '#dcdbe2', 2.5); path(c, 'M-22-8Q-26 12-21 36M-15-6Q-19 12-15 32', null, 1.8, '#a9a7b6'); } // rambut perak panjang
    if (ch === 2) path(c, 'M-15-22H16Q21-22 21-17V15Q21 23 13 23H-11Q-20 23-20 15V-17Q-20-22-15-22Z', L.skin, 2.5); else blob(c, 0, 0, 20, 22, L.skin); blob(c, -13, 3, 5, 6, L.dark, 2);
    if (ch === 0) { path(c, 'M-20-4Q-20-14-14-18H16Q19-12 19-8Q0-14-20-4Z', '#24131f'); path(c, 'M-17-13-14-31Q2-36 16-29L18-12Q0-19-17-13Z', '#24131f', 2); path(c, 'M-15-18Q2-24 17-17', null, 2.5, L.trim); }
    if (ch === 1) { path(c, 'M-20 2Q-24-24 0-24 18-24 19-9 6-17-6-14-14-10-20 2Z', '#3a2430', 2); path(c, 'M-20-9Q0-18 19-10', null, 5, L.trim); }
    if (ch === 2) { path(c, 'M-23 5V-17L-21-25-14-24-10-29-3-26 3-30 9-26 16-28 19-23 24-20V-10L17-14 11-11 5-14-2-11-9-13-13-7-16 5Z', '#f3f0e8', 2.5); path(c, 'M-16-19-10-23M-6-18 1-23M6-19 13-23M-19-9-17-13', null, 1.7, '#b9b2a4'); }
    if (ch === 9) { path(c, 'M-20 5Q-24-10-19-13H-9L-12 4Z', '#4a4148', 2); path(c, 'M-21-9Q-22-30 0-31 19-31 20-12 0-17-21-9Z', '#d9301f', 2.5); path(c, 'M12-16Q27-19 33-10 22-9 12-11Z', '#b3211a', 2.5); path(c, 'M-2-30Q-4-22-2-15', null, 1.8, '#8f1a14'); blob(c, 0, -31, 2.4, 2, '#b3211a', 1.5); }
    if (ch === 11) { path(c, 'M-20 2Q-24-24 0-24 19-24 20-10 8-18-4-16-14-12-20 2Z', '#dcdbe2', 2.3); blob(c, -5, -31, 9.5, 8.5, '#dcdbe2', 2.3); path(c, 'M-11-33Q-5-28 2-33', null, 1.6, '#a9a7b6'); path(c, 'M-19-27 11-36', null, 5); path(c, 'M-19-27 11-36', null, 2.4, '#ffc93c'); path(c, 'M-20-8Q0-18 20-11', null, 6.5); path(c, 'M-20-8Q0-18 20-11', null, 3.6, L.trim); path(c, 'M-21-8-33-5-29 2ZM-21-7-29 9-22 11Z', L.trim, 1.8); blob(c, 10, -14, 3, 3, ex > .2 ? '#f3c6ff' : '#b56be0', 1.4); }
    if (ch === 3) path(c, 'M-19-5Q-10-17 18-13 8-24-6-22-18-18-19-5Z', '#34201c');
    if (ch === 4) { path(c, 'M-23 8Q-28-31 0-32 25-31 23-9L18-11Q2-16-9-9L-11 11Z', L.top, 2.5); path(c, 'M-22-13Q0-27 22-15', null, 4, L.trim); path(c, 'M3-24Q24-27 29-13L20-11Q14-17 2-16Z', '#bfe9ee', 2); path(c, 'M-10 9Q-4 20 5 21', null, 3); }
    if (ch === 5) { path(c, 'M-20 3Q-25-24 0-24 19-24 19-8 8-18-3-18-14-12-20 3Z', '#24131f', 2); blob(c, -19, -13, 9, 11, '#24131f', 2); for (const [x, y] of [[-19, -25], [-25, -20], [-14, -20]]) blob(c, x, y, 4, 4, '#fff6e0', 1.2); blob(c, -19, -21, 2.6, 2.6, L.trim, 0); }
    if (ch === 6) { path(c, 'M-19-9Q-17-30 1-30 17-30 19-10Z', '#c9b27a', 2.5); path(c, 'M-26-6Q0-17 28-8L25-3Q0-12-24 0Z', '#c9b27a', 2.5); path(c, 'M-18-12Q0-20 19-13', null, 4, L.trim); }
    if (ch === 7) { path(c, 'M-20 4Q-25-12-16-16L-10-8Q-14-2-13 6Z', '#efe9dc', 2); path(c, 'M-20-8Q-20-26 0-27 19-26 20-10 0-18-20-8Z', '#2b2438', 2.5); path(c, 'M-19-9Q0-19 20-11', null, 4, L.trim); path(c, 'M-20-9-31-3M-20-9-29 5', null, 4, L.trim); }
    if (ch === 8) { for (const [x, y, r] of [[-12, -18, 8], [-3, -24, 9], [7, -24, 8], [15, -18, 7]]) blob(c, x, y, r, r, '#e8b44a', 2); path(c, 'M-19-10Q0-18 20-10', null, 6, '#d9412c'); path(c, 'M-20-9-31-2M-20-9-28 7', null, 4, '#d9412c'); }
    const brow = mood === 'marah' ? 'M0-9 8-5M14-5 20-8' : mood === 'sakit' || mood === 'pusing' ? 'M-1-5 7-9M13-9 19-5' : 'M-1-8Q4-11 8-8M13-8Q17-11 20-8';
    if (mood === 'sakit') path(c, 'M0-4 6 0 0 3M19-4 13 0 19 3', null, 2.5);
    else if (mood === 'pusing') for (const x of [4, 16]) { blob(c, x, 0, 5, 5, '#fff', 1.5); path(c, `M${x} 0a1.5 1.5 0 1 1-2 2 3 3 0 1 0 1-5`, null, 1.3); }
    else { blob(c, 4, -1, 5, 5.5, '#fff', 1.5); blob(c, 16, -1, 4, 5.5, '#fff', 1.5); blob(c, 6, 0, 2.2, 2.6, INK, 0); blob(c, 17, 0, 2, 2.6, INK, 0); }
    path(c, brow, null, 3.4);
    if (ch === 3 && mood !== 'pusing') { path(c, 'M-2-6H9V2Q4 6-1 2ZM12-6H21V2Q17 6 13 2ZM9-4H12M-2-4-13-2', '#24131f', 2); path(c, 'M1-4H5', null, 1.6, '#fff'); }
    path(c, 'M10 2Q17 7 10 8', L.skin, 2.2);
    if (mood === 'sakit' || mood === 'pusing') blob(c, 9, 14, 5, 4, '#5a1712', 2); else if (mood === 'senang' || mood === 'marah') { path(c, 'M0 11Q9 14 18 10 16 19 8 19 2 18 0 11Z', '#5a1712', 2); path(c, 'M2 12Q9 15 16 11.5L15 14Q9 17 3 14Z', '#fff'); } else path(c, 'M3 14Q9 17 15 13', null, 2.5);
    if (ch === 0) path(c, 'M10 9Q18 6 21 12M10 9Q3 6 0 12', null, 3.6);
    if (ch === 2) path(c, 'M10 8Q22 5 25 14 16 14 10 11 4 15-5 14-1 5 10 8Z', '#e9e2d2', 2);
    if (ch === 5) { blob(c, -2, 9, 4, 3, '#ee8f74', 0); blob(c, -13, 10, 2.5, 2.5, L.trim, 1); blob(c, 14, 7, 1.2, 1.2, INK, 0); }
    if (ch === 6) { path(c, 'M10 9Q18 5 24 9M10 9Q3 6-3 10', null, 3); path(c, 'M4 20 9 25 13 20', INK); }
    if (ch === 7) { path(c, 'M10 8Q20 5 21 13 16 12 10 10 4 13-3 13 0 6 10 8Z', '#efe9dc', 2); path(c, 'M-4 17Q8 24 17 16L10 40Q0 34-4 17Z', '#efe9dc', 2); path(c, 'M1-9Q6-13 9-9M13-9Q17-12 21-9', null, 4, '#efe9dc'); }
    if (ch === 9) { path(c, 'M2 9Q0 13 2 17M17 8Q20 12 18 16', null, 1.8, L.dark); blob(c, -2, 9, 4, 3, '#ec9c78', 0); }
    if (ch === 8) { path(c, 'M7 2 16 6M8 7 15 1', null, 3, '#fff6e0'); path(c, 'M2 20Q8 24 14 19', null, 2.4, L.dark); if (mood === 'marah' || mood === 'senang') path(c, 'M8 13H11V16H8Z', '#5a1712'); }
    if (ch === 11) { path(c, 'M-6 12Q-2 20 8 18 18 20 21 11 24 26 17 38 13 50 8 58 3 48-2 40-10 28-6 12Z', '#ecebf0', 2.4); path(c, 'M2 24Q3 38 7 48M12 24Q12 34 9 44', null, 1.6, '#b4b2c0'); path(c, 'M10 8Q23 5 28 20 18 17 10 12 3 17-8 20-4 5 10 8Z', '#ecebf0', 2.2); path(c, 'M-2-9Q5-14 10-8M13-8Q19-14 24-9', null, 5); path(c, 'M-2-9Q5-14 10-8M13-8Q19-14 24-9', null, 2.8, '#ecebf0'); if (mood === 'marah' || mood === 'senang') path(c, 'M7 14Q11 17 15 14L13 19H9Z', '#5a1712', 1.3); }
    if (ch === 1) { blob(c, -2, 9, 4, 3, '#e58a72', 0); path(c, 'M-13 10V16', null, 3, L.trim); }
  }
  function torso(c, ch, L, bare, hip = 46) {
    const w = ch === 2 ? 1.3 : ch === 6 ? 1.25 : ch === 10 ? 1.36 : 1;
    path(c, `M${-14 * w} 38Q${-17 * w} 8-9 2H11Q${19 * w} 12 ${15 * w} 40Q0 46 ${-14 * w} 38Z`, L.top, 2.5);
    if (ch === 11) { // kain batik, sabuk ungu, kalung genitri, dan kulit macan putih di bahu
      const y = Math.max(44, Math.min(70, 34 + hip * .8)), K = `M-16 33H17L22 ${y.toFixed(0)}Q4 ${(y + 4).toFixed(0)}-19 ${y.toFixed(0)}Z`;
      path(c, 'M-20 24-32 17-35 21-19 31Z', '#c98f4a', 2); path(c, K, '#6b3f22', 2.5); c.save(); c.clip(shape(K)); path(c, 'M-26 52-8 34M-18 60 6 34M-8 66 20 36M6 68 26 46', null, 3.4, '#e8cf9a'); path(c, 'M-22 56-2 36M-12 64 14 36M0 68 24 42', null, 1.3, '#c98f4a'); c.restore();
      path(c, 'M-2 12Q3 16 7 12M0 18H6M0 23H6', null, 1.8, L.dark); path(c, 'M-16 30Q0 37 17 30L16 38Q0 44-16 38Z', L.trim, 2.2); path(c, 'M-15 34Q0 40 16 34', null, 1.7, '#ffc93c'); path(c, `M-9 37-13 ${(y - 2).toFixed(0)}M-6 38-7 ${(y - 6).toFixed(0)}`, null, 5.5); path(c, `M-9 37-13 ${(y - 2).toFixed(0)}M-6 38-7 ${(y - 6).toFixed(0)}`, null, 3, L.trim);
      path(c, 'M-14 3-4 0Q4 16 17 27L13 35Q-6 25-16 14Z', '#f4f6fa', 2.3); path(c, 'M-12 6-6 9M-10 14-3 13M-3 21 3 17M4 27 9 22', null, 2.4, '#2a2734');
      for (const [x, yy] of [[-5, 5], [-2, 11], [3, 15], [9, 14], [13, 9], [14, 4]]) blob(c, x, yy, 2.9, 2.9, '#7a3d1f', 1.5); blob(c, 5, 20, 3.3, 3.6, '#b56be0', 1.5);
    }
    if (ch === 10) { // dada telanjang, badong emas, selendang merah, dan kain poleng
      const y = Math.max(44, Math.min(68, 34 + hip * .76)).toFixed(0);
      path(c, 'M-4 20Q3 25 7 20 12 25 17 20M7 20V32M1 28H5M10 28H14', null, 2, L.dark);
      path(c, `M-20 33H21L24 ${y}Q12 ${y - 4} 4 ${y}-10 ${y - -3}-23 ${y}Z`, '#fffaf0', 2.5); c.save(); c.clip(shape(`M-20 33H21L24 ${y}Q12 ${y - 4} 4 ${y}-10 ${y - -3}-23 ${y}Z`)); path(c, [0, 1, 2, 3, 4].flatMap(j => [0, 1, 2, 3].map(i => `M${-25 + i * 14 + j % 2 * 7} ${33 + j * 7.5}h7v7.5h-7z`)).join(''), '#1d151c'); c.restore(); path(c, `M-22 ${y - 1}Q-10 ${y - -2} 4 ${y - 1} 12 ${y - 5} 23 ${y - 1}`, null, 2.6, '#d9301f');
      path(c, 'M-20 30Q0 38 21 30L20 39Q0 45-20 39Z', '#d9301f', 2.2); path(c, 'M-19 34Q0 42 20 34', null, 2, '#ffd34d'); path(c, `M8 37H17L15 ${y - 3} 11 ${y - -2} 7 ${y - 3}Z`, '#ffd34d', 2); path(c, `M12 42V${y - 6}`, null, 2.4, '#d9301f');
      path(c, 'M-13 1Q-15 13-5 17 3 23 11 17 18 12 15 2Z', '#f0b429', 2.3); path(c, 'M-8 3Q-8 10-2 12 4 16 9 12 13 9 11 3Z', '#c8321f', 1.3, '#a8761a'); blob(c, 4, 15, 2.6, 2.6, '#d9f4f7', 1.3); blob(c, -7, 12, 1.7, 1.7, '#2f9e6b', .8); blob(c, 13, 11, 1.7, 1.7, '#2f9e6b', .8);
    }
    if (ch === 0) { path(c, 'M-4 2Q2 12 8 2Z', L.skin, 2); path(c, 'M-15 35Q0 42 16 36', null, 5, L.trim); if (!bare) { path(c, 'M-12 6Q8 18 15 34L8 40Q-2 20-14 15Z', L.trim, 2); path(c, 'M-4 13-8 19M6 23 1 28', null, 2.2, '#fff6e0'); } }
    if (ch === 1) { path(c, 'M-10 8-11 38M12 10 13 38', null, 4, '#fff6e0'); path(c, 'M-5 3 4 20 10 3', null, 2.2); blob(c, 5, 21, 4.5, 4, L.trim, 2); }
    if (ch === 2) { path(c, 'M-8 2 3 13 12 2 8 0H-5Z', '#3f3c4c', 2); path(c, 'M3 13 4 34', null, 2, '#55516a'); for (const y of [18, 25]) blob(c, 6, y, 1.7, 1.7, L.trim, 0); path(c, 'M-12 14H-5V22H-12Z', '#3a3746', 1.6); path(c, 'M-17 33Q0 40 19 33', null, 6, INK); path(c, 'M1 32H9V38H1Z', L.trim, 1.5); }
    if (ch === 9) { path(c, 'M-6 2Q3 16 11 2Z', L.skin, 2); path(c, 'M-11 3-6 1Q-3 18-6 27L-13 26Q-11 14-11 3Z', '#8fd0e8', 2); path(c, 'M-12 21-7 22', null, 1.8, '#fff'); path(c, 'M-15 33Q0 40 16 34', null, 4, '#5b3324'); path(c, 'M2 30H15V41H2Z', '#5b3324', 2); path(c, 'M2 34H15', null, 1.6, '#ffc93c'); }
    if (ch === 4) { path(c, 'M3 3 4 40', null, 2); path(c, 'M-15 24Q0 30 16 25', null, 5, L.trim); path(c, 'M-12 6-6 22M13 6 12 22', null, 3.5, L.trim); blob(c, 10, 14, 3.5, 3.5, '#fff', 1.5); }
    if (ch === 5) { path(c, 'M-5 2Q3 14 10 2Z', L.skin, 2); if (!bare) { path(c, 'M-11 5Q4 18 15 36L9 41Q-3 22-14 14Z', '#e0457b', 2); path(c, 'M-6 13-2 17M2 20 6 25', null, 2, L.trim); } path(c, 'M-14 36Q0 43 15 37', null, 5, L.trim); }
    if (ch === 6) { path(c, 'M-8 2Q3 18 13 2Z', L.skin, 2); path(c, 'M-15 22Q3 28 18 22L17 41Q0 46-17 40Z', L.trim, 2); path(c, 'M-16 2-6 1-7 24-15 22Z', '#8fd0e8', 2); path(c, 'M-14 8H-8M-14 14H-8', null, 1.6, '#fff'); }
    if (ch === 7) { path(c, 'M-3 2 3 16 10 2Z', L.skin, 2); path(c, 'M3 16 4 34', null, 2, '#d8b45a'); path(c, 'M-15 33Q0 40 16 34', null, 7, L.trim); path(c, 'M-8 36-12 48M-6 37-4 48', null, 4, L.trim); for (const y of [20, 27]) blob(c, 7, y, 1.8, 1.8, '#d8b45a', 0); }
    if (ch === 8) { path(c, 'M-4 2 4 32 11 2Z', L.skin, 2); path(c, 'M-4 2 4 32M11 2 4 32', null, 3.5, L.trim); path(c, 'M-14 33Q0 40 15 34', null, 7, L.trim); path(c, 'M-10 14-12 24M12 14 13 25', null, 2, '#5d4c80'); }
    if (ch === 3) { path(c, 'M-3 2 4 24 10 2Z', L.skin, 2); path(c, 'M2 8Q5 14 8 8', null, 1.8, L.trim); for (const [x, y] of [[-8, 14], [-6, 30], [10, 30], [12, 16], [2, 34]]) { blob(c, x, y, 3.4, 3.4, '#fff1c9', 0); blob(c, x, y, 1.3, 1.3, L.trim, 0); } }
  }
  // Gerobak motor kue gunting: motor bebek dengan kotak kaca di belakang. Titik nol di tanah, tengah motor.
  function gerobak(c, spin) {
    const wheel = x => { blob(c, x, -13, 13, 13, '#2c2833', 3); blob(c, x, -13, 7.5, 7.5, '#c9d2d6', 1.5); for (let n = 0; n < 3; n++) { const g = spin + n * 1.05; path(c, `M${(x - Math.cos(g) * 7).toFixed(0)} ${(-13 - Math.sin(g) * 7).toFixed(0)}L${(x + Math.cos(g) * 7).toFixed(0)} ${(-13 + Math.sin(g) * 7).toFixed(0)}`, null, 1.4); } };
    path(c, 'M-50-24H-20L-4-16', null, 6); wheel(-36); wheel(44);
    path(c, 'M44-13 33-56', null, 8); path(c, 'M44-13 33-56', null, 4, '#b9c4cc'); path(c, 'M22-58 38-64', null, 5.5); path(c, 'M33-56Q41-55 42-47L35-44Z', '#ffe38a', 2);
    path(c, 'M34-52Q30-26 14-22H-8Q-22-24-26-34L-22-42H2Q8-26 16-28 24-34 27-54Z', '#d9301f', 2.5); path(c, 'M-26-41Q-12-47 4-42L2-37H-24Z', '#2c2833', 2); path(c, 'M31-19Q44-33 57-20', null, 5, '#d9301f'); path(c, 'M-34-10H-58', null, 6); path(c, 'M-34-10H-56', null, 3, '#b9c4cc');
    path(c, 'M-76-76H-24V-36H-76Z', '#dff1f3', 2.8); path(c, 'M-76-49H-24V-36H-76Z', '#d9301f', 2.2); path(c, 'M-81-84H-19L-23-75H-77Z', '#d9301f', 2.5);
    for (const [x, y, r] of [[-68, -54, 5], [-59, -55, 5.5], [-49, -54, 5]]) blob(c, x, y, r, r - 1, '#8a4d2a', 1.5); path(c, 'M-43-59H-36V-50H-43Z', '#b87333', 1.5); path(c, 'M-34-58H-27V-50H-34Z', '#f7f3e6', 1.5); path(c, 'M-72-62-66-70M-68-60-60-71', null, 2, '#fff');
    c.fillStyle = '#fff1c9'; c.font = '400 7px "Bowlby One",sans-serif'; c.textAlign = 'center'; c.fillText('KUE GUNTING', -50, -40);
  }
  const RIDE = { v: 0 };
  // Benda di tangan: pentungan dan senter, botol jamu, sendok kuah dan tutup dandang, tongkat, sarung tinju, peluit.
  function alat(c, ch, q, back) {
    if (q.kosong) return false; // tangannya sedang memegang benda pamungkas
    if (ch === 8) { blob(c, 1, 0, 13, 12, '#ffc93c'); path(c, 'M-13-6-7-7-7 7-13 6Z', '#d9412c', 2); path(c, 'M-2-6Q6-8 9-2', null, 2.4, '#fff1c9'); return true; }
    if (ch === 9 && back) return false;
    if (ch === 11) { const s = LOOK[11]; if (q.ex > .3) { c.globalAlpha *= .45; blob(c, 2, 0, 17, 17, '#b56be0', 0); c.globalAlpha /= .45; } blob(c, -5, 0, 8, 8.500, '#7a3d1f', 2); blob(c, 2, 0, 8.5, 8.5, back ? s.dark : s.skin); path(c, 'M6-7 14-8M9-2 17-1M7 4 14 6', null, 5); path(c, 'M6-7 14-8M9-2 17-1M7 4 14 6', null, 2.6, '#f7f1e1'); return true; } // tangan mencakar
    if (ch === 10) { const s = LOOK[10]; blob(c, -3, 0, 11, 10.5, s.trim); blob(c, 2, 0, 9, 9, back ? s.dark : s.skin); path(c, 'M4-4h5M5 0h5M4 4h5', null, 1.6); return true; }
    c.save(); c.rotate(-(back ? q.a2 : q.al));
    if (ch === 9 && q.h < .3 && q.ex < .75) for (const z of [1, -1]) { c.save(); c.translate(9, 0); c.rotate(z * q.a2 * .5); path(c, `M0 0 34 ${-z * 2} 32 ${z * 3} 0 ${z * 4}Z`, '#d5dde1', 2.2); path(c, `M0 0-9 ${z * 5}`, null, 5, '#d9301f'); c.beginPath(); c.ellipse(-13, z * 7, 6, 4.5, z * .5, 0, 7); c.lineWidth = 5.5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#d9301f'; c.stroke(); c.restore(); }
    if (ch === 2 && back) { if (q.ex > .3) { c.globalAlpha = .5 * q.ex; path(c, 'M16-5 118-44V44L16 5Z', '#fff1a8'); c.globalAlpha = 1; } path(c, 'M-7-4H10L16-7V7L10 4H-7Z', '#8a93a8', 2.2); path(c, 'M16-6V6', null, 4, '#fff1a8'); }
    if (ch === 2 && !back) { path(c, 'M-9 0H40', null, 11); path(c, 'M-9 0H40', null, 6.5, '#a5622f'); path(c, 'M-6 0H4', null, 6.5, '#3b2a22'); path(c, 'M31 0H33', null, 6.5, '#ffc93c'); }
    if (ch === 6 && back) { c.scale(.62, 1); blob(c, 5, 0, 19, 20, '#b9c4cc', 2.6); blob(c, 5, 0, 12, 13, '#dfe7ea', 1.5); blob(c, 8, 0, 4, 4, INK, 0); }
    if (ch === 6 && !back) { path(c, 'M-8 0H34', null, 7.5); path(c, 'M-8 0H34', null, 3.6, '#c9d2d6'); path(c, 'M31-9Q50-10 48 3 42 13 33 9 28 2 31-9Z', '#c9d2d6', 2.5); path(c, 'M34-4Q42-5 43 2', null, 2.2, '#c8321f'); }
    if (ch === 7 && !back) { path(c, 'M50 0H0Q-11 0-10-8-7-14-1-10', null, 9.5); path(c, 'M50 0H0Q-11 0-10-8-7-14-1-10', null, 5, '#c98f4a'); }
    if (ch === 5 && !back && q.ex > .3) { path(c, 'M-7-7H9V-4H18V4H9V7H-7Z', '#d99a2b', 2.3); path(c, 'M-3-7H4V7H-3Z', '#fff6e0', 1.2); path(c, 'M16-4H20V4H16Z', '#2f9e6b', 1.6); }
    if (ch === 1 && !back && q.ex > .3) { path(c, 'M-6-9H6V-3H1A6 6 0 1 1-6-9Z', '#ffc93c', 2); for (const r of [16, 26]) { c.lineWidth = 3; c.strokeStyle = '#fff1c9'; c.globalAlpha = q.ex * .8; c.beginPath(); c.arc(4, 0, r, -.6, .6); c.stroke(); } c.globalAlpha = 1; }
    c.restore(); return false;
  }
  function body(c, ch, q, mood) {
    const L = LOOK[ch], flare = ch === 3 || ch === 10 ? 13 : ch === 2 ? 12 : 10, otot = ch === 10 ? 4 : 0;
    c.save(); c.translate(0, -q.up - 50); c.rotate(q.rot); c.translate(0, 50);
    if (ch === 9 && q.ex > .05) { c.save(); c.globalAlpha *= Math.min(1, q.ex * 1.3); c.translate((1 - q.ex) * -70, 0); gerobak(c, RIDE.v); c.restore(); }
    const hip = -q.hip, sx = Math.sin(q.lean), sy = Math.cos(q.lean), nx = q.hx + sx * 40, ny = hip - sy * 40, fx = nx + 2 + q.tw * 7, bx = nx - sx * 6 + 1 - q.tw * 7;
    const foot = ([x, y]) => { c.save(); c.translate(x, -y); c.rotate(-.95 * smooth((y - 22) / 42)); path(c, 'M-7-5Q-7-10 0-10L12-6Q17-4 16 0H-7Z', L.shoe, 2.5); if (ch === 0) path(c, 'M-2-10 4-3 9-7', null, 2, '#fff6e0'); if (ch === 10) path(c, 'M-7-15H7V-8H-7Z', '#ffc93c', 2); c.restore(); };
    const leg = (x, f, w) => { const [lx, ly] = limb(c, q.hx + x, hip, f[0], -f[1] - 6, Math.max(28, Math.hypot(f[0] - q.hx - x, f[1] + 6 - q.hip) / 2), -1, w, L.pants); if (ch === 10) { c.setLineDash([5, 11]); c.lineCap = 'butt'; c.lineWidth = w; c.strokeStyle = '#d9301f'; c.beginPath(); c.moveTo(q.hx + x, hip); c.lineTo(lx, ly); c.lineTo(f[0], -f[1] - 6); c.stroke(); c.setLineDash([]); } foot(f); };
    limb(c, bx, ny + 8, q.hb[0], -q.hb[1], Math.max(21, Math.hypot(q.hb[0] - bx, q.hb[1] + ny + 8) / 2), 1, 10 + otot, L.dark); { c.save(); c.translate(q.hb[0], -q.hb[1]); if (!alat(c, ch, q, true)) blob(c, 0, 0, 7.5, 7.5, L.dark); c.restore(); }
    leg(-5, q.fb, flare); leg(5, q.ff, flare + 1);
    c.save(); c.translate(nx, ny); c.rotate(q.lean - q.hx * .004); torso(c, ch, L, q.h > .3, q.hip); c.restore();
    c.save(); c.translate(nx + sx * 20 + 3, ny - sy * 17); c.rotate(q.lean * .6 + q.hd); head(c, ch, L, mood, q.ex); c.restore();
    const len = Math.max(21, Math.hypot(q.hf[0] - fx, q.hf[1] + ny + 9) / 2);
    const [ex, ey] = limb(c, fx, ny + 9, q.hf[0], -q.hf[1], len, 1, 11 + otot, L.skin);
    if (ch !== 0 && ch < 10) limb(c, fx, ny + 9, (ex + fx) / 2, (ey + ny + 9) / 2, 6, 1, 12, L.top); // lengan baju
    c.translate(q.hf[0], -q.hf[1]); if (!alat(c, ch, q, false)) { blob(c, 0, 0, 9, 9, L.skin); path(c, 'M2-4h5M3 0h5M2 4h5', null, 1.6); }
    c.restore();
    // Pangkal kain: pundak belakang, berpindah ke tangan saat sarung dipakai.
    const lx = lerp(nx - 9, q.hf[0], q.h), ly = lerp(ny + 5, -q.hf[1], q.h) + 50, cr = Math.cos(q.rot), sr = Math.sin(q.rot);
    return [cr * lx - sr * ly, -(sr * lx + cr * ly - 50 - q.up)];
  }
  /* Harimau putih, wujud pamungkas Mpu Macan. Menghadap kanan, titik nol di tanah. Bahu tinggi, kepala merunduk, selalu menggeram.
     mulut 0 sampai 1 = rahang terbuka, rendah 0 sampai 1 = mengambil ancang-ancang. */
  const MULUT = [101, 69];
  function macan(c, sec, mulut, rendah) {
    const B = '#f6f8fc', G = '#b9c0d2', S = '#1f1b2b', w = Math.sin(sec * 6) * 6, n = Math.sin(sec * 10) * 1.3, geram = Math.sin(sec * 38) * .02;
    // ekor mencambuk
    const ekor = () => { c.beginPath(); c.moveTo(-64, -66); c.bezierCurveTo(-112, -50, -92 + w, -96, -122 + w, -112); c.stroke(); };
    c.lineCap = 'round'; c.lineWidth = 18; c.strokeStyle = INK; ekor(); c.lineWidth = 12.5; c.strokeStyle = B; ekor(); c.lineCap = 'butt'; c.setLineDash([6, 11]); c.strokeStyle = S; ekor(); c.setLineDash([]);
    c.save(); c.translate(-122 + w, -112); path(c, 'M8 10-8 9-4 2-20-2-9-8-16-20 0-14 8-22 11-4Z', S, 2); c.restore();
    // kaki sisi jauh
    path(c, 'M2-54 6-30-6-14-10-4-6 0H24L28-6 20-13 30-50Z', G, 3); path(c, 'M-46-56-26-30-38-13-44-5-40 0H-12L-10-7-18-13-8-34-14-56Z', G, 3); path(c, 'M22-8 34-1 22 0ZM-14-8-3-1-14 0Z', '#fff', 1.6);
    // badan
    c.save(); c.translate(0, rendah * 7 + n); c.rotate(rendah * .05);
    path(c, 'M-70-74-79-84-64-85-62-95-50-90-22-88-12-92-4-90-2-103 9-101 12-115 24-111 32-123 42-112 54-84Z', B, 3);
    path(c, 'M-74-58Q-76-86-50-92-30-94-14-86 2-96 16-110 36-118 54-102 70-84 62-58 48-38 18-38-14-50-40-44-66-38-74-58Z', B, 3);
    path(c, 'M-44-45Q-14-52 18-40 44-38 56-54 50-56 20-50-14-62-44-54Z', G);
    path(c, 'M-68-82-54-56-70-66ZM-56-92-42-52-51-60-62-86ZM-40-93-28-58-36-64-47-92ZM-24-90-14-62-22-68-32-92ZM-8-90 0-62-8-70-15-87ZM6-103 14-66 4-76-3-94ZM22-113 26-78 16-88 12-108ZM38-114 36-86 29-94 28-114ZM-52-44-46-56-44-45ZM-30-47-26-60-22-49ZM0-45 6-60 9-42Z', S);
    c.restore();
    // kaki sisi dekat, berotot, dengan cakar
    path(c, 'M-78-60Q-88-32-60-24L-72-12-68-4-64 0H-34L-32-8-44-14-32-32Q-26-50-40-64Z', B, 3); path(c, 'M-76-50-54-44-78-40ZM-70-32-50-32-64-25ZM-62-18-46-20-58-13Z', S); path(c, 'M-56 0V-6M-46 0V-6', null, 2.4); path(c, 'M-36-9-22-1-36 0Z', '#fff', 1.8);
    path(c, 'M20-74Q12-42 34-28L38-14 32-5 36 0H68L72-8 60-15 62-30Q72-48 62-76Z', B, 3); path(c, 'M18-60 42-52 20-47ZM66-58 50-48 65-46ZM26-36 46-34 34-28ZM38-20 54-22 39-14Z', S); path(c, 'M46 0V-7M57 0V-7', null, 2.4); path(c, 'M67-10 84-1 67 0ZM54-5 62 1 53 1ZM43-5 50 1 42 1Z', '#fff', 1.8);
    // kepala
    c.save(); c.translate(56, -88 + rendah * 7 + n); c.scale(1.22, 1.22); c.rotate(.05 - mulut * .12 + geram);
    path(c, 'M0-30-14-42-18-31-34-36-32-22-48-20-38-8-54 2-38 8-48 22-32 21-34 38-20 30-14 44-4 30 6 36 10 14Z', B, 3); path(c, 'M-40-15-24-11-38-7ZM-42 5-24 3-36 11ZM-36 22-20 14-28 24ZM-20 33-12 19-12 32Z', S);
    path(c, 'M8-28Q8-46 20-46 30-42 25-24Z', G, 2.6); path(c, 'M-27-22Q-40-44-24-48-8-48-4-28Z', B, 2.8); path(c, 'M-22-27Q-31-41-22-42-12-41-10-30Z', S); path(c, 'M-18-29Q-24-37-19-38-14-36-13-31Z', '#e39ab8'); // telinga
    const rahang = .24 + mulut * .36;
    c.save(); c.translate(-4, 9); c.rotate(rahang); path(c, 'M0 4 30 3 32-19 4-14Z', '#4a0c22', 2.4); path(c, 'M6 2Q13-8 23-5 28-3 26 3H6Z', '#e0567f', 1.8);
    path(c, 'M-12-2 4 2 31 1 37 6 35 15 24 22 4 20-12 12Z', B, 3); path(c, 'M26 3 31-15 36 4ZM19 3 21-4 24 3ZM12 3 14-3 17 3Z', '#fff', 1.7); path(c, 'M8 19 10 29 17 20 21 31 27 20 32 27 34 14Z', B, 2.2); path(c, 'M-4 6 8 8-2 12Z', S); c.restore();
    path(c, 'M-28 9Q-36-10-24-26-12-36 6-34 20-31 26-19L36-16Q43-13 43-4 43 6 37 11 30 12 24 7L12 7 2 17-14 21Z', B, 3);
    path(c, 'M31 8 35 33 41 6ZM15 7 19 26 25 6Z', '#fff', 2); path(c, 'M25 7 28 13 31 8Z', '#fff', 1.4);
    path(c, 'M31-17Q42-19 45-12 44-6 38-5 33-10 31-17Z', '#d9688f', 2.2); path(c, 'M25-15 32-9M23-10 31-4M23-5 29 0', null, 2, '#8e93a8'); path(c, 'M33 1h1M29 3h1M36 3h1', null, 2.2, S); path(c, 'M34 4 52 1M33 6 52 9', null, 1.2, '#dfe3ee');
    path(c, 'M-3-34 1-20 6-34ZM11-32 11-21 18-29ZM-15-32-7-19-8-33ZM-31-12-14-8-29-3ZM-27 5-10 2-20 12ZM-10 19-4 7 0 16Z', S);
    c.save(); c.globalAlpha *= .45; path(c, `M4-10 22-1 4 1-14 ${(-4 + w * .3).toFixed(1)}-32 ${(-16 + w * .5).toFixed(1)}-14-13Z`, '#b04dff'); c.restore(); // nyala mata
    path(c, 'M1-14 23-3 14 1 5-3Z', '#ffe45c', 2.2); path(c, 'M12-9 15-6 13 0 11-4Z', INK); path(c, 'M-6-23 12-17 28-5 23-2 3-12Z', S, 1.6);
    c.restore();
  }
  // Bola energi di mulut lalu laser. t memakai waktu pamungkas, sec untuk getaran.
  function energi(c, t, sec) {
    const J = JAGOAN.JELMA, [x, y] = MULUT; if (t < J.isi || t > J.s + J.a + 6) return;
    const on = t >= J.s, u = smooth((t - J.isi) / (J.s - J.isi - 4)), z = Math.sin(sec * 40), padam = smooth((t - J.s - J.a) / 6); c.save(); c.translate(x, -y);
    if (on) {
      const L = Math.min(1100, (t - J.s + 1) * J.v / 100 + 40), h = (30 + z * 2.5) * (1 - padam), b = (f, col, a) => { c.globalAlpha = a; c.fillStyle = col; const k = h * f; c.beginPath(); c.moveTo(0, -k * .5); c.quadraticCurveTo(26, -k, 60, -k); for (let n = 0; n <= 20; n++) c.lineTo(60 + (L - 60) * n / 20, -k + Math.sin(n * 1.9 - sec * 46) * h * .1 * Math.min(1, n / 4)); c.ellipse(L, 0, k * .9, k, 0, -1.57, 1.57); for (let n = 20; n >= 0; n--) c.lineTo(60 + (L - 60) * n / 20, k + Math.sin(n * 2.3 - sec * 52) * h * .1 * Math.min(1, n / 4)); c.quadraticCurveTo(26, k, 0, k * .5); c.closePath(); c.fill(); };
      b(1.65, '#7b2fd0', .28); b(1.22, '#3a0f6b', .85); b(1, '#9a3df0', 1); b(.68, '#d9a1ff', 1); b(.36, '#ffffff', 1); c.globalAlpha = 1 - padam;
      for (let n = 0; n < 4; n++) { const g = (sec * 2.6 + n / 4) % 1; c.globalAlpha = (1 - g) * .8 * (1 - padam); c.lineWidth = 5 * (1 - g) + 1; c.strokeStyle = '#e8c4ff'; c.beginPath(); c.ellipse(20 + g * 190, 0, 9 + g * 10, 30 + g * 32, 0, 0, 7); c.stroke(); }
    } else {
      for (let n = 0; n < 16; n++) { const g = (sec * 1.7 + n * .137) % 1, a = n * 2.4 + sec, d = (1 - g) * 92; c.globalAlpha = g * .9 * Math.min(1, u * 4); blob(c, Math.cos(a) * d, Math.sin(a) * d, 2.5 + (1 - g) * 4, 2.5 + (1 - g) * 4, n % 3 ? '#b56be0' : '#ffffff', 0); }
      const r = 4 + u * 25 + z * u * 1.6; c.globalAlpha = .3; blob(c, 0, 0, r * 1.7, r * 1.7, '#9a3df0', 0); c.globalAlpha = 1; blob(c, 0, 0, r, r, '#b56be0', 0); blob(c, 0, 0, r * .84, r * .84, '#2a0a4a', 0); c.lineWidth = 2.5; c.strokeStyle = '#f0d4ff'; for (const g of [0, 2.1, 4.2]) { c.beginPath(); c.ellipse(0, 0, r * 1.2, r * .42, g + sec * 2, sec * 9 + g, sec * 9 + g + 2); c.stroke(); } blob(c, -r * .3, -r * .34, r * .2, r * .15, '#e8c4ff', 0);
    }
    c.restore();
  }
  // Uyen, Chai Thao Koe, Pokpia, Chee Chong Fan
  function kue(c, k) {
    if (k === 0) { for (let n = 0; n < 22; n++) { const g = n * .2856, l = 17 + n % 3 * 2; path(c, `M${(Math.cos(g) * 10).toFixed(1)} ${(Math.sin(g) * 10).toFixed(1)}Q${(Math.cos(g + .1) * 15).toFixed(1)} ${(Math.sin(g + .1) * 15).toFixed(1)} ${(Math.cos(g + .25) * l).toFixed(1)} ${(Math.sin(g + .25) * l).toFixed(1)}`, null, 2.6, n % 2 ? '#5f3218' : '#a0602c'); } blob(c, 0, 0, 13, 13, '#8a4d2a', 2); path(c, 'M-8-4Q-3-9 3-6M-6 4Q1 0 8 4M-2 9Q3 6 7 8M2-2Q6-5 9-2', null, 1.8, '#c98f4a'); }
    else if (k === 1) { path(c, 'M-16-11Q0-13 16-11 18 0 16 11 0 13-16 11-18 0-16-11Z', '#a8642f', 2.8); path(c, 'M-12-7H12V7H-12Z', '#c4843f'); for (const [x, y] of [[-7, -3], [2, 3], [8, -4], [-3, 5], [4, -5]]) blob(c, x, y, 1.7, 1.4, '#7b4220', 0); }
    else if (k === 2) { path(c, 'M-17-7Q-20 0-17 7H14Q20 6 20 0T14-7Z', '#d98e35', 2.6); blob(c, 15, 0, 4.5, 7, '#f0bf6a', 2); path(c, 'M15-3Q18 0 15 3', null, 1.5, '#8a4d2a'); path(c, 'M-12-3H6M-9 3H9', null, 2, '#f4c573'); }
    else { path(c, 'M-18-7Q-10-11-2-8 8-11 18-7 20 0 18 7 8 11 0 8-10 11-18 7-20 0-18-7Z', '#fdfaf0', 2.6); path(c, 'M-14-1Q-4-5 4-1T16-1M-13 4Q0 1 13 4', null, 1.6, '#d2cab4'); for (const [x, y] of [[-8, -4], [3, 4], [9, -4]]) path(c, `M${x} ${y}h4`, null, 2.2, '#6cae54'); }
  }
  /* ---------- Benda pamungkas khas ---------- */
  function barbel(c) { path(c, 'M-34 0H34', null, 9); path(c, 'M-34 0H34', null, 4.5, '#c9d2d6'); for (const d of [-1, 1]) { c.save(); c.scale(d, 1); path(c, 'M17-19H25V19H17Z', '#d9301f', 2.6); path(c, 'M25-14H32V14H25Z', '#2f9e6b', 2.6); path(c, 'M32-8H37V8H32Z', '#ffc93c', 2.2); path(c, 'M20-14V6', null, 2, '#ff9a8a'); c.restore(); } }
  function jamu(c, sec) { path(c, 'M-5-24H5V-13Q15-9 15 2V19Q15 24 9 24H-9Q-15 24-15 19V2Q-15-9-5-13Z', '#8fd14a', 2.8); path(c, 'M-12 3Q-5-2 0 3T12 3V19Q12 21 9 21H-9Q-12 21-12 19Z', '#7b3fa0'); path(c, 'M0 12a3 3 0 1 1-4 3 6 6 0 1 0 5-9', null, 2.4, '#ffe45c'); path(c, 'M-6-30H6V-22H-6Z', '#d9301f', 2.2); for (let n = 0; n < 4; n++) { const g = (sec * 1.6 + n * .25) % 1; c.globalAlpha = 1 - g; blob(c, Math.sin(n * 3 + sec * 5) * 9, -28 - g * 26, 3 + g * 4, 3 + g * 4, n % 2 ? '#b56be0' : '#8fd14a', 0); } c.globalAlpha = 1; }
  function bakso(c, sec) { const z = Math.sin(sec * 40); blob(c, 0, 0, 23, 23, '#8f6a52', 3); blob(c, -7, -8, 7, 5, '#c3a08c', 0); for (const [x, y] of [[8, 5], [-6, 10], [7, -10], [-14, 2], [1, 1]]) blob(c, x, y, 2.3, 2.3, '#5f4232', 0); path(c, 'M-10 1-3 4M10 1 3 4', null, 3.4); blob(c, -6, 7, 2.5, 3, INK, 0); blob(c, 6, 7, 2.5, 3, INK, 0); path(c, 'M-5 15Q0 11 5 15', null, 2.6); path(c, 'M4-22Q8-34 16-32', null, 4.5); path(c, 'M4-22Q8-34 16-32', null, 2, '#e8cf9a'); blob(c, 17, -33, 8 + z * 2, 8 - z * 2, '#ff7a2e', 0); blob(c, 17, -33, 4.5, 4.5, '#fff1a8', 0); }
  function saus(c) { path(c, 'M-9 15Q-11 0-5-6L-2-15H2L5-6Q11 0 9 15Z', '#d9301f', 2.5); path(c, 'M-3-15-1-23H1L3-15Z', '#2f9e6b', 2); path(c, 'M-7 2H7V11H-7Z', '#fff6e0', 1.4); path(c, 'M-3 8Q3 9 4 4', null, 2.2, '#d9301f'); }
  // t dihitung sejak tangan menghentak tanah. Tanah retak dulu, lalu pohonnya melesat dan perlahan masuk lagi.
  function pisang(c, t, sec) {
    const M = JAGOAN.PAM[8].tumbuh, n = t - M;
    if (n < 0) { const u = t / M, z = Math.sin(sec * 60) * 2 * u; c.globalAlpha = .35 + u * .5; blob(c, 0, 2, 34 * u + 8, 7, '#150a16', 0); c.globalAlpha = 1; path(c, 'M-34 4-18 0-10 6 0 1 10 6 20 0 34 4M-10 6-16 13M10 6 17 13', null, 3.4, '#24131f'); c.save(); c.translate(z, 0); path(c, `M-16 4Q-10 ${(-14 * u).toFixed(0)} 0 ${(-20 * u).toFixed(0)} 11 ${(-13 * u).toFixed(0)} 16 4Z`, '#8a5a3a', 2.4); if (u > .5) path(c, `M0 ${(-18 * u).toFixed(0)}-5 ${(-32 * u).toFixed(0)} 2 ${(-42 * u).toFixed(0)} 6 ${(-30 * u).toFixed(0)}Z`, '#8fd14a', 2.2); c.restore(); return; }
    const u = Math.min(1, n / 5), up = 1 + Math.sin(Math.min(1, n / 14) * 3.14) * .12, turun = smooth((n - 42) / 14), g = Math.sin(sec * 9) * .03 * (1 - turun);
    c.save(); c.beginPath(); c.rect(-140, -360, 280, 366); c.clip(); c.translate(0, (1 - u + turun) * 210); c.scale(1, up); c.rotate(g);
    path(c, 'M-15 6Q-9-60-12-128H11Q10-60 17 6Z', '#9fbf5a', 3); path(c, 'M-12-20Q2-14 14-22M-11-52Q1-46 12-54M-11-84Q0-78 11-86M-12-110Q0-104 11-112', null, 2.6, '#6c8f3a'); path(c, 'M-6-4Q-3-60-5-120', null, 3, '#c9dd8a');
    for (const [a, l, w] of [[-1.35, 92, '#3f8f3a'], [1.35, 92, '#3f8f3a'], [-.75, 104, '#58a844'], [.75, 104, '#58a844'], [-.2, 96, '#74c255'], [.25, 92, '#74c255']]) { c.save(); c.translate(0, -126); c.rotate(a + g * 4); path(c, `M0 0Q-20-${l * .5} 2-${l} 22-${l * .55} 0 0Z`, w, 2.8); path(c, `M0-4Q-1-${l * .5} 2-${l - 8}M1-${l * .4}L12-${l * .52}M0-${l * .55}L-9-${l * .66}`, null, 2, '#c9ea9a'); c.restore(); }
    c.save(); c.translate(15, -118); for (const y of [0, 14, 28]) for (const x of [-9, 0, 9]) path(c, `M${x} ${y}Q${x - 6} ${y + 13} ${x + 3} ${y + 19} ${x + 7} ${y + 10} ${x + 5} ${y}Z`, '#ffd34d', 2); path(c, 'M1 46V54', null, 5); path(c, 'M1 54Q-10 66 1 80 12 66 1 54Z', '#8f2f5a', 2.4); c.restore();
    c.restore(); blob(c, -20, 2, 13, 6, '#8a5a3a', 2.2); blob(c, 21, 2, 14, 6, '#8a5a3a', 2.2); blob(c, 2, 5, 17, 6, '#a06c48', 2.2);
  }
  function lemparan(c, b, sec) {
    const d = Math.sign(b.vx), W = { 1: ['#fff', '#c9d2d6'], 5: ['#8fd14a', '#b56be0'], 6: ['#ffc93c', '#ff5b3e'] }[b.ch];
    for (let n = 4; n > 0; n--) { c.globalAlpha = .3 - n * .05; blob(c, -d * n * 15, b.vy / 100 * n * -1.2, 30 - n * 4, 30 - n * 4, W[n % 2], 0); } c.globalAlpha = 1;
    c.save(); c.rotate(b.t * (b.ch === 1 ? .34 : .2) * d); (b.ch === 1 ? barbel : b.ch === 5 ? jamu : bakso)(c, sec); c.restore();
  }
  // Pamungkas Pak Ded: bilah cahaya di ujung pentungan, dan bayangan badan yang tertinggal saat melesat.
  function bilah(c, n, lebar) { for (const [w, warna] of [[15, '#5cc8ff66'], [9, '#bdeaff'], [4.5, '#fff']]) path(c, `M30-${w * lebar}Q${30 + n * .7}-${w * lebar * .8} ${34 + n} 0 ${30 + n * .7} ${w * lebar * .8} 30 ${w * lebar}Z`, warna, 0); }
  let siluet = null;
  function bayangan(c, q, mood, jauh, kuat) {
    siluet = siluet || document.createElement('canvas'); const g = siluet.getContext && siluet.getContext('2d'); if (!g) return;
    siluet.width = 560; siluet.height = 400; g.translate(260, 360); g.scale(2, 2); body(g, 2, q, mood);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#6fd0ff'; g.fillRect(0, 0, 560, 400);
    for (let n = 4; n > 0; n--) { c.globalAlpha = kuat * (.62 - n * .12); c.drawImage(siluet, -130 - n * jauh, -180, 280, 200); } c.globalAlpha = 1;
  }
  // Pamungkas Bang Jago: sarung yang melesat dari tangan (x, y) ke ujung (tx, ty). tegang 0 bergelombang sampai 1 lurus.
  function jerat(c, x, y, tx, ty, tegang, sec, kena) {
    const n = 22, L = Math.hypot(tx - x, ty - y) || 1, at = u => [lerp(x, tx, u), lerp(y, ty, u) + Math.sin(u * 3.14) * ((1 - tegang) * Math.sin(u * L / 24 - sec * 46) * 15 + (1 - tegang) * 6)];
    for (const [w, warna, d] of [[17, INK, []], [12, '#d9412c', []], [12, '#7d1f2a', [5, 17]], [3.4, '#fff6e0', [9, 7]]]) { c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(...at(i / n)); c.setLineDash(d); c.lineWidth = w; c.strokeStyle = warna; c.stroke(); } c.setLineDash([]);
    c.save(); c.translate(tx, ty); if (kena) { for (const z of [-7, 4]) path(c, `M-19 ${z}Q0 ${z + 11} 19 ${z}V${z + 9}Q0 ${z + 20}-19 ${z + 9}Z`, '#d9412c', 2.4); path(c, 'M-17 3Q0 13 17 3M-17 14Q0 24 17 14', null, 2, '#fff6e0'); blob(c, -17, 8, 8, 9, '#d9412c', 2.5); }
    else { path(c, 'M6-5 26-15 21-3 29 3 20 5 23 15 6 6Z', '#d9412c', 2.5); path(c, 'M10-3 20-8M10 3 18 8', null, 2, '#fff6e0'); blob(c, 3, 0, 9, 10, '#d9412c', 2.6); } c.restore();
  }
  function shot(c, b, sec) {
    if (b.pisang) return pisang(c, b.t, sec); if (b.pam) return lemparan(c, b, sec);
    const r = b.r / 100;
    if (b.licin) { c.globalAlpha = Math.min(1, (360 - b.t) / 40); blob(c, 0, 1, 30, 6, '#e0a83a', 2); blob(c, -8, 0, 9, 2, '#ffe38a', 0); c.globalAlpha = 1; return; }
    c.scale(r / 16, r / 16);
    if (b.ch === 1) for (let i = 1; i < 4; i++) { c.globalAlpha = .7 - i * .17; path(c, `M${-Math.sign(b.vx) * i * 12}-${8 + i * 4}q${Math.sign(b.vx) * 9} ${8 + i * 4} 0 ${16 + i * 8}`, null, 3.5, '#fff1c9'); } c.globalAlpha = 1;
    if (b.ch === 1) { c.scale(Math.sign(b.vx), 1); path(c, 'M0-11H18V-2H10A11 11 0 1 1 0-11Z', '#ffc93c', 2.5); blob(c, 0, 1, 4, 4, INK, 0); return; }
    if (b.ch === 11) { const z = Math.sin(sec * 34), d = Math.sign(b.vx); for (let n = 3; n > 0; n--) { c.globalAlpha = .34 - n * .08; blob(c, -d * n * 11, z * n, 15 - n * 2.6, 15 - n * 2.6, '#b56be0', 0); } c.globalAlpha = .35; blob(c, 0, 0, 22 + z * 1.5, 22 + z * 1.5, '#9a3df0', 0); c.globalAlpha = 1; blob(c, 0, 0, 15, 15, '#7b2fd0', 2.5); blob(c, 1, 1, 10.5, 10.5, '#a957f2', 0); blob(c, 0, 0, 5.5, 5.5, '#f0d4ff', 0); c.lineWidth = 2; c.strokeStyle = '#f0d4ff'; c.beginPath(); c.ellipse(0, 0, 19, 6, sec * 5, 0, 5); c.stroke(); return; } // bola ungu
    if (b.ch === 10) { // bola api: lidah api berkibar ke belakang
      c.scale(Math.sign(b.vx), 1); for (const [z, warna, w] of [[1.25, '#d9301f', 2.5], [.95, '#ff7a2e', 0], [.64, '#ffc93c', 0]]) { const a = Math.sin(sec * 31) * 4, d = Math.sin(sec * 23 + 2) * 4; path(c, `M${(15 * z).toFixed(0)} 0Q${(15 * z).toFixed(0)} ${(-16 * z).toFixed(0)} 0 ${(-16 * z).toFixed(0)}-14 ${(-17 * z).toFixed(0)} ${(-36 * z).toFixed(0)} ${(-13 * z + a).toFixed(0)}-26 ${(-8 * z).toFixed(0)}-26 ${(-5 * z).toFixed(0)}-34 ${(-3 * z).toFixed(0)} ${(-48 * z).toFixed(0)} ${d.toFixed(0)}-34 ${(4 * z).toFixed(0)}-26 ${(6 * z).toFixed(0)}-26 ${(9 * z).toFixed(0)} ${(-34 * z).toFixed(0)} ${(14 * z - a).toFixed(0)}-12 ${(17 * z).toFixed(0)} 0 ${(16 * z).toFixed(0)} ${(15 * z).toFixed(0)} ${(16 * z).toFixed(0)} ${(15 * z).toFixed(0)} 0Z`, warna, w); }
      blob(c, 3, 0, 6.5, 6.5, '#fff6d8', 0); return;
    }
    c.rotate(b.t * .32 * Math.sign(b.vx));
    if (b.ch === 9) kue(c, b.kue);
    else if (b.ch === 0) { path(c, 'M-15-6Q-6-10 4-8 16-9 16 0T4 8Q-6 10-15 6-18 0-15-6Z', '#d9412c', 2.5); path(c, 'M9 0-2-7M9 0-2 7', null, 3.5, '#fff6e0'); }
    else if (b.ch === 2) { blob(c, 0, 0, 16, 16, '#b0713a', 3); blob(c, 0, 0, 10, 10, '#e2ab6b', 2); path(c, 'M-7 0H7', null, 4.5); }
    else if (b.ch === 4) { path(c, 'M-15 9Q-19-15 1-16 18-15 15 3L4 0Q-4 0-5 10Z', '#17808c', 3); path(c, 'M-14-5Q0-15 14-6', null, 3.5, '#ffe14d'); path(c, 'M3-9Q17-9 17 2L5-1Z', '#bfe9ee', 2); }
    else if (b.ch === 5) { path(c, 'M-4-17H4V-8Q9-5 9 1V16H-9V1Q-9-5-4-8Z', '#d99a2b', 2.5); path(c, 'M-7 3H7V11H-7Z', '#fff6e0', 1.5); path(c, 'M-4-17H4V-13H-4Z', '#2f9e6b', 2); }
    else if (b.ch === 6) { blob(c, 0, 0, 15, 15, '#a58068', 3); blob(c, -5, -5, 4, 3, '#cdb09a', 0); for (const [x, y] of [[5, 3], [-4, 6], [4, -7], [-9, 1]]) blob(c, x, y, 1.6, 1.6, '#7d5a45', 0); }
    else if (b.ch === 7) { path(c, 'M-17 0H15M15 0Q21-1 20-8 16-13 11-9', null, 9); path(c, 'M-17 0H15M15 0Q21-1 20-8 16-13 11-9', null, 4.5, '#c98f4a'); }
    else if (b.ch === 8) { blob(c, 2, 0, 14, 13, '#ffc93c', 3); path(c, 'M-17-8-9-9-9 9-17 8Z', '#d9412c', 2.4); path(c, 'M-2-7Q8-9 11-2', null, 2.6, '#fff1c9'); }
    else { for (let i = 0; i < 7; i++) blob(c, Math.cos(i * .9) * 10, Math.sin(i * .9) * 10, 7, 7, '#34201c', 2); blob(c, 0, 0, 12, 12, '#34201c', 0); path(c, 'M-6-3q4-5 8 0M-2 6q4-5 8 0', null, 2.2, '#8a5b48'); }
  }

  /* ---------- Arena: gang kampung waktu malam ---------- */
  const baked = {};
  function arena(c, cx, W, H, ground, k) {
    const sky = c.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, '#221640'); sky.addColorStop(.6, '#7b2f5e'); sky.addColorStop(1, '#e8703a');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const layer = (f, fn) => { c.save(); c.translate(W / 2, ground); c.scale(k, k); c.translate(-cx * f, 0); fn(c); c.restore(); };
    // Lapisan yang isinya tetap digambar sekali ke gambar sendiri, supaya HP tidak menggambar ratusan bentuk tiap saat.
    const once = (f, id, x, y, w, h, fn) => layer(f, () => {
      const ready = !document.fonts || document.fonts.status === 'loaded'; let b = baked[id];
      if (!b || b.ready !== ready) { b = baked[id] = document.createElement('canvas'); b.ready = ready; b.width = w * 2; b.height = h * 2; const d = b.getContext('2d'); d.scale(2, 2); d.translate(-x, -y); fn(d); }
      c.drawImage(b, x, y, w, h);
    });
    layer(.12, () => { blob(c, 95, -265, 30, 30, '#ffe9b0', 0); blob(c, 86, -271, 5, 5, '#f2cf86', 0); blob(c, 103, -257, 7, 7, '#f2cf86', 0); });
    once(.35, 'rumah', -660, -190, 1330, 192, c => {
      c.fillStyle = '#4a2350'; for (let i = -7; i < 8; i++) { const h = 110 + (i * 37 & 31); c.fillRect(i * 92, -h, 80, h); c.beginPath(); c.moveTo(i * 92 - 8, -h); c.lineTo(i * 92 + 40, -h - 34); c.lineTo(i * 92 + 88, -h); c.fill(); }
      c.fillStyle = '#ffb84d'; for (let i = -7; i < 8; i++) if (i % 3) c.fillRect(i * 92 + 24, -88, 14, 17);
    });
    once(.8, 'warung', -625, -225, 1250, 227, c => {
      c.fillStyle = '#2f7f86'; c.fillRect(-620, -104, 1240, 104); c.fillStyle = '#266a73'; c.fillRect(-620, -26, 1240, 26); c.fillStyle = '#f0d9a8'; c.fillRect(-620, -110, 1240, 8);
      // Warung
      c.fillStyle = '#5b3324'; c.fillRect(-345, -128, 176, 128); c.fillStyle = '#ffcf70'; c.fillRect(-333, -100, 152, 56); c.fillStyle = '#8a4d30'; c.fillRect(-350, -46, 186, 12);
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff1c9' : '#d9412c'; c.beginPath(); c.moveTo(-352 + i * 23.8, -134); c.lineTo(-328.2 + i * 23.8, -134); c.lineTo(-328.2 + i * 23.8, -108); c.arc(-340 + i * 23.8, -108, 11.9, 0, Math.PI); c.fill(); }
      for (let i = 0; i < 6; i++) { blob(c, -318 + i * 24, -62, 7, 13, ['#2fb7c4', '#e0457b', '#7be0b4'][i % 3], 2); }
      c.fillStyle = '#24131f'; c.font = '400 17px "Bowlby One",sans-serif'; c.textAlign = 'center'; c.fillText('WARUNG BU RT', -257, -142);
      // Pos ronda
      c.fillStyle = '#c98f4a'; c.fillRect(190, -40, 150, 40); c.fillStyle = '#7a4a26'; c.fillRect(196, -128, 9, 128); c.fillRect(325, -128, 9, 128); c.fillStyle = '#3d2433'; c.fillRect(205, -120, 120, 80); path(c, 'M172-122 265-172 358-122Z', '#b6432c', 3);
      c.fillStyle = '#fff1c9'; c.fillRect(217, -114, 96, 22); c.fillStyle = '#24131f'; c.font = '400 13px "Bowlby One",sans-serif'; c.fillText('POS RONDA', 265, -98);
      path(c, 'M-20 0V-215M-46-196H6', null, 9, '#3d2433');
    });
    once(.9, 'lampu', -565, -225, 1130, 120, c => {
      path(c, 'M-560-180Q-300-120-20-196T560-176', null, 2, '#24131f');
      for (let i = 0; i < 17; i++) { const x = -520 + i * 65, y = x < -20 ? -180 + 34 * Math.sin((x + 560) / 540 * Math.PI) - 8 : -190 + 14 * Math.sin((x + 20) / 580 * Math.PI) * 2; c.globalAlpha = .25; blob(c, x, y + 8, 15, 15, '#ffd866', 0); c.globalAlpha = 1; blob(c, x, y + 8, 5.5, 6.5, i % 2 ? '#ffd866' : '#ff9a6b', 0); }
      const cloth = ['#fff1c9', '#e0457b', '#2fb7c4', '#ffc93c']; path(c, 'M20-150H185', null, 2, '#24131f'); cloth.forEach((f, i) => path(c, `M${32 + i * 38}-150h28v${i % 2 ? 26 : 36}h-28z`, f, 2));
    });
    c.fillStyle = '#54415c'; c.fillRect(0, ground - 14 * k, W, H); c.fillStyle = '#6d5673'; c.fillRect(0, ground - 14 * k, W, 5 * k);
    once(1, 'tanah', -640, -155, 1300, 420, c => { c.fillStyle = '#46344e'; for (let r = 0; r < 9; r++) for (let i = -8; i < 9; i++) c.fillRect(i * 74 + (r % 2) * 37, 8 + r * r * 5 + r * 14, 46, 3 + r); path(c, 'M-470-14V-150M470-14V-150', null, 16, '#ffc93c'); path(c, 'M-470-40V-60M-470-90V-110M470-40V-60M470-90V-110', null, 16, '#24131f'); });
  }

  /* ---------- Efek ---------- */
  let bits = [], shake = 0, flash = 0, cam = { x: 0, w: 430, y: 0 }, shift = 0, low = false; // low: HP mendatar, tombolnya di bawah kaki jagoan
  function burst(x, y, n, colors, speed) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = speed * (.4 + Math.random()); bits.push({ k: 'titik', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5 + Math.random() * 4, life: .45, t: 0, color: colors[i % colors.length] }); } }
  function event(e, s) {
    const x = (e.x || 0) / 100, y = (e.y || 0) / 100;
    if (e.k === 'kena') { bits.push({ k: 'bintang', x, y, r: 20 + e.n * 1.3, life: .22, t: 0 }); burst(x, y, 7 + e.n, ['#ffc93c', '#fff', '#ff7a59'], 150 + e.n * 8); if (e.nm || e.c > 1) bits = bits.filter(b => b.k !== 'teks'), bits.push({ k: 'teks', x, y: Math.max(y, 90) + 40, text: e.nm ? e.nm + (e.c > 1 ? ' ×' + e.c : '!') : e.c + ' kali!', life: e.nm ? 1.1 : .7, t: 0 }); shake = Math.max(shake, e.n < 7 ? 1.5 : 2 + e.n * .5); if (e.cb) bits.push({ k: 'teks', x, y: Math.max(y, 90) + 66, text: 'Balasan!', life: .9, t: 0 }); if (e.gs) bits.push({ k: 'pusar', x, y, r: 46, life: .5, t: 0 }); }
    if (e.k === 'tahan') { bits.push({ k: 'tameng', x, y, r: 26, life: .24, t: 0 }); burst(x, y, 5, ['#8fe3ec', '#fff'], 110); }
    if (e.k === 'pecah') { bits.push({ k: 'teks', x, y: 150, text: 'Pertahanan jebol!', life: 1.1, t: 0 }); burst(x, y, 24, ['#8fe3ec', '#fff', '#2fb7c4'], 260); shake = 9; }
    if (e.k === 'banting') { burst(x, y, 12, ['#fff', '#ffc93c'], 180); shake = Math.max(shake, e.n >= 13 ? 15 : 8); if (e.n >= 13) { bits.push({ k: 'pusar', x, y: 8, r: 90, life: .5, t: 0 }, { k: 'bintang', x, y: 14, r: 46, life: .3, t: 0 }); for (let i = -5; i < 6; i++) bits.push({ k: 'asap', x: x + i * 6, y: 8, vx: i * 46, vy: 30, r: 9, life: .7, t: 0 }); } if (e.nm) bits = bits.filter(b => b.k !== 'teks'), bits.push({ k: 'teks', x, y: Math.max(y, 90) + 40, text: e.nm + (e.c > 1 ? ' ×' + e.c : '!'), life: 1.1, t: 0 }); }
    if (e.k === 'jatuh') { for (let i = 0; i < 8; i++) bits.push({ k: 'titik', x: x + (i - 4) * 9, y: 3, vx: (i - 4) * 22, vy: 40, r: 6, life: .4, t: 0, color: '#b9a4b8' }); shake = Math.max(shake, 4); }
    if (e.k === 'tembok') { bits.push({ k: 'bintang', x, y, r: 34, life: .3, t: 0 }); burst(x, y, 14, ['#b9a4b8', '#fff', '#ffc93c'], 210); shake = 9; }
    if (e.k === 'gas' || e.k === 'rem') { const d = Math.sign(s.p[e.w].dir); for (let i = 0; i < 4; i++) bits.push({ k: 'asap', x: x - d * 22, y: 8, vx: -d * (30 + i * 22), vy: 26 + i * 8, r: 6 + i * 2, life: .5, t: 0 }); }
    if (e.k === 'jelma' || e.k === 'kembali') { const n = e.k === 'jelma' ? 14 : 9; for (let i = 0; i < n; i++) { const g = i / n * 6.3; bits.push({ k: 'asap', x: x + Math.cos(g) * 34, y: 52 + Math.sin(g) * 40, vx: Math.cos(g) * 90, vy: Math.sin(g) * 70, r: 21, life: .55, t: 0 }); } burst(x, 60, 22, ['#b56be0', '#fff', '#e8c4ff'], 260); bits.push({ k: 'pusar', x, y: 50, r: 76, life: .5, t: 0 }); shake = Math.max(shake, 7); }
    if (e.k === 'laser') { shake = 16; flash = .12; burst(x + s.p[e.w].dir * 92, y, 26, ['#b56be0', '#fff', '#e8c4ff'], 320); }
    if (e.k === 'ledak') { shake = 17; flash = .1; bits.push({ k: 'bintang', x, y: y + 12, r: 84, life: .32, t: 0 }, { k: 'pusar', x, y: 14, r: 96, life: .5, t: 0 }); burst(x, y + 10, 34, ['#ff5b3e', '#ffc93c', '#fff', '#8f6a52'], 380); for (let i = 0; i < 14; i++) { const g = i / 14 * 6.3; bits.push({ k: 'asap', x: x + Math.cos(g) * 26, y: y + 18 + Math.sin(g) * 22, vx: Math.cos(g) * 110, vy: 40 + Math.sin(g) * 80, r: 20, life: .8, t: 0 }); } }
    if (e.k === 'hentak') { shake = 7; burst(x + s.p[e.w].dir * 30, 6, 14, ['#b9a4b8', '#8a5a3a'], 180); }
    if (e.k === 'pohon') { shake = 13; burst(x, 8, 26, ['#8a5a3a', '#8fd14a', '#ffd34d'], 330); for (let i = -3; i < 4; i++) bits.push({ k: 'asap', x: x + i * 9, y: 8, vx: i * 55, vy: 40, r: 11, life: .6, t: 0 }); }
    if (e.k === 'tuntas') { const n = Math.abs(e.x - e.dari) / 100, d = s.p[e.w].dir; bits.push({ k: 'tebas', x: (e.x + e.dari) / 200, y, g: 0, n: n + 60, w: 11, life: .45, t: 0 }); for (let i = 0; i < 4; i++) bits.push({ k: 'asap', x: x + d * 20, y: 6, vx: d * (30 + i * 45), vy: 26, r: 11, life: .5, t: 0 }); if (e.hit) { shake = 12; for (const [g, t] of [[-.7, -.05], [.6, -.11], [-1.35, -.17]]) bits.push({ k: 'tebas', x: e.ox / 100, y: e.oy / 100, g: g * d, n: 230, w: 11, life: .36, t, ikut: 1 - e.w }); burst(e.ox / 100, e.oy / 100, 18, ['#9be0ff', '#fff', '#5cc8ff'], 320); } }
    if (e.k === 'tali') bits.push({ k: 'pusar', x: x + s.p[e.w].dir * 40, y: 74, r: 34, life: .3, t: 0 }); if (e.k === 'kait') { shake = 12; bits.push({ k: 'pusar', x, y, r: 50, life: .4, t: 0 }); burst(x, y, 16, ['#d9412c', '#fff6e0', '#ffc93c'], 260); }
    if (e.k === 'tusuk') { shake = Math.max(shake, 6); bits.push({ k: 'pusar', x, y: 12, r: 58, life: .35, t: 0 }); for (let i = 0; i < 5; i++) bits.push({ k: 'asap', x: x - s.p[e.w].dir * i * 10, y: 6, vx: -s.p[e.w].dir * (60 + i * 40), vy: 22, r: 11, life: .5, t: 0 }); }
    if (e.k === 'kena' && e.nm === JAGOAN.PAM[2].nama) { const d = s.p[1 - e.w].dir; shake = 13; burst(x, y, 20, ['#9be0ff', '#fff', '#5cc8ff'], 360); for (const [g, n, w, t] of [[0, 330, 15, 0], [-.62, 210, 9, -.07], [.55, 210, 9, -.12], [-1.2, 170, 7, -.17]]) bits.push({ k: 'tebas', x: x + d * 20, y, g: g * d, n, w, life: .34, t }); }
    if (e.k === 'seruduk' || e.k === 'terbang' || e.k === 'tukik') { shake = Math.max(shake, 5); bits.push({ k: 'pusar', x, y: e.k === 'tukik' ? y : 12, r: 52, life: .4, t: 0 }); if (e.k !== 'tukik') for (let i = -2; i < 3; i++) bits.push({ k: 'asap', x: x + i * 9, y: 6, vx: i * 50, vy: 24, r: 10, life: .5, t: 0 }); }
    if (e.k === 'pusing') burst(x, y, 14, ['#ffc93c', '#fff'], 200); if (e.k === 'oleng') burst(x, y, 24, ['#8fd14a', '#b56be0', '#ffe45c'], 240); if (e.k === 'pedas') burst(x, y, 24, ['#d9301f', '#ff5b3e', '#ffc93c'], 240);
    if (e.k === 'lepas') { bits.push({ k: 'tameng', x, y, r: 36, life: .3, t: 0 }, { k: 'teks', x, y: 150, text: 'Lepas!', life: 1, t: 0 }); burst(x, y, 10, ['#8fe3ec', '#fff'], 160); }
    const say = (text, color) => { bits = bits.filter(b => b.k !== 'teks'); bits.push({ k: 'teks', x: s.p[e.w].x / 100, y: 150, text, life: 1, t: 0 }); if (color) burst(s.p[e.w].x / 100, 80, 12, color, 150); };
    if (e.k === 'kue') say(e.nm); if (e.k === 'klakson') for (const r of [30, 48, 66]) bits.push({ k: 'tameng', x: x + s.p[e.w].dir * 40, y: 62, r, life: .35, t: 0 });
    if (e.k === 'pas') { burst(x, 70, 9, ['#fff', '#ffe38a', '#ff8fb8'], 170); bits.push({ k: 'pusar', x, y: 60, r: 40, life: .3, t: 0 }); }
    if (e.k === 'tangkis') { bits.push({ k: 'tameng', x, y, r: 44, life: .35, t: 0 }); say('Ditangkis!', ['#8fe3ec', '#fff']); shake = 5; }
    if (e.k === 'borgol') { say('Borgol ×' + (e.n + 1), ['#fff', '#b9c4cc']); shake = 4; }
    if (e.k === 'minum') say('Segar!', ['#7be0b4', '#ffe38a']); if (e.k === 'habis') say('Botolnya kosong'); if (e.k === 'tumpah') burst(x, 6, 12, ['#e0a83a', '#ffe38a'], 120);
    if (e.k === 'pamungkas') { burst(x || s.p[e.w].x / 100, 70, 26, ['#ffc93c', '#ff7a59', '#fff'], 260); shake = 7; }
    if (e.k === 'tabrak') { bits.push({ k: 'bintang', x, y, r: 30, life: .25, t: 0 }); burst(x, y, 16, ['#ffc93c', '#8fe3ec', '#fff'], 200); }
    if (e.k === 'pamungkas') flash = .43;
    if (e.k === 'ko') { shake = 14; bits.push({ k: 'putih', life: .25, t: 0 }); }
  }
  // Dipanggil tiap permainan maju selangkah. was = posisi sebelum langkah itu, seen0 = yang tadi benar-benar ditampilkan (online).
  // Lompatan posisi, misalnya karena koreksi online atau tarikan bantingan, digeser halus.
  const snap = s => s.p.map(({ x, y, t, st, dir, g }) => ({ x, y, t, st, dir, g }));
  function tick(was, s, shown = was) {
    was.forEach((o, i) => {
      const p = s.p[i], far = Math.abs(p.x - o.x) > 1500 || Math.abs(p.y - o.y) > 2600;
      if (s.phase === 'siap') { if (far) { o.x = p.x; o.y = p.y; } return; }
      off[i].x += shown[i].x - o.x; off[i].y += shown[i].y - o.y;
      if (far) { off[i].x += o.x - p.x; off[i].y += o.y - p.y; o.x = p.x; o.y = p.y; }
    });
    return was;
  }
  function draw(cv, s, sec, dt, tag, old, al = 1) {
    const c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const back = Math.pow(1e-7, dt), V = s.p.map((p, i) => {
      const o = old && old[i], q = { ...p }; off[i].x *= back; off[i].y *= back;
      if (o) { q.x = lerp(o.x, p.x, al); q.y = lerp(o.y, p.y, al); if (o.st === p.st && o.t <= p.t) { q.t = lerp(o.t, p.t, al); q.g = lerp(o.g, p.g, al); } else q.t = Math.max(0, p.t - 1 + al); }
      q.x += off[i].x; q.y = Math.max(0, q.y + off[i].y); q.t = show(i, p, q.t, dt * 60); return q;
    });
    const [a, b] = V, xa = a.x / 100, xb = b.x / 100, ratio = w / h;
    const need = clamp(Math.abs(xa - xb) + 150, 330, 550), wide = Math.max(shift ? need * 1.7 : need, (low ? 370 : 290) * ratio), top = Math.max(a.y, b.y) / 100; // jangan terlalu dekat di layar lebar
    cam.w = lerp(cam.w, wide, 1 - Math.pow(.02, dt)); cam.x = lerp(cam.x, (xa + xb) / 2, 1 - Math.pow([a, b].some(p => p.st === 'pamungkas' && p.ch === 2) ? 1e-9 : .0005, dt)); // tusukan Pak Ded sangat cepat, kamera ikut cepat cam.y = lerp(cam.y, Math.max(0, top - 55) * .6, 1 - Math.pow(.001, dt));
    const k = w / cam.w, lim = Math.max(0, 500 - cam.w / 2), cx = clamp(cam.x, -lim, lim) + shift * cam.w, ground = h * (low ? .66 : ratio > 1.2 ? .8 : .84) + cam.y * k;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (still.matches) shake = 0;
    if (shake > .3) { c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= Math.pow(.004, dt); }
    arena(c, cx, w, h, ground, k);
    flash = Math.max(0, flash - dt); if (flash) { c.fillStyle = `rgba(16,8,28,${Math.min(.72, flash * 4)})`; c.fillRect(-20, -20, w + 40, h + 40); }
    const at = (x, y, fn) => { c.save(); c.translate(w / 2 + (x - cx) * k, ground - y * k); c.scale(k, k); fn(); c.restore(); };
    for (const p of V) at(p.x / 100, 0, () => { c.globalAlpha = .35; blob(c, 0, 2, Math.max(16, 30 - p.y / 900), 6, '#150a16', 0); c.globalAlpha = 1; });
    const order = JAGOAN.MOVE[a.st] || a.st === 'banting' || a.st === 'gulat' || a.st === 'macan' || (a.st === 'pamungkas' && a.ch === 0) ? [1, 0] : [0, 1];
    for (const i of order) {
      const p = V[i], hurt = p.st === 'kena' || p.st === 'nempel' || p.st === 'melayang' || p.st === 'jatuh' || p.st === 'dibanting';
      const m = JAGOAN.MOVE[p.st], want = pose(p, s, sec), foe = V[1 - i];
      if (m && foe.y > 1500 && p.y === 0 && ['melayang', 'nempel', 'jatuh'].includes(foe.st)) { // pukulan diarahkan ke lawan yang sedang di udara
        const u = GERAK.phase(m, p.t), w = smooth((u - .55) / .45) * (1 - smooth((u - 1.7) / .7)), up = Math.min(62, foe.y / 100 * .75) * w, n = want.h > .5 ? 'ty' : /K$/.test(p.st) ? 'ff' : 'hf';
        if (n === 'ty') { want.ty += up; want.hf = [want.hf[0], want.hf[1] + up * .3]; } else { want[n] = [want[n][0] - up * .12, Math.min(158, want[n][1] + up)]; want.lean -= up * .003; }
      }
      if (p.st === 'pecah' && foe.st === 'pamungkas' && foe.ch === 0) { const z = Math.sin(sec * 30) * 3; Object.assign(want, GERAK.P([44, 92 + z], [36, 78 - z], [26, 3], [4, 0], { hip: 41, lean: -.4, hx: 11, hd: -.2 })); } // terseret sarung, tumitnya menahan
      const pam = p.st === 'pamungkas' && JAGOAN.PAM[p.ch], putar = pam && pam.ulang && p.t > pam.s && p.t < pam.s + pam.a;
      const q = rigged(i, p, want, dt); q.kosong = !!pam && (p.ch === 9 && p.t < pam.s + pam.a + 12 || p.ch === 6 && p.t < pam.s + 10); q.ff[1] = Math.max(0, q.ff[1]); q.fb[1] = Math.max(0, q.fb[1]);
      face[i] += clamp(p.dir - face[i], -dt * 16, dt * 16); if (seen[i].fresh && (m || p.st === 'jatuh')) face[i] = p.dir;
      const turn = putar && !still.matches ? (z => Math.abs(z) < .2 ? .2 * (z < 0 ? -1 : 1) : z)(Math.cos((p.t - pam.s) * .7) * p.dir) : Math.abs(face[i]) < .25 ? .25 * (face[i] < 0 ? -1 : 1) : face[i], T = trail[i];
      for (const n of T) n.a += dt; while (T.length && T[0].a > .13) T.shift();
      if (T.length) at(0, 0, () => swoosh(c, T, p.ch === 4 && m && m.isi ? '#ffb84d' : '#fff6e0', (x, y) => [x, -y]));
      const mood = p.st === 'pecah' ? 'pusing' : hurt ? 'sakit' : p.st === 'menang' ? 'senang' : JAGOAN.MOVE[p.st] || ['jurus', 'pamungkas', 'banting', 'gulat', 'terjang', 'macan'].includes(p.st) ? 'marah' : 'biasa';
      const jit = s.stop && p.st === 'kena' && !still.matches ? Math.sin(sec * 90) * 2.5 : 0;
      at(p.x / 100 + jit, p.y / 100, () => {
        if (p.kuat && p.st !== 'macan') { // kekuatan pamungkas: nyala api di sekeliling badan
          const w = Math.min(1, p.kuat / 50); for (let n = 0; n < 16; n++) { const g = (sec * 1.5 + n * .37) % 1, z = Math.sin(n * 2.4 + sec * 3) * 34; c.globalAlpha = .75 * w * (1 - g); blob(c, z * (1 - g * .4), -14 - g * 140 - (p.st === 'gulat' ? q.up : 0), 19 * (1 - g * .6), 27 * (1 - g * .5), n % 2 ? '#ffc93c' : '#ff5b3e', 0); } c.globalAlpha = 1;
        }
        if (p.st === 'pamungkas' && p.t < 14 && !pam) { c.globalAlpha = .5; blob(c, 0, -62, 58 + Math.sin(sec * 30) * 6, 76, '#ffc93c', 0); c.globalAlpha = 1; }
        c.save(); if (p.inv && Math.floor(sec * 16) % 2) c.globalAlpha = .55; c.scale(turn, 1); const buas = p.st === 'macan' && p.t >= JAGOAN.JELMA.jadi && p.t < JAGOAN.JELMA.s + JAGOAN.JELMA.a + 8;
        if (buas) { const J = JAGOAN.JELMA, siap = smooth((p.t - J.isi) / 10), tembak = p.t >= J.s && p.t < J.s + J.a, z = tembak && !still.matches ? Math.sin(sec * 70) * 1.5 : 0; for (let n = 0; n < 12; n++) { const g = (sec * 1.3 + n * .31) % 1; c.globalAlpha = .4 * (1 - g); blob(c, Math.sin(n * 2.4) * 66, -10 - g * 120, 20 * (1 - g * .6), 26 * (1 - g * .5), n % 2 ? '#b56be0' : '#7b2fd0', 0); } c.globalAlpha = 1; c.save(); c.translate(z - (tembak ? 6 : 0), 0); macan(c, sec, siap * (tembak ? 1 : .7), siap * (tembak ? .4 : 1)); energi(c, p.t, sec); c.restore(); if (tembak) shake = Math.max(shake, 5); }
        if (pam && p.ch === 2 && p.t >= pam.s && p.t < pam.s + pam.a + 10) { const u = clamp((p.t - pam.s - pam.a) / 10, 0, 1); bayangan(c, q, mood, Math.min(p.t - pam.s + 1, 5) * 8 * (1 - u), 1 - u); for (const [y, n, t] of [[-118, 150, 3], [-96, 230, 5], [-70, 290, 7], [-44, 210, 4], [-20, 130, 3]]) { c.globalAlpha = .75 * (1 - u); path(c, `M-20 ${y - t / 2}L${-20 - n * (1 - u * .5)} ${y} -20 ${y + t / 2}Z`, y === -70 ? '#fff' : '#9be0ff', 0); } c.globalAlpha = 1; }
        if (pam && pam.v && p.ch !== 2 && p.t >= pam.s && p.t < pam.s + pam.a) for (let n = 0; n < 9; n++) { const g = (sec * 4 + n * .29) % 1, y = -20 - n * 13; c.globalAlpha = .7 * (1 - g); path(c, `M${(-24 - g * 50).toFixed(0)} ${y}h${-34 - n % 3 * 16}`, null, 3.5, n % 2 ? '#fff' : '#ffc93c'); } c.globalAlpha = 1;
        if (pam && p.ch === 3 && p.t > 40 && p.t < 57) for (let n = 0; n < 7; n++) { c.globalAlpha = .6; path(c, `M${-30 + n * 15} ${-120 - n % 3 * 14}v${-52 - n % 2 * 24}`, null, 4, n % 2 ? '#fff' : '#7be0b4'); } c.globalAlpha = 1;
        const hang = buas ? [0, 0] : body(c, p.ch, q, mood);
        RIDE.v = -turn * p.dir * p.x / 1300 + sec * 4; if ((p.ch === 6 || p.ch === 9) && q.h < .3) cloth[i] = null; else if (pam && p.ch === 0 && p.t >= pam.s - 2) cloth[i] = null; else if (KAIN[p.ch]) { const X = p.x / 100, Y = p.y / 100, tip = [X + turn * q.tx, Y + q.ty], C = sway(i, X + turn * hang[0], Y + hang[1], tip, q, p.dir, dt); sarung(c, C, q.w, (x, y) => [(x - X) / turn, Y - y], KAIN[p.ch]); }
        if (m && m.ulang && p.t > m.s && p.t < m.s + m.a) for (let n = 0; n < 7; n++) { const z = Math.floor(sec * 24) + n * 7, g = Math.sin(z * 12.9) * 43758.5, h = g - Math.floor(g), v = Math.sin(z * 7.3) * .5 + .5; c.globalAlpha = .28 + h * .4; c.save(); c.translate(38 + h * 48, -62 - v * 56 - (foe.y > 1500 ? Math.min(58, foe.y / 100 * .7) : 0)); alat(c, 8, q); c.restore(); } c.globalAlpha = 1;
        if (m && !m.anim.endsWith('U') && !still.matches) { const u = GERAK.phase(m, p.t); if (u > .6 && u < 1.8 && !s.stop && !m.diam && !m.ulang && q.h < .5 && !(p.ch === 9 && q.ex > .5)) { const e = /K$/.test(p.st) ? q.ff : p.ch === 2 || p.ch === 6 || p.ch === 7 || p.ch === 9 ? [q.hf[0] + Math.cos(q.al) * 40, q.hf[1] + Math.sin(q.al) * 40] : q.hf; T.push({ x: p.x / 100 + p.dir * e[0], y: p.y / 100 + e[1] + (e === q.ff ? 6 : 0) + q.up, a: 0 }); } }
        if (pam && p.ch === 2 && p.t < pam.s + pam.a + 14) { // kilau di gagang saat bersiap, lalu bilah cahaya saat menusuk
          c.save(); c.translate(q.hf[0], -q.hf[1]); c.rotate(-q.al); if (p.t >= pam.s) { const u = clamp((p.t - pam.s - pam.a - 4) / 10, 0, 1); bilah(c, 120 * Math.min(1, (p.t - pam.s + 1) / 4), 1 - u); }
          else if (p.t > 2) { const z = Math.sin((p.t - 2) / (pam.s - 2) * 3.14), R = 12 + z * 34; path(c, `M0-${R}L4-4 ${R} 0 4 4 0 ${R}-4 4-${R} 0-4-4Z`, '#d8f4ff', 0); blob(c, 0, 0, 6, 6, '#fff', 0); } c.restore();
        }
        if (pam && (pam.lempar || p.ch === 9) && p.t < (p.ch === 9 ? pam.s + pam.a + 12 : pam.s) && p.ch !== 5) { const bx = (q.hf[0] + q.hb[0]) / 2, by = (q.hf[1] + q.hb[1]) / 2; c.save(); if (p.ch === 9) { c.translate(q.hf[0] + 4, -q.hf[1]); c.rotate(p.t < pam.s ? -.5 : 1.45); saus(c); } else { c.translate(bx + 4, -by - (p.ch === 6 ? 16 : 2)); c.rotate(-q.lean * .5); (p.ch === 1 ? barbel : bakso)(c, sec); } c.restore(); }
        if (pam && p.ch === 0 && p.t >= pam.s && p.t < pam.s + pam.a + 14 ) { // sarung menjerat, lalu menarik
          const kena = p.hit === 1, balik = kena ? 1 : 1 - clamp((p.t - pam.s - pam.a) / 14, 0, 1), L = kena ? Math.abs(foe.x - p.x) / 100 - 2 : Math.max(q.hf[0] + 8, p.gx / 100 * balik); jerat(c, q.hf[0], -q.hf[1], L, kena ? -foe.y / 100 - 58 : -74, kena ? 1 : clamp(1.15 - L / 300, .1, .75), sec, kena);
        }
        if (pam && p.ch === 9 && p.t >= pam.s && p.t < pam.s + pam.a + 5) { const jauh = Math.min(165, 30 + (p.t - pam.s + 1) * 20), pudar = 1 - clamp((p.t - pam.s - pam.a) / 5, 0, 1); for (let n = 0; n < 34; n++) { const g = (sec * 3.2 + n * .0973) % 1, x = q.hf[0] + 24 + g * jauh, y = -q.hf[1] + Math.sin(n * 2.7) * (4 + g * 24) + g * g * 22; c.globalAlpha = pudar; blob(c, x, y, 5 + g * 7, 4 + g * 6, n % 4 ? '#d9301f' : '#ff7a2e', g < .8 && n % 3 === 0 ? 1.6 : 0); } c.globalAlpha = 1; }
        c.restore();
        if (putar) { const g = (p.t - pam.s) * .7; for (const [y, rx, a] of [[-84, 92, .9], [-52, 70, .45], [-18, 52, .35], [-116, 62, .4]]) { c.globalAlpha = a; for (const z of [0, 3.14]) { c.lineWidth = y === -84 ? 8 : 5; c.strokeStyle = y === -84 ? '#c98f4a' : '#fff6e0'; c.beginPath(); c.ellipse(0, y, rx, rx * .2, 0, g + z, g + z + 1.9); c.stroke(); } } c.globalAlpha = 1; }
        const kepala = p.st === 'jatuh' || p.st === 'melayang' || p.st === 'dibanting' ? 0 : 1;
        if (p.oleng && kepala) { const y = -158; for (let j = 0; j < 3; j++) { const g = sec * 4 + j * 2.1; c.save(); c.translate(Math.cos(g) * 30, y + Math.sin(g) * 7); c.rotate(sec * 6); path(c, 'M0 0a2 2 0 1 1-3 2 5 5 0 1 0 4-7', null, 5.5); path(c, 'M0 0a2 2 0 1 1-3 2 5 5 0 1 0 4-7', null, 2.8, j % 2 ? '#8fd14a' : '#d7a1ff'); c.restore(); } }
        if (p.pedas && kepala) { for (let n = 0; n < 8; n++) { const g = (sec * 2.2 + n * .125) % 1; c.globalAlpha = 1 - g; blob(c, turn * (20 + g * 34), -104 - g * 12 + Math.sin(n * 2 + sec * 9) * 5, 4 + g * 7, 4 + g * 6, n % 2 ? '#ff5b3e' : '#ffc93c', 0); } c.globalAlpha = 1; c.save(); c.translate(0, -158); path(c, 'M-10-4H10V11H-10Z', '#d9301f', 2.5); path(c, 'M-6-4V-9Q0-17 6-9V-4', null, 3); path(c, 'M0 1V6', null, 3, '#fff6e0'); c.restore(); }
        if (p.st === 'pecah') for (let j = 0; j < 3; j++) { const g = sec * 5 + j * 2.1; path(c, `M${Math.cos(g) * 24} ${-146 + Math.sin(g) * 6}l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z`, '#ffc93c', 1.5); }
        if (tag && tag[i]) { c.font = '800 13px "Nunito Sans",sans-serif'; c.textAlign = 'center'; const y = [-172, -178, -172, -196, -172, -170, -170, -150, -172, -172, -184, -176][p.ch], tw = c.measureText(tag[i]).width + 14; c.fillStyle = i ? '#d9412c' : '#17808c'; c.beginPath(); c.roundRect(-tw / 2, y - 13, tw, 19, 6); c.fill(); c.beginPath(); c.moveTo(-5, y + 5); c.lineTo(5, y + 5); c.lineTo(0, y + 12); c.fill(); c.fillStyle = '#fff'; c.fillText(tag[i], 0, y + 1); }
      });
    }
    for (const b of s.shots) at((b.x - (b.t ? b.vx * (1 - al) : 0)) / 100, b.y / 100, () => shot(c, b, sec));
    bits = bits.filter(b => (b.t += dt) < b.life);
    for (const b of bits) {
      const u = b.t / b.life; if (b.ikut !== undefined) { b.x = V[b.ikut].x / 100; b.y = V[b.ikut].y / 100 + 34; } if (u < 0) continue;
      if (b.k === 'putih') { c.fillStyle = `rgba(255,255,255,${.8 * (1 - u)})`; c.fillRect(-20, -20, w + 40, h + 40); continue; }
      if (b.k === 'titik') { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 420 * dt; }
      at(b.x, b.y, () => {
        c.globalAlpha = b.k === 'teks' ? Math.min(1, 3 - u * 3) : 1 - u;
        if (b.k === 'titik') blob(c, 0, 0, b.r * (1 - u * .6), b.r * (1 - u * .6), b.color, 0);
        else if (b.k === 'bintang') { c.beginPath(); for (let i = 0; i < 16; i++) { const r = b.r * (i % 2 ? .45 : 1) * (.6 + u * .6), g = i / 16 * 6.283 + b.r; c.lineTo(Math.cos(g) * r, Math.sin(g) * r); } c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffc93c'; c.stroke(); }
        else if (b.k === 'tebas') { const n = b.n / 2 * Math.min(1, .35 + u * 4), z = b.w * (1 - u); c.rotate(b.g); for (const [f, warna] of [[1.9, '#5cc8ff77'], [1, '#fff']]) path(c, `M${-n} 0L0 ${-z * f / 2} ${n} 0 0 ${z * f / 2}Z`, warna, 0); }
        else if (b.k === 'asap') { b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = .5 * (1 - u); blob(c, 0, 0, b.r * (1 + u), b.r * (1 + u), '#cfc6d6', 0); }
        else if (b.k === 'pusar') { c.lineWidth = 7 * (1 - u) + 1; c.strokeStyle = '#ffe38a'; for (const g of [0, 2.1, 4.2]) { c.beginPath(); c.ellipse(0, 0, b.r * (.7 + u * .5), b.r * .34, 0, g + u * 11, g + u * 11 + 1.4); c.stroke(); } }
        else if (b.k === 'tameng') { c.lineWidth = 6 * (1 - u) + 1; c.strokeStyle = '#8fe3ec'; c.beginPath(); c.arc(0, 0, b.r * (.6 + u * .7), 0, 7); c.stroke(); }
        else { c.translate(0, -u * 22); c.font = '400 19px "Bowlby One",sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(b.text, 0, 0); c.fillStyle = '#ffc93c'; c.fillText(b.text, 0, 0); }
      });
    }
  }
  // Satu pose tanpa permainan, untuk gambar pilihan karakter dan untuk memeriksa gerakan.
  function still1(c, ch, q, mood) { const hang = body(c, ch, q, mood); if (KAIN[ch] && (![6, 9].includes(ch) || q.h > .3)) { cloth[2] = null; let C; for (let n = 0; n < (q.g > .9 ? 1 : 40); n++) C = sway(2, hang[0], hang[1], [q.tx, q.ty], q, 1, 1 / 60); sarung(c, C, q.w, (x, y) => [x, -y], KAIN[ch]); } }
  function portrait(cv, ch) {
    const c = cv.getContext('2d'), n = cv.width; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, cv.height);
    c.translate(n * .46, cv.height * .97); const z = n / (ch === 10 ? 114 : 104); c.scale(z, z);
    still1(c, ch, ch in GERAK.GAYA ? { ...gaya(ch, 'diam')({ ch, x: 0, t: 0 }, .6), hip: 47 } : P([25, 83], [18, 76], [15, 0], [-15, 0], { hip: 47, lean: .04 }), 'marah');
  }
  function reset() { for (const i of [0, 1]) { seen[i] = {}; rig[i] = cloth[i] = null; trail[i] = []; off[i] = { x: 0, y: 0 }; } face[0] = 1; face[1] = -1; bits = []; shake = flash = 0; cam = { x: 0, w: 430, y: 0 }; }
  return { draw, event, jerat, barbel, jamu, bakso, saus, pisang, macan, energi, pose, show, tick, snap, still1, portrait, reset, set shift(v) { shift = v; }, set low(v) { low = v; } };
})();
