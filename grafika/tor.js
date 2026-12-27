import { T, Stage, Build, paint, matte, ball, box, tube, soft, canvasTexture, speckle, label, many, pine, oak, stand, ground, rnd } from './swiat.js';
import { head, colorOf, nameOf } from './postac.js';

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
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

function kart(id) {
  const o = new T.Group(), c = colorOf(id), dark = new T.Color(c).multiplyScalar(0.55).getStyle(), b = new Build();
  // przód auta to +x, tak jak kąt 0 w silniku
  b.add(soft(2.3, 0.22, 1.05, 0.09), '#26343a', { p: [0, 0.3, 0] });
  b.add(soft(0.9, 0.34, 0.62, 0.14), c, { p: [0.95, 0.46, 0], r: [0, 0, -0.16] }).add(soft(0.26, 0.2, 1.3, 0.08), c, { p: [1.36, 0.3, 0] }).add(box(0.5, 0.03, 0.2), '#fff3d9', { p: [0.95, 0.65, 0], r: [0, 0, -0.16] });
  for (const s of [-1, 1]) b.add(soft(1.05, 0.32, 0.34, 0.12), c, { p: [-0.05, 0.42, s * 0.62] }).add(ball(0.09, 10), '#fffbe0', { p: [1.47, 0.36, s * 0.42] }).add(ball(0.08, 10), '#ff3a20', { p: [-1.3, 0.5, s * 0.35] }).add(box(0.08, 0.42, 0.08), '#26343a', { p: [-1.18, 0.78, s * 0.4] }).add(tube(0.07, 0.09, 0.4, 10), '#cfd8dc', { p: [-1.2, 0.42, s * 0.2], r: [0, 0, 1.2] });
  b.add(soft(0.42, 0.07, 1.35, 0.03), c, { p: [-1.24, 1.02, 0], r: [0, 0, 0.18] });
  b.add(soft(0.5, 0.4, 0.62, 0.1), '#4a5a61', { p: [-0.88, 0.58, 0] }).add(soft(0.16, 0.7, 0.62, 0.07), dark, { p: [-0.52, 0.72, 0], r: [0, 0, 0.16] });
  b.add(new T.TorusGeometry(0.2, 0.035, 6, 16), '#16262b', { p: [0.42, 0.86, 0], r: [0, Math.PI / 2 - 0.5, 0] });
  b.add(new T.CapsuleGeometry(0.27, 0.28, 4, 12), c, { p: [-0.2, 0.82, 0] });
  for (const s of [-1, 1]) b.add(new T.CapsuleGeometry(0.075, 0.42, 4, 8), c, { p: [0.13, 0.9, s * 0.25], r: [0, s * 0.25, 1.4] });
  o.add(b.mesh());
  const h = head(id);
  h.scale.setScalar(0.88); h.position.set(-0.15, 1.52, 0); h.rotation.y = Math.PI / 2;
  o.add(h);
  const wg = new Build().add(tube(0.33, 0.33, 0.3, 18), '#1b2226', { r: [Math.PI / 2, 0, 0] }).add(tube(0.18, 0.18, 0.32, 12), '#e9eef0', { r: [Math.PI / 2, 0, 0] }).add(box(0.3, 0.06, 0.33), c).add(box(0.06, 0.3, 0.33), c).geo();
  const wheels = [[0.78, 0.68], [0.78, -0.68], [-0.82, 0.72], [-0.82, -0.72]].map(([x, z], i) => { const g = new T.Group(), m = new T.Mesh(wg, paint); m.castShadow = true; g.position.set(x, 0.33, z); g.add(m); g.m = m; if (i > 1) g.scale.setScalar(1.14); o.add(g); return g; });
  return { o, h, wheels, tag: label(nameOf(id), c, 1), roll: 0, v: 0, id };
}

export function race(host, view) {
  const st = new Stage(host, { fov: 36, near: 110, far: 240, sky: '#a9dcf2', area: 34, sun: [-0.55, 1, 0.35] }), t = view.track, half = view.half / S, n = t.length;
  st.add(ground('#57ab4c', ['#4c9c43', '#66ba58', '#6fc25e'], 420, 70));
  // pobocze, krawężniki, asfalt
  st.add(ribbon(t, -half - 1.5, half + 1.5, 0.012, canvasTexture(64, 64, (c, w, h) => speckle(c, w, h, '#d9c084', ['#c9ad6d', '#e6d19c'], 300, 4), [6, 1]), 3));
  const curb = canvasTexture(8, 64, (c, w, h) => { c.fillStyle = '#f7f3ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0331d'; c.fillRect(0, 0, w, h / 2); }, [1, 1]);
  st.add(ribbon(t, -half - 0.42, -half + 0.05, 0.05, curb, 2), ribbon(t, half - 0.05, half + 0.42, 0.05, curb, 2));
  st.add(ribbon(t, -half, half, 0.03, canvasTexture(256, 256, (c, w, h) => {
    speckle(c, w, h, '#4b545c', ['#3f474e', '#59636b', '#525c64'], 1500, 4);
    c.fillStyle = 'rgba(20,24,28,.16)'; c.fillRect(w * 0.2, 0, w * 0.16, h); c.fillRect(w * 0.64, 0, w * 0.16, h);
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

  // roślinność tylko tam, gdzie nie przeszkadza
  const free = (x, z, m) => { for (let i = 0; i < n; i += 2) if (Math.hypot(px(t[i][0]) - x, pz(t[i][1]) - z) < half + m) return false; return true; };
  const A = [], B = [], C = [];
  for (let i = 0; i < 700 && A.length + B.length < 170; i++) { const x = rnd(-62, 62), z = rnd(-44, 38); if (free(x, z, 2.4) && !(z < -23 && z > -33 && Math.abs(x) < 34)) (Math.random() < 0.5 ? A : B).push([x, 0, z, rnd(0.7, 1.25) * (Math.abs(x) > 40 || z < -25 ? 1.35 : 0.9), rnd(0, 6)]); }
  for (let i = 0; i < 260; i++) { const x = rnd(-44, 44), z = rnd(-26, 26); if (free(x, z, 1.7)) C.push([x, 0, z, rnd(0.6, 1.3), rnd(0, 6)]); }
  st.add(many(pine(), matte, A), many(oak(), matte, B));
  st.add(many(new Build().add(ball(0.16, 6), '#ffffff', { p: [0, 0.2, 0], s: [1, 0.6, 1] }).geo(), new T.MeshLambertMaterial({ vertexColors: true }), C.map((q, i) => [...q, ['#ffc233', '#ff8fc7', '#ffffff', '#ff6b4a'][i % 4]]), false));
  // opony na zewnątrz ostrych zakrętów
  const tyres = [];
  for (let i = 0; i < n; i++) {
    const d = (k) => { const p = t[(i + k + n) % n], q = t[(i + k + 1 + n) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }, bend = Math.atan2(Math.sin(d(3) - d(-3)), Math.cos(d(3) - d(-3)));
    if (Math.abs(bend) < 0.62) continue;
    const s = bend > 0 ? -1 : 1, x = px(t[i][0]) - Math.sin(d(0)) * s * (half + 1.9), z = pz(t[i][1]) + Math.cos(d(0)) * s * (half + 1.9);
    if (free(x, z, 1.5)) tyres.push([x, 0, z, 1, 0, i % 2 ? '#ffffff' : '#ff5a3c']);
  }
  const ring = new T.TorusGeometry(0.3, 0.15, 7, 12);
  if (tyres.length) st.add(many(new Build().add(ring, '#ffffff', { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0] }).add(ring, '#777777', { p: [0, 0.45, 0], r: [Math.PI / 2, 0, 0] }).add(ring, '#ffffff', { p: [0, 0.74, 0], r: [Math.PI / 2, 0, 0] }).geo(), new T.MeshLambertMaterial({ vertexColors: true }), tyres));
  const fans = [stand(st.scene, -20, -24.5, 0, 24), stand(st.scene, 14, -24.5, 0, 24)];

  // ślady opon
  const SK = 500, skid = new T.InstancedMesh(new T.PlaneGeometry(0.5, 0.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#14181b', transparent: true, opacity: 0.32, depthWrite: false }), SK), dummy = new T.Object3D();
  skid.frustumCulled = false; dummy.scale.setScalar(0); dummy.updateMatrix();
  for (let i = 0; i < SK; i++) skid.setMatrixAt(i, dummy.matrix);
  let sk = 0;
  dummy.scale.setScalar(1);
  st.add(skid);

  const karts = new Map(), pos = new T.Vector3(), look = new T.Vector3();
  let cars = [], from = [], at = 0, info = view, party = 0;
  const get = (id) => { let k = karts.get(id); if (!k) { k = kart(id); k.o.scale.setScalar(1.12); st.add(k.o, k.tag); karts.set(id, k); } return k; };

  st.frame = (dt, time) => {
    const f = Math.min(1, (performance.now() - at) / 36), run = info.phase === 'run';
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const q of cars) {
      const k = get(q[0]), p = from.find((x) => x[0] === q[0]) || q, jump = Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 80, g = jump ? 1 : f;
      let d = q[3] - p[3]; d = Math.atan2(Math.sin(d), Math.cos(d));
      const x = px(p[1] + (q[1] - p[1]) * g), z = pz(p[2] + (q[2] - p[2]) * g), a = p[3] + d * g, v = q[6] / S, turn = q[4], off = q[7];
      const row = info.cars.find((c) => c.id === q[0]);
      k.v += (v - k.v) * Math.min(1, dt * 8);
      k.roll += (turn * Math.min(1, v / 8) - k.roll) * Math.min(1, dt * 7);
      const bump = off && v > 2 ? Math.abs(Math.sin(time * 31 + x)) * 0.09 : Math.sin(time * 40 + x) * 0.008 * Math.min(1, v);
      k.o.position.set(x, bump, z);
      k.o.rotation.set(-k.roll * 0.09, -a - k.roll * 0.16, q[5] ? -0.035 : v > 9 ? 0.012 : 0, 'YXZ');
      k.h.rotation.set(0, Math.PI / 2 - k.roll * 0.55, k.roll * 0.12);
      k.wheels.forEach((w, i) => { if (i < 2) w.rotation.y = -turn * 0.55; w.m.rotation.z -= v * dt * 2.6; });
      k.tag.position.set(x, 2.95, z);
      const cs = Math.cos(a), sn = Math.sin(a), hard = Math.abs(turn) > 0.72 && v > 9.5 || (q[5] && v > 5);
      for (const s of [-1, 1]) {
        const wx = x - cs * 0.95 - sn * 0.75 * s, wz = z - sn * 0.95 + cs * 0.75 * s;
        if (hard && !off && run) { dummy.position.set(wx, 0.058, wz); dummy.rotation.y = -a; dummy.updateMatrix(); skid.setMatrixAt(sk, dummy.matrix); sk = (sk + 1) % SK; skid.instanceMatrix.needsUpdate = true; }
        if (run && (hard || (off && v > 2)) && Math.random() < dt * 34) st.puffs.add(wx, 0.25, wz, { vx: rnd(-0.6, 0.6) - cs * 0.8, vy: rnd(0.5, 1.3), vz: rnd(-0.6, 0.6) - sn * 0.8, life: rnd(0.5, 1), size: 0.5, grow: 1.9, a: off ? 0.55 : 0.42, color: off ? '#cdb277' : '#f2f5f6' });
      }
      if (row && row.time && !k.won) { k.won = true; if (row.pos === 1) { party = 3; st.shake = 0.25; } st.puffs.confetti(px(t[0][0]), 4, pz(t[0][1]), row.pos === 1 ? 130 : 45, 3); }
      if (!(row && row.time)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    }
    for (const [id, k] of karts) if (!cars.some((q) => q[0] === id)) { st.scene.remove(k.o, k.tag); karts.delete(id); }
    if (x0 > x1) { x0 = x1 = px(t[0][0]); z0 = z1 = pz(t[0][1]); }
    // Kamera obejmuje wszystkich, którzy jeszcze jadą.
    const el = 0.86, vf = Math.tan(18 * Math.PI / 180), hf = vf * st.cam.aspect, w = x1 - x0 + 19, h = (z1 - z0) * Math.sin(el) + 15;
    let D = Math.max(w / 2 / hf, h / 2 / vf, 27) + (z1 - z0) * 0.3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (info.phase === 'ready') { const q = Math.min(1, time / 3.4), e = q * q * (3 - 2 * q); D = 74 + (30 - 74) * e; cx *= e; cz *= e; }
    D = Math.min(D, 78);
    look.set(cx, 0, cz + 0.5); pos.set(cx + Math.sin(time * 0.13) * 1.5, Math.sin(el) * D, cz + Math.cos(el) * D);
    st.camera(pos, look, dt, info.phase === 'ready' ? 6 : 1.9);
    st.light(st.look.x, st.look.z);
    const far = st.cam.position.distanceTo(st.look);
    for (const k of karts.values()) { const s = far * 0.029; k.tag.scale.set(k.tag.userData.k[0] * s, k.tag.userData.k[1] * s, 1); k.tag.position.y = 2.2 + s * 0.8; }
    const left = info.phase === 'ready' ? Math.floor(time) : 9;
    lamps.forEach((l, i) => l.material.color.set(run ? '#3dff7a' : left > i + 1 ? '#ff3a20' : '#3a1512'));
    party = Math.max(0, party - dt);
    fans.forEach((q, i) => q(time + i, run ? 0.45 + party * 0.25 : 0.2));
  };
  return { rt(c) { from = cars; cars = c; at = performance.now(); }, view(v) { info = v; }, stage: st };
}
