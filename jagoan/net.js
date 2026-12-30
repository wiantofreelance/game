/* Menyamakan pertandingan di dua HP. Tiap HP langsung maju memakai tebakan bahwa lawan masih menekan tombol yang sama.
   Kalau tombol asli lawan ternyata berbeda, permainan mundur ke saat itu dan dihitung ulang dalam sekejap. */
(function (root) {
  'use strict';
  const MAXBACK = 34; // frame terjauh yang boleh ditebak sebelum menunggu lawan
  class Rollback {
    constructor(state, me, delay) {
      this.s = state; this.me = me; this.delay = delay; this.f = 0;
      this.mine = new Array(delay).fill(0); this.theirs = new Array(delay).fill(0); this.guess = [];
      this.conf = delay - 1; this.ack = delay - 1;     // tombol terakhir yang sudah diterima dan yang sudah diakui lawan
      this.saves = new Map(); this.dirty = Infinity; this.peer = 0; this.lead = 0; this.waits = 0; this.skipAt = 0;
    }
    run(out) {
      const f = this.f, r = f <= this.conf ? this.theirs[f] : this.theirs[this.conf] || 0, m = this.mine[f] || 0;
      this.saves.set(f, root.JAGOAN.clone(this.s)); this.saves.delete(f - MAXBACK - 8);
      this.guess[f] = r;
      root.JAGOAN.step(this.s, this.me ? r : m, this.me ? m : r);
      this.f++;
      for (const e of this.s.ev) out.push({ f, ...e });
    }
    fix(out) {
      if (this.dirty === Infinity) return;
      const end = this.f, from = this.saves.get(this.dirty);
      this.f = this.dirty; this.dirty = Infinity;
      this.s = root.JAGOAN.clone(from);
      while (this.f < end) this.run(out);
    }
    // Maju satu frame. Mengembalikan kejadian baru, atau null kalau sedang menunggu lawan.
    tick(input) {
      const out = []; this.fix(out);
      if (this.f - this.conf > MAXBACK) { this.waits++; return null; }
      // Yang berjalan lebih dulu menahan diri sesekali supaya keduanya seirama.
      if ((this.f - this.peer - this.lead) / 2 > 1.5 && this.f >= this.skipAt) { this.skipAt = this.f + 6; return out; }
      this.mine[this.f + this.delay] = input;
      this.run(out); return out;
    }
    packet() { return { t: 'i', f: this.ack + 1, b: this.mine.slice(this.ack + 1, this.f + this.delay), a: this.conf, n: this.f, v: this.f - this.peer }; }
    take(m) {
      if (!Array.isArray(m.b) || !Number.isInteger(m.f)) return;
      m.b.slice(0, 200).forEach((x, k) => {
        const f = m.f + k;
        if (f !== this.conf + 1) return;
        const b = x & 255; this.theirs[f] = b; this.conf = f;
        if (f < this.f && this.guess[f] !== b) this.dirty = Math.min(this.dirty, f);
      });
      if (Number.isInteger(m.a)) this.ack = Math.max(this.ack, Math.min(m.a, this.f + this.delay - 1));
      if (Number.isInteger(m.n) && m.n >= this.peer) { this.peer = m.n; this.lead = Number(m.v) || 0; }
    }
    // Keadaan yang sudah pasti, tidak mungkin berubah lagi.
    sure() { this.fix([]); const f = Math.min(this.conf + 1, this.f); return f === this.f ? this.s : this.saves.get(f); }
  }
  root.NET = { Rollback, MAXBACK };
})(globalThis);
