// Game state, conditions and saving. No DOM or rendering here, so tests can run it.
import { EVIDENCE, HIDDEN } from '../story/evidence.js';
import { LINKS, THEORIES } from '../story/board.js';
import { CHAPTERS } from '../story/chapters.js';
import { ITEMS } from '../story/items.js';
import * as store from './storage.js';
export { store };

export const SAVE_VERSION = 1;
export const fresh = () => ({
  v: SAVE_VERSION, ch: 1, flags: {}, ev: {}, links: [], threads: [], trust: { mara: 0, elias: 0, rowan: 0, silas: 0, hermit: 0, watcher: 0 },
  used: {}, topics: {}, log: [], completed: [], endings: [], zone: 'world', pos: null, hp: 100, places: {}, inv: {}, equip: null, battery: 100, warm: 100, ach: {}, seen: {}, time: 0, chAt: 0, at: 0, prints: [], cards: {}, assists: 0,
});

/** Conditions about the live world (is it night, is the lamp on). The game fills these in; without it they pass. */
export const hooks = {};
/** The one condition language used by every piece of story data. */
export function met(c, s) {
  if (!c) return true;
  if (c.ch && s.ch < c.ch) return false;
  if (c.maxCh && s.ch > c.maxCh) return false;
  if (c.flags && !c.flags.every(f => s.flags[f])) return false;
  if (c.not && c.not.some(f => s.flags[f])) return false;
  if (c.ev && !c.ev.every(e => s.ev[e])) return false;
  if (c.noev && c.noev.some(e => s.ev[e])) return false;
  if (c.links && !c.links.every(l => s.links.includes(l))) return false;
  if (c.items && !c.items.every(i => s.inv[i] > 0)) return false;
  if (c.fn && !(hooks[c.fn]?.(s) ?? true)) return false;
  if (c.trust && !Object.entries(c.trust).every(([k, v]) => s.trust[k] >= v)) return false;
  return true;
}

/** Text that changes with the case: a plain string, or [[condition, text], ...] where the first match wins. */
export const pick = (t, s) => (Array.isArray(t) ? t.find(([c]) => met(c, s))?.[1] : t);
export const chapterDef = s => CHAPTERS[s.ch - 1];
export const chapterDone = s => chapterDef(s).objectives.every(o => met(o.done, s));
export const theoryStatus = (t, s) => t.rules.find(([c]) => met(c, s))[1];
export const visibleTheories = s => THEORIES.filter(t => met(t.when, s)).map(t => ({ ...t, status: theoryStatus(t, s) }));
export const hiddenCount = s => HIDDEN.filter(h => s.ev[h]).length;
export const canEnding = (id, s) => id !== 'C' || (hiddenCount(s) >= 5 && s.links.includes('I_again'));
export const evidenceCount = s => Object.keys(s.ev).length;

/** Join two board items. Returns {valid, link, repeat}. Never punishes a wrong guess. */
export function connect(s, a, b) {
  const has = x => x.includes(':') || s.ev[x];
  if (a === b || !has(a) || !has(b)) return { valid: false, invalid: true };
  const l = LINKS.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  if (l) {
    if (s.links.includes(l.id)) return { valid: true, link: l, repeat: true };
    s.links.push(l.id);
    return { valid: true, link: l };
  }
  const k = [a, b].sort().join('|');
  if (!s.threads.includes(k)) s.threads.push(k);
  return { valid: false };
}

/** Move to the next chapter. Refuses unless every required objective is validated. */
export function completeChapter(s) {
  if (!chapterDone(s)) return false;
  if (!s.completed.includes(s.ch)) s.completed.push(s.ch);
  if (s.ch < 10) s.ch++;
  return true;
}

const okObj = (v, d) => (v && typeof v === 'object' && !Array.isArray(v) ? v : d);
/** Repair whatever is in storage into a playable state. Returns null if hopeless. */
export function load(raw) {
  let d; try { d = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!okObj(d) || !Number.isInteger(d.ch) || d.ch < 1 || d.ch > 10 || d.v > SAVE_VERSION) return null;
  const f = fresh(); const s = { ...f, ...d, v: SAVE_VERSION };
  for (const k of ['flags', 'used', 'topics', 'places', 'cards', 'ev', 'ach', 'seen']) s[k] = okObj(d[k], {});
  s.trust = { ...f.trust, ...okObj(d.trust, {}) };
  for (const k of ['links', 'threads', 'log', 'completed', 'endings']) s[k] = Array.isArray(d[k]) ? d[k] : [];
  const num = n => Number.isFinite(n); s.prints = (Array.isArray(d.prints) ? d.prints : []).filter(t => Array.isArray(t) && t.length < 60 && t.every(p => Array.isArray(p) && p.length === 3 && p.every(num))).slice(0, 3);
  s.ev = Object.fromEntries(Object.entries(s.ev).filter(([k]) => EVIDENCE[k]));
  s.inv = Object.fromEntries(Object.entries(okObj(d.inv, {})).filter(([k, n]) => ITEMS[k] && Number.isInteger(n) && n > 0).map(([k, n]) => [k, Math.min(n, ITEMS[k].stack || 1)])); if (!s.inv[s.equip]) s.equip = null; s.warm = Number.isFinite(d.warm) ? Math.max(0, Math.min(100, d.warm)) : 100; s.battery = Number.isFinite(d.battery) ? Math.max(0, Math.min(100, d.battery)) : 100;
  s.links = s.links.filter(l => LINKS.some(x => x.id === l));
  return s;
}
export const save = (s, slot = 'auto') => store.set(slot, s);
export const read = (slot = 'auto') => { const r = store.get(slot); return r ? load(r) : null; };
export const erase = slot => store.remove(slot);
// Snapshots of clues are shared by every save slot, and stay in this browser, to keep saves small.
export const readShots = () => Object.fromEntries(Object.entries(store.get('shots') || {}).filter(([k, v]) => EVIDENCE[k] && /^data:image\/jpeg;base64,/.test(v)));
export const saveShots = o => store.set('shots', o);
export const readPhotos = () => { const l = store.get('photos'); return Array.isArray(l) ? l.filter(p => /^data:image\/jpeg;base64,/.test(p?.url)) : []; };
export const savePhotos = l => store.set('photos', l);
export const readSettings = () => { const o = store.get('settings'); return o && typeof o === 'object' ? { ...o } : {}; };
export const saveSettings = o => { store.set('settings', o); };
