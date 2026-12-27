import { T, Stage, Build, matte, paint, ball, box, tube, soft, canvasTexture, label, surface, rnd } from './swiat.js';
import { GLYPHS } from './znaki.js';

const V = (x, y, z) => new T.Vector3(x, y, z), own = (m) => { m.userData.own = true; return m; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const PC = ['#e9d8b0', '#8fd0ee', '#3f8fd6', '#f6a6b8', '#e8553c'], PT = ['', 'L×2', 'L×3', 'S×2', 'S×3'], TOP = 0.36;

/** Bryła litery z konturów czcionki: środek w zerze, wysokość wersalika h, grubość d. */
function solid(ch, h, d) {
  const [w, s] = GLYPHS[ch], k = h / 620, p = new T.ShapePath(); s.replace(/([mlqc])([^mlqc]*)/g, (_, c, a) => { const n = a.split(' ').map((v) => v * k); if (c === 'm') p.moveTo(...n); else if (c === 'l') p.lineTo(...n); else if (c === 'q') p.quadraticCurveTo(...n); else p.bezierCurveTo(...n); });
  const b = d * 0.28, g = new T.ExtrudeGeometry(p.toShapes(), { depth: d - b, bevelSize: b * 0.45, bevelThickness: b, bevelSegments: 2, curveSegments: 4 }); g.translate(-w * k / 2, -h / 2, 0); g.deleteAttribute('uv'); return g;
}
const CACHE = {};
/** Klocek z wypukłą literą i punktami. Leży płasko, czyta się go z góry. Bez litery: gładki tył. */
function tile(l, v) {
  const key = l + v; if (CACHE[key]) return CACHE[key]; const b = new Build(), up = -Math.PI / 2, joker = l !== l.toLowerCase(), ch = l.toUpperCase(); b.add(soft(0.93, 0.93, 0.34, 0.12), joker ? '#f5a592' : '#e3bd7c', { p: [0, 0.18, 0], r: [up, 0, 0] });
  if (l === '*') b.add(new T.TorusGeometry(0.2, 0.06, 8, 24), '#e8553c', { p: [0, TOP, 0], r: [up, 0, 0] }).add(ball(0.1), '#ffc233', { p: [0, TOP, 0] });
  else if (GLYPHS[ch]) { b.add(solid(ch, 0.5, 0.17), joker ? '#e8553c' : '#17414a', { p: [v ? -0.05 : 0, TOP - 0.02, 0.02], r: [up, 0, 0] }); if (v) b.add(solid(String(v), 0.17, 0.07), '#b0562f', { p: [0.32, TOP - 0.02, 0.32], r: [up, 0, 0] }); }
  const g = b.geo(); g.userData = { keep: true }; return (CACHE[key] = g);
}
const eyesGeo = () => { const b = new Build(); for (const s of [-1, 1]) b.add(ball(0.13, 14), '#ffffff', { p: [s * 0.14, 0, 0] }).add(ball(0.065, 10), '#10262b', { p: [s * 0.13, 0.05, 0.09] }); return b.geo(); };

function room(st) {
  const wood = (c, w, h, a, bb, n) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const y = rnd(0, h); c.strokeStyle = bb; c.globalAlpha = rnd(0.05, 0.3); c.lineWidth = rnd(1, 5); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rnd(-14, 14), w * 0.7, y + rnd(-14, 14), w, y + rnd(-6, 6)); c.stroke(); } c.globalAlpha = 1; };
  const t = own(new T.Mesh(new T.PlaneGeometry(90, 70), surface({ map: canvasTexture(1024, 1024, (c, w, h) => { wood(c, w, h, '#5d3b26', '#2f1b10', 220); c.fillStyle = 'rgba(25,12,6,.55)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * 256, w, 4); }, [5, 4]) }))); t.rotation.x = -Math.PI / 2; t.position.y = -0.55; t.receiveShadow = true; st.add(t);
  const b = new Build().add(soft(15, 15, 0.5, 0.3), '#1f5a55', { p: [0, -0.27, 0], r: [-Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) b.add(soft(15, 0.5, 0.55, 0.12), '#c98d4a', { p: [0, 0.05, s * 7.05] }).add(soft(0.55, 0.5, 13.7, 0.12), '#c98d4a', { p: [s * 7.05, 0.05, 0] });
  for (let i = -6.5; i <= 6.5; i++) b.add(box(13.1, 0.1, 0.05), '#fff3d9', { p: [0, 0.03, i] }).add(box(0.05, 0.1, 13.1), '#fff3d9', { p: [i, 0.03, 0] });
  // Kubek z herbatą, ciastka i ołówek: stół ma wyglądać na zajęty.
  b.add(tube(1.15, 0.95, 2.1, 28), '#ff6b4a', { p: [-10.3, 0.5, -4.6] }).add(tube(1.0, 1.0, 0.06, 28), '#8a4a1c', { p: [-10.3, 1.56, -4.6] }).add(new T.TorusGeometry(0.6, 0.16, 8, 20), '#ff6b4a', { p: [-11.6, 0.55, -4.6] }); b.add(tube(1.9, 1.5, 0.2, 32), '#f4f0e6', { p: [10.4, -0.42, -4.8] }); for (let i = 0; i < 5; i++) { const a = i * 1.3, x = 10.4 + Math.cos(a) * 0.8, z = -4.8 + Math.sin(a) * 0.8; b.add(tube(0.7, 0.72, 0.22, 20), '#d99a4e', { p: [x, -0.2 + i * 0.08, z], r: [0.1, 0, 0.12 * (i % 2 ? 1 : -1)] }); for (let j = 0; j < 5; j++) b.add(ball(0.09, 6), '#4a2817', { p: [x + rnd(-0.4, 0.4), -0.06 + i * 0.08, z + rnd(-0.4, 0.4)] }); }
  b.add(tube(0.14, 0.14, 4.6, 6), '#ffc233', { p: [-9.8, -0.4, 4.2], r: [Math.PI / 2, 0, 0.5] }); st.add(b.mesh(matte));
}

export function letters(host) {
  const st = new Stage(host, { fov: 32, area: 14, near: 90, far: 220, sun: [-0.55, 1, 0.35], ground: '#8a6a4a' }), men = new Map(), spare = []; room(st);
  const eyes = eyesGeo(), bagM = new T.Mesh(new Build().add(ball(1, 24), '#7a3fb0', { s: [1.25, 1.05, 1.15] }).add(tube(0.42, 0.62, 0.7, 18), '#7a3fb0', { p: [0, 1.15, 0] }).add(new T.TorusGeometry(0.48, 0.1, 8, 20), '#ffc233', { p: [0, 1.0, 0], r: [Math.PI / 2, 0, 0] }).geo(), matte); bagM.castShadow = true; bagM.position.set(-10.2, 0.4, 0.4); st.add(bagM);
  let v = null, floor = null, ghosts = [], rack = [], rackKey = '', seen = -1, act = null, tag = null, junk = [], plates = [], T0 = 0;
  const X = (q) => q % v.N - (v.N - 1) / 2, Z = (q) => Math.floor(q / v.N) - (v.N - 1) / 2, VAL = {}, mesh = (l, val) => { const m = new T.Mesh(tile(l, val), paint); m.castShadow = m.receiveShadow = true; st.scene.add(m); return m; }, off = (m) => st.scene.remove(m), val = (l) => VAL[l] || 0;
  function ground() { floor = own(new T.Mesh(new T.PlaneGeometry(13, 13), surface({ map: canvasTexture(1664, 1664, (c) => { v.prem.forEach((p, i) => { const x = i % 13 * 128, y = Math.floor(i / 13) * 128, mid = i === 84; c.fillStyle = mid ? '#f6a6b8' : PC[p]; c.fillRect(x, y, 128, 128); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, y, 128, 14); c.textAlign = 'center'; c.fillStyle = p === 1 || p === 3 || mid ? '#17414a' : '#fff'; c.font = (mid ? '800 86px' : '800 46px') + ' Baloo, sans-serif'; if (mid || p) c.fillText(mid ? '★' : PT[p], x + 64, y + (mid ? 94 : 82)); }); }) }))); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; floor.receiveShadow = true; st.add(floor); }
  function eye(m) { const e = new T.Mesh(eyes, paint); e.position.set(0, 0.4, -0.42); e.scale.setScalar(0.001); m.add(e); m.eye = e; }
  function play(L, live) { // nowe słowo: klocki wskakują po kolei, potem całe słowo robi falę
    plates.forEach((p) => { off(p); p.geometry.dispose(); p.material.dispose(); }); plates = []; for (const m of men.values()) if (m.eye) { m.remove(m.eye); m.eye = null; } if (tag) { off(tag); tag.material.map.dispose(); tag.material.dispose(); tag = null; }
    if (!L || !L.c.length) { act = null; return; } act = { t: 0, L, live, down: L.c.length > 1 && L.c[1] - L.c[0] > 1, cx: L.c.reduce((a, q) => a + X(q), 0) / L.c.length, cz: L.c.reduce((a, q) => a + Z(q), 0) / L.c.length }; const col = L.id ? self.color(L.id) : '#cfd8da';
    L.c.forEach((q, i) => { const p = new T.Mesh(soft(1.02, 1.02, 0.12, 0.1), new T.MeshBasicMaterial({ color: col })); p.rotation.x = -Math.PI / 2; p.position.set(X(q), 0.08, Z(q)); st.scene.add(p); plates.push(p); const m = men.get(q); if (m && live) { eye(m); m.wave = i; } });
    if (live) { L.t.forEach(([q], i) => { const m = men.get(q); if (m) { const g = ghosts[i]; m.fly = { d: i * 0.16, x: g ? g.position.x : rnd(-3, 3), y: g ? g.position.y : 0.4, z: g ? g.position.z : 9 }; m.visible = !!g; } }); act.wait = 0.55 + L.t.length * 0.16; tag = label('+' + L.pts, '#ffc233', 1.15); tag.visible = false; tag.position.set(act.cx, 1, act.cz); st.scene.add(tag); }
  }
  function sync() {
    v.b.forEach((l, q) => { const m = men.get(q); if (m && m.l !== l) { off(m); men.delete(q); } if (l && !men.has(q)) { const n = mesh(l, val(l)); n.l = l; n.position.set(X(q), 0.05, Z(q)); men.set(q, n); } });
    if (v.ply < seen) seen = -1; const L = v.last; if ((L ? L.n : 0) !== seen) { const live = seen >= 0 && !!L; seen = L ? L.n : 0; if (live && L.fake) { junk.push(...L.fake.map(([q, l], i) => { const m = mesh(l, val(l)); m.position.set(X(q), 0.05, Z(q)); m.t = -0.9 - i * 0.12; m.v = [rnd(2, 6) * (X(q) < 0 ? -1 : 1), rnd(6, 9), rnd(2, 6)]; return m; })); play(null); } else play(L, live && L.t.length > 0); }
    ghosts.forEach(off); ghosts = v.ghost.map(([q, l]) => { const m = mesh(l, val(l)); m.position.set(X(q), 1, Z(q)); return m; });
    const list = v.rack || (v.phase === 'gra' ? Array(Math.max(0, 7 - v.ghost.length)).fill('') : []), k = list.join(','); if (k !== rackKey) { rackKey = k; rack.forEach(off); rack = list.map((l, i) => { const m = mesh(l, val(l)); m.position.set((i - (list.length - 1) / 2) * 1.12, 0.62, 8.05); m.rotation.x = v.rack ? 0.62 : -1.2; return m; }); }
  }
  st.frame = (dt, t) => {
    T0 = t; if (!v) { st.camera(V(0, 22, 14), V(0, 0, 0), dt); return; }
    ghosts.forEach((m, i) => { m.position.y = 0.75 + Math.sin(t * 4 + i * 0.7) * 0.12; m.rotation.z = Math.sin(t * 3 + i) * 0.06; }); rack.forEach((m, i) => { m.position.y = 0.55 + Math.abs(Math.sin(t * 1.8 + i * 0.5)) * 0.08; });
    const end = v.phase === 'koniec'; if (act) act.t += dt; for (const [q, m] of men) {
      let y = 0.05, s = 1, rx = 0; const f = m.fly; if (f) { const k = (act.t - f.d) / 0.5; if (k < 0) { if (m.visible) y = f.y; } else if (k < 1) { m.visible = true; const e = k * k * (3 - 2 * k); m.position.x = mix(f.x, X(q), e); m.position.z = mix(f.z, Z(q), e); y = mix(f.y, 0.05, e) + Math.sin(k * Math.PI) * 2.2; rx = (1 - e) * Math.PI * 2; } else { m.fly = null; m.visible = true; m.position.x = X(q); m.position.z = Z(q); m.hit = 0.35; for (let i = 0; i < 7; i++) st.puffs.add(X(q) + rnd(-0.5, 0.5), 0.2, Z(q) + rnd(-0.5, 0.5), { vx: rnd(-2, 2), vy: rnd(0.3, 1.5), vz: rnd(-2, 2), life: 0.5, size: 0.4, grow: 1, a: 0.55, color: '#fff3d9' }); } }
      if (m.hit > 0) { m.hit -= dt; s = 1 - Math.sin(clamp(m.hit / 0.35, 0, 1) * Math.PI) * 0.45; } else if (m.eye && act && act.live) { const k = act.t - act.wait - m.wave * 0.09; if (k > 0) { y += Math.abs(Math.sin(k * 5)) * 0.75 * Math.exp(-k * 0.55); rx = Math.sin(k * 5) * 0.12 * Math.exp(-k * 0.5); const open = clamp(k * 4, 0, 1) * (v.phase === 'pokaz' ? 1 : 0), blink = Math.sin(t * 2.3 + m.wave) > 0.97 ? 0.15 : 1; m.eye.scale.set(Math.max(0.001, open), Math.max(0.001, open), Math.max(0.001, open * blink)); m.eye.rotation.set(-0.7, 0, Math.sin(t * 3 + m.wave * 2) * 0.3); } } if (end) y += Math.max(0, Math.sin(t * 4 - Math.hypot(X(q), Z(q)) * 0.7)) * 0.9;
      m.position.y = y; m.scale.set(1 + (1 - s) * 0.35, s, 1 + (1 - s) * 0.35); m.rotation.x = rx;
    }
    if (act && act.live && act.t > act.wait) { if (!act.pop) { act.pop = 1; tag.visible = true; if (act.L.pts >= 28) { st.puffs.confetti(act.cx, 1, act.cz, 110, 2); st.shake = 0.25; } } const k = act.t - act.wait; tag.position.y = 1.1 + Math.min(1.3, k * 1.8); tag.position.x = act.cx + (act.down ? 2.4 : 0); tag.position.z = act.cz - (act.down ? 0 : 1.7); const g = Math.min(1, k * 5) * (1 + Math.sin(Math.min(1, k * 3) * Math.PI) * 0.35); tag.scale.set(tag.userData.k[0] * g, tag.userData.k[1] * g, 1); tag.visible = v.phase !== 'gra'; }
    junk = junk.filter((m) => { m.t += dt; if (m.t < 0) { m.rotation.z = Math.sin(m.t * 40) * 0.15; return true; } m.v[1] -= 16 * dt; m.position.x += m.v[0] * dt; m.position.y += m.v[1] * dt; m.position.z += m.v[2] * dt; m.rotation.x += dt * 9; m.rotation.z += dt * 7; if (m.t < 2.2) return true; off(m); return false; });
    const bs = 0.7 + 0.5 * Math.min(1, v.bag / 90); bagM.scale.set(bs, bs * (v.bag ? 1 + Math.sin(t * 2) * 0.02 : 0.35), bs); if (Math.random() < dt * 5) st.puffs.add(-10.3 + rnd(-0.5, 0.5), 1.7, -4.6 + rnd(-0.4, 0.4), { vy: 0.9, vx: rnd(-0.1, 0.2), life: 2, size: 0.8, grow: 0.8, a: 0.16, color: '#ffffff' });
    // Przy nowym słowie kamera podjeżdża, potem wraca nad całą planszę.
    if (act && act.live && v.phase === 'pokaz') st.camera(V(act.cx * 0.75 + Math.sin(t * 0.5), 9.5, act.cz * 0.7 + 9.5), V(act.cx * 0.85, 0, act.cz * 0.85), dt, 2.6); else st.camera(V(Math.sin(t * 0.15) * 0.9, 23.6, 15.2), V(0, 0, 0.95), dt, 2);
  };
  return { view(n, vals) { v = n; Object.assign(VAL, vals); if (!floor) ground(); sync(); } };
}
