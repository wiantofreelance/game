/* Lapangan dan rasa bola Liga Kampung, tidak menyentuh layar. Satuan meter dan detik.
   x = panjang lapangan, z = lebar (kamera di sisi z positif), y = tinggi. Tim 0 menyerang ke x positif. */
const BOLA = (() => {
  'use strict';
  const L = 52.5, W = 34, RB = .11, GW = 3.66, GH = 2.44, DEEP = 1.9, G = 9.81, AIR = .012, FULL = .8, STEP = 1 / 120;
  const JOG = 5.8, RUN = 8.3, KICK = .42, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), slow = v => 1.1 + .3 * v;

  // Kecepatan awal supaya bola menggelinding sejauh d dan masih secepat end saat sampai
  function rollFor(d, end) { let a = end, b = 40; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; let v = m, s = 0; while (s < d && v > end) { s += v * .02; v -= slow(v) * .02; } if (s < d) a = m; else b = m; } return b; }
  // Kecepatan awal supaya bola lambung jatuh sejauh d, hambatan udara ikut dihitung
  function lobFor(d, ang) { let a = 3, b = 45; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; let x = 0, y = RB, u = m * Math.cos(ang), w = m * Math.sin(ang); while (y >= RB) { const k = AIR * hyp(u, w); u -= k * u * .02; w -= (G + k * w) * .02; x += u * .02; y += w * .02; } if (x < d) a = m; else b = m; } return b; }

  function create() {
    const g = { t: 0, men: [], score: [0, 0], ev: [], wait: 0, goal: false, ball: { x: 0, y: RB, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, own: 0, last: 0 } }, b = g.ball, man = id => g.men.find(m => m.id === id);
    const say = (k, o) => { g.ev.push({ k, ...o }); if (g.ev.length > 60) g.ev.shift(); };
    g.add = (id, team) => { if (man(id)) return man(id); const n = g.men.filter(m => m.team === team).length, s = team ? 1 : -1, m = { id, team, x: s * 6, z: n * 5, vx: 0, vz: 0, face: team ? Math.PI : 0, ax: 0, az: 0, run: false, mod: false, act: null, cool: 0, kick: 0, ph: 0, sx: 0, sz: 0, gx: 0, gz: 0, spin: 0, lead: team ? Math.PI : 0 }; g.men.push(m); return m; };
    g.remove = id => { g.men = g.men.filter(m => m.id !== id); if (b.own === id) b.own = 0; };
    g.stick = (id, x, z, run, mod) => { const m = man(id); if (!m) return; const l = hyp(x, z), q = l < .12 ? 0 : Math.min(1, (l - .12) / .8) / l; m.ax = x * q; m.az = z * q; m.run = run; m.mod = mod; };
    g.down = (id, key) => { const m = man(id); if (m && 'XOKS'.includes(key)) m.act = { key, age: 0, pow: null, left: .45, mod: m.mod, run: m.run }; };
    g.up = (id, key, hold) => { const m = man(id), a = m && m.act; if (a && a.key === key && a.pow === null) { a.pow = clamp(hold / FULL, 0, 1); a.off = a.age; } };
    g.reset = () => { Object.assign(b, { x: 0, y: RB, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }); g.wait = 0; g.goal = false; };

    // Rekan yang paling sesuai dengan arah analog
    function mate(m, dir, wide) { let best = null, cost = 1e9; for (const o of g.men) if (o !== m && o.team === m.team) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), off = Math.abs(wrap(Math.atan2(dz, dx) - dir)); if (d > 3 && off < wide && off * 30 + d * .3 < cost) { cost = off * 30 + d * .3; best = o; } } return best; }
    function strike(m) {
      const a = m.act, p = a.pow, run = a.run || m.run, mod = a.mod || m.mod; let dir = hyp(m.ax, m.az) > .25 ? Math.atan2(m.az, m.ax) : m.face, v = 0, up = 0, spin = 0;
      const to = (o, lead) => { const d = hyp(o.x - b.x, o.z - b.z), t = d / 14 * lead; return [o.x + o.vx * t - b.x, o.z + o.vz * t - b.z]; };
      if (a.key === 'X') { const o = mate(m, dir, .65); if (o) { const [x, z] = to(o, 1); dir = Math.atan2(z, x); v = clamp(rollFor(hyp(x, z), 6.5 + 3 * p), 8, 27); } else v = 10 + 15 * p; up = .25; }
      else if (a.key === 'S') { const o = mate(m, dir, .8); let d = 14 + 26 * p; if (o) { const fx = Math.cos(o.face), fz = Math.sin(o.face), [x, z] = to(o, 1), q = 4 + 9 * p; dir = Math.atan2(z + fz * q, x + fx * q); d = hyp(x + fx * q, z + fz * q); } if (mod) { const s = lobFor(d * .86, .62); v = s * Math.cos(.62); up = s * Math.sin(.62); } else { v = clamp(rollFor(d, 4.5), 9, 28); up = .25; } }
      else if (a.key === 'O') { const o = mate(m, dir, .5); let d = 14 + 38 * p; if (o) { const [x, z] = to(o, 1.5), e = hyp(x, z); if (Math.abs(e - d) < 14) { d = e; dir = Math.atan2(z, x); } } const th = .68, s = lobFor(d * .94, th); v = s * Math.cos(th); up = s * Math.sin(th); }
      else {
        const s = m.team ? -1 : 1, gx = s * L, dx = gx - b.x, mid = Math.atan2(-b.z, dx), dist = hyp(dx, b.z), aim = Math.abs(wrap(dir - mid)) < 1.25 && dist < 48; let tz = b.z, ty = .35 + 2.5 * p * p;
        if (aim) { tz = clamp((Math.abs(m.az) > .2 ? m.az : clamp(b.z / 14, -.5, .5)) * 3.15, -3.15, 3.15); dir = Math.atan2(tz - b.z, dx); }
        const d = aim ? hyp(dx, tz - b.z) : 30; v = 18 + 14 * p;
        if (mod) { const th = .8, s2 = lobFor(Math.max(6, d * (.8 + .25 * p)), th); v = s2 * Math.cos(th); up = s2 * Math.sin(th); }
        else { if (run) { v *= .86; const side = Math.sign(tz - b.z) || 1; spin = -side * .3; } const T = (Math.exp(AIR * d) - 1) / (AIR * v); up = (ty - b.y) / T + G * T / 2 * (1 + AIR * d / 6); if (spin) dir -= spin * T / 2; }
      }
      Object.assign(b, { vx: Math.cos(dir) * v, vz: Math.sin(dir) * v, vy: up, spin, own: 0, last: m.id }); m.cool = .38; m.kick = KICK; m.act = null; say('kick', { id: m.id, key: a.key, v: hyp(v, up) });
    }

    /* Percepatan tidak pernah melompat: analog dihaluskan sangat singkat, lalu percepatan mengejar target.
       Terasa langsung bergerak, tetapi berangkat, berbelok, dan berhentinya mengalir. */
    function walk(m, h) {
      const has = b.own === m.id, q = 1 - Math.exp(-h / .022); m.sx += (m.ax - m.sx) * q; m.sz += (m.az - m.sz) * q; const on = hyp(m.ax, m.az) > .01, top = (m.run ? RUN : JOG) * (has ? .93 : 1), ex = m.sx * top - m.vx, ez = m.sz * top - m.vz, sp0 = hyp(m.vx, m.vz);
      let wx = ex * 9.5, wz = ez * 9.5; const w = hyp(wx, wz), turn = on && sp0 > 1 && (m.vx * m.sx + m.vz * m.sz) < .7 * sp0 * hyp(m.sx, m.sz), lim = turn ? 27 : on ? 21 - sp0 : 24; if (w > lim) { wx *= lim / w; wz *= lim / w; } const j = 1 - Math.exp(-h / .032); m.gx += (wx - m.gx) * j; m.gz += (wz - m.gz) * j; m.vx += m.gx * h; m.vz += m.gz * h; if (!on && hyp(m.vx, m.vz) < .04) m.vx = m.vz = m.gx = m.gz = 0;
      const sp = hyp(m.vx, m.vz); { const aim = on ? sp > 1.5 ? Math.atan2(m.vz * .6 + m.sz * sp * .4, m.vx * .6 + m.sx * sp * .4) : Math.atan2(m.sz, m.sx) : m.face, e = wrap(aim - m.face), k = 15; m.spin += (k * k * e - 2 * k * m.spin) * h; m.spin = clamp(m.spin, -13, 13); m.face = wrap(m.face + m.spin * h); }
      m.x = clamp(m.x + m.vx * h, -L - 3, L + 3); m.z = clamp(m.z + m.vz * h, -W - 2.5, W + 2.5); m.ph += sp * h / (1.1 + .37 * sp); m.cool = Math.max(0, m.cool - h); m.kick = Math.max(0, m.kick - h);
      if (m.act) { const a = m.act; a.age += h; if (a.pow === null && a.age >= FULL) { a.pow = 1; a.off = a.age; } if (a.pow !== null) { if (has && a.age >= .1 && a.age - a.off >= .03) strike(m); else if (!has && (a.left -= h) <= 0) m.act = null; } }
    }
    function touch() {
      const own = man(b.own); let best = null, near = 9;
      for (const m of g.men) { if (m === own || m.cool) continue; const fx = m.x + Math.cos(m.face) * .35, fz = m.z + Math.sin(m.face) * .35, d = hyp(b.x - fx, b.z - fz); if (b.y > .9 || d >= near) continue; if (own) { if (own.team === m.team || !(m.act && m.act.key === 'X') || d > 1.35) continue; } else if (d > .85) continue; best = m; near = d; }
      if (!best) return; if (own) { own.cool = .45; best.act = null; say('steal', { id: best.id }); }
      const rel = hyp(b.vx - best.vx, b.vz - best.vz); if (rel > 21) { b.vx = b.vx * .25 + best.vx; b.vz = b.vz * .25 + best.vz; b.vy = Math.abs(b.vy) * .3; best.cool = .12; say('touch', { v: rel }); return; } if (!own && rel > 4) say('touch', { v: rel }); b.own = b.last = best.id; b.spin = 0; best.lead = hyp(b.x - best.x, b.z - best.z) > .25 ? Math.atan2(b.z - best.z, b.x - best.x) : best.face;
    }
    // Bola digiring dengan dorongan kaki kanan tiap satu putaran langkah. Pegas teredam membuat kecepatannya selalu bersambung.
    function carry(m, h) {
      const sp = hyp(m.vx, m.vz), e = wrap(m.face - m.lead), ahead = .43 + sp * .045 + sp * (m.run ? .06 : .035) * (.5 - .5 * Math.cos((m.ph + .63) * 2 * Math.PI)), k = 19; m.lead = wrap(m.lead + clamp(e * 16, -14, 14) * h); const tx = m.x + Math.cos(m.lead) * ahead, tz = m.z + Math.sin(m.lead) * ahead; if (hyp(tx - b.x, tz - b.z) > 2.2) { b.own = 0; return; }
      let gx = k * k * (tx - b.x) + 2 * k * (m.vx - b.vx), gz = k * k * (tz - b.z) + 2 * k * (m.vz - b.vz); const g2 = hyp(gx, gz); if (g2 > 260) { gx *= 260 / g2; gz *= 260 / g2; } b.vx += gx * h; b.vz += gz * h; b.x += b.vx * h; b.z += b.vz * h; if (b.y > RB + .01 || b.vy > 0) { b.vy = Math.min(b.vy, 1) - 26 * h; b.y = Math.max(RB, b.y + b.vy * h); } else { b.y = RB; b.vy = 0; }
    }
    function bar(px, py, cx, cy, vx, vy) { const dx = px - cx, dy = py - cy, d = hyp(dx, dy), R = RB + .06; if (d >= R || d < 1e-6) return null; const nx = dx / d, ny = dy / d, q = vx * nx + vy * ny; return [cx + nx * R, cy + ny * R, q < 0 ? vx - 1.65 * q * nx : vx, q < 0 ? vy - 1.65 * q * ny : vy, q < -2]; }
    function fly(h) {
      if (b.y > RB + .004 || b.vy > 0) { const k = AIR * hyp(b.vx, b.vy, b.vz) * h; b.vx -= b.vx * k; b.vz -= b.vz * k; b.vy -= b.vy * k + G * h; if (b.spin) { const c = Math.cos(b.spin * h), s = Math.sin(b.spin * h), x = b.vx; b.vx = x * c - b.vz * s; b.vz = x * s + b.vz * c; } }
      else { const v = hyp(b.vx, b.vz), q = v ? Math.max(0, 1 - slow(v) * h / v) : 0; b.vx *= q; b.vz *= q; b.spin = 0; }
      const was = Math.abs(b.x); b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; if (b.y < RB) { b.y = RB; if (b.vy < -1) { if (b.vy < -2.5) say('bounce', { v: -b.vy }); b.vy *= -.6; b.vx *= .84; b.vz *= .84; b.spin *= .4; } else b.vy = 0; }
      const s = Math.sign(b.x) || 1, ax = s * b.x; let q;
      if (ax > L - .3 && ax < L + .3 && b.y < GH + .3) { for (const pz of [-GW - .06, GW + .06]) if (b.y < GH + .06 && (q = bar(b.x, b.z, s * L, pz, b.vx, b.vz))) { [b.x, b.z, b.vx, b.vz] = q; if (q[4]) say('post', {}); } if (Math.abs(b.z) < GW + .1 && (q = bar(b.x, b.y, s * L, GH + .06, b.vx, b.vy))) { [b.x, b.y, b.vx, b.vy] = q; if (q[4]) say('post', {}); } }
      if (ax > L + RB) {
        const inside = Math.abs(b.z) < GW && b.y < GH; if (!g.wait && inside && was <= L + RB + .3) { const t = b.x > 0 ? 0 : 1; g.score[t]++; g.wait = 2.4; g.goal = true; say('goal', { team: t, id: b.last }); }
        if (g.goal) { if (ax > L + DEEP) { b.x = s * (L + DEEP); b.vx *= -.12; b.vz *= .4; } if (Math.abs(b.z) > GW - RB) { b.z = Math.sign(b.z) * (GW - RB); b.vz *= -.12; } if (b.y > GH - RB) { b.y = GH - RB; b.vy = Math.min(0, b.vy); } }
      }
      if (!g.wait && (Math.abs(b.x) > L + RB || Math.abs(b.z) > W + RB)) { g.wait = .8; say('out', {}); }
    }
    g.step = () => {
      const h = STEP; g.t += h; for (const m of g.men) walk(m, h);
      for (let i = 0; i < g.men.length; i++) for (let j = i + 1; j < g.men.length; j++) { const p = g.men[i], q = g.men[j], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < .7) { const k = d > .001 ? (.7 - d) / 2 / d : 0, ux = k ? dx * k : .35, uz = dz * k; p.x -= ux; p.z -= uz; q.x += ux; q.z += uz; } }
      if (!g.goal) touch(); const own = man(b.own); if (own) { carry(own, h); if (!g.wait && (Math.abs(b.x) > L + RB || Math.abs(b.z) > W + RB)) { b.own = 0; own.cool = .9; } } else { b.own = 0; for (let i = 0; i < 4; i++) fly(h / 4); }
      if (g.wait && (g.wait -= h) <= 0) { const c = g.goal; g.wait = 0; g.goal = false; Object.assign(b, { x: c ? 0 : clamp(b.x, -L + 1.5, L - 1.5), z: c ? 0 : clamp(b.z, -W + 1.5, W - 1.5), y: RB, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }); say('back', {}); }
    };
    return g;
  }
  return { create, L, W, RB, GW, GH, DEEP, STEP, FULL, JOG, RUN, KICK };
})();
if (typeof module !== 'undefined') module.exports = BOLA;
