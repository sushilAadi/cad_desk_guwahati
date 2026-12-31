// Warm modern palette. Every texture is drawn here by code; sizes are in metres.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function noise(n, m = n) { // smooth noise, n by m cells, that wraps round at its edges
  const g = Float32Array.from({ length: n * m }, rnd);
  return (u, v) => { u = ((u % 1) + 1) % 1 * n; v = ((v % 1) + 1) % 1 * m; const i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), I = (i + 1) % n, J = (j + 1) % m;
    return (g[j * n + i] * (1 - s) + g[j * n + I] * s) * (1 - t) + (g[J * n + i] * (1 - s) + g[J * n + I] * s) * t; };
}
export const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function draw(size, f) { // f(u, v) gives [r, g, b, height 0..1]
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; }, a = mk(), b = mk(), x = a.getContext('2d'), y = b.getContext('2d'), p = x.createImageData(size, size), q = y.createImageData(size, size);
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k += 4) { const [r, g, bl, h] = f(i / size, j / size); p.data[k] = r; p.data[k + 1] = g; p.data[k + 2] = bl; q.data[k] = q.data[k + 1] = q.data[k + 2] = h * 255; p.data[k + 3] = q.data[k + 3] = 255; }
  x.putImageData(p, 0, 0); y.putImageData(q, 0, 0);
  return [a, b].map((c, i) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (!i) t.colorSpace = T.SRGBColorSpace; return t; });
}
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function stone(base, dark, light, grit, size = 512) {
  const a = noise(4), b = noise(9), c = noise(37), d = noise(128), B = hex(base), K = hex(dark), L = hex(light);
  return draw(size, (u, v) => { const w = a(u, v) * 0.6 + b(u + a(v, u) * 0.2, v) * 0.4, band = 0.5 + 0.5 * Math.sin((u * 2 + v + a(u, v) * 1.1 + b(u, v) * 0.35) * Math.PI * 2), vein = Math.pow(band, 14) * (0.25 + 0.75 * b(v, u)), g = d(u, v), s = c(u, v);
    let q = mix(B, L, w * 0.6); q = mix(q, K, vein * 0.13 + (s > 0.8 ? (s - 0.8) * 0.7 : 0)); return [...q.map(z => z + (g - 0.5) * grit), 0.5 + (g - 0.5) * 0.5 + (s - 0.5) * 0.3]; });
}
function wood() { // grain runs up the picture; one picture shows 0.75 m across and 2.25 m along
  const wide = noise(4, 1), sway = noise(3, 2), fineN = noise(230, 5), poreN = noise(420, 26), D = hex('#6a472d'), M = hex('#94683f'), L = hex('#b48a5c');
  return draw(1024, (u, v) => { const r = (u + wide(u, 0) * 0.2 + sway(u, v) * 0.045) * 11, ring = Math.abs((r % 1) * 2 - 1), fine = fineN(u, v), pore = poreN(u, v), t = ring * 0.4 + fine * 0.6;
    let q = t < 0.5 ? mix(D, M, 0.4 + t * 1.2) : mix(M, L, (t - 0.5) * 1.4); if (pore > 0.78) q = mix(q, D, (pore - 0.78) * 2.4); return [...q, 0.6 - (pore > 0.78 ? (pore - 0.78) * 2 : 0) + fine * 0.12]; });
}
export function cloth() { // plain weave with uneven threads
  const a = noise(8), b = noise(64), c = noise(128); return draw(512, (u, v) => { const x = u * 40, y = v * 40, over = (Math.floor(x) + Math.floor(y)) % 2, t = over ? Math.sin((y % 1) * Math.PI) : Math.sin((x % 1) * Math.PI), n = b(u, v * 0.5) * 0.5 + c(u, v) * 0.5, q = 205 + t * 34 + (n - 0.5) * 34 + (a(u, v) - 0.5) * 10; return [q, q, q, 0.25 + t * 0.6 + (n - 0.5) * 0.3]; });
}
function plaster() { const a = noise(6), b = noise(60), c = noise(170), W = hex('#f8f5ef'); return draw(512, (u, v) => { const n = (a(u, v) - 0.5) * 3 + (b(u, v) - 0.5) * 2.4 + (c(u, v) - 0.5) * 3; return [...W.map(z => z + n), 0.5 + (b(u, v) - 0.5) * 0.35 + (c(u, v) - 0.5) * 0.5]; }); }

const HASH = 'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}\n';
// tile = tile size, span = how much stone one picture shows, joint = joint width
export function make({ tex, span, tile, joint = 0.003, grout = '#a99d8b', bump = 1, tint = 0.05, color, ...o }) {
  const m = new T.MeshStandardMaterial({ roughness: 0.8, ...o }); if (color) m.color.set(color);
  if (tex) { m.map = tex[0]; if (!tile) { m.bumpMap = tex[1]; m.bumpScale = bump; } }
  m.shadowSide = T.DoubleSide;
  m.onBeforeCompile = s => {
    const f = n => n.toFixed(5), g = new T.Color(grout);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HASH + 'float joint=0.;');
    if (tex) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', tile ? `
      vec2 tq=vMapUv/${f(tile)},id=floor(tq),fr=fract(tq);vec2 su=fr*${f(tile / span)}+vec2(hs(id+3.1),hs(id+17.7));vec2 gx=dFdx(vMapUv)/${f(span)},gy=dFdy(vMapUv)/${f(span)};
      if(hs(id+9.)>.5){su=su.yx;gx=gx.yx;gy=gy.yx;}
      vec4 tc=textureGrad(map,su,gx,gy);tc.rgb*=.95+.1*hs(id+31.);
      vec2 ed=min(fr,1.-fr)*${f(tile)};float aa=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))+1e-5;
      joint=(1.-smoothstep(${f(joint / 2)},${f(joint / 2)}+aa,min(ed.x,ed.y)))*min(1.,${f(joint)}/aa+.12);
      tc.rgb=mix(tc.rgb,vec3(${f(g.r)},${f(g.g)},${f(g.b)}),joint);diffuseColor*=tc;` : `
      vec4 tc=texture2D(map,vMapUv/${f(span)});diffuseColor*=tc;`).replace('#include <bumpmap_pars_fragment>', T.ShaderChunk.bumpmap_pars_fragment.replaceAll('vBumpMapUv', `(vBumpMapUv/${f(span)})`))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,joint);');
    if (tex) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=1.+${f(tint)}*(nz(vMapUv*.55+7.)+nz(vMapUv*1.7)*.5-.75);`);
  };
  m.customProgramCacheKey = () => JSON.stringify([span, tile, joint, grout, tint]);
  return m;
}
export function materials() {
  const lime = stone('#d8ccb7', '#a08c72', '#e6dccb', 9), rough = stone('#b3a793', '#837561', '#c5baa8', 26), wd = wood(), pl = plaster(), dark = stone('#2b2a29', '#171616', '#45423f', 20, 256);
  return {
    white: make({ tex: pl, span: 1.6, roughness: 0.92, bump: 0.18, tint: 0.025 }),
    clay: make({ tex: pl, span: 1.6, roughness: 0.92, bump: 0.4, color: '#cb8465', tint: 0.08 }),
    stone: make({ tex: lime, span: 1.7, tile: 0.6, joint: 0.002, grout: '#b5a992', roughness: 0.38 }),
    slab: make({ tex: lime, span: 1.7, roughness: 0.45, bump: 0.15 }),
    grip: make({ tex: rough, span: 0.9, tile: 0.3, joint: 0.004, grout: '#857b6c', roughness: 0.85 }),
    plinth: make({ tex: rough, span: 0.6, roughness: 0.9, bump: 0.25, color: '#e2d8c8', tint: 0.12 }),
    paving: make({ tex: rough, span: 1.4, tile: 0.6, joint: 0.008, grout: '#8d8371', roughness: 0.95, color: '#e6dccb', tint: 0.14 }),
    teak: make({ tex: wd, span: 0.75, roughness: 0.55, bump: 0.5, tint: 0.16 }),
    granite: make({ tex: dark, span: 0.5, roughness: 0.3, bump: 0.05, envMapIntensity: 0.5 }),
    metal: make({ color: '#1d1c1b', roughness: 0.42, metalness: 0.55 }),
    glass: new T.MeshStandardMaterial({ color: '#b9d2d6', roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false })
  };
}
// which material each kind of part gets, by the side you look at: top, bottom, or x / y side
const LOOK = {
  wall: () => 'white', clay: () => 'clay', grip: s => s === 'top' ? 'grip' : 'white', handrail: () => 'teak', waist: () => 'white',
  floor: (s, lv) => s === 'top' ? (lv === 4 ? 'grip' : 'stone') : lv === 0 && s !== 'bottom' ? 'plinth' : 'white',
  step: s => s === 'top' ? 'grip' : 'plinth', stair: s => s === 'y' || s === 'bottom' ? 'white' : 'slab',
  frame: () => 'metal', rail: () => 'metal', grille: () => 'metal', jamb: () => 'teak', door: () => 'teak', louvre: () => 'teak',
  counter: s => s === 'top' ? 'granite' : 'teak', glass: () => 'glass'
};
const ROUND = { jamb: 0.006, door: 0.004, frame: 0.004, louvre: 0.005, rail: 0.004, handrail: 0.012 };
const N = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3();
let tone = 1; const jitter = () => { tone = (tone * 48271) % 2147483647; return tone / 2147483647 * 3; };
// adds one box (metres, already placed) to the buckets, with true-size texture positions
// large flat parts get a place in a light picture (uv1), small round ones carry their light on their corners
export function addBox(by, kind, w, h, d, matrix, level) {
  if (kind === 'wall' || kind === 'clay') { w += 0.004; h += 0.004; d += 0.004; } // pieces overlap by 2 mm so that no light shows between them
  const r = ROUND[kind], g = r ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.2, h / 2.2, d / 2.2)) : new T.BoxGeometry(w, h, d).toNonIndexed();
  const woodish = LOOK[kind]('y', level) === 'teak' && kind !== 'counter', long = w >= h && w >= d ? 0 : h >= d ? 1 : 2, ox = woodish ? jitter() : 0, oy = woodish ? jitter() : 0;
  const flat = !r && kind !== 'grille' && kind !== 'glass', size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], first = flat ? by.charts.push(...size.map(([a, b]) => ({ w: a, h: b }))) - 6 : 0, face = g.attributes.uv.array;
  const loc = g.attributes.position.clone(); g.applyMatrix4(matrix);
  const p = woodish ? loc : g.attributes.position, nn = g.attributes.normal, uv = new Float32Array(p.count * 2), parts = {};
  for (let i = 0; i < p.count; i += 3) {
    A.set(0, 0, 0); for (let k = 0; k < 3; k++) A.add(N.fromBufferAttribute(nn, i + k));
    const ax = Math.abs(A.x), ay = Math.abs(A.y), az = Math.abs(A.z), side = ay >= ax && ay >= az ? (A.y > 0 ? 'top' : 'bottom') : ax >= az ? 'x' : 'y';
    let m = LOOK[kind](side, level); (parts[m] ??= []).push(i);
    let q = side === 'x' ? 0 : side === 'y' ? 2 : 1;
    if (woodish) { B.set(p.getX(i + 1) - p.getX(i), p.getY(i + 1) - p.getY(i), p.getZ(i + 1) - p.getZ(i)); N.set(p.getX(i + 2) - p.getX(i), p.getY(i + 2) - p.getY(i), p.getZ(i + 2) - p.getZ(i)); B.cross(N); const e = [Math.abs(B.x), Math.abs(B.y), Math.abs(B.z)]; q = e.indexOf(Math.max(...e)); }
    for (let k = i; k < i + 3; k++) { const c = [p.getX(k), p.getY(k), p.getZ(k)]; let u, v; if (woodish) { v = c[long] / 3; u = q === long ? c[(long + 1) % 3] : c[3 - long - q]; if (q === long) v = c[(long + 2) % 3]; } else { u = q === 0 ? c[2] : c[0]; v = q === 1 ? c[2] : c[1]; } uv[k * 2] = u + ox; uv[k * 2 + 1] = v + oy; }
  }
  for (const m in parts) { const idx = parts[m], P = new Float32Array(idx.length * 9), Q = new Float32Array(idx.length * 9), U = new Float32Array(idx.length * 6), L = flat && new Float32Array(idx.length * 9), a = g.attributes.position.array, b = nn.array;
    idx.forEach((i, k) => { P.set(a.subarray(i * 3, i * 3 + 9), k * 9); Q.set(b.subarray(i * 3, i * 3 + 9), k * 9); U.set(uv.subarray(i * 2, i * 2 + 6), k * 6);
      if (flat) for (let v = 0; v < 3; v++) { const s = Math.floor(i / 6); L.set([first + s, face[(i + v) * 2], face[(i + v) * 2 + 1]], (k * 3 + v) * 3); } });
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(Q, 3)); o.setAttribute('uv', new T.BufferAttribute(U, 2)); if (flat) o.setAttribute('chart', new T.BufferAttribute(L, 3)); (by[flat ? 'flat' : kind === 'glass' ? 'clear' : 'small'][m] ??= []).push(o); }
}
export const bucket = () => ({ charts: [], flat: {}, small: {}, clear: {} });
export function skyLight(renderer) { // soft surroundings for reflections
  const s = new T.Scene(), g = new T.SphereGeometry(10, 32, 24), c = [], a = new T.Color('#c9def0'), b = new T.Color('#fff3df'), d = new T.Color('#a79780'), t = new T.Color();
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; y > 0 ? t.lerpColors(b, a, Math.min(1, y * 1.6)) : t.lerpColors(b, d, Math.min(1, -y * 4)); c.push(t.r, t.g, t.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const p = new T.PMREMGenerator(renderer), e = p.fromScene(s, 0.02).texture; p.dispose(); return e;
}
