// Everything that can be carried. Evidence and keys come from the case itself and are only shown here,
// so nothing essential can be thrown away.
import { EVIDENCE } from './evidence.js';
const I = (cat, name, desc, x = {}) => ({ cat, name, desc, ...x });
export const ITEMS = {
  flashlight: I('Tools', 'Flashlight', 'A steel torch, heavy enough to argue with. Drains its battery while lit, and never quite goes out.', { tool: 1, use: 'Switch on or off' }),
  compass: I('Tools', 'Compass', 'Marks places you know, and the way to your next objective, along the top of the screen.', { tool: 1, use: 'Take a bearing' }),
  map: I('Tools', 'Map', 'A folding map of the Frontier. It fills in as you walk, and lets you return to places you know.', { tool: 1, use: 'Open the map' }),
  magnifier: I('Tools', 'Magnifying glass', 'Finds what a glance misses. Points toward the nearest clue you haven\'t examined, even a well hidden one.', { tool: 1, use: 'Look closely' }),
  camera: I('Tools', 'Camera', 'An instant camera. Photographs are kept with your collectibles.', { tool: 1, use: 'Take a photograph' }),
  radio: I('Tools', 'Hand radio', 'Picks up machines that are still running: recorders, transmitters. The stronger the tone, the closer they are.', { tool: 1, use: 'Sweep for signals' }),
  rope: I('Tools', 'Climbing rope', 'Thirty metres, with a hook. Fits the iron rings somebody has set into the rock.', { tool: 1, use: 'Look for an anchor' }),
  lockpicks: I('Tools', 'Lockpicks', 'A roll of thin steel. Opens the old strongboxes people left behind.', { tool: 1, use: 'Look for a lock' }),
  battery: I('Tools', 'Battery', 'Fresh. Fills the flashlight.', { stack: 9, use: 'Load the flashlight', drop: 1 }),
  medkit: I('Medical supplies', 'Field dressing', 'Gauze, tape, iodine. Restores half your health.', { stack: 6, use: 'Dress your wounds', drop: 1 }),
  ...Object.fromEntries([['Ashwood, the square', 'A summer crowd round the well. Every face is turned the same way.'], ['The river bridge, complete', 'The middle is still there. Somebody has written "fixed it!" on the back.'], ['Blackpine in snow', 'Pretty. The postmark has been cut out.'], ['Hollow Mountain at sunrise', 'Printed the wrong way round. The shadow falls uphill.'], ['The monastery bell', '"You can hear it from everywhere!" the caption promises.'], ['The settlement school', 'Forty children on the steps, and one gap in the front row.'], ['The watchtower', 'There is a light on in the picture. It was taken at noon.'], ['Greetings from the Silent Valley', 'No picture. A blank card with a stamp.']].map(([n, d], i) => ['card' + (i + 1), I('Collectibles', 'Postcard: ' + n, d)])),
};
export const TOOLS = Object.keys(ITEMS).filter(k => ITEMS[k].tool); export const CATEGORIES = ['Tools', 'Evidence', 'Documents', 'Collectibles', 'Medical supplies', 'Quest items'];
export const KIT = [['flashlight', 1], ['compass', 1], ['map', 1], ['battery', 2]];
const KEYS = [['E24', 'The Hermit\'s key', { flags: ['escaped'] }], ['E31', 'Access key', null]]; const FLAGKEYS = [['room4key', 'Key marked "linen"', 'From the hook behind the bar. It opens Room Four.', 'room4'], ['admin_key', 'Archive keys', 'Upper and inner. For the steel hatch in the settlement.', 'escaped'], ['fuse1', 'Ceramic fuse', 'Fits the generator in the cave.', 'cave_power'], ['fuse2', 'Second ceramic fuse', 'Fits the generator in the cave.', 'cave_power'], ['reel1', 'Reel, first part', 'A third of a recording.', 'never'], ['reel2', 'Reel, second part', 'A third of a recording.', 'never'], ['reel3', 'Reel, third part', 'A third of a recording.', 'never']];
/** The full inventory as the player sees it: carried items, then the case. */
export function listInventory(s) {
  const out = Object.entries(s.inv).filter(([k, n]) => ITEMS[k] && n > 0).map(([id, n]) => ({ id, n, ...ITEMS[id] }));
  for (const id of Object.keys(s.ev)) { const e = EVIDENCE[id], key = KEYS.find(k => k[0] === id); out.push({ id, n: 1, cat: key ? 'Quest items' : e.cat === 'document' ? 'Documents' : 'Evidence', name: e.title, desc: e.desc, evidence: true, icon: key ? 'key' : e.cat }); }
  for (const [f, name, desc, spent] of FLAGKEYS) if (s.flags[f] && !(s.flags[spent] || (/^reel/.test(f) && s.ev.E36))) out.push({ id: f, n: 1, cat: 'Quest items', name, desc, quest: true, icon: /reel/.test(f) ? 'audio' : /fuse/.test(f) ? 'battery' : 'key' }); return out;
}
/** Adds to a stack. Returns how many fitted. */
export function give(s, id, n = 1) { const d = ITEMS[id]; if (!d) return 0; const had = s.inv[id] || 0, max = d.stack || 1, now = Math.min(max, had + n); s.inv[id] = now; if (!s.equip && d.tool) s.equip = id; return now - had; }
export function spend(s, id) { if (!(s.inv[id] > 0)) return false; if (--s.inv[id] === 0) delete s.inv[id]; return true; }
/** Only stackable supplies can be dropped. */
export function discard(s, id) { return !!ITEMS[id]?.drop && spend(s, id); }
export function equip(s, id) { if (id && !(ITEMS[id]?.tool && s.inv[id])) return false; s.equip = id; return true; }
export const ICON = {
  flashlight: 'M6 30l6 6 14-13 6-1 8-8-8-8-8 8-1 6zM33 7l8 8M12 28l4 4', compass: 'M24 6a18 18 0 1 0 .1 0M31 17l-4 10-10 4 4-10zM24 6v4M24 38v4M6 24h4M38 24h4', map: 'M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4zM18 8v28M30 12v28', magnifier: 'M20 8a12 12 0 1 0 .1 0M29 29l12 12', camera: 'M6 15h9l3-5h12l3 5h9v24H6zM24 19a8 8 0 1 0 .1 0', radio: 'M12 16h24v26H12zM17 16V5M18 22h12M18 27h12M20 35a2 2 0 1 0 .1 0M30 35a2 2 0 1 0 .1 0', rope: 'M24 8c12 0 16 6 16 10s-6 9-16 9S8 22 8 18s4-10 16-10M8 18v10c0 5 6 9 16 9s16-4 16-9V18M40 28c2 6-2 12-8 12', lockpicks: 'M9 39L33 15l4 2 3-3-4-6-6 4 1 3M17 41l22-22M8 30l8 8', battery: 'M9 15h28v18H9zM37 20h4v8h-4M16 24h8M20 20v8M29 24h4', medkit: 'M7 16h34v24H7zM17 16v-6h14v6M24 21v14M17 28h14',
  card: 'M7 11h34v26H7zM24 15v18M29 20h8M29 25h8M29 30h5M11 30l5-7 4 5', key: 'M16 15a8 8 0 1 0 .1 0M21 28l19-1v7h-5v-4h-5', physical: 'M12 30c0-10 4-20 10-20 5 0 5 8 4 14-1 5 0 8 3 10M14 38h16M20 18v8', document: 'M12 6h18l7 7v29H12zM30 6v7h7M17 20h15M17 26h15M17 32h10', audio: 'M6 12h36v24H6zM16 19a5 5 0 1 0 .1 0M32 19a5 5 0 1 0 .1 0M21 24h6', testimony: 'M7 9h34v22H22l-8 8v-8H7zM14 17h20M14 23h13', environment: 'M24 8a16 16 0 1 0 15 11M28 18a9 9 0 0 1 0 13M32 14a15 15 0 0 1 1 20', personal: 'M8 28c8 1 11-4 14-9 3-5 9-5 11-1l6 2-5 3c0 9-8 14-17 12l-7 4 3-6',
};
export const iconFor = it => ICON[it.icon] || ICON[it.id] || (/^card/.test(it.id) ? ICON.card : ICON.document);
