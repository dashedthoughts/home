//   MESHOPT=/scratch/bake/x.js node bake.mjs rin [ganji …]     → media/kumite/<id>.json      (--only name,name re-bakes some parts for a quick look)
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join, dirname } from 'node:path';
import { build, merge, pack, uni, flip } from './sculpt.mjs';
const here = dirname(fileURLToPath(import.meta.url)), OUT = process.env.OUT || join(here, '../../../../../../media/kumite'); mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), oi = args.indexOf('--only'), only = oi >= 0 ? args.splice(oi, 2)[1].split(',') : null;
for (const id of args) {
  const D = (await import(`./${id}.mjs`)).default(), t0 = Date.now(); const file = join(OUT, id + '.json'), old = only && existsSync(file) ? JSON.parse(readFileSync(file)) : { parts: {} };
  const body = D.parts.filter((p) => !p.name.startsWith('h:')), all = uni(body.flatMap((p) => (D.twin && D.twin.includes(p.name) ? [p.f, flip(p.f)] : [p.f])), 0); const G = {}, log = [];
  for (const p of D.parts) { const grp = p.name.startsWith('h:') ? p.name : p.group || p.name; if (only && !only.some((o) => p.name.startsWith(o))) continue; const m = build(p, p.name.startsWith('h:') ? null : all); (G[grp] = G[grp] || []).push(m); log.push(`${p.name} ${m.T.length / 3}`); }
  const out = { id, swap: D.swap, twin: [...(D.twin || []), ...D.parts.map((p) => p.name).filter((n) => /^h:.*R$/.test(n) && !D.parts.some((q) => q.name === n.slice(0, -1) + 'L'))], H: [...D.H, D.r].map((v) => +v.toFixed(3)), parts: { ...old.parts } }; for (const g in G) out.parts[g] = pack(merge(G[g])); const s = JSON.stringify(out); writeFileSync(file, s);
  const { gzipSync } = await import('node:zlib'); console.log(id, `${((Date.now() - t0) / 1000).toFixed(1)} s · ${Object.values(out.parts).reduce((a, p) => a + p.t / 3, 0)} triangles · ${Object.values(out.parts).reduce((a, p) => a + p.n, 0)} points · ${(s.length / 1024) | 0} KB, ${(gzipSync(s).length / 1024) | 0} KB zipped`); console.log(log.join(' · '));
}
