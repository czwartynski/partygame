'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const HASLA = require('../data/hasla');
const OPOWIEDZ = require('../data/czolko');

const KIM = ['Znane osoby', 'Łatwe (dla dzieci)'], RZECZ = ['Znane miejsca', 'Filmy i bajki', 'Trudniejsze rzeczy'];
const RULES = { kim: ['Kim jestem?', 'Zadawajcie pytania, na które można odpowiedzieć „tak” albo „nie”.', 'Odpowiadaj tylko „tak” lub „nie”. Możesz robić miny.'], opowiedz: ['Opowieść', 'Słuchajcie historii i zgadujcie, o czym jest.', 'Opowiadaj albo odgrywaj, ale nie używaj słów z hasła.'] };

class Czolko extends Game {
  begin() {
    this.score = new Map(this.ctx.players().filter((p) => !p.bot).map((p) => [p.id, 0]));
    this.seen = this.ctx.memory.czolko || (this.ctx.memory.czolko = new Set());
    this.queue = []; for (let i = 0; i < this.ctx.opts.rundy; i++) this.queue.push(...shuffle([...this.score.keys()]));
    this.total = this.queue.length; this.turn = 0;
    this.next();
  }
  word() {
    const list = this.mode === 'kim' ? HASLA[KIM[0]] : Math.random() < 0.65 ? OPOWIEDZ : HASLA[shuffle(RZECZ.slice())[0]];
    let free = list.filter((w) => !this.seen.has(w));
    if (!free.length) { list.forEach((w) => this.seen.delete(w)); free = list; }
    const w = free[Math.floor(Math.random() * free.length)]; this.seen.add(w); return w;
  }
  next() {
    while (this.queue.length && !this.ctx.online(this.queue[0])) { this.queue.shift(); this.total--; }
    if (!this.queue.length || [...this.score.keys()].filter((id) => this.ctx.online(id)).length < 2) return this.finish();
    this.hero = this.queue.shift(); this.turn++; this.done = []; this.skips = 2; this.last = null;
    const m = this.ctx.opts.tryb; this.mode = m === 'mix' ? (this.turn % 2 ? 'kim' : 'opowiedz') : m;
    this.secret = this.word(); this.phase = 'ready';
    this.setClock(12000, () => this.go()); this.ctx.event('ready'); this.ctx.update();
  }
  go() { this.phase = 'play'; this.setClock(this.ctx.opts.czas * 1000, () => this.end()); this.ctx.event('go'); this.ctx.update(); }
  end() { this.phase = 'end'; this.last = null; this.setClock(7000, () => this.next()); this.ctx.event(this.done.some((d) => d.id) ? 'win' : 'bust'); this.ctx.update(); }
  finish() { this.ctx.over([...this.score.entries()].filter(([id]) => this.ctx.player(id)).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, text: `${n} pkt` }))); }
  onAction(id, a) {
    if (id !== this.hero) return;
    if (this.phase === 'ready' && a.k === 'go') return this.go();
    if (this.phase !== 'play') return;
    if (a.k === 'hit' && a.id !== id && this.score.has(a.id)) {
      this.score.set(a.id, this.score.get(a.id) + 3); this.score.set(id, this.score.get(id) + 2);
      this.done.push({ w: this.secret, id: a.id }); this.last = { w: this.secret, id: a.id }; this.ctx.event('coins');
    } else if (a.k === 'skip' && this.skips > 0) { this.skips--; this.done.push({ w: this.secret, id: null }); this.last = { w: this.secret, id: null }; this.ctx.event('card'); } else return;
    this.secret = this.word(); this.ctx.update();
  }
  stop(id) { if (id === this.hero && this.phase !== 'end') this.end(); }
  onDrop(id) { const t = this.turn; this.ctx.after(12000, () => { if (this.turn === t && !this.ctx.online(id)) this.stop(id); }); }
  onLeave(id) { this.score.delete(id); const n = this.queue.length; this.queue = this.queue.filter((x) => x !== id); this.total -= n - this.queue.length; this.stop(id); this.ctx.update(); }
  common() { return { phase: this.phase, turn: this.turn, turns: this.total, hero: this.hero, mode: RULES[this.mode][0], hint: RULES[this.mode][1], clock: this.clockView(), last: this.last, done: this.phase === 'end' ? this.done : null, count: this.done.filter((d) => d.id).length, seats: [...this.score].map(([id, score]) => ({ id, score })) }; }
  tvView() { return this.common(); }
  padView(id) { const mine = id === this.hero; return Object.assign(this.common(), { mine, me: this.score.get(id), secret: mine && this.phase !== 'end' ? this.secret : null, tip: mine ? RULES[this.mode][2] : null, skips: mine ? this.skips : 0 }); }
}
Czolko.meta = { id: 'czolko', cat: 'Familijne', order: 4.2, name: 'Czółko', tag: 'Tylko Ty wiesz, kim jesteś', min: 2, people: 2,
  opts: [
    { k: 'tryb', name: 'Rodzaj haseł', def: 0, values: [['mix', 'Na zmianę'], ['kim', 'Kim jestem?'], ['opowiedz', 'Opowieści']] },
    { k: 'czas', name: 'Czas na osobę', def: 1, values: [[60, '60 s'], [90, '90 s'], [120, '2 min'], [180, '3 min']] },
    { k: 'rundy', name: 'Każdy pokazuje', def: 0, values: [[1, 'raz'], [2, 'dwa razy'], [3, 'trzy razy']] },
  ] };
module.exports = Czolko;
