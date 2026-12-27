'use strict';
const Skok = require('./skok');
const { shuffle } = require('../cards');
const GRATY = require('../data/graty');
const R = () => Math.random(), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[Math.floor(R() * a.length)];
const HZ = 30, G = 9.81, STEP = 34, GATES = 12, LEN = 50 + STEP * GATES, WIDE = 12.5, GW = 2.7, PEN = 3;
/* x w dół stoku, z w prawo. Wysokość stoku razem z garbami. */
const height = (x) => (x > LEN ? height(LEN) - (x - LEN) * 0.02 : -0.21 * x + Math.sin(x * 0.05) * 1.1), slope = (x) => (height(x - 0.5) - height(x + 0.5));
/* Miejsca na pojeździe: [bok, wysokość]. */
const AT = { dol: [0, 0.3], plecy: [0, 0.8], lewa: [-0.75, 0.5], prawa: [0.75, 0.5], glowa: [0, 1.9] }, HALF = { narty: 0.42, taca: 0.45, deska: 0.45, drzwi: 0.85, dywan: 0.7, lozko: 0.8, taczka: 0.42, wanna: 0.68, opona: 0.75, wozek: 0.5 };

/** Właściwości pojazdu wyliczone z części, które jeszcze się trzymają. */
function specs(parts) {
  const on = parts.filter((p) => !p.off), d = on.find((p) => p.slot === 'dol'); let m = 74, h = 74 * 0.8, side = 0, cd = 0.45, down = 0;
  for (const p of on) { const a = AT[p.slot]; m += p.m; h += p.m * a[1]; side += p.m * a[0]; cd += p.cd * (p.slot === 'dol' ? 0.5 : 0.8); down += p.cl; }
  return { m, h: h / m, side: side / m, cd, down, mu: d ? 0.02 + d.mu * 0.5 : 0.13, w: d ? HALF[d.id] || 0.6 : 0.4, grip: d ? 0.78 : 0.6, hop: on.reduce((s, p) => s + (p.hop || 0), 0) };
}

class Slalom extends Skok {
  kit() { const l = (k, n) => shuffle(k.slice()).slice(0, n); return [...l([...GRATY.podwozia, ...GRATY.jazda], 2), ...l(GRATY.naped, 2), ...l(GRATY.skrzydla, 2), ...l(GRATY.graty, 2)]; }
  auto(b) { b.on = { dol: R() < 0.5 ? 0 : 1 }; const s = shuffle(['plecy', 'lewa', 'prawa', 'glowa']), n = 2 + Math.floor(R() * 3), p = shuffle([2, 3, 4, 5, 6, 7]); for (let i = 0; i < n; i++) b.on[s[i]] = p[i]; b.tape = shuffle(Object.keys(b.on)).slice(0, 3); }
  hints(b) { const c = specs(this.parts(b)); return [['Prędkość', r2(clamp(1.15 - c.cd * 0.33 - c.mu * 4 + (c.m - 90) / 300, 0.04, 1))], ['Skręt', r2(clamp(1.25 - c.m / 210 + c.down * 0.12, 0.04, 1))], ['Stabilność', r2(clamp((c.w - Math.abs(c.side)) / c.h * 0.95, 0.04, 1))]]; }

  start() {
    this.phase = 'gotowi'; for (const b of this.b.values()) { if (!Object.keys(b.on).length) this.auto(b); b.ok = true; }
    const T = this.trk = { len: LEN, gates: [], bales: [], mud: [], ramps: [], cows: [] }, s = R() < 0.5 ? 1 : -1;
    for (let i = 0; i < GATES; i++) T.gates.push([44 + i * STEP, r2((i % 2 ? s : -s) * (2 + R() * 2.4))]);
    const mid = (i) => [T.gates[i][0] + STEP / 2, (T.gates[i][1] + T.gates[i + 1][1]) / 2], at = shuffle(Array.from({ length: GATES - 1 }, (_, i) => i));
    at.forEach((i, k) => { const [x, z] = mid(i); if (k < 3) T.ramps.push([r2(x), r2(z)]); else if (k < 6) T.mud.push([r2(x), r2(z + (R() - 0.5) * 4)]); else if (k < 8) T.cows.push([r2(x), 0]); if (k > 1) for (const q of [-1, 1]) T.bales.push([r2(x + (R() - 0.5) * 8), r2(clamp(z + q * (4.2 + R() * 3), -WIDE + 1, WIDE - 1))]); });
    this.cow = T.cows.map(() => ({ z: (R() - 0.5) * 14, d: R() < 0.5 ? 1 : -1 })); this.poles = []; this.msg = '';
    const ids = shuffle([...this.b.keys()]), n = ids.length, gap = Math.min(3, 22 / n);
    this.cars = ids.map((id, i) => { const parts = this.parts(this.b.get(id)).map((p) => Object.assign({ off: false }, p)), c = { id, parts, x: 0, z: (i - (n - 1) / 2) * gap, y: 0, vy: 0, v: 0, a: 0, f: 0, w: 0, ro: 0, tip: 0, u: 0, st: 'go', t: 0, gate: 0, pen: 0, burn: 0, cd: 0, fuel: parts.reduce((q, p) => q + (p.th ? p.th[1] : 0), 0), end: null, bot: { e: (R() - 0.5) * 2, n: 0 } }; c.c = specs(parts); return c; });
    this.time = 0; this.first = null; this.ctx.event('ready'); this.setClock(4200, () => { this.phase = 'jazda'; this.last = this.ctx.now(); this.clearClock(); this.ctx.event('go'); this.ctx.update(); });
    this.loop = this.ctx.every(1000 / HZ, () => this.beat()); this.ctx.update();
  }
  beat() {
    const now = this.ctx.now(); if (this.phase !== 'jazda') { this.last = now; return this.ctx.realtime(this.pack(), true); }
    let n = Math.min(15, Math.round((now - this.last) * HZ / 1000)); if (n < 1) return; this.last = now; while (n-- > 0 && this.phase === 'jazda') this.tick(1 / HZ);
    this.odd = !this.odd; if (this.phase === 'jazda') this.ctx.realtime(this.pack(), this.odd);
  }
  name(id) { const p = this.ctx.player(id); return p ? p.name : ''; }
  tell(s) { this.msg = s; const n = this.no = (this.no || 0) + 1; this.ctx.after(2600, () => { if (this.no === n && this.phase === 'jazda') { this.msg = ''; this.ctx.update(); } }); this.ctx.update(); }
  lose(c, p) { p.off = true; c.fuel = Math.min(c.fuel, c.parts.reduce((q, r) => q + (r.th && !r.off ? r.th[1] : 0), 0)); c.c = specs(c.parts); this.ctx.event('fold'); this.tell(p.slot === 'dol' ? `${this.name(c.id)} jedzie dalej na spodniach!` : `${this.name(c.id)} gubi: ${p.name}!`); }
  /** Uderzenie: siła to masa części razy nagła zmiana prędkości. Co nie wytrzyma, odpada. */
  hit(c, dv) { if (dv < 1.5) return; const p = shuffle(c.parts.filter((q) => !q.off)).find((q) => (q.m + 4) * dv * 14 * (0.6 + R() * 0.8) > q.s * (q.tape ? 2 : 1)); if (p) this.lose(c, p); else this.ctx.event('chip'); }
  flip(c) { c.st = 'down'; c.t = 1.7; c.tip = 0; c.n = (c.n || 0) + 1; const on = c.parts.filter((p) => !p.off && !p.tape && p.slot !== 'dol'); if (on.length && R() < 0.65) this.lose(c, pick(on)); else this.tell(`${this.name(c.id)}: dachowanie!`); this.ctx.event('splash'); }
  use(c) {
    if (c.st !== 'go' || c.cd > 0 || c.end !== null) return; let ok = false; if (c.c.hop && c.y <= 0) { c.vy = 1.5 + c.c.hop * 1.3; c.y = 0.01; c.cd = 1.6; ok = true; } if (c.fuel > 0 && c.burn <= 0) { c.burn = Math.min(1.2, c.fuel); c.cd = Math.max(c.cd, 0.6); ok = true; }
    if (!ok) { c.cd = 1.8; if (c.v < 15) c.v += 160 / c.c.m; } c.used = (c.used || 0) + 1; this.ctx.event(ok ? 'boom' : 'tick');
  }
  think(c) {
    const T = this.trk, g = T.gates[c.gate], b = c.bot; if (R() < 0.02) b.e = (R() - 0.5) * 3; let tx = g ? g[0] : LEN + 20, tz = g ? g[1] + b.e : c.z; const n = T.gates[c.gate + 1]; if (g && n && g[0] - c.x < 9) tz += Math.sign(n[1] - g[1]) * 1.2;
    for (const [x, z] of [...T.bales, ...T.cows.map((q, i) => [q[0], this.cow[i].z])]) { const d = x - c.x; if (d > 0 && d < 13 && tx > x && Math.abs(c.z + Math.tan(c.a) * d - z) < 1.9) { tz = z + (c.z >= z ? 3.2 : -3.2); tx = x; } }
    const want = Math.atan2(tz - c.z, Math.max(4, tx - c.x)); c.u = clamp((want - c.a) * 3.2 - c.w * 0.5, -0.9, 0.9); if (Math.abs(want) < 0.12 && R() < 0.02) this.use(c);
  }
  tick(dt) {
    this.time += dt; const T = this.trk, lead = Math.max(...this.cars.map((c) => c.x));
    this.cow.forEach((q) => { q.z += q.d * 1.3 * dt; if (Math.abs(q.z) > 8) q.d = -Math.sign(q.z); });
    for (const c of this.cars) {
      const s = c.c, x0 = c.x; c.cd -= dt; if ((this.isBot(c.id) || !this.ctx.online(c.id)) && c.end === null) this.think(c);
      if (c.st === 'down') { c.t -= dt; c.v *= Math.exp(-dt * 1.6); c.x += c.v * dt; if (c.t <= 0) { c.st = 'go'; c.a = c.f = 0; c.w = 0; c.ro = 0; c.v = Math.max(3, c.v); } if (x0 < LEN) this.gate(c); this.done(c); continue; }
      const air = c.y > 0, q = 0.6 * s.cd * c.v * c.v / s.m, mud = !air && T.mud.some(([x, z]) => Math.hypot(x - c.x, z - c.z) < 2.6), gap = lead - c.x, ga = G * s.grip * (1 + 0.6 * s.down * c.v * c.v / (s.m * G)) * (mud ? 0.5 : 1);
      let acc = -q * (1 - Math.min(0.45, gap / 110)) + Math.min(0.5, gap / 90); if (!air) acc += G * slope(c.x) * Math.cos(c.f) - (s.mu + (mud ? 0.35 : 0)) * G; if (c.burn > 0) { c.burn -= dt; c.fuel -= dt; acc += 2.6 * c.parts.reduce((k, p) => k + (p.th && !p.off ? p.th[0] : 0), 0) / s.m; }
      if (c.end !== null) acc = -5; c.v = clamp(c.v + acc * dt, c.end !== null ? 0 : 1.2, 24);
      if (!air) {
        // Skręt: nos obraca się szybciej, niż opony (o ile są) nadążają, więc za mocny skręt to poślizg.
        const want = c.end !== null ? -c.a * 2 : clamp(c.u, -1, 1) * Math.min(1.7, ga * 1.2 / Math.max(3, c.v)) + s.side * 0.45, was = c.f; c.w += (want - c.w) * Math.min(1, dt * clamp(720 / s.m, 2.6, 8)); c.a = clamp(c.a + c.w * dt, -1.15, 1.15);
        const max = ga / Math.max(3, c.v) * dt; c.f += clamp(c.a - c.f, -max, max); c.v -= Math.abs(Math.sin(c.a - c.f)) * c.v * 0.5 * dt; const lat = (c.f - was) / dt * c.v, k = (lat * s.h / G - s.side * 0.8) / s.w; c.ro += (clamp(k * -0.3, -0.7, 0.7) - c.ro) * Math.min(1, dt * 7); c.tip = Math.max(0, c.tip + (Math.abs(k) - 1.02) * 2.4 * dt); if (c.tip > 0.4 && c.end === null) { this.flip(c); continue; }
      } else { c.vy -= G * dt; c.y += c.vy * dt; if (c.y <= 0) { const hard = -c.vy; c.y = 0; c.vy = 0; this.hit(c, hard * 0.55); } }
      const f = 0.6 * c.v * c.v; for (const p of c.parts) if (!p.off) { const F = f * Math.max(p.cd, p.cl), M = p.s * (p.tape ? 2 : 1); if (F > M && R() < 0.02) { this.lose(c, p); break; } }
      c.x += c.v * Math.cos(c.f) * dt; c.z += c.v * Math.sin(c.f) * dt; if (Math.abs(c.z) > WIDE) { c.z = Math.sign(c.z) * WIDE; const n = Math.abs(c.v * Math.sin(c.f)); if (n > 1) { this.hit(c, n); c.v *= 0.8; } c.f = c.a = -Math.sign(c.z) * 0.12; c.w = 0; }
      for (const [x, z] of T.ramps) if (!air && x0 < x && c.x >= x && Math.abs(c.z - z) < 1.8) { c.vy = 2 + c.v * 0.2; c.y = 0.01; this.ctx.event('boom'); }
      if (c.y < 1) { for (const o of T.bales) this.bump(c, o[0], o[1], 1.5, 0.35); T.cows.forEach((o, i) => { if (this.bump(c, o[0], this.cow[i].z, 1.9, 0.3)) { this.cow[i].d *= -1; this.tell(`${this.name(c.id)} poznaje krowę!`); } }); }
      if (x0 < LEN) this.gate(c); this.done(c);
    }
    for (let i = 0; i < this.cars.length; i++) for (let j = 0; j < i; j++) {
      const a = this.cars[i], b = this.cars[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 1.6 || d < 0.001 || Math.abs(a.y - b.y) > 1) continue;
      const ka = b.c.m / (a.c.m + b.c.m), p = 1.6 - d; a.x -= dx / d * p * ka; a.z -= dz / d * p * ka; b.x += dx / d * p * (1 - ka); b.z += dz / d * p * (1 - ka); const rel = Math.abs(a.v - b.v) + Math.abs(a.v * Math.sin(a.f) - b.v * Math.sin(b.f)); if (rel > 2.5 && !(a.bumpT > this.time)) { a.bumpT = this.time + 0.6; this.hit(a, rel * ka); this.hit(b, rel * (1 - ka)); const dv = (a.v - b.v) * 0.5 * Math.sign(dx || 1); a.v = Math.max(1.2, a.v - dv * ka); b.v = Math.max(1.2, b.v + dv * (1 - ka)); }
    }
    if (this.cars.every((c) => c.end !== null) || this.time > 80 || (this.first !== null && this.time > this.first + 20)) this.table();
  }
  bump(c, x, z, r, keep) { const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d > r || c.end !== null) return false; const dv = c.v * (1 - keep); c.x = x + dx / (d || 1) * r; c.z = clamp(z + (dz || 0.1) / (d || 1) * r, -WIDE, WIDE); if (c.x < x) c.z += (dz >= 0 ? 1 : -1) * 0.5; c.v = Math.max(2, c.v * keep); c.f = c.a = (dz >= 0 ? 1 : -1) * 0.35; c.w = 0; this.hit(c, dv * 0.6); return dv > 1.5; }
  gate(c) {
    const g = this.trk.gates[c.gate]; if (!g || c.x < g[0]) return; const d = c.z - g[1], i = c.gate++; if (c.y < 2.2) for (const s of [-1, 1]) if (Math.abs(d - s * GW) < 0.75 && !this.poles.includes(i * 2 + (s > 0 ? 1 : 0))) { this.poles.push(i * 2 + (s > 0 ? 1 : 0)); c.v *= 0.75; this.hit(c, 3); this.ctx.update(); }
    if (Math.abs(d) > GW + 0.4) { c.pen++; this.tell(`${this.name(c.id)} omija bramkę: +${PEN} s`); }
  }
  done(c) { if (c.end !== null || c.x < LEN) return; c.end = this.time; c.ro = 0; if (this.first === null) this.first = this.time; c.total = c.end + c.pen * PEN; this.ctx.event(this.cars.filter((q) => q.end !== null).length === 1 ? 'win' : 'coins'); this.tell(`${this.name(c.id)} na mecie!`); }
  table() {
    if (this.loop) this.ctx.cancel(this.loop); this.loop = null; const l = this.cars.filter((c) => this.sum.has(c.id)).sort((a, b) => (a.total === undefined) - (b.total === undefined) || (a.total === undefined ? b.x - a.x : a.total - b.total));
    this.res = l.map((c, i) => { const all = c.end !== null && c.parts.length > 2 && c.parts.every((p) => !p.off), p = l.length - i + (all ? 1 : 0); this.sum.set(c.id, (this.sum.get(c.id) || 0) + p); return { id: c.id, t: c.end === null ? null : r2(c.total), pen: c.pen, lost: c.parts.filter((q) => q.off).length, all, p }; });
    this.phase = 'tabela'; this.msg = ''; this.ctx.event('coins'); this.setClock(9000, () => this.nextRound()); this.ctx.update();
  }
  finish() { this.ctx.over([...this.sum].filter(([id]) => this.ctx.player(id)).sort((a, b) => b[1] - a[1]).map(([id, p]) => ({ id, text: `${p} pkt` }))); }

  onAction(id, a) {
    if (this.phase === 'buduj') return super.onAction(id, a); const c = this.phase === 'jazda' && this.cars.find((q) => q.id === id); if (!c) return;
    if (a.k === 't') { const x = Number(a.x); if (Number.isFinite(x)) c.u = clamp(x, -1, 1); } else if (a.k === 'h') this.use(c);
  }
  onLeave(id) { if (!this.b) return; this.sum.delete(id); this.b.delete(id); if (this.cars && this.phase !== 'buduj') { this.cars = this.cars.filter((c) => c.id !== id); if (!this.cars.length && this.phase !== 'tabela') return this.table(); } if (this.phase === 'buduj') this.check(); this.ctx.update(); }

  pack() { return { u: this.cars.map((c) => [r2(c.x), r2(c.z), r2(c.y), r2(c.a), r2(c.ro), c.st === 'down' ? 1 : c.end !== null ? 2 : 0, Math.round(c.v * 3.6), c.burn > 0 ? 1 : 0, c.parts.reduce((m, p, i) => m | (p.off ? 1 << i : 0), 0), c.used || 0]), c: this.cow.map((q) => [r2(q.z), q.d]) }; }
  onTv(send) { if (this.loop) send(this.pack()); }
  onPad(id, send) { if (this.loop) send(this.pack()); }
  common() { const run = this.phase !== 'buduj'; return { car: true, phase: this.phase, round: this.round, rounds: this.ctx.opts.ile, clock: this.clockView(), msg: this.msg || '', res: this.res, sum: [...this.sum].map(([id, p]) => ({ id, p })), trk: run ? this.trk : null, poles: run ? this.poles : [], order: run ? this.cars.map((c) => ({ id: c.id, e: (c.parts.find((p) => p.slot === 'dol') || { e: '👖' }).e, pen: c.pen, end: c.end === null ? null : r2(c.total) })) : [] }; }
  tvView() { return Object.assign(this.common(), { build: this.phase === 'buduj' ? [...this.b].map(([id, b]) => ({ id, ok: b.ok, parts: this.look(b) })) : this.cars.map((c) => ({ id: c.id, ok: true, parts: this.look(this.b.get(c.id)) })) }); }
  padView(id) {
    const b = this.b.get(id), v = this.common(), c = this.phase !== 'buduj' && this.cars.find((q) => q.id === id);
    if (b && this.phase === 'buduj') v.me = { ok: b.ok, left: 3 - b.tape.length, kit: b.kit.map((p) => ({ name: p.name, e: p.e, m: p.m, tag: tag(p) })), on: b.on, tape: b.tape, hints: this.hints(b) };
    if (c) v.my = { btn: c.c.hop ? 'Hop!' : c.parts.some((p) => p.th && !p.off) ? 'Odpalaj!' : 'Odpychaj się!', pen: c.pen, end: c.end !== null }; return v;
  }
}
function tag(p) { const t = []; if (p.th) t.push('napęd'); if (p.hop) t.push('skacze'); if (p.cl >= 0.4) t.push('dociska'); if (p.mu <= 0.05 && p.m > 0.5) t.push('dobrze jedzie'); if (p.m >= 20) t.push('ciężkie'); if (p.cd >= 0.4) t.push('hamuje'); if (p.s < 270) t.push('słabo się trzyma'); return t.length ? t.slice(0, 2).join(', ') : 'kto wie po co'; }
Slalom.specs = specs; Slalom.LEN = LEN;
Slalom.meta = { id: 'slalom', cat: 'Sport', order: 6.7, name: 'Slalom na gratach', tag: 'Własny pojazd, krowy na trasie i odpadające części', min: 2, opts: [{ k: 'ile', name: 'Liczba zjazdów', def: 1, values: [[1, '1'], [2, '2'], [3, '3']] }, { k: 'czas', name: 'Czas na budowanie', def: 1, values: [[40, '40 s'], [60, '1 min'], [90, '1,5 min']] }] };
module.exports = Slalom;
