'use strict';
/* Warcaby 8x8: bicie obowiązkowe i najdłuższe, pionki biją też do tyłu, damki chodzą dowolnie daleko. w/W - białe, b/B - czarne. */
const white = (p) => p === 'w' || p === 'W', DIR = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
function start() {
  const b = Array(64).fill('.');
  for (let i = 0; i < 64; i++) if ((i % 8 + (i >> 3)) % 2) { if (i < 24) b[i] = 'b'; else if (i > 39) b[i] = 'w'; }
  return { b, w: true, h: 0 };
}
const ok = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
function jumps(b, i, w) {
  const out = [], king = b[i] === 'W' || b[i] === 'B', from = i;
  (function go(at, path, taken) {
    let any = false;
    const x = at % 8, y = at >> 3;
    for (const [dx, dy] of DIR) {
      let u = x + dx, v = y + dy;
      const empty = (q) => b[q] === '.' || q === from;
      if (king) while (ok(u, v) && empty(v * 8 + u)) { u += dx; v += dy; }
      if (!ok(u, v)) continue;
      const foe = v * 8 + u;
      if (empty(foe) || white(b[foe]) === w || taken.includes(foe)) continue;
      u += dx; v += dy;
      while (ok(u, v) && empty(v * 8 + u)) { any = true; go(v * 8 + u, path.concat(v * 8 + u), taken.concat(foe)); if (!king) break; u += dx; v += dy; }
    }
    if (!any && taken.length) out.push({ f: from, t: at, path, x: taken });
  })(i, [], []);
  return out;
}
function moves(s) {
  let best = 0, take = [];
  const quiet = [];
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (p === '.' || white(p) !== s.w) continue;
    for (const j of jumps(s.b, i, s.w)) { if (j.x.length > best) { best = j.x.length; take = []; } if (j.x.length === best) take.push(j); }
    if (best) continue;
    const king = p === 'W' || p === 'B';
    for (const [dx, dy] of DIR) {
      if (!king && dy !== (s.w ? -1 : 1)) continue;
      let u = i % 8 + dx, v = (i >> 3) + dy;
      while (ok(u, v) && s.b[v * 8 + u] === '.') { quiet.push({ f: i, t: v * 8 + u, path: [v * 8 + u], x: [] }); if (!king) break; u += dx; v += dy; }
    }
  }
  return best ? take : quiet;
}
function play(s, m) {
  const b = s.b.slice(), p = b[m.f];
  for (const x of m.x) b[x] = '.';
  b[m.f] = '.';
  b[m.t] = p === 'w' && m.t < 8 ? 'W' : p === 'b' && m.t > 55 ? 'B' : p;
  return { b, w: !s.w, h: m.x.length || p === 'w' || p === 'b' ? 0 : s.h + 1 };
}
function evaluate(s) {
  let v = 0;
  for (let i = 0; i < 64; i++) { const p = s.b[i]; if (p === '.') continue; const w = white(p), y = w ? 7 - (i >> 3) : i >> 3; v += (w ? 1 : -1) * (p === 'W' || p === 'B' ? 320 : 100 + y * 5 + (y === 0 ? 10 : 0)); }
  return s.w ? v : -v;
}
function think(s, level, ms = 600) {
  const end = Date.now() + ms;
  let stop = false;
  function search(q, d, a, b) {
    if (Date.now() > end) { stop = true; return 0; }
    const l = moves(q);
    if (!l.length) return -30000 - d;
    if (d <= 0 && !l[0].x.length) return evaluate(q);
    for (const m of l) { const v = -search(play(q, m), d - 1, -b, -a); if (stop) return 0; if (v >= b) return v; if (v > a) a = v; }
    return a;
  }
  const root = moves(s);
  let best = root[Math.floor(Math.random() * root.length)];
  if (root.length === 1 || (level === 1 && Math.random() < 0.3)) return best;
  for (let d = 0; d <= [0, 1, 3, 9][level]; d++) {
    let a = -1e6, pick = null;
    for (const m of root) { const v = -search(play(s, m), d, -1e6, 20 - a) + Math.random() * (level < 3 ? 14 : 3); if (stop) break; if (v > a) { a = v; pick = m; } }
    if (stop) break;
    best = pick;
  }
  return best;
}
module.exports = { start, moves, play, think, white };
