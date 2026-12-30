// Saves live in three places: memory (what the game reads), this browser (works offline) and the player's
// account (works anywhere). The newest copy wins when they differ.
const mem = new Map(); const timers = new Map(); const pending = new Map(); let prefix = 'wildfrontier.'; let remote = false; let onStatus = () => {};
const ls = () => (typeof localStorage === 'undefined' ? null : localStorage); const LOCAL_ONLY = new Set(['shots', 'photos', 'watched']);
const parse = t => { try { return JSON.parse(t); } catch { return null; } };
export const status = f => { onStatus = f; };
export function get(slot) { if (mem.has(slot)) return mem.get(slot).data; const v = parse(ls()?.getItem(prefix + slot) ?? 'null'); if (v === null) return null; const w = v.__at ? { at: v.__at, data: v.data } : { at: 0, data: v }; mem.set(slot, w); return w.data; }
export function set(slot, data) {
  const w = { at: Date.now(), data: structuredClone(data) }; mem.set(slot, w); let ok = true; try { ls()?.setItem(prefix + slot, JSON.stringify({ __at: w.at, data })); } catch { ok = false; }
  if (remote && !LOCAL_ONLY.has(slot)) { pending.set(slot, w); clearTimeout(timers.get(slot)); timers.set(slot, setTimeout(() => push(slot), 700)); } return ok || remote;
}
export function remove(slot) { mem.delete(slot); pending.delete(slot); ls()?.removeItem(prefix + slot); if (remote) fetch('/api/saves/' + slot, { method: 'DELETE' }).catch(() => {}); }
async function push(slot, keepalive = false) {
  const w = pending.get(slot); if (!w) return; pending.delete(slot); const body = JSON.stringify(w);
  try { const r = await fetch('/api/saves/' + slot, { method: 'PUT', headers: { 'content-type': 'application/json' }, body, keepalive: keepalive && body.length < 60000 }); onStatus(r.ok ? 'saved' : r.status === 401 ? 'signed-out' : 'local'); } catch { if (!pending.has(slot)) pending.set(slot, w); onStatus('local'); }
}
export const flush = keep => Promise.all([...pending.keys()].map(s => push(s, keep)));
/** Called once after sign-in. Merges the account's saves with this browser's, newest first. */
export async function connect(userId) {
  const old = 'wildfrontier.'; prefix = `wf.${userId}.`; mem.clear(); remote = true; const cloud = await fetch('/api/saves').then(r => (r.ok ? r.json() : null)).catch(() => null); if (!cloud) onStatus('local');
  // Progress made before accounts existed belongs to whoever signs in first with an empty account.
  if (cloud && !Object.keys(cloud).length && !ls()?.getItem(prefix + 'auto') && ls()?.getItem(old + 'auto')) for (const k of Object.keys(ls())) if (k.startsWith(old)) { const s = k.slice(old.length), v = parse(ls().getItem(k)); if (v) set(s, v); ls().removeItem(k); }
  for (const [s, w] of Object.entries(cloud || {})) { get(s); if (w.at >= (mem.get(s)?.at ?? -1)) { mem.set(s, w); try { ls()?.setItem(prefix + s, JSON.stringify({ __at: w.at, data: w.data })); } catch { /* full */ } } }
  for (const k of Object.keys(ls() || {})) if (k.startsWith(prefix)) { const s = k.slice(prefix.length); get(s); const w = mem.get(s); if (cloud && w && !LOCAL_ONLY.has(s) && w.at > (cloud[s]?.at ?? -1)) { pending.set(s, w); push(s); } }
  addEventListener('pagehide', () => flush(true)); addEventListener('online', () => flush());
}
export function disconnect() { remote = false; mem.clear(); prefix = 'wildfrontier.'; }
