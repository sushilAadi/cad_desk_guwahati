// Furniture. Positions and sizes (feet) are read from the architect's furniture layout; shapes and colours are a design idea.
import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const F = 0.3048, PI = Math.PI;
let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

// ---- shapes, in metres ----
const soften = (t, k = 0.72) => t + (Math.sin(t * PI / 2) - t) * k; // more points near the edges
function pillow(w, h, d, r, bulge = 0, n = 7) { // box with round edges and a soft swell
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const g = new T.BoxGeometry(2, 2, 2, n, Math.max(3, n >> 1), n), p = g.attributes.position, a = new T.Vector3(), c = new T.Vector3(), H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const u = soften(p.getX(i)), v = soften(p.getY(i)), q = soften(p.getZ(i)); a.set(u * H[0], v * H[1], q * H[2]);
    c.set(...[0, 1, 2].map(k => Math.max(r - H[k], Math.min(H[k] - r, a.getComponent(k))))); a.sub(c); if (a.lengthSq() > 1e-12) a.setLength(r); a.add(c);
    a.y += Math.sign(v) * bulge * (1 - u * u) * (1 - q * q) * Math.min(1, Math.abs(v) * 1.5); p.setXYZ(i, a.x, a.y, a.z);
  }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); const s = mergeVertices(g, 1e-5); s.computeVertexNormals(); return s.toNonIndexed();
}
const block = (w, h, d, r = 0.004) => r ? pillow(w, h, d, r, 0, 3) : new T.BoxGeometry(w, h, d).toNonIndexed();
const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), n).toNonIndexed();
const rod = (r, h, n = 12, r2 = r) => new T.CylinderGeometry(r, r2, h, n).toNonIndexed();
function wire(points, r, closed = false, n = 24) { return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed), n, r, 7, closed).toNonIndexed(); }
function drape(w, h, folds, deep) { // hanging cloth
  const g = new T.PlaneGeometry(w, h, folds * 8, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / h; p.setZ(i, Math.sin(u * folds * 2 * PI + v * 0.5) * deep * (0.75 + v * 0.35)); p.setX(i, p.getX(i) * (1 - 0.06 * Math.sin(v * PI))); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
function leaf(len, wide, bend) {
  const g = new T.PlaneGeometry(1, 1, 2, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, s = p.getX(i) * 2, half = Math.sin(Math.pow(t, 0.75) * PI) * wide / 2; p.setXYZ(i, s * half, len * (t - bend * t * t * 0.35), len * bend * t * t * 0.7 + Math.abs(s) * half * 0.25); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
function trueSize(g, m) { // texture positions in metres, wood grain along the longest side
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new T.Vector3()).toArray(), long = s.indexOf(Math.max(...s)), wood = m === 'teak', p = g.attributes.position, uv = new Float32Array(p.count * 2), ox = rnd() * 3, oy = rnd() * 3, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const e = b.toArray().map(Math.abs), q = e.indexOf(Math.max(...e));
    for (let k = i; k < i + 3; k++) { const o = [p.getX(k), p.getY(k), p.getZ(k)]; let u, v; if (wood) { u = q === long ? o[(long + 1) % 3] : o[3 - long - q]; v = (q === long ? o[(long + 2) % 3] : o[long]) / 3; } else { u = q === 0 ? o[2] : o[0]; v = q === 1 ? o[2] : o[1]; } uv[k * 2] = u + ox; uv[k * 2 + 1] = v + oy; }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}

// ---- a set of pieces for one floor ----
class Kit {
  constructor() { this.by = {}; this.blocks = []; this.m = new T.Matrix4(); this.name = ''; }
  // stand at (x, y); turn: which way the front looks, 0 = east (+y), 90 = north (+x)
  at(name, x, y, turn = 0, z = 0) { this.name = name; this.o = [x, y, z, turn * PI / 180]; this.m.makeRotationY(turn * PI / 180).setPosition(x * F, z * F, y * F); return this; }
  add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, keep = false) { // x to the side, y up, z to the front; feet
    if (!keep) trueSize(g, m); const t = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x * F, y * F, z * F); g.applyMatrix4(t.premultiply(this.m)); g.deleteAttribute('tangent'); (this.by[m] ??= []).push(g); return this;
  }
  box(m, x, y, z, w, h, d, r = 0.004) { return this.add(m, block(w * F, h * F, d * F, r), x, y + h / 2, z); } // y is the underside
  soft(m, x, y, z, w, h, d, r = 0.12, b = 0.06, rx = 0, ry = 0) { return this.add(m, pillow(w * F, h * F, d * F, r * F, b * F), x, y + h / 2, z, rx, ry); }
  rod(m, x, y, z, r, h, r2 = r) { return this.add(m, rod(r * F, h * F, 14, r2 * F), x, y + h / 2, z); }
  turn(m, x, y, z, pts, n) { return this.add(m, lathe(pts.map(p => [p[0] * F, p[1] * F]), n), x, y, z); }
  solid(x0, z0, x1, z1, h, y = 0) { // where nobody can walk
    const [X, Y, Z, t] = this.o, c = Math.cos(t), s = Math.sin(t), w = (a, b) => [X + a * c + b * s, Y - a * s + b * c], q = Math.abs(Math.sin(2 * t)) > 0.01 ? 4 : 1;
    for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) { const p = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(e => w(x0 + (x1 - x0) * e[0] / q, z0 + (z1 - z0) * e[1] / q)); this.blocks.push({ name: this.name, b: [Math.min(...p.map(e => e[0])), Math.min(...p.map(e => e[1])), Z + y, Math.max(...p.map(e => e[0])), Math.max(...p.map(e => e[1])), Z + y + h] }); }
    return this;
  }
  legs(m, w, d, h, r = 0.05, z = 0, inset = 0.18) { for (const a of [-1, 1]) for (const b of [-1, 1]) this.rod(m, a * (w / 2 - inset), 0, z + b * (d / 2 - inset), r, h, r * 0.75); return this; }
  // things that stand on other things
  books(x, y, z, n = 3) { let h = y; const c = ['clothC', 'clothD', 'paper', 'clothB']; for (let i = 0; i < n; i++) { const t = 0.09 + rnd() * 0.05; this.add(c[(i + (x * 7 | 0) + 8) % 4], block(0.72 * F, t * F, 0.52 * F, 0.002), x, h + t / 2, z, 0, (rnd() - 0.5) * 0.5); h += t; } return this; }
  lamp(x, y, z, s = 1) { this.turn('ceramic', x, y, z, [[0, 0], [0.24, 0], [0.27, 0.04], [0.3, 0.2], [0.26, 0.42], [0.12, 0.56], [0.05, 0.62], [0.05, 0.8], [0, 0.8]].map(p => [p[0] * s, p[1] * s])); return this.turn('shade', x, y, z, [[0.46 * s, 0.72 * s], [0.34 * s, 1.35 * s]]); }
  vase(x, y, z, m = 'clay2', s = 1) { this.turn(m, x, y, z, [[0, 0], [0.16, 0], [0.26, 0.18], [0.27, 0.34], [0.16, 0.55], [0.09, 0.64], [0.12, 0.74], [0.1, 0.74], [0.07, 0.64], [0, 0.5]].map(p => [p[0] * s, p[1] * s])); return this; }
  bowl(x, y, z, m = 'ceramic', r = 0.42, fruit = true) { this.turn(m, x, y, z, [[0, 0], [r * 0.4, 0], [r * 0.8, r * 0.2], [r, r * 0.5], [r * 0.95, r * 0.5], [r * 0.72, r * 0.24], [0, r * 0.12]]); if (fruit) for (let i = 0; i < 5; i++) this.add(i % 2 ? 'clothC' : 'fruit', new T.SphereGeometry(r * 0.27 * F, 12, 9).toNonIndexed(), x + (i ? Math.cos(i * PI / 2) * r * 0.4 : 0), y + r * (i ? 0.44 : 0.68), z + (i ? Math.sin(i * PI / 2) * r * 0.4 : 0)); return this; }
  plant(x, y, z, s = 1, room = null, n = 22) { // room: x0, y0, x1, y1 that the leaves must stay inside
    const first = (this.by.leaf ??= []).length;
    this.turn('ceramicD', x, y, z, [[0, 0], [0.42, 0], [0.55, 0.9], [0.58, 1.05], [0.5, 1.05], [0.48, 0.92], [0, 0.92]].map(p => [p[0] * s, p[1] * s]));
    for (let i = 0; i < n; i++) { const a = i * 2.399, up = 1 - i / n, len = (1.5 + up * 1.5) * s * F, stem = (0.4 + up * 1.5) * s, bend = 0.35 + (1 - up) * 0.75, cx = Math.sin(a) * 0.13 * s, cz = Math.cos(a) * 0.13 * s; this.add('leafstem', wire([[0, 0, 0], [Math.sin(a) * 0.03 * s, stem * F * 0.5, Math.cos(a) * 0.03 * s], [Math.sin(a) * 0.06 * s, stem * F, Math.cos(a) * 0.06 * s]], 0.004 * s, false, 4), x + cx, y + 0.9 * s, z + cz); this.add('leaf', leaf(len, len * 0.36, bend), x + cx + Math.sin(a) * 0.2 * s, y + 0.88 * s + stem, z + cz + Math.cos(a) * 0.2 * s, 0.25 + (1 - up) * 0.55, a, 0); }
    if (room) for (const g of this.by.leaf.slice(first)) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, Math.max(room[0] * F, Math.min(room[2] * F, p.getX(i))), p.getY(i), Math.max(room[1] * F, Math.min(room[3] * F, p.getZ(i)))); }
    return this;
  }
  art(name, x, y, turn, z, w, h, pic) { this.at(name, x, y, turn, z); this.box('teak', 0, 0, 0.05, w, h, 0.1, 0.003); const g = new T.PlaneGeometry((w - 0.16) * F, (h - 0.16) * F).toNonIndexed(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) + pic) / 3); return this.add('art', g, 0, h / 2, 0.115, 0, 0, 0, true); }
}

// ---- pieces ----
const K = Kit.prototype;
K.bed = function (w, len, tone, style) { // stands with its head at the wall
  const c = tone, y = 0.45; this.box('teak', 0, y, len / 2 + 0.1, w - 0.1, 0.5, len - 0.3, 0.008); for (const a of [-1, 1]) for (const b of [0.7, len - 0.6]) this.box('metal', a * (w / 2 - 0.5), 0, b, 0.16, y, 0.16);
  const n = Math.round(w / 0.9); this.box('teak', 0, 0.45, 0.06, w, 3.15, 0.12); for (let i = 0; i < n; i++) this.soft('clothA', (i - (n - 1) / 2) * (w / n), 1.35, 0.23, w / n - 0.015, 2.3, 0.3, 0.13, 0.03);
  this.soft('sheet', 0, 0.92, len / 2 + 0.12, w - 0.22, 0.72, len - 0.5, 0.16, 0.02);
  const from = len * 0.36, L = len - from + 0.02; this.soft('sheet', 0, 0.98, from + L / 2 - 0.06, w - 0.06, 0.78, L - 0.12, 0.18, 0.07); this.soft('clothA', 0, 1.62, from + 0.25, w - 0.05, 0.22, 0.75, 0.1, 0.03);
  this.soft(c, 0, 1.02, len - 1.42, w + 0.02, 0.86, 1.5, 0.17, 0.05); // blanket across the foot
  for (const a of [-1, 1]) { this.soft('sheet', a * w * 0.235, 1.62, 1.05, w * 0.42, 0.42, 1.35, 0.2, 0.1, -0.42); this.soft(style ? 'clothB' : 'clothA', a * w * 0.22, 1.72, 1.55, w * 0.34, 0.36, 1.1, 0.17, 0.1, -0.75); }
  this.soft(c, 0, 1.76, 2.02, 1.5, 0.32, 0.85, 0.15, 0.09, -0.9);
  return this.solid(-w / 2, 0, w / 2, len, 2);
};
K.night = function (w, d, style = 0) { this.box('teak', 0, 0.5, d / 2, w, 1.25, d, 0.008); this.box('metal', 0, 1.1, d + 0.003, w - 0.08, 0.02, 0.012, 0).box('metal', 0, 1.52, d + 0.03, 0.5, 0.05, 0.06, 0).box('metal', 0, 0.86, d + 0.03, 0.5, 0.05, 0.06, 0); this.legs('metal', w, d, 0.5, 0.045, d / 2, 0.16); this.lamp(-w * 0.12, 1.75, d * 0.42, 0.95); if (style) this.books(w * 0.26, 1.75, d * 0.6, 2); else this.vase(w * 0.3, 1.75, d * 0.62, 'clay2', 0.5); return this.solid(-w / 2, 0, w / 2, d, 3); };
K.wardrobe = function (w, d) { const h = 7.4, n = Math.max(3, Math.round(w / 1.4)); this.box('metal', 0, 0, d / 2 - 0.06, w - 0.08, 0.25, d - 0.14, 0); this.box('teak', 0, 0.25, (d - 0.08) / 2, w, h - 0.25, d - 0.08, 0.003); const q = (w - 0.06) / n; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * q; this.box('teak', x, 0.3, d - 0.04, q - 0.025, h - 0.38, 0.07, 0.003); this.box('metal', x + (i % 2 ? -1 : 1) * (q / 2 - 0.12), 2.9, d + 0.05, 0.045, 1.5, 0.09, 0.002); } return this.solid(-w / 2, 0, w / 2, d, h); };
K.sofa = function (w, d, seats, o = {}) { // back at the rear
  const c = o.cloth ?? 'clothA', al = o.left ?? 0.42, ar = o.right ?? 0.42, in0 = -w / 2 + al, in1 = w / 2 - ar, W = in1 - in0, bk = 0.5, mid = (in0 + in1) / 2;
  this.box('teak', 0, 0.35, d / 2, w - 0.1, 0.18, d - 0.12, 0.006); for (const a of [-1, 1]) for (const b of [0.22, d - 0.22]) this.rod('metal', a * (w / 2 - 0.25), 0, b, 0.055, 0.36, 0.04);
  this.soft(c, 0, 0.52, d / 2, w - 0.02, 0.5, d, 0.1, 0); this.soft(c, 0, 0.8, bk / 2, w - 0.03, 1.55, bk, 0.17, 0.02);
  if (al) this.soft(c, -w / 2 + al / 2, 0.6, d / 2, al, 1.4, d, 0.17, 0.03); if (ar) this.soft(c, w / 2 - ar / 2, 0.6, d / 2, ar, 1.4, d, 0.17, 0.03);
  const q = W / seats; for (let i = 0; i < seats; i++) { const x = in0 + q * (i + 0.5); this.soft(c, x, 0.98, bk + (d - bk) / 2, q - 0.03, 0.48, d - bk + 0.05, 0.13, 0.07); this.soft(c, x, 1.4, bk + 0.17, q - 0.05, 1.25, 0.46, 0.2, 0.05, -0.12); }
  for (const [x, m, t] of o.scatter ?? []) this.soft(m, x, 1.46, bk + 0.55, 1.25, 1.2, 0.34, 0.16, 0.05, -0.32, t);
  return this.solid(-w / 2, 0, w / 2, d, 2.4);
};
K.table = function (w, d, h, m = 'teak') { this.fine(m, 0, h - 0.13, 0, w, 0.13, d, 0.012); for (const a of [-1, 1]) { for (const b of [-1, 1]) this.box('metal', a * (w / 2 - 0.2), 0, b * (d / 2 - 0.16), 0.1, h - 0.13, 0.1, 0.002); this.box('metal', a * (w / 2 - 0.2), h - 0.23, 0, 0.1, 0.1, d - 0.32, 0.002); } return this.solid(-w / 2, -d / 2, w / 2, d / 2, h); };
K.chair = function () { // origin at the middle of the seat, front towards the table
  this.legs('teak', 1.42, 1.4, 1.35, 0.062, 0, 0.12); this.box('teak', 0, 1.33, 0, 1.4, 0.12, 1.4, 0.01); this.soft('clothA', 0, 1.43, 0.02, 1.36, 0.26, 1.34, 0.1, 0.05); for (const a of [-1, 1]) this.add('teak', rod(0.055 * F, 1.5 * F), a * 0.58, 2.1, -0.66, -0.1); this.soft('clothA', 0, 1.95, -0.67, 1.35, 0.95, 0.2, 0.09, 0.02, -0.1); return this.solid(-0.7, -0.78, 0.7, 0.7, 2.9);
};
K.fine = function (m, x, y, z, w, h, d, r) { return this.add(m, pillow(w * F, h * F, d * F, r, 0, 18), x, y + h / 2, z); };
K.rug = function (w, d, m, edge) { this.fine(edge, 0, 0.02, 0, w, 0.035, d, 0.004); this.fine(m, 0, 0.03, 0, w - 0.5, 0.036, d - 0.5, 0.003); for (let i = 0; i < 3; i++) this.fine(edge, 0, 0.036, (i - 1) * d * 0.25, w - 1.1, 0.034, 0.09, 0.002); return this; };
K.roundRug = function (r) { const disc = (a, b, n) => new T.RingGeometry(a * F, b * F, 56, n).toNonIndexed(); this.add('clothD', rod(r * F, 0.035 * F, 56), 0, 0.037, 0); this.add('clothD', disc(r - 0.32, r, 2), 0, 0.0555, 0, -PI / 2); this.add('wool', disc(0.01, r - 0.3, 14), 0, 0.064, 0, -PI / 2); for (const q of [0.45, 0.72]) this.add('clothC', disc(r * q, r * q + 0.09, 1), 0, 0.0705, 0, -PI / 2); return this; };
K.curtain = function (w, z0, z1, side) { // two gathered curtains on a rod, at the inner face of a wall
  this.add('metal', rod(0.035 * F, (w + 0.7) * F, 10), 0, z1 + 0.05, 0.2, 0, 0, PI / 2); for (const a of [-1, 1]) { this.add('metal', new T.SphereGeometry(0.07 * F, 12, 8).toNonIndexed(), a * (w / 2 + 0.36), z1 + 0.05, 0.2); this.add('sheer', drape(side * F, (z1 - z0) * F, 5, 0.09 * F), a * (w / 2 - side / 2 + 0.12), (z0 + z1) / 2, 0.2); if (z0 < 1) this.solid(a * (w / 2 - side / 2 + 0.12) - side / 2, 0.04, a * (w / 2 - side / 2 + 0.12) + side / 2, 0.34, z1); } return this;
};
K.ceiling = function (r = 0.75) { this.add('metal', rod((r + 0.05) * F, 0.1 * F, 32), 0, 9.95, 0); this.add('glow', rod(r * F, 0.16 * F, 32), 0, 9.86, 0); return this; };
K.wc = function () { // back to the wall
  this.soft('ceramic', 0, 1.25, 0.3, 1.5, 1.3, 0.55, 0.09, 0.01); this.box('ceramic', 0, 2.54, 0.3, 1.58, 0.1, 0.62, 0.01); this.box('steel', 0, 2.63, 0.3, 0.22, 0.03, 0.12, 0.002);
  const body = lathe([[0, 0], [0.42, 0], [0.4, 0.3], [0.44, 0.7], [0.64, 1.15], [0.66, 1.3], [0.5, 1.3], [0.4, 1.0], [0, 0.8]].map(p => [p[0] * F, p[1] * F])); body.scale(1, 1, 1.35); this.add('ceramic', body, 0, 0, 1.38); this.soft('ceramic', 0, 0, 0.55, 0.78, 1.2, 0.9, 0.1, 0);
  const lid = rod(0.67 * F, 0.09 * F, 32); lid.scale(1, 1, 1.35); this.add('ceramic', lid, 0, 1.37, 1.38); this.add('steel', wire([[0, 0, 0], [0.05, -0.1, 0.03], [0.02, -0.3, 0.05], [0.06, -0.42, 0]], 0.006), 1.15, 2.2, 0.12); this.box('steel', 1.15, 2.15, 0.12, 0.1, 0.3, 0.12, 0.004); return this.solid(-0.79, 0, 0.79, 2.32, 2.6);
};
K.squat = function (w, d) { this.box('ceramic', 0, 0.02, 0, w, 0.12, d, 0.02); this.add('dark', pillow(1.45 * F, 0.03 * F, 0.55 * F, 0.012, 0), 0, 0.14, 0); for (const a of [-1, 1]) for (let i = 0; i < 4; i++) this.box('ceramic', -0.45 + i * 0.26, 0.13, a * (d / 2 - 0.27), 0.16, 0.05, 0.34, 0.004); return this; };
K.basin = function (mirror = true) { // wall-hung, back to the wall
  const b = lathe([[0, 0.02], [0.2, 0], [0.55, 0.22], [0.78, 0.52], [0.8, 0.58], [0.72, 0.58], [0.5, 0.3], [0, 0.18]].map(p => [p[0] * F, p[1] * F]), 36); b.scale(1, 1, 0.82); this.add('ceramic', b, 0, 2.2, 0.72); this.box('ceramic', 0, 2.42, 0.2, 1.3, 0.36, 0.4, 0.02); this.turn('ceramic', 0, 0, 0.42, [[0.3, 0], [0.24, 0.3], [0.2, 1.4], [0.28, 2.3]]);
  this.rod('steel', 0, 2.77, 0.2, 0.06, 0.42); this.add('steel', wire([[0, 0, 0], [0, 0.05, 0.04], [0, 0.05, 0.12], [0, 0.02, 0.14]], 0.011), 0, 3.15, 0.2); this.box('steel', 0, 3.33, 0.17, 0.07, 0.04, 0.32, 0.003);
  if (mirror) { this.add('metal', rod(0.86 * F, 0.06 * F, 48), 0, 5.1, 0.04, PI / 2); this.add('mirror', rod(0.81 * F, 0.02 * F, 48), 0, 5.1, 0.08, PI / 2); } return this.solid(-0.75, 0, 0.75, 1.35, 3);
};
K.shower = function () { this.add('steel', rod(0.035 * F, 3.4 * F), 0, 5.4, 0.12); this.add('steel', wire([[0, 0, 0], [0, 0.05, 0.05], [0, 0.03, 0.3]], 0.009), 0, 7.1, 0.12); this.add('steel', rod(0.36 * F, 0.05 * F, 28), 0, 7.12, 1.1); this.box('steel', 0, 3.6, 0.1, 0.75, 0.16, 0.16, 0.01); for (const a of [-1, 1]) this.add('steel', rod(0.09 * F, 0.16 * F), a * 0.42, 3.68, 0.14, 0, 0, PI / 2); return this; };
K.towel = function () { this.add('steel', rod(0.03 * F, 1.9 * F), 0, 4, 0.22, 0, 0, PI / 2); this.soft('clothC', -0.2, 2.35, 0.22, 1.1, 1.72, 0.12, 0.05, 0.01); return this; };
K.tub = function (s = 1) { this.turn('cane', 0, 0, 0, [[0, 0], [0.55, 0], [0.62, 0.8], [0.65, 0.85], [0, 0.85]].map(p => [p[0] * s, p[1] * s])); }; // basket
K.round = function () { // verandah chair with a curved cane back
  this.turn('teak', 0, 1.05, 0, [[0, 0], [1.05, 0], [1.1, 0.06], [1.05, 0.12], [0, 0.12]], 32); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; this.rod('teak', Math.sin(a) * 0.85, 0, Math.cos(a) * 0.85, 0.06, 1.06, 0.045); }
  for (const y of [1.75, 2.25]) this.add('teak', wire(Array.from({ length: 9 }, (_, i) => { const a = PI * (0.42 + i / 8 * 1.16); return [Math.sin(a) * 1.2 * F, 0, Math.cos(a) * 1.2 * F]; }), 0.014, false, 28), 0, y, 0); for (let i = 0; i < 17; i++) { const a = PI * (0.42 + i / 16 * 1.16); this.add('cane', rod(0.022 * F, 1.15 * F, 6), Math.sin(a) * 1.16, 1.7, Math.cos(a) * 1.16); }
  this.add('clothA', (() => { const g = pillow(1.9 * F, 0.38 * F, 1.9 * F, 0.17 * F, 0.02); return g; })(), 0, 1.33, 0.05); this.soft('clothC', 0, 1.5, -0.72, 1.3, 1, 0.34, 0.16, 0.05, -0.3); return this.solid(-0.95, -1.15, 0.95, 0.95, 2.4);
};

function common(k, up) {
  // toilets
  k.at('WC 1', 17.7, 0.62, 0).wc(); k.at('WC 2', 23.2, 0.62, 0).wc(); k.at('Basin 1', 20.06, 7.05, -90).basin(); k.at('Basin 2', 20.6, 7.05, 90).basin();
  k.at('Shower 1', 20.07, 4.1, -90).shower(); k.at('Shower 2', 20.59, 4.1, 90).shower(); k.at('Towel 1', 15.09, 4.4, 90).towel(); k.at('Towel 2', 25.57, 4.4, -90).towel();
  k.at('Squat pan', 1.8, 16.6, 0).squat(2.3, 1.75); if (up) k.at('Basin 3', 8.56, 16, -90).basin(); else k.at('Basin 3', 4.4, 20.99, 180).basin(); k.at('Shower 3', 5.3, 15.07, 0).shower();
  // dining, 8 chairs
  k.at('Dining table', 13.4, 38.95).table(5.9, 3.05, 2.5); k.box('clothB', 0, 2.5, 0, 5.2, 0.012, 0.95, 0); k.bowl(0, 2.515, 0, 'ceramicD', 0.5); for (const x of [-1.65, 0, 1.65]) for (const s of [-1, 1]) { k.turn('ceramic', x, 2.5, s * 1.03, [[0, 0.01], [0.28, 0.01], [0.42, 0.06], [0.41, 0.075], [0.28, 0.035], [0, 0.03]], 32); k.turn('glass2', x + 0.52, 2.5, s * 0.8, [[0.1, 0], [0.13, 0.4]], 16); }
  for (const x of [11.75, 13.4, 15.05]) { k.at('Dining chair', x, 37.25, 0).chair(); k.at('Dining chair', x, 40.65, 180).chair(); } k.at('Dining chair', 10.35, 38.95, 90).chair(); k.at('Dining chair', 16.45, 38.95, -90).chair();
  k.at('Dining lamps', 13.4, 38.95); k.box('metal', 0, 9.9, 0, 4, 0.1, 0.25); for (const x of [-1.5, 0, 1.5]) { k.rod('metal', x, 6.4, 0, 0.012, 3.5); k.turn('clay2', x, 5.75, 0, [[0.5, 0], [0.46, 0.25], [0.28, 0.5], [0.06, 0.66], [0, 0.66]]); k.add('glow', new T.SphereGeometry(0.17 * F, 14, 10).toNonIndexed(), x, 5.95, 0); }
  // kitchen: worktop as drawn; doors, sink, hob and hood on it
  k.at('Kitchen fronts', 5.58, 39.98, 180); for (let i = 0; i < 4; i++) { k.box('teak', 2.25 - i * 1.5 + 0.02, 0.32, 0.03, 1.46, 2.28, 0.06, 0.003); k.box('metal', 2.25 - i * 1.5, 2.36, 0.09, 0.7, 0.05, 0.07, 0.002); } k.box('granite', 0, 2.66, -0.93, 6, 0.12, 2.05, 0.004);
  k.at('Kitchen fronts', 2.58, 38.3, 90); for (let i = 0; i < 2; i++) { k.box('teak', (i - 0.5) * 1.66, 0.32, 0.03, 1.62, 2.28, 0.06, 0.003); k.box('metal', (i - 0.5) * 1.66, 2.36, 0.09, 0.7, 0.05, 0.07, 0.002); } k.box('granite', 0, 2.66, -0.93, 3.5, 0.121, 2.05, 0.004);
  k.at('Sink', 1.55, 38.2, 90); k.box('steel', 0, 2.782, 0, 2, 0.02, 1.4, 0.004); k.box('dark', 0, 2.79, 0.02, 1.75, 0.018, 1.12, 0.004); k.rod('steel', 0, 2.8, -0.6, 0.06, 0.9); k.add('steel', wire([[0, 0, 0], [0, 0.07, 0.05], [0, 0.07, 0.16], [0, 0.0, 0.2]], 0.011), 0, 3.68, -0.6);
  k.at('Hob', 5.6, 40.95, 180); k.box('dark', 0, 2.785, 0, 2.3, 0.03, 1.5, 0.004); for (const [x, z, r] of [[-0.65, 0.05, 0.3], [0.65, 0.05, 0.3], [0, -0.25, 0.22]]) { k.add('metal', new T.TorusGeometry(r * F, 0.008, 8, 28).toNonIndexed(), x, 2.86, z, PI / 2); k.rod('steel', x, 2.81, z, r * 0.45, 0.05); } for (const x of [-0.5, 0, 0.5]) k.rod('steel', x, 2.81, 0.58, 0.07, 0.08); k.turn('steel', -0.65, 2.88, 0.05, [[0, 0], [0.36, 0], [0.38, 0.4], [0.36, 0.4], [0.34, 0.05], [0, 0.05]]);
  k.at('Hood', 5.6, 41.95, 180); k.box('steel', 0, 5.3, 0.75, 2.4, 0.2, 1.5, 0.006); k.box('steel', 0, 5.5, 0.4, 0.9, 4.4, 0.8, 0.004); for (const x of [-1.93, 1.93]) { k.box('teak', x, 4.9, 0.55, 1.42, 2.4, 1.1, 0.004); for (const s of [-1, 1]) { k.box('teak', x + s * 0.355, 4.93, 1.12, 0.69, 2.34, 0.05, 0.003); k.box('metal', x + s * 0.1, 5, 1.17, 0.04, 0.6, 0.07, 0.002); } }
  k.at('Kitchen jars', 3.1, 41.5, 180); for (let i = 0; i < 3; i++) { k.rod('ceramic', -i * 0.42, 2.785, 0, 0.16, 0.42 - i * 0.07); k.rod('teak', -i * 0.42, 3.2 - i * 0.07, 0, 0.165, 0.06); } k.at('Kitchen board', 7.9, 41.8, 180); k.add('teak', block(0.9 * F, 1.25 * F, 0.08 * F, 0.008), 0, 3.42, 0.12, -0.1); k.bowl(0, 2.785, 0.75, 'ceramic', 0.38);
  k.at('Fridge', 5.5, 34, 0); k.box('steel', 0, 0.1, 1, 1.95, 5.7, 1.95, 0.012); k.box('dark', 0, 3.9, 1.98, 1.92, 0.025, 0.01, 0); k.box('metal', 0.8, 2.1, 2.05, 0.06, 1.6, 0.1); k.box('metal', 0.8, 4.1, 2.05, 0.06, 1.1, 0.1); k.solid(-1, 0, 1, 2.05, 5.8);
  k.at('Washing machine', -3, 41.95, 180); k.box('ceramic', 0, 0.05, 0.98, 1.95, 2.75, 1.9, 0.012); k.add('steel', new T.TorusGeometry(0.55 * F, 0.018, 10, 36).toNonIndexed(), 0, 1.35, 1.95); k.add('dark', rod(0.52 * F, 0.04 * F, 36), 0, 1.35, 1.94, PI / 2); k.box('dark', 0.5, 2.4, 1.93, 0.6, 0.2, 0.02, 0); k.rod('steel', -0.6, 2.42, 1.9, 0.01, 0.01); k.solid(-0.98, 0, 0.98, 1.95, 2.8);
  // lobby
  k.at('Lobby plant', 16.3, 10.1).plant(0, 0, 0, 1.15, [15.1, 9.15, 30, 30]); k.solid(-0.6, -0.6, 0.6, 0.6, 5); k.art('Lobby picture', 20.33, 9.03, 0, 4, 3.6, 2.6, 1); k.at('Lobby rug', 19.6, 20, 90).rug(11, 3.4, 'wool', 'clothD');
  for (const [x, y] of [[7.5, 7.5], [33.2, 7.5], [33.2, 21], [6.5, 27.4], [19.6, 14], [19.6, 26], [30.5, 34.5]]) k.at('Ceiling light', x, y).ceiling(); for (const [x, y] of [[17.6, 4.5], [23.1, 4.5], [4.6, 18], [4.6, 37], [-2, 38]]) k.at('Ceiling light', x, y).ceiling(0.45);
}
export function pieces(up) {
  seed = up ? 23 : 11; const k = new Kit(); common(k, up);
  const bedroom = (n, wall, x0, x1, len, tone, s, l, r, d) => { const c = (x0 + x1) / 2; k.at('Bed ' + n, c, wall, 180).bed(x1 - x0, len, tone, s); if (l) k.at('Night table ' + n, (l[0] + l[1]) / 2, wall, 180).night(l[1] - l[0], d, 1); k.at('Night table ' + n, (r[0] + r[1]) / 2, wall, 180).night(r[1] - r[0], d, 0); k.art('Picture ' + n, c, wall, 180, 4.5, 3.4, 2.4, n % 3); };
  const cur = (n, x, y0, y1, turn, z0, side = 0.85) => k.at('Curtain ' + n, x, (y0 + y1) / 2, turn).curtain(y1 - y0, z0, 7.35, side);
  if (!up) {
    bedroom(1, 14.49, 2.62, 7.74, 6.95, 'clothC', 0, [0.62, 2.55], [7.82, 9.8], 1.5); k.at('Rug 1', 4.15, 9.1).roundRug(3.3); k.at('Wardrobe 1', 3.67, 0.6, 0).wardrobe(4.76, 1.25);
    bedroom(2, 14.49, 32.35, 38.2, 6.95, 'clothD', 1, [30.1, 32.05], [38.35, 40.35], 1.45); k.at('Rug 2', 33.3, 8.2).rug(6.35, 4.75, 'wool', 'clothD'); k.at('Wardrobe 2', 37.34, 0.6, 0).wardrobe(4.74, 1.25);
    bedroom(3, 26.9, 33, 38.35, 6.9, 'clothC', 1, [30.95, 32.92], [38.43, 39.95], 1.6); k.at('Rug 3', 33.15, 20).rug(5.5, 4, 'clothA', 'clothC'); k.at('Wardrobe 3', 26.1, 18.02, 90).wardrobe(4.96, 1.3);
    bedroom(4, 33.46, 2.5, 7.95, 7.1, 'clothB', 0, [0.62, 2.42], [8.03, 9.75], 1.55); k.at('Rug 4', 3.75, 28).rug(5.3, 6, 'wool', 'clothB'); k.at('Wardrobe 4', 12.5, 30.72, -90).wardrobe(5.4, 1.22);
    cur(1, 0.58, 5.5, 9.5, 90, 2.1); cur(2, 40.41, 5.5, 9.5, -90, 2.1); cur(3, 40.41, 19, 23, -90, 2.1); cur(4, 0.58, 25.49, 29.49, 90, 2.1); cur(5, 40.41, 29.5, 33.5, -90, 2.1); cur(6, 40.41, 36, 40, -90, 2.1);
    // drawing room, as drawn: television unit, sofa, two turned armchairs, low table
    k.at('Television unit', 32.95, 27.55, 0); k.box('teak', 0, 0.35, 0.72, 4.9, 1.2, 1.4, 0.008); k.box('metal', 0, 0, 0.65, 4.6, 0.35, 1.1, 0); for (let i = 0; i < 3; i++) { k.box('teak', (i - 1) * 1.62, 0.42, 1.43, 1.58, 1.06, 0.05, 0.003); k.box('metal', (i - 1) * 1.62, 1.36, 1.48, 0.6, 0.04, 0.06, 0); } k.box('dark', 0, 1.8, 0.7, 4, 2.25, 0.12, 0.006); k.box('metal', 0, 1.55, 0.7, 1.6, 0.05, 0.7, 0.003).box('metal', 0, 1.58, 0.7, 0.3, 0.3, 0.1, 0); k.vase(-2.2, 1.55, 0.7, 'ceramic', 1.1); k.vase(2.2, 1.55, 0.7, 'clay2', 0.9); k.solid(-2.45, 0, 2.45, 1.45, 4);
    k.at('Sofa', 33.05, 39.6, 180).sofa(7.3, 2.1, 3, { scatter: [[-2.5, 'clothC', 0.12], [2.5, 'clothB', -0.1]] });
    const A = (n, x, y, t) => { const a = t * PI / 180; k.at(n, x - Math.sin(a) * 1.05, y - Math.cos(a) * 1.05, t).sofa(2.2, 2.1, 1, { left: 0.32, right: 0.32, cloth: 'clothB', scatter: [[0, 'clothC', 0]] }); }; A('Armchair', 29.1, 32.7, 45); A('Armchair', 36, 32, -45);
    k.at('Low table', 33.1, 34.9).table(3.4, 2.05, 1.3); k.books(-0.9, 1.3, 0.2, 3).bowl(0.4, 1.3, -0.1, 'ceramicD', 0.42, false).vase(1.15, 1.3, 0.35, 'clay2', 0.75); k.at('Drawing room rug', 33.05, 34.9).rug(8.6, 6.4, 'wool', 'clothD'); k.at('Drawing room plant', 39.2, 28.9).plant(0, 0, 0, 1.05, [26, 27.6, 39.9, 33]); k.solid(-0.65, -0.65, 0.65, 0.65, 5);
    // store shelves, door mat
    k.at('Store shelves', 40.38, 46.9, -90); for (const x of [-3, 0, 3]) for (const z of [0.08, 1.2]) k.box('metal', x, 0, z, 0.08, 6.6, 0.08, 0); for (const y of [0.4, 2, 3.6, 5.2]) { k.box('teak', 0, y, 0.64, 6.1, 0.1, 1.2, 0.003); for (let i = 0; i < 4; i++) { const h = 0.7 + rnd() * 0.45; k.box(['cane', 'clothD', 'paper', 'clothC'][(i + (y | 0)) % 4], -2.25 + i * 1.5, y + 0.1, 0.62, 1.05, h, 0.9, 0.02); } } k.solid(-3.1, 0, 3.1, 1.25, 6.6);
    k.at('Verandah plant', 32.9, 43.6).plant(0, 0, 0, 1.2, [18, 42.65, 33.85, 52]); k.solid(-0.65, -0.65, 0.65, 0.65, 5); k.at('Door mat', 23.1, 43.9).box('clothD', 0, 0.02, 0, 4, 0.05, 2, 0.004);
  } else {
    bedroom(1, 14.49, 3.25, 8.6, 6.95, 'clothC', 1, [1.2, 3.17], [8.68, 10.65], 1.65); k.at('Rug 1', 3.45, 7.5).rug(5.35, 3.9, 'clothA', 'clothC'); k.at('Wardrobe 1', 14.56, 3.5, -90).wardrobe(4.9, 1.22);
    bedroom(2, 14.49, 33.2, 38.35, 6.95, 'clothD', 0, [31.2, 33.12], [38.43, 40.35], 1.45); k.at('Rug 2', 34.8, 8.95).roundRug(3.4); k.at('Wardrobe 2', 26.1, 3.5, 90).wardrobe(4.9, 1.25);
    bedroom(3, 26.9, 32.65, 38.45, 6.9, 'clothB', 1, [30.4, 32.35], [38.53, 39.95], 1.4); k.at('Rug 3', 33.55, 20.65).rug(6.1, 4.7, 'wool', 'clothB'); k.at('Wardrobe 3', 26.1, 18.02, 90).wardrobe(4.96, 1.25);
    bedroom(4, 33.46, 2.5, 8.3, 7.05, 'clothC', 1, [1.02, 2.42], [8.65, 10.45], 1.4); k.at('Rug 4', 3.8, 27.2).rug(5.4, 4.6, 'wool', 'clothD'); k.at('Wardrobe 4', 12.5, 27.8, -90).wardrobe(5.3, 1.22);
    cur(1, 0.58, 1.2, 6.9, 90, 0.08, 0.8); cur(2, 40.41, 1.2, 6.9, -90, 0.08, 0.8); cur(3, 40.41, 15.8, 26.6, -90, 0.08, 1.2); cur(4, 0.58, 22.3, 33, 90, 0.08, 1.2); cur(5, 40.41, 28.6, 36.2, -90, 0.08, 1);
    // drawing room, as drawn: two-seater, corner sofa, three-seater, armchair, low table; window seat in the bay
    k.at('Two-seater', 29.68, 27.56, 0).sofa(4.3, 2.15, 2, { scatter: [[-1.1, 'clothC', 0.1]] });
    k.at('Corner sofa', 34.05, 27.56, 0).sofa(3.9, 2.15, 2, { right: 0, scatter: [[-0.9, 'clothB', 0.1]] }); k.at('Corner sofa', 38.1, 31.55, -90).sofa(3.7, 2.15, 2, { right: 0.42, left: 0, scatter: [[0.7, 'clothC', -0.1]] });
    k.at('Corner sofa', 37.05, 28.63, 0); k.box('teak', 0, 0.35, 0, 2, 0.18, 2, 0.006); k.soft('clothA', 0, 0.52, 0, 2.12, 0.5, 2.13, 0.1, 0); k.soft('clothA', -0.2, 0.98, 0.2, 1.62, 0.48, 1.62, 0.13, 0.07); k.soft('clothA', 0, 0.8, -0.82, 2.1, 1.55, 0.48, 0.17, 0.02); k.soft('clothA', 0.8, 0.8, 0.05, 0.48, 1.55, 2.02, 0.17, 0.02); for (const [a, b] of [[-0.8, 0.8], [0.8, -0.8]]) k.rod('metal', a, 0, b, 0.055, 0.36, 0.04); k.soft('clothC', 0.05, 1.46, -0.05, 1.25, 1.2, 0.34, 0.16, 0.05, -0.3, -0.785); k.solid(-1.05, -1.07, 1.05, 1.07, 2.4);
    k.at('Three-seater', 32, 35.58, 180).sofa(6.2, 2.15, 3, { scatter: [[-1.95, 'clothC', 0.12], [1.95, 'clothB', -0.1]] }); k.at('Armchair', 25.32, 31.15, 90).sofa(2.15, 2.15, 1, { left: 0.32, right: 0.32, cloth: 'clothB', scatter: [[0, 'clothC', 0]] });
    k.at('Low table', 32, 31.5).table(3, 1.45, 1.3); k.books(-0.8, 1.3, 0.05, 3).bowl(0.2, 1.3, 0, 'ceramicD', 0.4, false).vase(1, 1.3, 0.1, 'clay2', 0.75); k.at('Drawing room rug', 31.8, 31.5).rug(8, 5.4, 'wool', 'clothD'); k.art('Drawing room picture', 31.7, 27.52, 0, 4.2, 4.6, 2.9, 0);
    k.at('Window seat', 44.44, 40.1, -90).sofa(5.2, 1.75, 3, { left: 0.35, right: 0, cloth: 'clothA', scatter: [[-1.6, 'clothC', 0.1], [0.4, 'clothB', -0.1]] }); k.at('Window seat', 41.87, 44.54, 180).sofa(5.14, 1.75, 3, { left: 0, right: 0.35, cloth: 'clothA', scatter: [[1.6, 'clothC', 0.1], [-0.4, 'clothB', 0]] });
    k.at('Bay plant', 35.4, 43.6).plant(0, 0, 0, 1.0, [34.5, 37, 39, 44.5]); k.solid(-0.6, -0.6, 0.6, 0.6, 5);
    // verandah: two round chairs and a round table
    k.at('Verandah chair', 27.35, 48.35, 60).round(); k.at('Verandah chair', 31.75, 48.35, -60).round(); k.at('Verandah table', 29.6, 50.65); k.add('teak', rod(0.9 * F, 0.1 * F, 40), 0, 1.75, 0); k.rod('metal', 0, 0.05, 0, 0.07, 1.65); k.rod('metal', 0, 0, 0, 0.55, 0.06); k.vase(0.1, 1.8, 0, 'ceramic', 0.7); k.solid(-0.7, -0.7, 0.7, 0.7, 1.8); k.at('Verandah plant', 39.6, 46).plant(0, 0, 0, 1.15, [18, 45.15, 40.68, 52]); k.solid(-0.6, -0.6, 0.6, 0.6, 5); k.at('Door mat', 23.1, 43.9).box('clothD', 0, 0.02, 0, 4, 0.05, 2, 0.004);
    for (const [x, y] of [[13.3, -2.6], [43.2, -2.3]]) { k.at('Balcony plant', x, y).plant(0, 0, 0, 0.8, x < 20 ? [-3.4, -3.45, 14.5, -0.1] : [41.1, -3.45, 44.4, 6.9]); k.solid(-0.5, -0.5, 0.5, 0.5, 4); }
  }
  return k;
}
function pictures() { // three pictures drawn here: dunes, arches, leaves
  const c = document.createElement('canvas'); c.width = 1536; c.height = 384; const g = c.getContext('2d'), P = ['#efe6d8', '#d9b48f', '#c17a58', '#9c5438', '#5d4634', '#7d8465'];
  for (let i = 0; i < 3; i++) { g.save(); g.translate(i * 512, 0); g.beginPath(); g.rect(0, 0, 512, 384); g.clip(); g.fillStyle = P[0]; g.fillRect(0, 0, 512, 384);
    if (i === 0) { g.fillStyle = P[2]; g.beginPath(); g.arc(360, 120, 52, 0, 7); g.fill(); [1, 2, 3, 4].forEach((n, k) => { g.fillStyle = P[n]; g.beginPath(); g.moveTo(0, 384); for (let x = 0; x <= 512; x += 8) g.lineTo(x, 190 + k * 48 + Math.sin(x / (90 + k * 22) + k * 1.9) * (30 - k * 4)); g.lineTo(512, 384); g.fill(); }); }
    if (i === 1) for (const [x, w] of [[130, 1], [300, 1.35], [430, 0.8]]) for (let k = 0; k < 4; k++) { const r = (92 - k * 22) * w; g.fillStyle = P[[2, 0, 1, 4][k]]; g.beginPath(); g.arc(x, 210, r, Math.PI, 0); g.lineTo(x + r, 384); g.lineTo(x - r, 384); g.fill(); }
    if (i === 2) { g.fillStyle = P[1]; g.beginPath(); g.arc(170, 170, 100, 0, 7); g.fill(); for (let k = 0; k < 9; k++) { g.save(); g.translate(290, 400); g.rotate(-1.05 + k * 0.26); g.fillStyle = P[k % 3 === 1 ? 3 : 5]; g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(38, -200, 0, -335 + Math.abs(k - 4) * 22); g.quadraticCurveTo(-38, -200, 0, -60); g.fill(); g.restore(); } }
    for (let k = 0; k < 9000; k++) { g.fillStyle = k % 2 ? '#ffffff12' : '#3a281812'; g.fillRect(Math.random() * 512, Math.random() * 384, 2, 2); } g.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function furnitureMaterials(M, make, cloth) {
  const S = o => new T.MeshStandardMaterial(o), W = (color, tint = 0.07) => make({ tex: cloth, span: 0.16, roughness: 0.95, bump: 0.7, color, tint });
  return { teak: M.teak, metal: M.metal, granite: M.granite, clothA: W('#e9dfcd'), clothB: W('#a99c86'), clothC: W('#c67a5a'), clothD: W('#7c6a55'), sheet: W('#f8f4ec', 0.04), wool: make({ tex: cloth, span: 0.3, roughness: 1, bump: 1.6, color: '#e2d6c1', tint: 0.12 }), cane: make({ tex: cloth, span: 0.09, roughness: 0.8, bump: 1.5, color: '#c39a63' }),
    sheer: Object.assign(W('#f3ece0', 0.04), { side: T.DoubleSide }), clay2: S({ color: '#b9694a', roughness: 0.75, side: T.DoubleSide }), ceramic: S({ color: '#f6f4ef', roughness: 0.16, side: T.DoubleSide }), ceramicD: S({ color: '#4a433b', roughness: 0.55, side: T.DoubleSide }), paper: S({ color: '#efe8da', roughness: 0.9 }), fruit: S({ color: '#d8973b', roughness: 0.5 }),
    steel: S({ color: '#c4c3bf', roughness: 0.28, metalness: 0.85 }), dark: S({ color: '#14161a', roughness: 0.14 }), mirror: S({ color: '#e8eef0', roughness: 0.04, metalness: 1, envMapIntensity: 2 }), glass2: S({ color: '#dfeaea', roughness: 0.05, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false }),
    shade: S({ color: '#f4e6cc', emissive: '#e9bf85', emissiveIntensity: 0.35, roughness: 0.9, side: T.DoubleSide }), glow: S({ color: '#fff6e6', emissive: '#ffe9c8', emissiveIntensity: 0.7 }), leaf: S({ color: '#5f7a45', roughness: 0.55, side: T.DoubleSide }), leafstem: S({ color: '#6c7a48', roughness: 0.8 }), art: S({ map: pictures(), roughness: 0.85 }) };
}
export function merged(kit) { // one shape for each material
  return Object.fromEntries(Object.entries(kit.by).map(([m, list]) => [m, mergeGeometries(list.map(q => { const o = new T.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) o.setAttribute(a, q.attributes[a]); return o; }))]));
}
