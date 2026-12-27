'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const { norm, distance } = require('./kalambury');
const D = require('../data/bitwa');

const pick = (l) => l[Math.floor(Math.random() * l.length)];
const SMALL = new Set(['sie', 'nie', 'jest', 'dla', 'pod', 'nad', 'przy', 'ale', 'bez', 'moj', 'moja', 'albo', 'jak', 'gdy', 'jego', 'swoj', 'bardzo', 'duzo', 'stary', 'stara', 'dobre', 'robie', 'robi', 'ide', 'idzie', 'mam', 'pan', 'pani']);
const cut = (s) => String(s).split(/[^\p{L}\p{N}]+/u).map(norm).filter((w) => w.length > 2 && !SMALL.has(w));
/** To samo słowo w innej formie albo z literówką. */
function same(a, b) {
  if (a === b) return true;
  if (/\d/.test(a + b)) return false;
  const m = Math.min(a.length, b.length); let k = 0; while (k < m && a[k] === b[k]) k++;
  return (k >= 4 && k >= Math.max(a.length, b.length) - 3) || (m === 3 && k === 3 && Math.max(a.length, b.length) <= 4) || (m > 4 && distance(a, b) <= (m > 7 ? 2 : 1));
}
/** Numer odpowiedzi z tablicy pasującej do wpisanego tekstu albo -1. */
function match(q, text) {
  const g = norm(text), said = cut(text);
  let best = -1, top = 0;
  q.a.forEach((a, i) => a.all.forEach((w) => {
    const n = norm(w), want = cut(w);
    let s = 0;
    if (g === n) s = 9; else if (g.length > 3 && !/\d/.test(g + n) && distance(g, n) <= (n.length > 7 ? 2 : n.length > 4 ? 1 : 0)) s = 7;
    else if (want.length && said.length <= 6 && want.every((x) => said.some((y) => same(x, y)))) s = 4 + Math.min(2, want.length);
    else if (want.length > 1 && said.length && said.every((y) => want.some((x) => same(x, y)))) s = 2 + said.length / want.length;
    if (s > top) { top = s; best = i; }
  }));
  return best;
}

class Bitwa extends Game {
  begin() {
    const o = this.ctx.opts, names = shuffle(D.RODZINY.slice());
    this.fam = [0, 1].map((i) => ({ name: names[i], ids: [], score: 0, turn: 0 }));
    const ps = this.ctx.players(), order = shuffle(ps.filter((p) => !p.bot)).concat(ps.filter((p) => p.bot));
    order.forEach((p) => { const [a, b] = this.fam; (a.ids.length <= b.ids.length ? a : b).ids.push(p.id); });
    this.ready = new Set();
    this.round = 0; this.rounds = o.rundy; this.time = o.czas * 1000;
    const mem = this.ctx.memory, seen = mem.bitwa || (mem.bitwa = new Set()), pool = D.QUESTIONS.filter((q) => o.kat === 'mix' || q.cat === o.kat);
    let free = pool.filter((q) => !seen.has(q.text));
    if (free.length < this.rounds) { pool.forEach((q) => seen.delete(q.text)); free = pool.slice(); }
    this.qs = shuffle(free).slice(0, this.rounds); this.qs.forEach((q) => seen.add(q.text));
    this.jokes = shuffle(D.SUCHARY.slice());
    this.phase = 'teams'; this.say = 'Dzień dobry! Ja prowadzę, Wy wymyślacie. Kto z kim dziś się kłóci?';
    this.setClock(40000, () => this.next());
    this.ctx.update();
  }

  side(id) { return this.fam[0].ids.includes(id) ? 0 : this.fam[1].ids.includes(id) ? 1 : -1; }
  alive(f) { const l = this.fam[f].ids; return l.filter((id) => this.ctx.online(id)).length ? l.filter((id) => this.ctx.online(id)) : l; }
  /** Kolejna osoba z rodziny. */
  member(f) { const l = this.alive(f); return l.length ? l[this.fam[f].turn++ % l.length] : null; }

  next() {
    if (this.over2()) return;
    if (this.round >= this.rounds) return this.finish();
    this.round++;
    this.q = this.qs[this.round - 1];
    this.mult = this.round === this.rounds && this.rounds > 1 ? 3 : this.round === this.rounds - 1 && this.rounds > 3 ? 2 : 1;
    this.open = this.q.a.map(() => false); this.bank = 0; this.x = [0, 0]; this.own = -1; this.last = null; this.first = null; this.hits = {};
    this.duel = [this.member(0), this.member(1)]; this.tries = 0; this.best = -1;
    this.phase = 'read'; this.who = null;
    this.say = this.mult > 1 ? `Runda za ${this.mult === 2 ? 'podwójne' : 'potrójne'} punkty! Ręce nad grzybami…` : 'Do grzyba podchodzą dwie osoby. Ręce przygotowane…';
    this.setClock(3200 + Math.random() * 1200, () => this.mushroom());
    this.ctx.update();
  }
  mushroom() {
    this.phase = 'grzyb'; this.say = 'Kto pierwszy walnie w grzyba?';
    this.setClock(15000, () => this.smash(pick(this.duel)));
    const r = this.round;
    for (const id of this.duel) if (this.isBot(id)) this.ctx.after(2200 + Math.random() * 3200, () => { if (this.round === r && this.phase === 'grzyb') this.smash(id); });
    this.ctx.event('go'); this.ctx.update();
  }
  smash(id) {
    if (this.phase !== 'grzyb' || !this.duel.includes(id)) return;
    this.first = id; this.phase = 'face'; this.ctx.event('boom');
    this.say = 'BUM! Grzyb rozpłaszczony.';
    this.ask(id);
  }
  /** Ta osoba wpisuje teraz odpowiedź. */
  ask(id) {
    this.who = id; this.askNo = (this.askNo || 0) + 1;
    const n = this.askNo, steal = this.phase === 'steal', ms = this.phase === 'face' ? 15000 : steal ? this.time + 10000 : this.time;
    this.setClock(ms, () => this.answer(id, null));
    if (!id || this.isBot(id)) this.ctx.after(2600 + Math.random() * 3000, () => { if (this.askNo === n && this.who === id) this.answer(id, this.botAnswer()); });
    this.ctx.update();
  }
  botAnswer() {
    const left = this.q.a.filter((a, i) => !this.open[i]);
    if (Math.random() > 0.62) return pick(D.BZDURY);
    let r = Math.random() * left.reduce((s, a) => s + a.p, 0);
    for (const a of left) { r -= a.p; if (r <= 0) return a.t; }
    return left[0].t;
  }

  answer(id, text) {
    if (id !== this.who || !['face', 'play', 'steal'].includes(this.phase)) return;
    let i = -1;
    if (text !== null) {
      text = String(text).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f]/g, '').trim().slice(0, 40);
      if (!text) return;
      i = match(this.q, text);
      if (i >= 0 && this.open[i]) { if (!this.isBot(id)) { this.ctx.toast(id, 'To już jest na tablicy. Spróbuj czegoś innego.'); return; } i = -1; text = pick(D.BZDURY); }
    }
    const f = this.side(id), stage = this.phase, ok = i >= 0;
    this.who = null; this.phase = 'show'; this.askNo++;
    this.last = { id, text: text === null ? '…cisza…' : text, ok: null };
    this.ctx.update();
    this.setClock(1500, () => { // chwila napięcia
      this.last.ok = ok; this.last.i = i;
      this.say = ok ? pick(D.BRAWO) : text === null ? 'Czas minął. Cisza też jest odpowiedzią, ale nie tutaj.' : pick(D.PUDLO);
      if (ok) { this.open[i] = true; this.bank += this.q.a[i].p * this.mult; this.hits[id] = (this.hits[id] || 0) + 1; this.ctx.event('coins'); } else { if (stage === 'play') this.x[f]++; else if (stage === 'steal') this.x[f] = 1; this.ctx.event('bust'); }
      this.setClock(2300, () => this.after(stage, f, ok ? i : -1));
      this.ctx.update();
    });
  }
  after(stage, f, i) {
    if (this.over2()) return;
    if (stage === 'steal') return this.close(i >= 0 ? f : this.own);
    if (this.open.every((x) => x)) return this.close(this.own >= 0 ? this.own : f);
    if (stage === 'face') {
      this.tries++;
      if (this.best >= 0) return this.play(i >= 0 && i < this.best ? f : this.bestSide); // druga osoba już próbowała przebić
      if (i === 0) return this.play(f);
      if (i > 0) { this.best = i; this.bestSide = f; if (this.tries % 2 === 0) return this.play(f); this.say = 'Jest na tablicy, ale można to przebić!'; } else if (this.tries >= 6) return this.play(this.side(this.first) < 0 ? 0 : this.side(this.first));
      this.phase = 'face';
      const o = 1 - f;
      return this.ask(this.tries === 1 ? this.duel[o] : this.member(o));
    }
    if (this.x[f] >= 3) {
      const o = 1 - f; this.phase = 'steal';
      this.say = `Trzy pudła! Rodzina ${this.fam[o].name} naradza się i może zabrać ${this.bank} pkt.`;
      return this.ask(this.duel[o] && this.ctx.online(this.duel[o]) && this.side(this.duel[o]) === o ? this.duel[o] : this.member(o));
    }
    this.phase = 'play'; this.ask(this.member(f));
  }
  play(f) { this.own = f; this.phase = 'play'; this.x = [0, 0]; this.say = `Gra rodzina ${this.fam[f].name}! Trzy pudła i oddajecie tablicę.`; this.ask(this.member(f)); }

  close(f) {
    this.won = f; this.fam[f].score += this.bank; this.who = null;
    this.phase = 'reveal'; this.ctx.event('win');
    this.say = this.jokes[(this.round - 1) % this.jokes.length];
    this.setClock(10000, () => this.next());
    this.ctx.update();
  }
  /** Bez ludzi albo z pustą rodziną nie ma jak grać. */
  over2() {
    if (this.fam.every((f) => f.ids.length) && this.ctx.players().some((p) => !p.bot && this.ctx.online(p.id))) return false;
    this.finish(); return true;
  }
  finish() {
    const [a, b] = this.fam, w = a.score === b.score ? -1 : a.score > b.score ? 0 : 1, list = [];
    for (const f of w === 1 ? [1, 0] : [0, 1]) for (const id of this.fam[f].ids) if (this.ctx.player(id)) list.push({ id, text: `rodzina ${this.fam[f].name}: ${this.fam[f].score} pkt`, win: w < 0 || f === w });
    this.ctx.over(list, w < 0 ? 'Remis! Obie rodziny wygrywają' : `Wygrywa rodzina ${this.fam[w].name}!`);
  }

  onAction(id, a) {
    if (this.phase === 'teams') {
      if (a.k === 'side' && (a.i === 0 || a.i === 1) && this.side(id) !== a.i && this.side(id) >= 0) {
        const to = this.fam[a.i], from = this.fam[1 - a.i], bot = to.ids.find((x) => this.isBot(x));
        if (to.ids.length >= 4 || from.ids.length < 2) { // zamiana z komputerem, żeby nikt nie został sam
          if (!bot) return this.ctx.toast(id, to.ids.length >= 4 ? 'W tej rodzinie są już cztery osoby.' : 'Druga rodzina nie może zostać pusta.');
          to.ids = to.ids.filter((x) => x !== bot); from.ids.push(bot);
        }
        from.ids = from.ids.filter((x) => x !== id); to.ids.push(id); this.ready.delete(id); this.ctx.update();
      }
      if (a.k === 'ok') { this.ready.add(id); if (this.ctx.players().every((p) => p.bot || this.ready.has(p.id) || !this.ctx.online(p.id))) this.next(); else this.ctx.update(); }
      return;
    }
    if (a.k === 'bum') return this.smash(id);
    if (a.k === 'odp') this.answer(id, a.s);
  }
  onDrop(id) { if (id === this.who) { const n = this.askNo; this.ctx.after(9000, () => { if (this.askNo === n && !this.ctx.online(id)) this.answer(id, null); }); } }
  onLeave(id) {
    const f = this.side(id), was = this.who === id, st = this.phase;
    if (f >= 0) this.fam[f].ids = this.fam[f].ids.filter((x) => x !== id);
    if (st === 'teams') { const o = this.fam[1 - f]; if (f >= 0 && !this.fam[f].ids.length && o.ids.length > 1) this.fam[f].ids.push(o.ids.pop()); }
    if (this.over2()) return;
    if (this.duel) this.duel = this.duel.map((d, i) => (d === id ? this.member(i) : d));
    if (this.first === id) this.first = this.duel[Math.max(0, f)];
    if (was) this.ask(this.member(f)); else this.ctx.update();
  }

  common() {
    const q = this.q, all = this.phase === 'reveal';
    return {
      phase: this.phase, round: this.round, rounds: this.rounds, mult: this.mult, clock: this.phase === 'show' || this.phase === 'read' ? null : this.clockView(), say: this.say, who: this.who, last: this.last, duel: this.duel || null, own: this.own === undefined ? -1 : this.own,
      won: all ? this.won : -1, bank: this.bank || 0, x: this.x || [0, 0], cat: q ? q.cat : null, text: q && this.phase !== 'read' ? q.text : null,
      board: q ? q.a.map((a, i) => (this.open[i] || all ? { t: a.t, p: a.p, late: !this.open[i] } : null)) : null,
      fam: this.fam.map((f) => ({ name: f.name, score: f.score, ids: f.ids })), ready: this.phase === 'teams' ? [...this.ready] : null,
    };
  }
  tvView() { return this.common(); }
  padView(id) { return Object.assign(this.common(), { side: this.side(id), mine: this.who === id, hit: this.phase === 'grzyb' && this.duel.includes(id) }); }
}
Bitwa.fill = (n) => Math.max(2, n);
Bitwa.meta = { id: 'bitwa', cat: 'Familijne', order: 4.5, name: 'Bitwa na wiedzę', tag: 'Dwie rodziny, grzyb i suchary', min: 2,
  opts: [
    { k: 'rundy', name: 'Liczba pytań', def: 1, values: [[3, '3'], [5, '5'], [7, '7'], [10, '10']] },
    { k: 'czas', name: 'Czas na odpowiedź', def: 1, values: [[15, '15 s'], [25, '25 s'], [40, '40 s']] },
    { k: 'kat', name: 'Pytania', def: 0, values: [['mix', 'Mieszane']].concat([...new Set(D.QUESTIONS.map((q) => q.cat))].map((c) => [c, c])) },
  ] };
Bitwa.match = match;
module.exports = Bitwa;
