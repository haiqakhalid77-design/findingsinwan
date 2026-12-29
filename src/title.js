// The title page's living backdrop. The pointer is a flashlight; some things only exist while it is on them.
import * as THREE from 'three';
import { makeSilhouette, echoMaterial } from './fx/echo.js';
import { makePerson } from './character/person.js';
import { PLACES } from './story/places.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)); const ease = t => t * t * (3 - 2 * t);
// Each shot is a slow move. `at` is a place; offsets are metres from the ground there.
const SHOTS = [
  { at: 'village', sky: 'title', from: [8, 3, 44], to: [4.5, 3.4, 33], look: [-8, 6.6, -12], look2: [-7, 6.2, -12], d: 26, mist: 1 },
  { at: 'bridge', sky: 'title', from: [24, 5, 15], to: [15, 3.8, 10], look: [-22, 3, -6], look2: [-24, 3.6, -7], d: 20, mist: 1.25 },
  { at: 'village', sky: 'title', from: [54, 24, 48], to: [38, 17, 58], look: [-16, 3, -4], look2: [-14, 4, -6], d: 24, mist: 1.1 },
  { at: 'valley', sky: 'title', from: [2, 3.2, -44], to: [-3, 3.8, -30], look: [-10, 5, 20], look2: [-6, 5, 20], d: 22, mist: 1.3 },
];
// Figures, each with places to stand. Once seen and then lost, it is somewhere nearer when you look back.
const FIGURES = [
  ['village', [[6, 4], [6, 13], [5, 20.5]]], ['village', [[14, -5], [11, 7], [9.5, 17]]], ['village', [[-3, 8], [0, 16], [1.5, 22]]], ['village', [[28, 6], [27, 17], [24, 30]]],
  ['bridge', [[-14, -14], [-12, -7], [-12, 5]]], ['bridge', [[-26, -4], [-20, -9]]], ['valley', [[-13, 0], [-11, -11], [-8, -20]]], ['valley', [[-20, 8], [-17, -5]]],
];
export class TitleScene {
  constructor(g) {
    this.g = g; this.t = 0; this.shot = -1; this.group = new THREE.Group(); g.scene.add(this.group); this.mouse = new THREE.Vector2(0.35, 0.05); this.aim = new THREE.Vector2(0.35, 0.05); this.idle = 99; this.focus = new THREE.Vector3(); this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.dir = new THREE.Vector3(0, 0, -1); this.black = 1;
    this.figs = FIGURES.map(([place, spots], i) => { const u = { time: { value: i * 7 }, cut: { value: -0.3 }, alpha: { value: 0 }, base: { value: 0 } }; const m = makeSilhouette(echoMaterial(u)); this.group.add(m); const f = { m, u, place, spots, n: 0, seen: 0 }; this.stand(f); return f; });
    this.walker(); this.smoke(); this.flies(); this.move = e => { this.mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); this.idle = 0; }; addEventListener('pointermove', this.move);
    const s = g.fx3.spot; this.old = [s.distance, s.angle, s.penumbra]; s.distance = 130; s.angle = 0.115; s.penumbra = 0.9; const u = g.fx3.u; this.oldU = [u.beamLen.value, u.beamCos.value, u.beamFall.value, u.beamNear.value]; u.beamNear.value = 30; u.beamLen.value = 95; u.beamCos.value = Math.cos(0.105); u.beamFall.value = 0.0035; u.grain.value = 1; this.next();
  }
  stand(f) { const [px, pz] = PLACES[f.place], [x, z] = f.spots[f.n % f.spots.length]; const wx = px + x, wz = pz + z, y = this.g.world.ground(wx, wz); f.m.position.set(wx, y, wz); f.u.base.value = y; }
  /** Someone with a lantern, on the evening round. */
  walker() {
    const w = this.w = makePerson({ model: 'hermit' }); const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), new THREE.MeshBasicMaterial({ color: 0xffc977 })); lamp.position.set(-0.32, 0.78, 0.22); w.add(lamp); this.group.add(w); this.route = [[-34, -3], [-9, 6], [5, 7], [30, -9], [14, -11], [-8, -11]]; this.leg = 0; this.k = 0.4; this.light = { zone: 'world', p: [0, 6, 0], c: 0xffb55e, i: 34, r: 18 }; this.g.world.lights.push(this.light);
  }
  smoke() {
    const src = [[4.2, -21.6, 10.6], [22, -24, 8.6], [27, -3, 8.6], [-22, -20, 8.6], [-24, 7, 8.6], [22, 23, 8.6], [-10, 32, 8.6]]; const N = src.length * 26, p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { const a = src[i % src.length]; p.set([a[0], a[2] + 0.6, a[1]], i * 3); s[i] = Math.floor(i / src.length) / 26 + (i % src.length) * 0.013; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1)); this.su = { time: { value: 0 }, ph: { value: 700 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, vertexShader: 'attribute float seed; uniform float time, ph; varying float a; void main(){ float k = fract(seed + time * .045); vec3 q = position; q.y += k * 13.; q.x += k * k * 9. + sin(time * .4 + seed * 30.) * k * 1.4; q.z += cos(time * .3 + seed * 50.) * k * 1.2; a = smoothstep(0., .12, k) * (1. - k) * .17; vec4 m = viewMatrix * vec4(q, 1.); gl_PointSize = ph * (.7 + k * 3.6) / max(1., -m.z); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.36,.39,.45), a * smoothstep(.5, .0, r)); }' })); m.frustumCulled = false; this.group.add(m);
  }
  flies() {
    const N = 150, p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { const [cx, cz] = PLACES[['village', 'village', 'bridge', 'valley'][i % 4]]; const x = cx + (Math.random() - 0.5) * 80, z = cz + (Math.random() - 0.5) * 80; p.set([x, this.g.world.ground(x, z) + 0.5 + Math.random() * 3, z], i * 3); s[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float seed; uniform float time, ph; varying float a; void main(){ vec3 q = position; float t = time * (.3 + seed * .4) + seed * 60.; q += vec3(sin(t) + sin(t * 2.3) * .4, sin(t * 1.7) * .5, cos(t * .8)) * 1.6; a = pow(max(0., sin(time * (.8 + seed) + seed * 90.)), 3.); vec4 m = viewMatrix * vec4(q, 1.); gl_PointSize = clamp(ph * .16 / max(1., -m.z), 2., 22.); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.,.72,.3) * a * (smoothstep(.5, 0., r) * .5 + smoothstep(.16, 0., r) * 1.6), a); }' })); m.frustumCulled = false; this.group.add(m);
  }
  next() { this.shot = (this.shot + 1) % SHOTS.length; this.st = 0; const s = SHOTS[this.shot]; this.g.world.setSky(s.sky); this.g.world.blend(1); }
  /** Stands the player's figure in the lamplight while its clothes are chosen. */
  wardrobe(look) { if (this.fig) { this.g.scene.remove(this.fig); this.fig = null; } if (!look) { this.fogOff = false; return; } const m = this.fig = makePerson(look); m.rotation.y = this.figYaw ??= 0.35; this.g.scene.add(m); if (!this.key) { this.key = new THREE.PointLight(0xffd9a8, 0, 9, 1.4); this.g.scene.add(this.key); } }
  turnFigure(a) { if (this.fig) this.fig.rotation.y = this.figYaw += a; }
  /** A ripple through the village, used when somebody signs in. */
  pulse() { if (this.still) return; this.pulseT = 0; this.g.audio.start(); this.g.sfx('scan'); }
  /** Leaves the title: a scan wave runs out through the village as the camera drops toward the road. */
  leave() { if (this.still || this.g.fast) return Promise.resolve(); this.out = 0; this.g.sfx('scan'); this.g.sfx('bell'); return new Promise(r => { this.done = r; setTimeout(r, 2600); }); }
  frame(dt) {
    const { g } = this, cam = g.cam, u = g.fx3.u, w = g.world; this.t += dt; this.st += dt; this.idle += dt; const s = SHOTS[this.shot]; const k = this.still ? 0.4 : clamp(this.st / s.d); if (!this.still && this.st > s.d && this.out === undefined) { this.next(); return this.frame(0); }
    // Camera: a slow move, a little breath, and a lean toward the pointer.
    const [px, pz] = PLACES[s.at], gy = PLACES[s.at][3], e = k + (ease(k) - k) * 0.5; const L = (a, b, i) => a[i] + (b[i] - a[i]) * e; const br = this.still ? 0 : 1; if (this.idle > 5 && br) this.mouse.set(0.38 + Math.sin(this.t * 0.31) * 0.42, 0.02 + Math.sin(this.t * 0.47 + 1) * 0.24); this.aim.lerp(this.mouse, Math.min(1, dt * (this.idle > 5 ? 1.2 : 7)));
    cam.position.set(px + L(s.from, s.to, 0) + Math.sin(this.t * 0.4) * 0.12 * br, gy + L(s.from, s.to, 1) + Math.sin(this.t * 0.53) * 0.08 * br, pz + L(s.from, s.to, 2)); const look = new THREE.Vector3(px + L(s.look, s.look2, 0), gy + L(s.look, s.look2, 1), pz + L(s.look, s.look2, 2)); this.focus.set(px + s.look[0] * 0.4, gy, pz + s.look[2] * 0.4); cam.lookAt(look); cam.rotateY(-this.aim.x * 0.035 * br); cam.rotateX(this.aim.y * 0.02 * br);
    if (this.fig) { cam.updateMatrixWorld(); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize(), r = new THREE.Vector3(-f.z, 0, f.x); if (!this.pose) this.pose = [cam.position.clone().addScaledVector(f, 5).addScaledVector(r, 1.1), f.clone(), r.clone()]; const [P, F, Rr] = this.pose; P.y = w.ground(P.x, P.z); this.fig.position.copy(P); cam.position.copy(P).addScaledVector(F, -3.1).addScaledVector(Rr, -0.75).setY(P.y + 1.35); cam.lookAt(P.x - Rr.x * 0.75, P.y + 1, P.z - Rr.z * 0.75); this.fig.rotation.y = this.figYaw + Math.atan2(-F.x, -F.z); this.fig.userData.tick(dt, 0); this.key.position.copy(P).addScaledVector(F, -2).addScaledVector(Rr, -1.2).setY(P.y + 2.3); this.key.intensity = 26; this.st = Math.min(this.st, s.d - 3); } else { this.pose = null; if (this.key) this.key.intensity = 0; }
    let black = this.still ? 0 : Math.max(clamp(1 - this.st / 1.6), clamp((this.st - s.d + 1.3) / 1.3)); if (this.t < 3 && !this.still) black = clamp(1 - (this.t - 0.5) / 2.4);
    if (this.out !== undefined) { this.out += dt; const o = clamp(this.out / 2.4); cam.position.lerp(new THREE.Vector3(px + 2, gy + 2, pz + s.to[2] * 0.55), ease(o) * 0.55); cam.fov = 62 - ease(o) * 14; cam.updateProjectionMatrix(); u.scanOn.value = clamp(this.out * 3) * clamp((2.6 - this.out) * 2); u.scanR.value = this.out * 34; u.scanO.value.copy(this.origin ||= cam.position.clone().addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), 8)); black = Math.max(black, clamp((this.out - 1.7) / 0.7)); if (this.out > 2.45) this.done?.(); }
    if (this.pulseT !== undefined && this.out === undefined) { this.pulseT += dt; const T = this.pulseT; u.scanOn.value = clamp(T * 3) * clamp((2.4 - T) * 1.5); u.scanR.value = T * 30; u.scanO.value.copy(cam.position).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), 8); if (T > 2.6) this.pulseT = undefined; }
    u.black.value = this.black = black; u.mistOn.value = this.fig ? 0.3 : s.mist; u.mistY.value = gy + 0.4; cam.updateMatrixWorld();
    // Flashlight along the pointer ray, from a hand below and beside the camera so the shaft is visible.
    const ray = new THREE.Vector3(this.aim.x, this.aim.y, 0.5).unproject(cam).sub(cam.position).normalize(); const O = u.beamO.value.set(3.6, -2.2, 0.5).applyQuaternion(cam.quaternion).add(cam.position); u.beamD.value.copy(cam.position).addScaledVector(ray, 38).sub(O).normalize(); u.beamOn.value = 0.85 * (0.96 + Math.sin(this.t * 31) * 0.02 + (Math.sin(this.t * 1.7) > 0.995 ? -0.6 : 0)); const sp = g.fx3.spot; sp.intensity = 2600 * u.beamOn.value; u.beamOn.value *= 0.42; sp.position.copy(O); sp.target.position.copy(O).addScaledVector(u.beamD.value, 20); sp.shadow.autoUpdate = true;
    for (const f of this.figs) { const v = f.m.position.clone().setY(f.m.position.y + 1.1).sub(O), l = v.length(), c = v.dot(u.beamD.value) / l; const lit = clamp((c - Math.cos(0.1)) / (1 - Math.cos(0.1)) * 1.6) * clamp((75 - l) / 25) * clamp((l - 6) / 5); f.u.alpha.value += (lit * 0.95 - f.u.alpha.value) * Math.min(1, dt * (lit > f.u.alpha.value ? 5 : 2.2)); f.u.time.value += dt; f.m.visible = f.u.alpha.value > 0.01 && f.place === s.at; f.m.rotation.y = Math.atan2(cam.position.x - f.m.position.x, cam.position.z - f.m.position.z); if (f.m.visible) f.m.userData.tick(dt, 0); if (lit > 0.35) f.seen += dt; else if (f.seen > 0.5 && f.u.alpha.value < 0.02) { f.seen = 0; f.n++; this.stand(f); } }
    const a = this.route[this.leg], b = this.route[(this.leg + 1) % this.route.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); this.k += dt * 1.25 / len; if (this.k >= 1) { this.k = 0; this.leg = (this.leg + 1) % this.route.length; } const x = a[0] + (b[0] - a[0]) * this.k, z = a[1] + (b[1] - a[1]) * this.k, y = w.ground(x, z); this.w.position.set(x, y, z); this.w.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); this.w.userData.tick(dt, 1.25); this.light.p = [x + 0.3, y + 1, z + 0.3];
    this.su.time.value = this.t; this.su.ph.value = g.renderer.domElement.height; u.time.value = this.t;
  }
  dispose() {
    const { g } = this, u = g.fx3.u, s = g.fx3.spot; removeEventListener('pointermove', this.move); if (this.fig) g.scene.remove(this.fig); if (this.key) g.scene.remove(this.key); g.scene.remove(this.group); this.group.traverse(o => { o.geometry?.dispose(); }); g.world.lights = g.world.lights.filter(l => l !== this.light); [s.distance, s.angle, s.penumbra] = this.old; s.intensity = 0; [u.beamLen.value, u.beamCos.value, u.beamFall.value, u.beamNear.value] = this.oldU; for (const k of ['grain', 'black', 'mistOn', 'beamOn', 'scanOn']) u[k].value = 0; g.cam.fov = 62; g.cam.updateProjectionMatrix();
  }
}
