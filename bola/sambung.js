/* Sambungan stik. HP dan komputer saling menemukan lewat kode room di server perantara (relay.js), lalu membuat
   jalur langsung (WebRTC). Selama jalur langsung belum ada, tombol tetap dikirim lewat perantara walaupun lebih lambat. */
const LINK = (() => {
  'use strict';
  const PREFIX = 'liga-kampung-q8v3m5-', ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, MAX = 4, clean = s => String(s || '').trim().slice(0, 12);
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), raw = s => { try { return Uint8Array.from(atob(String(s).slice(0, 80)), c => c.charCodeAt(0)).buffer; } catch { return null; } };
  const near = a => !a || /\.local$|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^169\.254\.|^127\.|^f[cde]|^::1$/i.test(a);
  // 'langsung' = satu jaringan, 'internet' = langsung tetapi lewat internet
  async function route(pc) { const st = await pc.getStats(), all = new Map(); st.forEach(s => all.set(s.id, s)); let pair = null; for (const s of all.values()) if (s.type === 'transport' && s.selectedCandidatePairId) pair = all.get(s.selectedCandidatePairId); if (!pair) for (const s of all.values()) if (s.type === 'candidate-pair' && s.state === 'succeeded' && (s.nominated || s.selected)) pair = s; if (!pair) return ''; const r = all.get(pair.remoteCandidateId) || {}, l = all.get(pair.localCandidateId) || {}; return r.candidateType === 'srflx' || l.candidateType === 'srflx' || !near(r.address || r.ip) ? 'internet' : 'langsung'; }
  const shut = pc => { if (pc) { pc.onicecandidate = pc.onconnectionstatechange = pc.ondatachannel = null; try { pc.close(); } catch { /* sudah tertutup */ } } };

  // Komputer. old = kode sebelum halaman dimuat ulang, supaya HP tersambung lagi sendiri. on: { ready(kode), fail(teks), change(), drop(p) }
  function host(on, old) {
    const code = /^[1-9]\d{4}$/.test(old) ? old : String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000), pads = []; let up = false, over = false; if (!RELAY.available()) { on.fail('Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.'); return null; }
    const got = (p, b, via) => { if (!pads.includes(p)) return p.conn.send({ t: 'full' }); const now = performance.now(); if (!p.in.take(b, now)) return; if (!p.on) { p.on = true; on.change(); } // HP kembali setelah layarnya sempat mati
      p.via = via; const r = STIK.pong(b); if (via === 'rtc') { try { p.ch.send(r); } catch { /* sedang putus */ } } else p.conn.send({ t: 'pong', b: b64(r) }); };
    const net = RELAY.host(PREFIX + code, {
      accept: () => !over, onBack() { }, onReady() { if (!up && !over) { up = true; on.ready(code); } },
      onConn(c) {
        let p = null; c.on('data', async m => {
          if (over || !m || typeof m !== 'object') return;
          if (m.t === 'join') {
            const tok = String(m.token || '').slice(0, 60); if (!tok) return; p = pads.find(x => x.token === tok);
            if (!p) { if (pads.length >= MAX) { const i = pads.findIndex(x => !x.on); if (i < 0) return c.send({ t: 'full' }); on.drop(pads[i]); shut(pads[i].pc); pads.splice(i, 1); } let name = clean(m.name) || 'Pemain'; for (let i = 2; pads.some(x => x.name === name); i++) name = `${clean(m.name).slice(0, 10) || 'Pemain'} ${i}`; p = { id: 1 + Math.max(0, ...pads.map(x => x.id)), token: tok, name, team: 0, in: new STIK.Reader(), via: '', path: '' }; pads.push(p); }
            const old = p.conn; p.conn = c; p.on = true; if (old && old !== c) old.close(); tell(p); on.change(); return;
          }
          if (!p || p.conn !== c) return;
          if (m.t === 'in') { const b = raw(m.b); if (b) got(p, b, 'relay'); }
          else if (m.t === 'offer') {
            shut(p.pc); const pc = p.pc = new RTCPeerConnection(ICE), wait = p.wait = []; p.ready = false;
            pc.onicecandidate = e => { if (e.candidate && p.pc === pc) p.conn.send({ t: 'ice', c: e.candidate.toJSON(), n: m.n }); };
            pc.ondatachannel = e => { const ch = e.channel; ch.binaryType = 'arraybuffer'; ch.onmessage = x => { if (p.pc === pc) { p.ch = ch; got(p, x.data, 'rtc'); } }; ch.onopen = () => { if (p.pc === pc) { p.ch = ch; on.change(); look(p, pc); } }; };
            pc.onconnectionstatechange = () => { if (p.pc === pc && /failed|closed/.test(pc.connectionState)) { p.path = ''; on.change(); } };
            try { await pc.setRemoteDescription({ type: 'offer', sdp: String(m.sdp) }); await pc.setLocalDescription(await pc.createAnswer()); if (p.pc !== pc) return; p.conn.send({ t: 'answer', sdp: pc.localDescription.sdp, n: m.n }); p.ready = true; for (const x of wait.splice(0)) pc.addIceCandidate(x).catch(() => { }); } catch (e) { console.warn('Jalur langsung gagal dibuat', e); }
          } else if (m.t === 'ice' && p.pc && m.c) { if (p.ready) p.pc.addIceCandidate(m.c).catch(() => { }); else p.wait.push(m.c); }
          else if (m.t === 'leave') gone(p, true);
        });
        c.on('close', () => { if (p && p.conn === c && p.via !== 'rtc') gone(p, false); });
      }
    });
    const look = async (p, pc) => { try { p.path = await route(pc); } catch { p.path = ''; } on.change(); };
    const tell = (p, color) => { if (color) p.color = color; if (p.conn) p.conn.send({ t: 'hi', id: p.id, team: p.team, name: p.name, color: p.color || '' }); };
    function gone(p, left) { if (!p.on) return; p.on = false; p.in.letGo(); shut(p.pc); p.pc = p.ch = null; p.via = p.path = ''; if (left) pads.splice(pads.indexOf(p), 1); on.drop(p); on.change(); }
    const timer = setInterval(() => { const now = performance.now(); for (const p of pads.slice()) { if (p.on && now - p.in.at > 9000 && p.in.at > 0) gone(p, false); else if (p.pc && p.via === 'rtc') look(p, p.pc); } }, 2500), slow = setTimeout(() => { if (!up && !over) { end(); on.fail('Room belum bisa dibuat. Periksa internet, lalu coba lagi.'); } }, 20000);
    function end() { over = true; clearInterval(timer); clearTimeout(slow); for (const p of pads) { if (p.conn) p.conn.send({ t: 'bye' }); shut(p.pc); } setTimeout(() => net.end(), 300); }
    const mode = (p, v, fresh) => { if (p.ch && p.ch.readyState === 'open') { try { p.ch.send(new Uint8Array([4, v]).buffer); } catch { /* sedang putus */ } } else if (fresh && p.conn) p.conn.send({ t: 'mode', v }); };
    return { code, pads, end, tell, mode, redial() { for (const p of pads) if (p.on && p.via === 'relay') p.conn.send({ t: 'redial' }); }, buzz(p, ms) { if (p.ch && p.ch.readyState === 'open') { try { p.ch.send(new Uint8Array([3, Math.min(255, ms / 4)]).buffer); } catch { /* sedang putus */ } } } };
  }

  // HP. on: { open(hi), lost(), home(teks), path(), buzz(ms) }
  function guest(code, name, token, pad, on) {
    if (!RELAY.available()) { on.home('Bagian koneksi gagal dimuat. Periksa internet, lalu muat ulang.'); return null; }
    let conn = null, tries = [], pc = null, ch = null, over = false, sent = 0, heard = 0, n = 0, tryAt = 0, ready = false, wait = []; const S = { via: '', rtt: 0, jit: 0, hist: [] };
    const echo = b => { const t = STIK.stamp(b); if (t === null) return; const now = performance.now(), r = Math.round(now * 10) % 4294967296 / 10 - t; if (!(r >= 0 && r < 5000)) return; heard = now; S.hist.push(r); if (S.hist.length > 90) S.hist.shift(); const a = S.hist.slice().sort((x, y) => x - y); S.rtt = a[a.length >> 1]; S.jit = a[a.length * .95 | 0] - S.rtt; pad.rtt = S.rtt; };
    const live = () => ch && ch.readyState === 'open' && performance.now() - Math.max(heard, ch.at) < 2500;
    function dial() {
      if (over || !conn) return; shut(pc); tryAt = performance.now(); ready = false; wait = []; const my = ++n, c = pc = new RTCPeerConnection(ICE), d = c.createDataChannel('stik', { ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer';
      d.onopen = () => { if (pc !== c) return; ch = d; ch.at = performance.now(); S.via = 'rtc'; S.hist = []; on.path(); }; d.onmessage = e => { if (pc !== c) return; const b = e.data; if (b.byteLength === 2) { const v = new Uint8Array(b); if (v[0] === 3) on.buzz(v[1] * 4); else if (v[0] === 4) on.mode(v[1]); } else echo(b); };
      c.onicecandidate = e => { if (e.candidate && pc === c) conn.send({ t: 'ice', c: e.candidate.toJSON(), n: my }); };
      c.createOffer().then(o => c.setLocalDescription(o)).then(() => { if (pc === c) conn.send({ t: 'offer', sdp: c.localDescription.sdp, n: my }); }).catch(e => console.warn('Jalur langsung gagal dibuat', e));
    }
    function join() {
      tries.forEach(c => c.end()); tries = []; conn = null; for (let i = 0; i < RELAY.routes; i++) {
        const c = RELAY.guest(PREFIX + code, i, () => { }); tries.push(c);
        c.on('open', () => { if (over || conn) return c.end(); conn = c; tries.forEach(x => { if (x !== c) x.end(); }); c.send({ t: 'join', name, token }); c.on('data', got); c.on('close', () => { if (!over && conn === c) { conn = null; on.lost(); setTimeout(() => { if (!over && !conn) join(); }, 600); } }); });
      }
    }
    async function got(m) {
      if (over || !m || typeof m !== 'object') return;
      if (m.t === 'hi') { heard = performance.now(); S.open = true; if (!S.via) S.via = 'relay'; on.open(m); if (!live()) dial(); }
      else if (m.t === 'pong') { const b = raw(m.b); if (b && S.via === 'relay') echo(b); }
      else if (m.t === 'answer' && m.n === n) { const c = pc; try { await c.setRemoteDescription({ type: 'answer', sdp: String(m.sdp) }); if (pc !== c) return; ready = true; for (const x of wait.splice(0)) c.addIceCandidate(x).catch(() => { }); } catch { /* akan dicoba lagi */ } }
      else if (m.t === 'ice' && m.n === n && m.c) { if (ready) pc.addIceCandidate(m.c).catch(() => { }); else wait.push(m.c); }
      else if (m.t === 'mode') on.mode(m.v); else if (m.t === 'redial') { if (!live()) dial(); } else if (m.t === 'full') { end(); on.home('Stik sudah penuh. Maksimal 4 HP.'); } else if (m.t === 'bye') { end(); on.home('Komputer menutup room.'); }
    }
    // Dipanggil tiap ada perubahan (now = true) dan secara berkala. Perantara dibatasi supaya tidak dianggap membanjiri.
    function push(now) {
      if (over || !S.open) return; const t = performance.now(); if (t - heard > 20000) { end(); return on.home('Sambungan ke komputer hilang. Pastikan halamannya masih terbuka, lalu masukkan kodenya lagi.'); }
      if (live()) { if (S.via !== 'rtc') { S.via = 'rtc'; S.hist = []; on.path(); } const gap = pad.bits || pad.x || pad.y ? 15 : 45; if (t - sent < (now === 'gerak' ? 7 : now ? 0 : gap)) return; sent = t; try { ch.send(pad.pack(t)); } catch { /* sedang putus */ } return; }
      if (S.via === 'rtc') { S.via = 'relay'; S.hist = []; on.path(); } if (conn && t - tryAt > 9000) dial(); if (!conn || t - sent < (now === true ? 20 : pad.bits || pad.x || pad.y ? 50 : 160)) return; sent = t; conn.send({ t: 'in', b: b64(pad.pack(t)) });
    }
    const timer = setInterval(() => push(false), 8), slow = setTimeout(() => { if (!S.open && !over) { end(); on.home(`Room ${code} tidak ditemukan. Periksa kodenya, dan pastikan komputer masih membuka halamannya.`); } }, 15000);
    function end() { if (over) return; over = true; clearInterval(timer); clearTimeout(slow); if (conn) conn.send({ t: 'leave' }); shut(pc); const l = tries; setTimeout(() => l.forEach(c => c.end()), 300); }
    join(); return Object.assign(S, { push, end });
  }
  return { host, guest, MAX };
})();
