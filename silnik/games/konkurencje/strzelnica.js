'use strict';
const { num } = require('./klasyczne');
const R = Math.random, r2 = (v) => Math.round(v * 100) / 100, X = 1.6, Y = 0.9;

/* Pole strzelania: x od -1,6 do 1,6 i y od -0,9 (dół) do 0,9 (góra). Telefon przysyła celownik (a) i strzał (f). */
const base = (o) => Object.assign({
  hz: 20, mag: 6, reload: 1.4,
  setup(g) { g.seq = 0; g.t = 0; g.objs = []; g.shots = []; g.seats.forEach((s, i) => Object.assign(s, { x: (i - (g.seats.length - 1) / 2) * 0.35, y: 0, ammo: this.mag, rel: 0, hits: 0, fired: 0, cd: 0 })); this.start(g); },
  act(g, s, a) {
    if (s.end) return;
    if (a.k === 'a' || a.k === 'f') { const x = num(a.x, -X, X), y = num(a.y, -Y, Y); if (x === null || y === null) return; s.x = x; s.y = y; }
    if (a.k === 'r' && s.ammo < this.mag && s.rel <= 0) { s.rel = this.reload; g.ctx.event('fold'); g.ctx.update(); }
    if (a.k === 'f') this.fire(g, s);
  },
  fire(g, s) {
    if (s.cd > 0 || s.rel > 0) return;
    if (s.ammo <= 0) { if (!g.isBot(s.id)) g.ctx.toast(s.id, 'Pusto! Przeładuj.'); return; }
    s.cd = 0.22; s.fired++; s.ammo--;
    const p = this.check(g, s); g.shots.push([g.seats.indexOf(s), r2(s.x), r2(s.y), p]); if (p > 0) s.hits++;
    g.ctx.event(p > 0 ? 'boom' : 'chip'); g.ctx.update();
  },
  tick(g, dt) {
    g.t += dt; for (const s of g.seats) { s.cd -= dt; if (s.rel > 0) { s.rel -= dt; if (s.rel <= 0) { s.ammo = this.mag; g.ctx.update(); } } }
    this.move(g, dt);
  },
  /** Bot prowadzi celownik do upatrzonego celu i czasem pudłuje. */
  bot(g, s, dt) {
    if (s.end) return;
    if (s.ammo <= 0 && s.rel <= 0 && this.mag < 99) return this.act(g, s, { k: 'r' });
    let o = g.objs.find((q) => q.n === s.aim && !q.dead); if (!o) { const l = g.objs.filter((q) => !q.dead); o = l[Math.floor(R() * l.length)]; s.aim = o ? o.n : 0; s.err = [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3]; }
    if (!o) return;
    const dx = o.x + s.err[0] - s.x, dy = o.y + s.err[1] - s.y, d = Math.hypot(dx, dy), v = Math.min(d, dt * 1.5); if (d > 0.001) { s.x += dx / d * v; s.y += dy / d * v; }
    if (d < 0.07 && R() < dt * 1.7) { this.act(g, s, { k: 'f', x: s.x, y: s.y }); s.err = [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3]; }
  },
  q(g) { const z = { a: g.seats.map((s) => [r2(s.x), r2(s.y), s.rel > 0 ? 1 : 0]), o: g.objs.map((o) => [o.n, o.t, r2(o.x), r2(o.y), o.dead ? 1 : 0, o.d || 0]), s: g.shots, m: g.mood || '' }; g.shots = []; return z; },
  pub: (s) => ({ k: [s.ammo, s.rel > 0].join(), ammo: s.ammo, rel: s.rel > 0, hits: s.hits, pts: s.v, msg: 'Koniec amunicji' }),
  text: (s) => `${s.v} pkt, celność ${s.fired ? Math.round((s.hits || 0) / s.fired * 100) : 0}%`,
}, o);

const tarcze = base({
  id: 'tarcze', name: 'Tarcze', how: 'Celuj, ruszając telefonem albo palcem, i strzelaj. Masz tylko 6 strzałów, a środek jest wart 10.', time: 30000, mag: 6, reload: 99,
  start(g) { g.objs = [-1, 0, 1].map((k, i) => ({ n: i + 1, t: 'tarcza', x: k * 1.02, y: 0.1, x0: k * 1.02, r: 0.4, ph: i * 2 })); },
  move(g) { g.objs.forEach((o) => { o.x = o.x0 + Math.sin(g.t * 0.9 + o.ph) * 0.12; o.y = 0.12 + Math.sin(g.t * 1.4 + o.ph) * 0.1; }); for (const s of g.seats) if (s.ammo <= 0 && !s.end) { s.end = true; g.ctx.update(); } },
  check(g, s) { let p = 0; for (const o of g.objs) { const d = Math.hypot(o.x - s.x, o.y - s.y) / o.r; if (d < 1) p = Math.max(p, 10 - Math.floor(d * 10)); } s.v += p; return p; },
});
const puszki = base({
  id: 'puszki', name: 'Puszki po dziadku', how: 'Strącaj puszki z półki. Złota jest warta 5, a krasnal ogrodowy zabiera 3 punkty. Pamiętaj o przeładowaniu!', time: 35000,
  start(g) { for (let i = 0; i < 9; i++) this.put(g, i); },
  put(g, slot) { const r = R(); g.objs.push({ n: ++g.seq, slot, t: r < 0.12 ? 'zlota' : r < 0.27 ? 'krasnal' : 'puszka', x: (slot % 5 - 2 + (slot > 4 ? 0.5 : 0)) * 0.6, y: slot > 4 ? 0.42 : -0.12, at: 0 }); },
  move(g, dt) { for (const o of g.objs.slice()) if (o.dead) { o.dead -= dt; if (o.dead <= 0.01) { g.objs.splice(g.objs.indexOf(o), 1); this.put(g, o.slot); } } else if (o.t !== 'puszka' && (o.at += dt) > 5) { o.t = 'puszka'; o.n = ++g.seq; } },
  check(g, s) { for (const o of g.objs) if (!o.dead && Math.abs(o.x - s.x) < 0.13 && Math.abs(o.y - s.y) < 0.17) { o.dead = 1.3; o.d = s.x < o.x ? 1 : -1; const p = o.t === 'zlota' ? 5 : o.t === 'krasnal' ? -3 : 1; s.v = Math.max(0, s.v + p); return p; } return 0; },
  done: () => false,
});
const kaczki = base({
  id: 'kaczki', name: 'Kaczki', how: 'Kaczki wylatują z trzcin! Zwykła to 1 punkt, szybka 2, a złota 5. Pies tylko czeka, żeby się z Was pośmiać.', time: 45000, mag: 4,
  start(g) { g.next = 0.6; g.mood = ''; g.quiet = 0; },
  move(g, dt) {
    g.next -= dt; g.quiet += dt; if (g.mood && (g.moodT -= dt) < 0) g.mood = '';
    if (g.next < 0) { const n = 1 + Math.floor(R() * (1.4 + g.seats.length * 0.4)); for (let i = 0; i < n; i++) { const t = R() < 0.1 ? 'zlota' : R() < 0.3 ? 'szybka' : 'kaczka', v = t === 'kaczka' ? 0.42 : t === 'szybka' ? 0.72 : 0.9, a = 0.5 + R() * 0.7, d = R() < 0.5 ? 1 : -1; g.objs.push({ n: ++g.seq, t, x: (R() - 0.5) * 2.2, y: -0.75, vx: Math.cos(a) * v * d, vy: Math.sin(a) * v, d, at: 0 }); } g.next = 1.5 + R() * 1.7; }
    for (const o of g.objs) {
      o.at += dt;
      if (o.dead) { o.vy -= 2.6 * dt; o.y += o.vy * dt; continue; }
      o.x += o.vx * dt; o.y += o.vy * dt; if (Math.abs(o.x) > 1.5) { o.vx = -Math.sign(o.x) * Math.abs(o.vx); o.d = Math.sign(o.vx); } if (o.at < 5 && (o.y > 0.8 || (o.y < -0.35 && o.vy < 0))) o.vy = -o.vy; if (R() < dt * 0.7) { o.vx = -o.vx; o.d = Math.sign(o.vx); }
      if (o.at > 5) { o.vy = Math.abs(o.vy) + dt; if (o.y > 1.15) { o.gone = true; g.fled = (g.fled || 0) + 1; if (g.fled % 3 === 0 && g.quiet > 2) { g.mood = 'smiech'; g.moodT = 2.4; g.ctx.event('bust'); } } }
    }
    g.objs = g.objs.filter((o) => !o.gone && o.y > -1.1);
  },
  check(g, s) { let b = null, m = 0.16; for (const o of g.objs) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (!o.dead && d < m) { m = d; b = o; } } if (!b) return 0; b.dead = 1; b.vy = 0.5; g.quiet = 0; const p = b.t === 'zlota' ? 5 : b.t === 'szybka' ? 2 : 1; s.v += p; if (!g.mood && R() < 0.3) { g.mood = 'kaczka'; g.moodT = 2; } return p; },
  done: () => false,
});
module.exports = { tarcze, puszki, kaczki };
