import { T, Stage, Build, matte, metal, ball, box, tube, soft, label, many, pine, oak, surface, canvasTexture, rnd } from './swiat.js';
import { Hero } from './postac.js';
import { grat } from './graty.js';
import { cow } from './konkurencje.js';
import { clear } from './stadion.js';

const V = (x, y, z) => new T.Vector3(x, y, z), ease = (a, b, k) => a + (b - a) * Math.min(1, k), own = (m) => { m.userData.own = true; return m; }, GW = 2.7, WH = 0.3;
const wheel = () => new Build().add(new T.TorusGeometry(0.24, 0.07, 8, 20), '#20262a', { r: [0, Math.PI / 2, 0] }).add(tube(0.05, 0.05, 0.16, 8), '#ffc233', { r: [0, 0, Math.PI / 2] }).add(box(0.03, 0.42, 0.03), '#c3ccd0').add(box(0.03, 0.03, 0.42), '#c3ccd0').geo();

/** Składa pojazd: podwozie na kółkach od wózka, graty po bokach, z tyłu i na dachu, a w środku kierowca z kijem od miotły. */
function vehicle(id, parts) {
  const c = { rig: new T.Group(), body: new T.Group(), id, parts, kit: [], wheels: [], gone: 0, roll: 0, tumble: 0 }; c.rig.rotation.order = 'YXZ'; c.rig.add(c.body); const h = c.h = new Hero(id), dol = parts.find((p) => p.slot === 'dol'); let W = 0.9, D = 1.3, top = 0.3;
  if (dol) { const m = grat(dol.id); W = m.box.max.x - m.box.min.x; D = Math.min(2.6, m.box.max.z - m.box.min.z); top = m.top; } c.top = WH + top; const g = wheel(), ax = new Build();
  if (dol) for (const z of [-1, 1]) { ax.add(tube(0.04, 0.04, W + 0.1, 8), '#59646a', { p: [0, WH - 0.04, z * D * 0.33], r: [0, 0, Math.PI / 2] }); for (const x of [-1, 1]) { const w = own(new T.Mesh(g, matte)); w.castShadow = true; w.position.set(x * (W / 2 + 0.08), WH, z * D * 0.33); c.body.add(w); c.wheels.push(w); } }
  ax.add(tube(0.035, 0.035, 0.75, 8), '#a4683a', { p: [0, c.top + 0.36, 0.72], r: [-0.5, 0, 0] }).add(tube(0.035, 0.035, 0.75, 8), '#a4683a', { p: [0, c.top + 0.68, 0.55], r: [0, 0, Math.PI / 2] }); c.frame = ax.mesh(matte); c.body.add(c.frame);
  for (const p of parts) {
    const m = grat(p.id), b = m.box, k = p.slot === 'dol' ? 1 : 0.85, cx = (b.min.x + b.max.x) / 2 * k, cz = (b.min.z + b.max.z) / 2 * k, w = (b.max.x - b.min.x) / 2 * k; m.scale.setScalar(k); m.pid = p.id;
    if (p.slot === 'dol') m.position.y = WH; else if (p.slot === 'plecy') m.position.set(-cx, c.top - 0.15, -D / 2 - b.max.z * k + 0.25); else if (p.slot === 'glowa') m.position.set(-cx, c.top + 1.72 - b.min.y * k, -cz); else if (w > 0.75) { const s = p.slot === 'lewa' ? 1 : -1; m.rotation.z = s * Math.PI / 2; m.position.set(s * (W / 2 + 0.25), c.top + 0.45, 0); } else m.position.set((p.slot === 'lewa' ? 1 : -1) * (W / 2 + w + 0.02) - cx, c.top - 0.25, -cz);
    if (p.tape && p.slot !== 'dol') { const q = new Build().add(box(0.5, 0.09, 0.03), '#b9c6cc', { r: [0, 0, 0.6] }).add(box(0.5, 0.09, 0.03), '#b9c6cc', { r: [0, 0, -0.6] }).mesh(metal); q.position.set(p.slot === 'lewa' ? W / 2 : p.slot === 'prawa' ? -W / 2 : 0, p.slot === 'glowa' ? c.top + 1.75 : c.top + 0.1, p.slot === 'plecy' ? -D / 2 : 0.35); c.body.add(q); m.strap = q; }
    if (p.slot === 'glowa') { const q = new Build(); for (const s of [-1, 1]) q.add(tube(0.03, 0.03, 1.85, 6), '#c99d60', { p: [s * 0.42, c.top + 0.85, -0.35] }); q.add(box(1.0, 0.05, 0.7), '#a4683a', { p: [0, c.top + 1.74, -0.1] }); m.pole = q.mesh(matte); c.body.add(m.pole); }
    c.body.add(m); c.kit.push(m);
  }
  h.o.position.set(0, c.top, -0.15); c.body.add(h.o); return c;
}
function sit(c, t, u) { const h = c.h; h.free(); h.man.rate = 16; h.man.hip = 0.34; h.lean(0.08 + Math.sin(t * 17 + c.top) * 0.02).leg(0, -1.35, 0.14, 0.35).leg(1, -1.35, 0.14, 0.35); for (const i of [0, 1]) h.reach(i, V((i ? 0.27 : -0.27), 0.68, 0.7 + (i ? -u : u) * 0.12), V(i ? 1 : -1, -0.6, -0.2)); }

export function slalom(host) {
  const st = new Stage(host, { kind: 'zima', fov: 42, area: 30, near: 130, far: 420, sun: [-0.35, 1, -0.5] }), world = st.add(new T.Group()), actors = st.add(new T.Group()); let v = null, live = null, key = '', wkey = '', cars = [], cows = [], poles = [], deb = [], shot = { t: 0, m: 0 }, was = '';
  const LEN = 458, H = (x) => (x > LEN ? H(LEN) - (x - LEN) * 0.02 : -0.21 * x + Math.sin(x * 0.05) * 1.1), side = (x, z) => H(x) + Math.max(0, Math.abs(z) - 14) * 0.13 + Math.sin(x * 0.11 + z * 0.3) * Math.min(1, Math.max(0, Math.abs(z) - 13) / 12) * 0.9;
  function build() {
    clear(world); poles = []; cows = []; const K = v.trk, b = new Build();
    const tex = (a, c, n) => canvasTexture(256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = c[i % c.length]; g.globalAlpha = rnd(0.15, 0.5); g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 5), rnd(1, 9)); } g.globalAlpha = 1; }, [1, 1]);
    const strip = (z0, z1, nz, f, map, r) => { const nx = 170, g = new T.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, uv = g.attributes.uv; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -40 + i * 3.4, z = z0 + (z1 - z0) * j / nz, n = j * (nx + 1) + i; p.setXYZ(n, x, f(x, z), z); uv.setXY(n, x / r, z / r); } g.computeVertexNormals(); const m = own(new T.Mesh(g, surface({ map }))); m.receiveShadow = true; world.add(m); };
    strip(-110, 110, 44, (x, z) => side(x, z) - (Math.abs(z) < 12 ? 0.12 : 0), tex('#5f9440', ['#4b7f33', '#7bb04f', '#8fbf5a'], 900), 9); strip(-13, 13, 2, H, tex('#83a552', ['#94b85e', '#6f9446', '#a99b62', '#b8a56c'], 1100), 8);
    if (K) {
      for (const [x, z] of K.bales) b.add(tube(0.95, 0.95, 1.5, 22), '#d9b46a', { p: [x, H(x) + 0.92, z], r: [Math.PI / 2, 0, 0] }).add(tube(0.6, 0.6, 1.53, 18), '#c79f52', { p: [x, H(x) + 0.92, z], r: [Math.PI / 2, 0, 0] });
      for (const [x, z] of K.mud) b.add(tube(2.6, 2.6, 0.06, 26), '#5b3f26', { p: [x, H(x) + 0.03, z], r: [0, 0, -0.2] }).add(tube(1.5, 1.7, 0.06, 20), '#75532f', { p: [x + 0.4, H(x) + 0.05, z - 0.3], r: [0, 0, -0.2] });
      for (const [x, z] of K.ramps) { const y = H(x); b.add(box(3.4, 0.14, 3.6), '#c99d60', { p: [x - 1.6, H(x - 1.6) + 0.42, z], r: [0, 0, 0.1] }); for (const s of [-1, 1]) b.add(box(0.2, 0.9, 0.2), '#8a5a35', { p: [x - 0.1, y + 0.35, z + s * 1.5] }).add(box(0.5, 0.02, 1.0), '#e8482c', { p: [x - 1 - (s > 0 ? 1 : 0), H(x - 1 - (s > 0 ? 1 : 0)) + 0.53, z], r: [0, 0, 0.1] }); }
      K.gates.forEach(([x, z], i) => [-1, 1].forEach((s) => { const q = new Build(), c = i % 2 ? '#2f7fd6' : '#e8482c'; q.add(tube(0.07, 0.07, 2.3, 8), c, { p: [0, 1.15, 0] }).add(box(0.04, 0.7, 1.0), c, { p: [0, 1.85, -s * 0.5] }).add(ball(0.12, 8), '#ffffff', { p: [0, 2.34, 0] }); const m = q.mesh(matte); m.position.set(x, H(x), z + s * GW); m.dx = 0; world.add(m); poles.push(m); }));
      cows = K.cows.map(([x]) => { const c = cow(), g = new T.Group(); g.add(c.o); c.o.position.x = -2.4; g.scale.setScalar(0.72); g.position.set(x, H(x), 0); c.x = x; c.g = g; world.add(g); return c; });
    }
    for (let x = -16; x < LEN + 24; x += 4) for (const s of [-1, 1]) b.add(tube(0.09, 0.1, 1.2, 6), '#8a5a35', { p: [x, H(x) + 0.5, s * 13.4] }).add(box(4.1, 0.13, 0.06), '#a4683a', { p: [x + 2, H(x + 2) + 0.85, s * 13.4], r: [0, 0, Math.atan((H(x + 4) - H(x)) / 4)] }).add(box(4.1, 0.13, 0.06), '#a4683a', { p: [x + 2, H(x + 2) + 0.45, s * 13.4], r: [0, 0, Math.atan((H(x + 4) - H(x)) / 4)] });
    const fin = (x, txt, c) => { const y = H(x); for (const s of [-1, 1]) b.add(tube(0.2, 0.24, 6, 10), '#fff3d9', { p: [x, y + 3, s * 12.6] }); b.add(box(0.3, 1.5, 25.4), c, { p: [x, y + 5.6, 0] }); for (let i = 0; i < 26; i++) for (const k of [0, 1]) b.add(box(0.5, 0.02, 1), (i + k) % 2 ? '#ffffff' : '#20262a', { p: [x + k * 0.5, y + 0.04, i - 12.5], r: [0, 0, -0.2] }); const l = label(txt, '#ffffff', 1.4); l.position.set(x - 0.5, y + 5.6, 0); world.add(l); }; fin(-8, 'GÓRKA ZA STODOŁĄ', '#2f7f3a'); fin(LEN, 'META', '#c8261c');
    b.add(box(9, 6, 14), '#9c4a34', { p: [-22, H(-22) + 2.6, 0] }).add(box(0.1, 4, 5), '#6b2f20', { p: [-17.45, H(-22) + 2, 0] }); for (const s of [-1, 1]) b.add(box(10, 0.4, 9), '#5b6a70', { p: [-22, H(-22) + 7.2, s * 3.8], r: [s * 0.55, 0, 0] }).add(box(0.12, 0.3, 6), '#ffffff', { p: [-17.4, H(-22) + 2, 0], r: [s * 0.68, 0, 0] });
    const A = [], B = [], C = ['#e8482c', '#ffc233', '#5bb8ff', '#5fd38d', '#ff8fc0', '#ffffff'], F = []; for (let i = 0; i < 190; i++) { const x = rnd(-35, 520), z = (i % 2 ? 1 : -1) * rnd(24, 95); (i % 3 ? A : B).push([x, side(x, z) - 0.3, z, rnd(1.3, 2.7), rnd(0, 6)]); } world.add(many(oak(), matte, A, false), many(pine(), matte, B, false));
    for (let i = 0; i < 200; i++) { const x = i < 110 ? rnd(LEN - 40, LEN + 20) : rnd(10, LEN - 40), z = (i % 2 ? 1 : -1) * rnd(14.6, 18); F.push([x, side(x, z) + 0.85, z, rnd(0.85, 1.1), rnd(0, 6), C[i % 6]]); } const pg = new Build().add(new T.CapsuleGeometry(0.33, 0.9, 4, 10), '#ffffff').geo(), hg = new Build().add(ball(0.24, 10), '#f1c9a5', { p: [0, 1.0, 0] }).geo(); world.fans = [many(pg, matte, F, false), many(hg, matte, F.map((q) => q.slice(0, 5)), false)]; world.add(...world.fans); world.add(b.mesh(matte));
  }
  function line() { clear(actors); deb = []; const n = v.build.length; cars = v.build.map((p, i) => { const c = vehicle(p.id, p.parts); c.pk = JSON.stringify(p.parts); actors.add(c.rig); c.home = (i - (n - 1) / 2) * Math.min(3.4, 24 / n); return c; }); }
  function swap(i, p) { const c = cars[i]; c.rig.removeFromParent(); clear(c.rig); const n = cars[i] = vehicle(p.id, p.parts); n.pk = JSON.stringify(p.parts); n.home = c.home; actors.add(n.rig); for (let j = 0; j < 14; j++) st.puffs.add(-4 + rnd(-1, 1), H(-4) + rnd(0.4, 2), n.home + rnd(-1, 1), { vx: rnd(0, 2), vy: rnd(0, 2), vz: rnd(-1, 1), life: 0.6, size: 0.4, a: 0.8, color: j % 2 ? '#ffffff' : '#ffe27a' }); }
  function off(c, i, e) { const m = c.kit[i]; if (m.strap) m.strap.visible = false; if (m.pole) m.pole.visible = false; if (c.parts[i].slot === 'dol') { for (const w of c.wheels) { actors.attach(w); deb.push({ m: w, vx: e[6] / 3.6 * 0.7 + rnd(-3, 3), vy: rnd(3, 7), vz: rnd(-6, 6), rx: rnd(-9, 9), rz: rnd(-9, 9) }); } c.wheels = []; c.frame.visible = false; c.pants = true; } actors.attach(m); deb.push({ m, vx: e[6] / 3.6 * 0.6, vy: rnd(3, 6), vz: rnd(-4, 4), rx: rnd(-6, 6), rz: rnd(-6, 6) }); for (let k = 0; k < 10; k++) st.puffs.add(e[0], H(e[0]) + 1, e[1], { vx: rnd(-3, 6), vy: rnd(0, 5), vz: rnd(-4, 4), life: 0.7, size: 0.4, a: 0.9, color: '#ffe27a' }); }
  st.frame = (dt, t) => {
    if (!v || !cars.length) return; if (world.fans) world.fans.forEach((f) => { f.position.y = Math.abs(Math.sin(t * 5)) * 0.12; });
    if (v.phase === 'buduj') { cars.forEach((c, i) => { c.rig.position.set(-4, H(-4), c.home); c.rig.rotation.set(0.15, Math.PI / 2 + Math.sin(t * 0.7 + i) * 0.35, 0); sit(c, t, Math.sin(t + i) * 0.5); if (v.build[i] && v.build[i].ok) c.h.arm(1, -2.7, 0.3, 0.2 + Math.sin(t * 8) * 0.2, 0, 0, 1); }); const w = Math.max(9, cars.length * 3.4 * 0.62 + 3); st.sun.target.position.set(0, 0, 0); st.sun.position.set(26, 60, 22); st.camera(V(w - 2, H(0) + 3.4, Math.sin(t * 0.25) * 2), V(-5, H(-4) + 1.3, 0), dt, 3); return; }
    if (!live) return;
    cars.forEach((c, i) => {
      const e = live.u[i]; if (!e) return; const s = c.s || (c.s = e.slice()); const k = dt * 13; for (let j = 0; j < 5; j++) s[j] = Math.abs(e[j] - s[j]) > 9 ? e[j] : ease(s[j], e[j], k); const x = s[0], y = H(x) + s[2], sl = Math.atan((H(x - 1) - H(x + 1)) / 2);
      for (let j = 0; j < c.kit.length; j++) if (e[8] >> j & 1 && !(c.gone >> j & 1)) { c.gone |= 1 << j; off(c, j, e); }
      c.tumble = e[5] === 1 ? Math.min(1, c.tumble + dt * 2.6) : Math.max(0, c.tumble - dt * 4); const q = c.tumble * c.tumble * (3 - 2 * c.tumble); c.dir = e[5] === 1 ? c.dir || (e[4] >= 0 ? 1 : -1) : c.tumble ? c.dir : 0;
      c.rig.position.set(x, y + Math.sin(q * Math.PI) * 1.4, s[1]); c.rig.rotation.set(sl, Math.PI / 2 - s[3], 0); c.body.rotation.z = s[4] + q * Math.PI * 0.94 * (c.dir || 1); c.body.position.y = q * 1.7 + (e[5] === 0 && !s[2] ? Math.abs(Math.sin(t * 21 + i)) * 0.05 * Math.min(1, e[6] / 30) : 0) - (c.pants ? c.top - 0.1 : 0);
      if (e[5] === 1) c.h.flop(t, 1); else if (e[5] === 2) { sit(c, t, 0); c.h.arm(0, -2.7, 0.3, 0.2 + Math.sin(t * 8) * 0.2, 0, 0, 1).arm(1, -2.7, 0.3, 0.2 - Math.sin(t * 8) * 0.2, 0, 0, 1); } else if (c.pants) { sit(c, t, 0); for (const j of [0, 1]) c.h.arm(j, -1.6 + Math.sin(t * 14 + j * 2) * 0.5, 0.8, 0.3); } else sit(c, t, s[3]);
      for (const w of c.wheels) w.rotation.x += e[6] / 3.6 / 0.3 * dt; if (e[5] < 2 && !s[2] && e[6] > 15 && Math.random() < dt * 25) st.puffs.add(x - 1, y + 0.15, s[1] + rnd(-0.5, 0.5), { vx: rnd(0, 3), vy: rnd(0.5, 2), vz: rnd(-1, 1), life: 0.8, size: 0.45, grow: 1.4, a: 0.5, color: c.pants ? '#e0b34a' : '#c9b78a' });
      if (e[7]) for (let j = 0; j < 3; j++) st.puffs.add(x - 1.4, y + 0.9, s[1], { vx: rnd(-6, -1), vy: rnd(-1, 2), vz: rnd(-1.5, 1.5), life: 0.6, size: 0.45, grow: 1.6, a: 0.85, color: j % 2 ? '#ffffff' : '#ffc233' });
    });
    v.poles.forEach((n) => { const m = poles[n]; if (m && m.rotation.z > -1.5) m.rotation.z = Math.max(-1.55, m.rotation.z - dt * 6); });
    cows.forEach((c, i) => { const q = live.c[i]; if (!q) return; c.g.position.z = ease(c.g.position.z, q[0], dt * 8); c.g.rotation.y = ease(c.g.rotation.y, q[1] > 0 ? -Math.PI / 2 : Math.PI / 2, dt * 3); c.g.position.y = H(c.x) + Math.abs(Math.sin(t * 6 + i)) * 0.06; });
    deb = deb.filter((q) => { const m = q.m; q.vy -= 9.8 * dt; m.position.x += q.vx * dt; m.position.y += q.vy * dt; m.position.z += q.vz * dt; m.rotation.x += q.rx * dt; m.rotation.z += q.rz * dt; const g = H(m.position.x) + 0.25; if (m.position.y < g) { m.position.y = g; q.vy = Math.abs(q.vy) * 0.4; q.vx *= 0.8; q.vz *= 0.75; q.rx *= 0.7; q.rz *= 0.7; } return Math.abs(q.vx) + Math.abs(q.vz) + Math.abs(q.vy) > 0.25; });
    // Realizator: zwykle grupa za prowadzącym, co jakiś czas zbliżenie na kogoś, a po dachowaniu powtórne ujęcie z boku.
    const go = cars.map((c, i) => ({ c, e: live.u[i], i })).filter((q) => q.e && q.e[5] !== 2), all = go.length ? go : cars.map((c, i) => ({ c, e: live.u[i], i })).filter((q) => q.e); if (!all.length) return; all.sort((a, b) => b.c.s[0] - a.c.s[0]); shot.t -= dt; const f0 = all.find((q) => q.e[5] === 1);
    if (shot.t <= 0) { const single = shot.m === 0 && all[0].c.s[0] > 45 && all.length > 1; shot = single ? { m: 1, t: 3.2, id: (f0 || all[Math.floor(Math.random() * all.length)]).c.id } : { m: 0, t: 7 }; }
    const one = shot.m && all.find((q) => q.c.id === shot.id); let P, Q; if (one) { const s = one.c.s; P = V(s[0] + 5.5, H(s[0] + 5.5) + 2.1, s[1] + (s[1] > 0 ? -4.5 : 4.5)); Q = V(s[0], H(s[0]) + 1.1, s[1]); }
    else { const L = all[0].c.s[0], g = all.filter((q) => L - q.c.s[0] < 26), lo = g[g.length - 1].c.s[0], z = g.reduce((a, q) => a + q.c.s[1], 0) / g.length; P = V(lo - 10.5, H(lo - 10.5) + 6 + (L - lo) * 0.13, z * 0.6); Q = V((L + lo) / 2 + 5, H((L + lo) / 2 + 5), z * 0.7); }
    const w = v.round + (one ? shot.id : 'g'); if (w !== was) { was = w; st.ready = false; } const fx = Q.x; st.sun.target.position.set(fx, H(fx), 0); st.sun.position.set(fx + st.sunFrom.x, H(fx) + st.sunFrom.y, st.sunFrom.z); st.camera(P, Q, dt, 6);
  };
  return {
    rt(d) { live = d; },
    view(n) {
      v = n; st.off = n.phase === 'tabela'; const wk = n.trk ? 't' + n.round : 'b'; if (wk !== wkey) { wkey = wk; build(); } const k = n.build.map((p) => p.id).join() + (n.phase === 'buduj' ? 'b' : 'r') + n.round;
      if (k !== key) { key = k; st.ready = false; was = ''; shot = { t: 7, m: 0 }; live = null; line(); } else if (n.phase === 'buduj') n.build.forEach((p, i) => { if (cars[i] && cars[i].pk !== JSON.stringify(p.parts)) swap(i, p); });
    },
  };
}
