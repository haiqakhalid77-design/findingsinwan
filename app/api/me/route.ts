import { checkPassword, currentUser, deleteUser, endAllSessions, endSession, hashPassword, startSession } from '@/lib/auth';
import { one, run } from '@/lib/db';
import { body, fail, foreign, guard, limited, str } from '@/lib/http';
import { AVATARS, valid } from '@/lib/types';

export const GET = guard(async () => { const u = await currentUser(); return u ? Response.json(u) : fail('Not signed in.', 401); });

export const PATCH = guard(async (req: Request) => {
  if (foreign(req)) return fail('Request refused.', 403); const u = await currentUser(); if (!u) return fail('Not signed in.', 401); const b = await body(req); if (!b) return fail('Bad request.');
  if ('username' in b) { const n = str(b.username).trim(), e = valid.username(n); if (e) return fail(e, 400, 'username'); try { await run('UPDATE users SET username = ? WHERE id = ?', n, u.id); } catch { return fail('That username is taken.', 409, 'username'); } }
  if ('avatar' in b) { if (!(AVATARS as readonly string[]).includes(str(b.avatar))) return fail('Unknown avatar.', 400, 'avatar'); await run('UPDATE users SET avatar = ? WHERE id = ?', str(b.avatar), u.id); }
  if ('password' in b) {
    if (await limited(`pw:${u.id}`, 8, 10 * 60e3)) return fail('Too many attempts. Wait a few minutes.', 429); const e = valid.password(str(b.password)); if (e) return fail(e, 400, 'password');
    const row = (await one<{ pass: string }>('SELECT pass FROM users WHERE id = ?', u.id))!; if (!(await checkPassword(str(b.current), row.pass))) return fail('That isn\'t your current password.', 403, 'current');
    await run('UPDATE users SET pass = ? WHERE id = ?', await hashPassword(str(b.password)), u.id); await endAllSessions(u.id); await startSession(u.id);
  }
  return Response.json(await currentUser());
});
/** Deletes the account, its saves and sessions. */
export const DELETE = guard(async (req: Request) => {
  if (foreign(req)) return fail('Request refused.', 403); const u = await currentUser(); if (!u) return fail('Not signed in.', 401); const b = await body(req); if (await limited(`pw:${u.id}`, 8, 10 * 60e3)) return fail('Too many attempts. Wait a few minutes.', 429);
  const row = (await one<{ pass: string }>('SELECT pass FROM users WHERE id = ?', u.id))!; if (!(await checkPassword(str(b?.current), row.pass))) return fail('That isn\'t your password.', 403, 'current');
  await deleteUser(u.id); await endSession(); return Response.json({ ok: true });
});
