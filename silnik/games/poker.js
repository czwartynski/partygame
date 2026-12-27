'use strict';
const { Game } = require('../base');
const { deck, shuffle, score, handName } = require('../cards');

const START = 1000;
const ANTES = [10, 15, 25, 50, 100, 200, 400];
const MAX_DRAW = 4;
const HANDS_PER_LEVEL = 6;
const MAX_IDLE = 6; // tyle tur z rzędu bez reakcji = nikogo nie ma przy telefonie

/** Dzieli wkłady na pulę główną i boczne. Zwraca [{amount, ids}]. */
function sidePots(seats) {
  const live = seats.filter((s) => !s.folded && s.total > 0);
  const levels = [...new Set(live.map((s) => s.total))].sort((a, b) => a - b);
  const pots = [];
  let prev = 0;
  levels.forEach((lvl, i) => {
    const cap = i === levels.length - 1 ? Infinity : lvl;
    const amount = seats.reduce((n, s) => n + Math.max(0, Math.min(s.total, cap) - prev), 0);
    pots.push({ amount, ids: live.filter((s) => s.total >= lvl).map((s) => s.id) });
    prev = lvl;
  });
  return pots;
}

/** Które karty warto wymienić (indeksy) - tak grają boty. */
function discards(cards) {
  const sc = score(cards), cat = Math.floor(sc / 15 ** 5);
  if (cat >= 4 && cat !== 7) return [];
  const cnt = {}, suit = {};
  for (const [r, s] of cards) { cnt[r] = (cnt[r] || 0) + 1; suit[s] = (suit[s] || 0) + 1; }
  const idx = [0, 1, 2, 3, 4];
  if (cat >= 2) return idx.filter((i) => cnt[cards[i][0]] === 1);
  const four = Object.keys(suit).find((s) => suit[s] === 4);
  if (four !== undefined) return idx.filter((i) => cards[i][1] !== Number(four));
  if (cat === 1) return idx.filter((i) => cnt[cards[i][0]] === 1);
  for (const i of idx) { // cztery karty pod strita, otwarte z obu stron
    const v = cards.filter((_, j) => j !== i).map((c) => c[0]).sort((a, b) => a - b);
    if (v[3] - v[0] === 3 && v[3] < 14) return [i];
  }
  return idx.sort((a, b) => cards[b][0] - cards[a][0]).slice(2);
}
function shuffleFast(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } }
const sortHand = (c) => c.sort((a, b) => b[0] - a[0] || a[1] - b[1]);

class Poker extends Game {
  constructor(ctx) { super(ctx); this.seats = []; this.button = -1; this.hand = 0; }
  begin() { this.startHand(); }

  playing(s) { return !s.out && !s.folded; }
  able(s) { return this.playing(s) && s.chips > 0; }
  after(i, test) {
    for (let k = 1; k <= this.seats.length; k++) { const j = (i + k) % this.seats.length; if (test(this.seats[j])) return j; }
    return -1;
  }

  startHand() {
    for (const p of this.ctx.players()) if (!this.seats.some((s) => s.id === p.id)) this.seats.push({ id: p.id, chips: START, rank: 0 });
    for (const s of this.seats) {
      if (!this.ctx.player(s.id)) { s.chips = 0; s.gone = true; }
      const out = s.chips <= 0;
      if (out && !s.out) s.rank = this.hand;
      Object.assign(s, { out, folded: false, bet: 0, total: 0, cards: [], acted: false, last: '', won: 0, hand: '', show: false, drew: null });
    }
    const alive = this.seats.filter((s) => !s.out);
    if (alive.length < 2 || !alive.some((s) => !this.isBot(s.id) && !(s.idle >= MAX_IDLE))) {
      return this.ctx.over(this.seats.filter((s) => !s.gone).sort((a, b) => b.chips - a.chips || b.rank - a.rank)
        .map((s) => ({ id: s.id, text: s.chips ? `${s.chips} żetonów` : 'odpada' })));
    }
    this.ante = ANTES[Math.min(ANTES.length - 1, Math.floor(this.hand / HANDS_PER_LEVEL))];
    this.hand++;
    this.phase = 'play';
    this.street = 1;
    this.deck = shuffle(deck());
    this.trash = [];
    for (const s of alive) {
      s.cards = sortHand(this.deck.splice(-5));
      this.put(s, this.ante);
      s.bet = 0; // wejściowe leży już w puli
    }
    this.button = this.after(this.button, (s) => !s.out);
    this.current = 0;
    this.minRaise = this.ante * 2;
    this.turn = this.button;
    this.ctx.event('card');
    this.next();
  }

  put(s, n) { n = Math.min(n, s.chips); s.chips -= n; s.bet += n; s.total += n; }

  next() {
    const live = this.seats.filter((s) => this.playing(s));
    if (live.length === 1) return this.award(false);
    const able = live.filter((s) => s.chips > 0);
    const matched = able.length === 1 && able[0].bet >= Math.max(...live.filter((s) => s !== able[0]).map((s) => s.bet));
    const n = able.length === 0 || matched ? -1 : this.after(this.turn, (s) => this.able(s) && (!s.acted || s.bet < this.current));
    if (n < 0) return this.endStreet();
    this.turn = n;
    const s = this.seats[n];
    if (this.isBot(s.id)) this.setClock(1100 + Math.random() * 1200, () => this.botAct(s));
    else this.setClock(this.ctx.online(s.id) ? 45000 : 6000, () => {
      s.idle = (s.idle || 0) + 1;
      this.act(s, { k: this.current > s.bet ? 'fold' : 'check' });
    });
    this.ctx.update();
  }

  options(s) {
    const call = Math.min(this.current - s.bet, s.chips);
    const max = s.bet + s.chips;
    return { call, min: Math.min(this.current + this.minRaise, max), max, canRaise: !s.acted && max > this.current };
  }

  act(s, a) {
    if (this.phase !== 'play' || this.turn < 0 || this.seats[this.turn] !== s) return;
    const o = this.options(s);
    if (a.k === 'fold') { s.folded = true; s.last = 'pas'; this.ctx.event('fold'); }
    else if (a.k === 'check' && o.call === 0) { s.last = 'czeka'; this.ctx.event('check'); }
    else if (a.k === 'call' && o.call > 0) { this.put(s, o.call); s.last = s.chips ? 'sprawdza' : 'all-in!'; this.ctx.event('chip'); }
    else if (a.k === 'raise' && o.canRaise) {
      const to = Math.floor(Number(a.to));
      if (!Number.isFinite(to)) return;
      const goal = Math.max(o.min, Math.min(o.max, to));
      const size = goal - this.current;
      const first = this.current === 0;
      this.put(s, goal - s.bet);
      this.current = goal;
      // Niepełne przebicie all-in nie otwiera licytacji na nowo.
      if (size >= this.minRaise) { this.minRaise = size; for (const x of this.seats) x.acted = false; }
      s.last = s.chips ? (first ? `stawia ${goal}` : `przebija do ${goal}`) : 'all-in!';
      this.ctx.event('chip');
    } else return;
    s.acted = true;
    this.next();
  }

  endStreet() {
    this.clearClock();
    this.turn = -1;
    this.current = 0;
    this.minRaise = this.ante * 2;
    for (const s of this.seats) { s.bet = 0; s.acted = false; if (this.able(s)) s.last = ''; }
    this.setClock(900, () => (this.street === 1 ? this.startDraw() : this.award(true)));
    this.ctx.update();
  }

  // ---------- wymiana: wszyscy naraz, każdy na swoim telefonie ----------
  startDraw() {
    this.phase = 'draw';
    this.setClock(45000, () => { for (const s of this.seats) if (this.waiting(s)) { s.idle = (s.idle || 0) + 1; this.swap(s, []); } });
    this.seats.forEach((s, i) => {
      if (!this.waiting(s)) return;
      if (this.isBot(s.id)) this.ctx.after(900 + i * 500, () => this.swap(s, discards(s.cards)));
      else if (!this.ctx.online(s.id)) this.onDrop(s.id);
    });
    this.ctx.update();
  }

  waiting(s) { return this.phase === 'draw' && this.playing(s) && s.drew === null; }

  swap(s, list) {
    if (!this.waiting(s) || !Array.isArray(list)) return;
    const pick = [...new Set(list)];
    if (pick.length > MAX_DRAW || !pick.every((i) => Number.isInteger(i) && i >= 0 && i < 5)) return;
    const out = pick.map((i) => s.cards[i]);
    const keep = s.cards.filter((_, i) => !pick.includes(i));
    while (keep.length < 5) {
      // Przy ośmiu graczach talia może się skończyć: tasujemy karty odrzucone przez innych.
      if (!this.deck.length) { this.deck = shuffle(this.trash); this.trash = []; }
      keep.push(this.deck.pop());
    }
    this.trash.push(...out);
    s.cards = sortHand(keep);
    s.drew = pick.length;
    s.last = pick.length ? `wymienia ${pick.length}` : 'nie wymienia';
    this.ctx.event('card');
    this.drawDone();
    this.ctx.update();
  }

  drawDone() {
    if (this.phase !== 'draw' || this.seats.some((s) => this.waiting(s))) return;
    this.setClock(1500, () => {
      this.phase = 'play';
      this.street = 2;
      this.turn = this.button;
      this.next();
    });
  }

  onDrop(id) {
    const s = this.seats.find((x) => x.id === id);
    if (!s || !this.waiting(s)) return;
    const hand = this.hand;
    this.ctx.after(8000, () => { if (this.hand === hand && this.waiting(s) && !this.ctx.online(id)) { s.idle = (s.idle || 0) + 1; this.swap(s, []); } });
  }

  award(showdown) {
    this.turn = -1;
    this.phase = 'show';
    const live = this.seats.filter((s) => this.playing(s));
    for (const s of live) if (showdown) { s.show = true; s.sc = score(s.cards); s.hand = handName(s.sc); }
    for (const pot of sidePots(this.seats)) {
      let win = live.filter((s) => pot.ids.includes(s.id));
      if (showdown) { const best = Math.max(...win.map((s) => s.sc)); win = win.filter((s) => s.sc === best); }
      const n = this.seats.length;
      win.sort((a, b) => ((this.seats.indexOf(a) - this.button - 1 + n) % n) - ((this.seats.indexOf(b) - this.button - 1 + n) % n));
      win.forEach((s, i) => {
        const got = Math.floor(pot.amount / win.length) + (i < pot.amount % win.length ? 1 : 0);
        s.chips += got;
        if (pot.ids.length > 1 || live.length === 1) s.won += got; // zwrot nadwyżki to nie wygrana
      });
    }
    for (const s of this.seats) { s.potted = s.total; s.total = 0; s.bet = 0; }
    this.ctx.event('coins');
    this.setClock(showdown ? 9000 : 4000, () => this.startHand());
    this.ctx.update();
  }

  /** Szansa bota na wygraną - szybka symulacja, bez podglądania cudzych kart. */
  equity(s, foes) {
    const seen = new Set(s.cards.map((c) => c[0] * 4 + c[1]));
    const rest = deck().filter((c) => !seen.has(c[0] * 4 + c[1]));
    const N = 90;
    let win = 0;
    for (let k = 0; k < N; k++) {
      shuffleFast(rest);
      let at = 0;
      const improve = (h) => { const d = discards(h); return h.map((c, i) => (d.includes(i) ? rest[at++ % rest.length] : c)); };
      const mine = score(this.street === 1 ? improve(s.cards) : s.cards);
      let best = 0;
      for (let f = 0; f < foes; f++) { const h = rest.slice(at, at + 5); at += 5; if (h.length === 5) best = Math.max(best, score(improve(h))); }
      win += mine > best ? 1 : mine === best ? 0.5 : 0;
    }
    return win / N;
  }

  botAct(s) {
    const o = this.options(s);
    const foes = this.seats.filter((x) => this.playing(x)).length - 1;
    const pot = this.pot();
    const eq = this.equity(s, foes) + (Math.random() - 0.5) * 0.08;
    const fair = 1 / (foes + 1);
    const odds = o.call / (pot + o.call);
    const raiseTo = (f) => ({ k: 'raise', to: Math.round((this.current + Math.max(this.minRaise, pot * f)) / 5) * 5 });
    let a;
    if (o.canRaise && eq > Math.min(0.85, fair * 1.7) && Math.random() < 0.7) a = raiseTo(0.4 + Math.random() * 0.5);
    else if (o.canRaise && o.call === 0 && Math.random() < 0.1) a = raiseTo(0.4); // blef
    else if (o.call === 0) a = { k: 'check' };
    else a = eq > odds + 0.04 || (o.call <= this.ante * 2 && eq > fair * 0.7) ? { k: 'call' } : { k: 'fold' };
    this.act(s, a);
  }

  pot() { return this.seats.reduce((n, s) => n + s.total, 0); }

  onAction(id, a) { const s = this.seats.find((x) => x.id === id); if (!s) return; s.idle = 0; if (a.k === 'draw') this.swap(s, a.cards); else this.act(s, a); }

  onLeave(id) {
    const s = this.seats.find((x) => x.id === id);
    if (!s || this.phase === 'show' || !this.playing(s)) return;
    const mine = this.turn >= 0 && this.seats[this.turn] === s;
    s.folded = true; s.last = 'wychodzi';
    if (this.phase === 'draw') return this.seats.filter((x) => this.playing(x)).length === 1 ? this.award(false) : this.drawDone();
    if (mine || (this.turn >= 0 && this.seats.filter((x) => this.playing(x)).length === 1)) this.next();
  }

  common() {
    return { phase: this.phase, hand: this.hand, street: this.street, ante: this.ante, pot: this.phase === 'show' ? this.seats.reduce((n, s) => n + (s.potted || 0), 0) : this.pot(), turn: this.turn < 0 ? null : this.seats[this.turn].id, clock: this.clockView() };
  }
  tvView() {
    return Object.assign(this.common(), {
      button: this.seats[this.button].id,
      seats: this.seats.filter((s) => !s.gone).map((s) => ({
        id: s.id, chips: s.chips, bet: s.bet, folded: s.folded, out: s.out, last: s.last, won: s.won, hand: s.hand,
        cards: s.out ? [] : s.show ? s.cards : s.cards.map(() => null),
      })),
    });
  }
  padView(id) {
    const s = this.seats.find((x) => x.id === id);
    if (!s) return Object.assign(this.common(), { me: null });
    return Object.assign(this.common(), {
      me: {
        chips: s.chips, bet: s.bet, cards: s.cards, folded: s.folded, out: s.out, last: s.last, won: s.won,
        hand: !s.out && s.cards.length ? handName(score(s.cards)) : '',
        canDraw: this.waiting(s), maxDraw: MAX_DRAW,
        opts: this.turn >= 0 && this.seats[this.turn] === s ? this.options(s) : null,
      },
    });
  }
}
Poker.meta = { id: 'poker', cat: 'Karciane', order: 1, name: 'Poker', tag: 'Pięć kart i wymiana', min: 2 };
Object.assign(Poker, { sidePots, discards });
module.exports = Poker;
