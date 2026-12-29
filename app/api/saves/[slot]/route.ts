import { currentUser } from '@/lib/auth';
import { run } from '@/lib/db';
import { body, fail, foreign, guard, limited } from '@/lib/http';
import { load } from '@/src/core/state.js';

const SLOT = /^(auto|ch([1-9]|10)|slot[1-3]|settings|look)$/;
type P = { params: Promise<{ slot: string }> };
export const PUT = guard(async (req: Request, { params }: P) => {
  if (foreign(req)) return fail('Request refused.', 403); const u = await currentUser(); if (!u) return fail('Not signed in.', 401);
  const { slot } = await params; if (!SLOT.test(slot)) return fail('Unknown slot.', 404); if (await limited(`save:${u.id}`, 240, 60e3)) return fail('Saving too often.', 429);
  const b = await body(req, 300_000); if (!b || typeof b.at !== 'number' || !b.data || typeof b.data !== 'object') return fail('Bad save.');
  // Game saves must be readable by the game's own loader before they are stored.
  const data = slot === 'settings' || slot === 'look' ? b.data : load(b.data); if (!data) return fail('That save is damaged.', 422);
  // An older tab can never overwrite newer progress.
  const changed = await run('INSERT INTO saves VALUES (?,?,?,?) ON CONFLICT(user_id, slot) DO UPDATE SET data = excluded.data, at = excluded.at WHERE excluded.at >= saves.at', u.id, slot, JSON.stringify(data), Math.min(b.at, Date.now() + 60e3));
  return Response.json({ ok: true, kept: changed === 0 });
});
export const DELETE = guard(async (req: Request, { params }: P) => {
  if (foreign(req)) return fail('Request refused.', 403); const u = await currentUser(); if (!u) return fail('Not signed in.', 401);
  await run('DELETE FROM saves WHERE user_id = ? AND slot = ?', u.id, (await params).slot); return Response.json({ ok: true });
});
