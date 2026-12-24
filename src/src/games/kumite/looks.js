// NEON KUMITE · the paint pots. For each fighter: the colours of every material in light and in shade, in the order the sculptor numbers them, and the face.
//   c light tone · s shade tone · i line · gloss a cut highlight · rim how much of the scene's edge light it takes · metal · face
const m = (c, s, i, x) => ({ c, s, i, ...x });
export const LOOKS = {
  rin: {
    shine: '#8d8bb4',
    mats: [m('#eab694', '#a0605f', '#3a1626'), m('#eab694', '#a0605f', '#3a1626', { face: 1 }), m('#3a3048', '#1c1628', '#0d0914', { gloss: 0.07 }), m('#c6d048', '#5f6e38', '#1f2414'), m('#dfe3ea', '#7b7f9c', '#22202e'), m('#34344a', '#1d1c2c', '#0d0b14'), m('#26242f', '#131119', '#07060b'), m('#59607f', '#2f3049', '#100e1a', { gloss: 0.016 }), m('#e9e6e2', '#8a86a2', '#1c1826'), m('#c6d048', '#5f6e38', '#1f2414'), m('#2f3146', '#191828', '#0b0912'), m('#31344a', '#1a1a2a', '#0b0912'), m('#ee7f33', '#8f3f2c', '#2c1014'), m('#2a2b3e', '#161523', '#0a0810'), m('#3a3b50', '#1f1e2e', '#0b0912')],
    face: { iris: '#8a4f24', iris2: '#d99a4a', brow: '#2a2030', brow_w: 0.05, eh: 0.215, ew: 0.36, tilt: 0.03, lash: 0.05, lip: '#b4585a', plaster: 1 },
  },
  ganji: {
    shine: '#a7a0b8',
    mats: [m('#c98e68', '#7d4238', '#2c1016'), m('#c98e68', '#7d4238', '#2c1016', { face: 1 }), m('#3c3138', '#1d161f', '#0c080d', { gloss: 0.018 }), m('#8b7350', '#483a3c', '#17101a'), m('#a8502f', '#5a2529', '#1c0c12'), m('#d9d2c6', '#7f788c', '#241d2c'), m('#3f4152', '#20202f', '#0c0a13'), m('#e2602a', '#8c2f28', '#2a0d12'), m('#4a332c', '#241822', '#0e080c'), m('#1f1b22', '#100d14', '#07050a'), m('#aeb9c8', '#4d5670', '#10111c', { metal: 1 }), m('#3a3f50', '#1b1d2b', '#0a0a12', { metal: 1 }), m('#ff8a3c', '#ff7a2c', '#5a1f10', { rim: 0 }), m('#5a4438', '#2e2229', '#100a10'), m('#d0a25a', '#7b5434', '#22130f', { rim: 0 }), m('#8f8894', '#4d475a', '#17131c')],
    face: { iris: '#5a3a24', iris2: '#a8743a', brow: '#2c2228', brow_w: 0.092, by: -0.035, eh: 0.15, ew: 0.31, tilt: 0.0, lash: 0.032, is: 0.82, noseline: 1, mw: 0.16, marks: 'ganji' },
  },
};
// the second colours, for when a fighter meets their own double
const swap = (o) => { const a = []; for (const k in o) a[k] = { c: o[k][0], s: o[k][1] }; return a; };
export const ALTS = {
  rin: { mats: swap({ 3: ['#dfe0e2', '#7f86a4'], 9: ['#e0483a', '#7a2438'], 4: ['#e0483a', '#7a2438'], 6: ['#3a2430', '#1e121c'], 7: ['#4a3a48', '#281e2c'], 12: ['#58b8b4', '#2a5c6c'] }) },
  ganji: { mats: swap({ 3: ['#4c5a66', '#262c3c'], 4: ['#3f8f88', '#1f4852'], 5: ['#c8b8a4', '#74667a'], 6: ['#5a4a40', '#30262c'], 7: ['#4ab0a4', '#235a64'], 13: ['#3a3438', '#1c1820'] }) },
};
export const COLOR = { rin: '#ff8a1f', ganji: '#00d8ff', suzu: '#ff5aa8', sayo: '#00e5ff' };
const C = {}; export const lookOf = (id, alt) => { const k = id + (alt ? 1 : 0); if (C[k]) return C[k]; const L = LOOKS[id]; if (!alt || !ALTS[id]) return (C[k] = { ...L }); const A = ALTS[id]; return (C[k] = { ...L, ...A, face: { ...L.face, ...(A.face || {}) }, mats: L.mats.map((q, i) => ({ ...q, ...(A.mats[i] || {}) })), u: null }); };
