import * as THREE from 'three';
import { makePerson } from './character/person.js';
import { makeAnimal } from './world/wildlife.js';
const KIND = {
  wolf: { hp: 2, speed: 7.2, dmg: 13, sight: 17, reach: 1.7, wind: 0.45, cool: 1.3 },
  scav: { hp: 3, speed: 5.4, dmg: 14, sight: 13, reach: 1.7, wind: 0.6, cool: 1.4 },
  custodian: { hp: 10, speed: 4, dmg: 27, sight: 24, reach: 2.6, wind: 0.95, cool: 1.8, scale: 1.35 },
};
export class Enemy {
  constructor(g, kind, x, z, zone = 'world', o = {}) {
    Object.assign(this, { g, kind, zone, k: KIND[kind], home: [x, z], state: o.hunt ? 'chase' : 'idle', t: Math.random() * 4, id: o.id, sleep: o.sleep }); this.hp = this.k.hp; this.mesh = kind === 'wolf' ? makeAnimal('wolf') : makePerson({ model: kind === 'custodian' ? 'custodian' : Math.random() < 0.5 ? 'scav1' : 'scav2' }); if (this.k.scale) this.mesh.scale.multiplyScalar(this.k.scale); this.pos = new THREE.Vector3(x, g.world.ground(x, z), z); this.dir = Math.random() * 6; g.scene.add(this.mesh); this.base = this.k.scale || 1;
  }
  remove() { this.g.scene.remove(this.mesh); this.dead = true; }
  hit(n) { this.hp -= n; this.state = 'chase'; this.mesh.userData.hit?.(); this.stun = this.kind === 'custodian' ? 0.12 : 0.4; this.g.sfx('hit'); if (this.hp <= 0) { this.down = this.mesh.userData.fall ? 3.2 : 1.4; this.mesh.userData.fall?.(); if (this.id) this.g.state.flags[this.id] = true; this.g.changed(); } }
  update(dt) {
    const p = this.g.player, d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z); const near = p.zone === this.zone && Math.abs(p.pos.y - this.pos.y) < 2.2; this.mesh.visible = this.zone === this.g.world.zone;
    if (this.down > 0) { this.down -= dt; if (this.mesh.userData.isPerson) this.mesh.userData.tick(dt, 0); else this.mesh.rotation.z = Math.min(1.5, this.mesh.rotation.z + dt * 5); if (this.down <= 0) this.remove(); return; }
    let v = 0; this.t -= dt; if (this.stun > 0) this.stun -= dt;
    else if (this.state === 'idle') {
      const ang = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z); const diff = Math.abs(Math.atan2(Math.sin(ang - this.dir), Math.cos(ang - this.dir))); const sight = this.k.sight * (p.crouch ? 0.4 : 1) * (this.sleep ? 0.45 : 1) * (diff < 1.1 ? 1 : 0.45); if (near && d < sight && this.clear(p.pos)) { this.state = 'chase'; this.g.sfx(this.kind === 'wolf' ? 'howl' : 'no'); }
      if (!this.sleep) { if (this.t < 0) { this.t = 3 + Math.random() * 4; const back = Math.hypot(this.pos.x - this.home[0], this.pos.z - this.home[1]) > 7; this.dir = back ? Math.atan2(this.home[0] - this.pos.x, this.home[1] - this.pos.z) : Math.random() * 6.28; } if (this.t > 2) v = 1.4; }
    } else if (this.state === 'chase') {
      this.dir = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z); if (!near && d > 6 || d > 42 || p.dead) { this.state = 'idle'; } else if (d < this.k.reach * 0.85 && near) { this.state = 'wind'; this.t = this.k.wind; if (this.kind !== 'wolf') this.mesh.userData.swing(); } else v = this.k.speed;
    } else if (this.state === 'wind') { if (this.kind === 'wolf') this.mesh.scale.y = 1 + 0.09 * Math.sin(this.t * 20); if (this.t < 0) { if (this.kind === 'wolf') this.mesh.userData.swing(); this.g.sfx('swing'); if (near && d < this.k.reach) p.damage(this.k.dmg); this.state = 'cool'; this.t = this.k.cool; } }
    else if (this.t < 0) this.state = 'chase';
    if (v) { const nx = this.pos.x + Math.sin(this.dir) * v * dt, nz = this.pos.z + Math.cos(this.dir) * v * dt; const free = (x, z) => { const y = this.g.world.ground(x, z); return !this.g.world.solid(x + Math.sign(x - this.pos.x) * 0.4, this.pos.y + 0.8, z + Math.sign(z - this.pos.z) * 0.4) && y > this.pos.y - 3 && y < this.pos.y + 1.2 && y > 0 - (this.zone === 'world' ? -1.5 : 0.1); }; if (free(nx, nz)) { this.pos.x = nx; this.pos.z = nz; } else if (free(nx, this.pos.z)) this.pos.x = nx; else if (free(this.pos.x, nz)) this.pos.z = nz; else { this.dir += 1.7; v = 0; } }
    this.pos.y += (this.g.world.ground(this.pos.x, this.pos.z) - this.pos.y) * Math.min(1, dt * 12); this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.dir; this.mesh.userData.far = d > 26; this.mesh.userData.tick(dt, v);
  }
  clear(t) { const n = 14; for (let i = 1; i < n; i++) { const k = i / n; if (this.g.world.solid(this.pos.x + (t.x - this.pos.x) * k, this.pos.y + 1.2, this.pos.z + (t.z - this.pos.z) * k)) return false; } return true; }
}
