// Drives the pipeline from game state: scan, echoes, flashlight, signal, clue lock-in.
import * as THREE from 'three';
import { Pipeline } from './pipeline.js';
import { Echo } from './echo.js';
import { ECHOES, DEVICES, TRAILS } from '../story/echoes.js';
import { met } from '../core/state.js';

const ease = t => t * t * (3 - 2 * t); const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const DIST = { symbol: 2.1, board: 2.4, machine: 2.1, cabinet: 1.9, cups: 1.8, tracks: 2.2, tape: 1.2, small: 1, lectern: 1.7, box: 1.5 }; const AIM = { symbol: 1.5, tape: 0.6, small: 0.6, cups: 0.85, box: 0.85, tracks: 0.1, board: 1.5, machine: 1.3, cabinet: 1.2, none: 0.3 };
export class Effects {
  constructor(g) {
    this.g = g; this.pipe = new Pipeline(g.renderer, g.scene, g.cam); this.u = this.pipe.u; this.echoes = []; this.scanT = -1; this.t = 0; this.ping = 0; this.sig = 0; this.vel = new THREE.Vector3();
    const s = this.spot = new THREE.SpotLight(0xffdfae, 0, 24, 0.42, 0.55, 1.35); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 0.25; s.shadow.bias = -0.002; s.shadow.autoUpdate = false; g.scene.add(s, s.target); this.motes(); this.trails();
  }
  get on() { return this.g.settings.fx ?? !matchMedia('(prefers-reduced-motion: reduce)').matches; }
  motes() {
    const N = 700, p = new Float32Array(N * 3), sd = new Float32Array(N); for (let i = 0; i < N; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); sd[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 1));
    this.mu = { time: { value: 0 }, c: { value: new THREE.Vector3() }, o: this.u.beamO, d: this.u.beamD, cosA: this.u.beamCos, on: { value: 0 }, push: { value: new THREE.Vector3() }, ph: { value: 700 } };
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.mu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float seed; uniform float time, cosA, on, ph; uniform vec3 c, o, d, push; varying float a;
        vec3 curl(vec3 p){ return vec3(cos(p.y*1.3+time*.31)-sin(p.z*1.1-time*.23), cos(p.z*1.2+time*.27)-sin(p.x*1.4+time*.19), cos(p.x*1.1-time*.29)-sin(p.y*1.5+time*.21)); }
        void main(){ vec3 B = vec3(13., 6., 13.); vec3 q = position * B + vec3(time * .05, -time * .035 * (.5 + seed), time * .03); q = mod(q - c, B) - B * .5; vec3 w = c + q; w += curl(w) * .28;
        float near = exp(-dot(w - o, w - o) * .22); w += push * near * .5; w += normalize(w - o + .001) * near * length(push) * .12;
        vec3 r = w - o; float l = length(r); float k = dot(r / max(l, .01), d); a = on * smoothstep(cosA, mix(cosA, 1., .5), k) * smoothstep(12., 1.5, l) * smoothstep(.3, .9, l) * (.35 + .65 * fract(seed * 7.)); vec4 m = viewMatrix * vec4(w, 1.); gl_PointSize = clamp(ph * (.009 + seed * .011) / max(.3, -m.z), 1.5, 13.); gl_Position = projectionMatrix * m; }`,
      fragmentShader: 'varying float a; void main(){ if (a < .01) discard; float r = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.,.9,.7) * a * 2.2 * smoothstep(.5, .05, r), a); }' })); this.dust.frustumCulled = false; this.g.scene.add(this.dust);
  }
  /** Scuffed earth and prints near clues. They live on layer 2, so only a scan can see them. */
  trails() {
    const w = this.g.world, geo = new THREE.BoxGeometry(0.13, 0.03, 0.34), mat = new THREE.MeshBasicMaterial(), o = new THREE.Object3D(); this.tr = TRAILS.map(([id, dx, dz]) => { const p = w.props.get(id); const n = Math.round(Math.hypot(dx, dz) / 0.62); const m = new THREE.InstancedMesh(geo, mat, n); const a = Math.atan2(-dx, -dz);
      for (let i = 0; i < n; i++) { const k = 1 - (i + 0.8) / n * 0.96, s = i % 2 ? 0.14 : -0.14; const x = p.x + dx * k + Math.cos(a) * s + Math.sin(k * 5) * 0.4 * k, z = p.z + dz * k - Math.sin(a) * s; o.position.set(x, w.ground(x, z) + 0.03, z); o.rotation.y = a; o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.layers.set(2); m.visible = false; m.frustumCulled = false; this.g.scene.add(m); return { p, m }; });
  }
  scan() { if (this.scanT >= 0 && this.scanT < 4.2) return; this.scanT = 0; this.u.scanO.value.copy(this.g.player.pos).y += 1; this.g.sfx('scan'); for (const e of ECHOES) for (const id of e.after) { const p = this.g.world.props.get(id); if (this.g.state.used[id] && p.shown && p.it.zone === this.g.world.zone && Math.hypot(p.x - this.g.player.pos.x, p.z - this.g.player.pos.z) < 11) return this.echo(id); } }
  echo(id) { if (this.g.fast) return; const e = ECHOES.find(e => e.after.includes(id)); if (!e || this.echoes.some(x => x.e === e)) return; const p = this.g.world.props.get(id); this.echoes.push(new Echo(this.g.scene, this.g.world, e, [p.x, p.y, p.z], p.it.zone)); this.g.sfx('echo'); this.g.ui.caption(e.line); }
  reset() { this.echoes.forEach(e => e.remove()); this.echoes = []; this.scanT = -1; this.sig = 0; }

  /** Slow push in on a clue, with the world held still, ending in a snapshot. Any key moves on. */
  lockIn(ev, prop) {
    const g = this.g; if (g.fast || !this.on || !prop) return null; const cam = g.cam, tgt = new THREE.Vector3(prop.x, prop.y + (AIM[prop.it.prop] ?? 0.95), prop.z); const dir = new THREE.Vector3(g.player.pos.x - prop.x, 0, g.player.pos.z - prop.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize(); const d = DIST[prop.it.prop] ?? 1.15; const flat = ['symbol', 'board'].includes(prop.it.prop); const to = tgt.clone().addScaledVector(dir, d); to.y += flat ? 0.05 : d * 0.62;
    while (g.world.solid(to.x, to.y, to.z) && to.distanceTo(tgt) > 0.5) to.lerp(tgt, 0.15);
    this.lock = { t: 0, from: cam.position.clone(), q0: cam.quaternion.clone(), to, tgt, fov: cam.fov, ev, dist: to.distanceTo(tgt), stage: 0 }; cam.updateMatrixWorld(); const m = new THREE.Matrix4().lookAt(to, tgt, cam.up); this.lock.q1 = new THREE.Quaternion().setFromRotationMatrix(m); g.ui.root.classList.add('modal'); g.sfx('focus'); return new Promise(r => { this.lock.done = r; });
  }
  skipLock() { if (this.lock && this.lock.stage === 1) this.lock.t = Math.max(this.lock.t, 3.4); }
  stepLock(dt) {
    const l = this.lock, g = this.g, cam = g.cam; l.t += dt; const IN = 1.25, HOLD = 3.4, OUT = 0.6; const k = l.t < HOLD ? 1 - Math.exp(-4.2 * l.t / IN) : 1 - ease(clamp((l.t - HOLD) / OUT)); const e = clamp(k * 1.015); cam.position.lerpVectors(l.from, l.to, e); cam.quaternion.slerpQuaternions(l.q0, l.q1, e); cam.fov = l.fov + (34 - l.fov) * e; cam.updateProjectionMatrix(); this.u.focus.value = Math.max(0.3, cam.position.distanceTo(l.tgt)); this.u.aperture.value = e; this.u.grey.value = e * 0.25; this.u.pulse.value = e * 0.45;
    if (l.stage === 0 && l.t > IN + 0.25) { l.stage = 1; this.snap = () => { const src = g.renderer.domElement, s = Math.min(src.width, src.height) * 0.86, c = document.createElement('canvas'); c.width = c.height = 240; c.getContext('2d').drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, 240, 240); g.addShot(l.ev.id, c.toDataURL('image/jpeg', 0.78)); g.sfx('shutter'); g.ui.polaroid(l.ev, g.shots[l.ev.id]); }; }
    if (l.t > HOLD + OUT) { cam.fov = l.fov; cam.updateProjectionMatrix(); this.u.aperture.value = this.u.grey.value = this.u.pulse.value = 0; this.lock = null; g.ui.root.classList.toggle('modal', g.ui.open); l.done(); }
  }
  frame(dt) {
    if (this.g.titleScene) { this.dust.visible = false; return; }
    this.main(dt); this.late(dt);
  }
  main(dt) {
    const g = this.g, p = g.player, w = g.world, s = g.state, u = this.u; this.t += dt; u.time.value = this.t; const play = g.mode === 'play' && !g.shot;
    // 1. Scan pulse
    if (this.scanT >= 0) { this.scanT += dt; const r = this.scanT * 13; u.scanR.value = Math.min(r, 60); u.scanOn.value = play ? clamp((6 - this.scanT) / 1.6) : 0; if (this.scanT > 6) { this.scanT = -1; u.scanOn.value = 0; } }
    const lit = u.scanOn.value > 0; if (lit || this.wasLit) { const o = u.scanO.value; for (const q of w.props.values()) { const want = lit && q.shown && q.it.zone === w.zone && !s.used[q.it.id] && !['door', 'exit', 'none', 'mirror'].includes(q.it.prop) && Math.hypot(q.x - o.x, q.z - o.z) < Math.min(u.scanR.value, 30); if (want !== !!q.hi) { q.hi = want; q.o.traverse(m => { if (m.isMesh && m !== q.glint) want ? m.layers.enable(1) : m.layers.disable(1); }); } } for (const t of this.tr) t.m.visible = lit && t.p.shown && t.p.it.zone === w.zone && !s.used[t.p.it.id] && Math.hypot(t.p.x - o.x, t.p.z - o.z) < Math.min(u.scanR.value, 34); this.wasLit = lit; }
    // 2. Echoes
    this.echoes = this.echoes.filter(e => { if (e.update(this.lock ? 0 : dt)) return true; e.remove(); return false; });
    // 3. Flashlight: the beam follows where you look
    const cp = Math.cos(p.pitch), dx = Math.sin(p.yaw) * cp, dy = -Math.sin(p.pitch) * 0.75 + 0.06, dz = Math.cos(p.yaw) * cp; const B = u.beamD.value, O = u.beamO.value; B.lerp(new THREE.Vector3(dx, dy, dz), Math.min(1, dt * 14)); if (B.lengthSq() < 0.01) B.set(dx, dy, dz); B.normalize(); O.set(p.pos.x + Math.sin(p.yaw) * 0.45 - Math.cos(p.yaw) * 0.55, p.pos.y + (p.crouch ? 0.8 : 1.05), p.pos.z + Math.cos(p.yaw) * 0.45 + Math.sin(p.yaw) * 0.55);
    const L = this.lock; const pw = 0.3 + 0.7 * Math.min(1, s.battery / 18); const lamp = play && p.lampOn ? 1 : 0; const dark = w.zone !== 'world' ? 1 : ['night', 'storm', 'fog'].includes(w.skyName) ? 0.8 : 0.25; // During a close-up the same light becomes a soft key light from beside the camera.
    const T = g.talkTo; if (T && !L) { this.spot.intensity = 7; this.spot.position.copy(g.cam.position).y += 0.55; this.spot.target.position.copy(T.pos).y += 1.4; } else if (L) { this.spot.intensity = 9 * this.u.aperture.value; this.spot.position.copy(L.to); this.spot.position.y += 0.5; this.spot.target.position.copy(L.tgt); } else { this.spot.intensity = lamp * 60 * pw; this.spot.position.copy(O); this.spot.target.position.copy(O).addScaledVector(B, 6); } this.spot.shadow.autoUpdate = lamp > 0 || !!L || !!T; u.beamOn.value = lamp * dark * pw * (this.lock ? 0.3 : 1); if (lamp && !g.locked) s.battery = Math.max(0, s.battery - dt / 5.4); p.beam = B; this.mu.on.value = u.beamOn.value; this.dust.visible = lamp > 0; this.mu.time.value = this.t; this.mu.c.value.copy(O); this.mu.ph.value = g.renderer.domElement.height; this.vel.lerp(p.vel, Math.min(1, dt * 3)); this.mu.push.value.copy(this.vel).multiplyScalar(0.22);
    // 4. Signal: nearest unexamined device, or a body that hasn't noticed you
    this.boost = Math.max(0, (this.boost || 0) - dt); let best = null, bd = this.boost ? 60 : 24; if (play && !g.locked) { for (const id of DEVICES) { const q = w.props.get(id); if (!q.shown || q.it.zone !== w.zone || s.used[id] || !met(q.it.need, s)) continue; const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); if (d < bd) { bd = d; best = [q.x, q.y, q.z, 0]; } } for (const e of g.enemies) if (e.zone === w.zone && e.state === 'idle' && !e.down) { const d = e.pos.distanceTo(p.pos) + 4; if (d < bd) { bd = d; best = [e.pos.x, e.pos.y, e.pos.z, 1]; } } }
    this.sig += ((best ? 1 : 0) - this.sig) * Math.min(1, dt * 3); const near = best ? clamp(1 - (bd - 2) / 22) : 0; if (best) { u.sigO.value.set(best[0], best[1], best[2]); u.sigC.value.set(best[3] ? 0xff5a2c : 0x58d6d0); u.sigRate.value = 0.5 + Math.round(near * 4) * 0.4; this.ping -= dt; if (this.ping < 0) { this.ping = 1.9 - near * 1.55; this.beat = 1; if (!best[3]) g.audio.ping(near); } }
    this.beat = Math.max(0, (this.beat || 0) - dt * 3.2); u.sigOn.value = this.sig < 0.01 ? 0 : this.sig * (0.35 + near * 0.9); if (!this.lock) { const k = this.on ? this.beat * near * near * this.sig : 0; u.shift.value = k * 0.014; u.pulse.value = k * 0.4; } else { u.shift.value = 0; this.stepLock(dt); }
  }
  /** Weather haze close to the ground, and the broken look of a memory. Runs last, so it has the final word. */
  late(dt) { const g = this.g, w = g.world, u = this.u, hi = g.settings.quality !== 'low'; const want = w.zone === 'world' && hi && !g.shot?.clean ? { fog: 0.75, storm: 0.6, night: 0.4, dawn: 0.5, overcast: 0.28, dusk: 0.2 }[w.skyName] || 0 : 0; u.mistOn.value += (want - u.mistOn.value) * Math.min(1, dt * 0.8 + (w.zone === 'world' ? 0 : 1)); const gy = w.zone === 'world' ? w.ground(g.cam.position.x, g.cam.position.z) : 0; u.mistY.value += (gy + 0.2 - u.mistY.value) * Math.min(1, dt * 2); const m = g.memory || (w.zone === 'dream' ? 0.6 : 0); this.mem = (this.mem || 0) + (m - (this.mem || 0)) * Math.min(1, dt * 3); if (this.mem > 0.01) { const k = this.mem, f = g.settings.flash === false ? 0 : 1; u.grey.value = Math.max(u.grey.value, 0.8 * k); u.shift.value = Math.max(u.shift.value, k * (0.007 + f * 0.006 * Math.abs(Math.sin(this.t * 1.7) * Math.sin(this.t * 5.3)))); u.pulse.value = Math.max(u.pulse.value, 0.6 * k); u.grain.value = 2.2 * k; } else if (!this.lock) { u.grey.value = 0; u.grain.value = 0; } }
  render() { this.pipe.render(); if (this.snap) { const f = this.snap; this.snap = null; f(); } }
}
