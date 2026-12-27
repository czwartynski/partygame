import * as T from 'three';

/* Wspólna scena 3D: jeden renderer na całą stronę, cienie, cząsteczki, podpisy i automatyczne obniżanie jakości. */
let gl = null, dead = false;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* tryb prywatny */ } return null; };
export const setting = store;

function renderer() {
  if (gl || dead) return gl;
  try {
    gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.domElement.className = 'gl';
    gl.domElement.addEventListener('webglcontextlost', () => { dead = true; });
  } catch (e) { dead = true; }
  return gl;
}
export function available() { return store('grafika') !== 'prosta' && !/[?&]proste/.test(location.search) && !!renderer(); }

const rnd = (a, b) => a + Math.random() * (b - a);
export { T, rnd };

/** Skleja wiele prostych brył w jedną siatkę z kolorami, żeby telewizor rysował mało obiektów. */
export class Build {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  add(geo, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = new T.Matrix4(), s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    m.compose(new T.Vector3(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), new T.Vector3(...s));
    g.applyMatrix4(m);
    const c = new T.Color(color), n = g.attributes.position.count;
    this.pos.push(g.attributes.position.array); this.nor.push(g.attributes.normal.array);
    const k = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { k[i * 3] = c.r; k[i * 3 + 1] = c.g; k[i * 3 + 2] = c.b; }
    this.col.push(k);
    return this;
  }
  geo() {
    const join = (l) => { const a = new Float32Array(l.reduce((q, x) => q + x.length, 0)); let o = 0; for (const x of l) { a.set(x, o); o += x.length; } return new T.BufferAttribute(a, 3); };
    const g = new T.BufferGeometry();
    g.setAttribute('position', join(this.pos)); g.setAttribute('normal', join(this.nor)); g.setAttribute('color', join(this.col));
    return g;
  }
  mesh(mat) { const m = new T.Mesh(this.geo(), mat || paint); m.castShadow = m.receiveShadow = true; return m; }
}
export const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x2a2a2a });
export const matte = new T.MeshLambertMaterial({ vertexColors: true });

export const ball = (r, d = 18) => new T.SphereGeometry(r, d, Math.round(d * 0.7));
export const box = (x, y, z) => new T.BoxGeometry(x, y, z);
export const tube = (a, b, h, n = 16) => new T.CylinderGeometry(a, b, h, n);
export const pill = (r, h) => new T.CapsuleGeometry(r, h, 5, 14);
/** Pudełko z zaokrąglonymi krawędziami. */
export function soft(w, h, d, r = 0.08) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  const b = Math.min(r, d / 3), g = new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelSize: b * 0.6, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(d - b * 2) / 2);
  g.deleteAttribute('uv');
  return g;
}

export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
export function speckle(c, w, h, base, spots, n, size) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { c.fillStyle = spots[i % spots.length]; c.globalAlpha = rnd(0.15, 0.5); c.fillRect(rnd(0, w), rnd(0, h), rnd(1, size), rnd(1, size)); }
  c.globalAlpha = 1;
}

/** Podpis unoszący się nad postacią. */
export function label(text, color, size = 1) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = '800 52px Baloo, sans-serif';
  g.font = f;
  const w = Math.ceil(g.measureText(text).width) + 44;
  c.width = w; c.height = 76;
  g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(12,42,47,.82)';
  g.beginPath(); g.moveTo(38, 2); g.arcTo(w, 2, w, 74, 36); g.arcTo(w, 74, 0, 74, 36); g.arcTo(0, 74, 0, 2, 36); g.arcTo(0, 2, w, 2, 36); g.fill();
  g.fillStyle = color; g.fillText(text, w / 2, 42);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false, fog: false }));
  s.userData.k = [w / 76 * size, size];
  s.scale.set(s.userData.k[0], s.userData.k[1], 1);
  s.renderOrder = 10;
  return s;
}

/** Cząsteczki: dym, kurz, iskry i konfetti w jednym obiekcie. */
export class Puffs {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.p = [];
    const g = new T.BufferGeometry();
    this.a = { position: new Float32Array(n * 3), tint: new Float32Array(n * 4), size: new Float32Array(n) };
    g.setAttribute('position', new T.BufferAttribute(this.a.position, 3)); g.setAttribute('tint', new T.BufferAttribute(this.a.tint, 4)); g.setAttribute('size', new T.BufferAttribute(this.a.size, 1));
    this.m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { h: { value: 500 } },
      vertexShader: 'attribute vec4 tint;attribute float size;varying vec4 v;varying float q;uniform float h;void main(){v=tint;q=size<0.?1.:0.;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=abs(size)*h/-p.z;}',
      fragmentShader: 'varying vec4 v;varying float q;void main(){vec2 d=gl_PointCoord-.5;float a=q>.5?1.:smoothstep(.5,.12,length(d));gl_FragColor=vec4(v.rgb,v.a*a);if(gl_FragColor.a<.01)discard;}',
    });
    this.o = new T.Points(g, this.m);
    this.o.frustumCulled = false;
    scene.add(this.o);
  }
  add(x, y, z, o) {
    const c = new T.Color(o.color || '#ffffff');
    this.p[this.i] = { x, y, z, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, life: 1, size: 1, grow: 0, a: 0.6, ...o, c, t: 0 };
    this.i = (this.i + 1) % this.n;
  }
  confetti(x, y, z, n = 70, w = 1) {
    const cs = ['#ff6b4a', '#ffc233', '#5fd38d', '#5bb8ff', '#ff8fc7', '#fff3d9'];
    for (let i = 0; i < n; i++) this.add(x + rnd(-w, w), y, z + rnd(-w, w) * 0.4, { vx: rnd(-4, 4), vy: rnd(6, 13), vz: rnd(-3, 3), g: -13, drag: 0.985, life: rnd(1.6, 3), size: -rnd(0.13, 0.26), a: 1, color: cs[i % 6] });
  }
  tick(dt, height) {
    this.m.uniforms.h.value = height;
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i], j = i * 3, k = i * 4;
      if (!p || p.t >= p.life) { this.a.tint[k + 3] = 0; this.a.size[i] = 0; continue; }
      p.t += dt; p.vy += p.g * dt; p.vx *= p.drag; p.vz *= p.drag; p.vy *= p.drag;
      p.x += p.vx * dt; p.y = Math.max(0.03, p.y + p.vy * dt); p.z += p.vz * dt;
      this.a.position[j] = p.x; this.a.position[j + 1] = p.y; this.a.position[j + 2] = p.z;
      const f = p.t / p.life;
      this.a.tint[k] = p.c.r; this.a.tint[k + 1] = p.c.g; this.a.tint[k + 2] = p.c.b; this.a.tint[k + 3] = p.a * (p.size < 0 ? (f > 0.85 ? 0 : 1) : 1 - f);
      this.a.size[i] = p.size < 0 ? p.size * (0.55 + 0.45 * Math.sin(p.t * 14 + i)) - 0.02 : p.size + p.grow * p.t;
    }
    for (const n of ['position', 'tint', 'size']) this.o.geometry.attributes[n].needsUpdate = true;
  }
}

let current = null;
/** Scena w podanym elemencie; `frame(dt, t)` woła się co klatkę, aż element zniknie ze strony. */
export class Stage {
  constructor(host, o = {}) {
    const r = renderer();
    current = this;
    this.host = host; this.r = r;
    this.scene = new T.Scene();
    const sky = o.sky || '#9fd8f0';
    this.scene.background = new T.Color(sky);
    this.scene.fog = new T.Fog(sky, o.near || 90, o.far || 220);
    this.cam = new T.PerspectiveCamera(o.fov || 38, 2, 0.5, 500);
    this.hemi = new T.HemisphereLight('#e6f6ff', o.ground || '#5c8a4a', 1.9);
    this.sun = new T.DirectionalLight('#ffeccb', 3.1);
    const a = o.area || 30, s = this.sun.shadow;
    this.sunFrom = new T.Vector3(...(o.sun || [-0.5, 1, 0.45])).normalize().multiplyScalar(a * 2.2);
    this.sun.position.copy(this.sunFrom);
    s.mapSize.set(2048, 2048); s.camera.left = -a; s.camera.right = a; s.camera.top = a; s.camera.bottom = -a; s.camera.near = 1; s.camera.far = a * 5; s.bias = -0.0006; s.normalBias = 0.04;
    this.sun.castShadow = true;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.puffs = new Puffs(this.scene);
    this.at = new T.Vector3(); this.look = new T.Vector3(); this.shake = 0;
    host.insertBefore(r.domElement, host.firstChild);
    this.q = Math.min(3, +store('jakosc') || 0);
    this.slow = 0; this.count = 0; this.t = 0; this.w = 0;
    this.frame = o.frame || (() => {});
    this.last = 0;
    this.loop = (now) => this.step(now);
    requestAnimationFrame(this.loop);
  }
  add(...o) { this.scene.add(...o); return o[0]; }
  size() {
    const w = this.host.clientWidth, h = this.host.clientHeight, k = [1, 0.8, 0.62, 0.5][this.q];
    if (this.w === w && this.h === h && this.k === k) return;
    this.w = w; this.h = h; this.k = k;
    this.r.setPixelRatio(1);
    this.r.setSize(Math.round(Math.min(1920, w * Math.min(2, devicePixelRatio || 1)) * k), Math.round(Math.min(1920, w * Math.min(2, devicePixelRatio || 1)) * k * h / w), false);
    this.sun.castShadow = this.q < 3;
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  step(now) {
    if (current !== this || !this.host.isConnected) return this.dispose();
    requestAnimationFrame(this.loop);
    if (!this.host.clientWidth || this.off) { this.last = now; return; }
    this.size();
    const raw = now - this.last, dt = Math.min(0.1, raw / 1000);
    this.last = now; this.t += dt;
    // Za wolno przez dwie sekundy? Mniejsza rozdzielczość, na końcu bez cieni.
    if (raw < 500) { this.slow += raw; this.count++; }
    if (this.slow > 2000) { if (this.slow / this.count > 34 && this.q < 3) { this.q++; store('jakosc', this.q); } this.slow = this.count = 0; }
    this.frame(dt, this.t);
    this.puffs.tick(dt, this.r.domElement.height * 1.4);
    this.r.render(this.scene, this.cam);
  }
  /** Miękko prowadzi kamerę do pozycji i punktu patrzenia. */
  camera(pos, look, dt, speed = 3) {
    const k = this.ready ? 1 - Math.exp(-speed * dt) : 1;
    this.ready = true;
    this.at.lerp(pos, k); this.look.lerp(look, k);
    this.cam.position.copy(this.at);
    if (this.shake > 0) { this.cam.position.x += rnd(-1, 1) * this.shake; this.cam.position.y += rnd(-1, 1) * this.shake; this.shake = Math.max(0, this.shake - dt * 1.5); }
    this.cam.lookAt(this.look);
  }
  light(x, z) { this.sun.target.position.set(x, 0, z); this.sun.position.set(x + this.sunFrom.x, this.sunFrom.y, z + this.sunFrom.z); }
  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== paint && o.material !== matte) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    if (this.sun.shadow.map) this.sun.shadow.map.dispose();
    if (current === this) current = null;
  }
}
/** Wiele kopii jednej bryły. */
export function many(geo, mat, list, shadow = true) {
  const m = new T.InstancedMesh(geo, mat, list.length), d = new T.Object3D();
  list.forEach((q, i) => { d.position.set(q[0], q[1], q[2]); d.rotation.set(0, q[4] || 0, 0); d.scale.setScalar(q[3] || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (q[5]) m.setColorAt(i, new T.Color(q[5])); });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
  return m;
}
export const pine = () => new Build().add(tube(0.18, 0.24, 1, 7), '#7a5232', { p: [0, 0.5, 0] }).add(new T.ConeGeometry(1.15, 1.7, 9), '#2f7d46', { p: [0, 1.6, 0] }).add(new T.ConeGeometry(0.9, 1.5, 9), '#378c4f', { p: [0, 2.4, 0] }).add(new T.ConeGeometry(0.6, 1.2, 9), '#45a05c', { p: [0, 3.15, 0] }).geo();
export const oak = () => new Build().add(tube(0.18, 0.28, 1.3, 7), '#8a5f3a', { p: [0, 0.6, 0] }).add(ball(1, 10), '#4fa84a', { p: [0, 2, 0] }).add(ball(0.7, 9), '#62bb55', { p: [0.6, 2.4, 0.2] }).add(ball(0.72, 9), '#459a45', { p: [-0.6, 1.8, 0.25] }).geo();
export const fan = () => new Build().add(pill(0.26, 0.4), '#ffffff', { p: [0, 0.45, 0] }).geo();

/** Trybuna z kibicami; zwraca funkcję, która każe im skakać. */
export function stand(scene, x, z, turn, width, rows = 5) {
  const g = new T.Group(), b = new Build();
  for (let i = 0; i < rows; i++) b.add(box(width, 0.7 * (i + 1), 1.1), i % 2 ? '#dfe7ea' : '#c3d0d6', { p: [0, 0.35 * (i + 1), -i * 1.1] });
  const top = rows * 0.7 + 3.4;
  for (const q of [-1, 1]) b.add(box(0.3, top, 0.3), '#4c6670', { p: [q * (width / 2 - 0.3), top / 2, -rows * 1.1] });
  b.add(box(width + 0.8, 0.22, rows * 1.1 + 0.6), '#ff6b4a', { p: [0, top, -rows * 0.55], r: [0.12, 0, 0] });
  b.add(box(width + 0.8, 0.24, 0.5), '#fff3d9', { p: [0, top - 0.42, 0.1], r: [0.12, 0, 0] });
  g.add(b.mesh(matte));
  const cs = ['#ff6b4a', '#ffc233', '#5fd38d', '#5bb8ff', '#fff3d9', '#d58cff', '#ff9ec4'], sets = [[], [], []];
  for (let i = 0; i < rows; i++) for (let k = 0; k < width / 0.72 - 1; k++) if (Math.random() < 0.86) sets[Math.floor(Math.random() * 3)].push([-width / 2 + 0.7 + k * 0.72, 0.7 * (i + 1), -i * 1.1, rnd(0.85, 1.1), 0, cs[Math.floor(Math.random() * 7)]]);
  const crowd = sets.map((s) => many(fan(), new T.MeshLambertMaterial({ vertexColors: true }), s, false));
  g.add(...crowd);
  g.position.set(x, 0, z); g.rotation.y = turn;
  scene.add(g);
  return (t, mood = 0.3) => crowd.forEach((c, i) => { c.position.y = Math.abs(Math.sin(t * (4 + i * 0.7) + i * 2)) * 0.5 * mood; });
}
export function ground(color, spots, size = 400, rep = 60) {
  const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshLambertMaterial({ map: canvasTexture(128, 128, (c, w, h) => speckle(c, w, h, color, spots, 900, 4), [rep, rep]) }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}
