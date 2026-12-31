// Turns the plan into plain boxes: {m: material, b: [x0, y0, z0, x1, y1, z1]} in feet. No drawing library needed.
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export function cutWall(w, z0, z1, floor, ops) {
  const out = [], along = (w[2] - w[0]) >= (w[3] - w[1]) ? 0 : 1, across = 1 - along;
  const list = ops.filter(o => { const r = o.slice(1, 5); return hit(w, r) && r[across + 2] - r[across] < 1 && r[across] < w[across] + 0.3 && r[across + 2] > w[across + 2] - 0.3; })
    .sort((a, b) => a[1 + along] - b[1 + along]);
  const put = (s, e, a, b) => { if (e - s > 0.005 && b - a > 0.005) { const r = [...w]; r[along] = s; r[along + 2] = e; out.push([r[0], r[1], a, r[2], r[3], b]); } };
  let p = w[along];
  for (const o of list) {
    const s = Math.max(w[along], o[1 + along]), e = Math.min(w[along + 2], o[3 + along]);
    put(p, s, z0, z1); put(s, e, z0, floor + o[5]); put(s, e, floor + o[6], z1); p = Math.max(p, e);
  }
  put(p, w[along + 2], z0, z1);
  return out;
}

export function storey(P, n) {
  const set = n ? 'upper' : 'ground', z = P.levels.floors[n], top = z + P.levels.clear, out = [], solid = 'wall';
  const add = (m, ...b) => out.push({ m, b });
  const ops = [...P.openings.all, ...P.openings[set]];
  const isStair = w => (w[0] === 0 && w[2] < 1) || (w[1] === 50.84 && w[0] === 0);
  const tops = P.levels.floors[n + 1] ?? P.levels.roof;
  // windows that belong to the staircase run through several floors
  const sw = P.stairWindowFront, side = P.stairWindowSide, extra = [];
  if (n) extra.push(['STAIR', sw.x[0], 50.84, sw.x[1], 51.58, Math.max(sw.z[0], z) - z, Math.min(sw.z[1], tops) - z]);
  if (n) for (const s of side.z) if (s[0] >= z && s[0] < tops) extra.push(['STAIR', 0, side.y[0], 0.58, side.y[1], s[0] - z, s[1] - z]);
  const all = [...ops, ...extra];
  for (const w of [...P.walls.all, ...P.walls[set]]) for (const b of cutWall(w, z, isStair(w) ? tops : top, z, all)) add(solid, ...b);
  // columns, kept clear of the corner glass
  for (const [x, y, w, d] of P.columns) add('wall', x, y, z, x + w, y + d, top);
  // glass, frames, doors
  for (const o of all) {
    const [k, x0, y0, x1, y1, s, h] = o, hor = (x1 - x0) > (y1 - y0), f = 0.17, a = z + s, b = z + h;
    const bar = (m, u0, u1, v0, v1, t = 0.12) => { const c = hor ? (y0 + y1) / 2 : (x0 + x1) / 2; hor ? add(m, u0, c - t, v0, u1, c + t, v1) : add(m, c - t, u0, v0, c + t, u1, v1); };
    const u0 = hor ? x0 : y0, u1 = hor ? x1 : y1;
    if (k[0] === 'S' && k[1] === 'D') {
      bar('frame', u0, u1, a, a + 0.1, 0.27); bar('frame', u0, u1, b - f, b, 0.27); bar('frame', u0, u0 + f, a, b, 0.27); bar('frame', u1 - f, u1, a, b, 0.27);
      for (const q of slidePanels(o, z)) if (!q.move) out.push(...q.items);
    } else if (/^(V1|W1|STAIR|CORNER)/.test(k)) {
      bar('glass', u0 + f, u1 - f, a + f, b - f, 0.03);
      bar('frame', u0, u1, a, a + f); bar('frame', u0, u1, b - f, b);
      bar('frame', u0, u0 + f, a + f, b - f); bar('frame', u1 - f, u1, a + f, b - f);
      const w = u1 - u0, parts = k === 'V1' || k === 'CORNER' ? 1 : 2;
      for (let i = 1; i < parts; i++) bar('frame', u0 + w * i / parts - f / 2, u0 + w * i / parts + f / 2, a + f, b - f);
    } else {
      bar('jamb', u0, u0 + 0.12, a, b, 0.31); bar('jamb', u1 - 0.12, u1, a, b, 0.31); bar('jamb', u0 + 0.12, u1 - 0.12, b - 0.12, b, 0.31);
    }
  }
  // kitchen worktop outline from the plan
  add('counter', 0.58, 36.6, z, 2.58, 41.97, z + 2.75); add('counter', 2.58, 39.98, z, 8.58, 41.97, z + 2.75);
  // stairs up from this floor
  const S = P.stair, L = S.landing, mid = z + S.riser * (S.first.treads + 1);
  for (let i = 0; i < S.first.treads; i++) { const x = S.x0 + S.first.treads - i, h = z + S.riser * (i + 1); add('stair', x - 1, S.first.y[0], Math.max(z, h - 0.5), x, S.first.y[1], h); }
  add('stair', L[0], L[1], mid - 0.5, L[2], L[3], mid);
  for (let i = 0; i < S.second.treads; i++) { const x = S.x0 + i, h = mid + S.riser * (i + 1); add('stair', x, S.second.y[0], h - 0.5, x + 1, S.second.y[1], h); }
  // stair railing: posts and hand rail in the core, drawn as short lengths that follow the steps
  for (let i = 0; i < S.first.treads; i++) { const x = S.x0 + S.first.treads - i - 0.5, h = z + S.riser * (i + 1); add('rail', x - 0.05, 47.36, h, x + 0.05, 47.46, h + 2.9); add('hold', x - 0.5, 47.33, h + 2.65, x + 0.5, 47.49, h + 2.9); }
  for (let i = 0; i < S.second.treads; i++) { const x = S.x0 + i + 0.5, h = mid + S.riser * (i + 1); add('rail', x - 0.05, 46.06, h, x + 0.05, 46.16, h + 2.9); add('hold', x - 0.5, 46.03, h + 2.65, x + 0.5, 46.19, h + 2.9); }
  if (n) {
    for (const [a, b, c, d, h] of P.balcony) add('wall', a, b, z, c, d, z + h);
    const v = P.verandahBeam; add('wall', v[0], v[1], z + v[4], v[2], v[3], z + v[5]);
    for (let i = 0; i < 7; i++) { add('louvre', 38.66 + i * 0.334, 52.4, z + 2.58, 38.83 + i * 0.334, 52.6, z + 9); add('louvre', 40.9, 50.2 + i * 0.334, z + 2.58, 41.1, 50.37 + i * 0.334, z + 9); }
  } else {
    // utility grille on the ground floor, 1 ft to 6'10" above the floor
    for (let y = 34.05; y < 41.95; y += 0.333) add('grille', -4.42, y, z + 1, -4.2, y + 0.06, z + 6.83);
  }
  return out;
}

export function groundUtilityWall(P) { const z = P.levels.floors[0]; return [[-4.52, 33.98, z, -4.02, 41.97, z + 1], [-4.52, 33.98, z + 6.83, -4.02, 41.97, z + 10]].map(b => ({ m: 'wall', b })); }

export function plates(P, n) { // floor plate under storey n; n = 4 is the roof
  const top = n < 4 ? P.levels.floors[n] : P.levels.roof, out = [];
  if (!n) { for (const r of [[0, 0, 40.98, 51.58], [-4.52, 33.48, 0, 42.55]]) out.push({ m: 'floor', b: [r[0], r[1], 0, r[2], r[3], top] }); return out; }
  for (const r of [...P.plates, ...(n === 4 ? P.roofExtra : [])]) out.push({ m: 'floor', b: [r[0], r[1], top - P.levels.slab, r[2], r[3], top] });
  return out;
}

export function outside(P) {
  const out = [], add = (m, ...b) => out.push({ m, b }), s = P.steps, f = P.fins;
  for (let i = 0; i < s.n; i++) add('stair', s.x[0], s.y + (s.n - 1 - i), 0, s.x[1], s.y + (s.n - i), 0.5 * (i + 1));
  return out;
}
export function frontPanel(P, top) { const f = P.fins, out = [{ m: 'wall', b: [17.1, 51.5, 0, f.x[1], 51.6, top] }]; for (let x = f.x[0]; x < f.x[1] - 0.05; x += 0.25 * 2) out.push({ m: 'louvre', b: [x, 51.6, 0, Math.min(x + 0.25, f.x[1]), f.y[1] + 0.03, top] }); return out; }

export function roof(P) {
  const out = [], add = (m, ...b) => out.push({ m, b }), z = P.levels.roof, t = 0.5, h = P.levels.parapetTop, M = P.mumty, r = M.rect, top = P.levels.mumtyTop;
  const run = pts => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; // keep the wall inside the roof edge
      const x0 = Math.min(a, c), x1 = Math.max(a, c), y0 = Math.min(b, d), y1 = Math.max(b, d);
      if (y0 === y1) { const inn = plateAt(P, (x0 + x1) / 2, y0 + 0.1) ? 1 : -1; add('wall', x0, inn > 0 ? y0 : y0 - t, z, x1, inn > 0 ? y0 + t : y0, h); }
      else { const inn = plateAt(P, x0 + 0.1, (y0 + y1) / 2) ? 1 : -1; add('wall', inn > 0 ? x0 : x0 - t, y0, z, inn > 0 ? x0 + t : x0, y1, h); } } };
  run(P.roofEdge); run(P.roofEdge2);
  add('wall', 19.63, 52.25, z, 36.8, 52.75, h);
  for (let i = 0; i < 7; i++) { const a = z + 0.33 + i * 0.4165 - 0.25; add('louvre', 36.8 + i * 0.24, 52.45, a, 44.98, 52.6, a + 0.25); add('louvre', 44.7, 43.4 - i * 0, a, 44.85, 52.6, a + 0.25); }
  // stair room on the roof
  const cut = (w, ops) => { for (const b of cutWall(w, z, top, 0, ops)) add('wall', ...b); };
  const sd = P.stairWindowSide, st = M.strip;
  cut([r[0], r[1] - 0.58, r[2], r[1]], []);
  cut([r[0], r[1], 0.58, r[3]], [['W', 0, sd.y[0], 0.58, sd.y[1], sd.z[3][0], sd.z[3][1]]]);
  cut([r[0], 50.84, r[2], r[3]], [['W', st.x[0], 50.84, st.x[1], 51.58, st.z[0], st.z[1]]]);
  cut([r[2] - 0.5, r[1], r[2], 50.84], [['D', r[2] - 0.5, M.door.y[0], r[2], M.door.y[1], M.door.z[0], M.door.z[1]]]);
  add('glass', 0.26, sd.y[0], sd.z[3][0], 0.32, sd.y[1], sd.z[3][1]); add('glass', st.x[0], 51.2, st.z[0], st.x[1], 51.26, st.z[1]);
  add('floor', ...M.slab.slice(0, 2), top, ...M.slab.slice(2), top + 0.5);
  // guard at the head of the stairs
  add('rail', 13.2, 47.4, z, 13.3, 50.84, z + 3);
  // pergola
  add('wall', 39.74, 51.25, h, 40.49, 52, 54); add('wall', 39.74, 43.23, h, 40.49, 43.98, 54);
  for (let i = 0; i < 11; i++) { const y = 43.23 + i * 0.76; add('louvre', 21.63, y, 54, 40.49, y + 0.25, 54.75); }
  add('louvre', 40.24, 43.23, 53.9, 40.49, 51.1, 54.75);
  return out;
}
const plateAt = (P, x, y) => [...P.plates, ...P.roofExtra].some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]);

export function groups(P) {
  const g = [];
  for (let n = 0; n < 4; n++) {
    g.push({ level: n, items: [...plates(P, n), ...storeyFix(P, n)] });
  }
  g.push({ level: 4, items: [...plates(P, 4), ...roof(P)] });
  g[0].items.push(...outside(P));
  return g;
}
function storeyFix(P, n) { // the utility outer wall is a low wall upstairs and a grille below, so the full wall is not in the list
  return [...storey(P, n), ...(n ? [] : groundUtilityWall(P)), ...panelPart(P, n)];
}
function panelPart(P, n) { const z0 = n ? P.levels.floors[n] : 0, z1 = n < 3 ? P.levels.floors[n + 1] : P.fins.z[1];
  return frontPanel(P, z1).map(o => ({ m: o.m, b: [o.b[0], o.b[1], z0, o.b[3], o.b[4], z1] })); }

// glass panels of a sliding door; the ones with a move value slide that far along the wall
export function slidePanels(o, z) {
  const [, x0, y0, x1, y1] = o, hor = (x1 - x0) > (y1 - y0), u0 = (hor ? x0 : y0) + 0.17, u1 = (hor ? x1 : y1) - 0.17, n = u1 - u0 > 9 ? 4 : 2, w = (u1 - u0) / n, c = hor ? (y0 + y1) / 2 : (x0 + x1) / 2;
  const a = z + 0.1, b = z + 6.83, f = 0.17, res = [];
  for (let i = 0; i < n; i++) {
    const moving = n === 2 ? i === 1 : i === 1 || i === 2, d = c + (moving ? 0.09 : -0.09), s = u0 + w * i, e = s + w, items = [];
    const put = (m, p, q, v0, v1, t) => items.push({ m, b: hor ? [p, d - t, v0, q, d + t, v1] : [d - t, p, v0, d + t, q, v1] });
    put('glass', s + f, e - f, a + f, b - f, 0.03);
    put('frame', s, e, a, a + f, 0.07); put('frame', s, e, b - f, b, 0.07); put('frame', s, s + f, a + f, b - f, 0.07); put('frame', e - f, e, a + f, b - f, 0.07);
    res.push({ items, move: moving ? (i === 1 ? -1 : 1) * (w - 0.1) : 0, hor });
  }
  return res;
}
// every door that moves
export function doors(P) {
  const out = [];
  for (let n = 0; n < 5; n++) {
    const z = P.levels.floors[n] ?? P.levels.roof, set = n === 4 ? null : n ? 'upper' : 'ground';
    for (const [x, y, w, sx, sy, ox, oy] of n === 4 ? P.leaves.roof : [...P.leaves.all, ...P.leaves[set]]) out.push({ kind: 'swing', level: n, z, x, y, w, h: 6.85, shut: [sx, sy], open: [ox, oy], mid: [x + sx * w / 2, y + sy * w / 2] });
    if (set) for (const o of [...P.openings.all, ...P.openings[set]]) if (o[0].startsWith('SD')) out.push({ kind: 'slide', level: n, z, mid: [(o[1] + o[3]) / 2, (o[2] + o[4]) / 2], panels: slidePanels(o, z).filter(q => q.move) });
  }
  return out;
}
export const shutBoxes = d => d.kind === 'slide' ? d.panels.flatMap(p => p.items.map(i => i.b)) : [[Math.min(d.x, d.x + d.shut[0] * d.w) - 0.06, Math.min(d.y, d.y + d.shut[1] * d.w) - 0.06, d.z, Math.max(d.x, d.x + d.shut[0] * d.w) + 0.06, Math.max(d.y, d.y + d.shut[1] * d.w) + 0.06, d.z + d.h]];

// Finishes only: thin surfaces and sloping parts that you see but that do not change where you can walk.
export function finishes(P, n) {
  const out = [], add = (m, ...b) => out.push({ m, b }), z = P.levels.floors[n] ?? P.levels.roof;
  if (n === 4) return out;
  const set = n ? 'upper' : 'ground', ops = [...P.openings.all, ...P.openings[set]];
  const wet = [...P.areas.all, ...P.areas[set]].filter(a => /oilet|Utility|Balcony|Verandah/.test(a[0]));
  for (const a of wet) {
    let r = a.slice(1);
    if (/Balcony of bedroom 1/.test(a[0])) { add('grip', -3.52, -3.52, z, 14.58, 0, z + 0.02); add('grip', -3.52, 0, z, 0, 7, z + 0.02); continue; }
    if (/Balcony of bedroom 2/.test(a[0])) { add('grip', 26.08, -3.52, z, 44.48, 0, z + 0.02); add('grip', 40.98, 0, z, 44.48, 7, z + 0.02); continue; }
    if (a[0] === 'Verandah' && n) { add('grip', 17, 42.55, z, 33.88, 51.58, z + 0.02); add('grip', 33.88, 45.08, z, 40.75, 51.58, z + 0.02); add('grip', 20.1, 51.58, z, 40.75, 52.25, z + 0.02); continue; }
    add('grip', r[0], r[1], z, r[2], r[3], z + 0.02);
  }
  // the one strong colour: the wall behind the drawing room and the wall you see when you arrive
  for (const w of [[26.6, 27.2, 39.96, 27.5], [17, 42.3, n ? 33.88 : 33.91, 42.57]]) for (const b of cutWall(w, z + 0.02, z + P.levels.clear, z, ops)) add('clay', ...b);
  const S = P.stair, up = (S.first.treads + 1) * S.riser, a = S.x0, f = S.first, g = S.second;
  // [x, z] from, [x, z] to, y range, thickness: smooth underside and handrail of each flight
  out.push({ m: 'waist', slope: [a + f.treads, z, a, z + f.treads * S.riser, f.y[0], f.y[1], -0.5] }, { m: 'waist', slope: [a, z + up, a + g.treads, z + up + g.treads * S.riser, g.y[0], g.y[1], -0.5] });
  out.push({ m: 'handrail', slope: [a + f.treads, z + 0.5 + 2.7, a, z + 0.5 + 2.7 + f.treads * S.riser, 47.33, 47.49, 0.13] }, { m: 'handrail', slope: [a, z + up + 0.5 + 2.7, a + g.treads, z + up + 0.5 + 2.7 + g.treads * S.riser, 46.03, 46.19, 0.13] });
  return out;
}
