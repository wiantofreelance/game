/* Lapangan, gerak pemain, dan rasa bola Liga Kampung, tidak menyentuh layar. Satuan meter dan detik.
   x = panjang lapangan, z = lebar (kamera di sisi z positif), y = tinggi. g.dir[tim] = arah serang tim (1 atau -1).
   tim.js mengatur otak pemain, laga.js mengatur peraturan. Tanpa keduanya, lapangan ini tetap jalan untuk latihan dan tes. */
const BOLA = (() => {
  'use strict';
  const L = 52.5, W = 34, RB = .11, GW = 3.66, GH = 2.44, DEEP = 1.9, G = 9.81, AIR = .012, FULL = .75, STEP = 1 / 120;
  const JOG = 5.8, RUN = 8.3, KICK = .42, SLIDE = .8, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), slow = v => 1.1 + .3 * v;
  const cyc = v => .95 + .4 * v; // panjang satu putaran langkah (dua langkah) pada kecepatan v

  // Kecepatan awal supaya bola menggelinding sejauh d dan masih secepat end saat sampai
  function rollFor(d, end) { let a = end, b = 40; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; let v = m, s = 0; while (s < d && v > end) { s += v * .02; v -= slow(v) * .02; } if (s < d) a = m; else b = m; } return b; }
  // Kecepatan awal supaya bola lambung jatuh sejauh d, hambatan udara ikut dihitung
  function lobFor(d, ang) { let a = 3, b = 45; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; let x = 0, y = RB, u = m * Math.cos(ang), w = m * Math.sin(ang); while (y >= RB) { const k = AIR * hyp(u, w); u -= k * u * .02; w -= (G + k * w) * .02; x += u * .02; y += w * .02; } if (x < d) a = m; else b = m; } return b; }


  function create() {
    const g = { t: 0, men: [], score: [0, 0], ev: [], wait: 0, goal: false, users: new Map(), mind: null, rule: null, shot: 0, pass: null, dir: [1, -1], ball: { x: 0, y: RB, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, own: 0, last: 0 } }, b = g.ball, man = id => g.men.find(m => m.id === id), ctl = id => { const u = g.users.get(id); return man(u ? u.man : id); }, at = t => g.dir[t];
    let sd = 1 + Math.floor(Math.random() * 1e9); g.seed = n => { sd = 1 + n % 2147483646; for (let i = 0; i < 9; i++) g.rnd(); }; g.rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const say = (k, o) => { g.ev.push({ k, ...o }); if (g.ev.length > 80) g.ev.shift(); }, touched = (m, kind) => { b.last = m.id; if (g.rule) g.rule.touched(m, kind); };
    g.fresh = m => Object.assign(m, { vx: 0, vz: 0, gx: 0, gz: 0, fx: 0, fz: 0, sx: 0, sz: 0, wx: 0, wz: 0, spin: 0, turn: 0, act: null, dive: null, slide: null, held: false, toss: false, fix: false, cool: 0, kick: 0, nod: 0, lunge: 0, fall: 0, stun: 0, help: null, eye: null, reach: .5, cut: false, swing: 0, tap: 0, try: 0, shove: 0, tu: 0, amp: 0, bump: 0, shade: 0 });
    g.add = (id, team) => { if (man(id)) return man(id); const n = g.men.filter(m => m.team === team).length, s = -at(team), m = { id, team, num: id % 100, x: s * 6, z: n * 5, face: s > 0 ? Math.PI : 0, lead: s > 0 ? Math.PI : 0, ux: 0, uz: 0, urun: false, umod: false, ai: false, gk: false, ph: 0 }; g.fresh(m); g.men.push(m); return m; };
    g.remove = id => { g.men = g.men.filter(m => m.id !== id); if (b.own === id) b.own = 0; };
    g.stick = (id, x, z, run, mod) => { const m = ctl(id); if (!m) return; const l = hyp(x, z), q = l < .12 ? 0 : Math.min(1, (l - .12) / .8) / l; m.ux = x * q; m.uz = z * q; m.urun = run; m.umod = mod; };
    g.down = (id, key) => {
      const m = ctl(id); if (!m) return; if (key === 'L1' && g.mind && b.own !== m.id) g.mind.swap(id); if (!'XOKS'.includes(key) || m.fall || m.slide) return; const own = man(b.own);
      if (own && own.team !== m.team && !g.set) { if (key === 'X') { m.hug = true; if (g.can(m, own)) tackle(m); else m.try = .32; } else if (key === 'O') slide(m); else if (g.mind) g.mind.call(m, key); return; }
      m.act = { key, age: 0, pow: null, left: .45, mod: m.umod, run: m.urun };
    };
    g.up = (id, key, hold) => { const m = ctl(id), a = m && m.act; if (m && key === 'X') m.hug = false; if (a && a.key === key && a.pow === null) { a.pow = key === 'X' && b.own === m.id && !m.fix && !m.toss ? .45 : clamp(hold / FULL, 0, 1); a.off = a.age; a.ux = m.ux; a.uz = m.uz; } };
    g.reset = () => { Object.assign(b, { x: 0, y: RB, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }); g.wait = 0; g.goal = false; };

    // ---- rebut bola ----
    // Bisa direbut kalau kaki sampai ke bola dan badan pembawa bola tidak menghalangi. Tidak ada undian.
    g.can = (m, own = man(b.own)) => { if (!own || own.team === m.team || own.held || own.fix || own.toss || b.y > .7) return 0; const dx = b.x - m.x, dz = b.z - m.z, d = hyp(dx, dz); if (d > 1.2) return 0; const k = clamp(((own.x - m.x) * dx + (own.z - m.z) * dz) / (d * d || 1), 0, 1), gap = hyp(own.x - m.x - dx * k, own.z - m.z - dz * k); return gap < .27 ? 0 : d < .9 ? 2 : 1; };
    function tackle(m) {
      if (m.cool || m.lunge || m.stun) return; const own = man(b.own), can = g.can(m, own); m.lunge = .34; m.cool = .5; if (!own || own.team === m.team || own.held || own.fix || own.toss) return; const dx = b.x - m.x, dz = b.z - m.z, d = hyp(dx, dz), od = hyp(own.x - m.x, own.z - m.z); if (d > 1.9 && od > 1) { m.stun = .2; return; }
      if (can) { own.cool = .55; own.stun = .3; m.cool = 0; m.lunge = .2; say('steal', { id: m.id }); if (can === 1) { const a = Math.atan2(dz, dx) + (g.rnd() - .5) * .7, v = 4.5 + hyp(m.vx, m.vz) * .45; b.own = 0; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = .5; m.cool = .2; touched(m, 'block'); if (g.mind) g.mind.loose(); return; } b.own = m.id; m.lead = Math.atan2(b.z - m.z, b.x - m.x); m.reach = clamp(d, .4, 1); m.tu = 0; m.amp = .1; touched(m, 'take'); if (g.mind) g.mind.took(m, own); return; }
      m.stun = .42; const behind = (own.x - m.x) * Math.cos(own.face) + (own.z - m.z) * Math.sin(own.face) > .35 * od, rush = hyp(m.vx - own.vx, m.vz - own.vz); if (od < .8 && (behind ? rush > 2.8 : rush > 4.8)) foul(m, own, behind ? 1 : 0);
    }
    // Adu bahu: lawan yang mendorong dari samping cukup lama membuat bola lepas
    function shoulder(o, c, dx, dz, d, h) { if (o.held || o.fix || o.toss || c.stun || c.fall || o.cool) return; const ux = dx / d, uz = dz / d, push = c.fx * ux + c.fz * uz, side = Math.abs(ux * Math.sin(o.face) - uz * Math.cos(o.face)); if (push < 1 || side < .55) return; o.shove = .12; o.bump += h * Math.min(1.5, .5 + push / 5) * (hyp(c.fx, c.fz) > hyp(o.fx, o.fz) ? 1.15 : .8); if (o.bump < .55) return; o.bump = 0; o.cool = .32; o.stun = .28; c.cool = Math.max(c.cool, .1); b.own = 0; b.vx = o.vx + ux * 2.2; b.vz = o.vz + uz * 2.2; say('bump', {}); say('steal', { id: c.id }); touched(c, 'block'); if (g.mind) g.mind.loose(); }
    function slide(m) { if (m.cool || m.slide || m.stun) return; const own = man(b.own), a = own && hyp(b.x - m.x, b.z - m.z) < 5 ? Math.atan2(b.z + b.vz * .16 - m.z, b.x + b.vx * .16 - m.x) : hyp(m.ux, m.uz) > .25 ? Math.atan2(m.uz, m.ux) : m.face; m.slide = { t: 0, dir: a, v: Math.max(7.2, hyp(m.vx, m.vz) + .8), hit: false }; m.act = null; m.face = a; say('slide', { id: m.id }); }
    function foul(m, o, sev) { say('bump', {}); o.fall = .95 + sev * .3; if (b.own === o.id) b.own = 0; if (g.rule) g.rule.foul(m, o, sev); }
    function sliding(m) { // kaki yang meluncur: kena bola dulu = bersih, kena badan dulu = pelanggaran
      const s = m.slide; if (s.hit || s.t > .55) return; const fx = m.x + Math.cos(s.dir) * .75, fz = m.z + Math.sin(s.dir) * .75, own = man(b.own); if (!(own && (own.held || own.toss || own.fix)) && b.y < .6 && hyp(b.x - fx, b.z - fz) < .62) { s.hit = true; if (own) { own.cool = .6; own.stun = .35; if (hyp(own.x - m.x, own.z - m.z) < 1 && g.rnd() < .5) own.fall = .8; } b.own = 0; const a = s.dir + (g.rnd() - .5) * .9, v = 5 + g.rnd() * 5; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = g.rnd() * 1.5; say('steal', { id: m.id }); touched(m, 'block'); if (g.mind) g.mind.loose(); return; }
      for (const o of g.men) if (o.team !== m.team && !o.fall && !o.dive && hyp(o.x - m.x - Math.cos(s.dir) * .35, o.z - m.z - Math.sin(s.dir) * .35) < .48) { s.hit = true; const behind = Math.cos(s.dir - o.face) > .5; foul(m, o, behind ? 2 : 1); return; }
    }

    // ---- menendang ----
    // Dari garis tepi, bola hanya bisa diarahkan ke dalam lapangan
    const inward = d => { const sx = Math.sign(b.x), sz = Math.sign(b.z); let c = Math.cos(d), s = Math.sin(d); if (Math.abs(b.z) > W - .6 && s * sz > -.2) s = -.2 * sz; if (Math.abs(b.x) > L - .6 && c * sx > -.1) c = -.1 * sx; return Math.atan2(s, c); };
    const lane = (t, x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, q = dx * dx + dz * dz || 1; let n = 99; for (const o of g.men) if (o.team !== t && !o.fall) { const k = ((o.x - x0) * dx + (o.z - z0) * dz) / q; if (k < .04 || k > 1.02) continue; n = Math.min(n, hyp(o.x - x0 - dx * k, o.z - z0 - dz * k) - k * Math.sqrt(q) * .03); } return n; }; g.lane = lane;
    // Rekan yang paling sesuai dengan arah analog. Jalur tertutup dan posisi offside mengurangi peluang dipilih.
    function mate(m, dir, wide, air) { let best = null, cost = 1e9; for (const o of g.men) if (o !== m && o.team === m.team && !o.fall) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), off = Math.abs(wrap(Math.atan2(dz, dx) - dir)); if (d < 2.5 || off > wide) continue; const c = off * 30 + d * .28 + (o.gk ? 14 : 0) + (air || lane(m.team, b.x, b.z, o.x, o.z) > 1 ? 0 : m.ai ? 5 : 9) + (g.rule && g.rule.ahead(o) ? 5 : 0); if (c < cost) { cost = c; best = o; } } return best; }
    function strike(m, head) {
      const a = m.act, p = a.pow, run = a.run, mod = a.mod, s = at(m.team), was = m.fix && a.ux !== undefined, sx = m.ai ? 0 : was ? a.ux : m.ux, sz = m.ai ? 0 : was ? a.uz : m.uz; let dir = a.dir !== undefined ? a.dir : hyp(sx, sz) > .25 ? Math.atan2(sz, sx) : m.face;  if (m.toss || m.fix) dir = inward(dir); let v = 0, up = 0, spin = 0, got = a.to || null; const auto = w => got || (got = mate(m, dir, w, a.key === 'O' || mod)), toss = m.toss;
      const to = (o, sp, lead) => { const d = hyp(o.x - b.x, o.z - b.z), t = Math.min(1.5, d / sp) * lead; return [o.x + o.vx * t - b.x, o.z + o.vz * t - b.z]; };
      if (toss) { b.z = clamp(b.z, .05 - W, W - .05); const o = auto(.7) || auto(1.3), far = a.key === 'O' || a.key === 'K' ? 27 : 18; let d = 7 + (far - 7) * p; if (o) { const [x, z] = to(o, 11, .8); d = Math.min(far, hyp(x, z)); dir = Math.atan2(z, x); } const th = .32, t = Math.sqrt(2 * Math.max(.4, 1.5 + d * Math.tan(th)) / G); v = d / t; up = v * Math.tan(th); }
      else if (a.key === 'X') { const o = auto(.55) || auto(1.1); if (o) { const [x, z] = to(o, 15, 1); dir = Math.atan2(z, x); v = clamp(rollFor(hyp(x, z), (m.ai ? 6.8 : 8.4) + 3 * p), m.ai ? 8.5 : 10.5, 28); } else v = 10 + 15 * p; up = .25; }
      else if (a.key === 'S') { const o = auto(.75) || auto(1.15); let d = 14 + 26 * p; if (o) { const mv = hyp(o.vx, o.vz), f = mv > 2 ? Math.atan2(o.vz, o.vx) : s > 0 ? 0 : Math.PI, [x, z] = to(o, 15, 1), q = a.space || 4 + 9 * p; dir = Math.atan2(z + Math.sin(f) * q, x + Math.cos(f) * q); d = hyp(x + Math.cos(f) * q, z + Math.sin(f) * q); } if (mod) { const q = lobFor(d * .86, .62); v = q * Math.cos(.62); up = q * Math.sin(.62); } else { v = clamp(rollFor(d, 4.5), 9, 28); up = .25; } }
      else if (a.key === 'O') { const o = auto(.5); let d = 14 + 38 * p; if (o) { const [x, z] = to(o, 14, 1.2), e = hyp(x, z); if (Math.abs(e - d) < 14 || a.to) { d = e; dir = Math.atan2(z, x); } } const th = a.low ? .45 : .66, q = lobFor(Math.max(7, d * .94), th); v = q * Math.cos(th); up = q * Math.sin(th); }
      else {
        const dx = s * L - b.x, mid = Math.atan2(-b.z, dx), dist = hyp(dx, b.z), aim = a.tz !== undefined || Math.abs(wrap(dir - mid)) < 1.25 && dist < 48; let tz = b.z, ty = .35 + 2.5 * p * p; got = null;
        if (aim) { tz = a.tz !== undefined ? a.tz : clamp((Math.abs(sz) > .2 ? sz : clamp(b.z / 14, -.5, .5)) * 3.2, -3.2, 3.2); dir = Math.atan2(tz - b.z, dx); }
        const d = aim ? hyp(dx, tz - b.z) : 30; v = head ? 13 + 6 * p : 18.5 + 13.5 * p; if (head) ty = .3 + 1.3 * p;
        if (mod) { const th = .8, q = lobFor(Math.max(6, d * (.8 + .25 * p)), th); v = q * Math.cos(th); up = q * Math.sin(th); }
        else { if (run && !m.ai && m.fix !== 2) { v *= .86; spin = -(Math.sign(tz - b.z) || 1) * .3; } if (m.fix === 1 && d > 15) { v *= .88; spin = -(Math.sign(tz - b.z) || 1) * .34; ty += .25; } const T = (Math.exp(AIR * d) - 1) / (AIR * v); up = (ty - b.y) / T + G * T / 2 * (1 + AIR * d / 6); if (spin) dir -= spin * T / 2; }
      }
      if (a.err) { dir += (g.rnd() + g.rnd() - 1) * a.err; up *= 1 + (g.rnd() - .5) * a.err * 2; }
      Object.assign(b, { vx: Math.cos(dir) * v, vz: Math.sin(dir) * v, vy: up, spin, own: 0 }); m.cool = .4; m.held = m.toss = m.fix = false; m.rush2 = m.swing = 0; if (head) m.nod = .3; else if (toss) m.nod = .31; else m.kick = KICK; m.act = null; g.shot++; say('kick', { id: m.id, key: toss ? 'toss' : a.key, v: hyp(v, up) }); touched(m, 'kick'); if (g.rule) g.rule.kicked(m, a, head); if (g.mind) g.mind.kicked(m, got, a);
    } g.strike = (m, a) => { m.act = { age: 1, off: 0, left: 1, pow: .4, ...a }; strike(m, a.head); };

    g.serve = (m, a) => { if (m.fix) m.act = { age: 1, off: 0, left: 9, pow: .4, ...a }; else g.strike(m, a); };
    // Tendangan bola mati: berputar mengelilingi bola sambil mengarahkan, lalu ancang-ancang dan menendang
    function ready(m, h) {
      const a = m.act; if (a) { a.age += h; if (a.pow === null && a.age >= FULL) { a.pow = 1; a.off = a.age; a.ux = m.ux; a.uz = m.uz; } } const go = a && a.pow !== null, tx = a && a.to ? Math.atan2(a.to.z - b.z, a.to.x - b.x) : a && a.tz !== undefined ? Math.atan2(a.tz - b.z, at(m.team) * L - b.x) : a && a.dir !== undefined ? a.dir : !m.ai && hyp(m.ux, m.uz) > .25 && !go ? inward(Math.atan2(m.uz, m.ux)) : m.face, most = (m.gapb > 1 ? 2.4 : 7) * h, x0 = m.x, z0 = m.z;
      const e = wrap(tx - m.face); m.spin += (clamp(e * 9, -most / h, most / h) - m.spin) * Math.min(1, h * 12); m.face = wrap(m.face + m.spin * h); if (go) m.rush2 = Math.min(5.6, (m.rush2 || .6) + 13 * h); else m.rush2 = 0; if (go) m.gapb = Math.max(.5, m.gapb - m.rush2 * h); m.swing = go ? clamp(1 - (m.gapb - .5) / (m.rush2 * .11), 0, 1) : 0;
      m.x = b.x - Math.cos(m.face) * m.gapb; m.z = b.z - Math.sin(m.face) * m.gapb; m.vx = (m.x - x0) / h; m.vz = (m.z - z0) / h; const v = hyp(m.vx, m.vz); m.ph += v * h / cyc(v); m.gx = m.gz = 0; if (go && m.gapb <= .5 && Math.abs(e) < .25) { if (v > 5) { m.vx *= 5 / v; m.vz *= 5 / v; } strike(m); }
    }

    /* Percepatan tidak pernah melompat: analog dihaluskan sangat singkat, lalu percepatan mengejar target.
       Terasa langsung bergerak, tetapi berangkat, berbelok, dan berhentinya mengalir. */
    function walk(m, h) {
      m.bump = Math.max(0, m.bump - h * .35); for (const k of ['cool', 'kick', 'nod', 'lunge', 'stun', 'tap', 'shove']) if (m[k]) m[k] = Math.max(0, m[k] - h); const has = b.own === m.id, stop = t => { const q = 1 - Math.exp(-h / t); m.vx -= m.vx * q; m.vz -= m.vz * q; m.x = clamp(m.x + m.vx * h, -L - 3, L + 3); m.z = clamp(m.z + m.vz * h, -W - 2.5, W + 2.5); m.gx = m.gz = m.fx = m.fz = 0; };
      if (m.fix && b.own === m.id) return ready(m, h);
      if (m.fall) { m.fall = Math.max(0, m.fall - h); m.act = null; stop(.22); return; }
      if (m.slide) { const d = m.slide; d.t += h; const v = d.t < .5 ? d.v * (1 - d.t * 1.15) : 0; m.vx += (Math.cos(d.dir) * v - m.vx) * .2; m.vz += (Math.sin(d.dir) * v - m.vz) * .2; m.x += m.vx * h; m.z += m.vz * h; m.gx = m.gz = m.fx = m.fz = 0; sliding(m); if (d.t > SLIDE) { m.slide = null; m.stun = .25; } return; }
      if (m.dive) { const d = m.dive; d.t += h; const e = 1 - Math.exp(-h / (d.t < d.fly ? .05 : .11)); m.vx -= m.vx * e; m.vz += ((d.t < d.fly ? d.dir * d.v : 0) - m.vz) * e; m.gx = m.gz = m.fx = m.fz = 0; m.x += m.vx * h; m.z += m.vz * h; if (d.t > 1.15) m.dive = null; return; }
      let wx, wz; const still = m.held || m.fix || m.toss; if (still) wx = wz = 0; else if (m.help) { wx = m.help[0]; wz = m.help[1]; } else if (m.ai) { wx = m.wx; wz = m.wz; } else { const top = (m.urun ? RUN : JOG) * (has ? .93 : 1); wx = m.ux * top; wz = m.uz * top; } if (m.stun) { wx *= .45; wz *= .45; }
      const q = 1 - Math.exp(-h / (m.ai ? .085 : .024)); m.fx += (wx - m.fx) * q; m.fz += (wz - m.fz) * q; const fs = hyp(m.fx, m.fz), on = hyp(wx, wz) > .15, sp0 = hyp(m.vx, m.vz); if (fs > .1) { m.sx = m.fx / fs * Math.min(1, fs / 5); m.sz = m.fz / fs * Math.min(1, fs / 5); } else m.sx = m.sz = 0;
      let ax = (m.fx - m.vx) * 9.5, az = (m.fz - m.vz) * 9.5; const w = hyp(ax, az), turn = on && sp0 > 1 && m.vx * m.fx + m.vz * m.fz < .7 * sp0 * fs, lim = m.ai ? turn ? 19 : 15 : turn ? has ? 24 : 27 : on ? 21 - sp0 : 24; if (w > lim) { ax *= lim / w; az *= lim / w; } const j = 1 - Math.exp(-h / (m.ai ? .05 : .032)); m.gx += (ax - m.gx) * j; m.gz += (az - m.gz) * j; m.vx += m.gx * h; m.vz += m.gz * h; if (!on && hyp(m.vx, m.vz) < .04) m.vx = m.vz = m.gx = m.gz = 0;
      const sp = hyp(m.vx, m.vz), watch = m.watch = m.eye !== null && (m.gk || sp < (m.watch ? 4.3 : 2.7)), aim = still ? hyp(m.ux, m.uz) > .25 && !m.ai ? m.toss ? inward(Math.atan2(m.uz, m.ux)) : Math.atan2(m.uz, m.ux) : m.eye !== null ? m.eye : m.face : watch ? m.eye : on ? sp > 1.5 ? Math.atan2(m.vz * .5 + m.sz * sp * .5, m.vx * .5 + m.sx * sp * .5) : Math.atan2(m.fz, m.fx) : m.face, k = m.ai ? 11 : 18; m.spin += (k * k * wrap(aim - m.face) - 2 * k * m.spin) * h; m.spin = clamp(m.spin, m.ai ? -8 : -13, m.ai ? 8 : 13); m.face = wrap(m.face + m.spin * h);
      m.x = clamp(m.x + m.vx * h, -L - 3, L + 3); m.z = clamp(m.z + m.vz * h, -W - 2.5, W + 2.5); m.ph += sp * h / cyc(sp);
      // Tombol rebut ditekan sedikit terlalu cepat: kaki menunggu sampai bola terjangkau
      if (m.try > 0) { m.try -= h; const o = man(b.own); if (!o || o.team === m.team) m.try = 0; else if (g.can(m, o)) { m.try = 0; tackle(m); } else if (m.try <= 0 && hyp(b.x - m.x, b.z - m.z) < 1.25) tackle(m); }
      m.swing = 0; if (m.act) { const a = m.act; a.age += h; if (a.pow === null && a.age >= FULL) { a.pow = 1; a.off = a.age; } if (has && a.key === 'X' && a.pow === null && a.age >= .1) { a.pow = .45; a.off = .05; } if (has) { const hit = a.pow === null ? a.key === 'X' ? .1 : 9 : a.key === 'X' ? .1 : Math.max(a.off + .065, .12); m.swing = clamp(1 - (hit - a.age) / .09, 0, 1); } if (a.pow !== null) { if (has && m.swing >= 1) strike(m); else if (!has) { if (!b.own && !m.cool && b.y > .75 && b.y < 2.45 && hyp(b.x - m.x, b.z - m.z) < 1 && a.age > .05 && !m.ban) strike(m, b.y > 1.35); else if (!(g.pass && g.pass.to === m.id && a.age < 1.6) && (a.left -= h) <= 0) m.act = null; } } }
    }
    const inBox = m => b.x * -at(m.team) > L - 16.5 && Math.abs(b.z) < 20.16;
    function take(m, own) { touched(m, 'take'); if (g.set) return; b.own = m.id; b.spin = 0; m.lead = hyp(b.x - m.x, b.z - m.z) > .25 ? Math.atan2(b.z - m.z, b.x - m.x) : m.face; m.reach = clamp(hyp(b.x - m.x, b.z - m.z), .4, 1); m.tu = 0; m.tap = .14; m.bump = 0; m.amp = clamp((hyp(b.vx - m.vx, b.vz - m.vz) - 7) * .035, .08, .5) * (m.run || m.urun ? 1.25 : m.act ? .4 : .9); if (m.gk && inBox(m) && !(g.rule && g.rule.feet(m))) { m.held = true; say('catch', { id: m.id }); } if (g.mind) g.mind.took(m, own); }
    function touch() {
      const own = man(b.own); let best = null, near = 9; if (own && (own.held || own.fix || own.toss)) return;
      for (const m of g.men) { if (m === own || m.cool || m.dive || m.fall || m.slide || m.ban) continue; const box = m.gk && inBox(m), dst = g.pass && g.pass.to === m.id || !m.ai, d = hyp(b.x - m.x - Math.cos(m.face) * .3, b.z - m.z - Math.sin(m.face) * .3); if (b.y > (box ? 2.3 : dst ? 1.35 : 1) || d >= near) continue; if (own) { if (own.team === m.team || !box || d > .75) continue; } else if (d > (box ? 1 : dst ? .88 : .66)) continue; best = m; near = d; }
      if (!best) return; if (own) { own.cool = .45; best.act = null; say('steal', { id: best.id }); }
      const rel = hyp(b.vx - best.vx, b.vz - best.vz); if (rel > (g.pass && g.pass.to === best.id || !best.ai ? 22 : 15) && !(best.gk && inBox(best))) { if (near > .42 && best.ai) return; b.vx = b.vx * .25 + best.vx; b.vz = b.vz * .25 + best.vz; b.vy = Math.abs(b.vy) * .3; best.cool = .14; say('touch', { v: rel }); touched(best, 'block'); return; } if (!own && rel > 4) say('touch', { v: rel }); take(best, own);
    }
    /* Giringan per sentuhan. Kaki mendorong bola, bola menggelinding sedikit menjauh, lalu disentuh lagi. Sprint membuat dorongan
       lebih jauh, jadi lebih mudah direbut. Mengubah arah memicu sentuhan baru saat itu juga; belokan tajam menarik bola ke kaki.
       Kalau lawan menempel, bola digeser ke sisi yang jauh darinya. */
    function carry(m, h) {
      if (m.toss) { b.x = m.x + Math.cos(m.face) * .12; b.z = m.z + Math.sin(m.face) * .12; b.y = 2.12; b.vx = b.vy = b.vz = 0; return; }
      if (m.fix) { b.vx = b.vy = b.vz = 0; return; }
      if (m.held) { const k = 26, x = m.x + Math.cos(m.face) * .36, z = m.z + Math.sin(m.face) * .36; b.vx += (k * k * (x - b.x) + 2 * k * (m.vx - b.vx)) * h; b.vz += (k * k * (z - b.z) + 2 * k * (m.vz - b.vz)) * h; b.vy += (k * k * (1.14 - b.y) - 2 * k * b.vy) * h; b.x += b.vx * h; b.y = Math.max(RB, b.y + b.vy * h); b.z += b.vz * h; return; }
      const sp = hyp(m.vx, m.vz), ss = hyp(m.sx, m.sz), wx = (sp > .4 ? m.vx * .45 / sp * Math.min(1, sp / 3) : 0) + (ss > .15 ? m.sx / ss * .7 : 0), wz = (sp > .4 ? m.vz * .45 / sp * Math.min(1, sp / 3) : 0) + (ss > .15 ? m.sz / ss * .7 : 0), want = ss > .15 || sp > .8 ? Math.atan2(wz, wx) : m.face; let foe = null, fd = 1.9; for (const o of g.men) if (o.team !== m.team && !o.fall) { const d = hyp(o.x - m.x, o.z - m.z); if (d < fd) { fd = d; foe = o; } } let bias = 0; if (foe) { const away = Math.atan2(m.z - foe.z, m.x - foe.x); bias = ss < .15 && sp < 1.5 ? wrap(away - want) : clamp(wrap(away - want), -.42, .42) * clamp((1.9 - fd) / .9, 0, 1); } m.shade += (bias - m.shade) * (1 - Math.exp(-h / .09));
      const e = wrap(want + m.shade - m.lead), off = Math.abs(e), sharp = clamp((off - .3) / .9, 0, 1), T = sp < 1 ? .6 : clamp(cyc(sp) / sp, .34, .66); m.tu += h / T; if (m.tu >= 1 || off > .24 && m.tu * T > .13) { m.tu = 0; m.tap = .14; m.amp = sp < .6 ? .02 : sp * (m.run ? .068 : .042) * (1 - sharp); if (sp > 2) say('tap', { v: sp, id: m.id }); }
      const base = .44 + sp * .02, goal = (base + m.amp * 4 * m.tu * (1 - m.tu)) * (1 - sharp) + .4 * sharp; m.reach = m.reach || .5; m.reach += (goal - m.reach) * (1 - Math.exp(-h / (goal < m.reach ? .03 : .045)));
      const rate = clamp(e * 20, -1, 1) * Math.min(off * 20, clamp(5.2 / m.reach, 6, 12.5)); m.turn = (m.turn || 0) + (rate - (m.turn || 0)) * (1 - Math.exp(-h / .018)); m.lead = wrap(m.lead + m.turn * h); if (off > .9 && !m.cut) { m.cut = true; say('touch', { v: 6 }); } else if (off < .3) m.cut = false;
      const k = 28, tx = m.x + Math.cos(m.lead) * m.reach, tz = m.z + Math.sin(m.lead) * m.reach, tvx = m.vx - Math.sin(m.lead) * m.turn * m.reach, tvz = m.vz + Math.cos(m.lead) * m.turn * m.reach; if (hyp(tx - b.x, tz - b.z) > 2.2) { b.own = 0; return; }
      let gx = k * k * (tx - b.x) + 2 * k * (tvx - b.vx), gz = k * k * (tz - b.z) + 2 * k * (tvz - b.vz); const g2 = hyp(gx, gz); if (g2 > 150) { gx *= 150 / g2; gz *= 150 / g2; } b.vx += gx * h; b.vz += gz * h; b.x += b.vx * h; b.z += b.vz * h; if (b.y > RB + .01 || b.vy > 0) { b.vy = Math.min(b.vy, 1) - 26 * h; b.y = Math.max(RB, b.y + b.vy * h); } else { b.y = RB; b.vy = 0; }
    }
    // Kiper menepis atau menangkap: jarak bola ke garis tubuhnya, dari kaki sampai ujung tangan, juga saat terbang
    function save() {
      for (const m of g.men) {
        const s = -at(m.team); if (!m.gk || m.cool || m.fall || Math.abs(b.x - m.x) > .34 || b.vx * s < 4 || !inBox(m)) continue; const d = m.dive; let a = 0, lift = 0; if (d) { const q = clamp(d.t / .46, 0, 1); a = d.dir * 1.32 * q * q * (3 - 2 * q); lift = Math.max(0, Math.sin(clamp(d.t / .75, 0, 1) * Math.PI)) * clamp(d.y * .8 - .1, .05, 1.35); }
        const dz = b.z - m.z, dy = b.y - lift, sn = Math.sin(a), cs = Math.cos(a), l = clamp(dz * sn + dy * cs, .15, 2), gap = hyp(dz - l * sn, dy - l * cs); if (gap > (d ? .24 : m.near ? .82 : .58)) continue; if (g.rule && g.rule.feet(m)) continue;
        const v = hyp(b.vx, b.vy, b.vz); touched(m, 'save'); if (!d && v < 23 && gap < .36 || d && v < 17 && gap < .16) { b.own = m.id; m.held = true; b.vx *= .2; b.vz *= .2; b.vy *= .2; say('catch', { id: m.id, v }); if (g.mind) g.mind.took(m, null); return; }
        const side = d ? d.dir : Math.sign(dz) || 1, soft = .12 + g.rnd() * .2, wide = d && b.z * side > 1.7 && g.rnd() < .65; b.vx = wide ? s * (1.5 + g.rnd() * 2) : -s * (1.5 + v * soft); b.vz = wide ? side * (9 + g.rnd() * 4) : b.vz * .25 + side * (3 + g.rnd() * 5); b.vy = Math.abs(b.vy) * .3 + 1 + g.rnd() * 2.5; b.spin = 0; m.cool = .7; g.shot++; say('save', { id: m.id, v }); if (g.mind) g.mind.loose(); return;
      }
    }
    // Bola keras mengenai badan pemain lain
    function block() { const v = hyp(b.vx, b.vz); if (v < 12 || b.y > 1.85) return; for (const m of g.men) { if (m.cool || m.gk || m.fall || m.ban || g.pass && g.pass.to === m.id) continue; const dx = b.x - m.x, dz = b.z - m.z, d = hyp(dx, dz); if (d > .3 || d < 1e-4 || b.vx * dx + b.vz * dz > 0) continue; const nx = dx / d, nz = dz / d, q = b.vx * nx + b.vz * nz; b.vx = (b.vx - 1.5 * q * nx) * .4; b.vz = (b.vz - 1.5 * q * nz) * .4; b.vy = 1 + g.rnd() * 3; b.spin = 0; m.cool = .25; g.shot++; say('touch', { v }); touched(m, 'block'); if (g.rule && g.rule.hand && b.y > .95 && b.y < 1.6 && g.rnd() < .07) g.rule.handball(m); if (g.mind) g.mind.loose(); return; } }
    function bar(px, py, cx, cy, vx, vy) { const dx = px - cx, dy = py - cy, d = hyp(dx, dy), R = RB + .06; if (d >= R || d < 1e-6) return null; const nx = dx / d, ny = dy / d, q = vx * nx + vy * ny; return [cx + nx * R, cy + ny * R, q < 0 ? vx - 1.65 * q * nx : vx, q < 0 ? vy - 1.65 * q * ny : vy, q < -2]; }
    function fly(h) {
      if (b.y > RB + .004 || b.vy > 0) { const k = AIR * hyp(b.vx, b.vy, b.vz) * h; b.vx -= b.vx * k; b.vz -= b.vz * k; b.vy -= b.vy * k + G * h; if (b.spin) { const c = Math.cos(b.spin * h), s = Math.sin(b.spin * h), x = b.vx; b.vx = x * c - b.vz * s; b.vz = x * s + b.vz * c; } }
      else { const v = hyp(b.vx, b.vz), q = v ? Math.max(0, 1 - slow(v) * h / v) : 0; b.vx *= q; b.vz *= q; b.spin = 0; }
      if (!g.goal) { save(); if (b.own) return; block(); } const was = Math.abs(b.x); b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; if (b.y < RB) { b.y = RB; if (b.vy < -1) { if (b.vy < -2.5) say('bounce', { v: -b.vy }); b.vy *= -.6; b.vx *= .84; b.vz *= .84; b.spin *= .4; } else b.vy = 0; }
      // papan iklan memantulkan bola rendah, tribun menghentikan bola tinggi
      for (const [p, v, e] of [['x', 'vx', L + 5.4], ['z', 'vz', W + 4.4]]) { const a = Math.abs(b[p]), d = Math.sign(b[p]); if (a > e && b[v] * d > 0) { if (b.y < 1.1 && a < e + .6) { b[p] = d * e; b[v] *= -.35; } else if (a > e + 5) { b[p] = d * (e + 5); b[v] *= -.05; b.vx *= .3; b.vz *= .3; } } }
      const s = Math.sign(b.x) || 1, ax = s * b.x; let q;
      if (ax > L - .3 && ax < L + .3 && b.y < GH + .3) { for (const pz of [-GW - .06, GW + .06]) if (b.y < GH + .06 && (q = bar(b.x, b.z, s * L, pz, b.vx, b.vz))) { [b.x, b.z, b.vx, b.vz] = q; if (q[4]) { g.shot++; say('post', {}); } } if (Math.abs(b.z) < GW + .1 && (q = bar(b.x, b.y, s * L, GH + .06, b.vx, b.vy))) { [b.x, b.y, b.vx, b.vy] = q; if (q[4]) { g.shot++; say('post', {}); } } }
      if (ax > L + RB) {
        const inside = Math.abs(b.z) < GW && b.y < GH; if (!g.wait && !g.goal && inside && was <= L + RB + .3) { const t = at(0) === s ? 0 : 1; if (g.rule) g.rule.goal(t); else { g.score[t]++; g.wait = 2.4; g.goal = true; say('goal', { team: t, id: b.last }); } }
        if (g.goal) { if (ax > L + DEEP) { b.x = s * (L + DEEP); b.vx *= -.12; b.vz *= .4; } if (Math.abs(b.z) > GW - RB) { b.z = Math.sign(b.z) * (GW - RB); b.vz *= -.12; } if (b.y > GH - RB) { b.y = GH - RB; b.vy = Math.min(0, b.vy); } }
      }
      out();
    }
    function out() { if (g.goal || g.wait || Math.abs(b.x) <= L + RB && Math.abs(b.z) <= W + RB) return; if (g.rule) g.rule.out(); else { g.wait = .8; say('out', {}); } }
    g.step = () => {
      const h = STEP; g.t += h; if (g.rule) g.rule.before(h); if (g.mind) g.mind.before(h); for (const m of g.men) walk(m, h);
      for (let i = 0; i < g.men.length; i++) for (let j = i + 1; j < g.men.length; j++) { const p = g.men[i], q = g.men[j], dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx) > .7 || Math.abs(dz) > .7) continue; const d = hyp(dx, dz); if (d < .66 && !p.slide && !q.slide && !p.fall && !q.fall) { if (p.team !== q.team && d > .01) { if (b.own === p.id) shoulder(p, q, -dx, -dz, d, h); else if (b.own === q.id) shoulder(q, p, dx, dz, d, h); } const k = d > .001 ? Math.min(.02, (.66 - d) / 2) / d : 0, ux = k ? dx * k : .02, uz = dz * k, a = p.fix || p.toss ? 0 : q.fix || q.toss ? 2 : 1; p.x -= ux * a; p.z -= uz * a; q.x += ux * (2 - a); q.z += uz * (2 - a); } }
      if (!g.goal && !g.set) touch(); const own = man(b.own); if (own) { carry(own, h); if (!own.held && !own.fix && !own.toss && !g.goal && !g.wait && (Math.abs(b.x) > L + RB || Math.abs(b.z) > W + RB)) { b.own = 0; own.cool = .9; out(); } } else { b.own = 0; for (let i = 0; i < 4 && !b.own; i++) fly(h / 4); }
      if (g.wait && (g.wait -= h) <= 0) { const c = g.goal; g.wait = 0; g.goal = false; Object.assign(b, { x: c ? 0 : clamp(b.x, -L + 1.5, L - 1.5), z: c ? 0 : clamp(b.z, -W + 1.5, W - 1.5), y: RB, vx: 0, vy: 0, vz: 0, spin: 0, own: 0 }); say('back', {}); }
    };
    // Tempat bola di udara akan mendarat: [x, z, sisa detik], atau null kalau bola di tanah atau menuju gawang
    g.land = () => { if (b.own || g.goal || b.y < .5 && b.vy < 2.5) return null; let { x, y, z, vx, vy, vz } = b; const h = 1 / 60; for (let t = 0; t < 6; t += h) { const k = AIR * hyp(vx, vy, vz) * h; vx -= vx * k; vz -= vz * k; vy -= vy * k + G * h; if (b.spin) { const c = Math.cos(b.spin * h), s = Math.sin(b.spin * h), q = vx; vx = q * c - vz * s; vz = q * s + vz * c; } x += vx * h; y += vy * h; z += vz * h; if (Math.abs(x) > L && Math.abs(x - vx * h) <= L && Math.abs(z) < GW && y < GH) return null; if (y <= RB) return Math.abs(x) < L + 3 && Math.abs(z) < W + 3 ? [x, z, t] : null; } return null; };
    return Object.assign(g, { say, man, at, tackle, slide });
  }
  return { create, rollFor, lobFor, slow, cyc, AIR, G, hyp, clamp, wrap, L, W, RB, GW, GH, DEEP, STEP, FULL, JOG, RUN, KICK, SLIDE };
})();
if (typeof module !== 'undefined') module.exports = BOLA;
