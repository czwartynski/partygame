'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const GRATY = require('../data/graty');
const R = () => Math.random(), int = (n) => Math.floor(R() * n), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HZ = 30, G = 9.81, BODY = 72, TAPES = 3;
/* Miejsca na ciele: x do przodu, y w górę, licząc od stóp. */
const SLOTS = { dol: [0, -0.05], plecy: [-0.32, 1.25], lewa: [0.15, 1.15], prawa: [0.15, 1.15], glowa: [0, 1.95] }, KEYS = Object.keys(SLOTS);

/* ---------- skocznia: rozbieg kończy się w (0,0), zeskok to funkcja wysokości ---------- */
const RUN = 82, runSlope = (s) => (s < RUN - 24 ? 0.62 : 0.62 + (0.16 - 0.62) * Math.min(1, (s - RUN + 24) / 18));
const runway = [[0, 0]]; for (let s = RUN; s > 0; s--) { const p = runway[0], a = runSlope(s - 0.5); runway.unshift([p[0] - Math.cos(a), p[1] + Math.sin(a)]); }
const tilt = (x) => (x < 0 ? 0 : x < 30 ? 0.16 + 0.5 * (x / 30) : x < 120 ? 0.66 : x < 175 ? 0.66 * (1 - (x - 120) / 55) : 0);
const hill = [-2.2]; for (let i = 1; i <= 520; i++) hill.push(hill[i - 1] - Math.tan(tilt((i - 0.5) / 2)) / 2);
const ground = (x) => { const q = clamp(x * 2, 0, 519.99), i = Math.floor(q); return hill[i] + (hill[i + 1] - hill[i]) * (q - i); };
const meters = (x) => { let d = 0; const n = Math.floor(clamp(x, 0, 259) * 2); for (let i = 0; i < n; i++) d += Math.hypot(0.5, hill[i + 1] - hill[i]); return d; };

/** Fizyka jednego skoku. Wszystkie siły w niutonach, kąty w radianach. */
class Lot {
  constructor(parts) { Object.assign(this, { parts: parts.map((p) => Object.assign({ off: false }, p)), st: 'run', s: 0, v: 1.5, x: runway[0][0], y: runway[0][1], th: -0.62, w: 0, ro: 0, rw: 0, u: 0, t: 0, air: 0, hopAt: null, hop: 0, lost: [], wind: 0, top: 0, g0: R() * 6 }); this.mass(); }
  on() { return this.parts.filter((p) => !p.off); }
  mass() {
    const on = this.on(); let m = BODY, x = 0, y = BODY * 0.95; for (const p of on) { m += p.m; x += p.m * SLOTS[p.slot][0]; y += p.m * SLOTS[p.slot][1]; } this.m = m; this.cx = x / m; this.cy = y / m;
    this.I = 16; let side = 0, lift = 0; for (const p of on) { const a = SLOTS[p.slot]; this.I += p.m * ((a[0] - this.cx) ** 2 + (a[1] - this.cy) ** 2); const k = p.slot === 'lewa' ? -1 : p.slot === 'prawa' ? 1 : 0; side += k * p.m; lift += k * p.cl; }
    this.side = side; this.sideLift = lift; const d = on.find((p) => p.slot === 'dol'); this.mu = d ? d.mu : 0.13; this.sit = !!(d && d.sit); this.cd = (this.sit ? 0.32 : 0.36) + on.reduce((s, p) => s + p.cd * (p.slot === 'dol' ? 0.6 : 1), 0); this.soft = on.some((p) => p.soft);
  }
  drop(p) { p.off = true; this.lost.push({ id: p.id, slot: p.slot, t: this.t }); this.mass(); return p; }
  /** Zrywa mocowania, których nie utrzyma pęd powietrza. */
  rip(q) { for (const p of this.on()) { const f = q * Math.max(p.cd, p.cl, 0.08) * (1 + Math.abs(this.th) * 0.5), max = p.s * (p.tape ? 2 : 1); if (f > max && R() < (f / max - 1) * 0.09 + 0.008) return this.drop(p); } return null; }
  push(from) { let F = 0; for (const p of this.on()) if (p.th && this.t >= from + p.th[2] && this.t < from + p.th[1]) F += p.th[0]; return F; }

  step(dt) {
    this.t += dt; let lost = null;
    if (this.st === 'run') {
      const a = runSlope(this.s), q = 0.6 * this.v * this.v; lost = this.rip(q * 0.8);
      this.v += (G * Math.sin(a) - this.mu * G * Math.cos(a) - q * this.cd * 0.75 / this.m) * dt; this.v = Math.max(1, this.v); this.s += this.v * dt; this.th = -a;
      const i = Math.min(RUN - 1, Math.floor(this.s)), k = Math.min(1, this.s - i), p = runway[i], n = runway[i + 1]; this.x = p[0] + (n[0] - p[0]) * k; this.y = p[1] + (n[1] - p[1]) * k;
      if (this.s >= RUN) { this.st = 'air'; this.t0 = this.t; this.top = this.v; const h = this.on().reduce((s, p2) => s + (p2.hop || 0), 0); this.x = this.y = 0; this.vx = this.v * Math.cos(0.16); this.vy = -this.v * Math.sin(0.16) + h; this.th = -0.05; if (this.hopAt !== null) this.kick(); }
    } else if (this.st === 'air') {
      this.air += dt; const vx = this.vx - this.wind * 3, v = Math.hypot(vx, this.vy), q = 0.6 * v * v, g = Math.atan2(this.vy, vx), al = this.th - g; lost = this.rip(q);
      let cl = 0.42, cpL = 0.42 * 0.95, cpD = 0.36 * 1.0, up = 0, lx = 0; for (const p of this.on()) { const a = SLOTS[p.slot], c = p.cl * (p.slot === 'dol' ? 1 : p.slot === 'glowa' ? 0.75 : 0.9); cl += c; lx += c * a[0]; cpL += c * a[1]; cpD += p.cd * a[1]; up += p.up || 0; }
      const C = Math.abs(al) < 0.6 ? Math.sin(2 * al) : Math.sign(al) * Math.max(0, 0.93 - (Math.abs(al) - 0.6) * 1.3), k = Math.cos(this.ro), L = q * cl * C * k * 0.86, D = q * (this.cd + cl * 0.55 * Math.sin(al) ** 2 + Math.abs(this.ro) * 0.15), F = this.push(this.t0);
      this.vx += (-D * Math.cos(g) - L * Math.sin(g) + F * Math.cos(this.th)) / this.m * dt; this.vy += (-D * Math.sin(g) + L * Math.cos(g) + F * Math.sin(this.th) + up) / this.m * dt - G * dt;
      // Obrót: opór nad środkiem ciężkości ciągnie w tył, nośność przed nim podnosi nos, a gracz pochyla się do przodu lub do tyłu.
      const M = D * (cpD / (this.cd || 1) - this.cy) * 0.55 + L * (lx / cl - this.cx) - q * 0.07 * (al - 0.32) + (Math.sin(this.air * 2.1 + this.g0) + Math.sin(this.air * 4.7 + this.g0 * 2) * 0.6) * 26 - this.u * 110 - this.w * 34; this.w += M / this.I * dt; this.th += this.w * dt;
      this.rw += ((this.side * 0.055 - this.sideLift * q * 0.0032) - this.ro * 0.55 - this.rw * 0.5) * dt; this.ro += this.rw * dt; this.x += this.vx * dt; this.y += this.vy * dt;
      const h = ground(this.x); if (this.y <= h && this.x > 0.5) this.land(h);
    } else if (this.st === 'slide' || this.st === 'crash') {
      const a = tilt(this.x), f = this.st === 'crash' ? 0.75 : this.x > 135 ? 0.6 : 0.12; this.v = Math.max(0, this.v + (G * Math.sin(a) - f * G * Math.cos(a)) * dt); this.x = Math.min(255, this.x + this.v * Math.cos(a) * dt); this.y = ground(this.x); this.after = (this.after || 0) + dt; if (this.v < 0.4 || this.after > 4.5) this.st = 'end';
    }
    return lost;
  }
  /** Wybicie: im bliżej progu, tym mocniejsze. */
  tap() { if (this.hopAt !== null || (this.st !== 'run' && this.st !== 'air')) return false; this.hopAt = this.t; if (this.st === 'air') this.kick(); return true; }
  kick() { if (this.hop) return; const d = Math.abs(this.t0 - this.hopAt); this.hop = Math.max(0.05, 1 - d / 0.55); this.vy += this.hop * 2.6; }
  land(h) {
    const a = -tilt(this.x), g = Math.atan2(this.vy, this.vx), hard = Math.hypot(this.vx, this.vy) * Math.sin(Math.max(0, a - g)); this.y = h; this.m2 = meters(this.x); this.v = Math.hypot(this.vx, this.vy) * 0.85; this.hard = hard;
    const err = Math.abs(this.th - a - 0.12), lim = this.soft ? 0.95 : 0.7; this.ok = err < lim && Math.abs(this.ro) < (this.soft ? 0.9 : 0.65) && hard < (this.soft ? 17 : 12.5); this.st = this.ok ? 'slide' : 'crash'; this.th = this.ok ? a : this.th;
    if (!this.ok) for (const p of this.on()) if (R() < 0.7) this.drop(p);
  }
}

class Skok extends Game {
  begin() { this.round = 0; this.sum = new Map(this.ctx.players().map((p) => [p.id, 0])); this.best = null; this.nextRound(); }
  nextRound() {
    this.round++; if (this.round > this.ctx.opts.ile) return this.finish();
    this.phase = 'buduj'; this.cur = null; this.lot = null; this.res = []; this.b = new Map();
    for (const p of this.ctx.players()) {
      const b = { kit: this.kit(), on: {}, tape: [], ok: false }; this.b.set(p.id, b); if (this.isBot(p.id)) this.ctx.after(3000 + R() * 9000, () => { if (this.phase === 'buduj' && this.b.get(p.id) === b) { this.auto(b); b.ok = true; this.check(); this.ctx.update(); } });
    }
    this.ctx.event('go'); this.setClock(this.ctx.opts.czas * 1000, () => this.start()); this.ctx.update();
  }
  kit() { const l = (k, n) => shuffle(GRATY[k].slice()).slice(0, n); return [...l('jazda', 2), ...l('skrzydla', 2), ...l('naped', 2), ...l('graty', 2)]; }
  auto(b) {
    const put = (s, i) => { if (!Object.values(b.on).includes(i)) b.on[s] = i; }; b.on = {}; b.tape = [];
    put('dol', b.kit[0].mu < b.kit[1].mu ? 0 : 1); const w = shuffle([2, 3, 4, 5]); if (R() < 0.7) { put('lewa', w[0]); put('prawa', w[1]); put('plecy', w[2]); } else { put('plecy', w[0]); put('glowa', w[1]); } if (R() < 0.35) put('glowa', 6 + int(2));
    b.tape = shuffle(Object.keys(b.on)).slice(0, TAPES);
  }
  parts(b) { return KEYS.filter((s) => b.on[s] !== undefined).map((s) => Object.assign({ slot: s, tape: b.tape.includes(s) }, b.kit[b.on[s]])); }
  check() { if (this.phase === 'buduj' && [...this.b].every(([id, b]) => b.ok || !this.ctx.online(id))) { this.clearClock(); this.setClock(900, () => this.start()); } }
  start() {
    this.phase = 'gotowi'; for (const b of this.b.values()) { if (!Object.keys(b.on).length) this.auto(b); b.ok = true; }
    this.queue = [...this.b.keys()].sort((a, c) => (this.sum.get(a) || 0) - (this.sum.get(c) || 0) || R() - 0.5); this.jump(); // najsłabsi skaczą pierwsi
  }
  jump() {
    let id = this.queue.shift(); while (id && !this.b.has(id)) id = this.queue.shift();
    if (!id) return this.table();
    this.cur = id; this.phase = 'gora'; this.lot = new Lot(this.parts(this.b.get(id))); this.msg = ''; this.blow = new Map(); this.ctx.event('ready'); this.setClock(3800, () => { this.phase = 'skok'; this.last = this.ctx.now(); this.clearClock(); this.ctx.event('go'); this.ctx.update(); }); if (!this.loop) this.loop = this.ctx.every(1000 / HZ, () => this.beat()); this.ctx.update();
  }
  /** Tyle kroków, ile naprawdę minęło czasu: na wolnym telewizorze skok nie zwalnia. */
  beat() {
    const now = this.ctx.now(); if (this.phase !== 'skok') { this.last = now; return this.tick(1 / HZ); }
    let n = Math.min(15, Math.round((now - this.last) * HZ / 1000)); if (n < 1) return; this.last = now; const l = this.lot; while (n-- > 0 && this.phase === 'skok' && this.lot === l) this.tick(1 / HZ, n > 0);
  }
  tick(dt, more) {
    const l = this.lot; if (!l) return; if (this.phase !== 'skok') { this.ctx.realtime(this.pack()); return; }
    if (this.isBot(this.cur) || !this.ctx.online(this.cur)) { if (l.hopAt === null && l.st === 'run' && l.s > RUN - l.v * (0.1 + R() * 0.4)) l.tap(); if (l.st === 'air') { const gap = l.y - ground(l.x), want = gap < 5 ? -tilt(l.x) + 0.12 : Math.atan2(l.vy, l.vx) + 0.42; l.u = clamp((l.th - want) * 2.4 + l.w * 1.5 + (R() - 0.5) * 0.5, -1, 1); } }
    // Dmuchanie z kanapy: każdy po trochu, razem najwyżej ułamek wiatru.
    let wind = 0; for (const [k, v] of this.blow) { this.blow.set(k, v * Math.exp(-dt * 1.4)); wind += v; } l.wind = clamp(wind / Math.max(2, this.b.size - 1), -1, 1);
    const was = l.st, lost = l.step(dt / 2) || l.step(dt / 2);
    if (lost) { this.msg = `Odpada: ${lost.name}!`; this.ctx.event('fold'); this.ctx.update(); }
    if (was === 'run' && l.st === 'air') { this.msg = l.hop > 0.75 ? 'Idealne wybicie!' : l.hop > 0.3 ? 'Dobre wybicie!' : 'Wybicie? Jakie wybicie?'; this.ctx.event('boom'); this.ctx.update(); }
    if (was === 'air' && (l.st === 'slide' || l.st === 'crash')) { this.msg = l.ok ? pick(['Telemark! Mama byłaby dumna!', 'Ustane! Sędziowie w szoku!', 'Ląduje jak piórko!']) : pick(['Gleba stulecia!', 'Lądowanie zębami!', 'Bałwan gotowy!', 'Narciarz w wersji do składania!']); this.ctx.event(l.ok ? 'win' : 'splash'); this.ctx.update(); }
    if (l.st === 'end') return this.score();
    if (!more) this.ctx.realtime(this.pack());
  }
  score() {
    const l = this.lot, m = Math.round(l.m2 * 2) / 2, style = l.ok ? 10 : 0, p = Math.round((m + style) * 10) / 10, rec = !this.best || m > this.best.m; if (rec) this.best = { id: this.cur, m };
    this.sum.set(this.cur, Math.round(((this.sum.get(this.cur) || 0) + p) * 10) / 10); this.res.push({ id: this.cur, m, ok: l.ok, p, rec }); this.replay = rec || !l.ok || R() < 0.3; this.phase = 'wynik'; this.setClock(this.replay ? 8600 : 4200, () => this.jump()); this.ctx.realtime(this.pack()); this.ctx.update();
  }
  table() { this.phase = 'tabela'; this.cur = null; this.lot = null; this.ctx.cancel(this.loop); this.loop = null; this.ctx.event('coins'); this.setClock(8000, () => this.nextRound()); this.ctx.update(); }
  finish() { this.ctx.over([...this.sum].filter(([id]) => this.ctx.player(id)).sort((a, b) => b[1] - a[1]).map(([id, p]) => ({ id, text: `${String(p).replace('.', ',')} pkt${this.best && this.best.id === id ? `, rekord ${String(this.best.m).replace('.', ',')} m` : ''}` }))); }

  onAction(id, a) {
    const b = this.b && this.b.get(id); if (!b) return;
    if (this.phase === 'buduj') {
      if (a.k === 'ok') { b.ok = !b.ok; this.check(); } else if (b.ok) return;
      else if (a.k === 'put' && KEYS.includes(a.s) && Number.isInteger(a.p) && a.p >= 0 && a.p < b.kit.length) { for (const s of KEYS) if (b.on[s] === a.p) delete b.on[s]; b.on[a.s] = a.p; this.ctx.event('card'); } else if (a.k === 'off' && KEYS.includes(a.s)) { delete b.on[a.s]; b.tape = b.tape.filter((s) => s !== a.s); } else if (a.k === 'tape' && b.on[a.s] !== undefined && KEYS.includes(a.s)) { if (b.tape.includes(a.s)) b.tape = b.tape.filter((s) => s !== a.s); else if (b.tape.length < TAPES) b.tape.push(a.s); } else return;
      b.tape = b.tape.filter((s) => b.on[s] !== undefined); return this.ctx.update();
    }
    if (this.phase !== 'skok') return;
    if (id === this.cur) { if (a.k === 't') { const x = Number(a.x); if (Number.isFinite(x)) this.lot.u = clamp(x, -1, 1); } else if (a.k === 'h' && this.lot.st !== 'air' ? this.lot.s > RUN * 0.45 && this.lot.tap() : a.k === 'h' && this.lot.air < 0.5 && this.lot.tap()) { this.ctx.event('chip'); this.ctx.update(); } } else if (a.k === 'w' && (a.d === 1 || a.d === -1)) this.blow.set(id, clamp((this.blow.get(id) || 0) + a.d * 0.35, -1, 1));
  }
  onLeave(id) { if (!this.b) return; this.sum.delete(id); this.b.delete(id); if (this.phase === 'buduj') this.check(); if (this.cur === id && this.phase !== 'tabela') { this.clearClock(); this.lot = null; return this.jump(); } this.ctx.update(); }

  /* Paski na telefonie: liczone z tych samych danych co lot. */
  hints(b) {
    const l = new Lot(this.parts(b)), lift = 0.42 + l.on().reduce((s, p) => s + p.cl, 0), tq = l.on().reduce((s, p) => s + p.cd * (SLOTS[p.slot][1] - l.cy), 0);
    return [['Poślizg', r2(clamp(1.08 - l.mu * 6 - l.cd * 0.16, 0.04, 1))], ['Nośność', r2(clamp((lift - 0.3) / 2.4, 0.04, 1))], ['Równowaga', r2(clamp(1 - Math.abs(l.side) / 30 - Math.abs(l.sideLift) * 0.6 - Math.abs(tq) * 0.35, 0.04, 1))]];
  }
  pack() { const l = this.lot, S = { run: 0, air: 1, slide: 2, crash: 3, end: 4 }; return { x: r2(l.x), y: r2(l.y), a: r2(l.th), r: r2(l.ro), s: S[l.st], v: Math.round((l.st === 'air' ? Math.hypot(l.vx, l.vy) : l.v) * 3.6), m: l.m2 === undefined ? l.st === 'air' ? r2(meters(l.x)) : 0 : r2(l.m2), w: r2(l.wind), off: l.parts.map((p) => (p.off ? 1 : 0)), f: l.st === 'air' && l.push(l.t0) > 0 ? 1 : 0, u: r2(l.u) }; }
  onTv(send) { if (this.lot) send(this.pack()); }
  look(b) { return this.parts(b).map((p) => ({ id: p.id, slot: p.slot, tape: p.tape, name: p.name, e: p.e })); }
  common() { return { phase: this.phase, round: this.round, rounds: this.ctx.opts.ile, clock: this.clockView(), cur: this.cur, msg: this.msg || '', res: this.res, best: this.best, sum: [...this.sum].map(([id, p]) => ({ id, p })) }; }
  tvView() { return Object.assign(this.common(), { replay: this.phase === 'wynik' && this.replay, build: [...this.b].map(([id, b]) => ({ id, ok: b.ok, parts: this.look(b) })), hill: Skok.HILL }); }
  padView(id) {
    const b = this.b.get(id), v = this.common();
    if (b && this.phase === 'buduj') v.me = { ok: b.ok, left: TAPES - b.tape.length, kit: b.kit.map((p) => ({ name: p.name, e: p.e, m: p.m, tag: tag(p) })), on: b.on, tape: b.tape, hints: this.hints(b) };
    if (this.lot) { v.st = this.lot.st; v.hop = this.lot.hopAt !== null; } return v;
  }
}
const pick = (a) => a[int(a.length)];
function tag(p) { const t = []; if (p.th) t.push('napęd'); if (p.up) t.push('unosi'); if (p.hop) t.push('wybija'); if (p.soft) t.push('miękkie'); if (p.cl >= 0.4) t.push('niesie'); if (p.mu <= 0.06) t.push('ślizga się'); if (p.m >= 20) t.push('ciężkie'); if (p.s < 270) t.push('słabo się trzyma'); return t.length ? t.slice(0, 2).join(', ') : 'kto wie po co'; }
Skok.HILL = { run: runway.filter((_, i) => i % 2 === 0).map((p) => [r2(p[0]), r2(p[1])]), hill: hill.filter((_, i) => i % 8 === 0).map(r2), marks: [40, 60, 80, 100, 120, 140, 160].map((m) => { let x = 0; while (meters(x) < m) x += 0.5; return [m, x]; }) };
Skok.KEYS = KEYS; Skok.tag = tag; Skok.Lot = Lot; Skok.ground = ground; Skok.tilt = tilt;
Skok.meta = { id: 'skok', cat: 'Sport', order: 6.6, name: 'Skok na byle czym', tag: 'Zbuduj wehikuł z gratów i leć jak najdalej', min: 2, opts: [{ k: 'ile', name: 'Liczba serii', def: 1, values: [[1, '1'], [2, '2'], [3, '3']] }, { k: 'czas', name: 'Czas na budowanie', def: 1, values: [[40, '40 s'], [60, '1 min'], [90, '1,5 min']] }] };
module.exports = Skok;
