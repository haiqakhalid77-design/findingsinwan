// Phone and tablet controls: a stick that appears under the left thumb, camera drag everywhere else, actions in the
// right thumb's arc, and everything secondary in a drawer.
import * as THREE from 'three';
import { el } from './ui.js';
import { icon } from './inventory.js';
import { ITEMS } from '../story/items.js';

export const isTouch = () => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
const D = {
  hand: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V14c0 4-2 7-6 7s-5-2-7-6l-1-2.2a1.5 1.5 0 0 1 2.6-1.4L8 13.5', talk: 'M4 5h16v11h-9l-5 4v-4H4z', door: 'M7 3h10v18H7zM14 12h.01M4 21h16',
  fist: 'M6 10a2 2 0 0 1 2-2h8a3 3 0 0 1 3 3v3a5 5 0 0 1-5 5h-4a4 4 0 0 1-4-4zM9.5 8v4M12.7 8v4M15.9 8.4V12M6 13.5h5', jump: 'M12 20V8m-5 5 5-5 5 5M6 3.8h12', duck: 'M12 4v12m-5-5 5 5 5-5M6 20.2h12',
  scan: 'M12 12h.01M8.7 8.7a4.7 4.7 0 0 0 0 6.6M15.3 8.7a4.7 4.7 0 0 1 0 6.6M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8', more: 'M5 7h14M5 12h14M5 17h14', shut: 'M6 6l12 12M18 6 6 18', bag: 'M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2M9 14h6', case: 'M4 6h6l2 2.5h8V19H4zM8 14h8',
  map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14', board: 'M4 5h16v14H4zM8 9.2l8 1-5 5z', light: 'M8.5 3h7v4L14 10v11h-4V10L8.5 7zM8.5 7h7', swap: 'M5 9h13l-3.5-3.5M19 15H6l3.5 3.5', hint: 'M9.5 18h5M10.5 21h3M9 15a6 6 0 1 1 6 0v1H9z',
  camera: 'M4 8h4l1.5-2.5h5L16 8h4v11H4zM12 10a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', pause: 'M8.5 5v14M15.5 5v14',
};
export function glyph(n) { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'gl'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', D[n]); s.append(p); return s; }
const R = 54;   // how far the thumb travels for full tilt, in CSS pixels

export class Touch {
  constructor(input) {
    this.in = input; const g = this.g = input.g; this.full = 0; this.lookT = 9; document.documentElement.classList.add('touch');
    this.nub = el('i'); this.stick = el('.stick', {}, this.nub); this.zone = el('.stickzone', {}, this.stick); this.pad = el('.lookpad');
    const B = (n, label, down, up) => { const b = el('button.' + n, { 'aria-label': label }, glyph({ use: 'hand', hit: 'fist', tool: 'light' }[n] || n)); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); this.buzz(8); down(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => { b.classList.remove('on'); up?.(); }); b.addEventListener('click', e => { if (!e.detail) { down(); up && setTimeout(up, 120); } }); return b; };
    this.use = B('use', 'Interact', () => g.press('KeyE')); this.hit = B('hit', 'Strike', () => { if (!g.locked) g.player.attack(); }); this.duck = B('duck', 'Crouch', () => { if (!g.locked) input.crouch = !input.crouch; }); this.tool = B('tool', 'Use tool', () => g.press('KeyT'));
    this.acts = el('.acts', {}, this.use, this.hit, B('jump', 'Jump', () => { g.keys.Space = true; }, () => { g.keys.Space = false; }), this.duck, B('scan', 'Scan', () => g.press('KeyQ')), this.tool);
    const go = (n, label, f) => el('button', { onclick: () => { this.open(false); f(); } }, glyph(n), el('span', { textContent: label })); const K = c => () => g.press(c);
    this.drawer = el('.drawer.hidden', { role: 'group', 'aria-label': 'More' }, go('bag', 'Bag', K('KeyI')), go('case', 'Case file', K('KeyJ')), go('map', 'Map', K('KeyM')), go('board', 'Board', K('KeyB')), go('light', 'Light', K('KeyF')), go('swap', 'Next tool', K('BracketRight')), go('hint', 'Hint', K('KeyH')), go('camera', 'Photo', K('KeyP')), document.documentElement.requestFullscreen ? go('full', 'Full screen', () => this.fullscreen()) : '', go('pause', 'Pause', K('Escape')));
    this.more = el('button.more', { 'aria-label': 'More', 'aria-expanded': false, onclick: () => this.open(this.drawer.classList.contains('hidden')) }, glyph('more')); this.mark = el('.lockon.hidden');
    this.root = el('.touch', {}, this.pad, this.zone, this.acts, this.more, this.drawer, this.mark); g.ui.root.insertBefore(this.root, g.ui.fadeEl); if (!g.settings.coached) this.root.classList.add('coach');
    this.wire(); const vv = window.visualViewport; vv?.addEventListener('resize', () => { g.ui.root.style.bottom = Math.max(0, innerHeight - vv.height) + 'px'; if (vv.height >= innerHeight - 2) scrollTo(0, 0); });
    // Phones only share motion after a tap, so a saved choice comes back with the first one.
    const again = () => { if (g.settings.gyro) input.gyro.enable(true); }; this.root.addEventListener('pointerup', again, { once: true });
    this.root.addEventListener('contextmenu', e => e.preventDefault()); g.ui.promptEl.addEventListener('click', () => g.press('KeyE')); g.ui.miniC.addEventListener('click', () => g.press('KeyM')); g.ui.objs.addEventListener('click', e => { if (!e.target.closest('button')) g.ui.objs.classList.toggle('open'); });
  }
  open(on) { this.drawer.classList.toggle('hidden', !on); this.more.setAttribute('aria-expanded', on); this.more.replaceChildren(glyph(on ? 'shut' : 'more')); }
  buzz(ms) { if (this.g.settings.haptic !== false) try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } }
  async fullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => {}); } } catch { this.g.ui.toast('Full screen isn\'t available', 'Add the game to your home screen instead.'); } }
  coached(k) { (this.done ||= new Set()).add(k); if (this.done.size > 1 && !this.g.settings.coached) { this.g.settings.coached = true; this.root.classList.remove('coach'); this.g.applySettings(true); } }

  wire() {
    const g = this.g, I = this.in, cap = (n, e) => { try { n.setPointerCapture(e.pointerId); } catch { /* already gone */ } }; let id = null, o = [0, 0];
    const place = e => { const z = this.zone.getBoundingClientRect(), m = R + 12; o = [Math.max(z.left + m, Math.min(z.right - 8, e.clientX)), Math.max(z.top + m, Math.min(z.bottom - m, e.clientY))]; this.stick.style.left = o[0] - z.left + 'px'; this.stick.style.top = o[1] - z.top + 'px'; this.stick.classList.add('live'); };
    const move = e => { let x = (e.clientX - o[0]) / R, y = (e.clientY - o[1]) / R; const l = Math.hypot(x, y); this.tilt = l; if (l > 1) { x /= l; y /= l; } const q = l < 0.14 ? 0 : 1; I.ax = x * q; I.az = -y * q; this.nub.style.translate = `${x * 34}px ${y * 34}px`; };
    this.zone.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; cap(this.zone, e); I.stick = true; place(e); move(e); this.coached('move'); this.open(false); }); this.zone.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    this.rest = () => { id = null; I.stick = false; I.run = false; I.ax = I.az = this.tilt = this.full = 0; this.nub.style.translate = ''; this.stick.classList.remove('live', 'run'); this.stick.style.left = this.stick.style.top = ''; this.look = null; g.keys.Space = false; }; for (const k of ['pointerup', 'pointercancel']) this.zone.addEventListener(k, e => { if (e.pointerId === id) { const L = this.look; this.rest(); this.look = L; } });
    this.pad.addEventListener('pointerdown', e => { if (this.look) return; e.preventDefault(); this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; cap(this.pad, e); this.open(false); }); this.pad.addEventListener('pointermove', e => { const L = this.look; if (!L || e.pointerId !== L.id) return; if (!g.locked) { g.player.turn((e.clientX - L.x) * 2.5, (e.clientY - L.y) * 2); if (Math.abs(e.clientX - L.x) > 2) this.coached('look'); } L.x = e.clientX; L.y = e.clientY; this.lookT = 0; }); for (const k of ['pointerup', 'pointercancel']) this.pad.addEventListener(k, e => { if (this.look?.id === e.pointerId) this.look = null; });
  }
  /** Once per frame of play. */
  tick(dt) {
    const g = this.g, I = this.in, S = g.settings; if (g.locked) { if (I.stick || this.look) this.rest(); this.mark.classList.add('hidden'); return; } this.lookT += dt;
    this.full = this.tilt > 0.96 ? this.full + dt : 0; I.run = !!I.stick && (this.tilt > 1.6 || (S.autoRun !== false && this.full > 0.8)); this.stick.classList.toggle('run', I.run);
    // With no thumb on the camera, it swings round to follow where you walk.
    if (S.follow !== false && I.stick && !this.look && this.lookT > 0.7 && !I.target && I.az > -0.4) g.player.yaw -= I.ax * Math.min(1, this.tilt) * dt * 1.15;
    const t = g.aimed, k = !t ? 'hand' : t.npc || t.v ? 'talk' : ['door', 'exit', 'ajar', 'hatch'].includes(t.it?.prop) ? 'door' : 'hand'; if (k !== this.kind) { this.kind = k; this.use.replaceChildren(glyph(k)); } this.use.classList.toggle('hot', !!t || !!g.player.grab); this.duck.classList.toggle('hot', !!I.crouch); this.hit.classList.toggle('hot', !!I.target);
    const id = g.state.inv[g.state.equip] ? g.state.equip : null; if (id !== this.held) { this.held = id; this.tool.replaceChildren(id ? icon({ id }) : glyph('light')); this.tool.setAttribute('aria-label', id ? 'Use ' + ITEMS[id].name : 'No tool in hand'); this.tool.classList.toggle('none', !id); }
    const e = I.target; if (e) { const v = (this.v ||= new THREE.Vector3()).copy(e.pos); v.y += 1; v.project(g.cam); const on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; this.mark.classList.toggle('hidden', !on); if (on) this.mark.style.translate = `${(v.x + 1) / 2 * g.ui.root.clientWidth}px ${(1 - v.y) / 2 * innerHeight}px`; } else this.mark.classList.add('hidden');
  }
}

/** Turning the phone turns the view. Works from the direction the back of the phone points, so it is right in any orientation. */
export class Gyro {
  constructor(g) { this.g = g; this.on = false; this.h = e => this.read(e); }
  async enable(want) {
    if (!want) { removeEventListener('deviceorientation', this.h); this.on = false; this.was = null; return true; }
    if (typeof DeviceOrientationEvent === 'undefined') return false; try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return false; } catch { return false; } if (!this.on) addEventListener('deviceorientation', this.h); this.on = true; return true;
  }
  read(e) {
    if (e.beta === null || e.alpha === null) return; const rad = THREE.MathUtils.degToRad, q = (this.q ||= new THREE.Quaternion()).setFromEuler((this.e ||= new THREE.Euler()).set(rad(e.beta), rad(e.alpha), -rad(e.gamma), 'YXZ')); const f = (this.f ||= new THREE.Vector3()).set(0, 0, -1).applyQuaternion((this.k ||= new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)).clone().premultiply(q)); const h = Math.atan2(f.x, -f.z), p = Math.asin(Math.max(-1, Math.min(1, f.y))), w = this.was; this.was = [h, p]; if (!w || this.g.locked || Math.abs(p) > 1.3) return;
    let dh = h - w[0]; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); const dp = p - w[1]; if (Math.abs(dh) > 0.5 || Math.abs(dp) > 0.5) return; const k = (this.g.settings.gyroGain ?? 1) / 0.0023 / (this.g.settings.sens ?? 1); this.g.player.turn(dh * k, (this.g.settings.invertY ? 1 : -1) * dp * k);
  }
}
