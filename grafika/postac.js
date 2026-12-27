import { T, label, beforeDraw } from './swiat.js';
import { Human, U } from './czlowiek.js';

export const colorOf = (id) => self.color(id);
export const nameOf = (id) => self.People.get(id).name;
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/* Krok biegu: kąty w stopniach w kolejnych chwilach, od postawienia stopy. */
const GAIT = { t: [0, 0.14, 0.28, 0.4, 0.55, 0.7, 0.86, 1], hip: [36, 20, -10, -24, 2, 46, 58, 36], knee: [16, 34, 22, 14, 84, 108, 48, 16] };
function curve(tab, u) {
  const t = GAIT.t; u -= Math.floor(u); let i = 0; while (t[i + 1] < u) i++;
  const f = (u - t[i]) / (t[i + 1] - t[i]), n = tab.length - 1, a = tab[(i - 1 + n) % n], b = tab[i], c = tab[i + 1], d = tab[i + 2 > n ? 1 : i + 2];
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
}

/**
 * Zawodnik: stoi na y = 0, patrzy w +z, ma ok. 2,3 jednostki wysokości. Kąty w radianach, ujemne udo i bark to ruch do przodu.
 * Metody ustawiają cel ruchu, a ciało płynnie do niego dąży.
 */
export class Hero {
  constructor(id, o = {}) {
    const p = self.People.get(id), h = hash(p.name + id);
    this.id = id; this.o = new T.Group(); this.ph = (h % 628) / 100; this.time = 0;
    this.man = new Human({ sex: p.sex || (h % 2 ? 'k' : 'm'), skin: h >>> 3, hair: h >>> 6, bot: p.bot, lod: o.lod, shirt: o.shirt || self.color(id), shorts: o.shorts, mark: p.avatar, no: 1 + h % 98 });
    this.o.add(this.man.g);
    if (o.name !== false) { this.tag = label((p.bot ? '' : p.avatar + ' ') + p.name, self.color(id), o.name || 0.5); this.tag.position.y = 2.85; this.o.add(this.tag); }
    beforeDraw.add(this);
    this.stand(0);
  }
  tick(dt) { this.man.update(dt); }
  part(i, a) { const t = this.man.to; for (let k = 0; k < a.length; k++) if (a[k] !== undefined) t[i + k] = a[k]; return this; }
  hips(x = 0, y = 0, z = 0) { return this.part(0, [x, y, z]); }
  spine(x = 0, y = 0, z = 0) { return this.part(3, [x, y, z]); }
  look(x = 0, y = 0, z = 0) { return this.part(6, [x, y, z]); }
  /** Pochylenie całego tułowia, rozłożone na biodra i kręgosłup. */
  lean(x = 0, y = 0, z = 0) { return this.hips(x * 0.45, y * 0.4, z * 0.4).spine(x * 0.55, y * 0.6, z * 0.6); }
  /** Bark x, bark w bok (dodatnio na zewnątrz), łokieć, skręt dłoni, nadgarstek, chwyt. */
  arm(i, x, out, bend, roll = 0, wrist = 0, grip = 0, turn = 0) { const s = i ? 1 : -1; this.man.hand[i].on = 0; return this.part(9 + i * 7, [x, turn * s, out * s, -bend, roll, wrist, grip]); }
  leg(i, x, out, bend, turn = 0) { const s = i ? 1 : -1; this.man.foot[i].on = 0; return this.part(23 + i * 4, [x, turn * s, out * s, bend]); }
  jump(y) { this.man.to[31] = y; return this; }
  /** Dłoń do punktu (współrzędne postaci); `pole` mówi, w którą stronę patrzy łokieć, `dir` i `palm` ustawiają dłoń. */
  reach(i, p, pole, dir, palm, grip = 1) { const h = this.man.hand[i]; h.p.copy(p); h.on = 1; if (pole) h.pole.copy(pole); else h.pole.set(0, 0, 0); h.dir = dir || null; h.palm = palm || null; this.man.to[15 + i * 7] = grip; return this; }
  /** Jak `reach`, ale punkt i kierunki są we współrzędnych sceny. */
  grab(i, p, pole, dir, palm, grip) { this.o.updateWorldMatrix(true, false); const q = this.o.getWorldQuaternion(new T.Quaternion()).invert(), r = (a) => a && a.clone().applyQuaternion(q); return this.reach(i, this.o.worldToLocal(p.clone()), r(pole), r(dir), r(palm), grip); }
  step(i, p, pitch = 0) { const f = this.man.foot[i]; f.p.copy(p); f.pitch = pitch; f.on = 1; return this; }
  free() { this.man.rate = 13; this.man.hip = null; return this.jump(0); }
  /** Miejsce dłoni i głowy w scenie. */
  handAt(i, v = new T.Vector3()) { return this.o.localToWorld(v.copy(this.man.wrist[i])); }
  get headY() { return this.man.headAt.y; }

  stand(t) {
    const s = Math.sin(t * 1.7 + this.ph), w = Math.sin(t * 0.55 + this.ph * 2);
    this.free().hips(0.02, 0, w * 0.045).spine(0.03 + s * 0.012, w * 0.05, -w * 0.05).look(s * 0.03, Math.sin(t * 0.7 + this.ph) * 0.3, 0);
    this.arm(0, 0.05 + s * 0.02, 0.13, 0.28, 0, 0, 0.15).arm(1, 0.05 - s * 0.02, 0.13, 0.28, 0, 0, 0.15);
    return this.leg(0, -0.03, 0.07 + w * 0.045, 0.06 + Math.max(0, w) * 0.16, 0.16).leg(1, -0.03, 0.07 - w * 0.045, 0.06 + Math.max(0, -w) * 0.16, 0.16);
  }
  /** p: faza kroku w radianach, k: siła od truchtu (0,4) do sprintu (1). */
  run(p, k = 1) {
    const u = p / 6.2832, q = 0.35 + 0.65 * k, D = Math.PI / 180, a = Math.sin(p + 0.35);
    this.free(); this.man.rate = 38;
    this.hips(0.1 + 0.1 * k, -a * 0.13 * q, 0).spine(0.08 + 0.14 * k, a * 0.3 * q, 0).look(-0.2 - 0.16 * k, -a * 0.12 * q, 0);
    for (const i of [0, 1]) {
      const w = u + (i ? 0.5 : 0), h = curve(GAIT.hip, w), n = curve(GAIT.knee, w), sw = Math.sin(6.2832 * w + 0.35);
      this.leg(i, -h * D * q, 0.02, Math.max(0.08, n * D * (0.3 + 0.7 * q)));
      this.arm(i, sw * 0.95 * q + 0.05, 0.16, 1.5 + sw * -0.35 * q, 0, 0, 0.55);
    }
    const f = (u * 2) % 1; // lot między krokami
    return this.jump(f > 0.74 ? Math.sin((f - 0.74) / 0.26 * Math.PI) * 0.12 * k : 0);
  }
  cheer(t) {
    const j = (t * 1.5 + this.ph) % 1, air = j > 0.35 ? Math.sin((j - 0.35) / 0.65 * Math.PI) : 0, c = j < 0.35 ? Math.sin(j / 0.35 * Math.PI) : 0;
    this.free(); this.man.rate = 20;
    this.lean(c * 0.45 - air * 0.12).look(-0.2 - air * 0.15, 0).jump(air * 0.5);
    for (const i of [0, 1]) { this.arm(i, -2.75 + c * 1.7, 0.3 + air * 0.15, 0.25 + c * 0.9, 0, 0, 1); this.leg(i, -c * 0.95 + (i ? -0.3 : 0.12) * air, 0.09, c * 1.5 + air * (i ? 0.7 : 0.3)); }
    return this;
  }
  /** Zawód: głowa w dół, dłonie na twarzy. */
  sad(t = 0) {
    this.free(); const s = Math.sin(t * 3 + this.ph) * 0.03;
    this.lean(0.42 + s).look(0.5, Math.sin(t * 2.2 + this.ph) * 0.14).leg(0, -0.12, 0.08, 0.3).leg(1, -0.12, 0.08, 0.3);
    return this.arm(0, -1.1, -0.18, 2.25, 0.5, 0, 0.2).arm(1, -1.1, -0.18, 2.25, 0.5, 0, 0.2);
  }
  /** Komiczne lądowanie na plecach (side = 1) albo na brzuchu (-1), z machaniem nogami. */
  flop(t, side = 1) {
    this.free(); this.man.rate = 9; const a = Math.sin(t * 9 + this.ph) * 0.35;
    this.hips(-1.5 * side, 0, 0).spine(0.1 * side, 0, 0).look(0.25 * side, a * 0.6);
    for (const i of [0, 1]) this.arm(i, side > 0 ? -0.4 : -2.6, 1.1, 0.5 + (i ? a : -a)).leg(i, (side > 0 ? -0.8 : 0.1) + (i ? a : -a), 0.2, side > 0 ? 0.9 : 0.7 - (i ? a : -a));
    return this;
  }
}
export { U };
