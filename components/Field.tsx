'use client';
import { useId, useState } from 'react';

type P = { label: string; name: string; type?: string; value: string; error?: string; auto?: string; hint?: string; onChange: (v: string) => void; onBlur?: () => void };
export default function Field({ label, name, type = 'text', value, error, auto, hint, onChange, onBlur }: P) {
  const id = useId(); const [show, setShow] = useState(false); const pw = type === 'password';
  return <div className={`field ${error ? 'bad' : ''}`}><label htmlFor={id}>{label}</label>
    <div className="line"><input id={id} name={name} type={pw && show ? 'text' : type} value={value} autoComplete={auto} spellCheck={false} aria-invalid={!!error} aria-describedby={error || hint ? id + 'm' : undefined} onChange={e => onChange(e.target.value)} onBlur={onBlur} />
      {pw && <button type="button" className="eye" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}<span className="sr"> password</span></button>}</div>
    {(error || hint) && <small id={id + 'm'} role={error ? 'alert' : undefined}>{error || hint}</small>}</div>;
}
