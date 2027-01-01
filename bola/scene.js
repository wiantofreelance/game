/* Gambar 3D Liga Kampung: stadion, pemain, bola, dan kamera siaran dari samping. */
const SCENE = (() => {
  'use strict';
  const { L, W, GW, GH, DEEP, RB } = BOLA, KIT = [['#d8262c', '#f4f1ea', '#d8262c'], ['#2463d6', '#14213f', '#2463d6']], SKIN = ['#8d5a3b', '#b97f57', '#6b4029', '#d3a077'];
  let ren, sc, cam, sun, ball, W0 = 1, H0 = 1, cut = 1, fx = 0, fz = 0, last = 0, slowT = 0; const men = new Map(), V = new THREE.Vector3(), Q = new THREE.Quaternion();
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
  let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;

  function pitch() {
    const PX = 30, mx = 6, mz = 5, w = Math.round((L + mx) * 2 * PX), h = Math.round((W + mz) * 2 * PX), t = cv(w, h, c => {
      c.scale(PX, PX); c.translate(L + mx, W + mz); c.fillStyle = '#2b672f'; c.fillRect(-L - mx, -W - mz, 200, 200); const s = L / 9; for (let i = -10; i < 10; i++) { c.fillStyle = i & 1 ? '#2f6f35' : '#285f2e'; c.fillRect(i * s, -W - mz, s, 100); } for (let i = -4; i < 4; i++) if (i & 1) { c.fillStyle = '#ffffff0c'; c.fillRect(-L - mx, i * W / 4, 200, W / 4); }
      for (let i = 0; i < 70000; i++) { c.fillStyle = rnd() < .5 ? '#0000000f' : '#e6ffb00c'; c.fillRect((rnd() * 2 - 1) * (L + mx), (rnd() * 2 - 1) * (W + mz), .034, .06 + rnd() * .12); }
      c.strokeStyle = c.fillStyle = '#f4f8f0'; c.lineWidth = .12; const arc = (x, z, r, a, b) => { c.beginPath(); c.arc(x, z, r, a, b); c.stroke(); }, dot = (x, z) => { c.beginPath(); c.arc(x, z, .16, 0, 7); c.fill(); }; c.strokeRect(-L, -W, L * 2, W * 2); c.beginPath(); c.moveTo(0, -W); c.lineTo(0, W); c.stroke(); arc(0, 0, 9.15, 0, 7); dot(0, 0);
      for (const s of [-1, 1]) { c.strokeRect(s > 0 ? L - 16.5 : -L, -20.16, 16.5, 40.32); c.strokeRect(s > 0 ? L - 5.5 : -L, -9.16, 5.5, 18.32); dot(s * (L - 11), 0); const a = Math.acos(5.5 / 9.15), m = s > 0 ? Math.PI : 0; arc(s * (L - 11), 0, 9.15, m - a, m + a); for (const q of [-1, 1]) { const m2 = Math.atan2(-q, -s); arc(s * L, q * W, 1, m2 - Math.PI / 4, m2 + Math.PI / 4); } }
    }); t.anisotropy = 8; const g = new THREE.Mesh(new THREE.PlaneGeometry((L + mx) * 2, (W + mz) * 2), new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), mat('#3a4a44')); o.rotation.x = -Math.PI / 2; o.position.y = -.04; sc.add(o);
  }
  function goals() {
    const m = mat('#ffffff', { roughness: .35 }), net = cv(128, 128, c => { c.strokeStyle = '#ffffffd0'; c.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } }); net.wrapS = net.wrapT = THREE.RepeatWrapping;
    for (const s of [-1, 1]) {
      const g = new THREE.Group(), post = (h, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, h, 12), m); p.position.set(x, y, z); p.rotation.x = rx || 0; p.castShadow = true; g.add(p); }; post(GH + .12, 0, GH / 2 + .06, -GW - .06); post(GH + .12, 0, GH / 2 + .06, GW + .06); post(GW * 2 + .24, 0, GH + .06, 0, Math.PI / 2);
      const pane = (w, h, x, y, z, rx, ry) => { const t = net.clone(); t.repeat.set(w / .5, h / .5); t.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, opacity: .6, depthWrite: false })); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); };
      pane(GW * 2, GH, DEEP, GH / 2, 0, 0, Math.PI / 2); pane(DEEP, GH, DEEP / 2, GH / 2, -GW, 0, 0); pane(DEEP, GH, DEEP / 2, GH / 2, GW, 0, 0); pane(DEEP, GW * 2, DEEP / 2, GH, 0, Math.PI / 2, 0); g.position.x = s * L; if (s < 0) g.rotation.y = Math.PI; sc.add(g);
    }
  }
  function stands() {
    const crowd = cv(512, 256, c => { c.fillStyle = '#26323c'; c.fillRect(0, 0, 512, 256); const col = ['#d8262c', '#f2eee6', '#2463d6', '#e8b93b', '#7b8a94', '#b0482c', '#3c4a58']; for (let y = 0; y < 16; y++) { c.fillStyle = '#1a242c'; c.fillRect(0, y * 16 + 13, 512, 3); for (let x = 0; x < 46; x++) if (rnd() < .82) { const X = x * 11.1 + rnd() * 2; c.fillStyle = col[rnd() * 7 | 0]; c.fillRect(X, y * 16 + 5, 8, 9); c.fillStyle = SKIN[rnd() * 4 | 0]; c.fillRect(X + 2, y * 16, 4, 5); } } }); crowd.wrapS = THREE.RepeatWrapping; crowd.anisotropy = 4;
    const ads = cv(2048, 64, c => { ['LIGA KAMPUNG', 'MAIN BARENG', 'AYO PARTY', 'ZONA MERAH', 'JAGOAN RT', 'BALAP KAMPUNG'].forEach((t, i) => { c.fillStyle = ['#0e2a47', '#f2eee6', '#d8262c'][i % 3]; c.fillRect(i * 342, 0, 342, 64); c.fillStyle = i % 3 === 1 ? '#0e2a47' : '#fff'; c.font = '700 40px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.fillText(t, i * 342 + 171, 46); }); }); ads.wrapS = THREE.RepeatWrapping; ads.anisotropy = 4;
    const side = (len, x, z, ry) => { const g = new THREE.Group(); const a = ads.clone(); a.repeat.x = len / 50; a.needsUpdate = true; const b = new THREE.Mesh(new THREE.BoxGeometry(len, .9, .15), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? new THREE.MeshStandardMaterial({ map: a, roughness: .6 }) : mat('#1b232a'))); b.position.y = .45; g.add(b); const t = crowd.clone(); t.repeat.x = len / 24; t.needsUpdate = true; const s = new THREE.Mesh(new THREE.PlaneGeometry(len + 8, 17), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); s.position.set(0, 6.2, -9.5); s.rotation.x = -.95; g.add(s); const r = new THREE.Mesh(new THREE.BoxGeometry(len + 12, .5, 13), mat('#d5dade')); r.position.set(0, 16, -14); g.add(r); const w = new THREE.Mesh(new THREE.BoxGeometry(len + 12, 18, .5), mat('#56636d')); w.position.set(0, 7, -18); g.add(w); g.position.set(x, 0, z); g.rotation.y = ry; sc.add(g); };
    side(L * 2 + 8, 0, -W - 4.5, 0); side(W * 2 + 6, -L - 5.5, 0, Math.PI / 2); side(W * 2 + 6, L + 5.5, 0, -Math.PI / 2);
  }
  function makeBall() {
    const p = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, p), vs = []; for (const a of [-1, 1]) for (const b of [-p, p]) vs.push([0, a / n, b / n], [a / n, b / n, 0], [b / n, 0, a / n]);
    const t = cv(256, 128, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w * 2 * Math.PI, v = y / h * Math.PI, X = -Math.cos(u) * Math.sin(v), Y = Math.cos(v), Z = Math.sin(u) * Math.sin(v), q = Math.max(...vs.map(k => k[0] * X + k[1] * Y + k[2] * Z)) > .935 ? 24 : 246, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = q; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); });
    ball = new THREE.Mesh(new THREE.SphereGeometry(RB * 1.15, 20, 14), new THREE.MeshStandardMaterial({ map: t, roughness: .4 })); ball.castShadow = true; sc.add(ball);
  }
  const cap = (r, l) => { const g = new THREE.CapsuleGeometry(r, l, 4, 10); g.translate(0, -l / 2, 0); return g; }, GEO = {};
  function body(m) {
    const k = KIT[m.team], M = [mat(k[0]), mat(k[1]), mat(k[2]), mat(SKIN[m.id % 4]), mat('#191512'), mat('#f3f3f0', { roughness: .4 })], g = new THREE.Group(), add = (to, geo, mt, x, y, z) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = true; to.add(o); return o; }, piv = (to, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); to.add(o); return o; };
    if (!GEO.leg) { Object.assign(GEO, { short: cap(.098, .2), thigh: cap(.07, .36), shin: cap(.056, .34), foot: new THREE.BoxGeometry(.25, .075, .09), sleeve: cap(.062, .17), arm: cap(.042, .25), fore: cap(.037, .22), neck: cap(.055, .1), head: new THREE.SphereGeometry(.112, 16, 12), hair: new THREE.SphereGeometry(.119, 16, 9, 0, 7, 0, 1.45), leg: 1 }); const t = new THREE.CapsuleGeometry(.155, .3, 6, 14); t.scale(.78, 1, 1.18); GEO.torso = t; const p = new THREE.CapsuleGeometry(.13, .06, 5, 12); p.scale(.85, .9, 1.15); GEO.hip = p; }
    const up = piv(g, 0, .93, 0); add(up, GEO.hip, M[1], 0, .02, 0); const chest = piv(up, 0, .08, 0); add(chest, GEO.torso, M[0], 0, .24, 0); add(chest, GEO.neck, M[3], 0, .6, 0); const head = piv(chest, .015, .68, 0); add(head, GEO.head, M[3], 0, .02, 0).scale.y = 1.15; add(head, GEO.hair, M[4], -.012, .035, 0).rotation.z = .25; const legs = [], arms = [];
    for (const s of [-1, 1]) { const t = piv(up, 0, 0, s * .095); add(t, GEO.short, M[1], 0, 0, 0); add(t, GEO.thigh, M[3], 0, -.05, 0); const k2 = piv(t, 0, -.43, 0); add(k2, GEO.shin, M[2], 0, 0, 0); const f = piv(k2, 0, -.43, 0); add(f, GEO.foot, M[5], .06, -.025, 0); legs.push([t, k2, f]); const a = piv(chest, 0, .47, s * .2); add(a, GEO.sleeve, M[0], 0, 0, 0); add(a, GEO.arm, M[3], 0, -.03, 0); const e = piv(a, 0, -.29, 0); add(e, GEO.fore, M[3], 0, 0, 0); arms.push([a, e]); a.rotation.x = -s * .12; }
    sc.add(g); return { g, up, chest, head, legs, arms, team: m.team, lean: 0, amp: 0 };
  }
  function pose(o, m, dt) {
    const sp = Math.hypot(m.vx, m.vz), e = 1 - Math.exp(-dt * 12); o.amp += (Math.min(1, sp / 7.5) - o.amp) * e; const A = o.amp, ph = m.stride * (2.15 - .07 * sp); o.g.position.set(m.px, 0, m.pz); o.g.rotation.y = -m.face;
    const kick = m.kick > 0 ? 1 - m.kick / .32 : 0, load = m.act && m.act.age < .5 && sp < 9 ? Math.min(1, m.act.age / .1) * .5 : 0;
    o.legs.forEach(([t, k, f], i) => { const q = ph + i * Math.PI; let a = Math.sin(q) * .85 * A + .12 * A, b = -(.12 + A * (.35 + 1.05 * Math.max(0, Math.cos(q)))); if (i) { if (kick) { const s = Math.sin(Math.min(1, kick * 1.35) * Math.PI); a = a * .3 - .45 + 1.75 * s; b = -.9 * (1 - Math.min(1, kick * 2.6)) - .1; } else if (load) { a -= load * .9; b -= load * .9; } } t.rotation.z = a; k.rotation.z = b; f.rotation.z = -(a + b) * .45; });
    o.arms.forEach(([a, f], i) => { a.rotation.z = -Math.sin(ph + i * Math.PI) * .8 * A; a.rotation.x = (i ? -1 : 1) * (.12 + (kick ? .7 * Math.sin(kick * Math.PI) : 0)); f.rotation.z = .25 + .95 * A; }); o.up.position.y = .93 - .035 * A + .035 * A * Math.abs(Math.cos(ph)); o.up.rotation.y = Math.sin(ph) * .12 * A; o.chest.rotation.y = -Math.sin(ph) * .22 * A; o.lean += (-.05 - .2 * A - o.lean) * e; o.chest.rotation.z = o.lean; o.head.rotation.z = -o.lean * .7;
  }
  function start(canvas) {
    ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; sc = new THREE.Scene(); sc.background = new THREE.Color('#9cc4e4'); sc.fog = new THREE.Fog('#b9d3e4', 90, 230); cam = new THREE.PerspectiveCamera(30, 1, 1, 320);
    sc.add(new THREE.HemisphereLight('#dcecff', '#4c6b42', 1.5)); sun = new THREE.DirectionalLight('#fff0d2', 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 26, bottom: -26, near: 10, far: 120 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sc.add(sun, sun.target); pitch(); goals(); stands(); makeBall(); size(); addEventListener('resize', size);
  }
  function size() { W0 = innerWidth; H0 = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (W0 * H0))) * cut); ren.setSize(W0, H0, false); cam.aspect = W0 / H0; cam.fov = W0 / H0 < 1.5 ? 36 : 30; cam.updateProjectionMatrix(); }
  // Turunkan ketajaman sedikit kalau komputer tidak sanggup, karena gambar patah-patah juga menambah delay
  function pace(ms) { slowT = ms > 19 ? slowT + 1 : Math.max(0, slowT - .5); if (slowT > 90 && cut > .6) { cut *= .87; slowT = 0; size(); } }
  function draw(g, k, now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; const b = g.ball, at = (o, a) => o['o' + a] + (o[a] - o['o' + a]) * k, bx = at(b, 'x'), by = at(b, 'y'), bz = at(b, 'z');
    for (const m of g.men) { m.px = at(m, 'x'); m.pz = at(m, 'z'); let o = men.get(m.id); if (o && o.team !== m.team) { sc.remove(o.g); o = null; } if (!o) men.set(m.id, o = body(m)); pose(o, m, dt); } for (const [id, o] of men) if (!g.men.some(m => m.id === id)) { sc.remove(o.g); men.delete(id); }
    const vx = (bx - ball.position.x), vz = (bz - ball.position.z), d = Math.hypot(vx, vz); if (d > 1e-4 && d < 2) ball.quaternion.premultiply(Q.setFromAxisAngle(V.set(vz / d, 0, -vx / d), d / RB)); ball.position.set(bx, by + RB * .15, bz);
    const e = 1 - Math.exp(-dt * 3.2), tx = Math.max(-L + 13, Math.min(L - 13, bx + b.vx * .25)), tz = bz * .62; fx += (tx - fx) * e; fz += (tz - fz) * e; cam.position.set(fx * .97, 17, fz + 38); cam.lookAt(fx, .6, fz - 1); sun.position.set(fx - 24, 46, fz + 18); sun.target.position.set(fx, 0, fz - 3); ren.render(sc, cam);
  }
  function spot(x, y, z) { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * W0, (1 - V.y) / 2 * H0, V.z < 1]; }
  return { start, draw, spot, pace, KIT, info: () => ({ calls: ren.info.render.calls, tri: ren.info.render.triangles, cut }) };
})();
