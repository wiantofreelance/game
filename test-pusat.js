// Jalankan: node test-pusat.js. Memakai server tiruan yang bersikap seperti Firebase dengan firebase-rules.json.
const assert = require('assert'), http = require('http');
const db = {}; let down = false, calls = 0;
const srv = http.createServer((q, s) => {
  let body = ''; q.on('data', d => body += d).on('end', () => {
    calls++; const end = (c, x) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(x)); };
    if (down) return end(503, null);
    const u = new URL(q.url, 'http://x'), [, , game, id] = u.pathname.replace(/\.json$/, '').split('/'), t = db[game] ||= {};
    const ok = (k, r) => !t[k] && r && r.id === k && /^[\w-]{3,40}$/.test(k) && r.at <= Date.now() + 864e5;
    if (q.method === 'GET') return end(200, Object.fromEntries(Object.entries(t).sort((a, b) => a[1].at - b[1].at).slice(-u.searchParams.get('limitToLast'))));
    const x = JSON.parse(body), set = id ? { [id]: x } : x;
    if (!Object.entries(set).every(([k, r]) => ok(k, r))) return end(401, { error: 'Permission denied' });
    Object.assign(t, set); end(200, x);
  });
});
srv.listen(0, '127.0.0.1', async () => {
  try {
    require('./pusat.js');
    assert.strictEqual(await PUSAT.sync('x-history', () => [], () => {}), PUSAT.on ? 'ok' : 'mati');
    PUSAT.url = 'http://127.0.0.1:' + srv.address().port + '/';
    const store = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v) }; };
    require('./papan.js');
    const hp = [store(), store(), store()], use = i => { globalThis.localStorage = hp[i]; return PAPAN.create('jagoan-history', 'Nilai'); };
    const sync = async i => { const b = use(i); return [await PUSAT.sync('jagoan-history', b.all, b.merge), b.all().map(r => r.id).sort()]; };
    const duel = (a, b) => [{ name: a, score: 200, win: true }, { name: b, score: 90, win: false }];
    // Catatan lama yang dibuat saat internet putus, berbeda di tiap HP.
    down = true; for (const [i, x] of [duel('Andi', 'Budi'), duel('Budi', 'Cici'), duel('Cici', 'Andi')].entries()) use(i).record(x);
    await new Promise(r => setTimeout(r, 100)); assert.strictEqual((await sync(0))[0], 'gagal'); assert.strictEqual(use(0).all().length, 1, 'catatan di HP tetap ada');
    down = false; for (const i of [0, 1, 2]) assert.strictEqual((await sync(i))[0], 'ok');
    const seen = []; for (const i of [0, 1, 2]) seen.push((await sync(i))[1]);
    assert.strictEqual(seen[0].length, 3); assert.deepStrictEqual(seen[0], seen[1]); assert.deepStrictEqual(seen[1], seen[2]);
    // Permainan baru langsung terkirim, dan catatan yang ada tidak bisa ditimpa.
    const r = use(1).record(duel('Dodi', 'Andi')); await new Promise(x => setTimeout(x, 100)); assert(db['jagoan-history'][r.id]);
    assert.strictEqual(await PUSAT.add('jagoan-history', { ...r, p: [] }), false); assert.strictEqual(db['jagoan-history'][r.id].p.length, 2);
    // HP lain mengirim catatan yang sama lebih dulu: sisanya tetap masuk.
    const part = [1, 2, 3].map(k => ({ ...r, id: 'lama-' + k })); const real = PUSAT.call; let first = true;
    PUSAT.call = (p, o) => { if (o && o.method === 'PATCH' && first) { first = false; db['jagoan-history']['lama-2'] = part[1]; } return real(p, o); };
    use(2).merge(part); assert.strictEqual((await sync(2))[0], 'ok'); assert.strictEqual(Object.keys(db['jagoan-history']).length, 7);
    calls = 0; await sync(2); assert.strictEqual(calls, 1, 'tidak mengirim ulang yang sudah ada');
    // Catatan rusak di server diabaikan.
    db['jagoan-history'].rusak = { id: 'rusak', at: 1, p: '<b>' }; assert.strictEqual((await sync(0))[1].length, 7);
    console.log('Semua tes leaderboard bersama lulus.');
  } finally { srv.close(); }
});
