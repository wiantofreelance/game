/* Menu, room, dan jalannya kuis. HP pembuat room memilih soal dan menghitung nilai.
   Lama menjawab diukur di HP masing-masing sejak soal tampil, jadi koneksi lambat tidak merugikan. */
{
  const PREFIX = 'adu-cerdas-k8w2ht59-', INTRO = 3400, GRACE = 2500, DRUM = 850, REVEAL = 6000;
  const TALK = ['Wkwkwk', 'Gampang!', 'Hoki doang', 'Curang!', 'Aduh…', 'Cepetan!'];
  const JURUS = { dobel: ['Dobel', 'poin ×2'], buang: ['Buang 2', 'pilihan salah'], lempar: ['Tomat', 'lempar lawan'] };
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
  const pub = () => players.map(p => ({ id: p.id, name: p.name, score: p.score, right: p.right, time: p.time, on: p.on, look: p.look, left: p.left, streak: p.streak, fast: p.fast, hit: p.hit }));
  const full = () => ({ dobel: 1, buang: 1, lempar: 1 });
  const roomMsg = () => ({ t: 'room', list: pub(), n: set.n, cat: set.cat });
  const newPlayer = (name, extra) => ({ id: nextId++, name, look: [0, 1, 2, 3, 4, 5].find(n => !players.some(p => p.look === n)) || 0, score: 0, right: 0, time: 0, streak: 0, fast: 0, hit: 0, left: full(), on: true, used: [], ...extra });

  function openRoom() {
    if (!RELAY.available()) return go('home', 'Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.');
    hangUp();
    const my = session, alive = () => my === session;
    role = 'host'; solo = false; quiz = null; nextId = 1; players = [];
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
          else if (m.t === 'use') use(p, m);
          else if (m.t === 'em') chat(p, m.k);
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
    players.forEach(p => { p.score = p.right = p.time = p.streak = p.fast = p.hit = 0; p.left = full(); const gone = new Set(reset); p.used = p.used.filter(id => !gone.has(id)); });
    quiz = { qs, tag: Date.now(), i: -1, open: false, ans: new Map() };
    all({ t: 'start', tag: quiz.tag, reset, list: pub() });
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
    z.q = q; z.right = o.indexOf(q.a); z.ans = new Map(); z.dob = new Set(); z.wet = new Set(); z.t0 = Date.now(); z.open = true;
    all({ t: 'q', tag: z.tag, i: z.i, n: z.qs.length, id: q.id, c: q.c, l: q.l, q: q.q, o });
    players.forEach(p => p.used.push(q.id));
    later(closeQuestion, INTRO + LIMIT[q.l] + (solo ? 100 : GRACE));
    for (const p of players) if (p.bot) botPlay(p, q, z.i);
  }
  function botPlay(p, q, i) {
    const z = quiz, r = Math.random; let wait = 2500 + r() * LIMIT[q.l] * .55;
    const go = () => {
      if (z.wet.has(p.id) && wait === p.wait) { wait += 2500; return later(go, 2500); } // sibuk mengelap tomat
      const good = r() < p.bot[q.l - 1], wrong = [0, 1, 2, 3].filter(k => k !== z.right);
      answer(p, { i, k: good ? z.right : wrong[Math.floor(r() * 3)], ms: wait });
      if (r() < .25) chat(p, r() < .5 ? 1 : 5);
    };
    p.wait = wait; later(go, INTRO + wait);
    if (p.left.dobel && r() < .15) later(() => use(p, { k: 'dobel', i }), 1500);
    if (p.left.lempar && i > 0 && r() < .3) {
      const foes = players.filter(x => x !== p && x.on), top = KUIS.rank(foes)[0];
      later(() => use(p, { k: 'lempar', i, to: (r() < .6 ? top : foes[Math.floor(r() * foes.length)]).id }), INTRO + 300 + r() * 1500);
    }
  }
  // Jurus: masing-masing sekali per kuis. Pembuat room yang memutuskan sah atau tidak.
  function use(p, m) {
    const z = quiz;
    if (!z || !z.open || m.i !== z.i || !p.left[m.k] || z.ans.has(p.id)) return;
    const early = Date.now() < z.t0 + INTRO;
    if (m.k === 'dobel') { if (Date.now() > z.t0 + INTRO + 1500) return; z.dob.add(p.id); }
    else if (m.k === 'buang') { if (early) return; }
    else if (m.k === 'lempar') {
      const v = players.find(x => x.id === m.to);
      if (!v || v === p || !v.on || z.ans.has(v.id)) return;
      z.wet.add(v.id); v.hit++;
    } else return;
    p.left[m.k] = 0;
    all({ t: 'use', i: z.i, id: p.id, k: m.k, to: m.to, list: pub() });
    if (m.k === 'buang') {
      const wrong = [0, 1, 2, 3].filter(k => k !== z.right); wrong.splice(Math.floor(Math.random() * 3), 1);
      const cut = { t: 'cut', i: z.i, k: wrong };
      if (p.id === me) got(cut); else send(cut, p.conn);
    }
  }
  function chat(p, k) {
    if (!TALK[k] || Date.now() - (p.said || 0) < 700) return;
    p.said = Date.now(); all({ t: 'em', id: p.id, k });
  }
  function answer(p, m) {
    const z = quiz;
    if (!z || !z.open || m.i !== z.i || z.ans.has(p.id) || ![0, 1, 2, 3].includes(m.k)) return;
    z.ans.set(p.id, { id: p.id, k: m.k, ms: KUIS.clampMs(z.q.l, m.ms), x2: z.dob.has(p.id) });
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
    for (const p of players) {
      const r = res.find(x => x.id === p.id);
      if (r && r.ok) { p.score += r.pts; p.right++; p.time += r.ms; p.streak++; if (r.fast) p.fast++; } else p.streak = 0;
      if (p.bot && Math.random() < .4) later(() => chat(p, r && r.ok ? 1 : [2, 3, 4][Math.floor(Math.random() * 3)]), DRUM + 600 + Math.random() * 1500);
    }
    all({ t: 'rev', i: z.i, right: z.right, res, list: pub() });
    later(nextQuestion, REVEAL);
  }

  /* ---------- Pesan, dijalankan di semua layar ---------- */
  function got(m) {
    if (m.t === 'rev' && cur) cur.old = cur.hold = list; // peringkat baru ditahan sampai jawaban dibuka
    if (Array.isArray(m.list)) list = m.list.slice(0, MAX).map(p => ({ id: +p.id, name: cleanName(p.name), score: +p.score || 0, right: +p.right || 0, time: +p.time || 0, on: !!p.on, look: (+p.look || 0) % 6, streak: +p.streak || 0, fast: +p.fast || 0, hit: +p.hit || 0, left: p.left || {} }));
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
      case 'start': CATAT.mulai({ cara: solo ? 'bot' : 'room', peran: solo ? undefined : role === 'host' ? 'pembuat' : 'tamu', pemain: solo ? 1 : list.length }); // urutan pesan bisa terbalik di jalan: soal pertama kadang tiba lebih dulu
        SOUND.open(); BOARD.hide(); forget(cleanIds(m.reset));
        if (!(cur && cur.tag && cur.tag === m.tag)) { cur = null; STAGE.reset(); go('play'); }
        break;
      case 'q': showIntro(m); break;
      case 'done': if (cur && m.i === cur.i && !cur.shown) { answered = new Set(m.ids); answered.forEach(id => STAGE.mood(id, 'yakin')); chips(); if (picking) paintKeys(); } break;
      case 'use': used1(m); break;
      case 'cut': if (cur && m.i === cur.i && $('opts') && Array.isArray(m.k)) { cur.cut = m.k; m.k.forEach(k => { const b = $('opts').children[k]; if (b) { b.disabled = true; b.classList.add('gone'); } }); } break;
      case 'em': if (TALK[m.k] && screen === 'play' || TALK[m.k] && screen === 'result') { STAGE.emote(+m.id, TALK[m.k]); SOUND.play('celetuk'); } break;
      case 'rev': reveal(m); break;
      case 'final': if (m.rec) BOARD.merge([m.rec]); cur = null; finish(); break;
      case 'ping': // ada pesan yang terlewat saat jaringan putus sebentar
        if (role === 'guest' && m.s && screen !== 'wait' && (m.s === 'play') !== (screen === 'play')) send({ t: 'sync' });
    }
  }
  const now = () => cur && cur.hold || list;
  const who = id => (list.find(p => p.id === id) || {}).name || '';
  const sec = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' detik';
  const myself = () => list.find(p => p.id === me) || { left: {} };
  const pickLine = (l, i) => l[i * 7 % l.length];
  let picking = false; // sedang memilih sasaran tomat
  function showIntro(m) {
    cur = { ...m, l: [1, 2, 3].includes(m.l) ? m.l : 1, o: m.o.map(String).slice(0, 4), at: 0, mine: null, wet: 0 };
    answered = new Set(); picking = false; STAGE.fresh(); STAGE.timer(null);
    if (screen !== 'play') go('play'); else { paint(); scrollTo(0, 0); }
    SOUND.play('putar');
    const q = cur;
    STAGE.say(q.i === q.n - 1 ? 'Soal terakhir! Penentuan!' : pickLine([['Yang ini gampang, jangan malu-maluin!', 'Pemanasan dulu, ya!', 'Anak SD juga bisa!'], ['Mulai panas, nih!', 'Pegang meja masing-masing!', 'Jangan asal pencet, ya!'], ['Awas, yang ini susah!', 'Siap-siap garuk kepala!', 'Yang bisa, saya salami!']][q.l - 1], q.i), INTRO);
    // Kategori diacak seperti mesin undian, lalu berhenti di kategori soal ini.
    let n = 0; const spin = setInterval(() => {
      const el = $('spin'); if (cur !== q || !el || ++n > 9) { clearInterval(spin); if (el && cur === q) { el.textContent = q.c; el.parentNode.classList.add('set'); } return; }
      el.textContent = BANK.cats[Math.floor(Math.random() * BANK.cats.length)];
    }, 100);
    setTimeout(() => {
      if (cur !== q || screen !== 'play') return;
      q.at = performance.now(); q.tick = Math.floor(LIMIT[q.l] / 1000);
      paint(); SOUND.play('mulai');
      if (q.wet) splat(q.wet);
      remember(String(q.id));
      requestAnimationFrame(clock);
    }, INTRO);
  }
  function clock() {
    const q = cur, bar = $('bar');
    if (!q || !q.at || q.shown || !bar) return;
    const left = LIMIT[q.l] - (performance.now() - q.at), on = list.filter(p => p.on).length;
    bar.firstElementChild.style.transform = `scaleX(${Math.max(0, left / LIMIT[q.l])})`;
    bar.classList.toggle('late', left < 5000);
    STAGE.timer(Math.max(0, left / 1000), `${answered.size} dari ${on} sudah menjawab`);
    if (left > 0 && left < q.tick * 1000) { q.tick--; SOUND.play(left < 5000 && q.mine === null ? 'detik' : 'detak'); }
    if (left <= 0) { if (q.mine === null) lock('Waktu habis!'); return; }
    requestAnimationFrame(clock);
  }
  function lock(text) {
    picking = false; $('splats').innerHTML = '';
    $('opts').classList.add('locked');
    [...$('opts').children].forEach((b, k) => { b.disabled = true; b.classList.toggle('mine', k === cur.mine); });
    $('note').textContent = text; paintKeys();
  }
  function choose(k) {
    const q = cur;
    if (screen !== 'play' || !q || !q.at || q.shown || q.mine !== null || !q.o[k] || (q.cut || []).includes(k)) return;
    const ms = performance.now() - q.at;
    if (ms > LIMIT[q.l]) return;
    q.mine = k; q.ms = ms; SOUND.play('pilih'); STAGE.mood(me, 'yakin');
    lock('Terkunci dalam ' + sec(ms));
    const m = { t: 'a', i: q.i, k, ms };
    if (role === 'host') answer(players.find(p => p.id === me), m); else send(m);
  }
  function reveal(m) {
    const q = cur;
    if (screen !== 'play') return;
    if (!q || q.i !== m.i || !q.at) { if (q) q.hold = null; return chips(); }
    const before = KUIS.rank(q.old || list)[0];
    q.shown = true; STAGE.timer(null); STAGE.say('Dan jawabannya adalah…', DRUM); lock('');
    SOUND.play('genderang');
    setTimeout(() => { if (cur === q && screen === 'play') unveil(q, m, before); }, DRUM);
  }
  function unveil(q, m, before) {
    q.hold = null;
    const mine = m.res.find(r => r.id === me), fast = m.res.find(r => r.fast), ok = mine && mine.ok;
    $('opts').classList.add('shown');
    [...$('opts').children].forEach((b, k) => {
      b.classList.toggle('right', k === m.right); b.classList.toggle('wrong', !!mine && k === mine.k && k !== m.right);
      if (k === m.right || mine && k === mine.k) b.firstElementChild.textContent = k === m.right ? '✓' : '✗';
      b.lastElementChild.innerHTML = m.res.filter(r => r.k === k).map(r => `<em style="background:${STAGE.LOOK[(list.find(p => p.id === r.id) || { look: 0 }).look].desk}" data-a="${esc(who(r.id).slice(0, 1).toUpperCase())}"><span>${esc(who(r.id))}</span></em>`).join('');
    });
    for (const p of list) {
      const r = m.res.find(x => x.id === p.id);
      STAGE.mood(p.id, r ? r.ok ? 'senang' : 'sedih' : 'tidur');
      if (r && r.ok) STAGE.points(p.id, '+' + num(r.pts));
    }
    $('note').innerHTML = `<span class="num ${ok ? 'good' : 'bad'}">${ok ? '+' + num(mine.pts) : mine ? 'Salah' : 'Tidak menjawab'}</span>${
      fast ? (fast.id === me ? 'Anda yang tercepat!' : `Tercepat: ${esc(who(fast.id))}, ${sec(fast.ms)}`) : 'Tidak ada yang benar'}`;
    const top = KUIS.rank(list)[0], hot = list.slice().sort((a, b) => b.streak - a.streak)[0], good = m.res.filter(r => r.ok).length;
    STAGE.say(!good ? pickLine(['Kosong semua! Saya ikut malu.', 'Tidak ada yang benar? Pulang, pulang!', 'Aduh, belajar lagi, ya!'], q.i)
      : q.i && top && before && top.id !== before.id && top.score ? `${top.name} menyalip ke posisi pertama!`
      : hot && hot.streak > 2 ? `${hot.name} benar ${hot.streak} kali berturut-turut!`
      : good === list.length ? 'Benar semua! Kompak sekali!'
      : fast ? pickLine([`${who(fast.id)} kilat! Cuma ${sec(fast.ms)}!`, `Tepuk tangan untuk ${who(fast.id)}!`, `${who(fast.id)} paling cepat!`], q.i) : '', REVEAL);
    if (ok) STAGE.paper();
    SOUND.play(ok ? 'benar' : 'salah'); chips();
  }
  function used1(m) {
    const q = cur; if (!q || m.i !== q.i || screen !== 'play') return;
    if (m.k === 'lempar') { STAGE.toss(+m.id, +m.to); SOUND.play('lempar'); } else { STAGE.emote(+m.id, m.k === 'dobel' ? 'Dobel!' : 'Buang 2!'); SOUND.play('jurus'); }
    if (m.k === 'lempar' && +m.to === me) { q.wet++; if (q.at) setTimeout(() => { if (cur === q && !q.shown && q.mine === null) splat(1); }, 600); toast(`Kena tomat dari ${who(+m.id)}! Usap layarnya`); }
    if (m.id === me) { if (m.k === 'dobel') q.x2 = true; picking = false; }
    paintKeys(); if (m.id === me && m.k === 'dobel') $('note').textContent = 'Dobel terpasang. Kalau benar, poinnya dua kali lipat.';
  }
  // Noda tomat menutupi soal dan pilihan. Ketuk untuk membersihkan, atau tunggu sampai hilang.
  function splat(times) {
    const el = $('splats'); if (!el) return;
    const spots = [[22, 17], [52, 12], [80, 20], [38, 32], [27, 62], [74, 60], [28, 88], [75, 87]];
    for (let n = 0; n < Math.min(2, times); n++) spots.forEach(([x, y], i) => {
      const b = document.createElement('button'); b.className = 'splat'; b.dataset.wipe = 1; b.setAttribute('aria-label', 'Usap tomat');
      b.style.left = x + n * 5 + '%'; b.style.top = y + n * 4 + '%'; b.style.rotate = i * 47 + 'deg';
      b.innerHTML = '<svg viewBox="-50 -50 100 100"><path fill="#d9301c" d="M-8-44C6-50 8-30 22-32 40-38 46-22 34-12 28-4 48 0 44 14 38 28 24 14 18 24 16 40 6 50-4 42-12 34-8 24-20 26-36 34-46 18-36 8-30 0-48-4-44-18-36-32-26-16-18-24-12-30-18-40-8-44Z"/><circle cx="-12" cy="-10" r="7" fill="#ff8a6a"/><circle cx="12" cy="6" r="4" fill="#ffd9a0"/><circle cx="-6" cy="14" r="3" fill="#ffd9a0"/></svg>';
      el.append(b); setTimeout(() => b.remove(), 6000);
    });
  }
  const wipe = b => { if (b) { b.remove(); SOUND.play('lap'); } };
  function jurus(k) {
    const q = cur; if (!q || q.shown || q.mine !== null || !myself().left[k]) return;
    if (k === 'dobel' && q.at) return toast('Dobel dipasang sebelum soal muncul');
    if (k === 'buang' && !q.at) return toast('Tunggu soalnya muncul dulu');
    if (k === 'lempar') { const f = foes(); if (!f.length) return toast('Semua lawan sudah menjawab'); if (f.length > 1) { picking = true; return paintKeys(); } return cast('lempar', f[0].id); }
    cast(k);
  }
  const foes = () => list.filter(p => p.id !== me && p.on && !answered.has(p.id));
  function cast(k, to) {
    const m = { t: 'use', k, i: cur.i, to }; picking = false; paintKeys();
    if (role === 'host') use(players.find(p => p.id === me), m); else send(m);
  }
  function talk(k) { if (role === 'host') chat(players.find(p => p.id === me), k); else send({ t: 'em', k }); }
  function finish() {
    const r = KUIS.rank(list), top = r[0];
    CATAT.selesai({ hasil: top && top.id === me && top.score ? 'menang' : 'kalah' }); STAGE.reset(); go('result');
    r.forEach((p, i) => STAGE.mood(p.id, i ? i === r.length - 1 ? 'sedih' : 'yakin' : 'senang'));
    STAGE.say(top && top.score ? `Selamat, ${top.name}! Juara Adu Cerdas!` : 'Seri, nol semua! Belajar dulu, ya.', 6000);
    if (top && top.score) STAGE.paper();
    SOUND.play('menang');
  }

  /* ---------- Layar ---------- */
  function go(s, msg = '') { screen = s; status = msg; if (s === 'home' || s === 'lobby') CATAT.batal(); render(); }
  function render() {
    $('app').className = screen;
    $('app').innerHTML = { home, wait, lobby, play, result }[screen]();
    if (screen === 'play') paint();
    if ($('stage')) STAGE.show($('stage'), () => {
      if (screen === 'home') return { list: CAST };
      if (screen !== 'result') { const l = now(), r = KUIS.rank(l); return { list: l.map(p => ({ ...p, place: r.indexOf(p), me: p.id === me })) }; }
      const r = KUIS.rank(list).map((p, place) => ({ ...p, place, me: p.id === me })), row = []; // juara di tengah
      r.forEach((p, i) => i % 2 ? row.unshift(p) : row.push(p)); return { list: row, final: true };
    });
    tease(); scrollTo(0, 0);
  }
  const soundBtn = () => `<button class="btn line" data-do="sound">Suara: ${SOUND.on ? 'nyala' : 'mati'}</button>`;
  const boardBtn = '<button class="btn line" data-do="board">Leaderboard</button>';
  // Halaman depan: panggung contoh dengan enam peserta, dan pembawa acara yang melempar soal dari bank.
  const CAST = ['Kribo', 'Jambul', 'Hijab', 'Botak', 'Kuncir', 'Mangkok'].map((name, i) => ({ id: 901 + i, name, look: i, on: true, score: [840, 1320, 965, 410, 1105, 230][i], streak: i === 1 ? 3 : 0, place: [3, 0, 2, 4, 1, 5][i] }));
  let teaser = 0;
  function tease() {
    clearInterval(teaser);
    if (screen !== 'home') return;
    const short = BANK.all.filter(q => q.q.length < 48 && q.q.endsWith('?') && q.c !== 'Matematika'), any = l => l[Math.floor(Math.random() * l.length)];
    let n = 0;
    const next = () => {
      STAGE.say(n % 3 ? any(short).q : n ? any(['Berani adu cerdas?', 'Siapa paling pintar di geng ini?', 'Yang kalah traktir kopi!']) : 'Selamat datang di Adu Cerdas!', 1e9);
      CAST.forEach(p => STAGE.mood(p.id, any(['pikir', 'pikir', 'yakin', 'senang', 'sedih', 'tidur'])));
      if (n++ % 2) STAGE.emote(any(CAST).id, any(TALK));
    };
    next(); teaser = setInterval(() => { if (!document.hidden) next(); }, 4200);
  }
  const home = () => `<div class="deco" aria-hidden="true"><i>?</i><i>A</i><i>×2</i><i>!</i><i>B</i><i>?</i></div>
    <div class="hero"><h1><span>Adu</span> <span>Cerdas</span></h1><p><b>${num(BANK.all.length)} soal</b>, 1 sampai ${MAX} pemain, siapa paling cepat dan tepat?</p>${canvas}</div>
    <div class="card">
    <label>Nama Anda<input id="name" maxlength="14" autocomplete="nickname" value="${esc(myName)}"></label>
    <div class="row"><label>Kode room<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 digit" value="${esc(typed)}"></label><button class="btn main" data-do="join">Masuk room</button></div>
    <div class="row"><button class="btn" data-do="create">Buat room</button><button class="btn" data-do="solo">Lawan bot</button></div>
    <div class="row"><a class="btn line" href="../">Game lain</a>${boardBtn}${soundBtn()}</div><p role="status">${esc(status)}</p></div>
    <ul class="cats">${BANK.cats.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`;
  const wait = () => `<div class="card"><h2>${esc(status)}</h2><button class="btn line" data-do="leave">Batal</button></div>`;
  const setup = () => `<div class="row"><label>Jumlah soal<select id="n">${[10, 15, 20].map(n => `<option ${n === set.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Kategori<select id="cat"><option value="">Campur semua</option>${BANK.cats.map(c => `<option ${c === set.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>`;
  const how = () => `<p class="soft">Jawaban benar dapat ${BASE.slice(1).map((b, i) => `${b} (${LEVEL[i + 1].toLowerCase()})`).join(', ')} poin kalau sangat cepat, dan turun sampai setengahnya. Yang benar paling cepat dapat bonus 20%. Salah tidak dapat poin.</p>
    <ul class="kit"><li><b>Dobel</b> Pasang sebelum soal muncul. Kalau benar, poinnya dua kali lipat.</li><li><b>Buang 2</b> Dua pilihan salah dihapus.</li><li><b>Tomat</b> Kotori layar lawan supaya susah membaca.</li></ul><p class="soft">Tiap jurus hanya bisa dipakai sekali per kuis.</p>`;
  const lobby = () => `<div class="card">${solo ? '<h2>Lawan bot</h2>' : `<div><p>Kode room</p><div class="code num">${esc(code)}</div></div>`}
    <ul class="seats">${list.map(p => `<li>${esc(p.name)}${p.id === me ? ' (Anda)' : ''}</li>`).join('')}${solo ? '' : '<li class="empty">Kosong</li>'.repeat(Math.max(0, MAX - list.length))}</ul>
    ${role === 'host' ? setup() : `<p><b>${set.n} soal, ${esc(set.cat || 'campur semua')}.</b> Tunggu pembuat room memulai.</p>`}${how()}
    <div class="row">${role === 'host' ? `<button class="btn main" data-do="start">Mulai kuis</button>${solo ? '' : '<button class="btn" data-do="copy">Salin undangan</button>'}` : ''}<button class="btn line" data-do="leave">Keluar</button>${soundBtn()}</div></div>`;
  const canvas = '<canvas id="stage" aria-hidden="true"></canvas>';
  const play = () => `<div class="top" id="head"></div>${canvas}<ol class="top3" id="chips" aria-label="Peringkat sementara"></ol><div class="qa"><div id="ask"></div><div id="splats"></div></div><p id="note" aria-live="polite"></p><div class="keys" id="keys"></div>`;
  function paint() {
    const q = cur;
    $('head').innerHTML = `<div>${q ? `<b>Soal ${q.i + 1} dari ${q.n}</b><span>${esc(q.at ? q.c + ', ' : '')}${LEVEL[q.l].toLowerCase()} ${BASE[q.l]} poin</span>` : '<b>Adu Cerdas</b>'}</div><button class="btn line" data-do="quit">Keluar</button>`;
    $('splats').innerHTML = ''; $('note').textContent = '';
    if (!q) $('ask').innerHTML = '<div class="card intro"><h2>Tunggu soal berikutnya…</h2></div>';
    else if (!q.at) { $('ask').innerHTML = `<div class="card intro l${q.l}"><h2 id="spin">…</h2><div class="num">${BASE[q.l]}</div><p>Soal ${LEVEL[q.l].toLowerCase()}</p></div>`; if (myself().left.dobel) $('note').textContent = 'Yakin bisa? Pasang Dobel sekarang.'; }
    else $('ask').innerHTML = `<div class="bar" id="bar"><i></i></div><div class="card ask"><h2>${esc(q.q)}</h2>${q.x2 ? '<b class="x2">×2</b>' : ''}</div>
      <div class="opts" id="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}"><i>${ABC[k]}</i><span>${esc(o)}</span><small></small></button>`).join('')}</div>`;
    paintKeys(); chips();
  }
  // Baris bawah: jurus sebelum menjawab, celetukan sesudahnya.
  function paintKeys() {
    const el = $('keys'), q = cur, left = myself().left; if (!el) return;
    const mode = q && picking ? 'pick' : q && !q.shown && q.mine === null && !(q.at && performance.now() - q.at >= LIMIT[q.l]) ? 'kit' : 'talk';
    el.className = 'keys ' + mode;
    el.innerHTML = mode === 'pick' ? foes().map(p => `<button data-to="${p.id}" style="background:${STAGE.LOOK[p.look].desk}">${esc(p.name)}</button>`).join('') + '<button data-to="0" class="no">Batal</button>'
      : mode === 'kit' ? Object.keys(JURUS).map(k => `<button data-jurus="${k}" class="${k === 'dobel' && q.x2 ? 'on' : ''}" ${!left[k] || (k === 'dobel' && q.at) || (k === 'buang' && !q.at) ? 'disabled' : ''}><b>${JURUS[k][0]}</b><span>${k === 'dobel' && q.x2 ? 'terpasang' : left[k] ? JURUS[k][1] : 'sudah dipakai'}</span></button>`).join('')
      : TALK.map((s, k) => `<button data-talk="${k}">${s}</button>`).join('');
  }
  function chips() {
    const el = $('chips'); if (!el) return;
    // Tiga teratas dan diri sendiri terlihat, sisanya hanya untuk pembaca layar.
    el.innerHTML = KUIS.rank(now()).map((p, i) => `<li class="${p.score && i < 3 ? 'm' + (i + 1) : ''} ${p.id === me ? 'me' : ''} ${p.on ? '' : 'off'} ${i < 3 || p.id === me ? '' : 'sr'}"><b class="num">${p.score ? i + 1 : '–'}</b><span>${esc(p.name)}<small>${num(p.score)}${answered.has(p.id) && !(cur && cur.shown) ? ' ✓' : ''}</small></span></li>`).join('');
  }
  // Gelar lucu di hasil akhir, hanya kalau pemegangnya satu orang.
  const title = p => [['fast', 'Si Kilat'], ['hit', 'Korban Tomat']].filter(([k]) => p[k] > 0 && list.every(x => x === p || x[k] < p[k])).map(x => x[1]).join(' dan ');
  const result = () => {
    const r = KUIS.rank(list), top = r[0];
    return `${canvas}<div class="keys talk">${TALK.map((s, k) => `<button data-talk="${k}">${s}</button>`).join('')}</div><div class="card"><h2>${top && top.score ? (top.id === me ? 'Anda juaranya!' : `${esc(top.name)} juara!`) : 'Belum ada yang dapat poin'}</h2>
      <ol class="board">${r.map((p, i) => `<li class="${p.score && i < 3 ? 'm' + (i + 1) : ''} ${p.id === me ? 'me' : ''}"><b class="num">${i + 1}</b><span>${esc(p.name)}${title(p) ? ` <mark>${title(p)}</mark>` : ''}<small>${p.right} benar${p.right ? `, rata-rata ${(p.time / p.right / 1000).toFixed(1).replace('.', ',')} detik` : ''}</small></span><b class="num">${num(p.score)}</b></li>`).join('')}</ol>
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
      hangUp(); role = 'host'; solo = true; quiz = null; nextId = 1; players = [];
      // Peluang bot benar untuk soal mudah, sedang, dan sulit.
      for (const [name, extra] of [[myName], ['Bot Rajin', { bot: [.9, .65, .4] }], ['Bot Ngantuk', { bot: [.65, .4, .25], look: 3 }]]) players.push(newPlayer(name, extra));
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
    const w = e.target.closest('[data-wipe],[data-jurus],[data-to],[data-talk]'), d = w && w.dataset;
    if (b) DO[b.dataset.do](); else if (o) choose(+o.dataset.k);
    else if (d && d.wipe) wipe(w);
    else if (d && d.jurus) jurus(d.jurus);
    else if (d && d.to) { if (+d.to && cur) cast('lempar', +d.to); else { picking = false; paintKeys(); } }
    else if (d && d.talk) talk(+d.talk);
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
    if (e.key === ' ' && document.querySelector('.splat')) { e.preventDefault(); return wipe(document.querySelector('.splat')); }
    const k = /^[1-4]$/.test(e.key) ? e.key - 1 : 'abcd'.indexOf(e.key.toLowerCase());
    if (e.key.length === 1 && k >= 0) choose(k);
  });
  render();
}
