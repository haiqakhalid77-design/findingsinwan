'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { boot, stage, subscribe } from './engine';

const ridge = (seed: number, y: number, amp: number, step: number) => { let d = `M0 400`; for (let x = 0; x <= 1600; x += step) { const n = Math.sin(x * 0.0061 + seed) * 0.5 + Math.sin(x * 0.0173 + seed * 2.1) * 0.3 + Math.sin(x * 0.049 + seed * 3.7) * 0.2; d += ` L${x} ${(y - n * amp).toFixed(1)}`; } return d + ' L1600 400 Z'; };
const pines = (seed: number, y: number, s: number) => { let d = `M0 400 L0 ${y}`; for (let x = 0, i = 0; x <= 1600; i++) { const h = s * (1.4 + Math.abs(Math.sin(i * 12.9 + seed)) * 1.9), w = s * (0.5 + Math.abs(Math.cos(i * 7.3 + seed)) * 0.35); d += ` L${x.toFixed(0)} ${y} L${(x + w * 0.3).toFixed(0)} ${(y - h * 0.45).toFixed(0)} L${(x + w * 0.2).toFixed(0)} ${(y - h * 0.45).toFixed(0)} L${(x + w * 0.5).toFixed(0)} ${(y - h).toFixed(0)} L${(x + w * 0.8).toFixed(0)} ${(y - h * 0.45).toFixed(0)} L${(x + w * 0.7).toFixed(0)} ${(y - h * 0.45).toFixed(0)}`; x += w; } return d + ` L1600 ${y} L1600 400 Z`; };
const LAYERS = [{ d: ridge(1, 190, 80, 20), f: '#1b2a3b', p: 8 }, { d: ridge(4, 240, 60, 20), f: '#142231', p: 16 }, { d: pines(2, 300, 26), f: '#0d1922', p: 28 }, { d: pines(7, 356, 44), f: '#070e14', p: 46 }];

/** Sits behind every page: a painted mountain scene first, the live 3D village as soon as it is ready. */
export default function Stage() {
  const status = useSyncExternalStore(subscribe, () => stage.status, () => 'loading' as const); const path = usePathname();
  useEffect(() => {
    boot(); const m = (e: PointerEvent) => { document.documentElement.style.setProperty('--px', String(e.clientX / innerWidth - 0.5)); document.documentElement.style.setProperty('--py', String(e.clientY / innerHeight - 0.5)); };
    addEventListener('pointermove', m); return () => removeEventListener('pointermove', m);
  }, []);
  return <>
    <div id="stage" />
    <div className={`backdrop ${status === 'ready' ? 'gone' : ''}`} aria-hidden="true">
      <i className="moon" />
      {LAYERS.map((l, i) => <div key={i} className="layer" style={{ '--p': `${l.p}px` } as React.CSSProperties}><svg viewBox="0 0 1600 400" preserveAspectRatio="none"><path d={l.d} fill={l.f} /></svg>{i < 3 && <i className="mist" style={{ animationDuration: `${70 - i * 16}s` }} />}</div>)}
      {Array.from({ length: 22 }, (_, i) => <i key={i} className="mote" style={{ left: `${(i * 47) % 100}%`, top: `${48 + (i * 29) % 48}%`, animationDelay: `${-(i * 1.7) % 14}s`, animationDuration: `${9 + (i % 6) * 2}s` }} />)}
    </div>
    {status === 'loading' && <p className="loadline" role="status">Loading the Frontier<i /></p>}
    {(status === 'unsupported' || status === 'failed') && path === '/play' && <div className="lost"><h1>{status === 'failed' ? 'The game could not start.' : 'This browser can\'t show 3D.'}</h1><p>{status === 'failed' ? 'Reload the page. If it happens again, the browser console has the details.' : 'Wild Frontier needs WebGL 2. Turn on hardware acceleration in your browser settings, or try a current version of Chrome, Edge or Firefox. Your saves are safe in your account.'}</p></div>}
    <div id="ui" />
  </>;
}
