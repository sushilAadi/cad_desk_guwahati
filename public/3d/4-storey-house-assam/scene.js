// Puts the whole house together as plain shapes. The page draws them; the light calculation in Blender loads exactly the same ones.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { groups, doors, finishes } from './house.js';
import { addBox, bucket } from './materials.js';
import { pieces, merged } from './furniture.js';
export const MAP = 1024, TEXEL = 0.05, FURNISHED = 2; // light picture size, metres for one dot, upper floor used for the shared furniture light

// a corner without a direction would show as a black spot: give it the direction of its own face
function sound(g) {
  const p = g.attributes.position, n = g.attributes.normal, [a, b, c] = [0, 0, 0].map(() => new T.Vector3());
  for (let i = 0; i < n.count; i++) if (!(a.fromBufferAttribute(n, i).lengthSq() > 0.01)) { const t = i - i % 3; a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1).sub(a); c.fromBufferAttribute(p, t + 2).sub(a); b.cross(c); b.lengthSq() > 0 ? b.normalize() : b.set(0, 1, 0); n.setXYZ(i, b.x, b.y, b.z); }
  return g;
}
export function assemble(P) {
  const F = P.ft, pos = (x, y, z) => new T.Vector3((x - 20.5) * F, z * F, (y - 25) * F), mtx = new T.Matrix4();
  function solid(items, level = 0) {
    const by = bucket();
    for (const { m, b, slope: q } of items) {
      if (m === 'hold') continue; // only stops people, the sloping handrail is what you see
      if (q) { // a sloping bar between two points
        const p0 = pos(q[0], 0, q[1]), p1 = pos(q[2], 0, q[3]), dx = p1.x - p0.x, dy = p1.y - p0.y, len = Math.hypot(dx, dy), t = Math.abs(q[6]) * F, k = q[6] < 0 ? -t / 2 : 0;
        const e = new T.Matrix4().makeRotationZ(Math.atan2(dy, dx) + (dx < 0 ? Math.PI : 0)), n = new T.Vector3(0, k, 0).applyMatrix4(e), c = pos((q[0] + q[2]) / 2, (q[4] + q[5]) / 2, (q[1] + q[3]) / 2).add(n);
        addBox(by, m, len, t, (q[5] - q[4]) * F, e.setPosition(c), level); continue;
      }
      const c = pos((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); addBox(by, m, (b[3] - b[0]) * F, (b[5] - b[2]) * F, (b[4] - b[1]) * F, mtx.makeTranslation(c.x, c.y, c.z), level);
    }
    return by;
  }
  const join = by => Object.fromEntries(Object.entries(by).map(([m, l]) => [m, mergeGeometries(l)]));
  const cut = new TessellateModifier(0.7, 4), fine = by => Object.fromEntries(Object.entries(by).map(([m, g]) => [m, sound(m === 'metal' ? g : cut.modify(g))])); // long parts get more points to carry light
  const built = groups(P);
  const levels = built.map(g => { const by = solid([...g.items, ...finishes(P, g.level)], g.level), charts = pack(by.charts), flat = join(by.flat);
    for (const m in flat) { const a = flat[m].attributes.chart, uv = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { const c = charts[a.getX(i)]; uv[i * 2] = (c.x + a.getY(i) * c.pw) / MAP; uv[i * 2 + 1] = (c.y + a.getZ(i) * c.ph) / MAP; } flat[m].setAttribute('uv1', new T.BufferAttribute(uv, 2)); }
    return { flat, small: fine(join(by.small)), clear: join(by.clear), charts }; });
  const sets = [pieces(false), pieces(true)], furniture = sets.map(k => fine(merged(k)));
  const D = doors(P).map(d => {
    if (d.kind === 'slide') return { ...d, moving: d.panels.map(p => { const by = solid(p.items); return { p, small: fine(join(by.small)), clear: join(by.clear) }; }) };
    const by = bucket(), put = (m, x, y, w, hh, t) => addBox(by, m, w * F, hh * F, t * F, mtx.makeTranslation(x * F, y * F, 0), 0);
    put('door', d.w / 2, d.h / 2, d.w, d.h, 0.13); put('rail', d.w - 0.62, d.h / 2, 0.035, d.h - 0.02, 0.14); put('rail', d.w - 0.27, 3.4, 0.07, 0.9, 0.36); // leaf, one dark inlay, handle
    const a0 = Math.atan2(-d.shut[1], d.shut[0]), t = Math.atan2(-d.open[1], d.open[0]) - a0;
    return { ...d, a0, da: Math.atan2(Math.sin(t), Math.cos(t)), hinge: pos(d.x, d.y, d.z + 0.03), moving: [{ small: fine(join(by.small)), clear: {} }] };
  });
  // every shape that carries its light on its corners, always in this order
  const corners = []; const list = (o, at) => { for (const m in o) corners.push({ m, g: o[m], at }); };
  levels.forEach(l => list(l.small, new T.Matrix4()));
  furniture.forEach((f, i) => list(f, new T.Matrix4().setPosition(pos(0, 0, P.levels.floors[i ? FURNISHED : 0]))));
  for (const d of D) for (const q of d.moving) list(q.small, d.hinge ? new T.Matrix4().makeRotationY(d.a0).setPosition(d.hinge) : new T.Matrix4());
  return { built, levels, sets, furniture, doors: D, corners, pos };
}
function pack(charts) { // rows of rectangles, tallest first
  for (const c of charts) { c.pw = Math.max(1, Math.round(c.w / TEXEL)); c.ph = Math.max(1, Math.round(c.h / TEXEL)); }
  let x = 1, y = 1, row = 0;
  for (const c of charts.map((c, i) => [c, i]).sort((a, b) => b[0].ph - a[0].ph || a[1] - b[1]).map(e => e[0])) { if (x + c.pw + 2 > MAP) { x = 1; y += row + 2; row = 0; } c.x = x; c.y = y; x += c.pw + 2; row = Math.max(row, c.ph); }
  charts.used = y + row; return charts;
}
