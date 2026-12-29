/* Aturan Senam Kribo. Tiap ronde 12 ketukan: 4 contoh instruktur, 4 giliran pemain, 4 hasil.
   Yang dinilai urutan gerakan dan jarak waktu antar gerakan. Semua benar: kribo naik satu tingkat. */
(function (root) {
  'use strict';
  const ROUNDS = 12;
  const beatOf = r => 60 / (92 + r * 4);      // makin lama makin cepat
  const tolOf = r => .15 - r * .0025;         // selisih jeda yang masih diterima, dalam detik
  const START = .28;                          // gerakan pertama boleh meleset sedikit lebih jauh

  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Posisi gerakan dalam setengah ketukan, 0 sampai 7. Selalu mulai di 0.
  function rhythm(rnd, r) {
    const count = r < 3 ? 3 : r < 6 ? 4 : r < 9 ? 4 + Math.floor(rnd() * 2) : 5 + Math.floor(rnd() * 2);
    const pool = r < 2 ? [2, 4, 6] : [1, 2, 3, 4, 5, 6, 7];
    for (;;) {
      const p = pool.slice(), s = [0];
      while (s.length < count) s.push(p.splice(Math.floor(rnd() * p.length), 1)[0]);
      s.sort((a, b) => a - b);
      const gaps = s.slice(1).map((x, i) => x - s[i]);
      // Jedanya harus bervariasi, supaya tidak cukup ditekan rata.
      if (new Set(gaps).size > 1) return s;
    }
  }
  function course(seed) {
    const rnd = random(seed), rounds = [];
    let t = 0;
    for (let r = 0; r < ROUNDS; r++) {
      const beat = beatOf(r), slots = rhythm(rnd, r), lanes = [];
      for (const _ of slots) {
        let l = Math.floor(rnd() * 3);
        const n = lanes.length;
        if (n > 1 && lanes[n - 1] === l && lanes[n - 2] === l) l = (l + 1) % 3;
        lanes.push(l);
      }
      const free = [2, 3, 4, 5, 6, 7].filter(s => !slots.includes(s));
      const fake = r > 7 && free.length ? { slot: free[Math.floor(rnd() * free.length)], lane: Math.floor(rnd() * 3) } : null;
      rounds.push({ r, beat, tol: tolOf(r), start: t, resp: t + 4 * beat, from: t + 4 * beat - START, to: t + 8 * beat + .3, end: t + 12 * beat,
        notes: slots.map((s, i) => ({ at: s * beat / 2, lane: lanes[i] })), fake: fake && { at: fake.slot * beat / 2, lane: fake.lane } });
      t += 12 * beat;
    }
    return { rounds, len: t };
  }

  class Player {
    constructor(c) {
      this.c = c;
      this.st = c.rounds.map(() => ({ i: 0, fail: null, where: 0, last: 0, err: 0 }));
      this.next = 0; this.lv = 0; this.err = 0; this.gaps = 0;
    }
    press(lane, t) {
      const R = this.c.rounds.find(x => t >= x.from && t < x.to);
      if (!R) return { k: this.c.rounds.some(x => t >= x.start && t < x.from) ? 'tunggu' : 'diam' };
      const s = this.st[R.r], bad = why => { s.fail = why; s.where = s.i + 1; return { k: 'gagal', why, where: s.where, r: R.r }; };
      if (s.fail) return { k: 'diam' };
      if (s.i >= R.notes.length) return bad('lebih');
      const n = R.notes[s.i];
      if (lane !== n.lane) return bad('gerakan');
      const e = s.i ? (t - s.last) - (n.at - R.notes[s.i - 1].at) : t - R.resp;
      if (Math.abs(e) > (s.i ? R.tol : START)) return bad(e < 0 ? 'cepat' : 'lambat');
      if (s.i) s.err += Math.abs(e);
      s.last = t; s.i++;
      return { k: 'ya', i: s.i, r: R.r, full: s.i === R.notes.length };
    }
    // Ronde yang baru selesai dinilai, atau null.
    tick(t) {
      const R = this.c.rounds[this.next];
      if (!R || t < R.to) return null;
      const s = this.st[this.next++];
      if (!s.fail && s.i < R.notes.length) { s.fail = 'kurang'; s.where = s.i + 1; }
      if (!s.fail) { this.lv++; this.err += s.err; this.gaps += R.notes.length - 1; }
      return { r: R.r, ok: !s.fail, why: s.fail, where: s.where };
    }
    // Rata-rata meleset per jeda, dalam milidetik. Penentu kalau tingkatnya seri.
    get miss() { return this.gaps ? Math.round(this.err / this.gaps * 1000) : 999; }
  }
  // Lawan latihan: rapi di ronde pelan, makin sering salah di ronde cepat.
  class Bot {
    constructor(c, skill = .9) {
      this.p = new Player(c); this.n = 0; this.plan = [];
      for (const R of c.rounds) {
        const slip = Math.random() > skill - R.r * .04 ? Math.floor(Math.random() * R.notes.length) : -1;
        R.notes.forEach((n, i) => this.plan.push({ t: R.resp + n.at + (Math.random() - .5) * .08, lane: i === slip ? (n.lane + 1) % 3 : n.lane }));
      }
    }
    tick(t) {
      let move = null;
      while (this.n < this.plan.length && this.plan[this.n].t <= t) {
        const a = this.plan[this.n++], k = this.p.press(a.lane, a.t).k;
        move = k === 'gagal' ? -1 : k === 'ya' ? a.lane : move;
      }
      return { move, done: this.p.tick(t) };
    }
  }
  root.SENAM = { ROUNDS, course, Player, Bot, beatOf };
})(globalThis);
