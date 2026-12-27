'use strict';
const crypto = require('crypto');
// Karta to [wartość 2..14, kolor 0..3]; kolory: pik, kier, karo, trefl.
function deck(n = 1) {
  const d = [];
  for (let k = 0; k < n; k++) for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push([r, s]);
  return d;
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const HANDS = ['Wysoka karta', 'Para', 'Dwie pary', 'Trójka', 'Strit', 'Kolor', 'Full', 'Kareta', 'Poker'];

function straightHigh(mask) {
  for (let h = 14; h >= 6; h--) { const m = 31 << (h - 4); if ((mask & m) === m) return h; }
  return (mask & 0x403c) === 0x403c ? 5 : 0; // A-2-3-4-5
}

/** Siła najlepszego układu z 2-7 kart; większa liczba wygrywa. */
function score(cards) {
  const cnt = new Array(15).fill(0);
  const suit = [0, 0, 0, 0];
  const smask = [0, 0, 0, 0];
  let mask = 0;
  for (const [r, s] of cards) { cnt[r]++; suit[s]++; smask[s] |= 1 << r; mask |= 1 << r; }
  const pack = (cat, ks) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 15 + (ks[i] || 0); return v; };
  const top = (n, skip) => { const o = []; for (let r = 14; r >= 2 && o.length < n; r--) if (cnt[r] && !skip.includes(r)) o.push(r); return o; };

  const fs = suit.findIndex((n) => n >= 5);
  if (fs >= 0) { const h = straightHigh(smask[fs]); if (h) return pack(8, [h]); }
  const four = [], three = [], two = [];
  for (let r = 14; r >= 2; r--) { if (cnt[r] === 4) four.push(r); else if (cnt[r] === 3) three.push(r); else if (cnt[r] === 2) two.push(r); }
  if (four.length) return pack(7, [four[0], ...top(1, [four[0]])]);
  if (three.length && (three.length > 1 || two.length)) return pack(6, [three[0], Math.max(three[1] || 0, two[0] || 0)]);
  if (fs >= 0) { const o = []; for (let r = 14; r >= 2 && o.length < 5; r--) if (smask[fs] & (1 << r)) o.push(r); return pack(5, o); }
  const st = straightHigh(mask);
  if (st) return pack(4, [st]);
  if (three.length) return pack(3, [three[0], ...top(2, [three[0]])]);
  if (two.length > 1) return pack(2, [two[0], two[1], ...top(1, [two[0], two[1]])]);
  if (two.length) return pack(1, [two[0], ...top(3, [two[0]])]);
  return pack(0, top(5, []));
}
function handName(sc) {
  const cat = Math.floor(sc / 15 ** 5);
  return cat === 8 && Math.floor(sc / 15 ** 4) % 15 === 14 ? 'Poker królewski' : HANDS[cat];
}
module.exports = { deck, shuffle, score, handName };
