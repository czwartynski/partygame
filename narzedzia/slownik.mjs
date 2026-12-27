/* Buduje public/slowa.bin: wszystkie polskie słowa z odmianą, 2-13 liter, jako graf (DAWG).
   Użycie: node narzedzia/slownik.mjs polish.mwl polish.aff public/slowa.bin
   Źródło: pliki pakietu ipolish (Ubuntu/Debian), słownik SJP.PL, licencja CC BY 4.0.
   Krawędź to 32 bity: cel << 8 | pewne << 7 | ostatnia << 6 | koniec słowa << 5 | litera. Korzeń zaczyna się od 0, a cel 0 to brak dalszych liter.
   Pewne = słowo z odmianą. Hasła bez odmiany bywają skrótami i wtrętami z obcych języków, więc komputer ich nie układa. */
import fs from 'node:fs';
const [, , MWL, AFF, OUT] = process.argv, ABC = 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż', MAX = 13, F = {}, code = new Map([...ABC].map((c, i) => [c, i]));
let kind = '', cur = null;
for (let l of fs.readFileSync(AFF, 'utf8').split('\n')) {
  l = l.replace(/#.*/, '').trim(); if (l === 'prefixes' || l === 'suffixes') { kind = l; continue; } if (!kind || !l) continue;
  const f = l.match(/^flag \*?(.):$/); if (f) { cur = F[f[1]] = { pre: kind === 'prefixes', r: [] }; continue; }
  const [c, a] = l.split('>').map((s) => s.replace(/\s+/g, '').toLowerCase()), m = a.match(/^(?:-([^,]*),)?(.*)$/), add = m[2] === '-' ? '' : m[2]; if (/[^a-ząćęłńóśźż]/.test(add)) continue;
  cur.r.push({ re: new RegExp((cur.pre ? '^' : '') + (c === '.' ? '' : c) + (cur.pre ? '' : '$')), cut: (m[1] || '').length, tail: m[1] || '', add });
}
const W = new Map(), ok = new RegExp(`^[${ABC}]{2,${MAX}}$`), put = (w, sure) => { if (ok.test(w)) W.set(w, sure || W.get(w) || false); };
for (const l of fs.readFileSync(MWL, 'utf8').split('\n')) {
  const [w, fl = ''] = l.trim().split('/'); if (!w || w !== w.toLowerCase()) continue; // nazwy własne odpadają
  const all = [w], pre = [...fl].some((f) => F[f] && F[f].pre);
  for (const f of fl) if (F[f] && !F[f].pre) for (const r of F[f].r) if (r.re.test(w) && w.endsWith(r.tail)) all.push(w.slice(0, w.length - r.cut) + r.add);
  for (const x of all) { put(x, all.length > 1); if (pre) put('nie' + x, all.length > 1); }
}
// Skróty i skrótowce bez samogłoski to nie słowa do gry.
const list = [...W].filter(([w]) => /[aąeęioóuy]/.test(w)).map(([w, s]) => [[...w].map((c) => String.fromCharCode(65 + code.get(c))).join(''), s ? 2 : 1]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
console.log('słów:', list.length);
const node = () => ({ e: [], end: 0, id: -1 }), reg = new Map(), root = node(); let path = [], prev = '';
const key = (n) => ['', '?', '!'][n.end] + n.e.map((x) => x[0] + x[1].id).join(','), shut = (k) => { while (path.length > k) { const [p, n] = path.pop(), s = key(n), o = reg.get(s); if (o) p.e[p.e.length - 1][1] = o; else { n.id = reg.size; reg.set(s, n); } } };
for (const [w, end] of list) { let k = 0; while (k < w.length && w[k] === prev[k]) k++; shut(k); let n = path.length ? path[path.length - 1][1] : root; for (; k < w.length; k++) { const m = node(); n.e.push([w[k], m]); path.push([n, m]); n = m; } n.end = end; prev = w; } shut(0);
let at = root.e.length; const all = [root]; root.at = 0; for (const n of reg.values()) if (n.e.length) { n.at = at; at += n.e.length; all.push(n); } else n.at = 0;
const out = new Uint32Array(at); for (const n of all) n.e.forEach(([c, m], i) => { out[n.at + i] = (m.at << 8 | (m.end === 2 ? 128 : 0) | (i === n.e.length - 1 ? 64 : 0) | (m.end ? 32 : 0) | (c.charCodeAt(0) - 65)) >>> 0; });
fs.writeFileSync(OUT, Buffer.from(out.buffer)); console.log('krawędzi:', at, 'bajtów:', at * 4);
