// Physical reachability, using the real world colliders and the real player controller.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { World } from '../src/world/world.js';
import { Player } from '../src/player.js';
import { fresh } from '../src/core/state.js';
import { PLACES, INTERIORS, ZONE_ORIGIN, T, anchor } from '../src/story/places.js';
import { INTERACTABLES, EXITS, SPOTS, TRIGGERS } from '../src/story/interactables.js';
import { CHAPTERS } from '../src/story/chapters.js';
import { VILLAGERS } from '../src/story/dialogue.js';
import { riverX } from '../src/world/terrain.js';

const scene = new THREE.Scene(); const world = new World(scene);
const g = { scene, world, state: fresh(), enemies: [], ui: {}, locked: false, sfx() {}, faint() { throw new Error('died'); } };
const p = new Player(g);
const drive = (x, z, face, secs, keys) => { p.put(x, z, face); return hold(secs, keys); };
const hold = (secs, keys, until) => { for (let t = 0; t < secs; t += 1 / 60) { g.state.hp = 100; p.update(1 / 60, typeof keys === 'function' ? keys(p) : keys, false); world.update(1 / 60, t, p.pos); if (until?.(p)) return true; } return false; };

function flood(starts, step, lim) {
  const seen = new Set(), q = starts.map(([x, z]) => [Math.round(x / step), Math.round(z / step)]); q.forEach(a => seen.add(a + ''));
  while (q.length) { const [i, j] = q.pop(); const x = i * step, z = j * step, y = p.floor(x, z, world.ground(x, z) + 0.2);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (seen.has(k)) continue; const nx = x + a * step, nz = z + b * step; if (!lim(nx, nz)) continue; const gy = world.ground(nx, nz); if (gy - world.ground(x, z) > step * 1.3) continue; p.pos.set(nx, p.floor(nx, nz, y), nz); if (p.hits(nx, nz)) continue; seen.add(k); q.push([i + a, j + b]); } }
  return (x, z, r = 2.2) => { const n = Math.ceil(r / step); const ci = Math.round(x / step), cj = Math.round(z / step); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.hypot(a * step, b * step) <= r && seen.has((ci + a) + ',' + (cj + b))) return true; return false; };
}

test('everything outdoors can be walked to (either side of the river)', () => {
  world.setZone('world'); const reach = flood([PLACES.road, PLACES.forest], 0.8, (x, z) => Math.abs(x) < 311 && Math.abs(z) < 311 && Math.abs(x - riverX(z)) > 9);
  const bad = []; const chk = (n, x, z, r) => { if (!reach(x, z, r)) bad.push(`${n} at ${x.toFixed(0)},${z.toFixed(0)}`); };
  for (const it of INTERACTABLES) if (it.zone === 'world' && it.id !== 't4') chk(it.id, it.at[0] + (it.off?.[0] || 0), it.at[1] + (it.off?.[1] || 0));
  for (const k in EXITS) { chk('exit ' + k, ...EXITS[k], 0.8); p.put(...EXITS[k]); if (p.hits(...EXITS[k])) bad.push('exit inside a wall: ' + k); }
  for (const n in SPOTS) for (const [, z, a] of SPOTS[n]) if (z === 'world') chk(n, ...a); VILLAGERS.forEach(v => chk(v.name, ...v.at)); TRIGGERS.filter(t => t[0] === 'world').forEach(t => chk(t.at(-2), t[1], t[2], t[3]));
  for (const c of CHAPTERS) if (c.start[0] === 'world') chk('start ' + c.n, ...(EXITS[c.start[1]] || PLACES[c.start[1]]), 0.9);
  assert.deepEqual(bad, []);
});
test('everything indoors can be walked to once doors are open', () => {
  world.doors.forEach(d => { d.col.on = false; }); const bad = [];
  for (const z in INTERIORS) { if (z === 'cave') continue; world.setZone(z); const [ox, oz] = ZONE_ORIGIN[z]; const at = anchor(z, '@'); const reach = flood([at], 0.4, (x, zz) => x > ox - 3 && x < ox + 60 && zz > oz - 3 && zz < oz + 45 && world.tile(x, zz) !== '_');
    p.put(...at); if (p.hits(...at)) bad.push(z + ' entry blocked'); for (const it of INTERACTABLES) if (it.zone === z) { const [x, , zz] = world.posOf(it); if (!reach(x, zz)) bad.push(`${z}:${it.id}`); } for (const n in SPOTS) for (const [, zz, a] of SPOTS[n]) if (zz === z && !reach(...anchor(z, a), 2.5)) bad.push(n);
    const m = INTERIORS[z].map; assert.ok(!reach(ox - 2.5, oz + 5, 0.5) && !reach(ox + m[0].length * T + 1, oz + 5, 0.5), z + ' leaks'); }
  world.doors.forEach(d => { d.col.on = true; }); assert.deepEqual(bad, []);
});
test('the bridge can be jumped both ways at a run, and not walked', () => {
  world.setZone('world'); const jump = (dir, gap) => q => ({ KeyW: 1, ShiftLeft: 1, Space: dir < 0 ? q.pos.x < gap : q.pos.x > gap });
  drive(-58, -8, -Math.PI / 2, 4, jump(-1, -69.8)); assert.ok(p.pos.x < -78, 'west ' + p.pos.x); drive(-88, -8, Math.PI / 2, 4, jump(1, -76)); assert.ok(p.pos.x > -68, 'east ' + p.pos.x);
  g.state.flags.swam = false; drive(-58, -8, -Math.PI / 2, 4.5, { KeyW: 1 }); assert.ok(g.state.flags.swam && p.pos.y < 4, 'falls in rather than walking across');
  let dry = false; hold(14, { KeyW: 1 }, q => (dry = !q.swim && q.pos.y > 3)); assert.ok(dry && p.pos.x < -78, `swims to the far bank: ${p.pos.x.toFixed(1)},${p.pos.y.toFixed(1)}`);
});
test('the cave: chasm can be crossed there and back, and falling is survivable', () => {
  world.setZone('cave'); world.doors.forEach(d => { d.col.on = false; }); const [ox, oz] = ZONE_ORIGIN.cave; const X = c => ox + c * T, Z = r => oz + r * T;
  // Which tiles can be reached by walking and by running jumps of up to two tiles in a straight line?
  const m = INTERIORS.cave.map, ok = c => c && !'#_'.includes(c); const seen = new Set(); const q = [[1, 1]]; const hops = [];
  while (q.length) { const [i, j] = q.pop(); const k = i + ',' + j; if (seen.has(k)) continue; seen.add(k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (ok(m[j + b]?.[i + a])) q.push([i + a, j + b]); else if (m[j + b]?.[i + a] === '_' && m[j + 2 * b]?.[i + 2 * a] === '_' && ok(m[j + 3 * b]?.[i + 3 * a])) { q.push([i + 3 * a, j + 3 * b]); hops.push([i, j, a, b, 3]); } else if (m[j + b]?.[i + a] === '_' && ok(m[j + 2 * b]?.[i + 2 * a])) { q.push([i + 2 * a, j + 2 * b]); hops.push([i, j, a, b, 2]); } } }
  m.forEach((r, j) => [...r].forEach((c, i) => { if (/[a-z@1-9]/.test(c)) assert.ok(seen.has(i + ',' + j), 'cave:' + c); }));
  assert.ok(hops.length); for (const [i, j, a, b, n] of hops) { p.put(X(i) - a * 1.0, Z(j) - b * 1.0, Math.atan2(a, b)); const along = () => (p.pos.x - X(i)) * a + (p.pos.z - Z(j)) * b; const done = hold(3, () => ({ KeyW: 1, ShiftLeft: 1, Space: along() > 1.0 }), () => p.grounded && along() > n * T - 1.3 && p.pos.y > -0.1); assert.ok(done, `hop from ${i},${j} by ${a},${b}`); }
  p.put(X(3), Z(5), Math.PI / 2); g.state.hp = 100; const start = p.pos.clone(); hold(2.2, { KeyW: 1 }); assert.ok(p.pos.y > -5 && g.state.hp > 0 && p.pos.distanceTo(start) < 30); world.doors.forEach(d => { d.col.on = true; });
});
test('the bell tower can be climbed to the loft', () => { world.setZone('world'); const [x, z] = PLACES.monastery; p.put(x + 17, z + 8, Math.PI); const up = hold(6, q => ({ KeyW: q.pos.z > z + 2.6 })); void up; const it = world.props.get('t4'); assert.ok(p.pos.y > it.y - 1.2 && Math.hypot(p.pos.x - it.x, p.pos.z - it.z) < 2.7, `${p.pos.y} vs ${it.y}`); });
test('crumbling floor holds a runner and drops a loiterer', () => {
  world.setZone('arch'); world.crumble.clear(); const [ox, oz] = ZONE_ORIGIN.arch; p.put(ox + 4 * T, oz + 3 * T, Math.PI / 2); hold(0.95, { KeyW: 1, ShiftLeft: 1 }); assert.ok(p.pos.x > ox + 6.4 * T && p.pos.y > -0.1, 'runner crosses');
  world.crumble.clear(); p.put(ox + 4 * T, oz + 3 * T, Math.PI / 2); hold(0.45, { KeyW: 1 }); let fell = false; hold(2.5, {}, q => { fell ||= q.pos.y < -1; return false; }); assert.ok(fell); assert.ok(p.pos.y > -0.1, 'returned to safety');
});
test('echoes walk through open space, move as authored, and stay anonymous', async () => {
  const { ECHOES } = await import('../src/story/echoes.js'); const { Echo } = await import('../src/fx/echo.js');
  const { ECHO_LOOK } = await import('../src/character/person.js'); assert.equal(ECHO_LOOK.model, 'echo', 'never one of the player models')
  for (const e of ECHOES) for (const id of e.after) { const q = world.props.get(id), z = q.it.zone; world.setZone(z); const echo = new Echo(scene, world, e, [q.x, q.y, q.z], z); let n = 0;
    do { const b = echo.body.position, x = q.x + b.x, zz = q.z + b.z; assert.ok(!world.solid(x, world.ground(x, zz) + 1.3, zz) || e.act === 'sit', `${e.id} in a wall at ${b.x.toFixed(1)},${b.z.toFixed(1)}`); if (z !== 'world') assert.ok(!'_#'.includes(world.tile(x, zz)), e.id + ' off the floor'); } while (echo.update(0.05) && n++ < 900);
    assert.ok(n < 900, 'never ends'); const end = e.path.at(-1); assert.ok(Math.hypot(echo.body.position.x - end[0], echo.body.position.z - end[1]) < 0.05, e.id + ' did not arrive'); echo.remove(); }
});
test('no clue is buried in a wall or in the ground', () => {
  const bad = []; world.props.forEach(q => { if (q.col) q.col.on = false; }); for (const q of world.props.values()) { if (['none', 'door', 'exit', 'mirror', 'mirrorcloth', 'stonedoor', 'panel'].includes(q.it.prop)) continue; world.setZone(q.it.zone); const y = q.y + ({ symbol: 1.5, tape: 0.5, small: 0.6, hatch: 0.2, tracks: 0.2, gate: 0.5 }[q.it.prop] ?? 1); if (world.solid(q.x, y, q.z)) bad.push(q.it.id); } world.props.forEach(q => { if (q.col) q.col.on = true; }); assert.deepEqual(bad, []);
});
test('crates can be pushed and pulled, stop at walls, and the school crate can reach its plate', () => {
  world.setZone('school'); const c = world.crates.find(q => q.zone === 'school'), [px, pz] = anchor('school', 'p'), size = 0.3; const free = (x, z) => { c.col.on = false; const h = c.s / 2 - 0.03; let ok = true; for (const [a, b] of [[-h, -h], [h, -h], [-h, h], [h, h], [0, 0]]) if (world.solid(x + a, 0.4, z + b)) ok = false; c.col.on = true; return ok; }; const q = [[0, 0]], seen = new Set(['0,0']); let hit = false; while (q.length && !hit) { const [i, j] = q.shift(), x = c.home[0] + i * size, z = c.home[1] + j * size; if (Math.hypot(x - px, z - pz) < 0.75) hit = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (!seen.has(k) && Math.abs(i + a) < 60 && Math.abs(j + b) < 40 && free(c.home[0] + (i + a) * size, c.home[1] + (j + b) * size)) { seen.add(k); q.push([i + a, j + b]); } } } assert.ok(hit, 'crate cannot reach the plate');
  const x0 = c.x; p.put(c.x - 1.05, c.z, Math.PI / 2); p.grab = c; hold(0.6, { KeyW: 1 }); const pushed = c.x - x0; assert.ok(Math.abs(pushed) > 0.3, 'push ' + pushed); hold(0.6, { KeyS: 1 }); assert.ok(Math.abs(c.x - x0) < Math.abs(pushed), 'pull'); hold(12, { KeyW: 1 }); assert.ok(!world.solid(c.x, 0.4, c.z) || c.col.on); p.release(); world.moveCrate(c, ...c.home);
});
test('nobody stands in the way of a door', async () => { const bad = []; for (const n in SPOTS) for (const [, z, a] of SPOTS[n]) { const [x, zz] = typeof a === 'string' ? anchor(z, a) : a; for (const q of world.props.values()) if (q.it.zone === z && ['door', 'exit', 'hatch'].includes(q.it.prop) && Math.hypot(q.x - x, q.z - zz) < 2) bad.push(`${n} at ${q.it.id}`); } assert.deepEqual(bad, []); });
test('people are solid: nobody can be walked, run or jumped through, and nobody blocks a room', () => {
  world.setZone('world'); const [cx, cz] = [110, -60], o = { pos: new THREE.Vector3(cx, world.ground(cx, cz), cz), r: 0.72, who: 'npc' }; g.people = () => [o];
  for (const [off, keys] of [[0, { KeyW: 1 }], [0, { KeyW: 1, ShiftLeft: 1 }], [0.3, { KeyW: 1, ShiftLeft: 1 }], [0, { KeyW: 1, ShiftLeft: 1, Space: 1 }]]) { let min = 9; p.put(cx + off, cz - 5, 0); for (let i = 0; i < 120; i++) { p.update(1 / 60, keys, false); if (Math.abs(p.pos.y - o.pos.y) < 1.4) min = Math.min(min, Math.hypot(p.pos.x - cx, p.pos.z - cz)); } assert.ok(min > 0.68, `got ${min.toFixed(2)} from them`); if (off) assert.ok(p.pos.z > cz + 1, 'slides past'); }
  p.put(cx, cz, 0); for (let i = 0; i < 60; i++) p.update(1 / 60, {}, false); assert.ok(Math.hypot(p.pos.x - cx, p.pos.z - cz) > 0.68, 'starting inside someone frees you');
  world.doors.forEach(d => { d.col.on = false; }); const bad = [], hits = p.hits; for (const n in SPOTS) for (const [, z, a] of SPOTS[n]) { if (typeof a !== 'string') continue; world.setZone(z); const [ox, oz] = ZONE_ORIGIN[z], [nx, nz] = anchor(z, a); p.hits = (x, zz) => Math.hypot(x - nx, zz - nz) < 0.72 || hits.call(p, x, zz); const reach = flood([anchor(z, '@')], 0.3, (x, zz) => x > ox - 3 && x < ox + 60 && zz > oz - 3 && zz < oz + 45 && world.tile(x, zz) !== '_'); for (const it of INTERACTABLES) if (it.zone === z) { const [x, , zz] = world.posOf(it); if (!reach(x, zz)) bad.push(`${n} blocks ${it.id}`); } }
  p.hits = hits; world.doors.forEach(d => { d.col.on = true; }); g.people = undefined; assert.deepEqual(bad, []);
});
test('striking: enemies first, then the person in front, and never someone behind you', async () => {
  world.setZone('world'); const at = (x, z, id) => ({ pos: new THREE.Vector3(x, world.ground(x, z), z), r: 0.7, who: 'npc', id }); let got = []; g.struck = o => got.push(o.id); const go = async () => { got = []; p.cool = 0; p.put(110, -60, 0); p.attack(); await new Promise(r => setTimeout(r, 160)); return got; };
  g.people = () => [at(110, -58.8, 'front'), at(110, -61, 'behind'), at(110, -56, 'far')]; assert.deepEqual(await go(), ['front']); let foe = 0; g.enemies = [{ zone: 'world', pos: new THREE.Vector3(110, 0, -58), hit() { foe++; } }]; assert.deepEqual(await go(), []); assert.equal(foe, 1); g.enemies = []; g.people = undefined;
});
test('no object crowds a door, so the door is always what you reach for', () => {
  const bad = []; const all = [...world.props.values()]; const door = q => ['door', 'ajar'].includes(q.it.prop) || q.it.id === 'room4'; for (const d of all.filter(door)) for (const q of all) if (q !== d && q.it.zone === d.it.zone && !door(q) && Math.hypot(q.x - d.x, q.z - d.z) < 1.8) bad.push(`${q.it.id} by ${d.it.id}`); assert.deepEqual(bad, []);
});
test('a scene set outdoors never moves someone who is indoors, and a bad save is caught', () => {
  const [x, z] = anchor('inn', 'h'); assert.ok(world.stands('inn', x, z)); assert.ok(world.stands('world', 0, 20)); for (const bad of [['inn', 312, 4.8], ['inn', x, z + 200], ['house', x, z], ['world', 2000, 0], ['world', NaN, 0], ['nowhere', 0, 0]]) assert.equal(world.stands(...bad), false, bad.join(' ')); world.setZone('inn'); assert.equal(world.tile(312, 4.8), '#');
});
