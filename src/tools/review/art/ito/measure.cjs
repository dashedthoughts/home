// The figures as they really stand in the game, measured from their skinned points, with the head (chin to the top of the skull) as the unit.
//   node measure.cjs      (needs playwright on NODE_PATH)
const path = require('path'), pw = require('playwright'), { buildSync } = require(path.join(__dirname, '../../../../node_modules/esbuild'));
const src = `
import { createHero } from '../../../../src/games/ito/render/hero.js'; import { createPerson, FOLK, loadFolk } from '../../../../src/games/ito/render/people.js'; import { setHour } from '../../../../src/games/ito/render/materials.js'; import { B, HIPJ, HEAD } from '../../../../src/games/ito/render/rig.js'; import { MODE } from '../../../../src/games/ito/sim/physics.js'; import { headWarp } from '../../../../src/games/ito/render/figure.js';
window.measure = async () => { await loadFolk(); setHour('dusk'); const rows = [];
  const one = (name, mesh, kid) => { const U = mesh.material.uniforms, M = U.uB.value.map((m) => m.elements), g = mesh.geometry.attributes, P = g.position.array, A = g.aA.array, W = g.aW.array, n = P.length / 3, ix = new Set(mesh.geometry.index.array), warp = kid ? (y) => y : headWarp;
    const at = (x, y, z, b, w) => { const o = [0, 0, 0]; b.forEach((k, j) => { const m = M[k]; for (let c = 0; c < 3; c++) o[c] += w[j] * (m[c] * x + m[c + 4] * y + m[c + 8] * z + m[c + 12]); }); return o; };
    const V = []; for (let k = 0; k < n; k++) { if (!ix.has(k)) continue; const w0 = W[k * 4] / 255, w1 = W[k * 4 + 1] / 255, o = at(P[k * 3], warp(P[k * 3 + 1]), P[k * 3 + 2], [A[k * 4], A[k * 4 + 1], A[k * 4 + 2]], [w0, w1, Math.max(0, 1 - w0 - w1)]); V.push([...o, A[k * 4 + 3], P[k * 3 + 1], A[k * 4], P[k * 3]]); }
    const h = (y) => at(0, warp(y), 0, [B.head], [1]), d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), H = d3(h(1.5475), h(1.776)), sole = Math.min(...V.map((v) => v[1])), hips = M[B.hips], hy = at(0, HIPJ, 0, [B.hips], [1])[1];
    const S = V.filter((v) => v[3] === 2 && v[4] > 1.3), X = (l, i) => Math.max(...l.map((v) => v[i])) - Math.min(...l.map((v) => v[i])), hand = (b) => V.filter((v) => (v[3] === 8 || v[3] === 9) && [b, b + 1].includes(v[5]));
    const N = V.filter((v) => v[3] === 0 && v[4] > 1.51 && v[4] < 1.53), J = V.filter((v) => v[3] === 0 && v[4] > 1.588 && v[4] < 1.602 && Math.abs(v[6]) > 0.02), up = [0, 0, 0];
    const wrist = (b) => { const m = window.BINDPOS[b]; return at(m[0], m[1], m[2], [b], [1]); }, tip = (b) => { const w = wrist(b); let r = 0; for (const v of V) if (v[5] === b || v[5] === b + 1) r = Math.max(r, d3(v, w)); return r; };
    rows.push({ name, tall: (h(1.776)[1] - sole) / H, shoulders: X(S, 0) / H, eye: d3(h(1.5475), h(1.6475)) / H, hand: Math.max(tip(B.haL), tip(B.haR)) / d3(h(1.5475), h(1.712)), wristL: (wrist(B.haL)[1] - hy) / H, wristR: (wrist(B.haR)[1] - hy) / H, neck: X(N, 0) / H, jaw: X(J, 0) / H }); };
  const got = [], scene = { add: (m) => got.push(m), remove() {} };
  const hero = createHero(scene), pl = { mode: MODE.GROUND, vx: 0, vy: 0, vz: 0, yaw: 0, ax: 0, ay: 0, az: 0, L: 30, x: 0, y: 0.55, z: 0, hand: 1, side: 1, rollT: 0, landT: 9, dashT: 9, releaseT: 9, kickT: 9, vaultT: 9, pull: 0, flip: 0, gait: 0, impact: 0, wnx: 0, wnz: 1, zBox: -1, roof: -2, lineT: 9 };
  for (let i = 0; i < 90; i++) hero.update(pl, 0, 0.55, 0, i / 30, 1 / 30); one('courier', got.find((m) => m.geometry?.attributes?.aA && m.material.uniforms?.uB));
  for (const k in FOLK) { got.length = 0; const p = createPerson(scene, k); p.visible = true; for (let i = 0; i < 60; i++) p.update(i / 30, 1 / 30); one(k, got[0], k === 'kid'); } return rows; };
`;
(async () => {
  const { BIND } = await import(path.join(__dirname, '../../../../src/games/ito/render/rig.js')), rig = await import(path.join(__dirname, '../../../../src/games/ito/render/rig.js')), pos = {}; for (const k in rig.B) pos[rig.B[k]] = BIND[k]?.o;
  const js = buildSync({ stdin: { contents: src, resolveDir: __dirname }, bundle: true, write: false, format: 'iife', target: 'es2020', loader: { '.json': 'json' }, nodePaths: [path.join(__dirname, '../../../../node_modules')] }).outputFiles[0].text;
  const b = await pw.chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGEERR', e.message)); await p.setContent('<html><body></body></html>');
await p.evaluate((q) => { window.BINDPOS = q; }, pos); await p.addScriptTag({ content: js });
  const r = await p.evaluate(() => window.measure()), f = (x) => x.toFixed(2).padStart(9), K = ['tall', 'shoulders', 'eye', 'hand', 'wristL', 'wristR', 'neck', 'jaw'];
  console.log('name'.padEnd(9), ...K.map((k) => k.padStart(9))); for (const q of r) console.log(q.name.padEnd(9), ...K.map((k) => f(q[k]))); await b.close();
})();
