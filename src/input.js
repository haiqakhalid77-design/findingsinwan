// Gamepad, touch and assists. All feed the same key names and look angles as the keyboard and mouse.
import { Gyro, Touch, isTouch } from './ui/touch.js';
/** Every controller action, with its button on a standard pad. Players can move them in Settings. */
export const ACTIONS = [['Space', 'Jump', 0], ['crouch', 'Crouch', 1], ['KeyE', 'Interact', 2], ['KeyQ', 'Scan', 3], ['KeyF', 'Flashlight', 4], ['KeyT', 'Use tool', 5], ['run', 'Run', 6], ['hit', 'Strike', 7], ['KeyI', 'Inventory', 8], ['pause', 'Pause', 9], ['KeyH', 'Hint', 12], ['KeyM', 'Map', 13], ['BracketLeft', 'Previous tool', 14], ['BracketRight', 'Next tool', 15]];
export const BUTTONS = ['A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle', 'Left bumper', 'Right bumper', 'Left trigger', 'Right trigger', 'View / Share', 'Menu / Options', 'Left stick', 'Right stick', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'];
export class Input {
  constructor(g) { this.g = g; this.ax = 0; this.az = 0; this.was = {}; this.crouch = false; this.run = false; this.gyro = new Gyro(g); if (isTouch()) this.touch(); else addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.touch(); }, { capture: true }); }
  /** Built once, when the first finger lands if the device didn't say it had a touch screen. */
  touch() { if (this.pads) return; this.pads = new Touch(this); this.g.applySettings(); this.g.ui.objectives(); }
  button(a) { const m = this.g.settings.pad?.[a]; return Number.isInteger(m) ? m : ACTIONS.find(x => x[0] === a)[2]; }
  /** Soft lock and generous reach: on by default for thumbs, off for a mouse. */
  get assist() { return this.g.settings.assist ?? !!(this.pads || this.padOn); }
  /** Call once per frame. */
  poll(dt) {
    const g = this.g, p = [...(navigator.getGamepads?.() || [])].find(Boolean); this.padOn = !!p; if (!this.stick) { this.ax = 0; this.az = 0; } if (p) this.controller(p, dt); else this.padRun = false; this.pads?.tick(dt); this.aim(dt);
  }
  controller(p, dt) {
    const g = this.g; const dz = v => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82), b = i => !!p.buttons[i]?.pressed, now = p.buttons.map(x => x.pressed), hit = i => now[i] && !this.was[i]; const done = () => { this.was = now; };
    if (this.capture) { const i = now.findIndex((x, i) => x && !this.was[i]); if (i >= 0) { const f = this.capture; this.capture = null; f(i); } return done(); }
    if (g.ui.open) { for (const [i, d] of [[12, -1], [13, 1], [14, -1], [15, 1]]) if (hit(i)) this.focus(d); if (hit(0) || hit(2)) (document.activeElement?.closest?.('#ui') ? document.activeElement : [...document.querySelectorAll('#ui button')].at(-1))?.click(); if (hit(1)) dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape' })); return done(); }
    if (!this.stick) { this.ax = dz(p.axes[0] || 0); this.az = -dz(p.axes[1] || 0); } const lx = dz(p.axes[2] || 0), ly = dz(p.axes[3] || 0); this.padLook = !!(lx || ly); g.player.turn(lx * dt * 1150, ly * dt * 800); for (const [a] of ACTIONS) { const i = this.button(a); if (a === 'Space') { if (b(i) || this.padJump) g.keys.Space = b(i); this.padJump = b(i); } else if (a === 'run') this.padRun = b(i) || b(10); else if (hit(i)) { if (a === 'crouch') this.crouch = !this.crouch; else if (a === 'hit') { if (!g.locked) g.player.attack(); } else if (a === 'pause') g.ui.pause(); else g.press(a); } } done();
  }
  /** Soft lock-on: the nearest thing that means you harm. The view leans toward it unless you are steering the camera yourself. */
  aim(dt) {
    const g = this.g; this.target = null; if (!this.assist || g.locked) return; const P = g.player.pos; let bd = 13; for (const e of g.enemies) { if (e.zone !== g.world.zone || e.down || e.state === 'idle') continue; const d = Math.hypot(e.pos.x - P.x, e.pos.z - P.z); if (d < bd && Math.abs(e.pos.y - P.y) < 3) { bd = d; this.target = e; } }
    const t = this.target; if (!t || this.pads?.look || this.padLook) return; const a = Math.atan2(t.pos.x - P.x, t.pos.z - P.z) - g.player.yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(d) > 0.14) g.player.yaw += d * Math.min(1, dt * 2.4);
  }
  focus(d) { const top = [...document.querySelectorAll('#ui [role=dialog], #ui .menu')].at(-1); if (!top) return; const l = [...top.querySelectorAll('button:not(:disabled),input,select')].filter(e => e.offsetParent); const i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length]?.focus(); }
}
