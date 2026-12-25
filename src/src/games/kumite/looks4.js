// NEON KUMITE · what the figure files leave to the game: colours of hair, eyes and lashes, how much a suit glows, and the second colours for a double.
import { hex } from './pbr.js';
//   scalp: [the hair colour painted on the head, how far from it still counts, what it becomes in the second colours]
//   hair, tip (second hair colour), tipFrom (where on a strand of the head it begins, 1 = never), tailTip (the same for the loose tail) · brow: lashes and brows
//   iris, iris2 (rim, middle), irisR (size against the eyeball) · glow, sheen (down of the cloth), glass (how much of a pane one sees), expo
//   skirt, skirtIn, scarf, sash, tie: used where the atlas has no place for them · alt.swaps: [from, to, how far from it still counts]
const L4 = {
  rin: { scalp: ['#5a4693', 0.54, '#7f7a98'], hair: '#48337f', tip: '#7450bc', tipFrom: 1, tailTip: 0.42, brow: '#2a1f45', iris: '#7a4413', iris2: '#f0a840', glow: 2.2, sheen: 0.8, glass: 0.4, tie: '#ee7f33',
    alt: { hair: '#9893ac', tip: '#6f6a90', iris: '#2c6a66', iris2: '#6cd0c0', tie: '#58b8b4', swaps: [['#a8d43e', '#dc3f30', 0.7], ['#ff7a2a', '#3fb7b2', 0.3], ['#5a6580', '#6a4a5c', 0.22], ['#343944', '#3a2a36', 0.18]] } },
  ganji: { scalp: ['#1c1717', 0.36, '#3b3537'], hair: '#1c171c', tip: '#4a3c42', tipFrom: 1, brow: '#171216', iris: '#4a2d14', iris2: '#a06a30', glow: 2.6, sheen: 0.7, glass: 0.16, skirt: '#7a5a34', skirtIn: '#7c3a24',
    alt: { hair: '#5a5254', tip: '#8a8284', swaps: [['#b58850', '#304f66', 0.3], ['#45444c', '#7d705f', 0.17], ['#7c3a24', '#1f7a78', 0.17], ['#7d1f29', '#c48f34', 0.12]] } },
  suzu: { scalp: ['#23304f', 0.42, '#7d7298'], hair: '#1a3270', tip: '#2f8cc0', tipFrom: 0.42, brow: '#16213f', iris: '#123f6b', iris2: '#55b8e0', glow: 2.6, sheen: 0.6, glass: 0.26, skirt: '#1f6f7e', skirtIn: '#0f2733',
    alt: { hair: '#a59cc0', tip: '#e29ac0', iris: '#8a3560', iris2: '#f0a0c4', swaps: [['#247484', '#7a2f52', 0.46], ['#46e6f2', '#ff86b4', 0.3], ['#2a3650', '#3a2540', 0.3], ['#ff6a52', '#f2c14e', 0.3]] } },
  sayo: { scalp: ['#55305a', 0.48, '#857b92'], hair: '#3e1c4a', tip: '#c42f82', tipFrom: 1, tailTip: 0.34, brow: '#241029', iris: '#5c1c50', iris2: '#c86ab0', glow: 2.2, sheen: 0.85, glass: 0.4, scarf: '#c0305c', sash: '#c0305c', tie: '#d8b060',
    alt: { hair: '#a59cae', tip: '#3f9fc0', iris: '#285a86', iris2: '#7cc4ec', scarf: '#1c8f98', sash: '#1c8f98', tie: '#d8dde2', swaps: [['#ff5aa8', '#5fe8ff', 0.55], ['#5e2768', '#1f4470', 0.62], ['#b02a63', '#1c8f98', 0.32], ['#e4b26c', '#ccd6e0', 0.42]] } },
};
const SKIN = { rin: [0.64, 0.64, 0.49, 0.04], ganji: [0.94, 0.5, 0.34, 0.07], suzu: [0.48, 0.54, 0.41, 0], sayo: [0.55, 0.56, 0.46, 0.015] }; // on the skin: lamp of the place, air, the portrait lamp beside the viewer, and how much red is taken out: he may be harder than they are
export const RIM2 = { rin: '#6fd8ff', ganji: '#6fd8ff', suzu: '#ff8fc0', sayo: '#7fe0ff' };
const C = {}; export function look4(id, alt) { // once for each of the two sets of colours; everything the shader needs as plain numbers
  const k = id + (alt ? 1 : 0); if (C[k]) return C[k]; const A = L4[id], L = { rim2: RIM2[id], skin: SKIN[id], ...A, ...(alt ? A.alt : null) }; const sw = (alt && A.alt.swaps) || []; L.swaps = sw.length; L.from = new Float32Array(16); L.to = new Float32Array(16); sw.forEach(([f, t, r], i) => { L.from.set([...hex(f), r], i * 4); L.to.set([...hex(t), 1], i * 4); });
  L.scalp = alt && A.scalp ? [new Float32Array(16), new Float32Array(16)] : null; if (L.scalp) { L.scalp[0].set([...hex(A.scalp[0]), A.scalp[1]]); L.scalp[1].set([...hex(A.scalp[2]), 1]); }
  L.hairL = [...hex(L.hair), 1]; L.tipL = hex(L.tip); L.browL = [...hex(L.brow), 1]; L.irisL = hex(L.iris); L.iris2L = hex(L.iris2); L.colors = { skirt: hex(L.skirt || '#444444'), skirtIn: hex(L.skirtIn || '#222222'), scarf: hex(L.scarf || '#444444'), sash: hex(L.sash || '#444444'), tie: L.tie ? hex(L.tie) : null, tailTip: L.tailTip }; return (C[k] = L);
}
