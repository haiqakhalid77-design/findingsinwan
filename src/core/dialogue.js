// Dialogue engine. Decides what may be said and what it changes. The language model never does.
import { met } from './state.js';
import { run } from './actions.js';
import { TOPICS, PRESENT, DEFLECT, GREET } from '../story/dialogue.js';
import { NPCS, BIBLE } from '../story/bible.js';

export const greeting = (npc, s) => GREET[npc].find(([c]) => met(c, s))[1];
export const topicsFor = (npc, s) => TOPICS[npc].filter(t => met(t.when, s));
export const factsFor = (npc, s) => NPCS[npc].facts.filter(f => met(f.when, s)).map(f => f.text);

export function npcState(npc, s) {
  if (s.flags.revealed) return 'Knows everything is out';
  if (!s.topics[npc]) return 'Unmet';
  if (s.flags[npc + '_confronted'] || s.flags[npc + '_echo'] || s.flags[npc + '_admits']) return 'Contradiction exposed';
  if (s.trust[npc] >= 2) return 'Trusts you';
  if (s.trust[npc] <= -2) return 'Guarded';
  if (Object.keys(s.topics).some(k => k.startsWith(npc + ':E'))) return 'Shown evidence';
  return 'First interview';
}
const words = t => t.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
/** Offline intent matching: keyword overlap against topics that are currently allowed. */
export function matchTopic(text, topics) {
  const w = new Set(words(text)); let best = null, score = 0;
  for (const t of topics) {
    let n = 0; for (const k of t.keys) if (w.has(k)) n++;
    n += words(t.label).filter(x => x.length > 4 && w.has(x)).length;
    if (n > score) { score = n; best = t; }
  }
  return score > 0 ? best : null;
}
export function log(s, npc, q, a) {
  s.log.push({ npc, q, a, ch: s.ch }); if (s.log.length > 80) s.log.shift();
}
export async function askTopic(g, npc, topic) {
  const s = g.state;
  if (!topicsFor(npc, s).includes(topic)) return null;      // validated again at the moment of use
  const first = !s.topics[npc + ':' + topic.id];
  s.topics[npc] = true;
  // A topic with choices only counts as asked once a choice is made, so leaving early never locks it.
  if (!topic.choices) s.topics[npc + ':' + topic.id] = true;
  log(s, npc, topic.label, topic.say);
  if (first && !topic.choices) await run(g, topic.do);
  return { text: topic.say, choices: first ? topic.choices : null, topic };
}
/** A topic with choices only takes effect once a choice is made. */
export async function choose(g, npc, topic, idx) {
  const c = topic.choices[idx];
  if (g.state.topics[npc + ':' + topic.id]) return c.say;
  g.state.topics[npc + ':' + topic.id] = true;
  await run(g, [...(topic.do || []), ...c.do]);
  log(g.state, npc, c.label, c.say);
  return c.say;
}
export async function present(g, npc, id) {
  const s = g.state; const p = PRESENT[npc]?.[id];
  s.topics[npc] = true;
  if (!s.ev[id]) return null;
  if (!p || !met(p.when, s)) return { text: deflect(npc, s), authored: false };
  const k = `${npc}:${id}`;
  if (!s.topics[k]) { s.topics[k] = true; await run(g, p.do); }
  log(s, npc, `[shows ${id}]`, p.say);
  return { text: p.say, authored: true };
}
export const deflect = (npc, s) => DEFLECT[npc][s.log.length % DEFLECT[npc].length];

// ---- Canon guard: anything the model writes must pass this ----------------
const SPOILER = [
  /\byou(?:'|’)?(?:re| are| were| must be)\s+(?:really\s+)?sinwan\b/i, /\bsinwan\s+(?:is|was|are)\s+(?:you\b|standing|here\b|right)/i, /\byour (?:real |own |true )?name\b/i,
  /\becho-?0?1\b.*\byou\b/i, /\byou\b.*\b(?:subject|the patient)\b/i,
];
const GENDER = /\bsinwan\b[^.!?]{0,80}\b(?:he|she|him|her|his|hers|man|woman|boy|girl|son|daughter|brother|sister|husband|wife|father|mother|doctor|teacher|soldier|farmer)\b|\b(?:he|she)\b[^.!?]{0,40}\bsinwan\b/i;
const NAMES = new Set(BIBLE.canonNames.flatMap(n => [n, n + "'s", n + '’s']));
export function violatesCanon(line, s) {
  if (!line || line.length > 600) return 'length';
  if (!s.flags.revealed && SPOILER.some(r => r.test(line))) return 'spoiler';
  if (!s.flags.revealed && GENDER.test(line)) return 'identity';
  if (s.ch < 4 && /project echo/i.test(line)) return 'early';
  if (/\b(19|20)\d\d\b/.test(line)) return 'date';
  // Capitalised words in mid-sentence that aren't canon are invented people or places.
  for (const m of line.matchAll(/[a-z,;]\s+([A-Z][a-z'’]+)/g)) if (!NAMES.has(m[1]) && !/^I(['’]|$)/.test(m[1])) return 'invented name: ' + m[1];
  return null;
}
