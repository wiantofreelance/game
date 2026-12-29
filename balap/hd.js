/* Tampilan realistis: cat mengilap, bulu, bayangan matahari, dan map bertekstur. Semua tekstur dibuat saat dimuat,
   jadi tidak ada berkas gambar yang perlu diunduh. Dipakai oleh scene.js untuk map yang sudah punya versi ini. */
const HD = (() => {
  'use strict';
  const T3 = window.THREE, { rng, clamp } = BALAP, TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const V = (x, y, z) => new T3.Vector3(x, y, z), C = c => new T3.Color(c);
  const mats = {}, level = { q: 'tinggi', detail: 1 }; // detail: kehalusan bentuk
  let R = null, ready = false, sky = null, spot = null, look = null, eased = false, sun = null, hemi = null, time = { value: 0 }, near = [], protos = {};

  /* ---------- Tekstur ---------- */
  // Derau yang tepinya menyambung.
  function fbm(n, base, oct, seed) {
    const r = rng(seed), out = new Float32Array(n * n); let amp = 1, sum = 0;
    for (let o = 0, g = base; o < oct; o++, g *= 2, amp *= .5) {
      const q = Float32Array.from({ length: g * g }, r); sum += amp;
      for (let y = 0; y < n; y++) {
        const fy = y / n * g, y0 = fy | 0, y1 = (y0 + 1) % g, ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
        for (let x = 0; x < n; x++) { const fx = x / n * g, x0 = fx | 0, x1 = (x0 + 1) % g, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), a = q[y0 * g + x0], b = q[y0 * g + x1], c = q[y1 * g + x0], d = q[y1 * g + x1]; out[y * n + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy); }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
  }
  function data(n, m, px, srgb, rep = true) {
    const t = new T3.DataTexture(px, n, m); t.colorSpace = srgb ? T3.SRGBColorSpace : T3.NoColorSpace; t.wrapS = t.wrapT = rep ? T3.RepeatWrapping : T3.ClampToEdgeWrapping;
    t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  function paint(n, fn) { const p = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const c = fn(i, i % n, i / n | 0); p[i * 4] = clamp(c[0], 0, 255); p[i * 4 + 1] = clamp(c[1], 0, 255); p[i * 4 + 2] = clamp(c[2], 0, 255); p[i * 4 + 3] = 255; } return data(n, n, p, true); }
  function bumps(n, h, k) { return (() => { const p = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * k, dy = (h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * k, l = 1 / Math.hypot(dx, dy, 1); p[i * 4] = (-dx * l * .5 + .5) * 255; p[i * 4 + 1] = (-dy * l * .5 + .5) * 255; p[i * 4 + 2] = (l * .5 + .5) * 255; p[i * 4 + 3] = 255; } return data(n, n, p, false); })(); }
  // Gambar dengan lubang transparan. Warna di bagian kosong diisi supaya tepinya tidak hitam.
  function cut(w, h, rgb, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
    const s = x.getImageData(0, 0, w, h).data, p = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const a = (y * w + i) * 4, b = ((h - 1 - y) * w + i) * 4, k = s[a + 3] < 20; for (let j = 0; j < 3; j++) p[b + j] = k ? rgb[j] : s[a + j]; p[b + 3] = s[a + 3]; }
    return data(w, h, p, true, false);
  }
  function sign(text, bg, fg, w = 512, h = 128) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = h * .04; x.strokeRect(h * .07, h * .07, w - h * .14, h - h * .14); x.fillStyle = fg; x.font = `400 ${h * .52}px "Bowlby One",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h * .53, w * .9); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return t; }

  /* ---------- Perakit bentuk ---------- */
  const mx = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T3.Matrix4().compose(V(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), V(sx, sy, sz));
  // Potongan: { g, m, c, u }. u = ukuran tekstur dalam meter, dihitung dari sisi benda.
  function merge(list) {
    const pos = [], nor = [], uv = [], col = [], v = V(), n = V(), nm = new T3.Matrix3(), c = C('#fff'), s = V();
    for (const { g, m = mx(), c: color = '#fff', u } of list) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, ix = g.index; nm.getNormalMatrix(m); c.set(color); s.setFromMatrixScale(m);
      for (let i = 0, q = ix ? ix.count : P.count; i < q; i++) {
        const k = ix ? ix.getX(i) : i; v.fromBufferAttribute(P, k); n.fromBufferAttribute(N, k);
        if (u) { const a = Math.abs(n.x), b = Math.abs(n.y), d = Math.abs(n.z); if (b >= a && b >= d) uv.push(v.x * s.x / u, v.z * s.z / u); else if (a > d) uv.push(v.z * s.z / u, v.y * s.y / u); else uv.push(v.x * s.x / u, v.y * s.y / u); }
        else uv.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0);
        v.applyMatrix4(m); pos.push(v.x, v.y, v.z); n.applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
        if (K) col.push(K.getX(k), K.getY(k), K.getZ(k)); else col.push(c.r, c.g, c.b);
      }
    }
    return geo(pos, nor, uv, col);
  }
  function geo(pos, nor, uv, col, ix) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); if (ix) { g.setIndex(ix); if (!nor) g.computeVertexNormals(); } return g; }
  const box = (w, h, d) => new T3.BoxGeometry(w, h, d), seg = n => Math.max(Math.min(n, 5), Math.round(n * level.detail)), ball = (r = .5, a = 24, b = 16) => new T3.SphereGeometry(r, seg(a), seg(b)), rod = (a, b, h, n = 12) => new T3.CylinderGeometry(a, b, h, n);
  const tube = (pts, r, n = 24, closed = false, k = 8, raw = false) => new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => V(...p)), closed), raw ? n : seg(n), r, raw ? k : seg(k), closed);
  function crease(g, lim = .75) { const P = g.attributes.position, N = [], map = new Map(), a = V(), b = V(), c = V(), key = i => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); const n = b.clone().cross(c); for (let k = 0; k < 3; k++) { N[i + k] = n; const q = key(i + k); if (!map.has(q)) map.set(q, []); map.get(q).push(n); } } const out = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const me = N[i], l = me.length() || 1; a.set(0, 0, 0); for (const n of map.get(key(i))) if (n.dot(me) > lim * l * n.length()) a.add(n); a.normalize().toArray(out, i * 3); } g.setAttribute('normal', new T3.BufferAttribute(out, 3)); return g; }
  // Kotak bersudut tumpul
  function soft(w, h, d, r) { const s = new T3.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, TAU); const g = new T3.ExtrudeGeometry(s, { depth: Math.max(.001, d - r), bevelEnabled: true, bevelSize: r * .5, bevelThickness: r * .5, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -(d - r) / 2); return crease(g); }
  const mesh = (g, m, cast = true) => { const o = new T3.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };

  /* ---------- Bahan ---------- */
  function wind(m, amp, key, thin = true) { // thin: kedua sisi daun mendapat cahaya yang sama
    m.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 wp = instanceMatrix[3].xyz; float hh = ${key}; float ww = sin(uT * 1.7 + wp.x * .21 + wp.z * .17) + .5 * sin(uT * 4.1 + wp.x * .9 + position.y); transformed.x += ww * hh * ${amp}; transformed.z += ww * hh * ${amp} * .6;
      #endif`); if (thin) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.customProgramCacheKey = () => 'w' + amp + key; return m;
  }
  let furMap = null;
  // Bulu: permukaan yang sama digambar berlapis, makin ke luar makin jarang.
  function furMat(len) {
    const m = new T3.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .7 });
    m.onBeforeCompile = s => {
      s.uniforms.uFur = { value: furMap }; s.uniforms.uLen = { value: len };
      s.vertexShader = 'attribute float layer; attribute vec2 fuv; varying float vL; varying vec2 vF; uniform float uLen;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * layer * uLen; transformed.y -= layer * layer * uLen * .45; transformed.z -= layer * layer * uLen * .3; vL = layer; vF = fuv;');
      s.fragmentShader = 'varying float vL; varying vec2 vF; uniform sampler2D uFur;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fh = texture2D(uFur, vF).r; if (vL > .01 && fh < vL) discard; diffuseColor.rgb *= mix(.72, 1.16, vL);');
    };
    m.customProgramCacheKey = () => 'fur' + len; return m;
  }
  function materials() {
    const S = o => new T3.MeshStandardMaterial(o), n = 256;
    const fine = fbm(n, 64, 2, 3), mid = fbm(n, 8, 5, 4), big = fbm(n, 3, 4, 5), r = rng(9);
    // Aspal: kerikil halus, noda, dan retakan tipis
    const grit = Float32Array.from({ length: n * n }, () => r()), asp = Float32Array.from(grit, (g, i) => g * .55 + fine[i] * .45);
    const asphalt = paint(n, i => { const crack = Math.abs(mid[i] - .5) < .006 ? -26 : 0, v = 104 + (asp[i] - .5) * 40 + (big[i] - .5) * 34 + crack * .7; return [v, v * .99, v * 1.01]; });
    const lawn = paint(n, (i, x, y) => { const g = mid[i] * .6 + grit[i] * .4, d = fine[(y * n + (x * 3 + y) % n)]; return [70 + g * 62 + d * 26, 104 + g * 66 + d * 30, 34 + g * 26]; });
    const plaster = paint(n, i => { const v = 226 + (mid[i] - .5) * 34 + (grit[i] - .5) * 12 - Math.max(0, .42 - big[i]) * 120; return [v, v * .99, v * .96]; });
    // Genteng: baris melengkung yang saling menumpuk
    const tileH = new Float32Array(n * n), tile = paint(n, (i, x, y) => { const row = y / 32 | 0, u = (x + (row % 2) * 16) % 32 / 32, v = y % 32 / 32, h = Math.sin(u * Math.PI) * .7 + (1 - v) * .5; tileH[i] = h; const k = ((x + (row % 2) * 16) / 32 | 0) * 7 + row * 13, w = .82 + (k * 37 % 17) / 60 + (mid[i] - .5) * .5, s = w * (.55 + h * .45) * (v > .9 ? .6 : 1); return [186 * s, 88 * s, 58 * s]; });
    const woodH = new Float32Array(n * n), wood = paint(n, (i, x, y) => { const g = Math.sin((x / n * 14 + mid[i] * 2.4) * TAU) * .5 + .5, plank = x % 64 < 2 ? .5 : 1, v = (.66 + g * .24 + (grit[i] - .5) * .12) * plank; woodH[i] = v; return [222 * v, 178 * v, 128 * v]; });
    const weave = Float32Array.from({ length: 64 * 64 }, (_, i) => { const x = i % 64, y = i / 64 | 0; return ((x >> 2) + (y >> 2)) % 2 ? Math.sin(x % 4 / 4 * Math.PI) : Math.sin(y % 4 / 4 * Math.PI); });
    // Helai bulu: titik-titik runcing dengan panjang acak
    { const k = 256, h = new Float32Array(k * k), q = rng(21); for (let a = 0; a < 5200; a++) { const cx = q() * k, cy = q() * k, top = .45 + q() * .6, rad = 2 + q() * 1.1; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y); if (d < rad) { const i = ((cy + y + k | 0) % k) * k + ((cx + x + k | 0) % k); h[i] = Math.max(h[i], top * (1 - d / rad * .85)); } } }
      const p = new Uint8Array(k * k * 4); h.forEach((v, i) => { p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = Math.min(1, v) * 255; p[i * 4 + 3] = 255; }); furMap = data(k, k, p, false); }
    const leaves = cut(256, 256, [70, 112, 40], (x, w) => { const q = rng(5); for (let i = 0; i < 230; i++) { const a = q() * TAU, d = Math.sqrt(q()) * w * .42, l = 15 + q() * 13, v = .62 + q() * .55; x.save(); x.translate(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d); x.rotate(q() * TAU); x.fillStyle = `rgb(${74 * v + 12 | 0},${122 * v | 0},${36 * v | 0})`; x.beginPath(); x.ellipse(0, 0, l, l * .42, 0, 0, TAU); x.fill(); x.strokeStyle = `rgba(190,215,130,.35)`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore(); } });
    const frond = cut(256, 128, [84, 126, 44], (x, w, h) => { const q = rng(6); x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const t = i / 46, px = 6 + t * (w - 30), len = h * .47 * Math.sin(Math.min(1, t * 1.5 + .22) * Math.PI * .62) * (1.12 - t * .62); for (const s of [-1, 1]) { const v = .75 + q() * .45; x.strokeStyle = `rgb(${88 * v | 0},${134 * v | 0},${44 * v | 0})`; x.lineWidth = 4.6 - t * 2; x.beginPath(); x.moveTo(px, h / 2); x.quadraticCurveTo(px + 13, h / 2 + s * len * .55, px + 26, h / 2 + s * len); x.stroke(); } } x.strokeStyle = '#a9a35c'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w - 12, h / 2); x.stroke(); });
    const blades = cut(256, 128, [86, 124, 42], (x, w, h) => { const q = rng(7); for (let i = 0; i < 84; i++) { const px = 10 + q() * (w - 20), t = h * (.4 + q() * .56), b = (q() - .5) * 44, v = .8 + q() * .35, g = x.createLinearGradient(0, h, 0, h - t); g.addColorStop(0, `rgb(${92 * v | 0},${126 * v | 0},${46 * v | 0})`); g.addColorStop(1, `rgb(${146 * v | 0},${178 * v | 0},${78 * v | 0})`); x.fillStyle = g; x.beginPath(); x.moveTo(px - 3.4, h); x.quadraticCurveTo(px + b * .2, h - t * .6, px + b, h - t); x.quadraticCurveTo(px + b * .2 + 4, h - t * .55, px + 3.4, h); x.fill(); } });
    const tread = new Float32Array(64 * 64); for (let i = 0; i < 4096; i++) { const x = i % 64, y = i / 64 | 0; tread[i] = (y + Math.abs(x - 32) / 2) % 16 < 4 || Math.abs(x - 32) < 2 ? 0 : 1; }
    const P = (c, o) => new T3.MeshPhysicalMaterial({ color: c, roughness: .32, metalness: .12, clearcoat: 1, clearcoatRoughness: .04, ...o });
    Object.assign(mats, {
      lit: S({ vertexColors: true, roughness: .42, metalness: .02 }),
      road: S({ map: asphalt, normalMap: bumps(n, asp, .8), vertexColors: true, roughness: .93 }), paint: S({ vertexColors: true, roughness: .72, map: plaster, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      lawn: S({ map: lawn, vertexColors: true, roughness: 1, envMapIntensity: .6 }), wall: S({ map: plaster, normalMap: bumps(n, mid, 1.5), vertexColors: true, roughness: .92 }),
      tile: S({ map: tile, normalMap: bumps(n, tileH, 2.6), roughness: .78, side: T3.DoubleSide }), wood: S({ map: wood, normalMap: bumps(n, woodH, 2), vertexColors: true, roughness: .8 }),
      pane: S({ color: '#24343c', roughness: .06, metalness: .55 }), leaf: wind(S({ map: leaves, vertexColors: true, alphaTest: .42, side: T3.DoubleSide, roughness: .75, envMapIntensity: .75 }), .035, 'max(0., position.y - 1.6) * .5'),
      frond: wind(S({ map: frond, vertexColors: true, alphaTest: .4, side: T3.DoubleSide, roughness: .6 }), .05, 'max(0., position.y - 5.) * .8'), blade: wind(S({ map: blades, alphaTest: .38, side: T3.DoubleSide, roughness: .9, envMapIntensity: .6 }), .11, 'uv.y * uv.y'),
      flag: wind(S({ side: T3.DoubleSide, roughness: .8 }), .16, 'max(0., position.x) * (1. + position.y * .1)', false), hill: new T3.MeshBasicMaterial({ vertexColors: true, fog: false }),
      pink: P('#f0508f'), pinkDeep: P('#c81f5c'), white: P('#f7f1ee', { metalness: 0 }), rose: P('#ff9cc0', { metalness: 0 }), chrome: S({ color: '#e9ecf0', roughness: .09, metalness: 1 }), black: S({ color: '#121216', roughness: .55 }),
      leather: S({ color: '#f3e3d4', roughness: .55, normalMap: bumps(n, mid, 1.2) }), rubber: S({ color: '#1b1b1e', roughness: .88, normalMap: bumps(64, tread, 2.4) }), glass: new T3.MeshPhysicalMaterial({ color: '#dff2fa', roughness: .03, metalness: 0, transparent: true, opacity: .22, clearcoat: 1, side: T3.DoubleSide, depthWrite: false }),
      eye: new T3.MeshPhysicalMaterial({ color: '#0d0708', roughness: .04, clearcoat: 1, clearcoatRoughness: .02 }), iris: P('#5a1633', { roughness: .1 }), tail: S({ color: '#ff2a2a', emissive: '#c00808', emissiveIntensity: .9, roughness: .2 }), glow: new T3.MeshBasicMaterial({ color: '#ffffff' }),
      cloth: S({ color: '#e8f1fb', roughness: .95, normalMap: bumps(64, weave, 1.5) }), scarf: S({ color: '#d92f3c', roughness: .95, normalMap: bumps(64, weave, 2) }), skin: S({ color: '#ff9fb0', roughness: .55 }), base: S({ vertexColors: true, roughness: .9 }), fur: furMat(.085), fluff: furMat(.13), down: furMat(.05), short: furMat(.035),
      gloss: P('#ffffff', { vertexColors: true, roughness: .2, metalness: 0 }), matte: S({ vertexColors: true, roughness: .85 }), canvas: S({ vertexColors: true, roughness: .85, side: T3.DoubleSide }), shine: new T3.MeshBasicMaterial({ vertexColors: true }),
      warm: S({ color: '#ffcf7a', emissive: '#ff9f3a', emissiveIntensity: 1.1, roughness: .4 }), carbon: S({ color: '#1a1c20', roughness: .38, metalness: .3 }), steel: S({ color: '#9aa0a8', roughness: .38, metalness: .9 }),
      lens: new T3.MeshPhysicalMaterial({ color: '#fff8e6', roughness: .05, emissive: '#ffdf9a', emissiveIntensity: .35, clearcoat: 1 })
    });
    mats.leather.normalMap.repeat.set(3, 3); for (const k of ['cloth', 'scarf']) mats[k].normalMap.repeat.set(9, 9); mats.rubber.normalMap.repeat.set(9, 1);
    for (const [f, l] of [['cat', ['pink', 'pinkDeep', 'white', 'rose']], ['mata', ['eye', 'iris']], ['kain', ['cloth', 'scarf']], ['dasar', ['base', 'black']], ['kulit', ['skin']], ['jok', ['leather']]]) for (const k of l) mats[k].userData.fam = f;
    { const n = 64, p = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const d = Math.hypot(i % n - 31.5, (i / n | 0) - 31.5) / 31.5; p.fill(255, i * 4, i * 4 + 3); p[i * 4 + 3] = 255 * Math.max(0, 1 - d) ** 1.6; } mats.soft = data(n, n, p, true, false); }
  }

  /* ---------- Langit dan matahari ---------- */
  const SUN = V(0, 1, 0), v3 = a => V(...a);
  let cube = null, pmrem = null, envRT = null;
  function makeSky(L) {
    const s = new T3.Scene(), m = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, uniforms: { S: { value: SUN }, HOR: { value: v3(L.hor) }, TOP: { value: v3(L.top) }, CA: { value: v3(L.cloud[0]) }, CB: { value: v3(L.cloud[1]) }, GLO: { value: v3(L.glow) }, DISC: { value: v3(L.disc) }, FLO: { value: v3(L.floor) }, COV: { value: L.cover }, STAR: { value: L.star || 0 }, DS: { value: L.size || .9993 } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 S, HOR, TOP, CA, CB, GLO, DISC, FLO; uniform float COV, STAR, DS;
        float h(vec2 p){ vec3 q = fract(vec3(floor(p.xyx + .5)) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p){ float a = .5, r = 0.; for (int i = 0; i < 7; i++) { r += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return r; }
        void main(){ vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(HOR, TOP, pow(y, .5)); float s = max(dot(v, S), 0.);
          c += GLO * (pow(s, 8.) * .16 + pow(s, 90.) * .5);
          if (STAR > 0.) { vec3 w = v * 70., g = floor(w); float r = h(g.xy + g.z * 7.); vec3 o = fract(w) - .5 - (vec3(h(g.yz), h(g.zx + 3.), r) - .5) * .5; c += STAR * 2.4 * vec3(.92, .94, 1.) * step(.975, r) * smoothstep(.11, .0, length(o)) * smoothstep(.04, .3, y) * (.25 + h(g.yz + 9.)); }
          vec2 q = v.xz / (y + .16) * 1.35; float k = fb(q + 3.), e = fb(q + 3. + S.xz * .16), cov = smoothstep(COV, COV + .24, k) * smoothstep(.02, .2, y); vec3 cl = mix(CA, CB, clamp(.55 + (k - e) * 4., 0., 1.)); c = mix(c, cl, cov * .92);
          c += DISC * smoothstep(DS, DS + (1. - DS) * .3, s);
          if (v.y < 0.) c = mix(HOR, FLO, smoothstep(0., -.12, v.y));
          gl_FragColor = vec4(c, 1.); }` });
    s.add(new T3.Mesh(new T3.SphereGeometry(50, 32, 20), m));
    if (!cube || cube.width !== level.sky) { if (cube) cube.dispose(); cube = null; }
    const rt = cube || new T3.WebGLCubeRenderTarget(level.sky, { type: T3.HalfFloatType, generateMipmaps: false }), cc = new T3.CubeCamera(.1, 100, rt), tm = R.toneMapping; R.toneMapping = T3.NoToneMapping; cc.update(R, s); R.toneMapping = tm;
    cube = rt; if (envRT) envRT.dispose(); pmrem = pmrem || new T3.PMREMGenerator(R); envRT = pmrem.fromCubemap(rt.texture); m.dispose(); return { bg: rt.texture, env: envRT.texture };
  }
  function setup(renderer) {
    if (ready) return; R = renderer; materials();
    sun = new T3.DirectionalLight('#ffe9c8', 3.6); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 1; c.far = 260; sun.shadow.bias = -.0004; sun.shadow.normalBias = .05;
    hemi = new T3.HemisphereLight('#bfd9ff', '#6b7040', .55); spot = new T3.SpotLight('#ffe2ad', 0, 60, .62, .8, 1.3); ready = true;
  }

  /* ---------- Menebar benda, dibagi per wilayah supaya yang di luar layar tidak digambar ---------- */
  function scatter(world, parts, items, { cell = 80, far = 0 } = {}) {
    const groups = new Map(); for (const i of items) { const k = Math.floor(i.x / cell) + ',' + Math.floor(i.z / cell); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
    const m = new T3.Matrix4(), q = new T3.Quaternion(), up = V(0, 1, 0), tint = C('#fff');
    for (const list of groups.values()) for (const [g, mat, cast, tinted] of parts) {
      const im = new T3.InstancedMesh(g, mat, list.length); im.castShadow = !!cast; im.receiveShadow = true;
      list.forEach((i, k) => { q.setFromAxisAngle(up, i.a || 0); m.compose(V(i.x, i.y, i.z), q, V(i.s || 1, i.h || i.s || 1, i.s || 1)); im.setMatrixAt(k, m); if (tinted && i.c) im.setColorAt(k, tint.set(i.c)); });
      im.computeBoundingSphere(); world.add(im); if (far) near.push({ im, far, c: im.boundingSphere.center, r: im.boundingSphere.radius });
    }
  }
  function treeGeo(seed, w, h, bark = mats.wood, leaf = mats.leaf) { // batang bercabang dan tajuk dari lembaran daun
    const r = rng(seed), trunk = [], pos = [], nor = [], uv = [], col = [], c = C('#fff'), base = h * .42;
    trunk.push({ g: tube([[0, -.3, 0], [.08, base * .5, .05], [-.05, base, 0], [.1, h * .75, .1]], .24, 10, false, 8), c: '#a08468', u: 1.4 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(), e = w * .55; trunk.push({ g: tube([[0, base * .85, 0], [Math.cos(a) * e * .5, base * 1.15, Math.sin(a) * e * .5], [Math.cos(a) * e, h * .72, Math.sin(a) * e]], .1, 6, false, 6), c: '#94785c', u: 1.4 }); }
    const lumps = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * TAU + r() * .5, d = i === 6 ? 0 : w * .58; return [Math.cos(a) * d, h * (i === 6 ? .9 : .66 + r() * .16), Math.sin(a) * d, w * (.55 + r() * .16)]; });
    for (const [lx, ly, lz, lr] of lumps) for (let k = 0; k < 17; k++) {
      const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), n = V(s * Math.cos(a), u * .85, s * Math.sin(a)), p = V(lx, ly, lz).addScaledVector(n, lr * (.62 + r() * .3)), q = new T3.Quaternion().setFromEuler(new T3.Euler(r() * 6, r() * 6, r() * 6)), z = lr * (.52 + r() * .22);
      const shade = .5 + .6 * smooth(h * .45, h * 1.05, p.y) + r() * .12; c.setRGB(shade * (1 + r() * .12), shade, shade * .86);
      const out = p.clone().sub(V(0, h * .6, 0)).normalize(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const v = V(x * z, y * z, 0).applyQuaternion(q).add(p); pos.push(v.x, v.y, v.z); nor.push(out.x, out.y, out.z); uv.push(x * .5 + .5, y * .5 + .5); col.push(c.r, c.g, c.b); }
    }
    return [[merge(trunk), bark, true], [geo(pos, nor, uv, col), leaf, true]];
  }
  function palmGeo(seed, h) {
    const r = rng(seed), bend = .8 + r() * .8, top = V(bend, h, 0), trunk = [{ g: tube([[0, -.3, 0], [.1, h * .3, 0], [bend * .45, h * .7, 0], [bend, h, 0]], .19, 14, false, 9), c: '#b5a084', u: .9 }, { g: ball(.4, 10, 8), m: mx(0, 0, 0, 1, .6, 1), c: '#8f7a60', u: 1 }];
    const pos = [], nor = [], uv = [], col = [];
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * TAU + r() * .3, len = 3 + r() * .6, lift = i % 3 === 0 ? 1.1 : .55 + r() * .3, dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-dir.z, 0, dir.x), v = .78 + r() * .35;
      const at = t => top.clone().addScaledVector(dir, len * t * (1 - t * .18)).add(V(0, lift * t * 1.7 - t * t * (2.6 + (i % 3) * .5), 0));
      for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, A = at(t0), B = at(t1), w = .72, dn = V(0, -.2, 0); // dua sayap menekuk ke bawah
        for (const s of [-1, 1]) { const q = [[A, 0, t0], [B, 0, t1], [B, 1, t1], [A, 0, t0], [B, 1, t1], [A, 1, t0]]; for (const [p, e, t] of q) { const x = p.clone(); if (e) x.addScaledVector(side, s * w).add(dn); pos.push(x.x, x.y, x.z); nor.push(side.x * s * .25, .95, side.z * s * .25); uv.push(t, .5 + s * e * .5); col.push(v, v, v * .85); } } }
    }
    for (let i = 0; i < 6; i++) trunk.push({ g: ball(.17, 6, 5), m: mx(bend + Math.cos(i) * .3, h - .22, Math.sin(i) * .3), c: i % 2 ? '#7d9a3c' : '#9c7a3a', u: 1 });
    return [[merge(trunk), mats.wood, true], [geo(pos, nor, uv, col), mats.frond, true]];
  }
  function houseGeo(deep) {
    const wall = [], tile = [], wood = [], pane = [], W = 7, D = deep ? 7 : 5.6, H0 = 3, over = .75, rise = 1.9, sl = Math.hypot(D / 2 + over, rise * (D / 2 + over) / (D / 2)), an = Math.atan2(rise, D / 2);
    wall.push({ g: box(W, H0, D), m: mx(0, H0 / 2, 0), u: 3 }, { g: box(W + .12, .5, D + .12), m: mx(0, .25, 0), c: '#8d8f90', u: 2 });
    const tri = new T3.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(D / 2, 0); tri.lineTo(0, rise); tri.closePath(); wall.push({ g: new T3.ExtrudeGeometry(tri, { depth: W - .02, bevelEnabled: false }), m: mx(-W / 2 + .01, H0, 0, 1, 1, 1, 0, Math.PI / 2), u: 3 });
    for (const s of [-1, 1]) tile.push({ g: box(W + 1.2, .1, sl), m: mx(0, H0 + rise - sl / 2 * Math.sin(an) + .06, s * sl / 2 * Math.cos(an), 1, 1, 1, s * an), u: 1.6 });
    tile.push({ g: rod(.13, .13, W + 1.2, 8), m: mx(0, H0 + rise + .08, 0, 1, 1, 1, 0, 0, Math.PI / 2), u: 1.6 }, { g: box(4.4, .09, 2.1), m: mx(-.6, 2.75, D / 2 + .95, 1, 1, 1, .2), u: 1.6 });
    for (const x of [-2.6, 1.4]) wood.push({ g: rod(.09, .09, 2.5, 10), m: mx(x, 1.3, D / 2 + 1.75), c: '#fff', u: 1 }); wall.push({ g: box(4.6, .28, 2), m: mx(-.6, .14, D / 2 + 1), c: '#a9a59c', u: 2 });
    for (const s of [-1, 1]) wood.push({ g: box(.1, .22, sl), m: mx(s * (W / 2 + .6), H0 + rise - sl / 2 * Math.sin(an), sl / 2 * Math.cos(an), 1, 1, 1, an), c: '#fff', u: 1 }, { g: box(.1, .22, sl), m: mx(s * (W / 2 + .6), H0 + rise - sl / 2 * Math.sin(an), -sl / 2 * Math.cos(an), 1, 1, 1, -an), c: '#fff', u: 1 });
    wood.push({ g: box(1.1, 2.15, .12), m: mx(-.6, 1.3, D / 2 + .02), c: '#b06a3c', u: 1.2 }); for (const x of [-1.2, 0]) wood.push({ g: box(.12, 2.3, .2), m: mx(x, 1.35, D / 2 + .03), c: '#fff', u: 1 });
    const win = (x, z, ry) => { const o = mx(x, 1.75, z, 1, 1, 1, 0, ry), k = (a, b, c, d, e = 0) => ({ m: o.clone().multiply(mx(a, b, e)), g: box(c, d, .14) }); pane.push({ ...k(0, 0, 1.3, 1.1) }); for (const [a, b, c, d] of [[-.7, 0, .12, 1.35], [.7, 0, .12, 1.35], [0, .62, 1.52, .12], [0, -.62, 1.65, .14], [0, 0, .07, 1.1]]) wood.push({ ...k(a, b, c, d, .05), c: '#fff', u: 1 }); };
    win(2.3, D / 2, 0); win(-2.5, D / 2, 0); win(W / 2, 0, Math.PI / 2); win(-W / 2, 0, -Math.PI / 2); win(1.4, -D / 2, Math.PI); win(-1.6, -D / 2, Math.PI);
    return [[merge(wall), mats.wall, true, true], [merge(tile), mats.tile, true], [merge(wood), mats.wood, true], [merge(pane), mats.pane, false]];
  }

  /* ---------- Bulu ---------- */
  // Bola yang dibentuk: f(arah) memberi titik dan warna. Kisi dari kubus supaya bulunya rata.
  function skin(f, n = 14) {
    const b = new T3.BoxGeometry(2, 2, 2, n, n, n), P = b.attributes.position, U = b.attributes.uv, pos = [], col = [], fuv = [], d = V(), sum = new Map(), key = i => `${pos[i * 3].toFixed(4)},${pos[i * 3 + 1].toFixed(4)},${pos[i * 3 + 2].toFixed(4)}`;
    for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i); d.set(Math.tan(d.x * .785), Math.tan(d.y * .785), Math.tan(d.z * .785)).normalize(); const { p, c } = f(d); pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); fuv.push(U.getX(i), U.getY(i)); }
    const g = geo(pos, null, null, col, [...b.index.array]), N = g.attributes.normal, v = V();
    for (let i = 0; i < N.count; i++) { const k = key(i), s = sum.get(k) || V(); s.add(v.fromBufferAttribute(N, i)); sum.set(k, s); } for (let i = 0; i < N.count; i++) { const s = sum.get(key(i)).clone().normalize(); N.setXYZ(i, s.x, s.y, s.z); }
    g.setAttribute('fuv', new T3.Float32BufferAttribute(fuv, 2)); return g;
  }
  function furry(list, mat, layers = 13, rep = 2.4) {
    layers = Math.max(4, Math.round(layers * coat)); // list: [geometri, matriks, pengali rapat]
    const g = new T3.Group(), pos = [], nor = [], col = [], fuv = [], lay = [], ix = [], v = V(), nm = new T3.Matrix3(); let base = 0;
    for (let l = 0; l < layers; l++) for (const [s, m = mx(), k = 1] of list) { nm.getNormalMatrix(m); const P = s.attributes.position, N = s.attributes.normal, K = s.attributes.color, F = s.attributes.fuv; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(K.getX(i), K.getY(i), K.getZ(i)); fuv.push(F.getX(i) * rep * k, F.getY(i) * rep * k); lay.push(l / (layers - 1)); } for (const i of s.index.array) ix.push(base + i); base += P.count; }
    const G = geo(pos, nor, null, col, ix); G.setAttribute('fuv', new T3.Float32BufferAttribute(fuv, 2)); G.setAttribute('layer', new T3.Float32BufferAttribute(lay, 1)); g.add(mesh(G, mat, false)); g.add(mesh(merge(list.map(([s, m]) => ({ g: s, m }))), mats.base)); return g;
  }
  const blob = (sx, sy, sz, c, c2) => { const a = C(c), b = C(c2 || c), o = C('#fff'); return d => ({ p: V(d.x * sx, d.y * sy, d.z * sz), c: o.copy(a).lerp(b, smooth(-.2, .5, d.z)) }); };

  const _d = new Map(), dbl = m => { if (!_d.has(m)) { const k = m.clone(); k.side = T3.DoubleSide; _d.set(m, k); } return _d.get(m); };

  // Tabung yang makin mengecil: f(t) = jari-jari di sepanjang garis
  function taper(pts, f, n = 24, k = 10) { const c = new T3.CatmullRomCurve3(pts.map(p => V(...p))), g = new T3.TubeGeometry(c, n, 1, k), P = g.attributes.position, v = V(), o = V(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const r = Math.max(.001, f(i / n)); for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j; v.fromBufferAttribute(P, q).sub(o).multiplyScalar(r).add(o); P.setXYZ(q, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; }
  // Warna lain dari bahan yang sama
  const tones = new Map(); function tone(m, color, o) { const k = m.uuid + color + JSON.stringify(o || 0); if (!tones.has(k)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.color.set(color); if (o) c.setValues(o); c.userData.fam = m.userData.fam && !(o && o.vertexColors) ? m.userData.fam + (o ? JSON.stringify(o) : '') : null; tones.set(k, c); } return tones.get(k); }
  // Satukan bagian yang bahannya sama supaya perintah gambarnya sedikit.
  const fams = new Map(), famMat = (f, m) => { if (!fams.has(f)) { const c = m.clone(); c.color.set('#fff'); c.vertexColors = true; fams.set(f, c); } return fams.get(f); };
  function fuse(root) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), out = new T3.Group(), special = [];
    root.traverse(o => { if (!o.isMesh) return; if (o.geometry.attributes.layer) return special.push(o); const f = o.material.userData.fam, k = (f || o.material.uuid) + (o.castShadow ? 1 : 0); if (!sets.has(k)) sets.set(k, { m: f ? famMat(f, o.material) : o.material, c: o.castShadow, ro: o.renderOrder, l: [] }); sets.get(k).l.push(o); });
    for (const { m, c, ro, l } of sets.values()) {
      const pos = [], nor = [], uv = [], col = [], ix = [], v = V(), nm = new T3.Matrix3(), M = new T3.Matrix4(); let b = 0;
      for (const o of l) { M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M); const { position: P, normal: N, uv: U, color: K } = o.geometry.attributes, I = o.geometry.index; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); if (m.vertexColors) { const q = o.material.color, w = o.material.vertexColors && K; col.push(q.r * (w ? K.getX(i) : 1), q.g * (w ? K.getY(i) : 1), q.b * (w ? K.getZ(i) : 1)); } } if (I) for (let i = 0; i < I.count; i++) ix.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(b + i); b += P.count; }
      const g = mesh(geo(pos, nor, uv, m.vertexColors ? col : null, ix), m, c); g.renderOrder = ro; out.add(g);
    }
    for (const o of special) { const m = o.clone(); new T3.Matrix4().multiplyMatrices(inv, o.matrixWorld).decompose(m.position, m.quaternion, m.scale); m.userData.fur = true; out.add(m); } return out;
  }
  const proto = (k, f) => protos[k] || (protos[k] = f());
  const keep = o => { o.traverse(x => { if (x.geometry) x.geometry.userData.keep = true; }); return o; };
  let coat = 1; // kerapatan lapisan bulu
  const CARS = [], FOLK = [], WORLD = {}, THINGS = {};
  const car = i => { const p = proto('car' + i, () => { const { body, wheel } = CARS[i](); return { body: keep(fuse(body)), wheel: keep(fuse(wheel)) }; }); return { body: p.body.clone(), wheel: () => p.wheel.clone() }; };
  const person = (i, k = 1) => proto('who' + i + '/' + k, () => { coat = k; const o = keep(fuse(FOLK[i]())); coat = 1; return o; }).clone();
  const thing = k => proto('thing' + k, () => keep(fuse(THINGS[k]()))).clone();

  // Setelan kualitas
  const LEVEL = { tinggi: { shadow: 2048, sky: 1024, grass: 1, props: 1, detail: 1, fur: [1, .55] }, sedang: { shadow: 1024, sky: 512, grass: .4, props: .6, detail: .6, fur: [.6, .4] } };
  function setLevel(q) { if (level.set && level.q !== q) for (const k in protos) { const p = protos[k]; for (const o of [p, p.body, p.wheel]) if (o && o.traverse) o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); delete protos[k]; } Object.assign(level, { q, set: true }, LEVEL[q]); }
  function enter(scene, w, T, H, name) {
    look = WORLD[name]; eased = false; SUN.set(...look.sun).normalize(); sky = makeSky(look.sky);
    sun.color.set(look.light[0]); sun.intensity = look.light[1]; if (sun.shadow.mapSize.x !== level.shadow) { sun.shadow.mapSize.set(level.shadow, level.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    hemi.color.set(look.hemi[0]); hemi.groundColor.set(look.hemi[1]); hemi.intensity = look.hemi[2]; spot.intensity = look.head || 0;
    scene.add(sun, sun.target, hemi); if (look.head) scene.add(spot, spot.target); scene.background = sky.bg; scene.environment = sky.env; scene.fog = new T3.Fog(...look.fog);
    R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = look.expo; R.shadowMap.enabled = true; R.shadowMap.type = level.q === 'tinggi' ? T3.PCFSoftShadowMap : T3.PCFShadowMap;
    near = []; return HD.build(T, w, H, name, look) || {};
  }
  function leave(scene) { if (!ready) return; scene.remove(sun, sun.target, hemi, spot, spot.target); scene.background = scene.environment = null; R.toneMapping = T3.NoToneMapping; near = []; }
  // Bayangan mengikuti pemain. Digeser per titik bayangan supaya tepinya tidak bergetar.
  function tick(t, x, y, z, a, cam) {
    time.value = t; const k = 92 / level.shadow * 8, sn = Math.sin(a), cs = Math.cos(a), fx = Math.round((x + sn * 20) / k) * k, fz = Math.round((z + cs * 20) / k) * k; sun.target.position.set(fx, y, fz); sun.position.copy(SUN).multiplyScalar(130).add(sun.target.position);
    if (look.head) { spot.position.set(x + sn * 1.2, y + 1.5, z + cs * 1.2); spot.target.position.set(x + sn * 16, y - .4, z + cs * 16); }
    if (mats.water) { const o = mats.water.normalMap.offset; o.set(t * .012, t * .02); }
    for (const n of near) n.im.visible = !(eased && n.im.material === mats.blade) && Math.hypot(cam.position.x - n.c.x, cam.position.z - n.c.z) - n.r < n.far;
  }
  const kit = { seg, crease, fuse, T3, V, C, TAU, rng, clamp, lerp, smooth, mats, level, fbm, paint, bumps, cut, data, sign, mx, merge, geo, box, ball, rod, tube, taper, soft, mesh, wind, furMat, tone, dbl, skin, furry, blob, scatter, treeGeo, palmGeo, houseGeo, SUN, time };
  return { setup, setLevel, enter, leave, tick, car, person, thing, kit, CARS, FOLK, WORLD, THINGS, ease() { eased = true; }, get lit() { return mats.lit; }, level };
})();
