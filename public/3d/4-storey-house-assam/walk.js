// Walking rules, in feet: what blocks a person, how high the floor is, and the way from one place to another.
export const BODY = { r: 0.7, knee: 0.85, head: 5.7, step: 0.8, eye: 1.6 / 0.3048 };
const C = 2, WIDE = BODY.r + 0.05; // routes keep a little more distance than the body needs
export class World {
  constructor(P, items, doors = [], shut = () => [], pieces = [], limit = null) {
    this.P = P; this.grid = new Map(); this.doors = doors;
    this.lim = limit ?? [P.plot[0] + 0.9, P.plot[1] + 0.9, P.plot[2] - 0.9, P.plot[3] - 0.9];
    for (const { m, b } of items) this.put({ b, walk: m === 'floor' || m === 'stair', door: null });
    for (const { b } of pieces) this.put({ b, walk: false, door: null });
    for (const d of doors) for (const b of shut(d)) this.put({ b, walk: false, door: d });
  }
  put(o) { const { b } = o; for (let i = Math.floor((b[0] - 1) / C); i <= Math.floor((b[3] + 1) / C); i++) for (let j = Math.floor((b[1] - 1) / C); j <= Math.floor((b[4] + 1) / C); j++) { const k = i * 1000 + j; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(o); } }
  near(x, y) { return this.grid.get(Math.floor(x / C) * 1000 + Math.floor(y / C)) ?? []; }
  floor(x, y, z) { let g = 0; for (const { b, walk } of this.near(x, y)) if (walk && b[5] > g && b[5] <= z + BODY.step && x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4]) g = b[5]; return g; }
  blocked(x, y, z, all = false, r = BODY.r) { // all = also count doors that are not open yet
    const L = this.lim; if (x < L[0] || y < L[1] || x > L[2] || y > L[3]) return true;
    for (const { b, door } of this.near(x, y)) {
      if (b[5] <= z + BODY.knee || b[2] >= z + BODY.head) continue;
      if (door && !(all && !(door.at > 0.6))) continue;
      const dx = x - Math.max(b[0], Math.min(x, b[3])), dy = y - Math.max(b[1], Math.min(y, b[4]));
      if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  }
  to(x, y, z, all, r) { const g = this.floor(x, y, z); return z - g > BODY.step || this.blocked(x, y, g, all, r) ? null : g; }
  // one small move; slides along walls
  move(p, dx, dy) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.15)); dx /= n; dy /= n; let went = false;
    for (let i = 0; i < n; i++) {
      let g = this.to(p.x + dx, p.y + dy, p.z, true);
      if (g !== null) { p.x += dx; p.y += dy; p.z = g; went = true; continue; }
      if (dx && (g = this.to(p.x + dx, p.y, p.z, true)) !== null) { p.x += dx; p.z = g; went = went || Math.abs(dx) > 0.01; }
      else if (dy && (g = this.to(p.x, p.y + dy, p.z, true)) !== null) { p.y += dy; p.z = g; went = went || Math.abs(dy) > 0.01; }
      else break;
    }
    return went;
  }
  line(a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 0.1)); let z = a.z; for (let i = 1; i <= n; i++) { z = this.to(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, z, false, WIDE); if (z === null) return false; } return Math.abs(z - b.z) < 0.1; }
  // map of every spot a person can reach from the start, half a foot apart
  build(x, y) {
    const S = 0.5, key = (i, j, z) => (i + 300) + (j + 300) * 1000 + Math.round(z * 4) * 1e6; this.nodes = []; const ids = this.ids = new Map();
    const add = (i, j, z) => { const k = key(i, j, z); let n = ids.get(k); if (n === undefined) { n = this.nodes.length; ids.set(k, n); this.nodes.push({ x: i * S, y: j * S, z, i, j, e: [] }); } return n; };
    add(Math.round(x / S), Math.round(y / S), 0);
    for (let q = 0; q < this.nodes.length; q++) { const a = this.nodes[q];
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let g = a.z; for (let k = 1; k <= 4 && g !== null; k++) g = this.to(a.x + di * S * k / 4, a.y + dj * S * k / 4, g, false, WIDE); if (g !== null) a.e.push(add(a.i + di, a.j + dj, g)); } }
    return this.nodes.length;
  }
  nearest(x, y, z, max = 4) { let best = -1, bd = max * max; const N = this.nodes; for (let k = 0; k < N.length; k++) { const n = N[k]; if (Math.abs(n.z - z) > 1) continue; const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; best = k; } } return best; }
  path(s, t) { // shortest way, then straightened
    const N = this.nodes, prev = new Int32Array(N.length).fill(-1); prev[s] = s; let q = [s];
    for (let h = 0; h < q.length && prev[t] < 0; h++) for (const e of N[q[h]].e) if (prev[e] < 0) { prev[e] = q[h]; q.push(e); }
    if (prev[t] < 0) return null;
    const w = []; for (let k = t; k !== s; k = prev[k]) w.push(N[k]); w.push(N[s]); w.reverse();
    const out = []; let a = 0; while (a < w.length - 1) { let b = a + 1; for (let g = Math.min(w.length - 1, a + 60); g > b; g -= 2) if (this.line(w[a], w[g])) { b = g; break; } out.push(w[b]); a = b; }
    return out;
  }
}
export function place(P, p) { // [floor name, room name]
  if (p.z > 44.5) return ['Roof', p.x < 19.4 && p.y > 42 ? 'Stair room' : 'Roof terrace'];
  let n = 0; for (let i = 0; i < 4; i++) if (p.z >= P.levels.floors[i] - 0.3) n = i;
  if (p.z < P.levels.floors[0] - 0.3) { const [a, b, c, d] = P.plot; return ['Outside', p.y > d ? 'Front road' : p.x > c ? 'Side road' : p.y > 51.6 ? 'Front garden' : p.y < 0 ? 'Back garden' : p.x < 20 ? 'South side garden' : 'North side garden']; }
  for (const a of [...P.areas.all, ...P.areas[n ? 'upper' : 'ground']]) if (p.x >= a[1] && p.x <= a[3] && p.y >= a[2] && p.y <= a[4]) return [P.names[n], a[0]];
  return [P.names[n], 'Doorway'];
}
