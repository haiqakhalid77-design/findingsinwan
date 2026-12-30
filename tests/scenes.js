// Plays every authored scene with its pictures on, the way a person sees it, and checks the player is where they
// should be afterwards. The bot skips scenes, so this covers what it cannot. `(await __bot()).scenes(__wf)`
import { CHAPTERS } from '../src/story/chapters.js';
import { MEMORIES } from '../src/story/extras.js';
import { anchor, PLACES } from '../src/story/places.js';
const nap = n => new Promise(r => setTimeout(r, n));
export async function scenes(g, list = CHAPTERS.map(c => c.n)) {
  const bad = [], s = g.state; g.manual = true; g.fast = false; const card = g.ui.titleCard; g.ui.titleCard = async () => {};
  const watch = async (name, job) => { let done = false, err = null; const p = job().catch(e => { err = e; }).finally(() => { done = true; }); let shots = 0; for (let i = 0; i < 900 && !done; i++) { try { for (let k = 0; k < 4; k++) g.frame(0.05); } catch (e) { bad.push(`${name}: ${e.message}`); break; } if (g.shot && document.querySelector('.cine')) { shots++; document.querySelector('.cine').click(); } await nap(12); } await Promise.race([p, nap(200)]); if (err) bad.push(`${name}: ${err.message}`); if (!done) bad.push(name + ': never finished'); return shots; };
  const steady = name => { try { for (let i = 0; i < 20; i++) g.frame(1 / 60); } catch (e) { bad.push(`${name}, after: ${e.message}`); } const p = g.player.pos; if (!g.world.stands(g.world.zone, p.x, p.z)) bad.push(`${name}: left at ${g.world.zone} ${p.x.toFixed(0)},${p.z.toFixed(0)}`); if (g.busy || g.ui.open) bad.push(`${name}: still busy`); };
  for (const n of list) {
    const c = CHAPTERS[n - 1]; s.ch = n; await watch(`chapter ${n} opening`, () => g.startChapter()); steady(`chapter ${n} opening`); g.clearEnemies(); const [z, a] = c.start; if (g.world.zone !== z) bad.push(`chapter ${n} starts in ${g.world.zone}, not ${z}`); else if (z !== 'world') { const [x, zz] = anchor(z, a); if (Math.hypot(g.player.pos.x - x, g.player.pos.z - zz) > 1.5) bad.push(`chapter ${n} starts in the wrong spot`); } void PLACES;
    await watch(`chapter ${n} ending`, () => g.cinema(c.outro)); steady(`chapter ${n} ending`); g.clearEnemies();
  }
  for (const id in MEMORIES) { await watch('memory ' + id, () => g.remember(id)); steady('memory ' + id); }
  g.ui.titleCard = card; g.manual = false; return bad;
}
