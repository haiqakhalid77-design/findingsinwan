// Physically based materials with procedural detail in bind-pose space, so weave and pores stick to the surface.
import * as THREE from 'three';
const cache = new Map();
const KIND = {
  cloth: { r: 0.92, code: 'vec2 w = abs(vN.x) > .7 ? b.zy : b.xy; float tw = sin((w.x + w.y)*1500.); h = tw*.5 + dn(b*420.)*.8 + dn(b*42.)*1.2; diffuseColor.rgb *= .86 + .12*dn(b*26.) + .07*dn(b*300.);', amp: 0.0004 },
  wool: { r: 1, code: 'vec2 w = abs(vN.x) > .7 ? b.zy : b.xy; h = abs(sin(w.x*520. + sin(w.y*640.)*.9)) * 2.4 + dn(b*600.); diffuseColor.rgb *= .74 + .3*abs(sin(w.x*520. + sin(w.y*640.)*.9));', amp: 0.0007 },
  leather: { r: 0.58, code: 'h = dn(b*240.)*1.4 + dn(b*560.); diffuseColor.rgb *= .7 + .5*dn(b*22.);', amp: 0.0005 },
  metal: { r: 0.35, m: 0.85, code: 'h = dn(b*200.)*.4;', amp: 0.0002 },
};
export function material(kind, color = 0xffffff, o = {}) {
  const key = kind + color + JSON.stringify(o); if (cache.has(key)) return cache.get(key); const K = KIND[kind]; const m = new THREE.MeshStandardMaterial({ color, vertexColors: o.plain !== true, roughness: o.r ?? K.r, metalness: K.m ?? 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position; vN = abs(normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; varying vec3 vN; float dh(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float dn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1)),f.x),f.y),f.z); } float dH = 0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 b = vB; float h = 0.; ${K.code} dH = h; }`)
      // Relief from the same pattern, faded out before it can shimmer with distance.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ float px = length(fwidth(vB)); float k = ${K.amp.toFixed(5)} * smoothstep(.0035, .0006, px); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(dH)*r1 + dFdy(dH)*r2) * k; normal = normalize(abs(det)*normal - gr); }`);
  };
  m.customProgramCacheKey = () => 'wf-' + kind; cache.set(key, m); return m;
}
