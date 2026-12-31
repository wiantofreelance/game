/* Pose Bu Yayuk, Pak Ded, Mas Kribo, Mbak Jamu, Mang Bakso, Engkong Silat, Salam Binjai, dan Acek Kue Gunting. Ditulis singkat supaya mudah diubah:
   a tangan depan, b tangan belakang, c kaki depan, d kaki belakang (x,y), p tinggi pinggul, l condong, r berputar, u terangkat, x pinggul maju, w bahu memutar, n kepala,
   s sudut benda di tangan depan, v sudut benda di tangan belakang, e tambahan (rambut maju, sinar senter, botol, peluit), S kain ditarik ke x,y dengan lengkungan.
   Bagian yang tidak ditulis mengikuti sikap DASAR. Tiap gerakan: ancang-ancang | (antara) | kena | (lanjutan). @ mengatur waktunya. */
(function (root) {
  'use strict';
  const { P, k, ANIM, GAYA, jalur, LIMB, KEYS, mix, smooth } = root.GERAK, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max;
  const DASAR = { 1: 'a24,92 b12,88 c13,0 d-13,0 p49 l.02', 2: 'a25,64 b6,64 c16,0 d-16,0 p49 l-.1 s.6 v-.5', 3: 'a24,74 b-8,76 c16,0 d-17,0 p47 l-.05', 5: 'a26,86 b-14,66 c12,0 d-15,0 p48 l.03', 6: 'a30,72 b18,84 c22,0 d-23,0 p45 l.06 s.9 v0', 7: 'a28,50 b-15,60 c11,0 d-14,0 p44 l.34 n-.3 s-1.3', 8: 'a27,86 b15,82 c17,0 d-17,0 p46 l.1', 9: 'a28,84 b8,72 c15,0 d-17,0 p47 l.06 s.5 v.3' };
  const NAME = { p: 'hip', l: 'lean', r: 'rot', u: 'up', x: 'hx', w: 'tw', n: 'hd', s: 'al', v: 'a2', e: 'ex' }, HAND = { a: 'hf', b: 'hb', c: 'ff', d: 'fb' };
  function pos(ch, text) {
    const q = P([24, 84], [14, 78], [15, 0], [-15, 0]);
    for (const [, key, x, y, z] of (DASAR[ch] + ' ' + text).matchAll(/([a-zS])(-?[\d.]+)(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?/g)) {
      if (HAND[key]) q[HAND[key]] = [+x, +y]; else if (key === 'S') Object.assign(q, { h: 1, g: 1, tx: +x, ty: +y, b: +z || 0, l: Math.max(60, Math.min(100, Math.hypot(+x, +y - 80) * .7)), w: ch === 6 ? 6 : ch === 9 ? 10 : 9 }); else q[NAME[key]] = +x;
    }
    return q;
  }
  const at = { 2: [.45, 1], 3: [.38, .74, 1], 4: [.35, .7, 1, 1.6] };
  function moves(ch, list) {
    const rest = pos(ch, '');
    for (const id in list) {
      const parts = list[id].split('|'), K = parts.map((t, i) => { const m = t.match(/@([\d.]+)/); return { u: m ? +m[1] : at[parts.length][i], ...pos(ch, t.replace(/@[\d.]+/, '')) }; }), h = K[K.length - 1];
      if (h.u === 1) { const f = { ...h, u: 1.65, lean: h.lean * 1.1, hx: h.hx + 2, hip: h.hip - 1 }; for (const n of LIMB) f[n] = [h[n][0] + (h[n][0] > 45 ? 3 : 0), h[n][1]]; K.push(f); }
      const l = K[K.length - 1], back = { u: 2.4 }; for (const n of LIMB) back[n] = [mix(l[n][0], rest[n][0], .62), mix(l[n][1], rest[n][1], .62)]; for (const n of KEYS) back[n] = mix(l[n], rest[n], .62); if (l.h > .5) { back.h = .7; back.g = .3; } if (l.u < 2.4) K.push(back);
      ANIM[ch + id] = K;
    }
  }
  // Bu Yayuk: badan tegak, lutut tinggi, tangan lurus seperti instruktur senam.
  moves(1, {
    T: 'a4,100 b18,92 w-.5|a66,104 b-6,84 c22,0 l.16 w.7 x5', TT: 'a30,96 b-10,96 w.5|a-6,92 b68,94 c24,0 d-18,4 l.24 w-.9 x7', TTT: 'a-8,110 b10,90 p46|a60,82 b-24,104 c28,0 p44 l.3 w1 x9',
    TTTT: 'a-10,124 b-20,120 l-.2 p52|a66,96 b62,112 c34,0 d-24,0 l.34 p43 x12', TTK: 'a26,110 b-20,110 c6,30 p52|a30,124 b-34,118 c56,62 p56 l-.16 d-8,0', TTKK: 'c20,60 p54|a10,122 b-26,122 c30,150 p59 l-.3 u4|a34,70 b-10,96 c74,38 p46 l.14 x7',
    TK: 'c4,20 p40 a18,80|a34,96 b-30,100 c74,8 p38 l-.24', TKK: 'a-20,100 b24,98 w-1 p46|a-36,108 b30,110 d6,0 c78,96 p58 l-.5 w.7 u3', TKT: 'a20,40 b10,50 p30 l.35|a30,152 b16,148 p60 l-.08 u9 c16,8 d-10,12',
    K: 'a26,104 b-16,104 c12,42 p52|a18,112 b-34,106 c76,66 d-7,0 p56 l-.26', KK: 'c14,20 a30,100 p50|a40,72 b36,66 c44,74 d-8,0 p58 l.06 x10', KKT: 'a-34,92 b-26,70 w-1 l.1 p44|a64,88 b30,100 w1 c26,0 d-22,8 l.12 x10', KKK: 'a-20,112 b20,112 c-16,30 l.3|a-34,120 b-40,84 c70,120 p60 l-.62 w.6 u2',
    fT: 'a-4,92 p46 x-4|a72,112 b-20,80 c36,0 l.26 w1 x12', fTT: 'a14,142 b-20,90 p52 l-.1|a62,62 b-22,102 c40,0 p40 l.5 x14', fTK: 'a30,70 b-10,60 p32 c0,4|a34,58 b-32,52 c84,8 p28 l-.3 w.6',
    bT: 'a26,50 b-24,50 c6,0 d-6,0 p34|a46,138 b-44,138 c34,14 d-34,14 p56 u12', bB: 'a16,104 e1 p50 l-.2|a19,108 b-26,64 e1 c22,0 p47 l.32 x4|@1.7 a19,109 b-28,64 e1 c22,0 p47 l.36 x5',
    fK: 'a40,60 b-26,60 c-10,6 p34 l.3|a24,130 b-34,120 c60,116 d-6,0 p60 l-.44 u5', fKT: 'a-14,60 b-20,70 p42|a40,146 b-24,96 c22,0 d-18,8 p57 l-.14 w1 u4', bK: 'a28,98 b-20,98 c-8,34 l.2 p52|a-20,86 b-38,102 c86,46 p52 l-.6 x4',
    dT: 'a8,58 b10,64 p28 l.24|a58,30 b-22,72 p26 l.5 c26,0 d-22,0', dTK: 'a18,70 c10,54 p42 l-.1|a-14,84 b-40,76 c88,72 p50 l-.74 x8', dK: 'a22,110 b-22,110 p36|a40,80 b-40,80 c80,3 d-64,3 p13 l.05',
    sT: 'a-6,96 c4,30 p50 w-.8|a42,92 b-26,96 c32,0 p46 l.3 w1 x18', sK: 'c-8,0 d18,40 p52|a34,64 b30,58 c50,56 d-10,4 p62 u8 l.1 x12|@1.5 a30,64 b26,58 c54,62 d-10,6 p62 u10 l.04 x14', sB: 'a48,86 b44,76 p46 l.24|a20,132 b10,128 p54 l-.22 c18,0 x2'
  });
  // Pak Ded: gerak pendek dan kaku, pentungan yang bekerja.
  moves(2, {
    T: 'a-4,86 s2.2 w-.5|a50,92 b2,70 s.1 c22,0 l.08 w.7 x4', TT: 'a-6,130 s2.4 p51 l-.2|a50,66 s-.35 b-10,72 c30,0 p42 l.34 x10', K: 'a22,84 c14,40 p52 l-.16|a4,88 b-14,72 s1.7 c74,52 p53 l-.34 d-8,0', TK: 'c10,24 p47 s1.5|a26,92 b14,80 s1.4 c52,46 p52 l.02 x9',
    TKT: 'a-18,74 b-20,70 l-.4 s2.3 x-6|a-20,66 b-26,62 s2.6 c36,0 p43 l.92 x12', TKK: 'c34,96 p55 l-.3|a20,84 b-10,76 c40,128 p58 l-.36 s1.8|a34,72 b4,70 c66,30 p46 l.2 s.7', KK: 'c4,10 p50|a34,70 b22,66 s2 c36,58 p55 l.12 x8',
    KKT: 'a8,82 b0,74 s1.57 p44 x-6|a52,90 b46,64 s1.57 c34,0 d-26,0 p42 l.22 x14', KKK: 'p30 a20,60 s1.2 c2,4|a10,62 b-26,34 s1.7 c80,6 p28 l-.36', KT: 'a-20,70 s2.8 w-.8|a42,80 s.75 b-8,72 c30,0 p44 l.24 w.9 x9',
    KTT: 'a4,146 b-6,140 s2.2 l-.2 p52|a48,50 b40,54 s-.6 c34,0 p34 l.56 x12', KTK: 'c8,50 p48 l-.2|a-10,74 b-30,82 s2.2 c86,62 p50 l-.66 x6',
    fT: 'a-18,80 b-20,74 s2.6 l-.4 x-8|a-24,84 b-30,78 s2.7 c36,0 d-24,6 p47 l-.46 x34', bT: 'a10,88 s1.2|a38,92 b30,72 s1.57 v.4 p44 l-.04 c22,0 d-20,0', bB: 'b2,70 v-.9 a8,80 s2.3|a-14,72 s2.5 b56,96 v0 e1 l.12 w-.8 c24,0|@1.7 a-14,72 s2.5 b57,96 v.05 e1 l.12 w-.8 c24,0',
    fK: 'c22,60 p52 l-.3 a14,92|a-6,82 b-24,86 s2.1 c82,84 p51 l-.5 x9', bK: 'c30,60 p54 l-.14 s1.6|a24,86 b-16,80 s1.3 c60,2 p43 l.24',
    dT: 'a16,24 b8,30 s-.6 p26 l.5|a36,128 b22,118 s1.2 c20,0 p55 l-.14 u3', dTT: 'a4,152 b-10,148 s1.8 p53 l-.26|a44,34 b36,30 s-.9 c30,0 p30 l.7 x9', dTK: 'c2,10 p38 l.2|a-10,80 b-30,76 s2.4 c46,128 p60 l-.7 u6', dK: 'a-26,46 s2.7 p28 w-.9 l.1|a54,24 b-10,50 s-.25 c42,0 d-30,0 p23 l.5 x5 w.8',
    sT: 'a30,104 b26,88 s2 p46|a58,82 b-12,64 s.3 c40,0 p42 l.38 w1 x15', sK: 'a-20,40 s3 p26 w-1|a50,16 b-20,56 s.1 c60,3 d-30,0 p21 l.34 x7 w1', sB: 'a-14,138 b-22,132 s2.6 p53 l-.36 x-6|a56,52 b46,50 s-.5 c40,0 p37 l.64 x17'
  });
  // Mas Kribo: badan meliuk dan rambut yang memantul.
  moves(3, {
    T: 'a-10,70 w-.7 l-.14|a62,88 b-26,60 c22,0 l.1 w.8 x7 e.2', TT: 'a50,104 b-18,62 w.6|a-18,60 b62,108 c26,0 l.06 w-1 x9 e-.2', TTT: 'a-14,60 b-26,60 l-.5 n-.4 e-.5|a-28,72 b-36,64 c32,0 p43 l.85 x9 e1', TTK: 'a10,50 b-30,8 p26 c10,20|a14,70 b-34,3 c82,14 d-4,0 p22 l-.7 w.6',
    TK: 'l-.2 c20,24 a-10,90|a-20,98 b-30,60 c70,68 p50 l-.44 x4', TKT: 'l-.6 a20,54 b-30,54 n-.5 e-.8 x-6|a30,48 b-40,90 c30,0 d-28,14 l1.06 x15 e.8', TKK: 'w-1 a-20,90 b20,70 c-20,10|a-40,70 b30,96 c74,110 p56 l-.8 w1',
    K: 'a40,88 b-24,64 c0,34 l.12|a-20,64 b-34,96 c74,74 p52 l-.36 x4', KK: 'a26,60 b-22,40 p32 c4,10|a30,76 b-34,22 c70,10 p32 l-.36', KKK: 'a30,50 b-28,14 p26 w-1|a40,52 b-30,3 c78,84 p32 l-1 w1', KKT: 'a30,112 b-10,116 l.36 x-8|a-8,122 b-36,96 c36,0 d-6,0 p46 l-.66 x20', KT: 'a-14,112 l-.16 w-.6|a46,66 b-28,110 c28,0 p44 l.34 w1 x9',
    KTT: 'a-6,56 b-20,60 p40|a62,122 b-34,38 c32,0 d-24,0 p43 l.1 w.8 x8', fT: 'l-.46 n-.5 e-1 a10,66 b-26,62 x-6|a-12,84 b-32,88 c30,0 d-22,8 l.66 n.3 x11 e1.4', bT: 'a-34,80 w-1 l-.2|a58,112 b-30,72 c18,0 l-.16 w1 x3',
    fK: '@.3 c-10,12 d8,0 x-14 l.26 a34,90|@.65 c4,14 d-26,0 x-18 l.3 a30,84|@1 a-14,92 b-36,72 c90,56 p47 l-.7 x8', bK: 'a30,60 b20,50 p32 l.4|a-10,14 b-30,10 c52,124 d10,84 p50 l-1.1 u16', bKT: 'a-20,40 b-20,60 p36 l.3|a34,150 b-34,56 c24,0 d-20,4 p54 l-.2 u4 w1',
    dT: 'a0,46 b-22,40 p27|a56,22 b-28,50 p24 l.44 c24,0 d-24,0', dTK: 'c20,70 p52 l-.2|a-26,96 b-34,60 c26,140 p57 l-.5|a26,60 b-34,82 c76,34 p43 l.02 x7', dK: 'a14,40 b-26,20 p24 c4,8|a40,60 b-34,3 c76,16 d20,8 p20 l-.7',
    sT: 'a10,6 b-16,4 p34 l1.4 c-10,40|a16,3 b-14,3 c60,86 d-40,90 p58 l2.6 e.4', sK: 'b-28,3 p20 c10,30 d-20,10|a30,40 b-30,3 c86,30 d-20,46 p24 l-.9 w.6', sKK: 'b10,3 a-20,20 p22 c-30,30 d30,10|a44,30 b-26,3 c80,4 d-46,40 p22 l-1.1 w-.6', sB: 'a24,8 b-20,4 p18 l.7|a6,132 b-30,120 c44,66 d6,20 p58 l-.6 u16'
  });
  // Mbak Jamu: luwes, selendang jadi senjata jarak jauh.
  moves(5, {
    T: 'a4,92 w-.6|a64,104 b-26,72 c26,0 d-20,0 l.14 w.8 x7', TT: 'a34,100 b-24,72 w.6|a10,70 b58,84 c26,0 l.24 w-.8 x8', TTT: 'a-32,116 l-.2 w-1|a54,126 b-24,60 c30,0 d-20,8 l.24 w1 x11', TTK: 'a26,72 b-20,64 p32 c2,3|a36,78 b-34,70 c78,4 p30 l-.44',
    TK: 'a30,90 c-4,6 p42|a34,104 b-18,64 c62,6 p40 l-.12 d-14,0', TKT: 'a8,50 p34 l.3 e1 s1.4|a24,148 b-18,66 p56 u5 l-.16 e1 s1', TKK: 'a-24,84 w-1 l.16|a-28,96 b-34,64 c66,108 p57 l-.62 w.8', K: 'c14,46 a24,104 p51|a22,114 b-18,66 c74,60 p54 l-.3',
    KK: 'a34,96 c8,28|a40,84 b-18,66 c44,54 p55 l-.06 x10', KKT: 'x-12 l.24 a30,104 b10,104|a14,128 b-18,122 c26,0 d-8,0 p46 l-.36 x26', KT: 'a30,96 b-26,86 w.8|a0,82 b48,66 c30,0 p43 l.34 w-1 x11', KTT: 'a14,36 b8,44 p32 l.4|a40,136 b32,142 p57 l-.14 u4 c20,0', KTK: 'c20,70 p54|a24,120 b-18,66 c26,146 p59 l-.32 u3|a30,88 b-18,66 c70,40 p46 l0 x5',
    fT: 'a-22,104 w-1 l-.2 S-60,96,-14|a10,130 w0 S20,170,22|a58,108 b-22,66 c34,0 d-22,0 l.24 w1 x9 S146,104,14', fTT: 'a-4,144 l-.26 S-40,150,14|a48,60 b-24,78 c38,0 p39 l.48 x11 S142,14,24', bT: 'a10,54 p38 l.3 e1 s.9|a34,140 b-20,66 p56 l-.12 e1 s-.6 c22,0 u2', bTT: 'a-10,150 l-.3 e1 s1.8 p53|a50,54 b-24,80 c34,0 p36 l.56 e1 s-1.2 x10',
    bTK: 'w-1 a-30,96 l.2 S-70,80,-16|a20,136 b-30,70 c72,84 p56 l-.56 w1 S70,150,-20', fK: 'c18,56 a30,96 p50|a-10,96 b-32,66 c82,70 p50 l-.56 x7', bK: 'c0,20 l.2 a16,98 b-6,96|a6,102 b-20,92 c62,34 p50 l.18 x8',
    bB: 'a20,92 e1 s1.2|a12,116 e1 s2.8 b-18,66 l-.3 n-.4 p50|@1.7 a11,117 e1 s3 b-18,66 l-.36 n-.5 p50', dB: 'a20,82 e1 s1 p34|a48,38 b-20,60 e1 s-1.4 p28 l.44 c24,0|@1.7 a50,36 b-20,60 e1 s-1.9 p27 l.46 c24,0', dT: 'a14,60 p30 l.2|a54,20 b-18,56 p27 l.52 c20,0 d-22,0', dTK: 'c-6,8 p38 l.24 a26,70|a20,116 b-26,70 c48,122 p60 l-.56 u6', dK: 'a30,58 p26 c-6,4 w-.7|a16,58 b-36,36 c84,3 p23 l-.5 w.6',
    sT: 'a10,58 b-10,54 p36 l.44 e1 s.6|a42,122 b-6,100 p54 l-.04 e1 s1.5 x8 c26,0', sK: 'w-1 a-26,70 l.3 S-60,50,-16|a-10,120 b-34,96 c80,96 p55 l-.66 w1 S-60,140,24', sB: 'a-16,110 w-1 S-70,120,16|a56,92 b-20,66 c30,0 l.24 x7 S140,82,12|@1.6 a50,88 b36,80 c30,0 l.1 S136,80,0|@2 a-6,74 b-16,66 c28,0 d-30,0 p38 l-.36 x-10 S70,70,0'
  });
  // Mang Bakso: lambat, berat, seluruh badan ikut maju.
  moves(6, {
    T: 'a4,86 s1.9 w-.5|a46,88 b10,76 s.15 c30,0 l.16 w.6 x7', K: 'c24,44 p48 l-.12|a18,84 b8,96 s1.6 c74,44 p50 l-.3 x6 d-12,0', TT: 'b-10,90 w.6 l-.08|a8,66 b58,92 v.2 c34,0 l.28 w-.9 x12 s1.4', TTT: 'a-8,142 b-14,116 s2.2 p50 l-.24|a50,64 b16,72 s-.7 c40,0 d-26,0 p35 l.56 x15', TTK: 'c12,56 p46 l-.24|a6,72 b-22,92 s1.8 c86,54 p46 l-.7 x10',
    TK: 'c14,20 p46|a44,78 b40,70 s1.9 c44,42 p51 l.16 x12', TKT: 'a-8,64 b-14,68 l-.36 x-8|a-14,54 b-20,60 s2.6 c44,0 d-28,0 p39 l.96 x18', TKK: 'p30 c6,6 a20,56|a40,64 b-22,24 s1.1 c82,5 p25 l-.3', KK: 'c4,14 p44 l.16|a30,88 b26,94 s2 c52,50 p52 l-.14 x14',
    KKT: 'a26,20 b14,24 p25 l.56 s.2|a34,132 b26,126 s.9 c26,0 p52 l-.2 x8', KKK: 'c34,96 p54 l-.36|a14,86 b-10,96 s1.8 c44,126 p56 l-.46|a36,62 b12,70 s.4 c74,26 p42 l.22 x10', fT: 'l-.24 x-10 a10,78 b14,80 p42|a14,72 b40,80 v0 s2.2 c46,0 d-32,0 p38 l.68 x26', bT: 'a14,110 b0,112 s1.7 p52 l-.2|a50,48 b44,42 s-.2 c42,0 d-28,0 p30 l.64 x14',
    bB: 'a-12,104 s2.3 w-1 S-50,90,-12|a10,130 S20,160,18|a56,86 b14,78 s.2 c36,0 l.26 x9 S146,80,12|@2 a4,74 b-4,66 s1.2 c26,0 d-36,0 p35 l-.4 x-14 S66,66,0', fK: 'b30,40 c16,40 p48 v0|a-8,78 b-30,102 s2.3 c76,78 p52 l-.46 w.7 x7', bK: 'c-14,10 p38 l.3 a20,40 s-.3|a12,126 b-20,100 s1.6 c52,104 p56 l-.5', bKT: 'a10,148 b-20,110 s1.9 l-.2 p52|a40,36 b-8,74 s-1.1 c38,0 p31 l.66 x11', bKK: 'c-8,16 p38 l.2|a-18,76 b-40,90 s2.2 c40,138 p60 l-.76 u7',
    dT: 'a10,40 s.6 p27 l.24|a46,22 b10,60 s-.3 c30,0 d-26,0 p24 l.46', dTT: 'a6,60 b4,54 s1.5 p34 x-6|a50,82 b58,70 v0 s1.6 c44,0 d-30,0 p38 l.42 x18', dTK: 'c22,60 p46 l-.14|a24,60 b-26,80 s1.1 c90,78 p48 l-.84 x9', dK: 'p26 l.14 a24,62|a26,54 b-30,20 s1.4 c86,4 d-18,0 p20 l-.54'
  });
  // Engkong Silat: bungkuk dan lambat sampai tiba-tiba tidak.
  moves(7, {
    T: 'a8,64 s.4 l.2|a44,86 b-16,62 s0 l.26 c20,0 x6 w.7', K: 'c10,40 l.1 p46|a24,54 b-20,70 s-1.2 c70,58 p49 l-.24', TT: 'b-16,74 w.6|a18,56 s-1.4 b60,90 c22,0 l.36 w-.9 x6', TTT: 'a-16,80 s2.6 w-.8|a44,74 b-20,66 s.7 c28,0 l.36 w1 x10', TTTT: 'a6,72 b0,66 s1.5 p40 l.1 x-6|a54,96 b58,84 s1.5 c32,0 d-26,0 p38 l.26 x12',
    TTTK: 'w-1 l.5 a-10,60 c-10,20|a20,48 b-34,96 s-1.2 c64,118 p54 l-.86 w1', TTK: 'c4,22 l.3|a30,60 b-10,84 s-1.2 c46,60 p52 l-.02 x7', TTKT: 'l-.1 a10,66 b-20,70 x-6|a-18,48 b-26,56 s-2 c32,0 p40 l1.14 x9', TTKK: 'a30,44 p26 c0,4|a34,40 b-32,40 s-1.1 c80,4 p25 l-.28 w.6', TK: 'c6,12 p40|a36,46 b-20,64 s-1.2 c62,14 p42 l-.08',
    TKK: 'c26,80 p53 l-.2|a20,60 b-24,90 s-1.2 c20,140 p57 l-.4|a34,60 b-10,70 c70,44 s-.9 p47 l.08 x5', TKT: 'a-8,136 s2.2 p50 l-.16|a46,56 b-14,72 s-.5 c28,0 p38 l.62 x9', KK: 'a30,56 c0,6 p36 l.2|a26,56 b-26,76 s-1.3 c74,4 p36 l-.3', KKT: 'a14,30 s-.4 p30 l.6|a26,138 b-16,70 s1.4 p55 l-.12 u4 c16,0', KKK: 'c12,56 l-.1 p46|a-10,60 b-30,80 s-2 c86,66 p47 l-.78 x5',
    fT: 'a-8,70 s.1 w-.8 x-6|a66,80 b-22,72 s0 c42,0 d-26,0 p38 l.44 w1 x13', fTT: 'a10,96 s.6 w-.6|a62,104 b-18,58 s.2 c34,0 d-22,4 p45 l.2 w1 x10', fTTK: 'a26,40 p26 c0,3|a14,42 b-24,18 s-1 c92,4 p18 l-.6 x6', bT: 'l.6 a20,42 b-14,58|a50,116 b-18,56 s.9 c18,0 p47 l-.2 n.2',
    fK: '@.4 a42,54 s-1.4 c-6,10 l.5 p44|@.75 a40,72 s-1.5 c30,60 d-20,40 p56 u16 l0|@1 a24,72 b-30,80 s-1.7 c94,70 d44,60 p54 u18 l-.7 x6', bK: 'p34 a34,60 b-24,60 l.3 s.3|a38,126 b-46,122 s.3 c54,104 d-2,0 p60 l-.24 u6', bKT: 'a10,60 s.8 p40 b-30,96|a48,132 b-40,110 s1.2 c20,0 p56 l-.02 u2',
    dT: 'a20,30 s-.4 p26 l.6|a42,12 b-14,50 s0 c20,0 p24 l.7', dTK: 'c-8,10 p36 l.4|a20,54 b-34,84 s-1.2 c42,128 p60 l-.7 u7', dK: 'a10,40 s.3 p32 l.4|a56,16 b-18,56 s-.1 c40,24 p26 l.54',
    sT: 'l.9 a22,40 b-16,56 p38|a30,146 b-16,66 s1.5 p58 l-.2 u4 x6', sK: '@.4 a24,24 b10,20 p22 l1.1 c10,6|@.8 a20,10 b14,14 r1.2 p26 l1.2 c26,30|@1 a10,40 b-30,20 s-1.7 r.2 c84,18 d50,34 p22 l-.6 x10', sB: 'l.6 c6,20 p46|a40,90 b-38,104 s.3 c44,44 d-2,0 p54 l.02',
    uT: 'a24,132 b-40,118 c16,46 d-2,0 p54 s1|a68,112 b-42,122 c20,50 d-2,0 p54 l.26 s.1 x7', uTT: 'a20,120 b-20,130 c18,46 d-2,0 p54 s1|a60,84 b-46,106 c22,44 d-2,0 p52 l.4 s-.2 x9', uTTT: 'a10,80 b-6,78 c10,40 d-2,0 p46 s1|a64,132 b-50,132 c38,0 d-24,0 p47 l.1 s.4 x9', uK: 'a40,116 b-40,116 c14,56 d-2,0 p55 s.3|a28,132 b-48,100 c80,104 d-4,0 p58 l-.34 s.5 x5', uB: 'a36,100 b-34,90 c20,30 p42 s0|a50,26 b-32,70 c40,0 d-34,0 p23 l.6 s-.1',
    vT: 'a16,60 b-30,60 p24 c36,0 d-32,0 s0|a68,40 b-34,66 p22 l.7 c42,0 d-36,0 s0 x7', vK: 'a30,30 b-20,20 p22 w-1 c6,4 s-.2|a10,24 b-36,10 p17 l-.62 c92,8 d-14,0 s-.6 w1', vB: 'a30,30 p24 c30,0 l.8 s-1|a48,68 b-16,56 p38 l.62 c22,0 s-.6 x5'
  });
  // Salam Binjai: tinju saja, kaki lincah, tendang diganti mengelak.
  moves(8, {
    T: 'a14,97 w-.3|a70,102 b12,94 c24,0 l.18 w.9 x7', TT: 'b4,92 w.4|a16,97 b72,97 c24,0 d-20,5 l.28 w-1 x9', TTT: 'a-8,76 p42 w-.7|a48,78 b14,96 c28,0 d-18,6 p42 l.32 w1 x12', TTTT: 'a4,92 b-4,88 p42 w-.4|a64,98 b30,86 c30,0 d-22,0 p42 l.24 x10',
    fT: 'a-16,92 w-1 l-.06|a56,110 b8,94 c30,0 d-14,8 l.12 w1.3 x12 p47', fTT: 'b-22,82 w1 l-.12 x-4|a10,84 b80,94 c38,0 d-30,6 p42 l.4 w-1.2 x16', bT: 'a14,40 p30 l.36 b14,82|a32,148 b10,88 c20,0 d-12,10 p57 l-.14 u4 x6 w.6', bTT: 'b-6,142 a18,90 p52 l-.16|a10,70 b52,58 c32,0 d-22,4 p38 l.54 w-1 x12',
    dT: 'a8,54 p30 l.24|a56,48 b12,72 p30 l.44 c26,0 w.8 x6', dTT: 'b0,50 p31 l.3|a14,72 b60,56 p30 l.46 c28,0 w-.9 x9', dTTT: 'a10,24 b14,26 p20 l.5|a34,152 b28,140 p58 u16 c10,8 d-6,14 l-.1',
    K: 'a20,94 b12,92 p42|a18,84 b8,82 p38 l-.4 x-12 c22,0 d-22,0|@1.7 a18,84 b10,82 p36 l.2 x-2 c22,0 d-22,0', KT: 'b-10,70 p34 l.3 w.9|a18,92 b64,110 c30,0 d-20,8 p46 l.2 w-1.1 x13', KTT: 'a0,80 b-6,76 p38 x-6|a64,90 b62,78 c38,0 d-26,0 p40 l.34 x17',
    fK: 'p34 l.4 a18,70 b10,68|a16,60 b8,58 p28 l.62 x8 c24,0 d-24,0|@1.7 a18,74 b10,70 p32 l.46 x10 c24,0 d-20,0', fKT: 'a-10,60 p32 l.3 w-1|a50,72 b10,90 c34,0 p38 l.14 w1.3 x18', bK: 'l-.2 x-6|a24,90 b16,86 c26,6 d-24,0 p45 l-.44 x-16|@1.7 a26,92 b18,88 c20,0 d-24,0 p46 l-.3 x-8', bKT: 'a-6,90 w-.8 x-8 l-.2|a84,96 b-8,88 c50,0 d-36,4 p38 l.44 w1.2 x20',
    dK: 'p30 a22,72 b14,70 l.3|a26,58 b18,58 p18 l.34 c24,0 d-24,0|@1.7 a26,60 b18,58 p20 l.5 c24,0 d-24,0', dKT: 'b6,28 p20 l.5 w.6|a16,84 b30,144 c22,0 d-14,12 p57 l-.2 w-.8 u8'
  });

  // Acek Kue Gunting: s arah gunting, v bukaan gunting, e gerobak motornya muncul.
  moves(9, {
    T: 'a6,92 w-.5 s.3 v.7|a64,88 b-14,80 c28,0 d-22,0 l.24 w.8 x8 s.3 v0', K: 'c20,40 a20,80 p50|a10,94 b-22,82 c74,64 d-8,0 p52 l-.32 s1.2', TT: 'b-6,90 w.6 a34,92 v.6|a12,78 b62,88 c26,0 d-22,0 l.3 w-1 x9 s.9 v.1', TTT: 'a0,66 p42 v.8 w-.7 s-.2|a52,74 b-10,80 c30,0 d-24,0 p42 l.36 w1 x11 s-.1 v0',
    TTTT: 'a4,140 b-8,128 s1.9 v.8 p52 l-.22|a52,56 b16,64 s-.6 v0 c36,0 d-26,0 p37 l.52 x13', TTK: 'p34 c6,6 a26,66|a30,72 b-30,48 c70,6 d-14,0 p31 l-.3 s.9', TTKT: 'p30 a16,30 b10,34 s0 l.42|a28,142 b34,128 s1.4 v.7 c18,0 d-14,6 p57 l-.1 u5', TTKK: 'w-1 a-16,84 b24,90 c-12,16|a-30,76 b22,108 s2.4 c78,104 d0,0 p56 l-.66 w1',
    TK: 'c8,24 p46|a42,92 b34,84 s1 c50,58 d-14,0 p53 l-.02 x11', TKT: 'a10,64 b6,60 p38 x-6 v.7|a56,72 b54,84 s.3 v0 c36,0 d-30,0 p39 l.3 x16', TKK: 'c10,56 p49 l-.24 w-.7|a-2,78 b-38,90 s2 c92,66 d-12,0 p48 l-.72 x9', KK: 'c2,16 p47 l.14|a22,100 b-4,88 s1.3 c60,34 d-10,0 p50 l-.12 x9', KKT: 'a-26,96 w-1 l-.18 s2.4 v.6|a60,118 b-28,68 s.7 v.1 c28,0 d-24,0 p46 l.2 w1.1 x10', KKK: 'c38,110 p57 l-.42 a-6,90|a36,76 b-8,82 s.6 c72,34 d-16,0 p44 l.18 x9|@1.7 a36,70 b-8,80 s.4 c66,2 d-18,0 p41 l.32 x10',
    KT: 'a-2,84 b-10,76 w-.9|a38,70 b-20,88 s.9 v.4 c32,0 d-26,0 p41 l.44 w.9 x13', KTT: 'a10,34 s1 p31 l.44|a40,144 b-10,82 s1.5 v0 c20,0 d-16,8 p58 l.02 u6', KTK: 'p27 w-.9 c-4,8 a24,56|a4,54 b-38,20 s1.6 c86,5 d-10,0 p24 l-.5 w.8',
    fT: 'a-20,86 w-1 l-.12 s2.6 v.8|a66,88 b-18,96 s.15 v0 c36,0 d-24,6 p43 l.26 w1.2 x13', fTT: 'a24,96 v.9 s.4 w-.6|a70,74 b24,60 s-.15 v0 c42,0 d-30,0 p38 l.42 w1 x16',
    bT: 'a30,66 b26,62 e.2 x-8 p44|a34,64 b28,60 s.6 c16,16 d-2,14 p47 l.04 e1 r-.24 u8|@1.7 a34,64 b28,60 s.6 c16,16 d-2,14 p47 l.02 e1', bB: 'a-14,106 w-1 S-56,96,14|a10,128 S24,160,18|a58,92 b-8,74 c34,0 l.24 x9 S138,84,10|@2 a2,72 b-6,64 c26,0 d-34,0 p37 l-.38 x-12 S66,66,0',
    fK: 'a32,64 b28,60 s.6 c16,16 d-2,14 p46 l.14 e.8|a36,62 b30,58 s.6 c18,15 d0,14 p44 l.36 e1|a30,72 b26,68 s.6 c18,16 d0,14 p48 l-.02 e1 r-.3 u12 x4|@1.8 a34,64 b28,60 s.6 c16,16 d-2,14 p46 l.14 e1 x5', bK: 'p34 a34,56 b28,52 l.4 c-10,8|a16,112 b-24,96 s2 c50,118 d-6,2 p59 l-.42 u5', bKT: 'a2,148 b-14,136 s1.7 v.7 p53 l-.2|a58,46 b34,74 s-.9 v.7 c34,0 d-24,0 p35 l.58 x12',
    dT: 'a10,52 p29 l.24 v.8|a54,18 b0,58 s-.2 v0 c22,0 d-24,0 p25 l.48', dTT: 'a8,20 b4,40 s-.3 p24 l.5|a22,136 b-26,60 s1.9 c30,40 d-10,8 p59 l-.18 u9', dTK: 'c14,54 p46 l-.16 a30,72|a28,72 b-34,86 s.8 v.6 c88,82 d-12,0 p50 l-.68 x10', dK: 'p25 c10,4 a18,64|a8,66 b-26,24 s1.4 v.8 c84,16 d62,2 p17 l-.72 x-4',
    sT: 'a18,104 b28,60 s.9 v.8 c16,16 d-2,14 p47 e1|a64,92 b26,62 s-.1 v0 c18,16 d-2,14 p46 l.34 e1 w.8 x6', sK: 'a34,60 b28,56 s.6 c16,16 d-6,14 p44 l.4 e1 x-6|a40,54 b-30,116 s.6 c12,16 d-14,18 p48 l.62 e1 r.3 u16 x8|@1.8 a34,62 b28,58 s.6 c16,16 d-4,14 p45 l.3 e1 x8', sB: 'a32,66 b28,62 s.6 c16,16 d-2,14 p46 l-.1 e1|a34,60 b-22,104 s.6 v.9 c16,16 d-2,14 p46 l.24 e1 n.1'
  });

  // Sikap khas: berdiri, berjalan, kuda-kuda, membanting, dan menang.
  const walk = (ch, step, lift, up, swing) => p => { const q = pos(ch, ''), a = p.x / step * p.dir, s = sin(a), c = cos(a); q.ff = [2 + s * up, max(0, c) * lift]; q.fb = [-2 - s * up, max(0, -c) * lift]; q.hip += abs(c) * 2 - 1; q.hf = [q.hf[0] - s * swing, q.hf[1]]; q.hb = [q.hb[0] + s * swing, q.hb[1]]; q.tw = -s * swing / 18; return q; };
  const line = (ch, list) => list.map(([t, x]) => k(t, 0, 0, 0, 0, pos(ch, x)));
  const throwing = (ch, miss, hit) => { const M = line(ch, [[0, ''], [5, miss], [30, '']]), H = line(ch, hit.map((x, i) => [[0, 9, 18, 24, 40][i], x])); return p => jalur(p.hit ? H : M, p.t); };
  const idle = (ch, fn) => (p, t) => { const q = pos(ch, ''); fn(q, t, p); return q; };
  GAYA[1] = { diam: idle(1, (q, t) => { const b = abs(sin(t * 5.2)), s = sin(t * 5.2); q.hip = 47 + b * 3; q.hf = [24 + s * 4, 90 + b * 5]; q.hb = [12 - s * 4, 86 + b * 5]; q.ff = [13, max(0, s) * 5]; q.fb = [-13, max(0, -s) * 5]; q.hx = s * 2; }), jalan: walk(1, 700, 17, 19, 12),
    kuda: idle(1, (q, t) => { const s = sin(t * 10); q.ff = [12, max(0, s) * 30]; q.fb = [-8, max(0, -s) * 30]; q.hf = [26, 92 - s * 18]; q.hb = [2, 92 + s * 18]; q.hip = 51; }),
    banting: throwing(1, 'a54,88 b48,84 c26,0 l.24 x5', ['a48,92 b44,84', 'a36,60 b30,56 p32 l.3', 'a26,146 b-16,146 p56 u6', 'a60,70 b54,66 c36,0 p38 l.5 x10', '']), menang: idle(1, (q, t) => { const s = sin(t * 8), b = abs(s); q.hf = [18 + b * 26, 142 - b * 26]; q.hb = [-14 - b * 26, 142 - b * 26]; q.ff = [6 + b * 22, 0]; q.fb = [-6 - b * 22, 0]; q.hip = 50 - b * 6; q.up = (1 - b) * 9; }) };
  GAYA[2] = { diam: idle(2, (q, t) => { const b = sin(t * 2.4); q.hip += b * .8; q.al = .6 + b * .12; q.hf = [25, 64 + b * 2]; q.hb = [6, 64 - b]; q.hd = sin(t * 1.1) * .08; }), jalan: walk(2, 800, 13, 18, 5),
    kuda: idle(2, (q, t) => { const b = sin(t * 5); Object.assign(q, pos(2, 'a38,92 b30,72 s1.57 v.4 p43 l-.04 c22,0 d-20,0')); q.hip += b; q.al = 1.57 + b * .06; }),
    banting: throwing(2, 'a40,84 b46,80 c24,0 l.2 s1.2', ['a44,86 b48,78 s1.5', 'a30,70 b34,64 p40 l.36 s2', 'a14,128 b2,130 p51 l-.18 s1.6', 'a50,40 b44,36 c30,0 p34 l.62 s-.4 x8', '']), menang: idle(2, (q, t) => { const b = sin(t * 5); q.hf = [15, 124 + b]; q.al = 2.6; q.hb = [-6, 64]; q.v = 0; q.hip = 50 + b * .6; q.lean = -.14; }) };
  GAYA[3] = { diam: idle(3, (q, t) => { const s = sin(t * 4), c = cos(t * 4); q.hx = s * 5; q.lean = -.05 - s * .09; q.hip = 47 + abs(c) * 2; q.hf = [25 + c * 6, 74 + s * 9]; q.hb = [-8 - c * 6, 76 - s * 9]; q.ff = [16, max(0, -s) * 4]; q.ex = c * .12; q.hd = s * .1; }), jalan: walk(3, 900, 9, 21, 15),
    kuda: idle(3, (q, t) => { const s = sin(t * 6); Object.assign(q, pos(3, 'a26,44 b-30,3 c36,0 d-10,0 p19 l-.5')); q.ff = [34 + s * 5, max(0, s) * 9]; q.hip += s * 1.5; q.hf = [26, 46 - s * 5]; }),
    banting: throwing(3, 'a52,76 b44,92 c28,0 l.26 x6', ['a48,84 b40,90', 'a-6,100 b20,104 w-1 l-.2', 'a20,138 b-30,120 w1 p50 l-.3', 'a62,40 b-30,110 c30,0 p40 l.4 w1 x8', '']), menang: idle(3, (q, t) => { const s = sin(t * 7), u = smooth(sin(t * 3.5) * 2); q.hf = [mix(-14, 36, u), mix(60, 148, u)]; q.hb = [-12, 62]; q.hx = s * 7; q.lean = -s * .14; q.hip = 47 + abs(s) * 2; q.ex = s * .2; }) };
  GAYA[5] = { diam: idle(5, (q, t) => { const s = sin(t * 2.8), c = cos(t * 2.8); q.hx = s * 4; q.lean = .03 - s * .05; q.hf = [27 + c * 4, 87 + s * 5]; q.hip = 48 + c; }), jalan: walk(5, 760, 8, 16, 5),
    kuda: idle(5, (q, t) => { const s = sin(t * 5); Object.assign(q, pos(5, 'a4,98 b-18,88 l.3 p43 c18,0 d-18,0')); q.hx = s * 3; q.hip += abs(s); }),
    banting: throwing(5, 'a56,90 b20,80 c26,0 l.2', ['a48,92 b40,80 S60,70,14', 'a20,110 b10,96 w-1 S60,120,20', 'a-6,130 b-20,110 w-.6 l-.3 S30,150,20', 'a54,50 b30,60 c30,0 l.5 p38 x7 S80,20,10', '']), menang: idle(5, (q, t) => { const s = sin(t * 4); q.hf = [30 + s * 12, 134]; Object.assign(q, { h: 1, g: .8, tx: 30 + s * 46, ty: 104 + cos(t * 8) * 14, l: 60, w: 9, b: s * 14 }); q.hx = -s * 5; q.lean = s * .08; }) };
  GAYA[6] = { diam: idle(6, (q, t) => { const b = sin(t * 2.1); q.hip = 44 + b * 1.4; q.lean = .06 + b * .02; q.hf = [30, 72 + b * 3]; q.al = .9 + b * .12; q.hb = [18, 84 + b * 2]; }), jalan: walk(6, 900, 10, 23, 5), kuda: idle(6, () => {}),
    banting: throwing(6, 'a50,80 b52,88 c34,0 l.3 x8', ['a46,72 b48,84 l.2', 'a34,64 b30,60 p34 l.34', 'a16,152 b-6,152 p54 l-.1', 'a50,30 b46,28 c38,0 p28 l.74 x8', '']), menang: idle(6, (q, t) => { const s = sin(t * 9); q.hf = [30, 122 + s * 4]; q.hb = [44, 122 - s * 4]; q.al = 1.2 + s * .3; q.lean = -.12; q.hip = 46 + abs(s); }) };
  const BURUNG = 'a40,116 b-40,116 c14,44 d-2,0 p54 l0 n0 s.3', ULAR = 'a46,48 b-26,72 c38,0 d-34,0 p24 l.5 n-.3 s-.1', ENCOK = 'a20,40 b-17,56 c12,0 d-12,0 p42 l.86 n-.5 s-1.2';
  GAYA[7] = { diam: idle(7, (q, t) => { const b = sin(t * 2), g = sin(t * 17) * .5; q.hf = [28 + g, 50 + b * .5]; q.hip = 44 + b * .8; q.lean = .34 + b * .02; q.hd = -.3 + sin(t * 1.3) * .08; }), jalan: p => { const q = walk(7, 560, 6, 12, 2)(p); q.hf = [30 + sin(p.x / 560 * p.dir) * 6, 50 + max(0, cos(p.x / 560 * p.dir)) * 5]; return q; },
    kuda: (p, t) => { const s = sin(t * 4), q = pos(7, p.seq === 'u' ? BURUNG : p.seq === 'v' ? ULAR : ENCOK); if (p.seq === 'u') { q.hf[1] += s * 7; q.hb[1] += s * 7; q.hip += s * .8; } else if (p.seq === 'v') { q.hf = [46 + s * 6, 48 + cos(t * 6) * 7]; q.lean += s * .04; } else { q.hf[0] += sin(t * 22) * .8; q.lean += s * .02; } return q; },
    banting: throwing(7, 'a46,56 b50,82 c24,0 l.4', ['a40,60 b48,80 l.3', 'a26,44 b36,60 w-1 l.6 p36', 'a10,60 b10,130 l-.2 p50 s-1.8', 'a26,48 b58,34 c26,0 l.6 p38', '']), menang: idle(7, (q, t) => { const u = smooth(sin(t * 2.2) * 3), s = sin(t * 9); q.lean = mix(.34, -.16, u); q.hf = [mix(28, 20, u), mix(50, 144, u)]; q.al = mix(-1.3, 1.5 + s * .3, u); q.hip = mix(44, 50, u); q.hd = mix(-.3, 0, u); }) };
  GAYA[8] = { diam: idle(8, (q, t) => { const s = sin(t * 7), c = cos(t * 3.5); q.hip = 45 + abs(s) * 3; q.up = abs(s) * 1.5; q.lean = .1 + c * .05; q.hf = [27 + c * 3, 86 + s * 2]; q.hb = [15 - c * 2, 82 - s * 2]; q.hx = c * 3; }), jalan: p => { const q = walk(8, 520, 6, 9, 2)(p); q.ff[0] += 13; q.fb[0] -= 13; return q; }, kuda: idle(8, () => {}),
    banting: throwing(8, 'a48,88 b44,82 c28,0 l.3 x6', ['a40,90 b36,84 l.24 x4', 'a34,74 b28,70 p38 l.3', 'a20,120 b10,118 p52 l-.2', 'a66,84 b60,76 c38,0 p40 l.4 x12', '']), menang: idle(8, (q, t) => { const s = sin(t * 8); q.hf = [30, 140 + s * 6]; q.hb = [-26, 140 - s * 6]; q.up = abs(s) * 7; q.hip = 48; }) };
  const NAIK = 'a34,64 b28,60 s.6 c16,16 d-2,14 p46 l.06 e1';
  GAYA[9] = { diam: idle(9, (q, t) => { const b = sin(t * 3), g = max(0, sin(t * 2.6)); q.hip = 47 + b; q.hf = [29, 84 + b * 2]; q.hb = [8, 72 - b]; q.al = .5 + b * .06; q.a2 = g > .55 ? abs(sin(t * 13)) * .6 : .3; }), jalan: walk(9, 780, 9, 18, 8),
    kuda: idle(9, (q, t) => { const r = sin(t * 34) * .5; Object.assign(q, pos(9, NAIK)); q.hip += r; q.up = r * .4 + .4; q.hf[1] += r; q.hb = [6, 92 + sin(t * 5) * 5]; }),
    banting: throwing(9, 'a52,86 b46,78 c26,0 l.24 x5 v.7', ['a48,88 b42,82 v.6', 'a30,62 b26,58 p34 l.32', 'a14,140 b-8,138 s1.8 p52 l-.16', 'a62,46 b52,42 c34,0 p35 l.6 x9 s-.5', '']), menang: idle(9, (q, t) => { const w = smooth(sin(t * 2.6) * 2); Object.assign(q, pos(9, NAIK)); q.rot = -.36 * w; q.up = 13 * w; q.hb = [-16, 128 + sin(t * 9) * 6]; }) };
  root.GERAK.pos = pos; root.GERAK.DASAR = DASAR;
})(globalThis);
