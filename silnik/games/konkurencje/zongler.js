'use strict';
const R = Math.random;
/** Żonglowanie: ruch rzeczy liczy telefon (bez opóźnień), silnik pilnuje upuszczeń i kolejności odpadania. */
const zongler = {
  id: 'zongler', name: 'Żonglowanie', how: 'Gdy coś spada do dłoni, stuknij po tej stronie ekranu i podbij. Rzeczy przybywa! Trzy upuszczenia i po występie.', time: 75000, hz: 10, fixed: true, lives: 3,
  setup(g) { g.closing = false; for (const s of g.seats) Object.assign(s, { lost: 0, ups: 0, at: 0, skill: 0.6 + R() * 0.8 }); },
  drop(g, s) {
    if (s.end) return;
    s.lost++; g.ctx.event('fold');
    if (s.lost >= this.lives) { s.end = true; s.outAt = g.elapsed(); g.ctx.event('bust'); }
    g.ctx.update();
  },
  act(g, s, a) {
    if (s.end) return;
    const now = g.elapsed();
    if (a.k === 'up') { if (now - s.at > 60) { s.ups++; s.at = now; s.v = s.ups; } } else if (a.k === 'drop' && now - (s.dropAt || -999) > 250) { s.dropAt = s.at = now; this.drop(g, s); }
  },
  bot(g, s, dt) { if (s.end) return; const t = g.elapsed() / 1000; if (R() < dt * 2.4) { s.ups++; s.v = s.ups; } s.at = g.elapsed(); if (R() < dt * s.skill * (0.012 + t * t * 0.000075)) this.drop(g, s); },
  tick(g) {
    for (const s of g.seats) if (!s.end && g.elapsed() - s.at > 6000) { s.at = g.elapsed(); this.drop(g, s); } // ktoś odłożył telefon
    const left = g.seats.filter((s) => !s.end).length;
    if (left <= (g.seats.length > 1 ? 1 : 0) && !g.closing) { g.closing = true; g.later(2600, () => g.finishEvent()); }
  },
  rank: (s) => (s.end ? s.outAt : 1e9 - s.lost * 1e6 + s.ups),
  q: (g) => g.seats.map((s) => [s.lost, s.end ? 1 : 0]),
  pub: (s) => ({ k: 1, lost: s.lost, msg: 'Koniec występu! Publiczność i tak bije brawo.' }),
  text: (s) => (s.end ? `${Math.round(s.outAt / 1000)} s` : 'do końca') + `, podbicia: ${s.ups}`,
};
module.exports = { zongler };
