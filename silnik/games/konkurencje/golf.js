'use strict';
// Dziwny minigolf. Tor leży w układzie x 0..24 (w prawo), y -5..5 (w górę ekranu).
const { num } = require('./klasyczne');
const { shuffle } = require('../../cards');
const R = Math.random, r2 = (v) => Math.round(v * 100) / 100, TAU = Math.PI * 2, BR = 0.25, CUP = 0.45, MAX = 17;
const line = (...p) => p.slice(1).map((q, i) => [p[i][0], p[i][1], q[0], q[1]]);
const box = (x, y, w, h) => line([x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]);
const EDGE = box(0, -5, 24, 10);

/** Każdy dołek: walls (odcinki), posts (słupki [x,y,r,odbicie]), cup, path (podpowiedź dla komputera), move(g,t,dt), touch(g,s,t). */
const HOLES = [
  {
    id: 'wiatrak', name: 'Wiatrak z bagietek', how: 'Odciągnij palec i puść, żeby uderzyć. Przejazd przez wiatrak otwiera się tylko na chwilę!', cup: [21, 2.2], posts: [[16.8, 0.4, 0.8, 1.1]],
    walls: [...box(11, -5, 2, 4), ...box(11, 1, 2, 4)], path: [[10, 0], [14.6, 0], [15.5, -2.2], [21, 2.2]],
    move(g, t) { const a = t * 1.25; g.m = [r2(a % TAU), (a % (Math.PI / 2)) < 0.8 ? 1 : 0]; g.gate = g.m[1] ? [[11, -1, 11, 1]] : []; },
  },
  {
    id: 'krowa', name: 'Krowa Mućka', how: 'Można jechać dookoła albo wrzucić piłkę krowie do pyska. Dokąd ją wypluje? Tego nie wie nawet krowa.', cup: [21.5, 3], posts: [[12, -1, 0.7, 1.1]],
    walls: [...line([8, -5], [8, 2]), ...line([16, 5], [16, -2])], path: [[3, 0], [6.6, 3.4], [9.6, 3.4], [14.4, -3.4], [18, -3.4], [21.5, 3]],
    move(g) { g.m = [g.seats.some((s) => s.fly && !s.fly.go) ? 1 : 0]; },
    touch(g, s) { if (Math.hypot(s.x - 4, s.y - 3.2) < 0.95) { const k = R(), to = k < 0.5 ? [18 + R() * 3, R() * 3 - 1] : k < 0.8 ? [12.5, 2] : [1.5, -3]; s.fly = { wait: 1.3, go: 0, T: 1, from: [6.6, 3.4], to }; g.ctx.event('gulp'); } },
  },
  {
    id: 'lodowka', name: 'We wnętrzu lodówki', how: 'Lód jest śliski, jajka sprężyste, a parówka ma dziś trening. Uderzaj delikatnie!', cup: [21.5, 0], ice: true, posts: [[12.5, 0, 0.75, 1.15], [12.5, 2.9, 0.75, 1.15], [12.5, -2.9, 0.75, 1.15]],
    walls: [...box(7, -5, 1.4, 3.6), ...box(7, 1.8, 1.4, 3.2)], path: [[7.7, 0], [12.5, 1.45], [21.5, 0]],
    move(g, t) { const y = Math.sin(t * 1.1) * 3.1; g.m = [r2(y)]; g.gate = [[17, y - 1.4, 17, y + 1.4], [17.3, y - 1.4, 17.3, y + 1.4]]; },
  },
  {
    id: 'sufit', name: 'Do góry nogami', how: 'W środku toru grawitacja działa na odwrót: piłka jedzie po suficie, a góra zamienia się z dołem!', cup: [21, 2.6], flip: [8, 17], posts: [[12.5, 0, 0.8, 1.1]],
    walls: [...line([8, -5], [8, 0.8]), ...line([17, 5], [17, -0.8])], path: [[6.5, 2.6], [9.6, 2.6], [15.4, -2.8], [18.4, -2.8], [21, 2.6]],
    move(g) { g.m = []; }, touch(g, s, dt) { if (s.x > 8 && s.x < 17) s.vy += dt * 1.1; },
  },
  {
    id: 'babcia', name: 'Babcia broni dołka', how: 'Babcia odbija wałkiem wszystko, co się rusza. Na szczęście czasem ucina sobie drzemkę.', cup: [21.8, 0], posts: [],
    walls: [...line([8, -5], [8, 0.8]), ...line([13, 5], [13, -0.8])], path: [[6.6, 2.6], [9.6, 2.4], [14.4, -2.4], [21.8, 0]],
    move(g, t, dt) { const c = t % 8.5, nap = c > 5.6; if (!nap) g.gy = (g.gy || 0) + (Math.sin(t * 1.1) * 2.6 - (g.gy || 0)) * Math.min(1, dt * 4); g.gs = Math.max(0, (g.gs || 0) - dt); g.nap = nap; g.m = [r2(g.gy || 0), nap ? 1 : 0, r2(g.gs)]; },
    touch(g, s) { if (g.nap || g.gs > 0 || Math.hypot(s.x - 18.6, s.y - g.gy) > 1.35 || Math.hypot(s.vx, s.vy) < 0.4) return; const a = Math.PI + (R() - 0.5) * 1.5; s.vx = Math.cos(a) * 9; s.vy = Math.sin(a) * 9; g.gs = 0.9; g.ctx.event('boom'); },
  },
  {
    id: 'krety', name: 'Krety i kaczka złodziejka', how: 'Krety wypluwają piłki, a kaczka je kradnie. Nikt nie wie po co.', cup: [21.5, -2.8], posts: [],
    walls: [...line([10, -5], [10, -1.5]), ...line([15, 5], [15, 1.2])], moles: [[6, 1.6], [8, -2.6], [12.4, 2.2], [13.4, -1.6], [18.4, -0.4]], path: [[8.4, 0.2], [13, 0], [17, -2], [21.5, -2.8]],
    move(g, t, dt) {
      const k = Math.floor(t / 1.7), d = g.duck || (g.duck = { x: 17, y: 3, tx: 12, ty: 0, cd: 3, has: null });
      g.up = [k % 5, (k * 3 + 2) % 5]; d.cd -= dt;
      const l = Math.hypot(d.tx - d.x, d.ty - d.y); if (l < 0.3) { if (d.has) { d.has.fly = null; d.has = null; d.cd = 4; } d.tx = 3 + R() * 18; d.ty = R() * 7 - 3.5; } else { const v = d.has ? 4.4 : 2.1; d.x += (d.tx - d.x) / l * v * dt; d.y += (d.ty - d.y) / l * v * dt; d.f = d.tx > d.x ? 1 : -1; }
      if (d.has) { d.has.x = d.x; d.has.y = d.y; d.has.vx = d.has.vy = 0; }
      g.m = [r2(d.x), r2(d.y), d.f || 1, d.has ? 1 : 0, ...g.up];
    },
    touch(g, s) {
      for (const i of g.up) { const m = this.moles[i]; if (Math.hypot(s.x - m[0], s.y - m[1]) < 0.8 && !(s.spit > g.elapsed())) { const a = (R() - 0.45) * 3.6; s.vx = Math.cos(a) * 8; s.vy = Math.sin(a) * 8; s.spit = g.elapsed() + 1200; g.ctx.event('splash'); return; } }
      const d = g.duck; if (!d.has && d.cd <= 0 && s.x > 2.5 && Math.hypot(s.x - d.x, s.y - d.y) < 0.75) { d.has = s; s.fly = { duck: true }; d.tx = 3 + R() * 17; d.ty = R() * 7 - 3.5; g.ctx.event('chip'); }
    },
  },
];

/** Odbicie kulki od odcinka. */
function bounce(s, w, k = 0.72) {
  const dx = w[2] - w[0], dy = w[3] - w[1], u = Math.max(0, Math.min(1, ((s.x - w[0]) * dx + (s.y - w[1]) * dy) / (dx * dx + dy * dy || 1))), nx = s.x - w[0] - dx * u, ny = s.y - w[1] - dy * u, d = Math.hypot(nx, ny);
  if (d >= BR || d < 1e-6) return false;
  const a = nx / d, b = ny / d, v = s.vx * a + s.vy * b; s.x += a * (BR - d); s.y += b * (BR - d);
  if (v < 0) { s.vx -= (1 + k) * v * a; s.vy -= (1 + k) * v * b; }
  return v < -1.5;
}
/** Czy z punktu widać punkt (dla komputera). */
function sees(walls, a, b) {
  const c = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return !walls.some((w) => { const p = [w[0], w[1]], q = [w[2], w[3]]; return c(a, b, p) * c(a, b, q) < 0 && c(p, q, a) * c(p, q, b) < 0; });
}
const plural = (n) => (n === 1 ? 'jedno uderzenie!' : `${n} ${n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'uderzenia' : 'uderzeń'}`);

function make(H) {
  const all = EDGE.concat(H.walls), info = { hole: H.id, walls: H.walls, posts: H.posts, cup: H.cup, moles: H.moles || null, flip: H.flip || null };
  const slow = H.ice ? 1.0 : 3.1;
  return {
    id: 'golf-' + H.id, name: H.name, how: H.how, time: 90000, intro: 7500, hz: 20, fixed: true, H, info: () => info,
    setup(g) { g.closing = false; g.gate = []; g.duck = null; g.m = []; g.gy = g.gs = 0; const o = shuffle(g.seats.slice()); o.forEach((s, i) => Object.assign(s, { x: 1.4, y: (i - (o.length - 1) / 2) * 0.62, vx: 0, vy: 0, n: 0, fly: null, aim: null, still: true, rest: 0, wait: 1 + R() * 2 })); H.move(g, 0, 0.05); },
    act(g, s, a) {
      if (s.end) return;
      const an = num(a.a, -7, 7), p = num(a.p, 0, 1); if (an === null || p === null) return;
      if (a.k === 'aim') s.aim = [an, p]; else if (a.k === 'sling' && s.still && !s.fly) this.shoot(g, s, an, Math.max(0.05, p) * MAX);
    },
    shoot(g, s, a, v) { if (H.flip && s.x > H.flip[0] && s.x < H.flip[1]) a = -a; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.n++; s.v = s.n; s.still = false; s.aim = null; s.rest = 0; g.ctx.event('chip'); g.ctx.update(); },
    bot(g, s, dt) {
      if (s.end || !s.still || s.fly) return;
      s.wait -= dt; if (s.wait > 0) return; s.wait = 1.2 + R() * 1.6;
      let to = null; for (const p of H.path) if (sees(all, [s.x, s.y], p) && Math.hypot(p[0] - s.x, p[1] - s.y) > 0.3) to = p;
      if (!to) to = [s.x + R() * 4 - 2, s.y + R() * 4 - 2];
      const d = Math.hypot(to[0] - s.x, to[1] - s.y), last = to[0] === H.cup[0]; let a = Math.atan2(to[1] - s.y, to[0] - s.x) + (R() - 0.5) * (last ? 0.12 : 0.2);
      if (H.flip && s.x > H.flip[0] && s.x < H.flip[1]) a = -a;
      this.shoot(g, s, a, Math.min(MAX, Math.sqrt(2 * slow * d) * (last ? 1.12 : 1.02) + (R() - 0.3) * 0.8));
    },
    tick(g, dt) {
      const t = g.elapsed() / 1000; H.move(g, t, dt);
      const N = 6, h = dt / N;
      for (const s of g.seats) {
        if (s.end || !s.fly || s.fly.duck) continue;
        const f = s.fly; if (f.wait > 0) { f.wait -= dt; continue; } if (!f.go) g.ctx.event('boom'); f.go += dt; const e = Math.min(1, f.go / f.T); s.x = f.from[0] + (f.to[0] - f.from[0]) * e; s.y = f.from[1] + (f.to[1] - f.from[1]) * e; s.vx = s.vy = 0; if (e >= 1) s.fly = null;
      }
      for (let k = 0; k < N; k++) {
        const live = g.seats.filter((s) => !s.end && !s.fly);
        for (const s of live) {
          if (H.touch) H.touch(g, s, h); if (s.fly) continue;
          const v = Math.hypot(s.vx, s.vy), d = Math.hypot(s.x - H.cup[0], s.y - H.cup[1]);
          if (d < CUP && v < 8) { s.end = true; s.x = H.cup[0]; s.y = H.cup[1]; s.outAt = g.elapsed(); g.ctx.event(s.n === 1 ? 'win' : 'check'); g.ctx.update(); continue; }
          if (v > 0) { const f = Math.max(0, v - slow * h) / v; s.vx *= f; s.vy *= f; }
          s.x += s.vx * h; s.y += s.vy * h;
          let hit = false; for (const w of all) hit = bounce(s, w) || hit; for (const w of g.gate) hit = bounce(s, w, 0.9) || hit;
          for (const p of H.posts) { const a = s.x - p[0], b = s.y - p[1], l = Math.hypot(a, b) || 1, m = p[2] + BR; if (l < m) { const u = a / l, w = b / l, q = s.vx * u + s.vy * w; s.x += u * (m - l); s.y += w * (m - l); if (q < 0) { s.vx -= (1 + p[3]) * q * u; s.vy -= (1 + p[3]) * q * w; hit = hit || q < -1.5; } } }
          if (hit) g.ctx.event('tick');
          s.x = Math.max(BR, Math.min(24 - BR, s.x)); s.y = Math.max(-5 + BR, Math.min(5 - BR, s.y));
        }
        for (let i = 0; i < live.length; i++) for (let j = 0; j < i; j++) {
          const a = live[i], b = live[j], x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y); if (a.fly || b.fly || a.end || b.end || d >= BR * 2 || d < 1e-6) continue;
          const u = x / d, w = y / d, p = BR * 2 - d, q = (a.vx - b.vx) * u + (a.vy - b.vy) * w; a.x -= u * p / 2; a.y -= w * p / 2; b.x += u * p / 2; b.y += w * p / 2;
          if (q > 0) { a.vx -= q * u * 0.95; a.vy -= q * w * 0.95; b.vx += q * u * 0.95; b.vy += q * w * 0.95; if (q > 1.5) g.ctx.event('tick'); }
        }
      }
      let ch = false;
      for (const s of g.seats) { if (s.end) continue; const st = !s.fly && Math.hypot(s.vx, s.vy) < 0.12; s.rest = st ? s.rest + dt : 0; const ok = s.rest > 0.15; if (ok !== s.still && (ok || s.fly || Math.hypot(s.vx, s.vy) > 0.6)) { s.still = ok; ch = true; } }
      if (ch) g.ctx.update();
      if (g.seats.every((s) => s.end || !g.ctx.online(s.id)) && !g.closing) { g.closing = true; g.later(1800, () => g.finishEvent()); }
    },
    rank: (s) => (s.end ? 1e7 - s.n * 1e5 - s.outAt / 100 : -Math.hypot(s.x - H.cup[0], s.y - H.cup[1])),
    q: (g) => ({ b: g.seats.map((s) => [r2(s.x), r2(s.y), s.end ? 3 : s.fly ? (s.fly.duck ? 4 : s.fly.go ? 2 : 1) : 0, s.fly && s.fly.go ? r2(Math.min(1, s.fly.go / s.fly.T)) : 0, s.aim && s.still ? r2(s.aim[0]) : null, s.aim ? r2(s.aim[1]) : 0, s.n]), m: g.m }),
    pub: (s, g) => ({ k: (s.still ? 's' : 'r') + s.n, still: !!s.still, n: s.n, flip: !!H.flip && s.x > H.flip[0] && s.x < H.flip[1], msg: s.n === 1 ? 'Dołek za pierwszym razem! Szacun!' : 'W dołku! ' + plural(s.n) }),
    text: (s) => (s.end ? plural(s.n) : `bez dołka (${plural(s.n || 0)})`),
  };
}
module.exports = { holes: HOLES.map(make), sees };
