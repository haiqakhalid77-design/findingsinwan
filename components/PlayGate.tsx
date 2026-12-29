'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import type { User } from '@/lib/types';
import { stage, subscribe } from './engine';

let linked = '';
/** Hands the signed-in player to the engine, which draws the main menu and the game. */
export default function PlayGate({ user }: { user: User }) {
  const router = useRouter(); const status = useSyncExternalStore(subscribe, () => stage.status, () => 'loading' as const);
  useEffect(() => {
    if (status !== 'ready') return; let on = true; const e = stage.engine!;
    (async () => {
      const store = await import('@/src/core/storage.js'); if (linked !== user.id) { linked = user.id; await store.connect(user.id); } if (!on) return;
      await e.runMenu({ user, nav: async to => { await store.flush(false); if (to === 'profile') return router.push('/profile'); await fetch('/api/auth/logout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); store.disconnect(); location.assign('/login'); } });
    })();
    return () => { on = false; e.closeMenu(); };
  }, [status, user, router]);
  return null;
}
