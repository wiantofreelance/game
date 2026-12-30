/* Panggung kuis: pembawa acara, papan lampu, dan peserta di belakang mejanya.
   Tinggi panggung selalu 230 satuan, lebarnya mengikuti layar. */
const STAGE = (() => {
  const TAU = Math.PI * 2, HIGH = 230, FONT = '"Nunito Sans",sans-serif', BIG = '"Bowlby One","Nunito Sans",sans-serif';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // hair: kribo, jambul, kerudung, botak, kuncir, mangkok
  const LOOK = [
    { desk: '#c8321f', skin: '#c98a5b', dark: '#9a6038', hair: '#3a1d12', shirt: '#f08a24', style: 'kribo' },
    { desk: '#2358a6', skin: '#e0a878', dark: '#b27545', hair: '#1b1420', shirt: '#fff1c9', style: 'jambul' },
    { desk: '#17704f', skin: '#d59a6e', dark: '#a66d44', hair: '#3fb88a', shirt: '#2f8f6d', style: 'kerudung' },
    { desk: '#8a3a6b', skin: '#8d5a3b', dark: '#653c25', hair: '#3a1d12', shirt: '#ffc93c', style: 'botak' },
    { desk: '#b4570f', skin: '#efbd92', dark: '#c08558', hair: '#6b2d1a', shirt: '#d95b8a', style: 'kuncir' },
    { desk: '#1f7482', skin: '#b87c50', dark: '#875433', hair: '#22202c', shirt: '#d9412c', style: 'mangkok' }
  ];
  let cv = null, get = null, acts = new Map(), tosses = [], paper = [], line = '', timer = null, last = 0, running = false;
  const MEDAL = ['#ffd257', '#dfe5f0', '#dd9257'];
  const act = id => { if (!acts.has(id)) acts.set(id, { mood: 'pikir', since: 0, show: 0, text: '', until: 0, wet: false, pts: '', ptsAt: -1e9, lift: 0, x: 0, y: 0 }); return acts.get(id); };
  const ball = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const oval = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
  const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const arc = (c, x, y, r, a, b, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const limb = (c, p, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); };
  function cut(c, s, w) { if (c.measureText(s).width <= w) return s; while (s.length > 1 && c.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }

  function face(c, L, mood, t, wet) {
    const sad = mood === 'sedih', glad = mood === 'senang', nap = mood === 'tidur';
    if (L.style === 'kribo') { for (let i = 0; i < 13; i++) { const a = Math.PI * (.86 + i / 12 * 1.28); ball(c, Math.cos(a) * 34, -12 + Math.sin(a) * 34, 13, L.hair); } ball(c, 0, -18, 35, L.hair); }
    if (L.style === 'kuncir') for (const s of [-1, 1]) { oval(c, s * 38, 4 + (glad ? -8 : 0), 11, 20, L.hair); ball(c, s * 30, -9, 5, '#ffc93c'); }
    if (L.style === 'kerudung') { oval(c, 0, 2, 38, 39, L.hair); box(c, -30, 14, 60, 30, 14, L.hair); }
    else for (const s of [-1, 1]) ball(c, s * 29, 3, 7, L.dark);
    oval(c, 0, 0, 29, 28, L.skin);
    c.fillStyle = L.hair;
    if (L.style === 'kribo') oval(c, 0, -21, 25, 9, L.hair);
    if (L.style === 'jambul') { c.beginPath(); c.moveTo(-28, -8); c.quadraticCurveTo(-32, -34, -8, -38); c.quadraticCurveTo(20, -62, 40, -40); c.quadraticCurveTo(34, -24, 28, -8); c.quadraticCurveTo(12, -24, -28, -8); c.fill(); }
    if (L.style === 'kerudung') { arc(c, 0, 1, 31, Math.PI * .95, Math.PI * 2.05, 8, L.hair); ball(c, 0, 34, 4, '#ffc93c'); }
    if (L.style === 'kuncir') { c.beginPath(); c.arc(0, -4, 30, Math.PI, TAU); c.quadraticCurveTo(12, -20, 0, -12); c.quadraticCurveTo(-14, -20, -30, -4); c.fill(); }
    if (L.style === 'mangkok') { c.beginPath(); c.moveTo(-33, 4); c.quadraticCurveTo(-36, -38, 0, -38); c.quadraticCurveTo(36, -38, 33, 4); c.lineTo(25, 4); c.lineTo(24, -11); c.lineTo(-24, -11); c.lineTo(-25, 4); c.fill(); }
    if (L.style === 'botak') { oval(c, -10, -18, 7, 4, '#fff6'); limb(c, [0, -27, -4, -40, 7, -40], 2.5, L.hair); limb(c, [3, -27, 6, -36, 15, -34], 2.5, L.hair); }
    // alis dan mata
    const look = mood === 'pikir' && !still ? Math.sin(t * .9 + L.desk.charCodeAt(2)) * 3 : 0, blink = !still && (t + L.desk.charCodeAt(3) * .37) % 3.7 < .13;
    for (const s of [-1, 1]) {
      limb(c, sad ? [s * 5, -13, s * 12, -11, s * 19, -7] : [s * 5, -9 - (glad ? 4 : 0), s * 12, -15 - (glad ? 4 : 0), s * 19, -10], 4, '#3a1d12');
      if (nap || blink) arc(c, s * 11, 0, 5, .2, Math.PI - .2, 2.5, '#3a1d12');
      else if (glad) arc(c, s * 11, 3, 6, Math.PI + .2, TAU - .2, 3.5, '#3a1d12');
      else { ball(c, s * 11, 1, 6.5, '#fff'); ball(c, s * 11 + look, mood === 'pikir' ? -1 : 2, 3.2, '#2a1510'); }
    }
    if (L.style === 'botak') { for (const s of [-1, 1]) arc(c, s * 11, 1, 9.5, 0, TAU, 2.5, '#1b1420'); limb(c, [-2, 0, 0, -2, 2, 0], 2.5, '#1b1420'); }
    oval(c, 0, 8, 5, 3.6, L.dark);
    if (glad) { c.fillStyle = '#5a1712'; c.beginPath(); c.moveTo(-15, 12); c.quadraticCurveTo(0, 16, 15, 12); c.quadraticCurveTo(8, 29, 0, 28); c.quadraticCurveTo(-8, 29, -15, 12); c.fill(); box(c, -11, 13.5, 22, 5, 2, '#fff'); }
    else if (sad) { oval(c, 0, 19, 8, 6, '#5a1712'); if (!still) oval(c, 17, 8 + t * 14 % 12, 2.6, 4, '#7fd0f0'); }
    else if (nap) oval(c, 2, 18, 4, 4 + (still ? 0 : Math.sin(t * 3) * 1.5), '#5a1712');
    else if (mood === 'yakin') { limb(c, [-10, 15, 2, 22, 13, 12], 3.5, '#5a1712'); }
    else limb(c, [-6, 18, 3, 19, 10, 15], 3, '#5a1712');
    if (L.style === 'botak') { limb(c, [0, 12, -9, 10, -15, 15], 5, L.hair); limb(c, [0, 12, 9, 10, 15, 15], 5, L.hair); }
    if (wet) { for (const [x, y, r] of [[-6, -8, 13], [8, -3, 11], [-14, 4, 7], [15, 9, 6], [0, 12, 6]]) ball(c, x, y, r, '#d9301c'); ball(c, -8, -11, 4, '#ff8a6a'); limb(c, [8, 5, 9, 14, 8, 24], 5, '#d9301c'); }
  }

  function person(c, p, x, y, s, now, room, px) {
    const L = LOOK[p.look % 6], a = act(p.id), t = now / 1000, age = now - a.since, glad = a.mood === 'senang';
    a.show += (p.score - a.show) * .12; if (Math.abs(p.score - a.show) < 1) a.show = p.score;
    const hop = glad && !still ? Math.abs(Math.sin(t * 7)) * 13 : 0, bob = still ? 0 : Math.sin(t * 2.2 + x) * 1.5;
    c.save(); c.translate(x, y); c.scale(s, s);
    if (p.on === false) c.globalAlpha = .4;
    // badan
    c.save(); c.translate(0, -hop + (a.mood === 'sedih' ? 9 : a.mood === 'tidur' ? 7 : 0) + bob);
    box(c, -27, -92, 54, 60, 18, L.shirt); oval(c, 0, -92, 10, 8, L.skin);
    const up = glad ? [-58, -150] : a.mood === 'sedih' ? [-26, -122] : [-31, -66];
    for (const d of [-1, 1]) {
      let [hx, hy] = up; hx *= -d;
      if (a.mood === 'pikir' && d === 1) { hx = 14; hy = -97; }
      if (a.mood === 'yakin' && d === 1) { hx = 24; hy = -68 + Math.min(0, -14 + age / 12); }
      limb(c, [d * 23, -80, d * (glad ? 46 : 40), glad ? -100 : -68, hx, hy], 11, L.shirt); ball(c, hx, hy, 7.5, L.skin);
    }
    c.translate(0, -122); c.rotate(a.mood === 'tidur' ? .28 : a.mood === 'pikir' && !still ? Math.sin(t + x) * .06 : 0); face(c, L, a.mood, t, a.wet);
    c.restore();
    // meja
    c.fillStyle = L.desk; c.beginPath(); c.moveTo(-46, -62); c.lineTo(46, -62); c.lineTo(40, 2); c.lineTo(-40, 2); c.fill();
    c.fillStyle = '#0003'; c.beginPath(); c.moveTo(22, -62); c.lineTo(46, -62); c.lineTo(40, 2); c.lineTo(18, 2); c.fill();
    box(c, -50, -69, 100, 10, 4, p.me ? '#ffd257' : '#fff1c9');
    const lit = a.mood === 'yakin';
    if (lit) { c.globalAlpha *= .35; ball(c, 26, -72, 17, '#ffe58a'); c.globalAlpha = p.on === false ? .4 : 1; }
    c.fillStyle = lit ? '#ffe02e' : '#7d2a1c'; c.beginPath(); c.arc(26, -69, 9, Math.PI, TAU); c.fill();
    box(c, -36, -54, 72, 27, 5, '#1b2340');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `400 ${Math.max(17, 13 * px / s)}px ${BIG}`; c.fillStyle = '#ffe58a'; c.fillText(Math.round(a.show).toLocaleString('id-ID'), 0, -40, 68);
    c.font = `800 ${Math.max(13, 11.5 * px / s)}px ${FONT}`; c.fillStyle = '#fff'; c.fillText(cut(c, p.name, 108), 0, -14, 80);
    if (p.streak > 2) { for (let i = 0; i < Math.min(5, p.streak); i++) flame(c, -20 + i * 10, -60, t + i); }
    if (a.mood === 'tidur') { c.fillStyle = '#fff'; c.font = `400 18px ${BIG}`; c.fillText('z', 34, -150 - (still ? 0 : t * 12 % 14)); c.font = `400 13px ${BIG}`; c.fillText('z', 46, -166 - (still ? 0 : t * 12 % 14)); }
    if (p.score && p.place < 3) medal(c, p.place, Math.max(17, 11 * px / s));
    c.restore();
    a.x = x; a.y = y - 122 * s;
  }
  // Medali peringkat 1 sampai 3 di samping kepala
  function medal(c, place, r) {
    c.fillStyle = '#c8321f'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-37, -108); c.lineTo(-37 + d * r * .95, -108 + r * 1.75); c.lineTo(-37 + d * r * .1, -108 + r * 1.45); c.fill(); }
    ball(c, -37, -108, r + 2.5, '#1b2340'); ball(c, -37, -108, r, MEDAL[place]);
    c.font = `400 ${r * 1.35}px ${BIG}`; c.fillStyle = '#1b2340'; c.fillText(place + 1, -37, -108 + r * .08);
  }
  function flame(c, x, y, t) { const h = 13 + (still ? 0 : Math.sin(t * 11) * 2.5); c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(x - 5, y); c.quadraticCurveTo(x - 6, y - 7, x, y - h); c.quadraticCurveTo(x + 6, y - 7, x + 5, y); c.fill(); ball(c, x, y - 3, 2.5, '#ffe02e'); }

  function bubble(c, a, s, W, now, px) {
    if (now < a.until) {
      const f = 13 * Math.max(1, px); c.font = `800 ${f}px ${FONT}`; const w = c.measureText(a.text).width + 16, x = Math.max(w / 2 + 3, Math.min(W - w / 2 - 3, a.x)), y = Math.max(16, a.y - 56 * s);
      box(c, x - w / 2, y - f, w, f * 1.7, 9, '#fffdf6'); c.beginPath(); c.moveTo(a.x - 6, y + f * .6); c.lineTo(a.x + 6, y + f * .6); c.lineTo(a.x, y + f * .6 + 9); c.fill();
      c.fillStyle = '#1b2340'; c.fillText(a.text, x, y - f * .12);
    }
    const age = now - a.ptsAt;
    if (a.pts && age < 2600) {
      c.font = `400 ${19 * Math.max(1, px * .9)}px ${BIG}`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#1b2340'; c.fillStyle = '#ffe02e';
      const y = Math.max(98, a.y - 20 - (still ? 20 : Math.min(26, age / 22))); c.strokeText(a.pts, a.x, y); c.fillText(a.pts, a.x, y);
    }
  }

  // Bang Cerdas, pembawa acara
  function mc(c, x, t, talk) {
    const S = { skin: '#d9a072', dark: '#a86f43' };
    c.save(); c.translate(x, 56 + (still ? 0 : Math.sin(t * 2.6) * 1.5)); c.scale(.8, .8);
    box(c, -36, 28, 72, 130, 22, '#f2b32e'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-13, 28); c.lineTo(13, 28); c.lineTo(0, 66); c.fill();
    c.fillStyle = '#c8321f'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 36); c.lineTo(s * 15, 28); c.lineTo(s * 15, 44); c.fill(); }
    for (const [a, b] of [[-26, 48], [25, 52], [-22, 72], [22, 78]]) ball(c, a, b, 2.2, '#fff');
    for (const s of [-1, 1]) ball(c, s * 29, 3, 7, S.dark);
    oval(c, 0, 0, 29, 29, S.skin);
    c.fillStyle = '#3a1d12'; c.beginPath(); c.moveTo(-31, -4); c.quadraticCurveTo(-34, -42, 6, -40); c.quadraticCurveTo(40, -40, 31, -4); c.quadraticCurveTo(20, -24, -12, -22); c.quadraticCurveTo(-26, -18, -31, -4); c.fill();
    for (const s of [-1, 1]) { ball(c, s * 11, 0, 6.5, '#fff'); ball(c, s * 11 + 3, 1, 3.2, '#2a1510'); limb(c, [s * 5, -11, s * 12, -17, s * 19, -11], 4, '#3a1d12'); }
    oval(c, 0, 8, 6, 4, S.dark); limb(c, [0, 13, -10, 11, -19, 8], 4.5, '#3a1d12'); limb(c, [0, 13, 10, 11, 19, 8], 4.5, '#3a1d12');
    oval(c, 0, 20, 9, talk && !still ? 3 + Math.abs(Math.sin(t * 13)) * 4 : 3, '#5a1712');
    limb(c, [32, 50, 48, 62, 26, 40], 13, '#f2b32e'); limb(c, [27, 42, 23, 35, 19, 30], 7, '#1b2340'); ball(c, 18, 27, 7, '#5b6079'); ball(c, 28, 43, 7.5, S.skin);
    c.restore();
  }
  function wrap(c, s, w) { const out = ['']; for (const x of s.split(' ')) { const i = out.length - 1, n = out[i] ? out[i] + ' ' + x : x; if (out[i] && c.measureText(n).width > w) out.push(x); else out[i] = n; } return out; }
  function board(c, W, t, px, talk) {
    const x = 98, y = 12, w = W - x - 14, h = 66;
    box(c, x - 5, y - 5, w + 10, h + 10, 12, '#f2b32e'); box(c, x, y, w, h, 7, '#1b2340');
    const n = Math.floor(w / 22);
    for (let i = 0; i <= n; i++) for (const b of [0, 1]) ball(c, x + i * w / n, b ? y + h + 2.5 : y - 2.5, 2.6, (i + b + (still ? 0 : Math.floor(t * 3))) % 2 ? '#fff' : '#c8321f');
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe58a';
    let left = x, width = w;
    if (timer && !talk) {
      const late = timer.left < 5.05, beat = late && !still ? 1 + (timer.left % 1) * .22 : 1;
      c.fillStyle = late ? '#ff8a6a' : '#ffe58a'; c.font = `400 ${42 * beat}px ${BIG}`; c.fillText(Math.ceil(timer.left), x + 44, y + h / 2 + 2);
      left = x + 82; width = w - 82; c.fillStyle = '#fff';
    }
    let f = 24, rows;
    for (;; f--) { c.font = `800 ${f}px ${FONT}`; rows = wrap(c, timer && !talk ? timer.text : line, width - 18); if (rows.length * f * 1.15 <= h - 8 || f <= 12) break; }
    rows.forEach((r, i) => c.fillText(r, left + width / 2, y + h / 2 + (i - (rows.length - 1) / 2) * f * 1.15 + 1, width - 10));
  }
  function backdrop(c, W, t) {
    c.fillStyle = '#7d1c22'; c.fillRect(0, 0, W, HIGH);
    for (let x = 0; x < W; x += 34) { c.fillStyle = '#93262a'; c.fillRect(x, 0, 15, HIGH); c.fillStyle = '#651419'; c.fillRect(x + 26, 0, 8, HIGH); }
    c.globalAlpha = .13; c.fillStyle = '#ffe58a';
    for (let i = 0; i < 3; i++) { const x = W * (i + .5) / 3 + (still ? 0 : Math.sin(t * .7 + i * 2) * 60); c.beginPath(); c.moveTo(W * (i + .5) / 3, -10); c.lineTo(x - 65, 215); c.lineTo(x + 65, 215); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = '#d98a22'; c.fillRect(0, 196, W, 40); c.fillStyle = '#b96d16'; c.fillRect(0, 196, W, 4);
  }

  let talkUntil = 0;
  function frame(now) {
    if (!cv || !cv.isConnected) { running = false; return; }
    requestAnimationFrame(frame);
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = cv.getContext('2d'), k = h / HIGH, W = w / k, px = HIGH / r.height, t = now / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
    const { list, final } = get(), n = list.length || 1, talk = now < talkUntil, room = (W - 8) / n, s = Math.min(.72, room / 104);
    c.setTransform(k, 0, 0, k, 0, 0);
    backdrop(c, W, t); board(c, W, t, px, talk || !timer); mc(c, 50, t, talk);
    const gap = Math.min(room, 150);
    list.forEach((p, i) => {
      const a = act(p.id), goal = p.score ? (final ? [22, 13, 6] : [20, 11, 5])[p.place] || 0 : 0, lift = a.lift = Math.abs(goal - a.lift) < .3 ? goal : a.lift + (goal - a.lift) * .1, x = W / 2 + (i - (n - 1) / 2) * gap;
      if (lift) box(c, x - 50 * s, 226 - lift, 100 * s, lift + 6, 4, MEDAL[p.place] || '#fff1c9');
      person(c, p, x, 226 - lift, s, now, gap, px);
      if (p.place === 0 && p.score) crown(c, x, a.y - 43 * s);
    });
    for (const p of list) bubble(c, act(p.id), s, W, now, px);
    // tomat melayang
    tosses = tosses.filter(o => {
      const u = (now - o.at) / 650, a = act(o.from), b = act(o.to);
      if (u >= 1) { b.wet = true; b.text = 'Aduh!'; b.until = now + 1300; return false; }
      ball(c, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 60, 10, '#d9301c'); return true;
    });
    paper = paper.filter(o => { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 120 * dt; c.save(); c.translate(o.x * W, o.y); c.rotate(o.y / 14 + o.x * 9); c.fillStyle = o.f; c.fillRect(-4, -2.5, 8, 5); c.restore(); return o.y < HIGH + 10; });
  }
  function crown(c, x, y) { c.fillStyle = '#ffd257'; c.beginPath(); c.moveTo(x - 15, y); c.lineTo(x - 18, y - 17); c.lineTo(x - 7, y - 9); c.lineTo(x, y - 21); c.lineTo(x + 7, y - 9); c.lineTo(x + 18, y - 17); c.lineTo(x + 15, y); c.fill(); }

  return {
    LOOK,
    show(canvas, state) { cv = canvas; get = state; if (!running) { running = true; requestAnimationFrame(frame); } },
    reset() { acts = new Map(); tosses = []; paper = []; line = ''; timer = null; },
    fresh() { for (const a of acts.values()) { a.mood = 'pikir'; a.wet = false; a.pts = ''; } },
    mood(id, m) { const a = act(id); if (a.mood !== m) { a.mood = m; a.since = performance.now(); } },
    points(id, s) { const a = act(id); a.pts = s; a.ptsAt = performance.now(); },
    emote(id, s) { const a = act(id); a.text = s; a.until = performance.now() + 2200; },
    toss(from, to) { tosses.push({ from, to, at: performance.now() }); },
    say(s, ms = 2500) { line = s; talkUntil = performance.now() + ms; },
    timer(left, text) { timer = left === null ? null : { left, text }; },
    paper() { if (!still) for (let i = 0; i < 60; i++) paper.push({ x: Math.random(), y: -Math.random() * 90, vx: (Math.random() - .5) * .12, vy: 30 + Math.random() * 60, f: ['#ffd257', '#fff', '#3fb88a', '#5b8fdc', '#ff8a6a'][i % 5] }); }
  };
})();
