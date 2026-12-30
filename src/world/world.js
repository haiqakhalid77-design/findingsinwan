// Builds the whole Frontier: terrain, buildings, interiors, props, sky and colliders.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { height, SIZE, CELLS, WATER, riverX, pathDist, noise, smooth } from './terrain.js';
import { PLACES as P, INTERIORS, ZONE_ORIGIN, T, DOORS, anchor } from '../story/places.js';
import { surface, foliage, wind } from './surfaces.js';
import { INTERACTABLES } from '../story/interactables.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, ...o });
const MAT = { wood: surface('beam', 0x7a583e), plank: surface('plank', 0x9b7852), plaster: surface('plaster', 0xd8ccb0), roof: surface('shingle', 0x6b5149, { snow: 1, relief: 0.02 }), stone: surface('stone', 0x969a92, { relief: 0.02 }), darkstone: surface('rock', 0x6d726e, { relief: 0.03, snow: 1 }), steel: surface('metal', 0x7b8588, { m: 0.5, r: 0.5, relief: 0.004 }), paper: std(0xe0ddc6, { side: THREE.DoubleSide }), black: std(0x17191a),
  glow: new THREE.MeshBasicMaterial({ color: 0xffc36b }), red: std(0xa8402f), glass: new THREE.MeshStandardMaterial({ color: 0x8fa9ad, metalness: 0.9, roughness: 0.15 }), cloth: std(0xb3aa95, { side: THREE.DoubleSide }), mark: new THREE.MeshBasicMaterial({ color: 0x17272a }), brass: std(0xb58a3e, { metalness: 0.6, roughness: 0.4 }) };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d); const C = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const mk = (g, m, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; return o; };
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** The site mark: an open ring crossed by three arcs. */
export function ringMark(s = 0.4, m = MAT.mark) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(s, s * 0.07, 6, 28, Math.PI * 1.65), m));
  [0.3, 0.5, 0.7].forEach(r => { const a = new THREE.Mesh(new THREE.TorusGeometry(s * r, s * 0.05, 6, 14, Math.PI * 0.6), m); a.rotation.z = -0.9; g.add(a); }); return g;
}
const PROPS = {
  none: () => new THREE.Group(),
  paper: () => { const g = new THREE.Group(); const p = mk(B(0.34, 0.01, 0.44), MAT.paper, 0, 0.92, 0, 0.3); g.add(p, mk(B(0.6, 0.06, 0.6), MAT.wood, 0, 0.88), mk(C(0.06, 0.09, 0.86, 6), MAT.wood, 0, 0.43)); return g; },
  photo: () => { const g = PROPS.paper(); g.children[0].material = MAT.glass; return g; },
  book: () => { const g = new THREE.Group(); g.add(mk(B(1.1, 0.07, 0.6), MAT.plank, 0, 0.85), mk(B(0.46, 0.07, 0.34), MAT.red, 0, 0.92, 0, 0.2)); for (const x of [-0.48, 0.48]) g.add(mk(B(0.07, 0.85, 0.5), MAT.wood, x, 0.42)); return g; },
  tool: () => { const g = new THREE.Group(); g.add(mk(B(0.62, 0.05, 0.42), MAT.plank, 0, 0.62), mk(B(0.07, 0.62, 0.3), MAT.wood, -0.24, 0.31), mk(B(0.07, 0.62, 0.3), MAT.wood, 0.24, 0.31), mk(B(0.2, 0.09, 0.14), MAT.black, 0, 0.69), mk(C(0.05, 0.05, 0.03, 12), MAT.brass, 0.05, 0.75)); return g; },
  bag: () => { const g = new THREE.Group(); g.add(mk(B(0.5, 0.4, 0.3), std(0x6b5a34), 0, 0.22), mk(B(0.54, 0.12, 0.34), std(0x54462a), 0, 0.42), mk(C(0.08, 0.08, 0.56, 10), std(0x5d6b58), 0, 0.53)); g.children[2].rotation.z = Math.PI / 2; return g; },
  medbox: () => { const g = new THREE.Group(); g.add(mk(B(0.5, 0.3, 0.34), MAT.paper, 0, 0.17), mk(B(0.05, 0.16, 0.36), MAT.red, 0, 0.18), mk(B(0.18, 0.05, 0.36), MAT.red, 0, 0.18)); return g; },
  ropecoil: () => { const g = new THREE.Group(); const m = std(0xb09a68); for (let i = 0; i < 5; i++) { const t = mk(new THREE.TorusGeometry(0.24 - i * 0.012, 0.024, 6, 20), m, 0, 0.05 + i * 0.045); t.rotation.x = Math.PI / 2; g.add(t); } return g; },
  chest: () => { const g = new THREE.Group(); g.add(mk(B(0.95, 0.42, 0.55), MAT.plank, 0, 0.21), mk(B(0.99, 0.2, 0.59), MAT.wood, 0, 0.51)); for (const x of [-0.36, 0.36]) g.add(mk(B(0.07, 0.64, 0.62), MAT.steel, x, 0.32)); g.add(mk(B(0.16, 0.2, 0.05), MAT.brass, 0, 0.42, 0.31)); return g; },
  card: () => { const g = new THREE.Group(); const c = mk(B(0.2, 0.012, 0.14), MAT.paper, 0, 0.02, 0, 0.5); g.add(c); return g; },
  anchor: () => { const g = new THREE.Group(); const t = mk(new THREE.TorusGeometry(0.16, 0.03, 8, 18), MAT.steel, 0, 1.55, 0.14); g.add(mk(B(0.5, 1.9, 0.4), MAT.darkstone, 0, 0.9, -0.1), t); return g; },
  cups: () => { const g = new THREE.Group(); g.add(mk(C(0.65, 0.65, 0.07, 10), MAT.plank, 0, 0.8), mk(C(0.08, 0.2, 0.8), MAT.wood, 0, 0.4)); for (const s of [-1, 1]) g.add(mk(C(0.06, 0.045, 0.1), MAT.plaster, s * 0.3, 0.89), mk(B(0.42, 0.06, 0.42), MAT.wood, s * 1.05, 0.48), mk(B(0.06, 1, 0.42), MAT.wood, s * 1.24, 0.5)); return g; },
  box: () => { const g = new THREE.Group(); g.add(mk(B(0.9, 0.7, 0.6), MAT.wood, 0, 0.35), mk(B(0.5, 0.28, 0.32), MAT.steel, 0, 0.84)); for (let i = 0; i < 4; i++) g.add(mk(C(0.035, 0.035, 0.03), MAT.brass, -0.15 + i * 0.1, 0.84, 0.17)); return g; },
  tape: () => { const g = new THREE.Group(); g.add(mk(B(0.7, 0.5, 0.5), MAT.plank, 0, 0.25), mk(B(0.44, 0.14, 0.32), MAT.black, 0, 0.57)); for (const s of [-1, 1]) g.add(mk(C(0.08, 0.08, 0.03, 12), MAT.steel, s * 0.11, 0.655)); return g; },
  small: () => { const g = new THREE.Group(); g.add(mk(B(0.5, 0.55, 0.5), MAT.plank, 0, 0.27, 0, 0.4), mk(C(0.06, 0.06, 0.12), MAT.brass, 0, 0.6)); return g; },
  symbol: () => { const g = new THREE.Group(); const r = ringMark(0.42); r.position.y = 1.5; g.add(mk(B(1.5, 2.2, 0.25), MAT.stone, 0, 1.1, -0.16), r); return g; },
  board: () => { const g = new THREE.Group(); g.add(mk(B(2.4, 1.4, 0.1), MAT.plank, 0, 1.5), mk(B(2.7, 0.12, 0.5), MAT.roof, 0, 2.28)); for (const s of [-1, 1]) g.add(mk(B(0.12, 2.3, 0.12), MAT.wood, s * 1.15, 1.15)); [[-0.7, 1.7], [0.1, 1.4], [0.75, 1.7]].forEach(([x, y]) => g.add(mk(B(0.4, 0.5, 0.02), MAT.paper, x, y, 0.07))); return g; },
  gate: () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(mk(B(2.8, 0.12, 0.08), MAT.wood, 0, 0.25 + i * 0.28)); g.children.forEach(c => { c.rotation.z = 0.16; }); g.add(mk(B(0.18, 1.6, 0.18), MAT.wood, -1.6, 0.8)); return g; },
  tracks: () => { const g = new THREE.Group(); for (let i = 0; i < 14; i++) { g.add(mk(B(0.16, 0.02, 0.36), MAT.black)); g.children[i].position.set(-i * 1.3, 0.05, (i % 2 ? 0.2 : -0.2) + Math.sin(i * 0.5) * 0.6); g.children[i].rotation.y = -Math.PI / 2; } return g; },
  door: () => { const g = new THREE.Group(); g.add(mk(C(0.28, 0.28, 0.02, 12), MAT.glow, 0, 0.03)); g.children[0].scale.set(1, 1, 0.5); return g; },
  exit: () => { const g = new THREE.Group(); g.add(mk(B(1.3, 2.3, 0.12), MAT.plank, 0, 1.15, 1), mk(C(0.05, 0.05, 0.1), MAT.brass, 0.45, 1.1, 0.9), mk(B(1.6, 0.03, 0.9), MAT.red, 0, 0.02, 0.3)); return g; },
  hatch: () => { const g = new THREE.Group(); g.add(mk(B(1.6, 0.14, 1.6), MAT.steel, 0, 0.07)); const r = ringMark(0.4); r.rotation.x = -Math.PI / 2; r.position.y = 0.16; g.add(r); return g; },
  mirror: () => { const g = new THREE.Group(); g.add(mk(B(1.7, 2.6, 0.1), MAT.black, 0, 1.4, -0.95), mk(B(1.5, 2.4, 0.04), MAT.glass, 0, 1.4, -0.88)); [[0, 1.9, 0.5], [0.15, 1.35, -0.4], [-0.22, 1.1, 1]].forEach(([x, y, r]) => { const c = mk(B(0.015, 0.75, 0.01), MAT.black, x, y, -0.85); c.rotation.z = r; g.add(c); }); return g; },
  mirrorcloth: () => { const g = PROPS.mirror(); g.add(mk(B(1.6, 1.7, 0.05), MAT.cloth, 0, 1.85, -0.8)); return g; },
  machine: () => { const g = new THREE.Group(); g.add(mk(B(1.5, 1.4, 0.8), MAT.steel, 0, 0.7), mk(B(1.2, 0.5, 0.1), MAT.black, 0, 1.1, 0.38), mk(B(0.1, 0.1, 0.05), MAT.glow, 0.45, 1.1, 0.44)); for (const s of [-1, 1]) g.add(mk(new THREE.TorusGeometry(0.2, 0.05, 6, 16), MAT.brass, s * 0.35, 1.68)); return g; },
  panel: () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const p = mk(C(0.32, 0.32, 0.18, 8), MAT.stone, -1.2 + i * 0.8, 1.4, -0.5); p.rotation.x = Math.PI / 2; g.add(p); } g.add(mk(B(3.6, 2.2, 0.25), MAT.darkstone, 0, 1.2, -0.72)); return g; },
  breaker: () => { const g = new THREE.Group(); g.add(mk(B(0.7, 1.1, 0.3), MAT.steel, 0, 1.2), mk(B(0.1, 0.4, 0.12), MAT.red, 0, 1.25, 0.2), mk(B(0.3, 0.7, 0.2), MAT.black, 0, 0.35)); return g; },
  cabinet: () => { const g = new THREE.Group(); g.add(mk(B(0.9, 1.7, 0.6), MAT.steel, 0, 0.85)); for (let i = 0; i < 4; i++) g.add(mk(B(0.78, 0.34, 0.03), MAT.darkstone, 0, 0.25 + i * 0.4, 0.31), mk(B(0.2, 0.03, 0.05), MAT.brass, 0, 0.3 + i * 0.4, 0.34)); return g; },
  lectern: () => { const g = new THREE.Group(); const t = mk(B(1.4, 0.07, 0.8), MAT.plank, 0, 1); t.rotation.x = 0.25; g.add(t, mk(C(0.12, 0.3, 1), MAT.wood, 0, 0.5)); return g; },
  candle: () => { const g = new THREE.Group(); g.add(mk(C(0.3, 0.4, 0.8), MAT.stone, 0, 0.4), mk(C(0.05, 0.05, 0.28), MAT.paper, 0, 0.94)); return g; },
  lantern: () => { const g = new THREE.Group(); g.add(mk(C(0.07, 0.1, 2.5, 6), MAT.wood, 0, 1.25), mk(B(0.34, 0.45, 0.34), MAT.glass, 0, 2.6), mk(C(0.02, 0.3, 0.2, 4), MAT.black, 0, 2.93)); return g; },
  stonedoor: () => { const g = new THREE.Group(); g.add(mk(B(3.2, 3.6, 0.5), MAT.stone, 0, 1.8, 0.8), mk(B(0.8, 4.6, 1.4), MAT.darkstone, -2, 2.2, 0.8), mk(B(0.8, 4.6, 1.4), MAT.darkstone, 2, 2.2, 0.8), mk(B(5, 0.8, 1.6), MAT.darkstone, 0, 4.4, 0.8)); const r = ringMark(0.8); r.rotation.y = Math.PI; r.position.set(0, 2.2, 0.52); g.add(r); return g; },
};

export const SKIES = {
  title: { top: 0x0a1424, low: 0x7a4f42, fog: 0x27323f, d: 0.0085, sun: 0x9dbbe6, si: 1.25, hemi: 0.62, dir: [-26, 46, -58], stars: 1 },
  day: { top: 0x4f86b8, low: 0xc9d8dc, fog: 0xb4c4c6, d: 0.0042, sun: 0xfff1d8, si: 2.7, hemi: 1.35, dir: [36, 62, 34], stars: 0 },
  dusk: { top: 0x3f5a78, low: 0xe39a5b, fog: 0xb98a68, d: 0.0055, sun: 0xffb070, si: 2.4, hemi: 1.5, dir: [-60, 34, 40], stars: 0 },
  dawn: { top: 0x7d9db0, low: 0xf0d3b0, fog: 0xc9c6b4, d: 0.006, sun: 0xffe0b5, si: 2.2, hemi: 1.1, dir: [70, 34, -30], stars: 0 },
  overcast: { top: 0x6e7f86, low: 0xb4bab4, fog: 0x9aa5a2, d: 0.0075, sun: 0xdfe6e4, si: 1.5, hemi: 1.3, dir: [30, 70, 20], stars: 0 },
  fog: { top: 0x74858a, low: 0x93a19e, fog: 0x87979a, d: 0.02, sun: 0xcfdcdc, si: 1, hemi: 1.2, dir: [30, 70, 20], stars: 0 },
  storm: { top: 0x232c33, low: 0x4a565a, fog: 0x3b474b, d: 0.024, sun: 0x8fa5b0, si: 0.7, hemi: 0.75, dir: [20, 70, 40], stars: 0 },
  night: { top: 0x0c1420, low: 0x2a3b48, fog: 0x1d2a33, d: 0.011, sun: 0x8fb0d8, si: 0.9, hemi: 0.55, dir: [40, 60, -20], stars: 1 },
};
const STYLE = { wood: { wall: 0x8c6f52, floor: 0x5d4431, ceil: 0x43342a, h: 3.3, amb: 1.7, light: 0xffbd78 }, dark: { wall: 0x5d6359, floor: 0x3e342b, ceil: 0x262522, h: 3.2, amb: 1.35, light: 0xd9c79a }, cave: { wall: 0x4c5558, floor: 0x363d3f, ceil: 0x22282a, h: 5.4, amb: 1.25, light: 0x8fc7c4 }, stone: { wall: 0x8b8779, floor: 0x5b584f, ceil: 0x3d3b36, h: 4.6, amb: 1.6, light: 0xffc98a }, concrete: { wall: 0x7a807c, floor: 0x4b504e, ceil: 0x343836, h: 3.2, amb: 1.35, light: 0xcfe0c8 }, lab: { wall: 0x9aa8a5, floor: 0x55605f, ceil: 0x3a4443, h: 3.8, amb: 1.35, light: 0xbfe3e6 } };

export class World {
  constructor(scene) {
    this.scene = scene; this.colliders = []; this.grid = new Map(); this.zone = 'world'; this.lights = []; this.props = new Map(); this.crumble = new Map(); this.doors = [];
    this.out = new THREE.Group(); scene.add(this.out); this.rooms = {};
    this.sky(); this.terrain(); this.buildings(); this.forest(); this.bake(); for (const z in INTERIORS) this.interior(z);
    for (const it of INTERACTABLES) this.prop(it);
    this.pool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffc080, 0, 16, 1.6); scene.add(l); return l; });
  }
  ground(x, z) {
    if (x < 1500) return height(x, z);
    const c = this.tile(x, z); if (c === '_') return -14;
    if (c === '=') { const k = this.key(x, z); const t = this.crumble.get(k); if (t > 0.95) return -14; } return 0;
  }
  key(x, z) { const id = this.zoneAt(x); const [ox, oz] = ZONE_ORIGIN[id]; return `${id},${Math.round((x - ox) / T)},${Math.round((z - oz) / T)}`; }
  zoneAt(x) { return x < 1500 ? 'world' : Object.keys(INTERIORS)[Math.min(Object.keys(INTERIORS).length - 1, Math.floor((x - 1950) / 200))]; }
  tile(x, z) { const id = this.zoneAt(x); const [ox, oz] = ZONE_ORIGIN[id]; return INTERIORS[id].map[Math.round((z - oz) / T)]?.[Math.round((x - ox) / T)] ?? '#'; }
  collide(x0, x1, z0, z1, y0, y1, o = {}) {
    const c = { x0, x1, z0, z1, y0, y1, on: true, ...o }; this.colliders.push(c);
    for (let i = Math.floor(x0 / 12); i <= Math.floor(x1 / 12); i++) for (let j = Math.floor(z0 / 12); j <= Math.floor(z1 / 12); j++) { const k = i + ',' + j; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(c); } return c;
  }
  near(x, z) { const r = new Set(); const i = Math.floor(x / 12), j = Math.floor(z / 12); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const c of this.grid.get((i + a) + ',' + (j + b)) || []) if (c.on) r.add(c); return r; }
  solid(x, y, z) { for (const c of this.grid.get(Math.floor(x / 12) + ',' + Math.floor(z / 12)) || []) if (c.on && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y > c.y0 && y < c.y1) return true; return false; }
  add(o, x, z, y = null, ry = 0) { o.position.set(x, y ?? height(x, z), z); o.rotation.y = ry; this.out.add(o); return o; }
  // A box that is both visible and solid.
  block(w, h, d, m, x, y, z, o = {}) { this.out.add(mk(B(w, h, d), m, x, y + h / 2, z)); return this.collide(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, o); }

  sky() {
    this.skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, stars: { value: 0 }, time: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 top, low; uniform float stars, time;
        float h(vec2 v){ v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
        float n(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1)), f.x), f.y); }
        void main(){ vec3 d = normalize(p); float t = pow(clamp(d.y * 1.6 + .05, 0., 1.), .6); vec3 c = mix(low, top, t);
          vec2 q = d.xz / (max(d.y, 0.) + .22); float cl = n(q * 1.6 + time * .008) * .55 + n(q * 3.7 - time * .012) * .3 + n(q * 8. + time * .01) * .15; cl = smoothstep(.48, .82, cl) * smoothstep(.02, .3, d.y);
          if (stars > .01) { vec2 g = q * 46.; vec2 id = floor(g); float r = h(id); vec2 o = fract(g) - .5 - (vec2(h(id + 7.), h(id + 13.)) - .5) * .6; float s = step(.86, r) * smoothstep(.11, .0, length(o)) * (.35 + 2.2 * pow(fract(r * 57.), 6.)) * (.75 + .25 * sin(time * (1. + r * 3.) + r * 90.)); c += vec3(.8, .88, 1.) * s * stars * smoothstep(.04, .35, d.y) * (1. - cl);
            vec3 md = normalize(vec3(-.12, .43, -.9)); float m = dot(d, md); float disc = smoothstep(.99935, .9995, m); float crater = n((d.xy - md.xy) * 160.) * .35; c += stars * (vec3(.95, .93, .84) * disc * (1.5 - crater) + vec3(.35, .45, .62) * pow(max(m, 0.), 420.) * .55 + vec3(.2, .27, .4) * pow(max(m, 0.), 28.) * .35); c += stars * cl * pow(max(m, 0.), 10.) * vec3(.2, .24, .32); }
          c = mix(c, mix(low, top, .35) * 1.12, cl * .38); gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }` }));
    this.dome.renderOrder = -1; this.out.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    this.hemi = new THREE.HemisphereLight(0xcfe0e6, 0x4c4534, 1); this.scene.add(this.sun, this.sun.target, this.hemi); this.scene.fog = new THREE.FogExp2(0x999999, 0.008); this.setSky('dusk');
    const n = 1400, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(rnd() - 0.5) * 40, rnd() * 20, (rnd() - 0.5) * 40], i * 3);
    this.rain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: 0xaac0c8, size: 0.07, transparent: true, opacity: 0.7 })); this.rain.visible = false; this.rain.frustumCulled = false; this.scene.add(this.rain);
  }
  /** Merge static outdoor meshes by material and area, so the village is a few draw calls and not hundreds. */
  bake() {
    this.far = this.out.children.filter(o => o.isInstancedMesh).map(o => { o.computeBoundingSphere(); return { o, r: o.boundingSphere.radius, d: o.castShadow ? 300 : 75 }; });
    const groups = new Map(); for (const o of [...this.out.children]) { if (!o.isMesh || o.isInstancedMesh || !o.castShadow || o.material.vertexColors) continue; const k = `${o.material.uuid},${Math.floor(o.position.x / 130)},${Math.floor(o.position.z / 130)}`; (groups.get(k) || groups.set(k, []).get(k)).push(o); }
    for (const l of groups.values()) { if (l.length < 2) continue; const m = mk(mergeGeometries(l.map(o => { o.updateMatrix(); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); g.deleteAttribute('uv'); return g; })), l[0].material); l.forEach(o => { this.out.remove(o); o.geometry.dispose(); }); this.out.add(m); }
  }
  setSky(n) { this.skyName = n; this.want = SKIES[n]; if (!this.cur) { this.cur = {}; this.blend(1); } this.applyZone?.(); }
  blend(k) {
    const w = this.want, c = this.cur; const col = (n, v) => (c[n] ||= new THREE.Color(v)).lerp(new THREE.Color(v), k); const num = (n, v) => { c[n] = c[n] === undefined ? v : c[n] + (v - c[n]) * k; return c[n]; };
    this.skyU.top.value.copy(col('top', w.top)); this.skyU.low.value.copy(col('low', w.low)); this.skyU.stars.value = num('stars', w.stars); col('fog', w.fog); num('d', w.d); num('si', w.si); num('hemi', w.hemi); col('sun', w.sun); c.dir = c.dir ? c.dir.map((v, i) => v + (w.dir[i] - v) * k) : [...w.dir];
    if (this.zone === 'world') { this.scene.fog.color.copy(c.fog); this.scene.fog.density = c.d * (this.fogBoost || 1); this.sun.intensity = c.si; this.sun.color.copy(c.sun); this.hemi.intensity = c.hemi; }
  }
  setZone(z) {
    this.zone = z; this.out.visible = z === 'world'; for (const k in this.rooms) this.rooms[k].visible = k === z;
    if (z !== 'world') { const s = STYLE[INTERIORS[z].style]; this.scene.fog.color.set(0x0a0f10); this.scene.fog.density = 0.028; this.sun.intensity = 0; this.hemi.intensity = s.amb; this.scene.background = new THREE.Color(0x0a0f10); } else { this.scene.background = null; this.blend(1); }
  }
  terrain() {
    const g = new THREE.PlaneGeometry(SIZE, SIZE, CELLS, CELLS); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3); const k = new THREE.Color();
    const grass = new THREE.Color(0x6f7d45), dry = new THREE.Color(0x9b8a4e), pine = new THREE.Color(0x3f5540), dirt = new THREE.Color(0x8d7350), rock = new THREE.Color(0x767a78), pale = new THREE.Color(0xa8ae92), snowC = new THREE.Color(0xd6dee4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); const slope = Math.abs(height(x + 1.5, z) - y) + Math.abs(height(x, z + 1.5) - y);
      k.copy(grass).lerp(dry, noise(x * 0.03 + 9, z * 0.03)); k.lerp(pine, smooth(-55, -95, x)); k.lerp(pale, smooth(70, 45, Math.hypot(x - 22, z - 212)));
      k.lerp(dirt, 1 - smooth(1.6, 4, pathDist(x, z)[0])); k.lerp(rock, smooth(1.1, 2.2, slope)); k.lerp(rock, smooth(34, 50, y) * 0.8); k.lerp(snowC, smooth(24, 36, y + (noise(x * 0.12, z * 0.12) - 0.5) * 9) * smooth(1.9, 0.7, slope) * 0.95); k.offsetHSL(0, 0, (noise(x, z) - 0.5) * 0.05); c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, surface('soil', 0xffffff, { vc: 1, r: 1, relief: 0.05, snow: 1 })); m.receiveShadow = true; this.out.add(m);
    const v = [], ix = []; for (let i = 0; i <= 80; i++) { const z = -320 + i * 8, x = riverX(z); v.push(x - 10, WATER, z, x + 10, WATER, z); if (i) { const b = i * 2; ix.push(b - 2, b, b - 1, b - 1, b, b + 1); } }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); w.setIndex(ix); w.computeVertexNormals(); this.out.add(new THREE.Mesh(w, new THREE.MeshStandardMaterial({ color: 0x3f6670, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.88, side: THREE.DoubleSide })));
  }
  house(x, z, w, d, face = 's', o = {}) {
    (this.prints ||= []).push([x, z, w, d]);
    const y = height(x, z), h = o.h || 3.4, wall = o.wall || MAT.plaster; this.block(w, h, d, wall, x, y - 0.3, z); const roofH = o.roof ?? 2.4;
    const along = face === 's' || face === 'n'; const s = new THREE.Shape(); const span = (along ? d : w) / 2 + 0.5; s.moveTo(-span, 0); s.lineTo(span, 0); s.lineTo(0, roofH); s.closePath();
    const len = (along ? w : d) + 0.9; const rg = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); rg.translate(0, 0, -len / 2); this.out.add(mk(rg, o.roofM || MAT.roof, x, y + h - 0.3, z, along ? Math.PI / 2 : 0));
    const [fx, fz] = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[face]; const off = (along ? d : w) / 2; const front = (dx, yy, ww, hh, m, out = 0.05) => { const px = x + fx * (off + out) + (along ? dx : 0), pz = z + fz * (off + out) + (along ? 0 : dx); this.out.add(mk(along ? B(ww, hh, 0.12) : B(0.12, hh, ww), m, px, y + yy, pz)); };
    front(0, 1.05, 1.2, 2.1, MAT.wood); front(0.45, 1, 0.08, 0.08, MAT.brass, 0.13); const span2 = (along ? w : d) / 2; for (const sx of [-1, 1]) { front(sx * span2 * 0.6, 1.7, 0.95, 0.95, o.dark ? MAT.black : MAT.glow, 0.02); front(sx * span2 * 0.6, 1.7, 0.08, 1, MAT.wood, 0.07); front(sx * span2 * 0.6, 1.7, 1, 0.08, MAT.wood, 0.07); for (const e of [-1, 1]) front(sx * (span2 - 0.1) , 1.5, 0.22, 3.2, MAT.wood, 0.04 * e); }
    // Structure: plinth, corner posts, rails and braces, window surrounds, shutters, eaves, door step.
    const put = (g, m, dx, dy, dz) => this.out.add(mk(g, m, x + dx, y + dy, z + dz)); put(B(w + 0.24, 0.62, d + 0.24), MAT.stone, 0, 0.1, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) put(B(0.24, h - 0.2, 0.24), MAT.wood, a * w / 2, h / 2 - 0.2, b * d / 2); for (const b of [-1, 1]) { put(B(w + 0.1, 0.2, 0.18), MAT.wood, 0, h - 0.42, b * d / 2); put(B(0.18, 0.2, d + 0.1), MAT.wood, b * w / 2, h - 0.42, 0); if (h > 4) { put(B(w + 0.1, 0.18, 0.16), MAT.wood, 0, h * 0.52, b * d / 2); put(B(0.16, 0.18, d + 0.1), MAT.wood, b * w / 2, h * 0.52, 0); } }
    const brace = (g, dx, dz, rz, rx) => { const b = mk(g, MAT.wood, x + dx, y + 1.55, z + dz); b.rotation.set(rx, 0, rz); this.out.add(b); }; if (wall !== MAT.stone) { const S = along ? w : d, q = S / 2 - 0.75; for (const e of [-1, 1]) for (const f of [-1, 1]) along ? brace(B(0.14, 2.5, 0.1), e * q, f * (d / 2 + 0.03), e * 0.5, 0) : brace(B(0.1, 2.5, 0.14), f * (w / 2 + 0.03), e * q, 0, -e * 0.5); }
    const shut = o.dark ? MAT.black : [std(0x3f5a55), std(0x6d3a2c), std(0x4a5a3a)][Math.floor(Math.abs(x * 7 + z)) % 3]; for (const sx of [-1, 1]) { const c = sx * span2 * 0.6; front(c, 2.24, 1.2, 0.1, MAT.wood, 0.12); front(c, 1.17, 1.24, 0.12, MAT.wood, 0.16); for (const e of [-1, 1]) front(c + e * 0.76, 1.7, 0.46, 1.02, shut, 0.09); if (!o.dark && w > 6) { front(c, 1.02, 1.1, 0.22, MAT.wood, 0.24); for (let i = 0; i < 5; i++) front(c - 0.4 + i * 0.2, 1.2 + (i % 2) * 0.05, 0.13, 0.15, [MAT.red, std(0xd9b35a), std(0x55683a)][i % 3], 0.24); } if (h > 5) { front(c, 4.35, 0.9, 0.95, MAT.glow, 0.02); front(c, 4.35, 0.08, 1, MAT.wood, 0.07); front(c, 3.85, 1.1, 0.1, MAT.wood, 0.12); } }
    front(0, 2.2, 1.56, 0.16, MAT.wood, 0.1); for (const e of [-1, 1]) front(e * 0.7, 1.05, 0.16, 2.2, MAT.wood, 0.1); front(0, 0.12, 1.9, 0.24, MAT.stone, 0.35); if (!o.dark) { front(0.95, 1.95, 0.16, 0.26, MAT.glow, 0.2); front(0.95, 2.12, 0.24, 0.05, MAT.black, 0.2); }
    if (!o.dark) this.lights.push({ zone: 'world', p: [x + fx * (off + 1.6), y + 2, z + fz * (off + 1.6)], c: 0xffa95a, i: 14, r: 14 }); if (o.chimney !== false) this.out.add(mk(B(0.8, 2.2, 0.8), MAT.stone, x + w * 0.28, y + h + 1.1, z - d * 0.12));
  }
  ruin(x, z, w, d) { (this.prints ||= []).push([x, z, w, d]); const y = height(x, z); const seg = (px, pz, sw, sd) => { const n = Math.max(1, Math.round(Math.max(sw, sd) / 2.5)); for (let i = 0; i < n; i++) { const h = 0.9 + rnd() * 2.6; const t = (i + 0.5) / n - 0.5; this.block(sw > sd ? sw / n : sw, h, sd > sw ? sd / n : sd, MAT.stone, px + (sw > sd ? t * sw : 0), y - 0.2, pz + (sd > sw ? t * sd : 0)); } };
    seg(x, z - d / 2, w, 0.5); seg(x - w / 2, z, 0.5, d); seg(x + w / 2, z, 0.5, d); seg(x - w * 0.34, z + d / 2, w * 0.32, 0.5); seg(x + w * 0.34, z + d / 2, w * 0.32, 0.5); for (let i = 0; i < 5; i++) this.add(mk(B(0.6 + rnd(), 0.4, 0.5 + rnd()), MAT.darkstone), x + (rnd() - 0.5) * w * 0.8, z + (rnd() - 0.5) * d * 0.8, null, rnd() * 3); }
  bell(x, z, h, y = height(x, z)) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.block(0.3, h, 0.3, MAT.wood, x + a * 1.2, y, z + b * 1.2); this.out.add(mk(new THREE.ConeGeometry(2.4, 1.6, 4), MAT.roof, x, y + h + 0.8, z, Math.PI / 4), mk(C(0.25, 0.6, 0.8), MAT.brass, x, y + h - 0.7, z)); }
  buildings() {
    const [vx, vz] = P.village; this.house(P.inn[0], P.inn[1] - 3.5, 15, 9, 's', { h: 5.6, roof: 3, wall: MAT.plaster }); this.house(P.office[0], P.office[1], 7, 8, 'w', { wall: MAT.stone }); this.house(P.clinic[0], P.clinic[1], 8, 6, 's');
    [[-22, -20, 7, 6, 'e'], [24, -24, 8, 6, 's'], [-30, 26, 7, 7, 'e'], [20, 24, 8, 7, 'n'], [-10, 33, 8, 6, 'n'], [34, 14, 6, 8, 'w']].forEach(a => this.house(...a, { wall: rnd() > 0.5 ? MAT.plaster : MAT.plank }));
    this.bell(vx - 14, vz - 9, 7.5); this.add(mk(C(1.3, 1.4, 0.9, 10), MAT.stone, 0, 0), vx, vz + 1); this.collide(vx - 1.2, vx + 1.2, vz - 0.2, vz + 2.2, 3, 5.2); this.out.add(mk(new THREE.ConeGeometry(1.8, 1, 6), MAT.roof, vx, 7.2, vz + 1)); for (const s of [-1, 1]) this.out.add(mk(B(0.14, 3, 0.14), MAT.wood, vx + s * 1.1, 5.5, vz + 1));
    const [hx, hz] = P.house; this.house(hx, hz, 12, 10, 'w', { dark: true, wall: MAT.plank, h: 4.4, roof: 3.4 }); for (let i = 0; i < 3; i++) this.add(mk(B(0.6, 0.18 * (3 - i), 2), MAT.wood), hx - 6.4 - i * 0.5, hz);
    this.house(P.hut[0], P.hut[1] - 3, 5, 5, 's', { wall: MAT.wood, h: 2.8, roof: 2 });
    // Bridge: two decks with the middle gone.
    const bz = P.bridge[1]; for (const [a, b] of [[-70.6, -61], [-86, -75.2]]) { const w = b - a; this.block(w, 0.3, 3, MAT.plank, (a + b) / 2, 4.95, bz); for (const s of [-1, 1]) this.block(w, 1, 0.12, MAT.wood, (a + b) / 2, 5.25, bz + s * 1.5); }
    this.tent(P.camp[0] + 5, P.camp[1] - 4); this.campfire(P.camp[0], P.camp[1]);
    for (const k of ['towerA', 'towerB', 'towerC']) { const [x, z] = P[k], y = height(x, z); for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) this.block(0.18, 13, 0.18, MAT.steel, x + a, y, z + b); for (let i = 1; i < 6; i++) this.out.add(mk(B(2, 0.1, 2), MAT.steel, x, y + i * 2.4, z)); const horn = mk(new THREE.ConeGeometry(0.8, 1.4, 8, 1, true), MAT.brass, x, y + 12.6, z + 0.9); horn.rotation.x = -Math.PI / 2; this.out.add(horn, mk(C(0.14, 0.14, 0.14), MAT.glow, x, y + 13.6, z)); }
    const [cx, cz] = P.cave, cy = height(cx, cz); for (const [a, b, w, h, d] of [[-4.5, -3, 6, 9, 7], [4.5, -3, 6, 8, 7], [0, -6, 9, 11, 6]]) this.block(w, h, d, MAT.darkstone, cx + a, cy - 1, cz + b); this.out.add(mk(B(4, 4, 6), MAT.darkstone, cx, cy + 6.6, cz - 2, 0.1), mk(B(3, 5, 0.2), MAT.black, cx, cy + 2.2, cz - 2.9)); for (let i = 0; i < 26; i++) this.rock(cx + (rnd() - 0.5) * 50, cz - 6 - rnd() * 24, 2 + rnd() * 5);
    const [mx, mz] = P.monastery, my = height(mx, mz); this.house(mx, mz + 2, 20, 16, 's', { wall: MAT.stone, h: 7, roof: 5, chimney: false }); this.block(5, 5.8, 5, MAT.stone, mx + 17, my, mz + 2, { climb: true }); for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) this.block(0.5, 4, 0.5, MAT.stone, mx + 17 + a, my + 5.8, mz + 2 + b); this.out.add(mk(new THREE.ConeGeometry(4.2, 3, 4), MAT.roof, mx + 17, my + 11.3, mz + 2, Math.PI / 4), mk(C(0.35, 0.8, 1), MAT.brass, mx + 17, my + 8.8, mz + 2)); const ivy = [surface('soil', 0x4f7040, { relief: 0.03 }), surface('soil', 0x3c5a34, { relief: 0.03 })]; for (let i = 0; i < 230; i++) { const f = i % 4, t = (rnd() - 0.5) * 4.7, yy = my + Math.pow(rnd(), 1.4) * 5.7; const q = f < 2 ? [t, (f ? 1 : -1) * 2.51] : [(f === 2 ? 1 : -1) * 2.51, t]; const l = mk(this.boulder(i % 5), ivy[i % 2], mx + 17 + q[0], yy, mz + 2 + q[1], rnd() * 6); const k = 0.1 + rnd() * 0.17; l.scale.set(f < 2 ? k * 1.5 : k * 0.4, k * 1.2, f < 2 ? k * 0.4 : k * 1.5); l.rotation.y = 0; this.out.add(l); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) > 0.5) this.block(3.5, 1.4, 0.8, MAT.stone, mx + Math.cos(a) * 24, my, mz + Math.sin(a) * 24); }
    const [sx, sz] = P.settlement; this.ruin(sx - 22, sz - 5, 12, 9); this.bell(sx - 22, sz + 6, 4); this.ruin(sx + 8, sz - 20, 16, 10); [[-6, 12, 8, 7], [20, 14, 9, 8], [-26, 18, 8, 7], [28, -8, 8, 9], [4, 28, 9, 7]].forEach(([a, b, w, d]) => this.ruin(sx + a, sz + b, w, d)); this.campfire(sx + 2, sz + 2, true);
    const [tx, tz] = P.tower, ty = height(tx, tz); this.block(6, 13, 6, MAT.stone, tx, ty - 0.5, tz + 0.5); this.out.add(mk(B(9, 0.4, 9), MAT.wood, tx, ty + 12.6, tz + 0.5), mk(B(6.4, 2.4, 6.4), MAT.glow, tx, ty + 13.9, tz + 0.5), mk(new THREE.ConeGeometry(6.4, 3, 4), MAT.roof, tx, ty + 16.6, tz + 0.5, Math.PI / 4), mk(B(1.2, 2.1, 0.15), MAT.wood, tx, ty + 1, tz + 3.6)); for (const [a, b] of [[-3.1, -2.6], [3.1, -2.6], [-3.1, 3.6], [3.1, 3.6]]) this.out.add(mk(B(0.3, 2.6, 0.3), MAT.black, tx + a, ty + 13.9, tz + b)); this.lights.push({ zone: 'world', p: [tx, ty + 14, tz + 5], c: 0xffc070, i: 60, r: 40 });
    // Silent Valley: familiar things in the wrong place.
    const [ax, az] = P.valley; this.pine(ax - 40, az - 18, 1.6, true); this.block(12, 4.4, 0.4, MAT.plank, ax + 14, height(ax + 14, az) - 0.2, az); const fy = height(ax + 14, az); this.out.add(mk(B(1.2, 2.1, 0.12), MAT.wood, ax + 14, fy + 1.05, az + 0.27)); for (let i = 0; i < 3; i++) this.add(mk(B(2, 0.18 * (3 - i), 0.5), MAT.wood), ax + 14, az + 0.6 + i * 0.5); for (const s of [-1, 1]) this.out.add(mk(B(0.95, 0.95, 0.12), MAT.black, ax + 14 + s * 3.6, fy + 1.7, az + 0.22)); for (const e of [-4.5, -1.5, 1.5, 4.5]) { const b = mk(B(0.16, 4.6, 0.16), MAT.wood, ax + 14 + e, fy + 1.9, az - 1.3); b.rotation.x = 0.5; this.out.add(b); } this.bell(ax - 18, az + 24, 4.4); this.block(6, 2.6, 4, MAT.darkstone, ax + 44, height(ax + 44, az - 9) - 0.3, az - 9); this.out.add(mk(B(1.2, 2, 0.12), MAT.wood, ax + 44, height(ax + 44, az - 6) + 1, az - 6.9));
    const [qx, qz] = P.sanctuary; this.block(14, 7, 6, MAT.darkstone, qx, height(qx, qz + 7.4) - 0.5, qz + 7.4); for (let i = 0; i < 16; i++) this.rock(qx + (rnd() - 0.5) * 34, qz + 12 + rnd() * 10, 2 + rnd() * 4);
  }
  rock(x, z, s) { const r = mk(this.boulder(Math.floor(rnd() * 5)), MAT.darkstone, x, height(x, z) + s * 0.2, z, rnd() * 6); r.scale.setScalar(s); r.scale.y = s * (0.8 + rnd() * 0.6); this.out.add(r); this.collide(x - s * 0.7, x + s * 0.7, z - s * 0.7, z + s * 0.7, -5, height(x, z) + s); }
  boulder(n) { this.bould ||= []; return (this.bould[n] ||= (() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const q = 0.78 + noise(v.x * 1.3 + n * 9 + v.z, v.y * 1.4 + n * 5) * 0.42 + noise(v.x * 3.4 + n, v.z * 3.1 + v.y * 2) * 0.16; const st = Math.round(v.y * 4) / 4 - v.y; v.multiplyScalar(q); v.y += st * 0.16; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })()); }
  tent(x, z) { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(0, 1.9); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }); this.add(mk(g, std(0x77704f)), x, z, null, 0.5); this.add(mk(B(0.9, 0.12, 2), MAT.red), x - 3.4, z + 1, null, 0.4); }
  campfire(x, z, lit) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; this.add(mk(new THREE.DodecahedronGeometry(0.22, 0), MAT.stone), x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8); } this.add(mk(C(0.1, 0.1, 1), MAT.black), x, z, null, 0.4).rotation.z = 1.5; const e = mk(new THREE.ConeGeometry(0.3, lit ? 0.9 : 0.12, 6), new THREE.MeshBasicMaterial({ color: lit ? 0xff9a3c : 0x9c3b1d })); this.add(e, x, z, height(x, z) + (lit ? 0.45 : 0.06)); this.lights.push({ zone: 'world', p: [x, height(x, z) + 1, z], c: 0xff7a30, i: lit ? 26 : 5, r: lit ? 16 : 6 }); }
  /** Layered boughs with ragged, drooping edges. */
  pineGeo(seedN = 1, tiers = 6, seg = 14) {
    const parts = [paint(C(0.1, 0.27, 7.2, 7).translate(0, 3.6, 0), 0x4b3a2c)]; const r = n => { const v = Math.sin(n * 91.7 + seedN * 47.3) * 43758.5; return v - Math.floor(v); };
    for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), y = 1.35 + f * 5.6, R = 2.05 * (1 - f * 0.8), H = 1.75 - f * 0.55, pos = [], col = [], lo = new THREE.Color(0x1e3226), hi = new THREE.Color(0x55744d); const ring = k => { const a = k / seg * Math.PI * 2 + t * 0.7, spike = k % 2 ? 0.62 : 1; const q = R * spike * (0.82 + r(t * 31 + k % seg) * 0.36); return [Math.cos(a) * q, y - (k % 2 ? 0.05 : 0.34) * (1.2 - f * 0.5) - r(k % seg + t * 7) * 0.12, Math.sin(a) * q]; };
      for (let k = 0; k < seg; k++) { const A = ring(k), Z = ring(k + 1), top = [0, y + H, 0], mid = [0, y + 0.18, 0]; for (const [tri, cs] of [[[top, Z, A], [0.55, 1, 1]], [[mid, A, Z], [0.25, 0.6, 0.6]]]) tri.forEach((p, n) => { pos.push(...p); const c = lo.clone().lerp(hi, cs[n] * (0.6 + f * 0.4)); col.push(c.r, c.g, c.b); }); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); parts.push(g); }
    return mergeGeometries(parts);
  }
  pine(x, z, s, mark) { const m = mk(this.pineGeo(), foliage(), x, height(x, z) - 0.1, z); m.scale.setScalar(s); this.out.add(m); this.collide(x - 0.35, x + 0.35, z - 0.35, z + 0.35, -5, 30); if (mark) { const r = ringMark(0.22); r.position.set(x, height(x, z) + 1.6, z + 0.42); this.out.add(r); } return m; }
  forest() {
    const spots = []; const clear = (x, z, m = 0) => { if (Math.abs(x - riverX(z)) < 11 || pathDist(x, z)[0] < 4 + m) return false; for (const k in P) if (Math.hypot(x - P[k][0], z - P[k][1]) < P[k][2] + 1 + m) return false; return true; };
    for (let i = 0; i < 9000 && spots.length < 2100; i++) { const x = (rnd() - 0.5) * 610, z = (rnd() - 0.5) * 610; const dense = x < -78 ? 1 : 0.13 + noise(x * 0.02 + 40, z * 0.02) * 0.2; if (rnd() < dense && clear(x, z)) spots.push([x, z, 0.8 + rnd() * 0.9]); }
    const im = (g, m, list, f) => { const o = new THREE.InstancedMesh(g, m, list.length); const d = new THREE.Object3D(); list.forEach((s, i) => { f(d, s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); this.out.add(o); return o; };
    this.trees = spots;
    // Split into cells so off-screen trees are culled.
    const cells = new Map(); spots.forEach(s => { const k = Math.floor(s[0] / 110) + ',' + Math.floor(s[1] / 110); (cells.get(k) || cells.set(k, []).get(k)).push(s); this.collide(s[0] - 0.3, s[0] + 0.3, s[1] - 0.3, s[1] + 0.3, -5, 40); });
    const kinds = [this.pineGeo(1), this.pineGeo(2, 7), this.pineGeo(3, 5, 12)], pm = foliage({ side: THREE.DoubleSide }); let kk = 0; for (const l of cells.values()) { const by = [[], [], []]; l.forEach((q, i) => by[i % 3].push(q)); by.forEach((q, n) => { if (q.length) im(kinds[n], pm, q, (d, [x, z, s]) => { d.position.set(x, height(x, z) - 0.15, z); d.scale.set(s, s * (0.92 + ((x * 13 + z * 7) % 1 + 1) % 1 * 0.3), s); d.rotation.set(0, x * 7, 0); }).castShadow = true; }); kk++; } void kk;
    // Undergrowth: grass, ferns and flowers are planted in small tiles around the player.
    const blade = (n, w, h, lo, hi, spread) => { const pos = [], col = [], a = new THREE.Color(lo), b = new THREE.Color(hi); for (let i = 0; i < n; i++) { const an = i * 2.4, r = spread * Math.sqrt((i + 0.5) / n), x = Math.cos(an) * r, z = Math.sin(an) * r, H = h * (0.65 + ((i * 37) % 10) / 14), f = an * 1.7, dx = Math.cos(f) * w, dz = Math.sin(f) * w, lx = Math.cos(an) * H * 0.35, lz = Math.sin(an) * H * 0.35; const P = [[x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + lx * 0.4 + dx * 0.6, H * 0.6, z + lz * 0.4 + dz * 0.6], [x + lx * 0.4 - dx * 0.6, H * 0.6, z + lz * 0.4 - dz * 0.6], [x + lx, H, z + lz]]; for (const [p, q, r2] of [[0, 1, 2], [0, 2, 3], [3, 2, 4]]) for (const k of [p, q, r2]) { pos.push(...P[k]); const c = a.clone().lerp(b, k < 2 ? 0 : k < 4 ? 0.6 : 1); col.push(c.r, c.g, c.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const nn = new Float32Array(pos.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); return g; };
    this.turf = { geo: [blade(13, 0.013, 0.3, 0x59633a, 0xa3a766, 0.34), blade(12, 0.032, 0.46, 0x34492f, 0x6c8a58, 0.13)], mat: foliage({ grass: 1, side: THREE.DoubleSide }), tiles: new Map(), at: '' }; this.clear = clear;
    for (let i = 0; i < 90; i++) { const x = (rnd() - 0.5) * 560, z = (rnd() - 0.5) * 560; if (clear(x, z, 4)) this.rock(x, z, 0.5 + rnd() * 1.4); }
  }
  /** Keeps undergrowth planted in 12 m tiles near the camera, and only there. */
  plant(pos) {
    const t = this.turf, S = 12, ci = Math.floor(pos.x / S), cj = Math.floor(pos.z / S), key = ci + ',' + cj; if (t.at === key && !t.todo?.length) return; if (t.at !== key) { t.at = key; const want = new Set(); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j <= 18) want.add((ci + i) + ',' + (cj + j)); for (const [k, m] of t.tiles) if (!want.has(k)) { m.forEach(q => { this.out.remove(q); q.dispose(); }); t.tiles.delete(k); } t.todo = [...want].filter(k => !t.tiles.has(k)); }
    for (let n = 0; n < 4 && t.todo.length; n++) { const k = t.todo.shift(), [i, j] = k.split(',').map(Number); const R = q => { const v = Math.sin(i * 127.1 + j * 311.7 + q * 74.7) * 43758.5; return v - Math.floor(v); }; const lists = [[], []]; for (let q = 0; q < 250; q++) { const x = (i + R(q)) * S, z = (j + R(q + 500)) * S; if (Math.abs(x) > 312 || Math.abs(z) > 312 || Math.abs(x - riverX(z)) < 8.5) continue; const y = height(x, z); if (y > 31 || (y > 22 && R(q + 61) < 0.86) || pathDist(x, z)[0] < 1.5 + R(q + 90) * 1.4 || Math.abs(height(x + 0.8, z) - y) > 0.9) continue; if (this.solid(x, y + 0.4, z)) continue; const fern = x < -78 ? 0.3 : 0.05; if (noise(x * 0.09, z * 0.09) < 0.2 + R(q + 7) * 0.2) continue; lists[R(q + 33) < fern ? 1 : 0].push([x, y, z, (0.6 + R(q + 900) * 0.9) * (Math.hypot(x, z) < 40 ? 0.62 : 1)]); }
      const o = new THREE.Object3D(), made = lists.map((l, g) => { if (!l.length) return null; const m = new THREE.InstancedMesh(t.geo[g], t.mat, l.length); l.forEach(([x, y, z, s], n2) => { o.position.set(x, y - 0.02, z); o.scale.setScalar(s); o.rotation.set(0, x * 9 + z, 0); o.updateMatrix(); m.setMatrixAt(n2, o.matrix); }); m.receiveShadow = true; this.out.add(m); return m; }).filter(Boolean); t.tiles.set(k, made); }
  }
  /** Rain comes in showers under grey skies, snow falls on high ground, and the wind follows both. */
  weather(dt, t, pos) {
    const out = this.zone === 'world', grey = this.skyName === 'overcast' ? Math.max(0, noise(t / 55, 3.7) - 0.52) * 3.2 : 0; const high = out ? smooth(17, 24, pos.y) : 0; const wet = out ? (this.skyName === 'storm' ? 1 : grey * (1 - high)) : 0; this.wet = (this.wet || 0) + (wet - (this.wet || 0)) * Math.min(1, dt * 0.5); wind.snow.value = 1; const w = this.skyName === 'storm' ? 3.4 : 0.8 + noise(t / 21, 8.1) * 1.3 + this.wet + high; wind.wind.value += (w - wind.wind.value) * Math.min(1, dt * 0.4);
    if (!this.flakes) { const mkP = (n, size, color, op) => { const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = rnd(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, op: { value: 0 }, fall: { value: 1 }, col: { value: new THREE.Color(color) }, sz: { value: size } }, vertexShader: 'uniform float t, fall, sz; uniform vec3 c; varying float a; void main(){ vec3 B = vec3(30.,16.,30.); vec3 s = position; vec3 q = s*B + vec3(t*(.5+s.y)*1.1 + sin(t*.9+s.z*50.)*.5, -t*fall*(.6+s.x*.8), cos(t*.7+s.x*50.)*.6 + t*.3); q = mod(q - c, B) - B*.5; vec4 m = viewMatrix * vec4(c + q, 1.); a = smoothstep(15., 8., length(q)); gl_PointSize = clamp(sz * (.6+s.y) / max(.4,-m.z), 1., 14.); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform vec3 col; uniform float op; varying float a; void main(){ float r = length(gl_PointCoord-.5); gl_FragColor = vec4(col, a*op*smoothstep(.5,.15,r)); }' })); m.frustumCulled = false; m.userData.op = op; this.scene.add(m); return m; }; this.flakes = mkP(1500, 34, 0xf2f6fa, 0.9); this.pollen = mkP(240, 20, 0xffe6b0, 0.55); }
    const F = (m, on, fall) => { const u = m.material.uniforms; u.op.value += (on * m.userData.op - u.op.value) * Math.min(1, dt * 0.8); m.visible = u.op.value > 0.01 && out; u.t.value = t; u.c.value.copy(pos); u.fall.value = fall; }; F(this.flakes, high, 1.5); F(this.pollen, out && !high && this.wet < 0.1 && ['dusk', 'dawn', 'day', 'title'].includes(this.skyName) ? 1 : 0, 0.12);
  }
  interior(z) {
    const { map, style } = INTERIORS[z], [ox, oz] = ZONE_ORIGIN[z], s = STYLE[style], g = new THREE.Group(), W = map[0].length, H = map.length; g.visible = false; this.rooms[z] = g; this.scene.add(g);
    const walls = [], floors = [], cr = []; map.forEach((r, j) => [...r].forEach((c, i) => {
      const x = ox + i * T, zz = oz + j * T; const box = o => this.collide(x - T / 2, x + T / 2, zz - T / 2, zz + T / 2, -20, s.h + 4, o);
      if (c === '#') { let edge = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((map[j + a]?.[i + b] ?? '#') !== '#') edge = true; if (edge) { walls.push([x, zz]); box(); } }
      else if (c !== '_') (c === '=' ? cr : floors).push([x, zz]); if (c === '@' && j === H - 1) this.collide(x - T, x + T, zz + T * 0.4, zz + T, -5, 9);
      if (DOORS[c]) { const vert = (map[j][i - 1] !== '#'); const d = mk(vert ? B(0.3, s.h, T) : B(T, s.h, 0.3), style === 'lab' ? MAT.steel : MAT.plank, x, s.h / 2, zz); if (vert && map[j][i - 1] !== '#' && map[j - 1][i] === '#') d.rotation.y = 0; g.add(d); this.doors.push({ flag: DOORS[c], mesh: d, col: box({}) }); } }));
    const inst = (geo, m, list, y) => { const o = new THREE.InstancedMesh(geo, m, list.length); const d = new THREE.Object3D(); list.forEach(([x, zz], i) => { d.position.set(x, typeof y === 'function' ? y(x, zz) : y, zz); if (style === 'cave' && geo.type !== 'PlaneGeometry') { d.rotation.y = Math.floor(hashy(x, zz) * 4) * Math.PI / 2; d.scale.set(1.04, 1, 1.04); } d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.receiveShadow = true; g.add(o); return o; };
    inst(style === 'cave' ? cavey(s.h) : B(T, s.h, T), surface({ wood: 'plank', dark: 'plaster', cave: 'rock', stone: 'stone', concrete: 'concrete', lab: 'concrete' }[style], s.wall, { relief: style === 'cave' ? 0.05 : 0.014 }), walls, s.h / 2); inst(B(T, 0.4, T), surface({ wood: 'floor', dark: 'floor', cave: 'rock', stone: 'stone', concrete: 'concrete', lab: 'tile' }[style], s.floor, { relief: 0.012, r: style === 'lab' ? 0.55 : 0.85 }), floors, -0.2); if (cr.length) { const m = inst(B(T * 0.96, 0.2, T * 0.96), std(0x6d5d4a), cr, -0.1); this.crumbleMesh = { m, list: cr }; }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W * T, H * T), surface({ wood: 'plank', dark: 'plank', cave: 'rock', stone: 'plank', concrete: 'concrete', lab: 'concrete' }[style], s.ceil)); ceil.rotation.x = Math.PI / 2; ceil.position.set(ox + (W - 1) * T / 2, s.h, oz + (H - 1) * T / 2); g.add(ceil);
    if (style === 'wood' || style === 'dark') walls.forEach(([x, zz]) => { if (hashy(x, zz) > 0.55) { const b = mk(B(T + 0.05, 0.18, T + 0.05), MAT.wood, x, 1.1, zz); g.add(b); } });
    // Lamps every few tiles.
    floors.forEach(([x, zz]) => { const i = Math.round((x - ox) / T), j = Math.round((zz - oz) / T); if (i % 4 === 2 && j % 3 === 2 || map[j][i] === '@') { this.lights.push({ zone: z, p: [x, s.h - 0.7, zz], c: s.light, i: z === 'facility' ? 9 : 15, r: 14 }); g.add(mk(C(0.13, 0.2, 0.16), new THREE.MeshBasicMaterial({ color: s.light }), x, s.h - 0.35, zz)); } });
    this.dress(g, map, ox, oz, style);
    if (z === 'inn') { const [bx, bz] = anchor('inn', 'B'); g.add(mk(B(5.5, 1.1, 0.7), MAT.wood, bx + 1, 0.55, bz + 1.3), mk(B(5.7, 0.08, 0.9), MAT.plank, bx + 1, 1.13, bz + 1.3)); this.collide(bx - 1.8, bx + 3.8, bz + 0.95, bz + 1.65, 0, 1.2); for (const a of ['t', 'w']) { const [x, zz] = anchor('inn', a); const c = PROPS.cups(); c.position.set(x, 0, zz); g.add(c); } for (const a of ['r', 'n']) this.bed(g, ...anchor('inn', a)); }
    if (z === 'house') this.bed(g, ...anchor('house', 'b')); if (z === 'facility') this.bed(g, ...anchor('facility', 'q')); if (z === 'house') { const [x, zz] = anchor('house', 'd'); const c = PROPS.book(); c.position.set(x + 1.2, 0, zz); g.add(c); }
  }
  bed(g, x, z) { g.add(mk(B(1.2, 0.45, 2.1), MAT.wood, x - 0.5, 0.22, z), mk(B(1.1, 0.2, 2), MAT.cloth, x - 0.5, 0.52, z), mk(B(0.7, 0.14, 0.4), MAT.paper, x - 0.5, 0.68, z - 0.75)); }
  posOf(it) { let x, z; if (typeof it.at === 'string') [x, z] = anchor(it.zone, it.at); else [x, z] = it.at; if (it.off) { x += it.off[0]; z += it.off[1]; } return [x, (it.y ?? 0) + this.surface(x, z, it), z]; }
  surface(x, z) { return x > 1500 ? 0 : height(x, z); }
  prop(it) {
    const o = PROPS[it.prop](); const [x, y, z] = this.posOf(it); if (it.id === 't4') o.children.slice(1).forEach(c => { c.visible = false; }), o.children[0].position.y = 0.05;
    o.position.set(x, y, z); if (it.id === 'symbol') o.rotation.y = Math.PI; if (it.id === 'notice') o.rotation.y = -0.4; if (['x_cave', 'x_arch', 'x_facility', 'wall'].includes(it.id)) o.rotation.y = Math.PI; (it.zone === 'world' ? this.out : this.rooms[it.zone]).add(o);
    const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, fog: false })); glint.visible = false; const top = { none: 1.3, symbol: 1.5, lantern: 2, stonedoor: 1.7, door: 1.3, exit: 1.4, hatch: 0.8, machine: 1.95, cabinet: 1.95, breaker: 1.95, board: 2, panel: 2, card: 0.4, bag: 0.85, medbox: 0.65, ropecoil: 0.6, chest: 0.95, anchor: 1.95, tool: 1 }[it.prop] ?? 1.3; glint.position.y = it.id === 't4' ? 0.6 : top; o.add(glint); const S = { machine: [0.75, 0.4, 1.7], cabinet: [0.45, 0.3, 1.7], book: [0.5, 0.28, 0.9], cups: [0.6, 0.6, 0.85], box: [0.42, 0.28, 0.95], lectern: [0.6, 0.35, 1.1], chest: [0.5, 0.32, 0.6], tool: [0.32, 0.22, 0.6], board: [1.2, 0.12, 2.2], breaker: [0.32, 0.15, 1.7], candle: [0.3, 0.3, 0.9] }[it.prop];
    const col = S && this.collide(x - S[0], x + S[0], z - S[1], z + S[1], y - 1, y + S[2]); this.props.set(it.id, { o, glint, x, y, z, it, col });
  }
  /** Furniture along the back walls. Shallow, and decorative only. */
  dress(g, map, ox, oz, style) {
    const books = [0xa8402f, 0x3f5a5a, 0xb58a3e, 0x55483b, 0x6f7d45].map(c => std(c));
    map.forEach((r, j) => [...r].forEach((c, i) => {
      if (c !== '.' || map[j - 1]?.[i] !== '#') return; const k = hashy(i * 3 + ox, j * 5), x = ox + i * T, z = oz + j * T - T / 2; if (k > 0.62) return;
      if (style === 'cave') { const s = 0.3 + k; g.add(mk(new THREE.ConeGeometry(s * 0.6, s * 2.6, 5), MAT.darkstone, x + k - 0.3, s, z + 0.25, k * 9)); return; }
      if (k < 0.3) { const m = style === 'lab' || style === 'concrete' ? MAT.steel : MAT.wood; for (let y = 0; y < 4; y++) { g.add(mk(B(1.7, 0.05, 0.34), m, x, 0.35 + y * 0.55, z + 0.18)); for (let b = 0; b < 7; b++) { const v = hashy(b + i, y + j * 7); if (v > 0.3) g.add(mk(B(0.07 + v * 0.09, 0.22 + v * 0.2, 0.22), style === 'lab' ? MAT.black : books[Math.floor(v * 5)], x - 0.7 + b * 0.22, 0.5 + y * 0.55 + v * 0.08, z + 0.18)); } } for (const e of [-0.87, 0.87]) g.add(mk(B(0.05, 2.2, 0.36), m, x + e, 1.1, z + 0.18)); }
      else if (style === 'wood' || style === 'dark' || style === 'stone') g.add(mk(B(0.9, 0.7, 0.05), MAT.wood, x, 1.8, z + 0.03), mk(B(0.76, 0.56, 0.05), books[Math.floor(k * 16) % 5], x, 1.8, z + 0.05));
      else { g.add(mk(B(T, 0.12, 0.12), MAT.brass, x, 2.7, z + 0.12), mk(B(0.8, 0.8, 0.5), MAT.plank, x, 0.4, z + 0.32, k - 0.4)); }
    }));
  }
  sync(state) {
    for (const d of this.doors) { const open = !!state.flags[d.flag]; d.mesh.visible = !open; d.col.on = !open; }
    for (const [k, n] of [['l1', 0], ['l2', 0], ['l3', 0], ['l4', 0]]) { const p = this.props.get(k); if (state.flags[k] && !p.lit) { p.lit = true; p.o.children[1].material = MAT.glow; this.lights.push({ zone: 'world', p: [p.x, p.y + 2.6, p.z], c: 0xffb45e, i: 60, r: 26 }); } if (!state.flags[k] && p.lit) { p.lit = false; p.o.children[1].material = MAT.glass; this.lights = this.lights.filter(l => l.p[0] !== p.x || l.p[2] !== p.z); } void n; }
  }
  update(dt, t, pos) {
    this.blend(Math.min(1, dt * (this.rate || 0.6))); this.skyU.time.value = t; this.dome.position.set(pos.x, 0, pos.z); const d = this.cur.dir; this.sun.position.set(pos.x + d[0], pos.y + d[1], pos.z + d[2]); this.sun.target.position.copy(pos);
    if (this.zone === 'world') for (const f of this.far) { const c = f.o.boundingSphere.center; f.o.visible = Math.hypot(c.x - pos.x, c.z - pos.z) - f.r < f.d; }
    wind.time.value = t; if (this.zone === 'world') this.plant(pos);
    const list = this.lights.filter(l => l.zone === this.zone).map(l => [l, (l.p[0] - pos.x) ** 2 + (l.p[2] - pos.z) ** 2]).sort((a, b) => a[1] - b[1]);
    this.pool.forEach((l, i) => { const s = list[i]?.[0]; if (!s || list[i][1] > 2500) { l.intensity = 0; return; } l.position.set(...s.p); l.color.set(s.c); l.distance = s.r; l.intensity = s.i * (0.93 + Math.sin(t * 9 + i * 7) * 0.05) * (this.flicker || 1); });
    this.weather(dt, t, pos); this.rain.visible = this.wet > 0.05 && this.zone === 'world'; this.rain.material.opacity = 0.7 * Math.min(1, this.wet || 0); if (this.rain.visible) { this.rain.position.set(pos.x, pos.y - 5 + 0, pos.z); const a = this.rain.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 22; if (y < 0) y += 20; a.setY(i, y); } a.needsUpdate = true; }
    if (this.crumbleMesh) { const { m, list } = this.crumbleMesh; const o = new THREE.Object3D(); let ch = false; for (const [k, v] of this.crumble) { this.crumble.set(k, v + dt); if (v > 7) this.crumble.delete(k); ch = true; } if (ch || this.wasCr) list.forEach(([x, z], i) => { const v = this.crumble.get(this.key(x, z)) || 0; o.position.set(x + (v > 0 && v < 0.95 ? Math.sin(t * 60) * 0.04 : 0), v > 0.95 ? -0.1 - (v - 0.95) * 14 : -0.1, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }), m.instanceMatrix.needsUpdate = true; this.wasCr = ch; }
  }
}
const hashy = (x, z) => { const s = Math.sin(x * 12.98 + z * 78.23) * 43758.5; return s - Math.floor(s); };
function cavey(h) { const g = new THREE.BoxGeometry(T * 1.05, h, T * 1.05, 2, 4, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = (hashy(Math.round(x * 9) + y, z * 3) - 0.5) * 0.45; p.setXYZ(i, x + n, y, z + n * 0.8); } g.computeVertexNormals(); return g; }
