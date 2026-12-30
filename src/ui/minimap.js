// A round, north-up map around the player, drawn on a 2D canvas. The player is the arrow in the middle.
import { PLACES, PLACE_NAMES, PATHS, INTERIORS, ZONE_ORIGIN, T, DOORS } from '../story/places.js';
import { CHAPTERS } from '../story/chapters.js';
import { met } from '../core/state.js';
import { height, riverX } from '../world/terrain.js';

const S = 640, RANGES = [55, 110]; let land = null;
/** The Frontier seen from above, painted once: shaded relief, woods, river, paths and roofs. */
function paintLand(world) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const wx = i - 320, wz = j - 320, h = height(wx, wz), sl = height(wx + 2, wz) - h + (height(wx, wz + 2) - h); const lit = Math.max(0.55, Math.min(1.35, 1 - sl * 0.22)), snow = Math.max(0, Math.min(1, (h - 23) / 9)), pine = wx < -78 ? 1 : 0; const b = [74 - pine * 22, 92 - pine * 12, 66 - pine * 8]; const o = (j * S + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = (b[k] + ([206, 214, 220][k] - b[k]) * snow) * lit; im.data[o + 3] = 255; } x.putImageData(im, 0, 0); x.translate(320, 320); x.lineCap = x.lineJoin = 'round';
  x.fillStyle = '#263c2caa'; for (const [a, b, s] of world.trees || []) { x.beginPath(); x.arc(a, b, s * 1.5, 0, 7); x.fill(); } x.strokeStyle = '#5f93a3'; x.lineWidth = 13; x.beginPath(); for (let z = -320; z <= 320; z += 8) x.lineTo(riverX(z), z); x.stroke(); x.strokeStyle = '#c4a46c'; x.lineWidth = 3.4; for (const p of PATHS) { x.beginPath(); p.forEach(k => x.lineTo(PLACES[k][0], PLACES[k][1])); x.stroke(); } x.fillStyle = '#7d3f2f'; x.strokeStyle = '#1b1512'; x.lineWidth = 0.8; for (const [a, b, w, d] of world.prints || []) { x.fillRect(a - w / 2, b - d / 2, w, d); x.strokeRect(a - w / 2, b - d / 2, w, d); } return c;
}
export function arrow(x, size, angle) { x.save(); x.rotate(angle); x.beginPath(); x.moveTo(0, -size); x.lineTo(size * 0.72, size * 0.8); x.lineTo(0, size * 0.42); x.lineTo(-size * 0.72, size * 0.8); x.closePath(); x.fillStyle = '#ffc45f'; x.strokeStyle = '#16100a'; x.lineWidth = size * 0.2; x.lineJoin = 'round'; x.stroke(); x.fill(); x.restore(); }

export class Minimap {
  constructor(g, canvas) { this.g = g; this.c = canvas; this.x = canvas.getContext('2d'); this.t = 0; }
  /** Cycles near, far and hidden. */
  cycle() { const s = this.g.settings; s.mini = ((s.mini ?? 0) + 1) % 3; this.g.applySettings(true); this.t = 0; }
  draw(dt) {
    const mode = this.g.settings.mini ?? 0; this.c.parentElement.classList.toggle('off', mode === 2); if (mode === 2 || (this.t -= dt) > 0) return; this.t = 1 / 30;
    const g = this.g, w = g.world, p = g.player, s = g.state, x = this.x, N = this.c.width, R = N / 2, inside = w.zone !== 'world', range = inside ? 15 : RANGES[mode], k = R / range; const at = (a, b) => [(a - p.pos.x) * k, (b - p.pos.z) * k];
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, N, N); x.save(); x.beginPath(); x.arc(R, R, R - 3, 0, 7); x.clip(); x.fillStyle = '#0f1b1c'; x.fillRect(0, 0, N, N); x.translate(R, R);
    if (inside) this.plan(x, w, s, at, k); else { land ||= paintLand(w); x.imageSmoothingEnabled = true; x.drawImage(land, p.pos.x + 320 - range, p.pos.z + 320 - range, range * 2, range * 2, -R, -R, N, N); if (['night', 'storm'].includes(w.skyName)) { x.fillStyle = '#0a162480'; x.fillRect(-R, -R, N, N); } }
    // Which way the camera looks. Angles: 0 is up (north), clockwise.
    const look = Math.PI - p.yaw, cone = x.createRadialGradient(0, 0, 0, 0, 0, R * 0.62); cone.addColorStop(0, '#ffe2a075'); cone.addColorStop(1, '#ffe2a000'); x.fillStyle = cone; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * 0.62, look - Math.PI / 2 - 0.5, look - Math.PI / 2 + 0.5); x.fill();
    const dot = (a, b, r, col, edge) => { let [u, v] = at(a, b); const d = Math.hypot(u, v), m = R - 14; if (d > m) { if (!edge) return; u *= m / d; v *= m / d; } x.beginPath(); x.arc(u, v, r, 0, 7); x.fillStyle = col; x.strokeStyle = '#0c1112'; x.lineWidth = 3; x.stroke(); x.fill(); };
    if (!inside) for (const n in PLACE_NAMES) if (s.places[n]) dot(PLACES[n][0], PLACES[n][1], 5, '#dfe5d2'); for (const n of Object.values(g.npcs)) if (n.zone === w.zone) dot(n.pos.x, n.pos.z, 6, '#8fd0c4'); for (const e of g.enemies) if (e.zone === w.zone && !e.down && e.state !== 'idle') dot(e.pos.x, e.pos.z, 6, '#e2553d');
    if (!inside && s.inv.compass && g.settings.guide !== false) { const o = CHAPTERS[s.ch - 1].objectives.find(o => o.where && !met(o.done, s)); if (o) dot(PLACES[o.where][0], PLACES[o.where][1], 8, '#ffb545', true); }
    arrow(x, N * 0.062, Math.PI - p.face); x.restore(); x.beginPath(); x.arc(R, R, R - 3, 0, 7); x.strokeStyle = '#cfd3bd'; x.lineWidth = 5; x.stroke(); x.font = `600 ${N * 0.085}px "Barlow Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#0f1b1c'; x.beginPath(); x.arc(R, N * 0.062, N * 0.055, 0, 7); x.fill(); x.fillStyle = '#ffc45f'; x.fillText('N', R, N * 0.066);
  }
  plan(x, w, s, at, k) { const m = INTERIORS[w.zone].map, [ox, oz] = ZONE_ORIGIN[w.zone], q = T * k + 0.6; m.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') return; const [u, v] = at(ox + i * T, oz + j * T); x.fillStyle = c === '_' ? '#05090a' : c === '=' ? '#6b5a43' : DOORS[c] && !s.flags[DOORS[c]] ? '#a8402f' : '#4a6362'; x.fillRect(u - q / 2, v - q / 2, q, q); if (c === '@') { x.fillStyle = '#dfe5d2'; x.fillRect(u - q * 0.22, v - q * 0.22, q * 0.44, q * 0.44); } })); }
}
