import * as T from 'three';

/* Wspólna scena 3D: jeden renderer na całą stronę, cienie, cząsteczki, podpisy i automatyczne obniżanie jakości. */
let gl = null, dead = false;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* tryb prywatny */ } return null; };
export const setting = store;
/** Wysoka grafika na komputer, lekka na telewizor; ustawienie z ekranu startowego albo rozpoznanie sprzętu. */
export function hi() { const g = store('grafika'); return g === 'wysoka' || (g !== 'lekka' && !/TV|Tizen|Web0S|webOS|BRAVIA|AFT|CrKey|Android|Mobile/i.test(navigator.userAgent)); }
/** Obiekty z metodą tick(dt), wołaną tuż przed narysowaniem klatki. */
export const beforeDraw = new Set();

function renderer() {
  if (gl || dead) return gl;
  try {
    gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1;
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
const shiny = [new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x2a2a2a }), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, envMapIntensity: 0.8 })], dull = [new T.MeshLambertMaterial({ vertexColors: true }), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.5 })], steely = [new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x9aa6ad }), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.9, envMapIntensity: 1.1 })];
export let paint = shiny[0], matte = dull[0], metal = steely[0];
/** Zwykły materiał: dokładny albo lekki, zależnie od jakości. */
export const surface = (o, extra) => (hi() ? new T.MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.5, ...o, ...extra }) : new T.MeshLambertMaterial(o));

/* Szum i niebo z chmurami liczone raz. */
const grid = Array.from({ length: 65536 }, () => Math.random());
export function noise(x, y, px = 256) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), at = (a, b) => grid[(((a % px) + px) % px) + (b & 255) * 256]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }
export function fbm(x, y, o = 5, px = 256) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y, px); x *= 2; y *= 2; px *= 2; a *= 0.5; } return s; }
const skies = {};
function sky(kind, dir) {
  const key = kind + dir.toArray().map((q) => q.toFixed(2)).join();
  if (skies[key]) return skies[key];
  const w = 1024, h = 512, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h;
  const im = g.createImageData(w, h), d = im.data, cosmos = kind === 'kosmos', hall = kind === 'hala' || cosmos, mix = (a, b, k) => a + (b - a) * k;
  for (let y = 0; y < h; y++) {
    const el = (0.5 - y / h) * Math.PI, sy = Math.sin(el), cy = Math.cos(el), k = Math.pow(Math.max(0, sy), 0.55);
    for (let x = 0; x < w; x++) {
      const az = (x / w - 0.5) * 2 * Math.PI, dx = Math.cos(az) * cy, dz = Math.sin(az) * cy; let r, G, b;
      if (cosmos) { const n = fbm(x / w * 7, y / h * 7, 5, 3), q = Math.max(0, n - 0.45) * 2.2, s = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1 > 0.9975 ? 190 : 0; r = 14 + q * 120 + s; G = 12 + q * 38 + s; b = 38 + q * 130 + s; } else if (hall) { const l = sy > 0.35 && Math.abs(((x / w * 12) % 1) - 0.5) < 0.12 ? 210 : 0; r = 26 + k * 14 + l; G = 34 + k * 16 + l; b = 46 + k * 22 + l; } else if (sy < 0) { if (kind === 'zima') { r = 214; G = 226; b = 235; } else { r = 120; G = 134; b = 112; } } else {
        r = mix(205, 62, k); G = mix(222, 124, k); b = mix(232, 200, k);
        const sun = Math.max(0, dx * dir.x + sy * dir.y + dz * dir.z), gl = Math.pow(sun, 8) * 0.28 + Math.pow(sun, 90) * 0.6; r += (255 - r) * gl; G += (246 - G) * gl; b += (214 - b) * gl;
        const m = fbm(x / w * 9, y / h * 9 * (1 + k), 5, 9), cl = Math.max(0, Math.min(1, (m - 0.5) * 4.6)) * Math.min(1, sy * 7), sh = 0.8 + 0.2 * Math.min(1, (0.78 - m) * 5); r = mix(r, 255 * sh, cl); G = mix(G, 252 * sh, cl); b = mix(b, 250 * Math.min(1, sh + 0.04), cl);
      }
      const i = (y * w + x) * 4; d[i] = r; d[i + 1] = G; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; t.magFilter = T.LinearFilter;
  let env = null; try { const p = new T.PMREMGenerator(gl); env = p.fromEquirectangular(t).texture; p.dispose(); } catch (e) { /* starszy telewizor: bez odbić */ }
  return (skies[key] = { t, env });
}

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
    current = this; beforeDraw.clear();
    this.host = host; this.r = r;
    this.scene = new T.Scene();
    this.hi = hi(); const n = this.hi ? 1 : 0;
    paint = shiny[n]; matte = dull[n]; metal = steely[n];
    const dir = new T.Vector3(...(o.sun || [-0.5, 1, 0.45])).normalize(), hall = o.kind === 'hala' || o.kind === 'kosmos', S = sky(o.kind || 'dzien', dir);
    this.scene.background = S.t;
    if (this.hi && S.env) this.scene.environment = S.env;
    this.scene.fog = new T.Fog(hall ? '#1c2530' : '#cfdfe6', o.near || 90, o.far || 220);
    this.cam = new T.PerspectiveCamera(o.fov || 38, 2, 0.5, 500);
    this.hemi = new T.HemisphereLight('#dbeaf5', o.ground || '#6b7d58', this.hi ? 0.75 : 1.7);
    this.sun = new T.DirectionalLight(hall ? '#fff4e2' : '#fff0d6', this.hi ? 3.3 : 2.9);
    const a = o.area || 30, s = this.sun.shadow;
    this.sunFrom = new T.Vector3(...(o.sun || [-0.5, 1, 0.45])).normalize().multiplyScalar(a * 2.2);
    this.sun.position.copy(this.sunFrom);
    s.mapSize.set(this.hi ? 4096 : 1536, this.hi ? 4096 : 1536); s.radius = this.hi ? 3 : 1.5; s.camera.left = -a; s.camera.right = a; s.camera.top = a; s.camera.bottom = -a; s.camera.near = 1; s.camera.far = a * 5; s.bias = -0.0006; s.normalBias = 0.04;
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
    const w = this.host.clientWidth, h = this.host.clientHeight, k = [1, 0.8, 0.62, 0.5][this.q], top = this.hi ? 2560 : 1600;
    if (this.w === w && this.h === h && this.k === k) return;
    this.w = w; this.h = h; this.k = k;
    this.r.setPixelRatio(1);
    this.r.setSize(Math.round(Math.min(top, w * Math.min(2, devicePixelRatio || 1)) * k), Math.round(Math.min(top, w * Math.min(2, devicePixelRatio || 1)) * k * h / w), false);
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
    for (const h of beforeDraw) h.tick(dt);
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
    if (current === this) beforeDraw.clear();
    this.scene.traverse((o) => { if (o.geometry && !(o.geometry.userData && o.geometry.userData.keep)) o.geometry.dispose(); if (o.material && !shiny.includes(o.material) && !dull.includes(o.material) && !steely.includes(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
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

/* Drzewo z liści: kępy małych płatków wokół gałęzi. */
function leaves(b, x, y, z, r, n, cs, flat = 0.8) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, u = Math.random() * 2 - 1, k = r * Math.pow(Math.random(), 0.33), q = Math.sqrt(1 - u * u), g = new T.CircleGeometry(r * rnd(0.16, 0.3), 5), N = [q * Math.cos(a), u * flat + 0.35, q * Math.sin(a)], l = Math.hypot(...N);
    const m = new T.BufferGeometry().copy(g.toNonIndexed()); m.rotateX(rnd(-1.5, 1.5)); m.rotateY(a);
    const nn = m.attributes.normal; for (let j = 0; j < nn.count; j++) nn.setXYZ(j, N[0] / l, N[1] / l, N[2] / l); // światło jak na kuli
    m.deleteAttribute('uv'); b.add(m, new T.Color(cs[i % cs.length]).multiplyScalar(0.62 + 0.38 * (u * 0.5 + 0.5)), { p: [x + q * Math.cos(a) * k, y + u * flat * k, z + q * Math.sin(a) * k] });
  }
}
export const oak = () => { const b = new Build(), n = hi() ? 90 : 26, c = ['#4a7a34', '#5b8c3d', '#3f6b2e', '#6b9a45']; b.add(tube(0.1, 0.2, 1.6, 7), '#5d4a38', { p: [0, 0.8, 0] }); for (const [x, z, r] of [[0.5, 0.2, -0.6], [-0.5, 0.1, 0.6]]) b.add(tube(0.05, 0.1, 1.1, 5), '#5d4a38', { p: [x * 0.7, 1.75, z], r: [0, 0, r] }); if (!hi()) b.add(ball(0.95, 9), '#3f6b2e', { p: [0, 2.35, 0], s: [1.1, 0.8, 1] }); leaves(b, 0, 2.4, 0, 1.15, n, c); leaves(b, 0.75, 2.2, 0.2, 0.75, n / 2, c); leaves(b, -0.75, 2.1, -0.1, 0.75, n / 2, c); leaves(b, 0.05, 3, 0, 0.75, n / 2, c); return b.geo(); };
export const pine = () => { const b = new Build().add(tube(0.04, 0.17, 3.9, 6), '#4f3d2e', { p: [0, 1.95, 0] }), L = hi() ? 13 : 6; for (let i = 0; i < L; i++) { const k = i / (L - 1), r = 1.15 * (1 - k) + 0.12, n = Math.round((hi() ? 13 : 7) * (1 - k * 0.55)); for (let j = 0; j < n; j++) { const a = (j + rnd(0, 0.6)) / n * 6.283 + i, w = rnd(0.85, 1.1), g = new T.ConeGeometry(r * 0.24, r * w, 4); g.scale(1, 1, 0.35); g.rotateX(Math.PI / 2); g.rotateX(0.32); g.translate(0, 0, r * w * 0.5); g.rotateY(a); b.add(g, ['#2f5a35', '#37663b', '#294f30'][j % 3], { p: [0, 0.75 + k * 3, 0] }); } } return b.geo(); };

/** Trybuna z prawdziwymi sylwetkami ludzi; zwraca funkcję, która wprawia ich w ruch. */
let folk = null;
export function crowdMakers(f) { folk = f; }
export function stand(scene, x, z, turn, width, rows = 5) {
  const g = new T.Group(), b = new Build(), H = 0.62;
  for (let i = 0; i < rows; i++) b.add(box(width, H * (i + 1), 1.25), i % 2 ? '#9aa4a8' : '#8b969b', { p: [0, H / 2 * (i + 1), -i * 1.25] });
  const top = rows * H + 4.2, dp = rows * 1.25;
  for (let q = -width / 2 + 0.4; q <= width / 2; q += (width - 0.8) / 3) b.add(tube(0.1, 0.12, top, 8), '#c8d0d3', { p: [q, top / 2, -dp] }).add(box(0.12, 0.2, dp + 0.8), '#c8d0d3', { p: [q, top - 0.25, -dp / 2] });
  b.add(box(width + 1, 0.14, dp + 1.4), '#e9edee', { p: [0, top, -dp / 2 + 0.2], r: [0.09, 0, 0] }).add(box(width + 0.4, 0.9, 0.12), '#23415a', { p: [0, 0.45, 0.72] });
  for (const q of [-1, 1]) b.add(box(0.14, rows * H + 1, dp), '#7d888d', { p: [q * width / 2, (rows * H + 1) / 2, -dp / 2 + 0.5] });
  g.add(b.mesh(matte));
  g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
  const cs = ['#b8452f', '#d9a531', '#3f7f5b', '#2f6ea8', '#e8e4da', '#6b5a8a', '#36454d', '#c7746a', '#8fa3ad'], crowd = [];
  if (folk) folk().then((L) => {
    if (!g.parent) return;
    const sets = L.map(() => []);
    for (let i = 0; i < rows; i++) for (let k = 0; k < width / 0.82 - 1; k++) if (Math.random() < (hi() ? 0.88 : 0.6)) sets[Math.floor(Math.random() * L.length)].push([-width / 2 + 0.7 + k * 0.82 + rnd(-0.1, 0.1), H * (i + 1), -i * 1.25 + rnd(-0.12, 0.12), rnd(0.86, 1.02), rnd(-0.35, 0.35), cs[Math.floor(Math.random() * cs.length)]]);
    L.forEach((q, i) => { if (!sets[i].length) return; const t = new T.Group(), a = many(q[0], matte, sets[i].map((e) => e.slice(0, 5)), false), c = many(q[1], matte, sets[i], false); a.userData.keep = c.userData.keep = true; t.add(a, c); g.add(t); crowd.push(t); });
  }).catch(() => { /* trybuna zostaje pusta */ });
  return (t, mood = 0.3) => crowd.forEach((c, i) => { c.position.y = Math.max(0, Math.sin(t * (3.4 + (i % 3) * 0.7) + i * 2)) * 0.42 * mood; });
}

/** Trawa z kęp, przebarwień i opcjonalnych pasów po koszeniu. */
export function grass(size = 400, rep = 40, stripes = 0) {
  const n = 512, tx = canvasTexture(n, n, (c) => {
    const im = c.createImageData(n, n), d = im.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = fbm(x / 64, y / 64, 4, 8), f = grid[(x * 7 + y * 131) & 65535], bl = grid[(x * 3 + (y >> 2) * 977) & 65535], k = 0.62 + a * 0.36 + (f - 0.5) * 0.16 + (bl - 0.5) * 0.3; d[i] = 92 * k + a * 26; d[i + 1] = 124 * k + 8; d[i + 2] = 50 * k; d[i + 3] = 255; }
    c.putImageData(im, 0, 0);
    if (stripes) { c.fillStyle = 'rgba(255,255,210,.07)'; c.fillRect(0, 0, n / 2, n); c.fillStyle = 'rgba(0,30,0,.12)'; c.fillRect(n / 2, 0, n / 2, n); }
  }, [rep, rep]);
  tx.anisotropy = hi() ? 16 : 4;
  const m = new T.Mesh(new T.PlaneGeometry(size, size), surface({ map: tx }, { roughness: 1, envMapIntensity: 0.25 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}
/** Źdźbła trawy tam, gdzie pozwala `free(x, z)`; tylko w wysokiej grafice. */
export function blades(scene, n, w, d, free) {
  if (!hi()) return;
  const b = new Build(); for (let i = 0; i < 7; i++) { const g = new T.PlaneGeometry(0.035, 1, 1, 2), a = g.attributes.position; for (let j = 0; j < a.count; j++) { const y = a.getY(j) + 0.5; a.setXYZ(j, a.getX(j) * (1 - y * 0.85), y * 0.11, y * y * 0.05); } g.deleteAttribute('uv'); const q = g.attributes.normal; for (let j = 0; j < q.count; j++) q.setXYZ(j, 0, 1, 0); g.rotateY(rnd(0, 6)); b.add(g, ['#5d7f35', '#6b8c3c', '#4e702e'][i % 3], { p: [rnd(-0.14, 0.14), 0, rnd(-0.14, 0.14)] }); }
  const L = []; for (let i = 0; i < n * 2 && L.length < n; i++) { const x = rnd(-w, w), z = rnd(-d, d); if (free(x, z)) L.push([x, 0, z, rnd(0.6, 1.5), rnd(0, 6)]); }
  const m = matte.clone(); m.side = T.DoubleSide; scene.add(many(b.geo(), m, L, false));
}
export function ground(color, spots, size = 400, rep = 60) {
  const m = new T.Mesh(new T.PlaneGeometry(size, size), surface({ map: canvasTexture(128, 128, (c, w, h) => speckle(c, w, h, color, spots, 900, 4), [rep, rep]) }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}
