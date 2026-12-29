/* Menu, room, dan jalannya kuis. HP pembuat room memilih soal dan menghitung nilai.
   Lama menjawab diukur di HP masing-masing sejak soal tampil, jadi koneksi lambat tidak merugikan. */
{
  const PREFIX = 'adu-cerdas-k8w2ht59-', INTRO = 2200, GRACE = 2500, REVEAL = 5000;
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { MAX, LIMIT, BASE, LEVEL } = KUIS, ABC = 'ABCD';
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ } };
  const num = n => Math.round(n).toLocaleString('id-ID');
  const cleanName = s => String(s || '').trim().slice(0, 14);
  const cleanIds = l => Array.isArray(l) ? l.slice(0, 5000).filter(x => typeof x === 'string' && /^[0-9a-z]{1,8}$/.test(x)) : [];
  // Tanda pengenal bertahan saat halaman dimuat ulang, supaya skor bisa dilanjutkan.
  let token = '';
  try { token = sessionStorage.getItem('cerdas-token') || ''; } catch { /* tidak tersedia */ }
  if (!token) { token = Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join(''); try { sessionStorage.setItem('cerdas-token', token); } catch { /* tidak tersedia */ } }

  let myName = cleanName(load('kribo-name') || load('mj-name')), used = new Set(cleanIds(load('cerdas-used')));
  let typed = /^#\d{5}$/.test(location.hash) ? location.hash.slice(1) : '', status = '';
  let screen = 'home';             // home | wait | lobby | play | result
  let role = null, solo = false;   // host | guest
  let code = '', me = 0, session = 0, net = null, link = null, tries = [], heard = 0;
  let list = [];                   // peserta yang ditampilkan: { id, name, score, right, on }
  let cur = null, answered = new Set();
  // Hanya di pembuat room:
  let players = [], nextId = 1, quiz = null, timers = [];
  const set = { n: 15, cat: '' };

  const BOARD = PAPAN.create('cerdas-history', 'Poin');
  let lastRec = null; // catatan kuis terakhir, untuk pemain yang melewatkan pengumuman hasil

  let toastTimer;
  function toast(m) { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2400); }
  const remember = id => { used.add(id); save('cerdas-used', [...used]); };
  const forget = ids => { ids.forEach(id => used.delete(id)); save('cerdas-used', [...used]); };

  /* ---------- Koneksi ---------- */
  const send = (m, c = link) => { if (c && c.open) c.send(m); };
  const later = (fn, ms) => { const my = session; timers.push(setTimeout(() => { if (my === session) fn(); }, ms)); };
  const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };
  function hangUp() {
    session++; stopTimers();
    if (net) net.end();
    tries.forEach(c => c.end());
    net = link = null; tries = [];
  }
  // Pesan dari pembuat room dijalankan juga di layarnya sendiri.
  function all(m) { for (const p of players) send(m, p.conn); got(m); }
  const pub = () => players.map(p => ({ id: p.id, name: p.name, score: p.score, right: p.right, time: p.time, on: p.on }));
  const roomMsg = () => ({ t: 'room', list: pub(), n: set.n, cat: set.cat });
  const newPlayer = (name, extra) => ({ id: nextId++, name, score: 0, right: 0, time: 0, on: true, used: [], ...extra });

  function openRoom() {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'host'; solo = false; quiz = null; nextId = 1;
    players = [newPlayer(myName)]; me = players[0].id; list = pub();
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
          if (m.t === 'a') answer(p, m);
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
      let name = cleanName(m.name) || 'Teman'; // nama kembar diberi nomor
      for (let i = 2; players.some(x => x.name.toLowerCase() === name.toLowerCase()); i++) name = `${(cleanName(m.name) || 'Teman').slice(0, 12)} ${i}`;
      p = newPlayer(name, { token: tok }); players.push(p);
    }
    const old = p.conn; p.conn = c; p.on = true; p.heard = Date.now(); p.used = cleanIds(m.used);
    if (old && old !== c) old.close();
    send({ t: 'hi', id: p.id }, c); BOARD.share(x => send(x, c));
    all(roomMsg()); catchUp(p);
    toast(p.name + ' masuk');
  }
  function catchUp(p) {
    send(roomMsg(), p.conn);
    if (screen === 'play') send({ t: 'busy' }, p.conn);
    else if (screen === 'result') send({ t: 'final', list: pub(), rec: lastRec }, p.conn);
    else send({ t: 'lobby' }, p.conn);
  }
  // Saat kuis berjalan, tempat pemain yang terputus tetap disimpan.
  function drop(p, left) {
    toast(p.name + (left ? ' keluar' : ' terputus'));
    if (left || screen !== 'play') players = players.filter(x => x !== p); else { p.on = false; p.conn = null; }
    all(roomMsg()); checkDone();
  }
  function joinRoom(again) {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'guest'; solo = false; cur = null;
    go('wait', again ? 'Terputus, menyambung lagi…' : `Masuk ke room ${code}…`);
    for (let i = 0; i < RELAY.routes; i++) {
      const c = RELAY.guest(PREFIX + code, i, () => {});
      tries.push(c);
      c.on('open', () => {
        if (!alive() || link) return c.end();
        link = c; heard = Date.now();
        tries.forEach(x => { if (x !== c) x.end(); });
        c.on('data', m => { if (alive() && m) { heard = Date.now(); got(m); } });
        c.on('close', () => { if (alive()) { link = null; joinRoom(true); } });
        send({ t: 'join', name: myName, token, used: [...used] });
      });
    }
    setTimeout(() => { if (alive() && !link) { hangUp(); go('home', `Room ${code} tidak ditemukan. Periksa kodenya, dan pastikan pembuat room masih membuka halamannya.`); } }, 15000);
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
        if (screen === 'play') { if (p.on && quiet > 14000) { p.on = false; all(roomMsg()); checkDone(); } }
        else if (quiet > 90000) p.conn.close();
      }
    }
  }, 4000);

  /* ---------- Jalannya kuis (pembuat room) ---------- */
  function startQuiz() {
    if (role !== 'host') return;
    if (!solo && players.length < 2) return toast('Tunggu minimal satu teman masuk');
    SOUND.open(); stopTimers();
    // Soal yang pernah dilihat salah satu peserta tidak dipakai, selama persediaannya masih ada.
    const seen = new Set(used); players.forEach(p => p.used.forEach(id => seen.add(id)));
    const { list: qs, reset } = BANK.pick(set.n, set.cat, seen);
    players = players.filter(p => p.on || p.conn);
    players.forEach(p => { p.score = p.right = p.time = 0; const gone = new Set(reset); p.used = p.used.filter(id => !gone.has(id)); });
    quiz = { qs, i: -1, open: false, ans: new Map() };
    all({ t: 'start', reset, list: pub() });
    nextQuestion();
  }
  function nextQuestion() {
    const z = quiz; z.i++;
    if (z.i >= z.qs.length) {
      const human = players.filter(p => !p.bot), top = KUIS.rank(human)[0];
      lastRec = solo ? null : BOARD.record(human.map(p => ({ name: p.name, score: p.score, win: p === top && p.score > 0 })));
      return all({ t: 'final', list: pub(), rec: lastRec });
    }
    const q = z.qs[z.i], o = BANK.options(q);
    z.q = q; z.right = o.indexOf(q.a); z.ans = new Map(); z.open = true;
    all({ t: 'q', i: z.i, n: z.qs.length, id: q.id, c: q.c, l: q.l, q: q.q, o });
    players.forEach(p => p.used.push(q.id));
    later(closeQuestion, INTRO + LIMIT[q.l] + (solo ? 100 : GRACE));
    for (const p of players) if (p.bot) later(() => {
      const good = Math.random() < p.bot[q.l - 1], wrong = [0, 1, 2, 3].filter(k => k !== z.right);
      answer(p, { i: z.i, k: good ? z.right : wrong[Math.floor(Math.random() * 3)], ms: p.wait });
    }, INTRO + (p.wait = 2500 + Math.random() * LIMIT[q.l] * .55));
  }
  function answer(p, m) {
    const z = quiz;
    if (!z || !z.open || m.i !== z.i || z.ans.has(p.id) || ![0, 1, 2, 3].includes(m.k)) return;
    z.ans.set(p.id, { id: p.id, k: m.k, ms: KUIS.clampMs(z.q.l, m.ms) });
    all({ t: 'done', i: z.i, ids: [...z.ans.keys()] });
    checkDone();
  }
  function checkDone() {
    const z = quiz;
    if (screen === 'play' && z && z.open && players.every(p => !p.on || z.ans.has(p.id))) closeQuestion();
  }
  function closeQuestion() {
    const z = quiz; if (!z || !z.open) return;
    z.open = false; stopTimers();
    const res = KUIS.score(z.q.l, z.right, [...z.ans.values()]);
    for (const r of res) { const p = players.find(x => x.id === r.id); if (p && r.ok) { p.score += r.pts; p.right++; p.time += r.ms; } }
    all({ t: 'rev', i: z.i, right: z.right, res, list: pub() });
    later(nextQuestion, REVEAL);
  }

  /* ---------- Pesan, dijalankan di semua layar ---------- */
  function got(m) {
    if (Array.isArray(m.list)) list = m.list.slice(0, MAX).map(p => ({ id: +p.id, name: cleanName(p.name), score: +p.score || 0, right: +p.right || 0, time: +p.time || 0, on: !!p.on }));
    switch (m.t) {
      case 'hi': me = +m.id; BOARD.share(x => send(x)); break;
      case 'hist': BOARD.merge(m.recs); break;
      case 'full': hangUp(); return go('home', `Room itu sudah penuh. Maksimal ${MAX} pemain.`);
      case 'leave': hangUp(); return go('home', 'Pembuat room keluar, jadi room ditutup.');
      case 'room':
        if (role === 'guest') { set.n = +m.n || 15; set.cat = String(m.cat || ''); }
        if (screen === 'play') chips(); else if (screen === 'lobby') render();
        break;
      case 'lobby': if (role === 'guest') go('lobby'); break;
      case 'busy': if (!cur || screen !== 'play') { cur = null; go('play'); } break;
      case 'start': SOUND.open(); BOARD.hide(); forget(cleanIds(m.reset)); cur = null; go('play'); break;
      case 'q': showIntro(m); break;
      case 'done': if (cur && m.i === cur.i) { answered = new Set(m.ids); chips(); } break;
      case 'rev': reveal(m); break;
      case 'final': if (m.rec) BOARD.merge([m.rec]); cur = null; go('result'); SOUND.play('menang'); break;
      case 'ping': // ada pesan yang terlewat saat jaringan putus sebentar
        if (role === 'guest' && m.s && screen !== 'wait' && (m.s === 'play') !== (screen === 'play')) send({ t: 'sync' });
    }
  }
  function showIntro(m) {
    cur = { ...m, l: [1, 2, 3].includes(m.l) ? m.l : 1, o: m.o.map(String).slice(0, 4), at: 0, mine: null };
    answered = new Set();
    if (screen !== 'play') go('play'); else render();
    SOUND.play('siap');
    const q = cur;
    setTimeout(() => {
      if (cur !== q || screen !== 'play') return;
      render(); SOUND.play('mulai');
      q.at = performance.now(); q.tick = 5;
      remember(String(q.id));
      requestAnimationFrame(clock);
    }, INTRO);
  }
  function clock() {
    const q = cur, bar = $('bar');
    if (!q || !q.at || q.shown || !bar) return;
    const left = LIMIT[q.l] - (performance.now() - q.at);
    bar.firstElementChild.style.transform = `scaleX(${Math.max(0, left / LIMIT[q.l])})`;
    bar.classList.toggle('late', left < 5000);
    if (q.mine === null && left > 0 && left < q.tick * 1000) { q.tick--; SOUND.play('detik'); }
    if (left <= 0) { if (q.mine === null) lock('Waktu habis!'); return; }
    requestAnimationFrame(clock);
  }
  function lock(text) {
    $('opts').classList.add('locked');
    [...$('opts').children].forEach((b, k) => { b.disabled = true; b.classList.toggle('mine', k === cur.mine); });
    $('note').textContent = text;
  }
  function choose(k) {
    const q = cur;
    if (screen !== 'play' || !q || !q.at || q.shown || q.mine !== null || !q.o[k]) return;
    const ms = performance.now() - q.at;
    if (ms > LIMIT[q.l]) return;
    q.mine = k; q.ms = ms; SOUND.play('pilih');
    lock(`Terkunci dalam ${(ms / 1000).toFixed(1).replace('.', ',')} detik`);
    const m = { t: 'a', i: q.i, k, ms };
    if (role === 'host') answer(players.find(p => p.id === me), m); else send(m);
  }
  function reveal(m) {
    const q = cur;
    if (screen !== 'play') return;
    if (!q || q.i !== m.i || !q.at) return chips();
    q.shown = true; answered = new Set();
    const mine = m.res.find(r => r.id === me), fast = m.res.find(r => r.fast), name = id => (list.find(p => p.id === id) || {}).name || '';
    lock('');
    $('opts').classList.add('shown');
    [...$('opts').children].forEach((b, k) => {
      b.classList.toggle('right', k === m.right); b.classList.toggle('wrong', !!mine && k === mine.k && k !== m.right);
      const n = m.res.filter(r => r.k === k).length;
      if (n) b.lastElementChild.textContent = n + ' orang';
    });
    const ok = mine && mine.ok;
    $('note').innerHTML = `<span class="num ${ok ? 'good' : 'bad'}">${ok ? '+' + num(mine.pts) : mine ? 'Salah' : 'Tidak menjawab'}</span>${
      fast ? (fast.id === me ? 'Anda yang tercepat!' : `Tercepat: ${esc(name(fast.id))}, ${(fast.ms / 1000).toFixed(1).replace('.', ',')} detik`) : 'Tidak ada yang benar'}`;
    SOUND.play(ok ? 'benar' : 'salah');
    chips();
  }

  /* ---------- Layar ---------- */
  function go(s, msg = '') { screen = s; status = msg; render(); }
  function render() {
    $('app').className = screen;
    $('app').innerHTML = { home, wait, lobby, play, result }[screen]();
    if (screen === 'play') chips();
    scrollTo(0, 0);
  }
  const soundBtn = () => `<button class="btn line" data-do="sound">Suara: ${SOUND.on ? 'nyala' : 'mati'}</button>`;
  const boardBtn = '<button class="btn line" data-do="board">Leaderboard</button>';
  const home = () => `<div><h1>Adu Cerdas</h1><p>Kuis cepat tepat untuk 1 sampai ${MAX} orang, dengan ${num(BANK.all.length)} soal.</p></div>
    <div class="card">
    <label>Nama Anda<input id="name" maxlength="14" autocomplete="nickname" value="${esc(myName)}"></label>
    <div class="row"><label>Kode room<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 digit" value="${esc(typed)}"></label><button class="btn main" data-do="join">Masuk room</button></div>
    <div class="row"><button class="btn" data-do="create">Buat room</button><button class="btn" data-do="solo">Lawan bot</button></div>
    <div class="row"><a class="btn line" href="../">Game lain</a>${boardBtn}${soundBtn()}</div><p role="status">${esc(status)}</p></div>`;
  const wait = () => `<div class="card"><h2>${esc(status)}</h2><button class="btn line" data-do="leave">Batal</button></div>`;
  const setup = () => `<div class="row"><label>Jumlah soal<select id="n">${[10, 15, 20].map(n => `<option ${n === set.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Kategori<select id="cat"><option value="">Campur semua</option>${BANK.cats.map(c => `<option ${c === set.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>`;
  const how = () => `<p class="soft">Jawaban benar dapat ${BASE.slice(1).map((b, i) => `${b} (${LEVEL[i + 1].toLowerCase()})`).join(', ')} poin kalau sangat cepat, dan turun sampai setengahnya. Yang benar paling cepat dapat bonus 20%. Salah tidak dapat poin.</p>`;
  const lobby = () => `<div class="card">${solo ? '<h2>Lawan bot</h2>' : `<div><p>Kode room</p><div class="code num">${esc(code)}</div></div>`}
    <ul class="seats">${list.map(p => `<li>${esc(p.name)}${p.id === me ? ' (Anda)' : ''}</li>`).join('')}${solo ? '' : '<li class="empty">Kosong</li>'.repeat(Math.max(0, MAX - list.length))}</ul>
    ${role === 'host' ? setup() : `<p><b>${set.n} soal, ${esc(set.cat || 'campur semua')}.</b> Tunggu pembuat room memulai.</p>`}${how()}
    <div class="row">${role === 'host' ? `<button class="btn main" data-do="start">Mulai kuis</button>${solo ? '' : '<button class="btn" data-do="copy">Salin undangan</button>'}` : ''}<button class="btn line" data-do="leave">Keluar</button>${soundBtn()}</div></div>`;
  function play() {
    const q = cur, head = `<div class="top"><div>${q ? `<b>Soal ${q.i + 1} dari ${q.n}</b><span>${esc(q.c)}, ${LEVEL[q.l].toLowerCase()} ${BASE[q.l]} poin</span>` : '<b>Adu Cerdas</b>'}</div><button class="btn line" data-do="quit">Keluar</button></div><ul class="chips" id="chips"></ul>`;
    if (!q) return head + '<div class="card intro"><h2>Tunggu soal berikutnya…</h2></div>';
    if (!q.at && !q.ready) { q.ready = true; return head + `<div class="card intro"><p>${esc(q.c)}</p><div class="num">${BASE[q.l]}</div><h2>Soal ${LEVEL[q.l].toLowerCase()}</h2></div>`; }
    return head + `<div class="bar" id="bar"><i></i></div><div class="card ask"><h2>${esc(q.q)}</h2></div>
      <div class="opts" id="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}"><i>${ABC[k]}</i><span>${esc(o)}</span><small></small></button>`).join('')}</div><p id="note" aria-live="polite"></p>`;
  }
  function chips() {
    const el = $('chips'); if (!el) return;
    el.innerHTML = KUIS.rank(list).map(p => `<li class="${p.id === me ? 'me' : ''} ${answered.has(p.id) ? 'done' : ''} ${p.on ? '' : 'off'}"><span>${answered.has(p.id) ? '✓ ' : ''}${esc(p.name)}</span><b>${num(p.score)}</b></li>`).join('');
  }
  const result = () => {
    const r = KUIS.rank(list), top = r[0];
    return `<div class="card"><h2>${top && top.score ? (top.id === me ? 'Anda juaranya!' : `${esc(top.name)} juara!`) : 'Belum ada yang dapat poin'}</h2>
      <ol class="board">${r.map((p, i) => `<li class="${p.id === me ? 'me' : ''}"><b class="num">${i + 1}</b><span>${esc(p.name)}<small>${p.right} benar${p.right ? `, rata-rata ${(p.time / p.right / 1000).toFixed(1).replace('.', ',')} detik` : ''}</small></span><b class="num">${num(p.score)}</b></li>`).join('')}</ol>
      ${role === 'host' ? '' : '<p>Tunggu pembuat room untuk main lagi.</p>'}
      <div class="row">${role === 'host' ? '<button class="btn main" data-do="start">Main lagi</button><button class="btn" data-do="lobby">Ganti pengaturan</button>' : ''}${boardBtn}<button class="btn line" data-do="leave">Keluar</button></div></div>`;
  };

  function readName() {
    myName = cleanName($('name').value);
    if (!myName) { status = 'Isi nama dulu.'; render(); $('name').focus(); return false; }
    save('kribo-name', myName); return true;
  }
  let sure = 0;
  const DO = {
    create() { if (readName()) openRoom(); },
    join() {
      if (!readName()) return;
      if (!/^\d{5}$/.test(typed)) { status = 'Kode room terdiri dari 5 angka.'; render(); return $('code').focus(); }
      code = typed; joinRoom();
    },
    solo() {
      if (!readName()) return;
      hangUp(); role = 'host'; solo = true; quiz = null; nextId = 1;
      // Peluang bot benar untuk soal mudah, sedang, dan sulit.
      players = [newPlayer(myName), newPlayer('Bot Rajin', { bot: [.9, .65, .4] }), newPlayer('Bot Ngantuk', { bot: [.65, .4, .25] })];
      me = players[0].id; list = pub(); go('lobby');
    },
    start: startQuiz,
    board: BOARD.show,
    lobby() { all({ t: 'lobby' }); go('lobby'); },
    quit() { if (!solo && Date.now() - sure > 3000) { sure = Date.now(); return toast('Tekan Keluar sekali lagi'); } DO.leave(); },
    leave() {
      if (role === 'host') players.forEach(p => send({ t: 'leave' }, p.conn)); else send({ t: 'leave' });
      const n = net, tr = tries;
      session++; stopTimers(); net = link = null; tries = []; players = []; list = []; quiz = cur = role = null; solo = false;
      setTimeout(() => { if (n) n.end(); tr.forEach(c => c.end()); }, 700);
      go('home');
    },
    copy() { const url = `${location.href.split('#')[0]}#${code}`; navigator.clipboard.writeText(`Ayo adu cerdas! Kode room: ${code}\n${url}`).then(() => toast('Undangan disalin'), () => toast(url)); },
    sound() { if ($('name')) myName = cleanName($('name').value); SOUND.on = !SOUND.on; save('kribo-sound', SOUND.on); render(); }
  };
  SOUND.on = load('kribo-sound') !== false;
  document.addEventListener('click', e => {
    SOUND.open();
    const b = e.target.closest('[data-do]'), o = e.target.closest('[data-k]');
    if (b) DO[b.dataset.do](); else if (o) choose(+o.dataset.k);
  });
  document.addEventListener('input', e => { if (e.target.id === 'code') typed = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); });
  document.addEventListener('change', e => {
    if (role !== 'host' || !['n', 'cat'].includes(e.target.id)) return;
    set[e.target.id] = e.target.id === 'n' ? +e.target.value : e.target.value;
    for (const p of players) send(roomMsg(), p.conn);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'code') return DO.join();
    if (screen !== 'play' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = /^[1-4]$/.test(e.key) ? e.key - 1 : 'abcd'.indexOf(e.key.toLowerCase());
    if (e.key.length === 1 && k >= 0) choose(k);
  });
  render();
}
