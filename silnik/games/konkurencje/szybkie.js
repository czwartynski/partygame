'use strict';
const { shuffle } = require('../../cards');
const { num } = require('./klasyczne');
const R = Math.random, pick = (l) => l[Math.floor(R() * l.length)];

/** Seria kart: wszyscy odpowiadają naraz, liczy się suma czasów, a pomyłka kosztuje karny czas. */
const cards = (o) => Object.assign({
  time: 90000, low: true, fixed: true, limit: 3500,
  setup(g) { g.no = 0; this.arm(g); },
  arm(g) {
    g.no++; g.sig = 'wait'; g.card = null;
    for (const s of g.seats) { s.hit = null; s.ok = null; }
    const no = g.no;
    g.later(1100 + R() * 1700, () => {
      g.card = this.card(g); g.sig = 'go'; g.ctx.event('card'); g.ctx.update();
      for (const s of g.seats) if (g.isBot(s.id)) { const right = R() < 0.86; if (g.card.good < 0 && right) continue; g.later(650 + R() * (this.slow || 900), () => { if (g.no === no && g.sig === 'go') this.act(g, s, { k: 'ans', ms: 650 + R() * (this.slow || 900), i: right ? g.card.good : (g.card.good + 1) % 4 }); }); }
      g.later(this.limit + 250, () => { if (g.no === no && g.sig === 'go') this.close(g); });
    });
    g.ctx.update();
  },
  act(g, s, a) {
    if (a.k !== 'ans' || g.sig !== 'go' || s.hit !== null) return;
    const ms = num(a.ms, 120, this.limit); if (ms === null) return;
    s.ok = a.i === g.card.good; s.hit = s.ok ? Math.round(ms) : this.limit + 1000; s.v += s.hit;
    if (g.seats.every((x) => x.hit !== null || !g.ctx.online(x.id))) this.close(g); else g.ctx.update();
  },
  close(g) {
    for (const s of g.seats) if (s.hit === null) { s.ok = g.card.good < 0; s.hit = s.ok ? 0 : this.limit + 1000; s.v += s.hit; }
    g.sig = 'shown'; g.ctx.update();
    g.later(2300, () => (g.no < this.rounds ? this.arm(g) : g.finishEvent()));
  },
  info: (g) => ({ card: g.card ? Object.assign({}, g.card, { good: g.sig === 'shown' ? g.card.good : null }) : null }),
  pub: (s, g) => ({ k: [g.no, g.sig, s.hit].join(), ok: s.ok }),
  text: (s) => `${(s.v / 1000).toFixed(2).replace('.', ',')} s`,
}, o);

const C = [['CZERWONY', '#e8331c'], ['NIEBIESKI', '#2f8cff'], ['ZIELONY', '#2fae5a'], ['ŻÓŁTY', '#ffc233'], ['RÓŻOWY', '#ff7ac0'], ['BIAŁY', '#ffffff']];
const kolor = cards({
  id: 'kolor', name: 'Jaki to kolor?', how: 'Napis kłamie! Na telefonie dotknij koloru, KTÓRYM jest napisane słowo. Pomyłka to karne sekundy.', rounds: 5,
  card() { const l = shuffle(C.slice()).slice(0, 4), i = Math.floor(R() * 4); let j = Math.floor(R() * 4); if (j === i) j = (j + 1) % 4; return { type: 'kolor', t: l[j][0], c: l[i][1], opts: l.map((x) => x[1]), good: i }; },
});
const FAKE = ['🐓', '🦆', '🦃', '🦅', '🐧', '🦉', '🥚', '🍗', '🦢', '🐦'];
const kura = cards({
  id: 'kura', name: 'Łap kurę!', how: 'Stukaj tylko wtedy, gdy na ekranie pojawi się kura 🐔. Kogut, kaczka i udko to nie kura!', rounds: 7, limit: 1700, slow: 350,
  card(g) { const real = R() < 0.45 || (g.no > 4 && !g.real); g.real = g.no === 1 ? real : g.real || real; return { type: 'kura', e: real ? '🐔' : pick(FAKE), opts: ['ŁAP!'], good: real ? 0 : -1 }; },
  text: (s) => `${(s.v / 1000).toFixed(2).replace('.', ',')} s`,
});
const policz = cards({
  id: 'policz', name: 'Policz owce', how: 'Owce mignią na telewizorze tylko na chwilę. Ile ich było? Wybierz liczbę na telefonie!', rounds: 4, limit: 6000, slow: 2600,
  card() { const n = 5 + Math.floor(R() * 10), l = shuffle([-3, -2, -1, 1, 2, 3]).slice(0, 3).map((d) => n + d).concat(n).sort((a, b) => a - b), p = []; for (let k = 0; k < 400 && p.length < n; k++) { const q = [Math.round(R() * 88 + 6), Math.round(R() * 74 + 13)]; if (p.every((z) => Math.hypot(z[0] - q[0], (z[1] - q[1]) * 0.6) > 11)) p.push(q); } while (p.length < n) p.push([Math.round(R() * 90 + 5), Math.round(R() * 80 + 10)]); return { type: 'policz', p, opts: l.map(String), good: l.indexOf(n) }; },
});
const liczby = {
  id: 'liczby', name: 'Od 1 do 12', how: 'Na telefonie stukaj liczby po kolei, od 1 do 12. Kto pierwszy, ten lepszy!', time: 40000, goal: 12,
  setup(g) { for (const s of g.seats) { s.order = shuffle(Array.from({ length: 12 }, (_, i) => i + 1)); s.v = 0; } },
  act(g, s, a) { if (a.k !== 'num' || s.end) return; if (a.i === s.v + 1) { s.v++; if (s.v >= 12) { s.end = true; s.time = g.elapsed(); g.ctx.event('coins'); g.ctx.update(); } } },
  bot(g, s, dt) { if (!s.end && R() < dt * 1.05) this.act(g, s, { k: 'num', i: s.v + 1 }); },
  rank: (s) => (s.end ? 1000 - s.time / 1000 : s.v),
  pub: (s) => ({ k: 1, order: s.order, n: s.v, msg: 'Gotowe!' }),
  text: (s) => (s.end ? `${(s.time / 1000).toFixed(1).replace('.', ',')} s` : `${s.v} z 12`),
};
module.exports = { kolor, kura, policz, liczby };
