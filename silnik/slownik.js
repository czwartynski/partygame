'use strict';
/* Słownik polskich słów (public/slowa.bin, buduje go narzedzia/slownik.mjs) i szukanie ruchów na planszy. */
const ABC = 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż', IDX = {}; [...ABC].forEach((c, i) => { IDX[c] = i; });
let D = null, state = '';

function use(buf) { D = new Uint32Array(buf); state = 'ok'; }
/** Pobiera słownik na telewizor. Stan sprawdza się przez status(): '', 'laduje', 'ok', 'brak'. */
function load() {
  if (state === 'ok' || state === 'laduje' || typeof XMLHttpRequest === 'undefined') return;
  state = 'laduje'; const x = new XMLHttpRequest(); x.open('GET', 'slowa.bin'); x.responseType = 'arraybuffer';
  x.onload = () => { if (x.status < 400 && x.response && x.response.byteLength > 100000 && x.response.byteLength % 4 === 0) use(x.response); else state = 'brak'; }; x.onerror = () => { state = 'brak'; }; x.send();
}
/** Krawędź z węzła n literą i albo -1. */
function step(n, i) { for (let e = n; ; e++) { if ((D[e] & 31) === i) return e; if (D[e] & 64) return -1; } }
/** 0 = nie ma, 1 = jest, 2 = pewne (komputer układa tylko takie). */
function look(w) {
  let n = 0, e = -1; for (let k = 0; k < w.length; k++) { if (k && !n) return 0; const i = IDX[w[k]]; if (i === undefined) return 0; e = step(n, i); if (e < 0) return 0; n = D[e] >>> 8; } return e >= 0 && D[e] & 32 ? (D[e] & 128 ? 2 : 1) : 0;
}
const has = (w) => look(w) > 0, sure = (w) => look(w) > 1;

/** Wszystkie ruchy: b to plansza N×N z literami ('' = puste, wielka litera = blank), rack to małe litery i '*'. Zwraca [{t: [[pole, litera]]}]. */
function moves(b, N, rack, limit = 30000) {
  const out = [], cnt = new Int8Array(33); for (const c of rack) cnt[c === '*' ? 32 : IDX[c]]++; const empty = b.every((c) => !c);
  for (let dir = 0; dir < 2; dir++) {
    const P = dir ? (r, c) => c * N + r : (r, c) => r * N + c, at = (r, c) => (r < 0 || c < 0 || r >= N || c >= N ? '' : b[P(r, c)].toLowerCase());
    for (let r = 0; r < N; r++) {
      const L = [], cross = [], anc = []; for (let c = 0; c < N; c++) {
        L.push(at(r, c)); let up = '', dn = ''; for (let q = r - 1; at(q, c); q--) up = at(q, c) + up; for (let q = r + 1; at(q, c); q++) dn += at(q, c);
        cross.push(L[c] || !(up || dn) ? null : [...ABC].map((x) => has(up + x + dn))); anc.push(!L[c] && (empty ? r === N >> 1 && c === N >> 1 : !!(up || dn || at(r, c - 1) || at(r, c + 1))));
      }
      if (!anc.includes(true)) continue; const put = [];
      // Zaczynamy w każdym polu, przed którym nie stoi litera; ruch musi dotknąć pola zaczepienia.
      const go = (c, n, hit, e) => {
        if (out.length > limit) return; if (e >= 0 && D[e] & 32 && put.length && hit && !L[c]) out.push({ t: put.map((q) => q.slice()) }); if (c >= N || (e >= 0 && !n)) return;
        if (L[c]) { const f = step(n, IDX[L[c]]); if (f >= 0) go(c + 1, D[f] >>> 8, hit, f); return; }
        if (put.length >= rack.length) return; for (let f = n; ; f++) { const i = D[f] & 31, ch = ABC[i]; if (!cross[c] || cross[c][i]) for (const s of [i, 32]) if (cnt[s] > 0) { cnt[s]--; put.push([P(r, c), s === 32 ? ch.toUpperCase() : ch]); go(c + 1, D[f] >>> 8, hit || anc[c], f); put.pop(); cnt[s]++; } if (D[f] & 64) break; }
      };
      for (let c = 0; c < N; c++) if (!(c && L[c - 1])) { let near = false; for (let q = c, k = 0; q < N && k <= rack.length; q++) { if (anc[q] && k < rack.length) near = true; if (!L[q]) k++; } if (near) go(c, 0, false, -1); }
    }
  }
  return out;
}
module.exports = { ABC, use, load, status: () => state, has, sure, moves };
