import type { User } from '@/lib/types';

/** The parts of the JavaScript engine that React needs. */
export type Engine = {
  titleScene: { pulse(): void } | null;
  enterTitle(): void;
  runMenu(o: { user: User; nav: (to: 'profile' | 'logout') => void }): Promise<void>;
  closeMenu(): void;
};
export type Status = 'loading' | 'ready' | 'unsupported' | 'failed';
const subs = new Set<() => void>();
export const stage: { engine: Engine | null; status: Status } = { engine: null, status: 'loading' };
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let started = false;
/** Loads the 3D engine once, in the browser only. Pages stay usable before, and without, it. */
export async function boot() {
  if (started) return; started = true;
  const set = (status: Status) => { stage.status = status; subs.forEach(f => f()); };
  try { const c = document.createElement('canvas'); if (!c.getContext('webgl2')) return set('unsupported'); } catch { return set('unsupported'); }
  try {
    const { Game } = await import('@/src/game.js'); const g = new Game() as unknown as Engine; stage.engine = g; g.enterTitle();
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { __wf: g, __bot: () => import('@/tests/bot.js') });
    set('ready');
  } catch (e) { console.error(e); set('failed'); }
}
