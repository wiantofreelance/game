// Jalankan: node test-catat.js. Memastikan nama pemain dan kode room tidak pernah ikut terkirim.
const assert = require('assert'), vm = require('vm'), src = require('fs').readFileSync(__dirname + '/catat.js', 'utf8');
function open(id, hostname) {
  const added = [], w = { location: { hostname, origin: 'https://' + hostname, pathname: '/game/jagoan/', hash: '#12345', href: `https://${hostname}/game/jagoan/#12345` }, document: { createElement: () => ({}), head: { append: s => added.push(s) }, querySelector: () => null }, addEventListener: (k, f) => (w['on' + k] = f), Date, Math, Object };
  w.globalThis = w; vm.runInNewContext(src.replace(/const ID = '[^']*'/, `const ID = '${id}'`), w); return { w, added, log: () => (w.dataLayer || []).map(a => [...a]) };
}
for (const [id, host] of [['', 'wiantofreelance.github.io'], ['G-ABC123', 'localhost'], ['G-ABC123', 'orang.github.io']]) { const o = open(id, host); o.w.CATAT.mulai({ cara: 'bot' }); o.w.CATAT.selesai({}); assert(!o.w.CATAT.on && !o.added.length && !o.log().length, 'harus mati'); }
const o = open('G-ABC123', 'wiantofreelance.github.io'), C = o.w.CATAT;
C.selesai({ hasil: 'menang' }); C.batal(); // tidak sedang bermain: diabaikan
C.mulai({ cara: 'room', peran: 'tamu', pemain: 2, karakter: 'Mbak Jamu', name: 'Budi', code: '12345' }); C.selesai({ hasil: 'menang', name: 'Budi' }); C.selesai({});
C.mulai({ cara: 'bot', pemain: 1 }); C.mulai({ cara: 'bot', pemain: 1 }); o.w.onpagehide();
const ev = o.log().filter(a => a[0] === 'event');
assert.strictEqual(ev.map(a => a[1]).join(), ['main_mulai', 'main_selesai', 'main_mulai', 'main_batal', 'main_mulai', 'main_batal'].join());
assert(ev[1][2].karakter === 'Mbak Jamu' && ev[1][2].hasil === 'menang' && Number.isInteger(ev[1][2].detik));
assert(!/Budi|12345/.test(JSON.stringify(o.log())), 'nama atau kode room ikut terkirim'); assert.strictEqual(o.added.length, 1);
console.log('Semua tes statistik lulus.');
