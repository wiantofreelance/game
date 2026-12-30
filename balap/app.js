/* Menu, room, kontrol, dan jalannya balapan. HP pembuat room menjalankan bot, meneruskan kabar, dan menentukan hasil akhir. */
{
  const PREFIX = 'balap-kampung-r4v7m1-', { CHARS, CARS, TRACKS, ITEMS, MAX, LAPS, STEP, POINTS, Race, Track, clamp } = BALAP, LEAD = 3800;
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ } };
  const cleanName = s => String(s || '').trim().slice(0, 14), pickOf = (n, len) => Number.isInteger(n) && n >= 0 && n < len ? n : 0;
  const DOT = ['#ff8fc0', '#2a78d6', '#1fa67a', '#5b8f3a', '#e2321f', '#f2b32e'];
  let token = '';
  try { token = sessionStorage.getItem('balap-token') || ''; } catch { /* tidak tersedia */ }
  if (!token) { token = Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join(''); try { sessionStorage.setItem('balap-token', token); } catch { /* tidak tersedia */ } }

  let myName = cleanName(load('kribo-name') || load('mj-name')), typed = /^#\d{5}$/.test(location.hash) ? location.hash.slice(1) : '', status = '';
  let look = load('balap-look') || {}; look = { char: pickOf(look.char, 8), car: pickOf(look.car, 6) };
  let screen = 'home';           // home | wait | lobby | race | result
  let role = null, solo = false, code = '', me = 0, session = 0, net = null, link = null, tries = [], heard = 0;
  let list = [], track = pickOf(load('balap-map'), 5), results = [];
  let players = [], nextId = 1;  // hanya di pembuat room
  const BOARD = PAPAN.create('balap-history', 'Poin');

  let toastTimer;
  function toast(m) { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2400); }

  /* ---------- Koneksi ---------- */
  const send = (m, c = link) => { if (c && c.open) c.send(m); };
  function hangUp() { session++; if (net) net.end(); tries.forEach(c => c.end()); net = link = null; tries = []; }
  function all(m) { for (const p of players) send(m, p.conn); got(m); }
  const pub = () => players.map(p => ({ id: p.id, name: p.name, char: p.char, car: p.car, total: p.total }));
  const roomMsg = () => ({ t: 'room', list: pub(), track });
  const newPlayer = (name, extra) => ({ id: nextId++, name, total: 0, on: true, char: 0, car: 0, ...extra });
  function openRoom() {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'host'; solo = false; nextId = 1; players = [newPlayer(myName, look)]; me = players[0].id; list = pub();
    code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
    go('wait', 'Membuat room…');
    let up = false;
    net = RELAY.host(PREFIX + code, {
      accept: alive, onBack() {}, onReady() { if (alive() && !up) { up = true; go('lobby'); } },
      onConn(c) {
        const mine = () => players.find(p => p.conn === c);
        c.on('data', m => {
          if (!alive() || !m) return;
          if (m.t === 'join') return enter(c, m);
          const p = mine(); if (!p) return;
          p.heard = Date.now();
          if (m.t === 's') { if (race) race.take(m.k, id => id === p.id); }
          else if (m.t === 'e') { const e = cleanEvent(m.e); if (e && race && e.id === p.id) { race.apply(e); for (const x of players) if (x !== p) send({ t: 'e', e }, x.conn); } }
          else if (m.t === 'pick') { p.char = pickOf(m.char, 8); p.car = pickOf(m.car, 6); if (screen !== 'race') all(roomMsg()); }
          else if (m.t === 'sync') catchUp(p);
          else if (m.t === 'hist') { const recs = BOARD.merge(m.recs); if (recs.length) for (const x of players) if (x !== p) send({ t: 'hist', recs }, x.conn); }
          else if (m.t === 'leave') drop(p, true);
        });
        c.on('close', () => { const p = alive() && mine(); if (p) drop(p, false); });
      }
    });
    setTimeout(() => { if (alive() && !up) { hangUp(); go('home', 'Room belum bisa dibuat. Periksa internet, lalu coba lagi.'); } }, 20000);
  }
  function enter(c, m) {
    const tok = String(m.token || '').slice(0, 60);
    let p = players.find(x => x.token && x.token === tok);
    if (!p) {
      if (players.length >= MAX) { send({ t: 'full' }, c); return void setTimeout(() => c.close(), 800); }
      let name = cleanName(m.name) || 'Teman';
      for (let i = 2; players.some(x => x.name.toLowerCase() === name.toLowerCase()); i++) name = `${(cleanName(m.name) || 'Teman').slice(0, 12)} ${i}`;
      p = newPlayer(name, { token: tok }); players.push(p);
    }
    const old = p.conn; Object.assign(p, { conn: c, on: true, heard: Date.now(), char: pickOf(m.char, 8), car: pickOf(m.car, 6) });
    if (old && old !== c) old.close();
    send({ t: 'hi', id: p.id }, c); BOARD.share(x => send(x, c));
    if (screen !== 'race') all(roomMsg()); catchUp(p); toast(p.name + ' masuk');
  }
  function catchUp(p) {
    if (screen === 'race') return send({ t: 'busy' }, p.conn);
    send(roomMsg(), p.conn); send({ t: 'lobby' }, p.conn);
  }
  function drop(p, left) {
    toast(p.name + (left ? ' keluar' : ' terputus'));
    if (race) race.adopt(p.id); // kendaraannya diteruskan bot
    if (left || screen !== 'race') players = players.filter(x => x !== p); else { p.on = false; p.conn = null; }
    if (screen !== 'race') all(roomMsg());
  }
  function joinRoom(again) {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp(); endRace();
    const my = session, alive = () => my === session;
    role = 'guest'; solo = false; go('wait', again ? 'Terputus, menyambung lagi…' : `Masuk ke room ${code}…`);
    for (let i = 0; i < RELAY.routes; i++) {
      const c = RELAY.guest(PREFIX + code, i, () => {});
      tries.push(c);
      c.on('open', () => {
        if (!alive() || link) return c.end();
        link = c; heard = Date.now(); tries.forEach(x => { if (x !== c) x.end(); });
        c.on('data', m => { if (alive() && m) { heard = Date.now(); got(m); } });
        c.on('close', () => { if (alive()) { link = null; joinRoom(true); } });
        send({ t: 'join', name: myName, token, ...look });
      });
    }
    setTimeout(() => { if (alive() && !link) { hangUp(); go('home', `Room ${code} tidak ditemukan. Periksa kodenya, dan pastikan pembuat room masih membuka halamannya.`); } }, 15000);
  }
  setInterval(() => {
    if (role === 'guest' && link) {
      send({ t: 'ping' }); if (Date.now() - heard > (screen === 'race' ? 20000 : 90000)) { link = null; joinRoom(true); }
    } else if (role === 'host' && !solo) for (const p of players.slice()) {
      if (!p.conn) continue;
      send({ t: 'ping', s: screen }, p.conn); const quiet = Date.now() - p.heard;
      if (screen === 'race' ? quiet > 14000 && p.on : quiet > 90000) { p.on = false; p.conn.close(); }
    }
  }, 4000);
  // Kabar dari HP lain diperiksa dulu bentuknya.
  function cleanEvent(e) {
    if (!e || !Number.isInteger(e.id)) return null;
    const n = typeof e.n === 'string' && /^[\w-]{0,30}$/.test(e.n) ? e.n : '';
    if (e.k === 'fin') return Number.isFinite(e.t) && e.t > 0 ? { k: 'fin', id: e.id, t: e.t } : null;
    if (e.k === 'use') return Object.hasOwn(ITEMS, e.it) && Number.isFinite(e.p) && Number.isFinite(e.lat) && n ? { k: 'use', id: e.id, it: e.it, n, p: e.p, lat: clamp(e.lat, -14, 14), to: Number.isInteger(e.to) ? e.to : 0 } : null;
    if (e.k === 'hit') return Object.hasOwn(ITEMS, e.it) ? { k: 'hit', id: e.id, n, it: e.it, by: Number.isInteger(e.by) ? e.by : 0 } : null;
    return null;
  }
  function got(m) {
    if (Array.isArray(m.list) && m.t !== 'start') list = m.list.slice(0, MAX).map(tidy);
    switch (m.t) {
      case 'hi': me = +m.id; BOARD.share(x => send(x)); break;
      case 'hist': BOARD.merge(m.recs); break;
      case 'full': hangUp(); return go('home', `Room itu sudah penuh. Maksimal ${MAX} pemain.`);
      case 'leave': hangUp(); endRace(); return go('home', 'Pembuat room keluar, jadi room ditutup.');
      case 'room': if (role === 'guest') track = pickOf(m.track, 5); if (screen === 'lobby') render(); break;
      case 'lobby': if (role === 'guest') { endRace(); go('lobby'); } break;
      case 'busy': if (screen !== 'race') go('wait', 'Balapan sedang berjalan. Anda ikut di balapan berikutnya.'); break;
      case 'start': begin(m); break;
      case 's': if (race && role === 'guest') race.take(m.k); break;
      case 'e': { const e = cleanEvent(m.e); if (e && race && role === 'guest') race.apply(e); break; }
      case 'final': finish(m); break;
      case 'ping': if (role === 'guest' && m.s && (m.s === 'race') !== (screen === 'race') && !(m.s === 'race' && screen === 'wait') && screen !== 'home') send({ t: 'sync' });
    }
  }
  const tidy = p => ({ id: +p.id, name: cleanName(p.name), char: pickOf(p.char, 8), car: pickOf(p.car, 6), bot: !!p.bot, total: +p.total || 0 });

  /* ---------- Balapan ---------- */
  let race = null, t0 = 0, acc = 0, sent = 0, firstFin = 0, over = false, tapUse = false, lastLap = 1, warned = new Set(), beep = 0;
  function startRace() {
    if (role !== 'host') return;
    players = players.filter(p => p === players[0] || p.conn);
    const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const free = mix(CHARS.map((_, i) => i).filter(i => !players.some(p => p.char === i))), cars = mix(CARS.map((_, i) => i)), grid = pub();
    for (let i = 0; grid.length < MAX; i++) grid.push({ id: 100 + i, name: CHARS[free[i]].name, char: free[i], car: cars[i % cars.length], bot: true });
    all({ t: 'start', track, list: mix(grid), seed: Math.floor(Math.random() * 1e9) });
  }
  function begin(m) {
    if (!Array.isArray(m.list)) return;
    const grid = m.list.slice(0, MAX).map(tidy); if (!grid.some(p => p.id === me)) return;
    track = pickOf(m.track, 5); BOARD.hide(); SOUND.open(); SCENE.setTrack(track);
    race = new Race({ track, list: grid, mine: role === 'host' ? grid.filter(p => p.bot || p.id === me).map(p => p.id) : [me], seed: (+m.seed || 1) + me * 97 });
    SCENE.start(grid, me); t0 = performance.now() + LEAD; acc = 0; firstFin = 0; over = false; tapUse = false; lastLap = 1; beep = 0; warned = new Set(); hud = {}; keys.clear(); touch.steer = 0; touch.drift = touch.brake = false;
    go('race'); shout(''); SOUND.stop();
    CATAT.mulai({ cara: solo ? 'bot' : 'room', peran: solo ? undefined : role === 'host' ? 'pembuat' : 'tamu', pemain: grid.filter(p => !p.bot).length });
  }
  function endRace() { race = null; SOUND.stop(); SOUND.hush(); }
  function pulse(now, dt) {
    const R = race, k = R.kart(me), wall = (now - t0) / 1000;
    if (wall - R.time > .35) { if (solo) t0 = now - R.time * 1000; else R.time = wall; } // layar sempat ditinggal
    acc = Math.min(acc + dt, .2);
    while (acc >= STEP) { acc -= STEP; R.step({ [me]: input() }); tapUse = false; }
    if (R.time < 0) { const n = Math.ceil(-R.time); if (n !== beep && n <= 3) { beep = n; shout(n, true); SOUND.play('siap'); } }
    else if (beep !== -1) { beep = -1; shout('Mulai!', true, 900); SOUND.play('go'); SOUND.music(track); }
    for (const e of R.out.splice(0)) { const m = { t: 'e', e }; if (role === 'host') players.forEach(p => send(m, p.conn)); else send(m); }
    if (!solo && now - sent > 125) { sent = now; const m = { t: 's', k: R.pack(role === 'host') }; if (role === 'host') players.forEach(p => send(m, p.conn)); else send(m); }
    for (const e of R.ev.splice(0)) event(e, k);
    if (screen === 'race') { paintHud(R, k); SOUND.engine(k.v, k.boost > 0, k.drift); }
    SCENE.frame(R, k, acc / STEP, now / 1000, dt, k.fin !== null || screen === 'result');
  }
  const nameOf = id => { const k = race.kart(id); return k ? k.name : ''; };
  function event(e, k) {
    SCENE.fx(e, e.id === me); const mine = e.id === me;
    if (e.k === 'use') {
      if (e.it === 'telolet') { if (mine || near(e.id, k)) SOUND.play('telolet'); }
      else if (e.it === 'angsa') SOUND.play('angsa'); else if (mine) SOUND.play(e.it === 'jamu' ? 'turbo' : 'lempar');
    } else if (e.k === 'hit') {
      if (mine) { SOUND.play('kena'); shout({ pisang: 'Kepeleset!', sandal: 'Kena sandal!', telolet: 'Kaget telolet!', angsa: 'Dipatok angsa!' }[e.it], false, 1300); }
      else if (e.by === me) toast(`${nameOf(e.id)} kena ${ITEMS[e.it].toLowerCase()} Anda!`);
    } else if (e.k === 'fin') {
      const n = race.order().findIndex(x => x.id === e.id) + 1;
      if (mine) { shout(n === 1 ? 'Juara 1!' : `Finis ke-${n}`, false, 4000); SOUND.stop(); SOUND.hush(); SOUND.play(n === 1 ? 'menang' : 'kalah'); }
    } else if (mine && screen === 'race' && ['drift', 'ngebut', 'turbo', 'lompat', 'mendarat', 'kotak', 'dapat', 'senggol'].includes(e.k)) SOUND.play(e.k);
  }
  const near = (id, k) => { const o = race.kart(id); return o && Math.hypot(o.x - k.x, o.z - k.z) < 60; };
  // Pembuat room menutup balapan setelah semua orang finis, atau 35 detik setelah orang pertama finis.
  setInterval(() => {
    if (!race || role !== 'host' || over || screen !== 'race') return;
    const humans = race.karts.filter(k => !k.bot), done = humans.filter(k => k.fin !== null), now = performance.now();
    if (done.length && !firstFin) firstFin = now;
    if (!(humans.length && done.length === humans.length && now - firstFin > 2600) && !(firstFin && now - firstFin > 35000) && now - t0 < 420000) return;
    if (done.length === humans.length && !race.fade) { race.fade = now; return; }
    if (race.fade && now - race.fade < 2200) return;
    over = true;
    const res = race.order().map((k, i) => ({ id: k.id, name: k.name, char: k.char, bot: k.bot, fin: k.fin, pts: POINTS[i] }));
    for (const p of players) { const r = res.find(x => x.id === p.id); if (r) p.total += r.pts; }
    const people = res.filter(r => players.some(p => p.id === r.id));
    const rec = solo ? null : BOARD.record(people.map((r, i) => ({ name: r.name, score: r.pts, win: i === 0 })));
    all({ t: 'final', res, list: pub(), rec });
  }, 250);
  function finish(m) {
    if (!race || !Array.isArray(m.res)) return;
    if (m.rec) BOARD.merge([m.rec]);
    results = m.res.slice(0, MAX).map(r => ({ ...tidy(r), fin: Number.isFinite(r.fin) ? r.fin : null, pts: +r.pts || 0 }));
    const spot = results.findIndex(r => r.id === me); CATAT.selesai({ hasil: spot === 0 ? 'menang' : 'kalah' });
    const k = race.kart(me); if (k) k.auto = true; SOUND.stop(); SOUND.hush(); shout(''); go('result');
  }

  /* ---------- Layar balapan ---------- */
  const svg = s => `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`, line = 'stroke="#1b2340" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const ICON = {
    pisang: svg(`<path d="M24 8l4 3c1 8 5 16 14 22-8 2-14-1-17-6 1 7 0 12-4 15-3-5-3-10-1-16-4 6-9 8-15 7 9-6 13-13 15-22z" fill="#ffd92e" ${line}/>`),
    sandal: svg(`<path d="M17 5c8-2 14 4 13 13-1 6 3 11 1 18-2 8-14 9-17 1-2-6 1-10 0-16C13 14 11 7 17 5z" fill="#4f9cf0" ${line}/><path d="M22 14L14 25M22 14l8 11" fill="none" stroke="#e8402c" stroke-width="5" stroke-linecap="round"/>`),
    jamu: svg(`<path d="M19 5h10v9c6 3 8 8 8 14v10q0 5-5 5H16q-5 0-5-5V28c0-6 2-11 8-14z" fill="#8fd14f" ${line}/><path d="M11 26h26v10H11z" fill="#fff" ${line}/><path d="M26 24l-7 8h5l-2 7 8-9h-5z" fill="#ff8b24"/>`),
    telolet: svg(`<path d="M5 20h9L30 9v30L14 28H5z" fill="#ffd23f" ${line}/><path d="M36 16q5 8 0 16M41 11q8 13 0 26" fill="none" stroke="#35d0c0" stroke-width="4" stroke-linecap="round"/>`),
    angsa: svg(`<path d="M9 28c5-3 11-2 14-1 2-6-3-9-2-15 1-7 11-8 13-1l7 4-8 2c0 6 5 9 4 16-1 7-7 9-14 9C14 42 10 36 9 28z" fill="#fff" ${line}/><path d="M34 11l8 4-8 2z" fill="#ff8b24" ${line}/><circle cx="28" cy="12" r="2.4" fill="#1b2340"/><path d="M23 7l8 2" ${line}/>`)
  };
  let hud = {}, shoutTimer;
  function shout(text, big, ms) { const el = $('shout'); clearTimeout(shoutTimer); el.className = 'num' + (big ? ' big' : ''); el.innerHTML = text === '' ? '' : `<span>${esc(text)}</span>`; if (ms) shoutTimer = setTimeout(() => { el.innerHTML = ''; }, ms); }
  const set1 = (k, v, fn) => { if (hud[k] !== v) { hud[k] = v; fn(v); } };
  const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0').replace('.', ',')}`;
  let mapTick = 0;
  function paintHud(R, k) {
    set1('p', R.order().indexOf(k) + 1, v => { $('place').innerHTML = `${v}<small>/${R.karts.length}</small>`; });
    const lap = R.lap(k); set1('l', `Putaran ${lap}/${LAPS}`, v => { $('lap').textContent = v; });
    if (lap > lastLap && k.fin === null) { lastLap = lap; if (lap === LAPS) { shout('Putaran terakhir!', false, 1700); SOUND.play('akhir'); SOUND.speed(1.18); } }
    const kind = Object.keys(ITEMS), show = k.item || (k.roll > 0 ? kind[Math.floor(k.roll * 12) % 5] : '');
    set1('i', show + (k.roll > 0 ? '~' : ''), () => { $('slot').className = k.roll > 0 ? 'roll' : show ? 'full' : ''; $('slot').innerHTML = (ICON[show] || '') + `<b>${k.item ? ITEMS[k.item] : ''}</b>`; });
    for (const h of R.haz) if (h.to === me && !warned.has(h.n)) { warned.add(h.n); SOUND.play('awas'); shout(h.k === 'angsa' ? 'Awas angsa!' : 'Awas sandal!', false, 1000); }
    const back = R.time > 1 && k.v > 4 && Math.cos(k.a - R.track.at(k.p).a) < -.3; if (back !== !!hud.back) { hud.back = back; shout(back ? 'Salah arah!' : ''); }
    if (++mapTick % 4 === 0) SCENE.minimap($('map'), R, k, DOT);
  }

  /* ---------- Kontrol. Gas otomatis. ---------- */
  const keys = new Set(), touch = { steer: 0, drift: false, brake: false, id: null, x: 0 };
  const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'b', KeyS: 'b', Space: 'd', ShiftLeft: 'd', ShiftRight: 'd', KeyE: 'u', Enter: 'u', KeyX: 'u', ArrowUp: 'u' };
  const input = () => ({ steer: clamp((keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + touch.steer, -1, 1), drift: keys.has('d') || touch.drift, brake: keys.has('b') || touch.brake, use: tapUse });
  document.addEventListener('keydown', e => {
    if (screen === 'home' && e.key === 'Enter' && e.target.id === 'code') return DO.join();
    const k = KEY[e.code]; if (screen !== 'race' || !k || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); if (k === 'u') { if (!e.repeat) tapUse = true; } else keys.add(k);
  });
  document.addEventListener('keyup', e => { const k = KEY[e.code]; if (k) keys.delete(k); });
  addEventListener('blur', () => { keys.clear(); touch.steer = 0; touch.drift = touch.brake = false; });
  const pad = $('steer'), knob = pad.firstElementChild;
  // Geser jempol kiri: makin jauh, makin tajam beloknya.
  pad.addEventListener('pointerdown', e => { if (touch.id !== null) return; touch.id = e.pointerId; pad.setPointerCapture(e.pointerId); const r = knob.getBoundingClientRect(), c = r.left + r.width / 2; touch.x = Math.abs(e.clientX - c) < 95 ? c : e.clientX; slide(e); });
  const slide = e => { if (e.pointerId !== touch.id) return; const d = clamp((e.clientX - touch.x) / 48, -1, 1); touch.steer = Math.abs(d) < .1 ? 0 : d; knob.style.translate = d * 46 + 'px 0'; };
  pad.addEventListener('pointermove', slide);
  for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, e => { if (e.pointerId === touch.id) { touch.id = null; touch.steer = 0; knob.style.translate = ''; } });
  for (const k of ['drift', 'brake']) { const b = $(k), off = () => { touch[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); touch[k] = true; b.classList.add('on'); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  $('item').addEventListener('pointerdown', () => { tapUse = true; });
  document.addEventListener('contextmenu', e => { if (screen === 'race') e.preventDefault(); });
  document.addEventListener('touchmove', e => { if (screen === 'race') e.preventDefault(); }, { passive: false });

  /* ---------- Layar menu ---------- */
  let pics = { chars: [], cars: [] };
  const img = (l, i) => l[i] ? `<img src="${l[i]}" alt="">` : '';
  const MAPS = TRACKS.map(d => { const T = new Track(d), xs = T.pt.map(p => p.x), zs = T.pt.map(p => p.z), a = Math.min(...xs), b = Math.min(...zs), w = Math.max(...xs) - a, h = Math.max(...zs) - b, th = SCENE.THEME[d.theme];
    const path = T.pt.filter((_, i) => i % 6 === 0).map((p, i) => `${i ? 'L' : 'M'}${Math.round(p.x - a)} ${Math.round(p.z - b)}`).join('') + 'z';
    return `<svg viewBox="-30 -30 ${Math.round(w + 60)} ${Math.round(h + 60)}" style="background:linear-gradient(${th.sky[0]},${th.sky[1]} 45%,${th.ground[0]} 45%)" aria-hidden="true"><path d="${path}" fill="none" stroke="#1b2340" stroke-width="34" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#fff" stroke-width="17" stroke-linejoin="round"/></svg>`; });
  function go(s, msg = '') { $('toast').classList.remove('on'); screen = s; status = msg; if (s === 'home' || s === 'lobby') CATAT.batal(); render(); $('app').scrollTop = 0; }
  function render() {
    const y = $('app').scrollTop; $('race').hidden = screen !== 'race'; $('app').hidden = screen === 'race';
    $('app').innerHTML = screen === 'race' ? '' : { home, wait, lobby, result }[screen](); $('app').scrollTop = y;
    if (screen !== 'race' && !race) SCENE.setTrack(track);
  }
  const soundBtn = () => `<button class="btn line" data-do="sound">Suara: ${SOUND.on ? 'nyala' : 'mati'}</button>`, boardBtn = '<button class="btn line" data-do="board">Leaderboard</button>';
  // Kualitas gambar: otomatis menyesuaikan perangkat, atau dipilih sendiri.
  const GFX = { auto: 'Otomatis', tinggi: 'Tinggi', sedang: 'Sedang', ringan: 'Ringan' }; let gfx = GFX[load('balap-grafis')] ? load('balap-grafis') : 'auto', grade = '';
  const last = () => { const x = load('balap-grafis-auto'); return x && Date.now() - x.t < 7 * 864e5 ? x.g : null; }; // hasil penyesuaian diingat seminggu
  const applyGfx = () => { grade = SCENE.quality(gfx, last(), g => { grade = g; save('balap-grafis-auto', { g, t: Date.now() }); pics = SCENE.thumbs(); render(); }); };
  const gfxBtn = () => `<button class="btn line" data-do="gfx">Grafis: ${GFX[gfx]}${gfx === 'auto' ? ` (${GFX[grade]})` : ''}</button>`;
  const home = () => `<div><h1>Balap Kampung</h1><p>Balap mobil lucu dengan item kejutan, 1 sampai ${MAX} orang.</p></div>
    <label>Nama Anda<input id="name" maxlength="14" autocomplete="nickname" value="${esc(myName)}"></label>
    <div class="row"><button class="btn main" data-do="solo">Lawan bot</button><button class="btn" data-do="create">Buat room</button></div>
    <div class="row"><label>Kode room<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 digit" value="${esc(typed)}"></label><button class="btn" data-do="join">Masuk room</button></div>
    ${status ? `<p role="status"><b>${esc(status)}</b></p>` : ''}<div class="row"><a class="btn line" href="../">Game lain</a>${boardBtn}</div><div class="row">${soundBtn()}${gfxBtn()}</div>`;
  const wait = () => `<h2>${esc(status)}</h2><button class="btn line" data-do="leave">Batal</button>`;
  const pct = (v, a, b) => Math.round(18 + 82 * (v - a) / (b - a)) + '%';
  const how = () => `<details><summary>Cara main</summary><ul class="how"><li>${ICON.jamu}<span><b>Drift</b> Tahan sambil belok sampai percikan biru atau oranye, lalu lepas untuk ngebut.</span></li>
    ${[['pisang', 'Jatuhkan di belakang, yang lewat kepeleset.'], ['sandal', 'Mengejar pembalap di depan Anda.'], ['jamu', 'Ngebut 2 detik.'], ['telolet', 'Mengagetkan semua yang dekat dan mengusir angsa.'], ['angsa', 'Mengejar pemimpin balapan.']].map(([k, s]) => `<li>${ICON[k]}<span><b>${ITEMS[k]}</b> ${s}</span></li>`).join('')}</ul>
    <p class="soft">Gas otomatis. Laptop: panah atau A/D untuk belok, spasi untuk drift, E untuk item, S untuk rem. HP: geser jempol kiri untuk belok.</p></details>`;
  const lobby = () => { const c = CARS[look.car], host = role === 'host';
    return `${solo ? '<h2>Siap balapan?</h2>' : `<div><p>Kode room</p><div class="code num">${esc(code)}</div></div><ul class="seats">${list.map(p => `<li>${img(pics.chars, p.char)}<span>${esc(p.name)}${p.id === me ? ' (Anda)' : ''}</span></li>`).join('')}${list.length < MAX ? `<li class="empty">${MAX - list.length} kursi diisi bot</li>` : ''}</ul>`}
    <h3>Karakter</h3><div class="pick">${CHARS.map((x, i) => `<button data-char="${i}" aria-pressed="${i === look.char}">${img(pics.chars, i)}${x.name}<small>${x.kind}</small></button>`).join('')}</div>
    <h3>Mobil</h3><div class="pick cars">${CARS.map((x, i) => `<button data-car="${i}" aria-pressed="${i === look.car}">${img(pics.cars, i)}${x.name}</button>`).join('')}</div>
    <div class="bars"><span>Kecepatan</span><i style="--w:${pct(c.top, .975, 1.025)}"></i><span>Belok</span><i style="--w:${pct(c.turn, .92, 1.12)}"></i><span>Tarikan</span><i style="--w:${pct(c.acc, .85, 1.2)}"></i></div>
    <h3>Map${host ? '' : ' (dipilih pembuat room)'}</h3><div class="pick maps">${TRACKS.map((x, i) => `<button data-map="${i}" aria-pressed="${i === track}" ${host ? '' : 'disabled'}>${MAPS[i]}${x.name}</button>`).join('')}</div>${how()}
    <div class="row"><button class="btn line" data-do="leave">Keluar</button>${soundBtn()}${gfxBtn()}</div>
    <div class="row go">${host ? `<button class="btn main" data-do="start">Mulai balapan</button>${solo ? '' : '<button class="btn" data-do="copy">Salin undangan</button>'}` : '<p><b>Tunggu pembuat room memulai.</b></p>'}</div>`; };
  const result = () => { const n = results.findIndex(r => r.id === me) + 1, total = id => (list.find(p => p.id === id) || {}).total;
    return `<h2>${n === 1 ? 'Anda juara 1!' : `Anda finis ke-${n}`}</h2><ol class="board">${results.map((r, i) => `<li class="${r.id === me ? 'me' : ''}"><b class="num">${i + 1}</b>${img(pics.chars, r.char)}<span>${esc(r.name)}<small>${r.fin === null ? 'Belum finis' : clock(r.fin)}${total(r.id) > r.pts ? `, total ${total(r.id)} poin` : ''}</small></span><b class="num">+${r.pts}</b></li>`).join('')}</ol>
    <div class="row">${role === 'host' ? '<button class="btn main" data-do="start">Balapan lagi</button><button class="btn" data-do="lobby">Ganti mobil atau map</button>' : '<p>Tunggu pembuat room untuk balapan lagi.</p>'}</div><div class="row">${boardBtn}<button class="btn line" data-do="leave">Keluar</button></div>`; };

  function readName() { myName = cleanName($('name').value); if (!myName) { status = 'Isi nama dulu.'; render(); $('name').focus(); return false; } save('kribo-name', myName); return true; }
  let sure = 0;
  const DO = {
    create() { if (readName()) openRoom(); },
    join() { if (!readName()) return; if (!/^\d{5}$/.test(typed)) { status = 'Kode room terdiri dari 5 angka.'; render(); return $('code').focus(); } code = typed; joinRoom(); },
    solo() { if (!readName()) return; hangUp(); role = 'host'; solo = true; nextId = 1; players = [newPlayer(myName, look)]; me = players[0].id; list = pub(); go('lobby'); },
    start: startRace, board: BOARD.show,
    lobby() { endRace(); all(roomMsg()); all({ t: 'lobby' }); go('lobby'); },
    quit() { if (Date.now() - sure > 3000) { sure = Date.now(); return toast('Tekan Keluar sekali lagi'); } if (solo) return DO.lobby(); DO.leave(); },
    leave() {
      if (role === 'host') players.forEach(p => send({ t: 'leave' }, p.conn)); else send({ t: 'leave' });
      const n = net, tr = tries; session++; net = link = null; tries = []; players = []; list = []; role = null; solo = false; endRace();
      setTimeout(() => { if (n) n.end(); tr.forEach(c => c.end()); }, 700); go('home');
    },
    copy() { const url = `${location.href.split('#')[0]}#${code}`; navigator.clipboard.writeText(`Ayo balapan! Kode room: ${code}\n${url}`).then(() => toast('Undangan disalin'), () => toast(url)); },
    sound() { if ($('name')) myName = cleanName($('name').value); SOUND.on = !SOUND.on; save('kribo-sound', SOUND.on); render(); },
    gfx() { if ($('name')) myName = cleanName($('name').value); const k = Object.keys(GFX); gfx = k[(k.indexOf(gfx) + 1) % 4]; save('balap-grafis', gfx); save('balap-grafis-auto', null); applyGfx(); pics = SCENE.thumbs(); render(); }
  };
  function choose(d) {
    if (d.map !== undefined) { if (role !== 'host') return; track = +d.map; save('balap-map', track); for (const p of players) send(roomMsg(), p.conn); }
    else {
      if (d.char !== undefined) look.char = +d.char; else look.car = +d.car; save('balap-look', look);
      if (role === 'host') { Object.assign(players[0], look); all(roomMsg()); } else send({ t: 'pick', ...look });
    }
    SOUND.play('pilih'); render();
  }
  SOUND.on = load('kribo-sound') !== false;
  document.addEventListener('click', e => { SOUND.open(); const b = e.target.closest('[data-do]'), c = e.target.closest('[data-char],[data-car],[data-map]'); if (b) DO[b.dataset.do](); else if (c) choose(c.dataset); });
  document.addEventListener('input', e => { if (e.target.id === 'code') typed = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); });

  if (!SCENE.init($('stage'))) $('app').innerHTML = '<h2>Gambar 3D tidak bisa dibuka</h2><p>Periksa internet lalu muat ulang, atau coba browser lain.</p><a class="btn" href="../">Game lain</a>';
  else {
    applyGfx(); render(); pics = SCENE.thumbs(); render();
    let last = performance.now();
    const loop = now => {
      requestAnimationFrame(loop); const dt = Math.min(.25, Math.max(0, (now - last) / 1000)); last = now;
      if (race) pulse(now, dt); else SCENE.menu(look.char, look.car, now / 1000, dt, innerWidth > 860 || innerHeight <= 520);
    };
    requestAnimationFrame(loop);
  }
}
