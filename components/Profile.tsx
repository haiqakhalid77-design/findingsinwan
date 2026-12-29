'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { AVATARS, type User } from '@/lib/types';
import Avatar from './Avatar';
import Field from './Field';

type Save = { ch: number; completed: number[]; ev: object; time: number; endings: string[] };
const send = async (method: string, data: object) => { const r = await fetch('/api/me', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); const j = await r.json().catch(() => ({})); return r.ok ? { user: j as User } : { error: (j.error as string) || 'Something went wrong. Try again.', field: j.field as string | undefined }; };

export default function Profile({ user }: { user: User }) {
  const router = useRouter(); const [u, setU] = useState(user), [name, setName] = useState(user.username), [cur, setCur] = useState(''), [pw, setPw] = useState(''), [del, setDel] = useState<string | null>(null), [err, setErr] = useState<Record<string, string | undefined>>({}), [note, setNote] = useState(''), [save, setSave] = useState<Save | null>(null);
  useEffect(() => { fetch('/api/saves').then(r => r.json()).then(j => setSave(j.auto?.data ?? null)).catch(() => {}); }, []);
  const run = async (method: string, data: object, ok: string, key: string) => { setErr({}); setNote(''); const r = await send(method, data); if (r.error) { setErr({ [r.field ?? key]: r.error }); return false; } if (method === 'PATCH') setU(r.user!); setNote(ok); return true; };
  const pass = async (e: FormEvent) => { e.preventDefault(); if (await run('PATCH', { current: cur, password: pw }, 'Password changed. Other devices have been signed out.', 'password')) { setCur(''); setPw(''); } };
  const out = async () => { await fetch('/api/auth/logout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); location.assign('/login'); };
  return <main className="profile"><div className="folder">
    <header><Avatar name={u.avatar} size={76} /><div><h1>{u.username}</h1><p>{u.email}. Investigating since {new Date(u.created).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.</p></div><Link className="btn" href="/play">Main menu</Link></header>
    <p className="note" role="status">{note}</p>
    <section><h2>Your case</h2>{save ? <dl><div><dt>Chapter</dt><dd>{save.ch} of 10</dd></div><div><dt>Finished</dt><dd>{save.completed.length}</dd></div><div><dt>Evidence</dt><dd>{Object.keys(save.ev).length}</dd></div><div><dt>Endings seen</dt><dd>{save.endings.length} of 3</dd></div><div><dt>Time played</dt><dd>{Math.floor(save.time / 3600)} h {Math.floor(save.time / 60) % 60} min</dd></div></dl> : <p>Nothing on file yet. Start a new game from the main menu.</p>}</section>
    <section><h2>Emblem</h2><div className="emblems">{AVATARS.map(a => <button key={a} className={a === u.avatar ? 'on' : ''} aria-pressed={a === u.avatar} aria-label={a} onClick={() => run('PATCH', { avatar: a }, 'Emblem updated.', 'avatar')}><Avatar name={a} /></button>)}</div></section>
    <section><h2>Username</h2><form onSubmit={e => { e.preventDefault(); run('PATCH', { username: name }, 'Username updated.', 'username'); }}><Field label="Username" name="username" value={name} error={err.username} auto="username" onChange={setName} /><button className="btn" disabled={name.trim() === u.username}>Save username</button></form></section>
    <section><h2>Password</h2><form onSubmit={pass}><Field label="Current password" name="current" type="password" value={cur} error={err.current} auto="current-password" onChange={setCur} /><Field label="New password" name="password" type="password" value={pw} error={err.password} auto="new-password" hint="At least 8 characters." onChange={setPw} /><button className="btn" disabled={!cur || !pw}>Change password</button></form></section>
    <section className="end"><button className="btn" onClick={out}>Log out</button>{del === null ? <button className="plain" onClick={() => setDel('')}>Delete account</button> : <form onSubmit={async e => { e.preventDefault(); if (await run('DELETE', { current: del }, '', 'del')) { router.push('/login'); location.assign('/login'); } }}><p>This permanently deletes your account and every cloud save. It can&apos;t be undone.</p><Field label="Your password" name="del" type="password" value={del} error={err.del || (del ? err.current : '')} auto="current-password" onChange={setDel} /><button className="btn danger" disabled={!del}>Delete everything</button> <button type="button" className="plain" onClick={() => setDel(null)}>Keep my account</button></form>}</section>
  </div></main>;
}
