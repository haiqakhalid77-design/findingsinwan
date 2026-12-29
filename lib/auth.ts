import 'server-only';
import { cookies } from 'next/headers';
import { createHash, randomBytes, randomUUID, scrypt as sc, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { many, one, run } from './db';
import type { User } from './types';

const scrypt = promisify(sc) as (p: string, s: Buffer, n: number, o: object) => Promise<Buffer>;
const COOKIE = 'wf_session', DAY = 86400e3, OPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const sha = (t: string) => createHash('sha256').update(t).digest('hex');

export async function hashPassword(p: string) { const salt = randomBytes(16); return `${salt.toString('hex')}:${(await scrypt(p.normalize('NFKC'), salt, 32, OPT)).toString('hex')}`; }
const DUMMY = '00000000000000000000000000000000:' + '00'.repeat(32);
/** Takes the same time whether or not the account exists. */
export async function checkPassword(p: string, stored?: string) {
  const [salt, hash] = (stored ?? DUMMY).split(':'); const h = await scrypt(p.normalize('NFKC'), Buffer.from(salt, 'hex'), 32, OPT);
  return timingSafeEqual(h, Buffer.from(hash, 'hex')) && !!stored;
}
export async function createUser(email: string, username: string, password: string) {
  const id = randomUUID(); const pass = await hashPassword(password);
  await run('INSERT INTO users (id,email,username,pass,created) VALUES (?,?,?,?,?)', id, email, username, pass, Date.now()); return id;
}
export async function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url'), life = 30 * DAY; await many([['DELETE FROM sessions WHERE expires < ?', Date.now()], ['INSERT INTO sessions VALUES (?,?,?)', sha(token), userId, Date.now() + life]]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1', path: '/', maxAge: life / 1000 });
}
export async function endSession() { const c = await cookies(); const t = c.get(COOKIE)?.value; if (t) await run('DELETE FROM sessions WHERE hash = ?', sha(t)); c.delete(COOKIE); }
export async function currentUser(): Promise<User | null> {
  const t = (await cookies()).get(COOKIE)?.value; if (!t) return null;
  const u = await one<User>('SELECT u.id, u.email, u.username, u.avatar, u.created FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?', sha(t), Date.now()); return u ? { id: u.id, email: u.email, username: u.username, avatar: u.avatar, created: u.created } : null;
}
export const endAllSessions = (id: string) => run('DELETE FROM sessions WHERE user_id = ?', id);
export const deleteUser = (id: string) => many([['DELETE FROM saves WHERE user_id = ?', id], ['DELETE FROM sessions WHERE user_id = ?', id], ['DELETE FROM resets WHERE user_id = ?', id], ['DELETE FROM users WHERE id = ?', id]]);
export async function createReset(userId: string) { const t = randomBytes(32).toString('base64url'); await many([['DELETE FROM resets WHERE user_id = ? OR expires < ?', userId, Date.now()], ['INSERT INTO resets VALUES (?,?,?)', sha(t), userId, Date.now() + 30 * 60e3]]); return t; }
/** Single use: the token is gone as soon as it has been read. */
export const takeReset = async (t: string) => (await one<{ user_id: string }>('DELETE FROM resets WHERE hash = ? AND expires > ? RETURNING user_id', sha(t), Date.now()))?.user_id;
