import { T, Build, ball, box, tube, pill, soft, label } from './swiat.js';

const INK = '#16262b', WHITE = '#ffffff';
const cone = (r, h, n = 14) => new T.ConeGeometry(r, h, n);
/* Głowy są zbudowane wokół (0,0,0), promień ok. 0.5, twarz w stronę +z. */
function eyes(b, x, y, z, r = 0.115) {
  for (const s of [-1, 1]) { b.add(ball(r, 12), WHITE, { p: [s * x, y, z], s: [1, 1.15, 0.6] }); b.add(ball(r * 0.6, 10), INK, { p: [s * x * 0.94, y, z + r * 0.42], s: [1, 1.1, 0.6] }); b.add(ball(r * 0.2, 6), WHITE, { p: [s * x * 0.94 + 0.025, y + 0.04, z + r * 0.78] }); }
}
const smile = (b, y, z, r = 0.1, c = INK) => b.add(new T.TorusGeometry(r, 0.018, 6, 12, Math.PI), c, { p: [0, y, z], r: [0.15, 0, Math.PI] });
const pair = (f) => { f(-1); f(1); };

const HEADS = {
  '🦊': { skin: '#f07a2c', belly: '#fff0dc', head(b, c) { b.add(ball(0.5), c, { s: [1.08, 0.94, 0.95] }); pair((s) => { b.add(cone(0.2, 0.44), c, { p: [s * 0.32, 0.5, -0.02], r: [0, 0, -s * 0.28] }).add(cone(0.11, 0.26), '#3b2520', { p: [s * 0.32, 0.5, 0.09], r: [0.1, 0, -s * 0.28] }).add(ball(0.27, 14), '#fff0dc', { p: [s * 0.24, -0.16, 0.25], s: [1, 0.75, 0.75] }); }); b.add(cone(0.17, 0.4), '#fff0dc', { p: [0, -0.1, 0.55], r: [Math.PI / 2, 0, 0] }).add(ball(0.075, 10), INK, { p: [0, -0.08, 0.74] }); eyes(b, 0.2, 0.1, 0.42); }, tail: ['#f07a2c', '#fff0dc'] },
  '🐼': { skin: '#f6f6f2', limb: '#24292d', belly: '#f6f6f2', head(b, c) { b.add(ball(0.52), c, { s: [1.06, 0.95, 0.95] }); pair((s) => { b.add(ball(0.17, 12), '#24292d', { p: [s * 0.38, 0.41, -0.05] }).add(ball(0.17, 12), '#24292d', { p: [s * 0.21, 0.05, 0.4], s: [0.85, 1.15, 0.5], r: [0, 0, s * 0.5] }); }); b.add(ball(0.17, 12), c, { p: [0, -0.16, 0.42] }).add(ball(0.075, 10), INK, { p: [0, -0.09, 0.57], s: [1.3, 0.9, 0.8] }); smile(b, -0.19, 0.56, 0.07); eyes(b, 0.2, 0.07, 0.45, 0.09); } },
  '🐸': { skin: '#5cc14e', belly: '#d9f2b4', head(b, c) { b.add(ball(0.5), c, { s: [1.15, 0.82, 0.98] }); pair((s) => { b.add(ball(0.2, 14), c, { p: [s * 0.27, 0.36, 0.14] }).add(ball(0.15, 12), WHITE, { p: [s * 0.27, 0.39, 0.23] }).add(ball(0.085, 10), INK, { p: [s * 0.26, 0.4, 0.34] }).add(ball(0.09, 10), '#ff9d9d', { p: [s * 0.42, -0.08, 0.32], s: [1, 0.7, 0.5] }).add(ball(0.022, 6), INK, { p: [s * 0.06, 0.08, 0.49] }); }); smile(b, -0.03, 0.44, 0.24); } },
  '🦁': { skin: '#f5b83d', belly: '#ffe3a1', head(b, c) { for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; b.add(ball(0.23, 10), i % 2 ? '#a8521c' : '#c0652a', { p: [Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.12] }); } b.add(ball(0.47), c, { s: [1.04, 0.96, 0.95] }); pair((s) => { b.add(ball(0.13, 12), c, { p: [s * 0.36, 0.4, 0.06] }).add(ball(0.15, 12), '#ffe9bd', { p: [s * 0.1, -0.15, 0.41], s: [1, 0.85, 0.8] }); }); b.add(ball(0.085, 10), '#6b2f1a', { p: [0, -0.04, 0.51], s: [1.3, 0.85, 0.8] }); eyes(b, 0.19, 0.11, 0.4); }, tail: ['#f5b83d', '#a8521c'] },
  '🐙': { skin: '#b86be0', belly: '#e9c6ff', head(b, c) { b.add(ball(0.55), c, { p: [0, 0.1, -0.03], s: [1.02, 1.12, 0.98] }); pair((s) => { b.add(ball(0.09, 10), '#d99af5', { p: [s * 0.3, 0.52, 0.22] }).add(ball(0.09, 10), '#ff9ed0', { p: [s * 0.36, -0.13, 0.36], s: [1, 0.7, 0.5] }).add(pill(0.09, 0.2), c, { p: [s * 0.42, -0.42, 0.05], r: [0, 0, s * 0.7] }); }); eyes(b, 0.2, 0.05, 0.46, 0.14); smile(b, -0.14, 0.49, 0.09); } },
  '🦄': { skin: '#fbf3fb', belly: '#ffe1f1', head(b, c) { b.add(ball(0.47), c, { s: [1, 1, 0.96] }).add(ball(0.28, 14), '#ffd3e6', { p: [0, -0.2, 0.36], s: [1.05, 0.8, 0.9] }).add(cone(0.1, 0.52), '#ffc233', { p: [0, 0.65, 0.24], r: [0.35, 0, 0] }); ['#ff7ab8', '#a879ff', '#5bb8ff', '#ff7ab8', '#a879ff'].forEach((q, i) => b.add(ball(0.18, 10), q, { p: [0, 0.5 - i * 0.2, -0.24 - Math.sin(i * 0.8) * 0.2] })); pair((s) => { b.add(cone(0.11, 0.28), c, { p: [s * 0.3, 0.52, 0], r: [0, 0, -s * 0.25] }).add(ball(0.03, 6), '#c9709b', { p: [s * 0.09, -0.16, 0.6] }); }); eyes(b, 0.22, 0.09, 0.39); }, tail: ['#ff7ab8', '#a879ff'] },
  '🐧': { skin: '#2b4a6b', belly: '#ffffff', head(b, c) { b.add(ball(0.5), c, { s: [1.02, 0.98, 0.95] }); pair((s) => b.add(ball(0.27, 14), WHITE, { p: [s * 0.17, 0, 0.27], s: [1, 1.15, 0.85] })); b.add(cone(0.12, 0.3), '#ffa630', { p: [0, -0.06, 0.58], r: [Math.PI / 2, 0, 0], s: [1.3, 1, 0.8] }); eyes(b, 0.18, 0.1, 0.44, 0.1); } },
  '🐯': { skin: '#f7942d', belly: '#fff2df', head(b, c) { b.add(ball(0.5), c, { s: [1.08, 0.95, 0.95] }); pair((s) => { b.add(ball(0.16, 12), c, { p: [s * 0.36, 0.42, 0] }).add(ball(0.09, 10), '#fff2df', { p: [s * 0.36, 0.42, 0.1] }).add(ball(0.16, 12), '#fff2df', { p: [s * 0.11, -0.17, 0.41], s: [1, 0.85, 0.8] }); for (let i = 0; i < 3; i++) b.add(box(0.22, 0.05, 0.05), '#33241d', { p: [s * 0.47, 0.12 - i * 0.14, 0.2], r: [0, s * 1.05, s * 0.2] }); }); [-0.1, 0, 0.1].forEach((q) => b.add(box(0.045, 0.2, 0.05), '#33241d', { p: [q, 0.4, 0.27], r: [-0.8, 0, 0] })); b.add(ball(0.075, 10), '#e0607a', { p: [0, -0.07, 0.53], s: [1.3, 0.85, 0.8] }); eyes(b, 0.2, 0.09, 0.42); }, tail: ['#f7942d', '#33241d'] },
  '🐨': { skin: '#a3aeb8', belly: '#e6ebee', head(b, c) { b.add(ball(0.5), c, { s: [1.05, 0.94, 0.94] }); pair((s) => { b.add(ball(0.26, 14), c, { p: [s * 0.5, 0.3, -0.05], s: [1, 1, 0.55] }).add(ball(0.17, 12), '#f3c6d0', { p: [s * 0.5, 0.29, 0.06], s: [1, 1, 0.45] }); }); b.add(ball(0.13, 12), '#2f3a42', { p: [0, -0.03, 0.48], s: [0.85, 1.35, 0.7] }); smile(b, -0.2, 0.43, 0.08); eyes(b, 0.22, 0.1, 0.4, 0.09); } },
  '🐷': { skin: '#ff9fb2', belly: '#ffc4cf', head(b, c) { b.add(ball(0.5), c, { s: [1.08, 0.96, 0.94] }).add(tube(0.17, 0.19, 0.18), '#ff7f99', { p: [0, -0.07, 0.51], r: [Math.PI / 2, 0, 0] }); pair((s) => { b.add(cone(0.16, 0.28), '#ff7f99', { p: [s * 0.33, 0.47, 0.08], r: [0.5, 0, -s * 0.35] }).add(ball(0.035, 8), '#a83e58', { p: [s * 0.065, -0.07, 0.6] }); }); smile(b, -0.28, 0.4, 0.09, '#a83e58'); eyes(b, 0.22, 0.13, 0.39, 0.1); } },
  '🦉': { skin: '#8c6239', belly: '#efd9b2', head(b, c) { b.add(ball(0.5), c, { s: [1.08, 0.95, 0.92] }); pair((s) => { b.add(cone(0.13, 0.36), '#6e4a28', { p: [s * 0.36, 0.47, 0.05], r: [0, 0, -s * 0.45] }).add(ball(0.24, 14), '#f5e3c0', { p: [s * 0.2, 0.05, 0.32], s: [1, 1, 0.6] }); }); b.add(cone(0.08, 0.22), '#ffa630', { p: [0, -0.1, 0.52], r: [2.4, 0, 0] }); eyes(b, 0.2, 0.06, 0.45, 0.14); } },
  '🐢': { skin: '#8fce5a', belly: '#f0e6a8', shell: '#3f8a52', head(b, c) { b.add(ball(0.47), c, { s: [1, 0.95, 1] }); pair((s) => b.add(ball(0.08, 10), '#ff9d9d', { p: [s * 0.34, -0.09, 0.32], s: [1, 0.7, 0.5] })); smile(b, -0.11, 0.45, 0.13); eyes(b, 0.19, 0.12, 0.4, 0.12); } },
  '🤖': { skin: '#b9c7cf', limb: '#8fa2ad', belly: '#dfe8ec', head(b, c) { b.add(soft(0.92, 0.76, 0.76, 0.16), c).add(soft(0.74, 0.44, 0.1, 0.12), '#14313a', { p: [0, 0.02, 0.37] }).add(tube(0.03, 0.03, 0.26, 8), '#8fa2ad', { p: [0, 0.5, 0] }).add(ball(0.09, 12), '#ff6b4a', { p: [0, 0.66, 0] }); pair((s) => b.add(ball(0.09, 12), '#6ff5e0', { p: [s * 0.18, 0.08, 0.42], s: [1, 1.2, 0.4] }).add(tube(0.12, 0.12, 0.12, 12), '#8fa2ad', { p: [s * 0.5, 0, 0], r: [0, 0, Math.PI / 2] })); smile(b, -0.05, 0.43, 0.09, '#6ff5e0'); } },
};
const look = (id) => HEADS[self.People.get(id).avatar] || HEADS['🤖'];
export const colorOf = (id) => self.color(id);
export const nameOf = (id) => self.People.get(id).name;

export function head(id) { const l = look(id), b = new Build(); l.head(b, l.skin); return b.mesh(); }

/**
 * Postać o wysokości ok. 2,3, stoi na y = 0 i patrzy w +z.
 * Ręce i nogi: `arm[0|1].rotation` w barku, `.fore.rotation` w łokciu; tak samo `leg` i `.shin`.
 */
export class Hero {
  constructor(id, o = {}) {
    const l = look(id), shirt = o.shirt || colorOf(id), limb = l.limb || l.skin;
    this.id = id;
    this.o = new T.Group();
    this.body = new T.Group();
    this.body.position.y = 0.78;
    const b = new Build();
    b.add(pill(0.33, 0.3), shirt, { p: [0, 0.36, 0], s: [1.08, 1, 0.86] }).add(ball(0.33, 14), '#24404a', { p: [0, 0.06, 0], s: [1.08, 0.8, 0.9] });
    b.add(new T.TorusGeometry(0.2, 0.045, 6, 14), WHITE, { p: [0, 0.76, 0], r: [Math.PI / 2, 0, 0] });
    b.add(tube(0.17, 0.17, 0.05, 18), WHITE, { p: [0, 0.4, 0.27], r: [Math.PI / 2 - 0.05, 0, 0] });
    if (l.shell) b.add(ball(0.42, 14), l.shell, { p: [0, 0.38, -0.2], s: [1, 1.1, 0.6] }).add(new T.TorusGeometry(0.38, 0.06, 6, 16), '#e8d48a', { p: [0, 0.38, -0.18], s: [1, 1.12, 1] });
    if (l.tail) b.add(pill(0.11, 0.5), l.tail[0], { p: [0, 0.16, -0.5], r: [-0.9, 0, 0] }).add(ball(0.15, 10), l.tail[1], { p: [0, 0.42, -0.78] });
    this.body.add(b.mesh());
    this.head = head(id);
    this.head.position.y = 1.18;
    this.body.add(this.head);
    const arm = new Build().add(pill(0.11, 0.24), shirt, { p: [0, -0.17, 0] }).geo(), fore = new Build().add(pill(0.095, 0.2), limb, { p: [0, -0.14, 0] }).add(ball(0.14, 12), limb, { p: [0, -0.34, 0] }).geo();
    const leg = new Build().add(pill(0.13, 0.2), '#24404a', { p: [0, -0.15, 0] }).geo(), shin = new Build().add(pill(0.105, 0.2), limb, { p: [0, -0.14, 0] }).add(soft(0.24, 0.17, 0.42, 0.07), o.shoes || WHITE, { p: [0, -0.33, 0.07] }).add(box(0.25, 0.05, 0.42), shirt, { p: [0, -0.4, 0.07] }).geo();
    const joint = (g, g2, x, y, len, key) => { const a = new T.Group(), f = new T.Group(); a.position.set(x, y, 0); f.position.y = -len; for (const [p, q] of [[a, g], [f, g2]]) { const m = new T.Mesh(q, o.paint); if (!o.paint) m.material = this.head.material; m.castShadow = true; p.add(m); } a.add(f); a[key] = f; return a; };
    this.arm = [-1, 1].map((s) => joint(arm, fore, s * 0.42, 0.62, 0.36, 'fore'));
    this.leg = [-1, 1].map((s) => joint(leg, shin, s * 0.17, 0, 0.36, 'shin'));
    this.body.add(...this.arm, ...this.leg);
    this.o.add(this.body);
    if (o.name !== false) { this.tag = label(nameOf(id), colorOf(id), o.name || 0.55); this.tag.position.y = 3.05; this.o.add(this.tag); }
    this.ph = Math.random() * 6;
    this.stand(0);
  }
  set(a, b) { // a: [barkL.x, barkL.z, łokiećL.x, barkP.x, barkP.z, łokiećP.x], b: [udoL, kolanoL, udoP, kolanoP]
    this.arm.forEach((q, i) => { q.rotation.set(a[i * 3], 0, a[i * 3 + 1]); q.fore.rotation.x = a[i * 3 + 2]; });
    this.leg.forEach((q, i) => { q.rotation.x = b[i * 2]; q.shin.rotation.x = b[i * 2 + 1]; });
  }
  stand(t) { const s = Math.sin(t * 2.2 + this.ph) * 0.05; this.body.position.y = 0.78 + s * 0.2; this.body.rotation.set(0, 0, 0); this.head.rotation.set(s * 0.6, Math.sin(t * 0.8 + this.ph) * 0.2, 0); this.set([s, -0.2, -0.3, -s, 0.2, -0.3], [0, 0, 0, 0]); }
  run(p, k = 1) { // p: faza kroku, k: siła
    const a = Math.sin(p), b = Math.cos(p);
    this.body.position.y = 0.8 + Math.abs(b) * 0.14 * k;
    this.body.rotation.set(0.26 * k, a * 0.12 * k, 0);
    this.head.rotation.set(-0.2 * k, 0, 0);
    this.set([a * 1.1 * k, -0.15, -1.4 * k, -a * 1.1 * k, 0.15, -1.4 * k], [-a * 1.05 * k, (b > 0 ? 0.25 + b : 0.25) * k * 1.1, a * 1.05 * k, (b < 0 ? 0.25 - b : 0.25) * k * 1.1]);
  }
  cheer(t) { const j = Math.abs(Math.sin(t * 6 + this.ph)); this.body.position.y = 0.78 + j * 0.45; this.body.rotation.set(0, Math.sin(t * 3 + this.ph) * 0.3, 0); this.head.rotation.set(-0.15, 0, 0); this.set([0.1, -2.6 - j * 0.2, 0, 0.1, 2.6 + j * 0.2, 0], [-j * 0.4, j * 0.8, -j * 0.4, j * 0.8]); }
  sad() { this.body.position.y = 0.74; this.body.rotation.set(0.22, 0, 0); this.head.rotation.set(0.45, 0, 0); this.set([0.1, -0.05, -0.1, 0.1, 0.05, -0.1], [-0.1, 0.1, -0.1, 0.1]); }
}
