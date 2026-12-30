// Controller mapping, tilt and soft lock-on, without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ??= () => ({ matches: false }); globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {};
const { Input, ACTIONS, BUTTONS } = await import('../src/input.js'); const { Gyro } = await import('../src/ui/touch.js');
let pads = []; Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 0, userAgent: 'test', getGamepads: () => pads }, configurable: true });
const pad = (...on) => ({ axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) })) });
const game = () => { const did = []; return { did, settings: {}, keys: {}, t: 0, locked: false, enemies: [], world: { zone: 'world' }, ui: { open: false, pause: () => did.push('pause') }, press: k => did.push(k), player: { yaw: 0, pitch: 0, pos: { x: 0, y: 0, z: 0 }, attack: () => did.push('strike'), turn(x, y) { this.yaw -= x * 0.0023; this.pitch += y * 0.0023; } } }; };

test('controller: every action has its own button, and moving one never loses another', () => {
  assert.equal(new Set(ACTIONS.map(a => a[2])).size, ACTIONS.length); ACTIONS.forEach(a => assert.ok(BUTTONS[a[2]], a[0])); const g = game(), I = new Input(g); pads = [pad(2)]; I.poll(0.016); I.poll(0.016); assert.deepEqual(g.did, ['KeyE'], 'fires once per press');
  g.settings.pad = { KeyE: 7, hit: 2 }; g.did.length = 0; pads = [pad()]; I.poll(0.016); pads = [pad(2, 7)]; I.poll(0.016); assert.deepEqual(g.did.sort(), ['KeyE', 'strike']); pads = [pad(6)]; I.poll(0.016); assert.equal(I.padRun, true); pads = []; I.poll(0.016); assert.equal(I.padRun, false);
});
test('soft lock-on: leans to the nearest threat, ignores idle ones, and is off for a mouse', () => {
  const g = game(), I = new Input(g), e = (x, z, state) => ({ zone: 'world', state, pos: { x, y: 0, z } }); g.enemies = [e(3, 0, 'idle'), e(6, 6, 'chase'), e(40, 0, 'chase')]; pads = []; I.poll(0.1); assert.equal(I.target, null); assert.equal(g.player.yaw, 0);
  g.settings.assist = true; for (let i = 0; i < 60; i++) I.poll(0.05); assert.equal(I.target, g.enemies[1]); assert.ok(Math.abs(g.player.yaw - Math.PI / 4) < 0.2); g.locked = true; I.poll(0.05); assert.equal(I.target, null);
});
test('tilt: ten degrees of phone is ten degrees of view, upright or sideways, and jumps are ignored', () => {
  const g = game(), G = new Gyro(g), at = (alpha, beta, gamma) => G.read({ alpha, beta, gamma }), ten = Math.PI / 18, near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`); at(90, 80, 0); at(80, 80, 0); near(g.player.yaw, -ten); at(80, 90, 0); near(g.player.pitch, -ten);
  G.was = null; g.player.yaw = 0; at(20, 0, -90); at(10, 0, -90); near(g.player.yaw, -ten); g.player.yaw = 0; at(200, 0, -90); assert.equal(g.player.yaw, 0); g.locked = true; at(195, 0, -90); assert.equal(g.player.yaw, 0);
});
