import 'server-only';
import { createHash } from 'node:crypto';
import { NoDatabase, one, run } from './db';

export const fail = (error: string, status = 400, field?: string) => Response.json({ error, field }, { status });
/** Counts tries in the database, so the limit holds however many servers are running. */
export async function limited(key: string, max: number, windowMs: number) {
  const slot = Math.floor(Date.now() / windowMs), k = createHash('sha256').update(key).digest('base64url').slice(0, 22) + windowMs; const r = await one<{ n: number }>('INSERT INTO hits VALUES (?,?,1) ON CONFLICT(key, slot) DO UPDATE SET n = n + 1 RETURNING n', k, slot); if (r.n === 1) await run('DELETE FROM hits WHERE key = ? AND slot < ?', k, slot); return r.n > max;
}
/** Turns a missing database into a clear message instead of a blank error. */
export const guard = <A extends unknown[]>(f: (...a: A) => Promise<Response>) => async (...a: A) => { try { return await f(...a); } catch (e) { if (e instanceof NoDatabase) { console.error('[database]', e.message); return fail('Accounts are not set up on this server yet: no database is connected.', 503); } console.error(e); return fail('Something went wrong on the server. Try again.', 500); } };
/** Browsers send Origin on every cross-site write. Refuse any that isn't ours. */
export function foreign(req: Request) { const o = req.headers.get('origin'); if (!o) return false; try { return new URL(o).host !== req.headers.get('host'); } catch { return true; } }
export async function body(req: Request, max = 20_000): Promise<Record<string, unknown> | null> {
  if (!/application\/json/.test(req.headers.get('content-type') ?? '')) return null; const t = await req.text(); if (t.length > max) return null;
  try { const j = JSON.parse(t); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch { return null; }
}
export const str = (v: unknown) => (typeof v === 'string' ? v : '');
