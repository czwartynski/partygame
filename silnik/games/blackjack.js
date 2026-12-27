'use strict';
const { Game } = require('../base');
const { deck, shuffle } = require('../cards');

const ROUNDS = 10, START = 1000, LOAN = 500, MIN_BET = 10;

function total(cards) {
  let t = 0, aces = 0;
  for (const [r] of cards) { t += r === 14 ? 11 : Math.min(r, 10); if (r === 14) aces++; }
  while (t > 21 && aces) { t -= 10; aces--; }
  return { t, soft: aces > 0 };
}
const natural = (c) => c.length === 2 && total(c).t === 21;

class Blackjack extends Game {
  constructor(ctx) {
    super(ctx);
    this.money = new Map();
    this.loans = new Map();
    this.round = 0;
    this.shoe = [];
  }

  begin() { this.newRound(); }

  draw() { if (!this.shoe.length) this.shoe = shuffle(deck(6)); return this.shoe.pop(); }

  newRound() {
    if (this.round >= ROUNDS) return this.finish();
    this.round++;
    if (this.shoe.length < 80) this.shoe = shuffle(deck(6));
    this.dealer = [];
    this.hidden = true;
    this.turn = -1;
    this.seats = this.ctx.players().map((p) => {
      if (!this.money.has(p.id)) this.money.set(p.id, START);
      if (this.money.get(p.id) < MIN_BET) { this.money.set(p.id, this.money.get(p.id) + LOAN); this.loans.set(p.id, (this.loans.get(p.id) || 0) + 1); }
      return { id: p.id, bet: 0, cards: [], status: 'bet', delta: 0 };
    });
    this.openBets();
  }

  openBets() {
    this.phase = 'bet';
    this.setClock(25000, () => {
      if (!this.seats.some((s) => s.bet && !this.isBot(s.id))) return this.openBets(); // nikt przy stole - czekamy
      this.deal();
    });
    this.seats.forEach((s, i) => {
      if (this.isBot(s.id) && !s.bet) this.ctx.after(700 + i * 350, () => this.bet(s, [20, 50, 50, 100][Math.floor(Math.random() * 4)]));
    });
    this.ctx.update();
  }

  bet(s, n) {
    if (this.phase !== 'bet' || s.bet) return;
    n = Math.floor(Number(n));
    const m = this.money.get(s.id);
    if (!(n >= MIN_BET)) return;
    s.bet = Math.min(n, m);
    this.money.set(s.id, m - s.bet);
    s.status = 'ready';
    this.ctx.event('chip');
    this.maybeDeal();
    this.ctx.update();
  }

  maybeDeal() {
    // Na graczy z rozłączonym telefonem nie czekamy.
    if (this.phase === 'bet' && this.seats.every((s) => s.bet || !this.ctx.online(s.id)) && this.seats.some((s) => s.bet && !this.isBot(s.id))) this.deal();
  }

  deal() {
    this.clearClock();
    this.phase = 'play';
    for (const s of this.seats) s.status = s.bet ? 'wait' : 'out';
    for (let k = 0; k < 2; k++) {
      for (const s of this.seats) if (s.bet) s.cards.push(this.draw());
      this.dealer.push(this.draw());
    }
    for (const s of this.seats) if (s.bet && natural(s.cards)) s.status = 'bj';
    this.ctx.event('card');
    this.ctx.update();
    this.setClock(1600, () => (natural(this.dealer) ? this.dealerTurn() : this.next()));
  }

  next() {
    this.turn = this.seats.findIndex((s) => s.status === 'wait');
    if (this.turn < 0) return this.dealerTurn();
    this.seats[this.turn].status = 'play';
    this.arm();
    this.ctx.update();
  }

  arm() {
    const s = this.seats[this.turn];
    if (this.isBot(s.id)) return this.setClock(1300, () => this.play(s, this.botMove(s)));
    this.setClock(this.ctx.online(s.id) ? 40000 : 5000, () => this.play(s, 'stand'));
  }

  botMove(s) {
    const { t, soft } = total(s.cards);
    const d = this.dealer[0][0] === 14 ? 11 : Math.min(this.dealer[0][0], 10);
    if ((t === 11 || t === 10) && d < 10 && this.canDouble(s)) return 'double';
    if (soft) return t <= 17 || (t === 18 && d >= 9) ? 'hit' : 'stand';
    if (t >= 17) return 'stand';
    if (t >= 13) return d <= 6 ? 'stand' : 'hit';
    if (t === 12) return d >= 4 && d <= 6 ? 'stand' : 'hit';
    return 'hit';
  }

  canDouble(s) { return s.cards.length === 2 && this.money.get(s.id) >= s.bet; }

  play(s, a) {
    if (this.phase !== 'play' || this.seats[this.turn] !== s || s.status !== 'play') return;
    if (a === 'double' && !this.canDouble(s)) return;
    if (a === 'stand') s.status = 'stand';
    else if (a === 'hit' || a === 'double') {
      if (a === 'double') { this.money.set(s.id, this.money.get(s.id) - s.bet); s.bet *= 2; }
      s.cards.push(this.draw());
      this.ctx.event('card');
      const { t } = total(s.cards);
      if (t > 21) { s.status = 'bust'; this.ctx.event('bust'); } else if (t === 21 || a === 'double') s.status = 'stand';
    } else return;
    if (s.status === 'play') this.arm();
    else this.setClock(1100, () => this.next());
    this.ctx.update();
  }

  dealerTurn() {
    this.turn = -1;
    this.phase = 'dealer';
    this.hidden = false;
    this.ctx.event('card');
    this.ctx.update();
    const live = this.seats.some((s) => s.status === 'stand' || s.status === 'wait');
    const step = () => {
      if (live && total(this.dealer).t < 17) {
        this.dealer.push(this.draw());
        this.ctx.event('card');
        this.ctx.update();
        this.setClock(1100, step);
      } else this.settle();
    };
    this.setClock(1200, step);
  }

  settle() {
    const d = total(this.dealer).t, dbj = natural(this.dealer);
    for (const s of this.seats) {
      if (!s.bet) continue;
      const t = total(s.cards).t, bj = natural(s.cards);
      let pay = 0;
      if (s.status === 'left' || t > 21) pay = 0;
      else if (bj) pay = dbj ? s.bet : s.bet + Math.floor(s.bet * 1.5);
      else if (dbj) pay = 0;
      else if (d > 21 || t > d) pay = s.bet * 2;
      else if (t === d) pay = s.bet;
      s.delta = pay - s.bet;
      this.money.set(s.id, this.money.get(s.id) + pay);
    }
    this.phase = 'done';
    this.ctx.event(this.seats.some((s) => s.delta > 0) ? 'coins' : 'bust');
    this.setClock(7000, () => this.newRound());
    this.ctx.update();
  }

  net(id) { return (this.money.get(id) || 0) - LOAN * (this.loans.get(id) || 0); }

  finish() {
    this.ctx.over(this.ctx.players().filter((p) => this.money.has(p.id))
      .sort((a, b) => this.net(b.id) - this.net(a.id))
      .map((p) => ({ id: p.id, text: `${this.net(p.id)} żetonów` })));
  }

  onAction(id, a) {
    const s = this.seats.find((x) => x.id === id);
    if (!s) return;
    if (a.k === 'bet') this.bet(s, a.n);
    else if (['hit', 'stand', 'double'].includes(a.k)) this.play(s, a.k);
  }

  onDrop() { this.maybeDeal(); }

  onLeave(id) {
    const i = this.seats.findIndex((x) => x.id === id);
    if (i < 0) return;
    const s = this.seats[i];
    if (this.phase === 'bet') { this.seats.splice(i, 1); return this.maybeDeal(); }
    const was = s.status;
    s.status = 'left';
    if (was === 'play') this.next();
  }

  seatView(s) {
    return { id: s.id, bet: s.bet, cards: s.cards, status: s.status, delta: s.delta, total: s.cards.length ? total(s.cards).t : null, money: this.money.get(s.id), loans: this.loans.get(s.id) || 0 };
  }

  common() {
    const d = this.hidden && this.dealer.length ? [this.dealer[0], null] : this.dealer;
    return { phase: this.phase, round: this.round, rounds: ROUNDS, dealer: d, dealerTotal: d.length ? total(d.filter(Boolean)).t : null, turn: this.turn < 0 ? null : this.seats[this.turn].id, clock: this.clockView() };
  }
  tvView() { return Object.assign(this.common(), { seats: this.seats.map((s) => this.seatView(s)) }); }
  padView(id) {
    const s = this.seats.find((x) => x.id === id);
    return Object.assign(this.common(), { me: s ? Object.assign(this.seatView(s), { canDouble: s.status === 'play' && this.canDouble(s) }) : null });
  }
}
Blackjack.meta = { id: 'blackjack', cat: 'Karciane', order: 2, name: 'Blackjack', tag: 'Wszyscy kontra krupier', min: 1 };
Blackjack.total = total;
module.exports = Blackjack;
