'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');

const TIME = 15000, PULL = 0.085;

/** Każdy z każdym: w rundzie siłują się wszystkie pary naraz (metoda kołowa). */
function schedule(ids) {
  if (ids.length === 2) return [[ids], [[ids[1], ids[0]]], [ids]]; // we dwoje: do trzech walk
  const a = ids.length % 2 ? ids.concat([null]) : ids.slice(), n = a.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    const round = [];
    for (let i = 0; i < n / 2; i++) if (a[i] && a[n - 1 - i]) round.push([a[i], a[n - 1 - i]]);
    out.push(round);
    a.splice(1, 0, a.pop());
  }
  return out;
}

class Silowanie extends Game {
  begin() {
    const ids = shuffle(this.ctx.players().map((p) => p.id));
    this.table = new Map(ids.map((id) => [id, { id, won: 0, lost: 0, drawn: 0, taps: 0 }]));
    this.plan = schedule(ids);
    this.total = this.plan.length;
    this.no = 0;
    this.nextRound();
  }

  nextRound() {
    const here = (id) => this.ctx.player(id);
    let round = null;
    while (this.plan.length && !(round && round.length)) { round = this.plan.shift().filter((p) => p.every(here)); this.no++; }
    if (!round || !round.length) return this.finish();
    this.pairs = round.map((p) => ({ ids: p, pos: 0, taps: [0, 0], budget: [3, 3], done: false, win: null, speed: [5 + Math.random() * 2.6, 5 + Math.random() * 2.6] }));
    this.phase = 'ready';
    this.setClock(4500, () => this.play());
    this.ctx.event('ready');
    this.ctx.update();
  }

  play() {
    this.phase = 'play';
    this.ctx.event('go');
    this.setClock(TIME, () => { for (const p of this.pairs) if (!p.done) this.decide(p); this.showTable(); });
    this.loop = this.ctx.every(100, () => this.tick(0.1));
    this.ctx.update();
  }

  push(p, side, n) { p.taps[side] += n; p.pos = Math.max(-1, Math.min(1, p.pos + (side ? 1 : -1) * n * PULL)); }

  tick(dt) {
    for (const p of this.pairs) {
      if (p.done) continue;
      p.ids.forEach((id, i) => {
        p.budget[i] = Math.min(3, p.budget[i] + dt * 14); // górna granica uczciwego stukania
        if (this.isBot(id)) this.push(p, i, p.speed[i] * (0.5 + Math.random()) * dt);
      });
      if (Math.abs(p.pos) >= 1) this.decide(p);
    }
    this.ctx.realtime(this.live());
    if (this.pairs.every((p) => p.done)) { this.ctx.cancel(this.loop); this.setClock(1200, () => this.showTable()); }
  }

  decide(p) {
    p.done = true;
    p.win = Math.abs(p.pos) < 0.02 ? null : p.pos < 0 ? 0 : 1;
    p.ids.forEach((id, i) => {
      const t = this.table.get(id);
      if (!t) return;
      t.taps += Math.round(p.taps[i]);
      if (p.win === null) t.drawn++; else if (p.win === i) t.won++; else t.lost++;
    });
    this.ctx.event('coins');
    this.ctx.update();
  }

  showTable() {
    if (this.phase !== 'play') return;
    this.phase = 'table';
    this.ctx.cancel(this.loop);
    this.setClock(6500, () => this.nextRound());
    this.ctx.event('win');
    this.ctx.update();
  }

  ranking() { return [...this.table.values()].filter((t) => this.ctx.player(t.id)).sort((a, b) => b.won - a.won || a.lost - b.lost || b.taps - a.taps); }
  finish() { this.ctx.over(this.ranking().map((t) => ({ id: t.id, text: `wygrane walki: ${t.won}` }))); }

  onAction(id, a) {
    if (this.phase !== 'play' || a.k !== 'n' || !Number.isFinite(a.n) || a.n <= 0) return;
    const p = this.pairs.find((x) => x.ids.includes(id));
    if (!p || p.done) return;
    const i = p.ids.indexOf(id), n = Math.min(a.n, p.budget[i]);
    p.budget[i] -= n;
    this.push(p, i, n);
  }

  onLeave(id) {
    this.table.delete(id);
    const p = (this.pairs || []).find((x) => x.ids.includes(id));
    if (!p || p.done || this.phase === 'table') return;
    if (this.phase === 'play') { p.pos = p.ids[0] === id ? 1 : -1; this.decide(p); } else {
      this.pairs = this.pairs.filter((x) => x !== p);
      if (!this.pairs.length) this.setClock(300, () => this.nextRound());
    }
  }

  live() { return { p: this.pairs.map((p) => [Math.round(p.pos * 1000) / 1000, Math.round(p.taps[0]), Math.round(p.taps[1])]) }; }
  onTv(send) { if (this.pairs) send(this.live()); }
  common() { return { phase: this.phase, no: this.no, total: this.total, clock: this.clockView(), pairs: this.pairs.map((p) => ({ ids: p.ids, done: p.done, win: p.win })), table: this.phase === 'table' ? this.ranking() : null }; }
  tvView() { return this.common(); }
  padView(id) {
    const p = this.pairs.find((x) => x.ids.includes(id)), i = p ? p.ids.indexOf(id) : -1, t = this.table.get(id);
    return Object.assign(this.common(), { me: p ? { side: i, foe: p.ids[1 - i], done: p.done, won: p.done ? (p.win === null ? null : p.win === i) : null, taps: Math.round(p.taps[i]) } : null, mine: t || null });
  }
}
Silowanie.meta = { id: 'silowanie', cat: 'Sport', order: 9, name: 'Na rękę', tag: 'Siłowanie parami, każdy z każdym', min: 2 };
Silowanie.schedule = schedule;
module.exports = Silowanie;
