/* Penilaian Adu Cerdas. Salah atau tidak menjawab = 0.
   Jurus Dobel (x2) menggandakan nilai soal itu.
   Benar = setengah nilai soal + sampai setengah lagi sesuai kecepatan + bonus 20% untuk yang benar paling cepat. */
(function (root) {
  'use strict';
  const MAX = 6, BASE = [0, 100, 200, 300], LIMIT = [0, 12000, 15000, 20000], LEVEL = ['', 'Mudah', 'Sedang', 'Sulit'];
  const clampMs = (l, ms) => Math.max(0, Math.min(LIMIT[l], Math.round(Number(ms)) || 0));
  const points = (l, ms) => Math.round(BASE[l] / 2 + BASE[l] / 2 * (1 - clampMs(l, ms) / LIMIT[l]));
  // answers: [{ id, k, ms }], right = nomor pilihan yang benar
  function score(l, right, answers) {
    const ok = answers.filter(a => a.k === right), best = Math.min(...ok.map(a => a.ms));
    return answers.map(a => {
      const good = a.k === right, fast = good && a.ms === best;
      return { ...a, ok: good, fast, pts: good ? (points(l, a.ms) + (fast ? BASE[l] * .2 : 0)) * (a.x2 ? 2 : 1) : 0 };
    });
  }
  // Urutan akhir: poin, lalu jumlah benar, lalu total waktu jawaban benar.
  const rank = ps => ps.slice().sort((a, b) => b.score - a.score || b.right - a.right || a.time - b.time);
  root.KUIS = { MAX, BASE, LIMIT, LEVEL, clampMs, points, score, rank };
})(globalThis);
