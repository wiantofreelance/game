/* Peraturan pertandingan: waktu, bola keluar, offside, pelanggaran, kartu, advantage, penalti, perpanjangan waktu, adu penalti.
   Tidak menyentuh layar. Tahap: 'play' main, 'dead' peluit, 'set' menunggu tendangan, 'goal', 'half', 'end'. */
const LAGA = (() => {
  'use strict';
  const { L, W, RB, GW, hyp, clamp } = typeof BOLA === 'undefined' ? require('./bola.js') : BOLA;
  const BASE = [0, 45, 90, 105], SPAN = [45, 45, 15, 15], FREE = { throw: 1, goalkick: 1, corner: 1 };

  function install(g, opt = {}) {
    const b = g.ball, full = Math.max(20, (opt.mins || 8) * 30), zero = () => [0, 0], R = g.rule = { state: 'dead', half: 0, clock: 0, lost: 0, hand: !!opt.hand, t: 0, next: null, so: null, pen: false, first: 0, off: null, back: null, indirect: false, direct: null, adv: null, log: [], kicker: [0, 0], stat: { shot: zero(), on: zero(), pass: zero(), ok: zero(), poss: zero(), foul: zero(), off: zero(), corner: zero(), yellow: zero(), red: zero(), save: zero() } }, S = R.stat, at = t => g.dir[t], play = () => R.state === 'play';
    const len = () => R.half < 2 ? full : full / 3, added = () => R.added === undefined ? (R.added = clamp(Math.round(1 + R.lost / full * 9), 1, R.half < 2 ? 5 : 2) * len() / SPAN[R.half]) : R.added;
    R.minute = () => { const m = BASE[R.half] + R.clock / len() * SPAN[R.half], cap = BASE[R.half] + SPAN[R.half]; return R.clock < len() ? { m: Math.floor(m), s: Math.floor(m % 1 * 60), plus: 0 } : { m: cap, s: 0, plus: Math.max(1, Math.ceil(m - cap)), add: Math.round(added() / len() * SPAN[R.half]) }; };
    const min = () => { const q = R.minute(); return q.plus ? q.m + '+' + q.plus : String(q.m + 1); }, note = (k, o = {}) => { const e = { k, min: min(), ...o }; R.log.push(e); g.say(k, e); };
    const dead = (type, team, x, z, t, more) => { R.state = 'dead'; R.t = t; R.adv = null; R.off = null; g.pass = null; R.next = { type, team, x, z, ...more }; for (const m of g.men) { m.act = null; m.hug = false; } };

    // ---- offside ----
    const line = t => { const s = at(t), d = g.men.filter(m => m.team !== t).map(m => m.x * s).sort((p, q) => q - p); return Math.max(0, d[1] === undefined ? L : d[1]); }; R.line = line;
    R.ahead = o => { const s = at(o.team), x = o.x * s; return !R.so && x > 0 && x > b.x * s + .1 && x > line(o.team) + .1; };
    R.kicked = (m, a, head) => {
      const s = g.set, t = m.team; g.set = null; if (s) { R.state = 'play'; m.ban = true; R.indirect = s.type === 'indirect' || s.type === 'goalkick' ? t : false; R.direct = s.type === 'throw' ? t : null; R.pen = s.type === 'penalty'; if (R.so) R.so.t = 3.2; } else R.pen = false;
      const ids = s && FREE[s.type] || R.so ? [] : g.men.filter(o => o !== m && o.team === t && R.ahead(o)).map(o => o.id); R.off = ids.length ? { team: t, ids } : null; R.back = head || a.key === 'K' ? null : { team: t, by: m.id }; R.kicker[t] = m.id; R.shot = null; R.passer = null;
      if (a.key === 'K') { if (!R.so) S.shot[t]++; R.shot = { team: t, id: m.id }; } else if (!R.so) { S.pass[t]++; R.passer = m; }
    };
    R.touched = (m, kind) => {
      if (!play()) return; for (const o of g.men) if (o.ban && o !== m) { o.ban = false; if (kind !== 'save' || o.team !== m.team) { R.indirect = false; R.direct = null; } } const f = R.off;
      if (f) { if (m.team === f.team) { if (f.ids.includes(m.id) && kind !== 'save') { S.off[m.team]++; note('offside', { team: m.team, id: m.id }); dead('indirect', 1 - m.team, clamp(m.x, -L + 1, L - 1), clamp(m.z, -W + 1, W - 1), 1.5); return; } } else if (kind === 'take' || kind === 'kick') R.off = null; }
      if (R.back && (m.team !== R.back.team || !m.gk && m.id !== R.back.by && kind === 'take')) R.back = null; if (kind === 'take' && R.passer) { if (R.passer.team === m.team && R.passer !== m) S.ok[m.team]++; R.passer = null; } if (kind === 'save' && R.shot && R.shot.team !== m.team && !R.so) { S.on[R.shot.team]++; S.save[m.team]++; R.shot = null; }
      if (R.adv && (kind === 'take' || kind === 'save') && m.team !== R.adv.team) { const n = R.adv; R.adv = null; dead(n.type, n.team, n.x, n.z, 1.3, n); g.say('whistle', {}); }
    };
    R.feet = m => !!(R.back && R.back.team === m.team && R.back.by !== m.id);

    // ---- pelanggaran dan kartu ----
    function card(m, red) { if (m.off) return; m.yel = (m.yel || 0) + (red ? 0 : 1); const out = red || m.yel > 1; if (!red) S.yellow[m.team]++; if (out) { S.red[m.team]++; m.off = true; } note(out ? 'red' : 'yellow', { team: m.team, id: m.id, num: m.num, two: !red && out }); }
    R.foul = (m, o, sev) => {
      if (!play() || R.so) return; const t = o.team, s = at(t), x = o.x, z = o.z, box = x * s > L - 16.5 && Math.abs(z) < 20.16; S.foul[m.team]++; const had = b.own === 0 || b.own === o.id, clear = had && x * s > 12 && !g.men.some(k => k !== m && k.team === m.team && !k.gk && k.x * s > x * s - .5 && Math.abs(k.z - z) < 16);
      if (clear && !(box && sev < 2)) card(m, true); else if (sev === 2 ? g.rnd() < .75 : sev ? g.rnd() < .3 : clear) card(m, false); note('foul', { team: m.team, id: m.id, pen: box }); const n = { type: box ? 'penalty' : 'direct', team: t, x, z }, own = g.man(b.own);
      if (!box && !m.off && own && own.team === t && own !== o && own.x * s > -5) { R.adv = { ...n, t: 2 }; g.say('adv', {}); return; } dead(n.type, t, x, z, 1.7); g.say('whistle', {});
    };
    R.handball = m => { if (!play() || R.so) return; const s = -at(m.team), box = b.x * s > L - 16.5 && Math.abs(b.z) < 20.16; S.foul[m.team]++; note('hand', { team: m.team, id: m.id, pen: box }); dead(box ? 'penalty' : 'direct', 1 - m.team, b.x, b.z, 1.6); };

    // ---- gol dan bola keluar ----
    R.goal = t => {
      const s = Math.sign(b.x); if (R.so) { if (R.state === 'play') verdict(true); return; } if (!play()) return; if (R.indirect !== false || R.direct !== null) { const k = R.indirect !== false ? R.indirect : R.direct; if (k === t) return dead('goalkick', 1 - t, s * (L - 5.5), 5, 1.2); return dead('corner', t, s * L, (Math.sign(b.z) || 1) * W, 1.2); }
      const last = g.man(b.last), og = !!last && last.team !== t && !(R.shot && R.shot.team === t) && !last.gk, id = og ? last.id : R.kicker[t] || b.last; if (R.shot && R.shot.team === t) S.on[t]++; R.shot = null; g.score[t]++; g.goal = true; g.pass = null; R.state = 'goal'; R.t = opt.cheer || 5; const m = g.man(id); R.cheer = { team: t, id, side: Math.sign(m ? m.z : b.z) || 1 }; if (og) { const k = g.men.filter(o => o.team === t && !o.gk).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0]; if (k) R.cheer.id = k.id; } note('goal', { team: t, id, num: m ? m.num : 0, og, who: m && m.user }); R.next = { type: 'kickoff', team: 1 - t, x: 0, z: 0 };
    };
    R.out = () => {
      if (!play()) return; const sx = Math.sign(b.x) || 1, sz = Math.sign(b.z) || 1, last = g.man(b.last), lt = last ? last.team : 0; R.shot = null; if (R.so) return verdict(false); if (R.adv) { const n = R.adv; return dead(n.type, n.team, n.x, n.z, 1.2, n); }
      if (Math.abs(b.x) > L) { const def = at(0) === sx ? 1 : 0; if (lt === def) { S.corner[1 - def]++; note('corner', { team: 1 - def }); dead('corner', 1 - def, sx * L, sz * W, 1.3); } else dead('goalkick', def, sx * (L - 5.5), sz * 5, 1.2); } else dead('throw', 1 - lt, clamp(b.x, -L + .5, L - .5), sz * W, .9); g.say('out', { type: R.next.type });
    };

    // ---- bola mati ----
    function place(n) {
      for (const m of g.men.filter(m => m.off)) { if (g.mind) g.mind.sendOff(m); g.remove(m.id); } for (const m of g.men) { g.fresh(m); m.ban = false; } g.goal = false; g.wait = 0; g.pass = null; R.off = R.back = R.adv = R.passer = R.shot = null; R.indirect = false; R.direct = null; R.pen = false; let { type, team, x, z } = n; const s = at(team);
      if (type === 'penalty') { x = s * (L - 11); z = 0; } if (type === 'corner') { x = Math.sign(x) * (L - .25); z = Math.sign(z) * (W - .25); } if (type === 'throw') z = Math.sign(z) * (W + .12); if ((type === 'direct' || type === 'indirect') && Math.abs(x) > L - 5.5 && Math.abs(z) < 9.2) x = Math.sign(x) * (L - 5.5);
      const own = g.men.filter(m => m.team === team), gk = own.find(m => m.gk), pool = own.filter(m => !m.gk); let k; if (n.taker) k = n.taker; else if (type === 'goalkick') k = gk || pool[0]; else if (type === 'kickoff' || type === 'penalty') k = pool.slice().sort((p, q) => q.num - p.num)[pool.length > 1 ? 1 : 0]; else k = pool.slice().sort((p, q) => hyp(p.x - x, p.z - z) - hyp(q.x - x, q.z - z))[0]; k = k || gk; if (!k) return finish();
      Object.assign(b, { x, y: RB, z, vx: 0, vy: 0, vz: 0, spin: 0, own: k.id, last: k.id }); g.set = { type, team, taker: k.id, x, z, t: 0 }; R.state = 'set'; if (g.mind) g.mind.arrange(g.set, k); const f = type === 'throw' ? -Math.sign(z) * Math.PI / 2 : type === 'kickoff' ? s > 0 ? 0 : Math.PI : Math.atan2(-z, s * L - x); const gap = type === 'throw' || type === 'kickoff' ? .62 : type === 'indirect' ? 1.2 : 2.3; Object.assign(k, { gapb: gap, x: x - Math.cos(f) * gap, z: z - Math.sin(f) * gap, face: f, lead: f, fix: type === 'penalty' ? 2 : type === 'throw' ? false : 1, toss: type === 'throw' }); if (k.toss) { k.x = x; k.z = z; } g.say('set', { type, team }); g.say('cut', {});
    } R.place = place;
    function finish() { R.state = 'end'; R.win = R.so ? R.so.win : g.score[0] === g.score[1] ? -1 : g.score[0] > g.score[1] ? 0 : 1; g.say('end', { win: R.win }); }
    function period() {
      const n = R.half; g.say('half', { half: n }); if (n === 1 && (g.score[0] !== g.score[1] || opt.et === false)) return finish(); if (n === 3) { if (g.score[0] !== g.score[1]) return finish(); R.so = { kicks: [[], []], turn: g.rnd() < .5 ? 0 : 1, idx: [0, 0], t: 0 }; R.state = 'half'; R.t = 3.2; R.next = { shoot: true }; return; }
      R.state = 'half'; R.t = opt.rest || 3.4; R.next = { type: 'kickoff', team: n % 2 ? R.first : 1 - R.first, x: 0, z: 0, flip: true }; for (const m of g.men) { m.act = null; }
    }
    // ---- adu penalti ----
    function shooter() { const o = R.so, t = o.turn; g.dir = t ? [-1, 1] : [1, -1]; const list = g.men.filter(m => m.team === t).sort((p, q) => q.num - p.num), m = list[o.idx[t]++ % list.length]; place({ type: 'penalty', team: t, x: 0, z: 0, taker: m }); o.t = 0; }
    function verdict(ok) { const o = R.so; if (o.done) return; o.done = true; o.kicks[o.turn].push(ok ? 1 : 0); g.goal = ok; g.say(ok ? 'sogoal' : 'somiss', { team: o.turn }); const sum = a => a.reduce((x, y) => x + y, 0), [p, q] = o.kicks, a = sum(p), c = sum(q), lp = Math.max(0, 5 - p.length), lq = Math.max(0, 5 - q.length); R.state = 'dead'; R.t = 1.9; o.win = -1; if (p.length <= 5 && q.length <= 5 ? a > c + lq || c > a + lp || p.length === 5 && q.length === 5 && a !== c : p.length === q.length && a !== c) { o.win = a > c ? 0 : 1; R.next = { over: true }; } else { o.turn = 1 - o.turn; R.next = { shoot: true }; } }

    R.go = () => { R.t = 0; };
    R.before = h => {
      if (R.state === 'end') return; if (g.set) g.set.t += h; if (R.so) { if (play() && (R.so.t -= h) <= 0 || play() && g.man(b.own) && g.man(b.own).gk) verdict(false); } else if (R.state !== 'half') { R.clock += h; if (R.state !== 'play') R.lost += h; else if (b.last) { const m = g.man(b.own || b.last); if (m) S.poss[m.team] += h; } }
      if (R.adv && (R.adv.t -= h) <= 0) R.adv = null; const c = len(); if (!R.so && R.clock > c + added() && play() && !R.pen) { const over = R.clock - c - added(), m = g.man(b.own || b.last), deep = m && b.x * at(m.team) > 24 && !m.held; if (!deep || over > 9) { period(); return; } }
      if (R.state === 'play' || R.state === 'set') return; if ((R.t -= h) > 0) return; const n = R.next; R.next = null; if (!n) return; if (n.over) return finish(); if (n.shoot) { R.so.done = false; return shooter(); }
      if (n.flip) { R.half++; R.clock = R.lost = 0; R.added = undefined; g.dir = [-g.dir[0], -g.dir[1]]; } if (!R.so && R.clock > c + added() && n.type !== 'penalty' && !n.flip) return period(); place(n);
    };
    R.begin = () => { R.first = g.rnd() < .5 ? 0 : 1; place({ type: 'kickoff', team: R.first, x: 0, z: 0 }); }; return g;
  }
  return { install };
})();
if (typeof module !== 'undefined') module.exports = LAGA;
