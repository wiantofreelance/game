/* Leaderboard bersama untuk game di halaman ini. Tiap pemain menyimpan salinannya sendiri di browser,
   dan salinan itu digabung setiap kali bertemu di room, jadi pembuat room boleh berganti.
   Kalau PUSAT (pusat.js) aktif, catatan juga dikumpulkan di satu tempat supaya semua orang melihat isi yang sama.
   Catatan: { id, at, p: [{ n: nama, s: skor, w: 1 kalau menang }] }. Lawan bot tidak dicatat. */
(function (root) {
  'use strict';
  const MAX = 1500, CHUNK = 150;
  const isInt = (n, hi) => Number.isInteger(n) && n >= 0 && n <= hi;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => n.toLocaleString('id-ID');
  // Catatan bisa datang dari browser lain, jadi bentuknya diperiksa dulu.
  function clean(r) {
    if (!r || typeof r.id !== 'string' || !/^[\w-]{3,40}$/.test(r.id) || !isInt(r.at, 1e14)) return null;
    if (!Array.isArray(r.p) || r.p.length < 2 || r.p.length > 8) return null;
    if (!r.p.every(x => x && typeof x.n === 'string' && x.n.trim() && isInt(x.s, 1e7) && isInt(x.w, 1))) return null;
    return { id: r.id, at: r.at, p: r.p.map(x => ({ n: x.n.trim().slice(0, 14), s: x.s, w: x.w })) };
  }
  // Nama yang sama dianggap orang yang sama.
  function rows(list) {
    const m = new Map();
    for (const r of list) for (const x of r.p) {
      const k = x.n.toLowerCase(), o = m.get(k) || { name: x.n, wins: 0, games: 0, best: 0 };
      o.name = x.n; o.games++; o.wins += x.w; o.best = Math.max(o.best, x.s); m.set(k, o);
    }
    return [...m.values()].sort((a, b) => b.wins - a.wins || b.best - a.best || a.name.localeCompare(b.name));
  }
  function create(key, unit) {
    const pusat = root.PUSAT; let memory = [], box = null, state = '';
    const all = () => { try { const a = JSON.parse(root.localStorage.getItem(key)); if (Array.isArray(a)) return a.map(clean).filter(Boolean); } catch { /* penyimpanan tidak tersedia */ } return memory; };
    // Mengembalikan catatan yang benar-benar baru.
    function merge(list) {
      if (!Array.isArray(list)) return [];
      const map = new Map(all().map(r => [r.id, r])), added = [];
      for (const x of list.slice(0, MAX)) { const r = clean(x); if (r && !map.has(r.id)) { map.set(r.id, r); added.push(r); } }
      if (!added.length) return added;
      memory = [...map.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).slice(-MAX);
      try { root.localStorage.setItem(key, JSON.stringify(memory)); } catch { /* tetap ada di memori */ }
      if (box && box.open) fill();
      return added;
    }
    // people: [{ name, score, win }], hanya manusia. Null kalau kurang dari dua orang.
    function record(people) {
      if (people.length < 2) return null;
      const seen = new Set(), p = people.map(x => { let n = x.name; for (let i = 2; seen.has(n.toLowerCase()); i++) n = `${x.name.slice(0, 12)} ${i}`; seen.add(n.toLowerCase()); return { n, s: Math.round(x.score), w: x.win ? 1 : 0 }; });
      const r = { id: Array.from(root.crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join(''), at: Date.now(), p };
      merge([r]); if (pusat) pusat.add(key, r); return r;
    }
    const share = send => { const a = all(); for (let i = 0; i < a.length; i += CHUNK) send({ t: 'hist', recs: a.slice(i, i + CHUNK) }); };
    function fill() {
      const list = all(), top = rows(list), last = list.slice(-20).reverse();
      box.firstElementChild.innerHTML = `<h2>Leaderboard</h2>${top.length ? `<table><thead><tr><th>Pemain</th><th>Menang</th><th>Main</th><th>${esc(unit)} terbaik</th></tr></thead><tbody>${top.map((o, i) => `<tr><td><b>${i + 1}. ${esc(o.name)}</b></td><td>${num(o.wins)}</td><td>${num(o.games)}</td><td>${num(o.best)}</td></tr>`).join('')}</tbody></table>
        <h3>Permainan terakhir</h3><ol>${last.map(r => { const w = r.p.filter(x => x.w), o = r.p.slice().sort((a, b) => b.s - a.s); return `<li><b>${w.length ? esc(w.map(x => x.n).join(', ')) + ' menang' : 'Seri'}</b><time>${new Date(r.at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time><span>${o.map(x => `${esc(x.n)} ${num(x.s)}`).join(', ')}</span></li>`; }).join('')}</ol>` : '<p>Belum ada catatan. Mainkan satu permainan bersama teman lewat kode room.</p>'}
        <p class="tip">Pakai nama yang sama setiap bermain. Lawan bot tidak dicatat.</p>${pusat && pusat.note(state) ? `<p class="tip" role="status">${pusat.note(state)}</p>` : ''}`;
    }
    function show() {
      if (!box) {
        const css = document.createElement('style');
        css.textContent = `#papan{width:min(520px,calc(100vw - 24px));max-height:86vh;max-height:86dvh;padding:0;border:0;border-radius:18px;background:#fffdf6;color:#1b2340;font:16px/1.45 "Nunito Sans",system-ui,sans-serif;overflow:auto}#papan::backdrop{background:#0b2033cc}
#papan>div{padding:20px 20px 4px}#papan h2{font:400 28px/1.1 "Bowlby One",sans-serif;margin:0 0 12px;color:#1b2340}#papan h3{margin:18px 0 6px;font-size:16px}#papan table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
#papan th{font-size:13px;text-align:right;color:#5b6079;vertical-align:bottom}#papan td{text-align:right;padding:8px 0;border-top:1px solid #1b234026}#papan th:first-child,#papan td:first-child{text-align:left;overflow-wrap:anywhere}#papan th+th,#papan td+td{padding-left:12px}
#papan ol{list-style:none;margin:0;padding:0}#papan li{display:grid;grid-template-columns:1fr auto;gap:0 10px;padding:8px 0;border-top:1px solid #1b234026}#papan li span{grid-column:1/-1;color:#5b6079;overflow-wrap:anywhere}#papan time,#papan .tip{color:#5b6079;font-size:14px}
#papan button{position:sticky;bottom:0;width:100%;min-height:52px;border:0;background:#1b2340;color:#fff;font:800 16px "Nunito Sans",sans-serif;cursor:pointer}#papan button:focus-visible{outline:3px solid #ffc93c;outline-offset:-5px}`;
        document.head.append(css);
        box = document.createElement('dialog'); box.id = 'papan'; box.setAttribute('aria-label', 'Leaderboard');
        box.innerHTML = '<div></div><button type="button">Tutup</button>';
        box.addEventListener('click', e => { if (e.target === box || e.target.tagName === 'BUTTON') box.close(); });
        document.body.append(box);
      }
      if (pusat && pusat.on) { state = 'muat'; pusat.sync(key, all, merge).then(s => { state = s; fill(); }); }
      fill(); box.showModal(); box.scrollTop = 0;
    }
    return { all, merge, record, share, show, hide() { if (box && box.open) box.close(); } };
  }
  root.PAPAN = { create, clean, rows };
})(globalThis);
