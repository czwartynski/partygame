'use strict';
const { Game } = require('../base');

const HZ = 30, DT = 1 / HZ, W = 1600, H = 900, HALF = 48, STEP = 20;
const VMAX = 270, ACC = 190, BRAKE = 380, DRAG = 0.55, TURN = 2.9, CAR = 15;

const SHAPES = [
  [[250, 170], [700, 130], [1150, 150], [1430, 260], [1400, 480], [1130, 470], [980, 560], [1130, 720], [860, 790], [520, 740], [470, 540], [270, 480], [140, 320]],
  [[220, 260], [420, 120], [640, 220], [820, 400], [1020, 210], [1280, 120], [1470, 300], [1400, 560], [1200, 760], [900, 640], [640, 770], [340, 770], [150, 580]],
  [[200, 150], [620, 140], [720, 330], [930, 350], [1010, 150], [1400, 150], [1470, 420], [1230, 530], [1440, 720], [1150, 800], [760, 720], [600, 540], [420, 760], [170, 720], [260, 450]],
];

/** Zamknięta krzywa przez podane punkty, próbkowana co STEP jednostek. */
function track(points) {
  const n = points.length, raw = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    for (let t = 0; t < 1; t += 0.02) {
      raw.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
    }
  }
  const out = [raw[0]];
  for (const p of raw) { const l = out[out.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= STEP) out.push(p); }
  return out;
}
const TRACKS = SHAPES.map(track);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

class Wyscigi extends Game {
  begin() {
    const m = this.ctx.memory;
    m.tor = m.tor === undefined ? Math.floor(Math.random() * TRACKS.length) : (m.tor + 1) % TRACKS.length;
    this.t = TRACKS[m.tor];
    this.phase = 'ready';
    this.finished = 0;
    const n = this.t.length;
    this.cars = this.ctx.players().sort(() => Math.random() - 0.5).map((p, i) => {
      const k = (n - 2 - i * 2 + n) % n, side = i % 2 ? 1 : -1, a = this.dir(k), c = this.t[k];
      return { id: p.id, bot: p.bot, x: c[0] - Math.sin(a) * 20 * side, y: c[1] + Math.cos(a) * 20 * side, a, v: 0, s: 0, g: 0, b: 0, k, prog: k - n, lap: 1, pos: i + 1, time: 0, lost: 0, skill: 0.8 + Math.random() * 0.14, line: (Math.random() - 0.5) * 40 };
    });
    this.setClock(5000, () => {
      this.phase = 'run';
      this.started = this.ctx.now();
      this.ctx.event('go');
      this.setClock(60000 * this.ctx.opts.okr, () => this.finish());
      this.loop = this.ctx.every(1000 / HZ, () => this.tick());
      this.ctx.update();
    });
    this.ctx.event('ready');
    this.ctx.realtime(this.live());
    this.ctx.update();
  }

  dir(k) { const n = this.t.length, p = this.t[k % n], q = this.t[(k + 1) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }

  steerBot(c) {
    const n = this.t.length, look = 4 + Math.round(c.v / 55), q = this.t[(c.k + look) % n], a = this.dir((c.k + look) % n);
    const want = Math.atan2(q[1] + Math.cos(a) * c.line - c.y, q[0] - Math.sin(a) * c.line - c.x);
    const d = wrap(want - c.a), bend = Math.abs(wrap(this.dir((c.k + look + 5) % n) - c.a));
    c.s = Math.max(-1, Math.min(1, d * 2.6));
    const top = VMAX * c.skill * (bend > 0.9 ? 0.62 : bend > 0.5 ? 0.8 : 1);
    c.g = c.v < top ? 1 : 0;
    c.b = c.v > top * 1.2 ? 1 : 0;
  }

  move(c) {
    if (c.bot || c.time) this.steerBot(c);
    if (c.time) { c.g = c.v < 90 ? 1 : 0; c.b = 0; } // po mecie auto toczy się dalej
    const off = c.dist > HALF;
    c.v += (c.g * ACC - c.b * BRAKE - c.v * DRAG * (off ? 3.2 : 1)) * DT;
    c.v = Math.max(c.b && !c.g ? -50 : 0, Math.min(off ? Math.max(95, c.v - 400 * DT) : VMAX, c.v));
    c.a = wrap(c.a + c.s * TURN * DT * Math.max(-1, Math.min(1, c.v / 85)) * (1 - 0.25 * Math.abs(c.v) / VMAX));
    c.x = Math.max(12, Math.min(W - 12, c.x + Math.cos(c.a) * c.v * DT));
    c.y = Math.max(12, Math.min(H - 12, c.y + Math.sin(c.a) * c.v * DT));
  }

  /** Postęp szukamy tylko w pobliżu ostatniego miejsca, więc skróty nic nie dają. */
  locate(c) {
    const n = this.t.length;
    let best = 1e9, at = 0;
    for (let d = -6; d <= 6; d++) { const p = this.t[(c.k + d + n) % n], q = Math.hypot(p[0] - c.x, p[1] - c.y); if (q < best) { best = q; at = d; } }
    c.k = (c.k + at + n) % n;
    c.prog += at;
    c.dist = best;
    c.lost = best > HALF * 2.4 ? c.lost + DT : 0;
    if (c.lost > 1.6) { const p = this.t[c.k]; c.x = p[0]; c.y = p[1]; c.a = this.dir(c.k); c.v = 0; c.lost = 0; }
  }

  tick() {
    for (const c of this.cars) this.move(c);
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d >= CAR * 2) continue;
      const push = (CAR * 2 - d) / 2;
      a.x -= (dx / d) * push; a.y -= (dy / d) * push; b.x += (dx / d) * push; b.y += (dy / d) * push;
      const m = (a.v + b.v) / 2; a.v += (m - a.v) * 0.3; b.v += (m - b.v) * 0.3;
    }
    let changed = false;
    const n = this.t.length;
    for (const c of this.cars) {
      this.locate(c);
      const lap = Math.max(1, Math.min(this.ctx.opts.okr, Math.floor(c.prog / n) + 1));
      if (lap > c.lap) { c.lap = lap; changed = true; this.ctx.event('chip'); }
      if (!c.time && c.prog >= n * this.ctx.opts.okr) {
        c.time = Math.max(1, this.ctx.now() - this.started);
        c.rank = ++this.finished;
        changed = true;
        this.ctx.event('coins');
      }
    }
    const key = (c) => (c.time ? 1e6 - c.rank : c.prog);
    this.cars.slice().sort((a, b) => key(b) - key(a)).forEach((c, i) => { if (c.pos !== i + 1) { c.pos = i + 1; changed = true; } });
    this.ctx.realtime(this.live());
    const people = this.cars.filter((c) => !c.bot && this.ctx.online(c.id));
    if (this.cars.every((c) => c.time) || (people.length && people.every((c) => c.time)) || !people.length) this.end();
    else if (this.finished && !this.closing) { this.closing = true; this.setClock(30000, () => this.finish()); changed = true; }
    if (changed) this.ctx.update();
  }

  end() { if (this.ending) return; this.ending = true; this.setClock(2500, () => this.finish()); this.ctx.update(); }

  finish() {
    this.ctx.over(this.cars.slice().sort((a, b) => a.pos - b.pos).filter((c) => this.ctx.player(c.id))
      .map((c) => ({ id: c.id, text: c.time ? `${(c.time / 1000).toFixed(1).replace('.', ',')} s` : `okrążenie ${c.lap}` })));
  }

  onAction(id, a) {
    const c = this.cars.find((x) => x.id === id);
    if (!c || a.k !== 's' || !Number.isFinite(a.s)) return;
    c.s = Math.max(-1, Math.min(1, a.s));
    c.g = a.g ? 1 : 0;
    c.b = a.b ? 1 : 0;
  }
  onDrop(id) { const c = this.cars.find((x) => x.id === id); if (c) { c.s = 0; c.g = 0; } }
  onLeave(id) { this.cars = this.cars.filter((c) => c.id !== id); this.ctx.update(); }

  live() { return { c: this.cars.map((c) => [c.id, Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10, Math.round(c.a * 1000) / 1000, Math.round(c.s * 100) / 100, c.b, Math.round(c.v), c.dist > HALF ? 1 : 0]) }; }
  onTv(send) { send(this.live()); }
  common() { return { phase: this.phase, laps: this.ctx.opts.okr, closing: !!this.closing, clock: this.closing || this.phase === 'ready' ? this.clockView() : null }; }
  row(c) { return { id: c.id, lap: c.lap, pos: c.pos, time: c.time }; }
  tvView() { return Object.assign(this.common(), { track: this.t, half: HALF, cars: this.cars.map((c) => this.row(c)) }); }
  padView(id) { const c = this.cars.find((x) => x.id === id); return Object.assign(this.common(), { count: this.cars.length, me: c ? this.row(c) : null }); }
}
Wyscigi.meta = { id: 'wyscigi', cat: 'Sport', order: 8, name: 'Wyścigi', tag: 'Telefon to kierownica', min: 2,
  opts: [{ k: 'okr', name: 'Okrążenia', def: 1, values: [[2, '2'], [3, '3'], [5, '5']] }] };
Wyscigi.TRACKS = TRACKS;
module.exports = Wyscigi;
