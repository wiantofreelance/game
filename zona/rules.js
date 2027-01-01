/* Aturan pertandingan: gerak, tembakan, nyawa, skor, dan bot. Tidak menyentuh layar, jadi bisa diuji di Node.
   Main bareng: tiap pemain menghitung gerak dan tembakannya sendiri, pembuat room menghitung bot, nyawa, skor, dan waktu.
   Yang dihitung orang lain bertanda `far` dan digerakkan dari kabar yang datang. */
const RULES = (() => {
  'use strict';
  const M = typeof MAP !== 'undefined' ? MAP : require('./map.js'), HZ = 60, DT = 1 / HZ, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
  // drop: [jarak mulai, jarak akhir, sisa kekuatan]. shell: diisi satu per satu. near: jarak yang disukai bot. punch: hentakan di layar.
  const GUNS = [
    { name: 'Senapan SR-7', short: 'SR-7', auto: true, rate: 60 / 640, mag: 30, spare: 120, reload: 2.3, dmg: 26, hip: .02, ads: .0025, move: .022, kick: [.0125, .006], zoom: .62, near: [4, 15], punch: 1, spd: 1 },
    { name: 'Pistol P-9', short: 'P-9', auto: false, rate: .15, mag: 12, spare: 48, reload: 1.5, dmg: 32, hip: .014, ads: .004, move: .014, kick: [.02, .007], zoom: .8, near: [4, 12], punch: 1, spd: 1.05 },
    { name: 'SMG MX-4', short: 'MX-4', auto: true, rate: 60 / 880, mag: 32, spare: 160, reload: 1.9, dmg: 21, hip: .017, ads: .006, move: .01, kick: [.0085, .0065], zoom: .74, near: [3, 9], punch: .7, spd: 1.08, drop: [11, 26, .55] },
    { name: 'Shotgun SG-12', short: 'SG-12', auto: false, rate: .85, mag: 7, spare: 28, reload: .52, dmg: 17, pellets: 8, hip: .052, ads: .036, move: .008, kick: [.045, .012], zoom: .82, near: [2, 5], punch: 1.9, spd: 1, drop: [7, 18, .2], shell: true, cycle: true, reach: 13 },
    { name: 'Sniper LR-50', short: 'LR-50', auto: false, rate: 1.3, mag: 5, spare: 25, reload: 2.8, dmg: 75, hip: .075, ads: .0004, move: .03, kick: [.05, .012], zoom: .2, near: [9, 40], punch: 2, spd: .94, scope: true, cycle: true },
    { name: 'Pisau', short: 'Pisau', auto: true, rate: .55, mag: 1, spare: 0, reload: 1, dmg: 60, hip: .004, ads: .004, move: 0, kick: [0, 0], zoom: 1, near: [1, 2], punch: 0, spd: 1.14, melee: 2.2 },
    { name: 'Granat', short: 'Granat', auto: false, rate: .5, mag: 1, spare: 0, reload: 1, dmg: 0, hip: .004, ads: .004, move: 0, kick: [0, 0], zoom: 1, near: [1, 2], punch: 0, spd: 1.04, bom: true },
    { name: 'Smoke bomb', short: 'Smoke', auto: false, rate: .5, mag: 1, spare: 0, reload: 1, dmg: 0, hip: .004, ads: .004, move: 0, kick: [0, 0], zoom: 1, near: [1, 2], punch: 0, spd: 1.04, bom: true, smoke: true }
  ], MAIN = [0, 2, 3, 4], KNIFE = 5, NADE = 6, SMOKE = 7, PUFF = 3.3, THICK = 13, stock = (k, gun) => gun === SMOKE ? k.smoke : k.nade, FUSE = 2.3, SFUSE = 1.4, BLAST = 6.2;
  // react: jeda sebelum menembak, aim: melesetnya bidikan, turn: kecepatan menoleh, hurt: kekuatan peluru bot
  const LEVELS = { mudah: { react: .85, aim: .085, turn: 3.6, hurt: .5 }, sedang: { react: .5, aim: .052, turn: 5.5, hurt: .75 }, sulit: { react: .27, aim: .03, turn: 8, hurt: 1 } };
  const NAMES = ['Elang', 'Garda', 'Rajawali', 'Bima', 'Topan', 'Satria', 'Badak', 'Kobra', 'Guntur', 'Harimau', 'Banteng', 'Cakra'], GOAL = 30, FREE = 15, BIG = 50, LONG = 420, TIME = 300, KILLS = [15, 30, 50, 100, 0], MINS = [5, 10, 15, 30, 0], BACK = 4, SAFE = 3, IDLE = { mx: 0, mz: 0 };
  const int = (n, hi) => Number.isInteger(n) && n >= 0 && n <= hi, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, nums = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(Number.isFinite), eye = k => k.y + (1.62 - k.duck * .5), tall = k => 1.75 - k.duck * .5;

  let spotList = null; const spots = () => spotList || (spotList = M.build().filter(n => n.ok));
  class Match {
    constructor({ name = 'Anda', level = 'sedang', size = 3, solo = true, mode = 'regu', main = 0, rand = Math.random, list = null, mine = -1, host = true, bots = [size - solo, size], goal, mins } = {}) {
      // Tiap regu punya jatah slot yang sama; slot tanpa orang dan tanpa bot bertanda off
      const per = list ? list.length / 2 : Math.max(bots[0] + +solo, bots[1]), many = t => list ? list.slice(t * per, t * per + per).filter(p => !p.off).length : t ? bots[1] : bots[0] + +solo, big = Math.max(many(0), many(1)) > 3;
      this.net = !!list; this.host = host; this.mine = mine; this.out = []; this.beat = 0;
      // Mode bebas: tiap orang adalah regu sendiri, jadi skor dan lawan memakai aturan yang sama
      this.mode = mode; this.free = mode === 'bebas'; this.goal = goal ?? (this.free ? FREE : big ? BIG : GOAL); // 0 = tak terhingga
      this.nades = []; this.smokes = [];
      this.r = rand; this.level = LEVELS[level]; this.time = 0; this.endless = mins === 0; this.left = this.endless ? 0 : mins ? mins * 60 : big ? LONG : TIME; // tanpa batas waktu, left menghitung maju
      this.score = Array(this.free ? per * 2 : 2).fill(0); this.over = null; this.ev = []; this.men = [];
      const pool = NAMES.filter(n => !list || !list.some(p => p.name === n)).sort(() => rand() - .5); let id = 0;
      for (const side of [0, 1]) for (let i = 0; i < per; i++) { const p = list && list[id], off = p ? !!p.off : i >= many(side), me = p ? !p.bot && !off : solo && !side && !i, team = this.free ? id : side, w = rand(); this.men.push({ id: id++, name: p && p.name ? p.name : me ? name : off ? '' : pool.pop(), team, off, bot: !me && !off, far: !!p && id - 1 !== mine && !(host && p.bot), n: 0, fired: [], main: p && MAIN.includes(p.main) ? p.main : me ? main : w < .45 ? 0 : w < .7 ? 2 : w < .86 ? 3 : 4, kills: 0, deaths: 0, assists: 0, vs: {}, hits: {}, ai: { path: [], at: 0, aware: 0, burst: 0, rest: 0, side: 1, err: [0, 0], next: 0, still: 0, seen: null, skill: .85 + rand() * .3 } }); }
      M.build(); this.men.forEach(k => { if (k.off) this.empty(k); else this.spawn(k); });
    }
    get me() { return this.net ? this.men[this.mine] : this.men.find(k => !k.bot && !k.off); }
    empty(k) { this.place(k, [0, -50, 0, 0]); this.ev.pop(); Object.assign(k, { off: true, bot: false, far: false, hp: 0, dead: 1, q: null }); }
    spawn(k) {
      let best = null, far = -1; if (k.next !== undefined) { k.main = k.next; delete k.next; } const list = this.free ? spots().filter(n => (n.y < .1 || Math.abs(n.y - M.G) < .1)) : null;
      if (list) for (let i = 0; i < 30; i++) { const n = list[Math.floor(this.r() * list.length)]; let d = 20; for (const o of this.men) if (o !== k && o.hp > 0) d = Math.min(d, Math.hypot(o.x - n.x, o.z - n.z, (o.y - n.y) * 2) - (M.clear(n, n.y + 1.5, o, eye(o)) ? 9 : 0)); if (!best || d > far) { far = d; best = [n.x, n.z, n.y]; } }
      else for (const s of M.SPAWN[k.team]) { const d = Math.min(9, ...this.men.filter(o => o !== k && o.hp > 0).map(o => Math.hypot(o.x - s[0], o.z - s[1]))) + this.r(); if (d > far) { far = d; best = s; } }
      this.place(k, [best[0], best[2] || 0, best[1], this.free ? Math.atan2(best[0], best[1]) : k.team ? Math.PI / 2 : -Math.PI / 2]); if (this.net) this.out.push({ k: 'lahir', id: k.id, n: k.n, p: [k.x, k.y, k.z, k.yaw].map(r3), main: k.main });
    }
    place(k, p) {
      k.n++; k.fired = []; k.hits = {}; if (k.q) k.q.s = [], k.q.f = [];
      Object.assign(k, { x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, yaw: p[3], pitch: 0, hp: 100, duck: 0, air: false, gun: k.main, nade: 1, smoke: 1, hold: false, halt: false, toss: 0, ammo: GUNS.map(g => g.mag), spare: GUNS.map(g => g.spare), reload: 0, cool: 0, swap: 0, heat: 0, ads: 0, dead: 0, hurtAt: -9, shotAt: -9, safe: SAFE, trig: false, walk: 0, foot: 0, speed: 0 });
      k.px = k.x; k.py = k.y; k.pz = k.z; Object.assign(k.ai, { path: [], at: 0, seen: null, foe: null, aware: 0 }); this.ev.push({ k: 'lahir', id: k.id });
    }
    step(inputs = {}) {
      if (this.over) return; const dt = DT; this.time += dt; this.left += this.endless ? dt : -dt;
      // Urutan dibalik bergantian supaya tidak ada regu yang selalu menembak lebih dulu
      this.turn = !this.turn; for (let i = 0, l = this.men.length; i < l; i++) { const k = this.men[this.turn ? i : l - 1 - i];
        k.px = k.x; k.py = k.y; k.pz = k.z; if (k.off) continue;
        if (k.hp <= 0) { k.dead = Math.max(0, k.dead - dt); if (k.dead <= 0 && this.host) this.spawn(k); continue; }
        if (this.time - k.hurtAt > 5 && k.hp < 100) k.hp = Math.min(100, k.hp + 25 * dt);
        if (k.far) this.follow(k, dt); else this.act(k, k.bot ? this.think(k, dt) : inputs[k.id] || IDLE, dt);
      }
      for (const c of this.smokes) c.t += dt; if (this.smokes.length && this.smokes[0].t > THICK) this.smokes.shift();
      this.fly(dt); if (!this.host) { this.left = Math.max(0, this.left); return; } if (this.net && (this.beat += dt) >= 1) { this.beat = 0; this.out.push({ k: 'sync', ...this.full() }); } const top = Math.max(...this.score); if ((!this.endless && this.left <= 0) || (this.goal && top >= this.goal)) this.finish();
    }
    // Kill terbanyak menang. Juga dipanggil saat pembuat room menyelesaikan pertandingan.
    finish() { if (this.over) return; const top = Math.max(...this.score); this.over = { win: this.score.filter(v => v === top).length > 1 ? -1 : this.score.indexOf(top) }; this.ev.push({ k: 'selesai' }); }
    act(k, i, dt) {
      if (i.yaw !== undefined) { k.yaw = i.yaw; k.pitch = clamp(i.pitch, -1.5, 1.5); }
      const g = GUNS[k.gun]; k.safe = Math.max(0, k.safe - dt); k.cool -= dt; k.swap = Math.max(0, k.swap - dt); k.heat = Math.max(0, k.heat - dt * 3.2);
      // Jongkok, dan hanya berdiri kalau ada ruang
      const down = i.duck || (k.duck > .1 && M.roof(k.x, k.z, k.y, 1.25) < k.y + 1.76); k.duck = clamp(k.duck + (down ? dt : -dt) * 7, 0, 1);
      k.ads = clamp(k.ads + (i.ads && !k.reload && !k.swap && !g.melee && !g.bom ? dt : -dt) * 6.5, 0, 1);
      let mx = i.mx || 0, mz = i.mz || 0; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const run = i.run && mz > .4 && !k.duck && !i.ads && !i.fire, v = (run ? 6.1 : 4.5) * g.spd * (1 - k.duck * .5) * (1 - k.ads * .42);
      const sn = Math.sin(k.yaw), cs = Math.cos(k.yaw), wx = (cs * mx - sn * mz) * v, wz = (-sn * mx - cs * mz) * v, a = Math.min(1, dt * (k.air ? 2.5 : 13)); k.vx += (wx - k.vx) * a; k.vz += (wz - k.vz) * a; k.run = run && l > .1;
      const ox = k.x, oz = k.z; M.slide(k, k.vx * dt, k.vz * dt, tall(k)); const got = Math.hypot(k.x - ox, k.z - oz) / dt; k.speed = got; if (got < Math.hypot(k.vx, k.vz) * .5) { k.vx = (k.x - ox) / dt; k.vz = (k.z - oz) / dt; }
      if (i.jump && !k.air && !k.duck) { k.vy = 4.7; k.air = true; }
      let f = M.floor(k.x, k.z, k.air ? k.y - .43 + Math.max(0, -k.vy * dt) : k.y); if (k.air && k.vy <= 0) f = Math.max(f, M.perch(k.x, k.z, k.y));
      if (k.air) { k.vy -= 13.5 * dt; k.y += k.vy * dt; if (k.vy > 0 && M.roof(k.x, k.z, k.y, tall(k)) < k.y + tall(k)) k.vy = 0; if (k.y <= f && k.vy <= 0) { k.y = f; k.air = false; if (k.vy < -4) this.ev.push({ k: 'mendarat', id: k.id }); k.vy = 0; } }
      else if (f < k.y - .5) { k.air = true; k.vy = 0; } else k.y = f;
      if (!k.air && got > .6) { k.walk += got * dt; if (k.walk - k.foot > (k.run ? 2.5 : 1.9)) { k.foot = k.walk; if (!k.duck) this.ev.push({ k: 'langkah', id: k.id, run: k.run }); } }
      // Senjata
      if (g.bom && !stock(k, k.gun) && !k.toss) i.gun = k.main;
      if (i.gun !== undefined && i.gun !== k.gun && !(GUNS[i.gun].bom && !stock(k, i.gun))) { k.gun = i.gun; k.swap = .45; k.reload = 0; k.cool = 0; k.hold = false; this.ev.push({ k: 'ganti', id: k.id }); return; }
      k.toss = Math.max(0, k.toss - dt); let go = i.nade && k.nade > 0 && !k.toss && !k.swap ? NADE : 0;
      // Granat dan smoke: tahan untuk membidik, lepas untuk melempar, klik kanan untuk batal
      if (g.bom) { if (k.hold && i.ads) { k.hold = false; k.halt = true; } if (i.fire) k.hold = k.hold || (!k.halt && !k.swap && !k.toss && stock(k, k.gun) > 0); else { if (k.hold) go = k.gun; k.hold = k.halt = false; } }
      if (go) { const b = this.launch(k, i.arc); if (go === SMOKE) { k.smoke--; b.s = 1; b.t = SFUSE; } else k.nade--; k.toss = .5; k.reload = 0; k.safe = 0; this.nades.push(b); this.ev.push({ k: 'lempar', id: k.id }); if (this.net) this.out.push({ k: 'lempar', id: k.id, s: b.s, b: [b.x, b.y, b.z, b.vx, b.vy, b.vz].map(r3) }); }
      if (g.shell && k.reload > 0 && i.fire && !k.trig && k.ammo[k.gun]) k.reload = 0;
      if (k.reload > 0) { k.reload -= dt; if (k.reload <= 0 && g.shell) { k.ammo[k.gun]++; if (!k.bot) k.spare[k.gun]--; k.reload = k.ammo[k.gun] < g.mag && k.spare[k.gun] > 0 ? g.reload : 0; if (k.reload) this.ev.push({ k: 'isi', id: k.id, gun: k.gun }); } else if (k.reload <= 0) { const n = Math.min(g.mag - k.ammo[k.gun], k.spare[k.gun]); k.ammo[k.gun] += n; if (!k.bot) k.spare[k.gun] -= n; k.reload = 0; } }
      else if ((i.reload && k.ammo[k.gun] < g.mag || !k.ammo[k.gun]) && k.spare[k.gun] > 0 && !k.swap && k.cool <= 0) { k.reload = g.reload; this.ev.push({ k: 'isi', id: k.id, gun: k.gun }); }
      if (i.fire && !k.reload && !k.swap && !k.toss && k.cool <= 0 && !g.bom && (g.auto || !k.trig)) { if (k.ammo[k.gun]) this.shoot(k, g); else { if (!k.trig) this.ev.push({ k: 'kosong', id: k.id }); } }
      k.trig = !!i.fire;
    }
    shoot(k, g) {
      if (g.melee) return this.slash(k, g);
      k.ammo[k.gun]--; k.cool = g.rate; k.shotAt = this.time; k.safe = 0;
      const s = (g.hip + (g.ads - g.hip) * k.ads) * (1 - k.duck * .3) + g.move * Math.min(1, k.speed / 4.5) * (1 - k.ads * .75) + (k.air ? .05 : 0) + k.heat * .007, a = this.r() * TAU, q = Math.sqrt(this.r()) * s, yaw = k.yaw, pit = k.pitch; k.heat = Math.min(3, k.heat + .38); const got = new Map();
      for (let n = 0; n < (g.pellets || 1); n++) { const a2 = n ? this.r() * TAU : a, q2 = n ? Math.sqrt(this.r()) * s : q, h = this.pellet(k, g, yaw + Math.cos(a2) * q2, pit + Math.sin(a2) * q2, n); if (!h) continue; const o = got.get(h.foe) || { dmg: 0, part: h.part }; o.dmg += h.dmg; if (h.part === 'kepala') o.part = h.part; got.set(h.foe, o); }
      for (const [foe, h] of got) this.strike(k, foe, h);
    }
    strike(k, foe, h) {
      if (!this.host) { this.out.push({ k: 'klaim', foe: foe.id, n: foe.n, dmg: r2(h.dmg), part: h.part, gun: k.gun }); this.ev.push({ k: 'kena', id: foe.id, by: k.id, part: h.part, dmg: h.dmg, x: k.x, z: k.z, guess: true }); } else this.hurt(foe, k, h.dmg * (k.bot ? this.level.hurt : 1), h.part);
    }
    // Pisau: jangkauan pendek dan lebar, dari belakang langsung menjatuhkan
    slash(k, g) {
      k.cool = g.rate; k.shotAt = this.time; k.safe = 0; const oy = eye(k); let foe = null, wall = null, best = 9;
      for (const a of [0, .16, -.16, .34, -.34]) for (const b of a ? [0] : [0, -.3]) { const y = k.yaw + a, p = k.pitch * .8 + b, dx = -Math.sin(y) * Math.cos(p), dy = Math.sin(p), dz = -Math.cos(y) * Math.cos(p), w = M.ray(k.x, oy, k.z, dx, dy, dz, g.melee), t = w ? w.t : g.melee; if (w && !a && !b) wall = { mat: w.b.k, x: k.x + dx * t, y: oy + dy * t, z: k.z + dz * t }; for (const o of this.men) { if (o.team === k.team || o.hp <= 0 || o.safe) continue; const h = body(o, k.x, oy, k.z, dx, dy, dz, t); if (h && h.t + Math.abs(a) < best) { best = h.t + Math.abs(a); foe = o; } } }
      this.ev.push({ k: 'tebas', id: k.id, mat: foe ? 'orang' : wall ? wall.mat : '', x: wall ? wall.x : k.x, y: wall ? wall.y : oy, z: wall ? wall.z : k.z }); if (this.net) k.fired.push([r3(this.time), KNIFE, 0, r2(k.x), r2(oy), r2(k.z), r3(k.yaw), r3(k.pitch), foe ? 1 : -1]);
      if (foe) this.strike(k, foe, { dmg: g.dmg * (Math.cos(k.yaw - foe.yaw) > .45 ? 2 : 1), part: 'badan' });
    }
    pellet(k, g, yaw, pit, sub) {
      const dx = -Math.sin(yaw) * Math.cos(pit), dy = Math.sin(pit), dz = -Math.cos(yaw) * Math.cos(pit), oy = eye(k), w = M.ray(k.x, oy, k.z, dx, dy, dz, 90); let t = w ? w.t : 90, foe = null, part = null; const n = w && [w.nx, w.ny, w.nz], mat = w && w.b.k;
      for (const o of this.men) { if (o.team === k.team || o.hp <= 0) continue; const h = body(o, k.x, oy, k.z, dx, dy, dz, t); if (h) { t = h.t; foe = o; part = h.part; } }
      const e = { k: 'tembak', id: k.id, gun: k.gun, ox: k.x, oy, oz: k.z, x: k.x + dx * t, y: oy + dy * t, z: k.z + dz * t, dx, dy, dz, n: foe ? null : n, mat: foe ? 'orang' : mat, sub }; this.ev.push(e); if (this.net) k.fired.push([r3(this.time), k.gun, sub, r2(k.x), r2(oy), r2(k.z), r3(yaw), r3(pit), foe ? r2(t) : -1]);
      if (!foe || foe.safe) return null; const d = g.drop, f = d ? 1 - (1 - d[2]) * clamp((t - d[0]) / (d[1] - d[0]), 0, 1) : 1; return { foe, part, dmg: g.dmg * f * (part === 'kepala' ? (g.pellets ? 1.6 : 3) : part === 'kaki' ? .75 : 1) };
    }
    launch(k, arc) { const p = arc === undefined ? Math.min(1.45, k.pitch + .14) : arc, y = k.yaw, c = Math.cos(p); return { x: k.x - Math.sin(y) * .3, y: eye(k) - .05, z: k.z - Math.cos(y) * .3, vx: -Math.sin(y) * c * 13.5 + k.vx * .4, vy: Math.sin(p) * 13.5, vz: -Math.cos(y) * c * 13.5 + k.vz * .4, t: FUSE, by: k.id, s: 0 }; }
    // Perkiraan jalur lemparan untuk garis bidik: sampai pantulan kedua
    arc(k) { const b = this.launch(k), out = []; if (k.gun === SMOKE) b.t = SFUSE; let n = 0; for (let i = 0; b.t > 0 && n < 2; i++) { b.t -= DT; if (drift(b, DT)) n++; if (i % 3 === 0 || n > 1) out.push([b.x, b.y, b.z]); } return out; }
    cloud(x, y, z) { this.smokes.push({ x, y, z, t: 0 }); if (this.smokes.length > 6) this.smokes.shift(); this.ev.push({ k: 'asap', x, y, z }); }
    // Asap di antara dua titik menutup pandangan
    smoky(a, ay, b, by) { for (const c of this.smokes) { if (c.t < .35 || c.t > THICK - 1.5) continue; const dx = b.x - a.x, dy = by - ay, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz; if (l < 2) continue; const u = clamp(((c.x - a.x) * dx + (c.y + .9 - ay) * dy + (c.z - a.z) * dz) / l, 0, 1), r = PUFF * .8; if ((a.x + dx * u - c.x) ** 2 + (ay + dy * u - c.y - .9) ** 2 + (a.z + dz * u - c.z) ** 2 < r * r) return true; } return false; }
    // Granat: terbang, memantul, lalu meledak. Dinding menahan ledakannya.
    fly(dt) {
      for (const b of this.nades) {
        b.t -= dt; const v = drift(b, dt); if (v > 1.2) this.ev.push({ k: 'pantul', x: b.x, y: b.y, z: b.z, v });
        if (b.t > 0) continue; if (b.s) { if (this.host) { this.cloud(b.x, b.y, b.z); if (this.net) this.out.push({ k: 'asap', x: r2(b.x), y: r2(b.y), z: r2(b.z) }); } continue; } const by = this.men[b.by]; this.ev.push({ k: 'ledak', x: b.x, y: b.y, z: b.z }); if (!this.host) continue;
        for (const o of this.men) { if (o.hp <= 0 || o.safe || (o.team === by.team && o !== by)) continue; const d = Math.hypot(o.x - b.x, o.y + .9 - b.y, o.z - b.z); if (d < BLAST && (M.clear(b, b.y + .15, o, o.y + .9) || M.clear(b, b.y + .15, o, eye(o)))) this.hurt(o, by, Math.min(140, 165 * (1 - d / BLAST)) * (by.bot ? this.level.hurt : 1), 'badan', b); }
      }
      this.nades = this.nades.filter(b => b.t > 0);
    }
    hurt(o, by, dmg, part, bom) {
      const src = bom || by; this.land(o, by, { dmg, part, gun: bom ? -1 : by.gun, x: src.x, z: src.z, hp: o.hp - dmg <= 0 ? 0 : Math.max(.1, o.hp - dmg) });
    }
    // Pembuat room memutuskan nyawa, pemain lain menerima keputusannya lewat sini juga
    land(o, by, h) {
      if (this.net && this.host) this.out.push({ k: 'kena', id: o.id, n: o.n, by: by.id, part: h.part, gun: h.gun, dmg: r2(h.dmg), x: r2(h.x), z: r2(h.z), hp: r2(h.hp) });
      const { part, dmg } = h; o.hp = h.hp; if (by !== o) o.hits[by.id] = this.time; o.hurtAt = this.time; if (o.bot && !o.ai.foe && o !== by) { o.ai.seen = { x: by.x, y: by.y, z: by.z, t: this.time }; o.ai.turnTo = Math.atan2(-(by.x - o.x), -(by.z - o.z)); }
      this.ev.push({ k: 'kena', id: o.id, by: by.id, part, dmg, x: h.x, z: h.z, late: !this.host && by.id === this.mine && h.gun >= 0 });
      if (o.hp <= 0) { o.hp = 0; o.dead = BACK; o.deaths++; if (o !== by) { by.kills++; this.score[by.team]++; by.vs[o.id] = (by.vs[o.id] || 0) + 1; } for (const i in o.hits) { const a = this.men[i]; if (a !== by && a !== o && (this.free || a.team === by.team) && this.time - o.hits[i] < 10) a.assists++; } o.killer = by.id; o.diedAt = this.time; this.ev.push({ k: 'mati', id: o.id, by: by.id, head: part === 'kepala', gun: h.gun, dx: o.x - h.x + .001, dz: o.z - h.z }); }
    }

    /* ---------- Main bareng ---------- */
    full() { return { left: r2(this.left), goal: this.goal, endless: this.endless, score: this.score, men: this.men.map(k => ({ name: k.name, off: k.off, bot: k.bot, main: k.main, kills: k.kills, deaths: k.deaths, assists: k.assists, vs: k.vs, n: k.n, hp: r2(k.hp), dead: r2(k.dead), p: [k.x, k.y, k.z, k.yaw].map(r3) })) }; }
    // Keadaan lengkap dari pembuat room. Dikirim tiap detik, jadi kabar yang hilang di jalan ikut terbetulkan.
    adopt(f) {
      if (!f || !Array.isArray(f.men) || f.men.length !== this.men.length || !nums(f.score, this.score.length) || !Number.isFinite(f.left)) return;
      if (int(f.goal, 999)) this.goal = f.goal; this.endless = !!f.endless; this.left = f.left; this.score = f.score.slice(0, this.score.length);
      this.men.forEach((k, i) => {
        const s = f.men[i]; if (!s || !nums(s.p, 4) || !nums([s.n, s.hp, s.dead, s.kills, s.deaths], 5)) return;
        if (typeof s.name === 'string') k.name = s.name.slice(0, 14); k.bot = !!s.bot; k.off = !!s.off; if (!k.off && i !== this.mine) k.far = true; k.kills = s.kills; k.deaths = s.deaths; k.assists = s.assists | 0; if (s.vs && typeof s.vs === 'object') { k.vs = {}; for (const o of this.men) if (int(s.vs[o.id], 1e6) && s.vs[o.id]) k.vs[o.id] = s.vs[o.id]; } if (!MAIN.includes(s.main)) return;
        if (s.n > k.n) { k.main = s.main; this.place(k, s.p); k.n = s.n; }
        if (s.n < k.n) return; if (s.hp <= 0 && k.hp > 0) { k.killer = k.id; k.ddx = k.ddz = 0; this.nades = this.nades.filter(b => b.by !== k.id || k.far); } k.hp = s.hp; k.dead = s.dead;
      });
    }
    // Pembuat room: slot diambil alih orang atau dikembalikan ke bot
    role(id, name, bot, main) {
      const k = this.men[id]; k.off = false; this.beat = 1; k.bot = bot; k.far = !bot && id !== this.mine; k.q = null; k.fired = []; delete k.next; Object.assign(k.ai, { path: [], at: 0, foe: null, seen: null });
      if (bot) { k.spare = GUNS.map(g => g.spare); if (MAIN.includes(k.gun)) k.main = k.gun; else k.gun = k.main; } else { k.name = name; if (MAIN.includes(main)) k.main = main; this.spawn(k); }
    }
    // Pemain keluar: slotnya kosong, tidak diisi bot
    leave(id) { this.empty(this.men[id]); this.beat = 1; }
    reset(id) { const k = this.men[id]; k.kills = k.deaths = k.assists = 0; k.vs = {}; for (const o of this.men) delete o.vs[id]; if (this.free) this.score[k.team] = 0; }
    // Gerak orang yang dihitung di sini, ditambah titipan untuk diteruskan pembuat room
    pack() {
      const a = this.pass || []; this.pass = [];
      for (const k of this.men) if (!k.far && k.hp > 0) { a.push([k.id, k.n, r3(this.time), r2(k.x), r2(k.y), r2(k.z), r3(k.yaw), r3(k.pitch), r2(k.duck), r2(k.ads), k.gun, (k.run ? 1 : 0) + (k.air ? 2 : 0) + (k.reload > 0 ? 4 : 0), k.fired]); k.fired = []; }
      return a;
    }
    take(list, who) {
      if (!Array.isArray(list)) return;
      for (const s of list.slice(0, 40)) {
        if (!nums(s, 12) || !int(s[0], this.men.length - 1) || !int(s[10], GUNS.length - 1) || !Array.isArray(s[12]) || (who !== undefined && s[0] !== who)) continue;
        const k = this.men[s[0]]; if (!k.far || s[1] !== k.n || k.hp <= 0 || Math.abs(s[3]) > 30 || Math.abs(s[5]) > 17 || Math.abs(s[4]) > 12) continue;
        const f = s[12].slice(0, 80).filter(x => nums(x, 9) && int(x[1], GUNS.length - 1)); s[12] = f; if (this.host) (this.pass = this.pass || []).push(s);
        const d = this.time - s[2], q = k.q = k.q || { off: d, lag: .13, want: .13, s: [], f: [] }; let late = d - q.off;
        // Jam tiap pemain berbeda: selisih terkecil dipakai sebagai patokan, sisanya adalah gangguan jaringan
        if (late > 1) { q.off = d; late = 0; q.s = []; } else if (late < 0) { q.off = d; late = 0; } else q.off += late * .01;
        q.want = Math.max(clamp(late + .11, .13, .45), q.want - .004); const l = q.s[q.s.length - 1]; if (l && s[2] <= l[2]) { if (l[2] - s[2] < 1) continue; q.s = []; }
        q.s.push(s); q.f.push(...f); if (q.s.length > 30) q.s.shift();
      }
    }
    follow(k, dt) {
      k.toss = Math.max(0, k.toss - dt); k.swap = Math.max(0, k.swap - dt); k.safe = Math.max(0, k.safe - dt); const q = k.q; if (!q || !q.s.length) { k.speed = 0; return; }
      q.lag += clamp(q.want - q.lag, -dt * .1, dt * .5); const T = this.time - q.off - q.lag, S = q.s; while (S.length > 1 && S[1][2] <= T) S.shift();
      const a = S[0], b = S[1] || a, f = b === a ? 0 : clamp((T - a[2]) / (b[2] - a[2]), 0, 1), mix = i => a[i] + (b[i] - a[i]) * f, ox = k.x, oz = k.z;
      k.x = mix(3); k.y = mix(4); k.z = mix(5); k.yaw = wrap(a[6] + wrap(b[6] - a[6]) * f); k.pitch = clamp(mix(7), -1.5, 1.5); k.duck = clamp(mix(8), 0, 1); k.ads = clamp(mix(9), 0, 1);
      const got = Math.hypot(k.x - ox, k.z - oz); if (got > 2.5) { k.px = k.x; k.py = k.y; k.pz = k.z; } const v = got > 2.5 ? 0 : got / dt, e = Math.min(1, dt * 12); k.vx += ((v ? (k.x - ox) / dt : 0) - k.vx) * e; k.vz += ((v ? (k.z - oz) / dt : 0) - k.vz) * e; k.speed += (v - k.speed) * e;
      const run = !!(a[11] & 1), g = GUNS[k.gun]; k.run = run; k.air = !!(a[11] & 2); if (a[10] !== k.gun) { k.gun = a[10]; k.swap = .45; }
      if (a[11] & 4) { if (!(k.reload > 0)) { k.reload = g.reload; this.ev.push({ k: 'isi', id: k.id, gun: k.gun }); } k.reload = Math.max(.02, k.reload - dt); } else k.reload = 0;
      if (!k.air && v > .6) { k.walk += got; if (k.walk - k.foot > (run ? 2.5 : 1.9)) { k.foot = k.walk; if (k.duck < .5) this.ev.push({ k: 'langkah', id: k.id, run }); } }
      while (q.f.length && q.f[0][0] <= T) { const [, gun, sub, x, y, z, yaw, pit, hit] = q.f.shift(), c = Math.cos(pit), dx = -Math.sin(yaw) * c, dy = Math.sin(pit), dz = -Math.cos(yaw) * c, w = hit < 0 && M.ray(x, y, z, dx, dy, dz, 90), t = hit >= 0 ? hit : w ? w.t : 90; k.shotAt = this.time; k.safe = 0; if (GUNS[gun].melee) { this.ev.push({ k: 'tebas', id: k.id, mat: hit > 0 ? 'orang' : '', x, y, z }); continue; } this.ev.push({ k: 'tembak', id: k.id, gun, ox: x, oy: y, oz: z, x: x + dx * t, y: y + dy * t, z: z + dz * t, dx, dy, dz, n: w ? [w.nx, w.ny, w.nz] : null, mat: w ? w.b.k : 'orang', sub }); }
    }
    // Kejadian dari jaringan. who: slot pengirim, hanya di pembuat room.
    recv(e, who) {
      if (!e || typeof e !== 'object') return; const k = this.men[this.host ? who : e.id];
      if (e.k === 'lempar') { const s = e.s ? 1 : 0; if (!k || !k.far || (s ? k.smoke : k.nade) <= 0 || !nums(e.b, 6) || Math.hypot(e.b[3], e.b[4], e.b[5]) > 20 || (this.host && Math.hypot(e.b[0] - k.x, e.b[2] - k.z) > 6)) return; const [x, y, z, vx, vy, vz] = e.b; if (s) k.smoke--; else k.nade--; k.toss = .5; k.safe = 0; this.nades.push({ x, y, z, vx, vy, vz, t: s ? SFUSE : FUSE, by: k.id, s }); this.ev.push({ k: 'lempar', id: k.id }); if (this.host) this.out.push({ k: 'lempar', id: k.id, s, b: e.b.slice(0, 6) }); return; }
      if (this.host) {
        if (!k || !k.far) return; if (e.k === 'senjata') { if (MAIN.includes(e.main)) k.next = e.main; return; }
        if (e.k !== 'klaim' || !int(e.gun, GUNS.length - 1) || !int(e.foe, this.men.length - 1) || !(e.dmg > 0)) return;
        const o = this.men[e.foe], g = GUNS[e.gun]; if (o.team === k.team || o.hp <= 0 || o.n !== e.n || o.safe > 0 || (k.hp <= 0 && this.time - k.diedAt > .6) || (g.melee && Math.hypot(o.x - k.x, o.z - k.z) > 5)) return;
        const dmg = Math.min(e.dmg, g.dmg * (g.pellets ? g.pellets * 1.6 : 3)), hp = o.hp - dmg; k.safe = 0; this.land(o, k, { dmg, part: ['kepala', 'badan', 'kaki'].includes(e.part) ? e.part : 'badan', gun: e.gun, x: k.x, z: k.z, hp: hp <= 0 ? 0 : Math.max(.1, hp) }); return;
      }
      if (e.k === 'sync') return this.adopt(e); if (e.k === 'asap') { if (nums([e.x, e.y, e.z], 3)) this.cloud(e.x, e.y, e.z); return; } if (!k) return;
      if (e.k === 'lahir') { if (nums(e.p, 4) && int(e.n, 1e6) && e.n > k.n) { if (MAIN.includes(e.main)) k.main = e.main; delete k.next; k.off = false; if (!this.host && k.id !== this.mine) k.far = true; this.place(k, e.p); k.n = e.n; } }
      else if (e.k === 'kena') { const by = this.men[e.by]; if (by && e.n === k.n && k.hp > 0 && int(e.gun + 1, GUNS.length) && nums([e.hp, e.dmg, e.x, e.z], 4)) this.land(k, by, e); }
    }

    /* ---------- Bot ---------- */
    sees(k, o) { const c = eye(o); if (this.smokes.length && this.smoky(k, eye(k), o, c)) return false; return M.clear(k, eye(k), o, c) || M.clear(k, eye(k), o, o.y + (1.15 - o.duck * .35)); }
    think(k, dt) {
      const ai = k.ai, L = this.level, t = this.time, W = GUNS[k.gun], out = { mx: 0, mz: 0, yaw: k.yaw, pitch: k.pitch, gun: k.gun };
      if (t >= ai.next) {
        ai.next = t + .12 + this.r() * .06; let best = null, bd = 1e9;
        for (const o of this.men) { if (o.team === k.team || o.hp <= 0) continue; const d = Math.hypot(o.x - k.x, o.z - k.z, (o.y - k.y) * 1.5), a = Math.abs(wrap(Math.atan2(-(o.x - k.x), -(o.z - k.z)) - k.yaw)); if (!(a < 1.05 || d < 2.5 || (o === ai.foe && a < 1.7) || (t - o.shotAt < .4 && d < 14))) continue; if (d - (o === ai.foe ? 3 : 0) < bd && this.sees(k, o)) { bd = d - (o === ai.foe ? 3 : 0); best = o; } }
        if (best) { if (best !== ai.foe) { ai.aware = 0; ai.err = [this.r() - .5, this.r() - .5].map(v => v * 5); } ai.seen = { x: best.x, y: best.y, z: best.z, t }; } else if (ai.foe) { ai.path = []; ai.at = 0; }
        ai.foe = best;
        // Suara tembakan dekat menarik perhatian
        if (!best && (!ai.seen || t - ai.seen.t > 3)) for (const o of this.men) if (o.team !== k.team && t - o.shotAt < .3 && Math.hypot(o.x - k.x, o.z - k.z) < 22 && this.r() < .25) ai.seen = { x: o.x, y: o.y, z: o.z, t };
      }
      const o = ai.foe; let want = k.yaw, up = 0;
      if (o && o.hp > 0) {
        ai.aware += dt; const d = Math.hypot(o.x - k.x, o.z - k.z), ease = Math.exp(-ai.aware * 1.5), m = L.aim * (.45 + ease * 1.6) * ai.skill * (1 + Math.min(1, o.speed / 5) * .6); if (this.r() < dt * 3) ai.err = [(this.r() - .5) * 2, (this.r() - .5) * 2];
        ai.off = ai.off || [0, 0]; for (const i of [0, 1]) ai.off[i] += (ai.err[i] * m - ai.off[i]) * Math.min(1, dt * 7);
        const ty = o.y + 1.22 - o.duck * .4; want = Math.atan2(-(o.x - k.x), -(o.z - k.z)) + ai.off[0]; up = Math.atan2(ty - eye(k), d) + ai.off[1] * .7;
        const gap = Math.abs(wrap(want - k.yaw)); out.ads = d > (W.scope ? 5 : 9); ai.burst -= dt; if (ai.burst < -ai.rest) { ai.burst = d < 7 ? .5 + this.r() * .5 : .2 + this.r() * .35; ai.rest = .15 + this.r() * (d < 7 ? .2 : .5); }
        out.fire = ai.aware > L.react * ai.skill + (W.scope ? .3 : 0) && gap < (W.scope ? .05 : .12) && (!W.reach || d < W.reach) && (!W.scope || k.ads > .8 || d < 5) && ai.burst > 0 && !o.safe; if (GUNS[k.gun].auto === false && out.fire) out.fire = !k.trig;
        if (t > (ai.flip || 0)) { ai.flip = t + .5 + this.r() * .9; ai.side = this.r() < .5 ? -1 : 1; ai.low = d > 10 && this.r() < .3; } out.mx = ai.side * (d > 12 ? .6 : .95); out.mz = d > W.near[1] ? .8 : d < W.near[0] ? -.6 : 0; out.duck = ai.low; if (W.scope && d > 7) out.mx *= .45; if (W.reach && d > W.near[1]) { out.mz = 1; out.mx *= .5; out.duck = false; } if (k.reload && !(W.shell && k.ammo[k.gun] > 2)) out.mz = -.9;
        if (!k.ammo[k.main] && k.gun !== 1 && d < 8 && k.ammo[1] && !k.reload) out.gun = 1; ai.path = [];
      } else {
        ai.aware = Math.max(0, ai.aware - dt); if (k.gun !== k.main && !k.reload) out.gun = k.main; if (k.ammo[k.gun] < W.mag * .45) out.reload = true;
        // Lempar granat ke tempat musuh terakhir terlihat
        const s = ai.seen; if (k.nade && s && t - s.t > .2 && t - s.t < 3 && this.r() < dt * 3) { const d = Math.hypot(s.x - k.x, s.z - k.z), v2 = 182, q = v2 * v2 - 13 * (13 * d * d + 2 * (s.y + .3 - eye(k)) * v2); if (d > 7 && d < 19 && q > 0) { const y = Math.atan2(-(s.x - k.x), -(s.z - k.z)), p = Math.atan((v2 - Math.sqrt(q)) / (13 * d)), c = Math.cos(p); const w = M.ray(k.x, eye(k), k.z, -Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c, 3.5); if (!w) { k.yaw = y; out.yaw = y; out.arc = p; out.nade = true; } } }
        if (!ai.path.length || ai.at >= ai.path.length) this.route(k);
        const n = ai.path[ai.at]; if (n) {
          const dx = n.x - k.x, dz = n.z - k.z, d = Math.hypot(dx, dz); if (d < .42) ai.at++; const a = Math.atan2(-dx, -dz), look = ai.path[Math.min(ai.path.length - 1, ai.at + 3)]; want = Math.atan2(-(look.x - k.x), -(look.z - k.z)); if (ai.seen && t - ai.seen.t < 3) want = Math.atan2(-(ai.seen.x - k.x), -(ai.seen.z - k.z)); up = clamp((look.y - k.y) * .16, -.35, .35);
          const r = wrap(a - k.yaw); out.mx = -Math.sin(r); out.mz = Math.cos(r); out.run = !ai.seen || t - ai.seen.t > 5;
          ai.still = k.speed < .5 ? ai.still + dt : 0; if (ai.still > .7) { ai.still = 0; ai.path = []; ai.dodge = t + .4; ai.side = this.r() < .5 ? -1 : 1; } if (ai.dodge > t) { out.mx = ai.side; out.mz = -.4; }
        }
        if (ai.turnTo !== undefined) { want = ai.turnTo; if (Math.abs(wrap(want - k.yaw)) < .15) delete ai.turnTo; }
      }
      // Menjauh dari granat yang hampir meledak
      for (const b of this.nades) { if (b.s) continue; const dx = k.x - b.x, dz = k.z - b.z, d = Math.hypot(dx, dz) || .1; if (b.t < 1.5 && d < 5.5 && Math.abs(b.y - k.y) < 2.5) { const r = wrap(Math.atan2(-dx, -dz) - k.yaw); out.mx = -Math.sin(r); out.mz = Math.cos(r); out.duck = false; } }
      const dy = wrap(want - k.yaw), s = L.turn * dt * (o ? 1 : .8); out.yaw = wrap(k.yaw + clamp(dy * Math.min(1, dt * 11), -s, s)); out.pitch = k.pitch + (up - k.pitch) * Math.min(1, dt * 9); return out;
    }
    route(k) {
      const ai = k.ai, all = spots(), high = GUNS[k.main].scope && this.r() < .85, list = high ? all.filter(n => n.y > 6 && Math.abs(n.x) < M.HX && (this.free || n.x > 0 === !!k.team)) : all; let to; if (ai.seen && this.time - ai.seen.t < 9 && Math.hypot(ai.seen.x - k.x, ai.seen.z - k.z) > 2) { to = ai.seen; ai.seen = { ...ai.seen, t: ai.seen.t - 5 }; }
      else for (let i = 0; i < 12; i++) { to = list[Math.floor(this.r() * list.length)]; if (Math.abs(to.x) < 19 && Math.hypot(to.x - k.x, to.z - k.z) > 8) break; }
      const a = this.r() * 9, b = this.r() * 9; ai.path = M.path(k, to, n => .9 * (Math.sin(n.x * .5 + a) * Math.cos(n.z * .6 + b + n.y) + 1)); ai.at = Math.min(1, ai.path.length);
    }
  }
  function drift(b, dt) { // mengembalikan kerasnya pantulan
    b.vy -= 13 * dt; const v = Math.hypot(b.vx, b.vy, b.vz), l = v * dt; if (v <= .05) return 0; const h = M.ray(b.x, b.y, b.z, b.vx / v, b.vy / v, b.vz / v, l + .06); if (!h) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; return 0; }
    const t = Math.max(0, h.t - .06); b.x += b.vx / v * t; b.y += b.vy / v * t; b.z += b.vz / v * t; const c = b.vx * h.nx + b.vy * h.ny + b.vz * h.nz; b.vx = (b.vx - 1.42 * c * h.nx) * .72; b.vy = (b.vy - 1.42 * c * h.ny) * (h.ny ? 1 : .72); b.vz = (b.vz - 1.42 * c * h.nz) * .72; if (h.ny > 0 && Math.abs(b.vy) < .6) b.vy = 0; return Math.max(0, -c);
  }
  // Tubuh: kepala bulat, badan dan kaki balok
  function body(o, ox, oy, oz, dx, dy, dz, max) {
    const h = eye(o) + .02, cx = o.x - ox, cy = h - oy, cz = o.z - oz, b = cx * dx + cy * dy + cz * dz, q = cx * cx + cy * cy + cz * cz - b * b; if (b < 0 && Math.hypot(cx, cz) > 1) return null;
    if (q < .0256 && b > 0) { const t = b - Math.sqrt(.0256 - q); if (t < max) return { t, part: 'kepala' }; }
    let n = -1e9, f = 1e9; for (const [c, d, a, e] of [[ox, dx, o.x - .27, o.x + .27], [oy, dy, o.y, h - .13], [oz, dz, o.z - .27, o.z + .27]]) { const i = 1 / (d || 1e-12), p = (a - c) * i, r = (e - c) * i; n = Math.max(n, Math.min(p, r)); f = Math.min(f, Math.max(p, r)); }
    return n <= f && f > 0 && n < max ? { t: Math.max(0, n), part: oy + dy * Math.max(0, n) < o.y + .75 - o.duck * .35 ? 'kaki' : 'badan' } : null;
  }
  return { Match, GUNS, MAIN, KNIFE, NADE, SMOKE, PUFF, THICK, stock, LEVELS, GOAL, BIG, FREE, KILLS, MINS, FUSE, BLAST, SAFE, TIME, BACK, DT, eye, clamp, wrap };
})();
if (typeof module !== 'undefined') module.exports = RULES;
