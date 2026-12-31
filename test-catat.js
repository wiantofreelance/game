// Jalankan: node test-catat.js. Memastikan nama pemain dan kode room tidak pernah ikut terkirim.
const assert = require('assert'), vm = require('vm'), src = require('fs').readFileSync(__dirname + '/catat.js', 'utf8');
function open(id, hostname, more = {}) {
  const added = [], sent = [], w = { fetch: (u, x) => { sent.push([u, x]); return Promise.reject(new Error('putus')); }, URL, ...more, location: { hostname, origin: 'https://' + hostname, pathname: '/game/jagoan/', hash: '#12345', href: `https://${hostname}/game/jagoan/#12345` }, document: { createElement: () => ({}), head: { append: s => added.push(s) }, querySelector: () => null }, addEventListener: (k, f) => (w['on' + k] = f), Date, Math, Object };
  w.globalThis = w; vm.runInNewContext(src.replace(/const ID = '[^']*'/, `const ID = '${id}'`), w); return { w, added, sent, log: () => (w.dataLayer || []).map(a => [...a]) };
}
for (const [id, host] of [['', 'wiantofreelance.github.io'], ['G-ABC123', 'localhost'], ['G-ABC123', 'orang.github.io']]) { const o = open(id, host); o.w.CATAT.mulai({ cara: 'bot' }); o.w.CATAT.selesai({}); assert(!o.w.CATAT.on && !o.added.length && !o.log().length && !o.sent.length, 'harus mati'); }
const o = open('G-ABC123', 'wiantofreelance.github.io'), C = o.w.CATAT;
C.selesai({ hasil: 'menang' }); C.batal(); // tidak sedang bermain: diabaikan
C.mulai({ cara: 'room', peran: 'tamu', pemain: 2, karakter: 'Mbak Jamu', name: 'Budi', code: '12345' }); C.selesai({ hasil: 'menang', name: 'Budi' }); C.selesai({});
C.mulai({ cara: 'bot', pemain: 1 }); C.mulai({ cara: 'bot', pemain: 1 }); o.w.onpagehide();
const ev = o.log().filter(a => a[0] === 'event');
assert.strictEqual(ev.map(a => a[1]).join(), ['main_mulai', 'main_selesai', 'main_mulai', 'main_batal', 'main_mulai', 'main_batal'].join());
assert(ev[1][2].karakter === 'Mbak Jamu' && ev[1][2].hasil === 'menang' && Number.isInteger(ev[1][2].detik));
assert(!/Budi|12345/.test(JSON.stringify(o.log())), 'nama atau kode room ikut terkirim'); assert.strictEqual(o.added.length, 1);
// Catatan kunjungan: satu baris per halaman dibuka, sesuai aturan Firebase, kode browser tetap, tanpa nama dan kode room.
const m = new Map([['kribo-name', 'Budi']]), localStorage = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v) };
const buka = ua => { const { sent } = open('G-ABC123', 'wiantofreelance.github.io', { localStorage, navigator: { userAgent: ua } }); assert.strictEqual(sent.length, 1); return sent[0]; };
const [a, b] = [buka('Mozilla/5.0 (Linux; Android 14) Mobile'), buka('Mozilla/5.0 (Windows NT 10.0)')], aturan = require('./firebase-rules.json').rules.buka, v = aturan.$hari.$id['.validate'];
const cocok = (nama, x) => new RegExp(v.split(nama + '.matches(/')[1].split('/)')[0]).test(x);
for (const [u, x] of [a, b]) { const [, hari, id] = /\/buka\/([^/]+)\/([^/]+)\.json\?print=silent$/.exec(u); assert(cocok('$hari', hari) && cocok('$id', id) && cocok('newData.val()', JSON.parse(x.body)) && x.method === 'PUT', u); assert(!/Budi|12345/.test(u + x.body)); }
assert.deepStrictEqual([a, b].map(x => JSON.parse(x[1].body)), ['Jagoan RT, HP', 'Jagoan RT, Komputer']); assert.strictEqual(a[0].slice(-22), b[0].slice(-22));
assert(!JSON.stringify(aturan).includes('.read'), 'catatan kunjungan tidak boleh bisa dibaca umum');
console.log('Semua tes statistik lulus.');
