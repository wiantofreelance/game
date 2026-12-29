/* Menu, room, dan jalannya permainan. Tiap HP menjalankan jogetnya sendiri dengan urutan gerakan yang sama,
   lalu hanya tinggi rambut yang dikirim. Jadi koneksi lambat tidak mengganggu ketepatan tekanan. */
{
  const PREFIX = 'duel-kribo-w4n8rt53-';
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { BEAT, BARS, LEN } = KRIBO, LEAD = 4 * BEAT + .8;
  const COLORS = ['#2fb7c4', '#ffc93c', '#ff7a59'];
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ } };
  const token = Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
  const cleanName = s => String(s || '').trim().slice(0, 14);

  let myName = cleanName(load('kribo-name') || load('mj-name'));
  let typed = /^#\d{5}$/.test(location.hash) ? location.hash.slice(1) : '', status = '';
  let screen = 'home';        // home | wait | lobby | play | result
  let role = null;            // null = lawan bot | host | guest
  let code = '', rival = null, wins = [0, 0];
  let net = null, link = null, tries = [], heard = 0, session = 0;
  let game = null;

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
  function openRoom() {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'host'; rival = null; wins = [0, 0];
    code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
    go('wait', 'Membuat room…');
    let up = false;
    net = RELAY.host(PREFIX + code, {
      accept: alive,
      onReady() { if (alive() && !up) { up = true; go('lobby'); } },
      onBack() {},
      onConn(c) {
        c.on('data', m => {
          if (!alive() || !m) return;
          if (m.t === 'join') {
            const tok = String(m.token || '');
            if (rival && rival.token !== tok) { c.send({ t: 'full' }); return void setTimeout(() => c.close(), 500); }
            const old = link; link = c; heard = Date.now();
            if (old && old !== c) old.close();
            rival = { name: cleanName(m.name) || 'Teman', token: tok };
            send({ t: 'hi', name: myName });
            if (screen === 'lobby') render();
            toast(rival.name + ' masuk');
          } else if (c === link) got(m);
        });
        c.on('close', () => { if (alive() && c === link) lost(); });
      }
    });
    setTimeout(() => { if (alive() && !up) { hangUp(); go('home', 'Room belum bisa dibuat. Periksa internet, lalu coba lagi.'); } }, 20000);
  }
  function joinRoom(again) {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'guest'; if (!again) wins = [0, 0];
    go('wait', again ? 'Terputus, menyambung lagi…' : `Masuk ke room ${code}…`);
    for (let i = 0; i < RELAY.routes; i++) {
      const c = RELAY.guest(PREFIX + code, i, () => {});
      tries.push(c);
      c.on('open', () => {
        if (!alive() || link) return c.end();
        link = c; heard = Date.now();
        tries.forEach(x => { if (x !== c) x.end(); });
        c.on('data', m => { if (alive() && m) got(m); });
        c.on('close', () => { if (alive()) lost(); });
        send({ t: 'join', name: myName, token });
      });
    }
    setTimeout(() => { if (alive() && !link) { hangUp(); go('home', `Room ${code} tidak ditemukan. Periksa kodenya, dan pastikan pembuat room masih membuka halamannya.`); } }, 15000);
  }
  function lost() {
    link = null;
    if (screen === 'play' && game) { game.gone = true; return toast('Lawan terputus, lanjutkan jogetnya'); }
    if (role === 'host') { rival = null; go('lobby'); toast('Lawan keluar'); } else joinRoom(true);
  }
  function got(m) {
    heard = Date.now();
    if (m.t === 'hi') { rival = { name: cleanName(m.name) || 'Teman' }; go('lobby'); }
    else if (m.t === 'full') { hangUp(); go('home', 'Room itu sudah berisi 2 orang.'); }
    else if (m.t === 'leave') { if (role === 'host') lost(); else { hangUp(); go('home', 'Pembuat room keluar.'); } }
    else if (m.t === 'start' && role === 'guest') begin(m.seed >>> 0);
    else if (m.t === 'again' && role === 'host' && screen !== 'play') startDuel();
    else if (game && rival) {
      if (m.t === 's' || m.t === 'end') {
        const h = Number(m.h);
        if (Number.isFinite(h)) game.b.h = Math.max(10, Math.min(2000, h));
        if ([0, 1, 2].includes(m.m)) SCENE.dance(game.b, m.m, performance.now()); else if (m.m === -1) SCENE.dance(game.b, 'gagal', performance.now());
        if (m.t === 'end') { game.rivalEnd = true; if (game.waiting) finish(); }
      } else if (m.t === 'atk') blow();
    }
  }
  setInterval(() => {
    if (!link) return;
    send({ t: 'ping' });
    // Longgar di ruang tunggu, karena orang berpindah aplikasi untuk membagikan kode.
    if (Date.now() - heard > (screen === 'play' ? 15000 : 90000)) { const c = link; if (c.end && role === 'guest') c.end(); else c.close(); if (link) lost(); }
  }, 4000);

  /* ---------- Permainan ---------- */
  function startDuel() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    if (role === 'host') { if (!link) return toast('Tunggu lawan masuk dulu'); send({ t: 'start', seed }); }
    begin(seed);
  }
  function begin(seed) {
    SOUND.open();
    const chart = KRIBO.chart(seed), meLook = role === 'guest' ? 1 : 0;
    game = {
      chart, p: new KRIBO.Player(chart), bot: role ? null : new KRIBO.Bot(chart, .9),
      a: SCENE.newDancer(meLook), b: SCENE.newDancer(1 - meLook),
      t0: performance.now() + LEAD * 1000, gust: 0, sent: 0, move: null, mark: 0, last: '', flash: 0, seenZone: null, count: 9
    };
    $('nameA').textContent = myName; $('nameB').textContent = role ? rival.name : 'Kang Bot';
    SOUND.music(game.t0, BEAT, BARS);
    go('play');
    shout('Siap-siap…');
  }
  const songTime = () => (performance.now() - game.t0) / 1000;
  function shout(text) { const el = $('shout'); el.textContent = text; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(shout.t); shout.t = setTimeout(() => (el.textContent = ''), 1100); }
  function blow() { if (screen !== 'play') return; game.gust = performance.now() + 3200; SOUND.play('kipas'); shout('Kena kipas angin!'); }
  const WORD = { pas: 'PAS!', oke: 'Oke', salah: 'Salah!', kosong: 'Kecepetan!', lewat: 'Lewat!' };

  function press(lane) {
    if (screen !== 'play' || !game || game.waiting) return;
    const t = songTime(), r = game.p.press(lane, t), now = performance.now();
    if (r.k === 'diam') return;
    const bad = r.k === 'salah' || r.k === 'kosong';
    SCENE.dance(game.a, bad ? 'gagal' : lane, now);
    SOUND.play(bad ? 'salah' : r.k);
    game.last = WORD[r.k] || ''; game.flash = now; game.flashColor = bad ? '#d9412c' : COLORS[lane];
    game.move = bad ? -1 : lane;
    if (r.attack) { SOUND.play('kirim'); shout('Kipas angin dikirim!'); if (role) send({ t: 'atk' }); else game.botGust = now + 3200; }
  }
  const MARKS = [[60, 'Kribo pemula!'], [120, 'Lewat tenda sate!'], [220, 'Lebih tinggi dari bianglala!'], [320, 'Nyangkut di awan!'], [450, 'Halo, bulan!']];

  let before = performance.now();
  function loop(now) { requestAnimationFrame(loop); frame(now); }
  // Browser menghentikan gambar saat halaman tertutup. Skor dan hasil tetap harus jalan.
  setInterval(() => { if (screen === 'play' && performance.now() - before > 400) frame(performance.now()); }, 250);
  function frame(now) {
    const dt = Math.min(.05, (now - before) / 1000), sec = now / 1000;
    before = now;
    SCENE.fit($('stage'));
    if (!game) game = idle();
    const g = game;
    if (screen === 'play') {
      const t = songTime(), missed = g.p.tick(t);
      if (missed) { SCENE.dance(g.a, 'gagal', now); g.last = WORD.lewat; g.flash = now; g.move = -1; }
      g.a.h = g.p.h;
      if (g.bot) {
        const r = g.bot.tick(t);
        if (r.move >= 0) SCENE.dance(g.b, r.move, now);
        if (r.attack) blow();
        g.b.h = g.bot.p.h;
      }
      if (role && now - g.sent > 250) { g.sent = now; send({ t: 's', h: Math.round(g.p.h * 10) / 10, m: g.move }); g.move = null; }
      const c = Math.ceil(-t / BEAT);
      if (t < 0 && c <= 3 && c < g.count) { g.count = c; if (c > 0) shout(String(c)); }
      if (t >= 0 && g.count > 0) { g.count = 0; shout('Joget!'); }
      const z = g.p.zone(t);
      if (z && z !== g.seenZone) { g.seenZone = z; shout('Sasak! Tekan terus!'); }
      if (g.mark < MARKS.length && g.p.h >= MARKS[g.mark][0]) { shout(MARKS[g.mark][1]); SOUND.play('naik'); g.mark++; }
      $('hA').textContent = Math.round(g.a.show); $('hB').textContent = Math.round(g.b.show);
      $('combo').textContent = now - g.flash < 600 ? g.last + (g.p.combo > 2 ? ` ${g.p.combo} beruntun` : '') : g.p.combo > 2 ? `${g.p.combo} beruntun` : '';
      drawTrack(t, now);
      if (t > LEN + .5 && !g.waiting) {
        g.waiting = true;
        if (role) send({ t: 'end', h: Math.round(g.p.h * 10) / 10 });
        if (!role || g.gone || g.rivalEnd) finish(); else { shout('Menunggu lawan…'); setTimeout(() => { if (game === g && screen === 'play') finish(); }, 6000); }
      }
    } else if (now > g.nextMove) { // penari santai di menu
      g.nextMove = now + BEAT * 2000;
      SCENE.dance(g.a, Math.floor(Math.random() * 3), now); SCENE.dance(g.b, Math.floor(Math.random() * 3), now);
    }
    const beat = (screen === 'play' ? songTime() : sec) / BEAT;
    SCENE.step(g.a, now, dt, beat); SCENE.step(g.b, now, dt, beat);
    SCENE.draw($('stage'), [g.a, g.b], now, sec, now < g.gust);
  }
  function idle() { const g = { a: SCENE.newDancer(0), b: SCENE.newDancer(1), nextMove: 0, gust: 0 }; g.a.h = 90; g.b.h = 60; return g; }

  function drawTrack(t, now) {
    const cv = $('track'); SCENE.fit(cv);
    const c = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), W = cv.width / k, H = cv.height / k, y = H / 2, r = Math.min(27, H * .36), x0 = r + 14;
    const speed = Math.max(150, (W - x0) / (W < 600 ? 1.45 : 2.1)), g = game, X = s => x0 + (s - t) * speed;
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
    for (const z of g.chart.zones) {
      const a = Math.max(0, X(z.from)), b = Math.min(W, X(z.to));
      if (b <= a) continue;
      c.fillStyle = '#ffc93c33'; c.fillRect(a, y - r, b - a, r * 2);
      c.fillStyle = '#ffc93c'; c.font = '800 20px "Nunito Sans",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.save(); c.beginPath(); c.rect(a, 0, b - a, H); c.clip(); c.fillText('SASAK! Tekan tombol apa saja', Math.max(a, x0 + r + 8) + 8, y); c.restore();
    }
    c.fillStyle = '#fff1c926'; c.fillRect(0, y - 2, W, 4);
    const f = Math.max(0, 1 - (now - g.flash) / 260);
    if (f) { c.globalAlpha = f; c.fillStyle = g.flashColor || '#d9412c'; c.beginPath(); c.arc(x0, y, r + 4 + (1 - f) * 10, 0, 7); c.fill(); c.globalAlpha = 1; }
    c.lineWidth = 4; c.strokeStyle = '#fff1c9'; c.beginPath(); c.arc(x0, y, r + 3, 0, 7); c.stroke();
    for (let i = g.p.first; i < g.chart.notes.length; i++) {
      const n = g.chart.notes[i], x = X(n.t);
      if (x > W + r) break;
      if (g.p.done[i]) continue;
      c.fillStyle = COLORS[n.lane]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.strokeStyle = '#2a1510'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round';
      const s = r * .42, d = [[-s, 0], [0, -s], [s, 0]][n.lane];
      c.beginPath();
      if (n.lane === 1) { c.moveTo(x - s, y + s * .5); c.lineTo(x, y - s * .6); c.lineTo(x + s, y + s * .5); }
      else { c.moveTo(x - d[0] * .5, y - s); c.lineTo(x + d[0] * .6, y); c.lineTo(x - d[0] * .5, y + s); }
      c.stroke();
    }
    if (now < g.gust) { // kipas angin: sebagian jalur tertutup debu, dekat lingkaran tetap terlihat
      const a = x0 + r + W * .12, shift = Math.sin(now / 90) * 5;
      c.fillStyle = '#d8c7a4'; c.fillRect(a, 0, W * .42, H);
      for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(a + (i % 2) * 0 + shift, i * H / 6, 15, 0, 7); c.arc(a + W * .42 + shift, i * H / 6, 15, 0, 7); c.fill(); }
    }
  }
  function finish() {
    if (screen !== 'play') return;
    SOUND.stop();
    game.nextMove = 0; game.gust = 0;
    const a = Math.round(game.p.h), b = Math.round(game.b.h);
    game.score = [a, b]; game.outcome = a === b ? 0 : a > b ? 1 : -1;
    if (game.outcome > 0) wins[0]++; else if (game.outcome < 0) wins[1]++;
    const best = load('kribo-best') || 0; game.record = a > best;
    if (game.record) save('kribo-best', a);
    SOUND.play(game.outcome >= 0 ? 'menang' : 'kalah');
    if (role && !link) { if (role === 'host') rival = null; game.gone = true; }
    go('result');
  }

  /* ---------- Layar ---------- */
  function go(s, msg = '') { screen = s; status = msg; render(); }
  function render() {
    const playing = screen === 'play';
    document.body.classList.toggle('playing', playing);
    $('play').hidden = !playing;
    if (playing) { $('menu').innerHTML = ''; return room(); }
    $('menu').innerHTML = `<div class="card">${{ home, wait, lobby, result }[screen]()}</div>`;
    room();
  }
  // Panggung berada di atas tombol atau kartu menu, supaya penarinya tidak tertutup.
  function room() {
    const el = screen === 'play' ? $('pad') : innerWidth < 900 && innerHeight > 480 ? $('menu').firstElementChild : null;
    document.body.style.setProperty('--pad', el ? Math.min(el.offsetHeight + (screen === 'play' ? 0 : 16), innerHeight * .72) + 'px' : '0px');
  }
  const soundBtn = () => `<button class="btn line" data-do="sound">Suara: ${SOUND.on ? 'nyala' : 'mati'}</button>`;
  const home = () => `<h1>Duel Kribo</h1><p>Joget sesuai irama. Makin pas, makin tinggi rambutnya. Kribo tertinggi menang.</p>
    <label>Nama Anda<input id="name" maxlength="14" autocomplete="nickname" value="${esc(myName)}"></label>
    <div class="row"><label>Kode room<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 digit" value="${esc(typed)}"></label><button class="btn main" data-do="join">Masuk room</button></div>
    <div class="row"><button class="btn" data-do="create">Buat room duel</button><button class="btn" data-do="solo">Lawan bot</button></div>
    <div class="row"><a class="btn line" href="../">Game lain</a>${soundBtn()}</div><p role="status">${esc(status)}</p>`;
  const wait = () => `<h2>${esc(status)}</h2><button class="btn line" data-do="leave">Batal</button>`;
  const how = '<p class="soft">Tekan tombol saat simbolnya masuk lingkaran. 15 kali tepat beruntun mengirim kipas angin ke lawan. Saat muncul Sasak, tekan secepatnya.</p>';
  const lobby = () => `<p>Kode room</p><div class="code">${esc(code)}</div>
    <p>${rival ? `<b>${esc(rival.name)}</b> sudah di sini. ${role === 'host' ? 'Siap mulai?' : 'Tunggu dia menekan Mulai.'}` : 'Bagikan kode ini ke lawan Anda, lalu tunggu ia masuk.'}</p>${how}
    <div class="row">${role === 'host' ? `<button class="btn main" data-do="start" ${rival ? '' : 'hidden'}>Mulai duel</button><button class="btn" data-do="copy">Salin undangan</button>` : ''}<button class="btn line" data-do="leave">Keluar</button>${soundBtn()}</div>`;
  const result = () => {
    const [a, b] = game.score, w = game.outcome, p = game.p, name = role ? (rival ? rival.name : $('nameB').textContent) : 'Kang Bot';
    return `<h2>${w > 0 ? 'Anda raja kribo!' : w < 0 ? `${esc(name)} menang!` : 'Seri, sama kribonya!'}</h2>
      <div class="versus"><div><b>${esc(myName)}</b><strong>${a}</strong> cm</div><div><small>Menang</small><br><b>${wins[0]} : ${wins[1]}</b></div><div><b>${esc(name)}</b><strong>${b}</strong> cm</div></div>
      <p>${p.pas} pas, ${p.oke} oke, ${p.salah} salah. Beruntun terpanjang ${p.best}.${game.record ? ' <b>Rekor baru Anda!</b>' : ''}</p>
      <div class="row">${role && game.gone && !link ? '' : `<button class="btn main" data-do="again">Tanding lagi</button>`}<button class="btn line" data-do="leave">Keluar</button></div>`;
  };
  function readName() {
    myName = cleanName($('name').value);
    if (!myName) { status = 'Isi nama dulu.'; render(); $('name').focus(); return false; }
    save('kribo-name', myName); return true;
  }
  const DO = {
    create() { if (readName()) openRoom(); },
    join() {
      if (!readName()) return;
      if (!/^\d{5}$/.test(typed)) { status = 'Kode room terdiri dari 5 angka.'; render(); return $('code').focus(); }
      code = typed; joinRoom();
    },
    solo() { if (!readName()) return; hangUp(); role = null; rival = null; wins = [0, 0]; startDuel(); },
    start: startDuel,
    again() { if (role === 'guest') { send({ t: 'again' }); toast('Mengajak tanding lagi…'); } else startDuel(); },
    leave() { send({ t: 'leave' }); const my = session; SOUND.stop(); game = null; role = null; rival = null; const n = net, l = link, tr = tries; net = link = null; tries = []; session = my + 1; setTimeout(() => { if (n) n.end(); tr.forEach(c => c.end()); if (l && l.end) l.end(); }, 700); go('home'); },
    copy() { const url = `${location.href.split('#')[0]}#${code}`; navigator.clipboard.writeText(`Berani duel kribo? Kode room: ${code}\n${url}`).then(() => toast('Undangan disalin'), () => toast(url)); },
    sound() { if ($('name')) myName = cleanName($('name').value); SOUND.on = !SOUND.on; save('kribo-sound', SOUND.on); render(); }
  };
  SOUND.on = load('kribo-sound') !== false;
  document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](); });
  $('quit').addEventListener('click', () => {
    if (role && !DO.sure) { DO.sure = true; setTimeout(() => (DO.sure = false), 3000); return toast('Tekan Keluar sekali lagi'); }
    DO.sure = false; DO.leave();
  });
  document.addEventListener('input', e => { if (e.target.id === 'code') typed = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); });
  for (const b of $('keys').children) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); press(+b.dataset.lane); });
    for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, () => b.classList.remove('on'));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const KEY = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, a: 0, w: 1, s: 1, d: 2 };
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'code') return DO.join();
    if (screen !== 'play' || e.repeat || !(e.key in KEY)) return;
    e.preventDefault(); const l = KEY[e.key], b = $('keys').children[l];
    b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); press(l);
  });
  addEventListener('resize', room);
  render();
  requestAnimationFrame(loop);
}
