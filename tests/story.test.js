import { DRIFTS, FOLLOWED, HAUNTS, NOTEBOOK } from '../src/story/secrets.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, met, load, connect, completeChapter, chapterDone, canEnding, visibleTheories } from '../src/core/state.js';
import { interact, applyRules } from '../src/core/actions.js';
import { topicsFor, askTopic, choose, present, violatesCanon, matchTopic } from '../src/core/dialogue.js';
import { CHAPTERS } from '../src/story/chapters.js';
import { EVIDENCE } from '../src/story/evidence.js';
import { LINKS, NODES, THEORIES, QUESTIONS, SIDE } from '../src/story/board.js';
import { INTERACTABLES, TRIGGERS, SPOTS, EXITS, RULES } from '../src/story/interactables.js';
import { TOPICS, PRESENT, GREET, DEFLECT, VILLAGERS } from '../src/story/dialogue.js';
import { PUZZLES, TOWERS } from '../src/story/puzzles.js';
import { INTERIORS, PLACES, DOORS, anchor } from '../src/story/places.js';
import { ECHOES, MAJOR, DEVICES, TRAILS } from '../src/story/echoes.js';
import { DOCS, PHOTOS, AUDIO, PEOPLE, REMEMBERS, MEMORIES, TALK, ACHIEVEMENTS, ROUTINE, FAILED, FLED } from '../src/story/extras.js';
import { ITEMS, listInventory, give, discard, equip } from '../src/story/items.js';
import { NPCS } from '../src/story/bible.js';

const rng = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const host = () => {
  const g = { state: fresh(), solve: true, say() {}, talk() {}, go(z) { g.state.zone = z; }, puzzle: async () => g.solve,
    fn(n) {
      const s = g.state; const rest = CHAPTERS[s.ch - 1].objectives;
      if (n === 'sleep' && s.ch <= 2 && rest.filter(o => o.id !== 'sleep').every(o => met(o.done, s))) s.flags['slept' + s.ch] = true;
      if (n === 'reveal') s.flags.revealed = true;
      if (n === 'ending') s.flags.ended = true;
    } };
  return g;
};
async function step(g, r, { optional = true } = {}) {
  const s = g.state; const pool = [];
  for (const it of INTERACTABLES) if (it.zone === s.zone && met(it.when, s) && met(it.need, s) && (it.keep || !s.used[it.id])) pool.push(() => interact(g, it));
  for (const t of TRIGGERS) { const flag = t.at(-2); const c = t.at(-1); if (t[0] === s.zone && met(c, s)) pool.push(() => { s.flags[flag] = true; }); }
  if (s.zone === 'facility' && s.flags.power) pool.push(() => { s.flags.custodian = true; });
  for (const npc in SPOTS) if (SPOTS[npc].find(([c]) => met(c, s))?.[1] === s.zone) {
    for (const t of topicsFor(npc, s)) pool.push(async () => { const x = await askTopic(g, npc, t); if (x?.choices && r() > 0.2) await choose(g, npc, t, Math.floor(r() * t.choices.length)); });
    if (optional || npc === 'hermit') for (const e in PRESENT[npc]) if (s.ev[e]) pool.push(() => present(g, npc, e));
  }
  for (const l of LINKS) if (optional || ['I_symbol', 'I_mara'].includes(l.id)) pool.push(() => connect(s, l.a, l.b));
  await pool[Math.floor(r() * pool.length)](); applyRules(g);
}

test('structure: exactly ten chapters, each with intro, objectives and ending', () => {
  assert.equal(CHAPTERS.length, 10);
  CHAPTERS.forEach((c, i) => { assert.equal(c.n, i + 1); assert.ok(c.intro.length && c.objectives.length >= 5); if (i < 9) assert.ok(c.outro.length); });
});

test('every reference in the story data resolves', () => {
  const flags = new Set(['shown_photo', 'hit_villager', ...DRIFTS.map(d => d.flag), ...HAUNTS.flatMap(h => h.do.filter(d => d.flag).map(d => d.flag)), 'slept1', 'slept2', 'custodian', 'revealed', 'ended', 'never', ...TRIGGERS.map(t => t.at(-2))]);
  const acts = [];
  const walk = (list = []) => list.forEach(a => { acts.push(a); walk(a.solved); if (a.ifThen) { conds.push(a.ifThen[0]); walk(a.ifThen[1]); } });
  const conds = [];
  INTERACTABLES.forEach(i => { walk(i.do); conds.push(i.when, i.need); if (typeof i.at === 'string') anchor(i.zone, i.at); else i.at.forEach(n => assert.ok(Number.isFinite(n), i.id)); if (i.need) assert.ok(i.needSay, i.id); if (!i.keep) assert.ok(i.again || i.when, i.id); });
  DRIFTS.forEach(d => { conds.push(d.when); assert.ok(d.zone === 'world' ? d.at : INTERIORS[d.zone], d.flag); }); HAUNTS.forEach(h => { conds.push(h.when); if (typeof h.at === 'string') anchor(h.zone, h.at); }); NOTEBOOK.forEach(n => conds.push(n[0])); INTERACTABLES.forEach(i => Array.isArray(i.again) && i.again.forEach(a => conds.push(a[0])));
  RULES.forEach(r => { walk(r.do); conds.push(r.when); });
  for (const n in TOPICS) { assert.ok(NPCS[n] && GREET[n] && DEFLECT[n]); TOPICS[n].forEach(t => { walk(t.do); conds.push(t.when); t.choices?.forEach(c => walk(c.do)); }); GREET[n].forEach(g => conds.push(g[0])); }
  for (const n in PRESENT) for (const e in PRESENT[n]) { assert.ok(EVIDENCE[e], e); walk(PRESENT[n][e].do); }
  flags.add('towers'); ['plate', 'swam', 'deer_near', 'photo_E08', 'photo_E27'].forEach(f => flags.add(f)); for (const p of Object.values(PEOPLE)) p.bio.forEach(b => conds.push(b[0])); ACHIEVEMENTS.forEach(a => typeof a.when === 'object' && conds.push(a.when)); Object.values(TALK).flat().forEach(t => conds.push(t[0])); REMEMBERS.forEach(([n, f]) => conds.push({ flags: [f] }) && assert.ok(NPCS[n])); [...Object.keys(DOCS), ...Object.keys(PHOTOS), ...Object.keys(AUDIO), ...Object.keys(MEMORIES)].forEach(e => assert.ok(EVIDENCE[e], e));
  acts.forEach(a => { if (a.flag) flags.add(a.flag); if (a.ev) assert.ok(EVIDENCE[a.ev], a.ev); if (a.puzzle) assert.ok(PUZZLES[a.puzzle], a.puzzle);
    if (a.item) assert.ok(ITEMS[a.item[0]], a.item[0]);
    if (a.go) { if (a.go[0] === 'world') assert.ok(EXITS[a.go[1]] || PLACES[a.go[1]], a.go[1]); else anchor(a.go[0], a.go[1]); } });
  CHAPTERS.forEach(c => { c.objectives.forEach(o => { conds.push(o.done); if (o.where) assert.ok(PLACES[o.where], o.where); });
    for (const [, , cam] of [...c.intro, ...c.outro]) { const [z, a] = cam.at.split(':'); a ? anchor(z, a) : assert.ok(PLACES[z], z); } });
  [...THEORIES, ...QUESTIONS, ...SIDE].forEach(t => conds.push(t.when, t.done, ...(t.rules || []).map(r => r[0])));
  Object.values(SPOTS).flat().forEach(([c]) => conds.push(c));
  for (const c of conds.filter(Boolean)) {
    [...(c.flags || []), ...(c.not || [])].forEach(f => assert.ok(flags.has(f), 'flag never set: ' + f));
    [...(c.ev || []), ...(c.noev || [])].forEach(e => assert.ok(EVIDENCE[e], e));
    (c.links || []).forEach(l => assert.ok(LINKS.some(x => x.id === l), l));
  }
  LINKS.forEach(l => [l.a, l.b].forEach(x => assert.ok(EVIDENCE[x] || NODES[x], x)));
  Object.values(EVIDENCE).forEach(e => e.links.forEach(x => assert.ok(EVIDENCE[x] || NODES[x], x)));
});

test('interiors are well formed and every anchor can be walked (or jumped) to', () => {
  for (const [z, d] of Object.entries(INTERIORS)) {
    const m = d.map; m.forEach(r => assert.equal(r.length, m[0].length, z));
    const start = m.flatMap((r, y) => [...r].map((c, x) => [c, x, y])).find(([c]) => c === '@');
    const seen = new Set(); const q = [[start[1], start[2]]];
    while (q.length) { const [x, y] = q.pop(); const k = x + ',' + y; const c = m[y]?.[x]; if (seen.has(k) || !c || c === '#') continue; assert.ok(x > 0 && y > 0 && x < m[0].length - 1 && y < m.length - 1 || c === '@', `${z} leaks at ${k}`); seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
    m.forEach((r, y) => [...r].forEach((c, x) => { if (/[a-zA-Z1-9]/.test(c)) assert.ok(seen.has(x + ',' + y), `${z}:${c} unreachable`); if (/[1-9]/.test(c)) assert.ok(DOORS[c]); }));
  }
});

test('puzzles are solvable and unambiguous', () => {
  for (const [id, p] of Object.entries(PUZZLES)) {
    assert.ok(p.hint, id);
    if (p.type === 'arrange') assert.deepEqual(p.items.map(i => i.slot).sort(), p.slots.map(s => s.id).sort(), id);
    if (p.type === 'panels') p.panels.forEach(x => assert.ok(x.options[x.answer]));
  }
  // The light bench: exactly one arrangement works, and it isn't the starting one.
  const B = PUZZLES.beam, trace = m => { let [x, y] = B.source, [dx, dy] = [1, 0]; for (let i = 0; i < 60; i++) { if (x === B.target[0] && y === B.target[1]) return true; const k = B.mirrors.findIndex(q => q[0] === x && q[1] === y); if (k >= 0) [dx, dy] = m[k] ? [-dy, -dx] : [dy, dx]; x += dx; y += dy; if (x < 0 || y < 0 || x >= B.size[0] || y >= B.size[1] || B.blocks.some(b => b[0] === x && b[1] === y)) return false; } return false; }; const wins = Array.from({ length: 16 }, (_, n) => [0, 1, 2, 3].map(i => n >> i & 1)).filter(trace); assert.equal(wins.length, 1); assert.notDeepEqual(wins[0], [1, 0, 1, 0]);
  const G = PUZZLES.gears, sol = []; for (const a of G.tray) for (const b of G.tray) if (a !== b && G.drive + a === G.gaps[0] && a + b === G.gaps[1] && b + G.last === G.gaps[2]) sol.push([a, b]); assert.equal(sol.length, 1); const P = PUZZLES.prints; assert.deepEqual(P.cards.find(c => c.id === P.answer).p, P.lifted); assert.equal(P.cards.filter(c => String(c.p) === String(P.lifted)).length, 1);
  assert.deepEqual([...TOWERS.order].sort(), ['A', 'B', 'C']);
});

for (const [name, opt, runs] of [['with everything explored', true, 25], ['required content only, unhelpful player', false, 25]])
  test(`campaign can always be finished in random order, ${name}`, async () => {
    for (let seed = 1; seed <= runs; seed++) {
      const g = host(); const r = rng(seed * 7919); let n = 0;
      while (!g.state.flags.ended) {
        await step(g, r, { optional: opt });
        assert.ok(++n < 40000, `seed ${seed} stuck in chapter ${g.state.ch}: ${CHAPTERS[g.state.ch - 1].objectives.filter(o => !met(o.done, g.state)).map(o => o.id)}`);
        if (chapterDone(g.state) && !g.state.flags.ended) { completeChapter(g.state); g.state.zone = CHAPTERS[g.state.ch - 1].start[0]; }
      }
      assert.equal(g.state.ch, 10);
    }
  });

test('effects data points at real things', () => { const ids = new Set(INTERACTABLES.map(i => i.id)); [...ECHOES.flatMap(e => e.after), ...DEVICES, ...TRAILS.map(t => t[0])].forEach(i => assert.ok(ids.has(i), i)); MAJOR.forEach(e => assert.ok(EVIDENCE[e] && !EVIDENCE[e].spoiler, e)); });
test('inventory: stacks are capped, tools equip, and nothing essential can be dropped', () => {
  const s = fresh(); assert.equal(give(s, 'battery', 20), 9); assert.equal(give(s, 'nonsense'), 0); give(s, 'camera'); assert.equal(s.equip, 'camera'); assert.equal(equip(s, 'radio'), false); assert.ok(discard(s, 'battery')); assert.equal(discard(s, 'camera'), false);
  s.ev.E24 = {}; s.ev.E01 = {}; s.flags.room4key = true; const l = listInventory(s); assert.equal(l.find(x => x.id === 'E24').cat, 'Quest items'); assert.equal(l.find(x => x.id === 'E01').cat, 'Documents'); assert.ok(l.some(x => x.id === 'room4key')); assert.equal(discard(s, 'E01'), false);
  const back = load(JSON.stringify(s)); assert.deepEqual([back.inv, back.equip], [s.inv, 'camera']); assert.deepEqual(load({ ch: 2, inv: { gun: 5, medkit: 99, camera: -1 }, equip: 'gun' }).inv, { medkit: 6 });
});
test('investigator name: sensible names pass, Sinwan is refused, the twist line stays in chapter 10', async () => {
  const { nameProblem, cleanLook } = await import('../src/character/cast.js'); for (const n of ['Haiqa', "O'Neil", 'Zoë-Marie', 'علی', 'J. Doe']) assert.equal(nameProblem(n), '', n); for (const n of ['', '   ', 'Sinwan', 's i n w a n', 'SÍNWAN', 'Synwan', '<b>x', '{name}', 'x'.repeat(21)]) assert.ok(nameProblem(n), n);
  assert.equal(cleanLook({ name: ' Haiqa ', model: 'hero4' }).name, 'Haiqa'); assert.equal(cleanLook({ name: '<img>' }).name, ''); assert.ok(!JSON.stringify([CHAPTERS, TOPICS, GREET]).includes('name we gave'));
});
test('chapters cannot be skipped', () => { const s = fresh(); assert.equal(completeChapter(s), false); assert.equal(s.ch, 1); });
test('a failed puzzle grants nothing', async () => { const g = host(); g.solve = false; await interact(g, INTERACTABLES.find(i => i.id === 'notice')); assert.ok(!g.state.ev.E01 && !g.state.used.notice); });
test('leaving a conversation at a choice does not lock the topic', async () => {
  const g = host(); const t = TOPICS.mara[0]; await askTopic(g, 'mara', t); assert.ok(!g.state.flags.met_mara);
  const again = await askTopic(g, 'mara', t); assert.ok(again.choices); await choose(g, 'mara', t, 0); assert.ok(g.state.flags.met_mara);
});

test('no text before chapter 10 identifies Sinwan', () => {
  const text = [];
  const dig = (v, k) => { if (typeof v === 'string') { if (!['truth', 'id'].includes(k)) text.push(v); } else if (v && typeof v === 'object') for (const x in v) dig(v[x], x); };
  dig(CHAPTERS); dig(TOPICS); dig(PRESENT); dig(DEFLECT); dig(VILLAGERS); dig(PUZZLES); dig(LINKS); dig(THEORIES); dig(QUESTIONS); dig(SIDE);
  const { E38, ...tapes } = AUDIO; void E38; dig(DOCS); dig(PHOTOS); dig(tapes); dig(PEOPLE); dig(REMEMBERS); dig(MEMORIES); dig(TALK); dig(FAILED); dig(HAUNTS); dig(FOLLOWED); dig(NOTEBOOK); dig(FLED); dig(ACHIEVEMENTS); dig(GREET); dig(ECHOES); dig(INTERACTABLES); dig(Object.values(EVIDENCE).filter(e => !e.spoiler));
  const s = fresh(); s.ch = 9;
  for (const t of text) for (const part of t.split(/(?<=[.!?"])\s+/)) assert.ok(!['spoiler', 'identity'].includes(violatesCanon(part.slice(0, 600), s)), part);
});
test('canon guard rejects leaks and inventions, accepts ordinary lines', () => {
  const s = fresh();
  for (const bad of ['You are Sinwan.', 'Sinwan was a tall man.', 'Ask my cousin Bertrand about it.', 'It was in 1962.', 'Have you heard of Project Echo?', 'She was called Sinwan, I think.']) assert.ok(violatesCanon(bad, s), bad);
  for (const ok of ['I wouldn\'t know about that.', 'People come and go, in Ashwood.', 'Ask Silas, if you must.']) assert.equal(violatesCanon(ok, s), null, ok);
});
test('typed questions reach the right authored topic without AI', () => {
  const s = fresh(); s.flags.met_mara = true; s.ev.E06 = {};
  assert.equal(matchTopic('what did sinwan look like?', topicsFor('mara', s)).id, 'm_look');
  assert.equal(matchTopic('what is in room four', topicsFor('mara', s)).id, 'm_room4');
  assert.equal(matchTopic('zzz', topicsFor('mara', s)), null);
});
test('saves survive a round trip, and damaged or newer saves are handled', () => {
  const s = fresh(); s.ch = 5; s.ev.E01 = { t: 1, ch: 1 }; s.links.push('I_symbol'); s.trust.mara = -2;
  assert.deepEqual(load(JSON.stringify(s)), s);
  assert.equal(load('{nope'), null); assert.equal(load({ ch: 99 }), null); assert.equal(load({ v: 99, ch: 2 }), null);
  const old = load({ ch: 3, flags: null, ev: { E01: {}, GONE: {} }, links: ['nope'] });
  assert.deepEqual([Object.keys(old.ev), old.links, old.flags, old.trust.mara], [['E01'], [], {}, 0]);
});
test('board: wrong links are kept as theories, endings are gated', () => {
  const s = fresh(); s.ev.E01 = s.ev.E02 = {}; assert.equal(connect(s, 'E01', 'E02').valid, false); assert.equal(s.threads.length, 1);
  assert.ok(connect(s, 'E01', 'E20').invalid); assert.ok(canEnding('A', s) && canEnding('B', s) && !canEnding('C', s));
  ['H1', 'H2', 'H3', 'H5', 'H6'].forEach(h => { s.ev[h] = {}; }); connect(s, 'H5', 'H6'); assert.ok(canEnding('C', s));
  assert.ok(visibleTheories(s).every(t => ['confirmed', 'partial', 'unverified', 'contradicted'].includes(t.status)));
});
test('the world changes behind your back, never in front of you, and never needs you to notice', async () => {
  const { load: read } = await import('../src/core/state.js'); const all = JSON.stringify(CHAPTERS.map(c => c.objectives)); for (const f of [...DRIFTS.map(d => d.flag), 'spare_in', 'heard_step', 'heard_wireless', 'said_never', 'shown_photo']) assert.ok(!all.includes(f), 'an objective depends on ' + f);
  for (const d of DRIFTS) assert.ok(!d.at || d.r >= 30, d.flag + ' could change in view');
  const s = fresh(); s.flags.met_mara = true; const labels = () => topicsFor('mara', s).filter(t => t.label === 'Did Sinwan stay here?'); assert.equal(labels().length, 1); const before = labels()[0].say; s.flags.said_once = true; s.ev.E08 = { t: 0 }; assert.equal(labels().length, 1); assert.notEqual(labels()[0].say, before); s.flags.said_never = true; assert.ok(topicsFor('mara', s).some(t => t.id === 'm_changed'));
  const r = read({ ...fresh(), prints: [[[1, 2, 3]], 'x', [[1, 'a', 2]], [[1, 2, NaN]]] }); assert.deepEqual(r.prints, [[[1, 2, 3]]]); assert.deepEqual(read({ v: 1, ch: 2 }).prints, []);
});
