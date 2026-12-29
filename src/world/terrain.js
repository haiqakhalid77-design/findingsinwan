// Deterministic height field. Places are flattened, paths are graded, the river is cut last.
import { PLACES, PATHS } from '../story/places.js';
export const SIZE = 640; export const WATER = 1.4;
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z); const u = smooth(0, 1, x - xi), v = smooth(0, 1, z - zi);
  return mix(mix(hash(xi, zi), hash(xi + 1, zi), u), mix(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
const SEGS = PATHS.flatMap(p => p.slice(1).map((b, i) => [PLACES[p[i]], PLACES[b]]));
export function pathDist(x, z) {
  let best = 1e9, h = 0;
  for (const [a, b] of SEGS) {
    const dx = b[0] - a[0], dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; h = mix(a[3], b[3], t); }
  }
  return [best, h];
}
export const riverX = z => -72 + Math.sin(z * 0.02) * 6;
export function height(x, z) {
  let h = 5 + (noise(x * 0.02, z * 0.02) - 0.4) * 14 + (noise(x * 0.07, z * 0.07) - 0.5) * 3;
  h += smooth(120, 20, Math.hypot(x + 205, z + 200)) * 46 + smooth(-90, -260, z) * 22 + smooth(110, 25, Math.hypot(x - 230, z - 75)) * 16;
  h += smooth(270, 318, Math.max(Math.abs(x), Math.abs(z))) * 55 * (0.6 + noise(x * 0.04, z * 0.04));
  const [d, ph] = pathDist(x, z); h = mix(h, ph, 1 - smooth(3, 18, d));
  for (const k in PLACES) { const p = PLACES[k]; const r = Math.hypot(x - p[0], z - p[1]); if (r < p[2] + 28) h = mix(h, p[3], 1 - smooth(p[2], p[2] + 28, r)); }
  return mix(h, -2, (1 - smooth(4, 9, Math.abs(x - riverX(z)))) * smooth(312, 292, Math.abs(z)));
}
