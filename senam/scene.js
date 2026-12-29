/* Gambar lapangan RT, dua peserta, dan instruktur Bu Yayuk. 1 cm rambut = 1 satuan. Lantai di y = 0, ke atas negatif. */
const SCENE = (() => {
  const TAU = Math.PI * 2;
  const LOOK = [
    { skin: '#c98a5b', dark: '#9a6038', hair: '#c8321f', shine: '#ef6a45', shirt: '#f08a24', dots: '#fff1c9', pants: '#2b4c8c', shoe: '#fff1c9' },
    { skin: '#e0a878', dark: '#b27545', hair: '#177a5b', shine: '#3fb88a', shirt: '#fff1c9', dots: '#d9412c', pants: '#8c2f39', shoe: '#ffc93c' },
    { skin: '#d99a6c', dark: '#a9683f', hair: '#3a2430', shine: '#6b4a5c', shirt: '#e0457b', dots: '#fff1c9', pants: '#15807a', shoe: '#ffffff' }
  ];
  const width = h => 34 + h * .15;             // setengah lebar rambut
  const mix = (a, b, k) => a + (b - a) * k;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Gaya: [miring, lompat, tangan kiri x,y, tangan kanan x,y, pinggul]
  const POSE = {
    diam: [0, 0, -36, -52, 36, -52, 0],
    0: [-.2, 0, -62, -128, 22, -44, 12],
    1: [0, 34, -48, -150, 48, -150, 0],
    2: [.2, 0, -22, -44, 62, -128, -12],
    gagal: [.05, 0, -20, -120, 20, -120, 0],
    f0: [-.09, 0, -44, -84, 30, -48, 6], f1: [0, 7, -40, -92, 40, -92, 0], f2: [.09, 0, -30, -48, 44, -84, -6],
    galak: [0, 0, -30, -50, 30, -50, 0], bangga: [0, 0, -20, -50, 40, -140, 0]
  };
  const newDancer = look => ({ look, h: 10, show: 10, pose: POSE.diam.slice(), move: 'diam', until: 0, sway: 0, vel: 0, sad: 0, mad: 0 });
  function dance(d, move, now, ms = 300) { d.move = move; d.until = now + (move === 'gagal' ? 420 : ms); if (move === 'gagal') d.sad = now + 700; d.vel += move === 0 ? -.05 : move === 2 ? .05 : 0; }

  function step(d, now, dt, beat) {
    const target = POSE[now < d.until ? d.move : 'diam'], k = 1 - Math.exp(-dt * 22);
    for (let i = 0; i < 7; i++) d.pose[i] = mix(d.pose[i], target[i], k);
    d.show = mix(d.show, d.h, 1 - Math.exp(-dt * 9));
    // Rambut tertinggal di belakang badan, seperti per.
    d.vel += (d.pose[0] * -.6 - d.sway) * dt * 60 - d.vel * dt * 7;
    d.sway += d.vel * dt * 3;
    d.sway = Math.max(-.35, Math.min(.35, d.sway));
    d.beat = beat;
  }

  function limb(c, pts, w, color) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = color; c.stroke();
  }
  const ball = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

  function bun(c, L) { // sanggul Bu Yayuk
    ball(c, 0, -160, 17, L.hair); ball(c, 0, -126, 33, L.hair);
    c.strokeStyle = L.shine; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, -160, 9, 3.6, 5.6); c.stroke();
  }
  function hair(c, d, L) {
    const w = width(d.show), H = d.show / 2 + 20, y = -146 - H + 26, n = Math.round(14 + H / 9);
    c.save();
    c.translate(0, -146); c.transform(1, 0, -d.sway, 1, 0, 0); c.translate(0, 146);
    c.fillStyle = L.hair;
    c.beginPath(); c.ellipse(0, y, w, H, 0, 0, TAU); c.fill();
    const r = w * .27;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, wob = still ? 0 : Math.sin(d.beat * TAU + i * 1.7) * 1.2;
      ball(c, Math.cos(a) * (w - 2 + wob), y + Math.sin(a) * (H - 2 + wob), r * (.85 + (i * 37 % 10) / 28), L.hair);
    }
    c.strokeStyle = L.shine; c.lineWidth = 3.2; c.lineCap = 'round';
    for (let row = 0, yy = y - H * .82; yy < y + H * .72 && row < 60; row++, yy += 19) {
      const half = w * Math.sqrt(Math.max(0, 1 - ((yy - y) / H) ** 2)) * .82;
      for (let x = -half + (row % 2) * 11 + 5; x < half; x += 23) { c.beginPath(); c.arc(x, yy, 5.2, 3.5, 6.1); c.stroke(); }
    }
    c.restore();
  }

  function person(c, d, x, now) {
    const L = LOOK[d.look], [lean, jump, lx, ly, rx, ry, hip] = d.pose, sad = now < d.sad;
    const bob = still ? 0 : Math.abs(Math.sin(d.beat * Math.PI)) * 5;
    c.save(); c.translate(x, 0);
    c.fillStyle = '#0005'; c.beginPath(); c.ellipse(0, 3, 44 - jump * .4, 7, 0, 0, TAU); c.fill();
    c.translate(0, -jump);
    // kaki cutbray
    c.fillStyle = L.pants;
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(hip + s * 2, -56 + bob); c.lineTo(hip + s * 21, -56 + bob); c.lineTo(s * 33, -6); c.lineTo(s * 7, -6); c.closePath(); c.fill();
    }
    for (const s of [-1, 1]) { c.fillStyle = L.shoe; c.beginPath(); c.ellipse(s * 23, -4, 15, 6, 0, 0, TAU); c.fill(); }
    // badan ke atas miring dari pinggul
    c.translate(hip, -54 + bob); c.rotate(lean); c.translate(0, 54);
    if (d.look === 2) bun(c, L); else hair(c, d, L);
    for (const [s, hx, hy] of [[-1, lx, ly], [1, rx, ry]]) {
      const ex = s * 34 + (hx - s * 20) * .3, ey = (-84 + hy) / 2 + 12;
      limb(c, [s * 17, -88, ex, ey, hx, hy], 11, L.skin);
      limb(c, [s * 15, -89, s * 24, -86, s * 27 + (hx - s * 27) * .12, -80], 15, L.shirt);
      ball(c, hx, hy, 8, L.skin);
    }
    c.fillStyle = L.shirt; c.beginPath(); c.roundRect(-23, -98, 46, 48, 12); c.fill();
    c.fillStyle = L.skin; c.beginPath(); c.moveTo(-9, -99); c.lineTo(9, -99); c.lineTo(0, d.look === 2 ? -90 : d.look ? -78 : -62); c.closePath(); c.fill();
    if (d.look === 2) { c.fillStyle = L.dots; c.fillRect(-23, -90, 6, 40); c.fillRect(17, -90, 6, 40); c.strokeStyle = '#2a1510'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -98); c.lineTo(0, -76); c.lineTo(9, -98); c.stroke(); ball(c, 0, -72, 5.5, '#ffc93c'); }
    else if (d.look) { c.fillStyle = L.dots; c.fillRect(-23, -72, 46, 6); c.fillRect(-23, -61, 46, 6); }
    else for (const [a, b] of [[-15, -86], [15, -84], [-14, -66], [14, -62], [-3, -55]]) {
      for (let i = 0; i < 5; i++) ball(c, a + Math.cos(i * 1.257) * 3, b + Math.sin(i * 1.257) * 3, 2, L.dots);
    }
    // kepala
    c.save(); c.translate(0, -122); c.rotate(-lean * .5);
    for (const s of [-1, 1]) ball(c, s * 29, 2, 7, L.dark);
    c.fillStyle = L.skin; c.beginPath(); c.ellipse(0, 0, 29, 28, 0, 0, TAU); c.fill();
    // garis rambut depan
    c.fillStyle = L.hair; c.beginPath(); c.ellipse(0, -21, 25, 9, 0, 0, TAU); c.fill();
    if (d.look < 2) for (let i = -2; i <= 2; i++) ball(c, i * 10, -17 + Math.abs(i) * 2.4, 6, L.hair);
    if (d.look) { c.fillStyle = '#ffc93c'; c.beginPath(); c.roundRect(-28, -14, 56, 6, 3); c.fill(); }
    // alis naik turun bergantian
    const mad = now < d.mad, up = mad || still ? 0 : Math.sin(d.beat * Math.PI) * 3;
    c.lineWidth = 4.5; c.lineCap = 'round'; c.strokeStyle = '#3a1d12';
    for (const s of [-1, 1]) {
      const e = sad ? -2 : s * up - 1;
      c.beginPath(); c.moveTo(s * 5, -6 + (sad ? -4 : mad ? 3 : 0) - e * .4); c.quadraticCurveTo(s * 11, -11 - e, s * 19, -7 - e + (sad ? 4 : mad ? -5 : 0)); c.stroke();
    }
    // mata setengah merem, sok ganteng
    for (const s of [-1, 1]) {
      ball(c, s * 11, 1, mad ? 8.5 : 6.5, '#fff');
      ball(c, s * 11 + lean * 12, sad ? 2 : 1.5, 3.2, '#2a1510');
      if (!sad && !mad) { c.fillStyle = L.dark; c.beginPath(); c.arc(s * 11, 1, 6.9, Math.PI, TAU); c.fill(); }
    }
    c.fillStyle = L.dark; c.beginPath(); c.ellipse(0, 7, 4.5, 3.4, 0, 0, TAU); c.fill();
    if (d.look === 2) { for (const s of [-1, 1]) ball(c, s * 19, 11, 5, '#e58a72'); }
    if (mad) { c.fillStyle = '#ffc93c'; c.beginPath(); c.roundRect(-3, 13, 19, 9, 4); c.fill(); ball(c, 1, 17, 6, '#ffc93c'); ball(c, 1, 17, 2.4, '#2a1510'); }
    else if (sad) { c.fillStyle = '#5a1712'; c.beginPath(); c.ellipse(0, 18, 6, 7, 0, 0, TAU); c.fill(); }
    else {
      c.fillStyle = '#5a1712'; c.beginPath(); c.moveTo(-15, 12); c.quadraticCurveTo(0, 16, 16, 10); c.quadraticCurveTo(8, 27, -4, 25); c.quadraticCurveTo(-13, 23, -15, 12); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-13, 13.2); c.quadraticCurveTo(0, 17, 14.5, 11.6); c.lineTo(12, 17); c.quadraticCurveTo(0, 21, -11.5, 18); c.closePath(); c.fill();
      if (d.look === 1) { c.fillStyle = '#ffb700'; c.fillRect(2, 14.4, 5.5, 4.6); }
    }
    if (!d.look) { c.fillStyle = '#3a1d12'; c.beginPath(); c.moveTo(0, 9); c.quadraticCurveTo(12, 8, 19, 14); c.quadraticCurveTo(8, 15, 0, 12.5); c.quadraticCurveTo(-8, 15, -19, 14); c.quadraticCurveTo(-12, 8, 0, 9); c.fill(); }
    c.restore(); c.restore();
  }

  function cloud(c, x, y, s) { c.fillStyle = '#fffaf0'; for (const [a, b, r] of [[-50, 0, 26], [-18, -14, 36], [22, -8, 32], [54, 2, 22]]) ball(c, x + a * s, y + b * s, r * s, '#fffaf0'); }
  function house(c, x, wall, roof) {
    c.fillStyle = wall; c.fillRect(x - 80, -150, 160, 110);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - 100, -146); c.lineTo(x, -212); c.lineTo(x + 100, -146); c.closePath(); c.fill();
    c.fillStyle = '#5b3a2a'; c.fillRect(x - 16, -106, 32, 66);
    c.fillStyle = '#bfe3e6'; c.fillRect(x - 64, -122, 34, 34); c.fillRect(x + 30, -122, 34, 34);
  }
  function palm(c, x, h) {
    limb(c, [x, -40, x + 14, -h / 2, x + 4, -h], 11, '#8a5a35');
    for (let i = 0; i < 7; i++) { const a = -Math.PI * (.02 + i * .16); limb(c, [x + 4, -h, x + 4 + Math.cos(a) * 46, -h + Math.sin(a) * 46 - 8, x + 4 + Math.cos(a) * 82, -h + Math.sin(a) * 44 + 22], 9, i % 2 ? '#2c8a4b' : '#3ba55c'); }
  }
  // Senam pagi di lapangan RT.
  function backdrop(c, left, right, top, sec) {
    const g = c.createLinearGradient(0, 0, 0, -620);
    g.addColorStop(0, '#ffe2a6'); g.addColorStop(.3, '#f9c58d'); g.addColorStop(.7, '#5fb0c4'); g.addColorStop(1, '#2f86a6');
    c.fillStyle = g; c.fillRect(left, top, right - left, -top + 2);
    ball(c, 210, -330, 44, '#fff3c4');
    const drift = still ? 0 : Math.sin(sec / 8) * 22;
    cloud(c, -210 + drift, -400, 1); cloud(c, 320 - drift, -470, .9); cloud(c, 40 - drift, -560, .8); cloud(c, -430 - drift, -330, .9);
    palm(c, -190, 270); palm(c, 330, 240); palm(c, -520, 250); palm(c, 560, 270);
    house(c, -330, '#f4d9b0', '#b5452f'); house(c, 210, '#cfe3cf', '#a8552d'); house(c, 450, '#f0c4a8', '#8f4a3a'); house(c, -560, '#d7dcc0', '#a8552d');
    // gapura
    c.fillStyle = '#d9412c'; c.fillRect(-118, -264, 24, 230); c.fillRect(94, -264, 24, 230);
    c.fillStyle = '#fff1c9'; c.fillRect(-118, -124, 24, 90); c.fillRect(94, -124, 24, 90);
    c.fillStyle = '#d9412c'; c.beginPath(); c.moveTo(-136, -260); c.lineTo(0, -312); c.lineTo(136, -260); c.closePath(); c.fill();
    c.fillStyle = '#fff1c9'; c.beginPath(); c.roundRect(-94, -286, 188, 32, 4); c.fill();
    c.fillStyle = '#2a1510'; c.font = '800 20px "Nunito Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('SENAM PAGI RT 05', 0, -263);
    // rumput dan garis lapangan
    c.fillStyle = '#5aa84f'; c.fillRect(left, -44, right - left, 400);
    c.fillStyle = '#4b9643'; for (let y = -24, i = 0; y < 200; y += 34, i++) c.fillRect(left, y, right - left, 15);
    c.fillStyle = '#fffaf0'; c.fillRect(left, 34, right - left, 5);
  }

  let zoom = 0;
  function draw(cv, [a, b, boss], now, sec) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height;
    const wa = Math.max(68, width(a.show) * 1.3), wb = Math.max(68, width(b.show) * 1.3), mid = boss ? 116 : 0;
    const gap = wa + wb + mid, wide = gap + wa + wb + 12, tall = Math.max(a.show, b.show, boss ? 70 : 0) + 214;
    const want = Math.min(H / (tall + 34), W / wide);
    zoom = zoom ? mix(zoom, want, .08) : want;
    const off = (wb - wa) / 2;
    c.setTransform(zoom, 0, 0, zoom, W / 2 - off * zoom, H - 34 * zoom);
    const left = -W / 2 / zoom + off, right = left + W / zoom, top = -(H - 34 * zoom) / zoom;
    backdrop(c, left, right, top, sec);
    if (boss) { // berdiri di atas peti, sedikit di belakang
      const x = -gap / 2 + wa + mid / 2;
      c.save(); c.translate(x, -20); c.scale(1.12, 1.12);
      c.fillStyle = '#a8683c'; c.fillRect(-50, 0, 100, 30); c.fillStyle = '#c98a55'; c.fillRect(-54, -5, 108, 11);
      c.translate(0, -5); person(c, boss, 0, now); c.restore();
    }
    person(c, b, gap / 2, now);
    person(c, a, -gap / 2, now);
  }
  function fit(cv) {
    const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; zoom = 0; }
  }
  return { newDancer, dance, step, draw, fit, mix };
})();
