/* Aturan Balap Kampung: lintasan, gerak kendaraan, item, dan bot. Tidak menyentuh layar, jadi bisa dites dengan node.
   Tiap HP menghitung kendaraannya sendiri, termasuk kapan ia terkena item. HP pembuat room juga menghitung bot.
   Kendaraan orang lain ditampilkan dari kabar terakhir, jadi koneksi lambat tidak membuat setir terasa berat. */
(function (root) {
  'use strict';
  const W = 7, WALL = 14, LAPS = 3, MAX = 6, STEP = 1 / 60, TOP = 26, FAST = 36, LEAD = .1;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), mod = (a, n) => ((a % n) + n) % n;
  const wrap = a => mod(a + Math.PI, Math.PI * 2) - Math.PI;
  function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const CHARS = ['Momo', 'Oren', 'Kwek', 'Cici', 'Bobo', 'Kodi', 'Moni', 'Gembul'].map((name, i) => ({ name, kind: ['Hamster', 'Kucing', 'Bebek', 'Kelinci', 'Panda', 'Kodok', 'Monyet', 'Gajah'][i] }));
  // top: kecepatan, turn: kelincahan, acc: tarikan. Selisihnya kecil. Pinky sengaja paling unggul di semuanya.
  const CARS = [
    { name: 'Pinky', top: 1.025, turn: 1.12, acc: 1.2 },
    { name: 'Bajaj', top: .98, turn: 1.12, acc: 1.05 },
    { name: 'Angkot', top: 1.005, turn: .98, acc: 1.06 },
    { name: 'Jip', top: .985, turn: 1.02, acc: 1.2 },
    { name: 'Mobil Balap', top: 1.025, turn: .94, acc: .88 },
    { name: 'Pikap Sayur', top: 1.01, turn: 1, acc: .98 }
  ];
  const STD = { boxes: [.13, .4, .63, .86], turbo: [[.05, 0], [.33, -3.5], [.56, 3.5], [.79, 0]], jump: [[.24, 0], [.7, 0]] };
  const TRACKS = [
    { ...STD, name: 'Keliling Kampung', theme: 'kampung',
      pts: [[0, 0], [0, -75], [14, -135], [66, -165], [116, -135], [112, -82], [142, -40], [200, -48], [245, -10], [232, 52], [178, 76], [124, 66], [86, 98], [84, 150], [44, 176], [4, 140], [-4, 70]] },
    { ...STD, name: 'Pantai Senja', theme: 'pantai', jump: [[.2, 0], [.48, 0]],
      pts: [[0, 0], [0, -90], [30, -150], [95, -172], [160, -150], [215, -110], [272, -90], [312, -38], [296, 28], [240, 60], [175, 48], [122, 14], [78, 34], [68, 90], [44, 134], [8, 112], [0, 60]] },
    { ...STD, name: 'Pasar Malam', theme: 'malam', boxes: [.1, .34, .58, .82], turbo: [[.04, 3.5], [.28, 0], [.5, -3.5], [.74, 0]], jump: [[.43, 0], [.92, 0]],
      pts: [[0, 0], [2, -80], [-30, -128], [-86, -122], [-118, -78], [-168, -72], [-196, -118], [-246, -124], [-276, -76], [-262, -12], [-212, 14], [-152, 0], [-108, 28], [-112, 82], [-78, 122], [-24, 112], [-2, 62]] },
    { ...STD, name: 'Puncak Salju', theme: 'salju', jump: [[.17, 0], [.5, 0], [.76, 0]],
      pts: [[0, 0], [-2, -62], [28, -110], [80, -126], [112, -174], [166, -194], [214, -160], [212, -102], [168, -66], [152, -14], [188, 34], [182, 90], [130, 110], [82, 88], [40, 114], [6, 100], [-2, 56]] },
    { ...STD, name: 'Negeri Permen', theme: 'permen', turbo: [[.05, 0], [.3, 3.5], [.55, -3.5], [.74, 0], [.92, 0]],
      pts: [[0, 0], [0, -70], [-38, -120], [-100, -116], [-132, -68], [-184, -52], [-226, -96], [-284, -96], [-312, -42], [-282, 14], [-222, 24], [-180, 68], [-188, 128], [-136, 160], [-76, 148], [-24, 132], [-2, 74]] }
  ];
  const ITEMS = { pisang: 'Kulit pisang', sandal: 'Sandal', jamu: 'Jamu turbo', telolet: 'Telolet', angsa: 'Angsa ngamuk' };
  const LANES = [-4.5, -1.5, 1.5, 4.5];

  class Track {
    constructor(def) {
      const P = def.pts, n = P.length, raw = [];
      const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      for (let i = 0; i < n; i++) for (let j = 0; j < 60; j++) {
        const q = [-1, 0, 1, 2].map(k => P[mod(i + k, n)]);
        raw.push([0, 1].map(k => cr(q[0][k], q[1][k], q[2][k], q[3][k], j / 60)));
      }
      this.def = def; this.spread(raw);
      // Tikungan yang terlalu tajam dihaluskan sampai cukup lebar untuk dilewati.
      for (let i = 0; i < 60 && this.tight() < 19; i++) this.spread(this.pt.map((p, j) => [0, 1].map(k => { let t = 0; for (let m = -3; m <= 3; m++) { const q = this.pt[mod(j + m, this.n)]; t += k ? q.z : q.x; } return t / 7; })));
      this.boxes = def.boxes.flatMap(f => LANES.map(lat => ({ s: f * this.len, lat, ...this.at(f * this.len, lat) })));
      this.pads = [...def.turbo.map(([f, lat]) => ({ k: 'turbo', s: f * this.len, lat })), ...def.jump.map(([f, lat]) => ({ k: 'lompat', s: f * this.len, lat }))];
    }
    // Titik-titik berjarak sama, kira-kira 2 meter.
    spread(raw) {
      const cum = [0];
      raw.forEach((r, i) => { const b = raw[(i + 1) % raw.length]; cum.push(cum[i] + Math.hypot(b[0] - r[0], b[1] - r[1])); });
      this.len = cum[raw.length]; this.n = Math.round(this.len / 2); this.ds = this.len / this.n; this.pt = [];
      for (let i = 0, k = 0; i < this.n; i++) {
        const s = i * this.ds; while (cum[k + 1] < s) k++;
        const t = (s - cum[k]) / (cum[k + 1] - cum[k]), a = raw[k], b = raw[(k + 1) % raw.length];
        this.pt.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t });
      }
      this.pt.forEach((p, i) => { const a = this.pt[mod(i - 1, this.n)], b = this.pt[(i + 1) % this.n]; p.a = Math.atan2(b.x - a.x, b.z - a.z); });
    }
    // Jari-jari tikungan paling tajam.
    tight() { return Math.min(...this.pt.map((_, i) => this.ds * 6 / Math.abs(wrap(this.pt[(i + 3) % this.n].a - this.pt[mod(i - 3, this.n)].a) || 1e-9))); }
    // Titik di lintasan: s = jarak dari garis start, lat = geser ke kanan.
    at(s, lat = 0) {
      const f = mod(s, this.len) / this.ds, i = Math.floor(f) % this.n, t = f - Math.floor(f), p = this.pt[i], q = this.pt[(i + 1) % this.n];
      const a = p.a + wrap(q.a - p.a) * t;
      return { x: p.x + (q.x - p.x) * t - Math.cos(a) * lat, z: p.z + (q.z - p.z) * t + Math.sin(a) * lat, a };
    }
    // Dicari hanya di sekitar tempat terakhir, jadi tidak bisa memotong lintasan.
    locate(x, z, s) {
      const c = Math.round(mod(s, this.len) / this.ds); let best = Infinity, bi = 0;
      for (let k = -12; k <= 12; k++) { const i = mod(c + k, this.n), p = this.pt[i], d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < best) { best = d; bi = i; } }
      const p = this.pt[bi], dx = x - p.x, dz = z - p.z, sn = Math.sin(p.a), cs = Math.cos(p.a);
      return { s: bi * this.ds + clamp(dx * sn + dz * cs, -this.ds, this.ds), lat: -dx * cs + dz * sn, a: p.a };
    }
    gap(a, b) { return mod(a - b + this.len / 2, this.len) - this.len / 2; }
  }

  // Yang tertinggal mendapat item yang lebih kuat.
  function draw(place, count, r) {
    const f = count > 1 ? place / (count - 1) : .5;
    const w = place === 0 ? { pisang: 55, telolet: 25, jamu: 20 } : f < .7 ? { sandal: 38, jamu: 27, pisang: 20, telolet: 15 } : { jamu: 40, sandal: 28, angsa: 20, telolet: 12 };
    let n = r() * Object.values(w).reduce((a, b) => a + b);
    for (const k in w) if ((n -= w[k]) < 0) return k;
    return 'jamu';
  }

  class Race {
    // list: [{ id, name, char, car, bot }], mine: daftar id yang dihitung di HP ini.
    constructor({ track, list, mine, seed = 1 }) {
      this.track = new Track(TRACKS[track]); this.r = rng(seed); this.time = -3.8; this.haz = []; this.ev = []; this.out = []; this.no = 0; this.gone = new Set();
      this.karts = list.map((p, i) => {
        const s = -(6 + i * 4.5), lat = i % 2 ? 3 : -3, q = this.track.at(s, lat);
        return { ...p, own: mine.includes(p.id), auto: !!p.bot, x: q.x, z: q.z, a: q.a, px: q.x, pz: q.z, pa: q.a, v: 0, w: 0, h: 0, ph: 0, vh: 0, p: s, lat, steer: 0, drift: 0, charge: 0, boost: 0, spin: 0, inv: 0, item: null, roll: 0, got: {}, fin: null, pace: 1, off: false, ai: null, tx: q.x, tz: q.z, ta: q.a };
      });
    }
    kart(id) { return this.karts.find(k => k.id === id); }
    order() { return this.karts.slice().sort((a, b) => a.fin !== null || b.fin !== null ? (a.fin ?? Infinity) - (b.fin ?? Infinity) : b.p - a.p); }
    lap(k) { return clamp(Math.floor(k.p / this.track.len) + 1, 1, LAPS); }
    emit(e) { this.out.push(e); this.apply(e); }

    // inputs: { [id]: { steer, drift, brake, use } }
    step(inputs) {
      const dt = STEP, T = this.track; this.time += dt;
      for (const k of this.karts) { k.px = k.x; k.pz = k.z; k.pa = k.a; k.ph = k.h; }
      const human = Math.max(-1e9, ...this.karts.filter(k => !k.bot && k.fin === null).map(k => k.p));
      for (const k of this.karts) {
        k.spin = Math.max(0, k.spin - dt); k.inv = Math.max(0, k.inv - dt);
        if (!k.own) { this.follow(k, dt); continue; }
        const inp = this.time < 0 ? null : k.auto ? this.think(k, human) : inputs[k.id];
        this.drive(k, inp || {}, dt);
        if (this.time >= 0) { this.items(k, inp || {}, dt); if (k.fin === null && k.p >= LAPS * T.len) this.emit({ k: 'fin', id: k.id, t: Math.round(this.time * 1000) / 1000 }); }
      }
      this.hazards(dt);
    }
    drive(k, inp, dt) {
      const C = CARS[k.car], T = this.track, go = this.time >= 0, st = k.spin > 0 ? 0 : clamp(inp.steer || 0, -1, 1);
      k.steer += (st - k.steer) * Math.min(1, dt * 11);
      k.boost = Math.max(0, k.boost - dt);
      if (!go) return;
      const air = k.h > 0;
      k.off = !air && Math.abs(k.lat) > W + .9;
      const top = k.spin > 0 ? 0 : k.boost > 0 ? FAST : k.off ? 13 : TOP * C.top * k.pace;
      if (inp.brake && k.spin <= 0) k.v = Math.max(-7, k.v - 34 * dt);
      else if (k.v < top) k.v = Math.min(top, k.v + (k.boost > 0 ? 60 : 21 * C.acc * (1 - Math.max(0, k.v) / (top * 1.1))) * dt);
      else k.v = Math.max(top, k.v - (k.spin > 0 ? 38 : k.off ? 30 : 15) * dt);
      // Drift: tahan sambil belok, lepas untuk dorongan.
      if (!k.drift && inp.drift && Math.abs(st) > .3 && k.v > 14 && !air && k.spin <= 0) { k.drift = Math.sign(st); k.charge = 0; k.vh = 2.6; k.h = .01; this.ev.push({ k: 'drift', id: k.id }); }
      if (k.drift) {
        if (!inp.drift || k.v < 10 || k.spin > 0) {
          const lv = k.spin > 0 || k.v < 10 ? 0 : Race.level(k.charge);
          if (lv) { k.boost = Math.max(k.boost, lv === 2 ? 1.4 : .7); this.ev.push({ k: 'ngebut', id: k.id, lv }); }
          k.drift = 0; k.charge = 0;
        } else if (!k.off) k.charge += dt * (k.steer * k.drift > .1 ? 1.15 : .75);
      }
      k.w = (k.drift ? k.drift * (1.3 + .8 * k.steer * k.drift) : k.steer * 1.5 * clamp(k.v / 9, -1, 1)) * C.turn * (air && !k.drift ? .5 : 1);
      if (k.spin > 0) k.w = 0;
      k.a = wrap(k.a - k.w * dt);
      k.x += Math.sin(k.a) * k.v * dt; k.z += Math.cos(k.a) * k.v * dt;
      if (k.h > 0 || k.vh > 0) { k.h += k.vh * dt; k.vh -= 22 * dt; if (k.h <= 0) { if (k.vh < -5) this.ev.push({ k: 'mendarat', id: k.id }); k.h = k.vh = 0; } }
      for (const o of this.karts) if (o !== k && Math.abs(o.h - k.h) < 1.5) {
        const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz) || .01;
        if (d < 2.1) { const f = (2.1 - d) * .5 / d; k.x += dx * f; k.z += dz * f; if (!k.bump || this.time - k.bump > .5) { k.bump = this.time; this.ev.push({ k: 'senggol', id: k.id }); } }
      }
      const l = this.place(k);
      if (Math.abs(k.lat) > WALL) {
        const side = Math.sign(k.lat), q = T.at(l.s, side * WALL); k.x = q.x; k.z = q.z; k.lat = side * WALL;
        const d = wrap(k.a - l.a); // hidung dibelokkan pelan supaya tidak menempel di pagar
        if (Math.sin(d) * side < 0) { k.a = wrap(k.a - Math.sign(d) * Math.min(Math.abs(d), 3 * dt) * (Math.abs(d) < Math.PI / 2 ? 1 : -1)); if (k.v > 9) k.v -= 45 * dt; }
      }
      if (k.h < .3) for (const b of T.pads) if (Math.abs(T.gap(l.s, b.s)) < 2 && Math.abs(k.lat - b.lat) < (b.k === 'lompat' ? 3.4 : 2.2)) {
        if (k.pad === b && this.time - k.padAt < 1) continue;
        k.pad = b; k.padAt = this.time; this.ev.push({ k: b.k, id: k.id });
        if (b.k === 'turbo') k.boost = Math.max(k.boost, .9); else if (k.v > 8) { k.vh = 7.5; k.h = .31; k.boost = Math.max(k.boost, .5); }
      }
    }
    place(k) { const l = this.track.locate(k.x, k.z, k.p); k.p += this.track.gap(l.s, k.p); k.lat = l.lat; return l; }
    static level(c) { return c > 1.6 ? 2 : c > .7 ? 1 : 0; }

    items(k, inp, dt) {
      this.track.boxes.forEach((b, i) => {
        if ((k.got[i] || 0) > this.time || (k.x - b.x) ** 2 + (k.z - b.z) ** 2 > 3.6 || k.h > 2) return;
        k.got[i] = this.time + 4; this.ev.push({ k: 'kotak', id: k.id, i });
        if (!k.item && !k.roll && k.fin === null) k.roll = 1.1;
      });
      if (k.roll > 0 && (k.roll -= dt) <= 0) { k.roll = 0; k.item = draw(this.order().indexOf(k), this.karts.length, this.r); this.ev.push({ k: 'dapat', id: k.id }); }
      if (inp.use && k.item && k.spin <= 0 && k.fin === null) this.use(k);
      if (k.inv > 0 || k.fin !== null) return;
      for (const z of this.haz) {
        if (z.by === k.id && z.age < 1) continue;
        if (z.k === 'angsa' && z.to !== k.id) continue;
        if ((k.x - z.x) ** 2 + (k.z - z.z) ** 2 < (z.k === 'pisang' ? 2.6 : 5) && (k.h < 1.2 || z.k === 'angsa')) { this.emit({ k: 'hit', id: k.id, n: z.n, it: z.k, by: z.by }); break; }
      }
    }
    use(k) {
      const it = k.item; k.item = null;
      const run = this.order().filter(o => o !== k && o.fin === null), ahead = run.filter(o => o.p > k.p).pop();
      const to = it === 'sandal' ? ahead : it === 'angsa' ? run[0] : null;
      this.emit({ k: 'use', id: k.id, it, n: `${k.id}-${++this.no}-${Math.floor(this.r() * 1e6)}`, p: +(it === 'pisang' ? k.p - 3.6 : k.p + 2.5).toFixed(1), lat: +clamp(k.lat, -WALL + 1, WALL - 1).toFixed(1), to: to ? to.id : 0 });
    }
    // Kejadian bersama, dari HP ini maupun kabar dari HP lain.
    apply(e) {
      const k = this.kart(e.id); if (!k) return;
      if (e.k === 'fin') { if (k.fin !== null) return; k.fin = e.t; k.auto = true; k.item = null; k.roll = 0; }
      else if (e.k === 'use') {
        if (e.it === 'jamu') { if (k.own) k.boost = Math.max(k.boost, 2); }
        else if (e.it === 'telolet') {
          const near = (o, r) => (o.x - k.x) ** 2 + (o.z - k.z) ** 2 < r * r;
          this.haz.filter(z => near(z, 16)).forEach(z => this.drop(z.n));
          for (const o of this.karts) if (o !== k && o.own && o.inv <= 0 && o.fin === null && near(o, 16)) this.emit({ k: 'hit', id: o.id, n: '', it: 'telolet', by: k.id });
        } else if (ITEMS[e.it] && !this.gone.has(e.n)) this.haz.push({ k: e.it, n: e.n, by: e.id, p: e.p, lat: e.lat, to: e.to, age: 0, ...this.track.at(e.p, e.lat) });
      } else if (e.k === 'hit') { this.drop(e.n); if (k.own && k.inv > 0) return; k.spin = 1.1; k.inv = 2.8; k.boost = 0; k.drift = 0; k.charge = 0; }
      this.ev.push(e);
    }
    // Kabar "kena" kadang tiba sebelum kabar "lempar", jadi nomornya diingat.
    drop(n) { if (!n) return; this.gone.add(n); this.haz = this.haz.filter(z => z.n !== n); }
    hazards(dt) {
      const T = this.track;
      for (const z of this.haz.slice()) {
        z.age += dt;
        if (z.k === 'pisang') { if (z.age > 40) this.drop(z.n); continue; }
        const goal = this.kart(z.to), goose = z.k === 'angsa'; z.p += (goose ? 58 : 44) * dt;
        if (goal) {
          const d = T.gap(goal.p, z.p); // jarak ke sasaran
          if (goose || Math.abs(d) < 45) z.lat += clamp(goal.lat - z.lat, -14 * dt, 14 * dt);
          if (goose && Math.abs(d) < 3) z.p = goal.p;
          if (z.age > 1.5 && !goose && d < -12 && d > -60) { this.drop(z.n); continue; }
          if (goal.fin !== null) { this.drop(z.n); continue; }
        }
        Object.assign(z, T.at(z.p, z.lat));
        if (z.age > (goose ? 14 : 5)) this.drop(z.n);
      }
    }

    /* ---------- Bot, juga menyetir untuk yang sudah finis ---------- */
    think(k, human) {
      const T = this.track, r = this.r, ai = k.ai || (k.ai = { lane: k.lat, next: 0, skill: .93 + r() * .055, useAt: 0, drift: false });
      k.pace = k.fin !== null ? .75 : ai.skill + (human > -1e8 ? clamp((human - k.p) / 900, -.07, .07) : 0);
      if (this.time > ai.next) { ai.next = this.time + 1.2 + r() * 2; ai.lane = (r() * 2 - 1) * 4.6; }
      let lane = ai.lane;
      if (!k.item && !k.roll) for (const b of T.boxes) { const d = T.gap(b.s, k.p); if (d > 2 && d < 30 && Math.abs(b.lat - lane) < 1.6) lane = b.lat; }
      if (ai.skill > .945) for (const z of this.haz) if (z.k === 'pisang') { const d = T.gap(z.p, k.p); if (d > 0 && d < 24 && Math.abs(z.lat - lane) < 2.2) lane = z.lat + (z.lat > 0 ? -3 : 3); }
      const g = T.at(k.p + 7 + Math.max(0, k.v) * .42, lane), d = wrap(Math.atan2(g.x - k.x, g.z - k.z) - k.a), steer = clamp(-d * 2.8, -1, 1);
      const bend = wrap(T.at(k.p + 34).a - T.at(k.p + 4).a);
      ai.drift = ai.drift ? Math.abs(bend) > .35 && -d * k.drift > -.12 : Math.abs(bend) > .85 && Math.abs(steer) > .35 && steer * bend < 0;
      let use = false;
      if (k.item) {
        if (!ai.useAt) ai.useAt = this.time + .8 + r() * 3.5;
        if (this.time > ai.useAt) {
          const near = this.karts.some(o => o !== k && (o.x - k.x) ** 2 + (o.z - k.z) ** 2 < 170);
          use = k.item === 'jamu' ? Math.abs(bend) < .4 : k.item === 'telolet' ? near || this.time > ai.useAt + 8 : k.item === 'sandal' ? this.karts.some(o => o.p > k.p && o.p - k.p < 90) || this.time > ai.useAt + 6 : true;
        }
      } else ai.useAt = 0;
      return { steer, drift: ai.drift, brake: false, use };
    }

    /* ---------- Kabar antar-HP ---------- */
    pack(all) {
      const f = (n, d) => +n.toFixed(d);
      return this.karts.filter(k => all || k.own).map(k => { const o = k.own ? k : { ...k, x: k.tx, z: k.tz, a: k.ta }; return [k.id, f(o.x, 2), f(o.z, 2), f(o.a, 3), f(k.v, 1), f(k.w, 2), f(k.p, 1), f(k.h, 1), k.drift + 1 + (k.boost > 0 ? 4 : 0) + Race.level(k.charge) * 8]; });
    }
    take(rows, ok = () => true) {
      if (!Array.isArray(rows)) return;
      for (const m of rows.slice(0, MAX)) {
        if (!Array.isArray(m) || m.length < 9 || !m.every(Number.isFinite)) continue;
        const k = this.kart(m[0]); if (!k || k.own || !ok(k.id)) continue;
        [, k.tx, k.tz, k.ta, k.v, k.w, k.p] = m; k.th = clamp(m[7], 0, 6);
        k.v = clamp(k.v, -10, 45);
        k.drift = (m[8] & 3) - 1; k.boost = m[8] & 4 ? .4 : 0; k.charge = [0, 1, 2][m[8] >> 3 & 3] || 0;
        k.tx += Math.sin(k.ta) * k.v * LEAD; k.tz += Math.cos(k.ta) * k.v * LEAD; k.seen = this.time;
      }
    }
    follow(k, dt) {
      if (this.time - (k.seen ?? this.time) > 1) k.v *= .96; // lama tidak ada kabar: pelankan saja
      k.ta = wrap(k.ta - k.w * dt); k.tx += Math.sin(k.ta) * k.v * dt; k.tz += Math.cos(k.ta) * k.v * dt;
      k.x += Math.sin(k.a) * k.v * dt; k.z += Math.cos(k.a) * k.v * dt; k.a = wrap(k.a - k.w * dt);
      const far = Math.hypot(k.tx - k.x, k.tz - k.z) > 15, f = far ? 1 : .1;
      k.x += (k.tx - k.x) * f; k.z += (k.tz - k.z) * f; k.a = wrap(k.a + wrap(k.ta - k.a) * f);
      k.h += ((k.th || 0) - k.h) * .25; k.steer += (clamp(k.w / 1.5, -1, 1) - k.steer) * .2;
      this.place(k);
    }
    // Pemain yang terputus diteruskan bot di HP pembuat room.
    adopt(id) { const k = this.kart(id); if (k && !k.own) { k.own = true; k.auto = true; k.bot = true; k.vh = 0; k.charge = 0; k.drift = 0; } }
  }
  const POINTS = [10, 8, 6, 4, 2, 1];
  root.BALAP = { Track, Race, CHARS, CARS, TRACKS, ITEMS, W, WALL, LAPS, MAX, STEP, TOP, POINTS, draw, rng, clamp, mod, wrap };
})(globalThis);
