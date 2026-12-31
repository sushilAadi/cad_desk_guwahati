// The light that was calculated in Blender: loads it and puts it on every surface.
import * as T from 'three';
import { bright as day } from './light/rooms.js';
import { bright as sunset } from './light/sunset/rooms.js';
import { bright as night } from './light/night/rooms.js';
export const bright = { day, sunset, night };
const DIR = { day: '', sunset: 'sunset/', night: 'night/' };
const TOP = 2.2, at = n => new URL('./light/' + n, import.meta.url).href;
export const room = { lo: { value: new T.Vector3() }, hi: { value: new T.Vector3() }, eye: { value: new T.Vector3() }, on: { value: 0 } }; // the room whose reflections are shown
export const outside = { value: new T.Color(1, 1, 1) }, ground = { value: new T.Color(1, 1, 1) }, plain = { value: new T.Color(1, 1, 1) }; // colour and strength of the open-air light on things outside, and on the ground
export const street = { lamps: { value: Array.from({ length: 8 }, () => new T.Vector4(0, -99, 0, 0)) }, on: { value: 0 } }; // the lamps along the road and on the gate

const texture = img => { const t = new T.Texture(img); t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };
async function picture(u) { const f = await fetch(u); if (!f.ok) throw new Error('light picture missing: ' + u); const b = URL.createObjectURL(await f.blob()), i = new Image(); i.src = b; await i.decode(); URL.revokeObjectURL(b); return i; }
// light for one time of day, fetched once
const kept = {}; export const fetchLight = time => kept[time] ??= (async () => {
  const [im, ...maps] = await Promise.all(['corners', 'level0', 'level1', 'level2', 'level3', 'level4', 'ground'].map(n => picture(at(DIR[time] + n + '.webp')))), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return { data: x.getImageData(0, 0, c.width, c.height).data, maps: maps.map(texture) };
})().catch(e => { delete kept[time]; throw e; });
// puts that light on every surface; levels and ground are holders, so that materials follow a change
export const glow = { levels: Array.from({ length: 5 }, () => ({ value: null })), ground: { value: null } };
export async function useLight(corners, time) {
  const { data, maps } = await fetchLight(time); let k = 0;
  for (const { g } of corners) { const n = g.attributes.position.count, part = data.subarray(k * 4, (k + n) * 4); if (g.attributes.glow) { g.attributes.glow.array.set(part); g.attributes.glow.needsUpdate = true; } else g.setAttribute('glow', new T.BufferAttribute(new Uint8Array(part), 4, true)); k += n; }
  glow.levels.forEach((l, i) => l.value = maps[i]); glow.ground.value = maps[5];
}
// a copy of a material that takes its light from a picture (map) or from the corners of the shape
export function lit(m, map, open) {
  const c = m.clone(), f = n => n.toFixed(3);
  c.onBeforeCompile = (s, r) => {
    m.onBeforeCompile(s, r); Object.assign(s.uniforms, { rLo: room.lo, rHi: room.hi, rEye: room.eye, rOn: room.on, out1: !open ? plain : map ? ground : outside }); if (open) Object.assign(s.uniforms, { lampAt: street.lamps, lampOn: street.on }); if (map) s.uniforms.glowMap = map;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;${map ? 'attribute vec2 uv1;centroid varying vec2 vGlow;' : 'attribute vec4 glow;centroid varying vec3 vGlow;'}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n#ifdef USE_INSTANCING
vAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vAt=(modelMatrix*vec4(transformed,1.)).xyz;
#endif
vGlow=${map ? 'uv1' : 'glow.rgb'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;uniform vec3 rLo,rHi,rEye;uniform float rOn;uniform vec3 out1;${open ? 'uniform vec4 lampAt[8];uniform float lampOn;' : ''}${map ? 'uniform sampler2D glowMap;centroid varying vec2 vGlow;' : 'centroid varying vec3 vGlow;'}`)
      .replace('#include <lights_fragment_maps>', `
      vec3 gl=${map ? 'texture2D(glowMap,vGlow).rgb' : 'vGlow'};float gm=dot(gl,vec3(.33333));gl=max(gm+(gl-gm)/2.5,0.);gl*=gl;gl*=gl;gl*=${f(TOP)}*out1;irradiance+=gl;
      ${open ? 'if(lampOn>0.){vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix);for(int i=0;i<8;i++){vec3 q=lampAt[i].xyz-vAt;float d=dot(q,q);irradiance+=vec3(1.,.72,.42)*lampOn*lampAt[i].w*max(0.,dot(wn,q)/sqrt(d)*.8+.2)/(d+.4);}}' : ''}
      #ifdef ENVMAP_TYPE_CUBE_UV
        vec3 rd=inverseTransformDirection(normalize(mix(reflect(-geometryViewDir,geometryNormal),geometryNormal,pow4(material.roughness))),viewMatrix);
        if(rOn>.5&&all(greaterThan(vAt,rLo-.3))&&all(lessThan(vAt,rHi+.3))){vec3 far=max((rHi-vAt)/rd,(rLo-vAt)/rd);rd=vAt+rd*max(.05,min(far.x,min(far.y,far.z)))-rEye;}
        radiance+=textureCubeUV(envMap,envMapRotation*normalize(rd),material.roughness).rgb*envMapIntensity*min(1.,dot(gl,vec3(.21,.72,.07))*2.6);
      #endif`).replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,0.,40.);\n#include <opaque_fragment>');
  };
  c.customProgramCacheKey = () => m.customProgramCacheKey() + (map ? '|map' : '|corner') + (open ? '|open' : '');
  return c;
}
