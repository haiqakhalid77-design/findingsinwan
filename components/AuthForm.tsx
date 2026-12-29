'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { valid } from '@/lib/types';
import Field from './Field';
import Logo from './Logo';
import { stage } from './engine';

type Mode = 'login' | 'register' | 'forgot' | 'reset'; type Key = 'email' | 'username' | 'password';
const TEXT: Record<Mode, { title: string; go: string; busy: string; keys: Key[] }> = {
  login: { title: 'Sign in', go: 'Sign in', busy: 'Checking', keys: ['email', 'password'] }, register: { title: 'Create an account', go: 'Create account', busy: 'Creating', keys: ['email', 'username', 'password'] },
  forgot: { title: 'Forgot your password?', go: 'Send reset link', busy: 'Sending', keys: ['email'] }, reset: { title: 'Choose a new password', go: 'Save and sign in', busy: 'Saving', keys: ['password'] },
};
const post = (action: string, data: object) => fetch(`/api/auth/${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });

export default function AuthForm({ mode, token }: { mode: Mode; token?: string }) {
  const t = TEXT[mode], router = useRouter(); const [v, setV] = useState({ email: '', username: '', password: '' }); const [err, setErr] = useState<Partial<Record<Key | 'form', string>>>({}); const [state, setState] = useState<'idle' | 'busy' | 'done' | 'sent'>('idle'); const [printed, setPrinted] = useState(false);
  // Signing in only needs the fields filled; the length rule belongs to choosing a password.
  const check = (k: Key) => (mode === 'login' && k === 'password' ? (v.password ? '' : 'Enter your password.') : valid[k](k === 'password' ? v[k] : v[k].trim()));
  const edit = (k: Key) => (x: string) => { setV({ ...v, [k]: x }); if (err[k] || err.form) setErr({ ...err, [k]: undefined, form: undefined }); };
  async function submit(e: FormEvent) {
    e.preventDefault(); if (state !== 'idle') return; const bad = Object.fromEntries(t.keys.map(k => [k, check(k)]).filter(([, m]) => m)); setErr(bad);
    if (Object.keys(bad).length) { (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>(`[name=${Object.keys(bad)[0]}]`)?.focus(); return; }
    setState('busy');
    try {
      const r = await post(mode, { ...v, token }), j = await r.json().catch(() => ({})); if (!r.ok) { setErr({ [j.field && t.keys.includes(j.field) ? j.field : 'form']: j.error || 'Something went wrong. Try again.' }); setState('idle'); return; }
      if (mode === 'forgot') { setPrinted(!!j.printed); setState('sent'); return; }
      setState('done'); stage.engine?.titleScene?.pulse(); const still = matchMedia('(prefers-reduced-motion: reduce)').matches; setTimeout(() => { router.replace('/play'); router.refresh(); }, still ? 0 : 1100);
    } catch { setErr({ form: 'Can\'t reach the server. Check that it is running, then try again.' }); setState('idle'); }
  }
  return <main className={`auth ${state === 'done' ? 'leaving' : ''}`}><Logo />
    <form className="card-form" onSubmit={submit} noValidate><i className="tack" aria-hidden="true" /><h2>{t.title}</h2>
      {state === 'sent' ? <p role="status">If {v.email.trim()} has an account, a reset link is on its way. It works once, for 30 minutes.{printed && ' Email isn\'t set up on this server yet, so the link was printed in the terminal running it.'}</p>
        : mode === 'reset' && !token ? <p>This link is incomplete. <Link href="/forgot">Ask for a new one.</Link></p>
        : <>{mode === 'forgot' && <p>Enter your email and we&apos;ll send a link to choose a new one.</p>}
          {t.keys.map(k => <Field key={k} name={k} label={{ email: 'Email', username: 'Username', password: mode === 'reset' ? 'New password' : 'Password' }[k]} type={k === 'username' ? 'text' : k} value={v[k]} error={err[k]} auto={k === 'password' ? (mode === 'login' ? 'current-password' : 'new-password') : k === 'email' ? 'email' : 'username'} hint={k === 'password' && mode !== 'login' ? 'At least 8 characters.' : undefined} onChange={edit(k)} onBlur={() => { if (v[k]) setErr(o => ({ ...o, [k]: check(k) || undefined })); }} />)}
          {err.form && <p className="form-error" role="alert">{err.form}</p>}
          <button className="go" disabled={state !== 'idle'}><span>{state === 'busy' ? t.busy : state === 'done' ? 'Opening the road' : t.go}</span>{state === 'busy' && <i className="spin" aria-hidden="true" />}</button></>}
      <nav>{mode === 'login' ? <><Link href="/register">Create account</Link><Link href="/forgot">Forgot password?</Link></> : <Link href="/login">{mode === 'register' ? 'I already have an account' : 'Back to sign in'}</Link>}</nav>
    </form></main>;
}
