import { T, Stage, Build, paint, matte, ball, box, tube, soft, canvasTexture, speckle, label, many, pine, stand, ground, rnd } from './swiat.js';
import { Hero, colorOf, nameOf } from './postac.js';

const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
/** Rozciąga walec (wysokość 1, środek w zerze) między dwoma punktami. */
export function span(m, a, b) { const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }
const rod = (r, c, n = 10) => new Build().add(tube(r, r, 1, n), c).mesh();
export function clear(g) { while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); } }

/** Napis, który można zmieniać w trakcie gry. */
export class Say {
  constructor(parent, x, y, z, size = 0.8) { Object.assign(this, { parent, x, y, z, size, s: null, t: '' }); }
  set(t, color = '#fff3d9') {
    if (t === this.t) return;
    this.t = t;
    if (this.s) { this.parent.remove(this.s); this.s.material.map.dispose(); this.s.material.dispose(); this.s = null; }
    if (t) { this.s = label(t, color, this.size); this.s.position.set(this.x, this.y, this.z); this.parent.add(this.s); }
  }
}

export function arena(st, o = {}) {
  st.add(ground('#58ad4d', ['#4c9c43', '#69bb5b'], 420, 70));
  const c = [stand(st.scene, -15.5, -15, 0, 28), stand(st.scene, 15.5, -15, 0, 28)];
  if (o.sides) c.push(stand(st.scene, -35, 1, Math.PI / 2, 24), stand(st.scene, 35, 1, -Math.PI / 2, 24));
  const trees = [];
  for (let i = 0; i < 60; i++) trees.push([rnd(-70, 70), 0, rnd(-48, -26), rnd(1.1, 2), rnd(0, 6)]);
  st.add(many(pine(), matte, trees));
  const b = new Build(); // maszty z reflektorami i chorągiewki
  for (const x of [-32, 32]) { b.add(tube(0.25, 0.4, 17, 8), '#dfe7ea', { p: [x, 8.5, -21] }).add(soft(4.2, 2.2, 0.5, 0.2), '#4c6670', { p: [x, 17.4, -21], r: [0.25, 0, 0] }); for (let i = 0; i < 8; i++) b.add(ball(0.42, 8), '#fffbe6', { p: [x - 1.4 + (i % 4) * 0.95, 17 + Math.floor(i / 4) * 0.95, -20.7] }); }
  st.add(b.mesh(matte));
  return (t, mood) => c.forEach((q, i) => q(t + i * 0.7, mood));
}

const row = (n, gap, i) => (i - (n - 1) / 2) * gap;

/* Każda konkurencja: make(api) buduje scenę, tick(api, dt, t) ją ożywia. */
const EV = {};
EV.sprint = {
  make(a) {
    const n = a.seats.length, w = 1.7, g = a.g, L = 44;
    const tr = new T.Mesh(new T.PlaneGeometry(L + 26, n * w + 0.6), new T.MeshLambertMaterial({ map: canvasTexture(256, 256, (c, W, H) => { speckle(c, W, H, '#cf5a3c', ['#c04e32', '#dc6a4a'], 1200, 4); c.fillStyle = '#fff6e6'; for (let i = 0; i <= n; i++) c.fillRect(0, Math.min(H - 5, i * H / n - 2), W, 5); }) }));
    tr.rotation.x = -Math.PI / 2; tr.position.set(4, 0.02, 0); tr.receiveShadow = true; tr.userData.own = true; g.add(tr);
    const b = new Build();
    for (const s of [-1, 1]) b.add(tube(0.18, 0.22, 5, 10), '#fff3d9', { p: [L / 2, 2.5, s * (n * w / 2 + 0.7)] });
    b.add(box(0.5, 1, n * w + 2), '#ff6b4a', { p: [L / 2, 4.9, 0] });
    for (let i = 0; i < 2; i++) for (let k = 0; k < n * 4; k++) b.add(box(0.42, 0.02, w / 4), (i + k) % 2 ? '#16262b' : '#ffffff', { p: [L / 2 + i * 0.42, 0.04, (k + 0.5 - n * 2) * w / 4] });
    g.add(b.mesh());
    a.seats.forEach((s, i) => { const h = a.hero(s.id); h.o.position.set(-L / 2, 0, row(n, w, i)); h.o.rotation.y = Math.PI / 2; h.p = -L / 2; h.v = 0; });
    a.L = L; a.w = w;
  },
  tick(a, dt, t) {
    let lo = 1e9, hi = -1e9;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), to = -a.L / 2 + a.L * (a.val(i) / (a.v.goal || 60)), old = h.p;
      if (s.end) h.after = (h.after || 0) + dt;
      const goal = s.end ? a.L / 2 + 1.6 + Math.min(2.6, h.after * 5) : to;
      h.p += (goal - h.p) * Math.min(1, dt * 6);
      const sp = (h.p - old) / Math.max(dt, 0.001);
      h.v += (sp - h.v) * Math.min(1, dt * 6);
      h.ph2 = (h.ph2 || 0) + (h.p - old) * 1.9;
      h.o.position.x = h.p;
      if (h.v > 0.5) h.run(h.ph2, Math.min(1, 0.5 + h.v / 12));
      else if (s.end) { h.o.rotation.y += (0.3 - h.o.rotation.y) * Math.min(1, dt * 5); h.cheer(t); } else h.stand(t);
      if (h.v > 3 && Math.random() < dt * 9) a.st.puffs.add(h.p - 0.3, 0.15, h.o.position.z, { vy: 0.7, vx: -1, life: 0.5, size: 0.3, grow: 1, a: 0.4, color: '#e8b49e' });
      if (s.end && !h.won) { h.won = true; a.st.puffs.confetti(a.L / 2, 4.6, h.o.position.z, 45, 1); }
      lo = Math.min(lo, h.p); hi = Math.max(hi, h.p);
    });
    const D = Math.max(15, (hi - lo) * 0.78 + 9), cx = lo + (hi - lo) * 0.55 + 1.5;
    a.st.camera(V(cx + 3, 3.6 + D * 0.32, 3 + D), V(cx + 0.6, 1, -0.5), dt, 3);
  },
};
EV.kamera = EV.sprint;

EV.lina = {
  make(a) {
    const b = new Build(), g = a.g;
    b.add(soft(4.4, 0.16, 5.5, 0.06), '#8a5a35', { p: [0, 0.02, 0] }).add(box(3.7, 0.12, 4.8), '#5f3b20', { p: [0, 0.08, 0] });
    for (const s of [-1, 1]) {
      b.add(box(0.14, 0.05, 5.4), '#ffffff', { p: [s * 4.6, 0.03, 0] });
      for (const z of [-0.85, 0.85]) b.add(soft(0.5, 2.1, 0.24, 0.08), '#a4683a', { p: [s * 8.2, 1.05, z] }).add(box(1.8, 0.24, 0.3), '#7d4d29', { p: [s * 8.2, 0.12, z] });
    }
    g.add(b.mesh());
    a.wind = [-1, 1].map((s) => {
      const q = new T.Group(), core = new Build().add(tube(0.22, 0.22, 2.7, 12), '#dfe7ea', { r: [Math.PI / 2, 0, 0] });
      for (const z of [-1, 1]) core.add(tube(1.0, 1.0, 0.1, 24), z > 0 ? '#ff6b4a' : '#5bb8ff', { p: [0, 0, z * 0.66], r: [Math.PI / 2, 0, 0] }).add(soft(0.14, 1.25, 0.14, 0.05), '#dfe7ea', { p: [0, z * 0.55, z * 1.3] }).add(tube(0.11, 0.11, 0.8, 10), '#ffc233', { p: [0, z * 1.1, z * 1.65], r: [Math.PI / 2, 0, 0] });
      q.add(core.mesh());
      const coil = new Build(); for (let i = 0; i < 7; i++) coil.add(new T.TorusGeometry(0.3, 0.1, 8, 20), i % 2 ? '#e0bd78' : '#c99f55', { p: [0, 0, -0.51 + i * 0.17] });
      const c = coil.mesh(); q.add(c); q.coil = c;
      q.position.set(s * 8.2, 1.85, 0); g.add(q); return q;
    });
    a.rope = [0, 1].map(() => { const m = rod(0.1, '#d9b36c'); g.add(m); return m; });
    a.flag = new Build().add(new T.ConeGeometry(0.42, 1.1, 4), '#ff3f24', { p: [0, -0.75, 0], r: [Math.PI, 0, 0] }).add(new T.TorusGeometry(0.16, 0.08, 8, 14), '#fff3d9', { r: [0, Math.PI / 2, 0] }).mesh();
    g.add(a.flag);
    const cnt = [0, 0];
    a.seats.forEach((s) => { const h = a.hero(s.id), k = cnt[s.team]++, d = s.team ? 1 : -1; h.o.position.set(d * (9.7 + Math.floor(k / 2) * 1.9), 0, k % 2 ? 1.65 : -1.65); h.o.rotation.y = -d * Math.PI / 2; h.team = s.team; h.spin = 0; });
    a.pos = 0; a.pull = [0, 0]; a.say = new Say(g, 0, 5.2, 0, 1.3);
  },
  tick(a, dt, t) {
    const L = a.live, k = Math.min(1, dt * 8);
    if (L && L.pull) {
      a.pos += ((L.pos || 0) - a.pos) * k;
      a.wind.forEach((w, i) => {
        const old = a.pull[i]; a.pull[i] += (L.pull[i] - a.pull[i]) * k;
        w.sp = (a.pull[i] - old) / Math.max(dt, 0.001);
        w.rotation.z += (a.pull[i] - old) * 6.283 * (i ? -1 : 1);
        const r = 1 + 0.9 * ((i ? a.pos : -a.pos) + 1) * 0.75; w.coil.scale.set(r, r, 1);
      });
    }
    const x = a.pos * 4.6, y = 1.85, wob = Math.sin(t * 30) * 0.03;
    a.flag.position.set(x, y + 0.55 + wob, 0);
    a.wind.forEach((w, i) => span(a.rope[i], V(x, y + 0.55 + wob, 0), V((i ? 1 : -1) * 8.2, y + 0.32 * w.coil.scale.x, 0)));
    a.seats.forEach((s) => {
      const h = a.hero(s.id), w = a.wind[s.team], f = w.rotation.z * (s.team ? -1 : 1), e = Math.min(1, (w.sp || 0) / 1.2);
      h.body.position.y = 0.74 + Math.sin(f) * 0.07; h.body.rotation.x = 0.2 + Math.sin(f) * 0.16 * e; h.head.rotation.x = -0.15;
      h.set([-1.35 + Math.sin(f) * 0.5, 0.12, -0.5 + Math.cos(f) * 0.35, -1.35 + Math.sin(f) * 0.5, -0.12, -0.5 + Math.cos(f) * 0.35], [-0.35, 0.3, 0.35, 0.2]);
      if (e > 0.6 && Math.random() < dt * 2) a.st.puffs.add(h.o.position.x, 2.7, h.o.position.z, { vy: 1.6, vx: rnd(-1, 1), g: -6, life: 0.6, size: 0.16, a: 0.9, color: '#9fe0ff' });
    });
    a.say.set(a.pos < -0.04 ? '◀ Lewi górą!' : a.pos > 0.04 ? 'Prawi górą! ▶' : 'Kręćcie!', '#ffc233');
    a.st.camera(V(x * 0.4, 7.4, 22.5), V(x * 0.4, 1.9, 0), dt);
  },
};

EV.balon = {
  make(a) {
    const n = a.seats.length, gap = Math.min(4.6, 27 / n), b = new Build();
    a.k = Math.min(1, gap / 4.4);
    a.b = a.seats.map((s, i) => {
      const h = a.hero(s.id), x = row(n, gap, i);
      h.o.position.set(x, 0, 1.4); h.o.rotation.y = 0; h.tag.position.y = -0.4;
      b.add(soft(1.5, 0.3, 1.5, 0.1), '#dfe7ea', { p: [x, 0.15, -1.3] }).add(tube(0.17, 0.17, 0.75, 12), '#ff6b4a', { p: [x, 0.37, 2.15] }).add(box(0.7, 0.07, 0.4), '#4c6670', { p: [x, 0.04, 2.15] });
      const m = new T.Mesh(new T.SphereGeometry(1, 28, 20), new T.MeshPhongMaterial({ color: colorOf(s.id), shininess: 110, specular: 0x999999, transparent: true, opacity: 0.94 })); m.castShadow = true; m.userData.own = true;
      const knot = new Build().add(new T.ConeGeometry(0.16, 0.26, 10), colorOf(s.id)).mesh(), bar = new Build().add(tube(0.05, 0.05, 0.6, 8), '#dfe7ea', { p: [0, 0.3, 0] }).add(tube(0.05, 0.05, 0.6, 8), '#16262b', { p: [0, 0.6, 0], r: [0, 0, Math.PI / 2] }).mesh();
      bar.position.set(x, 0.6, 2.15);
      a.g.add(m, knot, bar);
      return { m, knot, bar, x, say: new Say(a.g, x, 0.55, -0.4, 0.6), r: 0.25, w: 0 };
    });
    a.g.add(b.mesh());
  },
  tick(a, dt, t) {
    let top = 3;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), q = a.b[i], v = a.val(i), want = (0.28 + v * 0.0195) * a.k;
      if (a.live && a.live.v[i] > (q.lv || 0)) { q.lv = a.live.v[i]; q.w = 1; }
      q.w = Math.max(0, q.w - dt * 5); q.r += (want - q.r) * Math.min(1, dt * 9);
      if (s.boom) {
        if (!q.dead) { q.dead = true; q.m.visible = q.knot.visible = false; a.st.shake = 0.35; for (let k = 0; k < 50; k++) a.st.puffs.add(q.x, 0.6 + q.r, -1.3, { vx: rnd(-9, 9), vy: rnd(-3, 10), vz: rnd(-5, 7), g: -14, life: rnd(0.6, 1.4), size: -rnd(0.15, 0.4), a: 1, color: colorOf(s.id) }); q.say.set('BUM!', '#ff8a6e'); }
        h.sad(); return;
      }
      const wob = 1 + Math.sin(t * 22 + i) * 0.012 * v / 40 + q.w * 0.05;
      q.m.scale.set(q.r * wob, q.r * 1.14 / wob, q.r * wob); q.m.position.set(q.x, 0.5 + q.r * 1.14, -1.3); q.knot.position.set(q.x, 0.42, -1.3);
      top = Math.max(top, q.r * 2.4);
      q.bar.position.y = 0.72 - q.w * 0.34;
      q.say.set(v > 1 ? Math.round(v) + ' cm' + (s.end ? ' ✓' : '') : '');
      if (s.end) h.cheer(t); else { h.stand(t); h.body.rotation.x = 0.3 + q.w * 0.3; h.body.position.y = 0.76 - q.w * 0.12; h.head.rotation.x = -0.2; h.set([-0.75, 0.25, -0.55 + q.w * 0.4, -0.75, -0.25, -0.55 + q.w * 0.4], [-0.1, 0.2, -0.1, 0.2]); }
    });
    const w = a.seats.length * Math.min(4.6, 27 / a.seats.length), D = Math.max(12.5, w * 0.82 + 3, top * 2.5 + 5);
    a.st.camera(V(Math.sin(t * 0.3) * 1.2, 3.4 + D * 0.12, D), V(0, 1.2 + top * 0.36, -0.5), dt);
  },
};

EV.refleks = {
  make(a) {
    const n = a.seats.length, gap = Math.min(3.4, 25 / n), b = new Build();
    b.add(tube(0.35, 0.5, 4, 16), '#4c6670', { p: [0, 2, -5] }).add(tube(2.75, 2.75, 0.7, 40), '#16262b', { p: [0, 6, -5], r: [Math.PI / 2, 0, 0] }).add(new T.TorusGeometry(2.7, 0.2, 10, 40), '#fff3d9', { p: [0, 6, -4.7] });
    a.lamp = new T.Mesh(new T.SphereGeometry(2.4, 32, 20, 0, 6.3, 0, 1.2).rotateX(Math.PI / 2).scale(1, 1, 0.45), new T.MeshPhongMaterial({ color: '#d8351f', emissive: '#d8351f', emissiveIntensity: 0.6, shininess: 90 })); a.lamp.position.set(0, 6, -5); a.lamp.userData.own = true;
    a.glow = new T.PointLight('#ff4020', 60, 26, 1.6); a.glow.position.set(0, 5.5, -1);
    a.b = a.seats.map((s, i) => { const h = a.hero(s.id), x = row(n, gap, i), d = new Build().add(tube(0.3, 0.3, 0.16, 20), colorOf(s.id)).mesh(); h.o.position.set(x, 0, 0.6); h.o.rotation.y = 0; b.add(tube(0.42, 0.5, 0.95, 18), '#dfe7ea', { p: [x, 0.47, 1.7] }); d.position.set(x, 1.03, 1.7); a.g.add(d); return { d, w: 0, say: new Say(a.g, x, 0.5, 2.4, 0.62) }; });
    a.g.add(b.mesh(), a.lamp, a.glow);
  },
  tick(a, dt, t) {
    const sig = a.v.sig, c = sig === 'go' ? '#3dff7a' : sig === 'shown' ? '#4c6670' : '#ff2a12';
    a.lamp.material.color.set(c); a.lamp.material.emissive.set(c); a.lamp.material.emissiveIntensity = sig === 'go' ? 0.9 : sig === 'shown' ? 0.1 : 0.45; a.glow.color.set(c); a.glow.intensity = sig === 'go' ? 160 : sig === 'shown' ? 0 : 60;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), q = a.b[i];
      if (s.hit !== null && !q.hit) q.w = 1;
      q.hit = s.hit !== null; q.w = Math.max(0, q.w - dt * 3);
      q.d.position.y = 1.03 - (q.w > 0.6 ? 0.1 : 0);
      h.stand(t); h.body.rotation.x = 0.14 + q.w * 0.25;
      const down = q.w > 0 ? -0.95 : -1.9 + Math.sin(t * 5 + i) * 0.06;
      h.set([0.1, -0.35, -0.4, down, 0.1, q.w > 0 ? -0.15 : -0.5], [-0.15, 0.2, 0.1, 0.1]);
      q.say.set(s.hit === null ? '' : s.hit >= 1000 ? (sig === 'wait' ? 'Za wcześnie!' : 'Pudło') : s.hit + ' ms', s.hit >= 1000 ? '#ff8a6e' : '#ffc233');
    });
    const w = a.seats.length * Math.min(3.4, 25 / a.seats.length);
    a.st.camera(V(Math.sin(t * 0.25), 4.6, Math.max(15, w * 0.72 + 6)), V(0, 3.4, 0), dt);
  },
};

EV.luk = {
  make(a) {
    const n = a.seats.length, gap = Math.min(4, 26 / n), R = Math.min(1.55, gap * 0.44), b = new Build();
    a.R = R;
    a.b = a.seats.map((s, i) => {
      const x = row(n, gap, i), h = a.hero(s.id);
      ['#ffffff', '#20343c', '#4aa8f0', '#f0452c', '#ffc833'].forEach((c, k) => b.add(tube(R * (1 - k * 0.2), R * (1 - k * 0.2), 0.1, 36), c, { p: [x, 2.5, -7 + k * 0.035], r: [Math.PI / 2, 0, 0] }));
      b.add(tube(R * 1.06, R * 1.06, 0.3, 36), '#d9b36c', { p: [x, 2.5, -7.2], r: [Math.PI / 2, 0, 0] });
      for (const q of [-1, 1]) b.add(tube(0.08, 0.08, 4, 8), '#8a5a35', { p: [x + q * R * 0.65, 1.7, -7.35], r: [0.12, 0, q * 0.14] });
      h.o.position.set(x + 0.2, 0, 2.6); h.o.rotation.y = Math.PI; h.tag.position.y = -0.25;
      const bow = new Build().add(new T.TorusGeometry(0.62, 0.05, 8, 20, 2.5), '#a4552a', { r: [0, Math.PI / 2, 0], p: [0, 0, 0] }).mesh(); bow.rotation.set(-1.25, 0, 0); bow.position.set(-0.32, 1.5, 0.45); h.o.add(bow);
      return { x, n: 0, say: new Say(a.g, x, 2.5 + R + 0.65, -7, 0.75), fly: [], bow };
    });
    a.g.add(b.mesh());
  },
  tick(a, dt, t) {
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), q = a.b[i];
      while (q.n < s.arrows.length) { const r = s.arrows[q.n++], m = new Build().add(tube(0.035, 0.035, 1.3, 6), '#e8d2a0', { r: [Math.PI / 2, 0, 0] }).add(box(0.24, 0.03, 0.3), colorOf(s.id), { p: [0, 0, 0.55] }).add(box(0.03, 0.24, 0.3), colorOf(s.id), { p: [0, 0, 0.55] }).mesh(); a.g.add(m); q.fly.push({ m, r, t: 0 }); }
      let hot = false;
      for (const f of q.fly) {
        if (f.t >= 1) continue;
        f.t = Math.min(1, f.t + dt * 2.6); hot = true;
        const e = f.t, tx = q.x + f.r[0] * a.R, ty = 2.5 - f.r[1] * a.R;
        f.m.position.set(q.x + (tx - q.x) * e, 1.6 + (ty - 1.6) * e + Math.sin(e * Math.PI) * 0.7, 2 + (-6.45 - 2) * e); f.m.rotation.x = Math.cos(e * Math.PI) * 0.13;
        if (f.t >= 1) { const p = f.r[2]; q.say.set('' + s.arrows.reduce((u, z) => u + z[2], 0), '#ffc233'); if (p >= 9) a.st.puffs.confetti(tx, ty, -6.3, 40, 0.5); else for (let k = 0; k < 8; k++) a.st.puffs.add(tx, ty, -6.6, { vx: rnd(-2, 2), vy: rnd(-1, 2), vz: rnd(1, 3), life: 0.5, size: 0.3, a: 0.5, color: '#e8d2a0' }); }
      }
      if (s.end && !hot) h.cheer(t); else { h.stand(t); h.set([-1.5, -0.12, 0, -1.4, 0.55, -1.3 + (hot ? 0.7 : 0)], [-0.2, 0.1, 0.25, 0.05]); }
      q.bow.visible = !(s.end && !hot);
    });
    const w = a.seats.length * Math.min(4, 26 / a.seats.length);
    a.st.camera(V(Math.sin(t * 0.2) * 0.8, 5, Math.max(9.5, w * 0.72 + 4.6)), V(0, 2, -5), dt);
  },
};

EV.mlot = {
  make(a) {
    const b = new Build(), n = a.seats.length;
    a.X = (m) => -19 + m * 0.42;
    for (let m = 20; m <= 90; m += 10) { b.add(box(0.1, 0.03, 15), '#f2f7e8', { p: [a.X(m), 0.02, 0] }); const q = label(m + ' m', '#fff3d9', 0.62); q.position.set(a.X(m), 0.5, 8.1); a.g.add(q); }
    b.add(tube(2.1, 2.1, 0.12, 32), '#c9d3d6', { p: [-19, 0.05, 0] });
    for (let i = 0; i < 9; i++) { const q = 1.25 + i * 0.47; b.add(tube(0.07, 0.07, 4.4, 8), '#dfe7ea', { p: [-19 + Math.cos(q) * 3, 2.2, Math.sin(q) * 3] }); if (i < 8) for (let k = 0; k < 4; k++) b.add(box(0.03, 0.03, 1.4), '#dfe7ea', { p: [-19 + Math.cos(q + 0.235) * 2.95, 0.9 + k * 1, Math.sin(q + 0.235) * 2.95], r: [0, -q - 0.235, 0] }); }
    a.g.add(b.mesh());
    a.b = a.seats.map((s, i) => { const h = a.hero(s.id); h.home = V(row(n, 2.1, i) - 6, 0, 9.8); h.o.position.copy(h.home); h.o.rotation.y = Math.PI * 0.8; return { n: 0, z: row(n, Math.min(1.7, 12 / n), i) }; });
    a.queue = []; a.ham = new Build().add(ball(0.32, 16), '#2b3a42').mesh(); a.wire = rod(0.03, '#dfe7ea', 6); a.g.add(a.ham, a.wire); a.ham.visible = a.wire.visible = false;
  },
  tick(a, dt, t) {
    a.seats.forEach((s, i) => { const q = a.b[i]; while (q.n < s.throws.length) { a.queue.push({ s, i, r: s.throws[q.n++], t: 0 }); } });
    const c = a.queue[0], fast = 1 + a.queue.length * 0.5;
    a.seats.forEach((s) => { const h = a.hero(s.id); if (!c || c.s.id !== s.id) { h.o.position.copy(h.home); h.o.rotation.y = Math.PI * 0.8; h.stand(t); } });
    let look = V(-2, 1, 1), from = V(-4, 11.5, 26);
    if (c) {
      c.t += dt * fast;
      const h = a.hero(c.s.id), far = c.r[0], z = a.b[c.i].z + c.r[1] * 2, spin = 0.9, air = 1.1, tx = a.X(far || 14), H = V(-19, 0, 0);
      h.o.position.copy(H); a.ham.visible = true; a.wire.visible = c.t < spin;
      if (c.t < spin) { const q = c.t / spin * c.t / spin * 12.566 + 1.57; h.stand(t); h.o.rotation.y = q; h.set([-1.4, 0.3, 0, -1.4, -0.3, 0], [-0.15, 0.3, 0.15, 0.3]); h.body.rotation.x = -0.22; a.ham.position.set(-19 + Math.sin(q) * 2.1, 1.7, Math.cos(q) * 2.1); span(a.wire, V(-19 + Math.sin(q) * 0.6, 1.45, Math.cos(q) * 0.6), a.ham.position); } else {
        const e = Math.min(1, (c.t - spin) / air); h.o.rotation.y = Math.PI / 2; if (far) h.cheer(t); else h.sad();
        a.ham.position.set(-17 + (tx + 17) * e, 1.7 * (1 - e) + 0.25 + Math.sin(e * Math.PI) * (far ? 6 : 2), z * e);
        look = V(a.ham.position.x * 0.5, 1.2, 0); from = V(a.ham.position.x * 0.5 - 1, 10.5, 24.5);
        if (Math.random() < dt * 40 && e < 1) a.st.puffs.add(a.ham.position.x, a.ham.position.y, a.ham.position.z, { life: 0.5, size: 0.35, a: 0.35 });
        if (e >= 1 && !c.hit) {
          c.hit = true; a.st.shake = far ? 0.22 : 0.05;
          for (let k = 0; k < 22; k++) a.st.puffs.add(tx, 0.2, z, { vx: rnd(-3, 3), vy: rnd(1, 5), vz: rnd(-3, 3), g: -9, life: rnd(0.5, 1), size: rnd(0.2, 0.6), a: 0.8, color: k % 2 ? '#7a5232' : '#58ad4d' });
          if (far) { const f = new Build().add(tube(0.05, 0.05, 1.7, 8), '#ffffff', { p: [0, 0.85, 0] }).add(box(0.75, 0.46, 0.05), colorOf(c.s.id), { p: [0.4, 1.45, 0] }).mesh(), l = label(nameOf(c.s.id) + ' ' + far.toFixed(1).replace('.', ',') + ' m', colorOf(c.s.id), 0.62); f.position.set(tx, 0, z); l.position.set(tx, 2.25, z); a.g.add(f, l); }
        }
        if (c.t > spin + air + 0.5) { a.queue.shift(); a.ham.visible = false; }
      }
    }
    a.st.camera(from, look, dt, 2.4);
  },
};

export function olympics(host) {
  const st = new Stage(host, { fov: 34, area: 30, near: 60, far: 170, sun: [-0.45, 1, 0.6] }), fans = arena(st, { sides: true }), g = st.add(new T.Group()), heroes = new Map();
  const a = { st, g, seats: [], live: null, v: {}, sm: [], hero: (id) => heroes.get(id), val: (i) => a.sm[i] || 0 };
  let key = '', cur = null, podium = null, yell = 0;
  function reset(v, name) {
    for (const h of heroes.values()) st.scene.remove(h.o), clear(h.o);
    heroes.clear(); clear(g);
    a.seats = v.seats; a.v = v; a.sm = []; a.live = null;
    for (const s of v.seats) { const h = new Hero(s.id); heroes.set(s.id, h); st.add(h.o); }
    podium = name === 'podium';
    if (podium) return ceremony(v);
    cur = EV[v.ev]; cur.make(a);
  }
  function ceremony(v) {
    const b = new Build(), list = v.seats.slice().sort((p, q) => p.place - q.place), P = [[0, 1.7], [-2.3, 1.15], [2.3, 0.75]], C = ['#ffc833', '#cfd8dc', '#d08a4e'];
    P.forEach(([x, h], i) => b.add(soft(2.1, h, 1.9, 0.1), '#f4f1e6', { p: [x, h / 2, 0] }).add(box(2.12, 0.16, 1.94), C[i], { p: [x, h - 0.16, 0] }).add(ball(0.3, 16), C[i], { p: [x, h * 0.5, 0.92], s: [1, 1, 0.3] }));
    g.add(b.mesh());
    list.forEach((s, i) => { const h = a.hero(s.id); h.rank = i; h.lucky = s.got > 5 || (i < 3 && s.got > 0); if (i < 3) h.o.position.set(P[i][0], P[i][1], 0); else h.o.position.set(row(list.length - 3, 1.7, i - 3), 0, -2.6); });
    st.puffs.confetti(0, 5, 0, 120, 3);
  }
  st.frame = (dt, t) => {
    yell = Math.max(0, yell - dt * 0.4);
    fans(t, podium ? 0.9 : a.v.phase === 'play' ? 0.5 + yell : 0.2);
    if (podium) { for (const h of heroes.values()) if (h.lucky) h.cheer(t); else h.stand(t); if (Math.random() < dt * 1.5) st.puffs.confetti(rnd(-4, 4), 6, 0, 14, 1); st.camera(V(2.9 + Math.sin(t * 0.4) * 1.2, 3.8, 13), V(3.4, 2, 0), dt, 9); return; }
    if (!cur) return;
    if (a.live && a.live.ev === a.v.ev) for (let i = 0; i < a.live.v.length; i++) a.sm[i] = (a.sm[i] || 0) + (a.live.v[i] - (a.sm[i] || 0)) * Math.min(1, dt * 9);
    cur.tick(a, dt, t);
  };
  return {
    rt(d) { a.live = d; },
    view(v) {
      const k = v.no + (v.phase === 'result' ? 'r' : '') + v.seats.map((s) => s.id).join() + (v.ev === 'lina' ? v.seats.map((s) => s.team).join('') : '');
      if (k !== key) { key = k; st.ready = false; reset(v, v.phase === 'result' ? 'podium' : ''); }
      a.v = v; a.seats = v.seats;
    },
  };
}

/* ---------- siłowanie na rękę ---------- */
export function arms(host) {
  const st = new Stage(host, { fov: 32, area: 18, near: 40, far: 110, sky: '#1f3550', ground: '#33415c', sun: [-0.35, 1, 0.7] }), g = st.add(new T.Group());
  st.hemi.intensity = 1.5;
  const floor = new T.Mesh(new T.PlaneGeometry(140, 90), new T.MeshLambertMaterial({ map: canvasTexture(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#a86d40', '#b0764a', '#9d6439', '#b57c50'][i % 4]; c.fillRect(0, i * 32, w, 31); c.fillStyle = '#7d4d29'; c.fillRect(0, i * 32 + 31, w, 1); c.fillRect((i * 97) % 256, i * 32, 2, 32); } }, [16, 10]) }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; st.add(floor);
  const fans = [stand(st.scene, -9.5, -9, 0, 17, 6), stand(st.scene, 9.5, -9, 0, 17, 6)], glow = [-8, 8].map((x) => { const l = new T.PointLight(x < 0 ? '#ff7a5c' : '#5bb8ff', 220, 34, 1.7); l.position.set(x, 7, 4); st.add(l); return l; });
  let tables = [], v = null, live = null, key = '';
  const TY = 1.32;
  function build() {
    clear(g); tables = [];
    const n = v.pairs.length, two = n > 2;
    v.pairs.forEach((p, i) => {
      const o = new T.Group(), k = two ? i % 2 : i, r = two ? Math.floor(i / 2) : 0, last = n === 3 && i === 2;
      o.position.set(n === 1 || last ? 0 : k ? 3.7 : -3.7, r ? 1.5 : 0, r ? -4.6 : 0);
      const b = new Build().add(soft(2.7, 0.16, 1.7, 0.07), '#b8743f', { p: [0, TY - 0.09, 0] }).add(tube(0.2, 0.34, TY - 0.15, 14), '#5f3b20', { p: [0, (TY - 0.15) / 2, 0] }).add(tube(0.75, 0.8, 0.1, 20), '#5f3b20', { p: [0, 0.05, 0] }).add(box(2.5, 0.02, 0.06), '#ffc233', { p: [0, TY, 0] });
      for (const s of [-1, 1]) b.add(soft(0.55, 0.09, 0.6, 0.04), s < 0 ? '#ff6b4a' : '#4aa8f0', { p: [s * 0.42, TY + 0.03, 0.1] }).add(soft(0.3, 0.16, 0.6, 0.06), '#fff3d9', { p: [s * 1.12, TY + 0.06, 0.1] });
      if (r) b.add(soft(6.4, 1.5, 3.4, 0.1), '#2b4a63', { p: [0, -0.76, 0] });
      o.add(b.mesh());
      const h = p.ids.map((id, s) => { const q = new Hero(id); q.o.position.set(s ? 1.75 : -1.75, 0, 0); q.o.rotation.y = s ? -Math.PI / 2 : Math.PI / 2; q.arm[s ? 1 : 0].visible = false; o.add(q.o); return q; });
      const c = p.ids.map((id) => colorOf(id)), up = c.map((q) => rod(0.15, q, 14)), fore = p.ids.map((id, s) => { const m = new T.Mesh(new T.CylinderGeometry(0.12, 0.17, 1, 14), h[s].arm[0].fore.children[0].material); const l = new Build().add(new T.CylinderGeometry(0.12, 0.17, 1, 14), new T.Color().setRGB(...Array.from(h[s].arm[0].fore.children[0].geometry.attributes.color.array.slice(0, 3)))); m.geometry = l.geo(); m.castShadow = true; return m; });
      const skin = fore.map((m) => new T.Color().fromArray(m.geometry.attributes.color.array)), fist = new Build().add(ball(0.21, 16), skin[0], { p: [-0.07, 0, 0.04], s: [1, 1, 1.1] }).add(ball(0.21, 16), skin[1], { p: [0.07, 0.02, -0.04], s: [1, 1, 1.1] }).mesh();
      o.add(...up, ...fore, fist); g.add(o);
      tables.push({ o, h, up, fore, fist, pos: 0, say: new Say(o, 0, 4.25, 0, 0.62), n: p.ids.map((_, s) => new Say(o, s ? 0.85 : -0.85, 0.72, 1.1, 0.42)) });
    });
  }
  st.frame = (dt, t) => {
    if (!v) return;
    fans.forEach((q, i) => q(t + i, v.phase === 'play' ? 0.8 : 0.3));
    glow.forEach((l, i) => { l.intensity = 200 + Math.sin(t * 2 + i * 3) * 60; });
    let w = 0;
    tables.forEach((q, i) => {
      const p = v.pairs[i], fight = v.phase === 'play' && !p.done, to = live && live.p[i] ? live.p[i][0] : 0;
      q.pos += (to - q.pos) * Math.min(1, dt * 9);
      const x = q.pos, an = x * 1.32 + (fight ? Math.sin(t * 38 + i) * 0.03 : 0), H = V(Math.sin(an) * 1.0, TY + 0.12 + Math.cos(an) * 0.98, 0.1);
      q.fist.position.copy(H); q.fist.rotation.z = -an;
      q.h.forEach((h, s) => {
        const d = s ? 1 : -1, win = p.done && p.win === s, lose = p.done && p.win !== null && p.win !== s;
        if (win) h.cheer(t); else { h.stand(t); h.body.rotation.x = 0.2 + (fight ? 0.08 + Math.sin(t * 9 + s) * 0.03 : 0) - x * d * 0.12; h.body.rotation.z = (s ? 1 : -1) * x * -0.22; h.head.rotation.x = lose ? 0.4 : fight ? 0.1 : 0; h.set([-0.95, s ? -0.2 : 0, -0.5, -0.95, s ? 0 : 0.2, -0.5], [0, 0.1, 0, 0.1]); }
        h.arm[s ? 1 : 0].visible = win; q.up[s].visible = q.fore[s].visible = !win; q.fist.visible = !p.done || p.win === null;
        const E = V(d * 0.42, TY + 0.14, 0.12), S = V(d * (1.5 - (d * x) * 0.1), 1.45, 0.42), hand = p.done && p.win !== null ? V(d * 0.9, TY + 0.15, 0.6) : H;
        span(q.up[s], S, E); span(q.fore[s], E, hand);
        if (fight && Math.random() < dt * 1.6) st.puffs.add(q.o.position.x + d * 1.6, q.o.position.y + 2.5, q.o.position.z + 0.3, { vx: d * rnd(0.5, 1.5), vy: 1.8, g: -6, life: 0.6, size: 0.15, a: 0.95, color: '#a9e6ff' });
      });
      q.say.set(p.done ? (p.win === null ? 'Remis!' : 'Wygrywa ' + nameOf(p.ids[p.win]) + '!') : '', '#5fd38d');
      if (live && live.p[i] && v.phase !== 'ready') q.n.forEach((y, s) => y.set('' + live.p[i][1 + s], '#ffc233'));
      if (p.done && !q.won) { q.won = true; if (p.win !== null) st.puffs.confetti(q.o.position.x, q.o.position.y + 3.4, 0, 70, 1.4); st.shake = 0.12; }
      w = Math.max(w, Math.abs(x));
    });
    const n = tables.length, D = n === 1 ? 9.6 - w * 1.2 : n === 2 ? 15.5 : 18;
    st.camera(V(Math.sin(t * 0.35) * 1.1, n > 2 ? 6.4 : 3.9, D), V(0, n > 2 ? 2.4 : 2, n > 2 ? -1.5 : 0), dt, 2.5);
  };
  return { rt(d) { live = d; }, view(x) { v = x; const k = x.no + x.pairs.map((p) => p.ids.join()).join('|'); if (k !== key) { key = k; live = null; build(); } } };
}
