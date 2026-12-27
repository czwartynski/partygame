'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const SLOWA = require('../data/panstwa');

const CATS = Object.keys(SLOWA), LAST = 15000, REVIEW = 60000;
const norm = (s) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[^a-z0-9]/g, '');

class Panstwa extends Game {
  begin() {
    this.scores = new Map();
    this.round = 0;
    this.letters = shuffle('ABCDEFGHIJKLMNOPRSTUWZ'.split('')).slice(0, this.ctx.opts.rundy);
    this.nextRound();
  }

  nextRound() {
    const ps = this.ctx.players();
    if (this.round >= this.ctx.opts.rundy || !ps.length) {
      return this.ctx.over(ps.filter((p) => this.scores.has(p.id)).sort((a, b) => this.scores.get(b.id) - this.scores.get(a.id)).map((p) => ({ id: p.id, text: `${this.scores.get(p.id)} pkt` })));
    }
    this.letter = this.letters[this.round++];
    this.phase = 'write';
    this.stopper = null;
    this.seats = ps.map((p) => {
      if (!this.scores.has(p.id)) this.scores.set(p.id, 0);
      return { id: p.id, words: CATS.map(() => ''), done: false, pts: CATS.map(() => 0), votes: CATS.map(() => new Set()), sum: 0 };
    });
    this.setClock(this.ctx.opts.czas * 1000, () => this.review());
    const round = this.round;
    for (const s of this.seats) {
      if (!this.isBot(s.id)) continue;
      CATS.forEach((c, i) => {
        const list = SLOWA[c][this.letter.toLowerCase()] || [];
        this.ctx.after(8000 + i * 8000 + Math.random() * 7000, () => {
          if (this.round !== round || this.phase !== 'write' || !list.length || Math.random() < 0.2) return;
          s.words[i] = list[Math.floor(Math.random() * list.length)];
          this.ctx.update();
        });
      });
    }
    this.ctx.event('go');
    this.ctx.update();
  }

  valid(w) { const n = norm(w); return n.length > 1 && n[0] === this.letter.toLowerCase(); }
  /** Odrzucone, gdy przeciw jest ponad połowa pozostałych ludzi. */
  rejected(s, i) {
    const judges = this.seats.filter((x) => x !== s && !this.isBot(x.id) && this.ctx.online(x.id)).length;
    return s.votes[i].size > 0 && s.votes[i].size * 2 > judges;
  }

  stop(s) {
    if (this.phase !== 'write' || s.done) return;
    s.done = true;
    if (!this.stopper) {
      this.stopper = s.id;
      this.ctx.event('ready');
      if (this.clockView().left > LAST) this.setClock(LAST, () => this.review());
    }
    if (this.seats.every((x) => x.done || this.isBot(x.id) || !this.ctx.online(x.id))) return this.setClock(700, () => this.review());
    this.ctx.update();
  }

  review() {
    this.phase = 'review';
    for (const s of this.seats) s.done = false;
    this.count();
    this.setClock(REVIEW, () => this.score());
    this.ctx.event('card');
    this.ctx.update();
  }

  /** 15 - jedyna odpowiedź, 10 - inna niż u wszystkich, 5 - taka sama, 0 - brak lub odrzucona. */
  count() {
    CATS.forEach((_, i) => {
      const ok = this.seats.filter((s) => this.valid(s.words[i]) && !this.rejected(s, i));
      for (const s of this.seats) {
        if (!ok.includes(s)) s.pts[i] = 0;
        else if (ok.length === 1 && this.seats.length > 1) s.pts[i] = 15;
        else s.pts[i] = ok.some((x) => x !== s && norm(x.words[i]) === norm(s.words[i])) ? 5 : 10;
      }
    });
    for (const s of this.seats) s.sum = s.pts.reduce((a, b) => a + b, 0);
  }

  maybeScore() {
    if (this.phase === 'review' && this.seats.every((s) => s.done || this.isBot(s.id) || !this.ctx.online(s.id)) && this.seats.some((s) => s.done)) this.score();
  }

  score() {
    this.phase = 'score';
    this.count();
    for (const s of this.seats) this.scores.set(s.id, this.scores.get(s.id) + s.sum);
    this.ctx.event('coins');
    this.setClock(9000, () => this.nextRound());
    this.ctx.update();
  }

  onAction(id, a) {
    const s = this.seats.find((x) => x.id === id);
    if (!s) return;
    if (this.phase === 'write' && !s.done && a.k === 'w' && Array.isArray(a.w) && a.w.length === CATS.length && a.w.every((w) => typeof w === 'string')) {
      s.words = a.w.map((w) => w.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f]/g, '').trim().slice(0, 22));
      this.ctx.update();
    } else if (a.k === 'stop') this.stop(s);
    else if (this.phase === 'review' && a.k === 'vote') {
      const t = this.seats.find((x) => x.id === a.id);
      if (!t || t === s || !Number.isInteger(a.i) || !t.votes[a.i] || !this.valid(t.words[a.i])) return;
      if (!t.votes[a.i].delete(id)) t.votes[a.i].add(id);
      this.count();
      this.ctx.update();
    } else if (this.phase === 'review' && a.k === 'ok') { s.done = true; this.maybeScore(); this.ctx.update(); }
  }
  onDrop() { this.maybeScore(); }
  onLeave(id) { this.seats = this.seats.filter((s) => s.id !== id); if (this.phase !== 'write') this.count(); this.maybeScore(); }

  common() { return { phase: this.phase, round: this.round, rounds: this.ctx.opts.rundy, letter: this.letter, cats: CATS, stopper: this.stopper, clock: this.clockView() }; }
  open(s) { return { id: s.id, done: s.done, words: s.words, pts: s.pts, sum: s.sum, votes: s.votes.map((v) => v.size), score: this.scores.get(s.id) }; }
  tvView() {
    // W trakcie pisania na TV widać tylko, ile kto już ma, nie co wpisał.
    return Object.assign(this.common(), { seats: this.seats.map((s) => (this.phase === 'write' ? { id: s.id, done: s.done, filled: s.words.filter((w) => w).length, score: this.scores.get(s.id) } : this.open(s))) });
  }
  padView(id) {
    const s = this.seats.find((x) => x.id === id);
    return Object.assign(this.common(), {
      me: s ? { words: s.words, done: s.done, pts: s.pts, sum: s.sum, score: this.scores.get(id) } : null,
      others: this.phase === 'review' ? this.seats.filter((x) => x.id !== id).map((x) => ({ id: x.id, words: x.words, pts: x.pts, ok: x.words.map((w) => this.valid(w)), mine: x.votes.map((v) => v.has(id)) })) : null,
    });
  }
}
Panstwa.meta = { id: 'panstwa', cat: 'Familijne', order: 6, name: 'Państwa-miasta', tag: 'Litera, sześć haseł i głosowanie', min: 1,
  opts: [{ k: 'rundy', name: 'Liczba rund', def: 1, values: [[3, '3'], [5, '5'], [8, '8']] }, { k: 'czas', name: 'Czas na wpisywanie', def: 1, values: [[60, '60 s'], [100, '100 s'], [150, '150 s']] }] };
module.exports = Panstwa;
