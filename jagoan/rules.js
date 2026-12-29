/* Aturan Jagoan RT. Semua angka bulat dan tidak ada acak, jadi dua HP yang menerima tombol yang sama
   selalu mendapat hasil yang sama. Jarak dalam 1/100 satuan, waktu dalam frame (60 per detik). y = tinggi dari tanah. */
(function (root) {
  'use strict';
  const KIRI = 1, KANAN = 2, LOMPAT = 4, TINJU = 8, TENDANG = 16, JURUS = 32;
  const HALF = 44000, MAXSEP = 38000, GRAV = 75, JUMP = 1500, BODY = 5200, COST = 30, ROUND = 60 * 60, WIN = 2, GUARD_AFTER = 3;
  const CH = [
    { name: 'Bang Jago', hp: 100, walk: 330, pow: 100, info: 'Seimbang', shot: { name: 'Sandal Melayang', v: 720, y: 8600, vy: 0, g: 0, r: 1500, dmg: 10 } },
    { name: 'Bu Yayuk', hp: 98, walk: 380, pow: 102, info: 'Paling lincah', shot: { name: 'Peluit Maut', v: 950, y: 9800, vy: 0, g: 0, r: 1700, dmg: 9 } },
    { name: 'Pak Hansip', hp: 101, walk: 285, pow: 103, info: 'Kuat tapi lambat', shot: { name: 'Kentongan Gelinding', v: 500, y: 1900, vy: 0, g: 0, r: 1900, dmg: 11 } },
    { name: 'Mas Kribo', hp: 100, walk: 320, pow: 100, info: 'Bolanya memantul', shot: { name: 'Bola Kribo', v: 560, y: 9000, vy: 500, g: 55, r: 1800, dmg: 11 } }
  ];
  // s mulai kena, a lama kena, r pulih. x jangkauan ke depan, y tinggi sasaran. gd = kerusakan pertahanan.
  const MOVE = {
    tinju: { s: 5, a: 3, r: 9, dmg: 6, gd: 13, stun: 19, push: 420, x: 7600, y0: 6500, y1: 11500 },
    tendang: { s: 9, a: 4, r: 15, dmg: 10, gd: 24, stun: 22, push: 760, x: 9400, y0: 3000, y1: 10000 },
    tinjuU: { s: 4, a: 10, r: 30, dmg: 7, gd: 14, stun: 20, push: 420, x: 6600, y0: 2500, y1: 11000 },
    tendangU: { s: 6, a: 12, r: 30, dmg: 10, gd: 22, stun: 24, push: 620, x: 7600, y0: -1500, y1: 7500 }
  };
  const newFighter = (ch, x, dir, meter) => ({ ch, x, y: 0, vx: 0, vy: 0, dir, hp: CH[ch].hp, meter, guard: 100, st: 'diam', t: 0, hit: 0, combo: 0, stun: 0, g: 0, inv: 0, idle: 0, prev: 0, buf: 0, bt: 0, jb: 0, tap: 0, tapf: -99, dash: 0, chain: 0 });
  const newMatch = (a, b) => ({ f: 0, phase: 'siap', pt: 0, round: 1, time: ROUND, wins: [0, 0], stop: 0, last: -1, shots: [], ev: [], p: [newFighter(a, -11000, 1, COST), newFighter(b, 11000, -1, COST)] });
  const clone = s => ({ ...s, wins: s.wins.slice(), shots: s.shots.map(x => ({ ...x })), p: s.p.map(x => ({ ...x })), ev: [] });
  const cut = (n, pct) => Math.trunc(n * pct / 100);
  const guarding = p => p.y === 0 && (p.st === 'tahan' || (p.st === 'diam' && p.idle >= GUARD_AFTER));
  const open = p => !p.inv && !['jatuh', 'bangun', 'dibanting'].includes(p.st);
  const set = (p, st) => { p.st = st; p.t = 0; p.hit = 0; };

  function read(s, p, input) {
    const inp = s.phase === 'tarung' ? input : 0, press = inp & ~p.prev;
    p.prev = inp; p.idle = inp ? 0 : Math.min(99, p.idle + 1);
    if (press & (TINJU | TENDANG | JURUS)) { p.buf = press & JURUS ? JURUS : press & TENDANG ? TENDANG : TINJU; p.bt = 7; }
    else if (p.bt > 0 && !s.stop && !--p.bt) p.buf = 0;
    if (press & LOMPAT) p.jb = 6; else if (p.jb > 0) p.jb--;
    const d = press & KANAN ? 1 : press & KIRI ? -1 : 0;
    p.dash = 0;
    if (d) { if (p.tap === d && s.f - p.tapf <= 14) { p.dash = d; p.tap = 0; } else p.tap = d; p.tapf = s.f; }
  }
  // Memulai serangan dari tombol yang tersimpan. true kalau jadi menyerang.
  function attack(s, i) {
    const p = s.p[i], o = s.p[1 - i], b = p.buf, fwd = p.dir > 0 ? KANAN : KIRI;
    if (!b) return false;
    p.buf = p.bt = 0;
    if (b === JURUS) {
      if (p.meter >= 100) { p.meter = 0; set(p, 'pamungkas'); s.stop = 26; s.ev.push({ k: 'pamungkas', w: i }); }
      else if (p.meter >= COST && !s.shots.some(x => x.o === i)) { p.meter -= COST; set(p, 'jurus'); s.ev.push({ k: 'jurus', w: i }); }
      else { s.ev.push({ k: 'kosong', w: i }); return false; }
    } else if (b === TINJU && p.prev & fwd && !p.chain && o.y === 0 && Math.abs(o.x - p.x) < 7400) set(p, 'banting');
    else { set(p, b === TINJU ? 'tinju' : 'tendang'); s.ev.push({ k: 'ayun', w: i }); }
    p.vx = p.st === 'tinju' ? p.dir * 270 : p.st === 'tendang' ? p.dir * 220 : 0; // melangkah sedikit supaya pukulan bisa disambung
    return true;
  }
  function act(s, i) {
    const p = s.p[i], o = s.p[1 - i], c = CH[p.ch], fight = s.phase === 'tarung';
    p.t++; if (p.inv > 0) p.inv--;
    const face = () => { if (o.x !== p.x) p.dir = o.x > p.x ? 1 : -1; };
    switch (p.st) {
      case 'diam': case 'jalan': {
        face(); p.chain = 0; p.combo = 0;
        const d = (p.prev & KANAN ? 1 : 0) - (p.prev & KIRI ? 1 : 0);
        p.vx = 0;
        if (!fight) { if (p.st === 'jalan') set(p, 'diam'); break; }
        if (attack(s, i)) break;
        if (p.jb) { p.jb = 0; set(p, 'lompat'); p.vy = JUMP; p.y = 1; p.vx = cut(d * c.walk, 125); s.ev.push({ k: 'lompat', w: i }); break; }
        if (p.dash) { set(p, 'lari'); p.g = p.dash; s.ev.push({ k: 'lari', w: i }); break; }
        if (d) { if (p.st !== 'jalan') set(p, 'jalan'); p.vx = cut(d * c.walk, d === p.dir ? 100 : 82); }
        else if (p.st !== 'diam') set(p, 'diam');
        break;
      }
      case 'lari': p.vx = cut(p.g * c.walk, 260 - p.t * 10); if (p.t > 3 && attack(s, i)) break; if (p.t >= 13) { p.vx = 0; set(p, 'diam'); } break;
      case 'lompat': if (p.buf === TINJU || p.buf === TENDANG) { set(p, p.buf === TINJU ? 'tinjuU' : 'tendangU'); p.buf = 0; s.ev.push({ k: 'ayun', w: i }); } break;
      case 'tinju': case 'tendang': {
        const m = MOVE[p.st]; p.vx = cut(p.vx, 86);
        // Pukulan yang masuk bisa disambung pukulan lain.
        if (p.hit === 1 && p.t >= m.s + m.a && p.buf && p.chain < 3) { p.chain++; if (attack(s, i)) break; }
        if (p.t >= m.s + m.a + m.r) set(p, 'diam');
        break;
      }
      case 'banting':
        if (p.hit && p.t === 24) {
          set(o, 'jatuh'); o.g = 0; o.y = 6000; o.vy = 700; o.vx = p.dir * 620; o.dir = -p.dir; damage(s, i, 14, false);
          s.stop = 6; s.ev.push({ k: 'banting', w: 1 - i, x: o.x, y: 6000 });
        }
        if (p.t >= (p.hit ? 40 : 30)) set(p, 'diam');
        break;
      case 'jurus': if (p.t === 12) fire(s, i, false); if (p.t >= 34) set(p, 'diam'); break;
      case 'pamungkas': if (p.t === 12) fire(s, i, true); if (p.t >= 42) set(p, 'diam'); break;
      case 'kena': case 'tahan': case 'pecah': p.vx = cut(p.vx, 88); if (p.t >= p.stun) set(p, 'diam'); break;
      case 'jatuh':
        if (p.y > 0) break;
        p.vx = cut(p.vx, 80); p.g++;
        if (p.g === 1) s.ev.push({ k: 'jatuh', w: i, x: p.x });
        if (p.g >= 32 && p.hp > 0) { set(p, 'bangun'); p.inv = 28; p.combo = 0; }
        break;
      case 'bangun': p.vx = 0; if (p.t >= 14) set(p, 'diam'); break;
      case 'menang': p.vx = 0; break;
    }
  }
  function damage(s, by, n, chip) {
    const p = s.p[by], o = s.p[1 - by], d = chip ? n : Math.max(1, cut(cut(n, CH[p.ch].pow), Math.max(40, 110 - o.combo * 10)));
    o.hp = Math.max(chip ? 1 : 0, o.hp - d);
    if (!chip) { p.meter = Math.min(100, p.meter + 5 + cut(d, 50)); o.meter = Math.min(100, o.meter + 3 + cut(d, 50)); }
    return d;
  }
  // big: 0 pukulan, 1 jurus, 2 pamungkas
  function strike(s, by, m, dir, big, x, y) {
    const p = s.p[by], o = s.p[1 - by];
    if (guarding(o)) {
      o.guard -= m.gd; set(o, 'tahan'); o.stun = 14 + big * 3; o.vx = dir * m.push; s.stop = 3;
      if (big) damage(s, by, big * 2 - 1, true);
      o.meter = Math.min(100, o.meter + 3); p.meter = Math.min(100, p.meter + 2);
      if (o.guard <= 0) { o.guard = 100; set(o, 'pecah'); o.stun = 62; s.stop = 10; s.ev.push({ k: 'pecah', w: 1 - by, x, y }); }
      else s.ev.push({ k: 'tahan', w: 1 - by, x, y });
      return 2;
    }
    o.combo = o.st === 'kena' ? o.combo + 1 : 1;
    const air = o.y > 0, d = damage(s, by, m.dmg, false);
    o.dir = -dir;
    if (o.hp <= 0 || o.combo >= 5 || air || big === 2) { set(o, 'jatuh'); o.g = 0; o.y = Math.max(1, o.y); o.vy = big === 2 ? 1000 : 720; o.vx = dir * (big === 2 ? 800 : 480); }
    else { set(o, 'kena'); o.stun = m.stun; o.vx = dir * m.push; }
    s.stop = big === 2 ? 12 : m.dmg >= 10 ? 7 : 5;
    s.ev.push({ k: 'kena', w: 1 - by, x, y, n: d, c: o.combo, big });
    return 1;
  }
  function fire(s, i, big) {
    const p = s.p[i], c = CH[p.ch].shot;
    s.shots.push({ o: i, ch: p.ch, big: big ? 1 : 0, x: p.x + p.dir * 4200, y: big ? Math.max(c.y, 6200) : c.y, vx: p.dir * cut(c.v, big ? 125 : 100), vy: big ? 0 : c.vy, g: big ? 0 : c.g, r: big ? 4600 : c.r, dmg: big ? 26 : c.dmg, t: 0 });
    s.ev.push({ k: 'tembak', w: i, big: big ? 1 : 0, ch: p.ch });
  }
  function move(s) {
    for (const p of s.p) {
      if (p.st === 'dibanting') continue;
      p.x += p.vx;
      if (p.y > 0) {
        p.y += p.vy; p.vy -= GRAV;
        if (p.y <= 0) { p.y = 0; p.vy = 0; if (p.st !== 'jatuh') { p.vx = 0; set(p, p.st === 'menang' ? 'menang' : 'diam'); p.buf = 0; } }
      }
    }
    const [a, b] = s.p, solid = p => p.st !== 'jatuh' && p.st !== 'dibanting';
    if (solid(a) && solid(b) && Math.abs(a.y - b.y) < 9500) {
      const d = b.x - a.x, gap = BODY - Math.abs(d);
      if (gap > 0) { const k = (d >= 0 ? 1 : -1) * Math.trunc((gap + 1) / 2); a.x -= k; b.x += k; }
    }
    const wall = p => { p.x = Math.max(-HALF, Math.min(HALF, p.x)); };
    wall(a); wall(b);
    const far = Math.abs(b.x - a.x) - MAXSEP;
    if (far > 0) { const k = (b.x > a.x ? 1 : -1) * Math.trunc((far + 1) / 2); a.x += k; b.x -= k; }
    // Terjepit di tembok: yang di depan yang mundur.
    if (solid(a) && solid(b) && Math.abs(a.y - b.y) < 9500 && Math.abs(b.x - a.x) < BODY) {
      const d = b.x >= a.x ? 1 : -1;
      if (Math.abs(a.x) === HALF) b.x = a.x + d * BODY; else if (Math.abs(b.x) === HALF) a.x = b.x - d * BODY;
    }
  }
  function resolve(s) {
    const hits = [];
    for (let i = 0; i < 2; i++) {
      const p = s.p[i], o = s.p[1 - i], m = MOVE[p.st];
      if (m && !p.hit && p.t >= m.s && p.t < m.s + m.a && open(o)) {
        const dx = (o.x - p.x) * p.dir;
        if (dx > -1500 && dx < m.x + 1200 && p.y + m.y0 < o.y + 13000 && p.y + m.y1 > o.y) hits.push([i, m]);
      }
      if (p.st === 'banting' && p.t === 5 && open(o) && o.y === 0 && o.st !== 'kena' && Math.abs(o.x - p.x) < 7600) hits.push([i, null]);
    }
    if (hits.length === 2 && !hits[0][1] && !hits[1][1]) { // sama-sama membanting: lepas
      for (const p of s.p) { set(p, 'tahan'); p.stun = 16; p.vx = -p.dir * 700; }
      s.ev.push({ k: 'tahan', w: 0, x: Math.trunc((s.p[0].x + s.p[1].x) / 2), y: 9000 });
    } else for (const [i, m] of hits) {
      const p = s.p[i], o = s.p[1 - i];
      if (!m) {
        if (hits.length === 2 || !open(o)) continue; // pukulan mengalahkan bantingan
        p.hit = 1; set(o, 'dibanting'); o.vx = 0; o.combo = 1; o.x = p.x + p.dir * 4200; s.ev.push({ k: 'tangkap', w: i }); continue;
      }
      p.hit = strike(s, i, m, p.dir, 0, o.x - p.dir * 1800, Math.max(o.y + 3000, p.y + Math.trunc((m.y0 + m.y1) / 2)));
      if (p.y === 0 && Math.abs(o.x) >= HALF - 200) p.vx = -p.dir * cut(m.push, 70);
    }
    for (const b of s.shots) {
      b.t++; b.x += b.vx; b.y += b.vy; b.vy -= b.g;
      if (b.g && b.y < b.r) { b.y = b.r; b.vy = 1050; s.ev.push({ k: 'pantul', w: b.o }); }
      const o = s.p[1 - b.o];
      if (open(o) && Math.abs(o.x - b.x) < b.r + 2200 && b.y + b.r > o.y && b.y - b.r < o.y + 13000) {
        b.dead = 1;
        strike(s, b.o, { dmg: b.dmg, gd: b.big ? 60 : 22, stun: 24, push: b.big ? 1100 : 700 }, b.vx > 0 ? 1 : -1, 1 + b.big, b.x, b.y);
      }
      if (Math.abs(b.x) > HALF + 9000) b.dead = 1;
    }
    for (const a of s.shots) for (const b of s.shots) if (a.o === 0 && b.o === 1 && !a.dead && !b.dead && Math.abs(a.x - b.x) < a.r + b.r && Math.abs(a.y - b.y) < a.r + b.r) {
      if (a.big <= b.big) a.dead = 1; if (b.big <= a.big || (a.dead && b.big === a.big)) b.dead = 1;
      s.ev.push({ k: 'tabrak', w: 0, x: Math.trunc((a.x + b.x) / 2), y: Math.trunc((a.y + b.y) / 2) });
    }
    s.shots = s.shots.filter(b => !b.dead);
  }
  function endRound(s, why) {
    const [a, b] = s.p, w = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
    s.last = w; if (w < 0) { s.wins[0]++; s.wins[1]++; } else s.wins[w]++;
    s.phase = 'usai'; s.pt = 0; s.ev.push({ k: why, w });
  }
  // Memajukan satu frame. a dan b = tombol yang ditekan pemain kiri dan kanan.
  function step(s, a, b) {
    s.ev = []; s.f++;
    read(s, s.p[0], a); read(s, s.p[1], b);
    if (s.stop > 0) { s.stop--; return s; }
    s.pt++;
    if (s.phase === 'siap' && s.pt >= 100) { s.phase = 'tarung'; s.pt = 0; s.ev.push({ k: 'mulai', w: 0 }); }
    if (s.phase === 'siap' && s.pt === 1) s.ev.push({ k: 'ronde', w: 0, n: s.round });
    act(s, 0); act(s, 1); move(s); resolve(s);
    if (s.phase === 'tarung') {
      if (s.f % 12 === 0) for (const p of s.p) if (p.meter < 100) p.meter++;
      if (s.f % 5 === 0) for (const p of s.p) if (p.guard < 100 && p.st !== 'tahan') p.guard++;
      s.time--;
      if (s.p.some(p => p.hp <= 0)) endRound(s, 'ko'); else if (s.time <= 0) endRound(s, 'waktu');
    } else if (s.phase === 'usai') {
      if (s.pt >= 50) for (const p of s.p) if (p.st === 'diam' && p.hp > 0 && (s.last < 0 || s.p[s.last] === p)) set(p, 'menang');
      if (s.pt >= 170) {
        if (s.wins[0] >= WIN || s.wins[1] >= WIN) { s.phase = 'tamat'; s.pt = 0; s.ev.push({ k: 'tamat', w: 0 }); }
        else { const [x, y] = s.p; s.round++; s.phase = 'siap'; s.pt = 0; s.time = ROUND; s.shots = []; s.p = [newFighter(x.ch, -11000, 1, x.meter), newFighter(y.ch, 11000, -1, y.meter)]; }
      }
    }
    return s;
  }
  // 0 atau 1 = pemenang, -1 = seri.
  const winner = s => s.wins[0] === s.wins[1] ? -1 : s.wins[0] > s.wins[1] ? 0 : 1;

  // Lawan latihan. Melihat keadaan dan menekan tombol seperti pemain biasa. level 0 sampai 2.
  class Bot {
    constructor(level) { this.skill = [.3, .62, .92][level]; this.gap = [26, 13, 5][level]; this.q = []; }
    next(s, i) {
      if (this.q.length) { const h = this.q[0]; if (--h[1] <= 0) this.q.shift(); return h[0]; }
      if (s.phase !== 'tarung') return 0;
      const p = s.p[i], o = s.p[1 - i], d = Math.abs(o.x - p.x), r = Math.random(), k = this.skill;
      const to = o.x > p.x ? KANAN : KIRI, away = to ^ 3, tap = (b, wait = this.gap) => this.q.push([b, 3], [0, 1 + Math.floor(Math.random() * wait)]);
      const shot = s.shots.find(b => b.o !== i && (p.x - b.x) * b.vx > 0 && Math.abs(p.x - b.x) < 13000);
      if (p.hit === 1 && (p.st === 'tinju' || p.st === 'tendang')) { if (r < k * .5) tap(r < k * .25 ? TINJU : TENDANG, 2); return 0; }
      if (!['diam', 'jalan', 'lompat', 'lari'].includes(p.st)) return 0;
      if (p.st === 'lompat') { if (d < 9500 && p.vy < 200 && r < k) tap(TENDANG, 3); return 0; }
      if (o.st === 'pecah' && d < 9500) { tap(TENDANG, 2); return 0; }
      if (shot && r < k) { if (Math.random() < .35 && !shot.big) this.q.push([LOMPAT | to, 3]); else this.q.push([0, 12]); return 0; }
      if ((MOVE[o.st] || o.st === 'jurus') && d < 12000 && r < k) { this.q.push([0, 9]); return 0; }
      if (d > 17000) {
        if (r < .22 * k && p.meter >= COST) tap(JURUS); else if (r < .3) this.q.push([to, 3], [0, 2], [to, 3], [0, 6]); else if (r < .82) this.q.push([to, 14]); else this.q.push([0, 12]);
      } else if (d > 9000) {
        if (r < .12) this.q.push([LOMPAT | to, 4]); else if (r < .2 && p.meter >= COST) tap(JURUS); else if (r < .34) tap(TENDANG); else if (r < .8) this.q.push([to, 7]); else this.q.push([0, 10 + this.gap]);
      } else if (guarding(o) && r < .38 * k && d < 7000) this.q.push([to, 1], [to | TINJU, 3], [0, this.gap]);
      else if (r < .34) tap(TINJU); else if (r < .56) tap(TENDANG); else if (r < .66) this.q.push([away, 12]); else this.q.push([0, 8 + this.gap]);
      return 0;
    }
  }
  root.JAGOAN = { KIRI, KANAN, LOMPAT, TINJU, TENDANG, JURUS, HALF, COST, WIN, CH, MOVE, newMatch, clone, step, winner, guarding, Bot };
})(globalThis);
