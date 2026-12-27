'use strict';
const { Game } = require('../base');

/* Pionek: -1 w bazie, 0-39 droga liczona od własnego startu, 40-43 domek. */
class Chinczyk extends Game {
  begin() {
    const n = this.ctx.opts.osoby, all = this.ctx.players(), m = this.ctx.memory, humans = all.filter((p) => !p.bot), k = (m.chin = (m.chin || 0) + 1) - 1;
    const order = humans.slice(k % humans.length).concat(humans.slice(0, k % humans.length), all.filter((p) => p.bot)).slice(0, n);
    const side = order.length === 2 ? [0, 2] : [0, 1, 2, 3]; // we dwoje siedzimy naprzeciwko
    this.seats = order.map((p, i) => ({ id: p.id, side: side[i], p: [-1, -1, -1, -1], place: 0 }));
    this.cur = Math.floor(Math.random() * this.seats.length);
    this.done = 0; this.n = 0; this.last = null; this.dice = 0; this.roll6 = 0;
    this.ready();
  }
  seat() { return this.seats[this.cur]; }
  field(s, v) { return v < 0 || v > 39 ? -1 : (v + s.side * 10) % 40; }
  ready(tries) {
    const s = this.seat();
    this.phase = 'roll';
    this.tries = tries || (s.p.every((v) => v < 0 || v > 39) ? 3 : 1);
    this.moves = [];
    const n = ++this.n;
    this.setClock(this.isBot(s.id) ? 900 + Math.random() * 500 : this.ctx.online(s.id) ? 20000 : 1500, () => { if (this.n === n) this.roll(); });
    this.ctx.update();
  }
  can(s, i) {
    const v = s.p[i], to = v < 0 ? (this.dice === 6 ? 0 : -9) : v + this.dice;
    return to >= 0 && to < 44 && !s.p.includes(to) ? to : -9;
  }
  roll() {
    const s = this.seat();
    this.dice = 1 + Math.floor(Math.random() * 6);
    this.phase = 'move';
    this.moves = [0, 1, 2, 3].filter((i) => this.can(s, i) >= 0);
    this.ctx.event('card');
    const n = ++this.n, go = (ms, fn) => this.setClock(ms, () => { if (this.n === n) fn(); });
    if (!this.moves.length) go(1500, () => (this.dice !== 6 && this.tries > 1 ? this.ready(this.tries - 1) : this.dice === 6 ? this.ready() : this.next()));
    else if (this.moves.length === 1 || new Set(this.moves.map((i) => s.p[i])).size === 1) go(1300, () => this.move(this.moves[0]));
    else if (this.isBot(s.id) || !this.ctx.online(s.id)) go(1400, () => this.move(this.best(s)));
    else go(20000, () => this.move(this.best(s)));
    this.ctx.update();
  }
  best(s) {
    const danger = (f, v) => (v > 39 ? 0 : this.seats.reduce((d, o) => d + (o === s ? 0 : o.p.filter((q) => { const g = this.field(o, q); return g >= 0 && f !== g && (f - g + 40) % 40 <= 6; }).length), 0));
    const rate = (i) => { const to = this.can(s, i), f = this.field(s, to), old = this.field(s, s.p[i]); return (this.victim(s, f) ? 50 : 0) + (to > 39 ? 30 : 0) + (s.p[i] < 0 ? 25 : 0) + to * 0.3 - (f >= 0 ? danger(f, to) * 9 : 0) + (old >= 0 ? danger(old, s.p[i]) * 9 : 0) + Math.random() * 4; };
    return this.moves.slice().sort((a, b) => rate(b) - rate(a))[0];
  }
  victim(s, f) { if (f < 0) return null; for (const o of this.seats) if (o !== s) { const i = o.p.findIndex((v) => this.field(o, v) === f); if (i >= 0) return [o, i]; } return null; }
  move(i) {
    const s = this.seat(), from = s.p[i], to = this.can(s, i), hit = this.victim(s, this.field(s, to));
    s.p[i] = to;
    if (hit) hit[0].p[hit[1]] = -1;
    this.last = { n: ++this.n, side: s.side, i, from, to, hit: hit ? { side: hit[0].side, i: hit[1] } : null };
    this.ctx.event(hit ? 'boom' : to > 39 ? 'coins' : 'chip');
    this.moves = [];
    this.phase = 'go';
    if (s.p.every((v) => v > 39)) {
      s.place = ++this.done;
      this.ctx.event('win');
      const left = this.seats.filter((x) => !x.place);
      if (left.length < 2 || !left.some((x) => !this.isBot(x.id))) return this.setClock(2500, () => this.finish());
    }
    const n = this.n;
    this.setClock(700 + (from < 0 ? 1 : to - from) * 170 + (hit ? 500 : 0), () => { if (this.n === n) { if (this.dice === 6 && !s.place) this.ready(1); else this.next(); } });
    this.ctx.update();
  }
  next() { if (!this.seats.some((s) => !s.place)) return this.finish(); do this.cur = (this.cur + 1) % this.seats.length; while (this.seat().place); this.ready(); }
  finish() {
    const go = (s) => s.p.reduce((a, v) => a + Math.max(0, v + 1), 0);
    this.ctx.over(this.seats.slice().sort((a, b) => (a.place || 9) - (b.place || 9) || go(b) - go(a)).filter((s) => this.ctx.player(s.id)).map((s) => ({ id: s.id, text: `w domku: ${s.p.filter((v) => v > 39).length} z 4` })));
  }
  onAction(id, a) {
    if (this.seat().id !== id) return;
    if (a.k === 'roll' && this.phase === 'roll') this.roll();
    else if (a.k === 'm' && this.phase === 'move' && this.moves.includes(a.i)) this.move(a.i);
  }
  onLeave(id) {
    const i = this.seats.findIndex((s) => s.id === id);
    if (i < 0) return;
    const was = this.cur === i;
    this.seats.splice(i, 1);
    if (this.cur > i) this.cur--;
    if (this.seats.filter((s) => !s.place).length < 2) return this.finish();
    if (was) { this.cur = (i - 1 + this.seats.length) % this.seats.length; this.next(); }
  }
  common() { const s = this.seat(); return { phase: this.phase, cur: s ? s.id : null, dice: this.dice, tries: this.tries, n: this.n, last: this.last, moves: this.moves, seats: this.seats.map((x) => ({ id: x.id, side: x.side, p: x.p.slice(), place: x.place })), clock: this.clockView() }; }
  tvView() { return this.common(); }
  padView(id) { return Object.assign(this.common(), { mine: this.seats.length > 0 && this.seat().id === id, playing: this.seats.some((s) => s.id === id) }); }
}
Chinczyk.fill = (n, o) => o.osoby;
Chinczyk.meta = { id: 'chinczyk', cat: 'Planszowe', order: 12, name: 'Chińczyk', tag: 'Dla dwojga, trojga lub czworga', min: 2, opts: [{ k: 'osoby', name: 'Ile osób gra', def: 2, values: [[2, '2'], [3, '3'], [4, '4']] }] };
module.exports = Chinczyk;
