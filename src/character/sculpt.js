// A small sculpting kit: smooth-blended volumes turned into a mesh with surface nets.
import * as THREE from 'three';

const len = Math.hypot; const mix = (a, b, t) => a + (b - a) * t; export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v); export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export class Clay {
  constructor() { this.p = []; this.disp = null; }
  push(f, c, r, k, sub) { this.p.push({ f, c, r: r + k, k, sub }); return this; }
  ball(c, r, k = 0.02, sub) { return this.push((x, y, z) => len(x - c[0], y - c[1], z - c[2]) - r, c, r, k, sub); }
  egg(c, r, k = 0.02, sub) { const [a, b, d] = r; return this.push((x, y, z) => { const X = x - c[0], Y = y - c[1], Z = z - c[2]; const k0 = len(X / a, Y / b, Z / d), k1 = len(X / (a * a), Y / (b * b), Z / (d * d)); return k1 < 1e-6 ? -Math.min(a, b, d) : k0 * (k0 - 1) / k1; }, c, Math.max(a, b, d), k, sub); }
  /** Tapered limb. `flat` squashes depth: 1.4 means 40% thinner front to back. */
  limb(a, b, ra, rb, k = 0.02, flat = 1, sub) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz || 1e-9; return this.push((x, y, z) => { const t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / bb); return (len(x - a[0] - bx * t, y - a[1] - by * t, (z - a[2] - bz * t) * flat) - mix(ra, rb, t)) / Math.max(1, flat * 0.8); }, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.sqrt(bb) / 2 + Math.max(ra, rb), k, sub); }
  box(c, h, r = 0.01, k = 0.006, rot = 0, sub) { const cs = Math.cos(rot), sn = Math.sin(rot); return this.push((x, y, z) => { const X0 = x - c[0], Z0 = z - c[2]; const X = Math.abs(X0 * cs - Z0 * sn) - h[0] + r, Y = Math.abs(y - c[1]) - h[1] + r, Z = Math.abs(X0 * sn + Z0 * cs) - h[2] + r; return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; }, c, len(...h), k, sub); }
  ring(c, R, r, k = 0.012, flat = 1, tilt = 0, sub) { return this.push((x, y, z) => { const X = x - c[0], Z = (z - c[2]) * flat, Y = y - c[1] - (z - c[2]) * tilt; return len(len(X, Z) - R, Y) - r; }, c, R + r, k, sub); }
  cut(fn, c, r, k = 0.008) { return this.push(fn, c, r, k, true); }
  mirror(f) { f(this, 1); f(this, -1); return this; }
}
function evaluate(list, x, y, z) { let d = 1; for (let i = 0; i < list.length; i++) { const q = list[i], e = q.f(x, y, z); if (q.sub) { const h = clamp(0.5 - 0.5 * (d + e) / q.k); d = mix(d, -e, h) + q.k * h * (1 - h); } else { const h = clamp(0.5 + 0.5 * (d - e) / q.k); d = mix(d, e, h) - q.k * h * (1 - h); } } return d; }

/** Turns clay into triangles. h is the sample spacing in metres. */
export function mesh(clay, h) {
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const q of clay.p) if (!q.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.c[i] - q.r); hi[i] = Math.max(hi[i], q.c[i] + q.r); } const B = 8, n = lo.map((l, i) => Math.ceil((hi[i] - l) / h / B + 0.5) * B + 1); lo.forEach((_, i) => { lo[i] -= h * 1.5; }); const [nx, ny, nz] = n, sx = 1, sy = nx, sz = nx * ny; const v = new Float32Array(nx * ny * nz).fill(1), act = []; const br = B * h * 0.87;
  for (let bz = 0; bz < nz - 1; bz += B) for (let by = 0; by < ny - 1; by += B) for (let bx = 0; bx < nx - 1; bx += B) {
    const cx = lo[0] + (bx + B / 2) * h, cy = lo[1] + (by + B / 2) * h, cz = lo[2] + (bz + B / 2) * h; const l = clay.p.filter(q => len(cx - q.c[0], cy - q.c[1], cz - q.c[2]) < q.r + br); if (!l.some(q => !q.sub)) continue; const d0 = evaluate(l, cx, cy, cz); const fill = d0 < -br * 1.6; if (d0 > br * 2.2) continue; if (!fill) act.push([bx, by, bz]);
    for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const o = bx + i + (by + j) * sy + (bz + k) * sz; if (fill) { v[o] = -1; continue; } if (v[o] !== 1) continue; const x = lo[0] + (bx + i) * h, y = lo[1] + (by + j) * h, z = lo[2] + (bz + k) * h; const e = evaluate(l, x, y, z); v[o] = (clay.disp && Math.abs(e) < 0.03 ? e + clay.disp(x, y, z) : e) || 1e-9; }
  }
  const id = new Map(), pos = [], idx = []; const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], O = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  for (const [bx, by, bz] of act) for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const X = bx + i, Y = by + j, Z = bz + k, o = X + Y * sy + Z * sz; let m = 0; for (let c = 0; c < 8; c++) if (v[o + O[c]] < 0) m |= 1 << c; if (!m || m === 255) continue; let px = 0, py = 0, pz = 0, q = 0; for (const [a, b] of E) if ((m >> a & 1) !== (m >> b & 1)) { const va = v[o + O[a]], t = va / (va - v[o + O[b]]); px += mix(a & 1, b & 1, t); py += mix(a >> 1 & 1, b >> 1 & 1, t); pz += mix(a >> 2 & 1, b >> 2 & 1, t); q++; } id.set(o, pos.length / 3); pos.push(lo[0] + (X + px / q) * h, lo[1] + (Y + py / q) * h, lo[2] + (Z + pz / q) * h); }
  const quad = (o, u, w, flip) => { const a = id.get(o), b = id.get(o - u), c = id.get(o - u - w), d = id.get(o - w); if (a === undefined || b === undefined || c === undefined || d === undefined) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (const o of id.keys()) { const s = v[o] < 0; if (s !== v[o + sx] < 0) quad(o, sy, sz, !s); if (s !== v[o + sy] < 0) quad(o, sz, sx, !s); if (s !== v[o + sz] < 0) quad(o, sx, sy, !s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function paintBy(g, fn) { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
