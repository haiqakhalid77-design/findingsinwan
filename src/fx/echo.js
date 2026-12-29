import * as THREE from 'three';
import { makePerson, ECHO_LOOK } from '../character/person.js';

/** Any figure at all: hooded, drawn only as light. See the story rule in story/echoes.js. */
export const makeSilhouette = material => makePerson({ ...ECHO_LOOK, material });
export function echoMaterial(u) {
  return new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 n, v; varying float y; #include <common>
      #include <skinning_pars_vertex>
      void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 w = modelMatrix * vec4(transformed, 1.); y = w.y; vec4 m = viewMatrix * w; n = normalize(normalMatrix * objectNormal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`.replace('varying float y; #', 'varying float y;\n#'),
    fragmentShader: `varying vec3 n, v; varying float y; uniform float time, cut, alpha, base; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23))) * 43758.5); }
      void main(){ float l = y - base; float e = l - cut + (h(floor(gl_FragCoord.xy / 3.)) - .5) * .28; if (e < 0.) discard; float rim = pow(1. - abs(dot(normalize(n), normalize(v))), 1.8); float line = .72 + .28 * sin(l * 95. - time * 7.); float jump = .82 + .18 * h(vec2(floor(time * 14.), 3.)); float band = step(.93, h(vec2(floor(l * 14.), floor(time * 9.)))) * .5;
      vec3 c = mix(vec3(.2,.5,.56), vec3(.72,.97,1.), rim) * (.14 + rim * 1.2 + band * .7) * line * jump + vec3(1.,.75,.4) * smoothstep(.16, 0., e) * step(-.2, cut) * 1.3; gl_FragColor = vec4(c * alpha, alpha); }` });
}
const SPEED = 1.55, HOLD = 3.6; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Echo {
  constructor(scene, world, e, origin, zone) {
    Object.assign(this, { scene, world, e, zone, t: 0, origin }); this.u = { time: { value: 0 }, cut: { value: -0.3 }, alpha: { value: 0 }, base: { value: origin[1] } }; this.root = new THREE.Group(); this.root.position.set(...origin); this.mat = echoMaterial(this.u); this.body = makeSilhouette(this.mat); this.root.add(this.body);
    this.leg = e.path.slice(1).map((p, i) => Math.hypot(p[0] - e.path[i][0], p[1] - e.path[i][1]) / SPEED); this.walk = this.leg.reduce((a, b) => a + b, 0); this.len = this.walk + HOLD; this.yaw = null;
    const N = 420, P = new Float32Array(N * 3), S = new Float32Array(N); for (let i = 0; i < N; i++) { const y = Math.random() * 1.8, r = y > 1.45 ? 0.15 : y > 0.8 ? 0.28 : 0.18, a = Math.random() * 6.28; P.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); S[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 1)); this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float seed; uniform float cut, time; varying float a; void main(){ float k = max(0., cut - position.y); vec3 p = position; p.y += k * (.5 + seed) * .8; p.x += sin(time * 1.3 + seed * 40.) * k * .35; p.z += cos(time * 1.1 + seed * 60.) * k * .35; a = step(.001, k) * smoothstep(1.5, .1, k); vec4 m = modelViewMatrix * vec4(p, 1.); gl_PointSize = (14. + seed * 22.) / max(.5, -m.z); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vec3(.7,.95,1.) * a * smoothstep(.5, .1, d), a); }' })); this.dust.frustumCulled = false; this.root.add(this.dust); scene.add(this.root); this.update(0);
  }
  /** Returns false once it has fully dissolved. */
  update(dt) {
    this.t += dt; this.u.time.value = this.t; const p = this.e.path, b = this.body; let t = this.t, i = 0; while (i < this.leg.length && t > this.leg[i]) t -= this.leg[i++]; const moving = i < this.leg.length, k = moving ? t / this.leg[i] : 0; const A = p[i], B = p[Math.min(i + 1, p.length - 1)]; b.position.x = A[0] + (B[0] - A[0]) * k; b.position.z = A[1] + (B[1] - A[1]) * k; const last = p.length > 1 ? Math.atan2(p.at(-1)[0] - p.at(-2)[0], p.at(-1)[1] - p.at(-2)[1]) : 0; const want = moving ? Math.atan2(B[0] - A[0], B[1] - A[1]) : this.e.face ?? last; this.yaw = this.yaw === null ? want : this.yaw + wrap(want - this.yaw) * Math.min(1, dt * 7); b.rotation.y = this.yaw;
    if (this.zone === 'world') { const g = this.world.ground(this.origin[0] + b.position.x, this.origin[2] + b.position.z); b.position.y = g - this.origin[1]; this.u.base.value = g; } b.userData.pose = moving ? null : ['sit', 'carve'].includes(this.e.act) ? this.e.act : null; if (!moving && this.e.act === 'reach' && !this.reached) { this.reached = true; b.userData.play('pickup'); }
    this.root.updateMatrixWorld(true); b.userData.tick(dt, moving ? SPEED : 0); this.u.alpha.value = Math.min(1, this.t / 0.7) * 0.85; const d = Math.max(0, Math.min(1, (this.t - this.len + 0.6) / 2.6)); this.u.cut.value = d > 0 ? -0.15 + d * d * (3 - 2 * d) * 3.3 : -0.3; this.dust.position.set(b.position.x, this.u.base.value - this.origin[1], b.position.z); this.root.visible = this.world.zone === this.zone; return this.t < this.len + 2.1;
  }
  remove() { this.scene.remove(this.root); this.dust.geometry.dispose(); this.dust.material.dispose(); this.mat.dispose(); }
}
