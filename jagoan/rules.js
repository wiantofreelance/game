/* Aturan Jagoan RT. Semua angka bulat dan tidak ada acak, jadi dua HP yang menerima tombol yang sama
   selalu mendapat hasil yang sama. Jarak dalam 1/100 satuan, waktu dalam frame (60 per detik). y = tinggi dari tanah. */
(function (root) {
  'use strict';
  const KIRI = 1, KANAN = 2, LOMPAT = 4, TINJU = 8, TENDANG = 16, JURUS = 32, JONGKOK = 64, BANTING = 128;
  const HALF = 44000, MAXSEP = 38000, GRAV = 75, FLOAT = 56, JUMP = 1500, BODY = 5200, COST = 30, GUARD_AFTER = 3;
  const CH = [
    { name: 'Bang Jago', hp: 100, walk: 330, pow: 101, info: 'Sarungnya mencambuk dari jauh, tapi rugi kalau meleset', combo: ['dTT', 'T', 'fT', 'TTB'], shot: { name: 'Sandal Melayang', v: 720, y: 8600, vy: 0, g: 0, r: 1500, dmg: 10 } },
    { name: 'Bu Yayuk', hp: 98, walk: 380, pow: 103, info: 'Tekan tombol pas hitungan, pukulannya jadi kilat', irama: 1, combo: ['fK', 'TT', 'KKT', 'TTTT'], shot: { name: 'Peluit Maut', v: 950, y: 9800, vy: 0, g: 0, r: 1700, dmg: 9 } },
    { name: 'Pak Ded', hp: 101, walk: 285, pow: 116, info: 'Menunggu, menangkis, lalu memborgol lawan', tangkis: 1, rantai: 1, combo: ['dT', 'T', 'fT', 'TT'], shot: { name: 'Kentongan Gelinding', v: 500, y: 1900, vy: 0, g: 0, r: 1900, dmg: 11 } },
    { name: 'Mas Kribo', hp: 100, walk: 320, pow: 99, info: 'Joget menipu, bisa bertarung dari lantai', rendah: 's', combo: ['bK', 'T', 'fT', 'TTT'], shot: { name: 'Bola Kribo', v: 560, y: 9000, vy: 500, g: 55, r: 1800, dmg: 11 } },
    { name: 'Bang Ojek', hp: 98, walk: 370, pow: 103, info: 'Kakinya tidak berhenti menendang, bantingannya lemah', combo: ['bK', 'KKK', 'fK'], lempar: 10, shot: { name: 'Helm Terbang', v: 800, y: 8800, vy: 0, g: 0, r: 1700, dmg: 10 } },
    { name: 'Mbak Jamu', hp: 100, walk: 345, pow: 101, info: 'Combo udara panjang, dan bisa meracik jamu', racik: 1, combo: ['bT', 'T', 'fT', 'TTT'], shot: { name: 'Botol Jamu', v: 640, y: 8600, vy: 260, g: 28, r: 1600, dmg: 11 } },
    { name: 'Mang Bakso', hp: 103, walk: 290, pow: 100, info: 'Tahan banting, sekali pukul terasa berat', combo: ['bK', 'T', 'fK', 'TTT'], shot: { name: 'Bakso Urat', v: 620, y: 7000, vy: 300, g: 65, r: 1900, dmg: 11 } },
    { name: 'Engkong Silat', hp: 97, walk: 300, pow: 86, info: 'Tongkat dan tiga kuda-kuda, paling sulit dikuasai', rendah: 'sv', combo: ['dTK', 'T', 'fT', 'TTTT'], shot: { name: 'Tongkat Terbang', v: 860, y: 8600, vy: 0, g: 0, r: 1800, dmg: 9 } },
    { name: 'Salam Binjai', hp: 99, walk: 375, pow: 82, info: 'Tidak bisa menendang, tapi tinjunya tidak ada habisnya', lempar: 9, combo: ['bT', 'T', 'fT', 'TTTT'], shot: { name: 'Sarung Tinju Nyasar', v: 780, y: 8800, vy: 0, g: 0, r: 1700, dmg: 10 } },
    { name: 'Acek Kue Gunting', hp: 99, walk: 335, pow: 111, info: 'Gunting, gerobak motor, dan lemparan kue yang selalu acak', combo: ['bK', 'T', 'fT', 'TTTT'], shot: { name: 'Gerobak Kue Gunting', v: 700, y: 8600, vy: 0, g: 0, r: 1700, dmg: 10, kue: 1 } },
    { name: 'Barong', hp: 100, walk: 318, pow: 100, info: 'Pegulat bertopeng barong Bali, bantingannya sambung-menyambung', gulat: 1, pam: 'Smackdown Barong', combo: ['dT', 'T', 'fT', 'TTB'], shot: { name: 'Bola Api', v: 740, y: 8600, vy: 0, g: 0, r: 1800, dmg: 11 } },
    { name: 'Mpu Macan', hp: 95, walk: 335, pow: 96, info: 'Petapa sakti dengan silat cakar, menjelma harimau putih saat pamungkas', jelma: 1, rendah: 's', pam: 'Laser Macan Putih', combo: ['bK', 'T', 'fT', 'TTTT'], shot: { name: 'Bola Ungu', v: 690, y: 8600, vy: 0, g: 0, r: 1700, dmg: 10 } }
  ];
  // Kue lemparan Acek: memantul, berat, cepat, dan lengket.
  const KUE = [
    { nama: 'Uyen', v: 620, y: 7000, vy: 300, g: 65, r: 1800, dmg: 10 }, { nama: 'Chai Thao Koe', v: 540, y: 8400, vy: 0, g: 0, r: 2000, dmg: 13 },
    { nama: 'Pokpia', v: 1000, y: 8600, vy: 0, g: 0, r: 1500, dmg: 8 }, { nama: 'Chee Chong Fan', v: 680, y: 8600, vy: 240, g: 26, r: 1800, dmg: 7, stun: 38 }
  ];
  /* Gerakan. h = tinggi serangan: 2 atas (lewat di atas orang jongkok), 1 tengah (menembus tahan jongkok), 0 bawah (menembus tahan berdiri).
     s mulai kena, a lama kena, r pulih, gd = kerusakan pertahanan, x jangkauan, step = langkah maju.
     lift melambungkan lawan, kd menjatuhkan, low = badan merunduk saat menyerang.
     gasing: lawan yang melambung berputar naik lagi, sekali per combo. tarik: menyeret lawan mendekat. tepis: menghalau lemparan.
     cl: melambungkan kalau memotong serangan lawan. isi: tombol ditahan supaya makin kuat (paling lama sekian frame).
     diam: tidak memukul. elak: tidak bisa dipukul di awal gerakan. ulang: memukul berkali-kali tiap sekian frame, diperpanjang dengan terus menekan tinju.
     kebal: tetap maju walau terkena satu pukulan. silau: yang menahannya terlambat membalas. kaget: yang sedang menyerang tersentak lama.
     minum dan tumpah: memakai satu botol racikan. kuda: berakhir di kuda-kuda. kb: berakhir di kuda-kuda kalau arah mundur ditahan. */
  const mk = (h, s, a, r, dmg, gd, stun, push, x, step, anim, o) => ({ h, s, a, r, dmg, gd, stun, push, x, step, anim, y0: [-1000, 3000, 6500][h], y1: [3500, 10800, 11800][h], ...o });
  const T = mk(2, 5, 3, 9, 6, 12, 16, 330, 7600, 300, 'tinju'), T2 = mk(2, 6, 3, 10, 5, 10, 17, 300, 7900, 380, 'tinju2'), T2m = { ...T2, h: 1, y0: 3000, anim: 'sikut' };
  const K = mk(1, 9, 4, 15, 9, 22, 20, 480, 9400, 240, 'tendang'), K2 = mk(1, 9, 4, 15, 6, 16, 20, 330, 9200, 420, 'dengkul'), K2l = { ...K2, h: 0, y0: -1000, y1: 3500, dmg: 5, anim: 'sapu', low: 1 };
  // Pukulan terakhir sebuah rangkaian (menjatuhkan), dan pukulan yang melambungkan.
  const LAST = {
    dorong: [1, 9, 4, 20, 8, 20, 22, 900, 8800, 470], palu: [1, 10, 4, 21, 9, 22, 24, 800, 8800, 480], sundul: [1, 10, 4, 21, 9, 22, 24, 900, 8800, 480], tampar: [2, 9, 4, 19, 8, 18, 22, 800, 8800, 470], pinggul: [1, 9, 4, 20, 8, 18, 22, 900, 8800, 480],
    putar: [2, 10, 5, 19, 9, 18, 22, 760, 9600, 470], kapak: [1, 11, 4, 20, 9, 24, 24, 700, 9600, 470], samping: [1, 10, 4, 20, 9, 22, 22, 1000, 10000, 460], sapu: [0, 10, 4, 21, 6, 14, 22, 420, 9600, 450], lambung: [1, 9, 5, 21, 8, 18, 22, 600, 9400, 460], uppercut: [1, 9, 5, 21, 8, 18, 22, 600, 9000, 460]
  };
  const fin = (anim, nama, o) => mk(...LAST[anim], anim, { kd: 1, nama, ...(anim === 'sapu' ? { low: 1 } : {}), ...o });
  const up = (anim, nama) => mk(1, 9, 4, 16, 7, 18, 24, 200, 8800, 470, anim, { lift: 1290, nama });
  const AIR = { y1: 17000 }; // mengenai lawan yang sedang melambung
  const mv = (h, s, a, r, dmg, gd, stun, push, x, step, nama, o) => mk(h, s, a, r, dmg, gd, stun, push, x, step, '', nama ? { nama, ...o } : o), KD = { kd: 1 }, LOW = { low: 1 };
  const K3 = { ...K2, dmg: 5, anim: 'tendang' }, T2h = { ...T2m, dmg: 6, x: 8800, step: 500 }, KTm = { ...T2h, dmg: 5 };
  // Menangkap lawan: bawah = hanya yang jongkok, udara = juga yang melambung, sambung = juga yang sedang terkena pukulan.
  const cekal = (s, a, r, x, step, o) => mk(1, s, a, r, 0, 0, 0, 0, x, step, '', { cekal: 1, ...o });
  // Kunci: arah (f maju, b mundur, d jongkok) s, u, v kuda-kuda) lalu urutan tombol, T tinju, K tendang, B banting.
  const MV = [
    { // Bang Jago: silat dengan sarung sebagai cambuk
      T: { ...T, anim: 'jTusuk' }, TT: { ...T2, anim: 'jTepak', kb: 1 }, TTT: fin('dorong', 'Gebuk Bantal', { anim: 'jGebuk' }), TTK: fin('putar', 'Paket Komplit', { anim: 'jPutar' }), TTB: mk(1, 10, 4, 24, 10, 20, 24, 500, 9200, 500, 'jGulung', { kd: 1, nama: 'Gulung Sarung', ...AIR }),
      TK: { ...K2, anim: 'jDengkul' }, TKK: fin('kapak', 'Palu Sandal', { anim: 'jKapak' }),
      K: { ...K, anim: 'jDepan' }, KK: { ...K2, anim: 'jDengkul' }, KKT: { ...up('uppercut', 'Obral Kaki'), anim: 'jCungkil' }, KT: { ...KTm, anim: 'jSikut', kb: 1 }, KTK: fin('samping', 'Geser Lemari', { anim: 'jSamping' }),
      fT: mk(2, 14, 4, 23, 8, 16, 22, 480, 17000, 60, 'jSlepet', { gasing: 1, nama: 'Slepet Sarung', ...AIR }), fTT: mk(1, 12, 4, 25, 7, 18, 22, 800, 16000, 120, 'jBalik', { nama: 'Cambuk Dua Arah', kb: 1 }),
      dT: mk(0, 13, 4, 20, 5, 10, 21, 220, 13500, 60, 'jBetis', { low: 1, nama: 'Slepet Betis' }), dTT: mk(1, 10, 4, 19, 7, 18, 24, 120, 13000, 470, 'jTimba', { lift: 1330, nama: 'Timba Sumur' }), dTK: fin('samping', 'Cangkul Sawah', { anim: 'jCangkul' }),
      bT: mk(1, 9, 6, 11, 5, 14, 19, 330, 8800, 160, 'jKitir', { kuda: 1, nama: 'Sarung Siap' }), bK: mk(1, 11, 8, 18, 8, 18, 22, 900, 10400, 0, 'jKelambu', { tepis: 1, nama: 'Kibas Kelambu' }), bB: mk(1, 17, 4, 27, 4, 10, 34, 0, 16000, 0, 'jJerat', { tarik: 1, nama: 'Jerat Sarung' }),
      fK: mk(1, 12, 4, 18, 11, 26, 22, 1000, 10600, 420, 'jSamping', { nama: 'Tendang Pintu' }), dK: mk(0, 11, 4, 22, 7, 14, 22, 420, 9400, 200, 'jSapu', { kd: 1, low: 1, nama: 'Sapu Halaman' }),
      sT: mk(1, 10, 4, 21, 8, 18, 22, 300, 15500, 60, 'jLangit', { gasing: 1, cl: 1250, nama: 'Cambuk Langit', ...AIR }), sTT: mk(1, 11, 4, 25, 7, 20, 24, 900, 16000, 120, 'jBalik', { kd: 1, nama: 'Cambuk Pulang' }), sK: mk(0, 13, 4, 24, 7, 14, 22, 420, 13000, 60, 'jPel', { kd: 1, low: 1, nama: 'Kain Pel' }), sB: mk(1, 11, 4, 24, 4, 10, 34, 0, 15000, 0, 'jJerat', { tarik: 1, nama: 'Tali Timba' })
    },
    { // Bu Yayuk: senam, pas hitungan jadi kilat
      T, K, TT: T2, TTT: { ...T2m, dmg: 4 }, TTTT: mv(1, 8, 4, 19, 6, 16, 22, 900, 8800, 480, 'Omelan Pagi', { ...KD, ...AIR }), TTK: K2, TTKK: fin('kapak', 'Jemput Arisan'),
      TK: K2l, TKK: fin('putar', 'Senam Ibu-Ibu'), TKT: up('uppercut', 'Angkat Jemuran'), KK: K2, KKT: mv(1, 9, 4, 17, 6, 18, 22, 300, 9000, 480, 'Putar Pinggang', { gasing: 1, kb: 1, ...AIR }), KKK: fin('putar', 'Kipas Sate'),
      fT: mv(1, 7, 4, 13, 7, 16, 19, 340, 8600, 560, 'Colek Sambal'), fTT: mv(1, 8, 4, 18, 7, 16, 22, 800, 8600, 440, 'Gebrak Meja', KD), fTK: fin('sapu', 'Sapu Teras'),
      bT: mv(1, 10, 5, 13, 7, 18, 20, 420, 8600, 200, 'Jumping Jack', { kuda: 1 }), bB: mv(2, 12, 4, 20, 3, 6, 16, 200, 14500, 0, 'Peluit Kaget', { kaget: 26 }),
      fK: mv(1, 11, 5, 16, 8, 18, 24, 200, 9000, 460, 'Jemuran Terbang', { lift: 1330 }), fKT: fin('uppercut', 'Tarik Jemuran', AIR), bK: mv(1, 11, 4, 18, 10, 22, 22, 760, 9600, 200, 'Usir Kucing'),
      dT: mv(0, 6, 3, 11, 4, 8, 16, 300, 7400, 220, 'Cubit Maut', LOW), dTK: fin('samping', 'Usir Ayam'), dK: mv(0, 9, 5, 21, 6, 12, 22, 400, 9400, 240, 'Split Dadakan', { ...KD, ...LOW }),
      sT: mv(1, 6, 4, 14, 8, 18, 20, 400, 8800, 520, 'Sikut Kilat', { kuda: 1 }), sK: mv(1, 9, 4, 19, 8, 20, 22, 700, 8800, 480, 'Lutut Ganda', KD), sB: mv(1, 11, 4, 18, 6, 14, 24, 200, 8800, 460, 'Tarik Mang', { lift: 1290 })
    },
    { // Pak Ded: pentungan dan senter, menunggu lalu menghukum
      T, K, TT: mv(1, 9, 4, 21, 10, 24, 24, 700, 9600, 460, 'Palu Sidang', { ...KD, ...AIR }), TK: K2, TKT: fin('sundul', 'Wajib Lapor'), TKK: fin('kapak', 'Gembok Pos'),
      KK: K2, KKT: fin('dorong', 'Siskamling'), KKK: fin('sapu', 'Patroli Malam'), KT: { ...T2m, dmg: 6, x: 9400, step: 500, kb: 1 }, KTT: fin('palu', 'Razia Malam'), KTK: fin('samping', 'Tutup Portal'),
      fT: mv(1, 11, 5, 18, 11, 28, 22, 900, 9200, 560, 'Perut Maju', { gasing: 1, ...AIR }), bT: mv(1, 9, 4, 11, 5, 14, 18, 460, 9000, 160, 'Siaga', { kuda: 1 }), bB: mv(1, 13, 5, 18, 3, 10, 22, 160, 13500, 0, 'Senter Silau', { silau: 18 }),
      fK: mv(1, 13, 4, 19, 13, 30, 22, 1000, 10400, 400, 'Dobrak Pagar'), bK: mv(0, 14, 4, 22, 9, 18, 22, 420, 9000, 220, 'Injak Kaki', KD),
      dT: mv(1, 11, 4, 16, 9, 20, 24, 200, 8400, 260, 'Angkat Galon', { lift: 1360 }), dTT: fin('palu', 'Banting Galon', AIR), dTK: fin('lambung', 'Galon Terbang', AIR), dK: mv(0, 12, 4, 23, 8, 16, 22, 420, 10600, 200, 'Pentung Tulang Kering', { ...KD, ...LOW }),
      sT: mv(1, 7, 4, 18, 11, 22, 24, 800, 9800, 420, 'Tangkis Balik', KD), sK: mv(0, 11, 4, 22, 7, 14, 22, 420, 10600, 260, 'Sapu Ronda', { ...KD, ...LOW }), sB: mv(1, 14, 4, 21, 14, 34, 24, 600, 9600, 320, 'Ketok Palu', KD)
    },
    { // Mas Kribo: joget yang menipu, sebagian dari lantai
      T, K, TT: { ...T2, kb: 1 }, TTT: fin('sundul', 'Kribo Maju', AIR), TTK: fin('sapu', 'Goyang Lantai'), TK: K2, TKT: up('sundul', 'Sundul Kribo'), TKK: fin('putar', 'Kaset Rusak'),
      KK: K2l, KKK: fin('putar', 'Piringan Hitam'), KKT: fin('pinggul', 'Goyang Pinggul'), KT: KTm, KTT: fin('dorong', 'Lampu Disko'),
      fT: mv(1, 9, 5, 15, 8, 22, 20, 700, 9000, 620, 'Kribo Pegas', { gasing: 1, ...AIR }), bT: mv(2, 9, 4, 17, 11, 20, 22, 760, 8200, 240, 'Kibas Tangan'),
      fK: mv(1, 12, 5, 19, 11, 24, 22, 900, 10200, 560, 'Moonwalk Palsu'), bK: mv(1, 11, 5, 16, 8, 18, 24, 200, 8800, 300, 'Salto Disko', { lift: 1360 }), bKT: fin('uppercut', 'Turun Panggung', AIR),
      dT: mv(0, 7, 3, 12, 4, 8, 16, 320, 7600, 220, 'Ketuk Ubin', LOW), dTK: fin('kapak', 'Salah Langkah'), dK: mv(0, 10, 4, 15, 5, 14, 20, 320, 9600, 260, 'Breakdance', { ...LOW, kuda: 1 }),
      sT: mv(1, 9, 6, 17, 8, 18, 22, 800, 9400, 420, 'Putar Kepala', KD), sK: mv(0, 9, 5, 14, 5, 12, 20, 300, 10200, 360, 'Kincir Kaki', { ...LOW, kuda: 1 }), sKK: fin('sapu', 'Kincir Angin'), sB: mv(1, 11, 5, 19, 7, 18, 24, 200, 9000, 420, 'Bangun Salto', { lift: 1330 })
    },
    { // Bang Ojek: lutut, helm, dan kaki yang tidak turun-turun
      T: { ...T, x: 7400, anim: 'oStang' }, TT: { ...T2m, x: 8200, step: 430, anim: 'oLutut' }, TTT: fin('sundul', 'Salip Kiri', { anim: 'oSundul' }), TTK: fin('samping', 'Banting Stang', { anim: 'oSamping' }),
      TK: { ...K2, anim: 'oTengah', kb: 1 }, TKK: { ...K3, anim: 'oTinggi' }, TKKK: fin('putar', 'Lampu Merah', { anim: 'oTumit' }),
      K: { ...K, s: 8, dmg: 8, anim: 'oTengah' }, KK: { ...K2, anim: 'oTinggi', kb: 1 }, KKK: mk(1, 10, 5, 18, 6, 16, 22, 330, 9800, 460, 'oPutar', { gasing: 1, kb: 1, nama: 'Putar Balik', ...AIR }), KKKK: fin('kapak', 'Tarik Empat', { anim: 'oKapak', ...AIR }), KKT: { ...up('uppercut', 'Naik Flyover'), anim: 'oFlyover' }, KT: { ...KTm, anim: 'oLutut' }, KTK: fin('sapu', 'Jalan Tikus', { anim: 'oSapu' }),
      fT: mk(1, 9, 4, 16, 10, 24, 22, 620, 8000, 540, 'oSundul', { cl: 1200, nama: 'Sundul Helm' }), fTK: fin('sapu', 'Ranjau Paku', { anim: 'oSapu' }), fK: mk(1, 13, 5, 18, 9, 24, 22, 1000, 10200, 640, 'oGas', { isi: 34, nama: 'Tarik Gas', ...AIR }),
      bT: mk(1, 8, 4, 9, 5, 12, 19, 300, 8800, 240, 'oAngkat', { kuda: 1, nama: 'Standar Satu' }), bK: mk(1, 11, 5, 17, 8, 18, 24, 200, 9000, 320, 'oStanding', { lift: 1340, nama: 'Standing Motor' }), bKK: fin('putar', 'Orderan Dobel', { anim: 'oGunting', ...AIR }),
      dT: mk(0, 7, 3, 12, 4, 8, 16, 320, 7400, 220, 'oPompa', { low: 1, nama: 'Isi Bensin' }), dTK: fin('kapak', 'Turun Mesin', { anim: 'oKapak' }), dK: mk(0, 10, 4, 21, 7, 14, 22, 420, 9600, 240, 'oSapu', { kd: 1, low: 1, nama: 'Ban Gembos' }),
      sK: mk(0, 8, 3, 11, 4, 10, 19, 260, 9200, 300, 'oSatu1', { kuda: 1, nama: 'Gigi Satu' }), sKK: mk(1, 8, 3, 12, 5, 12, 20, 280, 9400, 400, 'oSatu2', { kuda: 1, nama: 'Gigi Dua' }), sKKK: mk(1, 8, 4, 13, 5, 14, 21, 300, 9600, 420, 'oSatu3', { kuda: 1, nama: 'Gigi Tiga' }), sKKKK: fin('samping', 'Setoran Penuh', { anim: 'oGunting' }),
      sT: mk(1, 10, 4, 19, 7, 18, 24, 200, 8800, 430, 'oFlyover', { lift: 1290, nama: 'Dengkul Klakson' }), sB: mk(1, 16, 4, 21, 11, 34, 24, 700, 10000, 560, 'oTrotoar', { kd: 1, nama: 'Lompat Trotoar' })
    },
    { // Mbak Jamu: selendang, combo udara, dan racikan
      T, K, TT: { ...T2, kb: 1 }, TTT: fin('tampar', 'Pahitan', AIR), TTK: fin('sapu', 'Beras Kencur'), TK: K2l, TKT: up('uppercut', 'Temulawak'), TKK: fin('putar', 'Kunyit Asam'),
      KK: K2, KKT: fin('pinggul', 'Geol Bakul'), KT: KTm, KTT: up('uppercut', 'Gula Jawa'), KTK: fin('kapak', 'Daun Sirih'),
      fT: mv(2, 12, 4, 21, 6, 14, 21, 360, 15000, 80, 'Lempar Selendang', { gasing: 1, ...AIR }), fTT: fin('palu', 'Tumbuk Jahe', { x: 14500 }), bT: mv(1, 10, 4, 16, 8, 18, 24, 200, 8200, 320, 'Tuang Tinggi', { lift: 1360 }), bTT: fin('palu', 'Tuang Habis', AIR), bTK: fin('putar', 'Putar Selendang', AIR),
      fK: mv(1, 11, 4, 18, 10, 24, 22, 900, 10200, 440, 'Usir Masuk Angin'), bK: mv(1, 11, 5, 14, 7, 18, 20, 500, 9600, 260, 'Gendong Bakul', { kuda: 1 }),
      bB: mv(1, 16, 4, 18, 0, 0, 0, 0, 0, 0, 'Minum Jamu', { diam: 1, minum: 1 }), dB: mv(0, 12, 4, 18, 4, 10, 20, 260, 9400, 240, 'Tumpahkan Jamu', { ...LOW, tumpah: 1 }),
      dT: mv(0, 7, 3, 12, 4, 8, 16, 320, 7400, 220, 'Colek Betis', LOW), dTK: up('lambung', 'Jamu Kuat'), dK: mv(0, 11, 4, 21, 6, 14, 22, 420, 9400, 220, 'Sapu Pasar', { ...KD, ...LOW }),
      sT: mv(1, 9, 4, 17, 7, 18, 24, 200, 9000, 420, 'Botol Bawah', { lift: 1330 }), sK: mv(1, 9, 5, 18, 9, 20, 22, 800, 10400, 420, 'Kain Berputar', { ...KD, ...AIR }), sB: mv(1, 12, 4, 23, 4, 10, 32, 0, 14500, 0, 'Tarik Selendang', { tarik: 1 })
    },
    { // Mang Bakso: sendok kuah, tutup dandang, dan badan besar
      T, K, TT: { ...T2h, y1: 14000 }, TTT: fin('palu', 'Geprek Urat', AIR), TTK: fin('samping', 'Tendang Dandang'), TK: K2, TKT: fin('sundul', 'Bakso Beranak'), TKK: fin('sapu', 'Kuah Tumpah'),
      KK: K2, KKT: up('uppercut', 'Angkat Panci'), KKK: fin('kapak', 'Potong Mie'),
      fT: mv(1, 13, 5, 19, 12, 28, 22, 1000, 9000, 560, 'Badan Badak', { kebal: 1 }), bT: mv(1, 15, 4, 21, 12, 30, 24, 600, 9200, 300, 'Angkat Dandang', { ...KD, isi: 40 }), bB: mv(1, 17, 4, 25, 5, 10, 34, 0, 15000, 0, 'Tarik Mie', { tarik: 1 }),
      fK: mv(1, 13, 4, 19, 11, 26, 22, 800, 10400, 420, 'Tutup Berputar', { gasing: 1, ...AIR }), bK: mv(1, 12, 5, 17, 9, 20, 24, 200, 9000, 300, 'Kuah Muncrat', { lift: 1360 }), bKT: fin('palu', 'Sambal Ekstra', AIR), bKK: fin('lambung', 'Mangkok Terbang', AIR),
      dT: mv(0, 8, 3, 13, 5, 10, 17, 320, 8000, 240, 'Cocol Kecap', LOW), dTT: fin('dorong', 'Tambah Mangkok'), dTK: fin('samping', 'Tutup Warung'), dK: mv(0, 12, 4, 22, 8, 16, 22, 420, 9800, 220, 'Lantai Licin', { ...KD, ...LOW })
    },
    { // Engkong Silat: tongkat, dan tiga kuda-kuda (s encok, u bangau, v ular)
      T, K, TT: T2, TTT: { ...T2m, dmg: 4 }, TTTT: fin('dorong', 'Tenaga Dalam', AIR), TTTK: fin('putar', 'Jurus Mabuk Kopi'), TTK: K2, TTKT: up('sundul', 'Kopi Pahit'), TTKK: fin('sapu', 'Main Gaple'),
      TK: K2l, TKK: fin('kapak', 'Pohon Tumbang'), TKT: fin('palu', 'Gebrak Catur'), KK: K2l, KKT: fin('uppercut', 'Bangun Subuh'), KKK: fin('samping', 'Cerita Panjang'),
      fT: mv(1, 11, 4, 18, 7, 18, 20, 360, 12600, 200, 'Tusuk Tongkat', { gasing: 1, ...AIR }), fTT: { ...T2, x: 12600, h: 1, y0: 3000 }, fTTK: mv(0, 11, 4, 17, 5, 14, 20, 320, 12600, 400, 'Sarung Melorot', { ...LOW, kuda: 'v' }),
      bT: mv(2, 9, 4, 13, 9, 20, 22, 660, 8400, 200, 'Aduh Encok', { kuda: 's' }), fK: mv(1, 13, 5, 18, 11, 26, 22, 1000, 11000, 520, 'Loncat Tongkat', KD), bK: mv(1, 12, 5, 13, 8, 18, 24, 200, 9000, 300, 'Bangau Terbang', { lift: 1340, kuda: 'u' }), bKT: fin('uppercut', 'Petik Mangga', AIR),
      dT: mv(0, 7, 3, 12, 4, 8, 16, 320, 8200, 220, 'Cari Kacamata', LOW), dTK: up('lambung', 'Panjat Pinang'), dK: mv(0, 11, 4, 21, 6, 14, 22, 200, 12000, 240, 'Kait Kaki', { ...KD, ...LOW }),
      sT: mv(1, 8, 4, 18, 9, 22, 24, 200, 9200, 460, 'Sembuh Mendadak', { lift: 1300 }), sK: mv(0, 12, 6, 20, 8, 16, 22, 420, 9200, 620, 'Guling Tikar', { ...KD, ...LOW }), sB: mv(1, 8, 3, 9, 4, 10, 18, 260, 9000, 200, 'Encok Jadi Bangau', { kuda: 'u' }),
      uT: mv(2, 7, 3, 11, 5, 12, 18, 240, 12800, 240, 'Patuk Bangau', { ...AIR, kuda: 'u' }), uTT: mv(1, 8, 3, 12, 5, 12, 20, 260, 12800, 300, 'Patuk Dua', { ...AIR, kuda: 'u' }), uTTT: fin('dorong', 'Sayap Terbuka', { x: 12800, ...AIR }), uK: mv(1, 10, 4, 18, 10, 24, 22, 900, 10400, 460, 'Tendang Bangau', KD), uB: mv(0, 9, 3, 9, 4, 10, 18, 220, 9000, 240, 'Bangau Jadi Ular', { ...LOW, kuda: 'v' }),
      vT: mv(0, 8, 3, 12, 5, 10, 18, 240, 12000, 300, 'Gigit Ular', { ...LOW, kuda: 'v' }), vK: mv(0, 11, 5, 21, 8, 16, 22, 420, 11400, 360, 'Ekor Ular', { ...KD, ...LOW }), vB: mv(1, 10, 4, 10, 6, 14, 20, 300, 9000, 300, 'Ular Bangun Tidur', { kuda: 's' })
    },
    { // Salam Binjai: hanya tinju. Tombol tendang untuk mengelak.
      T: mk(2, 4, 3, 7, 5, 10, 15, 260, 7600, 320), TT: mk(2, 5, 3, 7, 4, 9, 16, 240, 7900, 380), TTT: { ...T2m, s: 5, r: 8, dmg: 4 }, TTTT: mv(1, 7, 44, 20, 2, 4, 18, 90, 9200, 200, 'Seribu Tinju', { ulang: 4, ...AIR }),
      fT: mv(1, 9, 4, 15, 9, 22, 21, 420, 8400, 520, 'Hook Muter', { gasing: 1, ...AIR }), fTT: mv(1, 8, 4, 19, 8, 22, 24, 1000, 8800, 520, 'Lurus Pulang', { ...KD, ...AIR }), bT: mv(1, 10, 4, 16, 8, 20, 24, 200, 8200, 360, 'Uppercut Jemuran', { lift: 1350, cl: 1350 }), bTT: fin('palu', 'Jatuh Tempo', AIR),
      dT: mv(0, 6, 3, 10, 4, 10, 17, 280, 7800, 300, 'Sodok Perut', LOW), dTT: { ...T2m, s: 6, dmg: 4 }, dTTT: up('uppercut', 'Lompat Kodok'),
      K: mv(1, 2, 12, 5, 0, 0, 0, 0, 0, 0, 'Elak', { diam: 1, elak: 14 }), KT: mv(1, 7, 4, 16, 9, 22, 24, 500, 8800, 560, 'Balas Kontan', { cl: 1250 }), KTT: fin('dorong', 'Kembalian', AIR),
      fK: mv(1, 2, 13, 5, 0, 0, 0, 0, 0, 900, 'Nyelonong', { diam: 1, elak: 14 }), fKT: mv(1, 7, 4, 17, 8, 20, 23, 380, 8600, 420, 'Hook Perut'), bK: mv(1, 2, 12, 6, 0, 0, 0, 0, 0, -900, 'Mundur Cantik', { diam: 1, elak: 14 }), bKT: mv(1, 8, 4, 18, 10, 24, 22, 900, 11000, 900, 'Balik Lagi', KD),
      dK: mv(1, 2, 14, 6, 0, 0, 0, 0, 0, 200, 'Nunduk', { diam: 1, elak: 15, low: 1 }), dKT: mv(1, 8, 4, 18, 8, 20, 24, 200, 8400, 420, 'Kejutan Bawah', { lift: 1300 })
    },
    { // Acek Kue Gunting: gunting di tangan, gerobak motor untuk menabrak dan nongkrong
      T: mv(2, 5, 3, 9, 6, 12, 16, 330, 8200, 300), K, TT: T2, TTT: { ...T2m, dmg: 4 }, TTTT: fin('palu', 'Potong Empat', AIR), TTK: K2l, TTKT: up('uppercut', 'Angkat Loyang'), TTKK: fin('putar', 'Aduk Wajan'),
      TK: K2, TKT: fin('dorong', 'Bungkus Rapi'), TKK: fin('samping', 'Geser Gerobak'), KK: K2, KKT: fin('tampar', 'Kecap Manis'), KKK: fin('kapak', 'Ulek Cabai'), KT: KTm, KTT: up('uppercut', 'Tusuk Lidi'), KTK: fin('sapu', 'Minyak Tumpah'),
      fT: mv(1, 10, 4, 17, 8, 20, 21, 420, 10400, 480, 'Gunting Muter', { gasing: 1, ...AIR }), fTT: mv(1, 8, 4, 18, 7, 16, 22, 800, 10000, 440, 'Gunting Dua Kali', KD),
      bT: mv(1, 11, 5, 14, 7, 18, 20, 520, 9800, 160, 'Parkir Dulu', { kuda: 1 }), bB: mv(1, 15, 4, 23, 4, 10, 32, 0, 14000, 0, 'Jerat Chee Chong Fan', { tarik: 1 }),
      fK: mv(1, 14, 6, 21, 9, 22, 22, 900, 10400, 520, 'Gas Gerobak', { isi: 40 }), bK: mv(1, 11, 5, 16, 8, 18, 24, 200, 9000, 300, 'Standar Tengah', { lift: 1360 }), bKT: fin('palu', 'Tabur Wijen', AIR),
      dT: mv(0, 7, 3, 12, 4, 8, 16, 320, 8000, 220, 'Cekris Jempol', LOW), dTT: up('lambung', 'Balik Gorengan'), dTK: fin('samping', 'Antar Pesanan'), dK: mv(0, 11, 4, 21, 6, 14, 22, 420, 9600, 220, 'Gunting Betis', { ...KD, ...LOW }),
      sT: mv(1, 7, 4, 15, 8, 18, 22, 420, 9800, 420, 'Layani Pembeli', { kuda: 1 }), sK: mv(1, 12, 6, 21, 10, 24, 22, 900, 10400, 900, 'Kabur dari Satpol', KD), sB: mv(2, 9, 4, 18, 3, 8, 18, 200, 14500, 0, 'Klakson', { kaget: 26, klakson: 1 })
    },
    { // Barong: pegulat. Gerakan dengan cekal menangkap lawan, lalu rangkaian bantingannya ada di GULAT.
      T: { ...T, dmg: 7 }, TT: { ...T2m, dmg: 5, x: 8400, step: 460 }, TTT: fin('dorong', 'Gebrak Gong', AIR), TTK: fin('samping', 'Kecak Nyepak'), TTB: cekal(7, 4, 24, 7600, 520, { udara: 1, sambung: 1 }),
      TK: K2, TKT: fin('sundul', 'Sundul Rambut'), TKK: fin('kapak', 'Jegog Ngamuk'), TKB: cekal(8, 3, 24, 7600, 500, { sambung: 1 }),
      K, KK: K2, KKT: up('uppercut', 'Angkat Kendang'), KT: KTm, KTT: fin('palu', 'Palu Kempur', AIR), KB: cekal(8, 3, 25, 7600, 520, { sambung: 1 }),
      fT: mv(1, 11, 5, 18, 9, 24, 22, 800, 9000, 600, 'Seruduk Barong', { gasing: 1, ...AIR }), bT: mv(2, 12, 5, 19, 8, 18, 22, 700, 12600, 160, 'Kibas Rambut'),
      fK: mv(1, 15, 5, 25, 12, 28, 24, 1000, 10800, 620, 'Dua Kaki Terbang', KD), bK: mv(1, 11, 4, 18, 9, 20, 22, 760, 9600, 240, 'Tendang Jukung'),
      dT: mv(1, 10, 4, 17, 8, 18, 24, 200, 8600, 320, 'Buka Topeng', { lift: 1350 }), dTT: fin('tampar', 'Tabuh Gamelan', { h: 1, y0: 3000, ...AIR }), dK: mv(0, 11, 4, 22, 7, 14, 22, 420, 9600, 220, 'Sapu Pantai', { ...KD, ...LOW }),
      B: cekal(5, 2, 24, 6500, 120), fB: cekal(16, 4, 30, 7000, 920), dB: cekal(8, 3, 25, 6900, 220, { bawah: 1, low: 1 }), bB: mv(1, 3, 15, 20, 0, 0, 0, 0, 0, 0, '', { diam: 1, balik: 1 })
    },
    { // Mpu Macan: petapa, cakar tangan kosong, dan kuda-kuda macan yang merayap rendah
      T: { ...T, x: 7800 }, TT: T2, TTT: { ...T2m, dmg: 4 }, TTTT: fin('palu', 'Cakar Petir', AIR), TTK: fin('sapu', 'Ekor Menyapu'), TK: K2, TKT: up('uppercut', 'Cakar Langit'), TKK: fin('putar', 'Lingkar Gua'),
      K, KK: K2, KKT: fin('dorong', 'Tapak Sakti'), KKK: fin('kapak', 'Tapak Gunung'), KT: { ...KTm, kb: 1 }, KTK: fin('samping', 'Tendang Arca'),
      fT: mv(1, 11, 5, 18, 8, 20, 22, 600, 10000, 620, 'Dua Cakar', { gasing: 1, ...AIR }), bT: mv(1, 9, 5, 12, 6, 16, 19, 360, 8800, 160, 'Tapa Macan', { kuda: 1 }),
      fK: mv(1, 13, 5, 19, 11, 26, 22, 1000, 10400, 540, 'Lompat Jurang', KD), bK: mv(1, 11, 5, 17, 8, 18, 24, 200, 9000, 300, 'Balik Awan', { lift: 1350 }), bKT: fin('palu', 'Turun Gunung', AIR),
      dT: mv(0, 7, 3, 12, 4, 8, 16, 320, 8000, 240, 'Cakar Tanah', LOW), dTT: up('lambung', 'Macan Bangkit'), dK: mv(0, 11, 4, 21, 6, 14, 22, 420, 9400, 240, 'Sapu Daun', { ...KD, ...LOW }),
      sT: mv(1, 8, 4, 18, 9, 20, 24, 200, 9400, 620, 'Macan Menerkam', { lift: 1320 }), sK: mv(0, 9, 4, 19, 7, 16, 22, 420, 10000, 420, 'Kaki Belakang', { ...KD, ...LOW }), sB: mv(1, 14, 4, 22, 4, 10, 32, 0, 14000, 0, 'Aji Penarik', { tarik: 1 })
    }
  ];
  /* Pamungkas Mpu Macan: jadi = mulai berwujud harimau, isi = mengumpulkan bola di mulut, s dan a = laser menyala, r = pulih.
     Lasernya sepanjang arena pada tinggi y, bisa ditahan seperti pamungkas lain, dan bisa dilompati. Arahnya terkunci KUNCI frame sebelum menyala. */
  const JELMA = { jadi: 10, isi: 16, s: 50, a: 15, r: 31, y: 7000, tebal: 2800, v: 6000 }, KUNCI = 14;
  /* Bantingan Barong. Kuncinya gerakan penangkap, lalu tombol sambungannya: BTK = banting, tinju, tendang.
     jalan = letak lawan terhadap Barong [frame, maju, tinggi], dimulai dari tempat ia tertangkap. kena = [frame, kerusakan].
     s = frame terakhir kena; tombol sambungan diterima sampai SAMBUNG frame sesudahnya. balik = lawan jatuh di belakang, jadi Barong berputar.
     lempar = [maju, naik] kalau lawan dilepas terbang. Lawan lepas kalau menekan tombol yang sama dengan sambungannya. */
  const SAMBUNG = 8, gl = (nama, kena, r, jalan, o) => ({ nama, kena, s: kena[kena.length - 1][0], r, jalan, ...o });
  const GULAT = {
    B: gl('Banting Barong', [[26, 10]], 16, [[10, 2600, 2500], [18, 1000, 8500], [26, 6000, 0]]),
    BT: gl('Seruduk Kening', [[14, 3], [24, 3]], 16, [[9, 5000, 0], [24, 5000, 0]]),
    BTK: gl('Lutut Legian', [[14, 5]], 16, [[8, 4700, 0], [14, 4900, 1400], [22, 5000, 0]]),
    BTKB: gl('Bom Kintamani', [[30, 11]], 22, [[14, 1500, 9500], [21, 1500, 10800], [30, 6200, 0]]),
    BB: gl('Suplex Sanur', [[26, 7]], 16, [[10, 3400, 0], [18, 400, 7500], [26, -6600, 0]], { balik: 1 }),
    BBB: gl('Suplex Ubud', [[26, 6]], 16, [[10, 3400, 0], [18, 400, 7800], [26, -6600, 0]], { balik: 1 }),
    BBBB: gl('Tebing Uluwatu', [[32, 11]], 24, [[13, 3200, 6000], [23, 3200, 11500], [32, 3400, 0]]),
    BK: gl('Kunci Subak', [[14, 3], [24, 4]], 16, [[8, 5200, 0]]),
    BKB: gl('Gasing Barong', [[42, 10]], 20, [[9, 5600, 3000], [17, -5600, 4000], [25, 5600, 4200], [33, -5600, 4600], [42, 5600, 5200]], { lempar: [1150, 560] }),
    fB: gl('Terkam Barong', [[15, 6]], 18, [[7, 4600, 2600], [15, 6000, 0]]),
    fBT: gl('Hujan Bogem', [[9, 2], [18, 2], [27, 3]], 16, [[6, 5200, 0]]),
    fBTB: gl('Lipat Terpal', [[14, 4], [26, 6]], 18, [[10, 4600, 0]]),
    fBB: gl('Ombak Kuta', [[28, 9]], 18, [[12, 2200, 7000], [20, 1200, 10500], [28, 4800, 9500]], { lempar: [1000, 200] }),
    dB: gl('Angkat Penjor', [[28, 12]], 18, [[12, 2200, 5500], [19, 1400, 10500], [28, 5800, 0]]),
    dBB: gl('Tumbuk Padi', [[22, 7]], 20, [[8, 5600, 0]]),
    bB: gl('Tangkap Basah', [[24, 11]], 16, [[8, 3400, 1600], [16, 0, 8500], [24, -6000, 0]], { balik: 1 }),
    bBK: gl('Ekor Barong', [[16, 7]], 20, [[6, 5200, 0]]),
    TTB: gl('Comot Bintang', [[26, 11]], 18, [[9, 2600, 8500], [16, 2400, 10000], [26, 5600, 0]]),
    TKB: gl('Cekik Tiang', [[28, 10]], 18, [[12, 4300, 6500], [20, 4300, 7200], [28, 5600, 0]]),
    KB: gl('Panggul Beras', [[28, 10]], 18, [[11, 200, 8000], [19, 0, 8200], [28, 5800, 0]]),
    // P = pamungkas: lari, tangkap, lompat, banting.
    P: gl('Smackdown Barong', [[54, 18]], 26, [[11, 1400, 9500], [17, 1300, 9500], [34, 2200, 25500], [40, 2400, 27000], [54, 5800, 0]])
  };
  // Pamungkas Barong, lari menangkap: ancang-ancang, lama lari, pulih kalau meleset, dan kecepatan.
  // Berdiri bertahan dan jongkok tetap tertangkap, dan selama lari tidak bisa dipukul. Hindarinya dengan melompat.
  const TERJANG = { cekal: 1, s: 8, a: 38, r: 34, v: 1060 };
  /* Pamungkas khas. s = ancang-ancang, a = lama menyerang, r = pulih. kebal = tidak bisa dipukul sampai serangannya selesai.
     Tidak ada yang bisa ditahan, berdiri maupun jongkok. Lawan harus melompat, menjauh, atau pindah tempat.
     naik = melambungkan, pusing = lama lawan pusing, oleng = tombol lawan tertukar sampai ronde itu selesai, pedas = lama tombol serang lawan terkunci.
     tali = kecepatan sarung yang menjerat lalu menarik lawan. tembus = melesat menembus lawan sampai ujung arena atau tepi layar. utuh = tidak berkurang karena combo. tetap = kerusakannya persis segitu untuk siapa pun, tidak dipengaruhi kekuatan jagoan. lempar = benda yang dilempar pada frame s, bidik = sampai di tempat lawan dalam sekian frame, arah jalannya ikut diperhitungkan. */
  const SAKIT = 30; // kerusakan pamungkas Bang Jago, Mas Kribo, Bang Ojek, Mpu Macan, dan jumlah semua pukulan Engkong Silat
  const PAM = {
    0: { nama: 'Sini Kau', s: 14, a: 64, r: 30, jarak: 34000, kebal: 1, tali: 2100, y: 11000, kena: { dmg: SAKIT, tetap: 1, pusing: 100 } },
    1: { nama: 'Barbel Melayang', s: 18, a: 0, r: 26, jarak: 26000, lempar: { v: 860, y: 9000, vy: 0, g: 0, r: 2600, kena: { dmg: 9, pusing: 84 } } },
    2: { nama: 'Tusukan Patroli', s: 10, a: 34, r: 26, jarak: 30000, kebal: 1, tembus: 1, v: 2400, x: 9200, y: 11000, kena: { dmg: 39, tetap: 1 } },
    3: { nama: 'Tendangan Halilintar', s: 50, a: 7, r: 24, jarak: 26000, kebal: 1, x: 7800, y: 9000, kena: { h: 1, dmg: SAKIT, tetap: 1 } },
    4: { nama: 'Sundulan Roket', s: 9, a: 32, r: 22, jarak: 26000, kebal: 1, v: 1120, x: 6600, y: 9000, kena: { dmg: SAKIT, tetap: 1, naik: 1480 } },
    5: { nama: 'Jamu Oleng', s: 20, a: 0, r: 24, jarak: 26000, lempar: { v: 700, y: 8200, vy: 60, g: 6, r: 2400, kena: { dmg: 8, oleng: 1 } } },
    6: { nama: 'Bakso Bom', s: 20, a: 0, r: 26, jarak: 26000, lempar: { v: 680, bidik: 34, y: 9500, vy: 620, g: 45, r: 2600, ledak: 7500, kena: { dmg: 34, tetap: 1 } } },
    7: { nama: 'Pusaran Tongkat', s: 10, a: 90, r: 22, jarak: 9500, kebal: 1, ulang: 15, x: 11000, y: 14000 },
    8: { nama: 'Pisang Raksasa', s: 14, a: 0, r: 44, jarak: 34000, tumbuh: 20, x: 3900, y: 9000, kena: { h: 0, dmg: 15, naik: 1420 } },
    9: { nama: 'Siram Saus Cabe', s: 14, a: 18, r: 20, jarak: 12000, x: 21000, y: 11000, kena: { dmg: 10, pedas: 120 } }
  };
  const TEPI = 34000; // sejauh ini di belakang lawan berarti sudah di tepi layar
  for (const c in PAM) CH[c].pam = PAM[c].nama;
  const tukar = b => b & ~(KIRI | KANAN | LOMPAT | JONGKOK | TINJU | TENDANG) | (b & LOMPAT ? JONGKOK : 0) | (b & JONGKOK ? LOMPAT : 0) | (b & KIRI ? KANAN : 0) | (b & KANAN ? KIRI : 0) | (b & TINJU ? TENDANG : 0) | (b & TENDANG ? TINJU : 0);
  // MOVE berisi semua gerakan dengan nama keadaan, misalnya "0TTK". Dua yang terakhir untuk di udara.
  const MOVE = {
    tinjuU: mk(1, 4, 10, 30, 7, 14, 20, 420, 6600, 0, 'tinjuU', { y0: 2500, y1: 11000 }),
    tendangU: mk(1, 6, 12, 30, 10, 22, 24, 620, 7600, 0, 'tendangU', { y0: -1500, y1: 7500 })
  };
  // Selain Bang Jago dan Bang Ojek, nama gambarnya sama dengan nama keadaannya.
  MV.forEach((l, ch) => { for (const k in l) { if (ch !== 0 && ch !== 4) l[k] = { ...l[k], anim: ch + k }; MOVE[ch + k] = l[k]; } });
  const newFighter = (ch, x, dir, meter) => ({ ch, x, y: 0, vx: 0, vy: 0, dir, hp: CH[ch].hp, meter, guard: 100, st: 'diam', t: 0, hit: 0, combo: 0, stun: 0, g: 0, inv: 0, idle: 0, prev: 0, buf: '', bd: 0, bt: 0, seq: '', cr: 0, low: 0, jb: 0, tap: 0, tapf: -99, dash: 0, gs: 0, nt: 0, cd: 0, pus: 0, kt: 1, isi: 0, bf: 0, pas: 0, botol: 0, tb: 0, pm: 0, kuat: 0, kue: -1, oleng: 0, pedas: 0, gl: '', gk: '', gx: 0, gy: 0 });
  // Pengaturan: len = detik per ronde (0 = tanpa batas waktu), win = ronde yang harus dimenangkan.
  const LEN = [30, 60, 90, 0], WINS = [1, 2, 3];
  const newMatch = (a, b, { len = 60, win = 2 } = {}) => ({ f: 0, phase: 'siap', pt: 0, round: 1, len: len * 60, win, time: len * 60, wins: [0, 0], stop: 0, last: -1, shots: [], ev: [], p: [newFighter(a, -11000, 1, COST), newFighter(b, 11000, -1, COST)] });
  const clone = s => ({ ...s, wins: s.wins.slice(), shots: s.shots.map(x => ({ ...x })), p: s.p.map(x => ({ ...x })), ev: [] });
  const cut = (n, pct) => Math.trunc(n * pct / 100);
  // Diam = bertahan berdiri, menahan serangan atas dan tengah. Jongkok = bertahan bawah.
  const guarding = p => p.y === 0 && (p.st === 'tahan' || (p.st === 'diam' && p.idle >= GUARD_AFTER) || (p.st === 'jongkok' && p.cr >= GUARD_AFTER));
  const crouch = p => (p.st === 'kuda' && (CH[p.ch].rendah || '').includes(p.seq)) || p.st === 'jongkok' || (p.st === 'tahan' && !!p.low) || !!(MOVE[p.st] && MOVE[p.st].low);
  const tall = p => crouch(p) ? 7000 : 13000;
  const blocks = (p, m) => guarding(p) && (m.h === undefined || (crouch(p) ? m.h !== 1 : m.h !== 0));
  const more = p => 'TKB'.split('').some(b => MV[p.ch][p.seq + b]);
  const JUGGLE = 9, WALL = 46, STANCE = 75, KUAT = 480; // pukulan terbanyak di udara, lama menempel di tembok, dan lama kuda-kuda
  // Pamungkas hanya ada saat darah di bawah 30%, sekali tiap ronde.
  const last = p => !p.pm && p.hp > 0 && p.hp * 100 < CH[p.ch].hp * 30;
  // Yang sedang membanting tidak bisa dipukul, supaya korbannya tidak tertinggal di udara.
  const open = p => !p.inv && !((p.st === 'gulat' && !p.hit) || (p.st === 'macan' && p.t < JELMA.s + JELMA.a) || (p.st === 'pamungkas' && PAM[p.ch] && PAM[p.ch].kebal && p.t < PAM[p.ch].s + PAM[p.ch].a) || (p.st === 'terjang' && p.t < TERJANG.s + TERJANG.a) || (p.st === 'banting' && p.hit && p.t < 24)) && !(MOVE[p.st] && MOVE[p.st].elak && p.t > 1 && p.t < MOVE[p.st].elak) && !['jatuh', 'bangun', 'dibanting'].includes(p.st);
  const set = (p, st) => { p.st = st; p.t = 0; p.hit = 0; };

  function read(s, p, input) {
    if (p.oleng) input = tukar(input); // mabuk Jamu Oleng
    if (p.pedas) { input &= ~(TINJU | TENDANG | JURUS | BANTING); p.buf = ''; p.bt = 0; } // kepedasan Saus Cabe
    const inp = s.phase === 'tarung' ? input : 0, press = inp & ~p.prev;
    p.prev = inp; p.idle = inp ? 0 : Math.min(99, p.idle + 1);
    p.cr = inp & JONGKOK && !(inp & (TINJU | TENDANG | JURUS | BANTING)) ? Math.min(99, p.cr + 1) : 0;
    const key = press & JURUS ? 'J' : press & BANTING ? 'B' : press & TENDANG ? 'K' : press & TINJU ? 'T' : '', busy = (MOVE[p.st] || p.st === 'kuda') && p.y === 0;
    // Tombol yang ditekan cepat saat menyerang diantre, supaya rangkaian tidak putus.
    if (key) { p.bf = s.f; if (busy && p.buf) p.buf = (p.buf + key).slice(0, 3); else { p.buf = key; p.bd = inp & (KIRI | KANAN | JONGKOK); } p.bt = 8; }
    else if (p.bt > 0 && !s.stop && !(busy && more(p)) && !--p.bt) p.buf = '';
    if (press & LOMPAT) p.jb = 6; else if (p.jb > 0) p.jb--;
    const d = press & KANAN ? 1 : press & KIRI ? -1 : 0;
    p.dash = 0;
    if (d) { if (p.tap === d && s.f - p.tapf <= 16) { p.dash = d; p.tap = 0; } else p.tap = d; p.tapf = s.f; }
  }
  // Memulai serangan dari tombol yang tersimpan. go = lanjutan rangkaian. true kalau jadi menyerang.
  function attack(s, i, go = false) {
    const p = s.p[i], b = p.buf[0], fwd = p.dir > 0 ? KANAN : KIRI;
    if (!b) return false;
    p.buf = p.buf.slice(1); if (!p.buf) p.bt = 0;
    if (b === 'J') {
      p.vx = 0;
      if (last(p)) { p.pm = 1; p.kuat = KUAT; set(p, CH[p.ch].gulat ? 'terjang' : CH[p.ch].jelma ? 'macan' : 'pamungkas'); s.stop = 26; s.ev.push({ k: 'pamungkas', w: i }); }
      else if (p.meter >= COST && !s.shots.some(x => x.o === i && !x.licin)) { p.meter -= COST; set(p, 'jurus'); s.ev.push({ k: 'jurus', w: i }); }
      else { s.ev.push({ k: 'kosong', w: i }); return false; }
      return true;
    }
    const d = p.bd & JONGKOK ? 'd' : p.bd & (KIRI | KANAN) ? p.bd & fwd ? 'f' : 'b' : '', seq = go ? p.seq + b : d + b;
    if (b === 'B' && !MV[p.ch][seq]) { set(p, 'banting'); p.vx = 0; p.isi = p.tb = 0; return true; }
    // Bu Yayuk: tombol yang ditekan pas saat sambungan terbuka membuat gerakan berikutnya kilat.
    const m0 = MOVE[p.st]; p.pas = CH[p.ch].irama && go && m0 && s.f - p.bf <= 1 && p.t >= m0.s + m0.a && p.t <= m0.s + m0.a + 6 ? 1 : 0;
    p.seq = seq; p.bd = 0; p.isi = 0; p.tb = 0;
    set(p, p.ch + p.seq); if (p.pas) { p.t = 2; s.ev.push({ k: 'pas', w: i, x: p.x }); }
    p.vx = p.dir * MOVE[p.st].step; // melangkah sedikit supaya pukulan bisa disambung
    s.ev.push({ k: 'ayun', w: i });
    return true;
  }
  function act(s, i) {
    const p = s.p[i], o = s.p[1 - i], c0 = CH[p.ch], c = p.kuat ? { ...c0, walk: cut(c0.walk, 118) } : c0, fight = s.phase === 'tarung';
    p.t++; if (p.inv > 0) p.inv--; if (p.kuat > 0) p.kuat--; if (p.pedas > 0) p.pedas--;
    const face = () => { if (o.x !== p.x) p.dir = o.x > p.x ? 1 : -1; };
    if (MOVE[p.st] && p.y === 0 && !p.st.endsWith('U')) {
      const m = MOVE[p.st], b = p.buf[0], back = p.dir > 0 ? KIRI : KANAN; p.vx = cut(p.vx, 86);
      if (m.isi && fight && p.t === m.s - 4 && p.prev & (p.seq.endsWith('T') ? TINJU : TENDANG) && p.isi < m.isi) { // tombol ditahan: meluncur sambil mengumpulkan tenaga
        if (p.prev & back) { set(p, 'diam'); p.seq = ''; p.vx = 0; s.ev.push({ k: 'rem', w: i, x: p.x }); return; }
        p.t--; p.isi++; p.vx = p.dir * (p.ch === 4 || p.ch === 9 ? 420 + p.isi * 14 : 60); if (p.isi % 8 === 1) s.ev.push({ k: 'gas', w: i, x: p.x }); return;
      }
      if (m.klakson && p.t === m.s) s.ev.push({ k: 'klakson', w: i, x: p.x });
      if (m.minum && p.t === m.s) { if (p.botol) { p.botol--; p.hp = Math.min(c.hp, p.hp + 6); s.ev.push({ k: 'minum', w: i, x: p.x }); } else s.ev.push({ k: 'habis', w: i }); }
      if (m.tumpah && p.t === m.s && p.botol) { p.botol--; s.shots.push({ o: i, ch: p.ch, big: 0, licin: 1, x: p.x + p.dir * 7000, y: 300, vx: 0, vy: 0, g: 0, r: 2600, dmg: 5, t: 0 }); s.ev.push({ k: 'tumpah', w: i, x: p.x + p.dir * 7000 }); }
      if (m.ulang) {
        if (p.t >= m.s && p.t < m.s + m.a && (p.t - m.s) % m.ulang === 0) { p.hit = 0; s.ev.push({ k: 'ayun', w: i }); }
        if (b === 'T' && p.t < m.s + m.a - 6) { p.buf = ''; if (p.isi < 10 && p.t > m.s + 8) { p.isi++; p.t -= m.ulang; } } // terus ditekan, tinjunya makin banyak
      }
      // Lanjutan rangkaian. Jurus boleh menyambung pukulan yang masuk.
      if (b && p.t >= m.s + m.a) {
        if (b === 'J' ? p.hit === 1 : MV[p.ch][p.seq + b]) { face(); if (attack(s, i, true)) return; }
        else if (p.t === m.s + m.a) p.buf = p.buf.slice(-1);
      }
      // Setelah melambungkan lawan, pulihnya lebih cepat supaya sambungannya mengalir.
      if (p.t >= m.s + m.a + (p.hit === 1 && o.st === 'melayang' ? cut(m.r, 55) : m.r)) { const kuda = fight && (m.kuda || (m.kb && p.prev & back)); set(p, kuda ? 'kuda' : 'diam'); p.seq = kuda ? typeof kuda === 'string' ? kuda : 's' : ''; }
      return;
    }
    switch (p.st) {
      case 'diam': case 'jalan': case 'jongkok': {
        face(); p.seq = ''; p.combo = 0; p.low = 0;
        const d = (p.prev & KANAN ? 1 : 0) - (p.prev & KIRI ? 1 : 0);
        p.vx = 0;
        if (!fight) { if (p.st !== 'diam') set(p, 'diam'); break; }
        if (attack(s, i)) break;
        if (p.jb) { p.jb = 0; set(p, 'lompat'); p.vy = JUMP; p.y = 1; p.vx = cut(d * c.walk, 125); s.ev.push({ k: 'lompat', w: i }); break; }
        if (p.dash) { set(p, 'lari'); p.g = p.dash; s.ev.push({ k: 'lari', w: i }); break; }
        if (p.prev & JONGKOK) { if (p.st !== 'jongkok') set(p, 'jongkok'); }
        else if (d) { if (p.st !== 'jalan') set(p, 'jalan'); p.vx = cut(d * c.walk, d === p.dir ? 100 : 82); }
        else if (p.st !== 'diam') set(p, 'diam');
        break;
      }
      case 'kuda': { // tidak bisa bertahan, tetapi punya serangan sendiri
        face(); p.combo = 0; const d = (p.prev & KANAN ? 1 : 0) - (p.prev & KIRI ? 1 : 0); p.vx = cut(d * c.walk, 60);
        if (fight && p.t > 1 && attack(s, i, true)) break;
        if (!fight || p.t >= STANCE || p.jb || p.prev & JONGKOK) { set(p, 'diam'); p.seq = ''; p.vx = 0; }
        break;
      }
      case 'lari': p.vx = cut(p.g * c.walk, 260 - p.t * 10); if (p.t > 3 && attack(s, i)) break; if (p.t >= 13) { p.vx = 0; set(p, 'diam'); } break;
      case 'lompat': if (p.buf === 'T' || p.buf === 'K') { set(p, p.buf === 'T' || p.ch === 8 ? 'tinjuU' : 'tendangU'); p.buf = ''; s.ev.push({ k: 'ayun', w: i }); } break;
      case 'banting':
        // Borgol: banting ditekan lagi menambah kuncian, dan lawan bisa lepas dengan menekan banting pada saat yang sama.
        if (p.hit && c.rantai && p.t > 7 && p.buf[0] === 'B') { p.tb = 1; p.buf = ''; }
        if (p.hit && c.rantai && p.t === 21 && p.isi < 2 && p.tb) {
          p.tb = 0;
          if (o.buf[0] === 'B' && s.f - o.bf < 14) { o.buf = ''; for (const q of [p, o]) { set(q, 'tahan'); q.stun = 18; q.vx = -q.dir * 700; q.low = 0; } s.ev.push({ k: 'tahan', w: 1 - i, x: o.x, y: 9000 }); break; }
          p.isi++; p.t = 6; damage(s, i, 5, false); s.stop = 4; s.ev.push({ k: 'borgol', w: 1 - i, x: o.x, y: 9000, n: p.isi });
        }
        if (p.hit && p.t === 24) {
          set(o, 'jatuh'); o.g = 0; o.y = 6000; o.vy = -420; o.vx = p.dir * 620; o.dir = -p.dir; damage(s, i, c.lempar || 14, false);
          s.stop = 6; s.ev.push({ k: 'banting', w: 1 - i, x: o.x, y: 6000 });
        }
        if (p.t >= (p.hit ? 40 : 30)) set(p, 'diam');
        break;
      case 'gulat': bergulat(s, i); break;
      case 'macan': {
        const J = JELMA; p.vx = 0; if (p.t < J.s - KUNCI) face();
        const k = p.t === J.jadi ? 'jelma' : p.t === J.isi ? 'isi' : p.t === J.s ? 'laser' : p.t === J.s + J.a + 8 ? 'kembali' : ''; if (k) s.ev.push({ k, w: i, x: p.x, y: J.y });
        if (p.t >= J.s + J.a + J.r) set(p, 'diam'); break;
      }
      case 'terjang': {
        const m = TERJANG; if (p.t < m.s) { face(); p.vx = 0; break; }
        if (p.t < m.s + m.a && fight) { p.vx = p.dir * m.v; if ((p.t - m.s) % 8 === 0) s.ev.push({ k: 'gas', w: i, x: p.x }); } else p.vx = cut(p.vx, 84);
        if (p.t >= m.s + m.a + m.r) { set(p, 'diam'); p.vx = 0; } break;
      }
      case 'jurus': if (p.t === 12) fire(s, i); if (p.t >= 34) set(p, 'diam'); break;
      case 'pamungkas': khas(s, i, face); break;
      case 'tahan': p.low = p.prev & JONGKOK ? 1 : 0; // falls through
      case 'kena': case 'pecah': p.vx = cut(p.vx, 88); if (p.t >= p.stun) set(p, 'diam'); break;
      case 'nempel': if (p.t >= WALL) { set(p, 'jatuh'); p.g = 0; } break;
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
  // Jalannya pamungkas khas tiap jagoan.
  function khas(s, i, face) {
    const p = s.p[i], o = s.p[1 - i], m = PAM[p.ch], end = m.s + m.a, on = p.t >= m.s && p.t < end, fight = s.phase === 'tarung', ev = k => s.ev.push({ k, w: i, x: p.x, y: p.y + 6000 });
    if (p.t < m.s - 4 && p.ch !== 3) face();
    if (m.lempar && p.t === m.s) { const l = m.lempar, v = l.bidik ? Math.max(160, Math.min(820, Math.trunc((Math.abs(o.x - p.x) - 4600 + o.vx * p.dir * 26) / l.bidik))) : l.v; s.shots.push({ o: i, ch: p.ch, big: 1, pam: 1, x: p.x + p.dir * 4600, y: l.y, vx: p.dir * v, vy: l.vy, g: l.g, r: l.r, dmg: l.kena.dmg, t: 0, kue: -1, nama: m.nama, stun: 24 }); ev('tembak'); }
    if (m.tumbuh && p.t === m.s) { s.shots.push({ o: i, ch: p.ch, big: 0, licin: 1, pisang: 1, x: o.x, y: 0, vx: 0, vy: 0, g: 0, r: m.x, dmg: 0, t: 0 }); ev('hentak'); }
    if (m.tali && on) { // sarung melesat; kalau tidak menjerat siapa-siapa, ditarik kembali
      if (p.t === m.s) { p.gx = 5000; ev('tali'); } else if (!p.hit) p.gx += m.tali;
      if (!fight || (!p.hit && p.gx > 42000)) { p.t = end; return; }
    }
    if (m.tembus && on) { // berhenti di ujung
      if (p.t === m.s) p.gx = p.x; const ujung = p.x * p.dir >= HALF || (p.x - o.x) * p.dir >= TEPI;
      if (p.t > m.s && (ujung || p.t === end - 1 || !fight)) { p.t = end; p.vx = 0; s.ev.push({ k: 'tuntas', w: i, x: p.x, y: 8000, dari: p.gx, ox: o.x, oy: o.y + 7000, hit: p.hit === 1 ? 1 : 0 }); return; }
    }
    if (m.v) { if (on && fight && (!p.hit || m.tembus)) { if (p.t === m.s) ev(p.ch === 2 ? 'tusuk' : 'seruduk'); p.vx = p.dir * m.v; if ((p.t - m.s) % 8 === 0) ev('gas'); } else p.vx = cut(p.vx, 72); }
    if (m.ulang) { if (p.t === m.s) p.gx = 0; const d = (p.prev & KANAN ? 1 : 0) - (p.prev & KIRI ? 1 : 0); p.vx = on && fight ? d * 430 : 0; if (on && (p.t - m.s) % m.ulang === 0) ev('pusaran'); }
    if (p.ch === 9 && p.t === m.s) ev('siram');
    if (p.ch === 3) { // melompat ke atas lawan, diam sebentar, lalu menukik
      const t = p.t, H = 23000, turun = end - 1; if (t <= 34) face(); if (t === 10) ev('terbang'); if (t === 41) ev('tukik');
      p.y = t <= 10 || t >= turun ? 0 : t < 32 ? H - Math.trunc(H * (32 - t) * (32 - t) / 484) : t <= 40 ? H : H - Math.trunc(H * (t - 40) * (t - 40) / ((turun - 40) * (turun - 40)));
      const d = o.x - p.dir * 5200 - p.x; p.vx = t > 10 && t <= 34 ? Math.max(-1500, Math.min(1500, cut(d, 30))) : 0;
    }
    if (p.t >= end + m.r) { set(p, 'diam'); p.vx = 0; }
  }
  function serang(s, i) { // mengenai lawan
    const p = s.p[i], o = s.p[1 - i], m = PAM[p.ch], n = p.t - m.s, dx = (o.x - p.x) * p.dir; if (n < 0 || n >= m.a || s.phase !== 'tarung') return;
    if (m.tali) {
      if (!p.hit) { if (open(o) && dx > 0 && dx <= p.gx + 1500 && (!n || dx > p.gx - m.tali - 1500) && o.y < m.y) { p.hit = strike(s, i, { gd: 0, stun: 26, push: 0, nama: m.nama, ...m.kena }, p.dir, 2, o.x - p.dir * 1800, o.y + 6500); o.vx = 0; s.ev.push({ k: 'kait', w: i, x: o.x, y: o.y + 6000 }); } }
      else if (o.st !== 'pecah') p.t = m.s + m.a;
      else if (dx > 6000) { o.vx = 0; o.x = p.x + p.dir * Math.max(6000, dx - 1900); if (s.f % 4 === 0) s.ev.push({ k: 'gas', w: 1 - i, x: o.x }); }
      else { set(o, 'pecah'); o.stun = 50; o.vx = 0; p.t = m.s + m.a + m.r - 8; } // sampai di depannya: lawan pusing sebentar
      return;
    }
    if (m.ulang) {
      for (const b of s.shots) if (b.o !== i && !b.licin && Math.abs(b.x - p.x) < m.x + b.r) { b.dead = 1; s.ev.push({ k: 'tabrak', w: i, x: b.x, y: b.y }); } s.shots = s.shots.filter(b => !b.dead);
      if (n % m.ulang === 0 && open(o) && Math.abs(dx) < m.x && o.y < m.y) { const akhir = n + m.ulang >= m.a, d = o.x >= p.x ? 1 : -1, hp = o.hp; strike(s, i, akhir ? { dmg: SAKIT - p.gx, tetap: 1, utuh: 1, gd: 25, stun: 26, push: 1100, nama: m.nama } : { dmg: 4, tetap: 1, utuh: 1, gd: 10, stun: 20, push: 90, ulang: 1, mutlak: 1 }, d, akhir ? 2 : 0, o.x - d * 1800, o.y + 8400); p.gx += hp - o.hp; } // pukulan terakhir menggenapi jumlahnya
      return;
    }
    const jauh = p.ch === 9 ? Math.min(m.x, 7000 + n * 2000) : m.x;
    if (p.hit || !m.kena || !open(o) || dx < -2200 || dx > jauh || o.y > m.y) return;
    p.hit = strike(s, i, { gd: 60, stun: 26, push: 1100, nama: m.nama, ...m.kena }, p.dir, 2, o.x - p.dir * 1800, p.ch === 3 ? 12000 : o.y + 8000);
    if (m.v && !m.tembus) { p.t = m.s + m.a; p.vx = cut(p.vx, 20); }
  }
  // Barong menangkap lawan, atau menyambung ke bantingan berikutnya.
  function gulat(s, i, key, baru) {
    const p = s.p[i], o = s.p[1 - i]; if (baru) { o.gs = o.nt = 0; if (o.st !== 'kena' && o.st !== 'melayang' && o.st !== 'nempel') o.combo = o.cd = 0; p.dir = o.x >= p.x ? 1 : -1; s.ev.push({ k: 'tangkap', w: i }); }
    set(p, 'gulat'); set(o, 'dibanting'); p.gl = o.gl = key; p.gk = o.gk = p.buf = o.buf = ''; p.seq = o.seq = ''; p.vx = o.vx = p.vy = o.vy = 0; p.y = 0; p.isi = p.tb = o.isi = o.tb = o.pas = 0;
    o.dir = -p.dir; o.gx = (o.x - p.x) * p.dir; o.gy = o.y;
  }
  function bergulat(s, i) {
    const p = s.p[i], o = s.p[1 - i], g = GULAT[p.gl], end = g.s + SAMBUNG;
    if (p.hit) { if (p.t >= end + g.r) set(p, 'diam'); return; }
    for (const q of [p, o]) if (q.buf) { if (q.buf[0] !== 'J') q.gk = q.buf[0]; q.buf = ''; }
    let a = [0, o.gx, o.gy], b = a; for (const n of g.jalan) { b = n; if (n[0] >= p.t) break; a = n; }
    const u = Math.min(p.t, b[0]) - a[0], w = Math.max(1, b[0] - a[0]); o.x = p.x + p.dir * (a[1] + Math.trunc((b[1] - a[1]) * u / w)); o.y = a[2] + Math.trunc((b[2] - a[2]) * u / w);
    for (const [t, n] of g.kena) if (p.t === t) { o.combo++; const d = damage(s, i, n, false); s.stop = t === g.s ? 6 : 3; s.ev.push({ k: 'banting', w: 1 - i, x: o.x, y: Math.max(1500, o.y), n: d, nm: t === g.s ? g.nama : '', c: o.combo }); }
    const lepas = () => { p.hit = 1; set(o, 'jatuh'); o.g = 0; o.y = Math.max(1, o.y); o.vy = g.lempar ? g.lempar[1] : 260; o.vx = p.dir * (g.lempar ? g.lempar[0] : 160); o.t = g.lempar ? 0 : 14; o.gl = ''; };
    if (g.lempar && p.t === g.s) return lepas();
    if (p.t < end) return;
    if (g.balik) { p.dir = -p.dir; o.dir = -p.dir; }
    const next = p.gl + p.gk;
    if (!p.gk || !GULAT[next] || o.hp <= 0 || s.phase !== 'tarung') return lepas();
    if (o.gk === p.gk) { // tebakan lawan tepat: lepas
      for (const q of [p, o]) { set(q, 'tahan'); q.stun = 18; q.vx = -q.dir * 700; q.low = 0; q.y = 0; q.gl = ''; } o.combo = 0;
      s.ev.push({ k: 'lepas', w: 1 - i, x: o.x, y: 9000 }); return;
    }
    gulat(s, i, next); s.ev.push({ k: 'sambung', w: i, x: o.x, y: 6000 });
  }
  function damage(s, by, n, chip, tetap, utuh) {
    const p = s.p[by], o = s.p[1 - by]; let d = chip ? n : Math.max(1, cut(tetap ? n : cut(n, CH[p.ch].pow + (p.kuat ? 25 : 0)), utuh ? 100 : Math.max(35, 110 - o.combo * 10)));
    const top = cut(CH[o.ch].hp, 45);
    if (!chip && o.combo > 1) d = Math.max(1, Math.min(d, top - o.cd)); // satu combo paling banyak menghabiskan 45% darah
    if (!chip) o.cd += d;
    o.hp = Math.max(chip ? 1 : 0, o.hp - d);
    if (!chip) { p.meter = Math.min(100, p.meter + 5 + cut(d, 50)); o.meter = Math.min(100, o.meter + 3 + cut(d, 50)); }
    return d;
  }
  // big: 0 pukulan, 1 jurus, 2 pamungkas
  function strike(s, by, m, dir, big, x, y) {
    const p = s.p[by], o = s.p[1 - by], mo = MOVE[o.st];
    if (!big && m.h !== undefined && o.st === 'kuda' && CH[o.ch].tangkis) { // Siaga: pukulan ditangkap lalu dibalas sendiri
      set(p, 'kena'); p.stun = 34; p.kt = 1; p.vx = 0; o.dir = -dir; o.seq = 'sT'; o.isi = o.tb = o.pas = 0; set(o, o.ch + 'sT'); o.vx = 0; s.stop = 9; s.ev.push({ k: 'tangkis', w: 1 - by, x, y }); return 0;
    }
    if (!big && m.h !== undefined && mo && mo.balik && o.y === 0 && p.y === 0 && o.t >= mo.s && o.t < mo.s + mo.a) { gulat(s, 1 - by, 'bB', true); s.stop = 9; s.ev.push({ k: 'tangkis', w: 1 - by, x, y }); return 0; } // Tangkap Basah
    if (mo && mo.kebal && !o.tb && o.y === 0 && big < 2 && o.t < mo.s + mo.a) { // Badan Badak: sakit, tetapi tetap maju
      o.tb = 1; o.combo = 1; o.cd = 0; const d = damage(s, by, cut(m.dmg, 60), false); if (o.hp > 0) { s.stop = 5; s.ev.push({ k: 'kena', w: 1 - by, x, y, n: d, c: 1, big, nm: '', lift: 0, cb: 0, gs: 0, kebal: 1 }); return 2; }
    }
    if (big < 2 && !m.mutlak && blocks(o, m)) { // pamungkas tidak bisa ditahan
      const low = crouch(o); o.guard -= m.gd; set(o, 'tahan'); o.low = low ? 1 : 0; o.stun = 14 + big * 3 + (low ? 0 : m.silau || 0); o.vx = dir * m.push; s.stop = 3;
      if (big) damage(s, by, 1, true);
      o.meter = Math.min(100, o.meter + 3); p.meter = Math.min(100, p.meter + 2);
      if (o.guard <= 0) { o.guard = 100; set(o, 'pecah'); o.stun = 62; s.stop = 10; s.ev.push({ k: 'pecah', w: 1 - by, x, y }); }
      else s.ev.push({ k: 'tahan', w: 1 - by, x, y });
      return 2;
    }
    const juggle = o.st === 'melayang' || o.st === 'nempel', was = MOVE[o.st];
    o.combo = o.st === 'kena' || juggle ? o.combo + 1 : 1;
    if (o.combo === 1) o.gs = o.nt = o.cd = 0;
    const cb = !big && !!was && !o.hit && o.t < was.s + was.a; // memotong serangan lawan
    const air = o.y > 0, d = damage(s, by, cb ? cut(m.dmg, 125) : m.dmg, false, m.tetap, m.utuh), lift = m.lift || (cb && m.cl) || 0, spin = m.gasing && juggle && !o.gs;
    o.pus = spin ? 1 : 0; o.kt = m.h === undefined ? 1 : m.h; if (spin) o.gs = 1;
    o.dir = -dir;
    if (o.hp > 0 && m.naik) { set(o, 'melayang'); o.y = Math.max(1, o.y); o.vy = m.naik; o.vx = dir * 40; }
    else if (o.hp > 0 && m.pusing) { set(o, 'pecah'); o.stun = m.pusing; o.vx = dir * 420; o.vy = 0; }
    else if (o.hp > 0 && m.pedas && !air) { set(o, 'kena'); o.stun = 24; o.vx = dir * 620; }
    else if (o.hp > 0 && (o.combo < JUGGLE || m.ulang) && !big && !m.kd && (lift || juggle)) { set(o, 'melayang'); o.y = Math.max(1, o.y); o.vy = spin ? 720 : m.ulang ? 170 : juggle ? Math.max(300, 600 - o.combo * 30) : cut(lift, 72); o.vx = m.tarik ? -dir * 260 : spin && m.x > 12000 ? -dir * cut(Math.max(0, Math.abs(o.x - p.x) - 5600), 4) : dir * (air ? 130 : 50); }
    else if (o.hp <= 0 || (o.combo >= 6 && !juggle && !m.ulang) || air || big === 2 || m.kd) { set(o, 'jatuh'); o.g = 0; o.y = Math.max(1, o.y); o.vy = big === 2 ? 1000 : 720; o.vx = dir * (big === 2 ? 800 : m.kd && !air ? Math.min(700, m.push) : 480); }
    else { set(o, 'kena'); o.stun = m.stun + (cb ? 6 + (m.kaget || 0) : 0); o.vx = m.tarik ? -dir * cut(Math.max(0, Math.abs(o.x - p.x) - 5600), 13) : dir * m.push; }
    if (o.hp > 0) for (const k of ['pusing', 'oleng', 'pedas']) if (m[k]) { if (k === 'oleng') o.oleng = 1; if (k === 'pedas') o.pedas = m.pedas + 24; s.ev.push({ k, w: 1 - by, x, y }); }
    if (CH[p.ch].racik && m.lift && o.combo < 3 && !juggle && o.st === 'melayang') p.botol = Math.min(3, p.botol + 1);
    s.stop = m.ulang ? 1 : big === 2 ? 12 : m.dmg >= 10 ? 7 : m.dmg >= 8 || spin || cb ? 4 : 2; // pukulan ringan hampir tidak menahan gerakan
    s.ev.push({ k: 'kena', w: 1 - by, x, y, n: d, c: o.combo, big, nm: m.nama || '', lift: o.st === 'melayang' ? 1 : 0, cb: cb ? 1 : 0, gs: spin ? 1 : 0 });
    return 1;
  }
  function fire(s, i) {
    const p = s.p[i]; let c = CH[p.ch].shot;
    let kue = -1; if (c.kue) { // acak tetapi sama di kedua HP, dan tidak pernah kue yang sama dua kali berturut-turut
      const h = Math.abs(s.f * 7919 + p.x * 31 + s.p[1 - i].x * 17 + p.hp * 13) % 101; kue = p.kue = p.kue < 0 ? h % 4 : (p.kue + 1 + h % 3) % 4; c = KUE[kue]; s.ev.push({ k: 'kue', w: i, x: p.x, nm: c.nama });
    }
    s.shots.push({ o: i, ch: p.ch, big: 0, x: p.x + p.dir * 4200, y: c.y, vx: p.dir * c.v, vy: c.vy, g: c.g, r: c.r, dmg: c.dmg, t: 0, kue, nama: c.nama || '', stun: c.stun || 24 });
    s.ev.push({ k: 'tembak', w: i, big: 0, ch: p.ch });
  }
  function meledak(s, b) { // Bakso Bom: kena di sekitar ledakannya
    const o = s.p[1 - b.o], l = PAM[b.ch].lempar; b.dead = 1; s.ev.push({ k: 'ledak', w: b.o, x: b.x, y: b.y });
    if (open(o) && Math.abs(o.x - b.x) < l.ledak && o.y < b.y + 5200 && o.y + tall(o) > b.y - l.ledak) strike(s, b.o, { gd: 60, stun: 26, push: 1100, nama: b.nama, ...l.kena }, o.x >= b.x ? 1 : -1, 2, o.x, o.y + 6000);
  }
  function move(s) {
    for (const p of s.p) {
      if (p.st === 'dibanting') continue;
      p.x += p.vx;
      if (p.y > 0 && p.st !== 'nempel' && p.st !== 'pamungkas') {
        p.y += p.vy; p.vy -= p.st === 'melayang' ? FLOAT : GRAV;
        if (p.y <= 0) { p.y = 0; p.vy = 0; if (p.st === 'melayang') { set(p, 'jatuh'); p.g = 0; } if (p.st !== 'jatuh' && p.st !== 'pecah') { p.vx = 0; set(p, p.st === 'menang' ? 'menang' : 'diam'); p.buf = ''; } }
      }
    }
    const [a, b] = s.p, solid = p => p.st !== 'jatuh' && p.st !== 'dibanting' && p.st !== 'melayang' && !(p.st === 'pamungkas' && PAM[p.ch] && PAM[p.ch].tembus && p.t >= PAM[p.ch].s && p.t < PAM[p.ch].s + PAM[p.ch].a);
    if (solid(a) && solid(b) && Math.abs(a.y - b.y) < 9500) {
      const d = b.x - a.x, gap = BODY - Math.abs(d);
      if (gap > 0) { const k = (d >= 0 ? 1 : -1) * Math.trunc((gap + 1) / 2); a.x -= k; b.x += k; }
    }
    const wall = p => { p.x = Math.max(-HALF, Math.min(HALF, p.x)); };
    wall(a); wall(b);
    // Terlempar keras ke ujung arena: menempel sebentar dan masih bisa dipukul, sekali per combo.
    for (const p of s.p) if (s.phase === 'tarung' && p.y > 0 && !p.nt && p.hp > 0 && (p.st === 'melayang' || (p.st === 'jatuh' && !p.g)) && Math.abs(p.x) === HALF && p.vx * p.x > 0 && Math.abs(p.vx) >= 400) {
      set(p, 'nempel'); p.nt = 1; p.y = Math.max(1500, Math.min(p.y, 4000)); p.vx = p.vy = 0; s.stop = 4; s.ev.push({ k: 'tembok', w: s.p.indexOf(p), x: p.x, y: p.y + 6000 });
    }
    const far = Math.abs(b.x - a.x) - MAXSEP;
    if (far > 0) { const k = (b.x > a.x ? 1 : -1) * Math.trunc((far + 1) / 2); a.x += k; b.x -= k; }
    // Terjepit di tembok: yang di depan yang mundur.
    if (solid(a) && solid(b) && Math.abs(a.y - b.y) < 9500 && Math.abs(b.x - a.x) < BODY) {
      const dalam = p => p.x - Math.sign(p.x) * BODY; // selalu ke dalam arena
      if (Math.abs(a.x) === HALF) b.x = dalam(a); else if (Math.abs(b.x) === HALF) a.x = dalam(b);
    }
  }
  function resolve(s) {
    const hits = [];
    for (let i = 0; i < 2; i++) {
      const p = s.p[i], o = s.p[1 - i], m = MOVE[p.st];
      if (m && !m.diam && !p.hit && p.t >= m.s && p.t < m.s + m.a && open(o)) {
        const dx = (o.x - p.x) * p.dir;
        if (m.cekal) { if (dx > -1500 && dx < m.x + 1200 && (o.y === 0 ? !!m.bawah === !!crouch(o) && (o.st !== 'kena' || m.sambung) : m.udara && o.y < 13000)) hits.push([i, m]); }
        else if (dx > -1500 && dx < m.x + 1200 && !(m.h === 2 && o.y === 0 && crouch(o)) && p.y + m.y0 < o.y + tall(o) && p.y + m.y1 + (o.st === 'melayang' ? 2500 : 0) > o.y) hits.push([i, m]);
      }
      if (p.st === 'macan' && p.t >= JELMA.s && p.t < JELMA.s + JELMA.a) {
        const J = JELMA, far = (p.t - J.s + 1) * J.v + 6000, kena = (x, y0, y1) => (x - p.x) * p.dir > 0 && (x - p.x) * p.dir < far && y0 < J.y + J.tebal && y1 > J.y - J.tebal;
        for (const b of s.shots) if (b.o !== i && !b.licin && kena(b.x, b.y - b.r, b.y + b.r)) { b.dead = 1; s.ev.push({ k: 'tabrak', w: i, x: b.x, y: b.y }); } s.shots = s.shots.filter(b => !b.dead);
        if (!p.hit && open(o) && kena(o.x, o.y, o.y + tall(o))) p.hit = strike(s, i, { dmg: SAKIT, tetap: 1, gd: 60, stun: 26, push: 1100, nama: CH[p.ch].pam }, p.dir, 2, o.x - p.dir * 1800, J.y);
      }
      if (p.st === 'pamungkas' && PAM[p.ch]) serang(s, i);
      if (p.st === 'terjang' && !o.inv && (open(o) || o.st === 'terjang') && o.y < 2500 && o.st !== 'nempel') { const j = TERJANG, dx = (o.x - p.x) * p.dir; if (p.t >= j.s && p.t < j.s + j.a && dx > -1500 && dx < 6800) hits.push([i, j]); }
      if (p.st === 'banting' && p.t === 5 && open(o) && o.y === 0 && o.st !== 'kena' && !crouch(o) && Math.abs(o.x - p.x) < 7600) hits.push([i, null]);
    }
    const catches = h => !h[1] || h[1].cekal;
    if (hits.length === 2 && catches(hits[0]) && catches(hits[1])) { // sama-sama membanting: lepas
      for (const p of s.p) { set(p, 'tahan'); p.stun = 16; p.vx = -p.dir * 700; }
      s.ev.push({ k: 'tahan', w: 0, x: Math.trunc((s.p[0].x + s.p[1].x) / 2), y: 9000 });
    } else for (const [i, m] of hits) {
      const p = s.p[i], o = s.p[1 - i];
      if (!m) {
        if (hits.length === 2 || !open(o)) continue; // pukulan mengalahkan bantingan
        p.hit = 1; o.gs = o.nt = o.cd = 0; set(o, 'dibanting'); o.vx = 0; o.combo = 1; o.x = p.x + p.dir * 4200; o.gl = ''; s.ev.push({ k: 'tangkap', w: i }); continue;
      }
      if (m.cekal) { if (hits.length < 2 && (open(o) || (o.st === 'terjang' && p.st === 'terjang'))) gulat(s, i, p.st === 'terjang' ? 'P' : p.seq, true); continue; }
      const hard = m.isi && p.isi ? { ...m, dmg: m.dmg + cut(p.isi, 18), gd: m.gd + p.isi * (p.ch === 6 ? 2 : 1), kd: m.kd || (p.isi > 9 ? 1 : 0) } : p.pas ? { ...m, dmg: m.dmg + 2 } : m.ulang && p.t >= m.s + m.a - m.ulang ? { ...m, ulang: 0, dmg: 9, gd: 20, kd: 1, push: 1000 } : m;
      p.hit = strike(s, i, hard, p.dir, 0, o.x - p.dir * 1800, Math.max(o.y + 3000, p.y + Math.trunc((m.y0 + m.y1) / 2)));
      if (p.y === 0 && Math.abs(o.x) >= HALF - 200) p.vx = -p.dir * cut(m.push, 70);
    }
    for (const b of s.shots) if (b.pisang) { // pohon pisang menyembul dari bawah lawan
      const o = s.p[1 - b.o], m = PAM[b.ch], n = ++b.t - m.tumbuh; if (n === 0) s.ev.push({ k: 'pohon', w: b.o, x: b.x }); if (n > 56) b.dead = 1;
      if (n >= 0 && n < 5 && !b.hit && s.phase === 'tarung' && open(o) && Math.abs(o.x - b.x) < m.x && o.y < m.y) b.hit = strike(s, b.o, { gd: 60, stun: 26, push: 500, nama: m.nama, ...m.kena }, o.x >= s.p[b.o].x ? 1 : -1, 2, o.x, 3000);
    } else if (b.licin) { // tumpahan jamu: yang lari di atasnya terpeleset
      const o = s.p[1 - b.o], mo = MOVE[o.st]; b.t++; if (b.t > 360) b.dead = 1;
      if (o.y === 0 && open(o) && Math.abs(o.x - b.x) < b.r + 1500 && (o.st === 'lari' || (mo && mo.isi && o.isi))) { b.dead = 1; damage(s, b.o, b.dmg, false); set(o, 'jatuh'); o.g = 0; o.y = 1; o.vy = 620; o.vx = o.dir * 260; o.kt = 0; s.ev.push({ k: 'kena', w: 1 - b.o, x: o.x, y: 2000, n: 5, c: 1, big: 0, nm: 'Terpeleset', lift: 0, cb: 0, gs: 0 }); }
    } else {
      b.t++; b.x += b.vx; b.y += b.vy; b.vy -= b.g;
      const l = b.pam && PAM[b.ch].lempar; if (l && l.ledak && b.y <= b.r) { meledak(s, b); continue; }
      if (b.g && b.y < b.r) { b.y = b.r; b.vy = 1050; s.ev.push({ k: 'pantul', w: b.o }); }
      const o = s.p[1 - b.o], mo = MOVE[o.st];
      if (!b.big && mo && mo.tepis && o.t >= mo.s - 3 && o.t < mo.s + mo.a && Math.abs(o.x - b.x) < b.r + 7000) { b.dead = 1; s.ev.push({ k: 'tabrak', w: 1 - b.o, x: b.x, y: b.y }); continue; }
      if (open(o) && Math.abs(o.x - b.x) < b.r + 2200 && b.y + b.r > o.y && b.y - b.r < o.y + tall(o)) {
        if (l && l.ledak) { meledak(s, b); continue; }
        b.dead = 1;
        strike(s, b.o, { ...(l ? l.kena : {}), dmg: b.dmg, gd: b.big ? 60 : 22, nama: b.nama, stun: b.stun, push: b.big ? 1100 : 700 }, b.vx > 0 ? 1 : -1, 1 + b.big, b.x, b.y);
      }
      if (Math.abs(b.x) > HALF + 9000) b.dead = 1;
    }
    for (const a of s.shots) for (const b of s.shots) if (!a.licin && !b.licin && a.o === 0 && b.o === 1 && !a.dead && !b.dead && Math.abs(a.x - b.x) < a.r + b.r && Math.abs(a.y - b.y) < a.r + b.r) {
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
      if (s.len) s.time--;
      if (s.p.some(p => p.hp <= 0)) endRound(s, 'ko'); else if (s.len && s.time <= 0) endRound(s, 'waktu');
    } else if (s.phase === 'usai') {
      if (s.pt >= 50) for (const p of s.p) if (p.st === 'diam' && p.hp > 0 && (s.last < 0 || s.p[s.last] === p)) set(p, 'menang');
      if (s.pt >= 170) {
        if (s.wins[0] >= s.win || s.wins[1] >= s.win) { s.phase = 'tamat'; s.pt = 0; s.ev.push({ k: 'tamat', w: 0 }); }
        else { const [x, y] = s.p; s.round++; s.phase = 'siap'; s.pt = 0; s.time = s.len; s.shots = []; s.p = [newFighter(x.ch, -11000, 1, x.meter), newFighter(y.ch, 11000, -1, y.meter)]; }
      }
    }
    return s;
  }
  // 0 atau 1 = pemenang, -1 = seri.
  const winner = s => s.wins[0] === s.wins[1] ? -1 : s.wins[0] > s.wins[1] ? 0 : 1;

  // Lawan latihan. Melihat keadaan dan menekan tombol seperti pemain biasa. level 0 sampai 2.
  const BTN = { T: TINJU, K: TENDANG, B: BANTING };
  class Bot {
    constructor(level) { this.skill = [.3, .62, .92][level]; this.gap = [26, 13, 5][level]; this.q = []; this.lalu = 0; this.sadar = true; }
    // Saat oleng, bot kadang ingat membalik tombolnya dan kadang lupa.
    next(s, i) { const b = this.pilih(s, i); if (!s.p[i].oleng) return b; if (b !== this.lalu) { this.lalu = b; this.sadar = Math.random() < .35 + this.skill * .5; } return this.sadar ? tukar(b) : b; }
    pilih(s, i) {
      if (this.q.length) { const h = this.q[0]; if (--h[1] <= 0) this.q.shift(); return h[0]; }
      if (s.phase !== 'tarung') return 0;
      const p = s.p[i], o = s.p[1 - i], d = Math.abs(o.x - p.x), r = Math.random(), k = this.skill;
      const to = o.x > p.x ? KANAN : KIRI, away = to ^ 3, tap = (b, wait = this.gap) => this.q.push([b, 3], [0, 1 + Math.floor(Math.random() * wait)]);
      const shot = s.shots.find(b => b.o !== i && (p.x - b.x) * b.vx > 0 && Math.abs(p.x - b.x) < 13000);
      if (p.st === 'gulat' && !p.hit) { const can = ['T', 'K', 'B'].filter(b => GULAT[p.gl + b]); if (!p.gk && can.length && r < k * .05) tap(BTN[can[Math.floor(Math.random() * can.length)]], 2); return 0; }
      if (p.st === 'dibanting' && p.gl) { if (!p.gk && r < k * .03) tap([TINJU, TENDANG, BANTING][Math.floor(Math.random() * 3)], 2); return 0; }
      if (MOVE[p.st] && p.y === 0) { // meneruskan rangkaian
        const next = ['T', 'K', 'B'].filter(b => MV[p.ch][p.seq + b]), m = MOVE[p.st];
        if (m.ulang) { if (r < k * .5) tap(TINJU, 2); return 0; }
        if (m.diam && next.length && p.t > m.s + m.a - 3 && r < k * .5 && d < 11000) { tap(BTN[next[0]], 2); return 0; }
        if (p.hit && next.length && r < k * (p.hit === 1 ? .4 : .12)) tap(BTN[next[Math.floor(Math.random() * next.length)]], 2);
        return m.kb && r < .3 ? away : 0;
      }
      if (p.st === 'kuda') { const can = ['T', 'K', 'B'].filter(b => MV[p.ch][p.seq + b] && MV[p.ch][p.seq + b].x + 600 > d);
        if (CH[p.ch].tangkis && MOVE[o.st]) return 0;
        if (can.length && r < k * .3) tap(BTN[can[Math.floor(Math.random() * can.length)]], 2); return can.length ? 0 : to; }
      if (p.st === 'pamungkas' && PAM[p.ch] && PAM[p.ch].ulang) return to;
      if (!['diam', 'jalan', 'jongkok', 'lompat', 'lari'].includes(p.st)) return 0;
      const pisang = s.shots.find(b => b.pisang && b.o !== i && b.t < 24 && Math.abs(b.x - p.x) < 4600); if (pisang && p.y === 0) { if (r < k * .07) this.q.push([away, 14]); return 0; }
      // Pamungkas tidak bisa ditahan, jadi dilompati saat hampir sampai. tiba = berapa frame lagi serangannya sampai.
      const hindar = tiba => { if (s.stop < 5 && p.y === 0 && tiba >= 10 && tiba <= 26 && r < k * .13) this.q.push([LOMPAT, 4], [0, 12]); return 0; };
      const besar = s.shots.find(b => b.big && b.o !== i && (p.x - b.x) * b.vx > 0); if (besar && besar.pam && PAM[besar.ch].lempar.ledak) { if (p.y === 0 && r < k * .07) this.q.push([Math.random() < .5 ? to : away, 26]); return 0; }
      if (besar && Math.abs(p.x - besar.x) < 26000) return hindar((Math.abs(p.x - besar.x) - besar.r - 2200) / Math.abs(besar.vx));
      if (o.st === 'pamungkas' && PAM[o.ch] && PAM[o.ch].a && p.y === 0) { const m = PAM[o.ch]; if (o.t < m.s + m.a) { if (o.ch === 3) { if (o.t > 34 && r < k * .1) this.q.push([away, 14]); } else if (o.ch === 7) { if (d < 13000 && r < k * .2) this.q.push([away, 12]); } else if ((o.x - p.x) * o.dir < 0) return hindar(Math.max(0, m.s - o.t) + (m.v ? Math.max(0, d - m.x) / m.v : m.tali ? Math.max(0, d - 5000) / m.tali : 0)); return 0; } }
      if (p.pedas) { if (r < .2) this.q.push([away, 12]); return 0; }
      if (o.st === 'macan' && p.y === 0) { if (o.t > JELMA.s - 15 && o.t < JELMA.s - 6) { if (r < k * .1) this.q.push([LOMPAT, 4], [0, 30]); } return 0; } // menunggu laser lalu melompat
      if (o.st === 'terjang' && p.y === 0 && d < 15000 && r < .16 * k) { this.q.push([LOMPAT, 4], [0, 12]); return 0; }
      if (last(p) && d < (PAM[p.ch] ? PAM[p.ch].jarak : 26000) && r < .08 * k) { tap(JURUS); return 0; }
      if (p.ch === 5 && p.botol && p.hp < 80 && d > 13000 && r < .05 * k) { this.q.push([away, 1], [away | BANTING, 3], [0, 20]); return 0; }
      const go = (dir, b, n = 3) => this.q.push([dir, 1], [dir | b, n], [0, 1 + Math.floor(Math.random() * this.gap)]);
      const DIR = { f: to, b: away, d: JONGKOK }, long = Object.keys(MV[p.ch]).filter(q => /^[fbd].$/.test(q) && MV[p.ch][q].x > 12000 && MV[p.ch][q].x > d - 800);
      const spin = o.st === 'melayang' && !o.gs && o.combo > 1 && Object.keys(MV[p.ch]).find(q => /^[fbd].$/.test(q) && MV[p.ch][q].gasing);
      if (spin && p.y === 0 && o.vy > -300 && r < k * .5) { go(DIR[spin[0]], BTN[spin[1]]); return 0; }
      if (o.st === 'melayang' && p.y === 0) { if (d < 9000 && o.y < 9500 && r < k) tap(TINJU, 1); return d > 6500 ? to : 0; }
      if (p.st === 'lompat') { if (d < 9500 && p.vy < 200 && r < k) tap(TENDANG, 3); return 0; }
      if (o.st === 'pecah' && d < 9500) { tap(TENDANG, 2); return 0; }
      if (shot && r < k) { if (!shot.big && shot.y - shot.r > 7000 && Math.random() < .4) this.q.push([JONGKOK, 14]); else if (Math.random() < .35 && !shot.big) this.q.push([LOMPAT | to, 3]); else this.q.push([0, 12]); return 0; }
      if ((MOVE[o.st] || o.st === 'jurus') && d < 12000 && r < k) { const m = MOVE[o.st]; this.q.push([m && (m.h !== 1 || (m.cekal && m.s > 9)) && Math.random() < k * .6 ? JONGKOK : 0, 9]); return 0; }
      if (CH[p.ch].gulat && o.y === 0 && d < 12500 && r < .3 * k) { // Barong mencari celah untuk menangkap
        const q = Math.random(); if (MOVE[o.st] && d < 9000) go(away, BANTING); else if (crouch(o)) { if (d < 7800) go(JONGKOK, BANTING); else this.q.push([to, 5]); } else if (d > 7600 || q < .25) go(to, BANTING); else tap(BANTING); return 0;
      }
      if (d > 8500 && long.length && r < .1 * k) { const q = long[Math.floor(Math.random() * long.length)]; go(DIR[q[0]], BTN[q[1]]); return 0; }
      if (d > 12000 && MV[p.ch].fK && MV[p.ch].fK.isi && r < .16 * k) { go(to, TENDANG, 12 + Math.floor(Math.random() * 26)); return 0; }
      if (d > 17000) {
        if (r < .22 * k && p.meter >= COST) tap(JURUS); else if (r < .3) this.q.push([to, 3], [0, 2], [to, 3], [0, 6]); else if (r < .82) this.q.push([to, 14]); else this.q.push([0, 12]);
      } else if (d > 9000) {
        if (r < .12) this.q.push([LOMPAT | to, 4]); else if (r < .2 && p.meter >= COST) tap(JURUS); else if (r < .34) tap(TENDANG); else if (r < .8) this.q.push([to, 7]); else this.q.push([0, 10 + this.gap]);
      } else if (guarding(o) && r < .5 * k && d < 8000) { // membuka pertahanan: banting, bawah, atau tengah
        if (crouch(o)) go(to, Math.random() < .5 ? TINJU : TENDANG); else if (Math.random() < .5) tap(BANTING); else go(JONGKOK, Math.random() < .5 ? TINJU : TENDANG);
      } else if (r < .24) tap(TINJU); else if (r < .38) tap(TENDANG); else if (r < .56) go(Math.random() < .5 ? to : away, Math.random() < .5 ? TINJU : TENDANG); else if (r < .62) go(JONGKOK, Math.random() < .5 ? TINJU : TENDANG);
      else if (r < .7) this.q.push([away, 12]); else this.q.push([0, 8 + this.gap]);
      return 0;
    }
  }
  root.JAGOAN = { KIRI, KANAN, LOMPAT, TINJU, TENDANG, JURUS, JONGKOK, BANTING, MV, HALF, COST, LEN, WINS, CH, MOVE, KUE, GULAT, PAM, TERJANG, JELMA, SAMBUNG, last, newMatch, clone, step, winner, guarding, Bot };
})(globalThis);
