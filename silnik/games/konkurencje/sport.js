'use strict';
const { shuffle } = require('../../cards');
const { num } = require('./klasyczne');
const R = Math.random, r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Odpadanie: im później, tym lepsze miejsce. */
const lasted = (s) => (s.end ? s.outAt : 1e9);
const out = (g, s, why) => { if (s.end) return; s.end = true; s.why = why; s.outAt = g.elapsed(); g.ctx.event('bust'); g.ctx.update(); };
/** Koniec, gdy na placu boju zostaje jedna osoba. */
const lastOne = (g) => { const left = g.seats.filter((s) => !s.end).length; if (left <= 1 && !g.closing) { g.closing = true; g.later(1800, () => g.finishEvent()); } };

const curling = {
  id: 'curling', name: 'Curling', how: 'Odciągnij kamień palcem i puść. Gdy jedzie, szoruj lód, żeby dojechał dalej! Trzy rundy.', time: 90000, hz: 20, fixed: true, L: 34, rounds: 3,
  setup(g) { g.no = 0; for (const s of g.seats) s.v = 0; this.aim(g); },
  aim(g) {
    g.no++; g.sig = 'aim';
    const o = shuffle(g.seats.slice()), n = o.length;
    o.forEach((s, i) => { s.x = 0; s.y = (i - (n - 1) / 2) * Math.min(1.3, 8 / n); s.vx = s.vy = 0; s.shot = null; s.got1 = null; s.sweep = 0; s.gone = false; if (g.isBot(s.id)) s.shot = { a: Math.atan2(-s.y, 34) + (R() - 0.5) * 0.05, p: 0.72 + R() * 0.12 }; });
    const no = g.no; g.later(9000, () => { if (g.no === no && g.sig === 'aim') this.go(g); });
    g.ctx.update();
  },
  go(g) {
    g.sig = 'slide'; g.slide = 0;
    for (const s of g.seats) { const q = s.shot || { a: (R() - 0.5) * 0.3, p: 0.35 }, v = 3 + q.p * 8.2; s.vx = Math.cos(q.a) * v; s.vy = Math.sin(q.a) * v; }
    g.ctx.event('go'); g.ctx.update();
  },
  act(g, s, a) {
    if (a.k === 'sling' && g.sig === 'aim' && !s.shot) { const an = num(a.a, -0.5, 0.5), p = num(a.p, 0.05, 1); if (an === null || p === null) return; s.shot = { a: an, p }; g.ctx.update(); if (g.seats.every((x) => x.shot || !g.ctx.online(x.id))) this.go(g); } else if (a.k === 'n' && g.sig === 'slide') { const n = num(a.n, 0, 2); if (n !== null) s.sweep = Math.min(1, s.sweep + n * 0.5); }
  },
  tick(g, dt) {
    if (g.sig !== 'slide') return;
    g.slide += dt;
    let move = false;
    for (const s of g.seats) {
      if (s.gone) continue;
      if (g.isBot(s.id)) { const stop = s.x + s.vx * s.vx / 2 / 2.1; s.sweep = stop < this.L ? 0.8 : 0; }
      const v = Math.hypot(s.vx, s.vy); s.sweep = Math.max(0, s.sweep - dt * 1.6);
      if (v < 0.12) { s.vx = s.vy = 0; continue; }
      move = true;
      const f = Math.min(v, 2.1 * (1 - s.sweep * 0.42) * dt); s.vx -= s.vx / v * f; s.vy -= s.vy / v * f; s.x += s.vx * dt; s.y += s.vy * dt;
      if (Math.abs(s.y) > 5.6 || s.x > 41) { s.gone = true; g.ctx.event('splash'); }
    }
    for (let i = 0; i < g.seats.length; i++) for (let j = i + 1; j < g.seats.length; j++) {
      const a = g.seats[i], b = g.seats[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01; if (d > 1 || a.gone || b.gone) continue;
      const nx = dx / d, ny = dy / d, k = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, o = (1 - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
      if (k > 0) { a.vx -= k * nx * 0.95; a.vy -= k * ny * 0.95; b.vx += k * nx * 0.95; b.vy += k * ny * 0.95; if (k > 0.6) g.ctx.event('chip'); }
    }
    if ((!move && g.slide > 0.6) || g.slide > 12) {
      g.sig = 'shown';
      for (const s of g.seats) { const d = s.gone ? 99 : Math.hypot(s.x - this.L, s.y); s.got1 = d < 0.7 ? 10 : d < 1.6 ? 7 : d < 2.8 ? 5 : d < 4 ? 3 : 0; s.v += s.got1; }
      g.ctx.update();
      g.later(3200, () => (g.no < this.rounds ? this.aim(g) : g.finishEvent()));
    }
  },
  q: (g) => g.seats.map((s) => [r2(s.x), r2(s.y), s.gone ? 1 : 0, r1(s.sweep)]),
  pub: (s, g) => ({ k: [g.no, g.sig, !!s.shot].join(), set: !!s.shot, got: s.got1, y: r2(s.y || 0) }),
  text: (s) => `${s.v} pkt`,
};

const armata = {
  id: 'armata', name: 'Człowiek z armaty', how: 'Odciągnij palec: kierunek to kąt lufy, długość to siła. Wceluj w basen! Trzy wystrzały.', time: 60000, shots: 3,
  setup(g) { g.far = 38 + Math.round(R() * 34); g.wind = Math.round((R() - 0.5) * 12); for (const s of g.seats) s.fly = []; },
  act(g, s, a) {
    if (a.k !== 'sling' || s.end || g.elapsed() < (s.wait || 0)) return;
    const an = num(a.a, 0.17, 1.4), p = num(a.p, 0.05, 1); if (an === null || p === null) return;
    const v = 10 + p * 21, d = Math.max(1, v * v * Math.sin(2 * an) / 9.8 + g.wind * Math.sin(an) * (0.4 + p)), miss = Math.abs(d - g.far), pts = miss < 1.5 ? 10 : miss < 3 ? 8 : miss < 5 ? 6 : miss < 8 ? 4 : miss < 13 ? 2 : 0;
    s.fly.push([r2(an), r2(p), r1(d), pts]); s.v += pts; s.wait = g.elapsed() + 3300;
    g.ctx.event('boom'); if (pts >= 6) g.later(2200, () => g.ctx.event('splash'));
    if (s.fly.length >= this.shots) g.later(3300, () => { s.end = true; g.ctx.update(); });
    g.ctx.update();
  },
  bot(g, s, dt) { if (s.end || R() > dt * 0.4) return; const n = s.fly.length, an = 0.6 + R() * 0.35, want = g.far + (R() - 0.5) * (26 - n * 8); this.act(g, s, { k: 'sling', a: an, p: clamp((Math.sqrt(want * 9.8 / Math.sin(2 * an)) - 10) / 21, 0.05, 1) }); },
  info: (g) => ({ far: g.far, wind: g.wind }),
  pub: (s, g) => ({ k: (s.fly || []).length, fly: s.fly || [], left: 3 - (s.fly || []).length }),
  text: (s) => `${s.v} pkt`,
};

/** Równowaga: b to przechył, który sam rośnie, a gracz go odbija. */
const sway = (s, dt, x, gust, soft) => { s.w = (s.w || 0) + ((s.b || 0) * soft + x * 5.2 + gust) * dt; s.w *= Math.pow(0.3, dt); s.b = (s.b || 0) + s.w * dt; };
const linoskok = {
  id: 'linoskok', name: 'Spacer po linie', how: 'Trzymaj „Idź” i łap równowagę, przesuwając palec w lewo i prawo albo przechylając telefon. Pod liną jest woda!', time: 50000, hz: 20, goal: 100,
  setup(g) { for (const s of g.seats) { s.b = (R() - 0.5) * 0.2; s.w = 0; s.x = 0; s.go = 0; s.wet = 0; s.falls = 0; s.ph = R() * 9; } },
  act(g, s, a) { if (a.k !== 't') return; const x = num(a.x, -1, 1); if (x !== null) s.x = x; s.go = a.g ? 1 : 0; },
  bot(g, s) { s.go = 1; if (R() < 0.35) s.x = clamp(-(s.b * 1.5 + s.w * 0.7) + (R() - 0.5) * 0.9, -1, 1); },
  tick(g, dt) {
    const t = g.elapsed() / 1000;
    for (const s of g.seats) {
      if (s.end) continue;
      if (s.wet > 0) { s.wet -= dt; if (s.wet <= 0) { s.b = s.w = 0; s.v = Math.floor(s.v / 25) * 25; } continue; }
      sway(s, dt, s.x, (Math.sin(t * 1.3 + s.ph) + Math.sin(t * 2.9 + s.ph * 3) * 0.7) * (0.7 + s.go * 0.6), 2.6);
      if (s.go) s.v = Math.min(100, s.v + dt * 5.2 * (1 - Math.min(0.7, Math.abs(s.b))));
      if (Math.abs(s.b) > 1) { s.wet = 2; s.falls++; g.ctx.event('splash'); }
      if (s.v >= 100) { s.end = true; s.time = g.elapsed(); g.ctx.event('coins'); g.ctx.update(); }
    }
  },
  rank: (s) => (s.end ? 1000 - s.time / 1000 : s.v),
  q: (g) => g.seats.map((s) => [r2(s.b || 0), s.wet > 0 ? 1 : 0, s.go]),
  pub: (s) => ({ k: 1, falls: s.falls, msg: 'Jesteś po drugiej stronie!' }),
  text: (s) => (s.end ? `${(s.time / 1000).toFixed(1).replace('.', ',')} s` : `${Math.round(s.v)} m`) + (s.falls ? `, kąpiele: ${s.falls}` : ''),
};

const windsurfing = {
  id: 'windsurfing', name: 'Windsurfing', how: 'Patrz na chorągiewkę na telewizorze i ustaw żagiel tak samo. Mewę na żaglu przegonisz stukaniem!', time: 55000, hz: 20, goal: 100,
  setup(g) { g.wind = 0; g.aim = 0.5; g.turn = 2; for (const s of g.seats) { s.x = 0; s.sp = 0; s.bad = 0; s.wet = 0; s.gull = 0; } },
  act(g, s, a) { if (a.k === 't') { const x = num(a.x, -1, 1); if (x !== null) s.x = x; } else if (a.k === 'tap' && s.gull > 0) { s.gull--; if (!s.gull) { g.ctx.event('check'); g.ctx.update(); } } },
  bot(g, s, dt) { s.lag = s.lag === undefined ? 0 : s.lag; if (R() < dt * 2.2) s.lag = (R() - 0.5) * 0.7; s.x += clamp(g.wind + s.lag - s.x, -dt * 1.5, dt * 1.5); if (s.gull && R() < dt * 5) { s.gull--; if (!s.gull) g.ctx.update(); } },
  tick(g, dt) {
    g.turn -= dt; if (g.turn < 0) { g.aim = (R() * 2 - 1); g.turn = 1.8 + R() * 2.6; }
    g.wind += clamp(g.aim - g.wind, -dt * 1.1, dt * 1.1);
    for (const s of g.seats) {
      if (s.end) continue;
      if (s.wet > 0) { s.wet -= dt; s.sp = 0; continue; }
      const e = Math.abs(s.x - g.wind), want = s.gull ? 1.2 : Math.max(0.6, 6.4 * (1 - e * 1.25)); s.sp += (want - s.sp) * dt * 1.6; s.v = Math.min(100, s.v + s.sp * dt);
      s.bad = e > 0.8 ? s.bad + dt : Math.max(0, s.bad - dt * 2); if (s.bad > 1.1) { s.wet = 2.2; s.bad = 0; s.gull = 0; s.falls = (s.falls || 0) + 1; g.ctx.event('splash'); g.ctx.update(); }
      if (!s.gull && s.v > 8 && s.v < 90 && R() < dt * 0.05) { s.gull = 6; g.ctx.event('join'); g.ctx.update(); }
      if (s.v >= 100) { s.end = true; s.time = g.elapsed(); g.ctx.event('coins'); g.ctx.update(); }
    }
  },
  rank: (s) => (s.end ? 1000 - s.time / 1000 : s.v),
  q: (g) => [r2(g.wind)].concat(g.seats.map((s) => [r2(s.x), s.wet > 0 ? 1 : 0, s.gull ? 1 : 0, r1(s.sp)])),
  pub: (s) => ({ k: s.gull > 0 ? 1 : 0, gull: s.gull > 0, msg: 'Plaża zdobyta!' }),
  text: linoskok.text,
};

const sumo = {
  id: 'sumo', name: 'Sumo', how: 'Joystickiem biegasz po macie, przyciskiem bierzesz rozpęd. Wypchnij resztę brzuchem! Mata się kurczy.', time: 50000, hz: 30, fixed: true,
  setup(g) { g.closing = false; g.ring = 6.2; const n = g.seats.length; shuffle(g.seats.slice()).forEach((s, i) => { const a = i / n * 6.283; Object.assign(s, { x: Math.cos(a) * 4, y: Math.sin(a) * 4, vx: 0, vy: 0, jx: 0, jy: 0, dash: 0, cd: 0, f: a + 3.14 }); }); },
  act(g, s, a) { if (a.k === 'j') { const x = num(a.x, -1, 1), y = num(a.y, -1, 1); if (x === null || y === null) return; const d = Math.max(1, Math.hypot(x, y)); s.jx = x / d; s.jy = y / d; } else if (a.k === 'b' && s.cd <= 0 && !s.end) { s.dash = 0.35; s.cd = 1.5; g.ctx.event('fold'); } },
  bot(g, s, dt) {
    if (s.end) return;
    const r = Math.hypot(s.x, s.y); let t = null, m = 1e9; for (const o of g.seats) if (o !== s && !o.end) { const d = Math.hypot(o.x - s.x, o.y - s.y) - Math.hypot(o.x, o.y) * 0.4; if (d < m) { m = d; t = o; } }
    const edge = r > g.ring - 1.5, tx = edge || !t ? 0 : t.x, ty = edge || !t ? 0 : t.y, d = Math.hypot(tx - s.x, ty - s.y) || 1; s.jx += ((tx - s.x) / d * 0.85 - s.jx) * dt * 4; s.jy += ((ty - s.y) / d * 0.85 - s.jy) * dt * 4;
    if (t && !edge && Math.hypot(t.x - s.x, t.y - s.y) < 2.6 && s.cd <= 0 && R() < dt * 1.6) this.act(g, s, { k: 'b' });
  },
  tick(g, dt) {
    if (g.elapsed() > 14000) g.ring = Math.max(2.4, g.ring - dt * 0.13);
    const L = g.seats.filter((s) => !s.end);
    for (const s of L) {
      s.cd -= dt; s.dash -= dt; const k = s.dash > 0 ? 34 : 13; s.vx += s.jx * k * dt; s.vy += s.jy * k * dt; const f = Math.pow(0.09, dt); s.vx *= f; s.vy *= f; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.jx, s.jy) > 0.15) s.f = Math.atan2(s.jy, s.jx);
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01; if (d > 1.5) continue;
      const nx = dx / d, ny = dy / d, o = (1.5 - d) / 2, k = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
      if (k > 0) { const wa = a.dash > 0 ? 0.6 : 1.15, wb = b.dash > 0 ? 0.6 : 1.15; a.vx -= k * nx * wa; a.vy -= k * ny * wa; b.vx += k * nx * wb; b.vy += k * ny * wb; if (k > 3) { a.bump = b.bump = (a.bump || 0) + 1; g.ctx.event('chip'); } }
    }
    for (const s of L) if (Math.hypot(s.x, s.y) > g.ring + 0.25) out(g, s, 'poza matą');
    lastOne(g);
  },
  left(g) { lastOne(g); },
  rank: lasted,
  q: (g) => [r2(g.ring)].concat(g.seats.map((s) => [r2(s.x), r2(s.y), r2(s.f), s.dash > 0 ? 1 : 0, s.end ? 1 : 0])),
  pub: () => ({ k: 1, msg: 'Lądujesz poza matą!' }),
  text: (s) => (s.end ? `wytrzymuje ${Math.round(s.outAt / 1000)} s` : 'niepokonany brzuch'),
};

const karate = {
  id: 'karate', name: 'Karate: łamanie desek', how: 'Stuknij, gdy wskazówka jest w zielonym polu. Im celniej, tym więcej desek pęka. Trzy ciosy, coraz szybciej!', time: 40000, shots: 3,
  setup(g) { for (const s of g.seats) s.hits = []; },
  act(g, s, a) {
    if (a.k !== 'cios' || s.end || g.elapsed() < (s.wait || 0)) return;
    const p = num(a.p, 0, 1); if (p === null) return;
    const n = p > 0.97 ? 10 : p < 0.35 ? 0 : Math.round(1 + (p - 0.35) / 0.62 * 8); s.hits.push(n); s.v += n; s.wait = g.elapsed() + 1700;
    g.ctx.event(n ? 'boom' : 'bust'); if (s.hits.length >= 3) g.later(1700, () => { s.end = true; g.ctx.update(); }); g.ctx.update();
  },
  bot(g, s, dt) { if (!s.end && R() < dt * 0.6) this.act(g, s, { k: 'cios', p: R() < 0.12 ? 0.2 : 0.5 + R() * 0.5 }); },
  pub: (s) => ({ k: (s.hits || []).length, hits: s.hits || [], msg: s.v ? `Pęka ${s.v} desek!` : 'Deski całe, ręka nie.' }),
  text: (s) => `${s.v} desek`,
};

const poduszki = {
  id: 'poduszki', name: 'Bitwa na poduszki', how: 'Stoicie na belce nad błotem. Łap równowagę palcem lub przechyłem, a przyciskiem albo machnięciem telefonu wal poduszką!', time: 55000, hz: 20, fixed: true,
  setup(g) { g.closing = false; const n = g.seats.length; shuffle(g.seats.slice()).forEach((s, i) => Object.assign(s, { p: (i - (n - 1) / 2) * 2.4, b: 0, w: 0, x: 0, f: i < n / 2 ? 1 : -1, cd: 1 + R(), sw: 0, ph: R() * 9 })); },
  act(g, s, a) {
    if (s.end) return;
    if (a.k === 't') { const x = num(a.x, -1, 1); if (x !== null) s.x = x; } else if (a.k === 'b' && s.cd <= 0 && Math.abs(s.b) < 0.95) {
      s.cd = 0.75; s.sw = (s.sw || 0) + 1; const t = this.near(g, s); let ok = false;
      if (t && Math.abs(t.p - s.p) < 2) { ok = true; const d = Math.sign(t.p - s.p) || 1; t.w += d * (1.15 + R() * 0.6 + g.elapsed() / 60000); t.p += d * 0.25; t.hitBy = s.id; t.fl = (t.fl || 0) + 1; }
      s.w += s.f * (ok ? 0.25 : 0.75); g.ctx.event(ok ? 'chip' : 'fold');
    }
  },
  near(g, s) { let t = null, m = 1e9; for (const o of g.seats) if (o !== s && !o.end) { const d = Math.abs(o.p - s.p); if (d < m) { m = d; t = o; } } return t; },
  bot(g, s, dt) { if (R() < 0.3) s.x = clamp(-(s.b * 1.4 + s.w * 0.6) + (R() - 0.5) * 0.9, -1, 1); if (s.cd <= 0 && R() < dt * 0.9 && Math.abs(s.b) < 0.45) this.act(g, s, { k: 'b' }); },
  tick(g, dt) {
    const t = g.elapsed() / 1000;
    for (const s of g.seats) {
      if (s.end) continue;
      s.cd -= dt; sway(s, dt, s.x, (Math.sin(t * 1.7 + s.ph) + Math.sin(t * 3.1 + s.ph * 2) * 0.6) * (0.5 + t * 0.03), 2.2);
      const o = this.near(g, s); if (o) { s.f = o.p > s.p ? 1 : -1; const d = Math.abs(o.p - s.p); if (d > 1.6) s.p += s.f * dt * 1.1; else if (d < 1.15) s.p -= s.f * dt * 1.6; }
      if (Math.abs(s.b) > 1) { g.ctx.event('splash'); if (s.hitBy) { const h = g.seats.find((x) => x.id === s.hitBy); if (h) h.ko = (h.ko || 0) + 1; } out(g, s, 'błoto'); }
    }
    lastOne(g);
  },
  left(g) { lastOne(g); },
  rank: lasted,
  q: (g) => g.seats.map((s) => [r2(s.p), r2(s.b), s.f, s.sw, s.fl || 0, s.end ? 1 : 0]),
  pub: () => ({ k: 1, msg: 'Plusk! Błoto jest zdrowe na cerę.' }),
  text: (s) => (s.end ? 'kąpiel w błocie' : 'sucha stopa') + (s.ko ? `, zrzuca: ${s.ko}` : ''),
};

const sztafeta = {
  id: 'sztafeta', name: 'Sztafeta z jajkiem', how: 'Dwie drużyny. Trzymaj „Biegnij” i pilnuj jajka na łyżce, a na zmianie oboje stuknijcie w tej samej chwili!', time: 80000, hz: 20, teams: true, fixed: true,
  setup(g) {
    const o = shuffle(g.seats.slice()), T = [[], []]; o.forEach((s, i) => { s.team = i % 2; T[i % 2].push(s.id); s.x = 0; s.go = 0; });
    const n = Math.max(2, T[0].length, T[1].length); g.legs = n; g.tm = T.map((l) => ({ run: Array.from({ length: n }, (_, i) => l[i % l.length]), leg: 0, p: 0, e: 0, w: 0, st: 'run', tap: {}, wait: 0, eggs: 0, end: 0 }));
  },
  who: (g, id) => { const t = g.tm.find((x) => x.run[x.leg] === id); if (t) return { t, giver: true }; const u = g.tm.find((x) => x.st === 'pass' && x.run[x.leg + 1] === id); return u ? { t: u, giver: false } : null; },
  act(g, s, a) {
    const w = this.who(g, s.id); if (!w) return;
    if (a.k === 't' && w.giver) { const x = num(a.x, -1, 1); if (x !== null) s.x = x; s.go = a.g ? 1 : 0; } else if (a.k === 'tap' && w.t.st === 'pass') this.tap(g, w.t, w.giver ? 0 : 1);
  },
  tap(g, t, side) {
    const now = g.elapsed(); t.tap[side] = now; const o = t.tap[1 - side], solo = t.run[t.leg] === t.run[t.leg + 1];
    if (solo || (o !== undefined && now - o < 650)) { t.leg++; t.st = 'run'; t.e = t.w = 0; t.tap = {}; g.ctx.event('check'); g.ctx.update(); }
  },
  bot(g, s, dt) {
    const w = this.who(g, s.id); if (!w) return;
    if (w.t.st === 'pass') { const o = w.t.tap[w.giver ? 1 : 0], now = g.elapsed(); if ((o !== undefined && now - o < 500 && R() < dt * 6) || R() < dt * 1.1) this.tap(g, w.t, w.giver ? 0 : 1); return; }
    s.go = Math.abs(w.t.e) < 0.7 ? 1 : 0; if (R() < 0.4) s.x = clamp(-(w.t.e * 1.5 + w.t.w * 0.7) + (R() - 0.5) * 0.7, -1, 1);
  },
  tick(g, dt) {
    const time = g.elapsed() / 1000;
    g.tm.forEach((t, i) => {
      if (t.end) return;
      if (t.wait > 0) { t.wait -= dt; return; }
      const s = g.seats.find((x) => x.id === t.run[t.leg]);
      if (t.st === 'pass') { if (t.tap[0] !== undefined || t.tap[1] !== undefined) { const m = Math.min(t.tap[0] === undefined ? 1e9 : t.tap[0], t.tap[1] === undefined ? 1e9 : t.tap[1]); if (g.elapsed() - m > 650) { t.tap = {}; t.eggs++; t.wait = 1; g.ctx.event('bust'); } } return; }
      if (!s) return;
      const q = { b: t.e, w: t.w }; sway(q, dt, s.x, (Math.sin(time * 2.1 + i * 4) + Math.sin(time * 4.3 + i) * 0.6) * (0.5 + s.go * 0.8), 2.3); t.e = q.b; t.w = q.w;
      if (s.go) t.p = Math.min(1, t.p + dt * 0.17);
      if (Math.abs(t.e) > 1) { t.e = t.w = 0; t.p = 0; t.eggs++; t.wait = 1.4; g.ctx.event('bust'); }
      if (t.p >= 1) { t.p = 0; if (t.leg + 1 >= g.legs) { t.end = g.elapsed(); g.ctx.event('coins'); if (g.tm.every((x) => x.end)) g.later(1500, () => g.finishEvent()); else g.later(9000, () => g.finishEvent()); } else { t.st = 'pass'; t.tap = {}; } g.ctx.update(); }
    });
  },
  left(g, id) { for (const t of g.tm) { const o = g.seats.find((s) => g.tm.indexOf(t) === s.team); if (!o) { t.run = t.run.map(() => null); } else t.run = t.run.map((x) => (x === id ? o.id : x)); } },
  rank: (s, g) => { const t = g.tm[s.team], u = g.tm[1 - s.team], v = (x) => (x.end ? 1e6 - x.end : (x.leg + x.p) * 10); return v(t) > v(u) ? 1 : v(t) < v(u) ? 0 : 1; },
  q: (g) => g.tm.map((t) => [t.leg, r2(t.st === 'pass' ? 1 : t.p), r2(t.e), t.st === 'pass' ? 1 : 0, t.wait > 0 ? 1 : 0, t.eggs, t.end ? 1 : 0]),
  info: (g) => ({ legs: g.legs, run: g.tm.map((t) => t.run) }),
  pub: (s, g) => { const w = sztafeta.who(g, s.id), t = g.tm[s.team]; return { k: [t.leg, t.st, !!w, t.end > 0].join(), role: t.end ? 'end' : !w ? 'wait' : t.st === 'pass' ? 'pass' : 'run', giver: !!(w && w.giver), next: t.run.indexOf(s.id, t.leg + 1) - t.leg }; },
  text: (s, g) => { const t = g.tm[s.team]; return (t.end ? `meta ${(t.end / 1000).toFixed(1).replace('.', ',')} s` : 'nie dobiega') + `, stłuczone jajka: ${t.eggs}`; },
};

module.exports = { curling, armata, linoskok, windsurfing, sumo, karate, poduszki, sztafeta };
