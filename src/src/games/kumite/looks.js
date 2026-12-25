// NEON KUMITE · the paint pots. For each fighter: the colours of every material in light and in shade, in the order the sculptor numbers them, and the face.
//   c light tone · s shade tone · i line · gloss a cut highlight · rim how much of the scene's edge light it takes · metal · face
const m = (c, s, i, x) => ({ c, s, i, ...x });
export const LOOKS = {
  rin: {
    shine: '#a39fd0', tip: '#6a4a78',
    mats: [m('#eab694', '#a0605f', '#3a1626'), m('#eab694', '#a0605f', '#3a1626', { face: 1 }), m('#3a3048', '#1c1628', '#0d0914', { gloss: 0.07 }), m('#c6d048', '#5f6e38', '#1f2414'), m('#dfe3ea', '#7b7f9c', '#22202e'), m('#34344a', '#1d1c2c', '#0d0b14'), m('#26242f', '#131119', '#07060b'), m('#59607f', '#2f3049', '#100e1a', { gloss: 0.016 }), m('#e9e6e2', '#8a86a2', '#1c1826'), m('#c6d048', '#5f6e38', '#1f2414'), m('#2f3146', '#191828', '#0b0912'), m('#31344a', '#1a1a2a', '#0b0912'), m('#ee7f33', '#8f3f2c', '#2c1014'), m('#2a2b3e', '#161523', '#0a0810'), m('#3a3b50', '#1f1e2e', '#0b0912')],
    face: { iris: '#8a4f24', iris2: '#e8a848', gem: '#ffd98a', blush: '#e2605a', brow: '#2a2030', brow_w: 0.036, eh: 0.275, ew: 0.41, tilt: 0.05, lash: 0.056, fringe: 0.21, wing: 1, lip: '#c9696a', plaster: 1 },
  },
  ganji: {
    shine: '#b8b0cc', tip: '#5c4a58',
    mats: [m('#c98e68', '#7d4238', '#2c1016'), m('#c98e68', '#7d4238', '#2c1016', { face: 1 }), m('#3c3138', '#1d161f', '#0c080d', { gloss: 0.06 }), m('#8b7350', '#483a3c', '#17101a'), m('#a8502f', '#5a2529', '#1c0c12'), m('#d9d2c6', '#7f788c', '#241d2c'), m('#3f4152', '#20202f', '#0c0a13'), m('#e2602a', '#8c2f28', '#2a0d12'), m('#4a332c', '#241822', '#0e080c'), m('#1f1b22', '#100d14', '#07050a'), m('#aeb9c8', '#4d5670', '#10111c', { metal: 1 }), m('#3a3f50', '#1b1d2b', '#0a0a12', { metal: 1 }), m('#ff8a3c', '#ff7a2c', '#5a1f10', { rim: 0 }), m('#5a4438', '#2e2229', '#100a10'), m('#d0a25a', '#7b5434', '#22130f', { rim: 0 }), m('#8f8894', '#4d475a', '#17131c')],
    face: { iris: '#6a4424', iris2: '#c08a44', gem: '#f0c880', brow: '#2c2228', brow_w: 0.088, by: -0.065, eh: 0.15, ew: 0.36, tilt: 0.018, lash: 0.044, is: 0.7, noseline: 1, mw: 0.15, marks: 'ganji' },
  },
  suzu: {
    shine: '#b4cdf2', tip: '#3f86a8',
    mats: [m('#ecc3a8', '#9c6672', '#331a2c'), m('#ecc3a8', '#9c6672', '#331a2c', { face: 1 }), m('#2f3d63', '#161d38', '#090c1a', { gloss: 0.09 }), m('#3d667f', '#1f3350', '#0b1424'), m('#6cc4cc', '#2f7286', '#0c2c3a'), m('#23242f', '#12121b', '#07070c'), m('#5b627a', '#2f3248', '#0f101c'), m('#2b2d38', '#14151e', '#06070b'), m('#48505f', '#232836', '#0a0d14'), m('#dfe5ea', '#828cab', '#1e2234'), m('#2b303c', '#151824', '#07080e', { gloss: 0.03 }), m('#62dbe2', '#3aa9bd', '#0d3644', { rim: 0 }), m('#2f3440', '#181b26', '#08090f'), m('#1f3350', '#121d33', '#080d18'), m('#b9c2cf', '#5a6380', '#141826', { metal: 1 })],
    face: { iris: '#2f6f9c', iris2: '#6cc4e4', gem: '#c4f2f6', blush: '#e0607a', brow: '#1c2440', brow_w: 0.032, eh: 0.24, ew: 0.41, tilt: 0.055, lash: 0.054, fringe: 0.2, wing: 1, lip: '#b85a6a', mw: 0.14, marks: 'suzu' },
  },
  sayo: {
    shine: '#b49ad6', tip: '#7a2f5e',
    mats: [m('#e6b192', '#95575f', '#341526'), m('#e6b192', '#95575f', '#341526', { face: 1 }), m('#2a1f30', '#130d1a', '#07040a', { gloss: 0.08 }), m('#352c42', '#1a1526', '#09070f'), m('#b0486f', '#642446', '#220b1c'), m('#b83a72', '#65204c', '#240a1e'), m('#5a3358', '#2d1a36', '#100814'), m('#ded6d2', '#86809a', '#231c30'), m('#e4dfe0', '#86829e', '#211c30'), m('#6a5a68', '#35293a', '#0c090f'), m('#cf3f80', '#742453', '#270b20'), m('#efe6d8', '#948a9c', '#241a28'), m('#c23a4c', '#7a2238', '#2a0c18'), m('#d8a24e', '#80552f', '#27140f')],
    face: { iris: '#8a2f5c', iris2: '#e07ab0', gem: '#ffc4dc', blush: '#e0586a', bk: 0.55, sly: 0.026, lid: 0.9, brow: '#1f1424', brow_w: 0.034, eh: 0.24, ew: 0.42, tilt: 0.08, lash: 0.06, fringe: 0.24, wing: 1, lip: '#c03650', mw: 0.148, marks: 'sayo' },
  },
};
// the second colours, for when a fighter meets their own double
const swap = (o) => { const a = []; for (const k in o) a[k] = { c: o[k][0], s: o[k][1] }; return a; };
export const ALTS = {
  rin: { mats: swap({ 3: ['#dfe0e2', '#7f86a4'], 9: ['#e0483a', '#7a2438'], 4: ['#e0483a', '#7a2438'], 6: ['#3a2430', '#1e121c'], 7: ['#4a3a48', '#281e2c'], 12: ['#58b8b4', '#2a5c6c'] }) },
  suzu: { mats: swap({ 2: ['#cfc8dc', '#7a7298'], 3: ['#6e3a54', '#381c36'], 4: ['#ee7fa4', '#94406c'], 6: ['#6a5c66', '#362e3c'], 11: ['#f48fb0', '#c05c86'], 13: ['#43213a', '#240f22'] }) },
  sayo: { mats: swap({ 2: ['#d8cfc6', '#857a88'], 3: ['#26324a', '#121a2c'], 4: ['#4aa0b4', '#235468'], 5: ['#3c8fae', '#1e4a68'], 6: ['#2f4a70', '#17263f'], 10: ['#45b4c8', '#22647c'], 12: ['#3c7fb4', '#1f4468'], 13: ['#d8dde2', '#7c86a0'] }) },
  ganji: { mats: swap({ 3: ['#4c5a66', '#262c3c'], 4: ['#3f8f88', '#1f4852'], 5: ['#c8b8a4', '#74667a'], 6: ['#5a4a40', '#30262c'], 7: ['#4ab0a4', '#235a64'], 13: ['#3a3438', '#1c1820'] }) },
};
export const COLOR = { rin: '#ff8a1f', ganji: '#00d8ff', suzu: '#ff5aa8', sayo: '#00e5ff' };
const C = {}; export const lookOf = (id, alt) => { const k = id + (alt ? 1 : 0); if (C[k]) return C[k]; const L = LOOKS[id]; if (!alt || !ALTS[id]) return (C[k] = { ...L }); const A = ALTS[id]; return (C[k] = { ...L, ...A, face: { ...L.face, ...(A.face || {}) }, mats: L.mats.map((q, i) => ({ ...q, ...(A.mats[i] || {}) })), u: null }); };
