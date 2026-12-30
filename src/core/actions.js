// Runs authored story actions. The host supplies presentation (say, puzzle, go...).
import { met, pick } from './state.js';
import { EVIDENCE } from '../story/evidence.js';
import { RULES } from '../story/interactables.js';
import { give, ITEMS } from '../story/items.js';
import { TOWERS } from '../story/puzzles.js';

export function addEvidence(g, id) {
  const s = g.state;
  if (s.ev[id] || !EVIDENCE[id]) return false;
  s.ev[id] = { t: Math.round(s.time), ch: s.ch, zone: s.zone };
  g.onEvidence?.(EVIDENCE[id]);
  return true;
}
export function applyRules(g) {
  for (const r of RULES) if (met(r.when, g.state)) for (const a of r.do) { if (a.ev) addEvidence(g, a.ev); if (a.flag) g.state.flags[a.flag] = true; }
}
export async function run(g, actions = []) {
  const s = g.state;
  for (const a of actions) {
    if (a.ev) addEvidence(g, a.ev);
    else if (a.item) { const n = give(s, ...a.item); g.onItem?.(a.item[0], n, ITEMS[a.item[0]]); }
    else if (a.flag) s.flags[a.flag] = true;
    else if (a.trust) s.trust[a.trust[0]] = Math.max(-5, Math.min(5, s.trust[a.trust[0]] + a.trust[1]));
    else if (a.say) await g.say(a.say);
    else if (a.talk) await g.talk(a.talk);
    else if (a.sound) g.sound?.(a.sound);
    else if (a.go) await g.go(...a.go);
    else if (a.ifThen) { if (met(a.ifThen[0], s)) await run(g, a.ifThen[1]); }
    else if (a.fn) await g.fn(a.fn);
    else if (a.tower) await tower(g, a.tower);
    else if (a.puzzle) { if (!(await g.puzzle(a.puzzle))) { applyRules(g); g.changed?.(); return false; } await run(g, a.solved); }
    applyRules(g);
  }
  g.changed?.();
  return true;
}
async function tower(g, id) {
  const s = g.state;
  if (s.flags.towers) return g.say('It hums to itself. The other two answer.');
  g.sound?.('tower' + id);
  const seq = (g.towerSeq ||= []);
  if (seq.includes(id)) return g.say(`This one is already awake: ${TOWERS.sounds[id].text}.`);
  if (TOWERS.order[seq.length] !== id) { g.towerSeq = []; g.sound?.('distort'); return g.say(`It plays ${TOWERS.sounds[id].text}. Then a voice, dragged out of shape: "Not like that. You know the order." The masts fall silent.`); }
  seq.push(id);
  if (seq.length === 3) { s.flags.towers = true; await g.say('One long, low tone. All three masts sing together, and the wind drops, and then every dog-shaped thing in the forest starts running.\n\nThe weather is breaking. Get back to the hut.'); g.fn?.('storm'); } else await g.say(`It answers with ${TOWERS.sounds[id].text}, and stays awake.`);
}
/** Try an interactable. All gating is here, so nothing can complete a mission by another route. */
export async function interact(g, it) {
  const s = g.state;
  if (!met(it.when, s)) return;
  if (it.need && !met(it.need, s)) return g.say(it.needSay);
  if (s.used[it.id] && !it.keep) return g.say(pick(it.again, s) || 'Nothing more here.');
  const ok = await run(g, it.do);
  if (ok) { s.used[it.id] = true; g.changed?.(); }
}
