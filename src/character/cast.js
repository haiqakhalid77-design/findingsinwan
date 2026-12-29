// Which model plays whom, and the player's wardrobe.
export const HEROES = [
  { id: 'hero1', name: 'Trail runner', note: 'Maroon shell, pack, cap', hat: 1, pack: 1 }, { id: 'hero2', name: 'Woodcutter', note: 'Plaid overshirt, beanie', hat: 1 }, { id: 'hero3', name: 'Climber', note: 'Softshell, topknot, cap', hat: 1 },
  { id: 'hero4', name: 'Fieldworker', note: 'Green field jacket, braid' }, { id: 'hero5', name: 'Trekker', note: 'Quilted vest, long hair' }, { id: 'hero6', name: 'Expedition', note: 'Storm jacket, pack, beanie', hat: 1, pack: 1 },
];
export const COLOURS = { none: null, pine: '#3f5b48', slate: '#46586a', rust: '#96482c', sand: '#b39a6b', plum: '#5b3d52', charcoal: '#33373a', moss: '#6a7040', ivory: '#cfc8b4', navy: '#27364f' };
export const HAIR = { none: null, black: '#1d1a19', brown: '#4d3222', auburn: '#7d3a20', blond: '#b98f4e', grey: '#8d8c88', white: '#dcd9d0' };
export const HATS = ['none', 'beanie', 'cap', 'brim']; export const PACKS = ['none', 'expedition', 'light', 'satchel'];
/** The investigator's own name. Returns '' if usable, or the reason it isn't. */
export function nameProblem(v) { const n = String(v ?? '').trim(); if (!n) return 'Enter a name.'; if (n.length > 20) return 'Use 20 characters or fewer.'; if (!/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u.test(n)) return 'Use letters, spaces, dashes or apostrophes.'; if (/s\s*[iy]\s*n\s*w\s*a\s*n/i.test(n.normalize('NFKD').replace(/[\p{M}'.-]/gu, ''))) return 'That is who you are looking for. Use your own name.'; return ''; }
export const LOOK = { name: '', model: 'hero6', jacket: 'none', trousers: 'none', boots: 'none', hair: 'none', gloves: true, hat: 'none', hatColour: 'charcoal', pack: 'none', packColour: 'moss' };
/** Anything unknown falls back to the default, so an old or edited save can't break the model. */
export function cleanLook(l) {
  const o = { ...LOOK }; if (!l || typeof l !== 'object') return o; if (typeof l.name === 'string' && !nameProblem(l.name)) o.name = l.name.trim(); if (HEROES.some(h => h.id === l.model)) o.model = l.model;
  for (const k of ['jacket', 'trousers', 'boots', 'hatColour', 'packColour']) if (l[k] in COLOURS) o[k] = l[k]; if (l.hair in HAIR) o.hair = l.hair; if (HATS.includes(l.hat)) o.hat = l.hat; if (PACKS.includes(l.pack)) o.pack = l.pack; o.gloves = l.gloves !== false; const h = HEROES.find(x => x.id === o.model); if (h.hat) o.hat = 'none'; if (h.pack) o.pack = 'none'; return o;
}
// Idle and walk give each person their own body language. gestures play while they talk.
export const CAST = {
  mara: { model: 'mara', idle: 'standing_idle', walk: 'standard_walk', gestures: ['thankful', 'head_nod_yes', 'shrugging'], height: 1.62 }, elias: { model: 'elias', idle: 'neutral_idle', walk: 'standard_walk', gestures: ['dismissing_gesture', 'acknowledging', 'shrugging'], height: 1.76 },
  rowan: { model: 'rowan', idle: 'look_around_idle', walk: 'standard_walk', gestures: ['pointing_forward', 'head_nod_yes', 'shrugging'], height: 1.85 }, silas: { model: 'silas', idle: 'bored_idle', walk: 'standard_walk', gestures: ['acknowledging', 'dismissing_gesture', 'head_nod_yes'], height: 1.78 },
  hermit: { model: 'hermit', idle: 'sad_idle', walk: 'injured_walk', gestures: ['shrugging', 'thankful', 'dismissing_gesture'], height: 1.72 }, watcher: { model: 'watcher', idle: 'neutral_idle', walk: 'standard_walk', gestures: ['acknowledging', 'head_nod_yes'], height: 1.9, still: 0.55 },
  scav1: { model: 'scav1', idle: 'orc_idle', walk: 'brutal_walk' }, scav2: { model: 'scav2', idle: 'orc_idle', walk: 'brutal_walk' }, custodian: { model: 'custodian', idle: 'orc_idle', walk: 'brutal_walk', attack: 'heavy_weapon_swing' }, tam: { model: 'tam', idle: 'bored_idle', walk: 'injured_walk', height: 1.68 }, ines: { model: 'ines', idle: 'look_around_idle', height: 1.7 }, pell: { model: 'pell', idle: 'standing_idle', height: 1.3 }, echo: { model: 'echo', idle: 'neutral_idle', walk: 'standard_walk' },
};
