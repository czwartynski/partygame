'use strict';
const Pilka = require('./pilka');
const { shuffle } = require('../cards');
const R = () => Math.random(), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[Math.floor(R() * a.length)], dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);

// Boisko: x -14..14, y -7..7. Drużyna 0 atakuje w prawo. Kosz nr t należy do drużyny t, czyli to on jest celem rywali.
const L = 14, W = 7, HX = 12.2, HZ = 3.05, THREE = 6.4, RATE = 20, IDEAL = 0.6;
const CLUBS = ['Saturn Sosnowiec', 'Meteory Mława', 'Czarna Dziura', 'Kapcie Kosmosu', 'Orbita Otwock', 'Plutony Płock', 'Komety Koło', 'Marsjanie z Bloku'];
const EXTRA = ['Zorg z Marsa', 'Kosmita Bogdan', 'Pani z Plutona', 'Robot Ryszard', 'Astronauta Zenek', 'Gwiezdna Grażyna', 'Ufo Tadek', 'Kapitan Kometa'];
const HIT = ['Siatka śpiewa!', 'Czysto jak łza kosmity!', 'Mama, patrz!', 'Prosto z orbity!'], DUNK = ['WSAD! Kosz prosi o urlop!', 'WSAD! Planeta się zatrzęsła!', 'WSAD! Obręcz woła mamę!'], MISS = ['Obręcz mówi: nie!', 'Cegła roku!', 'Ta piłka leci na Księżyc!'];
const FX = { guma: 'Gumowa ręka sięga kosza!', rakieta: 'Lot rakietą! Zapnijcie pasy!', ogien: 'Ognisty rzut!' };

class Kosz extends Pilka {
  names(k) { return shuffle((k ? EXTRA : CLUBS).slice()); }
  sim() { return [6 + Math.floor(R() * 14), 6 + Math.floor(R() * 14)]; }
  kick(teams, n) {
    this.unit = 'punkty'; this.golden = 'Remis! Złoty kosz!'; this.teams = teams.map((ids, t) => ({ name: this.cup ? this.title(t ? this.cur.b : this.cur.a) : this.clubs[t] }));
    this.score = [0, 0]; this.gold = false; this.units = []; this.shots = [0, 0]; let k = 0; const ex = this.names(1);
    teams.forEach((ids, t) => { for (let i = 0; i < n; i++) this.units.push({ k: k++, id: ids[i] || null, name: ex[k % ex.length], team: t, i, n, jx: 0, jy: 0, mag: 0.35, goals: 0 }); });
    this.hoop = [0, 1].map(() => ({ y: 0, run: 0, ph: 0 })); this.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, own: null, fx: '', fly: null };
    this.phase = 'gotowi'; this.say = 'Zaraz start!'; this.place(R() < 0.5 ? 0 : 1); this.setClock(3500, () => { this.ctx.event('go'); this.phase = 'gra'; this.say = ''; this.left = this.ctx.opts.czas * 1000; this.run(); });
    if (this.loop) this.ctx.cancel(this.loop); this.loop = this.ctx.every(1000 / RATE, () => this.tick(1 / RATE)); this.ctx.update();
  }
  place(first) {
    for (const u of this.units) { const d = u.team ? 1 : -1, r = u.i - (u.n - 1) / 2; Object.assign(u, { x: d * (3.5 + (u.i % 2) * 3), y: r * (9 / Math.max(2, u.n)), z: 0, vz: 0, vx: 0, vy: 0, f: u.team ? Math.PI : 0, st: 'run', t: 0, cd: 0.5 + R() * 0.8, ch: 0, by: null, d: null, ext: 0, tx: 0, ty: 0, tz: 0 }); }
    for (const h of this.hoop) { h.run = 0; h.y = 0; h.ph = 0; }
    const u = this.units.filter((x) => x.team === first)[0]; u.x = first ? 8 : -8; u.y = 0; Object.assign(this.ball, { x: u.x, y: 0, z: 1, vx: 0, vy: 0, vz: 0, own: u, fx: '', fly: null, last: u, lastT: 0 });
  }
  aim(u) { const h = this.hoop[1 - u.team]; return { x: (u.team ? -1 : 1) * HX, y: h.y, h }; }
  far(u) { const a = this.aim(u); return dist(u, a.x, a.y); }

  press(u) {
    if (!this.free(u)) return; if (this.has(u)) { if (this.far(u) < 2.9 && !this.aim(u).h.run) return this.dunk(u, ''); u.ch = this.ctx.now(); return; }
    if (u.z <= 0 && u.cd <= 0) { u.vz = 5.4; u.z = 0.01; u.cd = 1; u.did = false; this.ctx.event('card'); }
  }
  release(u) { if (!u.ch) return; const q = (this.ctx.now() - u.ch) / 1000; u.ch = 0; if (this.has(u) && this.free(u)) this.shoot(u, q); }
  second(u) { if (!this.free(u)) return; if (this.has(u)) return this.pass(u); if (u.cd <= 0) this.steal(u); }
  steal(u) {
    u.cd = 1.1; u.st = 'swing'; u.t = 0.35; const o = this.ball.own; if (!o || o.team === u.team || o.st !== 'run' || dist(o, u.x, u.y) > 1.6) return; u.f = Math.atan2(o.y - u.y, o.x - u.x);
    if (R() < (o.ch ? 0.6 : 0.36)) { this.give(u); o.cd = 0.8; o.ch = 0; this.charge(u, 0.2); this.shout(`${this.who(u)} zabiera piłkę!`); this.ctx.event('check'); } else this.ctx.event('tick');
  }
  give(u) { const b = this.ball; if (b.own) b.own.ch = 0; Object.assign(b, { own: u, fly: null, fx: '', vx: 0, vy: 0, vz: 0 }); this.ctx.update(); }
  /** Rzut: szansa zależy od odległości, wyczucia czasu i tego, czy ktoś stoi nad głową. */
  shoot(u, q, fx) {
    const a = this.aim(u), d = this.far(u), b = this.ball, err = Math.abs(q - IDEAL), near = this.units.some((o) => o.team !== u.team && o.st === 'run' && dist(o, u.x, u.y) < 1.5);
    const p = fx ? 1 : clamp((err < 0.09 ? 0.97 : 0.8 - err * 1.5) - Math.max(0, d - 4) * 0.045 - (near ? 0.18 : 0), 0.04, 0.97) * (d > 13 ? 0.35 : 1), good = R() < p, off = good ? 0 : 0.35 + R() * 0.35, w = R() * 6.28; this.loose(u);
    b.fx = fx || ''; b.fly = { u, x0: u.x, y0: u.y, z0: 2.1 + u.z, x1: a.x + Math.cos(w) * off, y1: Math.sin(w) * off, side: 1 - u.team, good, pts: d > THREE ? 3 : 2, t: 0, T: fx ? 0.55 + d * 0.03 : 0.7 + d * 0.045, h: fx ? 0.7 : 1.3 + d * 0.13, ay: a.y, ideal: err < 0.09 };
    this.shots[u.team]++; u.f = Math.atan2(a.y - u.y, a.x - u.x); u.kick = (u.kick || 0) + 1; this.ctx.event(fx ? 'boom' : 'chip'); if (err < 0.09 && !fx) this.shout('Idealne wyczucie!'); else this.ctx.update();
  }
  dunk(u, fx) { const a = this.aim(u), l = this.far(u); u.ch = 0; u.st = fx === 'rakieta' ? 'rocket' : 'dunk'; u.t = 9; u.d = { x: u.x, y: u.y, t: 0, T: fx ? 0.9 + l * 0.04 : 0.62, pts: l > THREE ? 3 : 2, fx }; u.f = Math.atan2(a.y - u.y, a.x - u.x); this.ctx.event('ready'); this.ctx.update(); }
  pass(u) {
    const m = this.units.filter((x) => x.team === u.team && x !== u && x.st === 'run'); if (!m.length) return; u.ch = 0;
    const val = (x) => { const dx = x.x - u.x, dy = x.y - u.y, l = Math.hypot(dx, dy) || 1; return (dx * u.jx + dy * u.jy) / l * 2 - l * 0.08 + (x.x * (u.team ? -1 : 1)) * 0.03; }, t = m.sort((a, b) => val(b) - val(a))[0];
    const T = clamp(dist(t, u.x, u.y) / 14, 0.18, 0.8), b = this.ball; this.loose(u); Object.assign(b, { x: u.x, y: u.y, z: 1.4, vx: (t.x + t.vx * T - u.x) / T, vy: (t.y + t.vy * T - u.y) / T, vz: 4.9 * T, fx: '', fly: null, to: t, tt: T + 0.25 }); u.kick = (u.kick || 0) + 1; this.charge(u, 0.1); this.ctx.event('chip'); this.ctx.update();
  }
  magic(u) {
    if (!this.free(u) || u.mag < 1 || u.z > 0) return; const b = this.ball, o = b.own; u.ch = 0;
    if (this.has(u)) { u.mag = 0; const f = this.far(u) > 11 ? 'ogien' : pick(Object.keys(FX)); this.shout(FX[f]); if (f === 'ogien') return this.shoot(u, IDEAL, f); if (f === 'rakieta') return this.dunk(u, f); const a = this.aim(u); u.f = Math.atan2(a.y - u.y, a.x - u.x); u.st = 'arm'; u.t = 1.1; u.d = { pts: this.far(u) > THREE ? 3 : 2, T: 1.1 }; return this.ctx.event('ready'); }
    if (o && o.team !== u.team && o.st === 'run' && dist(o, u.x, u.y) < 9 && R() < 0.55) { u.mag = 0; u.st = 'grab'; u.t = 0.8; u.d = { o, got: false }; this.shout(`Gumowa ręka! ${this.who(u)} sięga po swoje!`); return this.ctx.event('ready'); }
    if (this.hoop[u.team].run > 0) return; u.mag = 0; this.hoop[u.team].run = 7; this.shout('Kosz dostaje nóg i ucieka!'); this.ctx.event('boom');
  }

  think(u) {
    const b = this.ball, own = b.own, a = this.aim(u), d = u.team ? -1 : 1, foes = this.units.filter((x) => x.team !== u.team && x.st === 'run'), go = (x, y, k = 1) => { const l = Math.hypot(x - u.x, y - u.y); if (l < 0.35) { u.jx = u.jy = 0; } else { u.jx = (x - u.x) / l * k; u.jy = (y - u.y) / l * k; } }, lane = (u.i - (u.n - 1) / 2) * (8 / Math.max(2, u.n));
    if (own === u) {
      if (u.ch) { if (this.ctx.now() - u.ch >= u.aim * 1000) this.release(u); return; }
      const l = this.far(u), near = foes.reduce((m, o) => Math.min(m, dist(o, u.x, u.y)), 99); if (u.mag >= 1 && l < 9.5 && R() < 0.05) return this.magic(u);
      if (l < 2.7 && !a.h.run) return this.dunk(u, ''); if (l < 8.5 && l > 3 && R() < (near > 1.6 ? 0.16 : 0.05)) { u.aim = IDEAL + (R() - 0.5) * 0.5; u.jx = u.jy = 0; return this.press(u); } if (near < 1.8 && R() < 0.1) return this.pass(u);
      const f = foes.find((o) => (o.x - u.x) * d > 0 && dist(o, u.x, u.y) < 2.4); return go(a.x - d * 1, f ? u.y + (u.y >= f.y ? 3 : -3) : a.y, 0.85);
    }
    if (own && own.team === u.team) return go(clamp(a.x - d * (3 + (u.i % 3) * 2.2), -11, 11), own.y > 0 === lane > 0 ? lane - 3.5 : lane + 1.5, 0.85);
    const mates = this.units.filter((x) => x.team === u.team && x.st === 'run').sort((p, q) => dist(p, b.x, b.y) - dist(q, b.x, b.y)), hx = -d * HX;
    if (!own && !(b.fly && b.fly.u.team === u.team && b.fly.u === u)) { if (mates[0] === u || mates[1] === u) { const x = b.fly ? b.fly.x1 - Math.sign(b.fly.x1) * 1.2 : b.x + b.vx * 0.2, y = b.fly ? b.fly.y1 : b.y + b.vy * 0.2; go(x, y); if (b.z > 1.6 && b.z < 3 && !b.fly && dist(u, b.x, b.y) < 1 && R() < 0.2) this.press(u); return; } return go((b.x + hx) / 2, lane, 0.8); }
    if (u.mag >= 1 && R() < 0.02) return this.magic(u);
    if (own && own.st === 'dunk' && dist(own, u.x, u.y) < 2.6 && u.z <= 0 && R() < 0.4) { go(own.x, own.y); return this.press(u); }
    if (own && mates[0] === u) { const l = Math.hypot(hx - own.x, own.y) || 1; go(own.x + (hx - own.x) / l * 0.9, own.y - own.y / l * 0.9, 0.95); const q = dist(own, u.x, u.y); if (own.ch && q < 1.8 && R() < 0.22) this.press(u); else if (q < 1.5 && u.cd <= 0 && R() < 0.06) this.steal(u); return; }
    const men = foes.filter((o) => o !== own), man = men[u.i % Math.max(1, men.length)]; if (man) go(man.x + (hx - man.x) * 0.25, man.y * 0.8, 0.85); else go(hx + d * 3, lane, 0.8);
  }

  tick(dt) {
    if (this.phase !== 'gra' && this.phase !== 'gol') { this.ctx.realtime(this.pack()); return; }
    const b = this.ball, now = this.ctx.now(), on = this.phase === 'gra'; this.n = (this.n || 0) + 1;
    for (const h of this.hoop) { if (h.run > 0) { h.run -= dt; h.ph += dt; h.y = Math.sin(h.ph * 2.3) * 3.6; } else h.y *= Math.exp(-dt * 4); }
    for (const u of this.units) {
      u.cd -= dt; if (on) this.charge(u, dt * (this.has(u) ? 0.032 : 0.016)); if (u.z > 0) { u.z += u.vz * dt; u.vz -= 13 * dt; if (u.z <= 0) { u.z = 0; u.vz = 0; if (u.st === 'hang') u.st = 'run'; } }
      if (on && u.ch && now - u.ch > 1100) this.release(u);
      if (u.st === 'dunk' || u.st === 'rocket') { this.dunking(u, dt); continue; }
      if (u.st === 'arm') { const k = 1 - Math.max(0, u.t) / u.d.T, a = this.aim(u); u.ext = Math.min(1, k * 1.5); Object.assign(u, { tx: a.x, ty: a.y, tz: HZ + 0.35 }); u.vx = u.vy = 0; Object.assign(b, { x: u.x + (a.x - u.x) * u.ext, y: u.y + (a.y - u.y) * u.ext, z: 2 + (HZ + 0.35 - 2) * u.ext }); if (k > 0.8 && on) { const D = u.d; u.d = null; u.st = 'run'; u.ext = 0; this.goal(u.team, D.pts, 'guma', u); continue; } }
      if (u.st === 'grab') { const o = u.d.o, k = 1 - u.t / 0.8; u.ext = Math.sin(clamp(k, 0, 1) * Math.PI); u.vx = u.vy = 0; if (!u.d.got) { Object.assign(u, { tx: o.x, ty: o.y, tz: 1 }); if (k > 0.45) { u.d.got = true; if (b.own === o && o.st === 'run') { this.give(u); this.ctx.event('check'); } } } }
      if (u.st !== 'run') { u.t -= dt; if (u.t <= 0 && u.st !== 'hang') { u.st = 'run'; u.d = null; u.ext = 0; this.ctx.update(); } }
      if (on && u.st === 'run' && !this.isHuman(u) && (this.n + u.k * 2) % 3 === 0) this.think(u);
      let tx = 0, ty = 0; const v = u.ch ? 1.2 : this.has(u) ? 4.7 : 5.3; if (u.st === 'run' && on) { tx = u.jx * v; ty = u.jy * v; if (Math.hypot(u.jx, u.jy) > 0.15 && !u.ch) u.f = Math.atan2(u.jy, u.jx); } if (u.ch) { const a = this.aim(u); u.f = Math.atan2(a.y - u.y, a.x - u.x); }
      const q = Math.min(1, dt * (u.st === 'down' ? 3 : u.z > 0 ? 2 : 9)); u.vx += (tx - u.vx) * q; u.vy += (ty - u.vy) * q; u.x = clamp(u.x + u.vx * dt, -L + 0.4, L - 0.4); u.y = clamp(u.y + u.vy * dt, -W + 0.4, W - 0.4);
    }
    for (let i = 0; i < this.units.length; i++) for (let j = 0; j < i; j++) { const p = this.units[i], o = this.units[j], x = o.x - p.x, y = o.y - p.y, d = Math.hypot(x, y); if (d < 0.8 && d > 0.001 && p.st === 'run' && o.st === 'run') { const k = (0.8 - d) / 2 / d; p.x -= x * k; p.y -= y * k; o.x += x * k; o.y += y * k; } }
    this.moveBall(dt, now); this.ctx.realtime(this.pack());
  }
  dunking(u, dt) {
    const D = u.d, a = this.aim(u), b = this.ball, dir = u.team ? -1 : 1; D.t += dt; const k = Math.min(1, D.t / D.T), e = k * k * (3 - 2 * k); u.x = D.x + (a.x - dir * 0.62 - D.x) * e; u.y = D.y + (a.y - D.y) * e; u.z = Math.sin(Math.min(1, k * 1.1) * Math.PI * 0.62) * (D.fx ? 3 : 1.75) * (D.fx ? 1 - k * 0.42 : 1) + 0.01; u.vz = 0; Object.assign(b, { x: u.x + dir * 0.35, y: u.y, z: u.z + 2.2 });
    if (this.phase !== 'gra') { u.st = 'hang'; u.z = 0.6; return; }
    if (!D.fx && k > 0.3 && k < 0.95) for (const o of this.units) if (o.team !== u.team && o.z > 0.45 && !o.did && dist(o, u.x, u.y) < 1.25) { o.did = true; if (R() < 0.5) { u.st = 'hang'; u.d = null; this.loose(u); Object.assign(b, { vx: -dir * 5, vy: (R() - 0.5) * 6, vz: 3 }); this.charge(o, 0.25); this.shout(`${this.who(o)} blokuje wsad!`); this.ctx.event('boom'); return; } }
    if (k >= 1) { u.st = 'hang'; u.d = null; u.vz = 0; if (D.fx) this.blast(u, 3.4); this.goal(u.team, D.pts, D.fx || 'wsad', u); }
  }
  moveBall(dt, now) {
    const b = this.ball; if (b.own) { const u = b.own; if (u.st === 'run' || u.st === 'grab' || u.st === 'swing') { b.x = u.x + Math.cos(u.f) * 0.5; b.y = u.y + Math.sin(u.f) * 0.5; b.z = u.ch ? 2.1 : 0.2 + Math.abs(Math.sin(now / 150)) * 0.85; } return; }
    if (b.fly) {
      const f = b.fly, g = this.hoop[f.side]; f.t += dt; const k = Math.min(1, f.t / f.T); b.x = f.x0 + (f.x1 - f.x0) * k; b.y = f.y0 + ((f.good && !b.fx ? f.ay : g.y) + f.y1 - f.y0) * k; b.z = f.z0 + (HZ - f.z0) * k + 4 * f.h * k * (1 - k);
      if (this.phase !== 'gra') return;
      if (b.fx) { for (const o of this.units) if (o.team !== f.u.team && o.st === 'run' && b.z < 3 && dist(o, b.x, b.y) < 1) this.down(o, 1.4, f.u); } else if (k < 0.32) for (const o of this.units) if (o.team !== f.u.team && o.z > 0.35 && !o.did && dist(o, b.x, b.y) < 1.3) { o.did = true; if (R() < 0.55) { this.charge(o, 0.25); this.shout(`Czapa! ${this.who(o)} mówi: nie dziś!`); this.ctx.event('boom'); const d = f.u.team ? 1 : -1; Object.assign(b, { fly: null, vx: d * 6, vy: (R() - 0.5) * 7, vz: 2.5, last: o, lastT: 0 }); return; } }
      if (k >= 1) {
        const fled = !b.fx && Math.abs(g.y - f.ay) > 0.45; if (f.good && !fled) return this.goal(f.u.team, f.pts, b.fx || (f.pts === 3 ? 'trojka' : ''), f.u);
        if (fled) this.shout('Kosz uciekł!'); else if (R() < 0.45) this.shout(pick(MISS)); const s = f.side ? -1 : 1, w = (R() - 0.5) * 2.4, v = 2.5 + R() * 3; this.ctx.event('tick'); Object.assign(b, { fly: null, vx: s * Math.cos(w) * v, vy: Math.sin(w) * v, vz: 2 + R() * 2, last: null, lastT: 0, fx: '' });
      } return;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 9.8 * dt; if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 1.2 ? -b.vz * 0.68 : 0; b.vx *= 0.8; b.vy *= 0.8; } if (Math.abs(b.y) > W) { b.y = Math.sign(b.y) * W; b.vy *= -0.7; } if (Math.abs(b.x) > L) { b.x = Math.sign(b.x) * L; b.vx *= -0.7; } if (b.to) { b.tt -= dt; if (b.tt <= 0) b.to = null; }
    if (this.phase !== 'gra') return;
    let best = null, m = 0.95; for (const u of this.units) { if (u.st !== 'run' || (u === b.last && now - b.lastT < 400) || b.z > 1.9 + u.z) continue; const d = dist(u, b.x, b.y) - (u === b.to ? 0.35 : 0); if (d < m) { m = d; best = u; } } if (best) { if (b.last && b.last.team !== best.team) this.charge(best, 0.12); b.to = null; this.give(best); }
  }
  goal(t, pts, how, u) {
    this.score[t] += pts; u.goals += pts; this.scorer = u.k; this.side = 1 - t; for (const x of this.units) { x.ch = 0; if (x.team !== t) x.mag = Math.min(1, x.mag + 0.15); } const a = this.aim(u); Object.assign(this.ball, { own: null, fly: null, x: a.x, y: a.y, z: HZ - 0.2, vx: 0, vy: 0, vz: -1, last: null, fx: '' });
    this.left = this.clock ? Math.max(1000, this.clock.end - this.ctx.now()) : 1000; this.phase = 'gol'; this.pts = pts; this.say = `${pts === 3 ? 'Za trzy! ' : ''}${how === 'guma' ? 'Ręka długa jak kolejka po kebab!' : how === 'rakieta' ? 'Lądowanie prosto w koszu!' : how === 'ogien' ? 'Siatka się pali!' : how === 'wsad' ? pick(DUNK) : pick(HIT)}`; this.ctx.event('win');
    this.replay = !!how && (this.gold || R() < (how === 'wsad' || how === 'trojka' ? 0.35 : 0.8)); this.setClock(this.replay ? 6800 : 2600, () => { if (this.gold) return this.end(); this.phase = 'gra'; this.say = ''; this.place(1 - t); this.run(); }); this.ctx.update();
  }

  pack() { const S = { run: 0, swing: 1, down: 2, dunk: 3, arm: 4, grab: 5, rocket: 6, hang: 7 }, b = this.ball; return { u: this.units.map((u) => [r2(u.x), r2(u.y), r2(u.f), S[u.st], Math.round(u.mag * 20) / 20, u.kick || 0, u.ch ? 1 : 0, r2(u.z), r2(u.ext), r2(u.tx), r2(u.ty), u.tz]), b: [r2(b.x), r2(b.y), r2(b.z), b.fx, b.own ? b.own.k : -1], h: this.hoop.map((h) => [r2(h.y), h.run > 0 ? 1 : 0]), w: this.boomAt || null }; }
  tvView() { return Object.assign(super.tvView(), { pts: this.pts || 0 }); }
  padView(id) { const v = super.padView(id); if (v.me) { v.me.lab = v.me.has ? ['Rzut', 'Podaj'] : ['Blok', 'Zabierz']; v.me.shot = v.me.has; } return v; }
}
Kosz.meta = { id: 'kosz', cat: 'Sport', order: 6.85, name: 'Kosmiczna koszykówka', tag: 'Wsady, gumowe ręce i kosz, który ucieka', min: 2, opts: Pilka.meta.opts };
module.exports = Kosz;
