/* Menu, room, dan jalannya permainan. Tiap HP memainkan lagunya sendiri dengan deretan panah yang sama,
   lalu hanya nilai tiap ronde yang dikirim. Jadi koneksi lambat tidak mengganggu ketukan. */
{
  const PREFIX = 'joget-kribo-q5v9rm31-';
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { ROUNDS, MAX, TEMPO, GRADE } = JOGET;
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ } };
  const num = n => Math.round(n).toLocaleString('id-ID');
  const token = Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
  const cleanName = s => String(s || '').trim().slice(0, 14);
  const int = (x, top) => Math.max(0, Math.min(top, Math.floor(Number(x)) || 0));
  const ICON = [0, 1, 2, 3].map(d => $('keys').children[d].innerHTML);

  let myName = cleanName(load('kribo-name') || load('mj-name'));
  let typed = /^#\d{5}$/.test(location.hash) ? location.hash.slice(1) : '', status = '';
  let screen = 'home';             // home | wait | lobby | busy | play | result
  let role = null, solo = false;   // host | guest
  let code = '', me = 0, session = 0, net = null, link = null, tries = [], heard = 0;
  let list = [];                   // { id, name, look, score, count, best, on }
  let game = null, tempo = 1, red = load('joget-merah') !== false, record = false;
  let players = [], nextId = 1, ended = new Set(); // hanya di pembuat room
  const dancers = new Map();

  // Lagu sendiri. lagu = { id, name, bpm, at } yang dibagikan ke room. Suaranya tidak pernah dikirim.
  // milik = file yang sudah dibuka di HP ini: { id, buf, fix }, ukur = hasil hitungan di pembuat room.
  let lagu = null, milik = null, ukur = null, part = 0, half = false, reading = '';
  // Lagu YouTube hanya diterima kalau ada di daftar sendiri.
  const cleanLagu = x => { const v = x && VIDEO.LIST.find(l => l.id === x.id); return v ? (x.at >= 0 && x.at < 900 ? { yt: true, id: v.id, name: v.name, bpm: v.bpm, at: +x.at } : null) : cleanFile(x); };
  const cleanFile = x => x && /^[0-9a-f]{16}$/.test(x.id) && x.bpm >= 60 && x.bpm <= 160 && x.at >= 0 && x.at < 3600 ? { id: x.id, name: String(x.name || '').slice(0, 60), bpm: +x.bpm, at: +x.at } : null;
  const punya = () => !!(lagu && (lagu.yt ? VIDEO.ready === lagu.id : milik && milik.id === lagu.id));
  let chase = 0;
  const hush = () => { clearInterval(chase); SOUND.stop(); VIDEO.pause(); };

  const BOARD = PAPAN.create('joget-history', 'Nilai');
  let lastRec = null; // catatan lagu terakhir, untuk pemain yang melewatkan pengumuman hasil

  let toastTimer;
  function toast(m) { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2200); }

  /* ---------- Koneksi ---------- */
  const send = (m, c = link) => { if (c && c.open) c.send(m); };
  function hangUp() {
    session++;
    if (net) net.end();
    tries.forEach(c => c.end());
    net = link = null; tries = [];
  }
  function all(m) { for (const p of players) send(m, p.conn); got(m); } // pembuat room menjalankan pesannya juga
  const pub = () => players.map(p => ({ id: p.id, name: p.name, look: p.look, score: p.score, count: p.count, best: p.best, on: p.on, song: !!(lagu && p.song === lagu.id) }));
  const roomMsg = () => ({ t: 'room', list: pub(), tempo, red, lagu });
  function newPlayer(name, extra) {
    const look = [0, 1, 2, 3].find(l => !players.some(p => p.look === l));
    return { id: nextId++, name, look, score: 0, count: [0, 0, 0, 0, 0], best: 0, on: true, ...extra };
  }
  function openRoom() {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'host'; solo = false; nextId = 1; players = []; players.push(newPlayer(myName)); me = players[0].id; list = pub();
    code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
    go('wait', 'Membuat room…');
    let up = false;
    net = RELAY.host(PREFIX + code, {
      accept: alive, onBack() {},
      onReady() { if (alive() && !up) { up = true; go('lobby'); } },
      onConn(c) {
        const mine = () => players.find(p => p.conn === c);
        c.on('data', m => {
          if (!alive() || !m) return;
          if (m.t === 'join') return enter(c, m);
          const p = mine(); if (!p) return;
          p.heard = Date.now();
          if (!p.on) { p.on = true; all(roomMsg()); }
          if (m.t === 'r') scored(p, m);
          else if (m.t === 'end') { ended.add(p.id); checkEnd(); }
          else if (m.t === 'punya') { p.song = String(m.id || ''); all(roomMsg()); }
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
      const base = cleanName(m.name) || 'Teman'; let name = base; // nama kembar diberi nomor
      for (let i = 2; players.some(x => x.name.toLowerCase() === name.toLowerCase()); i++) name = `${base.slice(0, 12)} ${i}`;
      p = newPlayer(name, { token: tok, late: screen === 'play' }); players.push(p);
    }
    const old = p.conn; p.conn = c; p.on = true; p.heard = Date.now();
    if (old && old !== c) old.close();
    send({ t: 'hi', id: p.id }, c); BOARD.share(x => send(x, c));
    all(roomMsg()); catchUp(p);
    toast(p.name + ' masuk');
  }
  function catchUp(p) {
    send(roomMsg(), p.conn);
    send(screen === 'play' ? { t: 'busy' } : screen === 'result' ? { t: 'final', list: pub(), rec: lastRec } : { t: 'lobby' }, p.conn);
  }
  // Saat lagu berjalan, tempat pemain yang terputus tetap disimpan.
  function drop(p, left) {
    toast(p.name + (left ? ' keluar' : ' terputus'));
    if (left || screen !== 'play') players = players.filter(x => x !== p); else { p.on = false; p.conn = null; }
    all(roomMsg()); checkEnd();
  }
  function joinRoom(again) {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'guest'; solo = false;
    if (screen === 'play') toast('Terputus, lanjutkan jogetnya. Menyambung lagi…');
    else go('wait', again ? 'Terputus, menyambung lagi…' : `Masuk ke room ${code}…`);
    for (let i = 0; i < RELAY.routes; i++) {
      const c = RELAY.guest(PREFIX + code, i, () => {});
      tries.push(c);
      c.on('open', () => {
        if (!alive() || link) return c.end();
        link = c; heard = Date.now();
        tries.forEach(x => { if (x !== c) x.end(); });
        c.on('data', m => { if (alive() && m) { heard = Date.now(); got(m); } });
        c.on('close', () => { if (alive()) { link = null; joinRoom(true); } });
        send({ t: 'join', name: myName, token });
        if (screen === 'play' && game && game.p) { report(null); if (game.waiting) send({ t: 'end' }); }
      });
    }
    setTimeout(() => {
      if (!alive() || link) return;
      hangUp();
      if (screen !== 'play') go('home', `Room ${code} tidak ditemukan. Periksa kodenya, dan pastikan pembuat room masih membuka halamannya.`);
    }, 15000);
  }
  setInterval(() => {
    if (role === 'guest' && link) {
      send({ t: 'ping' });
      if (Date.now() - heard > (screen === 'play' ? 20000 : 90000)) { link = null; joinRoom(true); }
    } else if (role === 'host' && !solo) {
      const now = Date.now();
      for (const p of players.slice()) {
        if (!p.conn) continue;
        send({ t: 'ping', s: screen }, p.conn);
        const quiet = now - p.heard;
        if (screen === 'play') { if (p.on && quiet > 14000) { p.on = false; all(roomMsg()); checkEnd(); } }
        else if (quiet > 90000) p.conn.close();
      }
    }
  }, 4000);

  /* ---------- Pembuat room ---------- */
  function start() {
    if (role !== 'host' || reading) return;
    if (lagu && lagu.yt && !punya() && !VIDEO.err) return toast('Tekan putar di videonya dulu');
    if (!solo && players.length < 2) return toast('Tunggu minimal satu teman masuk');
    players.forEach(p => { p.score = p.best = 0; p.count = [0, 0, 0, 0, 0]; p.late = false; });
    ended = new Set();
    all({ t: 'start', seed: crypto.getRandomValues(new Uint32Array(1))[0], tempo, red, lagu, list: pub() });
    players.forEach(p => { if (p.skill) p.bot = new JOGET.Bot(game.song, p.skill); });
  }
  function scored(p, m) {
    if (screen !== 'play' || p.late) return;
    p.score = int(m.score, game.song.max); p.best = int(m.best, ROUNDS);
    if (Array.isArray(m.count)) p.count = [0, 1, 2, 3, 4].map(i => int(m.count[i], ROUNDS));
    all({ t: 'r', id: p.id, g: m.g === null ? null : int(m.g, 4), r: int(m.r, ROUNDS - 1), list: pub() });
  }
  function endSong() {
    const human = players.filter(p => !p.skill && !p.late), top = order(human)[0];
    lastRec = solo ? null : BOARD.record(human.map(p => ({ name: p.name, score: p.score, win: p === top && p.score > 0 })));
    all({ t: 'final', list: pub(), rec: lastRec });
  }
  function checkEnd() {
    if (role === 'host' && screen === 'play' && ended.has(me) && players.every(p => !p.on || p.late || p.skill || ended.has(p.id))) endSong();
  }

  /* ---------- Pesan, dijalankan di semua layar ---------- */
  function got(m) {
    if (Array.isArray(m.list)) list = m.list.slice(0, MAX).map(p => ({ id: +p.id, name: cleanName(p.name), look: int(p.look, 3), score: +p.score || 0, best: +p.best || 0, count: [0, 1, 2, 3, 4].map(i => int((p.count || [])[i], ROUNDS)), on: !!p.on, song: !!p.song }));
    switch (m.t) {
      case 'hi': me = +m.id; BOARD.share(x => send(x)); break;
      case 'hist': BOARD.merge(m.recs); break;
      case 'full': hangUp(); return go('home', `Room itu sudah penuh. Maksimal ${MAX} pemain.`);
      case 'leave': hangUp(); hush(); noSong(); game = role = null; list = []; dancers.clear(); return go('home', 'Pembuat room keluar, jadi room ditutup.');
      case 'room':
        if (role === 'guest') { tempo = int(m.tempo, TEMPO.length - 1); red = m.red !== false; const old = lagu && lagu.id; lagu = cleanLagu(m.lagu); video(); if (punya() && old !== lagu.id) send({ t: 'punya', id: lagu.id }); }
        if (screen === 'play') chips(); else if (screen === 'lobby' || screen === 'result') render();
        break;
      case 'lobby': if (role === 'guest' && screen !== 'play') { game = null; go('lobby'); } break;
      case 'busy': if (screen !== 'play') go('busy'); break;
      case 'start': begin(m.seed >>> 0, int(m.tempo, TEMPO.length - 1), m.red !== false, cleanLagu(m.lagu)); break;
      case 'r': if (screen === 'play') { if (m.id !== me && m.g !== null) perform(m.id, m.r, m.g); chips(); } break;
      case 'final': if (m.rec) BOARD.merge([m.rec]); if (screen !== 'play' || game.waiting) finish(); break;
      case 'ping': // ada pesan yang terlewat saat jaringan putus sebentar
        if (role === 'guest' && m.s && screen !== 'wait' && (m.s === 'play' ? !['play', 'busy'].includes(screen) : screen === 'busy' || (screen === 'play' && game.waiting))) send({ t: 'sync' });
    }
  }

  /* ---------- Permainan ---------- */
  function begin(seed, tp, merah, lg) {
    SOUND.open(); BOARD.hide();
    const s = JOGET.song(seed, tp, merah, lg ? lg.bpm : undefined);
    hush(); lagu = lg;
    dancers.clear();
    game = { song: s, p: new JOGET.Player(s), t0: performance.now() + (4 * s.beat + 1) * 1000, last: new Map(), plan: [], shown: -1 };
    const g = game;
    CATAT.mulai({ cara: solo ? 'bot' : 'room', peran: solo ? undefined : role === 'host' ? 'pembuat' : 'tamu', pemain: solo ? 1 : list.length });
    if (punya() && lg.yt) {
      g.t0 += 1e4; SOUND.guide(() => g.t0, s.beat, ROUNDS * 2);
      follow(g, lg, VIDEO.lead(lg.bpm), true, () => { SOUND.music(g.t0, s.beat, ROUNDS * 2, 1); toast('Videonya tersendat, jadi dipakai irama bawaan'); });
    } else if (punya()) SOUND.track(game.t0, milik.buf, lg.at + milik.fix, s.beat, ROUNDS * 2, false, () => toast('Suara di perangkat ini tersendat, jadi dipakai irama bawaan')); else SOUND.music(game.t0, s.beat, ROUNDS * 2, tp);
    go('play');
    shout('Siap-siap!', '', 'Ketik panahnya, lalu JOGET di ketukan ke-4');
  }
  // Jam permainan mengikuti posisi video, jadi waktu memuat video tidak menggeser panah.
  function follow(g, lg, before, game8, lost) {
    const since = performance.now(), beat = 60 / lg.bpm; let locked = false, bad = 0;
    clearInterval(chase); VIDEO.play(lg.at - before, SOUND.on);
    chase = setInterval(() => {
      if (screen === 'play') VIDEO.unfocus();
      const now = performance.now(), off = VIDEO.at(), t0 = off === null ? 0 : (lg.at - off) * 1000;
      const quit = () => { clearInterval(chase); VIDEO.pause(); if (!locked) g.t0 = now + (4 * beat + 1) * 1000; lost(); };
      if (!locked) {
        g.t0 = now + 1e4;
        if (off !== null) { locked = true; g.t0 = t0; if (game8) while (g.t0 < now + 1500) g.t0 += beat * 8000; g.skip = g.t0 - t0; } // videonya mulai kelewat jauh
        else if (now - since > 12000 || !VIDEO.ready) quit();
        return;
      }
      if (g.song && now - g.t0 > g.song.len * 1000) return clearInterval(chase);
      const d = off === null ? 0 : t0 + g.skip - g.t0;
      if (!VIDEO.playing || Math.abs(d) > 350) { if (!bad) bad = now; if (now - bad > 1000) quit(); return; }
      bad = 0;
      if (Math.abs(d) > 20) g.t0 += Math.max(-1.2, Math.min(1.2, d)); // digeser pelan, jamnya tidak pernah mundur
    }, 50);
  }
  const songTime = () => (performance.now() - game.t0) / 1000;
  function shout(text, cls = '', small = '') { const el = $('shout'); el.innerHTML = esc(text) + (small ? `<small>${esc(small)}</small>` : ''); el.className = cls; void el.offsetWidth; el.classList.add('go'); clearTimeout(shout.t); shout.t = setTimeout(() => (el.textContent = ''), 1300); }
  const dancer = p => { if (!dancers.has(p.id)) dancers.set(p.id, SCENE.newDancer(p.look)); return dancers.get(p.id); };
  // Setelah JOGET, penari memperagakan panah terakhirnya mengikuti ketukan.
  function perform(id, r, g) {
    const who = list.find(p => p.id === id); if (!who) return;
    const d = dancer(who), now = performance.now(), R = game.song.rounds[r], step = game.song.beat * 500;
    game.last.set(id, g);
    game.plan = game.plan.filter(x => x.d !== d);
    if (g === 4) return SCENE.dance(d, 'gagal', now);
    const n = [5, 4, 3, 2][g];
    R.arrows.slice(-n).forEach((a, i) => game.plan.push({ d, m: a.d, at: now + i * step, hold: step * .9 }));
    if (g === 0) game.plan.push({ d, m: 'gaya', at: now + Math.min(n, R.arrows.length) * step, hold: 500 });
  }
  function report(r) {
    const p = game.p, m = { t: 'r', g: r ? r.g : null, r: r ? r.r : 0, score: p.score, best: p.best, count: p.count };
    if (role === 'host') scored(players.find(x => x.id === me), m); else send(m);
  }
  const WHY = { cepat: 'Kecepetan!', lambat: 'Kelambatan!', kurang: 'Panahnya belum selesai', lewat: 'JOGET-nya terlewat' };
  function settled(r) {
    shout(GRADE[r.g] + (r.chain > 1 ? ' x' + r.chain : ''), 'g' + r.g, WHY[r.why] || (r.pts ? '+' + num(r.pts) : ''));
    SOUND.play('n' + r.g);
    const mine = list.find(p => p.id === me); if (mine) { mine.score = game.p.score; mine.count = game.p.count.slice(); }
    perform(me, r.r, r.g); report(r); chips(); arrows();
  }
  function press(dir) {
    if (screen !== 'play' || game.waiting) return;
    const t = songTime();
    game.p.tick(t).forEach(settled);
    if (game.p.active(t) && game.shown !== game.p.now) arrows();
    const r = dir === 'joget' ? game.p.hit(t) : game.p.press(dir, t);
    if (r.k === 'nilai') return settled(r);
    if (r.k === 'panah') { SOUND.play('p' + dir); marks(); if (r.full) $('hint').textContent = 'JOGET di garis kuning!'; }
    else if (r.k === 'ulang') { SOUND.play('ulang'); marks(); const el = $('arrows'); el.classList.remove('oops'); void el.offsetWidth; el.classList.add('oops'); $('hint').textContent = 'Salah, ulang dari awal'; }
  }
  function arrows() {
    const R = game.p.active(songTime());
    game.shown = R ? R.r : -1;
    $('arrows').innerHTML = R ? R.arrows.map(a => `<span class="${a.red ? 'red' : ''}">${ICON[a.d]}</span>`).join('') : '';
    if (R) { $('round').textContent = `Ronde ${R.r + 1} / ${ROUNDS}`; $('hint').textContent = R.last ? 'Pamungkas, nilai dobel!' : R.arrows.some(a => a.red) ? 'Merah: tekan kebalikannya' : ''; }
    $('chain').textContent = game.p.chain > 1 ? `Perfect x${game.p.chain}` : '';
  }
  const marks = () => [...$('arrows').children].forEach((el, i) => el.classList.toggle('done', i < game.p.typed));
  const order = l => l.slice().sort((a, b) => b.score - a.score || b.count[0] - a.count[0]);
  function chips() {
    const rank = order(list);
    $('chips').innerHTML = list.map(p => { const g = game.last.get(p.id); return `<li class="${p.id === me ? 'me' : ''} ${p.on ? '' : 'off'}"><span>${esc(p.name)}</span><strong>${num(p.score)}</strong><small class="g${g}">#${rank.indexOf(p) + 1} ${g === undefined ? '' : GRADE[g]}</small></li>`; }).join('');
  }

  let before = performance.now();
  function loop(now) { requestAnimationFrame(loop); frame(now); }
  // Browser menghentikan gambar saat halaman tertutup. Skor dan hasil tetap harus jalan.
  setInterval(() => { if (screen === 'play' && performance.now() - before > 400) frame(performance.now()); }, 250);
  const EXTRAS = [0, 1, 2, 3].map(look => ({ id: -look - 1, look, name: '', score: [.35, .75, .2, .5][look] }));
  function frame(now) {
    const dt = Math.min(.05, Math.max(0, now - before) / 1000), sec = now / 1000;
    before = now;
    if (!game) game = { plan: [], next: 0 };
    const g = game;
    let beat = sec / .55;
    if (screen === 'play') {
      const t = songTime(), s = g.song;
      beat = t / s.beat;
      g.p.tick(t).forEach(settled);
      const R = g.p.active(t);
      if (!g.waiting && (R ? R.r : -1) !== g.shown) arrows();
      $('bar').lastElementChild.style.left = 3 + (t < 0 ? 0 : (t % (s.big * 4)) / (s.big * 4)) * 96 + '%';
      if (role === 'host') for (const p of players) if (p.bot) { const r = p.bot.tick(t); if (r) scored(p, { ...r, score: p.bot.p.score, best: p.bot.p.best, count: p.bot.p.count }); }
      if (t > s.len && !g.waiting) {
        g.waiting = true; $('arrows').innerHTML = ''; $('hint').textContent = 'Menunggu pemain lain…';
        if (role === 'host') { ended.add(me); setTimeout(() => { if (game === g && screen === 'play') endSong(); }, lagu && lagu.yt ? 20000 : 8000); checkEnd(); }
        else { send({ t: 'end' }); setTimeout(() => { if (game === g && screen === 'play') { finish(); if (!link) toast('Terputus dari room. Ini skor terakhir yang diterima.'); } }, lagu && lagu.yt ? 26000 : 14000); }
      }
    } else if (now > (g.next || 0)) { // joget santai di menu
      g.next = now + 1100;
      const m = Math.floor(Math.random() * 4);
      (list.length ? list : EXTRAS).forEach((p, i) => g.plan.push({ d: dancer(p), m, at: now + i * 90, hold: 420 }));
    }
    g.plan = g.plan.filter(x => { if (x.at > now) return true; SCENE.dance(x.d, x.m, now, x.hold); return false; });
    const full = list.length ? (g.song ? g.song.max : Infinity) : 1;
    SCENE.fit($('stage'));
    SCENE.draw($('stage'), (list.length ? list : EXTRAS).map(p => {
      const d = dancer(p);
      d.h = 12 + 110 * Math.sqrt(Math.min(1, p.score / full)); // kribo mengembang mengikuti skor
      SCENE.step(d, now, dt, beat);
      return { d, name: p.name, me: p.id === me, off: p.on === false };
    }), now, sec, beat);
  }
  function finish() {
    if (screen === 'result') return render();
    hush();
    const mine = list.find(p => p.id === me), played = screen === 'play';
    record = !!(played && mine && mine.score > (load('joget-best') || 0));
    if (record) save('joget-best', mine.score);
    CATAT.selesai({ hasil: order(list)[0] === mine ? 'menang' : 'kalah' });
    if (played) SOUND.play(order(list)[0] === mine ? 'menang' : 'kalah');
    if (game) { game.plan = []; game.next = 0; }
    go('result');
  }

  /* ---------- Lagu sendiri ---------- */
  const rest = () => new Promise(r => setTimeout(r));
  async function openFile(file) {
    const my = session, wanted = role === 'guest' ? lagu : null;
    const fail = m => { reading = ''; if (screen === 'lobby' || screen === 'result') render(); toast(m); };
    if (file.size > 40e6) return fail('File-nya terlalu besar. Maksimal 40 MB.');
    hush(); reading = 'Membuka lagu…'; render();
    try {
      const bytes = await file.arrayBuffer(), id = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('');
      if (wanted && wanted.id !== id) return fail('File-nya berbeda dengan milik pembuat room. Minta ia mengirim file yang sama.');
      const buf = await SOUND.decode(bytes);
      if (buf.duration > 900) return fail('Lagunya terlalu panjang. Maksimal 15 menit.');
      const { x, sr } = LAGU.shrink(Array.from({ length: Math.min(2, buf.numberOfChannels) }, (_, c) => buf.getChannelData(c)), buf.sampleRate);
      if (my !== session) return (reading = '');
      if (role === 'host') {
        reading = 'Mengukur tempo…'; render(); await rest();
        const u = await LAGU.analyse(x, sr, rest);
        if (my !== session) return (reading = '');
        if (!u || u.dur - u.starts[0] < 60) return fail('Lagunya terlalu pendek. Minimal sekitar 1 menit.');
        ukur = { ...u, id, name: file.name.replace(/\.[a-z0-9]{2,4}$/i, '').trim().slice(0, 60) || 'Lagu sendiri' }; milik = { id, buf, fix: 0 }; part = 0; half = false; reading = '';
        const mine = players.find(p => p.id === me); if (mine) mine.song = id;
        setLagu();
      } else {
        if (!lagu || lagu.id !== id) return fail('Pembuat room sudah mengganti lagunya.');
        const fix = await LAGU.align(x, sr, lagu.bpm, lagu.at);
        milik = { id, buf, fix }; reading = ''; send({ t: 'punya', id });
        if (screen === 'lobby' || screen === 'result') render(); toast('Lagu siap');
      }
    } catch (e) { console.warn(e); fail('File ini tidak bisa dibaca sebagai lagu.'); }
  }
  // Menyusun lagu yang dibagikan dari hasil hitungan dan pilihan pembuat room.
  function setLagu() {
    if (!ukur) lagu = null;
    else { const b = 60 / ukur.bpm; lagu = { ...(ukur.yt && { yt: true }), id: ukur.id, name: ukur.name, bpm: ukur.bpm, at: +(ukur.starts[part] + (half ? b / 2 : 0) + geser() / 1000).toFixed(3) }; }
    hush(); video(); all(roomMsg()); render();
  }
  // Koreksi kecil pembuat room untuk tiap video, dalam milidetik.
  const shifts = load('joget-geser') || {}, geser = () => ukur && ukur.yt && +shifts[ukur.id] || 0;
  function video() {
    if (!lagu || !lagu.yt) return VIDEO.close();
    VIDEO.open(lagu.id, lagu.at - VIDEO.lead(lagu.bpm), k => {
      if (k === 'siap') { if (role === 'host') { const p = players.find(x => x.id === me); if (p) p.song = lagu.id; all(roomMsg()); } else send({ t: 'punya', id: lagu.id }); toast('Lagu siap'); }
      if (screen === 'lobby' || screen === 'result') render();
    });
  }
  const chooser = () => `<label>Lagu<select id="yt"><option value="">Irama bawaan</option><optgroup label="Dari YouTube">${VIDEO.LIST.map(l => `<option value="${l.id}" ${ukur && ukur.id === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</optgroup></select></label>`;
  const videoNote = () => VIDEO.err ? `<p>${VIDEO.err} Anda tetap bisa ikut dengan irama bawaan.</p>` : punya() ? '<small>Lagu siap di HP Anda</small>' : '<p><b>Tekan putar di videonya</b> sampai muncul "Lagu siap". Kalau ada iklan, tunggu atau lewati dulu.</p>';
  const videoBox = () => `<div class="song">${chooser()}${videoNote()}
      <label>Mulai dari<select id="part"><option value="0">Awal lagu</option><option value="1" ${part ? 'selected' : ''}>Bagian ramai</option></select></label>
      ${!punya() ? '' : `${Math.abs(VIDEO.length - ukur.len) > 1.5 ? '<p>Panjang video ini berbeda dari rekaman yang diukur, jadi ketukannya perlu dicek dulu.</p>' : ''}
      <div class="row"><button class="btn" data-do="hear">Coba dengar</button><button class="btn" data-do="shift">Geser ½ ketukan</button></div>
      <div class="row"><button class="btn line" data-do="early">Lebih awal</button><button class="btn line" data-do="later">Lebih lambat</button></div>
      <p class="soft">Bunyi "tik" harus pas dengan ketukan lagu.${geser() ? ` Geseran sekarang: ${geser() > 0 ? '+' : ''}${geser()} ms.` : ''}</p>`}</div>`;
  const songBox = () => {
    if (reading) return `<p role="status"><b>${reading}</b></p>`;
    if (role === 'host' && ukur && ukur.yt) return videoBox();
    if (role === 'host') return !ukur ? `${chooser()}<button class="btn line" data-do="pick">Pakai file lagu dari HP</button>` : `<div class="song"><b>${esc(ukur.name)}</b><small>${Math.round(ukur.raw)} BPM${ukur.raw > 145 ? ', dimainkan separuh tempo' : ''}</small>
      ${ukur.steady < .9 ? '<p>Tempo lagu ini berubah-ubah, jadi panahnya bisa meleset. Coba dengar dulu.</p>' : ''}
      <label>Mulai dari<select id="part"><option value="0">Awal lagu</option><option value="1" ${part ? 'selected' : ''}>Bagian ramai</option></select></label>
      <div class="row"><button class="btn" data-do="hear">Coba dengar</button><button class="btn" data-do="shift">Geser ½ ketukan</button></div>
      <div class="row"><button class="btn line" data-do="pick">Ganti lagu</button><button class="btn line" data-do="unpick">Lagu bawaan</button></div>
      <p class="soft">Bunyi "tik" harus pas dengan ketukan lagu. Kalau jatuh di antaranya, geser. Teman perlu file yang sama supaya ikut mendengar lagunya.</p></div>`;
    if (!lagu) return '';
    if (lagu.yt) return `<div class="song"><b>${esc(lagu.name)}</b>${videoNote()}</div>`;
    return `<div class="song"><b>${esc(lagu.name)}</b>${punya() ? '<small>Lagu siap di HP Anda</small>' : '<p>Pilih file yang sama di HP Anda supaya lagunya terdengar. Tanpa file pun bisa ikut, dengan irama bawaan.</p><button class="btn" data-do="pick">Pilih file lagu</button>'}</div>`;
  };

  /* ---------- Layar ---------- */
  function go(s, msg = '') { screen = s; status = msg; if (s === 'home' || s === 'lobby') CATAT.batal(); render(); }
  function render() {
    const playing = screen === 'play';
    $('play').hidden = !playing;
    if (playing) { $('menu').innerHTML = ''; for (const k of ['arrows', 'round', 'hint', 'chain', 'shout']) $(k).textContent = ''; chips(); }
    else $('menu').innerHTML = `<div class="card">${{ home, wait, lobby, busy, result }[screen]()}</div>`;
    room();
  }
  // Panggung berada di atas tombol atau kartu menu, supaya penarinya tidak tertutup.
  function room() {
    const el = screen === 'play' ? $('pad') : innerWidth < 900 && innerHeight > 480 ? $('menu').firstElementChild : null;
    document.body.classList.toggle('main', screen === 'play');
    document.body.style.setProperty('--pad', el ? Math.min(el.offsetHeight + (screen === 'play' ? 0 : 16), innerHeight * .72) + 'px' : '0px');
  }
  const soundBtn = () => `<button class="btn line" data-do="sound">Suara: ${SOUND.on ? 'nyala' : 'mati'}</button>`;
  const boardBtn = '<button class="btn line" data-do="board">Leaderboard</button>';
  const home = () => `<h1>Joget Kribo</h1><p>Ketik panahnya, lalu joget tepat di ketukan ke-4. Untuk 1 sampai ${MAX} orang.</p>
    <label>Nama Anda<input id="name" maxlength="14" autocomplete="nickname" value="${esc(myName)}"></label>
    <div class="row"><label>Kode room<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 digit" value="${esc(typed)}"></label><button class="btn main" data-do="join">Masuk room</button></div>
    <div class="row"><button class="btn" data-do="create">Buat room</button><button class="btn" data-do="solo">Lawan bot</button></div>
    <div class="row"><a class="btn line" href="../">Game lain</a>${boardBtn}${soundBtn()}</div><p role="status">${esc(status)}</p>`;
  const wait = () => `<h2>${esc(status)}</h2><button class="btn line" data-do="leave">Batal</button>`;
  const busy = () => `<h2>Lagu sedang berjalan</h2><p>Anda ikut di lagu berikutnya.</p><button class="btn line" data-do="leave">Keluar</button>`;
  const tempos = () => `<div class="row">${ukur ? '' : `<label>Tempo lagu<select id="tempo">${TEMPO.map((t, i) => `<option value="${i}" ${i === tempo ? 'selected' : ''}>${t.name}</option>`).join('')}</select></label>`}
    <label>Panah merah<select id="red"><option value="1">Pakai</option><option value="" ${red ? '' : 'selected'}>Tanpa</option></select></label></div>`;
  const lobby = () => `${solo ? '<h2>Lawan bot</h2>' : `<div><p>Kode room</p><div class="code">${esc(code)}</div></div>`}
    <ul class="seats">${list.map(p => `<li>${esc(p.name)}${p.id === me ? ' (Anda)' : ''}${lagu && p.song && !solo ? '<small>Lagu siap</small>' : ''}</li>`).join('')}${'<li class="empty">Kosong</li>'.repeat(Math.max(0, MAX - list.length))}</ul>
    ${role === 'host' ? tempos() : `<p><b>${lagu ? 'Lagu pilihan' : 'Tempo ' + TEMPO[tempo].name.toLowerCase()}, ${red ? 'pakai' : 'tanpa'} panah merah.</b> Tunggu pembuat room memulai.</p>`}
    ${songBox()}
    <p class="soft">Ketik semua panah, lalu tekan JOGET (spasi) saat bola di garis kuning. ${red ? 'Panah merah ditekan kebalikannya. ' : ''}Perfect beruntun menambah nilai.</p>
    <div class="row">${role === 'host' ? `<button class="btn main" data-do="start" ${reading ? 'disabled' : ''}>Mulai joget</button>${solo ? '' : '<button class="btn" data-do="copy">Salin undangan</button>'}` : ''}<button class="btn line" data-do="leave">Keluar</button>${soundBtn()}</div>`;
  const result = () => {
    const r = order(list), top = r[0];
    return `<h2>${!top || !top.score ? 'Belum ada yang dapat nilai' : top.id === me ? 'Anda raja joget!' : `${esc(top.name)} juara!`}</h2>
      <ol class="board">${r.map((p, i) => `<li class="${p.id === me ? 'me' : ''}"><strong>${i + 1}</strong><b>${esc(p.name)}<small>${p.count[0]} Perfect, ${p.count[1]} Great, ${p.count[4]} Miss</small></b><strong>${num(p.score)}</strong></li>`).join('')}</ol>
      ${record ? '<p><b>Rekor baru Anda!</b></p>' : ''}${role === 'host' ? '' : '<p>Tunggu pembuat room untuk joget lagi.</p>'}
      <div class="row">${role === 'host' ? '<button class="btn main" data-do="start">Joget lagi</button><button class="btn" data-do="lobby">Ganti pengaturan</button>' : ''}${boardBtn}<button class="btn line" data-do="leave">Keluar</button></div>`;
  };
  function readName() {
    myName = cleanName($('name').value);
    if (!myName) { status = 'Isi nama dulu.'; render(); $('name').focus(); return false; }
    save('kribo-name', myName); return true;
  }
  let sure = 0;
  const noSong = () => { lagu = ukur = null; reading = ''; VIDEO.close(); };
  const nudge = ms => { shifts[ukur.id] = geser() + ms; save('joget-geser', shifts); setLagu(); DO.hear(); };
  const DO = {
    create() { if (readName()) { dancers.clear(); red = load('joget-merah') !== false; noSong(); openRoom(); } },
    join() {
      if (!readName()) return;
      if (!/^\d{5}$/.test(typed)) { status = 'Kode room terdiri dari 5 angka.'; render(); return $('code').focus(); }
      code = typed; noSong(); joinRoom();
    },
    solo() {
      if (!readName()) return;
      hangUp(); role = 'host'; solo = true; nextId = 1; players = []; red = load('joget-merah') !== false; noSong();
      players.push(newPlayer(myName));
      for (const [n, skill] of [['Kang Bot', .95], ['Mbak Bot', .7], ['Bang Bot', .45]]) players.push(newPlayer(n, { skill }));
      me = players[0].id; list = pub(); game = null; dancers.clear(); go('lobby');
    },
    start,
    board: BOARD.show,
    pick() { hush(); $('file').value = ''; $('file').click(); },
    unpick() { ukur = null; setLagu(); },
    hear() { SOUND.on = true; const b = 60 / lagu.bpm;
      if (lagu.yt) { const g = { t0: 1e12 }; SOUND.guide(() => g.t0, b, 8, true); follow(g, lagu, 0, false, () => { SOUND.stop(); toast('Videonya belum mau jalan. Tekan putar di videonya.'); }); const mine = chase; return void setTimeout(() => { if (chase === mine && screen !== 'play') hush(); }, 32000 * b + 3000); }
      SOUND.track(performance.now() + 300, milik.buf, lagu.at, b, 8, true); },
    early() { nudge(-30); }, later() { nudge(30); },
    shift() { half = !half; setLagu(); DO.hear(); },
    lobby() { players.forEach(p => { p.score = 0; }); all({ t: 'lobby', list: pub() }); game = null; go('lobby'); },
    leave() {
      if (role === 'host') players.forEach(p => send({ t: 'leave' }, p.conn)); else send({ t: 'leave' });
      const n = net, tr = tries;
      session++; hush(); noSong(); net = link = null; tries = []; players = []; list = []; game = role = null; solo = false; dancers.clear();
      setTimeout(() => { if (n) n.end(); tr.forEach(c => c.end()); }, 700);
      go('home');
    },
    copy() { const url = `${location.href.split('#')[0]}#${code}`; navigator.clipboard.writeText(`Ayo joget kribo! Kode room: ${code}\n${url}`).then(() => toast('Undangan disalin'), () => toast(url)); },
    sound() { if ($('name')) myName = cleanName($('name').value); SOUND.on = !SOUND.on; save('kribo-sound', SOUND.on); render(); }
  };
  SOUND.on = load('kribo-sound') !== false;
  document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](); });
  $('quit').addEventListener('click', () => {
    $('quit').blur();
    if (!solo && Date.now() - sure > 3000) { sure = Date.now(); return toast('Tekan Keluar sekali lagi'); }
    DO.leave();
  });
  document.addEventListener('input', e => { if (e.target.id === 'code') typed = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); });
  document.addEventListener('change', e => {
    if (e.target.id === 'file') { const f = e.target.files[0]; if (f && (screen === 'lobby' || screen === 'result')) openFile(f); return; }
    if (e.target.id === 'yt' && role === 'host') { ukur = VIDEO.LIST.find(l => l.id === e.target.value) || null; part = 0; half = false; setLagu(); return $('yt').focus(); }
    if (e.target.id === 'part' && role === 'host') { part = +e.target.value; return setLagu(); }
    if (role !== 'host' || !['tempo', 'red'].includes(e.target.id)) return;
    if (e.target.id === 'tempo') tempo = +e.target.value;
    else { red = !!e.target.value; save('joget-merah', red); render(); $('red').focus(); }
    for (const p of players) send(roomMsg(), p.conn);
  });
  const dirOf = b => b.dataset.dir === 'joget' ? 'joget' : +b.dataset.dir;
  for (const b of $('keys').children) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); press(dirOf(b)); });
    for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, () => b.classList.remove('on'));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const KEY = { arrowleft: 0, arrowdown: 1, arrowup: 2, arrowright: 3, a: 0, s: 1, w: 2, d: 3, ' ': 4 };
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'code') return DO.join();
    const k = KEY[e.key.toLowerCase()];
    if (screen !== 'play' || k === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); if (e.repeat) return;
    const b = $('keys').children[k];
    b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); press(dirOf(b));
  });
  addEventListener('resize', room);
  render();
  requestAnimationFrame(loop);
}
