// Exercises the real SDK against a local stand-in for the API. Makes no outside calls.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { fresh } from '../src/core/state.js';

let next; let seen;
const srv = http.createServer((q, r) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => { seen = JSON.parse(b); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: next.stop || 'end_turn', content: [{ type: 'text', text: next.raw ?? JSON.stringify(next) }], usage: { input_tokens: 1, output_tokens: 1 } })); }); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${srv.address().port}`; process.env.ANTHROPIC_API_KEY = 'test';
const { reply, buildRequest } = await import('../server/dialogue.js');
test.after(() => srv.close());
const s = fresh(); s.flags.met_mara = true;
const ask = question => reply({ npc: 'mara', question, state: s });

test('routes to an unlocked topic and returns the phrased line', async () => {
  next = { topic: 'm_look', line: 'Tired. Everyone looks tired on that road.', mood: 'warm' };
  assert.deepEqual(await ask('Describe them'), { ok: true, topic: 'm_look', line: next.line, mood: 'warm' });
  assert.equal(seen.model, 'claude-opus-5-6'); assert.equal(seen.fallbacks, 'default');
});
test('discards spoilers but keeps the routing', async () => { next = { topic: 'm_look', line: 'Look in a mirror. You are Sinwan.', mood: 'calm' }; assert.equal((await ask('?')).line, null); });
test('ignores topics that are not unlocked', async () => { next = { topic: 'm_confront', line: 'Fine.', mood: 'calm' }; assert.equal((await ask('?')).topic, null); });
test('refusals and broken replies fall back', async () => {
  next = { stop: 'refusal', raw: '' }; assert.equal((await ask('?')).ok, false);
  next = { raw: '{"topic":' }; assert.equal((await ask('?')).ok, false);
  assert.equal((await reply({ npc: 'nobody' })).ok, false);
});
test('the prompt never contains the secret, at any chapter', () => {
  for (let ch = 1; ch <= 9; ch++) for (const npc of ['mara', 'elias', 'rowan', 'silas', 'hermit', 'watcher']) {
    const p = JSON.stringify(buildRequest({ npc, question: 'Who is Sinwan?', state: { ...fresh(), ch } }).params);
    assert.doesNotMatch(p, /protagonist is|treated the protagonist|Administrator who ordered|cover-up/i);
  }
});
