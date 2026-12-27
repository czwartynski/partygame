'use strict';
const { Game } = require('../base');

/** Wspólna część szachów i warcabów: dwa miejsca, zegary, komputer, poddanie. */
class Plansza extends Game {
  begin() {
    const all = this.ctx.players(), humans = all.filter((p) => !p.bot), bots = all.filter((p) => p.bot), m = this.ctx.memory;
    m.kolej = (m.kolej || 0) + 1;
    // Przy większej grupie co partię gra kto inny; reszta kibicuje.
    const turn = humans.slice((m.kolej - 1) % humans.length).concat(humans.slice(0, (m.kolej - 1) % humans.length));
    const pair = this.ctx.opts.rywal === 'bot' || humans.length < 2 ? [turn[0], bots[0]] : [turn[0], turn[1]];
    if (m.kolej % 2 === 0) pair.reverse();
    this.ids = pair.map((p) => p.id); // [białe, czarne]
    this.s = this.R.start();
    this.left = this.ctx.opts.czas ? [this.ctx.opts.czas * 60000, this.ctx.opts.czas * 60000] : null;
    this.last = null; this.ply = 0; this.seen = {}; this.taken = []; this.res = null; this.draw = null;
    this.turn();
  }
  who() { return this.s.w ? 0 : 1; }
  turn() {
    this.list = this.R.moves(this.s);
    this.at = this.ctx.now();
    const end = this.ending(), i = this.who();
    if (end) return this.end(end[0], end[1]);
    if (this.left) this.setClock(this.left[i], () => this.end(1 - i, 'koniec czasu')); else this.clearClock();
    if (this.isBot(this.ids[i])) {
      const ply = this.ply;
      this.ctx.after(700 + Math.random() * 900, () => { if (this.ply === ply && !this.res) this.move(this.R.think(this.s, this.ctx.opts.poziom)); });
    }
    this.ctx.update();
  }
  move(m) {
    if (this.left) this.left[this.who()] = Math.max(1000, this.left[this.who()] - (this.ctx.now() - this.at) + (this.ctx.opts.czas > 3 ? 3000 : 2000));
    const x = m.x === undefined ? [] : [].concat(m.x);
    for (const q of x) this.taken.push(this.s.b[q]);
    this.last = { f: m.f, t: m.t, path: m.path || [m.t], x, rook: m.rook || null, n: ++this.ply };
    this.s = this.R.play(this.s, m);
    this.draw = null;
    this.ctx.event(x.length ? 'chip' : 'card');
    this.turn();
  }
  end(win, why) {
    this.res = { win, why };
    this.ctx.event(win === null ? 'bust' : 'win');
    this.setClock(5000, () => {
      const w = win === null ? 0 : win, row = (i, t) => ({ id: this.ids[i], text: t });
      this.ctx.over([row(w, win === null ? 'remis: ' + why : why), row(1 - w, win === null ? 'remis' : 'przegrana')].filter((r) => this.ctx.player(r.id)));
    });
    this.ctx.update();
  }
  onAction(id, a) {
    const i = this.ids.indexOf(id);
    if (i < 0 || this.res) return;
    if (a.k === 'm' && i === this.who() && a.n === this.ply && this.list[a.i]) return this.move(this.list[a.i]);
    if (a.k === 'giveup') return this.end(1 - i, 'poddanie partii');
    if (a.k === 'draw') {
      if (this.draw === 1 - i) return this.end(null, 'za zgodą obu stron');
      if (this.isBot(this.ids[1 - i])) return this.ctx.toast(id, 'Komputer nie zgadza się na remis.');
      this.draw = i;
      this.ctx.toast(this.ids[1 - i], 'Przeciwnik proponuje remis.');
      this.ctx.update();
    }
  }
  onLeave(id) { const i = this.ids.indexOf(id); if (i >= 0 && !this.res) this.end(1 - i, 'przeciwnik wyszedł'); }
  common() { const i = this.who(); return { ids: this.ids, b: this.s.b.join(''), turn: i, last: this.last, ply: this.ply, res: this.res, check: this.R.check ? this.R.check(this.s, this.s.w) : false, taken: this.taken.join(''), left: this.left, clock: this.left && !this.res ? this.clockView() : null }; }
  tvView() { return this.common(); }
  padView(id) {
    const i = this.ids.indexOf(id);
    return Object.assign(this.common(), { me: i, draw: this.draw !== null && this.draw === 1 - i, moves: i === this.who() && !this.res ? this.list.map((m) => [m.f, m.t, m.p || '']) : [] });
  }
}
Plansza.opts = [
  { k: 'rywal', name: 'Przeciwnik', def: 0, values: [['osoba', 'Człowiek'], ['bot', 'Komputer']] },
  { k: 'poziom', name: 'Poziom komputera', def: 1, values: [[1, 'Łatwy'], [2, 'Średni'], [3, 'Trudny']] },
  { k: 'czas', name: 'Czas na gracza', def: 0, values: [[0, 'Bez limitu'], [3, '3 min'], [5, '5 min'], [10, '10 min']] },
];
Plansza.fill = (n, opts, bot) => (opts.rywal === 'bot' && !bot ? n + 1 : 2);
module.exports = Plansza;
