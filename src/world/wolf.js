import * as THREE from 'three';
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export function makeWolf() {
  const g = new THREE.Group(), f = M(0x3a3d42), legs = [];
  g.add(mesh(box(0.42, 0.45, 1.1), f, 0, 0.75), mesh(box(0.34, 0.34, 0.4), f, 0, 0.95, 0.7), mesh(box(0.18, 0.16, 0.3), f, 0, 0.88, 0.98));
  const tail = mesh(box(0.12, 0.12, 0.55), f, 0, 0.85, -0.75); tail.rotation.x = 0.5; g.add(tail);
  for (const s of [-1, 1]) { g.add(mesh(new THREE.ConeGeometry(0.07, 0.18, 4), f, s * 0.11, 1.19, 0.62), mesh(box(0.04, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0xe9c46a }), s * 0.09, 0.99, 0.91)); for (const z of [-0.4, 0.4]) { const p = new THREE.Group(); p.position.set(s * 0.15, 0.6, z); p.add(mesh(box(0.11, 0.6, 0.12), f, 0, -0.3)); legs.push(p); g.add(p); } }
  let t = 0; g.userData = { swing() { t += 1; }, tick(dt, v = 0) { t += dt * (2 + v * 1.8); legs.forEach((l, i) => { l.rotation.x = v > 0.2 ? Math.sin(t + (i % 3 ? Math.PI : 0)) * 0.6 : 0; }); } };
  return g;
}
