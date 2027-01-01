/* Layar Liga Kampung tahap uji: komputer membuat room, HP memasukkan kode lalu menjadi stik. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), app = $('app'), get = (k, d) => { try { return localStorage.getItem('bola-' + k) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem('bola-' + k, v); } catch { /* penyimpanan diblokir */ } }, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), phone = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('hp');
  let room = null, link = null;

  function menu(err = '') {
    app.innerHTML = `<div class="card"><h1>Liga Kampung</h1><p>${phone ? 'Masukkan kode yang tampil di layar komputer.' : 'Komputer menampilkan lapangan. HP menjadi stiknya.'}</p>${phone ? '' : '<button class="main" id="mk">Buat room</button><p>Untuk HP, buka alamat ini lalu masukkan kodenya.</p>'}<form class="card" id="f"><label>Nama<input id="nama" maxlength="12" autocomplete="off" value="${esc(get('nama', ''))}"></label><label>Kode room<input id="kode" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" placeholder="00000"></label><button class="${phone ? 'main' : ''}">${phone ? 'Sambungkan stik' : 'Jadikan perangkat ini stik'}</button></form><p class="err" role="alert">${esc(err)}</p></div>`;
    if ($('mk')) $('mk').onclick = host; $('kode').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); };
    $('f').onsubmit = e => { e.preventDefault(); const k = $('kode').value; if (!/^\d{5}$/.test(k)) { app.querySelector('.err').textContent = 'Kode room terdiri dari 5 angka.'; $('kode').focus(); return; } put('nama', $('nama').value); stik(k, $('nama').value); };
  }

  // ---------- Komputer ----------
  const load = (src, sri) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; if (sri) { s.integrity = sri; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = no; document.head.append(s); });
  let au = null; function thud(f, v, d) { if (!au) return; const t = au.currentTime, o = au.createOscillator(), g = au.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .35, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(au.destination); o.start(t); o.stop(t + d); }
  async function host() {
    const b = $('mk'); b.disabled = true; b.textContent = 'Menyiapkan lapangan…'; try { au = new AudioContext(); } catch { /* tanpa suara */ }
    try { if (!window.THREE) await load('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', 'sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O'); if (typeof SCENE === 'undefined') await load('scene.js?v=1'); $('stage').hidden = false; if (!host.done) SCENE.start($('stage')); host.done = true; } catch (e) { console.error(e); $('stage').hidden = true; return menu('Lapangan gagal dimuat. Periksa internet, lalu muat ulang.'); }
    const g = BOLA.create(), local = new Map(); app.innerHTML = ''; $('host').hidden = false; $('code').textContent = 'Membuat kode room…'; let was = ''; try { was = sessionStorage.getItem('bola-room') || ''; } catch { /* penyimpanan diblokir */ } window.LIGA = { g, get room() { return room; }, local };
    room = LINK.host({ ready(k) { try { sessionStorage.setItem('bola-room', k); } catch { /* penyimpanan diblokir */ } $('show').dataset.k = 'Kode ' + k; $('code').innerHTML = `Kode room<b>${k}</b>`; list(); }, fail(t) { $('code').textContent = t; }, change: list, drop(p) { g.remove(p.id); } }, was);
    let many = 0; function list() {
      const all = room ? room.pads.filter(p => p.on) : []; for (const p of all) { const m = g.men.find(x => x.id === p.id); if (!m) g.add(p.id, p.team); else m.team = p.team; }
      const rows = [...all.map(p => ({ p, name: p.name, team: p.team, id: p.id })), ...[...local.values()]]; $('pads').innerHTML = rows.map(r => `<li data-id="${r.id}"><i style="background:${SCENE.KIT[r.team][0]}"></i><b>${esc(r.name)}</b><button>Pindah tim</button><small></small></li>`).join('') || '<li><small>Belum ada stik. Buka alamat ini di HP, lalu masukkan kodenya.</small></li>';
      if (rows.length > many) { clearTimeout(list.t); list.t = setTimeout(() => fold(true), 7000); } else if (!rows.length) { clearTimeout(list.t); fold(false); } many = rows.length; $('tips').innerHTML = 'Paling cepat: HP satu WiFi dengan komputer, atau ikut hotspot komputer. Stik PS/Xbox juga bisa dicolok. Keyboard: WASD, J oper, L lambung, K tembak, I terobosan, Shift sprint.'; lag();
    }
    const fold = v => { $('room').hidden = v; $('show').hidden = !v; };
    function lag() { if (!room) return; $('show').textContent = [$('show').dataset.k || 'Kode room', ...room.pads.filter(p => p.on && p.in.rtt).map(p => `${p.name} ${Math.round(p.in.rtt / 2) || '<1'} ms`)].join('  ·  '); for (const li of $('pads').querySelectorAll('[data-id]')) { const p = room.pads.find(x => x.id === +li.dataset.id), s = li.querySelector('small'); if (!p) { s.textContent = 'Langsung di komputer'; continue; } const n = p.in.rtt / 2, r = p.via === 'relay'; s.innerHTML = n ? `<b class="${n < 20 ? 'ok' : n < 45 ? 'so' : 'no'}">${n < 10 ? n.toFixed(1).replace('.', ',') : Math.round(n)} ms</b> ${r ? 'lewat perantara, masih mencari jalur langsung' : p.path === 'internet' ? 'langsung lewat internet' : 'langsung, satu jaringan'}` : 'Mengukur delay…'; } }
    setInterval(lag, 500); $('pads').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = +b.closest('li').dataset.id, p = room.pads.find(x => x.id === id) || local.get(id); if (!p) return; p.team = 1 - p.team; const m = g.men.find(x => x.id === id); if (m) m.team = p.team; if (p.conn) room.tell(p); b.blur(); list(); };
    $('hide').onclick = e => { clearTimeout(list.t); fold(true); e.target.blur(); }; $('show').onclick = e => { fold(false); e.target.blur(); };

    // Keyboard dan stik USB/Bluetooth sebagai cadangan
    const KEYS = { KeyJ: 'X', KeyL: 'O', KeyK: 'K', KeyI: 'S', ShiftLeft: 'R1', ShiftRight: 'R1', KeyQ: 'L1', KeyP: 'P' }, MOVE = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }, held = new Set(), kb = { id: 101, name: 'Keyboard' }, join = (o) => { if (!local.has(o.id)) { const n = t => g.men.filter(m => m.team === t).length; o.team = n(1) < n(0) ? 1 : 0; o.at = {}; o.h = {}; local.set(o.id, o); g.add(o.id, o.team); list(); } return o; };
    const press = (o, b, on) => { const t = performance.now(); if (!!o.h[b] === on) return; o.h[b] = on; if (on) { o.at[b] = t; if (b === 'P') g.reset(); else g.down(o.id, b); } else g.up(o.id, b, (t - o.at[b]) / 1000); };
    addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || !(KEYS[e.code] || MOVE[e.code])) return; join(kb); if (MOVE[e.code]) held.add(e.code); else press(kb, KEYS[e.code], true); }); addEventListener('keyup', e => { held.delete(e.code); if (KEYS[e.code] && local.has(101)) press(kb, KEYS[e.code], false); }); addEventListener('blur', () => { held.clear(); for (const o of local.values()) for (const b in o.h) press(o, b, false); });
    const GP = { 0: 'X', 1: 'O', 2: 'K', 3: 'S', 4: 'L1', 5: 'R1', 9: 'P' }, pads = new Map();
    function read() {
      for (const p of room ? room.pads : []) { for (const e of p.in.ev.splice(0)) { if (e.b === 'P') { if (e.on) g.reset(); } else if (e.on) g.down(p.id, e.b); else g.up(p.id, e.b, e.hold); } g.stick(p.id, p.in.x, p.in.y, p.in.down('R1'), p.in.down('L1')); }
      for (const q of navigator.getGamepads ? navigator.getGamepads() : []) { const id = q && 110 + q.index; if (!q) continue; let o = pads.get(id); if (!o) { if (!q.buttons.some(b => b.pressed)) continue; pads.set(id, o = join({ id, name: 'Stik ' + (q.index + 1) })); } for (const i in GP) if (q.buttons[i]) press(o, GP[i], q.buttons[i].pressed); g.stick(id, q.axes[0] || 0, q.axes[1] || 0, !!o.h.R1, !!o.h.L1); }
      if (local.has(101)) { let x = 0, z = 0; for (const k of held) { x += MOVE[k][0]; z += MOVE[k][1]; } const l = Math.hypot(x, z) || 1; g.stick(101, x / l, z / l, !!kb.h.R1, !!kb.h.L1); }
    }
    const tags = new Map(); function label() {
      for (const m of g.men) { let t = tags.get(m.id); if (!t) { const e = document.createElement('div'); e.className = 'tag'; e.innerHTML = '<s><i></i></s><span></span><u></u>'; $('tags').append(e); tags.set(m.id, t = { e, s: e.firstChild, i: e.querySelector('i'), n: e.querySelector('span') }); } const [x, y] = SCENE.spot(m.px, 2.15, m.pz), p = room && room.pads.find(q => q.id === m.id) || local.get(m.id); t.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateY(-100%)`; if (p && t.n.textContent !== p.name) t.n.textContent = p.name; t.e.style.setProperty('--c', SCENE.KIT[m.team][0]); const a = m.act; t.s.classList.toggle('on', !!a); if (a) t.i.style.width = (a.pow ?? Math.min(1, a.age / BOLA.FULL)) * 100 + '%'; }
      for (const [id, t] of tags) if (!g.men.some(m => m.id === id)) { t.e.remove(); tags.delete(id); }
    }
    const shout = (t, ms) => { $('shout').textContent = t; $('shout').classList.add('on'); clearTimeout(shout.t); shout.t = setTimeout(() => $('shout').classList.remove('on'), ms); };
    let prev = performance.now(), acc = 0; const keep = () => { for (const o of [g.ball, ...g.men]) { o.ox = o.x; o.oz = o.z; if (o === g.ball) o.oy = o.y; } }; keep();
    function frame(now) {
      requestAnimationFrame(frame); const ms = now - prev; prev = now; acc += Math.min(.1, ms / 1000); read(); for (const m of g.men) if (m.ox === undefined) { m.ox = m.x; m.oz = m.z; } while (acc >= BOLA.STEP) { keep(); g.step(); acc -= BOLA.STEP; if (g.ev.some(e => e.k === 'back')) keep(); hear(); } SCENE.draw(g, acc / BOLA.STEP, now); label(); if (ms < 120) SCENE.pace(ms);
    }
    function hear() { for (const e of g.ev.splice(0)) { if (e.k === 'kick') { thud(170, Math.min(.5, .12 + e.v / 70), .09); const p = room && room.pads.find(x => x.id === e.id); if (p) room.buzz(p, 24); } else if (e.k === 'bounce') thud(120, Math.min(.2, e.v / 60), .07); else if (e.k === 'touch') thud(150, .07, .05); else if (e.k === 'post') thud(900, .25, .3); else if (e.k === 'goal') { const s = $('score').querySelectorAll('b'); s[0].textContent = g.score[0]; s[1].textContent = g.score[1]; shout('GOL!', 1900); } else if (e.k === 'out') shout('Keluar', 700); } }
    list(); requestAnimationFrame(frame);
  }

  // ---------- HP ----------
  function stik(code, name) {
    const pad = new STIK.Pad(); let token = ''; try { token = sessionStorage.getItem('bola-tanda') || ''; if (!token) sessionStorage.setItem('bola-tanda', token = crypto.randomUUID()); } catch { token = String(Math.random()); }
    const root = document.documentElement; if (phone) { const f = root.requestFullscreen && root.requestFullscreen(); if (f) f.then(() => screen.orientation.lock('landscape')).catch(() => { }); } let wake = null; const awake = () => { if (navigator.wakeLock && link && !document.hidden) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => { }); };
    app.innerHTML = '<div class="card"><h1>Menyambung…</h1><p>Mencari room ' + code + '.</p><button id="no">Batal</button></div>'; $('no').onclick = () => home('');
    const ctl = new AbortController(), o = { signal: ctl.signal }, now = () => performance.now(), ring = $('ring'), nub = ring.firstElementChild, bzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* tidak didukung */ } };
    function home(t) { ctl.abort(); clearInterval(tick); if (link) link.end(); link = null; if (wake) wake.release().catch(() => { }); $('pad').hidden = true; menu(t); }
    const path = () => { const w = $('warn'); w.hidden = !(link && link.via === 'relay'); w.textContent = 'Belum langsung. Pakai WiFi yang sama dengan komputer supaya cepat.'; };
    link = LINK.guest(code, name, token, pad, { open(m) { app.innerHTML = ''; $('pad').hidden = false; $('who').textContent = m.name; $('who').style.color = ['#ff8c80', '#8db8ff'][m.team]; path(); awake(); }, lost() { $('warn').hidden = false; $('warn').textContent = 'Terputus. Menyambung lagi…'; }, home, path, buzz: bzz });
    const tick = setInterval(() => { if (!link) return; const d = link.rtt / 2; $('lag').textContent = d ? `${d < 10 ? d.toFixed(1).replace('.', ',') : Math.round(d)} ms` : 'mengukur…'; $('lag').className = d < 20 ? 'ok' : d < 45 ? 'so' : 'no'; }, 500); if (!link) return;
    // Analog: titik tengahnya mengikuti tempat ibu jari mendarat. Tombol: satu jari bisa bergeser dari satu tombol ke tombol lain.
    const R = 56, hold = new Map(), btns = [...document.querySelectorAll('#pad [data-b]')]; let an = null;
    const sync = () => { const t = now(), want = new Set(hold.values()); let ch = false; btns.forEach(b => { const i = STIK.BTN.indexOf(b.dataset.b), on = want.has(b); if (on ? pad.press(i, t) : pad.lift(i, t)) { ch = true; b.classList.toggle('on', on); if (on) bzz(8); } }); if (ch && link) link.push(true); };
    const find = e => { const q = document.elementFromPoint(e.clientX, e.clientY); return q && q.closest('#pad [data-b]'); }, face = b => b && b.parentElement.id === 'face';
    const aim = e => { let x = e.clientX - an.x, y = e.clientY - an.y; const l = Math.hypot(x, y); if (l > R) { an.x += x * (1 - R / l); an.y += y * (1 - R / l); x *= R / l; y *= R / l; ring.style.cssText = `left:${an.x - 74}px;top:${an.y - 74}px;bottom:auto`; } pad.x = x / R; pad.y = y / R; nub.style.transform = `translate(${x}px,${y}px)`; if (link) link.push(true); };
    const rest = () => { an = null; pad.x = pad.y = 0; nub.style.transform = ring.style.cssText = ''; if (link) link.push(true); };
    $('pad').addEventListener('pointerdown', e => { if (e.target.closest('#out')) return; e.preventDefault(); const b = e.target.closest('[data-b]'); if (e.target.hasPointerCapture && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId); if (b) { hold.set(e.pointerId, b); sync(); } else if (e.target.id === 'zone' && !an) { an = { id: e.pointerId, x: e.clientX, y: e.clientY }; ring.style.cssText = `left:${an.x - 74}px;top:${an.y - 74}px;bottom:auto`; } }, o);
    addEventListener('onpointerrawupdate' in window ? 'pointerrawupdate' : 'pointermove', e => { if (an && e.pointerId === an.id) return aim(e); const b = hold.get(e.pointerId); if (!face(b)) return; const q = find(e); if (face(q) && q !== b) { hold.set(e.pointerId, q); sync(); } }, o);
    const up = e => { if (an && e.pointerId === an.id) rest(); if (hold.delete(e.pointerId)) sync(); }; addEventListener('pointerup', up, o); addEventListener('pointercancel', up, o); const free = () => { hold.clear(); sync(); if (an) rest(); }; addEventListener('blur', free, o); document.addEventListener('visibilitychange', () => { if (document.hidden) free(); else awake(); }, o);
    for (const t of ['touchstart', 'touchmove', 'contextmenu', 'gesturestart', 'dblclick']) $('pad').addEventListener(t, e => { if (!e.target.closest('#out')) e.preventDefault(); }, { ...o, passive: false }); $('out').addEventListener('click', () => home(''), o);
    window.STIKHP = { pad, get link() { return link; } };
  }
  menu();
})();
