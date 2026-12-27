'use strict';
const { Game } = require('../base');

const HZ = 30, DT = 1 / HZ, W = 2600, H = 1462, HALF = 66, STEP = 20;
const VMAX = 330, ACC = 250, BRAKE = 460, DRAG = 0.5, TURN = 2.7, CAR = 24, GRAV = 620, BOOST = 520;
const R = Math.random;

const SHAPES = [
  { name: 'Ogród', theme: 'ogrod', p: [[250, 170], [700, 130], [1150, 150], [1430, 260], [1400, 480], [1130, 470], [980, 560], [1130, 720], [860, 790], [520, 740], [470, 540], [270, 480], [140, 320]] },
  { name: 'Plaża', theme: 'plaza', p: [[220, 260], [420, 120], [640, 220], [820, 400], [1020, 210], [1280, 120], [1470, 300], [1400, 560], [1200, 760], [900, 640], [640, 770], [340, 770], [150, 580]] },
  { name: 'Zima', theme: 'zima', p: [[200, 150], [620, 140], [720, 330], [930, 350], [1010, 150], [1400, 150], [1470, 420], [1230, 530], [1440, 720], [1150, 800], [760, 720], [600, 540], [420, 760], [170, 720], [260, 450]] },
];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Zamknięta krzywa przez podane punkty, próbkowana co STEP jednostek. */
function curve(points) {
  const n = points.length, raw = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    for (let t = 0; t < 1; t += 0.01) raw.push([0, 1].map((q) => 1.625 * 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  const out = [raw[0]];
  for (const p of raw) { const l = out[out.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= STEP) out.push(p); }
  return out.map((p) => p.map((q) => Math.round(q * 10) / 10));
}
const dirOf = (t, k) => { const n = t.length, p = t[k % n], q = t[(k + 1) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); };

/** Skocznie, dopalacze, skrzynki i skrót wybieramy z kształtu toru. */
function build(s) {
  const t = curve(s.p), n = t.length, bend = (k, w) => { let m = 0; for (let i = -w; i <= w; i++) m = Math.max(m, Math.abs(wrap(dirOf(t, (k + i + n) % n) - dirOf(t, k)))); return m; };
  let cut = null, best = 0;
  for (let i = 12; i < n - 24; i++) for (let j = i + 12; j < Math.min(n - 10, i + 46); j++) {
    const a = t[i], b = t[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]), save = (j - i) * STEP - d;
    if (d < 170 || save < 90 || save > 420) continue;
    let ok = 1; // droga na skróty nie może przecinać innej części toru
    for (let q = 0.3; q <= 0.7; q += 0.1) for (let k = 0; k < n; k++) if (Math.hypot(t[k][0] - a[0] - (b[0] - a[0]) * q, t[k][1] - a[1] - (b[1] - a[1]) * q) < HALF + 34) ok = 0;
    if (ok && save > best) { best = save; cut = { a: i, b: j }; }
  }
  if (cut) { const a = t[cut.a], b = t[cut.b], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP); cut.p = Array.from({ length: m + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]); }
  const used = [0, ...(cut ? [cut.a, cut.b] : [])], far = (k, m) => used.every((u) => Math.min(Math.abs(u - k), n - Math.abs(u - k)) > m);
  const pick = (cnt, w, m) => { const out = []; const list = Array.from({ length: n }, (_, k) => k).sort((a, b) => bend(a, w) - bend(b, w)); for (const k of list) { if (out.length === cnt) break; if (far(k, m)) { out.push(k); used.push(k); } } return out.sort((a, b) => a - b); };
  const ramps = pick(2, 9, 13), boosts = pick(3, 5, 8), rows = pick(4, 2, 6);
  const boxes = []; for (const k of rows) for (const o of [-42, -14, 14, 42]) { const a = dirOf(t, k); boxes.push([Math.round(t[k][0] - Math.sin(a) * o), Math.round(t[k][1] + Math.cos(a) * o)]); }
  return { name: s.name, theme: s.theme, t, cut, ramps, boosts, boxes };
}
const TRACKS = SHAPES.map(build);
const ITEMS = { turbo: 'Turbo', banan: 'Banan', tort: 'Tort', banka: 'Bańka', piorun: 'Piorun' };

class Wyscigi extends Game {
  begin() {
    const m = this.ctx.memory, o = this.ctx.opts.tor;
    m.tor = o >= 0 ? o : m.tor === undefined ? Math.floor(R() * TRACKS.length) : (m.tor + 1) % TRACKS.length;
    this.map = TRACKS[m.tor];
    this.t = this.map.t;
    this.phase = 'ready';
    this.finished = 0;
    this.things = []; // banany i lecące torty
    this.boxAt = this.map.boxes.map(() => 0);
    this.seq = 0;
    this.evs = [];
    const n = this.t.length;
    this.cars = this.ctx.players().sort(() => R() - 0.5).map((p, i) => {
      const k = (n - 3 - i * 2 + n) % n, side = i % 2 ? 1 : -1, a = this.dir(k), c = this.t[k];
      return { id: p.id, bot: p.bot, x: c[0] - Math.sin(a) * 28 * side, y: c[1] + Math.cos(a) * 28 * side, z: 0, vz: 0, a, v: 0, s: 0, g: 0, b: 0, k, prog: k - n, lap: 1, pos: i + 1, time: 0, lost: 0, dist: 0, item: null, boost: 0, spin: 0, shield: 0, small: 0, slow: 0, skill: 0.82 + R() * 0.13, line: (R() - 0.5) * 60, cuts: R() < 0.5 };
    });
    this.setClock(5000, () => {
      this.phase = 'run';
      this.started = this.ctx.now();
      this.ctx.event('go');
      this.setClock(70000 * this.ctx.opts.okr, () => this.finish());
      this.loop = this.ctx.every(1000 / HZ, () => this.tick());
      this.ctx.update();
    });
    this.ctx.event('ready');
    this.ctx.realtime(this.live(), true);
    this.ctx.update();
  }

  dir(k) { return dirOf(this.t, k); }
  note(k, id, x) { this.evs.push(x === undefined ? [k, id] : [k, id, x]); }

  steerBot(c) {
    const n = this.t.length, look = 4 + Math.round(c.v / 60), cut = this.map.cut;
    let q = this.t[(c.k + look) % n];
    const a = this.dir((c.k + look) % n), short = cut && c.cuts && c.k >= cut.a - 1 && c.k < cut.b - 3;
    let line = c.line;
    for (const o of this.things) if (o.k === 'b') { const d = Math.hypot(o.x - c.x, o.y - c.y), w = wrap(Math.atan2(o.y - c.y, o.x - c.x) - c.a); if (d < 190 && Math.abs(w) < 0.3) line += w > 0 ? -45 : 45; }
    if (short) q = cut.p[cut.p.length - 1];
    const want = Math.atan2(q[1] + (short ? 0 : Math.cos(a) * line) - c.y, q[0] - (short ? 0 : Math.sin(a) * line) - c.x);
    const d = wrap(want - c.a), bend = Math.abs(wrap(this.dir((c.k + look + 5) % n) - c.a));
    c.s = Math.max(-1, Math.min(1, d * 2.6));
    const top = VMAX * c.skill * (bend > 1 ? 0.66 : bend > 0.55 ? 0.84 : 1);
    c.g = c.v < top || c.boost > 0 ? 1 : 0;
    c.b = c.v > top * 1.25 && c.boost <= 0 ? 1 : 0;
    if (c.item && !c.time) { c.wait = (c.wait === undefined ? 1 + R() * 3 : c.wait) - DT; if (c.wait < 0) { c.wait = undefined; this.use(c); } }
  }

  use(c) {
    const it = c.item;
    if (!it || c.spin > 0 || c.time) return;
    c.item = null;
    this.note('item', c.id, it);
    if (it === 'turbo') { c.boost = 1.7; this.ctx.event('splash'); } else if (it === 'banka') { c.shield = 7; this.ctx.event('check'); } else if (it === 'banan') {
      this.things.push({ k: 'b', n: ++this.seq, x: c.x - Math.cos(c.a) * 44, y: c.y - Math.sin(c.a) * 44, id: c.id, t: 0 }); this.ctx.event('card');
    } else if (it === 'tort') { this.things.push({ k: 't', n: ++this.seq, x: c.x + Math.cos(c.a) * 30, y: c.y + Math.sin(c.a) * 30, id: c.id, t: 0, at: c.k }); this.ctx.event('fold'); } else {
      for (const o of this.cars) if (o !== c && !o.time && o.prog > c.prog) { if (o.shield > 0) o.shield = 0; else { o.small = 3.2; o.item = null; } }
      this.ctx.event('boom');
    }
    this.ctx.update();
  }

  /** Obrót po bananie albo torcie; bańka przyjmuje jedno trafienie. */
  hit(c, why, by) {
    if (c.time || c.spin > 0) return;
    if (c.shield > 0) { c.shield = 0; this.note('pop', c.id); this.ctx.event('check'); return; }
    c.spin = 1.25; c.boost = 0; this.note(why, c.id, by); this.ctx.event('bust');
  }

  move(c) {
    if (c.bot || c.time) this.steerBot(c);
    if (c.time) { c.g = c.v < 110 ? 1 : 0; c.b = 0; c.boost = 0; } // po mecie auto toczy się dalej
    for (const k of ['boost', 'spin', 'shield', 'small']) if (c[k] > 0) c[k] = Math.max(0, c[k] - DT);
    const air = c.z > 0, off = !air && c.dist > HALF && !c.onCut, cap = (off && c.boost <= 0 ? 125 : c.onCut ? VMAX * 0.93 : VMAX) * (c.small > 0 ? 0.6 : 1);
    const slowest = c.pos > 1 ? 1 + Math.min(0.07, (this.lead - c.prog) * 0.0012) : 1; // kto odstaje, dostaje lekki wiatr w plecy
    if (c.spin > 0) { c.v *= Math.pow(0.12, DT); } else if (!air) {
      c.v += ((c.boost > 0 ? 900 : c.g * ACC) - c.b * BRAKE - c.v * DRAG * (c.boost > 0 ? 0.3 : 1)) * DT;
      const top = c.boost > 0 ? BOOST : cap * slowest;
      if (c.v > top) c.v = Math.max(top, c.v - 620 * DT);
      c.v = Math.max(c.b && !c.g ? -60 : 0, c.v);
    }
    if (c.spin <= 0) c.a = wrap(c.a + c.s * TURN * (air ? 0.35 : 1) * DT * Math.max(-1, Math.min(1, c.v / 95)) * (1 - 0.28 * Math.min(1, Math.abs(c.v) / VMAX)));
    c.x = Math.max(16, Math.min(W - 16, c.x + Math.cos(c.a) * c.v * DT));
    c.y = Math.max(16, Math.min(H - 16, c.y + Math.sin(c.a) * c.v * DT));
    if (air || c.vz > 0) { c.vz -= GRAV * DT; c.z += c.vz * DT; if (c.z <= 0) { c.z = 0; c.vz = 0; this.note('land', c.id); } }
  }

  /** Postęp szukamy tylko w pobliżu ostatniego miejsca albo na oznaczonym skrócie. */
  locate(c) {
    const n = this.t.length, cut = this.map.cut, was = c.k;
    let best = 1e9, at = 0;
    for (let d = -6; d <= 7; d++) { const p = this.t[(c.k + d + n) % n], q = Math.hypot(p[0] - c.x, p[1] - c.y); if (q < best) { best = q; at = d; } }
    c.onCut = false;
    if (cut && best > HALF * 0.7 && c.k >= cut.a - 3 && c.k <= cut.b + 3) {
      let m = 1e9, w = 0; cut.p.forEach((p, i) => { const q = Math.hypot(p[0] - c.x, p[1] - c.y); if (q < m) { m = q; w = i; } });
      const k = Math.round(cut.a + (cut.b - cut.a) * w / (cut.p.length - 1));
      if (m < 46 && (best > HALF || c.k !== k)) { c.onCut = true; at = k - c.k; best = Math.min(best, HALF); }
    }
    c.k = (c.k + at + n) % n;
    c.prog += at;
    c.dist = best;
    if (at > 0 && c.z === 0 && c.v > 120) {
      for (const r of this.map.ramps) if (was < r && was + at >= r && best < HALF) { c.vz = Math.min(250, 90 + c.v * 0.42); c.z = 1; this.note('jump', c.id); this.ctx.event('splash'); }
      for (const r of this.map.boosts) if (was < r && was + at >= r && best < 40) { c.boost = Math.max(c.boost, 0.9); this.note('boost', c.id); this.ctx.event('splash'); }
    }
    c.lost = best > HALF * 2.6 ? c.lost + DT : 0;
    c.stuck = Math.abs(c.v) < 12 && c.bot && !c.time && c.spin <= 0 ? (c.stuck || 0) + DT : 0;
    if (c.lost > 1.6 || c.stuck > 2) { const p = this.t[c.k]; c.x = p[0]; c.y = p[1]; c.a = this.dir(c.k); c.v = 0; c.lost = c.stuck = 0; }
  }

  moveThings() {
    const n = this.t.length;
    for (const o of this.things) {
      o.t += DT;
      if (o.k === 't') { // tort leci torem do najbliższego auta z przodu
        let aim = this.t[(o.at + 3) % n];
        for (const c of this.cars) if (c.id !== o.id && !c.time && Math.hypot(c.x - o.x, c.y - o.y) < 190) aim = [c.x, c.y];
        const d = Math.hypot(aim[0] - o.x, aim[1] - o.y) || 1; o.x += (aim[0] - o.x) / d * 610 * DT; o.y += (aim[1] - o.y) / d * 610 * DT;
        let b = 1e9, at = o.at; for (let i = 0; i < 8; i++) { const p = this.t[(o.at + i) % n], q = Math.hypot(p[0] - o.x, p[1] - o.y); if (q < b) { b = q; at = (o.at + i) % n; } } o.at = at;
        if (o.t > 5) o.dead = 1;
      } else if (o.t > 45) o.dead = 1;
      for (const c of this.cars) if (!o.dead && c.z < 22 && Math.hypot(c.x - o.x, c.y - o.y) < (o.k === 't' ? 34 : 27) && (o.k === 'b' ? o.t > 0.4 : c.id !== o.id)) { o.dead = 1; this.hit(c, o.k === 't' ? 'cake' : 'slip', o.id); }
    }
    this.things = this.things.filter((o) => !o.dead);
  }

  boxes() {
    const now = this.ctx.now();
    this.map.boxes.forEach(([x, y], i) => {
      if (this.boxAt[i] > now) return;
      for (const c of this.cars) if (!c.time && c.z < 30 && Math.hypot(c.x - x, c.y - y) < 32) {
        this.boxAt[i] = now + 5000; this.ctx.event('chip');
        if (!c.item) { const q = R(), back = this.cars.length > 1 ? (c.pos - 1) / (this.cars.length - 1) : 0; c.item = q < 0.12 * back + (back > 0.6 ? 0.1 : 0) ? 'piorun' : q < 0.36 + back * 0.2 ? 'turbo' : q < 0.6 + back * 0.1 && c.pos > 1 ? 'tort' : q < 0.82 ? 'banan' : 'banka'; this.note('box', c.id, c.item); this.ctx.update(); }
        break;
      }
    });
  }

  tick() {
    this.lead = Math.max(...this.cars.map((c) => c.prog));
    for (const c of this.cars) this.move(c);
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d >= CAR * 2 || Math.abs(a.z - b.z) > 25) continue;
      const push = (CAR * 2 - d) / 2, wa = a.small > 0 ? 1.6 : 0.5, wb = b.small > 0 ? 1.6 : 0.5, s = 1 / (wa + wb) * 2;
      a.x -= (dx / d) * push * wa * s; a.y -= (dy / d) * push * wa * s; b.x += (dx / d) * push * wb * s; b.y += (dy / d) * push * wb * s;
      if (Math.abs(a.v - b.v) > 60) this.note('bump', a.v > b.v ? a.id : b.id);
      if (a.small > 0 && b.small <= 0 && b.v > 150) this.hit(a, 'flat', b.id); else if (b.small > 0 && a.small <= 0 && a.v > 150) this.hit(b, 'flat', a.id);
      const m = (a.v + b.v) / 2; a.v += (m - a.v) * 0.25; b.v += (m - b.v) * 0.25;
    }
    this.moveThings();
    this.boxes();
    let changed = false;
    const n = this.t.length;
    for (const c of this.cars) {
      this.locate(c);
      const lap = Math.max(1, Math.min(this.ctx.opts.okr, Math.floor(c.prog / n) + 1));
      if (lap > c.lap) { c.lap = lap; c.cuts = R() < 0.5; changed = true; this.ctx.event('chip'); }
      if (!c.time && c.prog >= n * this.ctx.opts.okr) {
        c.time = Math.max(1, this.ctx.now() - this.started);
        c.rank = ++this.finished; c.item = null;
        changed = true;
        this.note('meta', c.id);
        this.ctx.event('coins');
      }
    }
    const key = (c) => (c.time ? 1e6 - c.rank : c.prog);
    this.cars.slice().sort((a, b) => key(b) - key(a)).forEach((c, i) => { if (c.pos !== i + 1) { if (c.pos > i + 1 && c.prog > 0) this.note('pass', c.id); c.pos = i + 1; changed = true; } });
    this.ctx.realtime(this.live(), true);
    this.evs = [];
    const people = this.cars.filter((c) => !c.bot && this.ctx.online(c.id));
    if (this.cars.every((c) => c.time) || (people.length && people.every((c) => c.time)) || !people.length) this.end();
    else if (this.finished && !this.closing) { this.closing = true; this.setClock(30000, () => this.finish()); changed = true; }
    if (changed) this.ctx.update();
  }

  end() { if (this.ending) return; this.ending = true; this.setClock(4500, () => this.finish()); this.ctx.update(); }

  finish() {
    this.ctx.over(this.cars.slice().sort((a, b) => a.pos - b.pos).filter((c) => this.ctx.player(c.id))
      .map((c) => ({ id: c.id, text: c.time ? `${(c.time / 1000).toFixed(1).replace('.', ',')} s` : `okrążenie ${c.lap}` })));
  }

  onAction(id, a) {
    const c = this.cars.find((x) => x.id === id);
    if (!c || c.time) return;
    if (a.k === 'i') { if (this.phase === 'run') this.use(c); return; }
    if (a.k !== 's' || !Number.isFinite(a.s)) return;
    c.s = Math.max(-1, Math.min(1, a.s));
    c.g = a.g ? 1 : 0;
    c.b = a.b ? 1 : 0;
  }
  onDrop(id) { const c = this.cars.find((x) => x.id === id); if (c) { c.s = 0; c.g = 0; } }
  onLeave(id) { this.cars = this.cars.filter((c) => c.id !== id); this.ctx.update(); }

  /** Auto: id, x, y, kąt, skręt, znaczniki, prędkość, wysokość. */
  live() {
    const r = (v, k) => Math.round(v * k) / k, now = this.ctx.now();
    return {
      c: this.cars.map((c) => [c.id, r(c.x, 10), r(c.y, 10), r(c.a, 1000), r(c.s, 100), c.b | (c.dist > HALF && !c.z ? 2 : 0) | (c.boost > 0 ? 4 : 0) | (c.spin > 0 ? 8 : 0) | (c.shield > 0 ? 16 : 0) | (c.small > 0 ? 32 : 0), Math.round(c.v), Math.round(c.z)]),
      o: this.things.map((o) => [o.n, o.k, Math.round(o.x), Math.round(o.y)]),
      b: this.boxAt.reduce((a, t, i) => (t > now ? a.concat(i) : a), []), e: this.evs,
    };
  }
  onTv(send) { send(this.live()); }
  onPad(id, send) { send(this.live()); }
  common() { return { phase: this.phase, laps: this.ctx.opts.okr, closing: !!this.closing, clock: this.closing || this.phase === 'ready' ? this.clockView() : null, map: this.map, half: HALF, cars: this.cars.map((c) => this.row(c)) }; }
  row(c) { return { id: c.id, lap: c.lap, pos: c.pos, time: c.time, item: c.item }; }
  tvView() { return this.common(); }
  padView(id) { const c = this.cars.find((x) => x.id === id); return Object.assign(this.common(), { count: this.cars.length, me: c ? this.row(c) : null }); }
}
Wyscigi.meta = { id: 'wyscigi', cat: 'Sport', order: 8, name: 'Wyścigi', tag: 'Zwariowane gokarty z dopalaczami', min: 4,
  opts: [{ k: 'okr', name: 'Okrążenia', def: 1, values: [[2, '2'], [3, '3'], [5, '5']] }, { k: 'tor', name: 'Tor', def: 0, values: [[-1, 'po kolei']].concat(TRACKS.map((t, i) => [i, t.name])) }] };
Wyscigi.TRACKS = TRACKS; Wyscigi.ITEMS = ITEMS;
module.exports = Wyscigi;
