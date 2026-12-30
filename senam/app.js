/* Menu, room, dan jalannya permainan. Tiap HP menjalankan senamnya sendiri dengan contoh yang sama,
   lalu hanya gerakan dan tingkat kribo yang dikirim. Jadi koneksi lambat tidak mengganggu tempo. */
{
  const PREFIX = 'senam-kribo-z3m7qd18-';
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { ROUNDS } = SENAM, tall = lv => 12 + lv * 24; // tinggi kribo tiap tingkat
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

  const BOARD = PAPAN.create('senam-history', 'Puff');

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
            send({ t: 'hi', name: myName }); BOARD.share(x => send(x));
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
    if (screen === 'play' && game) { game.gone = true; return toast('Lawan terputus, lanjutkan senamnya'); }
    if (role === 'host') { rival = null; go('lobby'); toast('Lawan keluar'); } else joinRoom(true);
  }
  function got(m) {
    heard = Date.now();
    if (m.t === 'hi') { rival = { name: cleanName(m.name) || 'Teman' }; go('lobby'); BOARD.share(x => send(x)); }
    else if (m.t === 'hist') BOARD.merge(m.recs);
    else if (m.t === 'full') { hangUp(); go('home', 'Room itu sudah berisi 2 orang.'); }
    else if (m.t === 'leave') { if (role === 'host') lost(); else { hangUp(); go('home', 'Pembuat room keluar.'); } }
    else if (m.t === 'start' && role === 'guest') begin(m.seed >>> 0);
    else if (m.t === 'again' && role === 'host' && screen !== 'play') startDuel();
    else if (game && rival) {
      if (m.t === 'm') SCENE.dance(game.b, [0, 1, 2].includes(m.m) ? m.m : 'gagal', performance.now());
      else if (m.t === 'r' || m.t === 'end') {
        const lv = Math.max(0, Math.min(ROUNDS, Math.floor(Number(m.lv)) || 0));
        game.rivalLv = lv; game.rivalMiss = Math.max(0, Number(m.miss) || 0); game.b.h = tall(lv);
        if (m.t === 'end') { game.rivalEnd = true; if (game.waiting) finish(); }
      }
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
    SOUND.open(); BOARD.hide(); CATAT.mulai({ cara: role ? 'room' : 'bot', peran: role ? role === 'host' ? 'pembuat' : 'tamu' : undefined, pemain: role ? 2 : 1 });
    const course = SENAM.course(seed), meLook = role === 'guest' ? 1 : 0, b0 = course.rounds[0].beat;
    game = {
      course, p: new SENAM.Player(course), bot: role ? null : new SENAM.Bot(course), rivalLv: 0, rivalMiss: 0,
      a: SCENE.newDancer(meLook), b: SCENE.newDancer(1 - meLook), boss: SCENE.newDancer(2),
      t0: performance.now() + (4 * b0 + 1) * 1000, demo: 0, phase: '', pips: 0
    };
    // Gerakan Bu Yayuk, termasuk gerak tipuan yang tidak berbunyi.
    game.show = course.rounds.flatMap(R => [...R.notes.map(n => ({ t: R.start + n.at, pose: n.lane, beat: R.beat })), ...(R.fake ? [{ t: R.start + R.fake.at, pose: 'f' + R.fake.lane, beat: R.beat }] : [])]).sort((x, y) => x.t - y.t);
    game.a.h = game.b.h = tall(0);
    $('nameA').textContent = myName; $('nameB').textContent = role ? rival.name : 'Kang Bot';
    SOUND.music(game.t0, course);
    go('play');
    shout('Ikuti Bu Yayuk!');
  }
  const songTime = () => (performance.now() - game.t0) / 1000;
  function shout(text) { const el = $('shout'); el.textContent = text; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(shout.t); shout.t = setTimeout(() => (el.textContent = ''), 1500); }
  const pick = l => l[Math.floor(Math.random() * l.length)];
  const PRAISE = ['Nah, begitu!', 'Mantap!', 'Kribonya hidup!', 'Pinter!', 'PUFF!'];
  const WHY = { gerakan: w => `Gerakan ke-${w} salah!`, cepat: w => `Gerakan ke-${w} kecepetan!`, lambat: w => `Gerakan ke-${w} kelambatan!`, kurang: w => w > 1 ? 'Gerakannya kurang!' : 'Kok diam saja?', lebih: () => 'Kebanyakan gerak!' };

  function press(lane) {
    if (screen !== 'play' || !game || game.waiting) return;
    const r = game.p.press(lane, songTime()), now = performance.now();
    if (r.k === 'tunggu') { $('combo').textContent = 'Lihat dulu contohnya'; return; }
    if (r.k === 'diam') return;
    const bad = r.k === 'gagal';
    SCENE.dance(game.a, bad ? 'gagal' : lane, now, 240);
    SOUND.play(bad ? 'salah' : 'g' + lane);
    if (bad) $('combo').textContent = WHY[r.why](r.where); else game.pips = r.i;
    pips(bad ? r.where : 0);
    if (role) send({ t: 'm', m: bad ? -1 : lane });
  }
  // Titik gerakan yang sudah dilakukan. Jumlah seharusnya tidak ditampilkan.
  function pips(fail = 0) { $('pips').innerHTML = '<i></i>'.repeat(game.pips) + (fail ? '<i class="bad"></i>' : ''); }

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
    let beat = sec / .6;
    if (screen === 'play') {
      const t = songTime(), R = g.course.rounds.find(x => t < x.end) || g.course.rounds[ROUNDS - 1];
      beat = (t - R.start) / R.beat;
      const part = t < 0 ? 'siap' : t < R.resp - R.beat * .5 ? 'lihat' : t < R.resp + R.beat * 4 ? 'tiru' : 'hasil';
      if (part + R.r !== g.phase) {
        g.phase = part + R.r;
        $('pad').dataset.part = part;
        $('part').textContent = { siap: 'Siap-siap', lihat: 'Lihat', tiru: 'Tirukan!', hasil: 'Hasil' }[part];
        $('round').textContent = `Ronde ${R.r + 1} dari ${ROUNDS}`;
        if (part === 'lihat') { g.pips = 0; pips(); $('combo').textContent = ''; }
      }
      const count = ((Math.floor(beat) % 4) + 4) % 4;
      if (count !== g.dot) { g.dot = count; [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i === count)); }
      while (g.demo < g.show.length && g.show[g.demo].t <= t) { const s = g.show[g.demo++]; if (t - s.t < .3) SCENE.dance(g.boss, s.pose, now, Math.min(300, s.beat * 400)); }
      if (g.bot) {
        const r = g.bot.tick(t);
        if (r.move !== null) SCENE.dance(g.b, r.move < 0 ? 'gagal' : r.move, now, 240);
        g.rivalLv = g.bot.p.lv; g.rivalMiss = g.bot.p.miss; g.b.h = tall(g.rivalLv);
      }
      const d = g.p.tick(t);
      if (d) {
        g.a.h = tall(g.p.lv);
        if (d.ok) { shout(pick(PRAISE)); SOUND.play('puff'); SCENE.dance(g.a, 1, now, 420); SCENE.dance(g.boss, 'bangga', now, 900); $('combo').textContent = 'Kribo membesar!'; }
        else { shout(WHY[d.why](d.where)); SOUND.play('peluit'); g.a.sad = now + 900; g.boss.mad = now + 1300; SCENE.dance(g.boss, 'galak', now, 1300); }
        if (role) send({ t: 'r', lv: g.p.lv, miss: g.p.miss });
      }
      $('hA').textContent = g.p.lv; $('hB').textContent = g.rivalLv;
      if (t > g.course.len - R.beat * 1.5 && !g.waiting) {
        g.waiting = true;
        if (role) send({ t: 'end', lv: g.p.lv, miss: g.p.miss });
        if (!role || g.gone || g.rivalEnd) finish(); else { shout('Menunggu lawan…'); setTimeout(() => { if (game === g && screen === 'play') finish(); }, 6000); }
      }
    } else if (now > g.nextMove) { // senam santai di menu
      g.nextMove = now + 1200;
      const l = Math.floor(Math.random() * 3);
      SCENE.dance(g.boss, l, now); setTimeout(() => { if (game === g && screen !== 'play') { SCENE.dance(g.a, l, performance.now()); SCENE.dance(g.b, l, performance.now()); } }, 600);
    }
    for (const d of [g.a, g.b, g.boss]) SCENE.step(d, now, dt, beat);
    SCENE.draw($('stage'), [g.a, g.b, g.boss], now, sec);
  }
  function idle() { const g = { a: SCENE.newDancer(0), b: SCENE.newDancer(1), boss: SCENE.newDancer(2), nextMove: 0 }; g.a.h = 60; g.b.h = 40; return g; }
  function finish() {
    if (screen !== 'play') return;
    SOUND.stop();
    game.nextMove = 0;
    const a = game.p.lv, b = game.rivalLv, ma = game.p.miss, mb = game.rivalMiss;
    game.score = [a, b]; game.outcome = a !== b ? Math.sign(a - b) : a ? Math.sign(mb - ma) : 0; // seri: tempo paling pas
    game.byTempo = a === b && game.outcome !== 0;
    if (game.outcome > 0) wins[0]++; else if (game.outcome < 0) wins[1]++;
    CATAT.selesai({ hasil: game.outcome > 0 ? 'menang' : game.outcome < 0 ? 'kalah' : 'seri' });
    game.record = a > (load('senam-best') || 0);
    if (game.record) save('senam-best', a);
    SOUND.play(game.outcome >= 0 ? 'menang' : 'kalah');
    if (role && !link) { if (role === 'host') rival = null; game.gone = true; }
    if (role === 'host' && link && rival && !game.gone) send({ t: 'hist', recs: [BOARD.record([{ name: myName, score: a, win: game.outcome > 0 }, { name: rival.name, score: b, win: game.outcome < 0 }])] });
    go('result');
  }

  /* ---------- Layar ---------- */
  function go(s, msg = '') { screen = s; status = msg; if (s === 'home' || s === 'lobby') CATAT.batal(); render(); }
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
  const boardBtn = '<button class="btn line" data-do="board">Leaderboard</button>';
  const home = () => `<h1>Senam Kribo</h1><p>Tirukan gerakan dan tempo Bu Yayuk. Benar semua, kribo membesar satu kali.</p>
    <label>Nama Anda<input id="name" maxlength="14" autocomplete="nickname" value="${esc(myName)}"></label>
    <div class="row"><label>Kode room<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 digit" value="${esc(typed)}"></label><button class="btn main" data-do="join">Masuk room</button></div>
    <div class="row"><button class="btn" data-do="create">Buat room duel</button><button class="btn" data-do="solo">Lawan bot</button></div>
    <div class="row"><a class="btn line" href="../">Game lain</a>${boardBtn}${soundBtn()}</div><p role="status">${esc(status)}</p>`;
  const wait = () => `<h2>${esc(status)}</h2><button class="btn line" data-do="leave">Batal</button>`;
  const how = '<p class="soft">Bu Yayuk mencontohkan 4 ketukan, lalu giliran Anda 4 ketukan. Jeda antar gerakan harus sama. Gerakan yang tidak berbunyi itu tipuan.</p>';
  const lobby = () => `<p>Kode room</p><div class="code">${esc(code)}</div>
    <p>${rival ? `<b>${esc(rival.name)}</b> sudah di sini. ${role === 'host' ? 'Siap mulai?' : 'Tunggu dia menekan Mulai.'}` : 'Bagikan kode ini ke lawan Anda, lalu tunggu ia masuk.'}</p>${how}
    <div class="row">${role === 'host' ? `<button class="btn main" data-do="start" ${rival ? '' : 'hidden'}>Mulai senam</button><button class="btn" data-do="copy">Salin undangan</button>` : ''}<button class="btn line" data-do="leave">Keluar</button>${soundBtn()}</div>`;
  const result = () => {
    const [a, b] = game.score, w = game.outcome, p = game.p, name = role ? (rival ? rival.name : $('nameB').textContent) : 'Kang Bot';
    return `<h2>${w > 0 ? 'Anda murid teladan!' : w < 0 ? `${esc(name)} menang!` : 'Seri, sama kribonya!'}</h2>
      <div class="versus"><div><b>${esc(myName)}</b><strong>${a}</strong> puff</div><div><small>Menang</small><br><b>${wins[0]} : ${wins[1]}</b></div><div><b>${esc(name)}</b><strong>${b}</strong> puff</div></div>
      <p>${a ? `Tempo Anda rata-rata meleset ${p.miss} milidetik.` : 'Dengarkan jarak antar bunyinya, lalu tirukan.'}${game.byTempo ? ' Seri, jadi ditentukan oleh tempo.' : ''}${game.record ? ' <b>Rekor baru Anda!</b>' : ''}</p>
      <div class="row">${role && game.gone && !link ? '' : `<button class="btn main" data-do="again">Senam lagi</button>`}${boardBtn}<button class="btn line" data-do="leave">Keluar</button></div>`;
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
    board: BOARD.show,
    again() { if (role === 'guest') { send({ t: 'again' }); toast('Mengajak tanding lagi…'); } else startDuel(); },
    leave() { send({ t: 'leave' }); const my = session; SOUND.stop(); game = null; role = null; rival = null; const n = net, l = link, tr = tries; net = link = null; tries = []; session = my + 1; setTimeout(() => { if (n) n.end(); tr.forEach(c => c.end()); if (l && l.end) l.end(); }, 700); go('home'); },
    copy() { const url = `${location.href.split('#')[0]}#${code}`; navigator.clipboard.writeText(`Ayo senam kribo! Kode room: ${code}\n${url}`).then(() => toast('Undangan disalin'), () => toast(url)); },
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
  const KEY = { arrowleft: 0, arrowup: 1, arrowright: 2, a: 0, w: 1, s: 1, d: 2 };
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'code') return DO.join();
    if (screen !== 'play' || e.repeat || !(e.key.toLowerCase() in KEY)) return;
    e.preventDefault(); const l = KEY[e.key.toLowerCase()], b = $('keys').children[l];
    b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); press(l);
  });
  addEventListener('resize', room);
  render();
  requestAnimationFrame(loop);
}
