'use strict';
const Pilka = require('./pilka');
const { shuffle } = require('../cards');
const R = () => Math.random(), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[Math.floor(R() * a.length)];

// Kort: x -11.9..11.9, siatka w x = 0, y w górę ekranu. Drużyna 0 stoi po lewej. b.n to liczba odbić od ziemi, b.by to ostatnia uderzająca drużyna.
const L = 11.9, HZ = 30, G = 9.8, NET = 0.95, REACH = 1.7, DIVE = 2.7;
const CLUBS = ['Rakiety z Piwnicy', 'Kapcie Wimbledonu', 'Truskawki ze Śmietaną', 'Klub Złamanej Struny', 'Smecz Pszczyna', 'As i Spółka', 'Siatka na Zakupy', 'Łokieć Tenisisty'];
const EXTRA = ['Wujek Forhend', 'Ciocia Bekhend', 'Pan Smecz', 'Babcia Wola', 'Hrabia Aut', 'Kuzyn Net', 'Sąsiad z Rakietą', 'Pani od WF-u'];
const MAGIC = { banan: 'Piłka skręca jak banan!', duch: 'Piłka duch! Widać ją tylko trochę!', kura: 'To nie piłka, to kura!', ogien: 'Ognisty serw prosto z grilla!' };
const WHY = { dwa: ['Nie do odbioru!', 'Piłka odbiła się dwa razy i poszła do domu!', 'Czysty punkt!'], aut: ['Aut! Piłka zwiedza okolicę!', 'Aut! Sędzia widział to z zamkniętymi oczami!'], siatka: ['Siatka mówi: nie!', 'Prosto w siatkę! Ryb nie złowiono.'] };

class Tenis extends Pilka {
  names(k) { return shuffle((k ? EXTRA : CLUBS).slice()); }
  sim() { const n = this.ctx.opts.pkt, s = Math.floor(R() * n); return R() < 0.5 ? [n, s] : [s, n]; }
  kick(teams) {
    this.unit = 'punkty'; const n = this.cup ? 1 : Math.max(1, Math.ceil((teams[0].length + teams[1].length) / 2)); this.W = n > 1 ? 5.5 : 4.4;
    this.teams = teams.map((ids, t) => ({ name: this.cup ? this.title(t ? this.cur.b : this.cur.a) : this.clubs[t] })); this.score = [0, 0]; this.gold = false; this.units = []; this.shots = [0, 0]; this.items = []; this.threw = new Map(); let k = 0; const ex = this.names(1);
    teams.forEach((ids, t) => { for (let i = 0; i < n; i++) this.units.push({ k: k++, id: ids[i] || null, name: this.cup ? this.title(t ? this.cur.b : this.cur.a) : ex[k % ex.length], team: t, i, n, jx: 0, jy: 0, mag: 0.3, goals: 0 }); });
    this.server = this.s0 = R() < 0.5 ? 0 : 1; this.ball = {}; this.phase = 'gotowi'; this.say = 'Zaraz pierwszy serw!'; this.place(this.server); this.setClock(3500, () => { this.ctx.event('go'); this.go(); });
    if (this.loop) this.ctx.cancel(this.loop); this.last = this.ctx.now(); this.loop = this.ctx.every(1000 / HZ, () => this.beat()); this.ctx.update();
  }
  go() { this.phase = 'gra'; this.say = ''; this.clearClock(); this.wait = 0; this.ctx.update(); }
  lane(u) { return u.n > 1 ? (u.i - (u.n - 1) / 2) * (this.W * 2 / u.n) : 0; }
  place(t) {
    for (const u of this.units) { const s = u.team ? 1 : -1; Object.assign(u, { x: s * (u.n > 1 && u.i % 2 ? 6 : 11.3), y: this.lane(u), vx: 0, vy: 0, f: u.team ? Math.PI : 0, st: 'run', t: 0, cd: 0, sw: 0, arm: '', by: null }); }
    const l = this.units.filter((u) => u.team === t), u = l[(this.score[0] + this.score[1] >> 1) % l.length]; u.x = (t ? 1 : -1) * (L + 0.4); this.rally = 0; this.ball = { x: u.x, y: u.y, z: 1, vx: 0, vy: 0, vz: 0, ay: 0, own: u, by: t, n: 0, fx: '', lx: 0, ly: 0, T: 0 };
  }
  /* ---------- przyciski ---------- */
  onAction(id, a) {
    if (a.k !== 'r') return super.onAction(id, a); const now = this.ctx.now(); // widownia rzuca coś na kort
    if (this.phase !== 'gra' || !this.b0(id) || this.items.length > 4 || now < (this.threw.get(id) || 0)) return; this.threw.set(id, now + 7000); this.items.push({ x: (R() < 0.5 ? -1 : 1) * (4 + R() * 7), y: (R() - 0.5) * this.W * 1.7, k: Math.floor(R() * 3), t: 9 }); this.ctx.event('card'); this.shout(`${this.ctx.player(id).name} rzuca coś na kort!`);
  }
  b0(id) { return this.ctx.player(id) && !this.units.some((u) => u.id === id); }
  press(u) { this.swing(u, 'n'); } release() {} second(u) { this.swing(u, 'l'); }
  magic(u) { if (!this.free(u) || u.mag < 1 || u.arm) return; u.arm = pick(Object.keys(MAGIC)); this.ctx.event('coins'); this.ctx.update(); }
  swing(u, kind) { if (!this.free(u) || u.cd > 0 || u.sw > 0) return; if (this.has(u)) return this.serve(u); u.sw = 0.34; u.kind = kind; u.kick = (u.kick || 0) + 1; this.ctx.event('card'); }

  /* ---------- uderzenia ---------- */
  /** Tor piłki do punktu (tx, ty) w czasie T; w razie potrzeby wyżej, żeby minęła siatkę. */
  send(u, tx, ty, T, low) {
    const b = this.ball, s = u.team ? -1 : 1; let vz; for (;;) { vz = G * T / 2 - b.z / T; const t = -b.x / ((tx - b.x) / T), h = b.z + vz * t - G * t * t / 2; if (low || h > NET + 0.22 || T > 2.4) break; T += 0.04; }
    const a = b.fx === 'banan' ? (R() < 0.5 ? 1 : -1) * 9 : 0; Object.assign(b, { own: null, by: u.team, last: u, n: 0, vx: (tx - b.x) / T, vy: (ty - b.y) / T - a * T / 2, vz, ay: a, lx: tx, ly: ty, T, t: 0, miss: R() < 0.06 + this.rally * 0.01 + (b.fx ? 0.18 : 0) }); u.f = Math.atan2(b.vy, s * Math.abs(b.vx)); this.rally++; this.charge(u, 0.12); this.ctx.event(b.fx ? 'boom' : 'chip'); this.ctx.update();
  }
  fx(u) { const b = this.ball; b.fx = ''; if (u.arm) { b.fx = u.arm; u.arm = ''; u.mag = 0; this.shout(MAGIC[b.fx]); } }
  serve(u) { const s = u.team ? -1 : 1; this.fx(u); u.sw = 0.34; u.kick = (u.kick || 0) + 1; this.ball.z = 2.3; this.send(u, s * (4.6 + R() * 1.4), clamp(u.jy * 3 + (R() - 0.5) * 1.5, -3.6, 3.6), this.ball.fx === 'ogien' ? 0.75 : 1.05); }
  /** Odbicie: im bliżej ciała, tym celniej. Drążek wybiera kierunek, a do tyłu daje skrót. */
  strike(u, d) {
    const s = u.team ? -1 : 1, q = clamp(1.15 - d / REACH, 0, 1), W = this.W, back = u.jx * s < -0.5, lob = u.kind === 'l', b = this.ball, bad = 0.4 + (1 - q) * 1.4, hot = b.fx === 'ogien'; this.fx(u); u.sw = 0; u.cd = 0.25;
    let tx = lob ? (back ? 3.2 : 9.9) : 7.4 + R() * 3, T = lob ? (back ? 1.15 : 1.9) : Math.max(0.78, 1.22 - this.rally * 0.022 - q * 0.12), ty = Math.abs(u.jy) > 0.25 ? u.jy * (W - 0.7) : (R() - 0.5) * 3; tx += (R() + R() - 1) * bad * 2; ty += (R() + R() - 1) * bad * 1.6; if (b.fx === 'ogien') T *= 0.66;
    this.send(u, s * tx, ty, T, !lob && q < 0.6 && R() < 0.14); if (hot && q < 0.55) { this.down(u, 1, null); this.shout(`${this.who(u)} pada, ale odbija!`); }
  }
  contact(u) {
    const b = this.ball; if (b.own || b.by === u.team || b.z > 2.7 || (b.x > 0) !== (u.team === 1)) return; const d = Math.hypot(b.x - u.x, b.y - u.y); if (d < REACH) return this.strike(u, d);
    if (d < DIVE && b.z < 1.6 && u.sw < 0.2) { u.sw = 0; if (R() < 0.7) { u.x += (b.x - u.x) * 0.6; u.y += (b.y - u.y) * 0.6; this.strike(u, REACH * 0.8); this.shout(`${this.who(u)} rzuca się jak po ostatnią bułkę!`); } this.down(u, 0.8, null); }
  }
  down(u, t) { if (u.st === 'down') return; u.st = 'down'; u.t = t; u.sw = 0; this.ctx.update(); }

  /* ---------- komputer i przebieg ---------- */
  meet() { const b = this.ball, s = b.vx > 0 ? 1 : -1; if (b.n) return { x: b.x + b.vx * 0.25, y: b.y + b.vy * 0.25 }; const T = Math.max(0, b.T - b.t), vx = b.vx * 0.74; return { x: clamp(b.lx + vx * 0.4, -14.2, 14.2) || s, y: b.ly + (b.vy + b.ay * T) * 0.74 * 0.4 }; }
  mine(u) { const m = this.meet(); return this.units.filter((q) => q.team === u.team && q.st === 'run').sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0] === u; }
  think(u) {
    const b = this.ball, s = u.team ? 1 : -1, go = (x, y, k = 1) => { const l = Math.hypot(x - u.x, y - u.y); if (l < 0.25) u.jx = u.jy = 0; else { u.jx = (x - u.x) / l * k; u.jy = (y - u.y) / l * k; } };
    if (this.has(u)) { u.jx = u.jy = 0; if (this.wait > 1.1) { u.jy = R() * 2 - 1; if (u.mag >= 1 && R() < 0.4) this.magic(u); this.serve(u); } return; }
    if (b.own || b.by === u.team || !this.mine(u)) return go(s * (u.n > 1 && u.i % 2 ? 6 : 10.8), this.lane(u), 0.75);
    const m = this.meet(), d = Math.hypot(b.x - u.x, b.y - u.y); go(m.x, m.y + (b.miss ? 2.3 : 0), b.miss ? 0.7 : 1);
    if (!b.miss && d < 1.25 && b.z < 1.9 && (b.n || b.z < 1.2) && R() < 0.5) { if (u.mag >= 1 && R() < 0.5) this.magic(u); u.jy = R() * 2 - 1; u.jx = R() < 0.12 ? s : 0; this.swing(u, R() < 0.18 ? 'l' : 'n'); }
  }
  beat() { const now = this.ctx.now(); let n = Math.min(12, Math.round((now - this.last) * HZ / 1000)); if (n < 1) return; this.last = now; while (n-- > 0) this.tick(1 / HZ); this.ctx.realtime(this.pack()); }
  tick(dt) {
    if (this.phase !== 'gra' && this.phase !== 'gol') return; const b = this.ball, on = this.phase === 'gra'; this.n = (this.n || 0) + 1; this.wait += dt;
    for (const u of this.units) {
      u.cd -= dt; const s = u.team ? 1 : -1, has = this.has(u), human = this.isHuman(u); if (u.st === 'down') { u.t -= dt; if (u.t <= 0) { u.st = 'run'; this.ctx.update(); } }
      if (on && u.st === 'run' && !human && (this.n + u.k) % 2 === 0) this.think(u); if (on && has && human && this.wait > 7) this.serve(u);
      let jx = u.jx, jy = u.jy, v = human ? 6.4 : 5.6; if (human && Math.hypot(jx, jy) < 0.15 && !b.own && b.by !== u.team && on && this.mine(u)) { const m = this.meet(), l = Math.hypot(m.x - u.x, m.y - u.y); if (l > 0.3) { jx = (m.x - u.x) / l; jy = (m.y - u.y) / l; v = 4; } } // bez drążka postać sama biegnie do piłki, tylko wolniej
      if (u.st !== 'run' || !on) jx = jy = 0; if (has) { jx = 0; v = 3; } const q = Math.min(1, dt * (u.st === 'down' ? 3 : 10)); u.vx += (jx * v - u.vx) * q; u.vy += (jy * v - u.vy) * q; u.x += u.vx * dt; u.y = clamp(u.y + u.vy * dt, -8, 8); u.x = s * clamp(u.x * s, 0.8, 14.2); if (Math.hypot(u.vx, u.vy) > 0.8) u.f = Math.atan2(u.vy, u.vx); else u.f = u.team ? Math.PI : 0;
      if (on && u.sw > 0) { this.contact(u); u.sw -= dt; if (u.sw <= 0 && u.st === 'run') u.cd = Math.max(u.cd, 0.15); }
      if (on && u.st === 'run') for (const o of this.items) if (o.t > 0 && Math.hypot(o.x - u.x, o.y - u.y) < 0.55) { o.t = 0; this.down(u, 0.9); this.ctx.event('fold'); this.shout(`${this.who(u)} jedzie na ${['skórce od banana', 'czyimś kapciu', 'gumowej kaczce'][o.k]}!`); }
      if (has && b.own === u) { b.x = u.x - s * 0.45; b.y = u.y; b.z = 1 + Math.abs(Math.sin(this.wait * 4)) * 0.5; }
    }
    this.items = this.items.filter((o) => (o.t -= dt) > 0); if (!b.own && b.vx !== undefined) for (let i = 0; i < 2; i++) this.fly(dt / 2, on);
  }
  fly(dt, on) {
    const b = this.ball, x0 = b.x; b.t += dt; b.vz -= G * dt; b.vy += b.ay * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (x0 * b.x < 0 && b.z < NET && Math.abs(b.y) < this.W + 0.9) { b.x = x0 > 0 ? 0.15 : -0.15; b.vx *= -0.08; b.vy *= 0.2; b.ay = 0; if (on) return this.point(1 - b.by, 'siatka'); }
    if (b.z <= 0) {
      b.z = 0; const side = b.x > 0 ? 1 : 0, first = !b.n; b.n++; b.vz = Math.abs(b.vz) * 0.72; b.vx *= 0.74; b.vy *= 0.74; b.ay = 0; if (first && b.fx === 'kura') { b.vy += (R() < 0.5 ? -1 : 1) * 3; b.vz += 1; } this.ctx.event('tick');
      if (on && first && (side === b.by || Math.abs(b.x) > L + 0.12 || Math.abs(b.y) > this.W + 0.12)) return this.point(1 - b.by, 'aut'); if (on && !first) return this.point(b.by, 'dwa');
    }
    if (on && (Math.abs(b.x) > 19 || Math.abs(b.y) > 11)) this.point(b.n ? b.by : 1 - b.by, b.n ? 'dwa' : 'aut');
  }
  point(t, why) {
    if (this.phase !== 'gra') return;
    const b = this.ball, N = this.ctx.opts.pkt, l = this.rally, u = b.last && b.last.team === t ? b.last : this.units.find((q) => q.team === t); this.score[t]++; u.goals++; this.scorer = u.k; this.win = t; this.phase = 'gol'; for (const q of this.units) { q.sw = 0; if (q.team !== t) q.mag = Math.min(1, q.mag + 0.2); }
    const end = this.score[t] >= N; this.replay = end || (why === 'dwa' && (!!b.fx || l >= 8)); this.say = `${why === 'dwa' && l === 1 ? 'As serwisowy!' : pick(WHY[why])}${l >= 8 ? ` Wymiana: ${l} odbić!` : ''}${!end && this.score[t] === N - 1 ? ' Piłka meczowa!' : ''}`; this.ctx.event(why === 'dwa' ? 'win' : 'fold');
    this.setClock(this.replay ? 7000 : 2600, () => { if (end) return this.end(); this.server = Math.floor((this.score[0] + this.score[1]) / 2) % 2 ? 1 - this.s0 : this.s0; this.place(this.server); this.go(); }); this.ctx.update();
  }

  /* ---------- widoki ---------- */
  pack() { const b = this.ball; return { u: this.units.map((u) => [r2(u.x), r2(u.y), r2(u.f), u.st === 'down' ? 2 : 0, Math.round(u.mag * 20) / 20, u.kick || 0, u.arm ? 1 : 0]), b: [r2(b.x), r2(b.y), r2(b.z), b.fx || '', b.own ? b.own.k : -1, b.n, b.by], m: b.own || b.n ? null : [r2(b.lx), r2(b.ly)], i: this.items.map((o) => [r2(o.x), r2(o.y), o.k]) }; }
  tvView() { return Object.assign(super.tvView(), { wide: this.W, goal: this.ctx.opts.pkt, rally: this.rally || 0, win: this.win }); }
  padView(id) { const v = super.padView(id); if (v.me) { v.me.lab = v.me.has ? ['Serwuj', 'Serwuj'] : ['Odbij', 'Lob']; if (this.units.find((u) => u.id === id).arm) v.me.mag = false; } else v.fan = this.phase === 'gra' || this.phase === 'gol'; return v; }
}
Tenis.meta = { id: 'tenis', cat: 'Sport', order: 6.87, name: 'Tenis', tag: 'Turniej z drabinką, kura zamiast piłki i banany na korcie', min: 2, opts: [{ k: 'tryb', name: 'Rodzaj gry', def: 0, values: [['turniej', 'turniej z drabinką'], ['mecz', 'dwie drużyny: wszyscy naraz']] }, { k: 'pkt', name: 'Mecz do', def: 1, values: [[3, '3 punktów'], [5, '5 punktów'], [9, '9 punktów']] }] };
module.exports = Tenis;
