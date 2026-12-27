import { T, Stage, Build, paint, matte, ball, box, tube, soft, canvasTexture, speckle, label, many, pine, oak, stand, grass, blades, surface, fbm, hi, metal, rnd } from './swiat.js';
import { Hero, colorOf, nameOf } from './postac.js';

const S = 20, px = (x) => (x - 800) / S, pz = (y) => (y - 450) / S;

function ribbon(t, a, b, y, tex, len) {
  const n = t.length, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const p = t[i % n], q = t[(i + 1) % n], r = t[(i - 1 + n) % n], d = Math.atan2(q[1] - r[1], q[0] - r[0]), nx = -Math.sin(d), nz = Math.cos(d);
    for (const [s, u] of [[a, 0], [b, 1]]) { pos.push(px(p[0]) + nx * s, y, pz(p[1]) + nz * s); uv.push(u, i / len); }
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, surface({ map: tex, side: T.DoubleSide }, { roughness: 0.92, envMapIntensity: 0.35 }));
  m.receiveShadow = true;
  return m;
}

function kart(id, me) {
  const o = new T.Group(), c = colorOf(id), dark = new T.Color(c).multiplyScalar(0.4).getStyle(), b = new Build(), f = new Build();
  // przód auta to +x, tak jak kąt 0 w silniku
  b.add(soft(2.3, 0.16, 1.0, 0.07), '#23292d', { p: [0, 0.27, 0] });
  b.add(soft(0.95, 0.3, 0.6, 0.13), c, { p: [0.98, 0.45, 0], r: [0, 0, -0.17] }).add(soft(0.3, 0.16, 1.36, 0.07), c, { p: [1.42, 0.27, 0] }).add(soft(0.2, 0.1, 1.0, 0.04), dark, { p: [1.5, 0.42, 0] }).add(box(0.6, 0.02, 0.16), '#ffffff', { p: [0.98, 0.625, 0], r: [0, 0, -0.17] });
  for (const s of [-1, 1]) b.add(soft(1.1, 0.3, 0.34, 0.12), c, { p: [-0.08, 0.4, s * 0.62] }).add(soft(0.6, 0.08, 0.36, 0.03), dark, { p: [-0.05, 0.57, s * 0.62] }).add(ball(0.085, 12), '#fffbe0', { p: [1.55, 0.31, s * 0.45] }).add(soft(0.05, 0.1, 0.24, 0.02), '#ff2a14', { p: [-1.24, 0.5, s * 0.38] });
  b.add(soft(0.42, 0.05, 1.4, 0.02), c, { p: [-1.3, 0.86, 0], r: [0, 0, 0.18] }).add(soft(0.4, 0.26, 0.05, 0.02), dark, { p: [-1.3, 0.86, 0.7] }).add(soft(0.4, 0.26, 0.05, 0.02), dark, { p: [-1.3, 0.86, -0.7] });
  b.add(soft(0.14, 0.62, 0.6, 0.06), '#1b1f22', { p: [-0.55, 0.72, 0], r: [0, 0, 0.2] }).add(soft(0.55, 0.12, 0.6, 0.05), '#1b1f22', { p: [-0.28, 0.42, 0] });
  for (const s of [-1, 1]) f.add(tube(0.06, 0.08, 0.5, 12), '#d5dadd', { p: [-1.2, 0.42, s * 0.2], r: [0, 0, 1.25] }).add(tube(0.03, 0.03, 0.42, 8), '#d5dadd', { p: [-1.24, 0.66, s * 0.4] });
  f.add(soft(0.42, 0.34, 0.5, 0.08), '#8d979c', { p: [-0.9, 0.56, 0] });
  for (let i = 0; i < 4; i++) f.add(box(0.36, 0.03, 0.54), '#c3cacd', { p: [-0.9, 0.62 + i * 0.05, 0] });
  const body = b.mesh(), steel = f.mesh(metal);
  o.add(body, steel);
  const wheel = new Build().add(new T.TorusGeometry(0.17, 0.026, 8, 20), '#16191b').add(box(0.3, 0.04, 0.02), '#8d979c').add(tube(0.03, 0.03, 0.3, 8), '#8d979c', { p: [0, 0, -0.16], r: [Math.PI / 2, 0, 0] }).mesh(), wg0 = new T.Group();
  wg0.position.set(0.36, 0.92, 0); wg0.rotation.set(0, -Math.PI / 2, 0); wheel.rotation.x = 0.5; wg0.add(wheel); o.add(wg0);
  const h = new Hero(id, { name: false, lod: me ? undefined : 1 });
  h.o.scale.setScalar(0.62); h.o.position.set(-0.32, 0.7, 0); h.o.rotation.y = Math.PI / 2; h.man.hip = 0; o.add(h.o);
  const wg = new Build().add(tube(0.33, 0.33, 0.27, 26), '#16181a', { r: [Math.PI / 2, 0, 0] }).add(new T.TorusGeometry(0.27, 0.07, 8, 26), '#16181a', { p: [0, 0, 0.1] }).add(new T.TorusGeometry(0.27, 0.07, 8, 26), '#16181a', { p: [0, 0, -0.1] });
  const rim = new Build().add(tube(0.2, 0.2, 0.29, 20), '#4d565b', { r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) rim.add(box(0.07, 0.36, 0.31), '#dfe4e6', { r: [0, 0, i * 0.628] });
  const gg = wg.geo(), rg = rim.geo();
  const wheels = [[0.86, 0.68], [0.86, -0.68], [-0.84, 0.72], [-0.84, -0.72]].map(([x, z], i) => { const g = new T.Group(), q = new T.Group(); q.add(new T.Mesh(gg, matte), new T.Mesh(rg, metal)); q.children.forEach((m) => { m.castShadow = true; }); g.position.set(x, 0.33, z); g.add(q); g.m = q; if (i > 1) g.scale.setScalar(1.14); o.add(g); return g; });
  const bub = new T.Mesh(new T.SphereGeometry(1.75, 28, 20), hi() ? new T.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.3, envMapIntensity: 1.6, depthWrite: false }) : new T.MeshPhongMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.28, shininess: 120, depthWrite: false }));
  bub.position.set(0, 0.8, 0); bub.visible = false; o.add(bub);
  return { o, h, wheels, bub, sw: wheel, tag: label(nameOf(id), c, 1), roll: 0, v: 0, id, spin: 0, k: 1, mood: 0 };
}

const palm = () => { const b = new Build(); for (let i = 0; i < 9; i++) b.add(tube(0.11 + (8 - i) * 0.008, 0.13 + (8 - i) * 0.01, 0.46, 7), i % 2 ? '#8a6c4a' : '#7b5f40', { p: [i * i * 0.012, 0.22 + i * 0.44, 0], r: [0, 0, -i * 0.03] }); for (let i = 0; i < 10; i++) { const a = i * 0.628 + (i % 2) * 0.2; for (let j = 0; j < 7; j++) { const g = new T.PlaneGeometry(0.42 - j * 0.045, 0.36); g.rotateX(-Math.PI / 2 + 0.25 + j * 0.2); g.translate(0, 0.35 + j * 0.13 - j * j * 0.06, 0.2 + j * 0.3); g.rotateY(a); g.deleteAttribute('uv'); const h = g.clone(); h.rotateY(0.02); b.add(g, i % 2 ? '#4f7f33' : '#5f9340', { p: [0.95, 4, 0] }); const q = g.toNonIndexed(), p = q.attributes.position; for (let k = 0; k < p.count; k += 3) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); p.setXYZ(k, p.getX(k + 1), p.getY(k + 1), p.getZ(k + 1)); p.setXYZ(k + 1, x, y, z); } q.computeVertexNormals(); b.add(q, '#3f6a2a', { p: [0.95, 4, 0] }); } } return b.geo(); };
const snowman = () => new Build().add(ball(0.55, 14), '#f7fafc', { p: [0, 0.45, 0] }).add(ball(0.4, 14), '#f7fafc', { p: [0, 1.15, 0] }).add(ball(0.28, 14), '#f7fafc', { p: [0, 1.68, 0] }).add(new T.ConeGeometry(0.05, 0.3, 8), '#e8762c', { p: [0, 1.68, 0.38], r: [Math.PI / 2, 0, 0] }).add(ball(0.035, 6), '#16191b', { p: [-0.1, 1.76, 0.25] }).add(ball(0.035, 6), '#16191b', { p: [0.1, 1.76, 0.25] }).add(tube(0.2, 0.2, 0.3, 14), '#24282b', { p: [0, 2.02, 0] }).add(tube(0.32, 0.32, 0.04, 16), '#24282b', { p: [0, 1.88, 0] }).add(new T.TorusGeometry(0.27, 0.07, 6, 16), '#b8342a', { p: [0, 1.44, 0], r: [Math.PI / 2, 0, 0] }).geo();
const umbrella = () => { const b = new Build().add(tube(0.035, 0.035, 2.3, 8), '#e9edee', { p: [0, 1.15, 0] }); for (let i = 0; i < 8; i++) b.add(new T.ConeGeometry(1.25, 0.55, 3, 1, false, i * 0.7854, 0.7854), i % 2 ? '#ffffff' : '#ff5a44', { p: [0, 2.2, 0] }); return b.add(soft(0.65, 0.12, 1.7, 0.05), '#e8d9a8', { p: [1, 0.3, 0] }).geo(); };
function speckled(base, amp, tint, rep) { const n = 256; return canvasTexture(n, n, (c) => { const im = c.createImageData(n, n), d = im.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = fbm(x / 32, y / 32, 5, 8) - 0.5, k = 1 + a * amp + (Math.random() - 0.5) * amp * 0.35; for (let q = 0; q < 3; q++) d[i + q] = base[q] * k + tint[q] * a; d[i + 3] = 255; } c.putImageData(im, 0, 0); }, rep); }
const FACES = { slip: '😵', cake: '🍰', flat: '🥞', jump: '😱', land: '😅', pass: '😎', boost: '🔥', bump: '😠', pop: '🫧', meta: '🏁' };

/** Wyścig. Na telewizorze obraz prowadzi reżyserka, a na telefonie (`me`) kamera jedzie za autem gracza. */
export function race(host, view, me) {
  const M = view.map, th = M.theme, sea = th === 'plaza', snow = th === 'zima', t = M.t, half = view.half / S, n = t.length, world = [130, 73];
  const st = new Stage(host, { fov: me ? 62 : 44, near: 70, far: snow ? 170 : 230, area: me ? 20 : 26, sun: sea ? [-0.7, 0.62, 0.45] : [-0.55, 1, 0.35], ground: sea ? '#c9b58a' : snow ? '#c4d2de' : undefined });
  if (sea || snow) { const g = new T.Mesh(new T.PlaneGeometry(420, 420), surface({ map: sea ? speckled([222, 196, 148], 0.35, [20, 10, 0], [46, 46]) : speckled([233, 240, 247], 0.16, [-10, 0, 10], [40, 40]) }, { roughness: snow ? 0.6 : 1, envMapIntensity: 0.4 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; st.add(g); } else st.add(grass(420, 62));
  if (sea) { const w = new T.Mesh(new T.PlaneGeometry(420, 120), hi() ? new T.MeshStandardMaterial({ color: '#1f7f95', roughness: 0.12, metalness: 0.2, envMapIntensity: 1.3 }) : new T.MeshPhongMaterial({ color: '#2a93a8', shininess: 90 })); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.03, -98); st.add(w); }
  // pobocze, krawężniki, asfalt
  st.add(ribbon(t, -half - 1.5, half + 1.5, 0.012, speckled(snow ? [214, 224, 234] : sea ? [205, 176, 124] : [150, 128, 88], 0.5, [0, 0, 0], [1, 1]), 3));
  const curb = canvasTexture(8, 64, (c, w, h) => { c.fillStyle = '#f7f3ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0331d'; c.fillRect(0, 0, w, h / 2); }, [1, 1]);
  st.add(ribbon(t, -half - 0.42, -half + 0.05, 0.05, curb, 2), ribbon(t, half - 0.05, half + 0.42, 0.05, curb, 2));
  st.add(ribbon(t, -half, half, 0.03, canvasTexture(512, 512, (c, w, h) => {
    speckle(c, w, h, snow ? '#7d8a96' : '#474b4e', snow ? ['#8f9ba6', '#6e7a86', '#a9b5bf'] : ['#3b3f42', '#54585b', '#606467', '#404447'], 16000, 2.5);
    c.fillStyle = 'rgba(12,14,16,.2)'; c.fillRect(w * 0.2, 0, w * 0.16, h); c.fillRect(w * 0.64, 0, w * 0.16, h);
    c.fillStyle = '#f4f1e6'; c.fillRect(5, 0, 6, h); c.fillRect(w - 11, 0, 6, h);
    c.globalAlpha = 0.65; c.fillRect(w / 2 - 4, 0, 8, h / 2);
  }, [1, 1]), 5));
  const a0 = Math.atan2(t[1][1] - t[0][1], t[1][0] - t[0][0]), start = new T.Group();
  start.position.set(px(t[0][0]), 0, pz(t[0][1])); start.rotation.y = -a0;
  const line = new T.Mesh(new T.PlaneGeometry(1.4, half * 2), new T.MeshLambertMaterial({ map: canvasTexture(48, 192, (c, w, h) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 12; k++) { c.fillStyle = (i + k) % 2 ? '#15191c' : '#ffffff'; c.fillRect(i * 16, k * 16, 16, 16); } }) }));
  line.rotation.x = -Math.PI / 2; line.position.y = 0.045; line.receiveShadow = true;
  const gate = new Build();
  for (const s of [-1, 1]) gate.add(tube(0.2, 0.26, 4.6, 12), '#e9eef0', { p: [0, 2.3, s * (half + 1.1)] }).add(box(0.9, 0.3, 0.9), '#4c6670', { p: [0, 0.15, s * (half + 1.1)] });
  gate.add(box(0.5, 0.95, half * 2 + 2.8), '#ff6b4a', { p: [0, 4.5, 0] });
  const banner = canvasTexture(512, 72, (c, w, h) => { c.fillStyle = '#10262b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = (i + (i > 19 ? 1 : 0)) % 2 ? '#fff' : '#10262b'; const x = i % 20; c.fillRect(x < 10 ? x * 9 : w - (20 - x) * 9, i > 19 ? 36 : 0, 9, 36); } c.fillStyle = '#ffc233'; c.font = '800 58px Baloo'; c.textAlign = 'center'; c.fillText('START', w / 2, 57); });
  for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(half * 2 + 2.6, 0.85), new T.MeshBasicMaterial({ map: banner })); m.position.set(s * 0.27, 4.5, 0); m.rotation.y = s * Math.PI / 2; start.add(m); }
  start.add(line, gate.mesh());
  const lamps = [0, 1, 2].map((i) => { const m = new T.Mesh(ball(0.3), new T.MeshBasicMaterial({ color: '#3a1512' })); m.position.set(-0.1, 5.35, (i - 1) * 0.9); start.add(m); return m; });
  st.add(start);

  // skrót, skocznie, dopalacze
  const at = (k, o = 0) => { const p = t[k], q = t[(k + 1) % n], a = Math.atan2(q[1] - p[1], q[0] - p[0]); return { x: px(p[0]) - Math.sin(a) * o, z: pz(p[1]) + Math.cos(a) * o, a }; };
  if (M.cut) { const p = M.cut.p, a = p[0], b = p[p.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) / S, m = new T.Mesh(new T.PlaneGeometry(len, 3.6), surface({ map: speckled(snow ? [196, 206, 218] : sea ? [176, 142, 96] : [128, 98, 64], 0.7, [0, 0, 0], [len / 5, 1]) })); m.rotation.set(-Math.PI / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0])); m.position.set((px(a[0]) + px(b[0])) / 2, 0.016, (pz(a[1]) + pz(b[1])) / 2); m.receiveShadow = true; st.add(m); }
  const arrows = canvasTexture(64, 128, (c, w, h) => { c.fillStyle = '#0a5fd0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7ff0ff'; c.lineWidth = 11; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(8, 40 + i * 42); c.lineTo(32, 12 + i * 42); c.lineTo(56, 40 + i * 42); c.stroke(); } });
  const pads = M.boosts.map((k) => { const q = at(k), m = new T.Mesh(new T.PlaneGeometry(3.6, 2.6).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ map: arrows })); m.rotation.set(-Math.PI / 2, 0, -q.a - Math.PI / 2); m.position.set(q.x, 0.055, q.z); st.add(m); return m; });
  M.ramps.forEach((k) => { const q = at((k - 2 + n) % n), g = new T.BufferGeometry(), L = 2.6, w = half * 0.96, h = 0.85; g.setAttribute('position', new T.Float32BufferAttribute([0, 0.04, -w, 0, 0.04, w, L, h, -w, L, h, w, L, 0, -w, L, 0, w], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 6, 0, 0, 1.6, 6, 1.6, 0, 0, 6, 0], 2)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 0, 2, 4, 1, 5, 3]); g.computeVertexNormals(); const m = new T.Mesh(g, surface({ map: canvasTexture(64, 64, (c, W, H) => { c.fillStyle = '#f4c430'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b1e20'; c.beginPath(); c.moveTo(0, H); c.lineTo(W / 2, 0); c.lineTo(W, H); c.lineTo(W, H * 0.6); c.lineTo(W / 2, -H * 0.4); c.lineTo(0, H * 0.6); c.fill(); }, [1, 1]), side: T.DoubleSide })); m.position.set(q.x, 0, q.z); m.rotation.y = -q.a; m.castShadow = m.receiveShadow = true; st.add(m); });
  const qm = canvasTexture(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff8a2a'); g.addColorStop(0.5, '#ff4fa0'); g.addColorStop(1, '#6a5cff'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#fff'; c.font = '800 92px Baloo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', w / 2, h / 2 + 8); });
  const crates = M.boxes.map(([x, y]) => { const m = new T.Mesh(new T.BoxGeometry(0.95, 0.95, 0.95), surface({ map: qm, transparent: true, opacity: 0.92 }, { roughness: 0.15, envMapIntensity: 1 })); m.position.set(px(x), 0.95, pz(y)); m.castShadow = true; st.add(m); return m; });

  // roślinność tylko tam, gdzie nie przeszkadza
  const free = (x, z, m) => { for (let i = 0; i < n; i += 2) if (Math.hypot(px(t[i][0]) - x, pz(t[i][1]) - z) < half + m) return false; if (M.cut && M.cut.p.some((p) => Math.hypot(px(p[0]) - x, pz(p[1]) - z) < 2 + m)) return false; return true; };
  const A = [], B = [], C = [];
  for (let i = 0; i < 1500 && A.length + B.length < 210; i++) { const x = rnd(-90, 90), z = rnd(sea ? -36 : -62, 58); if (free(x, z, 2.6) && !(z < -34 && z > -52 && Math.abs(x) < 40)) (Math.random() < 0.55 ? A : B).push([x, 0, z, rnd(0.8, 1.4) * (Math.abs(x) > 64 || z < -38 ? 1.6 : 1), rnd(0, 6)]); }
  for (let i = 0; i < 900 && C.length < 90; i++) { const x = rnd(-64, 64), z = rnd(-36, 36); if (free(x, z, 1.9)) C.push([x, 0, z, rnd(0.8, 1.2), rnd(0, 6)]); }
  if (sea) st.add(many(palm(), matte, A), many(umbrella(), matte, B.slice(0, 40)));
  else if (snow) st.add(many(pine(), matte, A.concat(B)), many(snowman(), matte, C.slice(0, 26)));
  else { st.add(many(pine(), matte, A), many(oak(), matte, B), many(new Build().add(tube(0.02, 0.02, 0.4, 4), '#4e702e', { p: [0, 0.2, 0] }).add(ball(0.13, 7), '#ffffff', { p: [0, 0.42, 0], s: [1, 0.5, 1] }).add(ball(0.05, 6), '#e0b030', { p: [0, 0.48, 0] }).geo(), matte, C.map((q, i) => [...q, ['#ffd34d', '#ff8fc7', '#ffffff', '#ff7a5a'][i % 4]]), false)); if (!me) blades(st.scene, 9000, 66, 38, (x, z) => free(x, z, 1.7)); }
  // opony na zewnątrz ostrych zakrętów
  const tyres = [];
  for (let i = 0; i < n; i++) {
    const d = (k) => { const p = t[(i + k + n) % n], q = t[(i + k + 1 + n) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }, bend = Math.atan2(Math.sin(d(3) - d(-3)), Math.cos(d(3) - d(-3)));
    if (Math.abs(bend) < 0.62) continue;
    const s = bend > 0 ? -1 : 1, x = px(t[i][0]) - Math.sin(d(0)) * s * (half + 1.7), z = pz(t[i][1]) + Math.cos(d(0)) * s * (half + 1.7);
    if (free(x, z, 1.5)) tyres.push([x, 0, z, 1, 0, i % 2 ? '#ffffff' : '#ff5a3c']);
  }
  const ring = new T.TorusGeometry(0.3, 0.15, 7, 12);
  if (tyres.length) st.add(many(new Build().add(ring, '#ffffff', { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0] }).add(ring, '#777777', { p: [0, 0.45, 0], r: [Math.PI / 2, 0, 0] }).add(ring, '#ffffff', { p: [0, 0.74, 0], r: [Math.PI / 2, 0, 0] }).geo(), matte, tyres));
  const fans = [stand(st.scene, -20, -42, 0, 30), stand(st.scene, 16, -42, 0, 30)];

  // ślady opon
  const SK = 500, skid = new T.InstancedMesh(new T.PlaneGeometry(0.5, 0.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#14181b', transparent: true, opacity: 0.32, depthWrite: false }), SK), dummy = new T.Object3D();
  skid.frustumCulled = false; dummy.scale.setScalar(0); dummy.updateMatrix();
  for (let i = 0; i < SK; i++) skid.setMatrixAt(i, dummy.matrix);
  let sk = 0;
  dummy.scale.setScalar(1);
  st.add(skid);

  const karts = new Map(), pos = new T.Vector3(), look = new T.Vector3(), things = new Map(), V = (x, y, z) => new T.Vector3(x, y, z);
  let hist = [], info = view, party = 0, gone = [], cam = { mode: 'heli', id: null, t: 0 }, replay = null, best = null, last = 0;
  const emo = (e, id) => { const k = karts.get(id); if (!k || !FACES[e]) return; if (k.face) { k.o.parent.remove(k.face); k.face.material.map.dispose(); k.face.material.dispose(); } k.face = label(FACES[e], '#fff', 0.6); k.face.material.map.needsUpdate = true; st.add(k.face); k.ft = 1.4; };
  const get = (id) => { let k = karts.get(id); if (!k) { k = kart(id, id === me); k.o.rotation.order = 'YXZ'; st.add(k.o); if (id !== me) st.add(k.tag); karts.set(id, k); } return k; };
  /** Stan aut w chwili `at`, wygładzony między zdjęciami z silnika. */
  function sample(at) {
    let i = hist.length - 1; while (i > 0 && hist[i].t > at) i--;
    const a = hist[i], b = hist[Math.min(hist.length - 1, i + 1)], f = b === a ? 1 : Math.min(1, Math.max(0, (at - a.t) / (b.t - a.t)));
    return b.c.map((q) => { const p = a.c.find((x) => x[0] === q[0]) || q, g = Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 120 ? 1 : f, d = Math.atan2(Math.sin(q[3] - p[3]), Math.cos(q[3] - p[3])); return { id: q[0], x: px(p[1] + (q[1] - p[1]) * g), z: pz(p[2] + (q[2] - p[2]) * g), a: p[3] + d * g, s: q[4], fl: q[5], v: q[6] / S, y: (p[7] + (q[7] - p[7]) * g) / S }; });
  }
  function draw(c, dt, time, run) {
    const k = get(c.id), row = info.cars.find((q) => q.id === c.id), off = c.fl & 2, boost = c.fl & 4, spin = c.fl & 8, small = c.fl & 32;
    k.v += (c.v - k.v) * Math.min(1, dt * 8); k.roll += (c.s * Math.min(1, c.v / 8) - k.roll) * Math.min(1, dt * 7);
    k.spin = spin ? k.spin + dt * 13 : 0; k.k += ((small ? 0.5 : 1) - k.k) * Math.min(1, dt * 7);
    const bump = off && c.v > 2 ? Math.abs(Math.sin(time * 31 + c.x)) * 0.09 : Math.sin(time * 40 + c.x) * 0.006 * Math.min(1, c.v), vy = (c.y - (k.y || 0)) / Math.max(dt, 0.001); k.y = c.y;
    k.o.position.set(c.x, bump + c.y, c.z); k.o.scale.set(1.12 * k.k, 1.12 * k.k * (small ? 0.7 : 1), 1.12 * k.k);
    k.pitch = (k.pitch || 0) + ((c.y > 0.05 ? Math.max(-0.3, Math.min(0.35, vy * 0.035)) : boost ? 0.09 : c.fl & 1 ? -0.05 : 0) - (k.pitch || 0)) * Math.min(1, dt * 9);
    k.o.rotation.set(-k.roll * 0.07, -c.a - k.roll * 0.17 + k.spin, k.pitch);
    k.wheels.forEach((w, i) => { if (i < 2) w.rotation.y = -c.s * 0.5; w.m.rotation.z -= c.v * dt * 2.6; }); k.sw.rotation.z = c.s * 1.2;
    k.bub.visible = !!(c.fl & 16); if (k.bub.visible) k.bub.scale.setScalar(1 + Math.sin(time * 6) * 0.03);
    // kierowca
    const h = k.h; h.man.rate = 16; h.hips(-0.12).spine(0.12, -c.s * 0.1, k.roll * 0.22).look(-0.05, -k.roll * 0.55, k.roll * 0.1); h.leg(0, -1.35, 0.14, 0.62).leg(1, -1.35, 0.14, 0.62);
    if (spin || (row && row.time)) { for (const i of [0, 1]) h.arm(i, -2.7 + Math.sin(time * 11 + i * 2) * 0.35, 0.35, 0.4, 0, 0, 0.1); if (spin) h.look(-0.2, Math.sin(time * 16) * 0.6); } else if (c.y > 0.5) { h.arm(0, -2.6, 0.4, 0.3); h.reach(1, V(0.13, 0.62, 0.95), V(1, -0.6, 0)); h.look(-0.3, 0); } else for (const i of [0, 1]) { const g = c.s * 1.2 + (i ? 0 : Math.PI); h.reach(i, V(Math.cos(g) * 0.25, 0.6 - Math.sin(g) * 0.22 * (i ? 1 : 1), 1.0), V(i ? 1 : -1, -0.6, 0)); }
    const cs = Math.cos(c.a), sn = Math.sin(c.a), hard = c.y < 0.05 && ((Math.abs(c.s) > 0.75 && c.v > 11) || (c.fl & 1 && c.v > 5) || spin);
    for (const s of [-1, 1]) {
      const wx = c.x - cs * 0.95 - sn * 0.75 * s, wz = c.z - sn * 0.95 + cs * 0.75 * s;
      if (hard && !off && run) { dummy.position.set(wx, 0.058, wz); dummy.rotation.y = -c.a; dummy.updateMatrix(); skid.setMatrixAt(sk, dummy.matrix); sk = (sk + 1) % SK; skid.instanceMatrix.needsUpdate = true; }
      if (run && (hard || (off && c.v > 2)) && Math.random() < dt * 34) st.puffs.add(wx, 0.25, wz, { vx: rnd(-0.6, 0.6) - cs * 0.8, vy: rnd(0.5, 1.3), vz: rnd(-0.6, 0.6) - sn * 0.8, life: rnd(0.5, 1), size: 0.5, grow: 1.9, a: off ? 0.5 : 0.35, color: off ? (snow ? '#ffffff' : sea ? '#dcc391' : '#a58d60') : '#eef1f2' });
      if (boost && Math.random() < dt * 60) st.puffs.add(c.x - cs * 1.5 - sn * 0.22 * s, 0.5 + c.y, c.z - sn * 1.5 + cs * 0.22 * s, { vx: -cs * 3, vz: -sn * 3, vy: rnd(-0.3, 0.6), life: 0.3, size: 0.55, grow: -1, a: 0.95, color: Math.random() < 0.5 ? '#ffb020' : '#48c8ff' });
    }
    if (row && row.time && !k.won) { k.won = true; if (row.pos === 1) party = 3; st.puffs.confetti(px(t[0][0]), 4, pz(t[0][1]), row.pos === 1 ? 130 : 45, 3); }
    const far = Math.min(40, st.cam.position.distanceTo(k.o.position)), q = (me ? 0.028 : 0.02) * Math.max(9, far) + 0.08; k.tag.scale.set(k.tag.userData.k[0] * q, k.tag.userData.k[1] * q, 1); k.tag.position.set(c.x, 2.3 + c.y + q * 0.6, c.z); k.tag.visible = far < (me ? 32 : 60);
    if (k.face) { k.ft -= dt; k.face.position.set(c.x, 3 + c.y + (1.4 - k.ft) * 0.6, c.z); if (k.ft < 0) { st.scene.remove(k.face); k.face.material.map.dispose(); k.face.material.dispose(); k.face = null; } }
    return k;
  }
  /* Rzeczy na torze: banany i torty. */
  const banana = () => new Build().add(new T.TorusGeometry(0.26, 0.085, 8, 14, 2.4), '#ffd42a', { p: [0, 0.1, 0], r: [-1.2, 0, 0.4] }).add(new T.TorusGeometry(0.2, 0.07, 8, 12, 2.1), '#ffe36b', { p: [0.1, 0.1, 0.1], r: [-1.4, 0, 2.4] }).mesh(), cake = () => new Build().add(tube(0.42, 0.42, 0.3, 24), '#8a4f2d').add(tube(0.44, 0.43, 0.12, 24), '#fff0f4', { p: [0, 0.2, 0] }).add(ball(0.1, 10), '#e0243a', { p: [0, 0.34, 0] }).mesh();

  st.frame = (dt, time) => {
    if (!hist.length) return;
    const now = performance.now(), run = info.phase === 'run', live = sample(now - 60);
    if (replay) { replay.t += dt * 1000 * 0.45; if (replay.t > replay.end) { replay = null; cam.t = 0; } }
    const cars = replay ? sample(replay.t) : live;
    cars.forEach((c) => draw(c, dt, time, run));
    for (const [id, k] of karts) if (!cars.some((q) => q.id === id)) { st.scene.remove(k.o, k.tag); karts.delete(id); }
    const H = hist[hist.length - 1];
    H.o.forEach(([id, k, x, y]) => { let m = things.get(id); if (!m) { m = k === 'b' ? banana() : cake(); m.scale.setScalar(k === 'b' ? 1.5 : 1.25); m.position.set(px(x), 0, pz(y)); st.add(m); things.set(id, m); m.k = k; } m.position.lerp(V(px(x), k === 'b' ? 0.1 : 0.9, pz(y)), Math.min(1, dt * 20)); if (k === 't') m.rotation.set(Math.sin(time * 9) * 0.3, time * 9, 0); });
    for (const [id, m] of things) if (!H.o.some((q) => q[0] === id)) { if (m.k === 't') for (let i = 0; i < 26; i++) st.puffs.add(m.position.x, 0.9, m.position.z, { vx: rnd(-5, 5), vy: rnd(1, 7), vz: rnd(-5, 5), g: -13, life: rnd(0.5, 1.1), size: rnd(0.2, 0.45), a: 1, color: i % 3 ? '#fff0f4' : '#8a4f2d' }); st.scene.remove(m); m.geometry.dispose(); things.delete(id); }
    crates.forEach((m, i) => { const off = gone.indexOf(i) >= 0; m.visible = !off && m.position.distanceTo(st.cam.position) > 4; m.rotation.set(0.4, time * 1.6 + i, 0.3); m.position.y = 0.95 + Math.sin(time * 2.4 + i) * 0.12; });
    pads.forEach((m) => { m.material.color.setScalar(0.75 + Math.abs(Math.sin(time * 5)) * 0.45); });
    lamps.forEach((l, i) => l.material.color.set(run ? '#3dff7a' : Math.floor(time) > i + 1 ? '#ff3a20' : '#3a1512'));
    party = Math.max(0, party - dt); fans.forEach((q, i) => q(time + i, run ? 0.5 + party * 0.2 : 0.25));
    if (me) follow(cars, dt, time); else direct(cars, dt, time, run);
  };
  function follow(cars, dt, time) {
    const c = cars.find((q) => q.id === me) || cars[0]; if (!c) return;
    cam.a = cam.a === undefined ? c.a : cam.a + Math.atan2(Math.sin(c.a - cam.a), Math.cos(c.a - cam.a)) * Math.min(1, dt * 5.5);
    const tall = st.cam.aspect < 1, d = (tall ? 5.6 : 4.3) + Math.min(2, c.v * 0.05), cs = Math.cos(cam.a), sn = Math.sin(cam.a);
    pos.set(c.x - cs * d, 2.35 + c.y * 0.6 + (tall ? 0.8 : 0), c.z - sn * d); look.set(c.x + cs * 5, (tall ? -0.9 : 0.6) + c.y * 0.7, c.z + sn * 5);
    if (c.fl & 8) st.shake = 0.06;
    st.camera(pos, look, dt, 14); const f = (tall ? 74 : 58) + (c.fl & 4 ? 14 : 0) + c.v * 0.2; st.cam.fov += (f - st.cam.fov) * Math.min(1, dt * 5); st.cam.updateProjectionMatrix();
    st.light(c.x + cs * 9, c.z + sn * 9);
  }
  /* Reżyserka: co kilka sekund inne ujęcie, po ciekawym zdarzeniu cięcie albo powtórka. */
  function cutTo(id, mode, c) { cam = { mode, id, t: 0, side: Math.random() < 0.5 ? -1 : 1, len: rnd(4.5, 7) }; st.ready = false; if (mode === 'tor' && c) { let b = 0, m = 1e9; t.forEach((p, i) => { const q = Math.hypot(px(p[0]) - c.x, pz(p[1]) - c.z); if (q < m) { m = q; b = i; } }); const q = at((b + 13) % n, cam.side * (half + 2.6)); cam.p = V(q.x, 1.5, q.z); } }
  function direct(cars, dt, time, run) {
    cam.t += dt;
    if (info.phase === 'ready') { const q = Math.min(1, time / 4.6), e = q * q * (3 - 2 * q), g = at(n - 6), a = -1.2 + e * 2.6; pos.set(g.x * e + Math.cos(a) * (60 - 48 * e), 46 - 41 * e, g.z * e + Math.sin(a) * (52 - 41 * e)); look.set(g.x * e, 0.8, g.z * e); st.camera(pos, look, dt, 20); st.light(look.x, look.z); st.cam.fov = 44; st.cam.updateProjectionMatrix(); return; }
    const going = cars.filter((c) => { const r = info.cars.find((q) => q.id === c.id); return r && !r.time; }), ids = (going.length ? going : cars).map((c) => c.id);
    if (!replay && (cam.t > (cam.len || 0) || !cars.some((c) => c.id === cam.id))) { // blisko siebie jest ciekawiej
      let c = null, m = 1e9; going.forEach((p) => { const d = Math.min(...going.filter((q) => q !== p).map((q) => Math.hypot(q.x - p.x, q.z - p.z)), 60) + (p.id === cam.id ? 14 : 0) + rnd(0, 9); if (d < m) { m = d; c = p; } });
      c = c || cars.find((q) => q.id === ids[0]); if (!c) return; cutTo(c.id, ['tor', 'za', 'gora', 'przod', 'tor'][Math.floor(Math.random() * 5)], c);
    }
    const c = cars.find((q) => q.id === cam.id) || cars[0], cs = Math.cos(c.a), sn = Math.sin(c.a);
    let sp = 4, fov = 44;
    if (cam.mode === 'tor') { pos.copy(cam.p); look.set(c.x, 0.8 + c.y, c.z); sp = 9; const d = pos.distanceTo(look); fov = Math.max(14, Math.min(60, 560 / d)); if (d > 34 && cam.t > 2 && !replay) cam.t = 99; } else if (cam.mode === 'gora') { pos.set(c.x - cs * 9 + 5, 13, c.z - sn * 9 + 9); look.set(c.x + cs * 5, 0, c.z + sn * 5); sp = 3; } else if (cam.mode === 'przod') { pos.set(c.x + cs * 6.5 - sn * 2.2 * cam.side, 1.9 + c.y, c.z + sn * 6.5 + cs * 2.2 * cam.side); look.set(c.x - cs * 2, 0.9 + c.y, c.z - sn * 2); sp = 7; } else { pos.set(c.x - cs * 7 - sn * 1.6 * cam.side, 2.7 + c.y * 0.5, c.z - sn * 7 + cs * 1.6 * cam.side); look.set(c.x + cs * 4, 0.9 + c.y, c.z + sn * 4); sp = 6; }
    st.camera(pos, look, dt, sp); st.cam.fov += (fov - st.cam.fov) * (cam.t < 0.05 ? 1 : Math.min(1, dt * 5)); st.cam.updateProjectionMatrix(); st.light(c.x, c.z);
  }
  function event([e, id, x], now) {
    emo(e, id);
    if (e === 'item') for (let i = 0; i < 6; i++) { const k = karts.get(id); if (k) st.puffs.add(k.o.position.x, 1.4, k.o.position.z, { vx: rnd(-2, 2), vy: rnd(1, 3), vz: rnd(-2, 2), life: 0.5, size: 0.5, a: 0.8, color: '#fff3b0' }); }
    if (e === 'item' && x === 'piorun') st.shake = 0.3;
    if (me) { if (id === me && (e === 'land' || e === 'bump')) st.shake = 0.08; return; }
    const w = { cake: 3, slip: 2.5, flat: 3, jump: 1, meta: 0 }[e];
    if (w && now - last > 9000 && !replay && (!best || w > best.w)) best = { w, id, t: now };
    if (!replay && !best && (e === 'jump' || e === 'pass' || e === 'boost') && cam.t > 2.6 && Math.random() < 0.6) { const c = sample(now).find((q) => q.id === id); if (c) cutTo(id, e === 'jump' ? 'przod' : e === 'boost' ? 'za' : 'gora', c); }
  }
  return {
    rt(d) {
      const now = performance.now(); hist.push({ t: now, c: d.c, o: d.o }); while (hist.length > 2 && hist[1].t < now - 6500) hist.shift();
      gone = d.b; for (const e of d.e) event(e, now);
      if (best && now - best.t > 1100) { const s = Math.max(hist[0].t, best.t - 1300), c = sample(s).find((q) => q.id === best.id); replay = { t: s, end: best.t + 900, id: best.id }; if (c) cutTo(best.id, 'tor', c); if (c && cam.p) { const c2 = sample(best.t).find((q) => q.id === best.id); let a = c2.a; cam.p.set(c2.x + Math.cos(a) * 5.5 - Math.sin(a) * 4 * cam.side, 1.7, c2.z + Math.sin(a) * 5.5 + Math.cos(a) * 4 * cam.side); } last = now; best = null; }
    },
    view(v) { info = v; }, get replay() { return replay && replay.id; }, get cars() { return hist.length ? hist[hist.length - 1].c : []; }, get star() { return cam.id; }, stage: st,
  };
}
