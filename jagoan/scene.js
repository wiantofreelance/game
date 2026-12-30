/* Menggambar arena, jagoan, jurus, dan efek. Hanya membaca keadaan permainan, tidak pernah mengubahnya. */
const SCENE = (() => {
  const INK = '#24131f', still = matchMedia('(prefers-reduced-motion: reduce)');
  const LOOK = [
    { skin: '#b97445', dark: '#8f5530', top: '#fff6e0', trim: '#d9412c', pants: '#2f4a86', shoe: '#d9412c' },
    { skin: '#d99a6c', dark: '#a9683f', top: '#e0457b', trim: '#ffc93c', pants: '#7b2a62', shoe: '#fff6e0' },
    { skin: '#c4855a', dark: '#8f5a37', top: '#4d7a3a', trim: '#ffc93c', pants: '#35552a', shoe: '#24131f' },
    { skin: '#8f5530', dark: '#6b3c20', top: '#f08a24', trim: '#2fb7c4', pants: '#fff1c9', shoe: '#7b3fa0' },
    { skin: '#c98a5b', dark: '#9a6038', top: '#17808c', trim: '#ffe14d', pants: '#3b3f52', shoe: '#e9e2d2' },
    { skin: '#e0a878', dark: '#b27848', top: '#2f9e6b', trim: '#ffc93c', pants: '#7a4326', shoe: '#d9412c' },
    { skin: '#a9683f', dark: '#7d4828', top: '#f4efe2', trim: '#c8321f', pants: '#5a4a7a', shoe: '#2fb7c4' },
    { skin: '#bd8157', dark: '#8f5a37', top: '#2b2438', trim: '#d9412c', pants: '#2b2438', shoe: '#c98f4a' }
  ];
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Pose: posisi tangan (hf, hb) dan kaki (ff, fb), pinggul naik turun, badan condong, putaran seluruh badan.
  const P = (hf, hb, ff, fb, o) => ({ hf, hb, ff, fb, hip: 50, lean: 0, rot: 0, up: 0, ...o });
  // Tiap gerakan: ancang-ancang, saat kena, lalu kembali.
  const ANIM = {
    tinju: [P([-12, 88], [18, 84], [18, 0], [-18, 0], { hip: 46, lean: -.06 }), P([66, 94], [-10, 78], [26, 0], [-22, 0], { hip: 45, lean: .26 }), P([28, 88], [6, 80], [20, 0], [-18, 0], { hip: 47, lean: .1 })],
    tinju2: [P([30, 86], [-16, 84], [20, 0], [-18, 0], { hip: 46, lean: .1 }), P([8, 80], [70, 92], [24, 0], [-26, 0], { hip: 44, lean: .36 }), P([18, 86], [24, 82], [20, 0], [-18, 0], { hip: 47, lean: .12 })],
    tendang: [P([22, 96], [10, 90], [20, 44], [-14, 0], { hip: 51, lean: -.08 }), P([-8, 82], [-26, 88], [82, 76], [-8, 0], { hip: 54, lean: -.42 }), P([16, 90], [-8, 84], [40, 36], [-12, 0], { hip: 50, lean: -.12 })],
    samping: [P([20, 92], [14, 88], [12, 54], [-10, 0], { hip: 48, lean: -.2 }), P([-14, 66], [-36, 84], [90, 60], [-12, 0], { hip: 50, lean: -.75 }), P([14, 86], [-10, 82], [42, 28], [-12, 0], { hip: 48, lean: -.15 })],
    kapak: [P([-8, 84], [-24, 88], [40, 130], [-8, 0], { hip: 57, lean: -.4 }), P([4, 78], [-22, 86], [76, 44], [-14, 0], { hip: 50, lean: -.05 }), P([20, 84], [-2, 78], [36, 6], [-14, 0], { hip: 47, lean: .12 })],
    sikut: [P([-20, 96], [14, 80], [16, 0], [-18, 0], { hip: 47, lean: -.14 }), P([40, 72], [-14, 82], [32, 0], [-24, 0], { hip: 41, lean: .5 }), P([26, 84], [4, 80], [22, 0], [-18, 0], { hip: 46, lean: .15 })],
    dorong: [P([4, 78], [-2, 72], [16, 0], [-20, 0], { hip: 42, lean: -.2 }), P([58, 84], [54, 70], [32, 0], [-26, 0], { hip: 41, lean: .38 }), P([30, 82], [24, 76], [22, 0], [-20, 0], { hip: 45, lean: .12 })],
    uppercut: [P([14, 28], [16, 80], [20, 0], [-18, 0], { hip: 30, lean: .4 }), P([34, 146], [-8, 74], [20, 0], [-14, 10], { hip: 56, lean: -.12, up: 5 }), P([26, 108], [2, 80], [18, 0], [-16, 0], { hip: 50, lean: -.06 })],
    putar: [P([-22, 84], [18, 92], [12, 0], [-16, 8], { hip: 46, lean: -.3 }), P([-20, 78], [-34, 92], [74, 100], [-6, 0], { hip: 55, lean: -.62 }), P([10, 92], [-20, 84], [34, 30], [-12, 0], { hip: 49, lean: -.12 })],
    sapu: [P([16, 62], [-10, 54], [8, 6], [-16, 0], { hip: 27, lean: .1 }), P([-4, 58], [-34, 14], [80, 5], [-10, 0], { hip: 24, lean: -.42 }), P([14, 62], [-14, 40], [34, 2], [-14, 0], { hip: 28, lean: 0 })],
    cocol: [P([0, 56], [14, 58], [16, 0], [-18, 0], { hip: 28, lean: .2 }), P([62, 34], [4, 56], [24, 0], [-20, 0], { hip: 26, lean: .5 }), P([26, 50], [8, 54], [18, 0], [-18, 0], { hip: 28, lean: .3 })],
    dengkul: [P([26, 96], [18, 92], [6, 16], [-14, 0], { hip: 48, lean: .1 }), P([8, 84], [-6, 80], [62, 58], [-12, 0], { hip: 54, lean: -.18 }), P([20, 88], [4, 82], [24, 12], [-14, 0], { hip: 48, lean: 0 })],
    pinggul: [P([10, 98], [-14, 98], [10, 0], [-16, 0], { hip: 44, lean: .3 }), P([-6, 116], [-30, 112], [36, 0], [-4, 0], { hip: 46, lean: -.6 }), P([14, 92], [-10, 90], [20, 0], [-14, 0], { hip: 46, lean: -.1 })],
    palu: [P([-4, 146], [-16, 142], [16, 0], [-18, 0], { hip: 51, lean: -.22 }), P([54, 58], [48, 66], [28, 0], [-24, 0], { hip: 38, lean: .55 }), P([34, 60], [26, 64], [22, 0], [-20, 0], { hip: 42, lean: .3 })],
    sundul: [P([-16, 70], [-24, 74], [16, 0], [-20, 0], { hip: 46, lean: -.36 }), P([-20, 60], [-32, 66], [34, 0], [-28, 0], { hip: 42, lean: 1.02 }), P([4, 74], [-10, 74], [22, 0], [-18, 0], { hip: 45, lean: .3 })],
    tampar: [P([-34, 104], [16, 84], [16, 0], [-18, 0], { hip: 47, lean: -.24 }), P([62, 106], [-18, 76], [26, 0], [-24, 0], { hip: 45, lean: .32 }), P([22, 80], [2, 80], [20, 0], [-18, 0], { hip: 47, lean: .2 })],
    lambung: [P([12, 60], [-14, 62], [6, 4], [-18, 0], { hip: 32, lean: .2 }), P([-24, 66], [-38, 78], [52, 128], [-6, 14], { hip: 62, lean: -.85, up: 8 }), P([4, 84], [-20, 80], [26, 26], [-12, 0], { hip: 48, lean: -.2 })],
    injak: [P([14, 96], [-16, 94], [26, 54], [-12, 0], { hip: 52, lean: -.16 }), P([-4, 72], [-22, 80], [52, 0], [-16, 0], { hip: 40, lean: .3 }), P([14, 82], [-8, 80], [32, 0], [-16, 0], { hip: 45, lean: .1 })]
  };
  /* Saat online, tombol lawan bisa datang terlambat sehingga gerakannya baru terlihat di tengah jalan.
     Pukulan atau tendangan yang terjulur tetap ditampilkan minimal beberapa gambar, supaya kakinya tidak hilang. */
  const REACH = 6, seen = [{}, {}];
  function hold(i, p) {
    const m = JAGOAN.MOVE[p.st], h = seen[i];
    if (!m) { h.st = ''; return p; }
    if (h.st !== p.st || p.t < h.t - 12) { h.st = p.st; h.n = 0; }
    h.t = p.t; if (p.t < m.s) return p;
    return ++h.n <= REACH && p.t >= m.s + m.a + 3 ? { ...p, t: m.s } : p;
  }
  function pose(p, s, sec) {
    const t = p.t, m = JAGOAN.MOVE[p.st], bob = Math.sin(sec * 6 + p.x) * 1.6;
    if (m && ANIM[m.anim]) { const n = t < m.s ? 0 : t < m.s + m.a + 3 ? 1 : 2, q = ANIM[m.anim][n]; return n === 1 ? { ...q, snap: 1 } : q; }
    switch (p.st) {
      case 'jongkok': return P([24, 60 + bob * .5], [16, 54], [18, 0], [-18, 0], { hip: 25, lean: .16 });
      case 'melayang': return P([26, 96], [-26, 104], [26, 26], [6, 14], { hip: 50, lean: -.3, rot: -Math.min(1.25, .5 + t * .03), up: 4 });
      case 'diam': return P([25, 83 + bob], [18, 76 + bob], [15, 0], [-15, 0], { hip: 47 + bob, lean: .04 });
      case 'tahan': return p.low ? P([25, 62], [20, 48], [18, 0], [-20, 0], { hip: 24, lean: -.02 }) : P([23, 97], [20, 84], [16, 0], [-19, 0], { hip: 44, lean: -.14 });
      case 'jalan': { const a = p.x / 850 * p.dir; return P([18 - Math.sin(a) * 9, 76], [2 + Math.sin(a) * 9, 72], [Math.sin(a) * 20, Math.max(0, Math.cos(a)) * 9], [-Math.sin(a) * 20, Math.max(0, -Math.cos(a)) * 9], { hip: 50, lean: .07 }); }
      case 'lari': return P([-14, 66], [-24, 70], [26, 4], [-28, 12], { hip: 44, lean: p.g === p.dir ? .4 : -.3 });
      case 'lompat': return P([22, 88], [-18, 96], [12, 20], [-10, 9], { hip: 52, lean: .1 });
      case 'tinjuU': return P(t < m.s ? [-6, 100] : [52, 48], [-16, 90], [4, 24], [-14, 12], { hip: 54, lean: .4, snap: t >= m.s });
      case 'tendangU': return P([-6, 96], [-24, 88], t < m.s ? [12, 30] : [64, 20], [-10, 32], { hip: 54, lean: -.18, snap: t >= m.s });
      case 'banting': return !p.hit ? P([44, 88], [40, 76], [24, 0], [-18, 0], { hip: 45, lean: .2 }) : t < 20 ? P([20, 142], [2, 144], [18, 0], [-18, 0], { hip: 47 }) : P([56, 60], [48, 52], [26, 0], [-20, 0], { hip: 42, lean: .5, snap: 1 });
      case 'jurus': case 'pamungkas': return t < 12 ? P([-20, 66], [-28, 58], [22, 0], [-22, 0], { hip: 40, lean: -.12 }) : P([56, 88], [50, 78], [28, 0], [-24, 0], { hip: 43, lean: .22, snap: 1 });
      case 'kena': return P([-6, 74], [-26, 84], [18, 0], [-14, 0], { hip: 46, lean: -.42 });
      case 'pecah': return P([12 + Math.sin(sec * 7) * 6, 44], [-14 + Math.sin(sec * 7) * 6, 44], [13, 0], [-13, 0], { hip: 46, lean: Math.sin(sec * 5) * .2 });
      case 'dibanting': return P([16, 60], [-16, 110], [14, 6], [-10, 0], { hip: 50, rot: -Math.min(1, t / 9) * 1.5, up: Math.min(1, t / 9) * 92 });
      case 'jatuh': return P([24, 96], [-22, 100], p.y > 0 ? [18, 14] : [12, 2], [-6, 0], { hip: 50, rot: -Math.min(1.5, .3 + t * .09), up: p.y > 0 ? -14 : -34 });
      case 'bangun': return P([20, 40], [-10, 34], [18, 0], [-14, 0], { hip: 28, lean: .4 });
      case 'menang': { const j = Math.abs(Math.sin(sec * 7)); return P([26, 138 + j * 6], [-24, 138 + j * 6], [14, 0], [-14, 0], { hip: 48 + j * 4, up: j * 7 }); }
    }
    return P([19, 90], [15, 82], [15, 0], [-15, 0], {});
  }
  const rig = [null, null];
  function ease(cur, q, k) {
    if (!cur) return JSON.parse(JSON.stringify(q));
    for (const n of ['hf', 'hb', 'ff', 'fb']) for (const i of [0, 1]) cur[n][i] = lerp(cur[n][i], q[n][i], k);
    for (const n of ['hip', 'lean', 'rot', 'up']) cur[n] = lerp(cur[n], q[n], k);
    return cur;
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
  const path = (c, d, fill, line = 0, stroke = INK) => { const q = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(q); } if (line) { c.lineWidth = line; c.strokeStyle = stroke; c.lineCap = c.lineJoin = 'round'; c.stroke(q); } };

  // Kepala menghadap kanan, pusatnya di (0,0). mood: biasa | sakit | marah | senang | pusing
  function head(c, ch, L, mood) {
    if (ch === 3) for (const [x, y, r] of [[-6, -12, 27], [-24, -4, 14], [-22, -24, 15], [-2, -34, 16], [17, -27, 14], [21, -11, 9]]) blob(c, x, y, r, r, '#34201c');
    if (ch === 3) for (const [x, y, r] of [[-6, -14, 26], [-23, -4, 12], [-21, -24, 13], [-2, -33, 14], [16, -26, 12]]) blob(c, x, y, r, r, '#34201c', 0);
    if (ch === 1) blob(c, -13, -27, 11, 11, '#3a2430');
    blob(c, 0, 0, 20, 22, L.skin); blob(c, -13, 3, 5, 6, L.dark, 2);
    if (ch === 0) { path(c, 'M-20-4Q-20-14-14-18H16Q19-12 19-8Q0-14-20-4Z', '#24131f'); path(c, 'M-17-13-14-31Q2-36 16-29L18-12Q0-19-17-13Z', '#24131f', 2); path(c, 'M-15-18Q2-24 17-17', null, 2.5, L.trim); }
    if (ch === 1) { path(c, 'M-20 2Q-24-24 0-24 18-24 19-9 6-17-6-14-14-10-20 2Z', '#3a2430', 2); path(c, 'M-20-9Q0-18 19-10', null, 5, L.trim); }
    if (ch === 2) { path(c, 'M-21-6Q-21-29 1-29 21-29 21-8Q0-15-21-6Z', '#35552a', 2.5); path(c, 'M18-9 29-6', null, 5); path(c, 'M3-24 5-19 10-19 6-16 8-11 3-14-2-11 0-16-4-19 1-19Z', L.trim); }
    if (ch === 3) path(c, 'M-19-5Q-10-17 18-13 8-24-6-22-18-18-19-5Z', '#34201c');
    if (ch === 4) { path(c, 'M-23 8Q-28-31 0-32 25-31 23-9L18-11Q2-16-9-9L-11 11Z', L.top, 2.5); path(c, 'M-22-13Q0-27 22-15', null, 4, L.trim); path(c, 'M3-24Q24-27 29-13L20-11Q14-17 2-16Z', '#bfe9ee', 2); path(c, 'M-10 9Q-4 20 5 21', null, 3); }
    if (ch === 5) { path(c, 'M-20 3Q-25-24 0-24 19-24 19-8 8-18-3-18-14-12-20 3Z', '#24131f', 2); blob(c, -19, -13, 9, 11, '#24131f', 2); for (const [x, y] of [[-19, -25], [-25, -20], [-14, -20]]) blob(c, x, y, 4, 4, '#fff6e0', 1.2); blob(c, -19, -21, 2.6, 2.6, L.trim, 0); }
    if (ch === 6) { path(c, 'M-19-9Q-17-30 1-30 17-30 19-10Z', '#c9b27a', 2.5); path(c, 'M-26-6Q0-17 28-8L25-3Q0-12-24 0Z', '#c9b27a', 2.5); path(c, 'M-18-12Q0-20 19-13', null, 4, L.trim); }
    if (ch === 7) { path(c, 'M-20 4Q-25-12-16-16L-10-8Q-14-2-13 6Z', '#efe9dc', 2); path(c, 'M-20-8Q-20-26 0-27 19-26 20-10 0-18-20-8Z', '#2b2438', 2.5); path(c, 'M-19-9Q0-19 20-11', null, 4, L.trim); path(c, 'M-20-9-31-3M-20-9-29 5', null, 4, L.trim); }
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
    if (ch === 1) { blob(c, -2, 9, 4, 3, '#e58a72', 0); path(c, 'M-13 10V16', null, 3, L.trim); }
  }
  function torso(c, ch, L) {
    const w = ch === 2 ? 1.3 : ch === 6 ? 1.25 : 1;
    path(c, `M${-14 * w} 38Q${-17 * w} 8-9 2H11Q${19 * w} 12 ${15 * w} 40Q0 46 ${-14 * w} 38Z`, L.top, 2.5);
    if (ch === 0) { path(c, 'M-4 2Q2 12 8 2Z', L.skin, 2); path(c, 'M-12 6Q8 18 15 34L8 40Q-2 20-14 15Z', L.trim, 2); path(c, 'M-4 13-8 19M6 23 1 28', null, 2.2, '#fff6e0'); }
    if (ch === 1) { path(c, 'M-10 8-11 38M12 10 13 38', null, 4, '#fff6e0'); path(c, 'M-5 3 4 20 10 3', null, 2.2); blob(c, 5, 21, 4.5, 4, L.trim, 2); }
    if (ch === 2) { path(c, 'M2 4 3 40', null, 2); path(c, 'M7 12H15V20H7Z', '#5f9148', 1.8); path(c, 'M-17 33Q0 40 19 33', null, 6, INK); path(c, 'M2 32H9V38H2Z', L.trim); path(c, 'M-10 4Q4 16 18 28', null, 3, '#e9e2d2'); }
    if (ch === 4) { path(c, 'M3 3 4 40', null, 2); path(c, 'M-15 24Q0 30 16 25', null, 5, L.trim); path(c, 'M-12 6-6 22M13 6 12 22', null, 3.5, L.trim); blob(c, 10, 14, 3.5, 3.5, '#fff', 1.5); }
    if (ch === 5) { path(c, 'M-5 2Q3 14 10 2Z', L.skin, 2); path(c, 'M-11 5Q4 18 15 36L9 41Q-3 22-14 14Z', '#c8743a', 2); path(c, 'M-6 13-2 17M2 20 6 25', null, 2, L.trim); path(c, 'M-14 36Q0 43 15 37', null, 5, L.trim); }
    if (ch === 6) { path(c, 'M-8 2Q3 18 13 2Z', L.skin, 2); path(c, 'M-15 22Q3 28 18 22L17 41Q0 46-17 40Z', L.trim, 2); path(c, 'M-16 2-6 1-7 24-15 22Z', '#8fd0e8', 2); path(c, 'M-14 8H-8M-14 14H-8', null, 1.6, '#fff'); }
    if (ch === 7) { path(c, 'M-3 2 3 16 10 2Z', L.skin, 2); path(c, 'M3 16 4 34', null, 2, '#d8b45a'); path(c, 'M-15 33Q0 40 16 34', null, 7, L.trim); path(c, 'M-8 36-12 48M-6 37-4 48', null, 4, L.trim); for (const y of [20, 27]) blob(c, 7, y, 1.8, 1.8, '#d8b45a', 0); }
    if (ch === 3) { path(c, 'M-3 2 4 24 10 2Z', L.skin, 2); path(c, 'M2 8Q5 14 8 8', null, 1.8, L.trim); for (const [x, y] of [[-8, 14], [-6, 30], [10, 30], [12, 16], [2, 34]]) { blob(c, x, y, 3.4, 3.4, '#fff1c9', 0); blob(c, x, y, 1.3, 1.3, L.trim, 0); } }
  }
  function body(c, ch, q, mood) {
    const L = LOOK[ch], flare = ch === 3 ? 13 : ch === 2 ? 12 : 10;
    c.save(); c.translate(0, -q.up - 50); c.rotate(q.rot); c.translate(0, 50);
    const hip = -q.hip, sx = Math.sin(q.lean), sy = Math.cos(q.lean), nx = sx * 40, ny = hip - sy * 40;
    const foot = ([x, y], kick) => { c.save(); c.translate(x, -y); if (kick) c.rotate(-.9); path(c, 'M-7-5Q-7-10 0-10L12-6Q17-4 16 0H-7Z', L.shoe, 2.5); if (ch === 0) path(c, 'M-2-10 4-3 9-7', null, 2, '#fff6e0'); c.restore(); };
    limb(c, nx - sx * 6 + 1, ny + 8, q.hb[0], -q.hb[1], 21, 1, 10, L.dark); blob(c, q.hb[0], -q.hb[1], 7.5, 7.5, L.dark);
    limb(c, -5, hip, q.fb[0], -q.fb[1] - 6, 28, -1, flare, L.pants); foot(q.fb);
    limb(c, 5, hip, q.ff[0], -q.ff[1] - 6, Math.max(28, Math.hypot(q.ff[0] - 5, q.ff[1] - q.hip) / 2), -1, flare + 1, L.pants); foot(q.ff, q.ff[1] > 50);
    c.save(); c.translate(nx, ny); c.rotate(q.lean); torso(c, ch, L); c.restore();
    c.save(); c.translate(nx + sx * 20 + 3, ny - sy * 17); c.rotate(q.lean * .6); head(c, ch, L, mood); c.restore();
    const len = Math.max(21, Math.hypot(q.hf[0] - nx, q.hf[1] + ny) / 2);
    const [ex, ey] = limb(c, nx + 2, ny + 9, q.hf[0], -q.hf[1], len, 1, 11, L.skin);
    if (ch !== 0) limb(c, nx + 2, ny + 9, (ex + nx) / 2, (ey + ny + 9) / 2, 6, 1, 12, L.top); // lengan baju
    blob(c, q.hf[0], -q.hf[1], 9, 9, L.skin); path(c, `M${q.hf[0] + 2} ${-q.hf[1] - 4}h5M${q.hf[0] + 3} ${-q.hf[1]}h5M${q.hf[0] + 2} ${-q.hf[1] + 4}h5`, null, 1.6);
    c.restore();
  }
  function shot(c, b, sec) {
    const r = b.r / 100;
    if (b.big) { for (let i = 3; i > 0; i--) { c.globalAlpha = .22; blob(c, -Math.sign(b.vx) * i * 16, 0, r * (1.15 - i * .14), r * (1.15 - i * .14), i % 2 ? '#ffc93c' : '#ff7a59', 0); } c.globalAlpha = .55; blob(c, 0, 0, r + Math.sin(sec * 30) * 4, r + Math.sin(sec * 30) * 4, '#ffe38a', 0); c.globalAlpha = 1; }
    c.scale(r / 16, r / 16);
    if (b.ch === 1) for (let i = 1; i < 4; i++) { c.globalAlpha = .7 - i * .17; path(c, `M${-Math.sign(b.vx) * i * 12}-${8 + i * 4}q${Math.sign(b.vx) * 9} ${8 + i * 4} 0 ${16 + i * 8}`, null, 3.5, '#fff1c9'); } c.globalAlpha = 1;
    if (b.ch === 1) { c.scale(Math.sign(b.vx), 1); path(c, 'M0-11H18V-2H10A11 11 0 1 1 0-11Z', '#ffc93c', 2.5); blob(c, 0, 1, 4, 4, INK, 0); return; }
    c.rotate(b.t * .32 * Math.sign(b.vx));
    if (b.ch === 0) { path(c, 'M-15-6Q-6-10 4-8 16-9 16 0T4 8Q-6 10-15 6-18 0-15-6Z', '#d9412c', 2.5); path(c, 'M9 0-2-7M9 0-2 7', null, 3.5, '#fff6e0'); }
    else if (b.ch === 2) { blob(c, 0, 0, 16, 16, '#b0713a', 3); blob(c, 0, 0, 10, 10, '#e2ab6b', 2); path(c, 'M-7 0H7', null, 4.5); }
    else if (b.ch === 4) { path(c, 'M-15 9Q-19-15 1-16 18-15 15 3L4 0Q-4 0-5 10Z', '#17808c', 3); path(c, 'M-14-5Q0-15 14-6', null, 3.5, '#ffe14d'); path(c, 'M3-9Q17-9 17 2L5-1Z', '#bfe9ee', 2); }
    else if (b.ch === 5) { path(c, 'M-4-17H4V-8Q9-5 9 1V16H-9V1Q-9-5-4-8Z', '#d99a2b', 2.5); path(c, 'M-7 3H7V11H-7Z', '#fff6e0', 1.5); path(c, 'M-4-17H4V-13H-4Z', '#2f9e6b', 2); }
    else if (b.ch === 6) { blob(c, 0, 0, 15, 15, '#a58068', 3); blob(c, -5, -5, 4, 3, '#cdb09a', 0); for (const [x, y] of [[5, 3], [-4, 6], [4, -7], [-9, 1]]) blob(c, x, y, 1.6, 1.6, '#7d5a45', 0); }
    else if (b.ch === 7) { path(c, 'M-17 0H15M15 0Q21-1 20-8 16-13 11-9', null, 9); path(c, 'M-17 0H15M15 0Q21-1 20-8 16-13 11-9', null, 4.5, '#c98f4a'); }
    else { for (let i = 0; i < 7; i++) blob(c, Math.cos(i * .9) * 10, Math.sin(i * .9) * 10, 7, 7, '#34201c', 2); blob(c, 0, 0, 12, 12, '#34201c', 0); path(c, 'M-6-3q4-5 8 0M-2 6q4-5 8 0', null, 2.2, '#8a5b48'); }
  }

  /* ---------- Arena: gang kampung waktu malam ---------- */
  function arena(c, cx, W, H, ground, k) {
    const sky = c.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, '#221640'); sky.addColorStop(.6, '#7b2f5e'); sky.addColorStop(1, '#e8703a');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const layer = (f, fn) => { c.save(); c.translate(W / 2, ground); c.scale(k, k); c.translate(-cx * f, 0); fn(); c.restore(); };
    layer(.12, () => { blob(c, 95, -265, 30, 30, '#ffe9b0', 0); blob(c, 86, -271, 5, 5, '#f2cf86', 0); blob(c, 103, -257, 7, 7, '#f2cf86', 0); });
    layer(.35, () => {
      c.fillStyle = '#4a2350'; for (let i = -7; i < 8; i++) { const h = 110 + (i * 37 & 31); c.fillRect(i * 92, -h, 80, h); c.beginPath(); c.moveTo(i * 92 - 8, -h); c.lineTo(i * 92 + 40, -h - 34); c.lineTo(i * 92 + 88, -h); c.fill(); }
      c.fillStyle = '#ffb84d'; for (let i = -7; i < 8; i++) if (i % 3) c.fillRect(i * 92 + 24, -88, 14, 17);
    });
    layer(.8, () => {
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
    layer(.9, () => {
      path(c, 'M-560-180Q-300-120-20-196T560-176', null, 2, '#24131f');
      for (let i = 0; i < 17; i++) { const x = -520 + i * 65, y = x < -20 ? -180 + 34 * Math.sin((x + 560) / 540 * Math.PI) - 8 : -190 + 14 * Math.sin((x + 20) / 580 * Math.PI) * 2; c.globalAlpha = .25; blob(c, x, y + 8, 15, 15, '#ffd866', 0); c.globalAlpha = 1; blob(c, x, y + 8, 5.5, 6.5, i % 2 ? '#ffd866' : '#ff9a6b', 0); }
      const cloth = ['#fff1c9', '#e0457b', '#2fb7c4', '#ffc93c']; path(c, 'M20-150H185', null, 2, '#24131f'); cloth.forEach((f, i) => path(c, `M${32 + i * 38}-150h28v${i % 2 ? 26 : 36}h-28z`, f, 2));
    });
    c.fillStyle = '#54415c'; c.fillRect(0, ground - 14 * k, W, H); c.fillStyle = '#6d5673'; c.fillRect(0, ground - 14 * k, W, 5 * k);
    layer(1, () => { c.fillStyle = '#46344e'; for (let r = 0; r < 9; r++) for (let i = -8; i < 9; i++) c.fillRect(i * 74 + (r % 2) * 37, 8 + r * r * 5 + r * 14, 46, 3 + r); path(c, 'M-470-14V-150M470-14V-150', null, 16, '#ffc93c'); path(c, 'M-470-40V-60M-470-90V-110M470-40V-60M470-90V-110', null, 16, '#24131f'); });
  }

  /* ---------- Efek ---------- */
  let bits = [], shake = 0, flash = 0, cam = { x: 0, w: 430, y: 0 }, shift = 0, low = false; // low: HP mendatar, tombolnya di bawah kaki jagoan
  function burst(x, y, n, colors, speed) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = speed * (.4 + Math.random()); bits.push({ k: 'titik', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5 + Math.random() * 4, life: .45, t: 0, color: colors[i % colors.length] }); } }
  function event(e, s) {
    const x = (e.x || 0) / 100, y = (e.y || 0) / 100;
    if (e.k === 'kena') { bits.push({ k: 'bintang', x, y, r: 20 + e.n * 1.3, life: .22, t: 0 }); burst(x, y, 7 + e.n, ['#ffc93c', '#fff', '#ff7a59'], 150 + e.n * 8); if (e.nm || e.c > 1) bits.push({ k: 'teks', x, y: Math.max(y, 90) + 40, text: e.nm ? e.nm + (e.c > 1 ? ' ×' + e.c : '!') : e.c + ' kali!', life: e.nm ? 1.1 : .7, t: 0 }); shake = Math.max(shake, 2 + e.n * .5); }
    if (e.k === 'tahan') { bits.push({ k: 'tameng', x, y, r: 26, life: .24, t: 0 }); burst(x, y, 5, ['#8fe3ec', '#fff'], 110); }
    if (e.k === 'pecah') { bits.push({ k: 'teks', x, y: 150, text: 'Pertahanan jebol!', life: 1.1, t: 0 }); burst(x, y, 24, ['#8fe3ec', '#fff', '#2fb7c4'], 260); shake = 9; }
    if (e.k === 'banting') { burst(x, y, 12, ['#fff', '#ffc93c'], 180); shake = 8; }
    if (e.k === 'jatuh') { for (let i = 0; i < 8; i++) bits.push({ k: 'titik', x: x + (i - 4) * 9, y: 3, vx: (i - 4) * 22, vy: 40, r: 6, life: .4, t: 0, color: '#b9a4b8' }); shake = Math.max(shake, 4); }
    if (e.k === 'tabrak') { bits.push({ k: 'bintang', x, y, r: 30, life: .25, t: 0 }); burst(x, y, 16, ['#ffc93c', '#8fe3ec', '#fff'], 200); }
    if (e.k === 'pamungkas') flash = .43;
    if (e.k === 'ko') { shake = 14; bits.push({ k: 'putih', life: .25, t: 0 }); }
  }
  function draw(cv, s, sec, dt, tag) {
    const c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const [a, b] = s.p, xa = a.x / 100, xb = b.x / 100, ratio = w / h;
    const need = clamp(Math.abs(xa - xb) + 150, 330, 550), wide = Math.max(shift ? need * 1.7 : need, (low ? 370 : 290) * ratio), top = Math.max(a.y, b.y) / 100; // jangan terlalu dekat di layar lebar
    cam.w = lerp(cam.w, wide, 1 - Math.pow(.02, dt)); cam.x = lerp(cam.x, (xa + xb) / 2, 1 - Math.pow(.0005, dt)); cam.y = lerp(cam.y, Math.max(0, top - 55) * .6, 1 - Math.pow(.001, dt));
    const k = w / cam.w, lim = Math.max(0, 500 - cam.w / 2), cx = clamp(cam.x, -lim, lim) + shift * cam.w, ground = h * (low ? .66 : ratio > 1.2 ? .8 : .84) + cam.y * k;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (still.matches) shake = 0;
    if (shake > .3) { c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= Math.pow(.004, dt); }
    arena(c, cx, w, h, ground, k);
    flash = Math.max(0, flash - dt); if (flash) { c.fillStyle = `rgba(16,8,28,${Math.min(.72, flash * 4)})`; c.fillRect(-20, -20, w + 40, h + 40); }
    const at = (x, y, fn) => { c.save(); c.translate(w / 2 + (x - cx) * k, ground - y * k); c.scale(k, k); fn(); c.restore(); };
    for (const p of s.p) at(p.x / 100, 0, () => { c.globalAlpha = .35; blob(c, 0, 2, Math.max(16, 30 - p.y / 900), 6, '#150a16', 0); c.globalAlpha = 1; });
    const order = JAGOAN.MOVE[a.st] || a.st === 'banting' ? [1, 0] : [0, 1];
    for (const i of order) {
      const p = s.p[i], q = pose(hold(i, p), s, sec), hurt = p.st === 'kena' || p.st === 'melayang' || p.st === 'jatuh' || p.st === 'dibanting';
      rig[i] = ease(rig[i], q, q.snap ? .75 : 1 - Math.pow(1e-6, dt * (hurt ? 1.6 : 1)));
      const mood = p.st === 'pecah' ? 'pusing' : hurt ? 'sakit' : p.st === 'menang' ? 'senang' : JAGOAN.MOVE[p.st] || ['jurus', 'pamungkas', 'banting'].includes(p.st) ? 'marah' : 'biasa';
      const jit = s.stop && p.st === 'kena' && !still.matches ? Math.sin(sec * 90) * 2.5 : 0;
      at(p.x / 100 + jit, p.y / 100, () => {
        if (p.st === 'pamungkas' && p.t < 14) { c.globalAlpha = .5; blob(c, 0, -62, 58 + Math.sin(sec * 30) * 6, 76, '#ffc93c', 0); c.globalAlpha = 1; }
        c.save(); if (p.inv && Math.floor(sec * 16) % 2) c.globalAlpha = .55; c.scale(p.dir, 1); body(c, p.ch, rig[i], mood); c.restore();
        if (p.st === 'pecah') for (let j = 0; j < 3; j++) { const g = sec * 5 + j * 2.1; path(c, `M${Math.cos(g) * 24} ${-146 + Math.sin(g) * 6}l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z`, '#ffc93c', 1.5); }
        if (tag && tag[i]) { c.font = '800 13px "Nunito Sans",sans-serif'; c.textAlign = 'center'; const y = [-172, -178, -172, -196, -172, -170, -170, -168][p.ch], tw = c.measureText(tag[i]).width + 14; c.fillStyle = i ? '#d9412c' : '#17808c'; c.beginPath(); c.roundRect(-tw / 2, y - 13, tw, 19, 6); c.fill(); c.beginPath(); c.moveTo(-5, y + 5); c.lineTo(5, y + 5); c.lineTo(0, y + 12); c.fill(); c.fillStyle = '#fff'; c.fillText(tag[i], 0, y + 1); }
      });
    }
    for (const b of s.shots) at(b.x / 100, b.y / 100, () => shot(c, b, sec));
    bits = bits.filter(b => (b.t += dt) < b.life);
    for (const b of bits) {
      const u = b.t / b.life;
      if (b.k === 'putih') { c.fillStyle = `rgba(255,255,255,${.8 * (1 - u)})`; c.fillRect(-20, -20, w + 40, h + 40); continue; }
      if (b.k === 'titik') { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 420 * dt; }
      at(b.x, b.y, () => {
        c.globalAlpha = b.k === 'teks' ? Math.min(1, 3 - u * 3) : 1 - u;
        if (b.k === 'titik') blob(c, 0, 0, b.r * (1 - u * .6), b.r * (1 - u * .6), b.color, 0);
        else if (b.k === 'bintang') { c.beginPath(); for (let i = 0; i < 16; i++) { const r = b.r * (i % 2 ? .45 : 1) * (.6 + u * .6), g = i / 16 * 6.283 + b.r; c.lineTo(Math.cos(g) * r, Math.sin(g) * r); } c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffc93c'; c.stroke(); }
        else if (b.k === 'tameng') { c.lineWidth = 6 * (1 - u) + 1; c.strokeStyle = '#8fe3ec'; c.beginPath(); c.arc(0, 0, b.r * (.6 + u * .7), 0, 7); c.stroke(); }
        else { c.translate(0, -u * 22); c.font = '400 19px "Bowlby One",sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(b.text, 0, 0); c.fillStyle = '#ffc93c'; c.fillText(b.text, 0, 0); }
      });
    }
  }
  function portrait(cv, ch) {
    const c = cv.getContext('2d'), n = cv.width; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, cv.height);
    c.translate(n * .46, cv.height * .97); c.scale(n / 104, n / 104);
    body(c, ch, P([25, 83], [18, 76], [15, 0], [-15, 0], { hip: 47, lean: .04 }), 'marah');
  }
  function reset() { seen[0].st = seen[1].st = ''; rig[0] = rig[1] = null; bits = []; shake = flash = 0; cam = { x: 0, w: 430, y: 0 }; }
  return { draw, event, pose, hold, portrait, reset, set shift(v) { shift = v; }, set low(v) { low = v; } };
})();
