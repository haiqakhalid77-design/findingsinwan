import { currentUser } from '@/lib/auth';
import { all } from '@/lib/db';
import { fail, guard } from '@/lib/http';

export const GET = guard(async () => {
  const u = await currentUser(); if (!u) return fail('Not signed in.', 401);
  return Response.json(Object.fromEntries((await all<{ slot: string; data: string; at: number }>('SELECT slot, data, at FROM saves WHERE user_id = ?', u.id)).map(r => [r.slot, { at: r.at, data: JSON.parse(r.data) }])));
});
