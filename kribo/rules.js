/* Aturan Joget Kribo: deretan panah, penilaian ketukan, dan skor. Tidak menyentuh layar atau suara.
   Satu ronde = 4 ketukan besar (8 ketukan musik). Panah muncul di ketukan 1, JOGET ditekan tepat di ketukan 4. */
(function (root) {
  'use strict';
  const ROUNDS = 20, MAX = 4, TEMPO = [{ name: 'Santai', bpm: 100 }, { name: 'Sedang', bpm: 116 }, { name: 'Cepat', bpm: 132 }];
  const GRADE = ['Perfect', 'Great', 'Cool', 'Bad', 'Miss'], PAY = [1, .7, .4, .15, 0], WINDOW = [.055, .105, .165, .25];
  const LEFT = 0, DOWN = 1, UP = 2, RIGHT = 3, flip = d => 3 - d; // kiri<->kanan, bawah<->atas

  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const chainBonus = n => 1 + Math.min(5, Math.max(0, n - 1)) * .2; // Perfect beruntun, sampai dua kali lipat
  // Seed yang sama menghasilkan deretan yang sama untuk semua pemain.
  function song(seed, tempo, red = true, bpm = TEMPO[tempo].bpm) {
    const rnd = random(seed), beat = 60 / bpm, big = beat * 2, rounds = [];
    for (let r = 0; r < ROUNDS; r++) {
      const last = r === ROUNDS - 1, n = last ? 9 : r < 3 ? 4 : r < 6 ? 5 : r < 9 ? 6 : r < 12 ? 7 : r < 15 ? 6 : 8;
      const arrows = [];
      while (arrows.length < n) {
        const d = Math.floor(rnd() * 4), k = arrows.length;
        if (k > 1 && arrows[k - 1].d === d && arrows[k - 2].d === d) continue;
        arrows.push({ d, red: false });
      }
      // Panah merah: tekan arah kebalikannya.
      if (red && r >= 12 && !last) for (let k = r < 15 ? 1 : 2; k > 0;) { const a = arrows[Math.floor(rnd() * n)]; if (!a.red) { a.red = true; k--; } }
      const start = r * big * 4;
      rounds.push({ r, arrows, start, hit: start + big * 3, end: start + big * 4, pay: n * 100 * (last ? 2 : 1), last });
    }
    const max = rounds.reduce((s, R, i) => s + Math.round(R.pay * chainBonus(i + 1)), 0);
    return { beat, big, rounds, len: rounds[ROUNDS - 1].end, max, tempo };
  }
  const grade = d => { const i = WINDOW.findIndex(w => Math.abs(d) <= w); return i < 0 ? 4 : i; };

  class Player {
    constructor(s) { this.song = s; this.now = 0; this.typed = 0; this.score = 0; this.chain = 0; this.best = 0; this.count = [0, 0, 0, 0, 0]; }
    // Memindahkan ke ronde yang sedang berjalan. Ronde yang tidak dijawab menjadi Miss.
    tick(t) {
      const out = [];
      while (this.now < ROUNDS && t > this.song.rounds[this.now].hit + WINDOW[3]) out.push(this.settle(4, 'lewat', 0));
      return out;
    }
    settle(g, why, d) {
      const R = this.song.rounds[this.now++];
      this.chain = g === 0 ? this.chain + 1 : 0; this.best = Math.max(this.best, this.chain); this.count[g]++;
      const pts = Math.round(R.pay * PAY[g] * chainBonus(this.chain));
      this.score += pts; this.typed = 0;
      return { k: 'nilai', r: R.r, g, why, d, pts, chain: this.chain };
    }
    // Ronde yang sudah tampil. Setelah dinilai, menunggu ronde berikutnya mulai.
    active(t) { const R = this.song.rounds[this.now]; return R && t >= R.start ? R : null; }
    press(dir, t) {
      const R = this.active(t);
      if (!R || this.typed >= R.arrows.length || t > R.hit + WINDOW[3]) return { k: 'diam' };
      const a = R.arrows[this.typed];
      if ((a.red ? flip(a.d) : a.d) === dir) { this.typed++; return { k: 'panah', full: this.typed === R.arrows.length }; }
      this.typed = 0; // salah satu, ulang dari awal
      return { k: 'ulang' };
    }
    hit(t) {
      const R = this.active(t);
      if (!R || t > R.hit + WINDOW[3] || t < R.hit - this.song.big) return { k: 'diam' }; // terlalu awal diabaikan
      if (this.typed < R.arrows.length) return this.settle(4, 'kurang', 0);
      const d = t - R.hit, g = grade(d);
      return this.settle(g, g === 4 || g === 3 ? (d < 0 ? 'cepat' : 'lambat') : '', d);
    }
  }
  // Lawan latihan. Nilainya diacak sesuai kemampuan, lewat hitungan skor yang sama.
  class Bot {
    constructor(s, skill) { this.p = new Player(s); this.skill = skill; }
    tick(t) {
      const p = this.p, R = this.p.song.rounds[p.now];
      if (!R || t < R.hit + .05) return null;
      const x = Math.random() + (R.arrows.length - 4) * .03 + (1 - this.skill) * .6;
      return p.settle(x < .3 ? 0 : x < .62 ? 1 : x < .85 ? 2 : x < 1 ? 3 : 4, '', 0);
    }
  }
  root.JOGET = { ROUNDS, MAX, TEMPO, GRADE, WINDOW, LEFT, DOWN, UP, RIGHT, flip, song, grade, chainBonus, Player, Bot };
})(globalThis);
