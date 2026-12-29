import { after } from 'next/server';
import { checkPassword, createReset, createUser, endAllSessions, endSession, hashPassword, startSession, takeReset } from '@/lib/auth';
import { one, run } from '@/lib/db';
import { body, fail, foreign, guard, limited, str } from '@/lib/http';
import { mailReady, sendReset } from '@/lib/mail';
import { valid } from '@/lib/types';

export const POST = guard(async function (req: Request, { params }: { params: Promise<{ action: string }> }) {
  if (foreign(req)) return fail('Request refused.', 403);
  const { action } = await params; const b = await body(req); if (!b) return fail('Bad request.');
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local', email = str(b.email).trim().toLowerCase(), password = str(b.password);

  if (action === 'logout') { await endSession(); return Response.json({ ok: true }); }

  if (action === 'login') {
    if (await limited(`login:${ip}:${email}`, 8, 10 * 60e3) || await limited(`login:${ip}`, 40, 10 * 60e3)) return fail('Too many attempts. Wait a few minutes and try again.', 429);
    const u = await one<{ id: string; pass: string }>('SELECT id, pass FROM users WHERE email = ?', email);
    if (password.length > 200 || !(await checkPassword(password, u?.pass))) return fail('That email and password don\'t match an account.', 401);
    await startSession(u!.id); return Response.json({ ok: true });
  }
  if (action === 'register') {
    if (await limited(`register:${ip}`, 10, 60 * 60e3)) return fail('Too many new accounts from here. Try again later.', 429);
    const username = str(b.username).trim();
    for (const [k, v] of [['email', email], ['username', username], ['password', password]] as const) { const e = valid[k](v); if (e) return fail(e, 400, k); }
    const taken = await one<{ mail: number }>('SELECT email = ? AS mail FROM users WHERE email = ? OR username = ?', email, email, username);
    if (taken) return taken.mail ? fail('There is already an account with that email.', 409, 'email') : fail('That username is taken.', 409, 'username');
    try { await startSession(await createUser(email, username, password)); } catch (e) { if (/UNIQUE/.test(String(e))) return fail('That email or username is taken.', 409, 'email'); throw e; }
    return Response.json({ ok: true });
  }
  if (action === 'forgot') {
    if (await limited(`forgot:${ip}`, 6, 30 * 60e3)) return fail('Too many requests. Try again in half an hour.', 429);
    const e = valid.email(email); if (e) return fail(e, 400, 'email'); if (!mailReady()) return fail('Password reset email is not set up on this server.', 503);
    // Sent after the response, so neither timing nor wording says whether the account exists.
    const base = process.env.APP_URL || new URL(req.url).origin;
    after(async () => { const u = await one<{ id: string }>('SELECT id FROM users WHERE email = ?', email); if (u) await sendReset(email, `${base}/reset?token=${await createReset(u.id)}`).catch(x => console.error('[mail]', x.message)); });
    return Response.json({ ok: true, printed: !process.env.SMTP_URL });
  }
  if (action === 'reset') {
    if (await limited(`reset:${ip}`, 10, 30 * 60e3)) return fail('Too many attempts. Try again later.', 429);
    const e = valid.password(password); if (e) return fail(e, 400, 'password');
    const id = await takeReset(str(b.token)); if (!id) return fail('This link has expired or was already used. Ask for a new one.', 410);
    await run('UPDATE users SET pass = ? WHERE id = ?', await hashPassword(password), id); await endAllSessions(id); await startSession(id); return Response.json({ ok: true });
  }
  return fail('Not found.', 404);
});
