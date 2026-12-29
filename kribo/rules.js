/* Aturan Ayam Kribo: urutan gerakan, penilaian ketukan, dan tinggi rambut. Tidak menyentuh layar atau suara. */
(function (root) {
  'use strict';
  const BPM = 116, BEAT = 60 / BPM, BARS = 20, LEN = BARS * 4 * BEAT;
  const PAS = .07, OKE = .15;          // selisih waktu yang masih diterima, dalam detik
  const MASH = [[9, 11], [18, 20]];    // bar "Sasak!": tekan tombol apa saja secepatnya

  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Seed yang sama menghasilkan urutan yang sama, jadi kedua pemain mendapat gerakan yang persis sama.
  function chart(seed) {
    const rnd = random(seed), notes = [];
    const zones = MASH.map(([a, b]) => ({ from: a * 4 * BEAT, to: b * 4 * BEAT }));
    for (let bar = 0; bar < BARS; bar++) {
      if (MASH.some(([a, b]) => bar >= a && bar < b)) continue;
      const level = bar < 4 ? 0 : bar < 9 ? 1 : 2;
      for (let half = 0; half < 8; half++) {
        const on = half % 2 === 0, strong = half % 4 === 0;
        const p = on ? (strong ? 1 : [.4, .85, .95][level]) : [0, .16, .4][level];
        if (rnd() >= p) continue;
        let lane = Math.floor(rnd() * 3);
        const n = notes.length;
        if (n > 1 && notes[n - 1].lane === lane && notes[n - 2].lane === lane) lane = (lane + 1) % 3;
        notes.push({ t: (bar * 4 + half / 2) * BEAT, lane });
      }
    }
    return { notes, zones };
  }

  class Player {
    constructor(c) {
      this.chart = c;
      this.done = new Array(c.notes.length).fill(null);
      this.first = 0; // gerakan pertama yang belum dinilai
      Object.assign(this, { h: 10, combo: 0, best: 0, pas: 0, oke: 0, salah: 0, lastMash: -1 });
    }
    get mult() { return 1 + Math.min(4, Math.floor(this.combo / 8)) * .5; }
    zone(t) { return this.chart.zones.find(z => t >= z.from && t < z.to) || null; }
    fail(i) {
      if (i >= 0) this.done[i] = 'salah';
      this.salah++; this.combo = 0;
      this.h = Math.max(10, this.h - 4 - this.h * .02);
    }
    // Gerakan yang terlewat. Mengembalikan jumlahnya.
    tick(t) {
      let n = 0;
      while (this.first < this.done.length && (this.done[this.first] || this.chart.notes[this.first].t < t - OKE)) {
        if (!this.done[this.first]) { this.fail(this.first); n++; }
        this.first++;
      }
      return n;
    }
    press(lane, t) {
      this.tick(t);
      let same = -1, any = -1;
      const { notes } = this.chart, gap = i => Math.abs(notes[i].t - t);
      for (let i = this.first; i < notes.length && notes[i].t <= t + OKE; i++) {
        if (this.done[i]) continue;
        if (any < 0 || gap(i) < gap(any)) any = i;
        if (notes[i].lane === lane && (same < 0 || gap(i) < gap(same))) same = i;
      }
      if (same >= 0) {
        const k = gap(same) <= PAS ? 'pas' : 'oke';
        this.done[same] = k; this[k]++;
        this.combo++; this.best = Math.max(this.best, this.combo);
        this.h += (k === 'pas' ? 3 : 1.6) * this.mult;
        return { k, i: same, attack: this.combo % 15 === 0 };
      }
      if (any >= 0) { this.fail(any); return { k: 'salah', i: any }; }
      if (this.zone(t)) {
        if (t - this.lastMash < .07) return { k: 'diam' };
        this.lastMash = t; this.h += 1.3;
        return { k: 'sasak' };
      }
      if (t < 0 || t > LEN) return { k: 'diam' };
      this.combo = 0; this.h = Math.max(10, this.h - 2);
      return { k: 'kosong' };
    }
  }
  // Lawan latihan. Menekan lewat aturan yang sama dengan pemain.
  class Bot {
    constructor(c, skill = .88) {
      this.p = new Player(c);
      this.plan = c.notes.map(n => ({ t: n.t + (Math.random() - .5) * .2, lane: Math.random() < skill ? n.lane : -1 }));
      this.n = 0; this.mash = 0;
    }
    tick(t) {
      let move = -1, attack = false;
      while (this.n < this.plan.length && this.plan[this.n].t <= t) {
        const a = this.plan[this.n++];
        if (a.lane < 0) continue;
        attack = !!this.p.press(a.lane, a.t).attack || attack; move = a.lane;
      }
      if (this.p.zone(t) && t - this.mash > .17) { this.mash = t; this.p.press(0, t); move = Math.floor(Math.random() * 3); }
      this.p.tick(t);
      return { move, attack };
    }
  }
  root.KRIBO = { BPM, BEAT, BARS, LEN, OKE, chart, Player, Bot, random };
})(globalThis);
