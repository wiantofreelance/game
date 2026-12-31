/* Aturan Jagoan RT. Semua angka bulat dan tidak ada acak, jadi dua HP yang menerima tombol yang sama
   selalu mendapat hasil yang sama. Jarak dalam 1/100 satuan, waktu dalam frame (60 per detik). y = tinggi dari tanah. */
(function (root) {
  'use strict';
  const KIRI = 1, KANAN = 2, LOMPAT = 4, TINJU = 8, TENDANG = 16, JURUS = 32, JONGKOK = 64, BANTING = 128;
  const HALF = 44000, MAXSEP = 38000, GRAV = 75, FLOAT = 56, JUMP = 1500, BODY = 5200, COST = 30, GUARD_AFTER = 3;
  const CH = [
    { name: 'Bang Jago', hp: 100, walk: 330, pow: 106, info: 'Sarungnya mencambuk dari jauh, tapi rugi kalau meleset', combo: ['dTT', 'T', 'fT', 'TTB'], shot: { name: 'Sandal Melayang', v: 720, y: 8600, vy: 0, g: 0, r: 1500, dmg: 10 } },
    { name: 'Bu Yayuk', hp: 98, walk: 380, pow: 105, info: 'Paling lincah, rangkaiannya panjang', shot: { name: 'Peluit Maut', v: 950, y: 9800, vy: 0, g: 0, r: 1700, dmg: 9 } },
    { name: 'Pak Hansip', hp: 101, walk: 285, pow: 102, info: 'Lambat, tapi sekali kena terasa', shot: { name: 'Kentongan Gelinding', v: 500, y: 1900, vy: 0, g: 0, r: 1900, dmg: 11 } },
    { name: 'Mas Kribo', hp: 100, walk: 320, pow: 97, info: 'Serangan atas dan bawahnya mengecoh', shot: { name: 'Bola Kribo', v: 560, y: 9000, vy: 500, g: 55, r: 1800, dmg: 11 } },
    { name: 'Bang Ojek', hp: 98, walk: 370, pow: 103, info: 'Kakinya tidak berhenti menendang, bantingannya lemah', combo: ['bK', 'KKK', 'fK'], lempar: 10, shot: { name: 'Helm Terbang', v: 800, y: 8800, vy: 0, g: 0, r: 1700, dmg: 10 } },
    { name: 'Mbak Jamu', hp: 99, walk: 345, pow: 97, info: 'Suka melambungkan lawan lalu menyambungnya', shot: { name: 'Botol Jamu', v: 640, y: 8600, vy: 260, g: 28, r: 1600, dmg: 11 } },
    { name: 'Mang Bakso', hp: 103, walk: 290, pow: 94, info: 'Badannya kuat, pukulannya berat', shot: { name: 'Bakso Urat', v: 620, y: 7000, vy: 300, g: 65, r: 1900, dmg: 11 } },
    { name: 'Engkong Silat', hp: 97, walk: 300, pow: 86, info: 'Pelan-pelan, tapi rangkaiannya paling banyak', shot: { name: 'Tongkat Terbang', v: 860, y: 8600, vy: 0, g: 0, r: 1800, dmg: 9 } }
  ];
  /* Gerakan. h = tinggi serangan: 2 atas (lewat di atas orang jongkok), 1 tengah (menembus tahan jongkok), 0 bawah (menembus tahan berdiri).
     s mulai kena, a lama kena, r pulih, gd = kerusakan pertahanan, x jangkauan, step = langkah maju.
     lift melambungkan lawan, kd menjatuhkan, low = badan merunduk saat menyerang.
     gasing: lawan yang melambung berputar naik lagi, sekali per combo. tarik: menyeret lawan mendekat. tepis: menghalau lemparan.
     cl: melambungkan kalau memotong serangan lawan. isi: tombol ditahan supaya makin kuat (paling lama sekian frame).
     kuda: berakhir di kuda-kuda. kb: berakhir di kuda-kuda kalau arah mundur ditahan. */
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
  const K3 = { ...K2, dmg: 5, anim: 'tendang' }, T2h = { ...T2m, dmg: 6, x: 8800, step: 500 }, KTm = { ...T2h, dmg: 5 };
  // Kunci: arah (f maju, b mundur, d jongkok) s kuda-kuda) lalu urutan tombol, T tinju, K tendang, B banting.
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
    { // Bu Yayuk: cepat, rangkaian panjang
      T, K, TT: T2, TTT: { ...T2m, dmg: 4 }, TTTT: mk(1, 8, 4, 19, 6, 16, 22, 900, 8600, 480, 'pinggul', { kd: 1, nama: 'Omelan Pagi' }),
      TK: K2l, TKK: mk(2, 9, 5, 18, 8, 16, 22, 700, 9400, 480, 'putar', { kd: 1, nama: 'Senam Ibu-Ibu' }),
      KK: K2, KKT: mk(1, 9, 4, 19, 7, 18, 22, 1000, 8600, 480, 'pinggul', { kd: 1, nama: 'Geser Dikit' }), KKK: fin('putar', 'Kipas Sate'),
      TTK: K2, TTKK: fin('kapak', 'Jemput Arisan'), TKT: up('uppercut', 'Angkat Jemuran'), fTK: fin('sapu', 'Sapu Teras'), dTK: fin('samping', 'Usir Ayam'), fKT: fin('uppercut', 'Tarik Jemuran', AIR),
      fT: mk(1, 7, 4, 13, 7, 16, 19, 340, 8600, 560, 'sikut', { nama: 'Colek Sambal' }), fTT: mk(1, 8, 4, 18, 7, 16, 22, 800, 8600, 440, 'dorong', { kd: 1, nama: 'Gebrak Meja' }),
      bT: mk(2, 8, 4, 16, 10, 20, 22, 760, 8000, 240, 'tampar', { nama: 'Tampar Bolak-balik' }),
      fK: mk(1, 11, 5, 16, 8, 18, 24, 200, 9000, 460, 'lambung', { lift: 1330, nama: 'Jemuran Terbang' }), bK: mk(1, 11, 4, 18, 10, 22, 22, 760, 9600, 200, 'tendang', { nama: 'Usir Kucing' }),
      dT: mk(0, 6, 3, 11, 4, 8, 16, 300, 7400, 220, 'cocol', { low: 1, nama: 'Cubit Maut' }), dK: mk(0, 10, 4, 20, 6, 12, 22, 400, 9200, 240, 'sapu', { kd: 1, low: 1, nama: 'Sapu Lidi' })
    },
    { // Pak Hansip: lambat, sekali kena terasa
      T, K, TT: mk(1, 9, 4, 21, 10, 24, 24, 700, 8600, 460, 'palu', { kd: 1, nama: 'Palu Sidang' }),
      TK: K2, TKT: mk(1, 10, 4, 21, 9, 22, 24, 900, 8600, 480, 'sundul', { kd: 1, nama: 'Wajib Lapor' }),
      KK: K2, KKT: mk(1, 9, 4, 20, 8, 20, 24, 900, 8600, 480, 'dorong', { kd: 1, nama: 'Siskamling' }), KT: { ...T2m, dmg: 6, x: 8800, step: 500 }, KTT: mk(1, 10, 4, 21, 8, 20, 24, 800, 8800, 460, 'palu', { kd: 1, nama: 'Razia Malam' }),
      TKK: fin('kapak', 'Gembok Pos'), KTK: fin('samping', 'Tutup Portal'), KKK: fin('sapu', 'Patroli Malam'), dTT: fin('palu', 'Banting Galon', AIR), dTK: fin('lambung', 'Galon Terbang', AIR),
      fT: mk(1, 11, 5, 18, 12, 30, 22, 1000, 8800, 560, 'dorong', { nama: 'Perut Maju' }), bT: mk(1, 13, 4, 21, 14, 32, 24, 600, 8400, 260, 'palu', { kd: 1, nama: 'Ketok Palu' }),
      fK: mk(1, 13, 4, 19, 13, 30, 22, 1000, 10400, 400, 'samping', { nama: 'Dobrak Pagar' }), bK: mk(0, 14, 4, 22, 9, 18, 22, 420, 9000, 220, 'injak', { kd: 1, nama: 'Injak Kaki' }),
      dT: mk(1, 11, 4, 16, 9, 20, 24, 200, 7800, 260, 'uppercut', { lift: 1360, nama: 'Angkat Galon' }), dK: mk(0, 12, 4, 23, 8, 16, 22, 420, 9400, 200, 'sapu', { kd: 1, low: 1, nama: 'Pentung Bawah' })
    },
    { // Mas Kribo: gerakan joget, atas bawah bergantian
      T, K, TT: T2, TTK: mk(0, 10, 4, 21, 7, 14, 22, 420, 9600, 460, 'sapu', { kd: 1, low: 1, nama: 'Goyang Lantai' }),
      TK: K2, TKT: mk(1, 9, 4, 16, 7, 18, 24, 200, 8600, 480, 'sundul', { lift: 1290, nama: 'Sundul Kribo' }),
      TTT: fin('sundul', 'Kribo Maju'), TKK: fin('putar', 'Kaset Rusak'), KT: KTm, KTT: fin('dorong', 'Lampu Disko'), dTK: fin('kapak', 'Salah Langkah'), bKT: fin('uppercut', 'Turun Panggung', AIR),
      KK: K2l, KKK: mk(2, 9, 5, 19, 9, 18, 22, 760, 9600, 480, 'putar', { kd: 1, nama: 'Piringan Hitam' }), KKT: mk(1, 9, 4, 20, 8, 18, 22, 800, 8600, 480, 'pinggul', { kd: 1, nama: 'Goyang Pinggul' }),
      fT: mk(1, 9, 5, 15, 9, 22, 20, 700, 8800, 620, 'sundul', { nama: 'Seruduk Rambut' }), bT: mk(2, 9, 4, 17, 11, 20, 22, 760, 8200, 240, 'tampar', { nama: 'Kibas Tangan' }),
      fK: mk(1, 12, 5, 19, 11, 24, 22, 900, 10200, 560, 'samping', { nama: 'Moonwalk Palsu' }), bK: mk(1, 11, 5, 16, 8, 18, 24, 200, 8800, 300, 'lambung', { lift: 1360, nama: 'Salto Disko' }),
      dT: mk(0, 7, 3, 12, 4, 8, 16, 320, 7600, 220, 'cocol', { low: 1, nama: 'Ketuk Ubin' }), dK: mk(0, 10, 4, 21, 6, 14, 22, 420, 9600, 260, 'sapu', { kd: 1, low: 1, nama: 'Breakdance' })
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
    { // Mbak Jamu: melambungkan lalu menyambung
      T, K, TT: T2, TTT: fin('tampar', 'Pahitan'), TTK: fin('sapu', 'Beras Kencur'), TK: K2l, TKT: up('uppercut', 'Temulawak'), TKK: fin('putar', 'Kunyit Asam'),
      KK: K2, KKT: fin('pinggul', 'Geol Bakul'), KT: KTm, KTT: up('uppercut', 'Gula Jawa'), KTK: fin('kapak', 'Daun Sirih'),
      fT: mk(1, 8, 4, 14, 7, 18, 20, 360, 8600, 500, 'dorong', { nama: 'Sodor Gelas' }), fTT: fin('palu', 'Tumbuk Jahe'), bT: mk(1, 10, 4, 16, 8, 18, 24, 200, 7800, 320, 'uppercut', { lift: 1360, nama: 'Angkat Bakul' }), bTT: fin('palu', 'Tuang Habis', AIR), bTK: fin('putar', 'Putar Selendang', AIR),
      fK: mk(1, 11, 4, 18, 10, 24, 22, 900, 10200, 440, 'samping', { nama: 'Usir Masuk Angin' }), bK: mk(2, 12, 5, 19, 12, 24, 22, 780, 9600, 260, 'putar', { kd: 1, nama: 'Kain Berputar' }),
      dT: mk(0, 7, 3, 12, 4, 8, 16, 320, 7400, 220, 'cocol', { low: 1, nama: 'Colek Betis' }), dTK: up('lambung', 'Jamu Kuat'), dK: mk(0, 11, 4, 21, 6, 14, 22, 420, 9400, 220, 'sapu', { kd: 1, low: 1, nama: 'Sapu Pasar' })
    },
    { // Mang Bakso: berat, banyak menjatuhkan
      T, K, TT: T2h, TTT: fin('palu', 'Geprek Urat'), TTK: fin('samping', 'Tendang Dandang'), TK: K2, TKT: fin('sundul', 'Bakso Beranak'), TKK: fin('sapu', 'Kuah Tumpah'),
      KK: K2, KKT: up('uppercut', 'Angkat Panci'), KKK: fin('kapak', 'Potong Mie'),
      fT: mk(1, 11, 5, 18, 12, 28, 22, 1000, 8800, 560, 'dorong', { nama: 'Dorong Gerobak' }), bT: mk(1, 13, 4, 21, 13, 30, 24, 600, 8400, 260, 'palu', { kd: 1, nama: 'Tutup Dandang' }),
      fK: mk(1, 13, 4, 19, 12, 28, 22, 1000, 10400, 420, 'samping', { nama: 'Serobot Antrean' }), bK: mk(1, 12, 5, 17, 9, 20, 24, 200, 9000, 300, 'lambung', { lift: 1360, nama: 'Kuah Muncrat' }), bKT: fin('palu', 'Sambal Ekstra', AIR), bKK: fin('lambung', 'Mangkok Terbang', AIR),
      dT: mk(0, 8, 3, 13, 5, 10, 17, 320, 7600, 240, 'cocol', { low: 1, nama: 'Cocol Kecap' }), dTT: fin('dorong', 'Tambah Mangkok'), dTK: fin('samping', 'Tutup Warung'), dK: mk(0, 12, 4, 22, 8, 16, 22, 420, 9400, 220, 'sapu', { kd: 1, low: 1, nama: 'Lantai Licin' })
    },
    { // Engkong Silat: rangkaian terbanyak
      T, K, TT: T2, TTT: { ...T2m, dmg: 4 }, TTTT: fin('dorong', 'Tenaga Dalam'), TTTK: fin('putar', 'Jurus Encok'), TTK: K2, TTKT: up('sundul', 'Kopi Pahit'), TTKK: fin('sapu', 'Main Gaple'),
      TK: K2l, TKK: fin('kapak', 'Pohon Tumbang'), TKT: fin('palu', 'Gebrak Catur'), KK: K2l, KKT: fin('uppercut', 'Bangun Subuh'), KKK: fin('samping', 'Cerita Panjang'),
      fT: mk(1, 8, 4, 14, 7, 18, 20, 360, 8600, 500, 'sikut', { nama: 'Sikut Tua' }), fTT: T2, fTTK: fin('sapu', 'Sarung Melorot'), bT: mk(2, 9, 4, 16, 10, 20, 22, 760, 8200, 240, 'tampar', { nama: 'Jewer Cucu' }),
      fK: mk(1, 12, 4, 17, 10, 24, 22, 900, 10400, 440, 'tendang', { nama: 'Langkah Bangau' }), bK: mk(1, 12, 5, 17, 8, 18, 24, 200, 9000, 300, 'lambung', { lift: 1340, nama: 'Bangau Terbang' }), bKT: fin('uppercut', 'Petik Mangga', AIR),
      dT: mk(0, 7, 3, 12, 4, 8, 16, 320, 7400, 220, 'cocol', { low: 1, nama: 'Cari Kacamata' }), dTK: up('lambung', 'Panjat Pinang'), dK: mk(0, 10, 4, 21, 6, 14, 22, 420, 9400, 240, 'sapu', { kd: 1, low: 1, nama: 'Ular Sawah' })
    }
  ];
  // MOVE berisi semua gerakan dengan nama keadaan, misalnya "0TTK". Dua yang terakhir untuk di udara.
  const MOVE = {
    tinjuU: mk(1, 4, 10, 30, 7, 14, 20, 420, 6600, 0, 'tinjuU', { y0: 2500, y1: 11000 }),
    tendangU: mk(1, 6, 12, 30, 10, 22, 24, 620, 7600, 0, 'tendangU', { y0: -1500, y1: 7500 })
  };
  MV.forEach((l, ch) => { for (const k in l) MOVE[ch + k] = l[k]; });
  const newFighter = (ch, x, dir, meter) => ({ ch, x, y: 0, vx: 0, vy: 0, dir, hp: CH[ch].hp, meter, guard: 100, st: 'diam', t: 0, hit: 0, combo: 0, stun: 0, g: 0, inv: 0, idle: 0, prev: 0, buf: '', bd: 0, bt: 0, seq: '', cr: 0, low: 0, jb: 0, tap: 0, tapf: -99, dash: 0, gs: 0, nt: 0, cd: 0, pus: 0, kt: 1, isi: 0 });
  // Pengaturan: len = detik per ronde (0 = tanpa batas waktu), win = ronde yang harus dimenangkan.
  const LEN = [30, 60, 90, 0], WINS = [1, 2, 3];
  const newMatch = (a, b, { len = 60, win = 2 } = {}) => ({ f: 0, phase: 'siap', pt: 0, round: 1, len: len * 60, win, time: len * 60, wins: [0, 0], stop: 0, last: -1, shots: [], ev: [], p: [newFighter(a, -11000, 1, COST), newFighter(b, 11000, -1, COST)] });
  const clone = s => ({ ...s, wins: s.wins.slice(), shots: s.shots.map(x => ({ ...x })), p: s.p.map(x => ({ ...x })), ev: [] });
  const cut = (n, pct) => Math.trunc(n * pct / 100);
  // Diam = bertahan berdiri, menahan serangan atas dan tengah. Jongkok = bertahan bawah.
  const guarding = p => p.y === 0 && (p.st === 'tahan' || (p.st === 'diam' && p.idle >= GUARD_AFTER) || (p.st === 'jongkok' && p.cr >= GUARD_AFTER));
  const crouch = p => p.st === 'jongkok' || (p.st === 'tahan' && !!p.low) || !!(MOVE[p.st] && MOVE[p.st].low);
  const tall = p => crouch(p) ? 7000 : 13000;
  const blocks = (p, m) => guarding(p) && (m.h === undefined || (crouch(p) ? m.h !== 1 : m.h !== 0));
  const more = p => 'TKB'.split('').some(b => MV[p.ch][p.seq + b]);
  const JUGGLE = 9, WALL = 46, STANCE = 75; // pukulan terbanyak di udara, lama menempel di tembok, dan lama kuda-kuda
  const open = p => !p.inv && !['jatuh', 'bangun', 'dibanting'].includes(p.st);
  const set = (p, st) => { p.st = st; p.t = 0; p.hit = 0; };

  function read(s, p, input) {
    const inp = s.phase === 'tarung' ? input : 0, press = inp & ~p.prev;
    p.prev = inp; p.idle = inp ? 0 : Math.min(99, p.idle + 1);
    p.cr = inp & JONGKOK && !(inp & (TINJU | TENDANG | JURUS | BANTING)) ? Math.min(99, p.cr + 1) : 0;
    const key = press & JURUS ? 'J' : press & BANTING ? 'B' : press & TENDANG ? 'K' : press & TINJU ? 'T' : '', busy = (MOVE[p.st] || p.st === 'kuda') && p.y === 0;
    // Tombol yang ditekan cepat saat menyerang diantre, supaya rangkaian tidak putus.
    if (key) { if (busy && p.buf) p.buf = (p.buf + key).slice(0, 3); else { p.buf = key; p.bd = inp & (KIRI | KANAN | JONGKOK); } p.bt = 8; }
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
      if (p.meter >= 100) { p.meter = 0; set(p, 'pamungkas'); s.stop = 26; s.ev.push({ k: 'pamungkas', w: i }); }
      else if (p.meter >= COST && !s.shots.some(x => x.o === i)) { p.meter -= COST; set(p, 'jurus'); s.ev.push({ k: 'jurus', w: i }); }
      else { s.ev.push({ k: 'kosong', w: i }); return false; }
      return true;
    }
    const d = p.bd & JONGKOK ? 'd' : p.bd & (KIRI | KANAN) ? p.bd & fwd ? 'f' : 'b' : '', seq = go ? p.seq + b : d + b;
    if (b === 'B' && !MV[p.ch][seq]) { set(p, 'banting'); p.vx = 0; return true; }
    p.seq = seq; p.bd = 0; p.isi = 0;
    set(p, p.ch + p.seq); p.vx = p.dir * MOVE[p.st].step; // melangkah sedikit supaya pukulan bisa disambung
    s.ev.push({ k: 'ayun', w: i });
    return true;
  }
  function act(s, i) {
    const p = s.p[i], o = s.p[1 - i], c = CH[p.ch], fight = s.phase === 'tarung';
    p.t++; if (p.inv > 0) p.inv--;
    const face = () => { if (o.x !== p.x) p.dir = o.x > p.x ? 1 : -1; };
    if (MOVE[p.st] && p.y === 0 && !p.st.endsWith('U')) {
      const m = MOVE[p.st], b = p.buf[0], back = p.dir > 0 ? KIRI : KANAN; p.vx = cut(p.vx, 86);
      if (m.isi && fight && p.t === m.s - 4 && p.prev & TENDANG && p.isi < m.isi) { // tombol ditahan: meluncur sambil mengumpulkan tenaga
        if (p.prev & back) { set(p, 'diam'); p.seq = ''; p.vx = 0; s.ev.push({ k: 'rem', w: i, x: p.x }); return; }
        p.t--; p.isi++; p.vx = p.dir * (420 + p.isi * 14); if (p.isi % 8 === 1) s.ev.push({ k: 'gas', w: i, x: p.x }); return;
      }
      // Lanjutan rangkaian. Jurus boleh menyambung pukulan yang masuk.
      if (b && p.t >= m.s + m.a) {
        if (b === 'J' ? p.hit === 1 : MV[p.ch][p.seq + b]) { face(); if (attack(s, i, true)) return; }
        else if (p.t === m.s + m.a) p.buf = p.buf.slice(-1);
      }
      // Setelah melambungkan lawan, pulihnya lebih cepat supaya sambungannya mengalir.
      if (p.t >= m.s + m.a + (p.hit === 1 && o.st === 'melayang' ? cut(m.r, 55) : m.r)) { const kuda = fight && (m.kuda || (m.kb && p.prev & back)); set(p, kuda ? 'kuda' : 'diam'); p.seq = kuda ? 's' : ''; }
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
      case 'lompat': if (p.buf === 'T' || p.buf === 'K') { set(p, p.buf === 'T' ? 'tinjuU' : 'tendangU'); p.buf = ''; s.ev.push({ k: 'ayun', w: i }); } break;
      case 'banting':
        if (p.hit && p.t === 24) {
          set(o, 'jatuh'); o.g = 0; o.y = 6000; o.vy = -420; o.vx = p.dir * 620; o.dir = -p.dir; damage(s, i, c.lempar || 14, false);
          s.stop = 6; s.ev.push({ k: 'banting', w: 1 - i, x: o.x, y: 6000 });
        }
        if (p.t >= (p.hit ? 40 : 30)) set(p, 'diam');
        break;
      case 'jurus': if (p.t === 12) fire(s, i, false); if (p.t >= 34) set(p, 'diam'); break;
      case 'pamungkas': if (p.t === 12) fire(s, i, true); if (p.t >= 42) set(p, 'diam'); break;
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
  function damage(s, by, n, chip) {
    const p = s.p[by], o = s.p[1 - by]; let d = chip ? n : Math.max(1, cut(cut(n, CH[p.ch].pow), Math.max(35, 110 - o.combo * 10)));
    const top = cut(CH[o.ch].hp, 45);
    if (!chip && o.combo > 1) d = Math.max(1, Math.min(d, top - o.cd)); // satu combo paling banyak menghabiskan 45% darah
    if (!chip) o.cd += d;
    o.hp = Math.max(chip ? 1 : 0, o.hp - d);
    if (!chip) { p.meter = Math.min(100, p.meter + 5 + cut(d, 50)); o.meter = Math.min(100, o.meter + 3 + cut(d, 50)); }
    return d;
  }
  // big: 0 pukulan, 1 jurus, 2 pamungkas
  function strike(s, by, m, dir, big, x, y) {
    const p = s.p[by], o = s.p[1 - by];
    if (blocks(o, m)) {
      const low = crouch(o); o.guard -= m.gd; set(o, 'tahan'); o.low = low ? 1 : 0; o.stun = 14 + big * 3; o.vx = dir * m.push; s.stop = 3;
      if (big) damage(s, by, big * 2 - 1, true);
      o.meter = Math.min(100, o.meter + 3); p.meter = Math.min(100, p.meter + 2);
      if (o.guard <= 0) { o.guard = 100; set(o, 'pecah'); o.stun = 62; s.stop = 10; s.ev.push({ k: 'pecah', w: 1 - by, x, y }); }
      else s.ev.push({ k: 'tahan', w: 1 - by, x, y });
      return 2;
    }
    const juggle = o.st === 'melayang' || o.st === 'nempel', was = MOVE[o.st];
    o.combo = o.st === 'kena' || juggle ? o.combo + 1 : 1;
    if (o.combo === 1) o.gs = o.nt = o.cd = 0;
    const cb = !big && !!was && !o.hit && o.t < was.s + was.a; // memotong serangan lawan
    const air = o.y > 0, d = damage(s, by, cb ? cut(m.dmg, 125) : m.dmg, false), lift = m.lift || (cb && m.cl) || 0, spin = m.gasing && juggle && !o.gs;
    o.pus = spin ? 1 : 0; o.kt = m.h === undefined ? 1 : m.h; if (spin) o.gs = 1;
    o.dir = -dir;
    if (o.hp > 0 && o.combo < JUGGLE && !big && !m.kd && (lift || juggle)) { set(o, 'melayang'); o.y = Math.max(1, o.y); o.vy = spin ? 720 : juggle ? Math.max(300, 600 - o.combo * 30) : cut(lift, 72); o.vx = m.tarik ? -dir * 260 : spin && m.x > 12000 ? -dir * cut(Math.max(0, Math.abs(o.x - p.x) - 5600), 4) : dir * (air ? 130 : 50); }
    else if (o.hp <= 0 || (o.combo >= 6 && !juggle) || air || big === 2 || m.kd) { set(o, 'jatuh'); o.g = 0; o.y = Math.max(1, o.y); o.vy = big === 2 ? 1000 : 720; o.vx = dir * (big === 2 ? 800 : m.kd && !air ? Math.min(700, m.push) : 480); }
    else { set(o, 'kena'); o.stun = m.stun + (cb ? 6 : 0); o.vx = m.tarik ? -dir * cut(Math.max(0, Math.abs(o.x - p.x) - 5600), 13) : dir * m.push; }
    s.stop = big === 2 ? 12 : m.dmg >= 10 ? 7 : m.dmg >= 8 || spin || cb ? 4 : 2; // pukulan ringan hampir tidak menahan gerakan
    s.ev.push({ k: 'kena', w: 1 - by, x, y, n: d, c: o.combo, big, nm: m.nama || '', lift: o.st === 'melayang' ? 1 : 0, cb: cb ? 1 : 0, gs: spin ? 1 : 0 });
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
      if (p.y > 0 && p.st !== 'nempel') {
        p.y += p.vy; p.vy -= p.st === 'melayang' ? FLOAT : GRAV;
        if (p.y <= 0) { p.y = 0; p.vy = 0; if (p.st === 'melayang') { set(p, 'jatuh'); p.g = 0; } if (p.st !== 'jatuh') { p.vx = 0; set(p, p.st === 'menang' ? 'menang' : 'diam'); p.buf = ''; } }
      }
    }
    const [a, b] = s.p, solid = p => p.st !== 'jatuh' && p.st !== 'dibanting' && p.st !== 'melayang';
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
        if (dx > -1500 && dx < m.x + 1200 && !(m.h === 2 && o.y === 0 && crouch(o)) && p.y + m.y0 < o.y + tall(o) && p.y + m.y1 + (o.st === 'melayang' ? 2500 : 0) > o.y) hits.push([i, m]);
      }
      if (p.st === 'banting' && p.t === 5 && open(o) && o.y === 0 && o.st !== 'kena' && !crouch(o) && Math.abs(o.x - p.x) < 7600) hits.push([i, null]);
    }
    if (hits.length === 2 && !hits[0][1] && !hits[1][1]) { // sama-sama membanting: lepas
      for (const p of s.p) { set(p, 'tahan'); p.stun = 16; p.vx = -p.dir * 700; }
      s.ev.push({ k: 'tahan', w: 0, x: Math.trunc((s.p[0].x + s.p[1].x) / 2), y: 9000 });
    } else for (const [i, m] of hits) {
      const p = s.p[i], o = s.p[1 - i];
      if (!m) {
        if (hits.length === 2 || !open(o)) continue; // pukulan mengalahkan bantingan
        p.hit = 1; o.gs = o.nt = o.cd = 0; set(o, 'dibanting'); o.vx = 0; o.combo = 1; o.x = p.x + p.dir * 4200; s.ev.push({ k: 'tangkap', w: i }); continue;
      }
      const hard = m.isi && p.isi ? { ...m, dmg: m.dmg + cut(p.isi, 18), gd: m.gd + p.isi, kd: p.isi > 9 ? 1 : 0 } : m;
      p.hit = strike(s, i, hard, p.dir, 0, o.x - p.dir * 1800, Math.max(o.y + 3000, p.y + Math.trunc((m.y0 + m.y1) / 2)));
      if (p.y === 0 && Math.abs(o.x) >= HALF - 200) p.vx = -p.dir * cut(m.push, 70);
    }
    for (const b of s.shots) {
      b.t++; b.x += b.vx; b.y += b.vy; b.vy -= b.g;
      if (b.g && b.y < b.r) { b.y = b.r; b.vy = 1050; s.ev.push({ k: 'pantul', w: b.o }); }
      const o = s.p[1 - b.o], mo = MOVE[o.st];
      if (!b.big && mo && mo.tepis && o.t >= mo.s - 3 && o.t < mo.s + mo.a && Math.abs(o.x - b.x) < b.r + 7000) { b.dead = 1; s.ev.push({ k: 'tabrak', w: 1 - b.o, x: b.x, y: b.y }); continue; }
      if (open(o) && Math.abs(o.x - b.x) < b.r + 2200 && b.y + b.r > o.y && b.y - b.r < o.y + tall(o)) {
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
    constructor(level) { this.skill = [.3, .62, .92][level]; this.gap = [26, 13, 5][level]; this.q = []; }
    next(s, i) {
      if (this.q.length) { const h = this.q[0]; if (--h[1] <= 0) this.q.shift(); return h[0]; }
      if (s.phase !== 'tarung') return 0;
      const p = s.p[i], o = s.p[1 - i], d = Math.abs(o.x - p.x), r = Math.random(), k = this.skill;
      const to = o.x > p.x ? KANAN : KIRI, away = to ^ 3, tap = (b, wait = this.gap) => this.q.push([b, 3], [0, 1 + Math.floor(Math.random() * wait)]);
      const shot = s.shots.find(b => b.o !== i && (p.x - b.x) * b.vx > 0 && Math.abs(p.x - b.x) < 13000);
      if (MOVE[p.st] && p.y === 0) { // meneruskan rangkaian
        const next = ['T', 'K', 'B'].filter(b => MV[p.ch][p.seq + b]);
        if (p.hit && next.length && r < k * (p.hit === 1 ? .4 : .12)) tap(BTN[next[Math.floor(Math.random() * next.length)]], 2);
        return MOVE[p.st].kb && r < .3 ? away : 0;
      }
      if (p.st === 'kuda') { const can = ['T', 'K', 'B'].filter(b => MV[p.ch]['s' + b] && MV[p.ch]['s' + b].x + 600 > d); if (can.length && r < k * .3) tap(BTN[can[Math.floor(Math.random() * can.length)]], 2); return can.length ? 0 : to; }
      if (!['diam', 'jalan', 'jongkok', 'lompat', 'lari'].includes(p.st)) return 0;
      const go = (dir, b, n = 3) => this.q.push([dir, 1], [dir | b, n], [0, 1 + Math.floor(Math.random() * this.gap)]);
      const DIR = { f: to, b: away, d: JONGKOK }, long = Object.keys(MV[p.ch]).filter(q => /^[fbd].$/.test(q) && MV[p.ch][q].x > 12000 && MV[p.ch][q].x > d - 800);
      const spin = o.st === 'melayang' && !o.gs && o.combo > 1 && Object.keys(MV[p.ch]).find(q => /^[fbd].$/.test(q) && MV[p.ch][q].gasing);
      if (spin && p.y === 0 && o.vy > -300 && r < k * .5) { go(DIR[spin[0]], BTN[spin[1]]); return 0; }
      if (o.st === 'melayang' && p.y === 0) { if (d < 9000 && o.y < 9500 && r < k) tap(TINJU, 1); return d > 6500 ? to : 0; }
      if (p.st === 'lompat') { if (d < 9500 && p.vy < 200 && r < k) tap(TENDANG, 3); return 0; }
      if (o.st === 'pecah' && d < 9500) { tap(TENDANG, 2); return 0; }
      if (shot && r < k) { if (!shot.big && shot.y - shot.r > 7000 && Math.random() < .4) this.q.push([JONGKOK, 14]); else if (Math.random() < .35 && !shot.big) this.q.push([LOMPAT | to, 3]); else this.q.push([0, 12]); return 0; }
      if ((MOVE[o.st] || o.st === 'jurus') && d < 12000 && r < k) { const m = MOVE[o.st]; this.q.push([m && m.h !== 1 && Math.random() < k * .6 ? JONGKOK : 0, 9]); return 0; }
      if (d > 8500 && long.length && r < .1 * k) { const q = long[Math.floor(Math.random() * long.length)]; go(DIR[q[0]], BTN[q[1]]); return 0; }
      if (d > 12000 && MV[p.ch].fK.isi && r < .16 * k) { go(to, TENDANG, 12 + Math.floor(Math.random() * 26)); return 0; }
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
  root.JAGOAN = { KIRI, KANAN, LOMPAT, TINJU, TENDANG, JURUS, JONGKOK, BANTING, MV, HALF, COST, LEN, WINS, CH, MOVE, newMatch, clone, step, winner, guarding, Bot };
})(globalThis);
