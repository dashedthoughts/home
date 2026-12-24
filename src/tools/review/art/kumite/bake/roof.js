// The roof, 1:40 at night, in the wind. One idea of light: the glow of the city comes up from below and behind, so everything on the roof is a dark
// shape against it; and one great shape, a round water tank on its legs, with the cold of the night on its shoulder. A long way down.
import * as T from './set.js'; import * as K from './props.js'; import { floor } from './alley.js';
const { Set3, D, MID, zOf, rng, tex, lin } = T;
const W = zOf(0.65), TANK = { x: MID - 250, z: W - 330, r: 218, y: 74 };
export function build() {
  const S = new Set3(), R = rng(9), m = (o) => S.mat(o);
  const M = { conc: m({ tex: K.concrete(4, '#74747c') }), cope: m({ tex: K.concrete(12, '#8c8c92') }), roof: m({ c: '#4a4a52' }), wall: m({ c: '#5c5c66' }), box: m({ c: '#77777a' }), tank: m({ tex: K.concrete(5, '#9aa3a4') }), band: m({ c: '#8a3226' }), steel: m({ c: '#353a40' }), steelL: m({ c: '#6a7278' }), dark: m({ c: '#15141a' }), ac: m({ tex: K.concrete(21, '#a4a4a0') }), pipe: m({ c: '#565c60' }), rust: m({ c: '#6a4030' }), sock: m({ c: '#d0602a' }), sockW: m({ c: '#d8d2c8' }) };
  const L = { tube: m({ e: '#cfe4ff', p: 8, show: 0.4 }), red: m({ e: '#ff3a2a', p: 26, show: 0.5 }), edge: m({ e: '#ffc060', p: 14, show: 0.6 }) };
  const x0 = MID - 1500, wd = 3000;
  // the roof ends at a low wall; behind it there is only air
  S.quad([x0, 0, W - 44], [x0 + wd, 0, W - 44], [x0 + wd, 0, D], [x0, 0, D], M.roof);
  S.box(MID, 0, W - 30, wd, 40, 26, M.wall); S.box(MID, 40, W - 30, wd, 7, 34, M.cope, { uv: 400 });
  for (const x of [-830, -372, 118, 396, 1010]) { S.box(MID + x, 47, W - 30, 9, 4, 9, M.dark); S.box(MID + x, 51, W - 30, 5, 3, 5, L.edge); } // the pad's own lamps, where they still work
  // the great shape: a round tank on six legs, a red band, a ladder, a pipe down
  { const { x, z, r, y } = TANK, N = 22, prof = [], band = []; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI; prof.push([Math.sin(a) * r, r - Math.cos(a) * r]); } for (let i = 0; i <= 4; i++) { const a = 1.32 + i * 0.05; band.push([Math.sin(a) * r * 1.004, r - Math.cos(a) * r]); }
    S.turn(x, y, z, prof, M.tank, 40); S.turn(x, y, z, band, M.band, 40);
    const lr = r * 0.74, ly = y + r - Math.sqrt(r * r - lr * lr), P = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28318 + 0.3; P.push([x + Math.sin(a) * lr, z + Math.cos(a) * lr]); }
    P.forEach(([px, pz], i) => { const [qx, qz] = P[(i + 1) % 6]; S.tube([px * 1.0 + (px - x) * 0.08, 0, pz + (pz - z) * 0.08], [px, ly + 6, pz], 7, M.steel, 8); S.box(px + (px - x) * 0.08, 0, pz + (pz - z) * 0.08, 26, 5, 26, M.conc); S.tube([px, 8, pz], [qx, ly - 12, qz], 2.4, M.steel, 5); S.tube([qx, 8, qz], [px, ly - 12, pz], 2.4, M.steel, 5); S.tube([px, ly - 8, pz], [qx, ly - 8, qz], 3.4, M.steel, 6); });
    S.tube([x, 0, z], [x, y + 4, z], 9, M.pipe, 8); S.tube([x, 14, z], [x + 260, 14, z + 40], 6, M.pipe, 8); S.turn(x, y - 10, z, [[16, 0], [16, 12]], M.rust, 10);
    for (const s of [-9, 9]) S.tube([x + 150 + s, 0, z + lr + 30], [x + 118 + s, y + r * 0.62, z + r * 0.93], 1.8, M.steelL, 5); for (let i = 0; i < 12; i++) { const t = i / 12; S.tube([x + 141 - 32 * t, 14 + t * (y + r * 0.62 - 14), z + lr + 30 + t * (r * 0.93 - lr - 30)], [x + 159 - 32 * t, 14 + t * (y + r * 0.62 - 14), z + lr + 30 + t * (r * 0.93 - lr - 30)], 1.2, M.steelL, 4); } }
  // left end: the stair head, a steel door and the one tube over it
  { const cx = MID - 1040; S.box(cx, 0, W - 150, 330, 236, 220, M.wall); S.box(cx, 236, W - 150, 346, 8, 236, M.cope, { uv: 400 }); S.box(cx + 70, 0, W - 38, 78, 158, 4, M.steel); S.box(cx + 70, 166, W - 36, 66, 5, 8, M.steelL); S.box(cx + 70, 163, W - 36, 58, 3, 4, L.tube); S.box(cx + 96, 76, W - 35, 5, 12, 3, M.steelL); S.tube([cx - 110, 0, W - 34], [cx - 110, 236, W - 34], 5, M.pipe, 8); S.tube([cx - 126, 0, W - 34], [cx - 126, 190, W - 34], 3, M.rust, 6); K.aircon(S, cx - 40, 0, W - 22, M.ac, M.dark); }
  // right: the wind sock, then the machines and the red lamp
  { const x = MID + 452, z = W - 60; S.tube([x, 0, z], [x, 232, z], 3, M.steelL, 6); S.box(x, 0, z, 22, 5, 22, M.conc); const n = 5; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, sag = (t) => 226 - t * t * 34; S.tube([x - 4 - a * 104, sag(a), z], [x - 4 - b * 104, sag(b), z], 15 - a * 8, i % 2 ? M.sockW : M.sock, 9, 15 - b * 8); } }
  { const cx = MID + 930; S.box(cx, 0, W - 110, 300, 12, 150, M.steel); for (const [x, w, h] of [[-90, 110, 96], [40, 120, 128], [-30, 90, 60]]) S.box(cx + x, 12, W - 110 - (h < 70 ? -50 : 0), w, h, 90, M.box); S.tube([cx + 120, 12, W - 100], [cx + 120, 150, W - 100], 7, M.pipe, 8); S.tube([cx + 120, 150, W - 100], [cx + 60, 150, W - 100], 7, M.pipe, 8);
    const mx = MID + 1190; S.tube([mx, 0, W - 80], [mx, 372, W - 80], 5, M.steel, 6); S.tube([mx - 40, 0, W - 80], [mx, 180, W - 80], 2, M.steel, 5); S.tube([mx + 40, 0, W - 80], [mx, 180, W - 80], 2, M.steel, 5); S.box(mx, 372, W - 80, 13, 13, 13, L.red); }
  // the two lights: the city's glow from below and behind, and the cold of the night high on the left
  S.quad([MID - 3200, -2600, -2300], [MID + 3200, -2600, -2300], [MID + 3200, -170, -2300], [MID - 3200, -170, -2300], m({ e: '#ff7a3c', p: 7, two: 1 }));
  S.quad([MID - 1500, 700, D - 620], [MID - 1000, 700, D - 620], [MID - 1000, 900, D - 320], [MID - 1500, 900, D - 320], m({ e: '#a8c4ff', p: 17, two: 1 }));
  return S;
}
export const SKY = [0.008, 0.007, 0.02, 0.014, 0.014, 0.04];
export const LOOK = { cold: [0.075, 0.04, 0.115], warm: [1.05, 0.84, 0.66], lean: 0.6 };
// the pad: old concrete in slabs, a yellow ring and the white letter worn by the wind
const pad = () => { const N = T.fbm, n1 = T.noise; return (X, z, k) => { let g = 0.12 + 0.06 * N(X * 0.016, z * 0.03 + 12, 4) + (n1(Math.floor(X / 210) * 3.7, Math.floor((z + 400) / 150) * 5.1) - 0.5) * 0.035; let c = [g * 0.98, g, g * 1.08]; let wet = 0.1 + Math.max(0, N(X * 0.006 + 4, z * 0.014 + 30, 3) - 0.5) * 2.2;
    const u = (((X / 210) % 1) + 1) % 1, v = ((((z + 400) / 150) % 1) + 1) % 1; if (u < 0.012 || v < 0.03) c = c.map((q) => q * 0.5);
    const wear = N(X * 0.05 + 9, z * 0.11, 3), d = Math.hypot(X - MID, (z + 40) * 1.0); if (Math.abs(d - 400) < 11 && wear > 0.36) c = [0.5, 0.36, 0.06];
    const hx = Math.abs(X - MID), hz = z + 40; if (wear > 0.4 && ((hx > 84 && hx < 112 && Math.abs(hz) < 150) || (hx <= 84 && Math.abs(hz) < 15))) c = [0.5, 0.5, 0.48];
    if (z < W + 30) { c = c.map((q) => q * 0.55); wet = 0.3; } const cr = Math.abs(N(X * 0.005 + 50, z * 0.012 + 3, 4) - 0.5); if (cr < 0.004) c = c.map((q) => q * 0.45);
    return { c, wet: Math.min(0.7, wet) }; }; };
// the city, seen from above: roofs below the eye, a few towers that still stand higher, a red lamp on each
export function city() { const S = new Set3(), R = rng(33), m = (o) => S.mat(o); const win = (seed, on, warm) => tex(512, 1024, (g, w, h) => { const r = rng(seed); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < 32; y++) { const strip = r() < 0.12; for (let x = 0; x < 12; x++) if (r() < on || strip) { g.fillStyle = K.mixH(r() < warm ? '#ffb468' : '#c8e4ff', '#000000', r() * 0.55); g.fillRect(x * 42.6 + 5, y * 32 + 7, 32, 17); } } }); const tx = [0, 1, 2, 3, 4].map((i) => win(i + 11, 0.1 + i * 0.05, 0.8 - i * 0.08));
  for (const [z, n, h0, h1, tint, tall] of [[-5200, 30, -900, 150, '#2a1830', 0.1], [-3000, 22, -1100, -60, '#1c1226', 0.14], [-1700, 14, -1300, -330, '#130c1c', 0]]) for (let i = 0; i < n; i++) { const sp = (-z + 700) * 1.9, X = MID - sp / 2 + (i + R() * 0.7) * sp / n, w = sp / n * (0.55 + R() * 0.6); let h = h0 + R() * (h1 - h0); if (R() < tall) h = 500 + R() * 1500; const t = tx[(R() * 5) | 0], B = -4200; const u = w / (z < -4000 ? 800 : z < -2000 ? 520 : 340), v = (h - B) / (z < -4000 ? 1700 : z < -2000 ? 1100 : 760); const f = m({ tex: t, e: '#ffffff', p: 0.5 + R() * 0.3, show: 1, base: tint }); S.quad([X, B, z], [X + w, B, z], [X + w, h, z], [X, h, z], f, [[0, v], [u, v], [u, 0], [0, 0]]); if (R() < 0.6) { const q = -z * 0.004; S.box(X + w * 0.3, h, z, q, q, 5, m({ e: '#ff3a2a', p: 4 })); } } return S; }
export default async function bake(draft) {
  const out = {}, only = (globalThis.ONLY || '').split(',').filter(Boolean), want = (k) => !only.length || only.includes(k); const px = (V, S, o) => { V.pk = S.pk; return T.toCanvas(T.finish(V, { ...LOOK, ...o }), V.w, V.h, V.al); };
  if (want('far')) { const S = await T.studio(city(), [0.05, 0.05, 0.08, 0, 0, 0]); const res = 0.8, V = await T.shoot(S, { x0: -640, x1: 640, y0: -78, y1: 540, res, spp: 6, lres: 0.4, aa: 4 }); const tints = S.set.mats; V.al.forEach((a, p) => { const i = V.id[p]; const X = p % V.w, Y = (p / V.w) | 0, y = 1 - Y / V.h; const g = Math.pow(Math.min(1, (1 - y) / 0.874), 5), below = y < 0.126 ? 1 - (0.126 - y) * 3 : 1; const cl = T.fbm(X * 0.0028 + Y * 0.004, Y * 0.02, 5), c = Math.max(0, cl - 0.4) * (0.1 + 0.5 * g); const s = [(0.005 + 0.4 * g) * below + c * 1.0, (0.006 + 0.11 * g) * below + c * 0.42, (0.026 + 0.085 * g) * below + c * 0.4]; for (let q = 0; q < 3; q++) { let v = a > 0 ? V.col[p * 3 + q] * a + s[q] * (1 - a) : s[q]; if (a > 0 && i >= 0) { const f = 1 - Math.exp(-V.dep[p] / 6200); const b = tints[S.pk.M[i]].base; if (b) v += lin(b)[q] * 1.2; v = v + (s[q] * 0.9 - v) * f; } V.col[p * 3 + q] = v; } V.al[p] = 1; }); out['roof-far.webp'] = await T.webp(px(V, S, { ex: 1.7, bloom: 0.5, sat: 1, edge: 0, r: 1, lean: 0.25 }), 0.74); S.close(); }
  if (want('crowd')) out['roof-crowd.webp'] = await T.webp(await T.crowd({ build, sky: SKY, x: MID + 250, k: 0.69, rim: 1.2, look: { ...LOOK, ex: 2.0, sat: 0.9 } }, draft), 0.78);
  if (!want('wall') && !want('floor')) return out; const S = build(); console.log('triangles', S.Mi.length); const st = await T.studio(S, SKY); const res = draft ? 1 : 2.2;
  if (want('wall')) { const V = await T.shoot(st, { x0: -620, x1: 620, y0: -78, y1: 204, res, spp: draft ? 16 : 80, lres: draft ? 0.6 : 1.1, aa: draft ? 1 : 4 }); out['roof-wall.webp'] = await T.webp(px(V, st, { ex: 2.0, bloom: 0.45, sat: 1.05, edge: 0.8, r: draft ? 1 : 3 }), 0.8); }
  if (want('floor')) out['roof-floor.webp'] = await T.webp(await floor(st, draft, { ex: 2.9, cold: LOOK.cold, paint: pad }), 0.62); st.close(); return out;
}
