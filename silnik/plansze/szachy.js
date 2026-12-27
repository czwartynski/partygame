'use strict';
/* Szachy. Plansza: 64 znaki, 0 = a8, 63 = h1; duże litery to białe. Stan: { b, w (ruch białych), c (roszady), e (pole bicia w przelocie), h (półruchy) } */
const D = { n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
D.q = D.k = D.b.concat(D.r);
const white = (p) => p >= 'A' && p <= 'Z';
const start = () => fen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -');
function fen(f) {
  const [b, w, c, e] = f.split(' ');
  return { b: b.replace(/\//g, '').replace(/\d/g, (n) => '.'.repeat(+n)).split(''), w: w === 'w', c: c === '-' ? '' : c, e: e && e !== '-' ? 'abcdefgh'.indexOf(e[0]) + (8 - e[1]) * 8 : -1, h: 0 };
}
function attacked(b, s, byWhite) {
  const x = s % 8, y = s >> 3, is = (i, t) => b[i] !== '.' && white(b[i]) === byWhite && t.includes(b[i].toLowerCase());
  const dy = byWhite ? 1 : -1;
  for (const dx of [-1, 1]) if (x + dx >= 0 && x + dx < 8 && y + dy >= 0 && y + dy < 8 && is((y + dy) * 8 + x + dx, 'p')) return true;
  for (const [t, dirs, far] of [['n', D.n, 0], ['k', D.k, 0], ['bq', D.b, 1], ['rq', D.r, 1]]) for (const [dx, d] of dirs) {
    let u = x + dx, v = y + d;
    while (u >= 0 && u < 8 && v >= 0 && v < 8) { const i = v * 8 + u; if (b[i] !== '.') { if (is(i, t)) return true; break; } if (!far) break; u += dx; v += d; }
  }
  return false;
}
function pseudo(s, onlyTakes) {
  const out = [], { b, w } = s;
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (p === '.' || white(p) !== w) continue;
    const t = p.toLowerCase(), x = i % 8, y = i >> 3;
    if (t === 'p') {
      const d = w ? -1 : 1, f = i + d * 8, last = w ? 0 : 7, put = (to, o) => { if (to >> 3 === last) for (const q of 'qrbn') out.push(Object.assign({ f: i, t: to, p: q }, o)); else out.push(Object.assign({ f: i, t: to }, o)); };
      if (b[f] === '.' && (!onlyTakes || f >> 3 === last)) { put(f); if (y === (w ? 6 : 1) && b[f + d * 8] === '.' && !onlyTakes) out.push({ f: i, t: f + d * 8, two: f }); }
      for (const dx of [-1, 1]) { if (x + dx < 0 || x + dx > 7) continue; const to = f + dx; if (b[to] !== '.' && white(b[to]) !== w) put(to, { x: to }); else if (to === s.e) put(to, { x: i + dx }); }
      continue;
    }
    for (const [dx, dy] of D[t]) {
      let u = x + dx, v = y + dy;
      while (u >= 0 && u < 8 && v >= 0 && v < 8) {
        const to = v * 8 + u;
        if (b[to] === '.') { if (!onlyTakes) out.push({ f: i, t: to }); } else { if (white(b[to]) !== w) out.push({ f: i, t: to, x: to }); break; }
        if (t === 'n' || t === 'k') break;
        u += dx; v += dy;
      }
    }
    if (t === 'k' && !onlyTakes && i === (w ? 60 : 4) && !attacked(b, i, !w)) {
      if (s.c.includes(w ? 'K' : 'k') && b[i + 1] === '.' && b[i + 2] === '.' && !attacked(b, i + 1, !w)) out.push({ f: i, t: i + 2, rook: [i + 3, i + 1] });
      if (s.c.includes(w ? 'Q' : 'q') && b[i - 1] === '.' && b[i - 2] === '.' && b[i - 3] === '.' && !attacked(b, i - 1, !w)) out.push({ f: i, t: i - 2, rook: [i - 4, i - 1] });
    }
  }
  return out;
}
const LOSE = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };
function play(s, m) {
  const b = s.b.slice(), p = b[m.f];
  if (m.x !== undefined) b[m.x] = '.';
  b[m.f] = '.';
  b[m.t] = m.p ? (s.w ? m.p.toUpperCase() : m.p) : p;
  if (m.rook) { b[m.rook[1]] = b[m.rook[0]]; b[m.rook[0]] = '.'; }
  let c = s.c;
  if (c) for (const q of [m.f, m.t]) if (LOSE[q]) for (const l of LOSE[q]) c = c.replace(l, '');
  return { b, w: !s.w, c, e: m.two === undefined ? -1 : m.two, h: m.x !== undefined || p.toLowerCase() === 'p' ? 0 : s.h + 1 };
}
const check = (s, w) => attacked(s.b, s.b.indexOf(w ? 'K' : 'k'), !w);
const moves = (s, takes) => pseudo(s, takes).filter((m) => !check(play(s, m), s.w));
const key = (s) => s.b.join('') + s.w + s.c + s.e;
const bare = (s) => { const r = s.b.filter((p) => p !== '.' && p.toLowerCase() !== 'k'); return !r.length || (r.length === 1 && 'nb'.includes(r[0].toLowerCase())); };

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
function evaluate(s) {
  let v = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (p === '.') continue;
    const w = white(p), t = p.toLowerCase(), x = i % 8, y = w ? 7 - (i >> 3) : i >> 3, mid = 3.5 - Math.abs(x - 3.5) + 3.5 - Math.abs(y - 3.5);
    v += (w ? 1 : -1) * (VAL[t] + (t === 'p' ? y * y * 1.6 + (x > 1 && x < 6 ? y * 4 : 0) : t === 'n' ? mid * 7 : t === 'b' ? mid * 4 + (y ? 8 : 0) : t === 'q' ? mid : t === 'k' ? (y ? -14 * y : Math.abs(x - 3.5) * 8) : 0));
  }
  return s.w ? v : -v;
}
/** Komputer: poziom 1-3. Poziom 1 patrzy ruch naprzód i czasem się myli. */
function think(s, level, ms = 700) {
  const end = Date.now() + ms, root = moves(s);
  const order = (l, q) => l.sort((a, b) => (b.x !== undefined ? VAL[q.b[b.x].toLowerCase()] * 10 - VAL[q.b[b.f].toLowerCase()] : 0) - (a.x !== undefined ? VAL[q.b[a.x].toLowerCase()] * 10 - VAL[q.b[a.f].toLowerCase()] : 0));
  function quiet(q, a, b, d) {
    const v = evaluate(q);
    if (v >= b || d > 5) return v;
    a = Math.max(a, v);
    for (const m of order(pseudo(q, true), q)) { if (m.x !== undefined && q.b[m.x].toLowerCase() === 'k') return 50000; const n = -quiet(play(q, m), -b, -a, d + 1); if (n >= b) return n; if (n > a) a = n; }
    return a;
  }
  let stop = false;
  function search(q, d, a, b, ply) {
    if (Date.now() > end) { stop = true; return 0; }
    if (!d) return quiet(q, a, b, 0);
    let any = false;
    for (const m of order(pseudo(q), q)) {
      const n = play(q, m);
      if (check(n, q.w)) continue;
      any = true;
      const v = -search(n, d - 1, -b, -a, ply + 1);
      if (stop) return 0;
      if (v >= b) return v;
      if (v > a) a = v;
    }
    return any ? a : check(q, q.w) ? -40000 + ply : 0;
  }
  let best = root[Math.floor(Math.random() * root.length)];
  if (level === 1 && Math.random() < 0.25) return best;
  const list = root.map((m) => ({ m, v: 0 }));
  for (let d = 1; d <= (level === 1 ? 1 : level === 2 ? 2 : 6); d++) {
    let a = -1e6;
    const got = [];
    for (const r of list) {
      const v = -search(play(s, r.m), d - 1, -1e6, 40 - a, 1) + (level < 3 ? Math.random() * 30 : Math.random() * 6);
      if (stop) break;
      got.push({ m: r.m, v });
      if (v > a) a = v;
    }
    if (stop && !got.length) break;
    got.sort((p, q) => q.v - p.v);
    best = got[0].m;
    if (stop) break;
    list.sort((p, q) => got.find((x) => x.m === q.m).v - got.find((x) => x.m === p.m).v);
  }
  return best;
}
module.exports = { start, fen, moves, play, check, key, bare, think };
