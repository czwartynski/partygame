/* Robi public/ludzie/*.bin z modeli MakeHuman (CC0) z projektu moj-trener.
   Użycie: node grafika/ludzie/buduj.mjs KATALOG_MOJ_TRENER
   Plik: długość nagłówka (uint32), nagłówek JSON, dane. Jednostka: centymetr, zero w środku bioder. */
import fs from 'node:fs';
import vm from 'node:vm';
import { MeshoptSimplifier as MS } from 'meshoptimizer';

const src = process.argv[2], out = new URL('../../public/ludzie/', import.meta.url).pathname;
await MS.ready;
const len = (x, y, z) => Math.hypot(x, y, z) || 1;

function load(file) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8') + ';window.M=window.MODEL_K||window.MODEL||(typeof MODEL!=="undefined"&&MODEL)', ctx);
  const M = ctx.window.M, raw = Uint8Array.from(Buffer.from(M.bin, 'base64')).buffer, parts = {};
  for (const p of M.parts) {
    let o = p.o; const n = p.v, take = (A, c) => { const a = A.from(new A(raw, o, c)); o += a.byteLength; return a; };
    const q = take(Int16Array, n * 3), uv = take(Uint16Array, n * 2), idx = take(Uint16Array, p.i), nor = take(Int8Array, n * 3), si = take(Uint8Array, n * 4), sw = take(Uint8Array, n * 4);
    parts[p.n] = join({ pos: Float32Array.from(q, (x) => x / 200), uv, idx: Uint32Array.from(idx), nor: Float32Array.from(nor, (x) => x / 127), si, sw });
  }
  return { M, parts };
}
/** Łączy wierzchołki o tym samym miejscu i teksturze, bo podział blokuje uproszczenie. */
function join(p) {
  const m = new Map(), keep = [], to = [];
  for (let i = 0; i < p.pos.length / 3; i++) { const k = [0, 1, 2].map((c) => Math.round(p.pos[i * 3 + c] * 200)).join() + ',' + Math.round(p.uv[i * 2] / 40) + ',' + Math.round(p.uv[i * 2 + 1] / 40); let j = m.get(k); if (j === undefined) { j = keep.length; m.set(k, j); keep.push(i); } to.push(j); }
  const pick = (a, n) => { const r = new a.constructor(keep.length * n); keep.forEach((v, i) => { for (let k = 0; k < n; k++) r[i * n + k] = a[v * n + k]; }); return r; };
  return { pos: pick(p.pos, 3), uv: pick(p.uv, 2), nor: pick(p.nor, 3), si: pick(p.si, 4), sw: pick(p.sw, 4), idx: p.idx.map((i) => to[i]) };
}
const weight = (p, i, set) => { let s = 0, t = 0; for (let k = 0; k < 4; k++) { t += p.sw[i * 4 + k]; if (set.has(p.si[i * 4 + k])) s += p.sw[i * 4 + k]; } return s / (t || 1); };

/** Uproszczenie: indeksy z `idx` do `tris` trójkątów, z ochroną kształtu normalnych. */
function simplify(p, idx, tris, open) {
  if (idx.length / 3 <= tris) return idx;
  if (open) return MS.simplify(idx, p.pos, 3, tris * 3, 1)[0];
  return MS.simplifyWithAttributes(idx, p.pos, 3, p.nor, 3, [0.35, 0.35, 0.35], null, tris * 3, 1, ['LockBorder'])[0];
}
function compact(p, idx) {
  const map = new Map(), order = [], ix = new Uint16Array(idx.length);
  idx.forEach((v, i) => { let k = map.get(v); if (k === undefined) { k = order.length; map.set(v, k); order.push(v); } ix[i] = k; });
  const pick = (a, n) => { const r = new a.constructor(order.length * n); order.forEach((v, i) => { for (let k = 0; k < n; k++) r[i * n + k] = a[v * n + k]; }); return r; };
  const q = { idx: ix, pos: pick(p.pos, 3), nor: pick(p.nor, 3), uv: pick(p.uv, 2), si: pick(p.si, 4), sw: pick(p.sw, 4) };
  if (p.f) q.f = pick(p.f, 1);
  return q;
}
/** Wierzchołki leżące w tym samym miejscu (szwy tekstury) dostają wspólny numer. */
function weld(p) { const m = new Map(), id = new Uint32Array(p.pos.length / 3); for (let i = 0; i < id.length; i++) { const k = [0, 1, 2].map((c) => Math.round(p.pos[i * 3 + c] * 200)).join(); if (!m.has(k)) m.set(k, m.size); id[i] = m.get(k); } return { id, n: m.size }; }

/** Koszulka: wygładzona powłoka nad tułowiem; `f` < 0 to materiał, zero to brzeg (cm). */
function shirt(M, body, base = 0.8) {
  const n = body.pos.length / 3, ix = Object.fromEntries(M.bones.map((b, i) => [b, i])), P = body.pos, f = new Float32Array(n);
  const inv = (b) => { const e = M.rest[ix[b]]; const r = [0, 1, 2].map((i) => { const v = [e[i], e[4 + i], e[8 + i]], l = len(...v); return { v: v.map((x) => x / l), t: e[12 + i] / l }; }); return (x, y, z) => r.map((q) => q.v[0] * x + q.v[1] * y + q.v[2] * z + q.t); };
  const arms = ['L', 'R'].map((s) => ({ to: inv('u1' + s), set: new Set(M.bones.map((b, i) => [b, i]).filter(([b]) => b.endsWith(s) && /^(u|f|ha|g)/.test(b)).map(([, i]) => i)) }));
  const neck = M.piv.nk;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    let d = -5 - y; // dół, wpuszczony w spodenki
    if (Math.abs(x) < 14) d = Math.max(d, y - (neck[1] - 1.2 - Math.max(0, z - neck[2]) * 0.42 + Math.abs(x) * 0.28)); // dekolt
    for (const a of arms) if (weight(body, i, a.set) > 0.4) { const q = a.to(x, y, z); d = Math.max(-q[1] - 15.5, -4); }
    f[i] = d;
  }
  const w = weld(body), Q = new Float64Array(w.n * 3), N = new Float64Array(w.n * 3), F = new Float32Array(w.n), W = new Int32Array(w.n).fill(-1);
  for (let i = 0; i < n; i++) { const k = w.id[i]; W[k] = i; F[k] = f[i]; for (let c = 0; c < 3; c++) { Q[k * 3 + c] = P[i * 3 + c]; N[k * 3 + c] = body.nor[i * 3 + c]; } }
  const idx = []; for (let i = 0; i < body.idx.length; i += 3) { const t = [0, 1, 2].map((k) => w.id[body.idx[i + k]]); if (Math.min(...t.map((k) => F[k])) < 1.2 && new Set(t).size === 3) idx.push(...t); }
  // brzeg siatki, który nie jest brzegiem kroju, zostaje na miejscu
  const cnt = new Map(); for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = idx[i + k], b = idx[i + (k + 1) % 3], q = Math.min(a, b) * 1e6 + Math.max(a, b); cnt.set(q, (cnt.get(q) || 0) + 1); }
  const pin = new Uint8Array(w.n); for (const [q, c] of cnt) if (c === 1) pin[Math.floor(q / 1e6)] = pin[q % 1e6] = 1;
  const near = Array.from({ length: w.n }, () => new Set()); for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { near[idx[i + k]].add(idx[i + (k + 1) % 3]); near[idx[i + k]].add(idx[i + (k + 2) % 3]); }
  const O = Q.slice(); let A = Q.slice();
  for (let r = 0; r < 60; r++) { const B = A.slice(); near.forEach((s, k) => { if (!s.size) return; for (let c = 0; c < 3; c++) { let m = 0; for (const j of s) m += A[j * 3 + c]; B[k * 3 + c] = pin[k] ? A[k * 3 + c] : A[k * 3 + c] * 0.4 + m / s.size * 0.6; } });
    near.forEach((s, k) => { if (!s.size) return; let d = 0; for (let c = 0; c < 3; c++) d += (B[k * 3 + c] - O[k * 3 + c]) * N[k * 3 + c]; const y = O[k * 3 + 1], min = base - (base - 0.2) * Math.max(0, Math.min(1, (9 - y) / 5)); if (d < min) for (let c = 0; c < 3; c++) B[k * 3 + c] += N[k * 3 + c] * (min - d); }); A = B; }
  const nor = new Float32Array(w.n * 3); for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => idx[i + k] * 3), u = [0, 1, 2].map((k) => A[b + k] - A[a + k]), v = [0, 1, 2].map((k) => A[c + k] - A[a + k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) nor[q + k] += m[k]; }
  for (let i = 0; i < w.n; i++) { const l = len(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); for (let k = 0; k < 3; k++) nor[i * 3 + k] /= l; }
  // rzut z przodu i z tyłu: współrzędne na numer i pasy
  const uv = new Uint16Array(w.n * 2), si = new Uint8Array(w.n * 4), sw = new Uint8Array(w.n * 4);
  for (let k = 0; k < w.n; k++) { uv[k * 2] = Math.max(0, Math.min(65535, (A[k * 3] / 80 + 0.5) * 65535)); uv[k * 2 + 1] = Math.max(0, Math.min(65535, ((A[k * 3 + 1] + 10) / 80) * 65535)); for (let c = 0; c < 4; c++) { si[k * 4 + c] = body.si[W[k] * 4 + c]; sw[k * 4 + c] = body.sw[W[k] * 4 + c]; } }
  return { shell: { pos: Float32Array.from(A), nor, uv, idx: Uint32Array.from(idx), si, sw, f: F }, f };
}

/** Dwie siatki w jednej. */
function both(a, b) { const r = {}; for (const k of ['pos', 'nor', 'uv', 'si', 'sw', 'f']) { r[k] = new a[k].constructor(a[k].length + b[k].length); r[k].set(a[k]); r[k].set(b[k], a[k].length); } const n = a.pos.length / 3; r.idx = new Uint32Array(a.idx.length + b.idx.length); r.idx.set(a.idx); r.idx.set(b.idx.map((i) => i + n), a.idx.length); return r; }

function write(file, M, parts, extra) {
  const head = { bones: M.bones, rest: M.rest, piv: M.piv, fing: M.fing, hip: M.hip, tw: [M.twR, M.twL], clav: [M.clavavR || M.clavR, M.clavL], sho: [M.shoulderR, M.shoulderL], toe: M.toe, parts: [], ...extra }, bufs = []; let o = 0;
  const push = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); bufs.push(b); o += b.length; const pad = (4 - o % 4) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); o += pad; } };
  for (const [n, p] of Object.entries(parts)) {
    const v = p.pos.length / 3; head.parts.push({ n, o, v, i: p.idx.length, f: p.f ? 1 : 0 });
    push(Int16Array.from(p.pos, (x) => Math.round(x * 200))); push(p.uv); push(p.idx); push(Int8Array.from(p.nor, (x) => Math.round(x * 127))); push(p.si); push(p.sw); if (p.f) push(Int8Array.from(p.f, (x) => Math.max(-127, Math.min(127, Math.round(x * 20)))));
  }
  let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
  const l = Buffer.alloc(4); l.writeUInt32LE(j.length);
  fs.writeFileSync(out + file, Buffer.concat([l, j, ...bufs]));
  console.log(file, (fs.statSync(out + file).size / 1024).toFixed(0) + ' kB', head.parts.map((p) => p.n + ' ' + p.i / 3).join(', '));
}

for (const [k, file] of [['m', '/model.js'], ['k', '/kobieta/model.js']]) {
  const { M, parts } = load(src + file), body = parts.body, a = shirt(M, body), f = a.f, b2 = parts.top && shirt(M, parts.top, 0.35).shell, shell = b2 ? both(a.shell, b2) : a.shell, ix = (r) => new Set(M.bones.map((b, i) => [b, i]).filter(([b]) => r.test(b)).map(([, i]) => i));
  const HD = ix(/^hd$/), HA = ix(/^(ha|g)/), zone = new Uint8Array(f.length);
  for (let i = 0; i < f.length; i++) zone[i] = weight(body, i, HD) > 0.6 ? 0 : weight(body, i, HA) > 0.6 ? 1 : 2;
  const split = [[], [], []];
  for (let i = 0; i < body.idx.length; i += 3) { const t = body.idx.subarray(i, i + 3); if (Math.max(f[t[0]], f[t[1]], f[t[2]]) < -2.5) continue; split[Math.max(zone[t[0]], zone[t[1]], zone[t[2]])].push(...t); }
  for (const [lod, [h, d, b, s, sh, bt, ha]] of [['2', [15000, 7000, 11000, 9000, 3300, 3100, 3600]], ['1', [2100, 700, 1300, 900, 420, 420, 700]], ['0', [190, 30, 230, 220, 80, 50, 90]]]) {
    const res = {};
    const idx = split.map((q, i) => simplify(body, Uint32Array.from(q), [h, d, b][i], lod === '0'));
    const one = new Uint32Array(idx.reduce((a, q) => a + q.length, 0)); let o = 0; for (const q of idx) { one.set(q, o); o += q.length; }
    res.body = compact(body, one);
    res.shirt = compact(shell, simplify(shell, shell.idx, s, lod === '0'));
    res.shorts = compact(parts.shorts, simplify(parts.shorts, parts.shorts.idx, sh, lod === '0'));
    res.shoes = compact(parts.shoes, simplify(parts.shoes, parts.shoes.idx, bt, lod === '0'));
    const hair = parts.hair || parts.short02;
    res.hair = compact(hair, simplify(hair, hair.idx, ha, lod === '0'));
    if (lod !== '0') { res.brow = compact(parts.brow, parts.brow.idx); res.eyes = compact(parts.eyes, parts.eyes.idx); }
    write(k + lod + '.bin', M, res, { sex: k });
  }
  const d = k === 'm' ? src + '/' : src + '/kobieta/';
  for (const t of ['skin.jpg', 'hair.png', 'brow.png']) fs.copyFileSync(d + t, out + k + '-' + t);
}
fs.copyFileSync(src + '/eye.jpg', out + 'eye.jpg'); fs.copyFileSync(src + '/shoe.jpg', out + 'shoe.jpg');
