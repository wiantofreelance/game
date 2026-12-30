/* Room main bareng: siapa saja yang ada, siapa di regu mana, dan pengiriman pesan. Tidak menyentuh layar.
   Semua pesan pemain lewat pembuat room. Pertandingannya sendiri ada di rules.js. */
const ROOM = (() => {
  'use strict';
  const PREFIX = 'zona-merah-t6w2k9-', MAX = 10, SIDE = 5, clean = s => String(s || '').trim().slice(0, 12), arm = v => RULES.MAIN.includes(v) ? v : 0;
  let token = ''; try { token = sessionStorage.getItem('zona-token') || ''; } catch { /* tidak tersedia */ }
  if (!token) { token = Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join(''); try { sessionStorage.setItem('zona-token', token); } catch { /* tidak tersedia */ } }
  // on: { wait(teks), home(teks), lobby(), start(m), late(slot, p), gone(p), net(m, slot), final(m), hist(m), hello(kirim), toast(teks) }
  const S = { role: null, code: '', me: 0, list: [], mode: 'regu', level: 'sedang', bots: [0, 0, 0], goal: 30, mins: 10, playing: false, on: {}, MAX };
  let players = [], nextId = 1, session = 0, net = null, link = null, tries = [], heard = 0, mine = {};
  const send = (m, c = link) => { if (c && c.open) c.send(m); }, pub = () => players.map(p => ({ id: p.id, name: p.name, team: p.team, main: p.main, on: p.on }));
  const hangUp = () => { session++; if (net) net.end(); tries.forEach(c => c.end()); net = link = null; tries = []; S.playing = false; };
  const others = (m, not) => { for (const p of players) if (p !== not) send(m, p.conn); };
  const roomMsg = () => ({ t: 'room', list: pub(), mode: S.mode, level: S.level, bots: S.bots, goal: S.goal, mins: S.mins }), fresh = () => { S.list = pub(); others(roomMsg()); if (!S.playing) S.on.lobby(); };
  const count = team => players.filter(p => p.team === team).length, small = () => count(1) < count(0) ? 1 : 0;
  // bots: slot yang diisi bot untuk [regu A, regu B, mode bebas], satu bit per slot. Orang menempati slot kosong dulu, lalu menggantikan bot.
  const numBots = l => [0, 1, 2].map(i => { return (Array.isArray(l) ? l[i] | 0 : 0) & ((1 << size(i)) - 1); }), size = i => i < 2 ? SIDE : MAX;
  const lay = (mask, people, n) => { const out = Array.from({ length: n }, (_, j) => mask >> j & 1 ? 'bot' : null); for (const p of people) { let j = out.indexOf(null); if (j < 0) j = out.indexOf('bot'); if (j >= 0) out[j] = p; } return out; };
  const row = i => lay(S.bots[i], i < 2 ? S.list.filter(p => p.team === i) : S.list, size(i)), fill = i => row(i).filter(x => x === 'bot').length;
  function home(text) { hangUp(); S.role = null; players = []; S.on.home(text); }
  const ready = () => RELAY.available() || (home('Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.'), false);

  function open(me) {
    if (!ready()) return; hangUp(); const my = session, alive = () => my === session; let up = false;
    S.role = 'host'; nextId = 1; players = [{ id: nextId++, name: clean(me.name) || 'Pembuat room', main: arm(me.main), team: 0, on: true, slot: null }]; S.me = players[0].id; S.list = pub(); S.code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000); S.on.wait('Membuat room…');
    net = RELAY.host(PREFIX + S.code, {
      accept: alive, onBack() { }, onReady() { if (alive() && !up) { up = true; S.on.lobby(); } },
      onConn(c) {
        const who = () => players.find(p => p.conn === c);
        c.on('data', m => {
          if (!alive() || !m || typeof m !== 'object') return; if (m.t === 'join') return enter(c, m); const p = who(); if (!p) return; p.heard = Date.now();
          if (m.t === 'n') { if (S.playing && p.slot !== null) S.on.net(m, p.slot); }
          else if (m.t === 'pick') { p.main = arm(m.main); if ((m.team === 0 || m.team === 1) && m.team !== p.team && !S.playing) { if (count(m.team) < SIDE) p.team = m.team; } fresh(); }
          else if (m.t === 'hist') { const recs = S.on.hist(m); if (recs.length) others({ t: 'hist', recs }, p); }
          else if (m.t === 'leave') drop(p, true);
        });
        c.on('close', () => { const p = alive() && who(); if (p) drop(p, false); });
      }
    });
    setTimeout(() => { if (alive() && !up) home('Room belum bisa dibuat. Periksa internet, lalu coba lagi.'); }, 20000);
  }
  function enter(c, m) {
    const tok = String(m.token || '').slice(0, 60); let p = tok && players.find(x => x.token === tok);
    if (!p) {
      if (players.length >= MAX) { const away = players.find(x => !x.on); if (away) players = players.filter(x => x !== away); else { send({ t: 'full' }, c); return void setTimeout(() => c.close(), 800); } }
      const base = clean(m.name) || 'Teman'; let name = base; for (let i = 2; players.some(x => x.name.toLowerCase() === name.toLowerCase()); i++) name = `${base.slice(0, 10)} ${i}`;
      p = { id: nextId++, name, token: tok, team: small(), slot: null }; players.push(p);
    }
    const old = p.conn, back = p.slot !== null && S.playing; Object.assign(p, { conn: c, on: true, heard: Date.now(), main: arm(m.main) }); if (old && old !== c) old.close();
    send({ t: 'hi', id: p.id }, c); S.on.hello(x => send(x, c));
    if (S.playing) S.on.late(p, back); fresh(); send(roomMsg(), c); if (!S.playing) send({ t: 'lobby' }, c); S.on.toast(`${p.name} masuk`);
  }
  function drop(p, left) {
    if (!p.on) return; p.on = false; p.conn = null; S.on.toast(`${p.name} ${left ? 'keluar' : 'terputus'}`); if (S.playing) S.on.gone(p);
    if (left || !S.playing) players = players.filter(x => x !== p); fresh();
  }
  function join(code, me, again) {
    if (!ready()) return; hangUp(); mine = me; const my = session, alive = () => my === session; S.role = 'guest'; S.code = code; S.on.wait(again ? 'Terputus, menyambung lagi…' : `Masuk ke room ${code}…`);
    for (let i = 0; i < RELAY.routes; i++) {
      const c = RELAY.guest(PREFIX + code, i, () => { }); tries.push(c);
      c.on('open', () => {
        if (!alive() || link) return c.end(); link = c; heard = Date.now(); tries.forEach(x => { if (x !== c) x.end(); });
        c.on('data', m => { if (alive() && m && typeof m === 'object') { heard = Date.now(); got(m); } }); c.on('close', () => { if (alive()) join(code, mine, true); });
        send({ t: 'join', name: clean(me.name), main: arm(me.main), token });
      });
    }
    setTimeout(() => { if (alive() && !link) home(`Room ${code} tidak ditemukan. Periksa kodenya, dan pastikan pembuat room masih membuka halamannya.`); }, 15000);
  }
  function got(m) {
    if (m.t === 'n') { if (S.playing) S.on.net(m); }
    else if (m.t === 'hi') { S.me = +m.id; S.on.hello(x => send(x)); }
    else if (m.t === 'room') { if (!Array.isArray(m.list)) return; S.list = m.list.slice(0, MAX).map(p => ({ id: +p.id, name: clean(p.name), team: p.team === 1 ? 1 : 0, main: arm(p.main), on: !!p.on })); S.mode = m.mode === 'bebas' ? 'bebas' : 'regu'; S.level = Object.hasOwn(RULES.LEVELS, m.level) ? m.level : 'sedang'; S.bots = numBots(m.bots); if (RULES.KILLS.includes(m.goal)) S.goal = m.goal; if (RULES.MINS.includes(m.mins)) S.mins = m.mins; S.on.room(); }
    else if (m.t === 'lobby') { S.playing = false; S.on.lobby(); }
    else if (m.t === 'start') { S.playing = true; S.on.start(m); }
    else if (m.t === 'final') { S.playing = false; S.on.final(m); }
    else if (m.t === 'hist') S.on.hist(m);
    else if (m.t === 'full') home(`Room itu sudah penuh. Maksimal ${MAX} pemain.`);
    else if (m.t === 'leave') home('Pembuat room keluar, jadi room ditutup.');
  }
  setInterval(() => {
    if (S.role === 'guest' && link) { send({ t: 'ping' }); if (Date.now() - heard > (S.playing ? 15000 : 90000)) join(S.code, mine, true); }
    else if (S.role === 'host') for (const p of players.slice()) { if (!p.conn) continue; send({ t: 'ping' }, p.conn); if (Date.now() - p.heard > (S.playing ? 12000 : 90000)) p.conn.close(); }
  }, 4000);

  Object.defineProperties(S, { players: { get: () => players }, self: { get: () => players[0] } });
  return Object.assign(S, {
    open, join: (code, me) => join(code, me, false), sendUp: m => send(m), all: others, to: (p, m) => send(m, p.conn),
    pick(main, team) { mine.main = main; if (S.role === 'host') { const p = players[0]; p.main = arm(main); if (team !== undefined && team !== p.team && count(team) < SIDE) p.team = team; fresh(); } else send({ t: 'pick', main, team }); },
    rules(o) { Object.assign(S, o); fresh(); }, lay, row,
    fill, flip(i, j) { const x = row(i)[j]; if (x && x !== 'bot') return; S.bots[i] ^= 1 << j; fresh(); }, fillAll(on) { for (const i of S.mode === 'bebas' ? [2] : [0, 1]) S.bots[i] = on ? (1 << size(i)) - 1 : 0; fresh(); },
    ready: () => S.mode === 'bebas' ? S.list.length + fill(2) > 1 : [0, 1].every(t => S.list.some(p => p.team === t) || fill(t) > 0),
    // Pembuat room: slot pertandingan sama persis dengan yang terlihat di lobi
    seats() {
      players = players.filter(p => p.on); S.list = pub(); const seat = Array.from({ length: MAX }, () => ({ off: true })), free = S.mode === 'bebas';
      for (const t of free ? [2] : [0, 1]) row(t).forEach((x, j) => { if (!x) return; const i = (free ? 0 : t * SIDE) + j; if (x === 'bot') { seat[i] = { bot: true }; return; } const p = players.find(q => q.id === x.id); p.slot = i; seat[i] = { name: p.name, bot: false, main: p.main }; });
      S.playing = true; return seat;
    },
    lobbyAll() { S.playing = false; players = players.filter(p => p.on); players.forEach(p => { p.slot = null; }); others({ t: 'lobby' }); fresh(); },
    ended() { S.playing = false; },
    leave() { if (S.role === 'host') others({ t: 'leave' }); else send({ t: 'leave' }); const my = session; S.role = null; S.playing = false; session++; const n = net, t = tries; net = link = null; tries = []; players = []; void my; setTimeout(() => { if (n) n.end(); t.forEach(c => c.end()); }, 400); }
  });
})();
if (typeof module !== 'undefined') module.exports = ROOM;
