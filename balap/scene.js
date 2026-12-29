/* Gambar 3D: map, kendaraan, karakter, item, dan efek. Semua bentuk dirakit dari balok, bola, dan kerucut lalu digabung,
   supaya jumlah perintah gambar per frame tetap kecil dan HP biasa pun lancar. */
const SCENE = (() => {
  'use strict';
  const { Track, TRACKS, W, WALL, rng, clamp, mod, wrap } = BALAP, T3 = window.THREE;
  const THEME = {
    kampung: { sky: ['#3f9fe0', '#d6f1ff'], ground: ['#7cc451', '#70b848', '#88cc5a'], road: '#6d7079', curb: ['#e8402c', '#fff6e4'], line: '#fff6e4', verge: '#74bc4b', sun: ['#fff2cf', 1.9], amb: ['#dff1ff', '#86a860', 1.6], far: '#6fae8d', fence: '#c79a5b' },
    pantai: { sky: ['#ff8a5c', '#ffe3a8'], ground: ['#f3d490', '#eecb82', '#f7dca0'], road: '#8a6f63', curb: ['#ff5d73', '#fff3dc'], line: '#fff3dc', verge: '#f0cf8a', sun: ['#ffd09a', 2], amb: ['#ffe2cc', '#c9a070', 1.5], far: '#c9708a', fence: '#a8714a', water: '#2fb5c4' },
    malam: { sky: ['#141a4a', '#5a3f8c'], ground: ['#2f5b52', '#2a534b', '#35645a'], road: '#474a68', curb: ['#ffc93c', '#e0457b'], line: '#ffe9a8', verge: '#2f5b52', sun: ['#d9dcff', 2.1], amb: ['#c3c0ff', '#7a70a8', 2.3], far: '#2b2a63', fence: '#7a5a8a', glow: true },
    salju: { sky: ['#6fb4ea', '#f0f8ff'], ground: ['#f4f9ff', '#e8f1fb', '#fbfdff'], road: '#8b9ab3', curb: ['#2f7fd0', '#ffffff'], line: '#ffffff', verge: '#eef5fd', sun: ['#fff4e2', 1.6], amb: ['#e6f1ff', '#a9bcd8', 1.6], far: '#a5c3e2', fence: '#8a6248', snow: true },
    permen: { sky: ['#ff9fce', '#fff0d9'], ground: ['#a9e8c4', '#9ddfba', '#b6efcf'], road: '#c98a6a', curb: ['#ff5fa2', '#ffffff'], line: '#fff7ea', verge: '#ffd3e6', sun: ['#fff3e0', 1.8], amb: ['#fff0f8', '#c9a0c0', 1.6], far: '#f7a8d0', fence: '#ffffff' }
  };
  const H = (x, z) => 4 * Math.sin(x / 38) * Math.cos(z / 45) + 2.5 * Math.sin((x + z) / 60);

  /* ---------- Perakit bentuk ---------- */
  let G = null;
  const geos = () => G || (G = { box: new T3.BoxGeometry(1, 1, 1), cyl: new T3.CylinderGeometry(.5, .5, 1, 10), gem: new T3.SphereGeometry(.5, 7, 5), stick: new T3.CylinderGeometry(.5, .5, 1, 6), cone: new T3.ConeGeometry(.5, 1, 10), ball: new T3.SphereGeometry(.5, 14, 10), low: new T3.IcosahedronGeometry(.5, 1), tor: new T3.TorusGeometry(.5, .16, 6, 14), pyr: new T3.ConeGeometry(.72, 1, 4, 1, false, Math.PI / 4), dome: new T3.SphereGeometry(.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2) });
  const M = () => new T3.Matrix4();
  // Bagian: [bentuk, warna, x, y, z, lebar, tinggi, dalam, putar x, y, z]
  function bake(parts) {
    const pos = [], nor = [], col = [], c = new T3.Color(), v = new T3.Vector3(), nm = new T3.Matrix3();
    for (const [shape, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0] of parts) {
      const g = geos()[shape], P = g.attributes.position, N = g.attributes.normal, ix = g.index;
      const m = M().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new T3.Vector3(sx, sy, sz));
      nm.getNormalMatrix(m); c.set(color);
      for (let i = 0, n = ix ? ix.count : P.count; i < n; i++) {
        const k = ix ? ix.getX(i) : i;
        v.fromBufferAttribute(P, k).applyMatrix4(m); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
        col.push(c.r, c.g, c.b);
      }
    }
    return geom(pos, nor, col);
  }
  function geom(pos, nor, col) {
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3));
    return g;
  }
  let lit, plain; // dua bahan untuk hampir semua benda
  const mesh = (parts, mat = lit) => new T3.Mesh(bake(parts), mat);

  /* ---------- Karakter: kepala besar, tubuh kecil. Titik 0 ada di jok. ---------- */
  const eyes = (y, z, gap = .2, r = .17, ink = '#22161c') => [-1, 1].flatMap(s => [['ball', '#fff', s * gap, y, z, r * 1.25, r * 1.5, .12], ['ball', ink, s * gap * .92, y - .01, z + .05, r * .75, r * .95, .08], ['ball', '#fff', s * gap * .92 + .03, y + .05, z + .085, .05, .05, .04]]);
  const torso = (c, skin) => [['cyl', c, 0, .25, 0, .62, .6, .5], ['ball', c, 0, .5, 0, .66, .36, .52], ['cyl', skin, -.36, .32, .24, .15, .52, .15, 1.15, 0, .25], ['cyl', skin, .36, .32, .24, .15, .52, .15, 1.15, 0, -.25], ['ball', skin, -.28, .24, .5, .19, .19, .19], ['ball', skin, .28, .24, .5, .19, .19, .19]];
  const PEOPLE = [
    () => [ // Momo si hamster
      ...torso('#ffb9d2', '#f2b56b'), ['ball', '#f2b56b', 0, 1.02, 0, 1.12, .98, .96], ['ball', '#fff4e2', -.25, .87, .26, .56, .52, .5], ['ball', '#fff4e2', .25, .87, .26, .56, .52, .5], ['ball', '#fff4e2', 0, 1.2, .36, .2, .42, .22],
      ['ball', '#f2b56b', -.4, 1.48, -.02, .34, .34, .16], ['ball', '#f2b56b', .4, 1.48, -.02, .34, .34, .16], ['ball', '#ff9dbb', -.4, 1.48, .05, .2, .2, .08], ['ball', '#ff9dbb', .4, 1.48, .05, .2, .2, .08],
      ['ball', '#22161c', -.24, 1.1, .44, .17, .2, .1], ['ball', '#22161c', .24, 1.1, .44, .17, .2, .1], ['ball', '#fff', -.21, 1.14, .485, .06, .06, .04], ['ball', '#fff', .27, 1.14, .485, .06, .06, .04],
      ['ball', '#ff7fa5', 0, .98, .53, .12, .09, .08], ['ball', '#ff9dbb', -.42, .9, .42, .18, .12, .06], ['ball', '#ff9dbb', .42, .9, .42, .18, .12, .06], ['box', '#fff', 0, .8, .5, .12, .1, .04], ['ball', '#f2b56b', 0, .14, -.32, .2, .2, .2]],
    () => [ // Oren si kucing
      ...torso('#2f7fd0', '#f28a2e'), ['ball', '#f28a2e', 0, 1.02, 0, 1.08, .92, .92], ['pyr', '#f28a2e', -.34, 1.5, 0, .3, .42, .2, 0, 0, .2], ['pyr', '#f28a2e', .34, 1.5, 0, .3, .42, .2, 0, 0, -.2], ['pyr', '#ffb9c8', -.33, 1.47, .06, .17, .28, .14, 0, 0, .2], ['pyr', '#ffb9c8', .33, 1.47, .06, .17, .28, .14, 0, 0, -.2],
      ['ball', '#fff4e2', 0, .85, .33, .5, .36, .34], ...eyes(1.09, .4, .23, .17, '#1f5a35'), ['ball', '#ff7f8f', 0, .94, .51, .12, .08, .06], ['box', '#c9621a', 0, 1.42, .22, .08, .2, .1, .6], ['box', '#c9621a', -.17, 1.4, .2, .07, .16, .1, .6], ['box', '#c9621a', .17, 1.4, .2, .07, .16, .1, .6],
      ...[-1, 1].flatMap(s => [['box', '#fff', s * .5, .9, .36, .34, .02, .02, 0, 0, s * .15], ['box', '#fff', s * .5, .82, .36, .34, .02, .02, 0, 0, -s * .1]]), ['cyl', '#f28a2e', .25, .5, -.4, .13, .8, .13, -.5, 0, -.3]],
    () => [ // Kwek si bebek
      ...torso('#ffd84a', '#ffd84a'), ['ball', '#ffe066', 0, 1.02, 0, .98, .96, .92], ['ball', '#ff8b24', 0, .9, .52, .5, .13, .4], ['ball', '#e8741a', 0, .83, .48, .4, .1, .32], ...eyes(1.14, .37, .22), ['cone', '#ffe066', 0, 1.56, 0, .16, .3, .16, .4], ['cone', '#ffe066', .08, 1.52, -.08, .13, .26, .13, -.3], ['cyl', '#2f7fd0', 0, .62, 0, .56, .12, .5], ['cone', '#ffd84a', 0, .2, -.42, .4, .4, .3, -1.9]],
    () => [ // Cici si kelinci
      ...torso('#b98cff', '#fff'), ['ball', '#fff', 0, 1.02, 0, 1.02, .94, .92], ['ball', '#fff', -.25, 1.85, -.05, .28, 1.05, .2, -.1, 0, .14], ['ball', '#fff', .27, 1.82, -.05, .28, 1.05, .2, -.1, 0, -.2], ['ball', '#ffb0cb', -.25, 1.86, .04, .15, .8, .1, -.1, 0, .14], ['ball', '#ffb0cb', .27, 1.83, .04, .15, .8, .1, -.1, 0, -.2],
      ...eyes(1.1, .4, .23, .17, '#5a2a52'), ['ball', '#ff7fa5', 0, .95, .48, .13, .1, .08], ['ball', '#ffc4d8', -.36, .88, .36, .22, .14, .08], ['ball', '#ffc4d8', .36, .88, .36, .22, .14, .08], ['box', '#fff', 0, .76, .46, .14, .15, .04], ['ball', '#fff', 0, .2, -.36, .32, .32, .32]],
    () => [ // Bobo si panda
      ...torso('#e8402c', '#2a2833'), ['ball', '#fff', 0, 1.02, 0, 1.14, .98, .96], ['ball', '#2a2833', -.42, 1.44, -.02, .36, .36, .24], ['ball', '#2a2833', .42, 1.44, -.02, .36, .36, .24], ['ball', '#2a2833', -.25, 1.06, .38, .36, .42, .2, 0, 0, -.5], ['ball', '#2a2833', .25, 1.06, .38, .36, .42, .2, 0, 0, .5],
      ['ball', '#fff', -.23, 1.09, .475, .17, .19, .08], ['ball', '#fff', .23, 1.09, .475, .17, .19, .08], ['ball', '#22161c', -.22, 1.09, .51, .1, .12, .05], ['ball', '#22161c', .22, 1.09, .51, .1, .12, .05], ['ball', '#f0ece6', 0, .86, .4, .36, .28, .24], ['ball', '#2a2833', 0, .92, .51, .15, .1, .08]],
    () => [ // Kodi si kodok
      ...torso('#ff8b24', '#58b947'), ['ball', '#58b947', 0, .98, 0, 1.18, .84, .96], ['ball', '#cdeb9b', 0, .8, .2, .9, .4, .64], ...[-1, 1].flatMap(s => [['ball', '#58b947', s * .32, 1.42, .1, .42, .42, .4], ['ball', '#fff', s * .32, 1.44, .22, .31, .31, .22], ['ball', '#22161c', s * .31, 1.44, .31, .17, .2, .08], ['ball', '#fff', s * .31 + .03, 1.49, .345, .06, .06, .03], ['ball', '#ff9dbb', s * .44, .92, .36, .18, .11, .08]]),
      ['box', '#2f6b28', 0, .87, .485, .5, .035, .04], ['box', '#2f6b28', -.28, .9, .45, .12, .035, .04, 0, .4, -.5], ['box', '#2f6b28', .28, .9, .45, .12, .035, .04, 0, -.4, .5]],
    () => [ // Moni si monyet
      ...torso('#ffc93c', '#8a5534'), ['ball', '#8a5534', 0, 1.04, -.02, 1.04, .98, .92], ['ball', '#8a5534', -.56, 1.04, 0, .38, .42, .18], ['ball', '#8a5534', .56, 1.04, 0, .38, .42, .18], ['ball', '#f2c79a', -.57, 1.04, .06, .24, .28, .12], ['ball', '#f2c79a', .57, 1.04, .06, .24, .28, .12], ['ball', '#f2c79a', -.18, 1.12, .28, .44, .46, .36], ['ball', '#f2c79a', .18, 1.12, .28, .44, .46, .36], ['ball', '#f2c79a', 0, .84, .32, .6, .42, .4],
      ...eyes(1.12, .43, .18, .14), ['ball', '#6b3f26', 0, .93, .52, .13, .08, .06], ['box', '#7a3a2a', 0, .79, .515, .28, .035, .04], ['cone', '#8a5534', 0, 1.6, .02, .22, .32, .2, .3], ['tor', '#8a5534', .3, .5, -.5, .6, .6, .5, 0, .6]],
    () => [ // Gembul si gajah
      ...torso('#35b8c8', '#9fb0cf'), ['ball', '#9fb0cf', 0, 1.06, 0, 1.08, 1, .96], ['ball', '#9fb0cf', -.66, 1.08, -.08, .72, .86, .16, 0, .35], ['ball', '#9fb0cf', .66, 1.08, -.08, .72, .86, .16, 0, -.35], ['ball', '#ffb9d2', -.66, 1.06, .01, .5, .62, .1, 0, .35], ['ball', '#ffb9d2', .66, 1.06, .01, .5, .62, .1, 0, -.35],
      ...eyes(1.16, .41, .25, .15), ['ball', '#9fb0cf', 0, .96, .5, .3, .34, .34], ['ball', '#94a6c7', 0, .78, .6, .25, .28, .26], ['ball', '#9fb0cf', 0, .64, .72, .22, .22, .28], ['ball', '#94a6c7', 0, .66, .88, .2, .2, .2], ['cone', '#fff', -.24, .74, .5, .11, .3, .11, 2.4], ['cone', '#fff', .24, .74, .5, .11, .3, .11, 2.4], ['ball', '#ff9dbb', -.4, .96, .38, .18, .12, .08], ['ball', '#ff9dbb', .4, .96, .38, .18, .12, .08]]
  ];

  /* ---------- Mobil: menghadap ke z positif. wheels: [x, z, jari-jari, lebar]. ---------- */
  const lamp = (x, y, z, r = .3) => ['ball', '#fff7cf', x, y, z, r, r, .14];
  const heart = (c, x, y, z, s, ry = 0) => [['ball', c, x - .13 * s * Math.cos(ry), y + .1 * s, z + .13 * s * Math.sin(ry), .32 * s, .32 * s, .32 * s], ['ball', c, x + .13 * s * Math.cos(ry), y + .1 * s, z - .13 * s * Math.sin(ry), .32 * s, .32 * s, .32 * s], ['cone', c, x, y - .12 * s, z, .52 * s, .42 * s, .3 * s, Math.PI, ry]];
  const seatRoof = (c, y, w, d) => [['box', c, 0, y, -.25, w, .1, d], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ['cyl', '#3b3f4d', a * (w / 2 - .08), y - .75, -.25 + b * (d / 2 - .1), .07, 1.5, .07])];
  const CARGO = [
    { seat: [.62, -.2], rim: '#fff', wheels: [[-.82, .85, .4, .34], [.82, .85, .4, .34], [-.82, -.85, .44, .38], [.82, -.85, .44, .38]], parts: () => [ // Pinky
      ['ball', '#ff8fc0', 0, .62, .05, 1.72, .92, 3], ['ball', '#ffa9cf', 0, .72, .95, 1.4, .72, 1.3], ['ball', '#ff8fc0', 0, .8, -1.05, 1.5, .8, 1], ['ball', '#fff', 0, .5, 1.42, 1.1, .3, .44], ['tor', '#ffd3e6', 0, .88, -.15, 1.35, 1.35, .5, Math.PI / 2],
      ['ball', '#fff', -.42, .9, 1.38, .44, .46, .22, -.3], ['ball', '#fff', .42, .9, 1.38, .44, .46, .22, -.3], ['ball', '#3a1d33', -.4, .9, 1.47, .24, .3, .12, -.3], ['ball', '#3a1d33', .4, .9, 1.47, .24, .3, .12, -.3], ['ball', '#fff', -.36, .97, 1.52, .09, .1, .06], ['ball', '#fff', .44, .97, 1.52, .09, .1, .06],
      ...[-1, 1].flatMap(s => [['box', '#3a1d33', s * .58, 1.13, 1.36, .05, .16, .04, 0, 0, -s * .7], ['box', '#3a1d33', s * .46, 1.18, 1.36, .05, .16, .04, 0, 0, -s * .3]]), ['ball', '#ff5f9a', -.62, .66, 1.2, .24, .16, .2], ['ball', '#ff5f9a', .62, .66, 1.2, .24, .16, .2], ['box', '#c8326f', 0, .55, 1.63, .28, .05, .05],
      ['ball', '#fff', -.42, 1.55, -1.2, .28, .95, .2, -.15, 0, .16], ['ball', '#fff', .42, 1.55, -1.2, .28, .95, .2, -.15, 0, -.16], ['ball', '#ff8fc0', -.42, 1.55, -1.11, .16, .7, .1, -.15, 0, .16], ['ball', '#ff8fc0', .42, 1.55, -1.11, .16, .7, .1, -.15, 0, -.16],
      ...heart('#ff3f7f', -.84, .74, .05, .9, Math.PI / 2), ...heart('#ff3f7f', .84, .74, .05, .9, Math.PI / 2), ['ball', '#fff', 0, .8, -1.56, .42, .42, .42]] },
    { seat: [.7, -.15], rim: '#ffc93c', wheels: [[0, 1.1, .38, .26], [-.78, -.8, .42, .3], [.78, -.8, .42, .3]], parts: () => [ // Bajaj
      ['box', '#2a78d6', 0, .58, -.3, 1.6, .62, 1.9], ['ball', '#2a78d6', 0, .68, .8, 1.25, 1, 1.2], ['box', '#fff', 0, .62, -.3, 1.64, .12, 1.92], lamp(0, .86, 1.38, .34), ...seatRoof('#ffc93c', 2.55, 1.6, 1.9), ['ball', '#ffc93c', 0, 2.56, -.25, 1.62, .4, 1.95], ['box', '#2a78d6', 0, 1.2, -1.2, 1.5, .8, .1], ['box', '#e8402c', -.55, .75, -1.27, .22, .14, .05], ['box', '#e8402c', .55, .75, -1.27, .22, .14, .05]] },
    { seat: [.78, -.05], rim: '#fff', wheels: [[-.85, .95, .4, .3], [.85, .95, .4, .3], [-.85, -.95, .4, .3], [.85, -.95, .4, .3]], parts: () => [ // Angkot
      ['box', '#1fa67a', 0, .72, 0, 1.75, .72, 3], ['box', '#ffc93c', 0, .8, 0, 1.79, .16, 3.03], ['box', '#1fa67a', 0, 1.3, -1.05, 1.7, .7, .85], ['box', '#bfe9ff', 0, 1.42, -1.49, 1.3, .36, .05], ['box', '#1b2340', 0, .52, 1.52, 1.1, .2, .08], lamp(-.62, .82, 1.52), lamp(.62, .82, 1.52), ...seatRoof('#1fa67a', 2.6, 1.7, 2.2), ['box', '#fff', 0, 2.78, .5, 1, .3, .1], ['box', '#e8402c', 0, 2.78, .56, .8, .12, .04], ['box', '#e8402c', -.7, .72, -1.52, .2, .22, .05], ['box', '#e8402c', .7, .72, -1.52, .2, .22, .05]] },
    { seat: [.86, -.15], rim: '#d6dbe4', wheels: [[-.92, .95, .52, .42], [.92, .95, .52, .42], [-.92, -.95, .52, .42], [.92, -.95, .52, .42]], parts: () => [ // Jip
      ['box', '#5b8f3a', 0, .88, 0, 1.6, .56, 2.9], ['box', '#6fa84a', 0, 1.22, .92, 1.42, .2, 1], ['box', '#2c331f', 0, .8, 1.5, 1.7, .26, .16], ...[-.24, -.08, .08, .24].map(x => ['box', '#2c331f', x, 1.08, 1.46, .07, .26, .05]), lamp(-.56, 1.08, 1.46), lamp(.56, 1.08, 1.46), ['box', '#5b8f3a', 0, 1.35, -1.2, 1.6, .4, .5], ['cyl', '#22242c', 0, 1.35, -1.6, .85, .28, .85, Math.PI / 2], ['cyl', '#d6dbe4', 0, 1.35, -1.68, .4, .2, .4, Math.PI / 2], ['cyl', '#2c331f', -.7, 1.9, -.95, .09, 1.2, .09], ['cyl', '#2c331f', .7, 1.9, -.95, .09, 1.2, .09], ['box', '#2c331f', 0, 2.5, -.95, 1.5, .1, .1], lamp(-.35, 2.62, -.9, .26), lamp(.35, 2.62, -.9, .26)] },
    { seat: [.45, -.25], rim: '#ffc93c', wheels: [[-.9, 1.05, .4, .4], [.9, 1.05, .4, .4], [-.92, -.95, .5, .5], [.92, -.95, .5, .5]], parts: () => [ // Mobil balap
      ['ball', '#e2321f', 0, .52, .2, 1.15, .7, 3.6], ['box', '#e2321f', 0, .48, -.35, 1.4, .46, 1.5], ['box', '#fff', 0, .84, .85, .26, .06, 1.3, .16], ['box', '#1b2340', 0, .3, 1.75, 1.8, .08, .5], ['box', '#e2321f', -.9, .42, 1.75, .06, .3, .5], ['box', '#e2321f', .9, .42, 1.75, .06, .3, .5], ['box', '#1b2340', 0, 1.35, -1.5, 1.8, .08, .5], ['box', '#e2321f', -.88, 1.15, -1.5, .06, .5, .55], ['box', '#e2321f', .88, 1.15, -1.5, .06, .5, .55], ['cyl', '#cfd4de', -.35, .6, -1.4, .2, .5, .2, Math.PI / 2], ['cyl', '#cfd4de', .35, .6, -1.4, .2, .5, .2, Math.PI / 2], ['cyl', '#fff', -.71, .55, -.3, .5, .05, .5, 0, 0, Math.PI / 2], ['cyl', '#fff', .71, .55, -.3, .5, .05, .5, 0, 0, Math.PI / 2]] },
    { seat: [.72, .25], rim: '#fff', wheels: [[-.84, 1, .4, .3], [.84, 1, .4, .3], [-.84, -.95, .4, .3], [.84, -.95, .4, .3]], parts: () => [ // Pikap sayur
      ['box', '#f2b32e', 0, .7, .1, 1.65, .5, 3], ['ball', '#f2b32e', 0, .88, 1.05, 1.55, .7, 1.2], lamp(-.52, .82, 1.6), lamp(.52, .82, 1.6), ['box', '#8a5a34', 0, .62, 1.6, 1.4, .14, .1], ['box', '#a8714a', 0, 1.12, -1, 1.7, .5, 1.15], ['low', '#4fae3f', -.4, 1.5, -.8, .62, .56, .6], ['low', '#6cc552', .35, 1.52, -1.2, .7, .6, .66], ['ball', '#e2321f', .42, 1.48, -.7, .38, .36, .38], ['ball', '#e2321f', .1, 1.52, -.75, .34, .32, .34], ['cone', '#ff8b24', -.35, 1.6, -1.3, .24, .7, .24, 2.4], ['ball', '#7a3fa0', -.05, 1.5, -1.35, .3, .3, .52]] }
  ];
  function buildKart(char, car, me = true) {
    const real = hd && HD.car(car), face = hd && HD.person(char, HD.level.fur[me ? 0 : 1]);
    const def = CARGO[car], g = new T3.Group(), body = new T3.Group(), tilt = new T3.Group();
    body.add(real ? real.body : mesh([...def.parts(), ['tor', '#22242c', 0, def.seat[0] + .3, def.seat[1] + .62, .46, .46, .3, -.5]]));
    const who = face || mesh(PEOPLE[char]()); who.position.set(0, def.seat[0], def.seat[1]); who.scale.setScalar(.95); body.add(who);
    const wheel = bake([['cyl', '#22242c', 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2], ['cyl', def.rim, 0, 0, 0, .56, 1.06, .56, 0, 0, Math.PI / 2], ['box', '#8c93a3', 0, 0, 0, 1.08, .12, .5]]);
    const wheels = def.wheels.map(([x, z, r, w]) => { const h = new T3.Group(), m = real ? real.wheel() : new T3.Mesh(wheel, lit); m.scale.set(real ? w : w, real ? r : r * 2, real ? r : r * 2); h.position.set(x, r, z); h.rotation.order = 'YXZ'; h.add(m); tilt.add(h); return { h, m, r, front: z > 0 }; });
    tilt.add(body); g.add(tilt); if (hd) tilt.traverse(o => { if (o.isMesh && !o.geometry.userData.keep) o.castShadow = o.receiveShadow = true; });
    const shade = new T3.Mesh(hd ? padGeo() : shadowGeo(), hd ? softShade() : shadowMat()); shade.position.y = .1; shade.scale.set(2.3, 1, 3.6); shade.renderOrder = 1; g.add(shade); shade.userData.hd = hd;
    const flame = [-.35, .35].map(x => { const f = new T3.Mesh(flameGeo(), hd ? fireMat() : plain); f.position.set(x, .55, -1.6); f.visible = false; body.add(f); return f; });
    return { g, body, tilt, who, wheels, shade, flame, yaw: 0, roll: 0, turn: 0 };
  }
  let _sg, _sm, _fg, _pg, _ss, _fm, _bm, _bg;
  const padGeo = () => _pg || (_pg = new T3.PlaneGeometry(1.35, 1.35).rotateX(-Math.PI / 2)), softShade = () => _ss || (_ss = new T3.MeshBasicMaterial({ map: HD.kit.mats.soft, color: '#05060c', transparent: true, opacity: .7, depthWrite: false }));
  const fireMat = () => _fm || (_fm = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .85, depthWrite: false, blending: T3.AdditiveBlending })), dustMat = () => _bm || (_bm = new T3.MeshBasicMaterial({ map: HD.kit.mats.soft, transparent: true, depthWrite: false })), dustGeo = () => _bg || (_bg = new T3.PlaneGeometry(2.4, 2.4));
  const shadowGeo = () => _sg || (_sg = new T3.CircleGeometry(.5, 18).rotateX(-Math.PI / 2));
  const shadowMat = () => _sm || (_sm = new T3.MeshBasicMaterial({ color: '#10142a', transparent: true, opacity: .28, depthWrite: false }));
  const flameGeo = () => _fg || (_fg = bake([['cone', '#ff8b24', 0, 0, -.45, .42, 1, .42, -Math.PI / 2], ['cone', '#fff2a0', 0, 0, -.3, .24, .7, .24, -Math.PI / 2]]));

  /* ---------- Pemandangan tiap map ---------- */
  const palm = (h = 7, leaf = '#3f9d45') => [...[0, 1, 2, 3].map(i => ['cyl', i % 2 ? '#9a6b42' : '#8a5d38', i * i * .09, h * (i + .5) / 4, 0, .5 - i * .05, h / 4 + .1, .5 - i * .05, 0, 0, -.05 * i]), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * Math.PI * 2; return ['ball', i % 2 ? leaf : '#54b352', .8 + Math.cos(a) * 1.5, h + .15, -Math.sin(a) * 1.5, 3.4, .22, .85, 0, a, -.32]; }), ['ball', '#7a4a26', 1, h - .2, .3, .5, .5, .5], ['ball', '#7a4a26', .6, h - .25, -.3, .5, .5, .5]];
  const tree = (a, b) => [['cyl', '#8a5d38', 0, 1.2, 0, .6, 2.4, .6], ['low', a, 0, 3.6, 0, 4, 3.4, 4], ['low', b, .9, 4.8, .5, 2.6, 2.2, 2.6], ['low', b, -1, 4.3, -.6, 2.2, 2, 2.2]];
  const house = (wall, roof, door = '#7a4a26') => [['box', wall, 0, 1.6, 0, 7, 3.2, 6], ['pyr', roof, 0, 4.3, 0, 8.4, 2.4, 7.4], ['box', door, 0, 1.1, 3.05, 1.3, 2.2, .1], ['box', '#bfe9ff', -2.1, 1.8, 3.05, 1.4, 1.1, .1], ['box', '#bfe9ff', 2.1, 1.8, 3.05, 1.4, 1.1, .1], ['box', '#fff', -2.1, 1.8, 3.09, .1, 1.1, .06], ['box', '#fff', 2.1, 1.8, 3.09, .1, 1.1, .06], ['box', '#d8cdbd', 0, .15, 3.7, 7, .3, 1.6]];
  const stall = (a, b) => [['box', '#a8714a', 0, .7, .8, 4, 1.4, 1], ...[-2, 2].flatMap(x => [['cyl', '#6b4a34', x, 1.7, 1.4, .14, 3.4, .14], ['cyl', '#6b4a34', x, 1.9, -1.3, .14, 3.8, .14]]), ...[0, 1, 2, 3, 4, 5].map(i => ['box', i % 2 ? a : b, -2 + i * .8, 3.6, 0, .8, .12, 3.6, .14]), ['ball', '#e2321f', -1.2, 1.55, .8, .5, .4, .5], ['ball', '#ffc93c', 0, 1.55, .8, .5, .4, .5], ['ball', '#4fae3f', 1.2, 1.55, .8, .5, .4, .5]];
  const flag = c => [['cyl', '#d8c49a', 0, 2.8, 0, .12, 5.6, .12], ['box', c, .45, 4, 0, .8, 2.8, .05], ['box', '#fff', .45, 4, .03, .8, .5, .03]];
  const pine = snow => [['cyl', '#7a5238', 0, .8, 0, .6, 1.6, .6], ...[0, 1, 2].flatMap(i => [['cone', '#2f7d62', 0, 2.4 + i * 1.5, 0, 4 - i, 2.4, 4 - i], ['cone', snow, 0, 2.95 + i * 1.5, 0, 2.7 - i * .68, 1.62, 2.7 - i * .68]])];
  const PROPS = {
    kampung: { near: [[flag('#e8402c'), 26], [flag('#2a78d6'), 26]], mid: [[palm(), 46], [tree('#4fa544', '#68ba54'), 46], [house('#fff1c9', '#c8502c'), 12, 24], [house('#bfe3d0', '#a63f2a', '#2a6f8a'), 12, 24], [house('#ffd0a8', '#7d4a34'), 9, 24], [stall('#e8402c', '#fff'), 10, 19]], far: [[tree('#3f9440', '#5aab4c'), 90]] },
    pantai: { near: [[[['cyl', '#fff', 0, 1.6, 0, .12, 3.2, .12], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return ['ball', i % 2 ? '#fff' : '#ff5d73', Math.cos(a) * .8, 3.1, Math.sin(a) * .8, 1.9, .18, 1.2, 0, -a, -.3]; }), ['box', '#35b8c8', 1.6, .35, .2, .9, .14, 2, .1]], 30]], mid: [[palm(8), 66], [palm(6, "#4bab50"), 40], [stall('#35b8c8', '#fff3dc'), 14, 19], [[['low', '#b9907a', 0, .8, 0, 3.6, 2.6, 3], ['low', '#a87f6c', 1.6, .5, .8, 2, 1.6, 2]], 26], [house('#fff', '#d9804a', '#35b8c8'), 9, 24]], far: [[palm(7), 40]] },
    malam: { near: [[[['cyl', '#3b2f5a', 0, 2.2, 0, .16, 4.4, .16], ['ball', '#ff5f6d', 0, 4.6, 0, 1.1, 1.2, 1.1], ['cyl', '#ffc93c', 0, 5.2, 0, .5, .14, .5], ['cyl', '#ffc93c', 0, 4, 0, .5, .14, .5]], 34, 0, true], [[['cyl', '#3b2f5a', 0, 2.2, 0, .16, 4.4, .16], ['ball', '#ffd35c', 0, 4.6, 0, 1.1, 1.2, 1.1], ['cyl', '#ff5f6d', 0, 5.2, 0, .5, .14, .5], ['cyl', '#ff5f6d', 0, 4, 0, .5, .14, .5]], 34, 0, true]], mid: [[stall('#ff5f6d', '#ffe9a8'), 30, 18, true], [stall('#35d0c0', '#ffe9a8'), 28, 18, true], [tree('#2c6b5a', '#387d68'), 60], [house('#8a6fc0', '#e0457b', '#ffd35c'), 14, 24]], far: [[tree('#25594f', '#2f6a5c'), 80]] },
    salju: { near: [[flag('#2f7fd0'), 24], [[['ball', '#fff', 0, .7, 0, 1.7, 1.5, 1.7], ['ball', '#fff', 0, 1.9, 0, 1.2, 1.15, 1.2], ['ball', '#22242c', -.2, 2.1, .52, .16, .16, .1], ['ball', '#22242c', .2, 2.1, .52, .16, .16, .1], ['cone', '#ff8b24', 0, 1.9, .8, .2, .6, .2, Math.PI / 2], ['cyl', '#e8402c', 0, 1.38, 0, 1.05, .24, 1.05], ['cyl', '#22242c', 0, 2.5, 0, 1.1, .1, 1.1], ['cyl', '#22242c', 0, 2.8, 0, .75, .6, .75]], 18]], mid: [[pine('#fbfdff'), 150], [house('#a8714a', '#fbfdff', '#e8402c'), 14, 24], [[['low', '#dce9f7', 0, .6, 0, 4.5, 2.4, 4], ['low', '#fff', .6, 1.2, .2, 3, 1.6, 2.8]], 26]], far: [[pine('#eef5fd'), 90]] },
    permen: { near: [['#ff5fa2', '#fff'], ['#35c8c0', '#fff']].map(([a, b]) => [[['cyl', '#fff', 0, 1.7, 0, .16, 3.4, .16], ['cyl', a, 0, 4, 0, 2.2, .36, 2.2, Math.PI / 2], ['tor', b, 0, 4, .1, 1.5, 1.5, 1], ['ball', b, 0, 4, .1, .5, .5, .4]], 26]), mid: [[[['cone', '#f0b878', 0, 1.7, 0, 2.6, 3.4, 2.6, Math.PI], ['ball', '#ffb3d4', 0, 3.9, 0, 3.1, 2.7, 3.1], ['ball', '#fff6e4', .1, 5.4, 0, 2.4, 2.1, 2.4], ['ball', '#e2321f', .2, 6.7, 0, .8, .8, .8]], 34], [[['cyl', '#9a6b52', 0, 1.1, 0, 3, 2.2, 3], ['dome', '#ff8fc0', 0, 2.1, 0, 4, 3.4, 4], ['ball', '#fff', .8, 3.2, 1, .4, .4, .4], ['ball', '#ffe066', -.9, 3, .9, .4, .4, .4], ['ball', '#7fd8ff', .1, 3.75, -.3, .4, .4, .4], ['ball', '#e2321f', 0, 4, 0, .9, .9, .9]], 34], [[['tor', '#ff8fc0', 0, 1.9, 0, 4, 4, 6], ['tor', '#e8a868', 0, 1.9, -.25, 4.1, 4.1, 5.6]], 18], [tree('#ff9fce', '#ffc2de').map((p, i) => i ? p : ['cyl', '#fff', 0, 1.2, 0, .6, 2.4, .6]), 60], [house('#e8a868', '#fff', '#ff5fa2'), 10, 24]], far: [[tree('#f58ac0', '#ffaed6'), 80]] }
  };

  /* ---------- Merakit map ---------- */
  const LITE = { ball: 'gem', cyl: 'stick' }; // bentuk lebih sederhana untuk benda yang jumlahnya banyak
  let show = null, showKey = '';
  let hd = false, litLo; // hd: map ini memakai tampilan realistis
  let grade = 'ringan', auto = false, drop = null, onDrop = null; // drop: tingkat yang akan dipakai setelah balapan, kalau perangkat kewalahan
  const STEPS = ['tinggi', 'sedang', 'ringan'];
  let renderer, scene, cam, world, sky, sunL, ambL, cur = -1, curT = null, th = null, boxes = null, spin = [], ready = false, snow = null, seaMat = null;
  const dummy = () => new T3.Object3D();
  function strip(T, lats, colorOf, lift) { // pita sepanjang lintasan, warna rata per petak
    const pos = [], nor = [], col = [], c = new T3.Color();
    for (let i = 0; i < T.n; i++) for (let j = 0; j < lats.length - 1; j++) {
      c.set(colorOf(i, j));
      const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => { const p = T.at(a * T.ds, lats[b]); return [p.x, H(p.x, p.z) + lift(j, b), p.z]; });
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); nor.push(0, 1, 0); col.push(c.r, c.g, c.b); }
    }
    return new T3.Mesh(geom(pos, nor, col), lit);
  }
  const HD_leave = () => { if (hd) HD.leave(scene); };
  function setTrack(n) {
    if (cur === n) return; cur = n;
    if (world) { scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    world = new T3.Group(); scene.add(world); spin = []; snow = null; seaMat = null;
    const T = curT = new Track(TRACKS[n]), R = rng(77 + n), name = TRACKS[n].theme; th = THEME[name];
    HD_leave(); hd = grade !== 'ringan'; if (hd) { HD.setLevel(grade); HD.setup(renderer); lit = HD.lit; } else lit = litLo;
    bits.geometry = hd ? dustGeo() : geos().box; bits.material = hd ? dustMat() : bitMat;
    if (show) { freeKart(show); show = null; showKey = ''; }
    sky.visible = sunL.visible = ambL.visible = !hd;
    // Langit
    const top = new T3.Color(th.sky[0]), low = new T3.Color(th.sky[1]), sp = sky.geometry.attributes.position, sc = sky.geometry.attributes.color, c = new T3.Color();
    for (let i = 0; i < sp.count; i++) { c.copy(low).lerp(top, clamp(sp.getY(i) / 520 * 1.5, 0, 1)); sc.setXYZ(i, c.r, c.g, c.b); } sc.needsUpdate = true;
    if (!hd) scene.fog = new T3.Fog(th.sky[1], 130, 430); renderer.setClearColor(th.sky[1], 1);
    sunL.color.set(th.sun[0]); sunL.intensity = th.sun[1]; ambL.color.set(th.amb[0]); ambL.groundColor.set(th.amb[1]).lerp(new T3.Color('#fff'), .3); ambL.intensity = th.amb[2] * 1.4;
    if (hd) { spin = HD.enter(scene, world, T, H, name).spin; if (th.snow) snowfall(R); }
    // Tanah, sedikit diturunkan di bawah jalan
    const xs = T.pt.map(p => p.x), zs = T.pt.map(p => p.z), x0 = Math.min(...xs) - 130, x1 = Math.max(...xs) + 130, z0 = Math.min(...zs) - 130, z1 = Math.max(...zs) + 130, cell = 7;
    const dist = (x, z) => { let b = 1e9; for (let i = 0; i < T.n; i += 2) { const p = T.pt[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
    const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), hs = [], pos = [], nor = [], col = [];
    const shore = x => th.water ? clamp((x - (x1 - 175)) / 70, 0, 1) : 0; // pantai turun ke laut di sisi timur
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cell, z = z0 + j * cell, d = dist(x, z), s = d > 22 ? shore(x) * clamp((d - 22) / 30, 0, 1) : 0; hs.push(H(x, z) * (1 - s) - s * 14 - 1.3 * clamp((18 - d) / 6, 0, 1) - .02); }
    const at = (i, j) => [x0 + i * cell, hs[j * (nx + 1) + i], z0 + j * cell];
    if (!hd) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      c.set(th.ground[(Math.floor(i / 3) * 7 + Math.floor(j / 3) * 5) % 3]);
      for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(...at(i + a, j + b)); nor.push(0, 1, 0); col.push(c.r, c.g, c.b); }
    }
    if (!hd) world.add(new T3.Mesh(geom(pos, nor, col), lit));
    // Jalan
    const L = [-17, -13, -7.9, -7, -3.5, -.16, .16, 3.5, 7, 7.9, 13, 17], up = (j, b) => b === 0 || b === 11 ? -.5 : j < 2 || j > 8 ? .03 : .06;
    if (!hd) world.add(strip(T, L, (i, j) => j < 2 || j > 8 ? th.verge : j === 2 || j === 8 ? th.curb[(i >> 1) % 2] : j === 5 ? (i >> 1) % 2 ? th.line : th.road : th.road, up));
    // Garis start kotak-kotak, papan turbo, dan polisi tidur
    const marks = [], arrows = hd ? [] : marks;
    const put = (s, lat, w, d, color, h = .1, y = .09) => { const p = T.at(s, lat); marks.push(['box', color, p.x, H(p.x, p.z) + y, p.z, w, h, d, 0, p.a]); };
    for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) put(j - 1, -6.5 + i, 1, 1, (i + j) % 2 ? '#fff' : '#22242c', .04, .08);
    for (const p of T.pads) if (p.k === 'turbo') { put(p.s, p.lat, 4.2, 4, '#1f4fd0', .06); for (const e of [-1.2, 0, 1.2]) for (const s of [-1, 1]) { const q = T.at(p.s + e, p.lat + s * .75); arrows.push(['box', '#ffe14a', q.x, H(q.x, q.z) + .16, q.z, 1.8, .06, .5, 0, q.a - s * .6]); } }
      else { for (let i = 0; i < 7; i++) { const q = T.at(p.s, -3 + i); marks.push(['box', i % 2 ? '#22242c' : '#ffc93c', q.x, H(q.x, q.z) + .22, q.z, 1.02, .5, 2.6, -.2, q.a, 0]); } }
    // Pagar
    const post = Math.round(T.n / 2);
    if (!hd) for (let i = 0; i < post; i++) for (const s of [-1, 1]) {
      const a = T.at(i * T.len / post, s * 15), b = T.at((i + 1) * T.len / post, s * 15), len = Math.hypot(b.x - a.x, b.z - a.z), ry = Math.atan2(b.x - a.x, b.z - a.z), y = H(a.x, a.z), y2 = H(b.x, b.z);
      marks.push(['box', th.fence, a.x, y + .55, a.z, .24, 1.2, .24, 0, ry], ['box', name === 'permen' && i % 2 ? '#ff5fa2' : th.fence, (a.x + b.x) / 2, (y + y2) / 2 + .85, (a.z + b.z) / 2, .12, .26, len, Math.atan2(y - y2, len), ry]);
    }
    const mm = mesh(marks); mm.receiveShadow = hd; world.add(mm); if (hd && arrows.length) world.add(mesh(arrows, HD.kit.mats.shine)); gate(T);
    // Benda-benda, tiap jenis satu perintah gambar
    const place = (parts, count, min, glow, spot) => {
      const im = new T3.InstancedMesh(bake(parts.map(p => [LITE[p[0]] || p[0], ...p.slice(1)])), glow ? glowMat : lit, count), o = dummy(); let n = 0;
      for (let k = 0; k < count * 12 && n < count; k++) {
        const q = spot(n, k); if (!q || (min && dist(q.x, q.z) < min)) continue;
        const s = q.s || 1; o.position.set(q.x, H(q.x, q.z) - .1, q.z); o.rotation.set(0, q.a, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(n++, o.matrix);
      }
      im.count = n; im.computeBoundingSphere(); world.add(im);
    };
    const P = hd ? { near: [], mid: [], far: [] } : PROPS[name], taken = [];
    const free = (x, z, r) => { if (taken.some(t => (t[0] - x) ** 2 + (t[1] - z) ** 2 < (t[2] + r) ** 2)) return false; taken.push([x, z, r]); return true; };
    P.near.forEach(([parts, count, , glow], m) => place(parts, count, 14.5, glow, n => { const s = (n + m / P.near.length) * T.len / count, side = n % 2 ? 1 : -1, q = T.at(s, side * 16.2); return { x: q.x, z: q.z, a: q.a + (side > 0 ? Math.PI / 2 : -Math.PI / 2) + (P.near.length > 1 ? 0 : R()) }; }));
    P.mid.slice().sort((a, b) => (b[2] || 0) - (a[2] || 0)).forEach(([parts, count, min = 18.5, glow]) => place(parts, count, min, glow, () => {
      const side = R() < .5 ? 1 : -1, big = min > 18.5, q = T.at(R() * T.len, side * (min + R() * (big ? 10 : 34))); if (shore(q.x) > .1 || !free(q.x, q.z, big ? 5.2 : 2.4)) return null;
      return { x: q.x, z: q.z, a: big ? q.a + (side > 0 ? Math.PI / 2 : -Math.PI / 2) : R() * 6.3, s: big ? 1 : .8 + R() * .5 };
    }));
    P.far.forEach(([parts, count]) => place(parts, count, 40, false, () => { const x = x0 + 12 + R() * (x1 - x0 - 24), z = z0 + 12 + R() * (z1 - z0 - 24); return shore(x) > .05 ? null : { x, z, a: R() * 6.3, s: 1 + R() * .7 }; }));
    if (!hd) horizon(name, R, (x0 + x1) / 2, (z0 + z1) / 2, x1);
    if (!hd) landmark(name, T, dist);
    // Kotak item
    boxes = T.boxes.map(b => { const m = new T3.Mesh(geos().box, hd ? boxHd() : boxMat); m.castShadow = hd; m.position.set(b.x, H(b.x, b.z) + 1.1, b.z); m.scale.setScalar(1.35); world.add(m); return m; });
    // Benda diam tidak perlu dihitung ulang tiap frame
    world.updateMatrixWorld(true);
    map2d = null;
  }
  function horizon(name, R, cx, cz, x1) {
    const parts = [];
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2, d = 330 + R() * 40, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, h = 50 + R() * 70;
      if (th.water && Math.cos(a) > .25) continue;
      parts.push(['cone', th.far, x, h / 2 - 12, z, 150 + R() * 60, h, 150 + R() * 60]);
      if (name === 'salju' || h > 105) parts.push(['cone', '#ffffff', x, h - 12 - h * .13, z, 48, h * .28, 48]);
    }
    const m = mesh(parts, farMat); world.add(m);
    const cl = []; for (let i = 0; i < 14; i++) { const a = R() * 6.3, d = 200 + R() * 120, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = 95 + R() * 50; for (let k = 0; k < 4; k++) cl.push(['low', '#ffffff', x + (k - 1.5) * 13, y + (k % 2) * 4, z + R() * 6, 24, 11 + (k % 3) * 3, 16]); }
    if (!th.glow) { const m2 = mesh(cl, cloudMat); world.add(m2); }
    else { // bintang dan bulan
      const st = []; for (let i = 0; i < 90; i++) { const a = R() * 6.3, e = .25 + R() * 1.1, r = 400; st.push(['box', '#fff6cf', cx + Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, cz + Math.sin(a) * Math.cos(e) * r, 1.6, 1.6, 1.6]); }
      st.push(['ball', '#fff3c4', cx - 120, 190, cz - 330, 46, 46, 46]); world.add(mesh(st, farMat));
    }
    if (name === 'pantai') world.add(mesh([['ball', '#fff0a8', cx + 330, 48, cz - 120, 74, 74, 74]], farMat));
    if (th.water) { seaMat = new T3.MeshLambertMaterial({ color: th.water }); const s = new T3.Mesh(new T3.PlaneGeometry(700, 1100).rotateX(-Math.PI / 2), seaMat); s.position.set(x1 + 260, -6.5, cz); world.add(s);
      const b = []; for (let i = 0; i < 5; i++) { const x = x1 - 25 + R() * 60, z = cz - 200 + i * 95; b.push(['ball', ['#e8402c', '#2a78d6', '#ffc93c'][i % 3], x, -6, z, 5, 3, 13], ['cyl', '#6b4a34', x, -1, z, .3, 9, .3], ['pyr', '#fff', x, -.5, z + 1.6, .3, 7, 5]); } world.add(mesh(b)); }
    if (th.snow) snowfall(R);
  }
  let _bx; const boxHd = () => _bx || (_bx = new T3.MeshPhysicalMaterial({ map: boxMat.map, emissiveMap: boxMat.map, emissive: '#ffffff', emissiveIntensity: .1, envMapIntensity: .55, roughness: .35, clearcoat: .6, clearcoatRoughness: .05 }));
  function snowfall(R) { const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = (R() - .5) * 60; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); snow = new T3.Points(g, new T3.PointsMaterial({ color: '#fff', size: hd ? .4 : .28, fog: false, ...(hd ? { map: HD.kit.mats.soft, transparent: true, depthWrite: false } : {}) })); snow.frustumCulled = false; world.add(snow); }
  function landmark(name, T, dist) {
    let best = null; for (const p of [[60, 0], [55, -60], [150, -90], [-60, -40], [-60, 0], [-160, -30], [120, -40], [-230, 60], [240, -100], [-100, -20]]) { const d = dist(...p); if (d > 26 && (!best || d < best.d)) best = { x: p[0], z: p[1], d }; }
    if (!best) return; const g = new T3.Group(); g.position.set(best.x, H(best.x, best.z) - .3, best.z); world.add(g);
    if (name === 'malam') { // bianglala
      g.add(mesh([['box', '#e0457b', -3, 9, 0, .8, 20, .8, 0, 0, -.28], ['box', '#e0457b', 3, 9, 0, .8, 20, .8, 0, 0, .28]]));
      const w = mesh([['tor', '#ffd35c', 0, 0, 0, 26, 26, 6], ...[0, 1, 2, 3, 4, 5].map(i => ['box', '#fff3c4', 0, 0, 0, .3, 26, .3, 0, 0, i * Math.PI / 6]), ...Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return ['ball', ['#ff5f6d', '#35d0c0', '#ffd35c', '#b98cff'][i % 4], Math.cos(a) * 13, Math.sin(a) * 13, 1, 3, 3, 3]; })], glowMat); w.position.y = 18; g.add(w); spin.push([w, 'z', .25]);
    } else if (name === 'salju') g.add(mesh([['box', '#a8714a', 0, 4, 0, 12, 8, 9], ['pyr', '#fbfdff', 0, 11, 0, 15, 6, 12], ['box', '#ffd35c', -3, 4, 4.6, 2, 2, .2], ['box', '#ffd35c', 3, 4, 4.6, 2, 2, .2], ['box', '#e8402c', 0, 2, 4.6, 2.4, 4, .2], ['box', '#8a8f9c', 4, 12, -2, 1.6, 6, 1.6]]));
    else if (name === 'permen') { g.add(mesh([['cyl', '#ffb3d4', 0, 5, 0, 12, 10, 12], ['cyl', '#fff', 0, 10.4, 0, 12.6, 1, 12.6], ['cyl', '#ff8fc0', 0, 14, 0, 9, 7, 9], ['cyl', '#fff', 0, 17.8, 0, 9.6, 1, 9.6], ['cyl', '#ffb3d4', 0, 21, 0, 6, 6, 6], ['cone', '#35c8c0', 0, 27, 0, 8, 7, 8], ['ball', '#e2321f', 0, 31, 0, 2, 2, 2], ...Array.from({ length: 10 }, (_, i) => ['ball', ['#ffe066', '#7fd8ff', '#ff5fa2'][i % 3], Math.cos(i * .63) * 6, 10.9, Math.sin(i * .63) * 6, 1.3, 1.3, 1.3])])); }
    else if (name === 'pantai') g.add(mesh([...[0, 1, 2, 3, 4].map(i => ['cyl', i % 2 ? '#fff' : '#ff5d73', 0, 2.5 + i * 5, 0, 7 - i * .8, 5, 7 - i * .8]), ['cyl', '#22405a', 0, 25.4, 0, 5, .8, 5], ['cyl', '#fff2a0', 0, 27.2, 0, 2.8, 3, 2.8], ['cone', '#ff5d73', 0, 30, 0, 4.4, 2.6, 4.4]]));
    else { g.add(mesh([['cyl', '#f4ead2', 0, 5, 0, 5, 10, 5], ['cone', '#c8502c', 0, 12, 0, 7.5, 4.4, 7.5]])); const w = mesh([...[0, 1, 2, 3].map(i => ['box', i % 2 ? '#fff' : '#e8402c', Math.cos(i * Math.PI / 2) * 4, Math.sin(i * Math.PI / 2) * 4, 0, i % 2 ? 1.6 : 7, i % 2 ? 7 : 1.6, .2]), ['ball', '#ffc93c', 0, 0, .2, 1.4, 1.4, 1]]); w.position.set(0, 9, 3.2); g.add(w); spin.push([w, 'z', .7]); }
  }
  function gate(T) {
    const p = T.at(3), g = new T3.Group(); g.position.set(p.x, H(p.x, p.z), p.z); g.rotation.y = p.a + Math.PI; world.add(g);
    g.add(mesh(hd ? [['box', '#22242c', 0, 7, -.1, 17.8, 2.4, .3]] : [['cyl', th.curb[0], -15.6, 4, 0, 1, 8, 1], ['cyl', th.curb[0], 15.6, 4, 0, 1, 8, 1], ['ball', '#ffc93c', -15.6, 8.4, 0, 1.6, 1.6, 1.6], ['ball', '#ffc93c', 15.6, 8.4, 0, 1.6, 1.6, 1.6], ['box', '#22242c', 0, 7, -.1, 31, 2.5, .3]]));
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = th.curb[0]; x.fillRect(0, 0, 1024, 128); for (let i = 0; i < 64; i++) for (const y of [0, 112]) { x.fillStyle = (i + (y ? 1 : 0)) % 2 ? '#fff' : '#22242c'; x.fillRect(i * 16, y, 16, 16); }
    x.fillStyle = '#fff'; x.font = '400 70px "Bowlby One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TRACKS[cur].name.toUpperCase(), 512, 67, 960);
    const t = new T3.CanvasTexture(cv); t.colorSpace = T3.SRGBColorSpace;
    for (const [z, ry] of [[.1, 0], [-.3, Math.PI]]) { const m = new T3.Mesh(new T3.PlaneGeometry(17.6, 2.2), new T3.MeshBasicMaterial({ map: t })); m.position.set(0, 7, z); m.rotation.y = ry; g.add(m); }
  }

  /* ---------- Percikan: satu perintah gambar untuk semuanya ---------- */
  const MAXP = 150; let bits, pool = [], pi = 0;
  function spark(x, y, z, color, o = {}) {
    const p = pool[pi = (pi + 1) % MAXP], s = o.spread ?? 3;
    Object.assign(p, { x, y, z, vx: (Math.random() - .5) * s + (o.vx || 0), vy: Math.random() * (o.up ?? 3), vz: (Math.random() - .5) * s + (o.vz || 0), life: o.life || .5, max: o.life || .5, size: o.size || .22, g: o.g ?? 9 }); p.c.set(color); p.dirty = true;
  }
  const burst = (x, z, colors, n, o) => { const y = H(x, z) + 1; for (let i = 0; i < n; i++) spark(x, y, z, colors[i % colors.length], o); };
  const _o = { m: null };
  function bitsStep(dt) {
    const o = _o.m || (_o.m = dummy()); let col = false;
    pool.forEach((p, i) => {
      if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      const s = p.life > 0 ? p.size * (p.life / p.max) : 0; o.position.set(p.x, p.y, p.z); if (hd) o.quaternion.copy(cam.quaternion); else o.rotation.set(p.x, p.y, 0); o.scale.setScalar(s); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
      if (p.dirty) { bits.setColorAt(i, p.c); p.dirty = false; col = true; }
    });
    bits.instanceMatrix.needsUpdate = true; if (col) bits.instanceColor.needsUpdate = true;
  }

  /* ---------- Item di jalan ---------- */
  const HAZ = {
    pisang: () => mesh([0, 1, 2, 3].map(i => { const a = i * Math.PI / 2; return ['ball', '#ffd92e', Math.sin(a) * .5, .2, Math.cos(a) * .5, .36, .2, 1.1, .35, a]; }).concat([['cyl', '#fff3b0', 0, .5, 0, .26, .6, .26], ['ball', '#7a5a1a', 0, .85, 0, .16, .16, .16]])),
    sandal: () => mesh([['ball', '#2f7fd0', 0, .8, 0, .9, .2, 1.8], ['ball', '#fff', 0, .88, 0, .78, .14, 1.62], ['box', '#e8402c', -.2, 1.02, .3, .12, .12, .8, 0, -.5], ['box', '#e8402c', .2, 1.02, .3, .12, .12, .8, 0, .5]]),
    angsa: () => mesh([['ball', '#fff', 0, 1.6, 0, 1.5, 1.2, 2.3], ['cyl', '#fff', 0, 2.5, .9, .36, 1.5, .36, .3], ['ball', '#fff', 0, 3.2, 1.15, .62, .56, .7], ['cone', '#ff8b24', 0, 3.15, 1.7, .3, .7, .3, Math.PI / 2], ['ball', '#22161c', -.25, 3.3, 1.35, .13, .13, .13], ['ball', '#22161c', .25, 3.3, 1.35, .13, .13, .13], ['box', '#e2321f', -.2, 3.46, 1.4, .3, .08, .1, 0, 0, -.5], ['box', '#e2321f', .2, 3.46, 1.4, .3, .08, .1, 0, 0, .5], ['ball', '#eef2f8', -1.2, 1.9, -.1, 1.9, .2, 1.1, 0, 0, -.35], ['ball', '#eef2f8', 1.2, 1.9, -.1, 1.9, .2, 1.1, 0, 0, .35], ['cone', '#fff', 0, 1.8, -1.2, .8, 1, .3, -1.9]])
  };

  /* ---------- Siapkan layar ---------- */
  let boxMat, bitMat, farMat, cloudMat, glowMat, canvas, karts = new Map(), hazM = new Map(), pr = 1.5, slow = 0, seen = 0, map2d = null;
  function init(cv) {
    canvas = cv; if (!T3) return false;
    try { renderer = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return false; }
    pr = Math.min(window.devicePixelRatio || 1, 1.75);
    scene = new T3.Scene(); cam = new T3.PerspectiveCamera(60, 1, .5, 900);
    lit = litLo = new T3.MeshLambertMaterial({ vertexColors: true }); plain = new T3.MeshBasicMaterial({ vertexColors: true }); glowMat = new T3.MeshLambertMaterial({ vertexColors: true, emissive: '#8a6f52' });
    farMat = new T3.MeshBasicMaterial({ vertexColors: true, fog: false }); cloudMat = new T3.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: .85 });
    const q = document.createElement('canvas'); q.width = q.height = 128; const x = q.getContext('2d');
    x.fillStyle = '#ffb01f'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ff5f8f'; x.fillRect(52, 0, 24, 128); x.fillRect(0, 52, 128, 24); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(5, 5, 118, 118);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 36, 0, 7); x.fill(); x.fillStyle = '#2f3fa0'; x.font = '900 58px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 68);
    const bt = new T3.CanvasTexture(q); bt.colorSpace = T3.SRGBColorSpace; boxMat = new T3.MeshBasicMaterial({ map: bt });
    const sg = new T3.SphereGeometry(520, 20, 14); sg.setAttribute('color', new T3.BufferAttribute(new Float32Array(sg.attributes.position.count * 3), 3));
    sky = new T3.Mesh(sg, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
    sunL = new T3.DirectionalLight('#fff', 1.8); sunL.position.set(60, 110, 40); ambL = new T3.HemisphereLight('#fff', '#888', 1.5); scene.add(sunL, ambL);
    bits = new T3.InstancedMesh(geos().box, bitMat = new T3.MeshBasicMaterial(), MAXP); bits.frustumCulled = false; pool = Array.from({ length: MAXP }, () => ({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0, g: 0, c: new T3.Color('#fff'), dirty: true }));
    scene.add(bits); return ready = true;
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); }
    cam.aspect = w / h;
  }
  // Kalau HP kewalahan, ketajaman diturunkan supaya gerakan tetap mulus.
  function adapt(dt) {
    if (document.hidden || !document.hasFocus()) { seen = 0; slow = 1 / 60; return; } // jendela di belakang memang diperlambat browser
    if (dt > .2 || ++seen < 40) return; slow = slow * .95 + dt * .05;
    if (slow <= 1 / 45) return; slow = 1 / 60; seen = 0;
    if (pr > (hd ? 1 : .8)) return void (pr = Math.max(hd ? 1 : .8, pr * .82));
    if (hd) { HD.ease(); if (auto) drop = STEPS[STEPS.indexOf(grade) + 1]; pr = Math.max(.7, pr * .85); }
  }
  const lens = f => { cam.fov = cam.aspect > 1 ? f : clamp(2 * Math.atan(Math.tan(f * Math.PI / 360) * .82 / cam.aspect) * 180 / Math.PI, f, 92); cam.updateProjectionMatrix(); };
  function tag(name, me) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 56; const x = c.getContext('2d'); x.font = '800 32px "Nunito Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = '#1b2340'; x.strokeText(name, 128, 28, 240); x.fillStyle = '#fff'; x.fillText(name, 128, 28, 240);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthWrite: false, fog: false })); s.scale.set(4.6, 1, 1); s.position.y = 3.9; s.visible = !me; return s;
  }
  /* Kualitas gambar. mode 'auto' mulai dari tebakan menurut perangkat, lalu turun sendiri kalau ternyata berat. */
  function guess() { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; if (/swiftshader|llvmpipe|software|basic render/i.test(n) || !renderer.capabilities.isWebGL2) return 'ringan'; const phone = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4, core = navigator.hardwareConcurrency || 4; return phone ? mem < 4 || core < 6 ? 'ringan' : 'sedang' : core < 4 ? 'sedang' : 'tinggi'; }
  function quality(mode, last, cb) { auto = !STEPS.includes(mode); onDrop = cb; use(auto ? STEPS.includes(last) ? last : guess() : mode); return grade; }
  function use(g) { drop = null; if (typeof HD === 'undefined') g = 'ringan'; if (g === grade && cur >= 0) return; grade = g; pr = Math.min(window.devicePixelRatio || 1, g === 'tinggi' ? 1.75 : g === 'sedang' ? 1.25 : 1.75); slow = 1 / 60; seen = 0; if (cur >= 0) { const n = cur; clear(); cur = -1; setTrack(n); } }
  const settle = () => { if (drop) { const g = drop; use(g); if (onDrop) onDrop(g); } };
  const freeHaz = m => { scene.remove(m); m.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); };
  const freeKart = k => { scene.remove(k.g); k.g.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else if (o.geometry && ![_sg, _fg, _pg].includes(o.geometry) && !o.geometry.userData.keep) o.geometry.dispose(); }); };
  function clear() { karts.forEach(freeKart); karts.clear(); hazM.forEach(freeHaz); hazM.clear(); }

  // Gambar kecil tiap karakter dan mobil untuk tombol pilihan.
  function thumbs(px = 144) {
    if (!ready) return { chars: [], cars: [] };
    const sc = new T3.Scene(), cm = new T3.PerspectiveCamera(30, 1, .1, 50), sun = new T3.DirectionalLight('#fff', 1.9); sun.position.set(3, 6, 5); sc.add(sun, new T3.HemisphereLight('#fff', '#b0a0c0', hd ? .7 : 1.8)); if (hd) { sun.intensity = 2.6; sc.environment = scene.environment; }
    renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.setClearColor('#000', 0);
    const snap = (obj, eye, look) => { sc.add(obj); cm.position.set(...eye); cm.lookAt(...look); renderer.render(sc, cm); const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(canvas, 0, 0, px, px); sc.remove(obj); return c.toDataURL(); };
    const chars = hd ? PEOPLE.map((_, i) => { const m = HD.person(i, HD.level.fur[0]); return snap(m, i === 3 ? [1.2, 1.9, 5] : [1.1, 1.75, 4.1], [0, i === 3 ? 1.3 : 1.12, 0]); }) : PEOPLE.map(f => { const m = mesh(f()), u = snap(m, [1.1, 1.75, 4], [0, 1.16, 0]); m.geometry.dispose(); return u; });
    const cars = CARGO.map((_, i) => { const k = buildKart(0, i); k.who.visible = k.shade.visible = false; const u = snap(k.g, [4.6, 3.3, 7], [0, 1.15, 0]); freeKart(k); return u; });
    return { chars, cars };
  }

  /* ---------- Menu: memamerkan karakter dan mobil pilihan ---------- */
  function menu(char, car, t, dt, side) {
    if (!ready || cur < 0) return; settle(); size(); clear();
    const key = char + '-' + car; if (key !== showKey) { if (show) freeKart(show); show = buildKart(char, car); scene.add(show.g); showKey = key; show.pop = 0; }
    const p = curT.at(-7), y = H(p.x, p.z) + .06; show.pop = Math.min(1, show.pop + dt * 3.5);
    show.g.position.set(p.x, y + Math.sin(show.pop * Math.PI) * .7, p.z); show.g.rotation.y = p.a + .5 + t * .6; show.body.position.y = Math.sin(t * 9) * .015; show.who.rotation.z = Math.sin(t * 3) * .06;
    show.wheels.forEach(w => { w.m.rotation.x = t * 6; });
    const a = p.a + .35, d = side ? 7.4 : 9.4; cam.position.set(p.x + Math.sin(a) * d, y + 2.7, p.z + Math.cos(a) * d); lens(42);
    cam.lookAt(p.x, y + 1.35, p.z);
    // Geser pusat gambar supaya mobil tidak tertutup panel menu.
    const w = canvas.clientWidth, h = canvas.clientHeight; if (side) cam.setViewOffset(w, h, w * .22, 0, w, h); else cam.setViewOffset(w, h, 0, h * .27, w, h);
    if (hd) HD.tick(t, p.x, y, p.z, p.a, cam);
    common(t, dt, null);
  }

  /* ---------- Balapan ---------- */
  let cx = 0, cy = 0, cz = 0, ca = 0, cf = 62, fresh = true, shake = 0;
  function start(list, me) { if (!ready) return; settle(); if (show) { freeKart(show); show = null; showKey = ''; } clear(); cam.clearViewOffset(); fresh = true; for (const p of list) { const k = buildKart(p.char, p.car, p.id === me); k.g.add(k.tag = tag(p.name, p.id === me)); scene.add(k.g); karts.set(p.id, k); } if (hd) warm(); }
  // Siapkan semua bahan sebelum lampu start, supaya tidak ada sentakan saat benda pertama kali terlihat.
  let warmed = '';
  function warm() { const key = grade + cur; if (warmed === key) return; warmed = key; const t = ['pisang', 'sandal', 'angsa'].map(k => HD.thing(k)); scene.add(...t); const all = []; scene.traverse(o => { if (o.frustumCulled) { all.push(o); o.frustumCulled = false; } }); karts.forEach(k => k.flame.forEach(f => { f.visible = true; })); renderer.render(scene, cam); all.forEach(o => { o.frustumCulled = true; }); t.forEach(o => scene.remove(o)); }
  function common(t, dt, me, time) {
    boxes.forEach((m, i) => { m.rotation.set(t * 1.1, t * 1.7 + i, 0); const off = me && (me.got[i] || 0) > time; m.visible = !off; });
    for (const [m, ax, v] of spin) m.rotation[ax] += v * dt;
    if (snow) { const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { p.setY(i, mod(p.getY(i) - dt * 5 + 30, 60) - 30); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * .8); } p.needsUpdate = true; snow.position.copy(cam.position); }
    sky.position.set(cam.position.x, 0, cam.position.z); bitsStep(dt); renderer.render(scene, cam); adapt(dt);
  }
  function frame(race, me, al, t, dt, orbit) {
    if (!ready) return; size();
    const mix = (a, b) => a + (b - a) * al;
    for (const k of race.karts) {
      const o = karts.get(k.id); if (!o) continue;
      const x = mix(k.px, k.x), z = mix(k.pz, k.z), a = k.pa + wrap(k.a - k.pa) * al, h = Math.max(0, mix(k.ph, k.h)), y = H(x, z) + .06, sn = Math.sin(a), cs = Math.cos(a);
      o.g.position.set(x, y, z); o.g.rotation.y = a; o.x = x; o.z = z; o.a = a; o.h = h;
      const pitch = (H(x - sn * 1.2, z - cs * 1.2) - H(x + sn * 1.2, z + cs * 1.2)) / 2.4, bank = (H(x - cs, z + sn) - H(x + cs, z - sn)) / 2;
      o.tilt.rotation.set(pitch - clamp(k.vh * .03, -.2, .2) * (h > .3 ? 1 : 0), 0, -bank * .8); o.tilt.position.y = h;
      o.yaw += ((k.drift ? -k.drift * .42 : -k.steer * .1) - o.yaw) * Math.min(1, dt * 10); o.roll += ((k.drift * .1 + k.steer * .07) - o.roll) * Math.min(1, dt * 9);
      const sp = k.spin > 0 ? (1.1 - k.spin) / 1.1 * Math.PI * 4 : 0; o.body.rotation.set(k.boost > 0 ? -.07 : 0, o.yaw + sp, o.roll); o.body.position.y = Math.abs(k.v) > 2 ? Math.abs(Math.sin(t * 24 + k.id)) * (k.off ? .09 : .025) : 0;
      o.who.rotation.set(0, -k.steer * .3, -k.steer * .16); o.who.position.y = CARGO[k.car].seat[0] + (race.time < 0 || k.fin !== null ? Math.abs(Math.sin(t * 7 + k.id)) * .12 : 0);
      for (const w of o.wheels) { w.m.rotation.x += k.v * dt / w.r; w.h.rotation.y = w.front ? -k.steer * .42 : 0; }
      o.shade.scale.set(2.3 - h * .25, 1, 3.6 - h * .4); o.g.visible = !(k.inv > 0 && k.spin <= 0 && Math.sin(t * 40) > .3);
      o.flame.forEach(f => { f.visible = k.boost > 0; if (f.visible) f.scale.set(1, 1, .8 + Math.random() * .7); });
      const lv = race.constructor.level(k.charge), bx = x - sn * 1.2, bz = z - cs * 1.2;
      if (k.drift && Math.random() < .8) for (const s of [-1, 1]) spark(bx - cs * s * .9, y + .25, bz + sn * s * .9, lv === 2 ? '#ff7a1f' : lv === 1 ? '#4fc3ff' : '#e8e4dc', { life: .32, size: lv ? .26 : .18, up: lv ? 4 : 2 });
      if (k.off && k.v > 6 && Math.random() < .5) spark(bx, y + .2, bz, th.ground[1], { life: .5, size: .34, up: 4 });
      if (k.boost > 0 && Math.random() < .5) spark(bx, y + .6, bz, Math.random() < .5 ? '#ffd35c' : '#ff8b24', { life: .35, size: .24, g: 0 });
    }
    const live = new Set();
    for (const h of race.haz) {
      live.add(h.n); let m = hazM.get(h.n); if (!m) { m = hd ? HD.thing(h.k) : HAZ[h.k](); scene.add(m); hazM.set(h.n, m); }
      m.position.set(h.x, H(h.x, h.z) + .05 + (h.k === 'angsa' ? Math.abs(Math.sin(t * 14)) * .5 : 0), h.z); m.rotation.y = h.k === 'sandal' ? t * 16 : h.a + (h.k === 'angsa' ? Math.sin(t * 14) * .2 : 0);
    }
    hazM.forEach((m, n) => { if (!live.has(n)) { freeHaz(m); hazM.delete(n); } });
    const o = karts.get(me.id); if (!o) return;
    const gy = H(o.x, o.z);
    if (orbit) { const a = t * .35; cx = o.x + Math.sin(a) * 8.5; cz = o.z + Math.cos(a) * 8.5; cy = Math.max(H(cx, cz) + 1.5, gy + 3.4); ca = o.a; cam.position.set(cx, cy, cz); lens(52); cam.lookAt(o.x, gy + 1.4, o.z); const w = canvas.clientWidth, hh = canvas.clientHeight; if (w > 860) cam.setViewOffset(w, hh, w * .2, 0, w, hh); else cam.setViewOffset(w, hh, 0, hh * .3, w, hh); }
    else {
      const intro = race.time < -1.6 ? (-1.6 - race.time) / 2.2 : 0, want = o.a - me.drift * .16;
      if (fresh) { ca = want; cy = gy; fresh = false; }
      ca = wrap(ca + wrap(want - ca) * Math.min(1, dt * 6.5)); cy += (gy + o.h * .45 - cy) * Math.min(1, dt * 9);
      const a = ca + intro * intro * 2.6, d = 7.2 + (me.boost > 0 ? .9 : 0) - intro * 1.5; shake = Math.max(0, shake - dt * 2.4);
      cam.position.set(o.x - Math.sin(a) * d + (Math.random() - .5) * shake * .5, Math.max(cy + 3.7 - intro, H(o.x - Math.sin(a) * d, o.z - Math.cos(a) * d) + 1.3) + (Math.random() - .5) * shake * .5, o.z - Math.cos(a) * d);
      cf += ((me.boost > 0 ? 76 : 62) - cf) * Math.min(1, dt * 5); lens(cf); cam.lookAt(o.x + Math.sin(ca) * 4.5 * (1 - intro), cy + 1.55, o.z + Math.cos(ca) * 4.5 * (1 - intro));
    }
    // Lawan yang persis di depan kamera disembunyikan supaya jalan tetap terlihat.
    for (const k of race.karts) { const q = karts.get(k.id); if (!q || k === me) continue; const d = Math.hypot(q.x - cam.position.x, q.z - cam.position.z); if (d < 4.4 && !orbit) q.g.visible = false; q.tag.visible = d > 8; }
    if (hd) HD.tick(t, o.x, gy, o.z, o.a, cam);
    common(t, dt, me, race.time);
  }
  // Efek dari kejadian balapan.
  function fx(e, mine) {
    const o = karts.get(e.id); if (!o || o.x === undefined) return;
    if (e.k === 'kotak') burst(o.x, o.z, ['#ffb01f', '#ff5f8f', '#fff'], 10, { spread: 9, up: 7, life: .6, size: .3 });
    else if (e.k === 'hit') { burst(o.x, o.z, ['#ffe14a', '#fff', '#ff5f6d'], 16, { spread: 11, up: 8, life: .7, size: .34 }); if (mine) shake = 1; }
    else if (e.k === 'use' && e.it === 'telolet') { for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; spark(o.x, H(o.x, o.z) + 1, o.z, i % 2 ? '#35d0c0' : '#ffe14a', { vx: Math.sin(a) * 26, vz: Math.cos(a) * 26, spread: 0, up: 1, g: 0, life: .6, size: .5 }); } }
    else if (e.k === 'fin') burst(o.x, o.z, ['#ff5f8f', '#ffe14a', '#4fc3ff', '#7be08a'], 40, { spread: 14, up: 13, life: 1.6, size: .34 });
    else if (e.k === 'mendarat') burst(o.x, o.z, ['#e8e4dc'], 6, { spread: 6, up: 2, life: .4 });
  }
  // Peta kecil
  function minimap(cv, race, me, colors) {
    const x = cv.getContext('2d'), S = cv.width, T = race.track;
    if (!map2d || map2d.T !== T) { const xs = T.pt.map(p => p.x), zs = T.pt.map(p => p.z), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), f = (S - 30) / Math.max(b - a, d - c); map2d = { T, f, ox: S / 2 - (a + b) / 2 * f, oz: S / 2 - (c + d) / 2 * f }; }
    const X = p => p.x * map2d.f + map2d.ox, Z = p => p.z * map2d.f + map2d.oz;
    x.clearRect(0, 0, S, S); x.beginPath(); T.pt.forEach((p, i) => i % 3 ? 0 : x.lineTo(X(p), Z(p))); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = '#1b2340'; x.lineWidth = 15; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 8; x.stroke();
    x.fillStyle = '#e8402c'; x.fillRect(X(T.pt[0]) - 8, Z(T.pt[0]) - 2, 16, 4);
    for (const k of race.karts.slice().sort((a, b) => (a === me) - (b === me))) { x.beginPath(); x.arc(X(k), Z(k), k === me ? 10 : 7, 0, 7); x.fillStyle = colors[k.car]; x.fill(); x.lineWidth = k === me ? 4 : 2; x.strokeStyle = k === me ? '#ffe14a' : '#1b2340'; x.stroke(); }
  }
  return { init, quality, thumbs, setTrack, menu, start, frame, fx, minimap, THEME, stats: () => ({ ...renderer.info.render, pr, slow, grade, drop }) };
})();
