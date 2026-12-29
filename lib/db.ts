import 'server-only';
import { createClient, type Client, type InValue } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';

// One database, two homes: a file on this computer, or a hosted Turso (libSQL) database when its URL is set.
const url = () => process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL_LIBSQL || '';
export class NoDatabase extends Error {}
const g = globalThis as unknown as { __wfdb?: Promise<Client> };
async function open() {
  let c: Client;
  if (url()) c = createClient({ url: url(), authToken: process.env.TURSO_AUTH_TOKEN });
  else {
    // Vercel's disk is wiped between requests: refuse rather than lose people's accounts.
    if (process.env.VERCEL) throw new NoDatabase('No database is connected. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the Vercel project settings, then redeploy.');
    const file = path.resolve(process.env.DATABASE_PATH || path.join('data', 'wildfrontier.db')); fs.mkdirSync(path.dirname(file), { recursive: true }); c = createClient({ url: 'file:' + file.replaceAll('\\', '/') }); await c.execute('PRAGMA journal_mode = WAL'); await c.execute('PRAGMA busy_timeout = 4000');
  }
  await c.batch([
    `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, username TEXT NOT NULL UNIQUE COLLATE NOCASE, avatar TEXT NOT NULL DEFAULT 'ring', pass TEXT NOT NULL, created INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS resets (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS saves (user_id TEXT NOT NULL, slot TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, slot))`,
    `CREATE TABLE IF NOT EXISTS hits (key TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (key, slot))`,
    `CREATE INDEX IF NOT EXISTS s_user ON sessions(user_id)`,
  ], 'write');
  return c;
}
const db = () => (g.__wfdb ??= open().catch(e => { g.__wfdb = undefined; throw e; }));
export async function all<T>(sql: string, ...args: InValue[]) { return (await (await db()).execute({ sql, args })).rows as unknown as T[]; }
export async function one<T>(sql: string, ...args: InValue[]) { return (await all<T>(sql, ...args))[0]; }
export async function run(sql: string, ...args: InValue[]) { return (await (await db()).execute({ sql, args })).rowsAffected; }
export async function many(list: [string, ...InValue[]][]) { await (await db()).batch(list.map(([sql, ...args]) => ({ sql, args })), 'write'); }
