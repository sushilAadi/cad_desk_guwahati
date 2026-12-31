// Everything outside the house, in plan feet (x = south to north, y = west/back to east/front road, z = height).
// From the drawing: boundary, 24 ft gate, every plant's place and kind, 10 ft front road, 8 ft side road, east-facing front.
// Not on the drawing: heights of wall and plants, paving, lawn and the whole neighbourhood.
import * as T from 'three';
// The sun of 21 March, about 9:30 in the morning, for Assam, with north as drawn: page x = north, y = up, z = east.
export const SUN = [-0.351, 0.711, 0.609];
export const SITE = {
  wall: { t: 0.77, h: 5.5 }, front: 10, side: 8,
  round: [[-3.9, -5.3], [3.4, -5.1], [41.1, -5.45], [48.2, -5.3], [47.9, 5], [48.2, 13], [-4.2, 22.95], [-4.2, 30.2], [-4.1, 54.8], [47.9, 51.1], [47.8, 59]], // dense round trees
  palm: [[25.9, -5.3, 12], [33.8, -5.1, 12], [48.3, 67.2, 25], [48.3, 77, 29], [47.9, 87, 23]], // thin tall trees seen from above; third number: height
  branch: [[47.9, 20.9], [47.9, 28.9], [-3.3, 61.9], [-3.7, 83.1]], // open trees with thick brown branches
  star: [[-4.9, 69.7], [-5, 75.7], [-4.8, 90], [32.3, 89.8], [39.4, 89.8]] // low plants with leaves like a star
};
const PI = Math.PI, CEN = [20.5, 25];
let seed = 11; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = a => a[Math.floor(rnd() * a.length)];
// how much open-air light a point gets, stored the same way as the calculated light
const TOP = 2.2; export const glowOf = (nx, ny, nz, ao) => { const up = 0.5 + nz * 0.5, L = (0.28 + 0.95 * up) * ao, s = Math.pow(L, -0.58), c = [0.93 + 0.05 * (1 - up), 0.98, 1.04 - 0.1 * (1 - up)].map(v => Math.pow(Math.min(TOP, L * v * s) / TOP, 0.25)), m = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(255, Math.round((m + (v - m) * 2.5) * 255)))); };

export class Shapes {
  constructor(F) { this.F = F; this.by = {}; this.at(0, 0, 0); }
  at(x, y, a = 0, k = 1) { this.t = [x, y, Math.cos(a) * k, Math.sin(a) * k, k]; return this; }
  bin(m) { return this.by[m] ??= { p: [], n: [], u: [], g: [], c: [] }; }
  // pts are [x, y, z] in feet, n the direction they face, uv in metres or 0..1
  poly(m, pts, n, uv, col = [1, 1, 1], ao = 1) {
    const [tx, ty, c, s, k] = this.t, F = this.F, b = this.bin(m), one = Array.isArray(n[0]);
    const W = pts.map(([x, y, z]) => [(tx + x * c - y * s - CEN[0]) * F, z * k * F, (ty + x * s + y * c - CEN[1]) * F]), N = (one ? n : pts.map(() => n)).map(([x, y, z]) => [(x * c - y * s) / k, z, (x * s + y * c) / k]);
    const e = (a, d) => [0, 1, 2].map(i => W[d][i] - W[a][i]), A = e(0, 1), B = e(0, 2), X = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], flip = X[0] * N[0][0] + X[1] * N[0][1] + X[2] * N[0][2] < 0;
    const idx = pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]; if (flip) idx.reverse();
    for (const i of idx) { b.p.push(...W[i]); b.n.push(...N[i]); b.u.push(...(uv ? uv[i] : [Math.abs(N[i][0]) > Math.abs(N[i][2]) ? W[i][2] : W[i][0], Math.abs(N[i][1]) > 0.7 ? W[i][2] : W[i][1]])); const q = typeof ao === 'number' ? ao : ao[i]; b.g.push(...glowOf(N[i][0], N[i][2], N[i][1], q), 255); b.c.push(...col); }
  }
  box(m, x0, y0, z0, x1, y1, z1, col, dark = 1) {
    const d = z => (0.72 + 0.28 * Math.min(1, z / 4)) * dark, a = d(z0), b = d(z1);
    this.poly(m, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], 0, col, [a, a, b, b]); this.poly(m, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], 0, col, [a, a, b, b]);
    this.poly(m, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0], 0, col, [a, a, b, b]); this.poly(m, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], 0, col, [a, a, b, b]);
    this.poly(m, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], 0, col, b); if (z0 > 0.2) this.poly(m, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], 0, col, a * 0.8);
  }
  tube(m, pts, sides = 6, col, ao = 0.9) { // pts: [x, y, z, radius]
    const ring = ([x, y, z, r]) => Array.from({ length: sides + 1 }, (_, i) => { const a = i / sides * PI * 2; return [[x + Math.cos(a) * r, y + Math.sin(a) * r, z], [Math.cos(a), Math.sin(a), 0]]; });
    for (let k = 1; k < pts.length; k++) { const a = ring(pts[k - 1]), b = ring(pts[k]); for (let i = 0; i < sides; i++) this.poly(m, [a[i][0], a[i + 1][0], b[i + 1][0], b[i][0]], [a[i][1], a[i + 1][1], b[i + 1][1], b[i][1]], [[i / sides, pts[k - 1][2] * 0.3], [(i + 1) / sides, pts[k - 1][2] * 0.3], [(i + 1) / sides, pts[k][2] * 0.3], [i / sides, pts[k][2] * 0.3]], col, ao); }
  }
  ball(m, x, y, z, r, col) { const f = (i, j) => { const a = i / 10 * PI * 2, b = j / 6 * PI; return [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)]; }; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const n = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], q = j === 0 ? [n[0], n[2], n[3]] : j === 5 ? [n[0], n[1], n[2]] : n; this.poly(m, q.map(v => [x + v[0] * r, y + v[1] * r, z + v[2] * r]), q, 0, col, 1); } }
  // a small picture of leaves standing in the crown
  card(m, c, out, w, col, ao) {
    const a = rnd(0, PI * 2), t = [Math.cos(a), Math.sin(a), rnd(-0.6, 0.6)], l = Math.hypot(...t), U = t.map(v => v / l), q = [out[0] + rnd(-0.7, 0.7), out[1] + rnd(-0.7, 0.7), out[2] + rnd(-0.5, 0.9)];
    let V = [U[1] * q[2] - U[2] * q[1], U[2] * q[0] - U[0] * q[2], U[0] * q[1] - U[1] * q[0]]; const vl = Math.hypot(...V) || 1; V = V.map(v => v / vl); const P = (i, j) => [0, 1, 2].map(k => c[k] + U[k] * i * w / 2 + V[k] * j * w / 2), o = [out[0], out[1], out[2] + 0.35], ol = Math.hypot(...o) || 1;
    this.poly(m, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], o.map(v => v / ol), [[0, 0], [1, 0], [1, 1], [0, 1]], col, ao);
  }
  frond(m, x, y, z, a, len, rise, drop, wide, col, ao = 0.95, n = 7) { // a long feathered leaf that bends over
    const pt = i => { const s = i / n; return [x + Math.cos(a) * len * s, y + Math.sin(a) * len * s, z + rise * s - drop * s * s]; }, w = i => { const s = i / n; return wide * (0.35 + 0.65 * Math.sin(Math.min(1, s * 1.15 + 0.12) * PI)); };
    for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const p = pt(i), q = pt(i + 1), e = (o, j) => [o[0] - Math.sin(a) * w(j) * k, o[1] + Math.cos(a) * w(j) * k, o[2] - w(j) * 0.45], v0 = i / n, v1 = (i + 1) / n; this.poly(m, [p, q, e(q, i + 1), e(p, i)], [Math.sin(a) * -k * 0.35, Math.cos(a) * k * 0.35, 0.9], [[0.5, v0], [0.5, v1], [0.5 + k * 0.5, v1], [0.5 + k * 0.5, v0]], col, ao); }
  }
  geometry() { const out = {}; for (const m in this.by) { const b = this.by[m], g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k)); f('position', b.p, 3); f('normal', b.n, 3); f('uv', b.u, 2); f('color', b.c, 3); g.setAttribute('glow', new T.BufferAttribute(new Uint8Array(b.g), 4, true)); out[m] = g; } return out; }
}
const shade = (v = 0.12) => { const k = 1 + rnd(-v, v), w = rnd(-0.05, 0.05); return [k + w, k, k - w]; };
export const grow = {
  round(S, h = 15, r = 3.5, free = () => true, many = 420) { // mango: short trunk, dense dark crown
    const base = h * 0.36, mid = (h + base) / 2, hz = (h - base) / 2 + 0.4; S.tube('bark', [[0, 0, 0, 0.42], [0.1, 0, base * 0.5, 0.32], [0, 0.1, base + 1, 0.26]], 7);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + rnd(0, 0.5); S.tube('bark', [[0, 0.05, base * 0.8, 0.2], [Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35, base + hz * 0.6, 0.12], [Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, mid + hz * 0.3, 0.05]], 5); }
    for (let i = 0; i < many; i++) { const u = rnd(-0.95, 1), a = rnd(0, PI * 2), q = Math.sqrt(1 - u * u), d = Math.pow(rnd(0.12, 1), 0.4) * (0.86 + 0.14 * Math.sin(a * 3 + u * 5)), o = [q * Math.cos(a), q * Math.sin(a), u], c = [o[0] * r * d, o[1] * r * d, mid + u * hz * d]; if (free(c)) S.card('leafA', c, o, rnd(1.2, 1.75) * r / 3.5, shade(), (0.35 + 0.65 * d) * (0.7 + 0.3 * (u + 1) / 2)); }
  },
  palm(S, h = 25, free = () => true, len = 5.2, nuts = true) { // betel nut palm: thin ringed stem, green top, feathered leaves
    const b = rnd(-0.6, 0.6), k = [0, 0.25, 0.5, 0.75, 1].map(s => [b * s * s, b * 0.6 * s * s, (h - 2.6) * s, 0.27 - 0.08 * s]), t = k.at(-1); S.tube('ring', k, 8); S.tube('crown', [[t[0], t[1], t[2], 0.24], [t[0], t[1], t[2] + 1.2, 0.26], [t[0], t[1], h, 0.12]], 8);
    for (let i = 0; i < 10; i++) { const a = i * 2.4 + rnd(0, 0.3), q = i / 10; if (free([t[0] + Math.cos(a) * len * 0.8, t[1] + Math.sin(a) * len * 0.8, h])) S.frond('frond', t[0], t[1], h - 0.35, a, len * rnd(0.85, 1), len * (0.95 - q * 0.7), len * (0.85 + q * 0.25), len * 0.19, shade(0.1)); }
    if (nuts) for (let i = 0; i < 14; i++) { const x = t[0] + rnd(-0.45, 0.45), y = t[1] + rnd(-0.45, 0.45), z = h - 2.8 - rnd(0, 0.8); S.box('paint', x - 0.08, y - 0.08, z, x + 0.08, y + 0.08, z + 0.18, [0.75, 0.38, 0.06]); }
  },
  branch(S, h = 11, free = () => true) { // frangipani: thick brown forks, leaves and white flowers at the tips
    const tip = []; const fork = (p, a, e, l, r, n) => { const q = [p[0] + Math.cos(a) * Math.cos(e) * l, p[1] + Math.sin(a) * Math.cos(e) * l, p[2] + Math.sin(e) * l]; S.tube('bark', [[...p, r], [...q, r * 0.75]], 6, [1.25, 1.05, 0.85]); if (n) for (let i = 0; i < 3; i++) fork(q, a + (i - 1) * 1.5 + rnd(-0.3, 0.3) + (n === 2 ? i * 0.7 : 0), 0.9 + rnd(-0.2, 0.25), l * 0.72, r * 0.68, n - 1); else tip.push(q); };
    fork([0, 0, 0], 0.5, 1.5, h * 0.3, 0.3, 3); for (const q of tip) { if (!free(q)) continue; for (let i = 0; i < 9; i++) { const a = i * 0.72, o = [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.5]; S.card('leafC', [q[0] + o[0] * 0.55, q[1] + o[1] * 0.55, q[2] + rnd(0, 0.35)], o, 1.7, shade(), 0.95); } if (rnd() < 0.7) S.card('flower', [q[0], q[1], q[2] + 0.45], [0, 0, 1], 0.95, [1, 1, 1], 1); }
  },
  star(S, r = 2.2) { S.tube('bark', [[0, 0, 0, 0.42], [0, 0, 0.7, 0.36]], 8); for (let i = 0; i < 26; i++) { const q = i / 26; S.frond('frond', 0, 0, 0.65, i * 2.4, r * rnd(0.85, 1.05), r * (1.15 - q * 0.9), r * (0.95 - q * 0.25), 0.36, [0.72, 0.85, 0.72], 0.6 + 0.4 * (1 - q), 5); } }
};
// ---- our own plot ----
export function plot(P, boxes) {
  const F = P.ft, S = new Shapes(F), [a, b, c, d] = P.plot, [g0, g1] = P.gate, { t, h } = SITE.wall, block = [], trees = new Shapes(F), G = [];
  const flat = (m, x0, y0, x1, y1, z) => G.push([m, x0, y0, x1, y1, z]);
  flat('grass', a, b, c, d, 0.02); flat('paving', 3, 51.6, 29.6, d + t, 0.04); flat('paving', 29.6, 51.6, 44, 64, 0.04); flat('paving', 41, 0, 44.2, 51.6, 0.04); flat('paving', 0, -3, 44.2, 0, 0.04); flat('paving', -4.5, 42.55, 3, 45.5, 0.04); flat('paving', 0, 45.5, 3, 51.6, 0.04);
  flat('road', a - t, d + t, c + t + SITE.side, d + t + SITE.front, -0.06); flat('road', c + t, b - t, c + t + SITE.side, d + t, -0.06);
  const wall = (x0, y0, x1, y1) => { S.box('white', x0, y0, 0, x1, y1, h); S.box('slab', x0 - 0.12, y0 - 0.12, h, x1 + 0.12, y1 + 0.12, h + 0.2); block.push([x0, y0, 0, x1, y1, h + 0.2]); };
  wall(a - t, b - t, a, d + t); wall(c, b - t, c + t, d + t); wall(a, b - t, c, b); wall(a, d, g0 - 1.3, d + t); wall(g1 + 1.3, d, c, d + t);
  for (const x of [g0 - 1.3, g1]) { S.box('clay', x, d - 0.25, 0, x + 1.3, d + t + 0.25, 7); S.box('slab', x - 0.15, d - 0.4, 7, x + 1.45, d + t + 0.4, 7.25); S.ball('lamp', x + 0.65, d + t / 2, 7.75, 0.45); block.push([x, d - 0.25, 0, x + 1.3, d + t + 0.25, 7.25]); }
  S.box('metal', g0, d + 0.02, 0.01, g1, d + 0.1, 0.06); // rail of the sliding gate
  for (const [k, l] of [['round', SITE.round], ['palm', SITE.palm], ['branch', SITE.branch], ['star', SITE.star]]) l.forEach(([x, y, high], i) => {
    const near = boxes.filter(q => q[0] < x + 7 && q[3] > x - 7 && q[1] < y + 7 && q[4] > y - 7), free = p => { const X = x + p[0], Y = y + p[1]; return X > a - 2 && X < c + 6 && !near.some(q => X > q[0] - 0.8 && X < q[3] + 0.8 && Y > q[1] - 0.8 && Y < q[4] + 0.8 && p[2] > q[2] - 0.8 && p[2] < q[5] + 0.8); };
    const under = near.some(q => q[2] > 8 && x > q[0] - 2.2 && x < q[3] + 2.2 && y > q[1] - 2.2 && y < q[4] + 2.2); trees.at(x, y);
    k === 'round' ? grow.round(trees, under ? 12.4 : 15 + i % 3 * 1.4, 3.3, free) : k === 'palm' ? grow.palm(trees, high, free) : k === 'branch' ? grow.branch(trees, 10.5 + i, free) : grow.star(trees, 2.1);
    const r = k === 'star' ? 1.3 : k === 'palm' ? 1.2 : 1.7, n = 14; S.at(x, y); for (let j = 0; j < n; j++) { const p = e => [Math.cos(e / n * PI * 2) * r, Math.sin(e / n * PI * 2) * r, 0.1]; S.poly('soil', [[0, 0, 0.16], p(j), p(j + 1)], [0, 0, 1], 0, [1, 1, 1], 0.7); } S.at(0, 0);
    const e = k === 'star' ? 0.8 : 0.4; block.push([x - e, y - e, 0, x + e, y + e, 6]);
  });
  // blades of grass where nobody walks
  for (let i = 0; i < 1500; i++) { const x = rnd(a + 0.2, c - 0.2), y = rnd(b + 0.2, d - 0.2); if (G.some(q => q[0] === 'paving' && x > q[1] - 0.3 && x < q[3] + 0.3 && y > q[2] - 0.3 && y < q[4] + 0.3) || (x > -4.8 && x < 41.3 && y > -0.3 && y < 58) ) continue; const w = rnd(0.35, 0.6), an = rnd(0, PI), cx = Math.cos(an) * w, cy = Math.sin(an) * w, z = rnd(0.2, 0.42); trees.poly('blade', [[x - cx, y - cy, 0.01], [x + cx, y + cy, 0.01], [x + cx, y + cy, z], [x - cx, y - cy, z]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], shade(), 0.9); }
  return { solid: S.geometry(), trees: trees.geometry(), ground: G, block };
}
// two gate leaves that slide behind the front wall
export function gate(P) {
  const [g0, g1] = P.gate, d = P.plot[3], y = d - 0.42, w = (g1 - g0) / 2, leaves = [];
  for (const k of [0, 1]) { const S = new Shapes(P.ft), x0 = g0 + k * w, x1 = x0 + w, h = 5.4; for (const [p, q, u, v] of [[x0, x1, 0.12, 0.32], [x0, x1, h - 0.2, h], [x0, x0 + 0.2, 0.32, h - 0.2], [x1 - 0.2, x1, 0.32, h - 0.2], [x0 + w / 2 - 0.08, x0 + w / 2 + 0.08, 0.32, h - 0.2]]) S.box('metal', p, y - 0.1, u, q, y + 0.1, v); for (let z = 0.42; z < h - 0.45; z += 0.42) S.box('teak', x0 + 0.2, y - 0.05, z, x1 - 0.2, y + 0.05, z + 0.32); leaves.push({ shapes: S.geometry(), move: (k ? 1 : -1) * (w - 0.35) }); }
  return { kind: 'gate', level: -1, z: 0, mid: [(g0 + g1) / 2, y], box: [g0, y - 0.15, 0, g1, y + 0.15, 5.4], leaves };
}
// ---- the neighbourhood ----
const PAINT = ['#e9dcc3', '#f0ece2', '#dfc3a2', '#c9d7c9', '#e8c9b4', '#cfdbe2', '#e6d59b', '#d9b7a1', '#efe6d6', '#b9cdbf'], ROOF = ['#8c3b2c', '#7a4636', '#3f6b52', '#a9502f', '#5d6d78'], rgb = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const lamps = (x, y, z) => { const f = Math.abs(Math.sin(x * 12.99 + y * 78.23 + z * 37.7) * 43758.5) % 1; return f < 0.38 ? [0.55 + f, 0, 0] : [0, 0, 0]; }; // how brightly a neighbour's window is lit at night
function home(S, w, d, floors, detail, tin) { // stands on 0,0 with its front towards +y
  const col = rgb(pick(PAINT)), two = rgb(pick(PAINT)), white = [0.86, 0.85, 0.82], H = 10.2, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, top = 1.5 + floors * H;
  S.box('paint', x0 - 0.2, y0 - 0.2, 0, x1 + 0.2, y1 + 0.2, 1.5, [0.36, 0.33, 0.3]); S.box('paint', x0, y0, 1.5, x1, y1, top, col);
  const bay = rnd() < 0.5 ? x0 : x1 - w * 0.38; if (!tin) S.box('paint', bay, y1, 1.5, bay + w * 0.38, y1 + 1.2, top + 2.5, two);
  for (let f = 0; f < floors; f++) { const z = 1.5 + f * H, n = Math.max(2, Math.round(w / 12)), nd = Math.max(1, Math.round(d / 14));
    if (f) S.box('paint', x0 - 0.35, y0 - 0.35, z - 0.35, x1 + 0.35, y1 + 0.35, z + 0.15, white);
    const win = (cx, cy, ax, ay, dx, dy, q) => { const hw = q ? 1.6 : 2.1, z0 = q ? z : z + 2.8, z1 = z + 7, t = 0.12, b = (m, e, z0, z1, o, c) => { const X = [cx - ax * e, cx + ax * e + 0], Y = [cy - ay * e, cy + ay * e]; S.box(m, Math.min(X[0], X[1], cx + dx * o), Math.min(Y[0], Y[1], cy + dy * o), z0, Math.max(X[0], X[1], cx + dx * o), Math.max(Y[0], Y[1], cy + dy * o), z1, c); };
      b(q ? 'paint' : 'pane', hw, z0, z1, t, q ? [0.2, 0.1, 0.05] : lamps(cx, cy, z)); if (detail) { b('paint', hw + 0.3, z1, z1 + 0.3, 1.7, white); b('paint', hw + 0.25, z0 - 0.25, z0, 0.35, white); b('paint', 0.1, z0, z1, t + 0.06, white); for (const s of [-1, 1]) { const ox = ax * hw * s, oy = ay * hw * s; S.box('paint', cx + ox - 0.12 * ax - (dx ? 0 : 0), cy + oy - 0.12 * ay, z0, cx + ox + 0.12 * ax + Math.abs(dx) * 0.01 + Math.max(0, dx) * 0.2, cy + oy + 0.12 * ay + Math.max(0, dy) * 0.2 + 0.01, z1, white); } } };
    for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w / n, front = !tin && x > bay - 2.2 && x < bay + w * 0.38 + 2.2; if (!front) win(x, y1, 1, 0, 0, 1, !f && i === (bay < 0 ? n - 1 : 0)); else if (Math.abs(x - bay - w * 0.19) < w / n / 2) win(bay + w * 0.19, y1 + 1.2, 1, 0, 0, 1); win(x, y0, 1, 0, 0, -1); }
    for (let i = 0; i < nd; i++) for (const s of [-1, 1]) win(s < 0 ? x0 : x1, y0 + (i + 0.5) * d / nd, 0, 1, s, 0);
    if (f && !tin && detail) { const u0 = bay < 0 ? bay + w * 0.38 : x0, u1 = bay < 0 ? x1 : bay; S.box('paint', u0, y1, z - 0.4, u1, y1 + 3.6, z + 0.1, white); S.box('paint', u0, y1 + 3.3, z + 0.1, u1, y1 + 3.6, z + 1, two); S.box('metal', u0, y1 + 3.4, z + 2.9, u1, y1 + 3.5, z + 3.05); for (let x = u0 + 0.1; x < u1; x += 1.1) S.box('metal', x, y1 + 3.42, z + 1, x + 0.08, y1 + 3.5, z + 2.9); } }
  if (tin) { const c = rgb(pick(ROOF)), e = 2.6, r = d * 0.27, slope = [0, r, d / 2 + e], l = Math.hypot(slope[1], slope[2]); for (const s of [-1, 1]) S.poly('tin', [[x0 - e, s * (d / 2 + e), top - 0.4], [x1 + e, s * (d / 2 + e), top - 0.4], [x1 + e, 0, top + r], [x0 - e, 0, top + r]], [0, s * slope[1] / l, slope[2] / l], [[0, 0], [(w + 2 * e) * 0.3, 0], [(w + 2 * e) * 0.3, 1], [0, 1]], c); for (const s of [x0, x1]) S.poly('paint', [[s, -d / 2, top - 0.2], [s, d / 2, top - 0.2], [s, 0, top + r - 0.5]], [Math.sign(s), 0, 0], 0, col); if (detail) for (let i = 0; i < 5; i++) S.box('paint', x0 + i * (w - 0.5) / 4, y1 + 1.8, 0, x0 + 0.5 + i * (w - 0.5) / 4, y1 + 2.3, top - 0.6, white); }
  else { for (const q of [[x0 - 0.3, y0 - 0.3, x1 + 0.3, y0 + 0.2], [x0 - 0.3, y1 - 0.2, x1 + 0.3, y1 + 0.3], [x0 - 0.3, y0, x0 + 0.2, y1], [x1 - 0.2, y0, x1 + 0.3, y1]]) S.box('paint', q[0], q[1], top, q[2], q[3], top + 3, col); const u = -bay * 0.5, s = 4; S.box('paint', u - s, y0 + 1, top, u + s, y0 + 9, top + 8, two); S.box('paint', u - s - 0.6, y0 + 0.4, top + 8, u + s + 0.6, y0 + 9.6, top + 8.4, white); S.tube('paint', [[u, y0 + 5, top + 8.4, 2], [u, y0 + 5, top + 12, 2], [u, y0 + 5, top + 12.8, 0.8]], detail ? 12 : 7, [0.025, 0.025, 0.028]); }
}
// a road as a line of points: straight past our plot, then bending away behind other homes
function way(start, dir, straight, turn, after) { const p = [[...start, dir]]; let [x, y] = start, a = dir; const go = (l, t) => { a += t; x += Math.cos(a) * l; y += Math.sin(a) * l; p.push([x, y, a]); }; for (let s = 0; s < straight; s += 24) go(24, 0); for (let s = 0; s < 14; s++) go(14, turn / 14); for (let s = 0; s < after; s += 24) go(24, 0); return p; }
export function neighbourhood(P) {
  seed = 4021; const F = P.ft, S = new Shapes(F), [a, b, c, d] = P.plot, t = SITE.wall.t, block = [], homes = [], spots = { round: [], palm: [], branch: [] }, X1 = c + t + SITE.side, ym = d + t + SITE.front / 2, xm = c + t + SITE.side / 2;
  const roads = [[way([X1, ym], 0, 130, 1.15, 340), SITE.front], [way([a - t, ym], PI, 150, 1.0, 340), SITE.front], [way([xm, b - t], -PI / 2, 140, 1.05, 300), SITE.side]];
  const ribbon = (m, pts, o0, o1, z, up) => { let run = 0; for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], e = (r, o) => [r[0] - Math.sin(r[2]) * o, r[1] + Math.cos(r[2]) * o, z]; S.poly(m, [e(p, o0), e(q, o0), e(q, o1), e(p, o1)], [0, 0, 1], 0, [1, 1, 1], 0.95); } };
  for (const [p, w] of roads) { ribbon('road', p, -w / 2, w / 2, -0.06); for (const s of [-1, 1]) ribbon('kerb', p, s * w / 2, s * (w / 2 + 1.3), 0.06); }
  S.box('kerb', a - t, d + t + SITE.front, -0.05, X1, d + t + SITE.front + 1.3, 0.08); S.box('kerb', X1, b - t, -0.05, X1 + 1.3, d + t, 0.08);
  const dist = (x, y) => { let m = 1e9; for (const [p, w] of roads) for (const q of p) m = Math.min(m, Math.hypot(q[0] - x, q[1] - y) - w / 2); if (x > a - 30 && x < X1 + 20) m = Math.min(m, Math.abs(y - ym) - 5); if (y > b - 20 && y < d) m = Math.min(m, Math.abs(x - xm) - 4); return m; };
  const clear = (x, y, r) => !(x > a - r - 5 && x < c + r + 4 && y > b - r - 5 && y < d + r + 4) && homes.every(h => Math.hypot(h[0] - x, h[1] - y) > r + h[2]) && dist(x, y) > r * 0.72;
  const fence = (x, y, an, w, dep, near) => { S.at(x, y, an); const col = rgb(pick(PAINT)), g = rnd() < 0.5 ? -w * 0.28 : w * 0.28, y1 = dep, cap = [0.5, 0.48, 0.45]; for (const [u0, u1] of [[-w / 2, g - 5], [g + 5, w / 2]]) { S.box('paint', u0, y1 - 0.5, 0, u1, y1, 4.6, col); S.box('paint', u0 - 0.1, y1 - 0.6, 4.6, u1 + 0.1, y1 + 0.1, 4.8, cap); } for (const u of [g - 5.6, g + 5]) S.box('paint', u, y1 - 0.8, 0, u + 0.6, y1 + 0.2, 5.8, cap); for (let u = g - 4.9; u < g + 4.9; u += near ? 0.5 : 1.1) S.box('metal', u, y1 - 0.3, 0.3, u + 0.1, y1 - 0.2, 4.6); for (const z of [0.4, 2.4, 4.3]) S.box('metal', g - 5, y1 - 0.33, z, g + 5, y1 - 0.17, z + 0.15); };
  const lot = (x, y, an, full, nx, ny, w) => { const hw = Math.min(w - 9, rnd(28, 36)), hd = rnd(26, 34), tin = rnd() < 0.32, fl = tin ? 1 : pick([1, 2, 2, 2, 3, 3, 4]), r = Math.hypot(hw, hd) / 2; if (!clear(x, y, r * 0.86)) return false; homes.push([x, y, r * 0.86]); S.at(x, y, an); home(S, hw, hd, fl, full, tin); return hd; };
  // homes on both sides of every road, facing it
  const along = [[...roads[1][0]].reverse().concat(Array.from({ length: 3 }, (_, i) => [a + i * 24, ym, 0])).map(q => q), 10], both = [[roads[0], 0], [roads[1], 0], [roads[2], 0]];
  const strip = Array.from({ length: 4 }, (_, i) => [a + 4 + i * 20, ym, 0]);
  for (const [road, w] of [[strip, SITE.front], ...roads]) for (const s of [-1, 1]) { let next = road === strip ? 12 : 28, run = 0; for (let i = 1; i < road.length; i++) { const p = road[i - 1], q = road[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); while (run + l > next) { const k = (next - run) / l, x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k, an = q[2], nx = -Math.sin(an) * s, ny = Math.cos(an) * s, off = w / 2 + 27, X = x + nx * off, Y = y + ny * off, face = Math.atan2(-ny, -nx) - PI / 2, full = Math.hypot(X - 22, Y - 45) < 190; if (road === strip && s < 0) { next += 46; continue; }
        if (lot(X, Y, face, full, nx, ny, 46)) fence(X, Y, face, 45, 25, full); for (const u of [-20, 19]) { const tx = X + Math.cos(face) * u - Math.sin(face) * rnd(8, 18), ty = Y + Math.sin(face) * u + Math.cos(face) * rnd(8, 18); if (clear(tx, ty, 3)) (rnd() < 0.45 ? spots.palm : spots.round).push([tx, ty, rnd(0, 6), rnd(0.95, 1.45)]); } next += 46; } run += l; } }
  // more homes and many trees behind them, simpler with distance
  for (let i = 0; i < 260; i++) { const an = rnd(0, PI * 2), R = 95 + Math.pow(rnd(), 0.8) * 520, x = 22 + Math.cos(an) * R, y = 45 + Math.sin(an) * R; if (homes.length < 120) lot(x, y, pick([0, PI / 2, PI, -PI / 2]) + rnd(-0.1, 0.1), false, 0, 0, 44); }
  for (let i = 0; i < 1500; i++) { const an = rnd(0, PI * 2), R = 52 + Math.pow(rnd(), 0.62) * 900, x = 22 + Math.cos(an) * R, y = 45 + Math.sin(an) * R; if (!clear(x, y, 4) || x > a - 14 && x < X1 + 12 && y > b - 14 && y < d + 22) continue; const k = R > 300 ? 1.5 : 1; (rnd() < 0.36 ? spots.palm : spots.round).push([x, y, rnd(0, 6), rnd(1.1, 2) * k]); }
  // plants right behind our back and side walls, so that these windows look at green
  for (const [x, y, k, z] of [[-14, 3, 'round', 1.5], [-15, 16, 'palm', 1.15], [-13, 46, 'palm', 1.2], [-14, 88, 'round', 1.3], [4, -17, 'palm', 1.1], [12, -19, 'round', 1.6], [30, -18, 'round', 1.4], [42, -16, 'palm', 1.25], [66, 2, 'round', 1.35], [66, 36, 'palm', 1.2], [66, 58, 'round', 1.3]]) if (homes.every(h => Math.hypot(h[0] - x, h[1] - y) > h[2] * 0.85)) spots[k].push([x, y, rnd(0, 6), z]);
  // lamp posts with wires along the far edge of both roads
  const wires = [], lights = [], post = (x, y, an) => { S.at(x, y, an); S.tube('pole', [[0, 0, 0, 0.38], [0, 0, 27, 0.24]], 8); S.box('pole', -0.12, -2.6, 25, 0.12, 2.6, 25.35); S.box('metal', -0.08, 0, 20.6, 0.08, 4.6, 20.8); S.box('metal', -0.35, 4, 20.35, 0.35, 6, 20.65); S.box('lamp', -0.28, 4.2, 20.28, 0.28, 5.8, 20.36); S.at(0, 0); lights.push([x - Math.sin(an) * 5, y + Math.cos(an) * 5, 20.2]); return [x, y, an]; }, line = l => { for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]]; for (const o of [-2.4, -0.8, 0.8, 2.4]) for (let k = 0; k < 8; k++) for (const s of [k / 8, (k + 1) / 8]) { const e = r => [r[0] - Math.sin(r[2]) * o, r[1] + Math.cos(r[2]) * o], A = e(p), B = e(q); wires.push([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, 25.5 - 4 * 1.8 * s * (1 - s)]); } } };
  const poles = (road, s, first) => road.filter((_, i) => i % 5 === first).map(q => post(q[0] - Math.sin(q[2]) * s * 6.6, q[1] + Math.cos(q[2]) * s * 6.6, q[2] + (s > 0 ? PI : 0))); const l1 = poles(roads[1][0], -1, 2), l0 = poles(roads[0][0], 1, 2), mid = [post(-28 + 0, ym + 6.6, PI), post(X1 + 4, ym + 6.6, PI)];
  const same = l => l.map(q => [q[0], q[1], q[2]]); line([...same(l1).reverse().map(q => [q[0], q[1], q[2] + (Math.cos(q[2]) > 0 ? PI : 0)]), ...mid, ...same(l0).map(q => [q[0], q[1], q[2] + (Math.cos(q[2]) > 0 ? PI : 0)])]);
  // where people can walk: our plot and the two roads beside it
  block.push([-200, -200, 0, a - t, d + t, 6], [a - t, -200, 0, c + t, b - t, 6], [X1, -200, 0, 200, d + t, 6]);
  const geo = S.geometry(); return { solid: geo, wires, lights, spots, block, homes: homes.length, limit: [-58, -44, 104, d + t + SITE.front] };
}
// one tree of each kind, repeated all over the neighbourhood
export function samples(P) { seed = 99; const mk = f => { const S = new Shapes(P.ft); S.at(CEN[0], CEN[1]); f(S); return S.geometry(); }; return { round: mk(S => grow.round(S, 17, 6.6, () => true, 230)), palm: mk(S => grow.palm(S, 27, () => true, 6.4, false)) }; }
// the far hills north of the river, as a ring
export function hills() { const n = 180, p = [], c = [], h = (a, k) => 26 + 34 * Math.max(0, Math.sin(a * 2 + k) * 0.6 + Math.sin(a * 5 + k * 2) * 0.35 + Math.sin(a * 11 + k * 3) * 0.16 + 0.15 * Math.sin(a * 23 + k)); for (const [R, k, up, lo, hi] of [[760, 2.2, 1.35, '#93acb8', '#7f9aa6'], [560, 0.4, 0.8, '#8aa39c', '#6b8878']]) { const A = new T.Color(lo), B = new T.Color(hi); for (let i = 0; i < n; i++) { const e = j => { const a = j / n * PI * 2; return [Math.cos(a) * R, h(a, k) * up, Math.sin(a) * R]; }, u = e(i), v = e(i + 1), l = q => [q[0], -8, q[2]]; for (const [q, m] of [[l(u), A], [u, B], [v, B], [l(u), A], [v, B], [l(v), A]]) { p.push(...q); c.push(m.r, m.g, m.b); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
