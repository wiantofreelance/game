/* Isi kiriman stik HP ke komputer. Jaringan boleh menghilangkan atau membalik urutan kiriman:
   tiap kiriman membawa keadaan lengkap ditambah hitungan berapa kali tiap tombol ditekan dan berapa lama ditahan,
   jadi tekanan yang sangat cepat tetap terbaca dari kiriman berikutnya. Tidak menyentuh layar. */
const STIK = (() => {
  'use strict';
  const BTN = ['X', 'O', 'K', 'S', 'R1', 'L1', 'P'], N = BTN.length, SIZE = 28, UNIT = 5; // K = kotak, S = segitiga, P = jeda
  // Dipakai di HP
  class Pad {
    constructor(ses = 1 + Math.floor(Math.random() * 254)) { Object.assign(this, { ses, seq: 0, x: 0, y: 0, bits: 0, cnt: new Uint8Array(N), hold: new Uint8Array(N), at: new Float64Array(N), rtt: 0 }); }
    press(i, now) { if (this.bits >> i & 1) return false; this.bits |= 1 << i; this.cnt[i]++; this.at[i] = now; return true; }
    lift(i, now) { if (!(this.bits >> i & 1)) return false; this.bits &= ~(1 << i); this.hold[i] = Math.max(1, Math.min(255, Math.round((now - this.at[i]) / UNIT))); return true; }
    pack(now) {
      const b = new ArrayBuffer(SIZE), v = new DataView(b); this.seq = this.seq + 1 & 65535; v.setUint8(0, 1); v.setUint8(1, this.ses); v.setUint16(2, this.seq); v.setUint32(4, Math.round(now * 10) % 4294967296); v.setInt8(8, Math.round(this.x * 127)); v.setInt8(9, Math.round(this.y * 127)); v.setUint8(10, this.bits);
      for (let i = 0; i < N; i++) { v.setUint8(11 + i, this.cnt[i]); v.setUint8(18 + i, this.hold[i]); } v.setUint16(26, Math.min(65535, Math.round(this.rtt * 10))); return b;
    }
  }
  // Dipakai di komputer. take() mengembalikan false kalau kiriman basi atau rusak.
  class Reader {
    constructor() { this.ses = 0; this.clear(); }
    clear() { Object.assign(this, { x: 0, y: 0, bits: 0, seq: 0, cnt: new Uint8Array(N), ev: [], rtt: 0, at: -1e9, lost: 0, got: 0 }); }
    take(b, now) {
      if (!(b instanceof ArrayBuffer) || b.byteLength !== SIZE) return false; const v = new DataView(b); if (v.getUint8(0) !== 1) return false; const ses = v.getUint8(1), seq = v.getUint16(2), fresh = ses !== this.ses;
      if (fresh) { this.letGo(); const ev = this.ev; this.clear(); this.ev = ev; this.ses = ses; for (let i = 0; i < N; i++) this.cnt[i] = v.getUint8(11 + i) - (v.getUint8(10) >> i & 1); } else { const d = seq - this.seq & 65535; if (!d || d > 32767) return false; this.lost += d - 1; }
      this.got++; this.seq = seq; this.at = now; this.x = Math.max(-1, v.getInt8(8) / 127); this.y = Math.max(-1, v.getInt8(9) / 127); const bits = v.getUint8(10); this.rtt = v.getUint16(26) / 10;
      for (let i = 0; i < N; i++) {
        const c = v.getUint8(11 + i), hold = v.getUint8(18 + i) * UNIT / 1000; let n = c - this.cnt[i] & 255, was = this.bits >> i & 1; const on = bits >> i & 1; this.cnt[i] = c; if (n > 20) n = 1;
        if (was && (n || !on)) { this.ev.push({ b: BTN[i], on: false, hold: n ? .06 : hold }); was = 0; }
        for (let k = 0; k < n; k++) { this.ev.push({ b: BTN[i], on: true }); if (k < n - 1 || !on) this.ev.push({ b: BTN[i], on: false, hold: k < n - 1 ? .06 : hold }); }
      }
      this.bits = bits; return true;
    }
    letGo() { for (let i = 0; i < N; i++) if (this.bits >> i & 1) this.ev.push({ b: BTN[i], on: false, hold: .06 }); this.bits = 0; this.x = this.y = 0; }
    down(b) { return !!(this.bits >> BTN.indexOf(b) & 1); }
  }
  const pong = b => { const o = new ArrayBuffer(5), v = new DataView(o); v.setUint8(0, 2); v.setUint32(1, new DataView(b).getUint32(4)); return o; };
  const stamp = b => b instanceof ArrayBuffer && b.byteLength === 5 && new DataView(b).getUint8(0) === 2 ? new DataView(b).getUint32(1) / 10 : null;
  return { BTN, SIZE, Pad, Reader, pong, stamp };
})();
if (typeof module !== 'undefined') module.exports = STIK;
