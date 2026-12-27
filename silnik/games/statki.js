'use strict';
const { Game } = require('../base');
const R = (n) => Math.floor(Math.random() * n);

const cellsOf = (s) => Array.from({ length: s.len }, (_, k) => (s.v ? [s.x, s.y + k] : [s.x + k, s.y]));

/** Statek mieści się i nie dotyka innych, nawet rogiem. */
function fits(ship, others, size) {
  const c = cellsOf(ship);
  if (!c.every(([x, y]) => x >= 0 && y >= 0 && x < size && y < size)) return false;
  return !others.some((o) => cellsOf(o).some(([a, b]) => c.some(([x, y]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2)));
}
function randomFleet(size, lens) {
  for (;;) {
    const f = [];
    for (const len of lens) {
      for (let t = 0; t < 200; t++) {
        const s = { len, x: R(size), y: R(size), v: Math.random() < 0.5 };
        if (fits(s, f, size)) { f.push(s); break; }
      }
    }
    if (f.length === lens.length) return f;
  }
}

class Statki extends Game {
  begin() {
    const ps = this.ctx.players();
    // We dwoje klasycznie; w większym gronie mniejsze plansze, żeby gra nie trwała wieczność.
    this.size = ps.length > 2 ? 8 : 10;
    const lens = ps.length > 2 ? [4, 3, 2, 2, 1, 1] : [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
    this.boards = ps.map((p) => ({ id: p.id, ships: randomFleet(this.size, lens), shots: new Array(this.size * this.size).fill('.'), ready: p.bot, dead: false, fired: 0, hits: 0 }));
    this.phase = 'place';
    this.turn = -1;
    this.last = null;
    this.deadOrder = [];
    this.setClock(120000, () => this.startPlay());
    this.ctx.update();
  }

  startPlay() {
    this.phase = 'play';
    this.turn = R(this.boards.length);
    this.advance(); // omija graczy, którzy wyszli przy ustawianiu
    this.arm();
    this.ctx.update();
  }

  arm() {
    const b = this.boards[this.turn];
    const auto = () => { const t = this.pick(b); this.fire(b, t.to, t.x, t.y); };
    if (this.isBot(b.id)) this.setClock(1300 + R(700), auto);
    else this.setClock(this.ctx.online(b.id) ? 45000 : 5000, auto);
  }

  advance() {
    const n = this.boards.length;
    do { this.turn = (this.turn + 1) % n; } while (this.boards[this.turn].dead);
  }

  fire(me, toId, x, y) {
    if (this.phase !== 'play' || this.boards[this.turn] !== me) return;
    const to = this.boards.find((b) => b.id === toId);
    const N = this.size;
    if (!to || to === me || to.dead || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= N || y >= N) return;
    if (to.shots[y * N + x] !== '.') return;
    me.fired++;
    const ship = to.ships.find((s) => cellsOf(s).some(([a, b]) => a === x && b === y));
    let r = 'o';
    if (!ship) to.shots[y * N + x] = 'o';
    else {
      me.hits++;
      to.shots[y * N + x] = 'x';
      r = 'x';
      const cs = cellsOf(ship);
      if (cs.every(([a, b]) => to.shots[b * N + a] === 'x')) {
        r = '#';
        for (const [a, b] of cs) {
          to.shots[b * N + a] = '#';
          for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) {
            const p = a + dx, q = b + dy;
            if (p >= 0 && q >= 0 && p < N && q < N && to.shots[q * N + p] === '.') to.shots[q * N + p] = 'o';
          }
        }
        if (to.ships.every((s) => { const [a, b] = cellsOf(s)[0]; return to.shots[b * N + a] === '#'; })) this.kill(to);
      }
    }
    this.last = { by: me.id, to: to.id, x, y, r, dead: to.dead };
    this.ctx.event(r === 'o' ? 'splash' : r === 'x' ? 'boom' : 'sunk');
    if (this.checkEnd()) return;
    if (r === 'o') this.advance(); // kto trafił, strzela dalej
    this.arm();
    this.ctx.update();
  }

  kill(b) { b.dead = true; this.deadOrder.unshift(b.id); }

  checkEnd() {
    const alive = this.boards.filter((b) => !b.dead);
    if (alive.length > 1) return false;
    this.phase = 'end';
    this.turn = -1;
    this.clearClock();
    this.ctx.update();
    this.ctx.after(3500, () => this.ctx.over(alive.map((b) => b.id).concat(this.deadOrder).filter((id) => this.ctx.player(id)).map((id) => {
      const b = this.boards.find((q) => q.id === id);
      return { id, text: `celność ${b.fired ? Math.round((100 * b.hits) / b.fired) : 0}%` };
    })));
    return true;
  }

  /** Strzał bota: dobija trafione, a szuka szachownicą. Widzi tylko to, co wszyscy. */
  pick(me) {
    const N = this.size;
    const foes = this.boards.filter((b) => b !== me && !b.dead);
    const at = (b, x, y) => (x < 0 || y < 0 || x >= N || y >= N ? null : b.shots[y * N + x]);
    const wounded = foes.filter((b) => b.shots.includes('x'));
    if (wounded.length) {
      const b = wounded[R(wounded.length)];
      const hits = [];
      b.shots.forEach((c, i) => { if (c === 'x') hits.push([i % N, Math.floor(i / N)]); });
      const line = hits.length > 1 ? (hits[0][0] === hits[1][0] ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) : [[0, 1], [0, -1], [1, 0], [-1, 0]];
      const c = [];
      for (const [x, y] of hits) for (const [dx, dy] of line) if (at(b, x + dx, y + dy) === '.') c.push([x + dx, y + dy]);
      if (c.length) { const [x, y] = c[R(c.length)]; return { to: b.id, x, y }; }
    }
    const b = foes[R(foes.length)];
    let c = [];
    b.shots.forEach((v, i) => { if (v === '.') c.push([i % N, Math.floor(i / N)]); });
    const even = c.filter(([x, y]) => (x + y) % 2 === 0);
    if (even.length > 4) c = even;
    const [x, y] = c[R(c.length)];
    return { to: b.id, x, y };
  }

  onAction(id, a) {
    const b = this.boards.find((q) => q.id === id);
    if (!b) return;
    if (this.phase === 'place' && !b.ready) {
      if (a.k === 'rand') b.ships = randomFleet(this.size, b.ships.map((s) => s.len));
      else if (a.k === 'move') {
        const s = b.ships[a.i];
        if (!Number.isInteger(a.i) || !s || !Number.isInteger(a.x) || !Number.isInteger(a.y)) return;
        const moved = { len: s.len, v: !!a.v, x: Math.min(a.x, this.size - (a.v ? 1 : s.len)), y: Math.min(a.y, this.size - (a.v ? s.len : 1)) };
        if (!fits(moved, b.ships.filter((q) => q !== s), this.size)) return this.ctx.toast(id, 'Tu się nie zmieści: statki nie mogą się stykać.');
        b.ships[a.i] = moved;
      } else if (a.k === 'ready') { b.ready = true; if (this.boards.every((q) => q.ready || !this.ctx.online(q.id))) return this.startPlay(); }
      this.ctx.update();
    } else if (a.k === 'fire') this.fire(b, a.to, a.x, a.y);
  }

  onDrop() { if (this.phase === 'place' && this.boards.every((q) => q.ready || !this.ctx.online(q.id)) && this.boards.some((q) => q.ready && !this.isBot(q.id))) this.startPlay(); }

  onLeave(id) {
    const i = this.boards.findIndex((q) => q.id === id);
    if (i < 0 || this.boards[i].dead || this.phase === 'end') return;
    this.kill(this.boards[i]);
    this.boards[i].ready = true;
    if (this.checkEnd()) return;
    if (this.phase === 'place') { if (this.boards.every((q) => q.ready)) this.startPlay(); }
    else if (this.turn === i) { this.advance(); this.arm(); }
  }

  boardView(b) {
    const left = b.ships.filter((s) => { const [x, y] = cellsOf(s)[0]; return b.shots[y * this.size + x] !== '#'; }).length;
    return { id: b.id, shots: b.shots.join(''), ready: b.ready, dead: b.dead, left, ships: this.phase === 'end' ? b.ships : null };
  }
  common() { return { phase: this.phase, size: this.size, turn: this.turn < 0 ? null : this.boards[this.turn].id, last: this.last, boards: this.boards.map((b) => this.boardView(b)), clock: this.clockView() }; }
  tvView() { return this.common(); }
  padView(id) { const b = this.boards.find((q) => q.id === id); return Object.assign(this.common(), { fleet: b ? b.ships : null }); }
}
Statki.meta = { id: 'statki', cat: 'Łamigówki', order: 3, name: 'Statki', tag: 'We dwoje albo każdy na każdego', min: 2 };
Object.assign(Statki, { fits, randomFleet, cellsOf });
module.exports = Statki;
