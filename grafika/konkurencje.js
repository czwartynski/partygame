import { T, Build, matte, metal, paint, ball, box, tube, soft, canvasTexture, speckle, label, many, pine, oak, surface, fbm, hi, rnd } from './swiat.js';
import { colorOf, nameOf } from './postac.js';
import { span, Say, EV } from './stadion.js';

const V = (x, y, z) => new T.Vector3(x, y, z), row = (n, gap, i) => (i - (n - 1) / 2) * gap, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (a, b, k) => a + (b - a) * Math.min(1, k), mine = (m) => { m.userData.own = true; return m; };
const plane = (w, h, mat, x, y, z) => { const m = mine(new T.Mesh(new T.PlaneGeometry(w, h), mat)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; return m; };
const water = (w, h, x, y, z, c = '#1f86a0') => plane(w, h, hi() ? new T.MeshStandardMaterial({ color: c, roughness: 0.08, metalness: 0.15, envMapIntensity: 1.4 }) : new T.MeshPhongMaterial({ color: c, shininess: 100 }), x, y, z);
const soil = (a, b, rep) => surface({ map: canvasTexture(256, 256, (c, w, h) => { const im = c.createImageData(w, h), d = im.data, p = new T.Color(a), q = new T.Color(b); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, k = fbm(x / 32, y / 32, 5, 8); d[i] = 255 * Math.pow(ease(p.r, q.r, k), 0.4545); d[i + 1] = 255 * Math.pow(ease(p.g, q.g, k), 0.4545); d[i + 2] = 255 * Math.pow(ease(p.b, q.b, k), 0.4545); d[i + 3] = 255; } c.putImageData(im, 0, 0); }, rep) }, { roughness: 0.95 });
const planks = (b, x, y, z, w, d, n, c = ['#a9763f', '#b9854b', '#9c6a37']) => { for (let i = 0; i < n; i++) b.add(box(w / n - 0.03, 0.12, d), c[i % 3], { p: [x - w / 2 + (i + 0.5) * w / n, y, z] }); return b; };
const splash = (a, x, y, z, n = 36, col = ['#dff4fb', '#9fdcf0']) => { for (let i = 0; i < n; i++) a.st.puffs.add(x, y, z, { vx: rnd(-3.2, 3.2), vy: rnd(3, 9), vz: rnd(-3.2, 3.2), g: -14, life: rnd(0.6, 1.2), size: rnd(0.2, 0.5), a: 0.9, color: col[i % col.length] }); };
const q = (a, i) => (a.live && a.live.q && a.live.ev === a.v.ev ? a.live.q[i] : null);
const roll = (h, z) => { h.o.rotation.order = 'YXZ'; h.o.rotation.z = z; };
const across = (a, dt, x, w, y = 1.4, up = 0.34) => { const D = Math.max(11, w); a.st.camera(V(x + 1, y + D * up + 1, 2 + D), V(x, y, -0.5), dt, 3); };

/* ---------- olimpiada ---------- */
EV.curling = {
  /* Zamiast kamieni: czajnik, garnek bigosu, obrażony kot, tort i kaczka. */
  stone(i, c) {
    const b = new Build().add(tube(0.5, 0.5, 0.07, 28), c, { p: [0, 0.05, 0] }), M = Math.PI; i %= 5;
    if (i === 0) b.add(ball(0.42, 22), '#d8351f', { p: [0, 0.4, 0], s: [1, 0.85, 1] }).add(tube(0.2, 0.24, 0.07, 18), '#b3261a', { p: [0, 0.74, 0] }).add(ball(0.07, 10), '#16191b', { p: [0, 0.82, 0] }).add(tube(0.05, 0.1, 0.5, 10), '#d8351f', { p: [0.48, 0.48, 0], r: [0, 0, -0.8] }).add(new T.TorusGeometry(0.36, 0.035, 8, 20, M), '#16191b', { p: [0, 0.68, 0] });
    else if (i === 1) { b.add(tube(0.42, 0.4, 0.5, 24), '#c3ccd0', { p: [0, 0.32, 0] }).add(tube(0.38, 0.38, 0.03, 22), '#8a4a22', { p: [0, 0.57, 0] }); for (const s of [-1, 1]) b.add(new T.TorusGeometry(0.1, 0.03, 8, 14), '#16191b', { p: [0, 0.44, s * 0.47] }); for (let k = 0; k < 9; k++) b.add(ball(0.07, 8), k % 3 ? '#b5652f' : '#d9c27a', { p: [Math.cos(k * 2.4) * 0.26 * (k % 2 + 0.4), 0.6, Math.sin(k * 2.4) * 0.26 * (k % 2 + 0.4)] }); }
    else if (i === 2) { b.add(soft(0.9, 0.2, 0.8, 0.09), c, { p: [0, 0.16, 0] }).add(ball(0.3, 18), '#e08a35', { p: [-0.08, 0.45, 0], s: [1.15, 0.95, 0.9] }).add(ball(0.21, 16), '#e08a35', { p: [0.24, 0.76, 0] }).add(tube(0.045, 0.06, 0.5, 8), '#c9722a', { p: [-0.42, 0.6, 0], r: [0, 0, 0.35] }); for (const s of [-1, 1]) b.add(new T.ConeGeometry(0.075, 0.16, 6), '#c9722a', { p: [0.22, 0.96, s * 0.11] }).add(ball(0.04, 8), '#d8f27a', { p: [0.42, 0.79, s * 0.08] }).add(box(0.03, 0.025, 0.11), '#3a2412', { p: [0.42, 0.85, s * 0.08], r: [s * 0.5, 0, 0] }); }
    else if (i === 3) { b.add(tube(0.42, 0.42, 0.26, 26), '#ffb3cf', { p: [0, 0.22, 0] }).add(tube(0.3, 0.3, 0.22, 24), '#fff3d9', { p: [0, 0.46, 0] }).add(ball(0.08, 10), '#d8351f', { p: [0, 0.62, 0] }); for (let k = 0; k < 10; k++) b.add(ball(0.065, 8), '#ffffff', { p: [Math.cos(k * 0.628) * 0.37, 0.37, Math.sin(k * 0.628) * 0.37] }); }
    else b.add(ball(0.4, 20), '#ffd23a', { p: [0, 0.36, 0], s: [1.15, 0.85, 0.95] }).add(ball(0.24, 18), '#ffd23a', { p: [0.24, 0.78, 0] }).add(soft(0.24, 0.06, 0.2, 0.03), '#ff8a1f', { p: [0.5, 0.74, 0] }).add(ball(0.035, 8), '#16191b', { p: [0.42, 0.86, 0.12] }).add(ball(0.035, 8), '#16191b', { p: [0.42, 0.86, -0.12] }).add(new T.ConeGeometry(0.14, 0.3, 8), '#ffd23a', { p: [-0.46, 0.52, 0], r: [0, 0, 0.8] });
    return b.mesh(hi() ? paint : matte);
  },
  make(a) {
    a.X = (x) => -18.5 + x; const ice = canvasTexture(1024, 256, (c, w, h) => { c.fillStyle = '#e8f3f8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(160,200,220,${Math.random() * 0.25})`; c.fillRect(Math.random() * w, Math.random() * h, rnd(6, 60), 1); } });
    const m = plane(43, 11.4, hi() ? new T.MeshStandardMaterial({ map: ice, roughness: 0.12, metalness: 0.05, envMapIntensity: 0.8 }) : new T.MeshPhongMaterial({ map: ice, shininess: 90 }), 2.6, 0.03, 0.6); a.g.add(m);
    const b = new Build(); for (const [r, c, y] of [[4, '#2468b0', 0.036], [2.8, '#f4f8fa', 0.04], [1.6, '#d0301c', 0.044], [0.7, '#ffffff', 0.048]]) b.add(tube(r, r, 0.01, 48), c, { p: [a.X(34), y, 0.6] });
    for (const z of [-5.3, 6.5]) b.add(soft(43.6, 0.36, 0.4, 0.1), z < 0 ? '#c8402c' : '#2468b0', { p: [2.6, 0.18, z] }); b.add(box(0.08, 0.02, 11), '#d0301c', { p: [a.X(4), 0.045, 0.6] }); for (let i = 0; i < 26; i++) b.add(ball(rnd(0.6, 1.2), 10), i % 2 ? '#ffffff' : '#e9f4fa', { p: [a.X(39.6 + rnd(0, 1.4)), 0.15, -5 + i * 0.45], s: [1, 0.9, 1] }); a.g.add(b.mesh());
    a.b = a.seats.map((s) => { const o = this.stone(a.seats.indexOf(s) + (a.v.no || 0), colorOf(s.id)), br = new Build().add(tube(0.025, 0.025, 1.7, 8), '#f0e6cc', { p: [0, 0.85, 0] }).add(soft(0.42, 0.1, 0.2, 0.04), colorOf(s.id), { p: [0, 0.03, 0] }).mesh(); a.g.add(o, br); return { o, br, x: 0, z: 0, say: new Say(a.g, 0, 1.6, 0, 0.6) }; });
  },
  tick(a, dt, t) {
    let sum = 0, n = 0;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], l = q(a, i); if (!l) return; const k = Math.min(1, dt * 14), jump = Math.abs(l[0] - p.x) > 6; const ox = p.x; p.x = jump ? l[0] : ease(p.x, l[0], k); p.z = jump ? l[1] : ease(p.z, l[1], k); const v = jump ? 0 : (p.x - ox) / Math.max(dt, 0.001);
      p.o.position.set(a.X(p.x), l[2] ? -1 : 0.03, 0.6 + p.z); p.o.rotation.y += v * dt * 0.25; if (l[2] && !p.gone) splash(a, a.X(38.5), 0.4, 0.6 + p.z, 60, ['#ffffff', '#e4f3fa']); p.gone = l[2]; const bump = a.b.some((k2, j) => j < i && !l[2] && Math.hypot(k2.x - p.x, k2.z - p.z) < 1.05); if (bump && !p.bump && v > 0.4) { a.st.shake = 0.12; splash(a, a.X(p.x), 0.5, 0.6 + p.z, 14, ['#ffffff', '#ffc233']); } p.bump = bump; if (!l[2]) { sum += p.x; n++; }
      const aim = a.v.sig === 'aim', slide = a.v.sig === 'slide'; h.man.hip = null;
      if (aim) { h.o.position.set(a.X(p.x) - 0.95, 0.03, 0.6 + p.z - 0.15); h.o.rotation.y = Math.PI / 2; h.free(); h.lean(0.95).look(-0.7, 0).leg(0, -1.5, 0.1, 1.9).leg(1, 0.35, 0.1, 1.0); h.grab(0, V(a.X(p.x) - 0.12, 0.46, 0.6 + p.z), V(0, 1, -1)); h.arm(1, -0.4, 0.9, 0.3); p.br.visible = false; } else {
        const gx = a.X(p.x) + 0.25, gz = 0.6 + p.z + 1.2; h.o.position.x = ease(h.o.position.x, gx, dt * 7); h.o.position.z = ease(h.o.position.z, gz, dt * 7); h.o.rotation.y = Math.PI * 0.86;
        const w = l[3] || 0, sw = Math.sin(t * 24 + i) * 0.3 * Math.min(1, w * 2), H = V(h.o.position.x + 0.3 + sw, 0.06, h.o.position.z - 0.95);
        if (slide && w > 0.75 && !(p.slip > 0) && Math.random() < dt * 0.35) p.slip = 1.3; p.slip = Math.max(0, (p.slip || 0) - dt);
        if (slide && p.slip > 0) { h.flop(t); p.br.visible = true; p.br.position.set(h.o.position.x + 0.8, 0.9, h.o.position.z); p.br.rotation.x += dt * 13; if (Math.random() < dt * 30) a.st.puffs.add(h.o.position.x, 0.2, h.o.position.z, { vx: rnd(-2, 2), vy: rnd(1, 3), vz: rnd(-1, 1), g: -6, life: 0.6, size: 0.25, a: 0.9, color: '#ffffff' }); }
        else if (slide) { h.run(p.x * 1.5, 0.3 + Math.min(0.5, v / 12)); h.lean(0.5).look(0, 0.3); h.grab(0, V(H.x, 0.95, H.z + 0.62)); h.grab(1, V(H.x, 1.25, H.z + 0.8)); p.br.visible = !l[2]; p.br.position.copy(H); p.br.rotation.x = 0.55; if (w > 0.3 && Math.random() < dt * 20) a.st.puffs.add(H.x, 0.1, H.z, { vy: 1, vx: rnd(-1, 1), life: 0.4, size: 0.2, grow: 0.8, a: 0.6, color: '#ffffff' }); } else { p.br.visible = false; if (s.d && s.d.got >= 7) h.cheer(t); else if (s.d && s.d.got === 0) h.sad(t); else h.stand(t); }
      }
      p.say.x = a.X(p.x); p.say.z = 0.6 + p.z; const T1 = a.v.sig === 'shown' && s.d ? '+' + s.d.got : ''; p.say.set(T1, s.d && s.d.got ? '#ffc233' : '#ff8a6e');
    });
    const c = n ? a.X(sum / n) : 0; a.cx = ease(a.cx === undefined ? c : a.cx, a.v.sig === 'shown' ? a.X(33) : c + 3, dt * 2.5); across(a, dt, a.cx, a.v.sig === 'aim' ? 13 : 14.5, 0.8, 0.5);
  },
};

EV.armata = {
  wait: true, // budujemy dopiero, gdy znane są dane konkurencji
  make(a) {
    const n = a.seats.length; a.k = 0.52; a.gap = Math.min(2.4, 13 / n); a.X = (d) => -20 + d * a.k; const X = a.X(a.v.x.far), D = n * a.gap + 2, b = new Build();
    a.g.add(water(3.4, D - 0.4, X, 0.42, 0)); for (const s of [-1, 1]) b.add(soft(0.5, 0.7, D + 0.4, 0.18), s > 0 ? '#ff6b4a' : '#ffc233', { p: [X + s * 1.9, 0.33, 0] }).add(soft(3.9, 0.7, 0.5, 0.18), '#5bb8ff', { p: [X, 0.33, s * D / 2] });
    for (let d = 10; d <= 80; d += 10) { b.add(box(0.07, 0.02, D + 2), '#f2f7e8', { p: [a.X(d), 0.03, 0] }); const l = label(d + ' m', '#fff3d9', 0.55); l.position.set(a.X(d), 0.4, D / 2 + 1.6); a.g.add(l); }
    a.b = a.seats.map((s, i) => { const z = row(n, a.gap, i), o = new T.Group(), tubeM = new Build().add(new T.LatheGeometry([[0.0, -0.7], [0.5, -0.65], [0.56, -0.3], [0.5, 0.2], [0.46, 1.5], [0.56, 1.55], [0.56, 1.8], [0.42, 1.8], [0.4, 1.0]].map((p) => new T.Vector2(p[0], p[1])), 26), '#2f3a40').add(new T.TorusGeometry(0.53, 0.05, 8, 26), colorOf(s.id), { p: [0, 0.3, 0], r: [Math.PI / 2, 0, 0] }).mesh(paint); o.add(tubeM); o.position.set(-20, 0.85, z); a.g.add(o);
      for (const k of [-1, 1]) b.add(new T.TorusGeometry(0.5, 0.08, 8, 24), '#6b4427', { p: [-20.1, 0.56, z + k * 0.62] }).add(tube(0.06, 0.06, 0.95, 6), '#6b4427', { p: [-20.1, 0.56, z + k * 0.62], r: [0, 0, 0.78] }).add(tube(0.06, 0.06, 0.95, 6), '#6b4427', { p: [-20.1, 0.56, z + k * 0.62], r: [0, 0, -0.78] });
      return { o, z, n: 0, f: null, say: new Say(a.g, 0, 1.8, z, 0.6), an: 0.8 }; });
    a.g.add(b.mesh()); a.cx = -16;
  },
  tick(a, dt, t) {
    let go = null;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], F = s.d ? s.d.fly : [];
      if (p.n < F.length) { p.f = { r: F[p.n], t: 0 }; p.n = F.length; p.an = p.f.r[0]; a.st.shake = 0.25; for (let k = 0; k < 26; k++) a.st.puffs.add(-19.3, 1.8, p.z, { vx: rnd(1, 7), vy: rnd(0, 5), vz: rnd(-1.5, 1.5), life: rnd(0.5, 1.4), size: 0.5, grow: 2, a: 0.6, color: k % 3 ? '#e9ecee' : '#ffb347' }); }
      p.o.rotation.z = ease(p.o.rotation.z, p.an - Math.PI / 2, dt * 14); h.o.rotation.order = 'YXZ'; h.o.rotation.y = Math.PI / 2;
      const f = p.f;
      if (!f) { h.o.position.set(-21.9, 0, p.z + 0.3); h.o.rotation.x = 0; if (s.end) h.cheer(t); else { h.stand(t); h.arm(0, -1.2, 0.2, 0.5, 0, 0, 0.4); } p.say.set(F.length ? '' + F.reduce((k, r) => k + r[3], 0) + ' pkt' : ''); p.say.x = -21.9; p.say.y = 3.5; return; }
      f.t += dt; const e = Math.min(1, f.t / 2.1), X = a.X(f.r[2]), top = Math.max(1.6, f.r[2] * Math.tan(f.r[0]) / 4 * a.k), in1 = Math.abs(f.r[2] - a.v.x.far) < 3.2;
      const x = -19 + (X + 19) * e, y = 1.6 * (1 - e) + Math.sin(e * Math.PI) * top;
      if (e < 1) { go = V(x, y, p.z); h.o.position.set(x, y - 0.6, p.z); h.o.rotation.x = 0.4 + e * 2 + (f.r[3] < 4 ? e * 5 : 0); h.free(); h.man.rate = 25; h.man.hip = 1.1; for (const k of [0, 1]) h.arm(k, -2.4 + Math.sin(t * 19 + k * 2) * 0.7, 0.5, 0.4).leg(k, Math.sin(t * 17 + k * 3) * 0.7, 0.2, 0.6); if (Math.random() < dt * 30) a.st.puffs.add(x, y, p.z, { life: 0.8, size: 0.35, a: 0.4 }); } else {
        h.o.rotation.x = 0; if (!f.hit) { f.hit = true; a.st.shake = 0.15; if (in1) splash(a, X, 0.5, p.z, 60); else splash(a, X, 0.2, p.z, 24, ['#7a5232', '#58ad4d']); p.say.set('+' + f.r[3], f.r[3] ? '#ffc233' : '#ff8a6e'); p.say.x = X; p.say.y = 2.2; }
        go = V(X, 1, p.z); h.o.position.set(X, in1 ? -1.05 : 0, p.z); if (in1) { h.free(); for (const k of [0, 1]) h.arm(k, -2.6 + Math.sin(t * 8 + k * 3) * 0.3, 0.4, 0.3); } else h.flop(t); if (f.t > 3.2) p.f = null;
      }
    });
    a.cx = ease(a.cx, go ? go.x : -16, dt * 2.2); across(a, dt, a.cx + 1, go ? 17 : 15, go ? 2.2 + go.y * 0.25 : 2.2, 0.3);
  },
};

EV.linoskok = {
  make(a) {
    const n = a.seats.length; a.gap = Math.min(2.6, 14 / n); const D = n * a.gap + 3, b = new Build(); a.Y = 3.4; a.X = (v) => -13 + v * 0.26;
    a.g.add(water(27, D, 0, 0.32, 0)); for (const s of [-1, 1]) { b.add(soft(28, 0.6, 0.6, 0.2), '#dfe7ea', { p: [0, 0.28, s * D / 2] }).add(soft(0.6, 0.6, D, 0.2), '#dfe7ea', { p: [s * 13.7, 0.28, 0] }); planks(b, s * 14.6, a.Y - 0.08, 0, 3.2, D - 1, 8); for (const z of [-1, 1]) b.add(tube(0.14, 0.17, a.Y, 10), '#7d4d29', { p: [s * 14.6, a.Y / 2, z * (D / 2 - 0.9)] }); }
    a.b = a.seats.map((s, i) => { const z = row(n, a.gap, i); b.add(tube(0.045, 0.045, 26.4, 8), '#c9a566', { p: [0, a.Y - 0.05, z], r: [0, 0, Math.PI / 2] }); const pole = new Build().add(tube(0.03, 0.03, 4, 8), '#f4f1e6', { r: [0, 0, Math.PI / 2] }).add(ball(0.09, 10), colorOf(s.id), { p: [2, 0, 0] }).add(ball(0.09, 10), colorOf(s.id), { p: [-2, 0, 0] }).mesh(); const h = a.hero(s.id); h.o.add(pole); return { z, pole, x: 0, b: 0, fall: 0 }; }); a.g.add(b.mesh()); a.cx = -12;
  },
  tick(a, dt, t) {
    let lo = 99, top = -99;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], l = q(a, i) || [0, 0, 0], ox = p.x; p.x = a.val(i); p.b = ease(p.b, l[0], dt * 12); const x = a.X(p.x) - 0.8 + (s.end ? 1.6 : 0), v = Math.max(0, p.x - ox) / Math.max(dt, 0.001);
      h.o.rotation.y = Math.PI / 2; lo = Math.min(lo, x); top = Math.max(top, x); h.man.hip = null;
      if (l[1]) { p.fall = Math.min(1, p.fall + dt * 2.4); if (!p.wet && p.fall > 0.75) { p.wet = 1; splash(a, p.lx || x, 0.4, p.z + 0.7 * Math.sign(p.b || 1), 50); } h.o.position.set(p.lx || x, a.Y * (1 - p.fall * p.fall) - 1.0 * p.fall, p.z + p.fall * 0.7 * Math.sign(p.b || 1)); roll(h, 0); h.free(); for (const k of [0, 1]) h.arm(k, -2.5 + Math.sin(t * 13 + k * 2) * 0.5, 0.5, 0.4); p.pole.visible = false; return; }
      p.fall = 0; p.wet = 0; p.lx = x; h.o.position.set(x, a.Y, p.z); roll(h, p.b * 0.55); p.pole.visible = !s.end;
      if (s.end) { roll(h, 0); h.cheer(t); return; }
      p.ph = (p.ph || 0) + v * dt * 1.4; const w = Math.sin(p.ph); h.free(); h.man.rate = 18; h.lean(0.08, 0, -p.b * 0.35).look(0.15, 0, -p.b * 0.3).leg(0, w * 0.42, 0.0, 0.25 + Math.max(0, -w) * 0.3).leg(1, -w * 0.42, 0.0, 0.25 + Math.max(0, w) * 0.3);
      const P = V(0, 1.38, 0.5), an = -p.b * 0.5; p.pole.position.copy(P); p.pole.rotation.z = an; for (const k of [0, 1]) h.reach(k, P.clone().add(V((k ? 1 : -1) * 0.42 * Math.cos(an), (k ? 1 : -1) * 0.42 * Math.sin(an), 0)), V(k ? 1 : -1, -1, -0.3));
    });
    a.cx = ease(a.cx, clamp((lo + top) / 2 + 1, -12, 12), dt * 2); across(a, dt, a.cx, Math.max(12, top - lo + 7), 3.4, 0.26);
  },
};

EV.windsurfing = {
  own: true,
  make(a) {
    const n = a.seats.length; a.gap = Math.min(3.4, 19 / n); a.X = (v) => -30 + v * 0.6; a.g.add(water(420, 300, 0, 0, 0, '#17778f')); const b = new Build();
    for (let i = -34; i <= 40; i += 6) for (const s of [-1, 1]) b.add(ball(0.35, 12), i % 12 ? '#ff6b4a' : '#fff3d9', { p: [i, 0.1, s * (n * a.gap / 2 + 1.4)] }); b.add(soft(9, 0.8, n * a.gap + 10, 0.4), '#e2c890', { p: [36, -0.1, 0] }); for (const s of [-1, 1]) b.add(tube(0.14, 0.14, 4.4, 10), '#ffffff', { p: [30.5, 2.2, s * (n * a.gap / 2 + 1)] }); b.add(box(0.3, 0.9, n * a.gap + 2), '#ff6b4a', { p: [30.5, 4.2, 0] }); a.g.add(b.mesh());
    a.flag = new T.Group(); a.flag.add(new Build().add(tube(0.08, 0.1, 5, 10), '#ffffff', { p: [0, 2.5, 0] }).add(soft(2.2, 0.6, 1.4, 0.3), '#d8351f', { p: [0, 0.1, 0] }).mesh()); a.cloth = new T.Group(); a.cloth.position.y = 4.3; const cl = new Build(); for (let i = 0; i < 5; i++) cl.add(tube(0.5 - i * 0.07, 0.57 - i * 0.07, 0.62, 16), i % 2 ? '#ffffff' : '#ff4a2e', { p: [0, 0, 0.45 + i * 0.6], r: [-Math.PI / 2, 0, 0] }); a.cloth.add(cl.mesh()); a.flag.add(a.cloth); a.g.add(a.flag);
    a.b = a.seats.map((s, i) => {
      const o = new T.Group(), sail = new T.Group(), h = a.hero(s.id); o.add(new Build().add(soft(3.6, 0.14, 0.8, 0.07), '#fff3d9', { p: [0.2, 0.12, 0] }).add(soft(3.4, 0.05, 0.3, 0.02), colorOf(s.id), { p: [0.2, 0.2, 0] }).mesh());
      const g = new T.BufferGeometry(), pts = [], idx = []; for (let j = 0; j <= 8; j++) for (let k = 0; k <= 6; k++) { const u = j / 8, w = k / 6, L = 2.2 * Math.sin(Math.PI * (0.16 + u * 0.82)) * (1 - u * 0.25); pts.push(Math.sin(w * Math.PI) * 0.28 * (1 - u * 0.5), 0.75 + u * 3.6, w * L); if (j < 8 && k < 6) { const c = j * 7 + k; idx.push(c, c + 7, c + 1, c + 1, c + 7, c + 8); } } g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = mine(new T.Mesh(g, new T.MeshLambertMaterial({ color: colorOf(s.id), side: T.DoubleSide, transparent: true, opacity: 0.62, depthWrite: false }))); m.castShadow = true; sail.add(m, new Build().add(tube(0.045, 0.05, 4.3, 8), '#24303a', { p: [0, 2.2, 0] }).add(tube(0.035, 0.035, 1.9, 8), '#24303a', { p: [0.2, 1.5, 0.95], r: [Math.PI / 2, 0, 0] }).mesh()); sail.position.x = 0.35; o.add(sail);
      const gull = new Build().add(ball(0.24, 12), '#ffffff', { s: [1, 0.85, 1.6] }).add(ball(0.15, 10), '#ffffff', { p: [0, 0.22, 0.32] }).add(new T.ConeGeometry(0.05, 0.2, 6), '#f0a020', { p: [0, 0.2, 0.53], r: [Math.PI / 2, 0, 0] }).add(soft(0.9, 0.04, 0.3, 0.02), '#8d979c', { p: [0, 0.08, -0.05] }).add(ball(0.03, 6), '#16191b', { p: [0.1, 0.27, 0.42] }).add(ball(0.03, 6), '#16191b', { p: [-0.1, 0.27, 0.42] }).mesh(); gull.position.set(0, 4.55, 0.2); gull.visible = false; sail.add(gull);
      o.position.z = row(n, a.gap, i); a.g.add(o); h.o.position.set(0, 0, 0); o.add(h.o); return { o, sail, gull, an: 0, fall: 0 };
    }); a.cx = -22;
  },
  tick(a, dt, t) {
    const w = q(a, 0) || 0; a.wd = ease(a.wd || 0, w, dt * 10); a.cloth.rotation.y = Math.PI / 2 + a.wd * 1.2; a.cloth.rotation.x = Math.sin(t * 7) * 0.05; let lo = 99, top = -99;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], l = q(a, i + 1) || [0, 0, 0, 0], x = a.X(a.val(i)); p.o.position.x = x + (s.end ? 1 : 0); p.o.position.y = Math.sin(t * 2 + i) * 0.07; p.o.rotation.z = Math.sin(t * 1.7 + i * 2) * 0.03; p.an = ease(p.an, l[0], dt * 12); lo = Math.min(lo, x); top = Math.max(top, x);
      p.fall = ease(p.fall, l[1] ? 1 : 0, dt * 5); p.sail.rotation.set(0, Math.PI * 1.5 + p.an * 1.2, 0); p.sail.rotation.z = p.fall * 1.45; p.gull.visible = !!l[2]; if (l[2]) { p.gull.rotation.y = Math.sin(t * 3) * 0.5; p.gull.position.y = 4.55 + Math.abs(Math.sin(t * 9)) * 0.08; }
      if (l[1]) { if (!p.wet) { p.wet = 1; splash(a, x, 0.2, p.o.position.z + 0.8, 44); } h.o.position.set(-0.4, -1.3, 1.1); h.o.rotation.y = 0; h.free(); for (const k of [0, 1]) h.arm(k, -2.6 + Math.sin(t * 9 + k * 3) * 0.4, 0.5, 0.3); return; } p.wet = 0;
      h.o.position.set(-0.55, 0.2, 0.32); h.o.rotation.y = Math.PI / 2; if (s.end) { h.cheer(t); return; } h.free(); const B = p.sail.localToWorld(V(0.22, 1.5, 0.55)), C = p.sail.localToWorld(V(0.22, 1.5, 1.05)); h.lean(-0.12, 0, 0).leg(0, -0.35, 0.18, 0.5).leg(1, 0.15, 0.18, 0.4).look(-0.1, a.wd * 0.4); h.o.updateWorldMatrix(true, false);
      for (const [k, P] of [[0, C], [1, B]]) { const L = h.o.worldToLocal(P.clone()), d = L.clone().sub(V(k ? 0.35 : -0.35, 1.75, 0)); if (d.length() > 1.05) L.sub(d.setLength(d.length() - 1.05)); h.reach(k, L); }
      if (l[3] > 2 && Math.random() < dt * 14) a.st.puffs.add(x - 1.6, 0.15, p.o.position.z, { vx: -1.5, vy: rnd(0.6, 1.8), vz: rnd(-1, 1), g: -4, life: 0.6, size: 0.35, grow: 0.8, a: 0.7, color: '#ffffff' });
    });
    a.cx = ease(a.cx, (lo + top) / 2 + 2, dt * 2.4); a.flag.position.set(a.cx + 1, 0, -(a.seats.length * a.gap / 2 + 3.4)); across(a, dt, a.cx, Math.max(14, top - lo + 9), 2.2, 0.36);
  },
};

EV.sumo = {
  make(a) {
    a.R = 6.2; a.g.add(new Build().add(tube(7.4, 7.9, 0.9, 48), '#b08a55', { p: [0, 0.45, 0] }).mesh(matte)); a.mat = mine(new T.Mesh(tube(1, 1, 0.12, 48), soil('#e6cf9b', '#c9a869', [2, 2]))); a.mat.position.y = 0.92; a.mat.receiveShadow = true; a.rope = mine(new T.Mesh(new T.TorusGeometry(1, 0.025, 8, 60).rotateX(Math.PI / 2), surface({ color: '#f0e2b8' }))); a.rope.position.y = 0.99; a.g.add(a.mat, a.rope);
    a.b = a.seats.map((s) => { const h = a.hero(s.id), b = new Build().add(new T.TorusGeometry(0.3, 0.085, 8, 24), '#20262a', { p: [0, 1.17, 0], r: [Math.PI / 2, 0, 0], s: [1.35, 1.2, 1] }).mesh(); h.o.add(b); h.man.g.scale.multiply(V(1.5, 1, 1.65)); return { x: 0, z: 0, f: 0, out: 0 }; });
  },
  tick(a, dt, t) {
    a.R = ease(a.R, q(a, 0) || 6.2, dt * 5); a.mat.scale.set(a.R, 1, a.R); a.rope.scale.set(a.R, 3.4, a.R);
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], l = q(a, i + 1); if (!l) return; const k = Math.min(1, dt * 16), v = Math.hypot(l[0] - p.x, l[1] - p.z);
      if (l[4]) { p.out += dt; const d = Math.hypot(p.x, p.z) || 1, e = Math.min(1, p.out * 1.9), r = d + e * 2.8; if (!p.boom && e >= 1) { p.boom = 1; a.st.shake = 0.25; splash(a, p.x / d * r, 0.2, p.z / d * r, 20, ['#d9c08a', '#8a6a3e']); } h.o.position.set(p.x / d * r, 1 * (1 - e * e) + Math.sin(e * 3.14) * 0.9, p.z / d * r); h.flop(t); return; }
      p.x = ease(p.x, l[0], k); p.z = ease(p.z, l[1], k); p.f += Math.atan2(Math.sin(l[2] - p.f), Math.cos(l[2] - p.f)) * k; h.o.position.set(p.x, 0.98, p.z); h.o.rotation.y = Math.PI / 2 - p.f; p.ph = (p.ph || 0) + v * 9;
      const w = Math.sin(p.ph + t * 3), up = l[3] ? 1 : 0; h.free(); h.man.rate = 20; h.lean(0.35 + up * 0.35).look(-0.3 - up * 0.3, 0); for (const j of [0, 1]) { const u = j ? w : -w; h.leg(j, -0.55 - u * 0.28, 0.5, 0.9 + u * 0.2, 0.4).arm(j, up ? -1.5 : -0.75 - u * 0.15, up ? 0.1 : 0.45, up ? 0.15 : 1.1, 0, up ? -1 : 0, 0.1); }
      if (up && Math.random() < dt * 30) a.st.puffs.add(p.x, 1.1, p.z, { vy: 0.6, vx: rnd(-1, 1), vz: rnd(-1, 1), life: 0.5, size: 0.4, grow: 1, a: 0.5, color: '#e6d3a6' });
      if (a.closing) h.cheer(t);
    });
    a.st.camera(V(Math.sin(t * 0.15) * 3, 10.5, 15.5), V(0, 0.9, 0.4), dt);
  },
};

EV.karate = {
  make(a) {
    const n = a.seats.length, b = new Build(); a.gap = Math.min(3.8, 26 / n); planks(b, 0, 0.02, 0.6, n * a.gap + 2, 6, Math.round(n * 3.5), ['#c7603f', '#b9543b', '#c7603f']);
    a.b = a.seats.map((s, i) => { const x = row(n, a.gap, i), h = a.hero(s.id); h.o.position.set(x, 0.08, 0.1); h.o.rotation.y = 0; for (const k of [-1, 1]) b.add(soft(0.34, 0.62, 0.6, 0.05), '#8d979c', { p: [x + k * 0.62, 0.38, 1.15] }); h.o.add(new Build().add(new T.TorusGeometry(0.24, 0.035, 6, 20), '#16191b', { p: [0, 1.26, 0], r: [Math.PI / 2, 0, 0], s: [1, 1.05, 1.6] }).mesh()); return { x, n: 0, bits: [], w: 0, say: new Say(a.g, x, 0.35, 2.3, 0.6) }; });
    a.g.add(b.mesh()); a.b.forEach((p) => this.stack(a, p));
  },
  stack(a, p) { p.bits.forEach((m) => { a.g.remove(m); m.geometry.dispose(); }); p.bits = Array.from({ length: 10 }, (_, k) => { const m = new Build().add(box(1.45, 0.062, 0.44), k % 2 ? '#d8b27a' : '#c99d60').mesh(); m.position.set(p.x, 0.73 + k * 0.075, 1.15); a.g.add(m); return m; }); p.half = []; },
  tick(a, dt, t) {
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], H = s.d ? s.d.hits : [];
      if (p.n < H.length) { p.k = H[p.n++]; p.w = 1.55; p.did = false; }
      p.w = Math.max(0, p.w - dt); const c = 1.55 - p.w, y = 0.73 + 0.075 * 10;
      if (p.w > 0 && c > 0.22 && !p.did) { p.did = true; a.st.shake = 0.05 + p.k * 0.02; for (let k = 0; k < p.k; k++) { const m = p.bits[9 - k]; m.visible = false; for (const d of [-1, 1]) { const f = new Build().add(box(0.7, 0.062, 0.44), '#d8b27a').mesh(); f.position.set(p.x + d * 0.36, m.position.y, 1.15); a.g.add(f); p.half.push({ f, d, vx: d * rnd(0.6, 2.4), vy: rnd(-1, 2.5), vz: rnd(-0.5, 2) }); } } for (let k = 0; k < p.k * 4; k++) a.st.puffs.add(p.x, y, 1.15, { vx: rnd(-3, 3), vy: rnd(1, 5), vz: rnd(-1, 3), g: -10, life: 0.7, size: 0.16, a: 1, color: '#e9cf9c' }); p.say.set(p.k ? p.k + (p.k === 10 ? '! Mistrzostwo' : '') : 'AUĆ!', p.k ? '#ffc233' : '#ff8a6e'); }
      for (const o of p.half) { o.vy -= 9 * dt; o.f.position.x += o.vx * dt; o.f.position.y = Math.max(0.12, o.f.position.y + o.vy * dt); o.f.position.z += o.vz * dt; if (o.f.position.y > 0.13) o.f.rotation.z -= o.d * dt * 5; else { o.vx *= 0.9; o.vz *= 0.9; } }
      if (p.did && p.w <= 0 && !p.clean) { p.clean = true; if (H.length < 3) { p.half.forEach((o) => { a.g.remove(o.f); o.f.geometry.dispose(); }); this.stack(a, p); p.say.set(''); } } if (p.w > 0) p.clean = false;
      if (s.end) { if (s.d && H.reduce((x, z) => x + z, 0) > 8) h.cheer(t); else h.sad(t); return; }
      h.free(); h.man.rate = 26; const up = p.w > 0 && c < 0.2, dn = p.w > 0 && c >= 0.2 && c < 0.55, ow = p.w > 0 && c >= 0.55 && !p.k; h.leg(0, -0.35, 0.3, 0.55).leg(1, -0.35, 0.3, 0.55);
      if (ow) { h.lean(0.2).look(-0.4, Math.sin(t * 25) * 0.4); h.jump(Math.abs(Math.sin(t * 14)) * 0.25); h.reach(0, V(-0.05, 1.7, 0.5)); h.reach(1, V(0.05, 1.7, 0.45)); } else if (dn) { h.lean(0.62).look(-0.1, 0); h.grab(0, V(p.x, y - 0.075 * (p.k || 0) * 0.5 + 0.05, 1.12), V(-1, 0.4, 0)); h.arm(1, 0.5, 0.2, 1.7, 0, 0, 1); } else { h.lean(up ? -0.1 : 0.12 + Math.sin(t * 2 + i) * 0.03).look(0.2, 0); h.arm(0, up ? -2.9 : -2.1 + Math.sin(t * 2 + i) * 0.1, 0.15, up ? 0.5 : 1.1, 0, 0, 0); h.arm(1, -0.9, 0.1, 1.2, 0, 0, 0); }
    });
    const w = a.seats.length * a.gap; a.st.camera(V(Math.sin(t * 0.25), 3.6, Math.max(9.5, w * 0.72 + 4)), V(0, 1.25, 0.4), dt);
  },
};

EV.poduszki = {
  make(a) {
    const n = a.seats.length, L = n * 2.4 + 5, b = new Build(); a.Y = 2.3; a.L = L; a.g.add(plane(L + 6, 8, soil('#4a3220', '#7a5636', [5, 2]), 0, 0.25, 0)); for (const s of [-1, 1]) b.add(soft(L + 7, 0.55, 0.6, 0.2), '#a4683a', { p: [0, 0.24, s * 4.2] }).add(soft(0.6, 0.55, 8.6, 0.2), '#a4683a', { p: [s * (L / 2 + 3.2), 0.24, 0] }).add(tube(0.26, 0.3, a.Y, 12), '#7d4d29', { p: [s * (L / 2 - 0.6), a.Y / 2 - 0.2, 0] });
    b.add(tube(0.24, 0.24, L, 18), '#c08a4e', { p: [0, a.Y - 0.24, 0], r: [0, 0, Math.PI / 2] }); a.g.add(b.mesh());
    a.b = a.seats.map((s) => { const m = new Build().add(soft(0.55, 0.85, 0.26, 0.12), '#fbfbf6').add(soft(0.57, 0.1, 0.27, 0.05), colorOf(s.id)).mesh(); a.g.add(m); return { m, x: 0, b: 0, f: 1, sw: 0, w: 0, hit: 0, ow: 0, out: 0 }; });
  },
  tick(a, dt, t) {
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], l = q(a, i); if (!l) return; const k = Math.min(1, dt * 13); p.x = ease(p.x, l[0], p.x ? k : 1); p.b = ease(p.b, l[1], k); p.f = l[2];
      if (l[3] > p.sw) { p.sw = l[3]; p.w = 0.42; } if (l[4] > p.hit) { p.hit = l[4]; p.ow = 0.4; for (let j = 0; j < 14; j++) a.st.puffs.add(p.x, a.Y + 1.7, 0, { vx: rnd(-2, 2), vy: rnd(0, 3), vz: rnd(-1, 2), g: -1.5, drag: 0.95, life: rnd(1, 2), size: -0.14, a: 1, color: '#ffffff' }); } p.w = Math.max(0, p.w - dt); p.ow = Math.max(0, p.ow - dt);
      if (l[5]) { p.out += dt; const e = Math.min(1, p.out * 2); p.sd = p.sd || (p.b > 0 ? 1 : -1); h.o.position.set(p.x, a.Y * (1 - e * e) + 0.15 * e, p.sd * e * 1.6); roll(h, 0); h.flop(t, 1); p.m.position.set(p.x + 0.8, 0.4, p.sd * 2); if (e >= 1 && !p.wet) { p.wet = 1; splash(a, p.x, 0.3, p.sd * 1.6, 60, ['#5b3f28', '#7a5636', '#3c2817']); } return; }
      h.o.position.set(p.x, a.Y, 0); h.o.rotation.y = p.f * Math.PI / 2 - 0.0; roll(h, -p.b * 0.6 * p.f); h.free(); h.man.rate = 24; const u = p.w > 0.2 ? 1 : 0; h.lean(0.1 + (p.ow > 0 ? -0.5 : 0) + (p.w > 0 && !u ? 0.35 : 0), p.w > 0 ? (u ? 0.6 : -0.7) : 0, p.b * 0.4 * p.f).look(0, 0, p.b * 0.3).leg(0, -0.4, 0.04, 0.45).leg(1, 0.3, 0.04, 0.35);
      const flap = Math.sin(t * 15) * Math.abs(p.b) * 0.6; h.arm(1, -0.6 + flap, 0.9 + Math.abs(p.b) * 0.5, 0.4); if (p.w > 0) h.arm(0, u ? -1.2 : -1.6, u ? 1.0 : -0.4, 0.3, 0, 0, 1); else h.arm(0, -1.5, 0.35 - flap * 0.4, 1.0, 0, 0, 1);
      h.o.updateWorldMatrix(true, false); const H = h.handAt(0); p.m.position.copy(H).add(V(p.f * (p.w > 0 ? 0.3 : 0.05), p.w > 0 && !u ? 0 : 0.35, 0)); p.m.rotation.set(0, 0, p.w > 0 ? -p.f * (u ? 0.4 : 1.5) : -p.f * 0.25);
    });
    a.st.camera(V(Math.sin(t * 0.2) * 2 + 2, 5.6, Math.max(11, a.L * 0.72 + 3)), V(0, 2.5, 0), dt);
  },
};

EV.sztafeta = {
  wait: true, // budujemy dopiero, gdy znane są dane konkurencji
  make(a) {
    const b = new Build(); a.L = 38; for (const s of [-1, 1]) { b.add(box(a.L + 4, 0.04, 2.3), s < 0 ? '#c0573d' : '#3f78a8', { p: [0, 0.03, s * 1.9] }); for (let k = 0; k <= a.v.x.legs; k++) b.add(box(0.14, 0.03, 2.3), '#ffffff', { p: [-a.L / 2 + a.L * k / a.v.x.legs, 0.06, s * 1.9] }); } for (const s of [-1, 1]) b.add(tube(0.14, 0.14, 4, 10), '#fff3d9', { p: [a.L / 2, 2, s * 3.4] }); b.add(box(0.3, 0.8, 7), '#ff6b4a', { p: [a.L / 2, 4, 0] }); a.g.add(b.mesh());
    a.b = [0, 1].map(() => { const sp = new Build().add(tube(0.02, 0.02, 0.5, 6), '#d8d0c0', { p: [0, 0, 0.25], r: [Math.PI / 2, 0, 0] }).add(ball(0.12, 12), '#d8d0c0', { p: [0, 0, 0.58], s: [1, 0.35, 1.3] }).mesh(), eg = new Build().add(ball(0.12, 14), '#fff6e4', { s: [1, 1.3, 1] }).mesh(); a.g.add(sp, eg); return { sp, eg, p: 0, e: 0, eggs: 0, say: new Say(a.g, 0, 3.4, 0, 0.8) }; }); a.cx = -12;
  },
  tick(a, dt, t) {
    const L = a.v.x.legs, X = (u) => -a.L / 2 + a.L * u / L; let sum = 0;
    [0, 1].forEach((k) => {
      const l = q(a, k), p = a.b[k], z = k ? 1.9 : -1.9; if (!l) return; const u = l[0] + l[1], big = Math.abs(u - p.p) > 0.5, old = p.p; p.p = big ? u : ease(p.p, u, dt * 9); p.e = ease(p.e, l[2], dt * 12); const run = a.v.x.run[k], x = X(p.p), v = Math.max(0, p.p - old) / Math.max(dt, 0.001) * a.L / L; sum += x;
      a.seats.filter((s) => s.team === k).forEach((s) => {
        const h = a.hero(s.id), on = run[l[0]] === s.id, legs = run.map((id, i) => (id === s.id ? i : -1)).filter((i) => i >= 0), next = legs.find((i) => i > l[0]);
        if (on) { p.ph = (p.ph || 0) + v * dt * 1.35; h.o.position.set(x, 0.05, z); h.o.rotation.y = Math.PI / 2; if (l[6]) { h.cheer(t); return; } if (v > 0.5) h.run(p.ph, 0.45); else h.stand(t); h.lean(0.12, 0, -p.e * 0.25).look(0.25, 0); h.reach(0, V(-0.12, 1.55 + Math.abs(p.e) * 0.05, 0.75), V(-1, -0.6, 0)); h.arm(1, -0.3, 0.9, 0.5); h.o.updateWorldMatrix(true, false); const H = h.handAt(0); p.sp.position.copy(H).add(V(0.1, 0.05, 0)); p.sp.rotation.set(0, Math.PI / 2, 0); p.eg.position.copy(H).add(V(0.68, 0.17 - Math.abs(p.e) * 0.05, p.e * 0.13)); p.eg.rotation.x = p.e * 1.2; p.eg.visible = !l[4]; if (l[5] > p.eggs) { p.eggs = l[5]; a.st.shake = 0.06; for (let j = 0; j < 22; j++) a.st.puffs.add(H.x + 0.6, 0.2, z, { vx: rnd(-2, 2), vy: rnd(1, 4), vz: rnd(-2, 2), g: -10, life: 0.8, size: 0.2, a: 1, color: j % 2 ? '#ffc21a' : '#fffaf0' }); } if (l[4]) h.sad(t); } else {
          h.o.rotation.y = -Math.PI / 2; const at = next !== undefined ? X(next) + 1.3 : X(L) + 1.6 + legs[0] * 0.7; h.o.position.set(ease(h.o.position.x, at, dt * 4), 0.05, z + (next === l[0] + 1 && l[3] ? 0 : 0.5)); if (next === l[0] + 1 && l[3]) { h.stand(t); h.arm(0, -1.4, 0.1, 0.4); h.arm(1, -1.4, 0.1, 0.4); } else if (next === undefined) h.cheer(t); else h.stand(t);
        }
      });
      p.say.x = x; p.say.z = z; p.say.set(l[6] ? 'META!' : l[3] ? 'ZMIANA!' : l[4] ? 'PLASK!' : '', l[4] ? '#ff8a6e' : '#ffc233');
    });
    a.cx = ease(a.cx, clamp(sum / 2 + 1, -13, 14), dt * 2); const d = a.b ? Math.abs(X(a.b[0].p) - X(a.b[1].p)) : 0; across(a, dt, a.cx, Math.max(13, d + 9), 1.7, 0.3);
  },
};

/* ---------- refleks: studio z przyciskami, zadanie jest na tablicy nad sceną ---------- */
const studio = {
  make(a) {
    const n = a.seats.length, gap = Math.min(3.2, 24 / n), b = new Build(); a.gap = gap; b.add(soft(n * gap + 3, 0.3, 5, 0.1), '#33424a', { p: [0, 0.1, 0.8] });
    a.b = a.seats.map((s, i) => { const h = a.hero(s.id), x = row(n, gap, i), d = new Build().add(tube(0.3, 0.3, 0.16, 20), '#ff3a20').mesh(); h.o.position.set(x, 0.25, 0.92); h.o.rotation.y = 0; b.add(soft(1.25, 1.15, 0.7, 0.1), colorOf(s.id), { p: [x, 0.8, 1.85] }).add(box(1.0, 0.5, 0.02), '#10262b', { p: [x, 0.85, 2.21] }); d.position.set(x, 1.44, 1.85); a.g.add(d); return { d, w: 0, x, say: new Say(a.g, x, 0.85, 2.4, 0.42) }; }); a.g.add(b.mesh(paint));
  },
  tick(a, dt, t) {
    const sig = a.v.sig, num = a.v.ev === 'liczby';
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], hit = num ? Math.round(a.live ? a.live.v[i] : 0) : s.hit !== null ? 1 : 0; if (hit > (p.hit || 0)) p.w = 1; p.hit = hit; p.w = Math.max(0, p.w - dt * 3.5); p.d.position.y = 1.44 - (p.w > 0.6 ? 0.08 : 0);
      if (!num && sig === 'shown' && s.d) { if (s.d.ok) h.cheer(t); else h.sad(t); } else if (s.end) h.cheer(t); else { h.stand(t); h.man.rate = 25; h.lean(0.25 + p.w * 0.35).look(-0.4, 0); h.grab(0, V(p.x - 0.02, p.w > 0 || (hit && !num) ? 1.55 : 1.95 + Math.sin(t * 7 + i) * 0.04, 1.7), V(-1, 0.3, -0.4), null, null, 0.1); }
      p.say.set(num ? hit + '/12' : s.hit === null || sig === 'wait' ? '' : sig !== 'shown' ? '…' : s.d && s.d.ok ? (s.hit ? (s.hit / 1000).toFixed(2).replace('.', ',') + ' s' : 'OK') : 'pudło', !num && sig === 'shown' && s.d && !s.d.ok ? '#ff8a6e' : '#ffc233');
    });
    const w = a.seats.length * a.gap; a.st.camera(V(Math.sin(t * 0.25) * 0.6, 3.6, Math.max(13.5, w * 0.68 + 7)), V(0, num ? 2.2 : 3.4, 0), dt);
  },
};
EV.kolor = EV.kura = EV.policz = EV.liczby = studio;

/* ---------- przetrwanie ---------- */
EV.babajaga = {
  make(a) {
    const n = a.seats.length; a.gap = Math.min(1.7, 11 / n); a.X = (v) => -11 + v * 0.19; const D = n * a.gap + 2, b = new Build(); a.g.add(plane(26, D, soil('#cbb07a', '#a88a56', [8, 3]), -1, 0.03, 0)); b.add(box(0.3, 0.03, D), '#ffffff', { p: [-11, 0.05, 0] }).add(box(0.3, 0.03, D), '#e8331c', { p: [8, 0.05, 0] });
    b.add(tube(0.5, 0.8, 6, 10), '#4f3d2e', { p: [14.5, 3, -4] }); for (const [x, y, r] of [[1.2, 5, -0.8], [-1.2, 4.4, 0.9], [0.4, 6.2, -0.3]]) b.add(tube(0.08, 0.2, 2.6, 6), '#4f3d2e', { p: [14.5 + x, y, -4], r: [0, 0, r] }); a.g.add(b.mesh());
    const w = a.w = new T.Group(), c = new Build(); // Baba Jaga patrzy w +z swojego układu
    c.add(new T.ConeGeometry(1.55, 4.2, 20), '#3b2a52', { p: [0, 2.1, 0] }).add(new T.TorusGeometry(1.5, 0.1, 6, 24), '#ffc233', { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0] }).add(ball(0.85, 24), '#9cc46a', { p: [0, 4.5, 0], s: [1, 1.1, 1] }).add(new T.ConeGeometry(0.2, 0.95, 10), '#88b058', { p: [0, 4.4, 1.1], r: [Math.PI / 2 + 0.25, 0, 0] }).add(ball(0.09, 8), '#5c7a36', { p: [0.1, 4.45, 1.25] }).add(tube(1.5, 1.5, 0.08, 28), '#241a33', { p: [0, 5.15, 0] }).add(new T.ConeGeometry(0.85, 2.3, 18), '#241a33', { p: [0, 6.25, -0.15], r: [-0.14, 0, 0] }).add(new T.TorusGeometry(0.8, 0.09, 6, 22), '#ff6b4a', { p: [0, 5.3, 0], r: [Math.PI / 2, 0, 0] }).add(box(0.8, 0.09, 0.1), '#6b2320', { p: [0, 4.0, 0.76] }).add(box(0.12, 0.16, 0.08), '#fffbe0', { p: [0.15, 3.95, 0.82] });
    for (let i = 0; i < 16; i++) c.add(tube(0.03, 0.05, 1.5, 5), '#c9c4b4', { p: [Math.cos(i * 0.21 + 1.55 * 1.02 + 0.0) * 0.8, 4.4, Math.sin(i * 0.21 + 3.14) * 0.75], r: [Math.sin(i) * 0.15, 0, Math.cos(i) * 0.15] }); for (const s of [-1, 1]) c.add(tube(0.16, 0.24, 2, 10), '#3b2a52', { p: [s * 1.25, 3.0, 0.5], r: [-0.9, 0, s * 0.5] }).add(ball(0.2, 10), '#9cc46a', { p: [s * 1.6, 2.35, 1.25] }); c.add(tube(0.07, 0.07, 4.6, 8), '#8a5a35', { p: [1.65, 2.4, 1.3] }).add(new T.ConeGeometry(0.4, 1.1, 12), '#d9b36c', { p: [1.65, 0.55, 1.3] });
    w.add(c.mesh()); a.eyes = [-1, 1].map((s) => { const m = mine(new T.Mesh(ball(0.17, 14), new T.MeshBasicMaterial({ color: '#fff7b0' }))); m.position.set(s * 0.33, 4.75, 0.74); w.add(m); return m; }); a.ray = mine(new T.Mesh(new T.ConeGeometry(5, 25, 24, 1, true).translate(0, -12.5, 0).rotateX(-Math.PI / 2 + 0.14), new T.MeshBasicMaterial({ color: '#ff3418', transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false }))); a.ray.position.set(0, 4.7, 0.6); w.add(a.ray); w.position.set(11.6, 0, 0); a.g.add(w); a.face = Math.PI / 2;
    a.b = a.seats.map((s, i) => { const h = a.hero(s.id); h.o.rotation.y = Math.PI / 2; h.o.position.set(-11, 0.04, row(n, a.gap, i)); return { x: 0, z: row(n, a.gap, i), fly: 0 }; });
  },
  tick(a, dt, t) {
    const look = a.v.sig !== 'run', hot = a.v.sig === 'look', to = look ? -Math.PI / 2 : Math.PI / 2; a.face = ease(a.face, to, dt * (look ? 7 : 4)); a.w.rotation.y = a.face; a.w.position.y = look ? 0 : Math.abs(Math.sin(t * 4)) * 0.12; a.eyes.forEach((m) => { m.material.color.set(hot ? '#ff2a10' : '#fff7b0'); m.scale.setScalar(hot ? 1.5 + Math.sin(t * 20) * 0.1 : 1); }); a.ray.visible = hot; let lo = 99, top = -99;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], l = q(a, i) || [0, 0], v = a.live ? a.live.v[i] : 0; lo = Math.min(lo, a.X(p.x)); top = Math.max(top, a.X(p.x));
      if (s.d && s.d.lost) { h.o.position.y = 0.04; if (!p.won) { p.won = 1; splash(a, a.X(p.x), 1, p.z, 40, ['#ffffff', '#ffe0ec']); a.st.shake = 0.15; } h.flop(t); return; }
      if (v < p.x - 6 && !p.fly) { p.fly = 0.001; p.from = p.x; } // złapana osoba leci łukiem na start
      if (p.fly) { p.fly = Math.min(1, p.fly + dt * 0.8); p.x = p.from * (1 - p.fly); h.o.position.set(a.X(p.x), Math.sin(p.fly * Math.PI) * 4, p.z); h.o.rotation.order = 'YXZ'; h.o.rotation.x = -p.fly * 6.283; h.free(); h.man.hip = 1.1; for (const k of [0, 1]) h.arm(k, -2.4 + Math.sin(t * 17 + k) * 0.6, 0.5, 0.4).leg(k, Math.sin(t * 15 + k * 3) * 0.6, 0.2, 0.7); if (p.fly >= 1) { p.fly = 0; p.x = 0; h.o.rotation.x = 0; h.man.hip = null; splash(a, a.X(0), 0.2, p.z, 14, ['#c9b07c']); } return; }
      const old = p.x; p.x = ease(p.x, v, dt * 10); const sp = l[0]; p.ph = (p.ph || 0) + (p.x - old) * 0.42; h.o.position.set(a.X(p.x) + (s.end ? 1.4 : 0), 0.04, p.z);
      if (s.end) { h.cheer(t); return; } if (sp > 0.8) { h.run(p.ph, 0.75); h.look(-0.1, 0); } else if (look) { h.free(); h.man.rate = 14; const e = i % 3; h.lean(0.15).look(-0.1, Math.sin(t * 30) * 0.015); if (e === 0) h.leg(0, -0.9, 0.1, 1.2).leg(1, 0.05, 0.05, 0.1).arm(0, -2.4, 0.3, 0.6).arm(1, 0.6, 0.4, 0.8); else if (e === 1) h.leg(0, -0.5, 0.3, 0.7).leg(1, 0.3, 0.2, 0.3).arm(0, -1.5, 0.9, 0.2).arm(1, -1.5, 0.9, 0.2); else h.leg(0, 0.3, 0.1, 1.0).leg(1, -0.2, 0.1, 0.3).arm(0, -0.6, 1.2, 1.4).arm(1, -2.6, 0.2, 1.2); if (hot && Math.random() < dt * 2) a.st.puffs.add(h.o.position.x, 2.5, p.z, { vy: 1, vx: rnd(-1, 1), g: -5, life: 0.6, size: 0.13, a: 1, color: '#9fe0ff' }); } else h.stand(t);
    });
    a.st.camera(V(hot ? 0.8 : -0.8, 7.6, 23), V(hot ? 0.6 : -0.6, 2.6, 0), dt, 2);
  },
};

EV.ciastko = {
  wait: true, // budujemy dopiero, gdy znane są dane konkurencji
  make(a) {
    const n = a.seats.length, two = n > 4, c = two ? Math.ceil(n / 2) : n; a.gap = Math.min(5.4, 24 / c); a.P = self.ZAW.shape(a.v.x.shape); const b = new Build();
    a.b = a.seats.map((s, i) => { const r = two && i >= c ? 1 : 0, k = r ? n - c : c, x = row(k, a.gap, r ? i - c : i), z = r ? -3.6 : 0.6, y = r ? 2.0 : 0; if (r) b.add(soft(3.4, 2, 2.4, 0.1), '#33424a', { p: [x, 1, z] }); const cv = document.createElement('canvas'); cv.width = cv.height = 256; const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const m = mine(new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 0.18, 44).rotateX(Math.PI / 2), [surface({ color: '#b87f38' }), surface({ color: '#b87f38' }), surface({ color: '#b87f38' })])); const face = mine(new T.Mesh(new T.CircleGeometry(1.2, 44), surface({ map: tx }))); face.position.z = 0.1; m.add(face); m.position.set(x + 0.75, y + 1.75, z); m.rotation.x = -0.12; m.castShadow = true; a.g.add(m); b.add(tube(0.05, 0.05, 1.8, 8), '#8a5a35', { p: [x + 0.4, y + 0.85, z - 0.35], r: [0.2, 0, 0] }).add(tube(0.05, 0.05, 1.8, 8), '#8a5a35', { p: [x + 1.1, y + 0.85, z - 0.35], r: [0.2, 0, 0] }); const h = a.hero(s.id); h.o.position.set(x - 0.95, y, z + 0.35); h.o.rotation.y = 0.7; h.tag.position.y = 2.75; return { cv, tx, m, x: x + 0.75, y: y + 1.75, z, v: -1, k: -1 }; }); a.g.add(b.mesh());
  },
  paint(a, p, v, k, col) {
    const c = p.cv.getContext('2d'), P = a.P, N = P.length - 1, m = Math.round(v / 100 * N), X = (i) => 128 + P[i][0] * 100, Y = (i) => 128 + P[i][1] * 100; c.fillStyle = '#e8b866'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { c.fillStyle = i % 2 ? '#d9a04e' : '#f2cd86'; c.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } c.lineJoin = c.lineCap = 'round';
    const line = (from, to, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(X(from), Y(from)); for (let i = from; i <= to; i++) c.lineTo(X(i), Y(i)); c.stroke(); }; line(0, N, '#a8702c', 8); if (m > 0) line(0, m, col, 9); c.strokeStyle = '#4e2f0e'; c.lineWidth = 4; for (let i = 0; i < k; i++) { c.beginPath(); let x = 128 + Math.cos(i * 2.3) * 40, y = 128 + Math.sin(i * 2.3) * 40; c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += Math.cos(i * 2.3) * 18 + rnd(-10, 10); y += Math.sin(i * 2.3) * 18 + rnd(-10, 10); c.lineTo(x, y); } c.stroke(); } p.tx.needsUpdate = true; p.tip = [P[m][0], P[m][1]];
  },
  tick(a, dt, t) {
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], v = Math.round(a.val(i)), k = s.d ? s.d.crack : 0; if (v !== p.v || k !== p.k) { if (k > p.k && p.k >= 0) { a.st.shake = 0.08; for (let j = 0; j < 12; j++) a.st.puffs.add(p.x, p.y, p.z + 0.2, { vx: rnd(-2, 2), vy: rnd(0, 3), vz: rnd(0, 2), g: -9, life: 0.8, size: 0.13, a: 1, color: '#d9a04e' }); } p.v = v; p.k = k; this.paint(a, p, v, k, colorOf(s.id)); }
      if (s.boom) { if (!p.dead) { p.dead = 1; p.m.visible = false; splash(a, p.x, p.y, p.z, 50, ['#e8b866', '#b87f38', '#d9a04e']); } h.sad(t); return; } if (s.end) { h.cheer(t); p.m.rotation.y = Math.sin(t * 3) * 0.3; return; }
      h.free(); h.lean(0.12).look(0.1, 0.35).leg(0, -0.1, 0.1, 0.15).leg(1, 0, 0.1, 0.1); if (p.tip) h.grab(1, V(p.x + clamp(p.tip[0], -1, -0.1) * 1.0, p.y - p.tip[1] * 0.9, p.z + 0.18), V(0.3, -1, 0.3), null, null, 0.8); h.arm(0, 0.1, 0.25, 0.5);
    });
    const c = a.seats.length > 4 ? Math.ceil(a.seats.length / 2) : a.seats.length, w = c * a.gap; a.st.camera(V(Math.sin(t * 0.25) * 0.8, a.seats.length > 4 ? 4.6 : 3, Math.max(9, w * 0.72 + 4)), V(0, a.seats.length > 4 ? 2.6 : 1.7, 0), dt);
  },
};

EV.krzesla = {
  make(a) {
    const n = a.seats.length; a.R = 2 + n * 0.32; a.g.add(new Build().add(tube(a.R + 3.2, a.R + 3.4, 0.24, 48), '#7a2f5a', { p: [0, 0.1, 0] }).mesh(paint)); a.ch = Array.from({ length: n }, () => { const b = new Build().add(soft(0.72, 0.1, 0.7, 0.04), '#ffc233', { p: [0, 0.82, 0] }).add(soft(0.72, 0.95, 0.09, 0.04), '#ffc233', { p: [0, 1.35, -0.33] }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(tube(0.04, 0.04, 0.6, 8), '#dfe7ea', { p: [x * 0.3, 0.5, z * 0.28] }); const m = b.mesh(paint); a.g.add(m); return m; }); a.b = a.seats.map((s, i) => ({ a: i / n * 6.283, out: 0, x: 0, z: 0 }));
    a.disco = mine(new T.Mesh(ball(0.8, 14), hi() ? new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, metalness: 1, flatShading: true }) : new T.MeshPhongMaterial({ color: '#cfd8dc', shininess: 200, flatShading: true }))); a.disco.position.set(0, 5, -2.6); a.g.add(a.disco);
  },
  tick(a, dt, t) {
    const sig = a.v.sig, N = a.v.x ? a.v.x.chairs : 1; if (sig !== 'shown') a.N = N; const C = a.N || N; a.disco.rotation.y = t; a.ch.forEach((m, i) => { m.visible = i < C; const u = i / C * 6.283; m.position.set(C === 1 ? 0 : Math.sin(u) * a.R * 0.72, 0.15, C === 1 ? 0 : Math.cos(u) * a.R * 0.72); m.rotation.y = C === 1 ? 0 : u; });
    if (sig === 'dance' && Math.random() < dt * 5) a.st.puffs.add(rnd(-5, 5), rnd(3, 6), rnd(-3, 3), { vy: 0.6, life: 1.2, size: 0.35, a: 0.8, color: ['#ff6b4a', '#ffc233', '#5bb8ff', '#ff8fc7'][Math.floor(Math.random() * 4)] });
    const sit = a.seats.filter((s) => !s.end && s.hit !== null && sig !== 'dance').sort((x, y) => x.hit - y.hit).slice(0, C), live = a.seats.filter((s) => !s.end);
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], k = sit.indexOf(s), P = h.o.position; h.man.hip = null;
      if (s.end) { p.out += dt; const u = p.a, r = a.R + 2.2 + (i % 2) * 0.8; P.set(ease(P.x, Math.sin(u) * r, dt * 5), 0.24, ease(P.z, Math.cos(u) * r * 0.8, dt * 5)); if (p.out < 2.6) h.flop(t); else h.stand(t); h.o.rotation.y = 0; return; }
      if (k >= 0) { const m = a.ch[k]; P.x = ease(P.x, m.position.x, dt * 14); P.z = ease(P.z, m.position.z, dt * 14); P.y = 0.5; h.o.rotation.y = m.rotation.y; h.free(); h.man.hip = 0.52; h.hips(-0.1).spine(0.05).leg(0, -1.5, 0.1, 1.5).leg(1, -1.5, 0.1, 1.5); for (const j of [0, 1]) h.arm(j, -2.6 + Math.sin(t * 9 + j) * 0.2, 0.3, 0.4); return; }
      if (sig === 'dance' || !sig) { p.a += dt * 1.15; const u = p.a, r = a.R + 0.7; P.set(Math.sin(u) * r, 0.24, Math.cos(u) * r); h.o.rotation.y = u + Math.PI / 2; const d = Math.sin(t * 7 + i), e = Math.cos(t * 7 + i); h.free(); h.man.rate = 18; h.hips(0.05, d * 0.35, d * 0.14).spine(0, -d * 0.3, -d * 0.2).look(0, d * 0.3); h.jump(Math.abs(d) * 0.1); for (const j of [0, 1]) { const w = j ? d : -d; h.leg(j, -0.25 - w * 0.4, 0.12, 0.45 + Math.max(0, w) * 0.6).arm(j, -1.6 + (j ? e : -e) * 0.9, 0.5 + d * 0.2 * (j ? 1 : -1), 1.0, 0, 0, 0.8); } } else { h.free(); h.man.rate = 25; h.lean(0.3).look(0, Math.sin(t * 20) * 0.5); for (const j of [0, 1]) h.arm(j, -1.4 + Math.sin(t * 16 + j * 2) * 0.4, 0.5, 0.7).leg(j, -0.3, 0.2, 0.5); }
    });
    a.st.camera(V(Math.sin(t * 0.3) * 2.5, 6.4 + a.R * 0.4, 9.5 + a.R * 1.5), V(0, sig === 'sit' ? 1.9 : 1.6, 0), dt);
  },
};

EV.most = {
  wait: true, // budujemy dopiero, gdy znane są dane konkurencji
  make(a) {
    const R = a.v.x.rows, b = new Build(), n = a.seats.length; a.Y = 4.2; a.X = (r) => -10.6 + r * 2.7; a.g.add(plane(34, 13, surface({ color: '#39507a' }), 0, 0.05, 0)); const cs = ['#ff6b4a', '#ffc233', '#5fd38d', '#5bb8ff', '#ff8fc7', '#fff3d9'], pil = []; for (let i = 0; i < 230; i++) pil.push([rnd(-15, 15), rnd(0.2, 0.8), rnd(-5.5, 5.5), rnd(0.8, 1.4), rnd(0, 6), cs[i % 6]]); a.g.add(many(new Build().add(soft(1.3, 0.42, 1, 0.2), '#ffffff', { r: [0.2, 0, 0.15] }).geo(), matte, pil));
    for (const s of [-1, 1]) { planks(b, s * 14.2 - (s > 0 ? -0.6 : 0.6), a.Y - 0.05, 0, 4.4, 6.4, 9); for (const z of [-2.6, 2.6]) b.add(tube(0.2, 0.24, a.Y, 10), '#7d4d29', { p: [s * 14.8, a.Y / 2, z] }); } for (const z of [-2.75, 0, 2.75]) b.add(box(24.4, 0.16, 0.14), '#dfe7ea', { p: [0, a.Y - 0.06, z] }); a.g.add(b.mesh());
    a.pane = []; for (let r = 0; r < R; r++) for (let k = 0; k < 2; k++) { const m = mine(new T.Mesh(box(2.2, 0.09, 2.4), hi() ? new T.MeshStandardMaterial({ color: '#7fd0ee', transparent: true, opacity: 0.72, roughness: 0.03, metalness: 0.2, envMapIntensity: 1.8, emissive: '#000000' }) : new T.MeshPhongMaterial({ color: '#7fd0ee', transparent: true, opacity: 0.75, shininess: 160 }))); m.position.set(a.X(r), a.Y - 0.02, k ? 1.4 : -1.4); m.r = r; m.k = k; a.g.add(m); a.pane.push(m); }
    a.b = a.seats.map((s, i) => ({ o: [((i % 4) - 1.5) * 0.44, i < 4 ? -0.45 : 0.45], x: -13.6, z: row(n, 0.75, i), y: a.Y, r: -1, st: 0 })); a.cx = -6;
  },
  tick(a, dt, t) {
    const x = a.v.x || { path: [], row: -1 }, sig = a.v.sig; a.pane.forEach((m) => { const p = x.path[m.r], sh = sig === 'show', good = p === m.k, bad = p !== null && p !== undefined && !good; m.visible = sh || !(bad && a.seats.some((s) => s.d && s.d.bad && s.d.pick === m.k && x.row === m.r) || m.gone); if (!m.visible && !m.gone) { m.gone = true; a.st.shake = 0.3; for (let j = 0; j < 46; j++) a.st.puffs.add(m.position.x + rnd(-1, 1), a.Y, m.position.z + rnd(-1, 1), { vx: rnd(-2, 2), vy: rnd(-3, 3), vz: rnd(-2, 2), g: -12, life: rnd(0.6, 1.3), size: -rnd(0.1, 0.3), a: 1, color: '#c9f0fb' }); } const e = m.material.emissive, on = sh && good ? 1 : !sh && good ? 0.35 : 0; e.setRGB(0.05 * on, 0.8 * on * (sh ? 0.75 + Math.sin(t * 6) * 0.25 : 1), 0.3 * on); });
    let sum = 0, n = 0;
    a.seats.forEach((s, i) => {
      const h = a.hero(s.id), p = a.b[i], d = s.d || {}; h.o.rotation.y = Math.PI / 2; h.man.hip = null;
      if (sig === 'shown' && d.pick !== null && d.pick !== undefined && p.r !== x.row) { p.r = x.row; p.t = 0; p.fx = p.x; p.fz = p.z; p.tx = a.X(x.row) + p.o[0]; p.tz = (d.pick ? 1.4 : -1.4) + p.o[1]; p.bad = d.bad; }
      if (p.t !== undefined) {
        p.t += dt; const e = Math.min(1, p.t / 0.55); p.x = ease(p.fx, p.tx, e); p.z = ease(p.fz, p.tz, e); p.y = a.Y + Math.sin(e * Math.PI) * 0.9;
        if (p.t < 0.55) { h.free(); h.man.rate = 25; h.lean(0.2).leg(0, -1.1, 0.1, 0.9).leg(1, 0.5, 0.1, 0.8).arm(0, -2, 0.4, 0.4).arm(1, -2, 0.4, 0.4); h.o.position.set(p.x, p.y, p.z); return; }
        if (p.bad) { const f = Math.min(1, (p.t - 0.55) / 0.6); p.y = a.Y + (0.7 - a.Y) * f * f; if (f >= 1 && !p.pl) { p.pl = 1; splash(a, p.x, 0.8, p.z, 16, ['#ffffff']); } h.o.position.set(p.x, p.y, p.z); h.flop(t); if (!s.end && p.t > 1.9) { p.bad = false; p.pl = 0; p.t = 0; p.fx = p.x; p.fz = p.z; p.tz = -p.tz + 2 * p.o[1]; } return; } p.y = a.Y; if (p.t > 0.6) p.t = undefined;
      }
      h.o.position.set(p.x, p.y, p.z); if (s.end) return; sum += p.x; n++; if (sig === 'shown') h.cheer(t); else { h.stand(t); if (sig === 'show') h.look(0, Math.sin(t * 2 + i) * 0.4); else h.look(0.5, Math.sin(t * 1.4 + i) * 0.35); }
    });
    const c = sig === 'show' ? 0 : n ? sum / n + 1 : a.cx; a.cx = ease(a.cx, c, dt * 2); const D = sig === 'show' ? 17.5 : 12.5; a.st.camera(V(a.cx - 2, a.Y + D * 0.55, D), V(a.cx, a.Y - 0.2, 0), dt, 2.4);
  },
};

/* ---------- strzelnica ---------- */
const PX = 6.4, PY = 3.5, C0 = 4.1, Z0 = -9, P3 = (x, y) => V(x * PX, C0 + y * PY, Z0);
function gun() { return new Build().add(soft(0.07, 0.1, 0.46, 0.02), '#2b3338', { p: [0, 0.08, 0.2] }).add(box(0.05, 0.03, 0.44), '#59666d', { p: [0, 0.14, 0.2] }).add(soft(0.06, 0.24, 0.11, 0.02), '#6b4427', { p: [0, -0.06, 0.02], r: [0.2, 0, 0] }).add(tube(0.022, 0.022, 0.1, 8), '#59666d', { p: [0, 0.09, 0.46], r: [Math.PI / 2, 0, 0] }).add(box(0.02, 0.03, 0.02), '#ff6b4a', { p: [0, 0.17, 0.4] }).mesh(hi() ? paint : matte); }
function shooters(a) {
  const n = a.seats.length; a.gap = Math.min(1.9, 11.4 / n);
  a.b = a.seats.map((s, i) => { const h = a.hero(s.id), x = row(n, a.gap, i); h.o.position.set(x, 0, 3.4); h.o.rotation.y = Math.PI; h.tag.position.y = 2.72; const g = gun(); a.g.add(g); const ring = new T.Group(), M = new T.MeshBasicMaterial({ color: colorOf(s.id), depthTest: false, transparent: true, fog: false }), D = new T.MeshBasicMaterial({ color: '#10262b', depthTest: false, transparent: true, opacity: 0.6, fog: false }); for (const [m, r, w, o] of [[D, 0.34, 0.075, 8], [M, 0.34, 0.045, 9]]) { const q1 = mine(new T.Mesh(new T.TorusGeometry(r, w, 8, 28), m)); q1.renderOrder = o; ring.add(q1); } for (let k = 0; k < 4; k++) { const q1 = mine(new T.Mesh(new T.BoxGeometry(0.22, 0.06, 0.02), M)); q1.position.set(Math.cos(k * 1.571) * 0.42, Math.sin(k * 1.571) * 0.42, 0); q1.rotation.z = k * 1.571; q1.renderOrder = 9; ring.add(q1); } const dot = mine(new T.Mesh(new T.CircleGeometry(0.05, 12), M)); dot.renderOrder = 9; ring.add(dot); a.g.add(ring); return { x, g, ring, ax: 0, ay: 0, kick: 0, tr: [] }; });
}
function shoot(a, dt, t) {
  const l = a.live && a.live.q && a.live.ev === a.v.ev ? a.live.q : null;
  if (l && l !== a.seen) { a.seen = l; for (const [i, x, y, p] of l.s) { const b = a.b[i]; if (!b) continue; b.kick = 1; b.ax = x; b.ay = y; const from = b.g.localToWorld(V(0, 0.09, 0.55)), to = P3(x, y); const m = mine(new T.Mesh(new T.CylinderGeometry(0.02, 0.05, 1, 6), new T.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.8 }))); span(m, from, to); a.g.add(m); b.tr.push({ m, t: 0.1 }); for (let k = 0; k < 10; k++) a.st.puffs.add(from.x, from.y, from.z, { vx: rnd(-0.6, 0.6), vy: rnd(0, 1), vz: rnd(-3, -0.5), life: rnd(0.15, 0.6), size: 0.18, grow: 0.9, a: k < 4 ? 1 : 0.5, color: k < 4 ? '#ffcf4a' : '#dfe3e5' }); for (let k = 0; k < (p > 0 ? 14 : 6); k++) a.st.puffs.add(to.x, to.y, to.z + 0.4, { vx: rnd(-3, 3), vy: rnd(-1, 3), vz: rnd(0, 3), g: -8, life: 0.5, size: 0.16, a: 1, color: p > 0 ? '#ffd34d' : '#cdd5d8' }); if (p) { const s = label((p > 0 ? '+' : '') + p, p > 0 ? colorOf(a.seats[i].id) : '#ff8a6e', 0.8); s.position.copy(to).add(V(0, 0.7, 0.5)); a.g.add(s); a.pop.push({ s, t: 1 }); } } }
  a.pop = a.pop.filter((p) => { p.t -= dt; p.s.position.y += dt * 1.1; if (p.t > 0) return true; a.g.remove(p.s); p.s.material.map.dispose(); p.s.material.dispose(); return false; });
  a.seats.forEach((s, i) => {
    const h = a.hero(s.id), b = a.b[i], A = l ? l.a[i] : [0, 0, 0]; if (!A) return; b.ax = ease(b.ax, A[0], dt * 16); b.ay = ease(b.ay, A[1], dt * 16); b.kick = Math.max(0, b.kick - dt * 6); b.tr = b.tr.filter((q1) => { q1.t -= dt; if (q1.t > 0) return true; a.g.remove(q1.m); q1.m.geometry.dispose(); q1.m.material.dispose(); return false; });
    const P = P3(b.ax, b.ay); b.ring.position.copy(P).setZ(Z0 + 1.2); b.ring.lookAt(a.st.cam.position); b.ring.visible = !A[2] && !s.end; h.free(); h.man.rate = 26;
    if (s.end) { h.stand(t); b.g.visible = false; return; } const dir = P.clone().sub(V(b.x, 1.75, 3.4)).normalize(), yaw = Math.atan2(-dir.x, -dir.z); h.o.rotation.y = Math.PI + yaw * 0.7; const H = V(b.x + 0.12, 1.86, 3.4).addScaledVector(dir, A[2] ? 0.45 : 0.86 - b.kick * 0.16).add(V(0, A[2] ? -0.35 : b.kick * 0.09, 0));
    h.leg(0, 0.12, 0.16, 0.2).leg(1, -0.22, 0.16, 0.3).lean(0.06 - b.kick * 0.1).look(-dir.y * 0.7, 0); h.grab(0, H, V(0.6, -1, 0.2), dir, null, 1); h.grab(1, H.clone().add(V(-0.06, -0.09, A[2] ? 0.2 : 0.02)), V(-0.6, -1, 0.2), dir, null, 0.8); b.g.position.copy(H).add(V(0, 0.06, 0)); b.g.lookAt(P); b.g.rotateX(-b.kick * 0.35 + (A[2] ? 0.9 : 0));
  });
  a.st.camera(V(Math.sin(t * 0.2) * 0.25, 4.5, 11.2), V(0, 3.75, -6), dt, 3);
  return l;
}
function wild(a) { a.g.add(plane(160, 120, soil('#4f7f33', '#6e9a45', [22, 16]), 0, 0, -20)); const A = [], B = []; for (let i = 0; i < 70; i++) (i % 2 ? A : B).push([rnd(-48, 48), 0, rnd(-46, -21), rnd(1.4, 2.6), rnd(0, 6)]); a.g.add(many(pine(), matte, A), many(oak(), matte, B)); }
EV.tarcze = {
  own: true,
  make(a) { a.pop = []; wild(a); const b = new Build(); for (let i = 0; i < 8; i++) b.add(soft(2.6, 1.1, 1.2, 0.25), i % 2 ? '#d9b46a' : '#cfa655', { p: [-9.1 + i * 2.6, 0.55, -11] }).add(soft(2.6, 1.1, 1.2, 0.25), i % 2 ? '#cfa655' : '#d9b46a', { p: [-8 + i * 2.6, 1.65, -11.2] }); a.g.add(b.mesh()); a.t = {}; shooters(a); },
  tick(a, dt, t) { const l = shoot(a, dt, t); if (!l) return; for (const [n, , x, y] of l.o) { let m = a.t[n]; if (!m) { const b = new Build(), R = 0.4 * PX; ['#f7f3e6', '#1f3139', '#4aa8f0', '#f0452c', '#ffc833'].forEach((c, k) => b.add(tube(R * (1 - k * 0.2), R * (1 - k * 0.2), 0.12, 40), c, { p: [0, 0, k * 0.03], r: [Math.PI / 2, 0, 0] })); b.add(tube(0.07, 0.07, 6, 8), '#7d4d29', { p: [0, -3, -0.2] }); m = a.t[n] = b.mesh(); m.scale.y = PY / PX * 1.75; a.g.add(m); m.scale.set(1, 1, 1); } const P = P3(x, y); m.position.lerp(P.setZ(Z0), Math.min(1, dt * 14) || 1); } },
};
EV.puszki = {
  own: true,
  make(a) {
    a.pop = []; wild(a); const b = new Build(); for (let i = 0; i < 12; i++) b.add(box(1.5, 8.6, 0.2), i % 2 ? '#8a3b2a' : '#f0e2c0', { p: [-8.25 + i * 1.5, 4.3, -11] }); for (const y of [-0.12, 0.42]) b.add(soft(16, 0.2, 1.2, 0.05), '#7d4d29', { p: [0, C0 + (y - 0.17) * PY - 0.1, Z0 - 0.2] }); b.add(soft(19, 1.2, 1.6, 0.2), '#c8402c', { p: [0, 8.9, -10.2] }); for (let i = 0; i < 13; i++) b.add(new T.ConeGeometry(0.8, 1, 3), i % 2 ? '#ffc233' : '#fff3d9', { p: [-9 + i * 1.5, 8, -9.3], r: [Math.PI, 0.5, 0] }); b.add(soft(17, 1.1, 1.2, 0.1), '#8a5a35', { p: [0, 0.55, 1.2] }); a.g.add(b.mesh()); a.t = new Map(); shooters(a);
  },
  item(t) { const b = new Build(); if (t === 'krasnal') return b.add(new T.ConeGeometry(0.38, 0.7, 16), '#2f6ea8', { p: [0, 0.32, 0] }).add(ball(0.24, 14), '#f1c9a5', { p: [0, 0.72, 0] }).add(ball(0.24, 14), '#ffffff', { p: [0, 0.6, 0.08], s: [1, 1, 0.8] }).add(ball(0.06, 8), '#e08a70', { p: [0, 0.73, 0.26] }).add(new T.ConeGeometry(0.25, 0.6, 14), '#e8331c', { p: [0, 1.1, 0] }).mesh(paint); const g = t === 'zlota'; return b.add(tube(0.3, 0.3, 0.86, 22), g ? '#ffc21a' : '#c9d3d6', { p: [0, 0.45, 0] }).add(tube(0.305, 0.305, 0.52, 22), g ? '#ffe27a' : ['#d8351f', '#2f8a4e', '#2f6ea8'][Math.floor(Math.random() * 3)], { p: [0, 0.45, 0] }).add(tube(0.27, 0.3, 0.05, 22), '#e9eef0', { p: [0, 0.9, 0] }).mesh(g ? metal : paint); },
  tick(a, dt, t) {
    const l = shoot(a, dt, t); if (!l) return; const on = new Set();
    for (const [n, ty, x, y, dead, d] of l.o) { on.add(n); let m = a.t.get(n); if (!m) { m = this.item(ty); const P = P3(x, y - 0.17); m.position.set(P.x, P.y, Z0 + 0.1); m.s = 0; a.g.add(m); a.t.set(n, m); } m.s = Math.min(1, m.s + dt * 5); m.scale.setScalar(m.s * 1.05); if (dead) { m.v = m.v || { x: d * rnd(1, 3), y: 6, z: -1.5 }; m.v.y -= 15 * dt; m.position.x += m.v.x * dt; m.position.y += m.v.y * dt; m.rotation.z -= d * dt * 11; m.rotation.x += dt * 6; } }
    for (const [n, m] of a.t) if (!on.has(n)) { a.g.remove(m); m.geometry.dispose(); a.t.delete(n); }
  },
};
EV.kaczki = {
  own: true,
  make(a) {
    a.pop = []; wild(a); a.g.add(water(60, 11, 0, 0.06, -9, '#2f7f8f')); const L = []; for (let i = 0; i < 230; i++) L.push([rnd(-15, 15), 0, rnd(-6.2, -4.6) + (i % 3 ? 0 : -6.4), rnd(0.7, 1.25), rnd(0, 6)]); a.g.add(many(new Build().add(tube(0.02, 0.035, 1.7, 5), '#5f8a3a', { p: [0, 0.85, 0] }).add(tube(0.06, 0.06, 0.4, 8), '#6b4427', { p: [0, 1.75, 0] }).add(box(0.05, 1.3, 0.01), '#6f9a45', { p: [0.13, 0.65, 0], r: [0, 0, -0.18] }).add(box(0.05, 1.1, 0.01), '#557a34', { p: [-0.12, 0.55, 0], r: [0, 0.8, 0.2] }).geo(), matte, L, false));
    const d = a.dog = new T.Group(), b = new Build(); b.add(soft(1.1, 1.4, 0.9, 0.35), '#a8642c', { p: [0, 0.2, 0] }).add(ball(0.62, 20), '#b87238', { p: [0, 1.3, 0.1] }).add(ball(0.33, 16), '#f0dcc0', { p: [0, 1.12, 0.58], s: [1.1, 0.8, 1] }).add(ball(0.12, 12), '#1b1410', { p: [0, 1.28, 0.88] }); for (const s of [-1, 1]) b.add(soft(0.26, 0.8, 0.14, 0.07), '#6b3b18', { p: [s * 0.62, 1.2, 0.05], r: [0, 0, s * 0.25] }).add(ball(0.12, 10), '#ffffff', { p: [s * 0.22, 1.5, 0.6] }).add(ball(0.06, 8), '#1b1410', { p: [s * 0.22, 1.5, 0.7] }).add(soft(0.26, 0.8, 0.26, 0.12), '#a8642c', { p: [s * 0.6, 0.5, 0.35], r: [-1, 0, 0] }); d.add(b.mesh()); d.jaw = new Build().add(soft(0.4, 0.1, 0.34, 0.05), '#d8b48c').add(soft(0.16, 0.05, 0.3, 0.02), '#ff7a8a', { p: [0, 0.05, 0.08] }).mesh(); d.jaw.position.set(0, 0.92, 0.55); d.add(d.jaw); d.duck = this.duck('kaczka'); d.duck.position.set(0, 1.1, 1.1); d.duck.rotation.z = Math.PI; d.add(d.duck); d.scale.setScalar(1.15); d.position.set(0, -2, -5.3); a.g.add(d); a.say = new Say(a.g, 0, 3.9, -5, 0.7); a.t = new Map(); shooters(a);
  },
  duck(t) { const c = t === 'zlota' ? '#ffc21a' : t === 'szybka' ? '#8a5a35' : '#7d6a55', H = t === 'zlota' ? '#ffd95a' : t === 'szybka' ? '#a8452f' : '#1f7a4a', o = new T.Group(); o.add(new Build().add(ball(0.36, 16), c, { s: [1.6, 0.9, 0.95] }).add(ball(0.2, 14), H, { p: [0.62, 0.3, 0] }).add(tube(0.09, 0.13, 0.36, 10), H, { p: [0.5, 0.14, 0], r: [0, 0, -0.7] }).add(soft(0.26, 0.05, 0.15, 0.02), '#f0a020', { p: [0.88, 0.27, 0] }).add(ball(0.035, 6), '#ffffff', { p: [0.7, 0.36, 0.16] }).add(ball(0.035, 6), '#ffffff', { p: [0.7, 0.36, -0.16] }).add(new T.ConeGeometry(0.14, 0.4, 8), c, { p: [-0.65, 0.12, 0], r: [0, 0, 1.2] }).add(new T.TorusGeometry(0.13, 0.03, 6, 14), '#ffffff', { p: [0.44, 0.08, 0], r: [0, 1.57, 0.5] }).mesh()); o.w = [-1, 1].map((s) => { const p = new T.Group(); p.add(new Build().add(soft(0.55, 0.05, 0.85, 0.02), c, { p: [-0.05, 0, s * 0.42] }).add(soft(0.36, 0.055, 0.36, 0.02), '#f0ece0', { p: [-0.1, 0.005, s * 0.7] }).mesh()); p.position.set(0, 0.16, s * 0.2); o.add(p); p.s = s; return p; }); return o; },
  tick(a, dt, t) {
    const l = shoot(a, dt, t); if (!l) return; const on = new Set();
    for (const [n, ty, x, y, dead, d] of l.o) { on.add(n); let m = a.t.get(n); const P = P3(x, y); if (!m) { m = this.duck(ty); m.position.copy(P); m.scale.setScalar(1.25); a.g.add(m); a.t.set(n, m); splash(a, P.x, 0.3, Z0, 14); } m.position.lerp(P, Math.min(1, dt * 14)); const f = Math.sin(t * (ty === 'kaczka' ? 17 : 26) + n); if (dead) { m.rotation.set(0, m.rotation.y, 2.9); m.w.forEach((w) => { w.rotation.x = w.s * -0.4; }); if (Math.random() < dt * 24) a.st.puffs.add(m.position.x, m.position.y, m.position.z, { vy: 0.5, vx: rnd(-1, 1), g: -1, life: 1.2, size: -0.15, a: 1, color: '#fff7e6' }); if (y < -0.9 && !m.wet) { m.wet = 1; splash(a, P.x, 0.3, Z0, 24); } } else { m.rotation.y = ease(m.rotation.y, d < 0 ? Math.PI : 0, dt * 9); m.rotation.z = 0.25; m.w.forEach((w) => { w.rotation.x = -w.s * f * 0.9; }); } }
    for (const [n, m] of a.t) if (!on.has(n)) { a.g.remove(m); m.traverse((o) => o.geometry && o.geometry.dispose()); a.t.delete(n); }
    const D = a.dog, up = l.m ? 1 : 0; if (up && !D.up) D.position.x = rnd(-4, 4); D.up = up; D.position.y = ease(D.position.y, up ? 0.9 : -2.4, dt * 7); D.duck.visible = l.m === 'kaczka'; if (up) { const j = Math.abs(Math.sin(t * 13)); D.jaw.rotation.x = 0.5 * j; D.rotation.z = Math.sin(t * 13) * 0.06; D.scale.y = 1.15 + (l.m === 'smiech' ? j * 0.08 : 0); } a.say.x = D.position.x; a.say.set(l.m === 'smiech' ? 'Hau, hau, hahaha!' : l.m === 'kaczka' ? 'Dobra robota!' : '', '#fff3d9');
  },
};
