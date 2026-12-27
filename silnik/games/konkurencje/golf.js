'use strict';
// Dziwny minigolf w trzech wymiarach: x w prawo, y w górę ekranu, z to wysokość.
const { num } = require('./klasyczne');
const { shuffle } = require('../../cards');
const R = () => Math.random(), r2 = (v) => Math.round(v * 100) / 100, TAU = Math.PI * 2, BR = 0.25, CUP = 0.45, MAX = 17, RAIL = 0.5;
const box = (x, y, w, h) => [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]];
const arc = (cx, cy, r, a, b, n = 7) => Array.from({ length: n }, (_, i) => { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; return [cx + Math.cos(p) * r, cy + Math.sin(p) * r, cx + Math.cos(q) * r, cy + Math.sin(q) * r]; });

/* Podłoga: x0,y0,x1,y1, wysokość na początku i na końcu, oś nachylenia. air: wisi w powietrzu, więc da się przejechać pod spodem. */
const F = (x0, y0, x1, y1, z, z2 = z, ax = 'x', air = false) => ({ x0, y0, x1, y1, z, z2, ax, air });
const H = {
  within: (f, x, y) => x >= f.x0 - 1e-6 && x <= f.x1 + 1e-6 && y >= f.y0 - 1e-6 && y <= f.y1 + 1e-6,
  base: (f, x, y) => f.z + (f.z2 - f.z) * Math.max(0, Math.min(1, f.ax === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (y - f.y0) / (f.y1 - f.y0))),
  hill: (hills, x, y) => hills.reduce((s, h) => s + h[3] * Math.exp(-((x - h[0]) ** 2 + (y - h[1]) ** 2) / (h[2] * h[2])), 0),
};

/** Dołek: floors, open (krawędzie bez barierki), hills [x,y,promień,wysokość], walls, posts, cup, bot (gdy piłka w prostokącie, celuj tam), move, touch. */
const HOLES = [
  {
    id: 'wiatrak', name: 'Wiatrak na wzgórzu', how: 'Rozpędź piłkę pod górkę i traf w bramę wiatraka, gdy jest otwarta. Za słabo? Wraca na dół!', cup: [27.4, -3.4],
    floors: [F(0, -2.5, 8, 2.5, 0), F(8, -1.5, 12, 1.5, 0, 2), F(12, -3.5, 18, 3.5, 2), F(18, 0, 22, 3, 2, 0.5), F(22, -5, 29, 3, 0.5)], hills: [[4.6, 0.9, 1, 0.3], [25, -1.2, 1.2, 0.45]],
    walls: [...box(14, 1, 2, 2.5), ...box(14, -3.5, 2, 2.5), [26.4, 3, 29, 0.4]], posts: [[17, -1.4, 0.55, 1.1], [23.6, -3.4, 0.6, 1.1]],
    bot: [[0, -3, 8, 3, 13.1, 0, 11.6], [8, -2, 14, 4, 17, 0.6, 7.6], [12, -4, 14, 4, 13, 0], [16, -4, 18, 4, 21, 1.5, 7], [18, -1, 22, 3, 24, 1.6, 5], [22, 0.6, 29, 3, 28, -1], [22, -5, 29, 3, 27.4, -3.4]],
    move(g, t) { const a = t * 1.25; g.m = [r2(a % TAU), (a % (Math.PI / 2)) < 0.9 ? 1 : 0]; g.gate = g.m[1] ? [[14, -1, 14, 1, 2]] : []; },
  },
  {
    id: 'krowa', name: 'Krowa Mućka', how: 'Jedź pastwiskami coraz wyżej albo wrzuć piłkę krowie do pyska. Dokąd ją wypluje? Tego nie wie nawet krowa.', cup: [28, -1.6],
    floors: [F(0, -4, 9, 4.5, 0), F(9, -4, 13, -1, 0, 1.6), F(13, -4, 20, 4.5, 1.6), F(20, 1.2, 24, 4, 1.6, 2.9), F(24, -3.6, 30, 4, 2.9)], hills: [[3.6, -1.4, 1.1, 0.5], [6.4, -2.4, 0.9, 0.4], [16.5, 0.4, 1.5, 0.75]],
    walls: [[17.6, -4, 20, -1.6], [27.4, 4, 30, 1.4]], posts: [[26, -0.4, 0.6, 1.1]], mouth: [5.2, 3.2],
    bot: [[0, 1.8, 9, 5, 7.4, -2.6], [0, -4, 9, 2.4, 14.2, -2.6, 10.6], [9, -4, 13, -1, 15, -2.6, 8], [13, -4, 20, 1, 18.6, 2.6], [13, 0.5, 20, 5, 24.6, 2.7, 9], [20, 1, 24, 4, 25, 2.7, 6], [24, 0.6, 30, 4, 28.4, 1], [24, -4, 30, 4, 28, -1.6]],
    move(g) { g.m = [g.seats.some((s) => s.fly && s.fly.wait > 0) ? 1 : 0]; },
    touch(g, s) { if (s.z < 1 && Math.hypot(s.x - 5.2, s.y - 3.2) < 0.9) { const k = R(), to = k < 0.4 ? [15 + R() * 3, -2 + R() * 2] : k < 0.65 ? [25.5 + R(), 2] : [1.5, -2.6]; s.fly = { wait: 1.3, go: 0, T: 1.2, from: [8.2, 3.4, 1.6], to, up: 5 }; g.ctx.event('gulp'); } },
  },
  {
    id: 'lodowka', name: 'We wnętrzu lodówki', how: 'Zaczynasz na górnej półce i spadasz coraz niżej. Lód jest śliski, jajka sprężyste, a parówka ma dziś trening!', cup: [26.6, 2.2], ice: true,
    floors: [F(0, -2.5, 9, 2.5, 4), F(9, -4, 19, 4, 2), F(19, -5, 29, 4, 0)], open: [[8.9, -3, 9.1, 3], [18.9, -4, 19.1, -0.8]], hills: [],
    walls: [...box(4, -2.5, 1.2, 1.7), ...box(4, 0.9, 1.2, 1.6), [26.6, -5, 29, -2.6]], posts: [[13, 1.6, 0.75, 1.15], [13.6, -1, 0.75, 1.15], [16.6, 2.4, 0.75, 1.15]],
    bot: [[0, -3, 9, 3, 9.4, 0, 4.6], [9, -4, 19, -0.4, 19.4, -1.7, 4.4], [9, -4, 19, 4, 15.2, -2, 3.8], [19, -5, 29, 4, 26.6, 2.2]],
    move(g, t) { const y = Math.sin(t * 1.0) * 3.1 - 0.5; g.m = [r2(y)]; g.gate = [[22.8, y - 1.4, 22.8, y + 1.4, 0], [23.2, y - 1.4, 23.2, y + 1.4, 0]]; },
  },
  {
    id: 'sufit', name: 'Pętla i spacer po suficie', how: 'Rozpędź się na pętli! Potem grawitacja się odwraca: piłka jedzie po suficie, a góra zamienia się z dołem.', cup: [27, 0], flip: [11, 20],
    floors: [F(0, -2.2, 11, 2.2, 0), F(11, -4.5, 20, 4.5, 0), F(20, -4.5, 30, 4.5, 0)], hills: [[27, 0, 1.7, 0.6]], loop: { x: 5.6, w: 1.1, r: 1.7, min: 6.5 },
    walls: [[5.6, 1.1, 5.6, 2.2], [5.6, -2.2, 5.6, -1.1], [11, 2.2, 11, 4.5], [11, -4.5, 11, -2.2], [14.4, -4.5, 14.4, 0.8], [17.4, 4.5, 17.4, -0.8], [20, 4.5, 20, -0.4]], posts: [[23.4, 0.4, 0.7, 1.1]],
    bot: [[0, -3, 5.6, 3, 10, 0, 11.5], [5.6, -3, 11, 3, 12.8, 2.3], [11, 0.9, 14.4, 5, 16, 2.4], [11, -5, 14.4, 1, 13.2, 2.6], [14.4, -5, 17.4, -1.1, 19.4, -2.6], [14.4, -1.2, 17.4, 5, 16, -2.6], [17.4, -5, 20, 5, 22.4, -2.4], [20, -5, 30, 5, 27, 0]],
    move(g) { g.m = []; },
  },
  {
    id: 'babcia', name: 'Babcia broni dołka', how: 'Droga bezpieczna: serpentyną na balkon i rurą w dół. Droga odważna: skok nad stawem. Na końcu czeka babcia z wałkiem, ale czasem drzemie.', cup: [28, 0],
    floors: [F(0, -4.5, 7, -0.6, 0), F(7, -4.5, 12, -1.5, 0, 2), F(12, -4.5, 17, 4.5, 2), F(7, 1.5, 12, 4.5, 3.4, 2), F(1, 0.8, 7, 4.5, 3.4), F(19.8, -4, 30, 4, 1)], open: [[16.9, -1.3, 17.1, 1.3]], hills: [[3.6, -3.6, 0.9, 0.35]],
    walls: [[14.6, -4.5, 17, -2.1], [17, 2.1, 14.6, 4.5]], posts: [[23.4, 2.2, 0.6, 1.1], [23.4, -2.2, 0.6, 1.1]], pipes: [{ at: [2.2, 2.6], r: 0.7, z: 3.4, T: 2.2, v: 6.5, pts: [[2.2, 2.6, 3.4], [1.4, 4.4, 3.8], [3, 6, 4.4], [10, 6.4, 4.2], [17, 5.6, 3.6], [19.6, 2.6, 2.4], [20.8, 0.6, 1.2]] }],
    bot: [[0, -5, 7, -0.5, 14, -3, 10.6], [7, -5, 12, -1, 14.4, -3, 8], [12, -5, 17, -1.2, 14.6, 1.2], [12, -1.4, 17, 1.4, 22, 0, 12.6], [12, 1, 17, 5, 5, 3, 9.4], [7, 1, 12, 5, 4, 2.9, 7], [1, 0.5, 7, 5, 2.2, 2.6], [20, -4, 30, 4, 28, 0]],
    move(g, t, dt) { const c = t % 8.5, nap = c > 5.6; if (!nap) g.gy = (g.gy || 0) + (Math.sin(t * 1.1) * 2.4 - (g.gy || 0)) * Math.min(1, dt * 4); g.gs = Math.max(0, (g.gs || 0) - dt); g.nap = nap; g.m = [r2(g.gy || 0), nap ? 1 : 0, r2(g.gs)]; },
    touch(g, s) { if (g.nap || g.gs > 0 || s.z > 2 || Math.hypot(s.x - 25.6, s.y - g.gy) > 1.35 || Math.hypot(s.vx, s.vy) < 0.4) return; const a = Math.PI + (R() - 0.5) * 1.3; s.vx = Math.cos(a) * 6.5; s.vy = Math.sin(a) * 6.5; g.gs = 0.9; g.ctx.event('boom'); },
  },
  {
    id: 'krety', name: 'Kretowisko i kaczka złodziejka', how: 'Kret w norze wyrzuci piłkę piętro wyżej albo na start. Dalej jest skocznia nad stawem lub wąska kładka. Uwaga na kaczkę!', cup: [28, 2.2],
    floors: [F(0, -5, 10, 5, 0), F(10, -5, 14, -2.6, 0, 2), F(14, -5, 20, -2.6, 2), F(10, -2.6, 18, 5, 2), F(18, 0, 20, 3, 2, 2.8), F(20, -4.6, 23, -3, 2, 1.4), F(23, -4.6, 30.5, 4, 1.4)], open: [[19.9, 0, 20.1, 3]], hills: [[4, 0, 1.2, 0.4], [14, 1.4, 1.3, 0.55]],
    walls: [[18.2, -5, 20, -4.6], [28.4, -4.6, 30.5, -2.5]], posts: [[26, 0, 0.6, 1.1]], moles: [[7.6, 3.2], [8, 0], [7, -2.6]],
    bot: [[0, -5, 10, -3.4, 15, -3.9, 11], [0, -5, 10, 5, 8, 0], [10, -5, 14, -2.6, 16, -3.8, 8], [14, -5, 20, -2.7, 24.5, -3.8, 8], [10, -3, 18, 5, 23, 1.5, 11.5], [18, 0, 20, 3, 23, 1.5, 11], [20, -5, 23, -2.8, 25, -3.8, 5], [23, -5, 31, 4, 28, 2.2]],
    move(g, t, dt) {
      const k = Math.floor(t / 1.7), d = g.duck || (g.duck = { x: 17, y: 3, tx: 12, ty: 0, z: 2, cd: 5, has: null }), near = (x) => (x < 19 ? 2 : 1.4);
      g.up = k % 3; d.cd -= dt; const go = () => { const far = R() < 0.5; d.tx = far ? 24 + R() * 5 : 11 + R() * 6; d.ty = R() * 5.5 - 2.2; };
      const l = Math.hypot(d.tx - d.x, d.ty - d.y); if (l < 0.3) { if (d.has) { d.has.fly = null; d.has.z = near(d.x); d.has = null; d.cd = 6; } go(); } else { const v = d.has ? 4.4 : 2.1; d.x += (d.tx - d.x) / l * v * dt; d.y += (d.ty - d.y) / l * v * dt; d.f = d.tx > d.x ? 1 : -1; }
      d.z = near(d.x) + (d.has || (d.x > 18 && d.x < 23.4) ? 0.9 : 0); if (d.has) Object.assign(d.has, { x: d.x, y: d.y, z: d.z, vx: 0, vy: 0, vz: 0 });
      g.m = [r2(d.x), r2(d.y), r2(d.z), d.f || 1, d.has ? 1 : 0, g.up];
    },
    touch(g, s) {
      if (s.z < 1) for (const m of this.moles) if (Math.hypot(s.x - m[0], s.y - m[1]) < 0.62 && Math.hypot(s.vx, s.vy) < 11) { const good = R() < 0.62; s.fly = { wait: 0.9, go: 0, T: 1.1, from: [m[0], m[1], 0.3], to: good ? [11.5 + R() * 5, -1.6 + R() * 5] : [1.5, R() * 6 - 3], up: 4.5 }; g.ctx.event('gulp'); return; }
      const d = g.duck; if (!d.has && d.cd <= 0 && s.x > 10.5 && Math.abs(s.z - d.z) < 0.6 && Math.hypot(s.x - d.x, s.y - d.y) < 0.75) { d.has = s; s.fly = { duck: true }; const far = R() < 0.5; d.tx = far ? 24 + R() * 5 : 11 + R() * 6; d.ty = R() * 5.5 - 2.2; g.ctx.event('chip'); }
    },
  },
];

/* Barierki powstają same: wszędzie tam, gdzie podłoga się kończy albo obok jest wyższe piętro. */
function rails(D) {
  const out = [], hit = (x, y) => D.floors.filter((f) => H.within(f, x, y)), open = (x, y) => (D.open || []).some((o) => x >= o[0] && x <= o[2] && y >= o[1] && y <= o[3]);
  for (const f of D.floors) for (const [ax, ay, bx, by, nx, ny] of [[f.x0, f.y0, f.x1, f.y0, 0, -1], [f.x1, f.y0, f.x1, f.y1, 1, 0], [f.x1, f.y1, f.x0, f.y1, 0, 1], [f.x0, f.y1, f.x0, f.y0, -1, 0]]) {
    const len = Math.hypot(bx - ax, by - ay), n = Math.round(len / 0.1); let cur = null;
    const flush = () => { if (cur && cur.b - cur.a > 0.02) { const p = (k) => [r2(ax + (bx - ax) * k), r2(ay + (by - ay) * k)], a = p(cur.a), b = p(cur.b); out.push([...a, ...b, r2(H.base(f, ...a)), r2(H.base(f, ...b)), cur.h]); } cur = null; };
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = H.base(f, x, y), o = hit(x + nx * 0.05, y + ny * 0.05).filter((q) => q !== f);
      const same = o.some((q) => Math.abs(H.base(q, x, y) - z) < 0.3), high = o.find((q) => !q.air && H.base(q, x, y) >= z + 0.3), h = same ? 0 : high ? r2(H.base(high, x, y) - z) : open(x, y) ? 0 : RAIL;
      if (!h) flush(); else if (cur && Math.abs(cur.h - h) < 0.25) cur.b = (i + 1) / n; else { flush(); cur = { a: i / n, b: (i + 1) / n, h }; }
    }
    flush();
  }
  return out;
}

/** Odbicie kulki od odcinka [x1,y1,x2,y2,z1,z2,wysokość]. */
function bounce(s, w, k = 0.72) {
  const dx = w[2] - w[0], dy = w[3] - w[1], u = Math.max(0, Math.min(1, ((s.x - w[0]) * dx + (s.y - w[1]) * dy) / (dx * dx + dy * dy || 1))), nx = s.x - w[0] - dx * u, ny = s.y - w[1] - dy * u, d = Math.hypot(nx, ny);
  if (d >= BR || d < 1e-6) return false;
  const z = w[4] + (w[5] - w[4]) * u; if (s.z > z + w[6] - 0.06 || s.z < z - 0.5) return false;
  const a = nx / d, b = ny / d, v = s.vx * a + s.vy * b; s.x += a * (BR - d); s.y += b * (BR - d);
  if (v < 0) { s.vx -= (1 + k) * v * a; s.vy -= (1 + k) * v * b; }
  return v < -1.5;
}
const plural = (n) => (n === 1 ? 'jedno uderzenie!' : `${n} ${n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'uderzenia' : 'uderzeń'}`);

function make(D) {
  /* Podłoga pod piłką: najwyższa, która nie jest nad nią. */
  const under = (x, y, z) => { let best = null; for (const f of D.floors) if (H.within(f, x, y)) { const h = H.base(f, x, y); if (h <= z + 0.4 && (!best || h > best.h)) best = { f, h }; } return best; };
  const height = (x, y, z) => { const b = under(x, y, z); return b ? b.h + H.hill(D.hills, x, y) : null; };
  const slope = (x, y, z) => { const b = under(x, y, z); if (!b) return [0, 0]; const f = b.f, k = f.ax === 'x' ? (f.z2 - f.z) / (f.x1 - f.x0) : (f.z2 - f.z) / (f.y1 - f.y0), e = 0.04, gx = (H.hill(D.hills, x + e, y) - H.hill(D.hills, x - e, y)) / (2 * e), gy = (H.hill(D.hills, x, y + e) - H.hill(D.hills, x, y - e)) / (2 * e); return [gx + (f.ax === 'x' ? k : 0), gy + (f.ax === 'y' ? k : 0)]; };
  const top = (x, y) => height(x, y, 99) || 0;
  const walls = D.walls.map((w) => { const z = r2(top((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)); return [...w, z, z, 1.1]; }), posts = D.posts.map((p) => [...p, r2(top(p[0], p[1]))]), rail = rails(D), all = rail.concat(walls), cup = [...D.cup, r2(top(...D.cup))];
  const info = { hole: D.id, floors: D.floors, hills: D.hills, rails: rail, walls, posts, cup, moles: D.moles || null, flip: D.flip || null, loop: D.loop || null, pipes: (D.pipes || []).map((p) => p.pts) };
  const slow = D.ice ? 1.4 : 3.0, G = 9, FALL = 15;
  const flipped = (s) => !!D.flip && s.x > D.flip[0] && s.x < D.flip[1];
  const lost = (g, s) => { g.ctx.event('splash'); s.wet = (s.wet || 0) + 1; s.fly = { wait: 1, go: 0, T: 0.01, from: s.safe, to: s.safe, up: 0 }; };

  return {
    id: 'golf-' + D.id, name: D.name, how: D.how, time: 110000, intro: 8500, hz: 20, fixed: true, H: D, info: () => info, height,
    setup(g) { g.closing = false; g.gate = []; g.duck = null; g.m = []; g.gy = g.gs = 0; const o = shuffle(g.seats.slice()), f = D.floors[0], mid = (f.y0 + f.y1) / 2; o.forEach((s, i) => { Object.assign(s, { x: 1.3 + (i % 2) * 0.1, y: mid + (i - (o.length - 1) / 2) * Math.min(0.62, (f.y1 - f.y0 - 0.9) / Math.max(1, o.length - 1)), z: f.z, vx: 0, vy: 0, vz: 0, air: false, n: 0, wet: 0, fly: null, aim: null, still: true, rest: 0, wait: 1 + R() * 2 }); s.safe = [s.x, s.y, s.z]; }); D.move(g, 0, 0.05); },
    act(g, s, a) {
      if (s.end) return;
      const an = num(a.a, -7, 7), p = num(a.p, 0, 1); if (an === null || p === null) return;
      if (a.k === 'aim') s.aim = [an, p]; else if (a.k === 'sling' && s.still && !s.fly) this.shoot(g, s, an, Math.max(0.05, p) * MAX);
    },
    shoot(g, s, a, v) { if (flipped(s)) a = -a; s.safe = [s.x, s.y, s.z]; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.vz = 0; s.n++; s.v = s.n; s.still = false; s.aim = null; s.rest = 0; g.ctx.event('chip'); g.ctx.update(); },
    bot(g, s, dt) {
      if (s.end || !s.still || s.fly) return;
      s.wait -= dt; if (s.wait > 0) return; s.wait = 1.2 + R() * 1.6;
      const b = D.bot.find((q) => s.x >= q[0] - 0.05 && s.x <= q[2] + 0.05 && s.y >= q[1] - 0.05 && s.y <= q[3] + 0.05), again = s.spot && Math.hypot(s.spot[0] - s.x, s.spot[1] - s.y) < 1.2; s.spot = [s.x, s.y]; s.stuck = again ? (s.stuck || 0) + 1 : 0;
      const wild = s.stuck > 2 && s.stuck % 3 === 0, to = !b || wild ? [s.x + R() * 6 - 3, s.y + R() * 6 - 3] : [b[4], b[5]], d = Math.hypot(to[0] - s.x, to[1] - s.y), last = to[0] === D.cup[0];
      let a = Math.atan2(to[1] - s.y, to[0] - s.x) + (R() - 0.5) * (last ? 0.12 : 0.13); if (flipped(s)) a = -a;
      this.shoot(g, s, a, Math.min(MAX, (b && b[6] && !wild ? b[6] * (0.93 + R() * 0.2) : Math.sqrt(2 * slow * d + (last ? 2 * G * Math.max(0, cup[2] - s.z) : 0)) * (last ? 1.16 : 1.04) + (R() - 0.3) * 0.7)));
    },
    /* Loty, rury i pętla: piłka jedzie po torze, a nie według fizyki. */
    carry(g, s, dt) {
      const f = s.fly; if (f.wait > 0) { f.wait -= dt; if (f.wait > 0) return; g.ctx.event(f.up ? 'boom' : 'chip'); }
      f.go += dt; const e = Math.min(1, f.go / f.T);
      if (f.loop) { const a = e * TAU, l = D.loop; s.x = l.x + Math.sin(a) * l.r + e * 0.5; s.z = l.r * (1 - Math.cos(a)); s.y = f.y + e * 0.1; if (e >= 1) { s.fly = null; s.x = l.x + 0.5; s.vx = f.v * 0.85; s.vy = 0; s.z = 0; } return; }
      if (f.pts) { const n = f.pts.length - 1, q = Math.min(n - 1e-6, e * n), i = Math.floor(q), k = q - i, a = f.pts[i], b = f.pts[i + 1]; s.x = a[0] + (b[0] - a[0]) * k; s.y = a[1] + (b[1] - a[1]) * k; s.z = a[2] + (b[2] - a[2]) * k; if (e >= 1) { s.fly = null; const c = f.pts[n - 1], l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1; s.vx = (b[0] - c[0]) / l * f.v; s.vy = (b[1] - c[1]) / l * f.v; s.vz = 0; s.air = true; } return; }
      const z1 = f.to[2] === undefined ? top(f.to[0], f.to[1]) : f.to[2]; s.x = f.from[0] + (f.to[0] - f.from[0]) * e; s.y = f.from[1] + (f.to[1] - f.from[1]) * e; s.z = f.from[2] + (z1 - f.from[2]) * e + 4 * e * (1 - e) * f.up; s.vx = s.vy = s.vz = 0; if (e >= 1) { s.z = z1; s.air = false; s.fly = null; }
    },
    roll(g, s, h) {
      const v = Math.hypot(s.vx, s.vy), ox = s.x;
      if (!s.air) { const q = slope(s.x, s.y, s.z), k = Math.hypot(q[0], q[1]) * G; if (v > 0.05 || k > slow) { s.vx -= q[0] * G * h; s.vy -= q[1] * G * h; const w = Math.hypot(s.vx, s.vy), f = w > 0 ? Math.max(0, w - slow * h) / w : 0; s.vx *= f; s.vy *= f; } else s.vx = s.vy = 0; }
      s.x += s.vx * h; s.y += s.vy * h;
      const l = D.loop; if (l && !s.air && ox < l.x && s.x >= l.x && Math.abs(s.y) < l.w) { if (s.vx > l.min) { s.fly = { loop: true, go: 0, T: Math.max(0.55, 7.5 / s.vx), y: s.y, v: s.vx }; g.ctx.event('ready'); return; } s.x = l.x - 0.02; s.vx *= -0.75; g.ctx.event('fold'); }
      const z0 = s.z, fz = height(s.x, s.y, s.z + 0.05); s.vz -= FALL * h; const zb = s.z + s.vz * h;
      if (fz === null || fz < zb - 0.004) { s.air = fz === null || zb - fz > 0.03 || s.air; s.z = zb; if (!s.air && fz !== null) { s.z = fz; s.vz = (fz - z0) / h; } } else if (s.air && s.vz < -2.5) { s.z = fz; s.vz *= -0.38; g.ctx.event('tick'); } else { s.z = fz; s.vz = s.air ? 0 : Math.max(-20, Math.min(20, (fz - z0) / h)); s.air = false; }
      if (s.z < -1.2) lost(g, s);
    },
    tick(g, dt) {
      const t = g.elapsed() / 1000; D.move(g, t, dt); const N = 6, h = dt / N, gate = g.gate.map((w) => [w[0], w[1], w[2], w[3], w[4], w[4], 1.1]);
      for (const s of g.seats) if (!s.end && s.fly && !s.fly.duck) this.carry(g, s, dt);
      for (let k = 0; k < N; k++) {
        const live = g.seats.filter((s) => !s.end && !s.fly);
        for (const s of live) {
          if (D.touch) D.touch(g, s, h); if (s.fly) continue;
          for (const p of D.pipes || []) if (Math.abs(s.z - p.z) < 0.5 && Math.hypot(s.x - p.at[0], s.y - p.at[1]) < p.r) { s.fly = { pts: p.pts, go: 0, T: p.T, v: p.v }; g.ctx.event('gulp'); } if (s.fly) continue;
          const v = Math.hypot(s.vx, s.vy); if (!s.air && Math.hypot(s.x - cup[0], s.y - cup[1]) < CUP && Math.abs(s.z - cup[2]) < 0.4 && v < 8) { s.end = true; s.x = cup[0]; s.y = cup[1]; s.outAt = g.elapsed(); g.ctx.event(s.n === 1 ? 'win' : 'check'); g.ctx.update(); continue; }
          this.roll(g, s, h); if (s.fly) continue;
          let hit = false; for (const w of all) hit = bounce(s, w) || hit; for (const w of gate) hit = bounce(s, w, 0.9) || hit;
          for (const p of posts) { const a = s.x - p[0], b = s.y - p[1], l = Math.hypot(a, b) || 1, m = p[2] + BR; if (l < m && s.z < p[4] + 1.1 && s.z > p[4] - 0.5) { const u = a / l, w = b / l, q = s.vx * u + s.vy * w; s.x += u * (m - l); s.y += w * (m - l); if (q < 0) { s.vx -= (1 + p[3]) * q * u; s.vy -= (1 + p[3]) * q * w; hit = hit || q < -1.5; } } }
          if (hit) g.ctx.event('tick');
        }
        for (let i = 0; i < live.length; i++) for (let j = 0; j < i; j++) {
          const a = live[i], b = live[j], x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y); if (a.fly || b.fly || a.end || b.end || Math.abs(a.z - b.z) > 0.45 || d >= BR * 2 || d < 1e-6) continue;
          const u = x / d, w = y / d, p = BR * 2 - d, q = (a.vx - b.vx) * u + (a.vy - b.vy) * w; a.x -= u * p / 2; a.y -= w * p / 2; b.x += u * p / 2; b.y += w * p / 2;
          if (q > 0) { a.vx -= q * u * 0.95; a.vy -= q * w * 0.95; b.vx += q * u * 0.95; b.vy += q * w * 0.95; if (q > 1.5) g.ctx.event('tick'); }
        }
      }
      let ch = false;
      for (const s of g.seats) { if (s.end) continue; const v = Math.hypot(s.vx, s.vy), st = !s.fly && !s.air && v < 0.12; s.rest = st ? s.rest + dt : 0; const ok = s.rest > 0.15; if (ok !== s.still && (ok || s.fly || v > 0.6)) { s.still = ok; ch = true; } }
      if (ch) g.ctx.update();
      if (g.seats.every((s) => s.end || !g.ctx.online(s.id)) && !g.closing) { g.closing = true; g.later(1800, () => g.finishEvent()); }
    },
    rank: (s) => (s.end ? 1e7 - s.n * 1e5 - s.outAt / 100 : -Math.hypot(s.x - cup[0], s.y - cup[1])),
    q: (g) => ({ b: g.seats.map((s) => [r2(s.x), r2(s.y), r2(s.z), s.end ? 3 : s.fly ? (s.fly.duck ? 4 : s.fly.wait > 0 ? 1 : 2) : 0, s.aim && s.still ? r2(s.aim[0]) : null, s.aim ? r2(s.aim[1]) : 0, s.n, s.wet || 0]), m: g.m }),
    pub: (s) => ({ k: (s.still ? 's' : 'r') + s.n, still: !!s.still, n: s.n, flip: flipped(s), msg: s.n === 1 ? 'Dołek za pierwszym razem! Szacun!' : 'W dołku! ' + plural(s.n) }),
    text: (s) => (s.end ? plural(s.n) : `bez dołka (${plural(s.n || 0)})`),
  };
}
module.exports = { holes: HOLES.map(make) };
