/* Otak rekan tim dan kiper, tidak menyentuh layar. Tim 0 lengkap 11 orang, tim 1 baru kiper.
   Pemain yang dikendalikan orang otomatis pindah ke penerima operan, dan dibantu sedikit mengejar bola yang datang. */
const TIM = (() => {
  'use strict';
  const { L, W, RB, GW, GH, hyp, clamp, wrap, lobFor, slow, AIR, G } = typeof BOLA === 'undefined' ? require('./bola.js') : BOLA;
  // [jarak dari bola saat menyerang, sisi lapangan, batas maju, posisi x saat kickoff]
  const ROLE = [null, [-9, -24, 30, -24], [-20, -8, 4, -30], [-20, 8, 4, -30], [-9, 24, 30, -24], [-9, 0, 27, -18], [5, -12, 38, -11], [5, 12, 38, -11], [15, -25, 46, -3], [17, 0, 45, -.9], [15, 25, 46, -3]], DT = .08;

  function install(g) {
    const b = g.ball, M = g.mind = {}; let tick = 0, path = [], att = 1; g.pass = null; const users = () => [...g.users.values()], userOf = m => users().find(u => u.man === m.id), side = m => m.team ? 1 : -1, fresh = { vx: 0, vz: 0, gx: 0, gz: 0, sx: 0, sz: 0, spin: 0, turn: 0, act: null, dive: null, held: false, cool: 0 };
    for (let i = 0; i < 11; i++) { const m = g.add(1000 + i, 0); m.ai = true; m.role = i; m.gk = !i; m.dash = 0; } const rival = g.add(1100, 1); rival.ai = rival.gk = true;
    M.kickoff = () => { for (const m of g.men) { Object.assign(m, fresh, m.gk ? { x: side(m) * (L - 2), z: 0, face: m.team ? Math.PI : 0 } : m.role ? { x: ROLE[m.role][3], z: ROLE[m.role][1] * .8, face: 0 } : { x: 12, z: 0, face: Math.PI }); m.lead = m.face; } g.pass = null; Object.assign(b, { x: 0, y: RB, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }); let n = 9; for (const u of users()) if (!u.team) { give(u, g.man(1000 + n)); if (n === 9) { b.x = .1; b.own = b.last = u.man; } n = n === 9 ? 7 : n - 1; } };

    // ---- siapa mengendalikan siapa ----
    function give(u, m) { const o = g.man(u.man); if (!m || o === m || userOf(m)) return; if (o) { Object.assign(m, { ux: o.ux, uz: o.uz, urun: o.urun, umod: o.umod }); Object.assign(o, { ai: true, ux: 0, uz: 0, act: null, eye: null }); } m.ai = false; m.eye = null; u.man = m.id; u.at = g.t; }
    g.join = (id, team) => { if (g.users.has(id)) g.leave(id); const u = { id, team, man: 0, at: 0 }; if (team) { const m = g.add(2000 + id, 1); m.x = 10; m.z = 6; g.users.set(id, u); u.man = m.id; } else { const free = g.men.filter(m => !m.team && m.ai && !m.gk); if (!free.length) return; g.users.set(id, u); give(u, free.sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0]); } };
    g.leave = id => { const u = g.users.get(id); if (!u) return; g.users.delete(id); if (u.team) g.remove(u.man); else { const m = g.man(u.man); if (m) Object.assign(m, { ai: true, ux: 0, uz: 0, act: null }); } };
    M.swap = id => { const u = g.users.get(id); if (!u || u.team) return; const c = g.men.filter(m => !m.team && m.ai && (!m.gk || m.held) && !(m.id === u.prev && g.t - u.at < .9)).map(m => [m, b.own ? hyp(m.x - b.x, m.z - b.z) : meet(m).t * 7]).sort((p, q) => p[1] - q[1]); if (c.length) { u.prev = u.man; give(u, c[0][0]); } };
    const nearUser = m => users().filter(u => u.team === m.team).sort((p, q) => { const d = u => { const o = g.man(u.man); return hyp(o.x - m.x, o.z - m.z) - (g.pass && g.pass.by === u.id ? 1e3 : 0); }; return d(p) - d(q); })[0];

    // ---- bola bebas: lintasan ke depan dan titik temu tercepat ----
    function look() { path = []; let { x, y, z, vx, vy, vz } = b; for (let i = 0; i <= 42; i++) { path.push([x, y, z]); for (let k = 0; k < 4; k++) { const h = DT / 4; if (y > RB + .01 || vy > 0) { const q = AIR * hyp(vx, vy, vz) * h; vx -= vx * q; vz -= vz * q; vy -= vy * q + G * h; } else { const v = hyp(vx, vz), q = v ? Math.max(0, 1 - slow(v) * h / v) : 0; vx *= q; vz *= q; } x += vx * h; y += vy * h; z += vz * h; if (y < RB) { y = RB; vy = vy < -1 ? -vy * .6 : 0; if (vy) { vx *= .84; vz *= .84; } } } } }
    const meet = m => { for (let i = 0; i < path.length; i++) { const [x, y, z] = path[i]; if (y > 1.25) continue; const d = hyp(x - m.x, z - m.z) - .45; if (d <= 7 * Math.max(0, i * DT - .1)) return { t: i * DT, x, z }; } const p = path[path.length - 1] || [b.x, 0, b.z]; return { t: 4 + hyp(p[0] - m.x, p[2] - m.z) / 7, x: p[0], z: p[2] }; };
    const first = (team, skip) => { let best = null, t = 1e9; for (const m of g.men) if (m.team === team && !m.gk && m !== skip) { const q = meet(m).t; if (q < t) { t = q; best = m; } } return [best, t]; };
    M.kicked = (m, got, a) => { const u = userOf(m); g.pass = null; if (a.key === 'K') return; look(); const o = got || first(m.team, m)[0]; if (!o || o === m) return; g.pass = { to: o.id, t: 0, by: u ? u.id : 0 }; if (a.mod && a.key === 'X') m.dash = 1.7; if (u && !u.team) give(u, o); };
    M.took = m => { g.pass = null; if (m.ai && !m.team) { const u = nearUser(m); if (u) give(u, m); } if (m.held) m.wait = m.team ? 1.3 : 6; };
    M.loose = () => { g.pass = null; look(); };
    const catchUp = (m, r) => { const dx = r.x - m.x, dz = r.z - m.z, d = hyp(dx, dz), need = d / Math.max(.15, r.t); return d < .18 ? [0, 0, false] : [dx / d * clamp(need / 5.2, .25, 1), dz / d * clamp(need / 5.2, .25, 1), need > 5.3]; };

    // ---- rekan tim ----
    function plan(m, chaser) {
      const own = g.man(b.own), c = ROLE[m.role]; let run = false, tx, tz;
      if (m === chaser) { if (own) { const s = .7; tx = b.x - s; tz = b.z; if (own.team && hyp(b.x - m.x, b.z - m.z) < 1.3 && g.rnd() < .05) m.act = { key: 'X', age: 0, pow: null, left: .2 }; } else { [m.ax, m.az, m.run] = catchUp(m, meet(m)); return; } }
      else {
        const wing = Math.abs(c[1]) > 20 && m.role > 7; tx = b.x + (att > .5 ? c[0] : c[0] - 8); tz = c[1] * .95 + b.z * .18; if (b.x > 27) { if (wing && c[1] * b.z < 0) { tx = 46; tz = Math.sign(c[1]) * 7; } else if (m.role === 9) { tx = 42; tz = -Math.sign(b.z || 1) * 1.5; } else if (m.role === 6 || m.role === 7) { tx = 35; tz = Math.sign(c[1]) * 9; } }
        if (m.dash > 0) { tx += 13; run = true; } tx = clamp(tx, -L + 6, c[2] + (m.dash > 0 ? 5 : 0)); tz = clamp(tz, -W + 3, W - 3);
        for (const o of g.men) if (o !== m && o.team === m.team) { const dx = m.x - o.x, dz = m.z - o.z, d = hyp(dx, dz) || 1, r = o.id === b.own ? 8 : 5; if (d < r) { tx += dx / d * (r - d) * 1.2; tz += dz / d * (r - d) * 1.2; } }
        if (own && !own.team && !own.gk && m.role > 5 && !m.dash && g.rnd() < .012) m.dash = 1.5;
      }
      const dx = tx - m.x, dz = tz - m.z, d = hyp(dx, dz); m.still = m.still ? d < 2.4 : d < .7; if (m.still) { m.ax = m.az = 0; m.run = false; m.eye = Math.atan2(b.z - m.z, b.x - m.x); return; } const v = clamp(d / 5, .3, 1); m.ax = dx / d * v; m.az = dz / d * v; m.run = run || d > 13; m.eye = null;
    }

    // ---- kiper ----
    function keeper(m) {
      const s = side(m), gx = s * L, d = hyp(b.x - gx, b.z); m.run = false; if (m.held) { m.ax = m.az = 0; m.eye = m.team ? Math.PI : 0; return; } m.eye = Math.atan2(b.z - m.z, b.x - m.x); let tx, tz, quick = 1; const own = g.man(b.own);
      if (!own && b.vx * s > 5 && (gx - b.x) * s > 0) {
        if (m.seen !== g.shot) { m.seen = g.shot; m.see = 0; m.lag = .24 + g.rnd() * .16; const far = .55 + .016 * d; m.err = (g.rnd() + g.rnd() - 1) * far; } m.see += .05; let goal = null, me = null; for (let i = 1; i < path.length; i++) { const p = path[i - 1], q = path[i], at = X => { const k = (X - p[0]) / (q[0] - p[0]); return k >= 0 && k <= 1 ? [(i - 1 + k) * DT, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k] : null; }; if (!me) me = at(m.x - s * .1); if (!goal) goal = at(gx); }
        if (goal && me && Math.abs(goal[2]) < GW + .7 && goal[1] < GH + .5) { if (m.see < m.lag) { m.ax = m.az = 0; return; } const [t, y] = me, z = me[2] + m.err * clamp(t / .7, .3, 1), dz = z - m.z, a = Math.abs(dz); if (a > .5 && t < .2 + a * .1) { m.dive = { t: 0, dir: Math.sign(dz), y: clamp(y, .1, 2), v: clamp((a - 1.35) / Math.max(.18, t), .5, 2.7), fly: .46 }; m.face = m.team ? Math.PI : 0; return; } m.ax = 0; m.az = clamp(dz * 2, -.42, .42); return; }
      }
      if (!own && Math.abs(b.x) > L - 15 && Math.abs(b.z) < 18 && b.x * s > 0) { const r = meet(m), t = first(1 - m.team)[1]; if (r.t < t - .12) { [m.ax, m.az, m.run] = catchUp(m, r); return; } }
      const out = Math.min(d < 16 ? 1.1 + (16 - d) * .32 : clamp(1.1 + (d - 16) * .11, 1.1, 7), Math.max(.6, d - 1.2)), a = Math.atan2(b.z, (gx - b.x) * s); tx = gx - s * out * Math.cos(a); tz = clamp(out * Math.sin(a), -GW, GW); if (own && own.team !== m.team && d < 15 && hyp(b.x - m.x, b.z - m.z) < 2.6) { tx = b.x; tz = b.z; } const dx = tx - m.x, dz = tz - m.z, q = hyp(dx, dz); m.ax = q < .12 ? 0 : dx / q * clamp(q * .9, .08, .85 * quick); m.az = q < .12 ? 0 : dz / q * clamp(q * .9, .08, .85 * quick);
    }
    function punt(m) { const s = side(m), d = 36 + g.rnd() * 14, z = (g.rnd() * 2 - 1) * 16, dir = Math.atan2(z - b.z, -s * d), v = lobFor(d, .66); Object.assign(b, { own: 0, last: m.id, vx: Math.cos(dir) * v * Math.cos(.66), vz: Math.sin(dir) * v * Math.cos(.66), vy: v * Math.sin(.66), spin: 0 }); m.held = false; m.cool = 1; m.kick = .42; g.shot++; g.say('kick', { id: m.id, key: 'O', v }); look(); const o = first(0)[0]; g.pass = { to: o.id, t: 0, by: 0 }; if (o.ai) { const u = nearUser(o); if (u) give(u, o); } }

    M.before = h => {
      tick++; att += ((g.man(b.last) && g.man(b.last).team ? 0 : 1) - att) * h * 2; if (!b.own && tick % 3 === 0) look(); if (g.pass && ((g.pass.t += h) > 4 || b.own)) g.pass = null;
      for (const m of g.men) { m.dash = Math.max(0, (m.dash || 0) - h); if (m.held && (m.wait -= h) <= 0) punt(m); }
      if (tick % 6 === 0) { const own = g.man(b.own); let ch = null; if (!g.wait) { if (!own) { const [m, t] = first(0); if (m && m.ai) { const near = Math.min(9, ...users().filter(u => !u.team).map(u => meet(g.man(u.man)).t)); if (!g.pass || g.pass.to === m.id ? t < near - .35 || g.pass && g.pass.to === m.id : t < near - .8) ch = m; } } else if (own.team && !own.gk) ch = g.men.filter(m => !m.team && m.ai && !m.gk).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0]; } for (const m of g.men) if (m.ai && !m.dive) m.gk ? keeper(m) : plan(m, ch); }
      for (const u of users()) { const m = g.man(u.man); if (!m) continue; u.ux = m.ux; u.uz = m.uz; m.eye = null; if (b.own || !g.pass || g.pass.to !== m.id) continue; const l = hyp(m.ux, m.uz), [ax, az, run] = catchUp(m, meet(m)), q = hyp(ax, az), away = l > .5 && q > .1 && (ax * m.ux + az * m.uz) / l / q < -.5; if (away && g.pass.t > .35) continue; const k = l > .2 ? .25 : 0; m.ux = ax * (1 - k) + m.ux * k * q; m.uz = az * (1 - k) + m.uz * k * q; m.urun = run || m.urun && q > .9; if (q < .1) m.eye = Math.atan2(b.z - m.z, b.x - m.x); }
    };
    M.restart = goal => {
      if (goal) return M.kickoff(); const last = g.man(b.last), lt = last ? last.team : 0, s = Math.sign(b.x) || 1; g.pass = null; for (const m of g.men) { m.held = false; m.act = null; }
      const still = { y: RB, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }; if (Math.abs(b.x) > L) { const def = s > 0 ? 1 : 0; if (lt !== def) { const k = g.men.find(m => m.gk && m.team === def); Object.assign(k, fresh, { x: s * (L - 4), z: 0, face: def ? Math.PI : 0, held: true }); Object.assign(b, still, { x: k.x - s * .36, y: 1.14, z: 0, own: k.id, last: k.id }); M.took(k); k.wait = 1.5; return; } Object.assign(b, still, { x: s * (L - .5), z: (Math.sign(b.z) || 1) * (W - .5) }); } else Object.assign(b, still, { x: clamp(b.x, -L + 1, L - 1), z: Math.sign(b.z) * (W - .4) });
      const team = lt === 1 || !g.men.some(m => m.team && !m.gk) ? 0 : 1, m = g.men.filter(x => x.team === team && !x.gk).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0], f = Math.atan2(-b.z, (team ? -1 : 1) * 20 * (Math.abs(b.x) > L - 2 ? .1 : 1)); Object.assign(m, fresh, { x: b.x - Math.cos(f) * .9, z: b.z - Math.sin(f) * .9, face: f, lead: f }); if (m.ai) { const u = nearUser(m); if (u) give(u, m); }
    };
    M.kickoff(); return g;
  }
  return { install };
})();
if (typeof module !== 'undefined') module.exports = TIM;
