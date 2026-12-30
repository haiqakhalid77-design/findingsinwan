// Runs the secrets: things that change while you are away, happen once near you, or follow you to a door.
import * as THREE from 'three';
import { met, store } from './core/state.js';
import { anchor } from './story/places.js';
import { DRIFTS, FOLLOWED, HAUNTS, LOOKOUT, NOTEBOOK } from './story/secrets.js';
import { makePerson } from './character/person.js';
const V = () => new THREE.Vector3(); const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const spot = (zone, at) => (typeof at === 'string' ? anchor(zone, at) : at);
export class Haunt {
  constructor(g) {
    this.g = g; this.t = 0; this.cool = 6; this.queue = []; this.crumbs = []; this.run = 0; this.quiet = 30; const p = g.life2.prints; this.mat = p.material.clone(); this.mat.opacity = 0.62; this.feet = new THREE.InstancedMesh(p.geometry, this.mat, 180); this.feet.frustumCulled = false; this.feet.count = 0; g.world.out.add(this.feet);
  }
  /** A new or loaded game: forget what was in progress and lay the saved prints again. */
  reset() { this.state = this.g.state; this.queue = []; this.crumbs = []; this.inside = null; this.run = 0; this.cool = 6; this.dismiss(); this.lay(); }
  lay() {
    const o = new THREE.Object3D(); let n = 0; this.ends = []; for (const t of this.g.state.prints || []) { t.forEach(([x, z, a], i) => { const last = i >= t.length - 2, s = i % 2 ? 1 : -1; if (n >= 180) return; o.position.set(x + Math.cos(a) * 0.12 * s, 0, z - Math.sin(a) * 0.12 * s); o.position.y = this.g.world.ground(o.position.x, o.position.z) + 0.035; o.rotation.set(0, a + (last ? s * 0.1 : 0), 0); o.updateMatrix(); this.feet.setMatrixAt(n++, o.matrix); }); this.ends.push(t.at(-1)); } this.feet.count = n; this.feet.instanceMatrix.needsUpdate = true;
  }
  get dark() { return ['night', 'storm'].includes(this.g.world.skyName); }

  // ---- Every frame of play -----------------------------------------------------
  update(dt) {
    const g = this.g, s = g.state, w = g.world, p = g.player, P = p.pos; if (this.state !== s) this.reset(); this.cool -= dt; this.quiet -= dt; const out = w.zone === 'world', v = Math.hypot(p.vel.x, p.vel.z);
    if (out && p.grounded) { const l = this.crumbs.at(-1), d = l ? Math.hypot(l[0] - P.x, l[1] - P.z) : 9; if (d > 6) this.crumbs = [[P.x, P.z]]; else if (d > 0.74) { this.crumbs.push([P.x, P.z]); if (this.crumbs.length > 44) this.crumbs.shift(); } }
    // In the woods, or after dark, there is sometimes one step more than you took.
    if (v > 1.5) this.run += dt; else if (this.run > 0) { if (this.run > 5 && this.quiet < 0 && out && s.ch > 1 && (this.dark || P.x < -78) && !g.danger()) { this.quiet = 80 + Math.random() * 80; const x = P.x - Math.sin(p.face) * 3.5, z = P.z - Math.cos(p.face) * 3.5; this.queue.push({ at: g.t + 0.42, f: () => g.sfxAt('step_dirt', x, w.ground(x, z), z) }, { at: g.t + 0.8, f: () => g.sfxAt('step_dirt', x, w.ground(x, z), z) }); } this.run = 0; }
    if (this.queue.length) { const due = this.queue.filter(q => q.at <= g.t); this.queue = this.queue.filter(q => q.at > g.t); due.forEach(q => q.f()); }
    this.shade(dt); this.stares(dt); if ((this.t -= dt) > 0) return; this.t = 0.25; this.drift(); this.watch(); if (g.danger()) return;
    for (const h of HAUNTS) { if (s.flags['hn_' + h.id] || h.zone !== w.zone || (!h.now && this.cool > 0) || !met(h.when, s)) continue; if (h.at) { const [x, z] = spot(h.zone, h.at); if (Math.hypot(P.x - x, P.z - z) > h.r) continue; } this.start(h); break; }
  }
  drift() { const g = this.g, s = g.state, P = g.player.pos; let any = false; for (const d of DRIFTS) if (!s.flags[d.flag] && met(d.when, s) && (g.world.zone !== d.zone || (d.at && Math.hypot(P.x - d.at[0], P.z - d.at[1]) > d.r))) { s.flags[d.flag] = true; any = true; } if (any) g.refresh(); }
  start(h) {
    const g = this.g, s = g.state; s.flags['hn_' + h.id] = true; this.cool = 28; let at = g.t; const add = f => this.queue.push({ at, f }); const say = (t, who) => { g.ui.caption(t); if (who) g.audio.speak(t, who === 'mara' ? { pitch: 1.1, rate: 0.95 } : { pitch: 0.92, rate: 0.82 }, who); };
    for (const d of h.do) {
      if (d.flag) s.flags[d.flag] = true; else if (g.fast) continue; else if (d.wait) at += d.wait; else if (d.cap) add(() => say(d.cap, d.as)); else if (d.figure) add(() => this.figure(...d.figure));
      else if (d.sfx) add(() => { const [n, a] = d.sfx; if (!a) return g.sfx(n); const [x, z] = spot(h.zone, a); g.sfxAt(n, x, 1.2, z); });
      else if (d.last) { const q = [...s.log].reverse().find(l => l.q && !l.q.startsWith('['))?.q || 'I\'m looking for someone.'; add(() => say(`${d.last}"${q.replace(/["“”]/g, '\'').slice(0, 110)}"`, 'tape')); }
    }
  }

  // ---- The figure: gone if you go near it, or look away --------------------------
  figure(x, z) { if (this.fig) return; const g = this.g, m = this.body ||= makePerson({ model: 'watcher' }); m.position.set(x, g.world.ground(x, z), z); m.rotation.y = Math.atan2(g.player.pos.x - x, g.player.pos.z - z); g.scene.add(m); this.fig = { m, seen: 0, t: 0 }; }
  dismiss() { if (this.fig) this.g.scene.remove(this.fig.m); this.fig = null; }
  shade(dt) { const F = this.fig; if (!F) return; const g = this.g, P = g.player.pos, d = F.m.position.distanceTo(P), view = this.inView(F.m.position, 0.8); F.t += dt; if (view && d < 70) F.seen += dt; F.m.visible = g.world.zone === 'world'; F.m.userData.lookAt(g.head); F.m.userData.far = false; F.m.userData.tick(dt, 0); if (g.world.zone !== 'world' || d < 17 || d > 95 || F.t > 90 || (F.seen > 1.2 && !view)) this.dismiss(); }
  inView(q, k) { const c = this.g.cam, f = c.getWorldDirection(this.f ||= V()), dx = q.x - c.position.x, dz = q.z - c.position.z, l = Math.hypot(dx, dz) || 1, fl = Math.hypot(f.x, f.z) || 1; return (dx * f.x + dz * f.z) / (l * fl) > k; }

  // ---- People watch you until you look at them ------------------------------------
  stares(dt) {
    const g = this.g; if (g.fast) return; const one = (n, m, walk) => {
      const d = Math.hypot(m.position.x - g.player.pos.x, m.position.z - g.player.pos.z); n.away = Math.max(0, (n.away || 0) - dt); if (walk || d < 7.5 || d > 26 || g.talkTo) { n.stare = false; n.turn = null; return; }
      const to = Math.atan2(g.player.pos.x - m.position.x, g.player.pos.z - m.position.z); if (!this.inView(m.position, 0.72)) { n.caught = 0; if (!n.away) { n.stare = true; n.turn = to; } } else if (n.stare && (n.caught = (n.caught || 0) + dt) > 0.5) { n.stare = false; n.away = 7; n.turn = to + (Math.random() < 0.5 ? 1.8 : -1.8); }
      if (n.turn != null) m.rotation.y += wrap(n.turn - m.rotation.y) * Math.min(1, dt * 4.5);
    };
    for (const id of ['mara', 'elias', 'rowan', 'silas']) { const n = g.npcs[id]; if (n && n.zone === g.world.zone) one(n, n.mesh, n.walk); } if (g.world.zone === 'world') for (const v of g.villagers) if (!v.home) { one(v, v.mesh, v.walk || v.flee > 0); v.mesh.userData.lookAt(v.stare ? g.head : null); }
  }

  // ---- Prints beside your own ------------------------------------------------------
  /** Called as the player changes place, before it happens. */
  moved(from, to) {
    const g = this.g, s = g.state; if (from === 'world' && to !== 'world') { this.inside = { zone: to, path: this.crumbs }; this.crumbs = []; return; } if (to !== 'world') return; const I = this.inside; this.inside = null; this.crumbs = []; const c = FOLLOWED.zones[from], k = (s.prints ||= []).length;
    if (g.fast || !I || I.zone !== from || !c || !met(c, s) || s.flags['fol_' + from] || k >= FOLLOWED.stop.length || I.path.length < 12) return; const e = I.path.at(-1); const path = I.path.filter(([x, z]) => Math.hypot(x - e[0], z - e[1]) >= FOLLOWED.stop[k]); if (path.length < 8) return; s.flags['fol_' + from] = true;
    const t = path.map(([x, z], i) => { const [a, b] = path[Math.min(path.length - 1, i + 1)], [u, q] = path[Math.max(0, i - 1)], A = Math.atan2(a - u, b - q); return [x + Math.cos(A) * 0.55, z - Math.sin(A) * 0.55, A]; }); const [lx, lz] = t.at(-1), A = Math.atan2(e[0] - lx, e[1] - lz); t.push([lx, lz, A], [lx, lz, A]); s.prints.push(t.slice(-46).map(r => r.map(n => +n.toFixed(2)))); this.lay();
  }
  /** Something to look at where the prints stop. */
  offers() { return this.g.world.zone === 'world' && !this.g.fast ? (this.ends || []).map(([x, z], i) => ({ x, z, it: { id: 'prints_' + i, zone: 'world', prop: 'none', label: 'Look at the prints', keep: true, do: [{ say: FOLLOWED.say[i] }] } })) : []; }

  // ---- The lookout ------------------------------------------------------------------
  /** Takes a real photograph of the player, from the window of a house they think is empty. */
  watch() {
    const g = this.g, s = g.state, w = g.world, P = g.player.pos, L = LOOKOUT; if (g.fast || s.flags.watched || s.ch > 2 || w.zone !== 'world' || this.dark || w.skyName === 'fog' || g.shot || g.photo || !g.player.mesh.visible || Math.hypot(P.x - L.on[0], P.z - L.on[1]) > L.r) return;
    const a = V().set(L.from[0], w.ground(...L.from) + L.up, L.from[1]), b = P.clone().setY(P.y + 1), d = a.distanceTo(b); for (let i = 2; i < d - 1; i += 0.5) { const q = a.clone().lerp(b, i / d); if (w.solid(q.x, q.y, q.z)) return; }
    s.flags.watched = true; const N = 320, r = g.renderer, cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(2.1 / d)), 1, 0.5, 400); cam.position.copy(a); cam.lookAt(b); const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType }), was = r.getRenderTarget(), px = new Float32Array(N * N * 4); r.setRenderTarget(rt); r.clear(); r.render(g.scene, cam); r.setRenderTarget(was); r.readRenderTargetPixels(rt, 0, 0, N, N, px); rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const f = ((N - 1 - j) * N + i) * 4, o = (j * N + i) * 4, h = Math.random() * 14 - 7, e = 1 - 0.55 * Math.hypot(i / N - 0.5, j / N - 0.5) ** 1.5; [1.04, 0.98, 0.84].forEach((k, q) => { const l = Math.max(0, px[f + q]); im.data[o + q] = (24 + 205 * Math.min(1, (l / (1 + l * 0.35)) ** 0.4545)) * k * e + h; }); im.data[o + 3] = 255; } x.putImageData(im, 0, 0); store.set('watched', c.toDataURL('image/jpeg', 0.82));
  }
  picture() { const u = store.get('watched'); return this.g.state.flags.watched && typeof u === 'string' && u.startsWith('data:image/jpeg;base64,') ? u : null; }
  notes() { return NOTEBOOK.filter(([c]) => met(c, this.g.state)).map(l => l[1]); }
}
