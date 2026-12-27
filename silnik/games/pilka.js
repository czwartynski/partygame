'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const R = () => Math.random(), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[Math.floor(R() * a.length)];

// Boisko: x -15..15, y -8..8 (w górę ekranu). Drużyna 0 atakuje w prawo.
const L = 15, W = 8, GOAL = 2.4, HIGH = 2.3, HZ = 20;
const CLUBS = ['FC Kapcie', 'Dynamo Bigos', 'Orły Trzepaka', 'Real Podwórko', 'Pogoń za Autobusem', 'Kosiarki', 'Sokoły spod Trójki', 'Klapki United'];
const EXTRA = ['Zbyszek z klatki B', 'Pan Mietek', 'Kuzyn Sebek', 'Ciocia Jadzia', 'Listonosz', 'Hydraulik', 'Sąsiadka z góry', 'Woźny'];
const MAGIC = { ogien: 'Ognisty kopniak!', salto: 'Salto pod chmury!', zakret: 'Podkręcona jak precel!', tornado: 'Tornado z kapcia!' };
const BLIND = ['Sędzia je lody. Grajcie dalej!', 'Sędzia ogląda motylka. Nic nie widział!', 'Sędzia pisze do żony. Faulu nie było!', 'Sędzia: „Ja tu widzę tylko przyjaźń”.'];
const SEEN = ['robi pompki!', 'robi pompki i myśli nad sobą!', 'na karę. Mama wszystko widziała!'];
const GOALS = ['GOOOL! Szyba sąsiada cała!', 'GOOOL! Siatka poprosiła o urlop!', 'GOOOL! Bramkarz szuka okularów!', 'GOOOL! Gołębie biją brawo!'];

class Pilka extends Game {
  begin() {
    const ids = shuffle(this.ctx.players().map((p) => p.id)), cup = this.ctx.opts.tryb === 'turniej';
    this.cup = cup; this.score = [0, 0]; this.units = []; this.say = '';
    this.clubs = this.names(0);
    if (!cup) return this.kick([ids.filter((_, i) => i % 2 === 0), ids.filter((_, i) => i % 2)], Math.max(2, Math.ceil(ids.length / 2)));
    const n = ids.length <= 2 ? 2 : ids.length <= 4 ? 4 : 8, ex = this.names(1), list = ids.map((id) => ({ id, name: null }));
    while (list.length < n) list.push({ id: null, name: ex.pop() });
    // Dostawieni zawodnicy trafiają do różnych par.
    const top = list.slice(0, n / 2), low = list.slice(n / 2); this.rounds = [top.map((a, i) => ({ a, b: low[i], s: null, w: null }))]; this.out = [];
    this.bracket();
  }

  names(k) { return shuffle((k ? EXTRA : CLUBS).slice()); }
  sim() { return [Math.floor(R() * 4), Math.floor(R() * 4)]; }

  /* ---------- drabinka ---------- */
  live(p) { return !!p.id && !!this.ctx.player(p.id) && !this.isBot(p.id); }
  bracket() {
    let rd = this.rounds[this.rounds.length - 1], m = rd.find((x) => !x.w);
    while (m && !this.live(m.a) && !this.live(m.b)) { // mecze samych komputerów rozstrzygamy bez oglądania
      m.s = this.sim(); if (m.s[0] === m.s[1]) m.s[R() < 0.5 ? 0 : 1]++; this.close(m); m = rd.find((x) => !x.w);
    }
    if (!m) {
      if (rd.length === 1) { this.phase = 'drabinka'; this.cur = null; this.say = `Puchar zdobywa ${this.title(rd[0].w)}!`; this.ctx.event('win'); this.setClock(6000, () => this.finish()); return this.ctx.update(); }
      const w = rd.map((x) => x.w); this.rounds.push(Array.from({ length: w.length / 2 }, (_, i) => ({ a: w[i * 2], b: w[i * 2 + 1], s: null, w: null }))); return this.bracket();
    }
    this.cur = m; this.phase = 'drabinka'; this.say = `Teraz grają: ${this.title(m.a)} i ${this.title(m.b)}`; this.ctx.event('ready');
    this.setClock(6500, () => this.kick([[m.a.id].filter(Boolean), [m.b.id].filter(Boolean)], 2)); this.ctx.update();
  }
  title(p) { const x = p.id && this.ctx.player(p.id); return x ? x.name : p.name || 'Zastępca'; }
  close(m) { m.w = m.s[0] > m.s[1] ? m.a : m.b; this.out.unshift({ p: m.w === m.a ? m.b : m.a, lvl: this.rounds.length }); }
  finish() {
    const last = this.rounds[this.rounds.length - 1][0].w, all = [{ p: last, lvl: 9 }, ...this.out], seen = new Set();
    const rank = all.filter((x) => x.p.id && this.ctx.player(x.p.id) && !seen.has(x.p.id) && seen.add(x.p.id)).map((x) => ({ id: x.p.id, text: x.lvl === 9 ? 'puchar!' : x.lvl === this.rounds.length ? 'finał' : `odpada w rundzie ${x.lvl}`, win: x.lvl === 9 }));
    this.ctx.over(rank);
  }

  /* ---------- mecz ---------- */
  kick(teams, n) {
    this.teams = teams.map((ids, t) => ({ name: this.cup ? this.title(t ? this.cur.b : this.cur.a) : this.clubs[t] }));
    this.score = [0, 0]; this.gold = false; this.units = []; this.shots = [0, 0]; let k = 0; const ex = shuffle(EXTRA.slice());
    teams.forEach((ids, t) => { for (let i = 0; i < n; i++) this.units.push({ k: k++, id: ids[i] || null, name: ex[k % ex.length], team: t, i, n, jx: 0, jy: 0, mag: 0.3, goals: 0 }); });
    this.keep = [0, 1].map((t) => ({ team: t, x: (t ? 1 : -1) * (L - 0.7), y: 0, st: 0, t: 0 }));
    this.ref = { x: 0, y: -5, busy: 0, next: 6 + R() * 5 }; this.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, own: null, fx: '', shot: null };
    this.phase = 'gotowi'; this.say = 'Gwizdek zaraz!'; this.place(R() < 0.5 ? 0 : 1); this.setClock(3500, () => { this.ctx.event('go'); this.phase = 'gra'; this.say = ''; this.left = this.ctx.opts.czas * 1000; this.run(); });
    if (this.loop) this.ctx.cancel(this.loop); this.loop = this.ctx.every(1000 / HZ, () => this.tick(1 / HZ)); this.ctx.update();
  }
  run() { this.setClock(this.left, () => this.whistle()); this.ctx.update(); }
  place(first) {
    for (const u of this.units) { const d = u.team ? 1 : -1, r = u.i - (u.n - 1) / 2; Object.assign(u, { x: d * (4 + (u.i % 2) * 3.5), y: r * (10 / Math.max(2, u.n)), vx: 0, vy: 0, f: u.team ? Math.PI : 0, st: 'run', t: 0, cd: 0.6 + R(), ch: 0, by: null }); }
    for (const k of this.keep) { k.y = 0; k.st = 0; k.t = 0; }
    const u = this.units.filter((x) => x.team === first)[0]; u.x = first ? 0.7 : -0.7; u.y = 0; Object.assign(this.ball, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, own: u, fx: '', shot: null });
  }
  whistle() {
    if (this.score[0] === this.score[1] && !this.gold) { this.gold = true; this.say = this.golden || 'Remis! Złoty gol!'; this.left = 45000; this.ctx.event('ready'); return this.run(); }
    this.end();
  }
  end() {
    this.ctx.cancel(this.loop); this.loop = null; this.clearClock(); this.phase = 'koniec'; this.ball.own = null; this.ctx.event('win');
    const s = this.score;
    if (this.cup && s[0] === s[1]) { const w = this.shots[0] === this.shots[1] ? (R() < 0.5 ? 0 : 1) : this.shots[0] > this.shots[1] ? 0 : 1; s[w]++; this.say = `Remis, więc rozstrzyga gołąb. Wybrał: ${this.teams[w].name}!`; } else this.say = s[0] === s[1] ? 'Remis! Wszyscy idą na kompot.' : `Wygrywa ${this.teams[s[0] > s[1] ? 0 : 1].name}!`;
    if (this.cup) { this.cur.s = s.slice(); this.close(this.cur); }
    this.setClock(6000, () => { if (this.cup) return this.bracket(); const w = s[0] === s[1] ? -1 : s[0] > s[1] ? 0 : 1; this.ctx.over(this.units.filter((u) => u.id && this.ctx.player(u.id)).sort((a, b) => (b.team === w) - (a.team === w) || b.goals - a.goals).map((u) => ({ id: u.id, text: `${this.teams[u.team].name}, ${this.unit || 'gole'}: ${u.goals}`, win: w < 0 || u.team === w })), w < 0 ? 'Remis!' : `Wygrywa ${this.teams[w].name}!`); });
    this.ctx.update();
  }

  isHuman(u) { return !!u.id && !!this.ctx.player(u.id) && !this.isBot(u.id) && this.ctx.online(u.id); }
  who(u) { const p = u.id && this.ctx.player(u.id); return p ? p.name : u.name; }
  free(u) { return u.st === 'run'; }
  has(u) { return this.ball.own === u; }
  charge(u, v) { const was = u.mag; u.mag = Math.min(1, u.mag + v); if (was < 1 && u.mag >= 1) { this.ctx.event('coins'); this.ctx.update(); } }

  onAction(id, a) {
    const u = this.units.find((x) => x.id === id); if (!u || this.phase !== 'gra') return;
    if (a.k === 'j') { const x = Number(a.x), y = Number(a.y); if (Number.isFinite(x) && Number.isFinite(y)) { const l = Math.max(1, Math.hypot(x, y)); u.jx = x / l; u.jy = y / l; } } else if (a.k === 'a') this.press(u); else if (a.k === 'a0') this.release(u); else if (a.k === 'b') this.second(u); else if (a.k === 'm') this.magic(u);
  }
  press(u) { if (!this.free(u)) return; if (this.has(u)) { u.ch = this.ctx.now(); return; } if (u.cd <= 0) { u.st = 'slide'; u.t = 0.55; u.cd = 1.3; u.did = false; this.ctx.event('card'); } }
  release(u) { if (!u.ch) return; const p = clamp((this.ctx.now() - u.ch) / 800, 0.15, 1); u.ch = 0; if (this.has(u) && this.free(u)) this.shoot(u, p); }
  second(u) { if (!this.free(u)) return; if (this.has(u)) return this.pass(u); if (u.cd <= 0) this.grab(u); }

  loose(u) { const b = this.ball; b.own = null; b.last = u; b.lastT = this.ctx.now(); }
  shoot(u, p, fx) {
    const b = this.ball, d = u.team ? -1 : 1; let ty = u.jy * 2.05 + (R() - 0.5) * (0.5 + p * 1.1), tx = d * L;
    if (u.jx * d < -0.4) { tx = u.x + u.jx * 9; ty = u.y + u.jy * 9; } // świadome wybicie do tyłu
    const l = Math.hypot(tx - u.x, ty - u.y) || 1, v = fx ? 23 : 11 + p * 10; this.loose(u);
    Object.assign(b, { x: u.x + (tx - u.x) / l * 0.7, y: u.y + (ty - u.y) / l * 0.7, z: fx === 'salto' ? 1.8 : 0.3, vx: (tx - u.x) / l * v, vy: (ty - u.y) / l * v, vz: fx ? 1.2 : 1 + p * 3.4, fx: fx || '', t: 0, ang: (R() < 0.5 ? 1 : -1) });
    b.shot = { u, save: R() < (fx ? 0.28 : clamp(0.86 - v / 48 - (l < 6 ? 0.12 : 0), 0.3, 0.8)), done: false }; this.shots[u.team]++; u.kick = (u.kick || 0) + 1; this.ctx.event(fx ? 'boom' : 'chip'); this.ctx.update();
  }
  pass(u) {
    const m = this.units.filter((x) => x.team === u.team && x !== u && x.st === 'run'); if (!m.length) return this.shoot(u, 0.35);
    const val = (x) => { const dx = x.x - u.x, dy = x.y - u.y, l = Math.hypot(dx, dy) || 1; return (dx * u.jx + dy * u.jy) / l * 2 - l * 0.08 + (x.x * (u.team ? -1 : 1)) * 0.03; }, t = m.sort((a, b) => val(b) - val(a))[0];
    const dx = t.x + t.vx * 0.4 - u.x, dy = t.y + t.vy * 0.4 - u.y, l = Math.hypot(dx, dy) || 1, v = clamp(7 + l * 0.6, 8, 16); this.loose(u); Object.assign(this.ball, { x: u.x + dx / l * 0.7, y: u.y + dy / l * 0.7, z: 0.1, vx: dx / l * v, vy: dy / l * v, vz: 0.5, fx: '', shot: null }); u.kick = (u.kick || 0) + 1; this.charge(u, 0.12); this.ctx.event('chip'); this.ctx.update();
  }
  down(u, t, by) { if (u.st === 'out' || u.st === 'fly') return; if (this.has(u)) { this.loose(u); this.ball.vx = u.vx * 0.6 + (R() - 0.5) * 4; this.ball.vy = u.vy * 0.6 + (R() - 0.5) * 4; this.ball.vz = 1.5; } u.st = 'down'; u.t = t; u.by = by || null; u.ch = 0; this.ctx.update(); }
  grab(u) {
    u.cd = 1.6; let t = null, m = 1.5; for (const o of this.units) if (o.team !== u.team && (o.st === 'run')) { const d = Math.hypot(o.x - u.x, o.y - u.y); if (d < m) { m = d; t = o; } } if (!t) return;
    const had = this.has(t); u.st = 'grab'; u.t = 1; u.f = Math.atan2(t.y - u.y, t.x - u.x); this.down(t, 1.2, u); t.st = 'held'; if (had) this.charge(u, 0.15); this.ctx.event('fold'); if (R() < 0.6) this.foul(u, t); this.ctx.update();
  }
  foul(u, v) {
    if (this.phase !== 'gra') return;
    const seen = this.ref.busy <= 0 && Math.hypot(this.ref.x - u.x, this.ref.y - u.y) < 13 && R() < 0.7;
    if (!seen) { this.shout(pick(BLIND)); return; }
    this.shout(`Faul! ${this.who(u)} ${pick(SEEN)}`); this.ctx.event('check'); u.st = 'out'; u.t = 6; u.ch = 0; u.x = clamp(u.x, -L + 2, L - 2); u.y = -W + 0.5;
    v.st = 'run'; v.t = 0; Object.assign(this.ball, { own: v, z: 0, vx: 0, vy: 0, vz: 0, fx: '', shot: null }); for (const o of this.units) if (o.team === u.team && o !== u && Math.hypot(o.x - v.x, o.y - v.y) < 3) { o.x = clamp(o.x + (u.team ? 3 : -3), -L + 1, L - 1); } this.ctx.update();
  }
  shout(s) { this.say = s; const n = (this.sayNo = (this.sayNo || 0) + 1); this.ctx.after(3200, () => { if (this.sayNo === n && this.phase === 'gra') { this.say = ''; this.ctx.update(); } }); this.ctx.update(); }
  magic(u) {
    if (!this.free(u) || u.mag < 1) return; u.mag = 0;
    if (!this.has(u)) { this.shout(`${this.who(u)}: podmuch z klapka!`); this.blast(u, 4.6); return; }
    u.fx = pick(Object.keys(MAGIC)); u.st = 'fly'; u.t = 0.75; u.ch = 0; this.shout(MAGIC[u.fx]); this.ctx.event('ready');
  }
  blast(u, r) { this.boomAt = [r2(u.x), r2(u.y), (this.boomAt ? this.boomAt[2] : 0) + 1]; this.ctx.event('boom'); for (const o of this.units) if (o.team !== u.team && Math.hypot(o.x - u.x, o.y - u.y) < r) { const d = Math.hypot(o.x - u.x, o.y - u.y) || 1; this.down(o, 1.5, u); o.vx = (o.x - u.x) / d * 9; o.vy = (o.y - u.y) / d * 9; } }

  /* ---------- komputer ---------- */
  think(u) {
    const b = this.ball, d = u.team ? -1 : 1, own = b.own, foes = this.units.filter((x) => x.team !== u.team && x.st === 'run'), go = (x, y, k = 1) => { const l = Math.hypot(x - u.x, y - u.y); if (l < 0.3) { u.jx = u.jy = 0; } else { u.jx = (x - u.x) / l * k; u.jy = (y - u.y) / l * k; } };
    const lane = (u.i - (u.n - 1) / 2) * (9 / Math.max(2, u.n));
    if (own === u) {
      const g = Math.hypot(d * L - u.x, u.y), near = foes.reduce((m, o) => Math.min(m, Math.hypot(o.x - u.x, o.y - u.y)), 99);
      if (u.mag >= 1 && g < 13 && R() < 0.12) return this.magic(u);
      if (g < 8.5 && R() < 0.16) { u.jy = R() * 2 - 1; u.jx = d; return this.shoot(u, 0.4 + R() * 0.55); }
      if (near < 2 && R() < 0.13) return this.pass(u);
      const f = foes.find((o) => (o.x - u.x) * d > 0 && Math.hypot(o.x - u.x, o.y - u.y) < 2.6); return go(u.x + d * 4, f ? u.y + (u.y >= f.y ? 3 : -3) : u.y * 0.7, 0.92);
    }
    if (own && own.team === u.team) return go(clamp(own.x + d * (3 + u.i * 1.3), -12, 12), own.y > 0 === lane > 0 ? lane - 3 : lane + 2, 0.85);
    const mates = this.units.filter((x) => x.team === u.team && x.st === 'run').sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y));
    if (mates[0] === u || (mates[1] === u && !own)) {
      go(b.x + b.vx * 0.25, b.y + b.vy * 0.25);
      if (own && u.cd <= 0) { const q = Math.hypot(own.x - u.x, own.y - u.y); if (q < 1.9 && R() < 0.09) { u.f = Math.atan2(own.y - u.y, own.x - u.x); this.press(u); } else if (q < 1.4 && R() < 0.05) this.grab(u); else if (u.mag >= 1 && q < 3.5 && R() < 0.05) this.magic(u); }
    } else go((b.x - d * L) / 2, lane + b.y * 0.3, 0.9);
  }

  tick(dt) {
    if (this.phase !== 'gra' && this.phase !== 'gol') { this.ctx.realtime(this.pack()); return; }
    const b = this.ball, now = this.ctx.now(); this.n = (this.n || 0) + 1;
    for (const u of this.units) {
      u.cd -= dt; if (this.phase === 'gra') this.charge(u, dt * (this.has(u) ? 0.055 : 0.02));
      if (u.st !== 'run') { u.t -= dt; if (u.t <= 0) { const s = u.st; u.st = 'run'; u.by = null; if (s === 'fly') { if (this.has(u)) { if (u.fx === 'tornado') this.blast(u, 5); this.shoot(u, 1, u.fx); } } if (s === 'out') { u.y = -W + 1; } this.ctx.update(); } }
      if (this.phase === 'gra' && u.st === 'run' && !this.isHuman(u) && (this.n + u.k * 2) % 3 === 0) this.think(u);
      let tx = 0, ty = 0; const v = this.has(u) ? (u.ch ? 3.2 : 4.7) : 5.4;
      if (u.st === 'run' && this.phase === 'gra') { tx = u.jx * v; ty = u.jy * v; if (Math.hypot(u.jx, u.jy) > 0.15) u.f = Math.atan2(u.jy, u.jx); } else if (u.st === 'slide') { tx = Math.cos(u.f) * 9; ty = Math.sin(u.f) * 9; }
      const q = Math.min(1, dt * (u.st === 'slide' ? 20 : u.st === 'down' ? 3 : 9)); u.vx += (tx - u.vx) * q; u.vy += (ty - u.vy) * q;
      if (u.st === 'out') u.vx = u.vy = 0; u.x = clamp(u.x + u.vx * dt, -L + 0.4, L - 0.4); u.y = clamp(u.y + u.vy * dt, -W + 0.4, W - 0.4);
      if (u.st === 'slide' && !u.did) for (const o of this.units) {
        if (o.team === u.team || o.st !== 'run' || Math.hypot(o.x - u.x, o.y - u.y) > 1.05) continue;
        u.did = true; const had = this.has(o), back = Math.cos(o.f - u.f) > 0.55; if (had && !back) { this.down(o, 0.9, u); this.charge(u, 0.2); this.ctx.event('chip'); if (R() < 0.15) this.foul(u, o); } else { this.down(o, 1.3, u); this.ctx.event('fold'); this.foul(u, o); } break;
      }
    }
    for (let i = 0; i < this.units.length; i++) for (let j = 0; j < i; j++) { const p = this.units[i], o = this.units[j], x = o.x - p.x, y = o.y - p.y, d = Math.hypot(x, y); if (d < 0.75 && d > 0.001 && p.st === 'run' && o.st === 'run') { const k = (0.75 - d) / 2 / d; p.x -= x * k; p.y -= y * k; o.x += x * k; o.y += y * k; } }
    this.moveRef(dt); this.moveBall(dt, now); this.ctx.realtime(this.pack());
  }
  moveRef(dt) {
    const r = this.ref; r.next -= dt; if (r.busy > 0) { r.busy -= dt; return; } if (r.next <= 0) { r.busy = 4 + R() * 3; r.kind = Math.floor(R() * 3); r.next = 8 + R() * 8; return; }
    const tx = this.ball.x * 0.7, ty = this.ball.y > 0 ? -4.5 : 4.5, d = Math.hypot(tx - r.x, ty - r.y); if (d > 1) { r.x += (tx - r.x) / d * 3.4 * dt; r.y += (ty - r.y) / d * 3.4 * dt; }
  }
  moveBall(dt, now) {
    const b = this.ball;
    for (const k of this.keep) { k.t -= dt; if (k.st && k.t <= 0) { if (k.st === 2) this.throwIn(k); k.st = 0; } if (!k.st) { const near = Math.abs(b.x - k.x) < 14, ty = clamp(near ? b.y * 0.55 : 0, -2, 2); k.y += clamp(ty - k.y, -3.6 * dt, 3.6 * dt); } else if (k.st === 2) { b.x = k.x - Math.sign(k.x) * 0.45; b.y = k.y; b.z = 1.2; } }
    if (this.keep.some((k) => k.st === 2)) return;
    if (b.own) {
      const u = b.own; b.x = u.x + Math.cos(u.f) * 0.55; b.y = u.y + Math.sin(u.f) * 0.55; b.z = u.st === 'fly' ? 1.2 : 0; b.vx = u.vx; b.vy = u.vy;
      const k = this.keep[1 - u.team]; if (!k.st && u.st === 'run' && Math.hypot(k.x - u.x, k.y - u.y) < 1.5 && R() < dt * 2.2) { b.own = null; this.save(k); } return;
    }
    const N = 3, h = dt / N;
    for (let i = 0; i < N && !b.own; i++) {
      b.t = (b.t || 0) + h; if (b.fx === 'zakret') { const s = Math.cos(b.t * 9) * 26 * b.ang; b.vy += s * h; }
      b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.vz -= 12 * h; if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 1.5 ? -b.vz * 0.55 : 0; } if (!b.fx) { const f = Math.exp(-(b.z > 0.05 ? 0.25 : 1.1) * h); b.vx *= f; b.vy *= f; }
      if (Math.abs(b.y) > W - 0.2) { b.y = Math.sign(b.y) * (W - 0.2); b.vy *= -0.75; if (b.fx !== 'zakret') b.fx = ''; this.ctx.event('tick'); }
      if (this.phase === 'gol') { b.x = clamp(b.x, -L - 1.4, L + 1.4); if (Math.abs(b.x) > L + 1.2) b.vx *= -0.1; continue; }
      const k = this.keep[b.x > 0 ? 1 : 0]; if (!k.st && Math.abs(b.x - k.x) < 0.45 && Math.abs(b.y - k.y) < 1.5 && b.z < 2.5 && !(b.shot && b.shot.done)) { const mine = b.last && b.last.team === k.team && !b.shot; if (!b.shot || b.shot.u.team === k.team ? (mine || Math.hypot(b.vx, b.vy) < 14) : b.shot.save) return this.save(k); if (b.shot) { b.shot.done = true; k.st = b.fx ? 3 : 1; k.t = b.fx ? 1.6 : 0.8; k.d = b.y > k.y ? 1 : -1; } }
      if (Math.abs(b.x) > L) { if (Math.abs(b.y) < GOAL && b.z < HIGH) return this.goal(b.x > 0 ? 0 : 1); b.x = Math.sign(b.x) * L; b.vx *= -0.7; b.fx = ''; b.shot = null; this.ctx.event('tick'); }
      for (const u of this.units) {
        if (u.st !== 'run' || (u === b.last && now - b.lastT < 350) || b.z > 1.5 || Math.hypot(u.x - b.x, u.y - b.y) > 0.72) continue;
        const sp = Math.hypot(b.vx, b.vy); if (b.fx) { if (b.last && u.team !== b.last.team) { this.down(u, 1.6, b.last); u.vx = b.vx * 0.5; u.vy = b.vy * 0.5; } continue; }
        if (sp > 15 && u.team !== (b.last || u).team && R() < 0.5) { b.vx *= -0.35; b.vy = (R() - 0.5) * 8; b.vz = 3; b.shot = null; this.ctx.event('fold'); break; }
        if (b.last && b.last.team === u.team && b.last !== u) this.charge(u, 0.12); Object.assign(b, { own: u, z: 0, vz: 0, fx: '', shot: null }); this.ctx.update(); break;
      }
    }
  }
  save(k) { k.st = 2; k.t = 0.9; Object.assign(this.ball, { own: null, vx: 0, vy: 0, vz: 0, fx: '', shot: null }); this.ctx.event('check'); this.ctx.update(); }
  throwIn(k) { const m = this.units.filter((u) => u.team === k.team && u.st === 'run'), t = m.length ? pick(m) : null, b = this.ball, tx = t ? t.x : 0, ty = t ? t.y : 0, l = Math.hypot(tx - k.x, ty - k.y) || 1, v = clamp(l * 1.1, 7, 14); Object.assign(b, { x: k.x - Math.sign(k.x) * 0.7, y: k.y, z: 1.4, vx: (tx - k.x) / l * v, vy: (ty - k.y) / l * v, vz: 3, last: null, lastT: 0, fx: '', shot: null }); }
  goal(t) {
    const u = this.ball.last, sh = this.ball.shot; this.score[t]++; if (u && u.team === t) { u.goals++; } this.scorer = u && u.team === t ? u.k : -1; for (const x of this.units) if (x.team !== t) x.mag = Math.min(1, x.mag + 0.3);
    this.left = this.clock ? Math.max(1000, this.clock.end - this.ctx.now()) : 1000; this.phase = 'gol'; this.say = u && u.team !== t ? `Samobój! ${this.who(u)} przeprasza całe osiedle.` : `${pick(GOALS)}`; this.ctx.event('win'); this.ball.vx *= 0.3; this.ball.vy *= 0.3; if (sh) sh.done = true; this.replay = !!this.ball.fx || this.gold || R() < 0.55;
    this.setClock(this.replay ? 8200 : 4200, () => { if (this.gold) return this.end(); this.phase = 'gra'; this.say = ''; this.place(1 - t); this.run(); }); this.ctx.update();
  }

  onLeave(id) { for (const u of this.units) if (u.id === id) { u.id = null; u.jx = u.jy = 0; } if (this.phase === 'drabinka' && this.cur && this.rounds && !this.live(this.cur.a) && !this.live(this.cur.b)) { this.clearClock(); return this.bracket(); } this.ctx.update(); }

  /* ---------- widoki ---------- */
  pack() { const S = { run: 0, slide: 1, down: 2, grab: 3, held: 4, out: 5, fly: 6 }, b = this.ball; return { u: this.units.map((u) => [r2(u.x), r2(u.y), r2(u.f), S[u.st], Math.round(u.mag * 20) / 20, u.kick || 0, u.ch ? 1 : 0]), b: [r2(b.x), r2(b.y), r2(b.z), b.fx, b.own ? b.own.k : -1], k: this.keep.map((k) => [r2(k.y), k.st, k.d || 1]), r: [r2(this.ref.x), r2(this.ref.y), this.ref.busy > 0 ? 1 + (this.ref.kind || 0) : 0], w: this.boomAt || null }; }
  onTv(send) { if (this.units.length) send(this.pack()); }
  common() { const nm = (p) => ({ id: p.id && this.ctx.player(p.id) ? p.id : null, name: this.title(p) }); return { phase: this.phase, cup: this.cup, say: this.say, score: this.score, teams: this.teams || null, gold: !!this.gold, clock: this.clockView(), rounds: this.phase === 'drabinka' ? this.rounds.map((r) => r.map((m) => ({ a: nm(m.a), b: nm(m.b), s: m.s, w: m.w ? (m.w === m.a ? 0 : 1) : null, now: m === this.cur }))) : null }; }
  tvView() { return Object.assign(this.common(), { scorer: this.phase === 'gol' ? this.scorer : -1, replay: this.phase === 'gol' && this.replay, units: this.units.map((u) => ({ k: u.k, id: u.id && this.ctx.player(u.id) ? u.id : null, name: this.who(u), team: u.team })) }); }
  padView(id) { const u = this.units.find((x) => x.id === id); return Object.assign(this.common(), { me: u && this.phase !== 'drabinka' ? { team: u.team, has: this.has(u), st: u.st, mag: u.mag >= 1 } : null }); }
}
Pilka.meta = { id: 'pilka', cat: 'Sport', order: 6.8, name: 'Piłka podwórkowa', tag: 'Faule, magiczne kopniaki i sędzia od lodów', min: 2, opts: [{ k: 'tryb', name: 'Rodzaj gry', def: 0, values: [['mecz', 'mecz: wszyscy naraz'], ['turniej', 'turniej z drabinką']] }, { k: 'czas', name: 'Czas meczu', def: 1, values: [[60, '1 min'], [90, '1,5 min'], [150, '2,5 min']] }] };
module.exports = Pilka;
