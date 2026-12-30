import * as THREE from 'three';
import { World, ringMark } from './world/world.js';
import { makePerson, ECHO_LOOK } from './character/person.js';
import { echoMaterial } from './fx/echo.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { UI } from './ui/ui.js';
import { Audio } from './audio.js';
import { TitleScene } from './title.js';
import { Effects } from './fx/effects.js';
import { MAJOR } from './story/echoes.js';
import { fresh, met, chapterDone, completeChapter, save, read, readSettings, saveSettings, readShots, saveShots, readPhotos, savePhotos, store, evidenceCount } from './core/state.js';
import { flush } from './core/storage.js';
import { interact, applyRules, addEvidence } from './core/actions.js';
import { CHAPTERS, REVEAL, FRAGMENTS, ENDINGS, EPILOGUE } from './story/chapters.js';
import { INTERACTABLES, TRIGGERS, SPOTS, EXITS } from './story/interactables.js';
import { PLACES, INTERIORS, PLACE_NAMES, anchor } from './story/places.js';
import { NPCS } from './story/bible.js';
import { give, KIT, TOOLS, ITEMS, spend } from './story/items.js';
import { cleanLook, CAST } from './character/cast.js';
import { Input } from './input.js';
import { Haunt } from './haunt.js';
import { Wildlife } from './world/wildlife.js';
import { Survival, surfaceAt, fires } from './survival.js';
import { ACHIEVEMENTS, FAILED, FLED, MEMORIES, ROUTINE, TALK } from './story/extras.js';
import { hooks } from './core/state.js';
import { riverX } from './world/terrain.js';
import { VILLAGERS } from './story/dialogue.js';

const CEIL = { wood: 3.3, dark: 3.2, cave: 5.4, stone: 4.6, concrete: 3.2, lab: 3.8 };
export class Game {
  constructor() {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.domElement.className = 'view'; document.getElementById('stage').append(r.domElement);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, 0.1, 900); this.settings = readSettings(); this.state = fresh(); this.audio = new Audio(); this.keys = {}; this.enemies = []; this.npcs = {}; this.t = 0; this.mode = 'title'; this.busy = 0; this.aiState = 'unknown';
    this.world = new World(this.scene); this.player = new Player(this); this.ui = new UI(this); this.cineBox = null; this.temp = {};
    for (const id in NPCS) { const m = makePerson({ model: id }); m.userData.floor = (x, z) => this.world.ground(x, z); m.visible = false; this.scene.add(m); this.npcs[id] = { id, mesh: m, pos: new THREE.Vector3(), zone: null }; }
    this.villagers = VILLAGERS.map(v => { const m = makePerson({ model: v.id.slice(2) }); const [x, z] = v.at; m.position.set(x, this.world.ground(x, z), z); m.rotation.y = Math.atan2(-x, -z); this.scene.add(m); return { ...v, mesh: m, n: 0 }; });
    this.shots = readShots(); this.photos = []; this.fx3 = new Effects(this); this.applySettings(); this.listen(); this.input = new Input(this); this.life = new Wildlife(this); this.life2 = new Survival(this); this.haunt = new Haunt(this); hooks.day = () => !['night', 'storm'].includes(this.world.skyName); hooks.lamp = () => !!this.player.lampOn; hooks.night = () => ['night', 'storm'].includes(this.world.skyName); hooks.west = () => this.player.pos.x < -82.5; addEventListener('resize', () => this.size()); addEventListener('orientationchange', () => setTimeout(() => this.size(), 250)); document.addEventListener('visibilitychange', () => this.away(document.hidden)); this.size(); this.clock = performance.now(); r.setAnimationLoop(() => { const n = performance.now(); const dt = Math.min(0.05, (n - this.clock) / 1000); this.pace(n - this.clock); this.clock = n; if (!this.manual) this.frame(dt); });
  }
  get locked() { return this.mode !== 'play' || this.busy > 0 || this.ui.open; }
  size() { const w = innerWidth || 1280, h = innerHeight || 720; this.renderer.setSize(w, h, false); this.fx3?.pipe.size(); this.cam.aspect = w / h; if (!this.titleScene && !this.photo && !this.finder && !this.fx3?.lock) this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); }
  applySettings(keep) { const s = this.settings; this.audio.mix(s); this.audio.voice = !!s.voice; const R = document.documentElement; R.style.setProperty('--b', s.buttons ?? 1); R.classList.toggle('lefty', !!s.lefty); R.style.setProperty('--z', s.text ?? 1); R.classList.toggle('contrast', !!s.contrast); if (!this.titleScene && !this.photo) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } this.sharpness(); if (keep) saveSettings(s); }
  sfx(n) { this.audio.play(n); }
  sfxAt(n, x, y, z) { this.audio.playAt(n, x, y, z); }
  stepSound() { this.audio.play('step_' + surfaceAt(this.world, this.player.pos)); }
  /** A tall screen needs a taller view, or there is nothing left at the sides. */
  get fov() { const f = this.settings.fov ?? 62, a = this.cam.aspect; return a < 1 ? Math.min(92, f + (1 - a) * 36) : f; }
  get touch() { return !!this.input?.pads; }
  /** Picks a resolution the device can keep up with, a little at a time. */
  pace(ms) {
    if (!this.auto || ms > 250 || document.hidden) return; this.ms = (this.ms ?? 17) * 0.96 + ms * 0.04; this.paceT = (this.paceT || 0) + ms; if (this.paceT < 3500) return; const was = this.auto; if (this.ms > 23) { this.top = Math.max(0.6, was * 0.92); this.auto = Math.max(0.55, was * 0.84); this.paceT = 0; } else if (this.ms < 18 && this.paceT > 20000 && was < (this.top ?? 1.35)) { this.auto = Math.min(this.top ?? 1.35, was * 1.1); this.paceT = 0; } if (this.auto !== was) this.sharpness();
  }
  sharpness() { const s = this.settings, Q = s.quality || (this.touch ? 'auto' : 'medium'); if (Q === 'auto') this.auto ||= 1; else this.auto = 0; this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.auto || { low: 0.75, medium: 1.25, high: 2 }[Q])); this.world.sun.castShadow = this.fx3.spot.castShadow = s.shadows !== false && Q !== 'low' && !(this.auto && this.auto < 0.72); this.fx3.pipe.size(); }
  sound(n) { this.audio.play(n); }

  /** Pocketed or switched away from: save, go quiet, and wait. */
  away(hidden) { const c = this.audio.ctx; if (!hidden) return void c?.resume?.(); this.keys = {}; c?.suspend?.(); if (this.mode !== 'play') return; if (!this.busy && this.player.grounded && !this.danger()) this.save(); flush(true); if (this.touch && !this.locked) this.ui.pause(); }

  // ---- Input ---------------------------------------------------------------
  listen() {
    const c = this.renderer.domElement; let drag = false;
    addEventListener('keydown', e => {
      if (this.fx3.lock) { this.fx3.skipLock(); return; } if (e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || this.locked) return; if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); this.keys[e.code] = true;
      this.press(e.code, e);
    });
    addEventListener('wheel', e => { if (!this.locked && !this.finder && Math.abs(e.deltaY) > 20 && performance.now() - (this.wh || 0) > 160) { this.wh = performance.now(); this.cycle(Math.sign(e.deltaY)); } }, { passive: true });
    this.press = (code, e) => { if (this.locked) return; const f = { KeyP: () => this.ui.photo(), KeyN: () => this.ui.mini.cycle(), KeyT: () => this.useItem(this.state.equip), KeyI: () => this.ui.file('Inventory'), BracketLeft: () => this.cycle(-1), BracketRight: () => this.cycle(1), KeyE: () => this.use(), KeyQ: () => this.fx3.scan(), KeyF: () => this.useItem('flashlight'), KeyJ: () => this.ui.file(), KeyB: () => this.ui.file('Board'), KeyM: () => this.ui.file('Map'), KeyH: () => this.hint(), Escape: () => this.ui.pause() }[code] || (/^Digit[1-8]$/.test(code) ? () => { const l = this.tools(); if (l[+code[5] - 1]) { this.state.equip = l[+code[5] - 1]; this.sfx('click'); this.changed(); } } : null); if (f) { e?.preventDefault(); e?.stopImmediatePropagation(); setTimeout(f); } };
    addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; });
    c.addEventListener('mousedown', e => { if (this.locked) return; if (document.pointerLockElement !== c) { this.grabPointer(); drag = true; } else if (e.button === 0) this.player.attack(); }); addEventListener('mouseup', () => { drag = false; });
    addEventListener('mousemove', e => { if (this.locked || !(document.pointerLockElement === c || drag)) return; this.player.turn(e.movementX, e.movementY); });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === c) this.had = true; else if (this.had && !this.releasing && !this.locked) this.ui.pause(); this.releasing = false; });
  }
  grabPointer() { if (this.mode !== 'play' || this.busy || this.touch) return; try { this.renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); } catch { /* drag still works */ } }
  releasePointer() { this.keys = {}; if (document.pointerLockElement) { this.releasing = true; document.exitPointerLock(); } }
  hint() { const s = this.state, o = CHAPTERS[s.ch - 1].objectives.find(o => !met(o.done, s)); if (o) this.ui.toast(o.text, (this.touch && o.hint?.replace(/^Press B\./, 'Open the board.')) || o.hint || 'Look closely. Talk to people. Compare what they say with what you have.'); }

  // ---- Title and saves -----------------------------------------------------
  /** The live backdrop used by every page outside the game. */
  /** The investigator's name, chosen by the player. */
  get name() { return this.player.look.name || this.account?.user?.username || 'Investigator'; }
  tools() { return TOOLS.filter(t => this.state.inv[t]); }
  cycle(d) { const l = this.tools(); if (!l.length) return; const i = l.indexOf(this.state.equip); this.state.equip = l[(i + d + l.length) % l.length]; this.sfx('click'); this.ui.toolbar(); }
  keepPhotos() { savePhotos(this.photos); }
  onItem(id, n, it) { this.sfx('item'); this.ui.toast(it.name + (n > 1 ? ` (${n})` : ''), n ? 'Added to your inventory.' : 'You can\'t carry any more of these.', '.item', id); this.ui.toolbar(); }
  bearing(x, z) { const p = this.player.pos, a = Math.atan2(x - p.x, -(z - p.z)); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8]; }
  /** What each tool really does. */
  async useItem(id) {
    const s = this.state, p = this.player, u = p.mesh.userData, w = this.world; if (!id) return this.ui.toast('Nothing in hand', this.touch ? 'Choose one with Next tool, or from your bag.' : 'Choose a tool with the mouse wheel, or open your inventory with I.'); if (this.locked) return; if (!s.inv[id]) return this.ui.toast(`No ${ITEMS[id].name.toLowerCase()}`, id === 'flashlight' ? 'It is in your bag, by the road into the village.' : 'You haven\'t found one yet.');
    const props = [...w.props.values()].filter(q => q.shown && q.it.zone === w.zone && !s.used[q.it.id]), near = (l, r) => l.map(q => [q, Math.hypot(q.x - p.pos.x, q.z - p.pos.z)]).filter(x => x[1] < r).sort((a, b) => a[1] - b[1])[0]; const far = d => (d < 4 ? 'within reach' : d < 12 ? 'close' : d < 30 ? 'some way off' : 'far off');
    if (id === 'flashlight') { p.lampOn = !p.lampOn; this.sfx('click'); if (p.lampOn && s.battery < 5) this.ui.toast('The battery is nearly dead', s.inv.battery ? 'Load a fresh one from your inventory.' : 'It still gives a little light.'); }
    else if (id === 'battery') { if (s.battery > 95) return this.ui.toast('The flashlight is full', 'Save this one.'); if (spend(s, 'battery')) { s.battery = 100; u.play('use'); this.sfx('click'); this.ui.toast('Fresh battery', 'The beam is steady again.'); } }
    else if (id === 'medkit') { if (s.hp > 98) return this.ui.toast('You aren\'t hurt', 'Save it.'); if (spend(s, 'medkit')) { s.hp = Math.min(100, s.hp + 50); u.play('inspect'); this.sfx('cloth'); this.ui.toast('Wounds dressed', 'That will hold.'); } }
    else if (id === 'map') return this.ui.file('Map');
    else if (id === 'compass') { u.play('inspect'); const o = CHAPTERS[s.ch - 1].objectives.find(o => o.where && !met(o.done, s)); if (w.zone !== 'world') this.ui.toast('Compass', 'The needle drifts. Not in here.'); else if (o) { const [x, z] = PLACES[o.where]; this.ui.toast(`Due ${this.bearing(x, z)}`, `${o.text}. About ${Math.round(Math.hypot(x - p.pos.x, z - p.pos.z) / 10) * 10} metres.`); } }
    else if (id === 'magnifier') { u.play('inspect'); this.fx3.scan(); const t = near(props.filter(q => JSON.stringify(q.it.do).includes('"ev"') && met(q.it.need, s)), 40); this.ui.toast(t ? `Something to the ${this.bearing(t[0].x, t[0].z)}` : 'Nothing you\'ve missed here', t ? `A clue you haven't examined, ${far(t[1])}.` : 'This place has told you what it can, for now.'); }
    else if (id === 'radio') { u.play('use'); const t = near(props.filter(q => ['tape', 'machine', 'breaker'].includes(q.it.prop)), 90); if (t) { const k = Math.max(0, 1 - t[1] / 90); for (let i = 0; i < 3; i++) setTimeout(() => this.audio.ping(k), i * 260); this.fx3.boost = 8; this.ui.toast(`Signal, ${this.bearing(t[0].x, t[0].z)}`, `A machine is running, ${far(t[1])}.`); } else { this.sfx('static'); this.ui.toast('Static', 'Nothing is transmitting near here.'); } }
    else if (id === 'camera') return this.photograph(); else if (id === 'rope' || id === 'lockpicks') { const t = near([...w.props.values()].filter(q => q.shown && q.it.zone === w.zone && q.it.prop === (id === 'rope' ? 'anchor' : 'chest') && (id === 'rope' || !s.used[q.it.id])), 70); if (t && t[1] < 2.7) return this.use(t[0]); this.ui.toast(t ? `${id === 'rope' ? 'An iron ring' : 'A strongbox'}, ${this.bearing(t[0].x, t[0].z)}` : id === 'rope' ? 'No anchor near here' : 'No lock near here', t ? `You noticed it, ${far(t[1])}.` : id === 'rope' ? 'Look for iron rings set into rock.' : 'Look for old strongboxes.'); }
    this.ui.toolbar(); this.changed();
  }
  /** Viewfinder: click or press E to take the picture, Escape to lower the camera. */
  async photograph() {
    this.player.mesh.userData.play('camera'); this.busy++; this.finder = true; const wasFov = this.cam.fov; this.cam.fov = 42; this.cam.updateProjectionMatrix(); const shot = await this.ui.viewfinder(); if (shot) { await new Promise(r => { this.fx3.snap = () => { const src = this.renderer.domElement, S = Math.min(src.width, src.height) * 0.8, c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(src, (src.width - S) / 2, (src.height - S) / 2, S, S, 0, 0, 256, 256); const z = this.world.zone, k = z === 'world' ? Object.keys(PLACE_NAMES).find(k => Math.hypot(this.player.pos.x - PLACES[k][0], this.player.pos.z - PLACES[k][1]) < PLACES[k][2] + 12) : null; const where = z === 'world' ? PLACE_NAMES[k] || 'the Frontier' : INTERIORS[z].name; this.photos.push({ url: c.toDataURL('image/jpeg', 0.8), where, title: `Photograph ${this.photos.length + 1}` }); if (this.photos.length > 16) this.photos.shift(); this.keepPhotos(); this.sfx('shutter'); this.ui.polaroid({ title: where, note: 'Kept with your collectibles' }, this.photos.at(-1).url); r(); }; }); }
    this.cam.fov = wasFov; this.cam.updateProjectionMatrix(); this.finder = false; this.busy--; this.grabPointer();
  }
  enterTitle() { this.mode = 'title'; this.ui.hud.classList.add('hidden'); this.world.setZone('world'); this.player.put(...PLACES.road.slice(0, 2)); this.refresh(); this.titleScene ||= new TitleScene(this); }
  async runMenu(o) {
    this.account = o; this.settings = readSettings(); this.shots = readShots(); this.photos = readPhotos(); this.player.setLook(cleanLook(store.get('look'))); this.applySettings(); if (!this.titleScene) this.enterTitle(); this.closeMenu(); const menu = this.ui.menu(read(), CHAPTERS.map(c => read('ch' + c.n)), o); this.menuClose = menu.close;
    const [k, s] = await menu.done; this.menuClose = null; if (k === 'profile' || k === 'logout') return o.nav(k); this.audio.start(); this.ui.fadeEl.style.transition = 'none'; this.ui.fadeEl.classList.add('on'); void this.ui.fadeEl.offsetWidth; this.ui.fadeEl.style.transition = ''; this.titleScene.dispose(); this.titleScene = null;
    if (k === 'load') { this.state = s; await this.resume(); if (s.pos && !this.fast) this.ui.recap(); } else { this.state = fresh(); await this.startChapter(); }
  }
  async quit() { this.save(); await flush(true); location.reload(); }
  async loadGame(s) { this.failed = false; this.player.release(); this.villagers.forEach(v => { v.flee = v.gone = 0; }); this.fx3.reset(); this.clearEnemies(); this.collapse = 0; this.world.flicker = 1; this.state = s; await this.resume(); }
  closeMenu() { this.menuClose?.(); this.menuClose = null; }
  save() { if (this.failed) return; const s = this.state; this.ui.note('Saved'); s.zone = this.world.zone; s.pos = [this.player.pos.x, this.player.pos.z]; if (!save(s) && !this.warned) { this.warned = true; this.ui.toast('Progress is not being saved', 'This browser is blocking storage.'); } }
  async resume() { const s = this.state; if (!s.pos) return this.startChapter(true); this.mode = 'play'; this.busy++; await this.ui.fade(true); const lost = !this.world.stands(s.zone, ...s.pos); this.world.setZone(lost && !INTERIORS[s.zone] ? 'world' : s.zone); this.zoneMood(); if (lost) this.place(this.world.zone, this.world.zone === 'world' ? 'village' : '@'); else this.player.put(...s.pos); this.world.setSky(this.skyNow()); this.spawn(); this.refresh(); this.ui.hud.classList.remove('hidden'); this.ui.objectives(); await this.ui.fade(false); this.busy--; this.grabPointer(); this.changed(); }
  /** Skips to the next part of the day. */
  advance() { const s = this.state, p = (s.time - (s.chAt || 0)) % 240; s.chAt = (s.chAt || 0) - (240 - p); this.world.rate = 0.6; if (this.world.zone === 'world') this.world.setSky(this.skyNow()); }
  /** A memory surfaces: a few broken shots, in someone else's light. */
  async remember(id) { if (this.fast || !MEMORIES[id]) return; this.busy++; this.memory = 1; this.sfx('distort'); this.audio.hold = true; this.ui.hud.classList.add('hidden'); await this.cinema(MEMORIES[id].map(([l, c], i) => ['', l, c, 5.5, i ? 'static' : 'memfig'])); this.ui.hud.classList.remove('hidden'); this.memory = 0; this.audio.hold = false; this.busy--; }
  /** Time passes outdoors: dawn, day, dusk, night, four minutes each. Chapters 3, 9 and 10 keep their own weather. */
  skyNow() { const s = this.state, c = CHAPTERS[s.ch - 1]; if (this.stormy()) return 'storm'; if ([3, 9, 10].includes(s.ch)) return c.sky; const o = ['dawn', 'day', 'dusk', 'night'], n = Math.floor((s.time - (s.chAt || 0)) / 240); if (c.sky === 'overcast') return ['overcast', 'day', 'dusk', 'night', 'dawn'][n % 5]; return o[(o.indexOf(c.sky) + n) % 4]; }
  stormy() { const s = this.state; return s.ch === 3 && s.flags.towers && !s.flags.safe; }
  zoneMood(keepLamp) { const z = this.world.zone; this.ceil = z === 'world' ? null : CEIL[INTERIORS[z].style]; this.audio.mood(z === 'world' ? this.world.skyName : 'indoor'); if (keepLamp) return; this.player.lampOn = z !== 'world' && ['cave', 'arch', 'facility'].includes(z) ? true : z === 'world' ? this.world.skyName === 'night' : this.player.lampOn; }

  // ---- Chapters --------------------------------------------------------------
  async startChapter(quiet) {
    const s = this.state, c = CHAPTERS[s.ch - 1]; this.busy++; this.mode = 'play'; this.collapse = 0; this.towerSeq = []; await this.ui.fade(true); const [z, a] = c.start; this.world.rate = 0.6; s.chAt = s.time; this.world.setSky(c.sky); this.place(z, a); s.hp = 100; s.pos = null; s.zone = z; this.spawn(); this.refresh(); if (s.ch > 1 && !s.flags.kit) { KIT.forEach(k => give(s, ...k)); s.flags.kit = true; } save(s, 'ch' + c.n); save(s); this.ui.hud.classList.add('hidden'); if (!quiet) await this.ui.titleCard(c); await this.ui.fade(false); await this.cinema(c.intro); this.world.setZone(z); this.zoneMood(); this.ui.hud.classList.remove('hidden'); this.ui.objectives(); this.busy--; this.grabPointer(); this.changed();
  }
  changed() {
    const s = this.state; applyRules(this); this.world.sync(s); this.refresh(); this.ui.objectives(); if (this.mode !== 'play') return; if (s.flags.power && !s.flags.custodian && !this.enemies.some(e => e.kind === 'custodian')) this.spawn(); if (this.stormy() && this.world.skyName !== 'storm') this.fn('storm'); if (s.flags.escaped) this.collapse = 0;
    this.badges(); clearTimeout(this.chk); this.chk = setTimeout(() => this.checkChapter(), this.fast ? 0 : 350);
  }
  async checkChapter() {
    const s = this.state; if (this.mode !== 'play' || s.ch === 10 || !chapterDone(s)) return; if (this.busy || (this.ui.open && !this.ui.fileOpen)) { this.chk = setTimeout(() => this.checkChapter(), 400); return; } if (this.ui.fileOpen) { if (!this.fast) await new Promise(r => setTimeout(r, 1800)); this.ui.closeFile?.(); }
    if (this.busy) return; this.busy++; try { this.ui.prompt(null); this.ui.hud.classList.add('hidden'); await this.ui.fade(true); this.clearEnemies(); await this.ui.fade(false); await this.cinema(CHAPTERS[s.ch - 1].outro); await this.ui.fade(true); const n = s.ch; if (completeChapter(s)) this.ui.toast(`Chapter ${n} complete`, 'Progress saved.'); } finally { this.busy--; } await this.startChapter();
  }

  // ---- Movement between places ------------------------------------------------
  place(z, a) { this.fx3.reset(); this.haunt.moved(this.world.zone, z); const w = z === 'world'; const [x, zz] = w ? EXITS[a] || PLACES[a] : anchor(z, a); this.world.setZone(z); this.zoneMood(); const facing = w ? ({ road: Math.PI, gate: -Math.PI / 2, cave: 0, valleyroad: 0, setroad: 0.8, towerroad: 0.6, inn: 0, camp: -2.2 }[a] ?? Math.PI) : ['cave', 'arch', 'facility'].includes(z) ? Math.PI / 2 : Math.PI; this.player.put(x, zz, facing); this.ui.lastT = 0; }
  async go(z, a) { this.busy++; await this.ui.fade(true); this.place(z, a); this.refresh(); this.save(); await this.ui.fade(false); this.busy--; }
  async travel(k) { await this.go('world', { house: 'house', cave: 'cave', monastery: 'monastery', tower: 'tower' }[k] || k); if (k === 'village') this.player.put(3, 8, Math.PI); }
  danger() { return this.enemies.some(e => !e.down && ['chase', 'wind', 'cool'].includes(e.state)) || this.stormy(); }

  // ---- Host functions used by story actions -------------------------------------
  async say(t) { await this.lockP; return this.ui.say(t); }
  addShot(id, url) { this.shots[id] = url; saveShots(this.shots); }
  talk(l) { return this.ui.talkLines(l); }
  puzzle(id) { return this.ui.puzzle(id); }
  onEvidence(e) { if (MEMORIES[e.id]) this.memo = e.id; if (MAJOR.includes(e.id) && this.using?.it) { const p = this.fx3.lockIn(e, this.world.props.get(this.using.it.id)); if (p) { this.lockP = p.then(() => { this.lockP = null; }); return; } } this.sfx('evidence'); if (!e.spoiler) this.ui.toast(e.title, e.desc.length > 110 ? e.desc.slice(0, e.desc.lastIndexOf(' ', 105)) + '...' : e.desc); }
  async fn(n) {
    const s = this.state;
    if (n === 'sleep') { const rest = CHAPTERS[s.ch - 1].objectives.filter(o => o.id !== 'sleep'); if (s.ch <= 2 && rest.every(o => met(o.done, s))) { s.flags['slept' + s.ch] = true; return; } s.hp = 100; s.warm = 100; if (s.ch >= 4 && !this.fast) { await this.say('You lie down. Somewhere in the building a clock is ticking. You dream about a door.'); this.advance(); return this.go('dream', '@'); } return this.say(s.ch <= 2 ? 'You lie down and look at the ceiling. There is still something you haven\'t done today.' : 'You rest for an hour. You dream about a door.'); }
    if (n === 'rest') { this.busy++; await this.ui.fade(true); s.hp = 100; s.warm = 100; this.life2.stamina = 100; this.life2.wet = 0; this.advance(); if (!this.fast) await new Promise(r => setTimeout(r, 900)); await this.ui.fade(false); this.busy--; this.save(); return this.say('You sit until your hands stop hurting. When you look up, the light has changed.'); }
    if (n === 'watched') return this.ui.still(this.haunt.picture());
    if (n === 'notebook') return this.say(this.haunt.notes().join('\n') + '\n\nThe ink on the last line is still wet.');
    if (n === 'phrases') { const t = 'A pleasant voice, reading from a card: "Mind the third step, love. It\'s never been right."\n\nA pause. Somebody off the microphone says: "Again. As if you\'d only just thought of it."\n\nThe label says March 1973.'; this.audio.speak('"Mind the third step, love. It\'s never been right."', { pitch: 1.1, rate: 0.85 }, 'mara'); return this.say(t); }
    if (n === 'wake') { await this.go('inn', 'r'); return this.say('You wake with your hand out in front of you, as if it had been on a handle. It is morning, or something like it.'); }
    if (n === 'climb') { this.sfx('cloth'); this.player.climbing = true; return; }
    if (n === 'storm') { this.world.setSky('storm'); this.zoneMood(); this.spawnStorm(); return; }
    if (n === 'archiveCheck') { if (s.ev.E26 && s.ev.E27 && !s.flags.escaped) { this.sfx('rumble'); this.collapse = 75; await this.say('The ceiling speaks: one long crack, wall to wall. The way out is the way you came in.'); } return; }
    if (n === 'fragments') { this.busy++; for (const f of FRAGMENTS) { this.world.flicker = 0.3; this.sfx('static'); await this.cinema([['', f, { at: 'sanctuary:s', from: [0, 1.8, 3.4], to: [0, 1.75, 2.8], look: [0, 1.6, -4] }, 3.4]]); } this.world.flicker = 1; this.busy--; return; }
    if (n === 'reveal') { this.busy++; const [x, z] = anchor('sanctuary', 'y'); this.player.put(x, z, Math.PI); this.ui.hud.classList.add('hidden'); await this.cinema(REVEAL); s.flags.revealed = true; this.audio.restore(); this.ui.hud.classList.remove('hidden'); this.busy--; this.save(); return this.say('The terminal waits. So does the Watcher. Neither of them can do the next part.'); }
    if (n === 'ending') { const k = await this.ui.ending(); if (!k) return; const e = ENDINGS[k]; s.flags.ended = true; if (!s.completed.includes(10)) s.completed.push(10); if (!s.endings.includes(k)) s.endings.push(k); this.settings.finished = true; saveSettings(this.settings); this.save(); this.busy++; await this.ui.fade(true); await this.ui.epilogue(e, k === 'A' && evidenceCount(s) < 24 ? e.thin : e.full, EPILOGUE.filter(([c]) => met(c, s)).map(x => x[1])); if (!this.fast) this.quit(); }
  }
  async ask(npc, question, history) {
    if (this.settings.ai === false) return { ok: false }; try { const r = await fetch('/api/dialogue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ npc, question, history, state: { v: this.state.v, ch: this.state.ch, flags: this.state.flags, ev: this.state.ev, links: this.state.links, trust: this.state.trust, topics: this.state.topics } }), signal: AbortSignal.timeout(20000) }); const j = await r.json(); this.aiState = j.ok ? 'on' : 'off'; return j; } catch { this.aiState = 'off'; return { ok: false }; }
  }

  // ---- People and enemies ----------------------------------------------------------
  refresh() {
    const s = this.state; for (const id in this.npcs) { const n = this.npcs[id]; const L = SPOTS[id], sp = L.find(([c]) => met(c, s)); if (!sp) { n.zone = null; continue; } const nt = ROUTINE[id]?.night && sp === L.at(-1) && ['night', 'storm'].includes(this.world.skyName); const [z, a] = nt ? ROUTINE[id].night : sp.slice(1); const key = z + JSON.stringify(a); if (n.key === key) { n.zone = z; continue; } n.key = key; n.walk = null; const [x, zz] = typeof a === 'string' ? anchor(z, a) : a; n.zone = z; n.pos.set(x, this.world.ground(x, zz), zz); n.base = [x, zz]; n.mesh.position.copy(n.pos); }
    for (const [id, p] of this.world.props) p.shown = met(p.it.when, s) && !(id === 'hook' && !s.flags.watcher_spoke); for (const p of this.world.props.values()) { p.o.visible = p.shown; if (p.col) p.col.on = p.shown; }
  }
  /** Everyone the player can bump into. `who` marks people, as opposed to things that attack. */
  people() {
    const z = this.world.zone, l = []; for (const n of Object.values(this.npcs)) if (n.zone === z) l.push({ pos: n.pos, r: 0.72, who: 'npc', n, mesh: n.mesh }); if (z === 'world' && this.state.ch !== 9) for (const v of this.villagers) if (!v.home) l.push({ pos: v.mesh.position, r: 0.7, who: 'villager', n: v, mesh: v.mesh }); for (const e of this.enemies) if (e.zone === z && !e.down && !e.dead) l.push({ pos: e.pos, r: 0.65, mesh: e.mesh }); return l;
  }
  /** Can somebody on foot stand here, coming from `y`? */
  footing(x, z, y) { const w = this.world, g = w.ground(x, z); return Math.abs(g - y) < 0.6 && !w.solid(x, g + 0.7, z) && !w.solid(x, g + 1.3, z) && !(w.zone === 'world' && Math.abs(x - riverX(z)) < 10); }
  leaned(o, dt) {
    const n = o.n; if (!n || n.flee > 0 || o.mesh.userData.pose) return; if (this.t - (n.leanAt || 0) > 0.4) n.lean = 0; n.leanAt = this.t; n.lean = (n.lean || 0) + dt; if (n.lean < 0.7) return; const p = this.player.pos, a = Math.atan2(o.pos.x - p.x, o.pos.z - p.z);
    for (const t of [1.2, -1.2, 0.6, -0.6, 0]) { const x = o.pos.x + Math.sin(a + t) * dt * 1.3, z = o.pos.z + Math.cos(a + t) * dt * 1.3; if (!this.footing(x + Math.sin(a + t) * 0.4, z + Math.cos(a + t) * 0.4, o.pos.y)) continue; o.pos.set(x, this.world.ground(x, z), z); if (o.mesh.position !== o.pos) o.mesh.position.copy(o.pos); break; }
  }
  /** You hit somebody. The people the case depends on end it; anyone else runs. */
  async struck({ who, n, mesh }) {
    if (this.failed || this.mode !== 'play') return; const u = mesh.userData;
    if (who === 'villager') { if (n.flee > 0) return; this.state.flags.hit_villager = true; if (FLED[n.id].dodge) this.sfx('cloth'); else { u.hit(); this.sfx('hit'); } u.mood('afraid'); n.flee = 14; n.wary = true; n.walk = null; this.ui.caption(FLED[n.id].now); return; }
    this.failed = true; this.busy++; u.hit(); u.mood(n.id === 'mara' ? 'sad' : 'angry'); this.sfx('hit'); this.audio.hush(); if (!this.fast) await new Promise(r => setTimeout(r, 1300)); this.sfx('distort'); const auto = read(), start = read('ch' + this.state.ch); const k = await this.ui.failed(`You struck ${NPCS[n.id].name}.`, FAILED[n.id], !!auto, !!start); u.mood('calm'); this.busy--; if (k === 'quit') return this.quit(); await this.loadGame(k === 'chapter' ? start : auto);
  }
  /** Runs from the player, around whatever is in the way, until out of sight. Comes back later. */
  running(v, dt) {
    if (v.gone > 0) { v.gone -= dt; if (v.gone <= 0 && Math.hypot(this.player.pos.x - v.base[0], this.player.pos.z - v.base[1]) < 14) v.gone = 2; return true; } if (!(v.flee > 0)) return false;
    const m = v.mesh, o = m.position, p = this.player.pos, d = Math.hypot(o.x - p.x, o.z - p.z), away = Math.atan2(o.x - p.x, o.z - p.z), r = m.rotation; v.flee -= dt; if (d > 42 || (v.flee <= 0 && d > 24)) { v.flee = 0; v.gone = 60; v.v = 0; m.userData.mood('calm'); o.set(v.base[0], this.world.ground(...v.base), v.base[1]); return true; } if (v.flee <= 0) v.flee = 2;
    let go = null, best = -9; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; let y = o.y, ok = true; for (const k of [0.5, 1.1, 1.8]) { const x = o.x + Math.sin(a) * k, z = o.z + Math.cos(a) * k; if (Math.max(Math.abs(x), Math.abs(z)) > 300 || !this.footing(x, z, y)) { ok = false; break; } y = this.world.ground(x, z); } const s = Math.cos(a - away) + 0.55 * Math.cos(a - (v.run ?? away)); if (ok && s > best) { best = s; go = a; } }
    if (go === null) { v.v = 0; return true; } v.run = go; r.y += Math.atan2(Math.sin(go - r.y), Math.cos(go - r.y)) * Math.min(1, dt * 9); const x = o.x + Math.sin(go) * 5.8 * dt, z = o.z + Math.cos(go) * 5.8 * dt; o.set(x, this.world.ground(x, z), z); v.v = 5.8; return true;
  }
  /** People keep small routines near their posts: they walk, stop, look, and stop for you. */
  routines(dt) {
    const w = this.world, p = this.player.pos, night = ['night', 'storm'].includes(w.skyName); const go = (n, id, base, zone, pos, mesh) => { const R = ROUTINE[id]; let v = 0; if (R && zone === w.zone && base) { n.wait = (n.wait ?? 3 + Math.random() * 6) - dt; const near = Math.hypot(pos.x - p.x, pos.z - p.z) < 2.9 || this.talkTo === n; if (near) n.walk = null; else if (!n.walk && n.wait < 0 && !(zone !== 'world' && night && R.night)) { const o = R.spots[Math.floor(Math.random() * R.spots.length)]; n.walk = [base[0] + o[0], base[1] + o[1]]; n.stuck = 0; n.wait = 6 + Math.random() * 12; }
        if (n.walk) { const dx = n.walk[0] - pos.x, dz = n.walk[1] - pos.z, d = Math.hypot(dx, dz); if (d < 0.2 || n.stuck > 0.5) n.walk = null; else { v = 1.25; const a = Math.atan2(dx, dz), r = mesh.rotation; r.y += Math.atan2(Math.sin(a - r.y), Math.cos(a - r.y)) * Math.min(1, dt * 5); const nx = pos.x + dx / d * v * dt, nz = pos.z + dz / d * v * dt, y = w.ground(nx, nz), sx = nx + dx / d * 0.45, sz = nz + dz / d * 0.45; if (w.solid(sx, y + 0.7, sz) || w.solid(sx, y + 1.3, sz) || Math.abs(y - pos.y) > 0.6) { n.stuck += dt; v = 0; } else { pos.set(nx, y, nz); if (mesh.position !== pos) mesh.position.copy(pos); } } } } n.v = v; };
    for (const id in this.npcs) { const n = this.npcs[id]; go(n, id, n.base, n.zone, n.pos, n.mesh); } for (const v of this.villagers) { v.base ||= [...v.at]; const ran = this.running(v, dt); v.home = night || v.gone > 0; if (!ran && !night) go(v, v.id, v.base, 'world', v.mesh.position, v.mesh); }
  }
  /** Where sounds are: river, fires, trees, and animals out of sight. */
  soundscape(dt) {
    const w = this.world, A = this.audio, p = this.cam.position; if (!A.ctx) return; const f = this._f ||= new THREE.Vector3(); this.cam.getWorldDirection(f); A.listen(p, f); A.tense = this.danger() || this.collapse > 0; if ((this.sst = (this.sst || 0) - dt) > 0) return; this.sst = 0.25; const out = w.zone === 'world', d = Math.abs(p.x - riverX(p.z)); A.bed('river', out && d < 70 ? [riverX(p.z), 1.4, p.z] : null, 0.5); const fire = out && fires.find(([x, z]) => Math.hypot(x - p.x, z - p.z) < 26); A.bed('fire', fire ? [fire[0], w.ground(...fire) + 0.5, fire[1]] : null, 0.22); A.bed('trees', out && p.x < -76 ? [p.x + Math.sin(this.t * 0.2) * 9, p.y + 8, p.z + Math.cos(this.t * 0.2) * 9] : null, 0.1 + 0.06 * (w.wet || 0)); const hum = !out && ['facility', 'cave', 'sanctuary'].includes(w.zone) ? this.npcs && [p.x + 8, 1, p.z] : null; A.bed('hum', hum, 0.5);
    if (out && (this.call = (this.call || 4) - 0.25) < 0) { this.call = 3 + Math.random() * 8; const a = Math.random() * 6.28, r = 14 + Math.random() * 22, n = w.skyName === 'night'; if (w.skyName !== 'storm' && p.y < 26) this.sfxAt(n ? 'owl' : Math.random() < 0.25 ? 'crow' : p.x < -74 && this.state.ch < 9 ? 'creak' : 'birdsong', p.x + Math.sin(a) * r, p.y + 7, p.z + Math.cos(a) * r); }
  }
  badges() { const s = this.state; for (const a of ACHIEVEMENTS) if (!s.ach[a.id] && (typeof a.when === 'function' ? a.when(s) : met(a.when, s))) { s.ach[a.id] = 1; if (!this.fast) { this.sfx('badge'); this.ui.toast(a.title, a.text, '.badge'); } } }
  clearEnemies() { this.enemies.forEach(e => e.remove()); this.enemies = []; }
  spawn() {
    this.clearEnemies(); const s = this.state, dark = ['night'].includes(this.world.skyName), add = (...a) => this.enemies.push(new Enemy(this, ...a)); const [sx, sz] = PLACES.settlement;
    if (s.ch >= 3) [[-128, 6], [-168, -22], [-140, -78], [-170, -110], ...(dark ? [[-110, -40], [-150, 20]] : [])].forEach(([x, z]) => add('wolf', x, z));
    if (s.ch >= 6) [[-6, 4, 0], [14, 0, 0], [5, -21, 1], [11, -18, 1], [24, 4, 0]].forEach(([x, z, sl], i) => { if (!s.flags['scav' + i]) add('scav', sx + x, sz + z, 'world', { id: 'scav' + i, sleep: !!sl }); });
    if (s.flags.power && !s.flags.custodian) { const [x, z] = anchor('facility', 'm'); add('custodian', x + 4, z + 1, 'facility', { id: 'custodian' }); }
    if (this.stormy()) this.spawnStorm();
  }
  spawnStorm() { const p = this.player.pos; for (const [a, d] of [[2.4, 26], [3.6, 30], [4.6, 34]]) { const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (this.world.ground(x, z) > 2 && this.world.zone === 'world') this.enemies.push(new Enemy(this, 'wolf', x, z, 'world', { hunt: true })); } this.sfx('howl'); }
  async faint() { this.player.dead = true; this.busy++; await this.ui.fade(true); if (!this.fast) await new Promise(r => setTimeout(r, 600)); this.state.hp = 100; const z = this.world.zone; if (z === 'world') { const known = Object.keys(PLACE_NAMES).filter(k => this.state.places[k] && !(this.state.ch === 3 && k !== 'camp' && k !== 'village')); const p = this.player.pos; const k = this.stormy() ? null : known.sort((a, b) => Math.hypot(PLACES[a][0] - p.x, PLACES[a][1] - p.z) - Math.hypot(PLACES[b][0] - p.x, PLACES[b][1] - p.z))[0]; if (k === 'settlement') this.place('world', 'setroad'); else if (k) this.player.put(PLACES[k][0] + (k === 'village' ? 3 : 0), PLACES[k][1] + ({ village: 8, house: 9, monastery: 15, tower: 9, cave: 4, camp: 3, valley: -52 }[k] ?? 0)); else this.place('world', this.stormy() ? 'forest' : 'gate'); } else this.place(z, '@'); this.collapse &&= 75; if (z !== 'facility') this.spawn(); this.enemies.forEach(e => { e.state = 'idle'; }); this.player.dead = false; await this.ui.fade(false); this.busy--; this.ui.toast('You come round', 'Someone has put your scarf under your head.'); }

  // ---- Interaction --------------------------------------------------------------------
  target() {
    const p = this.player.pos, w = this.world; let best = null, bd = this.touch ? 3.3 : 2.7; const far = bd; const face = [Math.sin(this.player.yaw), Math.cos(this.player.yaw)]; const consider = (x, y, z, o) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (Math.abs(y - p.y) > 2.2) return; const s = d - (d > 0.3 ? (dx * face[0] + dz * face[1]) / d * 0.6 : 0.6); if (d < far && s < bd) { bd = s; best = o; } };
    for (const q of w.props.values()) if (q.shown && q.it.zone === w.zone) consider(q.x, q.y, q.z, { label: q.it.label, it: q.it }); for (const n of Object.values(this.npcs)) if (n.zone === w.zone) consider(n.pos.x, n.pos.y, n.pos.z, { label: 'Talk to ' + NPCS[n.id].name, npc: n }); for (const q of this.haunt.offers()) consider(q.x, w.ground(q.x, q.z), q.z, { label: q.it.label, it: q.it }); for (const c of w.crates) if (c.zone === w.zone) consider(c.x, c.y, c.z, { label: 'Take hold of the crate', crate: c }); if (w.zone === 'world') for (const v of this.villagers) if (!v.home && !(v.flee > 0)) consider(v.mesh.position.x, v.mesh.position.y, v.mesh.position.z, { label: 'Talk to ' + v.name, v }); return best;
  }
  async use(q) { if (this.locked) return; if (this.player.grab) { this.player.release(); return; } const t = q ? { it: q.it } : this.target(); if (t?.crate) { const c = t.crate, P = this.player.pos; if (Math.max(Math.abs(P.x - c.x), Math.abs(P.z - c.z)) > c.s / 2 + 0.85) return this.ui.caption('Step closer to take hold of it.'); this.player.grab = c; this.sfx('cloth'); return this.ui.caption(this.touch ? 'Walk to push or pull. Tap the hand to let go.' : 'Walk to push or pull. Press E to let go.'); } if (!t) return; if (this.danger() && t.npc) return this.ui.toast('Not now', 'Something is hunting you.'); this.busy++; try { this.ui.prompt(null); if (t.it) { const pr = this.world.props.get(t.it.id), pose = { door: 'door', exit: 'door', hatch: 'pickup', gate: 'pickup', stonedoor: 'door' }[t.it.prop] || (['tool', 'small', 'paper', 'photo', 'tape', 'card', 'bag', 'medbox', 'ropecoil', 'chest', 'box', 'lantern', 'candle', 'breaker'].includes(t.it.prop) ? 'pickup' : t.it.prop === 'none' ? null : 'inspect'); if (pose && !this.fast && met(t.it.need, this.state)) { const y = pr.y + ({ card: 0.05, bag: 0.4, tape: 0.6, small: 0.6, breaker: 1.25, lantern: 1.6 }[t.it.prop] ?? 0.8); const ms = this.player.mesh.userData.play(pose, pose === 'inspect' ? null : [pr.x, y, pr.z]); this.player.face = Math.atan2(pr.x - this.player.pos.x, pr.z - this.player.pos.z); if (pose === 'door') this.sfx('door'); await new Promise(r => setTimeout(r, ms * 0.42)); } this.using = t; const had = this.state.used[t.it.id]; await interact(this, t.it); await this.lockP; this.using = null; if (!had && this.state.used[t.it.id]) this.fx3.echo(t.it.id); const mm = this.memo; this.memo = null; if (mm) await this.remember(mm); } else if (t.v?.wary) { t.v.wary = false; t.v.mesh.userData.mood('guarded'); this.speaker = t.v.mesh.userData; await this.ui.say(FLED[t.v.id].later, t.v.name, {}, t.v.id); t.v.mesh.userData.say(0); } else if (t.v) { const L = (TALK[t.v.id] || []).find(([c]) => met(c, this.state))?.[1], all = L && t.v.n % 2 === 0 ? L : t.v.lines, u = t.v.mesh.userData, i = Math.floor(t.v.n++ / (L ? 2 : 1)) % all.length; this.speaker = u; u.mood('warm'); await this.ui.say(all[i], t.v.name, {}, t.v.id); u.say(0); } else { this.talkTo = t.npc; await this.ui.dialogue(t.npc.id); this.talkTo = null; } } finally { this.using = null; this.busy--; } this.changed(); this.save(); this.grabPointer(); }

  // ---- Cinematics ------------------------------------------------------------------------
  camPos(c, v) { const [z, a] = c.at.split(':'); const [x, zz] = a ? anchor(z, a) : PLACES[z]; const y = a ? 0 : this.world.ground(x, zz); return new THREE.Vector3(x + v[0], y + v[1], zz + v[2]); }
  async cinema(shots) {
    if (this.fast) { for (const sh of shots) this.fx(sh[4]); return; } const box = document.createElement('div'); box.className = 'cine'; const p = document.createElement('p'); p.setAttribute('aria-live', 'polite'); const sk = document.createElement('button'); sk.textContent = 'Skip scene (Esc)'; box.append(p, sk); let skip = false, next = () => {}; sk.onclick = e => { e.stopPropagation(); skip = true; next(); }; box.onclick = () => next(); box.style.pointerEvents = 'auto'; const close = this.ui.modal(box, e => { if (e.key === 'Escape') { skip = true; next(); } if ([' ', 'Enter', 'e', 'E'].includes(e.key)) next(); }); const back = this.world.zone;
    for (const [who, line, c, dur, fx] of shots) { this.fx(fx); if (skip) continue; const [z, a] = c.at.split(':'); const zone = a ? z : 'world'; if (this.world.zone !== zone) this.world.setZone(zone); p.replaceChildren(); p.className = line === 'SINWAN' ? 'big' : ''; if (who) { const b = document.createElement('b'); b.textContent = this.ui.who(who); p.append(b); } p.append(this.ui.fill(line)); if (/"/.test(line) && who !== 'You') this.audio.speak(line, who === 'The Watcher' ? NPCS.watcher.voice : { pitch: 0.8, rate: 0.85 }); this.shot = { a: this.camPos(c, c.from), b: this.camPos(c, c.to || c.from), l: this.camPos(c, c.look), t: 0, d: dur }; await new Promise(r => { const t = setTimeout(r, dur * 1000); next = () => { clearTimeout(t); r(); }; }); }
    this.shot = null; this.audio.hush(); close(); for (const k in this.temp) { this.scene.remove(this.temp[k]); } this.temp = {}; if (this.world.zone !== back) this.world.setZone(back);
  }
  spawnTemp(k, obj, at, off, ry = 0) { const v = this.camPos({ at }, off); if (!at.includes(':')) v.y = this.world.ground(v.x, v.z); obj.position.copy(v); obj.rotation.y = ry; this.scene.add(obj); this.temp[k] = obj; }
  fx(f) {
    if (!f) return; if (f.startsWith('ev:')) { const box = (w, h, d, c, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: c === 0xe0ddc6 ? 0.9 : 0.12 })); m.position.set(x, 0.015, z); return m; }; const g = new THREE.Group();
      if (f === 'ev:E05') g.add(box(0.3, 0.02, 0.22, 0xe0ddc6, 0, 0)); if (f === 'ev:E12') g.add(box(0.12, 0.012, 0.17, 0x0d1012, 0, -0.08), box(0.1, 0.012, 0.09, 0x0d1012, 0, 0.09)); if (g.children.length && !this.fast) this.spawnTemp('clue', g, 'inn:h', [0, 0, f === 'ev:E12' ? 0.2 : 0], 0.3); return void addEvidence(this, f.slice(3)); } this.sfx(f); const drop = k => { if (this.temp[k]) { this.scene.remove(this.temp[k]); delete this.temp[k]; } };
    ({ memfig: () => { const m = makePerson({ ...ECHO_LOOK, material: echoMaterial(this.mu ||= { time: { value: 0 }, cut: { value: -0.3 }, alpha: { value: 0.8 }, base: { value: 0 } }) }); const at = this.world.zone; void at; this.spawnTemp('mem', m, 'facility:n', [-3, 0, 2], Math.PI / 2); }, figure: () => this.spawnTemp('fig', makePerson({ model: 'watcher' }), 'hut', [-34, 0, -4], Math.PI / 2), nofigure: () => drop('fig'), treemark: () => { const g = new THREE.Group(); const m = ringMark(0.19, new THREE.MeshBasicMaterial({ color: 0xc98b3a })); m.position.set(0.33, 1.65, 0); m.rotation.y = Math.PI / 2; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 9, 8), new THREE.MeshStandardMaterial({ color: 0x5b4736, flatShading: true })); t.position.y = 4; g.add(m, t); this.spawnTemp('tree', g, 'hut', [-9, 0, -6]); }, flash: () => { this.world.flicker = 3; setTimeout(() => { this.world.flicker = 1; }, 2600); }, glitch: () => { const c = this.renderer.domElement; c.classList.add('glitch'); setTimeout(() => c.classList.remove('glitch'), 1400); },
      mirror: () => { drop('mir'); const at = this.world.zone === 'sanctuary' || this.state.ch === 10 ? 'sanctuary:z' : 'facility:n'; this.spawnTemp('mir', makePerson(this.player.look), at, [0, 0, -0.55]); }, mirrormove: () => { const m = this.temp.mir; if (m) m.userData.walk = 1.2; }, past: () => this.spawnTemp('past', makePerson(this.player.look), 'sanctuary:e', [0, 0, 0], Math.PI), nopast: () => drop('past') }[f] || (() => {}))();
  }

  // ---- Frame --------------------------------------------------------------------------------
  frame(dt) {
    const real = dt; if (this.fx3.lock || this.photo) dt = 0; if (this.mu) this.mu.time.value += real; this.input?.poll?.(real); this.t += dt; const s = this.state, w = this.world, p = this.player; const lock = this.locked; if (this.mode === 'title') { p.mesh.visible = false; this.titleScene?.frame(dt); }
    else { if (!lock) { s.time += dt; this.world1(dt); } if (this.shot) p.sync(dt); else p.update(dt, this.keys, lock); if (!lock) for (const e of this.enemies) e.update(dt); this.enemies = this.enemies.filter(e => !e.dead); }
    (this.head ||= new THREE.Vector3()).copy(p.pos).y += 1.6;
    for (const n of Object.values(this.npcs)) { n.mesh.visible = n.zone === w.zone; if (n.mesh.visible) { const near = n.pos.distanceTo(p.pos) < 7; if (near && !n.walk) { const t = Math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z); const d = Math.atan2(Math.sin(t - n.mesh.rotation.y), Math.cos(t - n.mesh.rotation.y)); n.mesh.rotation.y += d * Math.min(1, dt * 4); } const far = n.pos.distanceTo(this.cam.position); this.world.feet = p.pos; n.mesh.userData.far = far > 24; n.mesh.userData.lookAt((near || n.stare) && this.mode === 'play' ? this.head : null); n.mesh.userData.talk(this.talkTo === n || this.speaking === n.id); if (far < 95) n.mesh.userData.tick(dt, n.v || 0); } } for (const v of this.villagers) { v.mesh.visible = w.zone === 'world' && s.ch !== 9 && !v.home; const f = v.mesh.position.distanceTo(this.cam.position); v.mesh.userData.far = f > 24; if (v.mesh.visible && f < 95) v.mesh.userData.tick(dt, v.v || 0); }
    for (const k in this.temp) { const m = this.temp[k]; if (m.userData.tick) { const wk = m.userData.walk > 0; if (wk) { m.userData.walk -= dt; m.position.z += dt * 0.55; } m.userData.tick(dt, wk ? 1.2 : 0); } }
    for (const q of w.props.values()) if (q.shown && q.it.zone === w.zone) { const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); q.glint.visible = d < 9 && !this.shot && !this.fx3.lock && (q.it.keep || !s.used[q.it.id]) && !(q.it.keep && ['door', 'exit'].includes(q.it.prop) && d > 5); if (q.glint.visible) { q.glint.rotation.y = this.t * 2; q.glint.material.opacity = Math.min(1, (9 - d) / 3) * (0.65 + Math.sin(this.t * 4) * 0.3); } }
    if (this.shot) { const h = this.shot; h.t += dt; const k = Math.min(1, h.t / h.d); this.cam.position.lerpVectors(h.a, h.b, k * k * (3 - 2 * k)); this.cam.lookAt(h.l); p.mesh.visible = false; if (h.a.distanceTo(p.pos) < 12 && w.zone === 'world' && s.ch !== 9) p.mesh.visible = true; if (w.zone === 'sanctuary') p.mesh.visible = !this.temp.past && !this.temp.mir; } else if (this.mode === 'play' && this.fx3.lock) p.mesh.visible = false; else if (this.mode === 'play') { p.camera(this.cam, dt); if (this.talkTo) { const n = this.talkTo.pos, dx = p.pos.x - n.x, dz = p.pos.z - n.z, l = Math.hypot(dx, dz) || 1; this.cam.position.set(n.x + dx / l * 1.9 + dz / l * 0.5, n.y + (CAST[this.talkTo.id].height || 1.8) * 0.95, n.z + dz / l * 1.9 - dx / l * 0.5); this.cam.lookAt(n.x - dz / l * 0.85, n.y + (CAST[this.talkTo.id].height || 1.8) * 0.84, n.z + dx / l * 0.85); p.mesh.visible = false; } }
    if (this.mode === 'play' && !this.shot && dt && !this.fast) this.routines(dt); this.soundscape(real); if (this.photo) { const c = this.photo, k = c.keys, sp = (k.ShiftLeft ? 9 : 3.5) * real, f = new THREE.Vector3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)), r = new THREE.Vector3(-Math.cos(c.yaw), 0, Math.sin(c.yaw)); const n = c.pos.clone().addScaledVector(f, ((k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0)) * sp).addScaledVector(r, ((k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0)) * sp); n.y += ((k.KeyR ? 1 : 0) - (k.KeyF ? 1 : 0)) * sp; n.y = Math.max(n.y, w.ground(n.x, n.z) + 0.25); if (n.distanceTo(p.pos) < 26 && !w.solid(n.x, n.y, n.z)) c.pos.copy(n); this.cam.position.copy(c.pos); this.cam.fov = c.fov; this.cam.updateProjectionMatrix(); this.cam.lookAt(c.pos.clone().add(f)); this.cam.rotateZ(c.roll); p.mesh.visible = true; }
    w.update(dt, this.t, this.titleScene ? this.titleScene.focus : this.shot ? this.cam.position : p.pos); if (this.mode === 'play' && !lock) { this.ui.hud_(p.yaw, p.pos, dt); const t = this.aimed = this.target(); this.ui.prompt(this.player.grab ? 'Let go' : t?.label); } this.fx3.frame(real); this.fx3.render();
  }
  world1(dt) {
    this.life2.update(dt); this.life.update(dt); this.haunt.update(dt); const cr = this.world.crates.find(c => c.zone === 'school' && this.world.zone === 'school'); if (cr && !this.state.flags.plate) { const [px, pz] = anchor('school', 'p'); if (Math.hypot(cr.x - px, cr.z - pz) < 0.8) { this.state.flags.plate = true; this.sfx('power'); this.ui.caption('The plate sinks. Across the room, a lamp warms up.'); this.changed(); } }
    const s = this.state, w = this.world, p = this.player.pos; if ((this.trT = (this.trT || 0) - dt) < 0) { this.trT = 0.2; let ch = false; for (const t of TRIGGERS) { const flag = t.at(-2), c = t.at(-1); if (t[0] !== w.zone || s.flags[flag] || !met(c, s)) continue; const [x, z, r] = typeof t[1] === 'string' ? [...anchor(t[0], t[1]), t[2]] : [t[1], t[2], t[3]]; if (Math.hypot(p.x - x, p.z - z) < r && (flag !== 'chasm' || this.player.grounded)) { s.flags[flag] = true; ch = true; } } if (w.zone === 'world') for (const k in PLACE_NAMES) if (!s.places[k] && Math.hypot(p.x - PLACES[k][0], p.z - PLACES[k][1]) < PLACES[k][2] + 4) { s.places[k] = true; this.ui.toast(PLACE_NAMES[k], 'Added to your map.'); } if (ch) { this.changed(); this.save(); } if (s.flags.safe && w.skyName === 'storm') w.setSky('fog'); }
    if (w.zone === 'world' && s.ch !== 3) { const k = this.skyNow(); if (k !== w.skyName) { w.rate = 0.045; w.setSky(k); this.zoneMood(true); this.refresh(); } }
    if ((this.svT = (this.svT || 0) + dt) > 20 && this.player.grounded && !this.danger()) { this.svT = 0; this.save(); }
    // The archive collapse.
    if (this.collapse > 0) { this.collapse -= dt; this.ui.timer.textContent = Math.ceil(this.collapse); w.flicker = 0.5 + Math.random() * 0.5; if (w.zone !== 'arch') { this.collapse = 0; w.flicker = 1; } else if (this.collapse <= 0) { this.collapse = 75; this.faint(); } } this.ui.timer.classList.toggle('hidden', !(this.collapse > 0)); if (s.ch === 6 && w.zone === 'arch' && !this.collapse && s.ev.E26 && s.ev.E27 && !s.flags.escaped) this.collapse = 75;
    // The white fog in the Silent Valley.
    let white = 0; if (s.ch === 9 && w.zone === 'world') { const [vx, vz] = PLACES.valley, d = Math.hypot(p.x - vx, p.z - vz); const lit = ['l1', 'l2', 'l3', 'l4']; if (d < 50 && !lit.every(l => s.flags[l])) { const safe = Math.min(...lit.filter(l => s.flags[l]).map(l => { const q = w.props.get(l); return Math.hypot(p.x - q.x, p.z - q.z); }), Math.hypot(p.x - vx + 4, p.z - vz + 40), 99); white = Math.max(0, Math.min(1, (safe - 19) / 10)); if (white > 0.35) { s.hp -= dt * 5 * white; this.player.regen = 0; if (s.hp <= 0) this.faint(); } } } w.fogBoost = 1 + white * 7; this.ui.white.style.opacity = white * 0.35;
  }
}
