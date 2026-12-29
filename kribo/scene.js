/* Gambar panggung dan penari. 1 cm rambut = 1 satuan. Lantai di y = 0, ke atas negatif. */
const SCENE = (() => {
  const TAU = Math.PI * 2;
  const LOOK = [
    { skin: '#c98a5b', dark: '#9a6038', hair: '#c8321f', shine: '#ef6a45', shirt: '#f08a24', dots: '#fff1c9', pants: '#2b4c8c', shoe: '#fff1c9' },
    { skin: '#e0a878', dark: '#b27545', hair: '#177a5b', shine: '#3fb88a', shirt: '#fff1c9', dots: '#d9412c', pants: '#8c2f39', shoe: '#ffc93c' },
    { skin: '#8d5a3b', dark: '#653c25', hair: '#8a3a6b', shine: '#c46aa0', shirt: '#ffc93c', dots: '#8a3a6b', pants: '#177a5b', shoe: '#fff1c9' },
    { skin: '#d59a6e', dark: '#a66d44', hair: '#2358a6', shine: '#5b8fdc', shirt: '#d9412c', dots: '#fff1c9', pants: '#2a1510', shoe: '#2fb7c4' }
  ];
  const width = h => 34 + h * .15;             // setengah lebar rambut
  const mix = (a, b, k) => a + (b - a) * k;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Gaya: [miring, lompat, tangan kiri x,y, tangan kanan x,y, pinggul, jongkok]
  const POSE = {
    diam: [0, 0, -36, -52, 36, -52, 0, 0],
    0: [-.2, 0, -62, -128, 22, -44, 12, 0],
    1: [0, 0, -58, -70, 58, -70, 0, 24],
    2: [0, 34, -48, -150, 48, -150, 0, 0],
    3: [.2, 0, -22, -44, 62, -128, -12, 0],
    gaya: [-.12, 0, -30, -48, 58, -158, 14, 0],
    gagal: [.05, 0, -20, -120, 20, -120, 0, 6]
  };
  const newDancer = look => ({ look, h: 10, show: 10, pose: POSE.diam.slice(), move: 'diam', until: 0, sway: 0, vel: 0, sad: 0 });
  function dance(d, move, now, hold = 300) { d.move = move; d.until = now + (move === 'gagal' ? 700 : hold); if (move === 'gagal') d.sad = now + 900; d.vel += move === 0 ? -.05 : move === 3 ? .05 : 0; }

  function step(d, now, dt, beat) {
    const target = POSE[now < d.until ? d.move : 'diam'], k = 1 - Math.exp(-dt * 22);
    for (let i = 0; i < 8; i++) d.pose[i] = mix(d.pose[i], target[i], k);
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
    const L = LOOK[d.look], [lean, jump, lx, ly, rx, ry, hip, low] = d.pose, sad = now < d.sad;
    const bob = low + (still ? 0 : Math.abs(Math.sin(d.beat * Math.PI)) * 5);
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
    hair(c, d, L);
    for (const [s, hx, hy] of [[-1, lx, ly], [1, rx, ry]]) {
      const ex = s * 34 + (hx - s * 20) * .3, ey = (-84 + hy) / 2 + 12;
      limb(c, [s * 17, -88, ex, ey, hx, hy], 11, L.skin);
      limb(c, [s * 15, -89, s * 24, -86, s * 27 + (hx - s * 27) * .12, -80], 15, L.shirt);
      ball(c, hx, hy, 8, L.skin);
    }
    c.fillStyle = L.shirt; c.beginPath(); c.roundRect(-23, -98, 46, 48, 12); c.fill();
    c.fillStyle = L.skin; c.beginPath(); c.moveTo(-9, -99); c.lineTo(9, -99); c.lineTo(0, d.look === 0 ? -62 : -78); c.closePath(); c.fill();
    if (d.look === 2) for (let i = 0; i < 4; i++) { c.fillStyle = L.dots; c.fillRect(-19 + i * 11, -74, 5, 24); }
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
    for (let i = -2; i <= 2; i++) ball(c, i * 10, -17 + Math.abs(i) * 2.4, 6, L.hair);
    if (d.look === 1) { c.fillStyle = '#ffc93c'; c.beginPath(); c.roundRect(-28, -14, 56, 6, 3); c.fill(); }
    // alis naik turun bergantian
    const up = still ? 0 : Math.sin(d.beat * Math.PI) * 3;
    c.lineWidth = 4.5; c.lineCap = 'round'; c.strokeStyle = '#3a1d12';
    for (const s of [-1, 1]) {
      const e = sad ? -2 : s * up - 1;
      c.beginPath(); c.moveTo(s * 5, -6 + (sad ? -4 : 0) - e * .4); c.quadraticCurveTo(s * 11, -11 - e, s * 19, -7 - e + (sad ? 4 : 0)); c.stroke();
    }
    // mata setengah merem, sok ganteng
    for (const s of [-1, 1]) {
      ball(c, s * 11, 1, 6.5, '#fff');
      ball(c, s * 11 + lean * 12, sad ? 2 : 1.5, 3.2, '#2a1510');
      if (!sad) { c.fillStyle = L.dark; c.beginPath(); c.arc(s * 11, 1, 6.9, Math.PI, TAU); c.fill(); }
    }
    if (d.look === 2) for (const s of [-1, 1]) { c.strokeStyle = '#ffc93c'; c.lineWidth = 3; c.beginPath(); c.arc(s * 31, 15, 8, 0, TAU); c.stroke(); }
    if (d.look === 3 && !sad) { // kacamata hitam
      c.fillStyle = '#1b1420'; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 12 - 10, -6, 20, 14, 6); c.fill(); }
      c.fillRect(-4, -3, 8, 3); c.fillStyle = '#fff9'; for (const s of [-1, 1]) c.fillRect(s * 12 - 7, -3, 6, 3);
    }
    c.fillStyle = L.dark; c.beginPath(); c.ellipse(0, 7, 4.5, 3.4, 0, 0, TAU); c.fill();
    if (sad) { c.fillStyle = '#5a1712'; c.beginPath(); c.ellipse(0, 18, 6, 7, 0, 0, TAU); c.fill(); }
    else {
      c.fillStyle = '#5a1712'; c.beginPath(); c.moveTo(-15, 12); c.quadraticCurveTo(0, 16, 16, 10); c.quadraticCurveTo(8, 27, -4, 25); c.quadraticCurveTo(-13, 23, -15, 12); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-13, 13.2); c.quadraticCurveTo(0, 17, 14.5, 11.6); c.lineTo(12, 17); c.quadraticCurveTo(0, 21, -11.5, 18); c.closePath(); c.fill();
      if (d.look === 1) { c.fillStyle = '#ffb700'; c.fillRect(2, 14.4, 5.5, 4.6); }
    }
    if (d.look === 3) { c.fillStyle = '#3a1d12'; c.beginPath(); c.moveTo(-6, 25); c.quadraticCurveTo(0, 23, 7, 24); c.lineTo(1, 33); c.closePath(); c.fill(); }
    if (!d.look) { c.fillStyle = '#3a1d12'; c.beginPath(); c.moveTo(0, 9); c.quadraticCurveTo(12, 8, 19, 14); c.quadraticCurveTo(8, 15, 0, 12.5); c.quadraticCurveTo(-8, 15, -19, 14); c.quadraticCurveTo(-12, 8, 0, 9); c.fill(); }
    c.restore(); c.restore();
  }

  function cloud(c, x, y, s) { c.fillStyle = '#f7e3cf'; for (const [a, b, r] of [[-50, 0, 26], [-18, -14, 36], [22, -8, 32], [54, 2, 22]]) { c.beginPath(); c.arc(x + a * s, y + b * s, r * s, 0, TAU); c.fill(); } }
  function backdrop(c, left, right, top, sec) {
    const g = c.createLinearGradient(0, 0, 0, -950);
    g.addColorStop(0, '#f39a4a'); g.addColorStop(.16, '#dc6a4d'); g.addColorStop(.42, '#2c5a78'); g.addColorStop(.8, '#123048'); g.addColorStop(1, '#0b2033');
    c.fillStyle = g; c.fillRect(left, top, right - left, -top + 2);
    c.fillStyle = '#fff1c9';
    for (let i = 0; i < 70; i++) { const y = -470 - (i * 97 % 700); if (y > top) c.fillRect(-520 + (i * 151 % 1040), y, 3, 3); }
    ball(c, 190, -690, 58, '#fff1c9'); ball(c, 172, -704, 11, '#e6d3a0'); ball(c, 206, -676, 15, '#e6d3a0'); ball(c, 204, -716, 7, '#e6d3a0');
    const drift = still ? 0 : Math.sin(sec / 7) * 26;
    cloud(c, -230 + drift, -470, 1); cloud(c, 260 - drift, -400, .85); cloud(c, -90 - drift, -590, .7); cloud(c, 430 + drift, -540, 1.1); cloud(c, -470 + drift, -380, 1.1);
    // bianglala
    c.save(); c.translate(-240, -205); c.strokeStyle = '#7c3040'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(-70, 205); c.lineTo(0, 0); c.lineTo(70, 205); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 145, 0, TAU); c.stroke();
    const rot = still ? 0 : sec * .12;
    for (let i = 0; i < 10; i++) {
      const a = rot + i / 10 * TAU, x = Math.cos(a) * 145, y = Math.sin(a) * 145;
      c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke();
      c.fillStyle = ['#ffc93c', '#2fb7c4', '#fff1c9'][i % 3]; c.beginPath(); c.roundRect(x - 15, y, 30, 24, 7); c.fill();
    }
    c.restore();
    // warung tenda
    for (const [x, a, name] of [[-420, '#d9412c', 'BAKSO'], [250, '#177a5b', 'SATE'], [430, '#d9412c', 'ES TEH'], [-60, '#2b4c8c', 'MARTABAK']]) {
      c.fillStyle = '#4c2230'; c.fillRect(x - 74, -96, 148, 96);
      c.fillStyle = '#ffd98a'; c.fillRect(x - 64, -84, 128, 42);
      c.fillStyle = '#6d3140'; c.fillRect(x - 74, -42, 148, 42);
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff1c9' : a; c.beginPath(); c.moveTo(x - 80 + i * 20, -124); c.lineTo(x - 60 + i * 20, -124); c.lineTo(x - 60 + i * 20, -92); c.arc(x - 70 + i * 20, -92, 10, 0, Math.PI); c.closePath(); c.fill(); }
      c.fillStyle = '#4c2230'; c.font = '800 20px "Nunito Sans",sans-serif'; c.textAlign = 'center'; c.fillText(name, x, -56);
    }
    // lampu kabel
    c.strokeStyle = '#3a1d2a'; c.lineWidth = 2.5; c.beginPath();
    for (let x = -600; x < 600; x += 200) { c.moveTo(x, -262); c.quadraticCurveTo(x + 100, -214, x + 200, -262); }
    c.stroke();
    for (let i = 0; i < 30; i++) { const u = (i % 5 + .5) / 5, x = -600 + Math.floor(i / 5) * 200 + u * 200, y = -262 + 96 * u * (1 - u); ball(c, x, y + 7, 6.5, (Math.floor(sec * 2) + i) % 3 && !still ? '#ffc93c' : '#fff1c9'); }
    // panggung
    c.fillStyle = '#7a3f2a'; c.fillRect(left, -14, right - left, 200);
    c.fillStyle = '#9c5636'; c.fillRect(left, -14, right - left, 30);
    c.fillStyle = '#5f2f20'; for (let x = Math.floor(left / 60) * 60; x < right; x += 60) c.fillRect(x, 16, 3, 200);
  }

  // Bola disko dan lampu sorot di atas panggung.
  function disco(c, left, right, sec, beat) {
    const y = -350, spin = still ? 0 : sec * .8, tint = ['#ffc93c', '#2fb7c4', '#ff7a59', '#fff1c9'];
    for (let i = 0; i < 4; i++) {
      const x = Math.sin((still ? 1 : sec * .5) + i * 1.6) * 260;
      c.globalAlpha = .13; c.fillStyle = tint[(i + Math.floor(beat || 0) + 4000) % 4];
      c.beginPath(); c.moveTo(0, y); c.lineTo(x - 55, 0); c.lineTo(x + 55, 0); c.closePath(); c.fill();
    }
    c.globalAlpha = 1; c.strokeStyle = '#3a1d2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, y - 700); c.lineTo(0, y); c.stroke();
    ball(c, 0, y, 34, '#b9c7d6');
    c.save(); c.beginPath(); c.arc(0, y, 34, 0, TAU); c.clip();
    for (let r = -3; r < 4; r++) for (let k = -4; k < 5; k++) { c.fillStyle = (Math.floor(spin * 3) + r * 3 + k * 5 + 900) % 4 ? '#7f93a8' : '#fff'; c.fillRect(k * 10 + (spin * 10 % 10) - 5, y + r * 10 - 4, 8, 8); }
    c.restore();
  }
  let zoom = 0;
  // list: [{ d, name, me }], berjajar dari kiri ke kanan.
  function draw(cv, list, now, sec, beat) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, n = list.length;
    const half = list.map(p => Math.max(50, width(p.d.show) * 1.14)), xs = [0];
    for (let i = 1; i < n; i++) xs[i] = xs[i - 1] + half[i - 1] + half[i];
    const span = half[0] + xs[n - 1] + half[n - 1], tall = Math.max(...list.map(p => p.d.show)) + 226;
    const want = Math.min(H / (tall + 40), W / Math.max(300, span + 12), 1.9 * (W / cv.clientWidth || 1));
    zoom = zoom ? mix(zoom, want, .08) : want;
    const mid = (xs[n - 1] + half[n - 1] - half[0]) / 2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.setTransform(zoom, 0, 0, zoom, W / 2, H - 40 * zoom);
    const left = -W / 2 / zoom, right = W / 2 / zoom, top = -(H - 40 * zoom) / zoom;
    backdrop(c, left, right, top, sec); disco(c, left, right, sec, beat);
    list.forEach((p, i) => {
      const x = xs[i] - mid;
      if (p.off) c.globalAlpha = .45;
      person(c, p.d, x, now);
      c.globalAlpha = 1;
      if (!p.name) return;
      c.font = '800 15px "Nunito Sans",sans-serif'; c.textAlign = 'center';
      const w = Math.min(half[i] * 2 - 8, c.measureText(p.name).width + 16);
      c.fillStyle = p.me ? '#ffc93c' : '#0b2033cc'; c.beginPath(); c.roundRect(x - w / 2, 14, w, 21, 7); c.fill();
      c.fillStyle = p.me ? '#2a1510' : '#fff1c9'; c.fillText(p.name, x, 30, w - 10);
    });
  }
  function fit(cv) {
    const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; zoom = 0; }
  }
  return { newDancer, dance, step, draw, fit };
})();
