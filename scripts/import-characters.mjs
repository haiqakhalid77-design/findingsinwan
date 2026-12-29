// Downloads the cast from the OpenGame Game Character Database and prepares it for the browser.
// Free to use inside this game; the files must not be redistributed, so public/characters is git-ignored.
// Licence: https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md
// Usage: npm run characters            (skips files that already exist; add --force to redo)
import fs from 'node:fs'; import path from 'node:path';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, resample, textureCompress, quantize, reorder, copyToDocument, unpartition } from '@gltf-transform/functions';
import draco from 'draco3dgltf'; import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp';

// file: [character id, target triangles, texture size]
const CAST = {
  hero1: ['rachelle-gagnon', 32000, 1024], hero2: ['jalen-boateng', 32000, 1024], hero3: ['petra-horakova', 32000, 1024], hero4: ['tala-cardinal', 32000, 1024], hero5: ['rowan-deschamps', 32000, 1024], hero6: ['calvin-tsosie', 32000, 1024],
  mara: ['astrid-engstrom', 26000, 1024], elias: ['kwame-owusu', 26000, 1024], rowan: ['koda-adair', 26000, 1024], silas: ['gideon-falk', 26000, 1024], hermit: ['istvan-balogh', 26000, 1024], watcher: ['thibodeaux-landry', 26000, 1024],
  custodian: ['dieter-hofmann', 16000, 512], scav1: ['tori-chavarria', 13000, 512], scav2: ['kibet-njuguna', 13000, 512], tam: ['jasper-holloway', 14000, 512], ines: ['wanjiku-kamau', 14000, 512], pell: ['tobias-alvarez', 14000, 512], echo: ['yuzuki-sakamoto', 7000, 0],
};
const CLIPS = ['breathing_idle', 'standing_idle', 'neutral_idle', 'bored_idle', 'sad_idle', 'look_around_idle', 'ninja_idle', 'orc_idle', 'fight_idle', 'standard_walk', 'slow_run', 'standard_run', 'fast_run', 'sneaking_forward', 'injured_walk', 'brutal_walk', 'running_jump', 'falling_idle', 'hard_landing', 'running_slide', 'acknowledging', 'shrugging', 'head_nod_yes', 'dismissing_gesture', 'thankful', 'pointing_forward', 'hook_punch', 'cross_punch', 'heavy_weapon_swing', 'hit_reaction', 'falling_back_death', 'getting_up'];
const OUT = path.resolve('public/characters'), force = process.argv.includes('--force'); fs.mkdirSync(OUT, { recursive: true });
async function tool(name, args) { const r = await fetch('https://characters.opengame.io/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }); const j = await r.json(); return JSON.parse(j.result.content.find(c => c.type === 'text').text); }
const grab = async (url, host = 'characters.opengame.io') => { if (new URL(url).host !== host) throw new Error('unexpected host ' + url); const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return new Uint8Array(await r.arrayBuffer()); };
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const pack = async (doc, file) => { doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); await io.write(path.join(OUT, file), doc); return (fs.statSync(path.join(OUT, file)).size / 1e6).toFixed(2) + ' MB'; };
const tris = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);

async function character([name, [id, target, tex]]) {
  if (!force && fs.existsSync(path.join(OUT, name + '.glb'))) return; const info = await tool('get_character', { id, include_image: false }); const doc = await io.readBinary(await grab(info.small.glb)); doc.getRoot().listExtensionsUsed().filter(e => /draco/i.test(e.extensionName)).forEach(e => e.dispose()); const before = tris(doc);
  if (!tex) { doc.getRoot().listTextures().forEach(t => t.dispose()); for (const p of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) for (const s of ['TEXCOORD_0', 'TANGENT']) p.setAttribute(s, null); }
  await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: 0.02 }), prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeTexcoord: 12 }));
  if (tex) await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 84 })); console.log(name, id, before, '->', Math.round(tris(doc)), 'triangles,', await pack(doc, name + '.glb'));
}
async function clips() {
  if (!force && fs.existsSync(path.join(OUT, 'moves.glb'))) return; const list = [...(await tool('list_animations', { limit: 100 })).results, ...(await tool('list_animations', { limit: 100, offset: 100 })).results]; const out = new Document(); let base = null;
  const docs = await Promise.all(CLIPS.map(async c => [c, await io.readBinary(await grab(list.find(a => a.id === c).glb))]));
  for (const [c, d] of docs) { const r = d.getRoot(); r.listMeshes().forEach(m => m.dispose()); r.listSkins().forEach(s => s.dispose()); r.listMaterials().forEach(m => m.dispose()); r.listTextures().forEach(t => t.dispose());
    // Only the hips may move; every other bone keeps its own character's length.
    for (const a of r.listAnimations()) for (const ch of a.listChannels()) if (ch.getTargetPath() === 'scale' || (ch.getTargetPath() === 'translation' && !/Hips$/.test(ch.getTargetNode().getName()))) ch.dispose();
    if (!base) { const map = copyToDocument(out, d, [r.listScenes()[0]]); base = new Map(); out.getRoot().listNodes().forEach(n => base.set(n.getName(), n)); void map; }
    const a = out.createAnimation(c), b = out.getRoot().listBuffers()[0] ?? out.createBuffer(); for (const ch of r.listAnimations()[0].listChannels()) { const n = base.get(ch.getTargetNode().getName()); if (!n) continue; const s = ch.getSampler(); const acc = x => out.createAccessor().setType(x.getType()).setArray(x.getArray().slice()).setBuffer(b); const ns = out.createAnimationSampler().setInput(acc(s.getInput())).setOutput(acc(s.getOutput())).setInterpolation(s.getInterpolation()); a.addSampler(ns).addChannel(out.createAnimationChannel().setTargetNode(n).setTargetPath(ch.getTargetPath()).setSampler(ns)); } }
  await out.transform(resample({ tolerance: 0.0008 }), dedup(), unpartition(), quantize({ pattern: /^$/ })); console.log('moves', out.getRoot().listAnimations().length, 'clips,', await pack(out, 'moves.glb'));
}
const jobs = Object.entries(CAST), fails = []; const work = async () => { while (jobs.length) { const j = jobs.shift(); try { await character(j); } catch (e) { fails.push(j[0]); console.error(j[0], e.message); } } };
await Promise.all([clips().catch(e => { fails.push('moves'); console.error('moves', e); }), work(), work(), work(), work()]); if (fails.length) { console.error('Failed:', fails.join(', ')); process.exit(1); }
