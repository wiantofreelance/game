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
    const g = { t: 0, men: [], score: [0, 0], ev: [], wait: 0, goal: false, users: new Map(), mind: null, shot: 0, ball: { x: 0, y: RB, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, own: 0, last: 0 } }, b = g.ball, man = id => g.men.find(m => m.id === id), ctl = id => { const u = g.users.get(id); return man(u ? u.man : id); };
    const say = (k, o) => { g.ev.push({ k, ...o }); if (g.ev.length > 60) g.ev.shift(); };
    g.add = (id, team) => { if (man(id)) return man(id); const n = g.men.filter(m => m.team === team).length, s = team ? 1 : -1, m = { id, team, x: s * 6, z: n * 5, vx: 0, vz: 0, face: team ? Math.PI : 0, ax: 0, az: 0, run: false, mod: false, act: null, cool: 0, kick: 0, ph: 0, ux: 0, uz: 0, urun: false, umod: false, ai: false, gk: false, held: false, dive: null, eye: null, sx: 0, sz: 0, gx: 0, gz: 0, spin: 0, lead: team ? Math.PI : 0 }; g.men.push(m); return m; };
    g.remove = id => { g.men = g.men.filter(m => m.id !== id); if (b.own === id) b.own = 0; };
    g.stick = (id, x, z, run, mod) => { const m = ctl(id); if (!m) return; const l = hyp(x, z), q = l < .12 ? 0 : Math.min(1, (l - .12) / .8) / l; m.ux = x * q; m.uz = z * q; m.urun = run; m.umod = mod; };
    g.down = (id, key) => { const m = ctl(id); if (m && key === 'L1' && g.mind && b.own !== m.id) g.mind.swap(id); if (m && 'XOKS'.includes(key)) m.act = { key, age: 0, pow: null, left: .45, mod: m.umod, run: m.urun }; };
    g.up = (id, key, hold) => { const m = ctl(id), a = m && m.act; if (a && a.key === key && a.pow === null) { a.pow = clamp(hold / FULL, 0, 1); a.off = a.age; } };
    g.reset = () => { Object.assign(b, { x: 0, y: RB, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }); g.wait = 0; g.goal = false; if (g.mind) g.mind.kickoff(); };

    // Rekan yang paling sesuai dengan arah analog
    function mate(m, dir, wide) { let best = null, cost = 1e9; for (const o of g.men) if (o !== m && o.team === m.team) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), off = Math.abs(wrap(Math.atan2(dz, dx) - dir)); if (d > 3 && off < wide && off * 30 + d * .3 + (o.gk ? 14 : 0) < cost) { cost = off * 30 + d * .3 + (o.gk ? 14 : 0); best = o; } } return best; }
    function strike(m, head) {
      const a = m.act, p = a.pow, run = a.run || m.run, mod = a.mod || m.mod; let dir = hyp(m.ax, m.az) > .25 ? Math.atan2(m.az, m.ax) : m.face, v = 0, up = 0, spin = 0, got = null; const need = o => (got = o);
      const to = (o, lead) => { const d = hyp(o.x - b.x, o.z - b.z), t = d / 14 * lead; return [o.x + o.vx * t - b.x, o.z + o.vz * t - b.z]; };
      if (a.key === 'X') { const o = need(mate(m, dir, .6) || mate(m, dir, 1.15)); if (o) { const [x, z] = to(o, 1); dir = Math.atan2(z, x); v = clamp(rollFor(hyp(x, z), 6.5 + 3 * p), 8, 27); } else v = 10 + 15 * p; up = .25; }
      else if (a.key === 'S') { const o = need(mate(m, dir, .8) || mate(m, dir, 1.2)); let d = 14 + 26 * p; if (o) { const fx = Math.cos(o.face), fz = Math.sin(o.face), [x, z] = to(o, 1), q = 4 + 9 * p; dir = Math.atan2(z + fz * q, x + fx * q); d = hyp(x + fx * q, z + fz * q); } if (mod) { const s = lobFor(d * .86, .62); v = s * Math.cos(.62); up = s * Math.sin(.62); } else { v = clamp(rollFor(d, 4.5), 9, 28); up = .25; } }
      else if (a.key === 'O') { const o = need(mate(m, dir, .5)); let d = 14 + 38 * p; if (o) { const [x, z] = to(o, 1.5), e = hyp(x, z); if (Math.abs(e - d) < 14) { d = e; dir = Math.atan2(z, x); } } const th = .68, s = lobFor(d * .94, th); v = s * Math.cos(th); up = s * Math.sin(th); }
      else {
        const s = m.team ? -1 : 1, gx = s * L, dx = gx - b.x, mid = Math.atan2(-b.z, dx), dist = hyp(dx, b.z), aim = Math.abs(wrap(dir - mid)) < 1.25 && dist < 48; let tz = b.z, ty = .35 + 2.5 * p * p;
        if (aim) { tz = clamp((Math.abs(m.az) > .2 ? m.az : clamp(b.z / 14, -.5, .5)) * 3.15, -3.15, 3.15); dir = Math.atan2(tz - b.z, dx); }
        const d = aim ? hyp(dx, tz - b.z) : 30; v = head ? 13 + 6 * p : 18 + 14 * p; if (head) ty = .3 + 1.3 * p;
        if (mod) { const th = .8, s2 = lobFor(Math.max(6, d * (.8 + .25 * p)), th); v = s2 * Math.cos(th); up = s2 * Math.sin(th); }
        else { if (run) { v *= .86; const side = Math.sign(tz - b.z) || 1; spin = -side * .3; } const T = (Math.exp(AIR * d) - 1) / (AIR * v); up = (ty - b.y) / T + G * T / 2 * (1 + AIR * d / 6); if (spin) dir -= spin * T / 2; }
      }
      Object.assign(b, { vx: Math.cos(dir) * v, vz: Math.sin(dir) * v, vy: up, spin, own: 0, last: m.id }); m.cool = .38; m.held = false; if (head) m.nod = .3; else m.kick = KICK; m.act = null; g.shot++; say('kick', { id: m.id, key: a.key, v: hyp(v, up) }); if (g.mind) g.mind.kicked(m, got, a);
    }

    /* Percepatan tidak pernah melompat: analog dihaluskan sangat singkat, lalu percepatan mengejar target.
       Terasa langsung bergerak, tetapi berangkat, berbelok, dan berhentinya mengalir. */
    function walk(m, h) {
      m.nod = Math.max(0, (m.nod || 0) - h); if (!m.ai) { m.ax = m.held ? 0 : m.ux; m.az = m.held ? 0 : m.uz; m.run = m.urun; m.mod = m.umod; }
      if (m.dive) { const d = m.dive; d.t += h; const e = 1 - Math.exp(-h / (d.t < d.fly ? .05 : .11)); m.vx -= m.vx * e; m.vz += ((d.t < d.fly ? d.dir * d.v : 0) - m.vz) * e; m.gx = m.gz = m.sx = m.sz = 0; m.x += m.vx * h; m.z += m.vz * h; m.cool = Math.max(0, m.cool - h); if (d.t > 1.15) m.dive = null; return; }
      const has = b.own === m.id, q = 1 - Math.exp(-h / .022); m.sx += (m.ax - m.sx) * q; m.sz += (m.az - m.sz) * q; const on = hyp(m.ax, m.az) > .01, top = (m.run ? RUN : JOG) * (has ? .93 : 1), ex = m.sx * top - m.vx, ez = m.sz * top - m.vz, sp0 = hyp(m.vx, m.vz);
      let wx = ex * 9.5, wz = ez * 9.5; const w = hyp(wx, wz), turn = on && sp0 > 1 && (m.vx * m.sx + m.vz * m.sz) < .7 * sp0 * hyp(m.sx, m.sz), lim = turn ? has ? 24 : 27 : on ? 21 - sp0 : 24; if (w > lim) { wx *= lim / w; wz *= lim / w; } const j = 1 - Math.exp(-h / .032); m.gx += (wx - m.gx) * j; m.gz += (wz - m.gz) * j; m.vx += m.gx * h; m.vz += m.gz * h; if (!on && hyp(m.vx, m.vz) < .04) m.vx = m.vz = m.gx = m.gz = 0;
      const sp = hyp(m.vx, m.vz); { const aim = m.eye !== null ? m.eye : m.held ? hyp(m.ux, m.uz) > .25 ? Math.atan2(m.uz, m.ux) : m.face : on ? sp > 1.5 ? Math.atan2(m.vz * .5 + m.sz * sp * .5, m.vx * .5 + m.sx * sp * .5) : Math.atan2(m.sz, m.sx) : m.face, e = wrap(aim - m.face), k = 18; m.spin += (k * k * e - 2 * k * m.spin) * h; m.spin = clamp(m.spin, -13, 13); m.face = wrap(m.face + m.spin * h); }
      m.x = clamp(m.x + m.vx * h, -L - 3, L + 3); m.z = clamp(m.z + m.vz * h, -W - 2.5, W + 2.5); m.ph += sp * h / (1.1 + .37 * sp); m.cool = Math.max(0, m.cool - h); m.kick = Math.max(0, m.kick - h);
      if (m.act) { const a = m.act; a.age += h; if (a.pow === null && a.age >= FULL) { a.pow = 1; a.off = a.age; } if (a.pow !== null) { if (has && a.age >= .1 && a.age - a.off >= .03) strike(m); else if (!has) { if (!b.own && !m.cool && b.y > .75 && b.y < 2.35 && hyp(b.x - m.x, b.z - m.z) < .95 && a.age > .05) strike(m, b.y > 1.35); else if (!(g.pass && g.pass.to === m.id && a.age < 1.6) && (a.left -= h) <= 0) m.act = null; } } }
    }
    function touch() {
      const own = man(b.own); let best = null, near = 9;
      for (const m of g.men) { if (m === own || m.cool || m.dive) continue; const box = m.gk && Math.abs(b.x) > L - 16.5 && Math.abs(b.z) < 20 && b.x * (m.team ? 1 : -1) > 0; const fx = m.x + Math.cos(m.face) * .35, fz = m.z + Math.sin(m.face) * .35, d = hyp(b.x - fx, b.z - fz); if (b.y > (box ? 2.3 : 1.3) || d >= near) continue; if (own) { if (own.held || own.team === m.team) continue; if (box ? d > .8 : !(m.act && m.act.key === 'X') || d > 1.35) continue; } else if (d > (box ? 1 : .85)) continue; best = m; near = d; }
      if (!best) return; if (own) { own.cool = .45; best.act = null; say('steal', { id: best.id }); }
      const rel = hyp(b.vx - best.vx, b.vz - best.vz); if (rel > 21 && !best.gk) { b.vx = b.vx * .25 + best.vx; b.vz = b.vz * .25 + best.vz; b.vy = Math.abs(b.vy) * .3; best.cool = .12; say('touch', { v: rel }); return; } if (!own && rel > 4) say('touch', { v: rel }); b.own = b.last = best.id; b.spin = 0; best.held = best.gk && Math.abs(b.x) > L - 16.5 && Math.abs(b.z) < 20; if (best.held) say('catch', { id: best.id }); if (g.mind) g.mind.took(best, own); best.lead = hyp(b.x - best.x, b.z - best.z) > .25 ? Math.atan2(b.z - best.z, b.x - best.x) : best.face;
    }
    /* Giringan. Lurus: bola didorong ke depan seirama kaki kanan. Belok: makin tajam beloknya, makin dekat bola ditarik ke kaki,
       digeser lewat sisi dalam, lalu didorong lagi ke arah baru. Arahnya mengikuti analog, bukan menunggu badan selesai berputar. */
    function carry(m, h) {
      if (m.held) { const k = 26, x = m.x + Math.cos(m.face) * .36, z = m.z + Math.sin(m.face) * .36; b.vx += (k * k * (x - b.x) + 2 * k * (m.vx - b.vx)) * h; b.vz += (k * k * (z - b.z) + 2 * k * (m.vz - b.vz)) * h; b.vy += (k * k * (1.14 - b.y) - 2 * k * b.vy) * h; b.x += b.vx * h; b.y = Math.max(RB, b.y + b.vy * h); b.z += b.vz * h; return; }
      const sp = hyp(m.vx, m.vz), ss = hyp(m.sx, m.sz), wx = (sp > .4 ? m.vx * .45 / sp * Math.min(1, sp / 3) : 0) + (ss > .15 ? m.sx / ss * .7 : 0), wz = (sp > .4 ? m.vz * .45 / sp * Math.min(1, sp / 3) : 0) + (ss > .15 ? m.sz / ss * .7 : 0), want = ss > .15 || sp > .8 ? Math.atan2(wz, wx) : m.face;
      const e = wrap(want - m.lead), off = Math.abs(e), sharp = clamp((off - .3) / .9, 0, 1), far = .43 + sp * .045 + sp * (m.run ? .06 : .035) * (.5 - .5 * Math.cos((m.ph + .63) * 2 * Math.PI)), goal = far + (.4 - far) * sharp; m.reach = m.reach || .5; m.reach += (goal - m.reach) * (1 - Math.exp(-h / (goal < m.reach ? .035 : .1)));
      const rate = clamp(e * 20, -1, 1) * Math.min(off * 20, clamp(5.2 / m.reach, 6, 12.5)); m.turn = (m.turn || 0) + (rate - (m.turn || 0)) * (1 - Math.exp(-h / .018)); m.lead = wrap(m.lead + m.turn * h); if (off > .9 && !m.cut) { m.cut = true; say('touch', { v: 6 }); } else if (off < .3) m.cut = false;
      const k = 24, tx = m.x + Math.cos(m.lead) * m.reach, tz = m.z + Math.sin(m.lead) * m.reach, tvx = m.vx - Math.sin(m.lead) * m.turn * m.reach, tvz = m.vz + Math.cos(m.lead) * m.turn * m.reach; if (hyp(tx - b.x, tz - b.z) > 2.2) { b.own = 0; return; }
      let gx = k * k * (tx - b.x) + 2 * k * (tvx - b.vx), gz = k * k * (tz - b.z) + 2 * k * (tvz - b.vz); const g2 = hyp(gx, gz); if (g2 > 150) { gx *= 150 / g2; gz *= 150 / g2; } b.vx += gx * h; b.vz += gz * h; b.x += b.vx * h; b.z += b.vz * h; if (b.y > RB + .01 || b.vy > 0) { b.vy = Math.min(b.vy, 1) - 26 * h; b.y = Math.max(RB, b.y + b.vy * h); } else { b.y = RB; b.vy = 0; }
    }
    // Kiper menepis atau menangkap: jarak bola ke garis tubuhnya, dari kaki sampai ujung tangan, juga saat terbang
    function save() {
      for (const m of g.men) {
        if (!m.gk || m.cool || Math.abs(b.x - m.x) > .34 || b.vx * (m.team ? 1 : -1) < 4) continue; const d = m.dive; let a = 0, lift = 0, top = 2; if (d) { const q = clamp(d.t / .46, 0, 1); a = d.dir * 1.32 * q * q * (3 - 2 * q); lift = Math.max(0, Math.sin(clamp(d.t / .75, 0, 1) * Math.PI)) * clamp(d.y * .8 - .1, .05, 1.35); }
        const dz = b.z - m.z, dy = b.y - lift, sn = Math.sin(a), cs = Math.cos(a), l = clamp(dz * sn + dy * cs, .15, top), gap = hyp(dz - l * sn, dy - l * cs); if (gap > (d ? .24 : .6)) continue;
        const v = hyp(b.vx, b.vy, b.vz), s = m.team ? 1 : -1; b.last = m.id; m.cool = .3; if (!d && v < 23 && gap < .36 || d && v < 17 && gap < .16) { b.own = m.id; m.held = true; b.vx *= .2; b.vz *= .2; b.vy *= .2; say('catch', { id: m.id }); if (g.mind) g.mind.took(m, null); return; }
        const side = d ? d.dir : Math.sign(dz) || 1, soft = .12 + g.rnd() * .2; b.vx = -s * (1.5 + v * soft); b.vz = b.vz * .25 + side * (3 + g.rnd() * 5); b.vy = Math.abs(b.vy) * .3 + 1 + g.rnd() * 2.5; b.spin = 0; m.cool = .7; g.shot++; say('save', { id: m.id, v }); if (g.mind) g.mind.loose(); return;
      }
    }
    function bar(px, py, cx, cy, vx, vy) { const dx = px - cx, dy = py - cy, d = hyp(dx, dy), R = RB + .06; if (d >= R || d < 1e-6) return null; const nx = dx / d, ny = dy / d, q = vx * nx + vy * ny; return [cx + nx * R, cy + ny * R, q < 0 ? vx - 1.65 * q * nx : vx, q < 0 ? vy - 1.65 * q * ny : vy, q < -2]; }
    function fly(h) {
      if (b.y > RB + .004 || b.vy > 0) { const k = AIR * hyp(b.vx, b.vy, b.vz) * h; b.vx -= b.vx * k; b.vz -= b.vz * k; b.vy -= b.vy * k + G * h; if (b.spin) { const c = Math.cos(b.spin * h), s = Math.sin(b.spin * h), x = b.vx; b.vx = x * c - b.vz * s; b.vz = x * s + b.vz * c; } }
      else { const v = hyp(b.vx, b.vz), q = v ? Math.max(0, 1 - slow(v) * h / v) : 0; b.vx *= q; b.vz *= q; b.spin = 0; }
      save(); if (b.own) return; const was = Math.abs(b.x); b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; if (b.y < RB) { b.y = RB; if (b.vy < -1) { if (b.vy < -2.5) say('bounce', { v: -b.vy }); b.vy *= -.6; b.vx *= .84; b.vz *= .84; b.spin *= .4; } else b.vy = 0; }
      const s = Math.sign(b.x) || 1, ax = s * b.x; let q;
      if (ax > L - .3 && ax < L + .3 && b.y < GH + .3) { for (const pz of [-GW - .06, GW + .06]) if (b.y < GH + .06 && (q = bar(b.x, b.z, s * L, pz, b.vx, b.vz))) { [b.x, b.z, b.vx, b.vz] = q; if (q[4]) say('post', {}); } if (Math.abs(b.z) < GW + .1 && (q = bar(b.x, b.y, s * L, GH + .06, b.vx, b.vy))) { [b.x, b.y, b.vx, b.vy] = q; if (q[4]) say('post', {}); } }
      if (ax > L + RB) {
        const inside = Math.abs(b.z) < GW && b.y < GH; if (!g.wait && inside && was <= L + RB + .3) { const t = b.x > 0 ? 0 : 1; g.score[t]++; g.wait = 2.4; g.goal = true; say('goal', { team: t, id: b.last }); }
        if (g.goal) { if (ax > L + DEEP) { b.x = s * (L + DEEP); b.vx *= -.12; b.vz *= .4; } if (Math.abs(b.z) > GW - RB) { b.z = Math.sign(b.z) * (GW - RB); b.vz *= -.12; } if (b.y > GH - RB) { b.y = GH - RB; b.vy = Math.min(0, b.vy); } }
      }
      if (!g.wait && (Math.abs(b.x) > L + RB || Math.abs(b.z) > W + RB)) { g.wait = .8; say('out', {}); }
    }
    g.step = () => {
      const h = STEP; g.t += h; if (g.mind) g.mind.before(h); for (const m of g.men) walk(m, h);
      for (let i = 0; i < g.men.length; i++) for (let j = i + 1; j < g.men.length; j++) { const p = g.men[i], q = g.men[j], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < .7) { const k = d > .001 ? (.7 - d) / 2 / d : 0, ux = k ? dx * k : .35, uz = dz * k; p.x -= ux; p.z -= uz; q.x += ux; q.z += uz; } }
      if (!g.goal) touch(); const own = man(b.own); if (own) { carry(own, h); if (!g.wait && !own.held && (Math.abs(b.x) > L + RB || Math.abs(b.z) > W + RB)) { b.own = 0; own.cool = .9; } } else { b.own = 0; for (let i = 0; i < 4 && !b.own; i++) fly(h / 4); }
      if (g.wait && (g.wait -= h) <= 0) { const c = g.goal; g.wait = 0; g.goal = false; if (g.mind) g.mind.restart(c); else Object.assign(b, { x: c ? 0 : clamp(b.x, -L + 1.5, L - 1.5), z: c ? 0 : clamp(b.z, -W + 1.5, W - 1.5), y: RB, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }); say('back', {}); }
    };
    let sd = 1 + Math.floor(Math.random() * 1e9); g.seed = n => { sd = n; }; g.rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; Object.assign(g, { say, man });
    return g;
  }
  return { create, rollFor, lobFor, slow, AIR, G, hyp, clamp, wrap, L, W, RB, GW, GH, DEEP, STEP, FULL, JOG, RUN, KICK };
})();
if (typeof module !== 'undefined') module.exports = BOLA;
