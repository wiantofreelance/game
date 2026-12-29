/* Lagu dari YouTube. Videonya diputar oleh pemutar resmi YouTube di tiap HP dan harus selalu terlihat.
   bpm, starts (detik ketukan pertama: awal, bagian ramai), dan len diukur dari rekaman lagunya dengan tempo.js. */
const VIDEO = (() => {
  const LIST = [
    ['x8VYWazR5mE', 'YOASOBI - Yoru ni Kakeru', 130, 130, [2.186, 70.494], 275],
    ['ZRtdQ81jPUQ', 'YOASOBI - Idol', 83, 166, [.451, 9.126], 226],
    ['Y4nEEZwckuU', 'YOASOBI - Gunjou', 135, 135, [3.149, 168.482], 262],
    ['1tk1pqwrOys', 'Eve - Kaikai Kitan', 92.5, 185, [2.488, 25.84], 223],
    ['cbqvxDTLMps', 'Yuuri - Betelgeuse', 90, 180, [2.403, 39.737], 237],
    ['TQ8WlA2GXbk', 'Official HIGE DANdism - Pretender', 92, 184, [.311, 182.92], 336],
    ['UtF6Jej8yb4', 'Avicii - The Nights', 126, 126, [1.922, 15.256], 191],
    ['60ItHLz5WEA', 'Alan Walker - Faded', 90, 180, [.597, 53.931], 213],
    ['1-xGerv5FOk', 'Alan Walker - Alone', 97, 97, [1.21, 43.271], 163],
    ['Jwgf3wmiA04', 'One Direction - Drag Me Down', 138, 138, [5.651, 113.477], 192]
  ].map(([id, name, bpm, raw, starts, len]) => {
    const b = 60 / bpm; // harus ada jarak sebelum ketukan pertama untuk memuat video dan hitungan awal
    return { yt: true, id, name, bpm, raw, steady: 1, len, starts: starts.map(a => { while (a < lead(bpm)) a += 8 * b; return +a.toFixed(3); }) };
  });
  function lead(bpm) { return 240 / bpm + 2.2; }

  let api = null, player = null, id = '', ready = '', err = '', state = -1, marks = [], timer = 0, tell = () => {};
  const box = () => document.getElementById('video');
  const WHY = { 100: 'Videonya sudah tidak ada di YouTube.', 101: 'Pemilik video tidak mengizinkannya diputar di sini.', 150: 'Pemilik video tidak mengizinkannya diputar di sini.', net: 'YouTube tidak bisa dibuka di jaringan ini.' };
  function loadApi() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    return api || (api = new Promise((ok, no) => {
      const s = document.createElement('script'), late = setTimeout(() => { api = null; no('net'); }, 12000);
      window.onYouTubeIframeAPIReady = () => { clearTimeout(late); ok(); };
      s.onerror = () => { clearTimeout(late); api = null; no('net'); };
      s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
    }));
  }
  function fail(why) { err = WHY[why] || 'Videonya tidak bisa diputar.'; ready = ''; marks = []; document.body.classList.remove('vid'); tell('gagal'); }
  // Membuka video. Pemain menekan putar sekali di videonya, karena HP melarang suara tanpa sentuhan. Iklan juga lewat di sini.
  function open(v, from, cb) {
    if (id === v) return;
    close(); id = v; tell = cb; document.body.classList.add('vid');
    loadApi().then(() => {
      if (id !== v) return;
      const el = document.createElement('div'); box().replaceChildren(el);
      player = new YT.Player(el, {
        width: '100%', height: '100%', videoId: v,
        playerVars: { playsinline: 1, rel: 0, fs: 0, disablekb: 1, start: Math.floor(from), origin: location.origin },
        events: {
          onStateChange: e => { if (id === v) { state = e.data; marks = []; } },
          onError: e => { if (id === v) fail(e.data); },
          onAutoplayBlocked: () => { if (id === v && ready) { ready = ''; tell('sentuh'); } }
        }
      });
      timer = setInterval(() => {
        if (state !== 1 || !player.getCurrentTime) return;
        const now = performance.now() / 1000, pos = player.getCurrentTime();
        if (marks.length && pos < marks[marks.length - 1].pos - .3) marks = []; // baru saja dipindah posisinya
        marks.push({ now, pos }); while (now - marks[0].now > 1.6) marks.shift();
        if (!ready && at() !== null) { ready = v; player.pauseVideo(); player.seekTo(from, true); tell('siap'); }
      }, 50);
    }).catch(why => { if (id === v) fail(why === 'net' ? 'net' : ''); });
  }
  function close() {
    clearInterval(timer);
    if (player && player.destroy) { try { player.destroy(); } catch { /* belum selesai dimuat */ } }
    if (box()) box().replaceChildren();
    player = null; id = ready = err = ''; state = -1; marks = []; document.body.classList.remove('vid');
  }
  // Selisih posisi video dengan jam halaman, dalam detik, atau null kalau video belum jalan stabil.
  // Posisi yang dilaporkan selalu agak basi, jadi yang dipakai adalah laporan paling segar.
  function at() {
    if (state !== 1 || marks.length < 12) return null;
    const a = marks[0], z = marks[marks.length - 1];
    if (z.now - a.now < 1 || z.pos - a.pos < .6) return null;
    return marks.map(m => m.pos - m.now).sort((x, y) => y - x)[2];
  }
  return {
    LIST, lead, open, close, at,
    play(from, sound) { marks = []; player[sound ? 'unMute' : 'mute'](); player.seekTo(Math.max(0, from), true); player.playVideo(); },
    pause() { marks = []; if (player && ready && player.pauseVideo) player.pauseVideo(); },
    // Tombol panah harus sampai ke permainan, bukan ke video yang tadi disentuh.
    unfocus() { const f = document.activeElement; if (f && f.tagName === 'IFRAME') { f.blur(); window.focus(); } },
    get ready() { return ready; }, get err() { return err; }, get playing() { return state === 1; },
    get length() { return player && ready ? player.getDuration() : 0; }
  };
})();
