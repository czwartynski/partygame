'use strict';
const { num } = require('./klasyczne');
const R = () => Math.random(), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const THINGS = ['arbuzy', 'opony', 'pralki', 'krowy', 'maluchy', 'słonie'], START = 60, STEP = 40, HOLD = 2.6;
/** Podnoszenie ciężarów: stukanie w rytmie ładuje siłę, potem trzeba utrzymać sztangę nad głową. */
const sztanga = {
  id: 'sztanga', name: 'Podnoszenie ciężarów', how: 'Stukaj, gdy obręcz trafia w koło: to daje siłę. Potem przesuwaj palec i utrzymaj sztangę nad głową. Trzy upuszczenia i koniec!', time: 75000, hz: 20, fixed: true,
  setup(g) { g.closing = false; for (const s of g.seats) Object.assign(s, { st: 0, p: 0, lv: 0, fails: 0, b: 0, w: 0, x: 0, h: 0, t: 0, tap: -9999, beat: 0.6, ph: R() * 9, v: 0 }); },
  act(g, s, a) {
    if (s.end) return;
    if (a.k === 't') { const x = num(a.x, -1, 1); if (x !== null) s.x = x; } else if (a.k === 'hop') { const q = num(a.q, 0, 1); if (q !== null) this.hop(g, s, q); }
  },
  /* q: jak równo z rytmem (liczy telefon, żeby nie przeszkadzało opóźnienie). */
  hop(g, s, q) {
    const now = g.elapsed(); if (s.st !== 0 || now - s.tap < 380) return; s.tap = now;
    s.p = clamp(s.p + (q > 0.35 ? q * 0.34 : -0.06) / (1 + s.lv * 0.16), 0, 1); s.pow = (s.pow || 0) + 1; g.ctx.event(q > 0.35 ? 'chip' : 'fold');
    if (s.p >= 1) { s.st = 1; s.h = 0; s.b = (R() - 0.5) * 0.2; s.w = s.x = 0; g.ctx.event('ready'); g.ctx.update(); }
  },
  fail(g, s) { s.st = 2; s.t = 1.8; s.p = 0; s.fails++; s.side = s.b > 0 ? 1 : -1; g.ctx.event('boom'); g.ctx.update(); },
  bot(g, s, dt) { if (s.end) return; if (s.st === 0) { s.beat -= dt; if (s.beat <= 0) { s.beat = 0.8; this.hop(g, s, R() < 0.8 ? 0.6 + R() * 0.4 : 0.1); } } else if (s.st === 1 && R() < 0.4) s.x = clamp(-(s.b * 1.7 + s.w * 0.8) + (R() - 0.5) * (1.2 + s.lv * 0.35), -1, 1); },
  tick(g, dt) {
    const t = g.elapsed() / 1000;
    for (const s of g.seats) {
      if (s.end) continue;
      if (s.st === 0) s.p = Math.max(0, s.p - dt * (0.05 + s.lv * 0.014));
      else if (s.st === 1) {
        const k = 1 + s.lv * 0.3; s.w += (s.b * 2.6 * k + s.x * 4.6 + (Math.sin(t * 1.7 + s.ph) + Math.sin(t * 3.1 + s.ph * 2) * 0.7) * 0.95 * k) * dt; s.w *= Math.exp(-dt * 1.1); s.b += s.w * dt; s.h += dt;
        if (Math.abs(s.b) > 1) this.fail(g, s); else if (s.h >= HOLD) { s.v = START + s.lv * STEP; s.at = g.elapsed(); s.lv++; s.st = 3; s.t = 1.5; s.p = 0; g.ctx.event('coins'); g.ctx.update(); }
      } else { s.t -= dt; if (s.t <= 0) { if (s.st === 2 && s.fails >= 3) { s.end = true; g.ctx.event('bust'); } s.st = 0; s.b = s.w = 0; g.ctx.update(); } }
    }
    if (g.seats.every((s) => s.end) && !g.closing) { g.closing = true; g.later(1800, () => g.finishEvent()); }
  },
  rank: (s) => s.v * 1000 - s.fails * 100 - (s.at || 0) / 1000,
  q: (g) => g.seats.map((s) => [s.end ? 4 : s.st, r2(s.st === 1 ? s.h / HOLD : s.p), r2(s.b), s.lv, s.fails, s.pow || 0, s.side || 1]),
  pub: (s) => ({ k: s.st + '-' + s.fails + '-' + s.lv, st: s.st, kg: START + s.lv * STEP, what: THINGS[Math.min(s.lv, THINGS.length - 1)], best: s.v, left: 3 - s.fails, msg: s.v ? `Twój rekord: ${s.v} kg!` : 'Sztanga wygrała. Rewanż przy następnej okazji!' }),
  text: (s) => (s.v ? `${s.v} kg` : 'sztanga ani drgnęła'),
};
module.exports = { sztanga };
