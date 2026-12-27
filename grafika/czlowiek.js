import { T, hi, beforeDraw } from './swiat.js';

/* Człowiek z MakeHumana (CC0): siatka z wagami kości i pełna kinematyka. W środku liczymy w centymetrach, U zamienia je na jednostki sceny. */
export const U = 0.0128;
const D = Math.PI / 180, v3 = (x, y, z) => new T.Vector3(x, y, z), arr = (a) => v3(a[0], a[1], a[2]), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const X = v3(1, 0, 0), Y = v3(0, 1, 0), ONE = v3(1, 1, 1);
const about = (a, d) => new T.Quaternion().setFromAxisAngle(a, d), eul = (x, y, z, o) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, o || 'XYZ'));
const basis = (a, b, c) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a, b, c));
const frame = (down, x) => { const b = down.clone().negate().normalize(), a = x.clone().addScaledVector(b, -x.dot(b)).normalize(); return basis(a, b, v3(0, 0, 0).crossVectors(a, b)); };

const data = {}, tex = {}, waits = {};
/** Pobiera oba modele w podanej dokładności: 2 wysoka, 1 lekka, 0 widownia. */
export function people(lod) {
  if (!waits[lod]) waits[lod] = Promise.all(['m', 'k'].map((s) => fetch('ludzie/' + s + lod + '.bin').then((r) => { if (!r.ok) throw new Error('Brak modelu'); return r.arrayBuffer(); }).then((b) => { data[s + lod] = parse(b); })));
  return waits[lod];
}
export const ready = (lod) => !!(data['m' + lod] && data['k' + lod]);
function parse(buf) {
  const n = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n;
  M.geo = {};
  for (const p of M.parts) {
    let o = at + p.o; const g = new T.BufferGeometry(), take = (A, c) => { const a = new A(buf, o, c); o += Math.ceil(a.byteLength / 4) * 4; return a; };
    const pos = Float32Array.from(take(Int16Array, p.v * 3), (x) => x / 200);
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.BufferAttribute(take(Uint16Array, p.v * 2), 2, true));
    g.setIndex(new T.BufferAttribute(take(Uint16Array, p.i), 1));
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(take(Int8Array, p.v * 3), (x) => x / 127), 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(Uint16Array.from(take(Uint8Array, p.v * 4)), 4));
    const w = Float32Array.from(take(Uint8Array, p.v * 4)); for (let i = 0; i < w.length; i += 4) { const s = w[i] + w[i + 1] + w[i + 2] + w[i + 3]; for (let k = 0; k < 4; k++) w[i + k] /= s; }
    g.setAttribute('skinWeight', new T.BufferAttribute(w, 4));
    if (p.f) g.setAttribute('edge', new T.BufferAttribute(Float32Array.from(take(Int8Array, p.v), (x) => x / 20), 1));
    M.geo[p.n] = g;
  }
  M.ix = Object.fromEntries(M.bones.map((b, i) => [b, i]));
  M.inv = M.rest.map((a) => new T.Matrix4().fromArray(a));
  M.rq = {}; for (const s of 'LR') for (const b of ['u1', 't1']) { const e = M.rest[M.ix[b + s]], r = (i) => v3(e[i], e[4 + i], e[8 + i]).normalize(); M.rq[b + s] = basis(r(0), r(1), r(2)); }
  return M;
}
function texture(f, srgb = true) { const k = f + srgb; if (!tex[k]) { tex[k] = new T.TextureLoader().load('ludzie/' + f); if (srgb) tex[k].colorSpace = T.SRGBColorSpace; tex[k].anisotropy = 4; tex[k].flipY = true; } return tex[k]; }

const cache = {};
function mat(key, o, extra) {
  const k = (hi() ? 'h' : 'l') + key;
  if (cache[k]) return cache[k];
  const m = hi() ? new T.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.55, ...o, ...extra }) : new T.MeshLambertMaterial(o);
  return (cache[k] = m);
}
const SKIN = [[1, 1, 1], [1.03, 0.95, 0.9], [0.82, 0.68, 0.58], [0.52, 0.38, 0.3], [0.96, 0.84, 0.72]], HAIR = { m: [[1, 1, 1], [0.5, 0.45, 0.42], [2.2, 1.7, 1.05], [1.7, 0.85, 0.5], [1.9, 1.85, 1.8]], k: [[1, 1, 1], [0.45, 0.36, 0.32], [1.75, 1.5, 1.05], [1.5, 0.72, 0.42], [0.8, 0.6, 0.5]] };
const rgb = (a) => new T.Color(a[0], a[1], a[2]);

/** Koszulka: kolor gracza, z przodu znak, z tyłu numer. */
function jersey(o) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 256;
  const dark = '#' + new T.Color(o.shirt).multiplyScalar(0.42).getHexString();
  g.fillStyle = o.shirt; g.fillRect(0, 0, 512, 256);
  g.fillStyle = dark; for (const q of [0, 256]) { g.fillRect(q, 0, 64, 256); g.fillRect(q + 192, 0, 64, 256); }
  g.fillStyle = 'rgba(255,255,255,.9)'; for (const q of [0, 256]) { g.fillRect(q + 63, 0, 3, 256); g.fillRect(q + 190, 0, 3, 256); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '46px sans-serif'; g.fillText(o.mark || '', 128, 104);
  g.font = '800 84px Baloo, sans-serif'; g.fillText(o.no === undefined ? '' : o.no, 384, 118);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const m = hi() ? new T.MeshStandardMaterial({ map: t, roughness: 0.82, envMapIntensity: 0.4, side: T.DoubleSide }) : new T.MeshLambertMaterial({ map: t, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float edge;varying float vE;varying float vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=edge;vF=normal.z;');
    s.fragmentShader = 'varying float vE;varying float vF;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if(vE>0.)discard;vec2 ju=vMapUv;ju.x=vF>0.?ju.x*.5:1.-ju.x*.5;diffuseColor*=texture2D(map,ju);diffuseColor.rgb*=vE>-.7?.72:1.;');
  };
  m.customProgramCacheKey = () => 'koszulka';
  return m;
}

/* Wektor pozy: miednica 0-2, tułów 3-5, głowa 6-8, ręce 9/16 (bark x,y,z, łokieć, skręt, nadgarstek, chwyt), nogi 23/27 (udo x,y,z, kolano), skok 31. */
const N = 32;
/** Strona 0 to x < 0 (prawa ręka i noga postaci), strona 1 to x > 0. */
export class Human {
  constructor(o = {}) {
    this.o = o; this.lod = o.lod === undefined ? (hi() ? 2 : 1) : o.lod;
    this.g = new T.Group(); this.g.scale.setScalar(U);
    this.now = new Float32Array(N); this.to = new Float32Array(N);
    this.hand = [0, 1].map(() => ({ p: v3(0, 0, 0), pole: v3(0, 0, 0), w: 0, on: 0, dir: null, palm: null }));
    this.foot = [0, 1].map(() => ({ p: v3(0, 0, 0), pitch: 0, w: 0, on: 0 }));
    this.rate = 13; this.first = true; this.hip = null;
    this.wrist = [v3(0, 0, 0), v3(0, 0, 0)]; this.headAt = v3(0, 0, 0); this.chestAt = v3(0, 0, 0); this.ankle = [v3(0, 0, 0), v3(0, 0, 0)]; this.handQ = [new T.Quaternion(), new T.Quaternion()];
    if (ready(this.lod)) this.build(); else people(this.lod).then(() => this.build()).catch(() => { /* scena działa dalej bez postaci */ });
  }
  build() {
    const o = this.o, s = o.sex === 'k' ? 'k' : 'm', M = this.M = data[s + this.lod];
    this.bones = M.bones.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    this.skel = new T.Skeleton(this.bones, M.inv);
    const metal = o.bot, sk = (o.skin || 0) % SKIN.length, hr = (o.hair || 0) % 5, steel = (c, r) => (hi() ? new T.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: r, envMapIntensity: 1.1 }) : new T.MeshPhongMaterial({ color: c, specular: '#8899a0', shininess: 60 }));
    this.shirt = jersey(o);
    const ms = {
      body: metal ? cache['b' + hi()] || (cache['b' + hi()] = steel('#b4c0c8', 0.36)) : mat('s' + s + sk, { map: texture(s + '-skin.jpg'), color: rgb(SKIN[sk]) }, { roughness: 0.52, bumpMap: texture(s + '-skin.jpg', false), bumpScale: 0.4 }),
      shirt: this.shirt,
      shorts: mat('p' + (o.shorts || '#1d2b3a'), { color: o.shorts || '#1d2b3a', side: T.DoubleSide }, { roughness: 0.85 }),
      shoes: mat('b', { map: texture('shoe.jpg'), side: T.DoubleSide }),
      hair: mat('h' + s + hr, { map: texture(s + '-hair.png'), color: rgb(HAIR[s][hr]), alphaTest: 0.5, side: T.DoubleSide }, { roughness: 0.6 }),
      brow: mat('r' + s, { map: texture(s + '-brow.png'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      eyes: metal ? cache['e' + hi()] || (cache['e' + hi()] = new T.MeshBasicMaterial({ color: '#5ff2ff' })) : mat('e', { map: texture('eye.jpg') }, { roughness: 0.12 }),
    };
    for (const n in M.geo) {
      if (metal && (n === 'hair' || n === 'brow')) continue;
      if (this.lod === 0) continue;
      const m = new T.SkinnedMesh(M.geo[n], ms[n]);
      m.bindMode = 'detached'; m.bind(this.skel, new T.Matrix4()); m.frustumCulled = false; m.castShadow = n !== 'brow' && n !== 'eyes'; m.receiveShadow = true;
      this.g.add(m);
    }
    this.solve();
  }
  /** Przesuwa pozę w stronę celu; łagodnie, więc zmiany ruchu nie skaczą. */
  update(dt) {
    const k = this.first ? 1 : 1 - Math.exp(-dt * this.rate), q = this.first ? 1 : 1 - Math.exp(-dt * 11);
    this.first = false;
    for (let i = 0; i < N; i++) this.now[i] += (this.to[i] - this.now[i]) * (i === 31 ? Math.min(1, k * 2) : k);
    for (const h of [...this.hand, ...this.foot]) h.w += (h.on - h.w) * q;
    if (this.M) this.solve();
  }
  put(n, p, q) { this.bones[this.M.ix[n]].matrixWorld.compose(p, q, ONE); }
  limb(a, b, o, base, q, rq) { // górna połowa uda i ramienia skręca się tylko w części
    const B = base.clone().multiply(rq), sw = new T.Quaternion().setFromUnitVectors(Y.clone().applyQuaternion(B), Y.clone().applyQuaternion(q)).multiply(B);
    this.put(a, o, sw.slerp(q, 0.5)); this.put(b, o, q);
  }
  ik(a, b, l1, l2, pole) {
    const d = b.clone().sub(a), n = clamp(d.length(), Math.abs(l1 - l2) + 0.5, (l1 + l2) * 0.998); d.normalize();
    const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 0.0001) p.set(0, 0, 1); p.normalize();
    const c = clamp((l1 * l1 + n * n - l2 * l2) / (2 * l1 * n), -1, 1);
    return { mid: a.clone().addScaledVector(d, l1 * c).addScaledVector(p, l1 * Math.sqrt(1 - c * c)), end: a.clone().addScaledVector(d, n), d, p };
  }
  solve() {
    const P = this.now, M = this.M, pq = eul(P[0], P[1], P[2], 'YXZ');
    // nogi najpierw względem bioder, żeby wiedzieć, na jakiej wysokości stoi ciało
    const legs = [0, 1].map((i) => {
      const s = i ? 1 : -1, l = 23 + i * 4, hip = v3(M.hip[0] * s, M.hip[1], M.hip[2]).applyQuaternion(pq), tq = pq.clone().multiply(eul(P[l], P[l + 1], P[l + 2], 'XZY')), kn = hip.clone().add(v3(0, -43, 0).applyQuaternion(tq)), sq = tq.clone().multiply(about(X, P[l + 3])), an = kn.clone().add(v3(0, -42, 0).applyQuaternion(sq));
      const down = v3(0, -1, 0).applyQuaternion(sq), fwd = v3(0, 0, 1).applyQuaternion(tq), yaw = Math.atan2(fwd.x, fwd.z) * 0.8, th = Math.atan2(-(down.x * Math.sin(yaw) + down.z * Math.cos(yaw)), -down.y), pitch = clamp(0, th - 0.42, th + 0.75);
      return { i, hip, tq, kn, sq, an, fq: eul(pitch, yaw, 0, 'YXZ'), pitch };
    });
    let low = 1e9; const touch = (p, r) => { low = Math.min(low, p.y - r); };
    for (const l of legs) { touch(l.an.clone().add(v3(0, -8.5, -4).applyQuaternion(l.fq)), 0); touch(l.an.clone().add(v3(0, -8.5, 13).applyQuaternion(l.fq)), 0); }
    // kręgosłup
    const sp = [['pel', 0], ['s5', 0.2], ['s4', 0.25], ['s3', 0.25], ['s2', 0.2], ['che', 0.1]], chain = []; let q = pq.clone(), p = v3(0, 0, 0), last = v3(0, 0, 0);
    const step = (n, x, y, z) => { const c = arr(M.piv[n]); p = p.clone().add(c.clone().sub(last).applyQuaternion(q)); last = c; q = q.clone().multiply(eul(x, y, z, 'ZXY')); chain.push([n, p, q]); };
    for (const [n, f] of sp) step(n, P[3] * f, P[4] * f, P[5] * f);
    const cq = q, cp = p, c0 = last;
    step('nk', P[6] * 0.45, P[7] * 0.4, P[8] * 0.5); step('hd', P[6] * 0.55, P[7] * 0.6, P[8] * 0.5);
    touch(v3(0, 0, 0), 11); touch(cp, 12); touch(p, 10);
    let H = this.hip === null ? -low + P[31] / U : this.hip / U; // ciało opiera się o ziemię najniższym punktem
    const lift = v3(0, H, 0), chest = (a) => arr(a).sub(c0).applyQuaternion(cq).add(cp).add(lift);
    for (const [n, a, b] of chain) this.put(n, a.clone().add(lift), b);
    this.headAt.copy(p).add(lift).multiplyScalar(U); this.chestAt.copy(cp).add(lift).multiplyScalar(U);
    for (const l of legs) {
      const z = l.i ? 'L' : 'R', f = this.foot[l.i];
      for (const k of ['hip', 'kn', 'an']) l[k].add(lift);
      if (f.w > 0.01) { // stopa trzymana w miejscu
        const goal = l.an.clone().lerp(f.p.clone().multiplyScalar(1 / U).add(v3(0, 8.5, 0)), f.w), k = this.ik(l.hip, goal, 43, 42, v3(0, 0, 1).applyQuaternion(l.tq));
        const hx = v3(0, 0, 0).crossVectors(k.d.clone().negate(), k.p); l.kn = k.mid; l.an = k.end; l.tq = frame(k.mid.clone().sub(l.hip), hx); l.sq = frame(k.end.clone().sub(k.mid), hx); l.fq.slerp(eul(f.pitch, 0, 0), f.w);
      }
      this.limb('t1' + z, 't2' + z, l.hip, pq, l.tq, M.rq['t1' + z]); this.put('sh' + z, l.kn, l.sq); this.put('ft' + z, l.an, l.fq); this.ankle[l.i].copy(l.an).multiplyScalar(U);
      const near = l.an.y < 26 ? clamp(l.pitch, 0, 0.9) : 0;
      this.put('to' + z, arr(M.toe).applyQuaternion(l.fq).add(l.an), l.fq.clone().multiply(about(X, -near)));
    }
    for (const i of [0, 1]) this.arm(i, i ? 1 : -1, i ? 'L' : 'R', chest, cq);
    this.skel.pose0 = true;
  }
  arm(i, s, z, chest, cq) {
    const P = this.now, M = this.M, a = 9 + i * 7, h = this.hand[i], C = arr(M.clav[i]), S = arr(M.sho[i]);
    const rel = eul(P[a], P[a + 1], P[a + 2], 'XZY'), dir = v3(0, -1, 0).applyQuaternion(rel), goal = h.w > 0.01 ? h.p.clone().multiplyScalar(1 / U) : null;
    if (goal) dir.lerp(goal.clone().sub(chest(M.sho[i])).normalize().applyQuaternion(cq.clone().invert()), h.w).normalize();
    // łopatka i obojczyk idą za ramieniem
    const up = clamp((Math.acos(clamp(-dir.y, -1, 1)) / D - 45) / 135, 0, 1) * 30 * D, cl = cq.clone().multiply(eul(0, -Math.max(-0.7, dir.z) * 13 * s * D, up * s)), cv = chest(M.clav[i]), sh = S.sub(C).applyQuaternion(cl).add(cv);
    this.put('cl' + z, cv, cl);
    let uq = cq.clone().multiply(rel), el = sh.clone().add(v3(0, -29, 0).applyQuaternion(uq)), fq = uq.clone().multiply(about(X, P[a + 3])), wr = el.clone().add(v3(0, -26, 0).applyQuaternion(fq));
    if (goal) {
      const pole = v3(0, 0, -1).applyQuaternion(uq).lerp(h.pole.lengthSq() ? h.pole.clone().normalize() : v3(s * 0.5, -1, -0.4).normalize(), h.w), palmAt = (d) => wr.clone().lerp(goal.clone().addScaledVector(d, -8.6), h.w);
      let k = this.ik(sh, palmAt(h.dir || goal.clone().sub(sh).normalize()), 29, 26, pole);
      if (!h.dir) for (let j = 0; j < 2; j++) k = this.ik(sh, palmAt(k.end.clone().sub(k.mid).normalize()), 29, 26, pole);
      const hx = v3(0, 0, 0).crossVectors(k.d.clone().negate(), k.p.clone().negate());
      el = k.mid; wr = k.end; uq = frame(el.clone().sub(sh), hx); fq = frame(wr.clone().sub(el), hx);
    }
    this.limb('u1' + z, 'u2' + z, sh, cl, uq, M.rq['u1' + z]);
    let hq, tw = P[a + 4] * s;
    if (h.dir && h.palm && h.w > 0.4) { // dłoń ustawiona wprost: kierunek palców i oś kostek
      hq = frame(h.dir, h.palm.clone().multiplyScalar(s)); const c = v3(1, 0, 0).applyQuaternion(hq).applyQuaternion(fq.clone().invert()); tw = -(Math.atan2(c.z, c.x) - M.tw[i]); tw = Math.atan2(Math.sin(tw), Math.cos(tw));
    } else hq = fq.clone().multiply(about(Y, tw - M.tw[i])).multiply(about(X, P[a + 5]));
    this.put('f1' + z, el, fq.clone().multiply(about(Y, tw * 0.3))); this.put('f2' + z, el, fq.clone().multiply(about(Y, tw * 0.8))); this.put('ha' + z, wr, hq);
    this.wrist[i].copy(wr).addScaledVector(v3(0, -1, 0).applyQuaternion(hq), 7).multiplyScalar(U); this.handQ[i].copy(hq);
    const g = 0.22 + P[a + 6] * 0.78;
    for (let n = 1; n < 6; n++) {
      let o = null, l = null, r = hq.clone();
      for (let j = 1; j < 4; j++) {
        const nm = 'g' + n + j + z, f = arr(M.fing[nm]); o = o ? o.clone().add(f.clone().sub(l).applyQuaternion(r)) : f.clone().applyQuaternion(hq).add(wr); l = f;
        r = n > 1 ? r.clone().multiply(about(X, g * [62, 82, 48][j - 1] * D)) : r.clone().multiply(about(Y, g * [34, 8, 0][j - 1] * s * D)).multiply(about(X, g * [8, 30, 40][j - 1] * D));
        this.put(nm, o, r);
      }
    }
  }
}

/** Zapieka pozę najprostszego modelu w zwykłe siatki: [ciało z kolorami, koszulka]. */
export function bake(sex, set) {
  const h = new Human({ sex, lod: 0, shirt: '#ffffff' }); set(h); h.update(1);
  const M = h.M, mats = h.bones.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, M.inv[i])), C = { body: '#c98f6d', shorts: '#2c3a52', shoes: '#e8e8e8', hair: '#3a2820' };
  const run = (names) => {
    const pos = [], nor = [], col = [];
    for (const n of names) {
      const g = M.geo[n], A = g.attributes, c = new T.Color(C[n] || '#ffffff'), v = v3(0, 0, 0), w = v3(0, 0, 0), ix = g.index.array;
      for (const i of ix) {
        for (const [at, out, k] of [[A.position, pos, U], [A.normal, nor, 1]]) {
          w.set(0, 0, 0);
          for (let j = 0; j < 4; j++) { const f = A.skinWeight.array[i * 4 + j]; if (!f) continue; v.fromBufferAttribute(at, i); if (k === 1) v.transformDirection(mats[A.skinIndex.array[i * 4 + j]]); else v.applyMatrix4(mats[A.skinIndex.array[i * 4 + j]]); w.addScaledVector(v, f); }
          out.push(w.x * k, w.y * k, w.z * k);
        }
        col.push(c.r, c.g, c.b);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
  };
  return [run(['body', 'shorts', 'shoes', 'hair']), run(['shirt'])];
}
export { beforeDraw };
