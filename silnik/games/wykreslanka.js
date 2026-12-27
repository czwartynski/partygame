'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const THEMES = require('../data/wykreslanka');
const R = () => Math.random(), int = (n) => Math.floor(R() * n), FILL = 'AAAIIIOOEEEZZNNRRWWSSCCTTKKYYDDPPMMUUJJLLŁBGHĄĘŻŚĆÓF';
const DIRS = { latwe: [[1, 0], [0, 1]], srednie: [[1, 0], [0, 1], [1, 1], [1, -1]], trudne: [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]] };
const N = 11, COUNT = 9, ROUNDS = 3;

/** Układa słowa na planszy n×n. Zwraca litery i położenia albo null, gdy się nie mieszczą. */
function layout(words, dirs, n = N) {
  const g = Array(n * n).fill(null), out = [];
  for (const w of words.slice().sort((a, b) => b.length - a.length)) {
    const spots = []; for (const [dx, dy] of dirs) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1); if (ex < 0 || ey < 0 || ex >= n || ey >= n) continue;
      let ok = true, cross = 0; for (let i = 0; i < w.length && ok; i++) { const c = g[(y + dy * i) * n + x + dx * i]; if (c === w[i]) cross++; else if (c) ok = false; } if (ok && cross < w.length) spots.push([x, y, ex, ey, dx, dy, cross]);
    }
    if (!spots.length) return null;
    const best = spots.filter((s) => s[6] > 0), s = best.length && R() < 0.6 ? best[int(best.length)] : spots[int(spots.length)];
    for (let i = 0; i < w.length; i++) g[(s[1] + s[5] * i) * n + s[0] + s[4] * i] = w[i]; out.push({ w, a: [s[0], s[1]], b: [s[2], s[3]] });
  }
  return { grid: g.map((c) => c || FILL[int(FILL.length)]).join(''), words: out };
}

class Wykreslanka extends Game {
  begin() { this.round = 0; this.score = new Map(this.ctx.players().map((p) => [p.id, 0])); this.next(); }
  next() {
    this.round++; if (this.round > ROUNDS) return this.finish();
    const was = this.ctx.memory.wykreslanka || (this.ctx.memory.wykreslanka = []); let list = THEMES.filter((t) => !was.includes(t[0])); if (!list.length) { was.length = 0; list = THEMES; }
    const t = list[int(list.length)], dirs = DIRS[this.ctx.opts.poziom] || DIRS.srednie; was.push(t[0]); this.theme = t[0]; let made = null;
    while (!made) made = layout(shuffle(t[1].split(' ').filter((w) => w.length <= N)).slice(0, COUNT).concat(t[2]), dirs);
    this.grid = made.grid; this.words = shuffle(made.words).map((w) => Object.assign(w, { by: null, secret: w.w === t[2] })); this.wait = new Map(); this.last = null;
    this.phase = 'play'; this.ctx.event('go'); this.setClock(this.ctx.opts.czas * 1000, () => this.show()); this.bots(this.round); this.ctx.update();
  }
  bots(no) {
    for (const p of this.ctx.players()) if (this.isBot(p.id)) {
      const go = () => this.ctx.after(9000 + R() * 17000, () => { if (this.round !== no || this.phase !== 'play' || !this.score.has(p.id)) return; const l = this.words.filter((w) => !w.by && (!w.secret || R() < 0.2)); if (l.length) this.hit(p.id, l[int(l.length)]); go(); }); go();
    }
  }
  read(a, b) {
    const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]), lx = Math.abs(b[0] - a[0]), ly = Math.abs(b[1] - a[1]); if (lx && ly && lx !== ly) return '';
    let s = ''; for (let i = 0; i <= Math.max(lx, ly); i++) s += this.grid[(a[1] + dy * i) * N + a[0] + dx * i]; return s;
  }
  onAction(id, a) {
    if (this.phase !== 'play' || a.k !== 'w' || !this.score.has(id)) return;
    const ok = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v < N); if (!ok(a.a) || !ok(a.b)) return;
    const now = this.ctx.now(); if ((this.wait.get(id) || 0) > now) return; // seria strzałów na oślep niczego nie da
    const s = this.read(a.a, a.b), r = [...s].reverse().join(''), w = this.words.find((x) => !x.by && (x.w === s || x.w === r));
    if (!w) { this.wait.set(id, now + 500); return; } w.a = a.a; w.b = a.b; this.hit(id, w);
  }
  hit(id, w) {
    w.by = id; const n = w.w.length * (w.secret ? 2 : 1); this.score.set(id, this.score.get(id) + n); this.last = { id, w: w.w, n, secret: w.secret }; this.ctx.event(w.secret ? 'win' : 'coins');
    if (this.words.every((x) => x.by)) return this.show(); this.ctx.update();
  }
  show() { this.phase = 'show'; this.clearClock(); this.ctx.event('ready'); this.setClock(8000, () => this.next()); this.ctx.update(); }
  finish() { const l = [...this.score.keys()].filter((id) => this.ctx.player(id)).sort((a, b) => this.score.get(b) - this.score.get(a)); this.ctx.over(l.map((id) => ({ id, text: `${this.score.get(id)} pkt` }))); }
  onLeave(id) { this.score.delete(id); this.ctx.update(); }

  tvView() {
    const end = this.phase === 'show';
    return { phase: this.phase, round: this.round, rounds: ROUNDS, theme: this.theme, n: N, grid: this.grid, last: this.last, clock: this.clockView(), left: this.words.filter((w) => !w.by).length,
      words: this.words.map((w) => { const seen = w.by || end; return { w: w.secret && !seen ? null : w.w, len: w.w.length, by: w.by, secret: w.secret, a: seen ? w.a : null, b: seen ? w.b : null }; }), seats: [...this.score].map(([id, score]) => ({ id, score })) };
  }
  padView(id) { return Object.assign(this.tvView(), { me: this.score.has(id) ? this.score.get(id) : null }); }
}
Wykreslanka.layout = layout;
Wykreslanka.meta = { id: 'wykreslanka', cat: 'Familijne', order: 3.6, name: 'Wykreślanka', tag: 'Kto pierwszy znajdzie słowo, ten zgarnia punkty', min: 1, opts: [{ k: 'czas', name: 'Czas na planszę', def: 1, values: [[60, '1 min'], [120, '2 min'], [180, '3 min']] }, { k: 'poziom', name: 'Trudność', def: 1, values: [['latwe', 'łatwa'], ['srednie', 'średnia (na skos)'], ['trudne', 'trudna (też wspak)']] }] };
module.exports = Wykreslanka;
