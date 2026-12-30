// Faces for models that have no facial rig. The nose tip is found on the mesh, and brows, eyelids, lips and jaw are
// placed relative to it, in metres. Movement and the open mouth are then done in the shader.
import * as THREE from 'three';
// Measured on each model, in metres from the nose tip: [half the eye spacing, eyes up, mouth down, brows up, nose correction]
export const TUNE = { base: [0.039, 0.052, 0.032, 0.073, 0], mara: [0.0445, 0.044, 0.044, 0.076, 0], elias: [0.0415, 0.049, 0.046, 0.074, 0], rowan: [0.0355, 0.061, 0.033, 0.073, 0], silas: [0.04, 0.05, 0.034, 0.078, 0], hermit: [0.04, 0.057, 0.036, 0.07, 0], watcher: [0.0415, 0.05, 0.038, 0.065, -0.0775], tam: [0.039, 0.053, 0.031, 0.075, 0], ines: [0.0345, 0.053, 0.027, 0.069, 0], pell: [0.0455, 0.05, 0.029, 0.081, 0],
  hero1: [0.0405, 0.051, 0.029, 0.075, 0], hero2: [0.037, 0.045, 0.033, 0.072, 0], hero3: [0.0375, 0.03, 0.041, 0.057, 0], hero4: [0.043, 0.049, 0.032, 0.075, 0], hero5: [0.038, 0.046, 0.032, 0.067, 0], hero6: [0.04, 0.053, 0.034, 0.076, 0] };
const PARS = `uniform vec3 fN; uniform float fS, fJaw, fSmile, fBrow, fAnger, fMy, fBy; varying vec3 vF;`;
export function findNose(mesh) {
  const g = mesh.geometry, p = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, hi = mesh.skeleton.bones.findIndex(b => /Head$/.test(b.name)); if (hi < 0) return null; g.computeBoundingBox(); const b = g.boundingBox, S = 1.8 / (b.max.y - b.min.y); const inv = mesh.skeleton.boneInverses[hi].clone().invert(), head = new THREE.Vector3().setFromMatrixPosition(inv); let best = -9, n = null; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === hi) w += W.getComponent(i, k); if (w < 0.6) continue; v.fromBufferAttribute(p, i); const y = (v.y - head.y) * S; if (Math.abs(v.x - head.x) * S > 0.025 || y < 0.03 || y > 0.1) continue; if (v.z > best) { best = v.z; n = v.clone(); } } return n && { n, S };
}
/** Average skin colour just under the eyes, used to paint closed lids. */
function lidColour(mesh, f, t) { try { const g = mesh.geometry, p = g.attributes.position, uv = g.attributes.uv, im = mesh.material.map.image; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 256, 256); let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < p.count; i++) { const dx = Math.abs(p.getX(i) - f.n.x) * f.S - t[0], dy = (p.getY(i) - f.n.y) * f.S - t[1] + 0.019, dz = (f.n.z - p.getZ(i)) * f.S; if (Math.abs(dx) > 0.012 || Math.abs(dy) > 0.008 || dz > 0.06) continue; const d = x.getImageData(Math.min(255, Math.max(0, uv.getX(i) * 256 | 0)), Math.min(255, Math.max(0, uv.getY(i) * 256 | 0)), 1, 1).data; r += d[0]; gg += d[1]; b += d[2]; n++; } return n ? new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace) : null; } catch { return null; } }

export function addFace(mesh, name) {
  const f = findNose(mesh); if (!f) return null; const T = TUNE[name] || TUNE.base; f.n.y += T[4] / f.S; const skin = lidColour(mesh, f, T); const u = { fN: { value: f.n }, fS: { value: f.S }, fJaw: { value: 0 }, fSmile: { value: 0 }, fBrow: { value: 0 }, fAnger: { value: 0 }, fBlink: { value: 0 }, fE: { value: new THREE.Vector2(T[0], T[1]) }, fMy: { value: T[2] }, fBy: { value: T[3] }, fLid: { value: skin || new THREE.Color(0x8a6048) }, fCan: { value: skin ? 1 : 0 }, fDbg: { value: 0 } };
  const m = mesh.material = mesh.material.clone(), prev = mesh.material.onBeforeCompile, from = mesh.userData.compile, key = mesh.userData.key || 'std'; void prev;
  m.onBeforeCompile = s => { from?.(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <begin_vertex>', `#include <begin_vertex>
      vF = (position - fN) * fS; { float ax = abs(vF.x), front = smoothstep(-.095, -.05, vF.z) * smoothstep(.085, .058, ax); vec3 d = vec3(0.);
        float low = smoothstep(-fMy + .002, -fMy - .006, vF.y) * smoothstep(-.135, -.095, vF.y) * front; d.y -= fJaw * .0105 * low; d.z -= fJaw * .005 * low;
        float c = exp(-(pow((ax - .023) / .012, 2.) + pow((vF.y + fMy) / .011, 2.))) * front; d.y += fSmile * .0048 * c; d.x += sign(vF.x) * fSmile * .003 * c; float ck = exp(-(pow((ax - .04) / .016, 2.) + pow((vF.y - .004) / .016, 2.))) * front; d.y += max(0., fSmile) * .0025 * ck; d.z += max(0., fSmile) * .0018 * ck;
        float br = exp(-pow((vF.y - fBy) / .013, 2.)) * smoothstep(.068, .05, ax) * front; d.y += fBrow * .0055 * br * mix(1., 1.5, smoothstep(.03, .008, ax) * step(0., -fAnger)); d.y -= max(0., fAnger) * .0055 * br * smoothstep(.034, .008, ax); d.x -= sign(vF.x) * max(0., fAnger) * .002 * br * step(.004, ax);
        transformed += d / fS; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 fE; uniform vec3 fLid; uniform float fBlink, fCan, fDbg; ' + PARS).replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef FACE_AFTER\n#endif').replace('#include <color_fragment>', `#include <color_fragment>
      { float ax = abs(vF.x); if (vF.z > -.075 && ax < .08) {
        if (fJaw > .02) { vec2 q = vec2(vF.x / (.012 + fJaw * .006), (vF.y + fMy + .0012) / (.0008 + fJaw * .0026)); float o = smoothstep(1.15, .75, length(q)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.028,.008,.007), o * min(1., fJaw * 2.2)); }
        if (fBlink > .02 && fCan > .5) { vec2 e = vec2((ax - fE.x) / .0205, (vF.y - fE.y) / .0125); float in_ = smoothstep(1.08, .9, length(e)); float edge = mix(1.2, -.62, fBlink); float lid = in_ * smoothstep(edge - .12, edge + .12, e.y); diffuseColor.rgb = mix(diffuseColor.rgb, fLid * .92, lid); float lash = in_ * smoothstep(.26, .06, abs(e.y - edge)) * step(.1, fBlink); diffuseColor.rgb = mix(diffuseColor.rgb, fLid * .16, lash * .85); }
        if (fDbg > .5) { if (length(vec2(ax - fE.x, vF.y - fE.y)) < .003) diffuseColor.rgb = vec3(0.,3.,0.); if (abs(vF.y + fMy) < .0012 && ax < .022) diffuseColor.rgb = vec3(3.,0.,0.); if (length(vF.xy) < .0025) diffuseColor.rgb = vec3(0.,0.,4.); if (abs(vF.y - fBy) < .001 && ax < .05) diffuseColor.rgb = vec3(3.,3.,0.); } } }`); };
  m.customProgramCacheKey = () => 'wf-face-' + key; return u;
}
const MOODS = { calm: [0, 0, 0], warm: [0.9, 0.35, 0], guarded: [-0.25, -0.2, 0.55], afraid: [-0.45, 1, -0.3], sad: [-0.85, 0.55, -0.6], angry: [-0.5, -0.5, 1] };
/** Blends moods, blinks at natural intervals and moves the mouth in syllables while speaking. */
export class FaceMotion {
  constructor(u) { this.u = u; this.mood = 'calm'; this.speak = 0; this.t = Math.random() * 5; this.bl = 1 + Math.random() * 3; this.jaw = 0; this.syl = 0; this.goal = 0; }
  tick(dt) {
    const u = this.u; this.t += dt; const m = MOODS[this.mood] || MOODS.calm, k = Math.min(1, dt * 4); u.fSmile.value += (m[0] - u.fSmile.value) * k; u.fBrow.value += (m[1] + (this.speak > 0 ? Math.sin(this.t * 2.1) * 0.25 : 0) - u.fBrow.value) * k; u.fAnger.value += (m[2] - u.fAnger.value) * k;
    this.bl -= dt; if (this.bl < -0.17) this.bl = (this.mood === 'afraid' ? 1 : 2.2) + Math.random() * 3.4; u.fBlink.value = this.bl < 0 ? Math.sin(Math.min(1, -this.bl / 0.17) * Math.PI) : 0;
    if (this.speak > 0) { this.speak -= dt; this.syl -= dt; if (this.syl < 0) { this.syl = 0.07 + Math.random() * 0.11; this.goal = Math.random() < 0.16 ? 0.05 : 0.3 + Math.random() * 0.7; } } else this.goal = 0; this.jaw += (this.goal - this.jaw) * Math.min(1, dt * 22); u.fJaw.value = this.jaw;
  }
}
