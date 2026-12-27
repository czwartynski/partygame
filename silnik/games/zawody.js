'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');

/** Pierwszy dostaje tyle punktów, ilu jest graczy, ostatni jeden. */
const points = (place, n) => n - place + 1;

/** Seria konkurencji z tabelą punktów. Podklasa podaje statyczne EVENTS. */
class Zawody extends Game {
  begin() {
    this.scores = new Map();
    this.medals = new Map();
    this.evNo = -1;
    this.list = this.choose();
    this.nextEvent();
  }
  choose() {
    const own = this.ctx.opts.wybor || []; if (own.length) return this.constructor.EVENTS.filter((e) => own.includes(e.id));
    const all = this.constructor.EVENTS, n = this.ctx.opts.ile || 99, was = this.ctx.memory.zawody || (this.ctx.memory.zawody = new Set());
    // Losujemy konkurencje, których dawno nie było, ale zostawiamy ich zwykłą kolejność.
    const pick = n >= all.length ? all : shuffle(all.slice()).sort((a, b) => was.has(a.id) - was.has(b.id)).slice(0, n);
    if (n < all.length) { if (pick.some((e) => was.has(e.id))) all.forEach((e) => was.delete(e.id)); pick.forEach((e) => was.add(e.id)); }
    return all.filter((e) => pick.includes(e));
  }
  elapsed() { return this.ctx.now() - this.started; }

  nextEvent() {
    this.evNo++;
    this.ev = this.list[this.evNo];
    const ps = this.ctx.players();
    if (!this.ev) {
      return this.ctx.over(ps.filter((p) => this.scores.has(p.id)).sort((a, b) => this.scores.get(b.id) - this.scores.get(a.id))
        .map((p) => ({ id: p.id, text: `${this.scores.get(p.id)} pkt${'🥇'.repeat(this.medals.get(p.id) || 0) && ' · ' + '🥇'.repeat(this.medals.get(p.id))}` })));
    }
    this.phase = 'intro';
    this.seats = ps.map((p) => { if (!this.scores.has(p.id)) this.scores.set(p.id, 0); return { id: p.id, v: 0, end: false, place: 0, got: 0 }; });
    this.sig = undefined; this.no = undefined; this.pull = undefined; this.pos = undefined;
    if (this.ev.teams && this.ev.setup) this.ev.setup(this);
    this.setClock(this.ev.intro || 6000, () => this.play());
    this.ctx.event('ready');
    this.ctx.update();
  }

  play() {
    this.phase = 'play';
    this.started = this.ctx.now();
    this.setClock(this.ev.time, () => this.finishEvent());
    if (this.ev.setup && !this.ev.teams) this.ev.setup(this);
    this.ctx.event('go');
    const hz = this.ev.hz || 10;
    this.loop = this.ctx.every(1000 / hz, () => this.tick(1 / hz));
    this.ctx.update();
  }

  tick(dt) {
    if (this.phase !== 'play') return;
    const ev = this.ev;
    if (ev.bot) for (const s of this.seats) if (this.isBot(s.id)) ev.bot(this, s, dt);
    if (this.phase !== 'play') return;
    if (ev.tick) ev.tick(this, dt);
    this.ctx.realtime(this.live());
    if (this.phase !== 'play' || ev.fixed) return;
    if (ev.done ? ev.done(this) : this.seats.every((s) => s.end || !this.ctx.online(s.id))) this.finishEvent();
  }

  /** Uruchamia fn później, jeśli wciąż trwa ta sama konkurencja. */
  later(ms, fn) { const no = this.evNo; this.ctx.after(ms, () => { if (this.evNo === no && this.phase === 'play') fn(); }); }

  finishEvent() {
    if (this.phase !== 'play') return;
    this.ctx.cancel(this.loop);
    const ev = this.ev, val = (s) => (ev.rank ? ev.rank(s, this) : ev.low ? -s.v : s.v);
    const order = this.seats.slice().sort((a, b) => val(b) - val(a));
    order.forEach((s, i) => { s.place = i && val(order[i - 1]) === val(s) ? order[i - 1].place : i + 1; });
    for (const s of order) {
      s.text = ev.text(s, this);
      s.got = ev.teams && s.place > 1 ? 1 : points(s.place, order.length); // w drużynach przegrani dostają po punkcie
      this.scores.set(s.id, this.scores.get(s.id) + s.got);
      if (s.place === 1 && order[order.length - 1].place > 1) this.medals.set(s.id, (this.medals.get(s.id) || 0) + 1);
    }
    this.phase = 'result';
    this.ctx.event('win');
    this.setClock(7500, () => this.nextEvent());
    this.ctx.update();
  }

  onAction(id, a) { const s = this.seats.find((x) => x.id === id); if (s && this.phase === 'play' && !this.isBot(id)) this.ev.act(this, s, a); }
  onLeave(id) { this.seats = this.seats.filter((s) => s.id !== id); if (this.ev && this.ev.left && this.phase === 'play') this.ev.left(this, id); this.ctx.update(); }

  live() { return { ev: this.ev.id, v: this.seats.map((s) => Math.round(s.v * 100) / 100), pos: this.pos, pull: this.pull, q: this.ev.q && this.phase === 'play' ? this.ev.q(this) : undefined }; }
  onTv(send) { if (this.ev) send(this.live()); }
  common() {
    const e = this.ev;
    return { phase: this.phase, no: this.evNo + 1, count: this.list.length, ev: e.id, name: e.name, how: e.how, goal: e.goal || 0, shots: e.shots || 0, sig: this.phase === 'play' && this.sig !== undefined ? this.sig : null, x: e.info && this.phase === 'play' ? e.info(this) : null, try: this.no, clock: this.clockView() };
  }
  pub(s) { return this.ev.pub && this.phase !== 'intro' ? this.ev.pub(s, this) : null; }
  tvView() {
    return Object.assign(this.common(), { seats: this.seats.map((s) => ({ id: s.id, d: this.pub(s), end: s.end, team: s.team, boom: !!s.boom, hit: s.hit === undefined ? null : s.hit, arrows: s.arrows || [], throws: s.throws || [], place: s.place, got: s.got, text: s.text || '', score: this.scores.get(s.id) })) });
  }
  padView(id) {
    const s = this.seats.find((x) => x.id === id);
    return Object.assign(this.common(), { me: s ? { d: this.pub(s), end: s.end, team: s.team, boom: !!s.boom, hit: s.hit === undefined ? null : s.hit, arrows: s.arrows || [], throws: s.throws || [], place: s.place, got: s.got, text: s.text || '', score: this.scores.get(id) } : null });
  }
}
Zawody.ile = (def, list) => ({ k: 'ile', name: 'Ile wylosować', def, unless: 'wybor', values: list.map((n) => [n, n === 99 ? 'wszystkie' : String(n)]) });
/** Wybór własnych konkurencji w kategoriach: {kategoria: [id, ...]}. Bez wyboru działa losowanie. */
Zawody.wybor = (events, cats) => ({ k: 'wybor', name: 'Konkurencje', multi: true, def: [], values: Object.entries(cats).flatMap(([c, ids]) => ids.map((id) => [id, events.find((e) => e.id === id).name, c])) });
module.exports = Zawody;
