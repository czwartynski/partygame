'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');

/** Pierwszy dostaje tyle punktów, ilu jest graczy, ostatni jeden. */
const points = (place, n) => n - place + 1;
const R = Math.random;
const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : null);

/*
 * Konkurencja: { id, name, how, time, low?, setup(g), act(g, s, a), bot(g, s, dt), tick(g, dt), done(g), text(s) }
 * s.v to wynik (większy lepszy, chyba że low), s.end - gracz skończył.
 */
const RUN = {
  goal: 60,
  act(g, s, a) {
    if (a.k !== 'n' || s.end) return;
    const n = num(a.n, 0, 6);
    if (n === null) return;
    const real = Math.min(n, s.budget || 0); // najwyżej ok. 16 kroków na sekundę
    s.budget -= real;
    this.step(g, s, real);
  },
  step(g, s, n) { s.v = Math.min(this.goal, s.v + n); if (s.v >= this.goal && !s.end) { s.end = true; s.time = g.elapsed(); g.ctx.event('chip'); g.ctx.update(); } },
  tick(g, dt) { for (const s of g.seats) s.budget = Math.min(8, (s.budget === undefined ? 8 : s.budget) + dt * 16); },
  bot(g, s, dt) { if (s.end) return; s.speed = s.speed || this.pace + R() * 2.4; this.step(g, s, s.speed * (0.7 + R() * 0.6) * dt); },
  rank: (s) => (s.end ? 1000 - s.time / 1000 : s.v),
  text(s) { return s.end ? `${(s.time / 1000).toFixed(2).replace('.', ',')} s` : `${Math.round((s.v / this.goal) * 100)} m`; },
};
const EVENTS = [
  Object.assign({ id: 'sprint', name: 'Sprint', how: 'Stukaj na zmianę: lewa, prawa, lewa, prawa!', time: 25000, pace: 5 }, RUN),
  {
    id: 'lina', name: 'Przeciąganie liny', how: 'Kręć palcem kółka i nawijaj linę na swój kołowrót!', time: 25000, teams: true,
    setup(g) { g.pos = 0; g.pull = [0, 0]; const o = shuffle(g.seats.slice()); o.forEach((s, i) => { s.team = i % 2; }); },
    act(g, s, a) { if (a.k !== 'n') return; const n = num(a.n, 0, 2); if (n !== null) { const real = Math.min(n, s.budget || 0); s.budget -= real; s.v += real; s.fresh = (s.fresh || 0) + real; } },
    tick(g, dt) {
      const sum = [0, 0], cnt = [0, 0];
      for (const s of g.seats) { s.budget = Math.min(1.5, (s.budget === undefined ? 1.5 : s.budget) + dt * 5); sum[s.team] += s.fresh || 0; cnt[s.team]++; s.fresh = 0; }
      const mean = sum.map((v, i) => v / Math.max(1, cnt[i]));
      g.pull = mean.map((v, i) => (g.pull[i] || 0) + v);
      g.pos = Math.max(-1, Math.min(1, g.pos + (mean[1] - mean[0]) * 0.11));
    },
    bot(g, s, dt) { s.speed = s.speed || 1.4 + R() * 0.9; const n = s.speed * (0.6 + R() * 0.8) * dt; s.v += n; s.fresh = (s.fresh || 0) + n; },
    done: (g) => Math.abs(g.pos) >= 1,
    rank: (s, g) => ((s.team ? g.pos : -g.pos) > 0 ? 1 : 0),
    text: (s) => `${s.v.toFixed(1).replace('.', ',')} obrotu`,
  },
  {
    id: 'balon', name: 'Balon nerwów', how: 'Pompuj i zatrzymaj się, zanim pęknie. Największy balon wygrywa!', time: 18000,
    setup(g) { g.limit = 45 + R() * 55; for (const s of g.seats) s.goal = 35 + R() * 50; },
    act(g, s, a) {
      if (s.end) return;
      if (a.k === 'stop') { s.end = true; g.ctx.event('check'); g.ctx.update(); } else if (a.k === 'n') this.pump(g, s);
    },
    pump(g, s) { s.v += 3 + R() * 2; if (s.v >= g.limit) { s.v = 0; s.end = true; s.boom = true; g.ctx.event('boom'); g.ctx.update(); } },
    bot(g, s, dt) { if (s.end) return; if (s.v >= s.goal) { s.end = true; return; } if (R() < dt * 4.5) this.pump(g, s); },
    text: (s) => (s.boom ? 'Bum!' : `${Math.round(s.v)} cm`),
  },
  {
    id: 'refleks', name: 'Refleks', how: 'Czekaj na zielone i stuknij jak najszybciej. Trzy próby!', time: 40000, low: true, rounds: 3,
    setup(g) { g.sig = 'wait'; g.no = 0; this.arm(g); },
    arm(g) {
      g.no++; g.sig = 'wait';
      for (const s of g.seats) s.hit = null;
      const no = g.no, ev = g.evNo;
      g.ctx.after(1800 + R() * 3200, () => {
        if (g.evNo !== ev || g.phase !== 'play' || g.no !== no) return;
        g.sig = 'go';
        g.ctx.event('go');
        g.ctx.update();
        for (const s of g.seats) if (g.isBot(s.id)) this.mark(g, s, 240 + R() * 260);
        g.ctx.after(2000, () => { if (g.evNo === ev && g.no === no && g.sig === 'go') this.close(g); });
      });
      g.ctx.update();
    },
    mark(g, s, ms) { if (s.hit === null) { s.hit = Math.round(ms); s.v += s.hit; } },
    close(g) {
      for (const s of g.seats) this.mark(g, s, 1000);
      g.sig = 'shown';
      g.ctx.update();
      const ev = g.evNo;
      g.ctx.after(1800, () => { if (g.evNo !== ev || g.phase !== 'play') return; if (g.no < this.rounds) this.arm(g); else g.finishEvent(); });
    },
    act(g, s, a) {
      if (a.k === 'early' && g.sig === 'wait') this.mark(g, s, 1000);
      else if (a.k === 'ms' && g.sig === 'go') { const ms = num(a.ms, 80, 1000); if (ms !== null) this.mark(g, s, ms); } else return;
      if (g.sig === 'go' && g.seats.every((x) => x.hit !== null || !g.ctx.online(x.id))) this.close(g); else g.ctx.update();
    },
    done: () => false,
    text: (s) => `${s.v} ms`,
  },
  {
    id: 'luk', name: 'Łucznictwo', how: 'Przytrzymaj, żeby naciągnąć łuk, i puść, gdy celownik jest na środku. Masz 3 strzały.', time: 35000, shots: 3,
    act(g, s, a) {
      if (a.k !== 'shot' || s.end) return;
      const x = num(a.x, -1.6, 1.6), y = num(a.y, -1.6, 1.6);
      if (x === null || y === null) return;
      const d = Math.hypot(x, y), p = d > 1 ? 0 : Math.max(1, 10 - Math.floor(d * 10));
      s.arrows = (s.arrows || []).concat([[Math.round(x * 100) / 100, Math.round(y * 100) / 100, p]]);
      s.v += p;
      if (s.arrows.length >= this.shots) s.end = true;
      g.ctx.event('chip');
      g.ctx.update();
    },
    bot(g, s, dt) { if (s.end || R() > dt * 0.35) return; const r = 0.08 + R() * 0.55, t = R() * 7; this.act(g, s, { k: 'shot', x: r * Math.cos(t), y: r * Math.sin(t) }); },
    text: (s) => `${s.v} pkt`,
  },
  {
    id: 'mlot', name: 'Rzut młotem', how: 'Rozkręć młot kółkami i puść palec, gdy młot jest na górze. Masz 2 rzuty.', time: 35000, shots: 2,
    act(g, s, a) {
      if (a.k !== 'throw' || s.end) return;
      const w = num(a.w, 0, 26), off = num(a.off, -4, 4);
      if (w === null || off === null) return;
      const m = Math.abs(off) > 0.9 ? 0 : Math.round(w * 3.5 * Math.cos(off) * 10) / 10;
      s.throws = (s.throws || []).concat([[m, Math.round(off * 100) / 100]]);
      s.v = Math.max(s.v, m);
      if (s.throws.length >= this.shots) s.end = true;
      g.ctx.event(m ? 'card' : 'bust');
      g.ctx.update();
    },
    bot(g, s, dt) { if (s.end || R() > dt * 0.25) return; this.act(g, s, { k: 'throw', w: 9 + R() * 9, off: (R() - 0.5) * 1.1 }); },
    text: (s) => `${s.v.toFixed(1).replace('.', ',')} m`,
  },
  // Telefon stoi oparty o coś, a kamera mierzy ruch. Bez kamery biegnie się stukaniem.
  Object.assign({ id: 'kamera', name: 'Bieg do kamery', how: 'Oprzyjcie telefony, stańcie dwa kroki przed nimi i biegnijcie w miejscu!', intro: 20000, time: 30000, pace: 3.4 }, RUN),
];

class Olimpiada extends Game {
  begin() {
    this.scores = new Map();
    this.medals = new Map();
    this.evNo = -1;
    this.nextEvent();
  }
  elapsed() { return this.ctx.now() - this.started; }

  nextEvent() {
    this.evNo++;
    this.ev = EVENTS[this.evNo];
    const ps = this.ctx.players();
    if (!this.ev) {
      return this.ctx.over(ps.filter((p) => this.scores.has(p.id)).sort((a, b) => this.scores.get(b.id) - this.scores.get(a.id))
        .map((p) => ({ id: p.id, text: `${this.scores.get(p.id)} pkt${'🥇'.repeat(this.medals.get(p.id) || 0) && ' · ' + '🥇'.repeat(this.medals.get(p.id))}` })));
    }
    this.phase = 'intro';
    this.seats = ps.map((p) => { if (!this.scores.has(p.id)) this.scores.set(p.id, 0); return { id: p.id, v: 0, end: false, place: 0, got: 0 }; });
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
    this.loop = this.ctx.every(100, () => this.tick(0.1));
    this.ctx.update();
  }

  tick(dt) {
    if (this.phase !== 'play') return;
    const ev = this.ev;
    if (ev.bot) for (const s of this.seats) if (this.isBot(s.id)) ev.bot(this, s, dt);
    if (this.phase !== 'play') return;
    if (ev.tick) ev.tick(this, dt);
    this.ctx.realtime(this.live());
    if (ev.done ? ev.done(this) : this.seats.every((s) => s.end || !this.ctx.online(s.id))) this.finishEvent();
  }

  finishEvent() {
    if (this.phase !== 'play') return;
    this.ctx.cancel(this.loop);
    const ev = this.ev, val = (s) => (ev.rank ? ev.rank(s, this) : ev.low ? -s.v : s.v);
    const order = this.seats.slice().sort((a, b) => val(b) - val(a));
    order.forEach((s, i) => { s.place = i && val(order[i - 1]) === val(s) ? order[i - 1].place : i + 1; });
    for (const s of order) {
      s.text = ev.text(s);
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
  onLeave(id) { this.seats = this.seats.filter((s) => s.id !== id); }

  live() { return { ev: this.ev.id, v: this.seats.map((s) => Math.round(s.v * 100) / 100), pos: this.pos, pull: this.pull }; }
  onTv(send) { if (this.ev) send(this.live()); }
  common() {
    const e = this.ev;
    return { phase: this.phase, no: this.evNo + 1, count: EVENTS.length, ev: e.id, name: e.name, how: e.how, goal: e.goal || 0, shots: e.shots || 0, sig: e.id === 'refleks' ? this.sig : null, try: this.no, clock: this.clockView() };
  }
  tvView() {
    return Object.assign(this.common(), { seats: this.seats.map((s) => ({ id: s.id, end: s.end, team: s.team, boom: !!s.boom, hit: s.hit === undefined ? null : s.hit, arrows: s.arrows || [], throws: s.throws || [], place: s.place, got: s.got, text: s.text || '', score: this.scores.get(s.id) })) });
  }
  padView(id) {
    const s = this.seats.find((x) => x.id === id);
    return Object.assign(this.common(), { me: s ? { end: s.end, team: s.team, boom: !!s.boom, hit: s.hit === undefined ? null : s.hit, arrows: s.arrows || [], throws: s.throws || [], place: s.place, got: s.got, text: s.text || '', score: this.scores.get(id) } : null });
  }
}
Olimpiada.meta = { id: 'olimpiada', cat: 'Sport', order: 7, name: 'Olimpiada', tag: 'Siedem szalonych konkurencji', min: 2 };
Olimpiada.EVENTS = EVENTS;
module.exports = Olimpiada;
