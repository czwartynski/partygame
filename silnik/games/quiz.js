'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const PYTANIA = require('../data/pytania');


class Quiz extends Game {
  begin() {
    this.count = this.ctx.opts.ile;
    this.time = this.ctx.opts.czas * 1000;
    this.scores = new Map();
    this.no = 0;
    // Pokój pamięta zadane pytania, żeby kolejna partia nie powtarzała tych samych.
    const seen = this.ctx.memory.quiz || (this.ctx.memory.quiz = new Set());
    if (PYTANIA.length - seen.size < this.count) seen.clear();
    this.list = shuffle(PYTANIA.filter((q) => !seen.has(q))).slice(0, this.count);
    this.seen = seen;
    this.ask();
  }

  ask() {
    if (this.no >= this.list.length) {
      return this.ctx.over(this.ctx.players().filter((p) => this.scores.has(p.id))
        .sort((a, b) => this.scores.get(b.id) - this.scores.get(a.id))
        .map((p) => ({ id: p.id, text: `${this.scores.get(p.id)} pkt` })));
    }
    const q = this.list[this.no++];
    this.seen.add(q);
    this.cat = q[0];
    this.text = q[1];
    this.options = shuffle(q.slice(2));
    this.good = this.options.indexOf(q[2]);
    this.phase = 'ask';
    this.seats = this.ctx.players().map((p) => {
      if (!this.scores.has(p.id)) this.scores.set(p.id, 0);
      return { id: p.id, pick: null, got: 0 };
    });
    this.setClock(this.time, () => this.show());
    const no = this.no;
    for (const s of this.seats) {
      if (!this.isBot(s.id)) continue;
      const pick = Math.random() < 0.55 ? this.good : Math.floor(Math.random() * 4);
      this.ctx.after(4000 + Math.random() * 11000, () => { if (this.no === no) this.answer(s, pick); });
    }
    this.ctx.event('card');
    this.ctx.update();
  }

  answer(s, i) {
    if (this.phase !== 'ask' || s.pick !== null || !Number.isInteger(i) || i < 0 || i > 3) return;
    s.pick = i;
    // Za szybkość jest premia, ale dobra odpowiedź zawsze daje co najmniej 500.
    if (i === this.good) s.got = 500 + Math.round((this.clockView().left / this.time) * 50) * 10;
    this.ctx.event('check');
    this.maybeShow();
    this.ctx.update();
  }

  maybeShow() {
    if (this.phase === 'ask' && this.seats.every((s) => s.pick !== null || !this.ctx.online(s.id)) && this.seats.some((s) => s.pick !== null && !this.isBot(s.id))) this.show();
  }

  show() {
    this.phase = 'show';
    for (const s of this.seats) this.scores.set(s.id, this.scores.get(s.id) + s.got);
    this.ctx.event(this.seats.some((s) => s.got) ? 'coins' : 'bust');
    this.setClock(6500, () => this.ask());
    this.ctx.update();
  }

  onAction(id, a) { const s = this.seats.find((x) => x.id === id); if (s && a.k === 'pick') this.answer(s, a.i); }
  onDrop() { this.maybeShow(); }
  onLeave(id) { this.seats = this.seats.filter((s) => s.id !== id); this.maybeShow(); }

  common() {
    return { phase: this.phase, no: this.no, count: this.list.length, cat: this.cat, text: this.text, options: this.options, good: this.phase === 'show' ? this.good : null, clock: this.clockView() };
  }
  tvView() {
    const show = this.phase === 'show';
    return Object.assign(this.common(), { seats: this.seats.map((s) => ({ id: s.id, done: s.pick !== null, pick: show ? s.pick : null, got: show ? s.got : 0, score: this.scores.get(s.id) })) });
  }
  padView(id) {
    const s = this.seats.find((x) => x.id === id);
    return Object.assign(this.common(), { me: s ? { pick: s.pick, got: this.phase === 'show' ? s.got : null, score: this.scores.get(id) } : null });
  }
}
Quiz.meta = { id: 'quiz', cat: 'Familijne', order: 5, name: 'Quiz', tag: '12 pytań na czas', min: 1,
  opts: [{ k: 'ile', name: 'Liczba pytań', def: 1, values: [[8, '8'], [12, '12'], [20, '20']] }, { k: 'czas', name: 'Czas na odpowiedź', def: 1, values: [[12, '12 s'], [20, '20 s'], [30, '30 s']] }] };
module.exports = Quiz;
