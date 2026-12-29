import { currentUser } from '@/lib/auth';
import { body, fail, foreign, guard, limited } from '@/lib/http';
import { reply } from '@/server/dialogue.js';

export const maxDuration = 40;
export const POST = guard(async (req: Request) => {
  if (foreign(req)) return fail('Request refused.', 403); const u = await currentUser(); if (!u) return fail('Not signed in.', 401);
  if (await limited(`talk:${u.id}`, 30, 60e3)) return Response.json({ ok: false, reason: 'rate limited' });
  return Response.json(await reply((await body(req, 200_000)) ?? {}));
});
