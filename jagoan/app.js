/* Menu, room, kontrol, dan jalannya duel. Room dibuka lewat server umum (relay.js), lalu kedua HP mencoba
   tersambung langsung supaya tombolnya cepat sampai. Kalau tidak bisa, duel tetap jalan lewat server. */
{
  const PREFIX = 'jagoan-rt-w6d3jx82-';
  const { CH, KIRI, KANAN, LOMPAT, TINJU, TENDANG, JURUS, JONGKOK, BANTING, MV, COST, LEN, WINS, GULAT } = JAGOAN;
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ } };
  const token = Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
  const cleanName = s => String(s || '').trim().slice(0, 14), asCh = n => Number.isInteger(n) && n >= 0 && n < CH.length ? n : 0;
  const asOpt = o => ({ len: o && LEN.includes(o.len) ? o.len : 60, win: o && WINS.includes(o.win) ? o.win : 2 });
  const RULES = 8; // dua HP harus memakai aturan yang sama, kalau tidak hasilnya berbeda
  const LEVEL = ['Mudah', 'Sedang', 'Sulit'];

  let myName = cleanName(load('kribo-name') || load('mj-name'));
  let typed = /^#\d{5}$/.test(location.hash) ? location.hash.slice(1) : '', status = '';
  let screen = 'home';                 // home | wait | lobby | play | result
  let role = null;                     // bot | lokal | host | guest
  let picks = [asCh(load('jagoan-pilih')), 1], level = [0, 1, 2].includes(load('jagoan-level')) ? load('jagoan-level') : 0;
  let mine = asOpt(load('jagoan-aturan')), opt = mine, optN = 0; // durasi dan jumlah ronde, ditentukan pembuat room
  let code = '', rival = null, wins = [0, 0];
  let net = null, link = null, tries = [], heard = 0, session = 0;
  let pc = null, dc = null, rtt = 0;   // sambungan langsung
  let game = null, result = null;
  const online = () => role === 'host' || role === 'guest', side = () => role === 'guest' ? 1 : 0;

  const BOARD = PAPAN.create('jagoan-history', 'Nilai');
  let toastTimer;
  function toast(m) { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2400); }

  /* ---------- Koneksi ---------- */
  const send = (m, c = link) => { if (c && c.open) c.send(m); };
  const direct = () => !!dc && dc.readyState === 'open';
  const fast = m => { if (direct()) { try { return dc.send(JSON.stringify(m)); } catch { /* pakai server */ } } send(m); };
  function dropDirect() { const p = pc; pc = dc = null; rtt = 0; if (p) p.close(); }
  function hangUp() { session++; if (net) net.end(); tries.forEach(c => c.end()); net = link = null; tries = []; dropDirect(); }

  let chain = Promise.resolve();
  function useChannel(c, mine) {
    c.onopen = () => { if (pc === mine) { dc = c; rtt = 0; ping(); paintLine(); } };
    c.onclose = () => { if (dc === c) { dc = null; rtt = 0; paintLine(); } };
    c.onmessage = e => { if (pc !== mine) return; try { const m = JSON.parse(e.data); if (m && ['i', 'pi', 'po'].includes(m.t)) got(m); } catch { /* abaikan */ } };
  }
  function newPeer() {
    dropDirect();
    const p = pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
    p.onicecandidate = e => { if (pc === p && e.candidate) send({ t: 'ice', c: e.candidate.toJSON() }); };
    p.ondatachannel = e => useChannel(e.channel, p);
    return p;
  }
  async function offer() {
    if (typeof RTCPeerConnection === 'undefined') return;
    try { const p = newPeer(); useChannel(p.createDataChannel('duel', { ordered: false, maxRetransmits: 0 }), p); await p.setLocalDescription(await p.createOffer()); if (pc === p) send({ t: 'rtc', d: p.localDescription.toJSON() }); } catch (e) { console.warn('Sambungan langsung gagal', e); }
  }
  function signal(m) {
    if (typeof RTCPeerConnection === 'undefined') return;
    chain = chain.then(async () => {
      if (m.t === 'ice') { if (pc && pc.remoteDescription) await pc.addIceCandidate(m.c); return; }
      if (role === 'guest' && m.d.type === 'offer') { const p = newPeer(); await p.setRemoteDescription(m.d); await p.setLocalDescription(await p.createAnswer()); if (pc === p) send({ t: 'rtc', d: p.localDescription.toJSON() }); }
      else if (role === 'host' && m.d.type === 'answer' && pc) await pc.setRemoteDescription(m.d);
    }).catch(e => console.warn('Sambungan langsung gagal', e));
  }

  function openRoom() {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'host'; rival = null; wins = [0, 0]; opt = mine;
    code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
    go('wait', 'Membuat room…');
    let up = false;
    net = RELAY.host(PREFIX + code, {
      accept: alive, onBack() {},
      onReady() { if (alive() && !up) { up = true; go('lobby'); } },
      onConn(c) {
        c.on('data', m => {
          if (!alive() || !m) return;
          if (m.t === 'join') {
            const tok = String(m.token || '');
            if (rival && rival.token !== tok) { c.send({ t: 'full' }); return void setTimeout(() => c.close(), 500); }
            if (m.v !== RULES) { c.send({ t: 'full' }); toast('Lawan memakai versi lama. Minta ia memuat ulang halamannya.'); return void setTimeout(() => c.close(), 500); }
            const old = link; link = c; heard = Date.now();
            if (old && old !== c) old.close();
            if (screen === 'play') { game = null; SOUND.stop(); }
            rival = { name: cleanName(m.name) || 'Teman', token: tok }; picks[1] = asCh(m.ch);
            send({ t: 'hi', v: RULES, name: myName, ch: picks[0], o: opt, n: optN }); BOARD.share(x => send(x)); offer();
            go('lobby'); toast(rival.name + ' masuk');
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
    if (role !== 'guest') picks = [1, asCh(load('jagoan-pilih'))];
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
        send({ t: 'join', v: RULES, name: myName, token, ch: picks[1] });
      });
    }
    setTimeout(() => { if (alive() && !link) { hangUp(); go('home', `Room ${code} tidak ditemukan. Periksa kodenya, dan pastikan pembuat room masih membuka halamannya.`); } }, 15000);
  }
  function lost() {
    link = null; dropDirect(); SOUND.stop(); game = null;
    if (role === 'host') { rival = null; go('lobby'); toast('Lawan keluar atau terputus'); } else joinRoom(true);
  }
  function got(m) {
    heard = Date.now();
    switch (m.t) {
      case 'i': // tombol lawan. Setelah selesai pun tetap dijawab, supaya layar lawan juga sampai akhir.
        if (!game || !game.rb || m.g !== game.id) return;
        game.rb.take(m); game.heard = true;
        if (screen !== 'play' && Date.now() - (game.sent || 0) > 80) { game.sent = Date.now(); fast({ ...game.rb.packet(), g: game.id }); }
        break;
      case 'pi': fast({ t: 'po', n: m.n }); break;
      case 'po': { const x = performance.now() - m.n; if (x >= 0 && x < 20000) { rtt = rtt ? rtt * .7 + x * .3 : x; paintLine(); } break; }
      case 'rtc': case 'ice': signal(m); break;
      case 'hist': BOARD.merge(m.recs); break;
      case 'hi': if (role !== 'guest') return;
        if (m.v !== RULES) { hangUp(); go('home', 'Versi game Anda dan pembuat room berbeda. Muat ulang halaman di kedua HP, lalu coba lagi.'); break; }
        rival = { name: cleanName(m.name) || 'Teman' }; picks[0] = asCh(m.ch); optN = 0; takeOpt(m); go('lobby'); BOARD.share(x => send(x)); break;
      case 'full': hangUp(); go('home', 'Room itu sudah berisi 2 orang.'); break;
      case 'leave': if (role === 'host') lost(); else { hangUp(); game = null; SOUND.stop(); go('home', 'Pembuat room keluar.'); } break;
      case 'pick': picks[1 - side()] = asCh(m.ch); if (screen === 'lobby') paintRival(); break;
      case 'set': if (role === 'guest' && takeOpt(m) && screen === 'lobby') paintRival(); break;
      case 'start': if (role === 'guest' && !(game && game.id === m.g)) { picks = [asCh(m.a), asCh(m.b)]; opt = asOpt(m.o); begin(m.g, Math.max(1, Math.min(8, m.d | 0))); } break;
      case 'again': if (role === 'host' && screen === 'result') startDuel(); break;
      case 'lobby': if (screen === 'result') { if (role === 'host') send({ t: 'lobby' }); go('lobby'); } break;
    }
  }
  // Pesan bisa tiba terbalik urutannya, jadi hanya pengaturan terbaru yang dipakai.
  function takeOpt(m) { const n = m.n | 0; if (n < optN) return false; optN = n; opt = asOpt(m.o); return true; }
  const ping = () => { if (link) fast({ t: 'pi', n: performance.now() }); };
  setInterval(() => {
    if (!link) return;
    ping();
    // Longgar di ruang tunggu, karena orang berpindah aplikasi untuk membagikan kode.
    if (Date.now() - heard > (screen === 'play' ? 12000 : 90000)) { const c = link; if (role === 'guest') c.end(); else c.close(); if (link) lost(); }
  }, 1500);

  /* ---------- Duel ---------- */
  function startDuel() {
    SOUND.open();
    if (role === 'host') {
      if (!link || !rival) return toast('Tunggu lawan masuk dulu');
      const id = Math.random().toString(36).slice(2, 10), r = rtt || 250, d = !direct() ? 7 : r < 60 ? 2 : r < 150 ? 3 : r < 280 ? 4 : 5;
      const m = { t: 'start', g: id, a: picks[0], b: picks[1], o: opt, d }; send(m);
      begin(id, d);
      const g = game, again = setInterval(() => { if (game !== g || g.heard || screen !== 'play') return clearInterval(again); send(m); }, 1500);
    } else if (role === 'guest') { send({ t: 'again' }); toast('Mengajak tanding lagi…'); }
    else { if (role === 'bot') picks[1] = Math.floor(Math.random() * CH.length); begin('', 0); }
  }
  function begin(id, delay) {
    BOARD.hide(); SOUND.open(); SCENE.reset();
    const s = JAGOAN.newMatch(picks[0], picks[1], opt);
    game = { id, s, rb: id ? new NET.Rollback(s, side(), delay) : null, bot: role === 'bot' ? new JAGOAN.Bot(level) : null, seen: [], n: 0, last: 0, wait: 0, acc: 0 };
    held = [0, 0]; latch = [0, 0]; fingers.clear(); letGo(); sheet(false);
    const names = nameOf();
    for (const [i, el] of [$('sideA'), $('sideB')].entries()) el.querySelector('b').textContent = `${names[i]} · ${CH[picks[i]].name}`;
    $('keys').textContent = role === 'lokal' ? 'Kiri: WASD gerak, F tinju, G tendang, R banting, H jurus.  Kanan: panah gerak, J tinju, K tendang, I banting, L jurus.' : 'WASD atau panah: gerak, S jongkok. J: tinju. K: tendang. I: banting. L: jurus. Diam: bertahan.';
    SOUND.music(); go('play');
    CATAT.mulai({ cara: role === 'bot' ? 'bot' : role === 'lokal' ? 'berdua' : 'room', peran: online() ? role === 'host' ? 'pembuat' : 'tamu' : undefined, pemain: role === 'bot' ? 1 : 2, karakter: CH[picks[side()]].name });
  }
  const nameOf = () => role === 'host' ? [myName, rival ? rival.name : 'Teman'] : role === 'guest' ? [rival ? rival.name : 'Teman', myName] : [myName, role === 'bot' ? 'Bot ' + LEVEL[level].toLowerCase() : 'Pemain 2'];
  function shout(text, ms = 1100) { const el = $('shout'); el.textContent = text; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(shout.t); shout.t = setTimeout(() => (el.textContent = ''), ms); }

  function happen(ev) {
    const g = game;
    for (const e of ev) {
      const f = e.f === undefined ? g.s.f : e.f;
      // Kejadian yang sama bisa muncul lagi saat permainan dihitung ulang, jadi hanya ditampilkan sekali.
      if (g.seen.some(x => x.k === e.k && x.w === e.w && Math.abs(x.f - f) <= 6)) continue;
      g.seen.push({ k: e.k, w: e.w, f }); if (g.seen.length > 60) g.seen.shift();
      SCENE.event(e, g.s);
      SOUND.play(e.k === 'kena' && e.n >= 10 ? 'keras' : e.k === 'tamat' ? '' : e.k);
      if (e.k === 'ronde') shout(g.s.win === 1 ? 'Satu ronde saja!' : e.n > g.s.win * 2 - 2 ? 'Ronde penentuan' : 'Ronde ' + e.n, 1300);
      if (e.k === 'mulai') shout('Tarung!', 700);
      if (e.k === 'ko') shout('KO!', 1900);
      if (e.k === 'waktu') shout('Waktu habis!', 1900);
      if (e.k === 'pamungkas') shout((CH[picks[e.w]].pam || CH[picks[e.w]].shot.name) + '!', 800);
      if (e.k === 'oleng' && (role === 'lokal' || e.w === side())) toast('Oleng! Kiri jadi kanan, lompat jadi jongkok, tinju jadi tendang, sampai ronde ini selesai.');
      if (e.k === 'kosong' && (role === 'lokal' || e.w === side())) toastSoft('Tenaga jurus belum cukup');
    }
  }
  let softAt = 0; function toastSoft(m) { if (Date.now() - softAt > 2500) { softAt = Date.now(); toast(m); } }

  function tick() {
    const g = game, i = side(), inp = [held[0] | latch[0], held[1] | latch[1]];
    if (!g.rb) {
      if (role === 'bot') inp[1] = g.bot.next(g.s, 1);
      const was = SCENE.snap(g.s); JAGOAN.step(g.s, inp[0], inp[1]); g.old = SCENE.tick(was, g.s); latch = [0, 0]; happen(g.s.ev);
      if (g.s.phase === 'tamat') finish(g.s);
      return;
    }
    const f = g.rb.f, shown = SCENE.snap(g.s), ev = g.rb.tick(inp[0]);
    if (ev) {
      g.wait = 0; g.s = g.rb.s; if (g.rb.f > f) { latch = [0, 0]; g.old = SCENE.tick(SCENE.snap(g.rb.saves.get(g.rb.f - 1)), g.s, shown); } else g.old = SCENE.snap(g.s);
      happen(ev);
    } else if (++g.wait === 30) shout('Menunggu lawan…', 60000);
    if (ev && $('shout').textContent === 'Menunggu lawan…') $('shout').textContent = '';
    // Server umum membuang kiriman yang terlalu rapat, jadi lewat server cukup 10 kali sedetik.
    g.n++; if (direct() ? inp[0] !== g.last || g.n >= 2 : g.n >= 6) { g.n = 0; g.last = inp[0]; fast({ ...g.rb.packet(), g: g.id }); }
    const s = g.rb.sure();
    if (s && s.phase === 'tamat') { g.s = s; for (let k = 1; k < 4; k++) setTimeout(() => { if (game === g) fast({ ...g.rb.packet(), g: g.id }); }, k * 250); finish(s, i); }
  }
  function finish(s) {
    SOUND.stop();
    const w = JAGOAN.winner(s), names = nameOf(), score = s.p.map((p, i) => s.wins[i] * 100 + Math.round(p.hp / CH[p.ch].hp * 100));
    if (w >= 0) wins[w]++;
    CATAT.selesai({ hasil: w < 0 ? 'seri' : w === side() ? 'menang' : 'kalah' });
    result = { w, names, rounds: s.wins.slice() };
    if (role === 'host' && link) { const r = BOARD.record(names.map((n, i) => ({ name: n, score: score[i], win: w === i }))); if (r) send({ t: 'hist', recs: [r] }); }
    SOUND.play(role === 'lokal' || w === side() ? 'menang' : 'kalah');
    go('result');
  }

  /* ---------- Gambar dan jam permainan ---------- */
  let demo = null, before = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(.1, (now - before) / 1000); before = now;
    if (Math.abs(dt - 1 / 60) < .003) dt = 1 / 60;
    if (screen === 'play' && game) {
      const g = game; g.acc += dt;
      if (!$('sheet').hidden && !g.rb) g.acc = 0; // daftar gerakan menjeda permainan, kecuali saat online
      while (g.acc >= 1 / 60 - 1e-6 && screen === 'play' && game === g) { g.acc -= 1 / 60; tick(); }
      if (screen === 'play') hud();
    } else if (!(screen === 'result' && game)) { // dua bot berlatih di belakang menu
      if (!demo || demo.s.phase === 'tamat') { demo = { s: JAGOAN.newMatch(Math.floor(Math.random() * CH.length), Math.floor(Math.random() * CH.length)), a: new JAGOAN.Bot(1), b: new JAGOAN.Bot(1), acc: 0 }; SCENE.reset(); }
      demo.acc += dt; while (demo.acc >= 1 / 60) { demo.acc -= 1 / 60; const was = SCENE.snap(demo.s); JAGOAN.step(demo.s, demo.a.next(demo.s, 0), demo.b.next(demo.s, 1)); demo.old = SCENE.tick(was, demo.s); for (const e of demo.s.ev) if (e.k !== 'pamungkas') SCENE.event(e, demo.s); }
    }
    const show = (screen === 'play' || screen === 'result') && game ? game.s : demo && demo.s;
    const tag = screen !== 'play' || !game ? null : role === 'lokal' ? ['Kiri', 'Kanan'] : side() ? [null, 'Anda'] : ['Anda', null];
    const src = show && show === (game && game.s) ? game : demo;
    if (show) SCENE.draw($('stage'), show, now / 1000, dt, tag, src.old, screen === 'result' ? 1 : Math.max(0, Math.min(1, src.acc * 60)));
  }
  function hud() {
    const s = game.s;
    $('clock').textContent = s.len ? Math.ceil(s.time / 60) : '∞';
    for (const [i, el] of [$('sideA'), $('sideB')].entries()) {
      const p = s.p[i], [hp, guard, meter] = [el.children[1], el.children[2], el.children[3]], h = p.hp / CH[p.ch].hp;
      hp.children[0].style.transform = hp.children[1].style.transform = `scaleX(${h})`; hp.classList.toggle('low', h < .3);
      guard.firstChild.style.transform = `scaleX(${p.guard / 100})`; guard.classList.toggle('low', p.guard < 35);
      meter.firstChild.style.transform = `scaleX(${p.meter / 100})`; meter.className = 'meter' + (p.kuat || JAGOAN.last(p) ? ' full' : p.meter >= COST ? ' ready' : '');
      const w = s.wins[i]; if (el.dataset.w !== w + '/' + s.win) { el.dataset.w = w + '/' + s.win; el.querySelector('.pips').innerHTML = Array.from({ length: s.win }, (_, k) => `<i class="${k < w ? 'on' : ''}"></i>`).join(''); }
    }
    $('hit').classList.toggle('pedas', s.p[side()].pedas > 0);
    const me = s.p[side()], last = JAGOAN.last(me), look = last ? 'full' : me.meter >= COST ? 'ready' : '', J = $('jurus'); if (J.dataset.look !== look) { J.dataset.look = look; J.classList.remove('full', 'ready'); if (look) J.classList.add(look); J.setAttribute('aria-label', last ? 'Pamungkas' : 'Jurus'); J.innerHTML = icon(last ? 'P' : 'J'); }
  }

  /* ---------- Layar ---------- */
  function go(s, msg = '') { screen = s; status = msg; if (s === 'home' || s === 'lobby') CATAT.batal(); if (s !== 'play') $('shout').textContent = ''; render(); }
  function render() {
    const playing = screen === 'play';
    $('play').hidden = !playing;
    $('menu').innerHTML = playing ? '' : `<div class="card">${{ home, wait, lobby, result: ending }[screen]()}</div>`;
    document.querySelectorAll('.pick canvas').forEach(c => SCENE.portrait(c, +c.dataset.ch));
    if (playing) { const e = picks[side()] === 8; $('kaki').innerHTML = icon(e ? 'E' : 'K'); $('kaki').setAttribute('aria-label', e ? 'Mengelak' : 'Tendang'); $('kaki').style.background = e ? '#7be0b4' : ''; }
    if (screen === 'lobby') { paintRival(); paintLine(); }
    room();
  }
  // Di layar lebar kartu menu ada di kanan, jadi kedua jagoan digeser ke kiri.
  // Arena berada di atas tombol atau kartu menu, supaya jagoannya tidak tertutup.
  function room() {
    SCENE.shift = screen !== 'play' && innerWidth >= 900 ? .2 : 0;
    SCENE.low = screen === 'play' && innerHeight <= 480 && document.body.classList.contains('touch');
    const low = innerHeight <= 480, el = screen === 'play' ? (document.body.classList.contains('touch') && !low ? $('pad') : null) : innerWidth < 900 && !low ? $('menu').firstElementChild : null;
    document.body.style.setProperty('--pad', el ? Math.min(el.offsetHeight + (screen === 'play' ? 0 : 16), innerHeight * .75) + 'px' : '0px');
  }
  // Daftar gerakan satu jagoan, dibaca langsung dari aturannya.
  const icon = k => `<svg class="ic" aria-hidden="true"><use href="#ic-${k}"/></svg>`;
  const KEY = { f: ['→', 'maju'], b: ['←', 'mundur'], d: ['↓', 'jongkok'], T: [icon('T'), 'tinju'], K: [icon('K'), 'tendang'], B: [icon('B'), 'banting'], P: [icon('P'), 'pamungkas'] };
  const chips = (seq, ch) => `<span class="seq" role="img" aria-label="${[...seq].map(x => x === 'K' && ch === 8 ? 'elak' : KEY[x][1]).join(', ')}">${[...seq].map(x => x === 'K' && ch === 8 ? `<i class="K E">${icon('E')}</i>` : `<i class="${x}">${KEY[x][0]}</i>`).join('')}</span>`;
  const trait = m => [m.lift ? 'melambungkan' : m.kd ? 'menjatuhkan' : '', m.diam ? '' : m.h === 0 ? 'kena bawah' : m.h === 2 ? 'kena atas' : '', m.gasing ? 'gasing di udara' : '', m.tarik ? 'menarik lawan' : '', m.tepis ? 'menepis lemparan' : '', m.isi ? 'tahan supaya makin kuat' : '', m.elak ? 'menghindari pukulan' : '', m.ulang ? 'terus tekan tinju supaya makin banyak' : '', m.kebal ? 'tetap maju walau dipukul' : '', m.silau ? 'penahannya silau' : '', m.kaget ? 'mengagetkan penyerang' : '', m.minum ? 'habiskan 1 botol, darah bertambah' : '', m.tumpah ? '1 botol, lantai jadi licin' : ''].filter(Boolean).join(', ') || (m.diam ? '' : 'kena tengah');
  const KHAS = { 11: 'Tapa Macan merayap rendah, pukulan atas lewat di atas kepala. Pamungkasnya menjelma jadi harimau putih yang menembakkan laser sepanjang arena. Selama menjelma ia tidak bisa dipukul, tetapi lasernya bisa dilompati. Sesudah menembak ia kembali jadi petapa.', 10: 'Setelah menangkap lawan, tekan tombol sambungannya sebelum lawan menyentuh tanah atau sesaat sesudahnya. Lawan lepas kalau menekan tombol yang sama pada saat itu, jadi ganti-ganti sambungannya. ↓ banting menangkap yang jongkok. ← banting menunggu, lalu menangkap yang memukul. Pamungkasnya tidak bisa ditahan, berdiri maupun jongkok, dan tidak bisa dipukul; lawan harus melompat.', 9: 'Tombol jurus melempar kue acak: Uyen memantul, Chai Thao Koe berat dan paling sakit, Pokpia paling cepat, Chee Chong Fan lengket sehingga lawan lama terdiam. Gas Gerobak bisa ditahan supaya makin kencang.', 1: 'Tekan tombol berikutnya tepat saat pukulan selesai kena. Kalau pas, gerakannya jadi kilat dan lebih sakit.', 2: 'Saat Siaga, pukulan lawan ditangkap lalu dibalas sendiri, tetapi bisa dibanting. Sesudah membanting, tekan banting lagi untuk memborgol sampai dua kali. Korbannya lepas kalau ikut menekan banting.', 3: 'Saat bertarung dari lantai, pukulan atas lewat di atas kepala.', 5: 'Tiap kali melambungkan lawan, terkumpul satu botol jamu, paling banyak tiga. Botolnya diminum atau ditumpahkan.', 6: 'Badan Badak menahan satu pukulan sambil terus maju.', 7: 'Tiga kuda-kuda saling berpindah: encok, bangau, ular. Saat encok dan ular, pukulan atas lewat di atas kepala.', 8: 'Tidak bisa menendang. Tombol tendang dipakai mengelak, lalu tekan tinju untuk membalas. Tinju empat kali mengeluarkan Seribu Tinju.' };
  const PUNCAK = {
    0: 'Sarungnya melesat menjerat lawan dari jauh, lalu menariknya sampai ke depan Bang Jago. Lawan pusing sebentar, jadi langsung pukul. Hindari dengan melompat.', 1: 'Melempar barbel. Yang kena pusing sekitar satu setengah detik, jadi langsung dekati dan pukul. Hindari dengan melompat.', 2: 'Kuda-kuda samurai, lalu melesat menusuk, menembus lawan, sampai ujung arena. Selama melesat ia tidak bisa dipukul, hanya bisa dilompati.',
    3: 'Melompat tinggi ke atas lawan lalu mendaratkan tendangan di kepalanya. Hindari dengan mundur saat ia menukik.', 4: 'Berlari lalu menyundul lawan sampai terbang ke atas. Masih bisa disambung pukulan di udara. Hindari dengan melompat.', 5: 'Melempar jamu. Yang kena oleng sampai ronde itu selesai: kiri tertukar dengan kanan, lompat dengan jongkok, tinju tertukar dengan tendang. Hindari dengan melompat.',
    6: 'Melempar bakso yang meledak, paling sakit di antara semua pamungkas. Lemparannya mengarah ke tempat lawan dan ledakannya kena di sekitarnya, jadi cepat pindah begitu dilempar.', 7: 'Berputar selama satu setengah detik dengan tongkat terentang. Tekan kiri atau kanan untuk mengarahkan. Lemparan lawan terpental. Hindari dengan menjauh.', 8: 'Pohon pisang menyembul dari bawah lawan dan mengangkatnya. Hindari dengan pindah saat tanahnya retak.',
    9: 'Menyiram saus cabe. Tombol serang lawan terkunci dua detik, ia hanya bisa bergerak dan bertahan. Hindari dengan menjauh.', 10: 'Lari, tangkap, lompat, lalu banting. Tidak bisa ditahan, hanya bisa dilompati.', 11: 'Menjelma jadi harimau putih dan menembakkan laser sepanjang arena. Hanya bisa dilompati.'
  };
  const JENIS = { fB: 'menerjang dari jauh', dB: 'hanya untuk lawan jongkok', bB: 'menangkap lawan yang memukul', TTB: 'bisa menangkap di udara', P: 'jurus saat darah di bawah 30%: lari, tangkap, lompat, banting' };
  const bantingan = ch => CH[ch].gulat ? `<h3>Rangkaian banting</h3><ul class="moves two">${Object.entries(GULAT).map(([k, g]) => `<li>${chips(k, ch)}<span><b>${g.nama}</b><small>${JENIS[k] || (g.lempar ? 'melempar jauh' : '')}</small></span></li>`).join('')}</ul>` : '';
  function moveList(ch) {
    const all = Object.entries(MV[ch]).filter(([, m]) => m.nama), row = ([k, m]) => `<li>${chips(k, ch)}<span><b>${m.nama}</b><small>${trait(m)}</small></span></li>`;
    const stances = ['s', 'u', 'v'].map(z => { const into = all.find(([k, m]) => !/^[suv]/.test(k) && (m.kuda === z || (z === 's' && m.kuda === 1))), list = all.filter(([k]) => k[0] === z).map(([k, m]) => [k.slice(1), m]); return into && list.length ? `<h3>Kuda-kuda, setelah ${into[1].nama}</h3><ul class="moves two">${list.map(row).join('')}</ul>` : ''; }).join('');
    return `<div class="cols"><div>${CH[ch].combo ? `<h3>Combo andalan</h3><p class="soft combo">${CH[ch].combo.map(x => chips(x, ch)).join('<b>lalu</b>')}</p>` : ''}${bantingan(ch)}<h3>${CH[ch].gulat ? 'Rangkaian pukulan' : 'Rangkaian'}</h3><ul class="moves two">${all.filter(([k]) => !/^[suv]/.test(k) && k.replace(/[fbd]/, '').length > 1).map(row).join('')}</ul>${stances}</div>
      <div><h3>Pamungkas: ${CH[ch].pam || CH[ch].shot.name}</h3><p class="soft">${PUNCAK[ch]}</p>${KHAS[ch] ? `<h3>Khas</h3><p class="soft">${KHAS[ch]}</p>` : ''}<h3>${ch === 8 ? 'Gerakan dasar' : 'Arah + tombol'}</h3><ul class="moves">${all.filter(([k]) => /^[fbd].$/.test(k) || k === 'K').map(row).join('')}</ul></div></div>
      <p class="soft"><i class="key T">${icon('T')}</i> tinju, <i class="key K">${icon(ch === 8 ? 'E' : 'K')}</i> ${ch === 8 ? 'mengelak' : 'tendang'}, <i class="key B">${icon('B')}</i> banting. → berarti ke arah lawan, ← menjauhi lawan. Kalau jagoan hadap kiri, arahnya otomatis terbalik.</p>`;
  }
  function sheet(on) {
    const el = $('sheet'); el.hidden = !on; $('moves').textContent = on ? 'Tutup' : 'Gerakan'; if (!on) return;
    el.innerHTML = (role === 'lokal' ? [0, 1] : [side()]).map(i => `<section><h2>${CH[picks[i]].name}</h2>${moveList(picks[i])}</section>`).join('');
  }
  const soundBtn = () => `<button class="btn line" data-do="sound">Suara: ${SOUND.on ? 'nyala' : 'mati'}</button>`;
  const boardBtn = '<button class="btn line" data-do="board">Leaderboard</button>', leaveBtn = '<button class="btn line" data-do="leave">Keluar</button>';
  const how = () => `<details><summary>Cara main</summary><ul>
    <li><b>Diam</b> berarti bertahan, tetapi serangan bawah tetap masuk. <b>Jongkok</b> menahan serangan bawah dan menghindari serangan atas, tetapi serangan tengah tetap masuk.</li>
    <li>Pertahanan yang terus dipukul akan <b>jebol</b> dan jagoannya pusing.</li>
    <li>Lawan diam terus? Dekati lalu tekan <b>Banting</b>. Orang jongkok tidak bisa dibanting.</li>
    <li>Tekan tinju dan tendang <b>berurutan</b> untuk rangkaian. Tiap jagoan punya rangkaian dan jurus arah sendiri.</li>
    <li>Lawan yang <b>melambung</b> masih bisa dipukul sebelum jatuh. Serangan bertanda <b>gasing</b> memutarnya naik lagi, sekali per combo.</li>
    <li>Lawan yang terlempar ke ujung arena <b>menempel</b> sebentar dan bisa dipukul lagi.</li>
    <li>Memukul lawan yang sedang menyerang adalah <b>balasan</b>, kerusakannya lebih besar.</li>
    <li>Tekan kiri atau kanan <b>dua kali</b> cepat untuk melesat.</li>
    <li>Jurus memakai tenaga. <b>Pamungkas</b> muncul sekali tiap ronde saat darah di bawah 30%. Pamungkas <b>tidak bisa ditahan</b>, jadi lompat atau menjauh saat lawan bersiap. Setelah dipakai, jagoannya lebih kuat dan lebih cepat selama 8 detik.</li>
    <li>Durasi dan jumlah ronde diatur sebelum mulai. Di room, pembuat room yang mengatur.</li></ul></details>`;
  const home = () => `<h1>Jagoan RT</h1><p>Duel 1 lawan 1 di gang kampung. Tinju, tendang, dan jurus sandal melayang.</p>
    <label>Nama Anda<input id="name" maxlength="14" autocomplete="nickname" value="${esc(myName)}"></label>
    <div class="row"><label>Kode room<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 digit" value="${esc(typed)}"></label><button class="btn main" data-do="join">Masuk room</button></div>
    <div class="row"><button class="btn" data-do="create">Buat room</button><button class="btn" data-do="bot">Lawan bot</button>${document.body.classList.contains('touch') ? '' : '<button class="btn" data-do="lokal">Berdua di sini</button>'}</div>
    <div class="row"><a class="btn line" href="../">Game lain</a>${boardBtn}${soundBtn()}</div>${status ? `<p role="status">${esc(status)}</p>` : ''}`;
  const wait = () => `<h2>${esc(status)}</h2><button class="btn line" data-do="leave">Batal</button>`;
  const picker = (i, title) => `<fieldset class="pick"><legend>${title}</legend>${CH.map((c, k) => `<button data-side="${i}" data-ch="${k}" aria-pressed="${picks[i] === k}"><canvas width="184" height="256" data-ch="${k}" aria-hidden="true"></canvas>${c.name}</button>`).join('')}</fieldset><p class="soft" id="info${i}">${info(i)}</p>`, lists = i => `<details class="list"><summary>Daftar gerakan${role === 'lokal' ? (i ? ' pemain kanan' : ' pemain kiri') : ''}</summary><div id="list${i}">${moveList(picks[i])}</div></details>`;
  const info = i => `${CH[picks[i]].info}. Jurus: ${CH[picks[i]].shot.name}.${CH[picks[i]].pam ? ` Pamungkas: ${CH[picks[i]].pam}.` : ''}`;
  const lenText = l => l ? l + ' detik' : 'Tanpa batas waktu', winText = w => w === 1 ? '1 ronde langsung selesai' : `Menang ${w} ronde`;
  const lobby = () => {
    const me = side();
    return `${online() ? `<div class="row"><div><p>Kode room</p><div class="code">${esc(code)}</div></div>${role === 'host' ? '<button class="btn" data-do="copy">Salin undangan</button>' : ''}</div><p id="rival"></p>` : `<h2>${role === 'bot' ? 'Lawan bot' : 'Berdua di sini'}</h2>`}
    ${picker(me, role === 'lokal' ? 'Pemain kiri' : 'Pilih jagoan')}${role === 'lokal' ? picker(1, 'Pemain kanan') : ''}
    ${role === 'guest' ? '' : `<div class="row set">${role === 'bot' ? `<label>Kehebatan bot<select id="level">${LEVEL.map((l, i) => `<option value="${i}" ${i === level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}<label>Durasi ronde<select id="len">${LEN.map(l => `<option value="${l}" ${l === opt.len ? 'selected' : ''}>${lenText(l)}</option>`).join('')}</select></label><label>Jumlah ronde<select id="win">${WINS.map(w => `<option value="${w}" ${w === opt.win ? 'selected' : ''}>${winText(w)}</option>`).join('')}</select></label></div>`}
    ${lists(me)}${role === 'lokal' ? lists(1) : ''}
    <div class="row act">${role === 'guest' ? '' : `<button class="btn main" data-do="start" ${role === 'host' && !rival ? 'hidden' : ''}>Mulai tarung</button>`}${leaveBtn}</div>${how()}`;
  };
  function paintRival() { const el = $('rival'); if (el) el.innerHTML = rival ? `<b>${esc(rival.name)}</b> memakai <b>${CH[picks[1 - side()]].name}</b>. ${role === 'host' ? '' : `${lenText(opt.len)}, ${winText(opt.win).toLowerCase()}. Tunggu pembuat room memulai. `}<span class="soft" id="line"></span>` : 'Bagikan kode ini ke lawan Anda, lalu tunggu ia masuk.'; paintLine(); }
  function paintLine() { const el = $('line'); if (el && rtt) el.textContent = `${direct() ? 'Tersambung langsung' : 'Lewat server'}, jeda ${Math.round(rtt / 2)} ms.`; }
  const ending = () => {
    const { w, names, rounds } = result, me = side();
    return `<h2>${w < 0 ? 'Seri, sama kuat!' : role === 'lokal' ? esc(names[w]) + ' menang!' : w === me ? 'Anda jagoan RT!' : esc(names[w]) + ' menang!'}</h2>
      <div class="versus"><div><b>${esc(names[0])}</b><strong>${rounds[0]}</strong> ronde</div><div><small>Duel</small><br><b>${wins[0]} : ${wins[1]}</b></div><div><b>${esc(names[1])}</b><strong>${rounds[1]}</strong> ronde</div></div>
      <div class="row"><button class="btn main" data-do="start">Tanding lagi</button><button class="btn" data-do="lobby">Ganti jagoan</button>${boardBtn}${leaveBtn}</div>`;
  };
  function readName() {
    myName = cleanName($('name').value);
    if (!myName) { status = 'Isi nama dulu.'; render(); $('name').focus(); return false; }
    save('kribo-name', myName); return true;
  }
  const offline = r => { if (!readName()) return; hangUp(); role = r; rival = null; wins = [0, 0]; picks[0] = asCh(load('jagoan-pilih')); opt = mine; go('lobby'); };
  let sure = false;
  // Di HP bilah browser memakan banyak tempat saat landscape. iPhone tertentu tidak mendukung ini, dan itu tidak apa-apa.
  function full(on) {
    try {
      if (on && document.body.classList.contains('touch') && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch { /* tidak didukung */ }
  }
  const DO = {
    create() { if (readName()) { picks[0] = asCh(load('jagoan-pilih')); openRoom(); } },
    join() {
      if (!readName()) return;
      if (!/^\d{5}$/.test(typed)) { status = 'Kode room terdiri dari 5 angka.'; render(); return $('code').focus(); }
      code = typed; full(true); joinRoom();
    },
    bot() { offline('bot'); }, lokal() { offline('lokal'); },
    start() { full(true); startDuel(); }, board: BOARD.show,
    lobby() { if (online()) send({ t: 'lobby' }); if (role !== 'guest') go('lobby'); },
    leave() { full(false); send({ t: 'leave' }); SOUND.stop(); game = null; role = null; rival = null; const n = net, l = link, tr = tries; net = link = null; tries = []; session++; dropDirect(); setTimeout(() => { if (n) n.end(); tr.forEach(c => c.end()); if (l && l.end) l.end(); }, 700); go('home'); },
    copy() { const url = `${location.href.split('#')[0]}#${code}`; navigator.clipboard.writeText(`Berani duel? Kode room: ${code}\n${url}`).then(() => toast('Undangan disalin'), () => toast(url)); },
    sound() { if ($('name')) myName = cleanName($('name').value); SOUND.on = !SOUND.on; save('kribo-sound', SOUND.on); render(); }
  };
  SOUND.on = load('kribo-sound') !== false;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (b) return DO[b.dataset.do]();
    const c = e.target.closest('.pick button'); if (!c) return;
    const i = +c.dataset.side; picks[i] = +c.dataset.ch; if (i === side()) save('jagoan-pilih', picks[i]);
    c.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === c)); $('info' + i).textContent = info(i); $('list' + i).innerHTML = moveList(picks[i]);
    if (online()) send({ t: 'pick', ch: picks[i] });
  });
  document.addEventListener('change', e => { if (e.target.id === 'level') { level = +e.target.value; save('jagoan-level', level); }
    if (e.target.id === 'len' || e.target.id === 'win') { mine = opt = asOpt({ ...opt, [e.target.id]: +e.target.value }); save('jagoan-aturan', opt); if (role === 'host') send({ t: 'set', o: opt, n: ++optN }); } });
  document.addEventListener('input', e => { if (e.target.id === 'code') typed = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); });
  document.addEventListener('toggle', room, true);
  $('moves').addEventListener('click', () => sheet($('sheet').hidden));
  $('quit').addEventListener('click', () => {
    if (online() && !sure) { sure = true; setTimeout(() => (sure = false), 3000); return toast('Tekan Keluar sekali lagi'); }
    sure = false; DO.leave();
  });

  /* ---------- Tombol ---------- */
  // held = sedang ditekan, latch = sempat ditekan sejak hitungan terakhir. Indeks 1 hanya untuk main berdua di sini.
  let held = [0, 0], latch = [0, 0];
  const keysDown = new Map(), fingers = new Map();
  const ONE = { a: KIRI, d: KANAN, w: LOMPAT, s: JONGKOK, arrowdown: JONGKOK, i: BANTING, v: BANTING, ' ': LOMPAT, j: TINJU, k: TENDANG, l: JURUS, arrowleft: KIRI, arrowright: KANAN, arrowup: LOMPAT, z: TINJU, x: TENDANG, c: JURUS };
  const TWO = [{ a: KIRI, d: KANAN, w: LOMPAT, s: JONGKOK, f: TINJU, g: TENDANG, r: BANTING, h: JURUS }, { arrowleft: KIRI, arrowright: KANAN, arrowup: LOMPAT, arrowdown: JONGKOK, j: TINJU, k: TENDANG, i: BANTING, l: JURUS, '4': BANTING, '1': TINJU, '2': TENDANG, '3': JURUS }];
  function sum() {
    held = [0, 0]; for (const [i, b] of keysDown.values()) held[i] |= b; for (const b of fingers.values()) held[0] |= b; held[0] |= stick.v;
    for (const el of $('pad').querySelectorAll('[data-b]')) el.classList.toggle('on', !!(held[0] & el.dataset.b));
  }
  function keyOf(e) { const k = e.key.toLowerCase(); if (role !== 'lokal') return k in ONE ? [0, ONE[k]] : null; for (const i of [0, 1]) if (k in TWO[i]) return [i, TWO[i][k]]; return null; }
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'code') return DO.join();
    if (screen !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = keyOf(e); if (!k) return;
    e.preventDefault(); if (e.repeat) return;
    if (document.activeElement) document.activeElement.blur();
    keysDown.set(e.code || e.key, k); latch[k[0]] |= k[1]; sum();
  });
  document.addEventListener('keyup', e => { if (keysDown.delete(e.code || e.key)) sum(); });
  function finger(e) { // jari boleh bergeser dari satu tombol ke tombol lain
    const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest('#pad [data-b]'), v = b ? +b.dataset.b : 0, old = fingers.get(e.pointerId);
    if (v === old) return; fingers.set(e.pointerId, v); latch[0] |= v; sum();
  }
  /* Analog. Titik tengahnya mengikuti tempat jari pertama menyentuh, jadi tidak perlu melihat layar.
     Atas = lompat (boleh miring), bawah = jongkok, samping = jalan. */
  const stick = { id: null, x: 0, y: 0, v: 0 };
  function tilt(e) {
    let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), max = 44;
    if (d > max * 1.5) { stick.x += dx * (1 - max * 1.5 / d); stick.y += dy * (1 - max * 1.5 / d); } // titik tengah ikut terseret
    const a = Math.atan2(-dy, dx) * 180 / Math.PI, v = d < 13 ? 0 : a > 32 && a < 148 ? LOMPAT | (a < 68 ? KANAN : a > 112 ? KIRI : 0) : a < -38 && a > -142 ? JONGKOK : Math.abs(a) < 90 ? KANAN : KIRI;
    const k = Math.min(1, max / Math.max(1, d)); $('knob').style.transform = `translate(${dx * k}px,${dy * k}px)`;
    if (v !== stick.v) { stick.v = v; sum(); }
  }
  function letGo() { stick.id = null; stick.v = 0; $('knob').style.transform = $('base').style.transform = ''; $('move').classList.remove('on'); sum(); }
  $('move').addEventListener('pointerdown', e => {
    if (stick.id !== null) return;
    const b = $('base'), r = b.getBoundingClientRect(), half = r.width / 2, cx = r.left + half, cy = r.top + half;
    const near = Math.hypot(e.clientX - cx, e.clientY - cy) < half; // menyentuh lingkarannya: langsung miring ke arah itu
    stick.id = e.pointerId; stick.x = near ? cx : e.clientX; stick.y = near ? cy : e.clientY; if (!near) b.style.transform = `translate(${e.clientX - cx}px,${e.clientY - cy}px)`;
    $('move').classList.add('on'); tilt(e);
  });
  $('pad').addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerId !== stick.id) finger(e); });
  document.addEventListener('pointermove', e => { if (e.pointerId === stick.id) tilt(e); else if (fingers.has(e.pointerId)) finger(e); });
  for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, e => { if (e.pointerId === stick.id) letGo(); else if (fingers.delete(e.pointerId)) sum(); });
  $('pad').addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('blur', () => { keysDown.clear(); fingers.clear(); letGo(); });
  const touch = () => document.body.classList.add('touch');
  if (matchMedia('(pointer: coarse)').matches || innerWidth < 768) touch();
  addEventListener('touchstart', () => { if (!document.body.classList.contains('touch')) { touch(); room(); } }, { passive: true });
  addEventListener('resize', room);
  render(); requestAnimationFrame(frame);
}
