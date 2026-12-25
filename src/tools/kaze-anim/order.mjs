// Lays the drawings of a pack in the order they are needed and writes where the parts end, so that the page can ask for one part at a time.
//   node tools/kaze-anim/order.mjs     after pack.py --merge: rewrites ren and x_ren in media/kaze/fig, and src/games/kaze/packs.js
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const FIG = new URL('../../../media/kaze/fig/', import.meta.url), OUT = new URL('../../src/games/kaze/packs.js', import.meta.url);
// what each part holds; whatever is not named goes into the part marked *. x_ren: one part for each picture a chapter opens with (OPENING in kill.js, NEAR in render.js)
export const PARTS = {
  ren: [['idle'], ['run', 'start', 'stop', 'jump', 'land', 'dodge', 'wheel', 'turn', 'swturn', 'draw', 'guardidle', 'stalk', 'guardin', 'guard', 'slash1', 'slash2', 'slash3', 'runsword', 'parry', 'block', 'hit', 'dash', 'heavy', 'airslash'], ['walk', 'counter', 'dead', 'run2jump', 'run2wheel', 'stop3', 'stop2', 'stop4', 'swstart', 'swstop', 'stalk2guardidle', 'stalk2guardin', 'stalk2slash1', 'stalk2slash1b', 'stalk2dodge', 'stalk2runsword', 'stalk2swturn', 'swjump', 'swland', 'slashrun', 'dashend', 'sheathe', 'zan1', 'chiburi', 'heal', 'gustin', 'gust', 'gustout', 'focusin', 'focus', 'iai', '*'], ['look', 'hat', 'sky', 'scarf']],
  x_ren: [['look'], ['sheathe'], ['guardin'], ['runsword'], ['*']],
};
const P = {}, V = {}, X = {}; // X: packs whose index also lies beside them as text (the server packs text, not drawings), and where in the file their drawings begin
for (const f of readdirSync(FIG).filter((q) => q.endsWith('.bin')).sort()) {
  const [who, tier] = f.split('.'), b = readFileSync(new URL(f, FIG)), n = b.readUInt32LE(0), J = JSON.parse(b.toString('utf8', 4, 4 + n)); let out = b, cuts = [b.length];
  if (PARTS[who]) {
    const named = new Set(PARTS[who].flat()), K = PARTS[who].map((L) => L.flatMap((k) => (k === '*' ? Object.keys(J).filter((q) => !named.has(q)).sort() : J[k] ? [k] : []))), blobs = [], ends = []; let at = 0;
    const N = {}; for (const L of K) { for (const k of L) { const [o, l] = J[k].o; blobs.push(b.subarray(4 + n + o, 4 + n + o + l)); N[k] = { ...J[k], o: [at, l] }; at += l; } ends.push(at); }
    if (Object.keys(N).length !== Object.keys(J).length) throw new Error(who + ': a drawing was lost');
    const h = Buffer.from(JSON.stringify(N)), head = Buffer.alloc(4); head.writeUInt32LE(h.length); out = Buffer.concat([head, h, ...blobs]); cuts = ends.map((e) => 4 + h.length + e); writeFileSync(new URL(f, FIG), out);
    if (h.length > 50000) { (X[who] || (X[who] = {}))[tier] = 4 + h.length; writeFileSync(new URL(f.replace('.bin', '.json'), FIG), h); }
  }
  (P[who] || (P[who] = {}))[tier] = cuts; (V[who] || (V[who] = {}))[tier] = createHash('sha1').update(out).digest('hex').slice(0, 6);
}
writeFileSync(OUT, `// Made by tools/kaze-anim/order.mjs: for every pack, what its file is (v) and where its parts end, in bytes.\nexport const PACKS = {\n${Object.keys(P).map((w) => `  ${w}: { ${Object.keys(P[w]).map((t) => `${t}: ['${V[w][t]}', ${P[w][t].join(', ')}]`).join(', ')} },`).join('\n')}\n};\n// Packs whose index also lies beside them as text, and where in the file their drawings begin.\nexport const INDEX = {\n${Object.keys(X).map((w) => `  ${w}: { ${Object.keys(X[w]).map((t) => `${t}: ${X[w][t]}`).join(', ')} },`).join('\n')}\n};\n`);
