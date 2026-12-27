'use strict';
const { num } = require('./klasyczne');
const { shuffle } = require('../../cards');
const R = Math.random, r2 = (v) => Math.round(v * 100) / 100;

const babajaga = {
  id: 'babajaga', name: 'Baba Jaga patrzy', how: 'Trzymaj palec, żeby biec. Gdy Baba Jaga się odwraca, puść! Pierwsza wpadka cofa na start, druga kończy grę.', time: 60000, hz: 20, goal: 100,
  setup(g) { g.sig = 'run'; for (const s of g.seats) Object.assign(s, { go: 0, sp: 0, life: 2, still: 0 }); this.next(g); },
  next(g) {
    g.sig = 'run'; g.ctx.update();
    g.later(1600 + R() * 3400, () => { g.sig = 'turn'; g.ctx.event('ready'); g.ctx.update(); g.later(650, () => { g.sig = 'look'; g.ctx.update(); g.later(1300 + R() * 1500, () => this.next(g)); }); });
  },
  act(g, s, a) { if (a.k === 'g') s.go = a.g ? 1 : 0; },
  bot(g, s) { if (g.sig === 'run') { s.go = 1; s.react = undefined; } else { if (s.react === undefined) s.react = g.elapsed() + 180 + R() * (R() < 0.12 ? 900 : 380); if (g.elapsed() > s.react) s.go = 0; } },
  tick(g, dt) {
    for (const s of g.seats) {
      if (s.end) continue;
      if (s.still > 0) { s.still -= dt; s.sp = 0; continue; }
      s.sp += ((s.go ? 7.2 : 0) - s.sp) * Math.min(1, dt * (s.go ? 5 : 14)); s.v = Math.min(100, s.v + s.sp * dt);
      if (g.sig === 'look' && s.sp > 1.1) { s.life--; g.ctx.event('bust'); if (s.life > 0) { s.v = 0; s.still = 1.6; s.sp = 0; } else { s.end = true; s.lost = true; } g.ctx.update(); }
      if (!s.end && s.v >= 100) { s.end = true; s.time = g.elapsed(); g.ctx.event('coins'); g.ctx.update(); }
    }
  },
  rank: (s) => (s.time ? 1000 - s.time / 1000 : s.lost ? s.v / 100 : 100 + s.v),
  q: (g) => g.seats.map((s) => [r2(s.sp), s.still > 0 ? 1 : 0]),
  pub: (s, g) => ({ k: [g.sig, s.life].join(), life: s.life, lost: !!s.lost, msg: s.lost ? 'Baba Jaga Cię widziała!' : 'Meta! Baba Jaga nic nie widziała.' }),
  text: (s) => (s.time ? `${(s.time / 1000).toFixed(1).replace('.', ',')} s` : s.lost ? 'przyłapanie na gorącym' : `${Math.round(s.v)} m`),
};

const SHAPES = ['swinka', 'kot', 'kaczka', 'kapec', 'grzyb', 'ogorek', 'czajnik', 'kura'];
const ciastko = {
  id: 'ciastko', name: 'Kruche ciastko', how: 'Wytnij palcem kształt z ciastka: jedź dokładnie po linii. Trzy pęknięcia i po ciastku!', time: 45000, goal: 100,
  setup(g) { g.shape = SHAPES[Math.floor(R() * SHAPES.length)]; for (const s of g.seats) s.crack = 0; },
  act(g, s, a) {
    if (s.end) return;
    if (a.k === 'c') { const p = num(a.p, 0, 1); if (p === null) return; s.v = Math.max(s.v, Math.min(100, Math.round(p * 100))); if (s.v >= 100) { s.end = true; s.time = g.elapsed(); g.ctx.event('coins'); g.ctx.update(); } } else if (a.k === 'crack') { s.crack++; g.ctx.event('chip'); if (s.crack >= 3) { s.end = true; s.boom = true; g.ctx.event('bust'); } g.ctx.update(); }
  },
  bot(g, s, dt) { if (s.end) return; s.speed = s.speed || 4 + R() * 3; s.acc = (s.acc || s.v) + s.speed * dt; this.act(g, s, { k: 'c', p: s.acc / 100 }); if (!s.end && R() < dt * 0.045) this.act(g, s, { k: 'crack' }); },
  rank: (s) => (s.boom ? s.v / 100 : s.time ? 1000 - s.time / 1000 - s.crack * 4 : 100 + s.v),
  info: (g) => ({ shape: g.shape }),
  pub: (s) => ({ k: 1, crack: s.crack, msg: s.boom ? 'Chrup! Ciastko w kawałkach.' : 'Idealnie wycięte!' }),
  text: (s) => (s.boom ? 'okruszki' : s.time ? `${(s.time / 1000).toFixed(1).replace('.', ',')} s${s.crack ? `, pęknięcia: ${s.crack}` : ''}` : `${s.v}%`),
};

const krzesla = {
  id: 'krzesla', name: 'Gorące krzesła', how: 'Tańczcie! Gdy na ekranie pojawi się „SIADAJ!”, stuknij. Kto ostatni, ten odpada. Kto za wcześnie, ten też ryzykuje!', time: 120000, fixed: true,
  setup(g) { g.no = 0; this.dance(g); },
  alive: (g) => g.seats.filter((s) => !s.end),
  dance(g) {
    g.no++; g.sig = 'dance'; const no = g.no; for (const s of g.seats) s.hit = null;
    g.later(2200 + R() * 4200, () => { g.sig = 'sit'; g.ctx.event('go'); g.ctx.update(); for (const s of this.alive(g)) if (g.isBot(s.id)) this.mark(g, s, 300 + R() * 420, true); g.later(2200, () => { if (g.no === no && g.sig === 'sit') this.judge(g); }); this.check(g); });
    g.ctx.update();
  },
  mark(g, s, ms) { if (s.hit === null && !s.end) s.hit = Math.round(ms); },
  act(g, s, a) { if (s.end) return; if (a.k === 'early' && g.sig === 'dance') this.mark(g, s, 1900); else if (a.k === 'ms' && g.sig === 'sit') { const ms = num(a.ms, 90, 1800); if (ms !== null) this.mark(g, s, ms); } else return; g.ctx.update(); this.check(g); },
  check(g) { if (g.sig === 'sit' && this.alive(g).every((s) => s.hit !== null || !g.ctx.online(s.id))) this.judge(g); },
  judge(g) {
    g.sig = 'shown'; const l = this.alive(g); for (const s of l) if (s.hit === null) s.hit = 2000 + R();
    l.sort((a, b) => b.hit - a.hit); const n = l.length > 5 ? 2 : 1; // przy tłumie odpadają po dwie osoby
    l.slice(0, Math.min(n, l.length - 1)).forEach((s, i) => { s.end = true; s.v = g.no * 10 + i; }); g.ctx.event('bust'); g.ctx.update();
    g.later(2600, () => { const k = this.alive(g); if (k.length <= 1) { k.forEach((s) => { s.v = 1e4; }); g.finishEvent(); } else this.dance(g); });
  },
  left(g) { if (this.alive(g).length <= 1) g.finishEvent(); else this.check(g); },
  info: (g) => ({ chairs: Math.max(1, krzesla.alive(g).length - (krzesla.alive(g).length > 5 ? 2 : 1)) }),
  pub: (s, g) => ({ k: [g.no, g.sig, s.hit].join(), out: s.end, msg: 'Zabrakło krzesła! Podłoga też jest wygodna.' }),
  text: (s) => (s.v >= 1e4 ? 'ostatnie krzesło' : `runda ${Math.max(1, Math.floor(s.v / 10))}`),
};

const most = {
  id: 'most', name: 'Szklany most', how: 'Zapamiętaj, które szyby świecą! Potem w każdym rzędzie wybierz lewą albo prawą. Dwa błędy i lecisz w poduszki.', time: 120000, fixed: true, rows: 8,
  setup(g) {
    g.path = Array.from({ length: this.rows }, () => (R() < 0.5 ? 0 : 1)); g.row = -1; g.sig = 'show'; for (const s of g.seats) Object.assign(s, { life: 2, pick: null, bad: null });
    g.ctx.update(); g.later(5200, () => this.step(g));
  },
  alive: (g) => g.seats.filter((s) => !s.end),
  step(g) {
    g.row++; g.sig = 'pick'; const row = g.row; for (const s of g.seats) { s.pick = null; s.bad = null; }
    for (const s of this.alive(g)) if (g.isBot(s.id)) g.later(900 + R() * 2200, () => { if (g.row === row && g.sig === 'pick') this.act(g, s, { k: 'side', i: R() < 0.93 - row * 0.05 ? g.path[row] : 1 - g.path[row] }); });
    g.later(7000, () => { if (g.row === row && g.sig === 'pick') this.judge(g); }); g.ctx.update();
  },
  act(g, s, a) { if (a.k !== 'side' || (a.i !== 0 && a.i !== 1) || g.sig !== 'pick' || s.pick !== null || s.end) return; s.pick = a.i; g.ctx.event('chip'); g.ctx.update(); this.check(g); },
  check(g) { if (g.sig === 'pick' && this.alive(g).every((x) => x.pick !== null || !g.ctx.online(x.id))) this.judge(g); },
  judge(g) {
    g.sig = 'shown'; let crash = false;
    for (const s of this.alive(g)) { if (s.pick === null) s.pick = R() < 0.5 ? 0 : 1; s.bad = s.pick !== g.path[g.row]; if (s.bad) { crash = true; s.life--; if (s.life <= 0) { s.end = true; } } else s.v++; }
    g.ctx.event(crash ? 'boom' : 'check'); g.ctx.update();
    g.later(2400, () => { if (g.row + 1 >= this.rows || !this.alive(g).length) g.finishEvent(); else this.step(g); });
  },
  left(g) { if (!this.alive(g).length) g.finishEvent(); else this.check(g); },
  rank: (s) => (s.end ? s.v : 100 + s.v),
  info: (g) => ({ row: g.row, rows: most.rows, path: g.sig === 'show' ? g.path : g.path.map((p, i) => (i < g.row || (i === g.row && g.sig === 'shown') ? p : null)) }),
  pub: (s, g) => ({ k: [g.row, g.sig, s.pick].join(), pick: g.sig === 'shown' ? s.pick : null, set: s.pick !== null, bad: s.bad, life: s.life, msg: 'Brzdęk! Lecisz w poduszki.' }),
  text: (s) => (s.end ? `rząd ${s.v + 1}` : `cały most, błędy: ${2 - s.life}`),
};
module.exports = { babajaga, ciastko, krzesla, most };
