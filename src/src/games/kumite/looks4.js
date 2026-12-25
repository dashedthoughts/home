// NEON KUMITE · what the figure files leave to the game: colours of hair, eyes and lashes, how much a suit glows, and the second colours for a double.
import { hex } from './pbr.js';
//   hair, tip (second hair colour), tipFrom (where on a strand of the head it begins, 1 = never), tailTip (the same for the loose tail) · brow: lashes and brows
//   iris, iris2 (rim, middle), irisR (size against the eyeball) · glow, sheen (down of the cloth), glass (how much of a pane one sees), expo
//   skirt, skirtIn, scarf, sash, tie: used where the atlas has no place for them · alt.swaps: [from, to, how far from it still counts]
const L4 = {
  rin: { hair: '#4e3b88', tip: '#8064b8', tipFrom: 1, tailTip: 0.42, brow: '#2a1f45', iris: '#7a4413', iris2: '#f0a840', glow: 2.2, sheen: 0.8, glass: 0.4, tie: '#ee7f33',
    alt: { hair: '#b8b4c8', tip: '#8a86a6', iris: '#2c6a66', iris2: '#6cd0c0', tie: '#58b8b4', swaps: [['#cbe03c', '#e23b30', 0.42], ['#ee7f33', '#46b0ac', 0.3], ['#454668', '#5a3a4c', 0.24]] } },
  ganji: { hair: '#1c171c', tip: '#4a3c42', tipFrom: 1, brow: '#171216', iris: '#4a2d14', iris2: '#a06a30', glow: 2.6, sheen: 0.7, glass: 0.16, skirt: '#7a5a34', skirtIn: '#7c3a24',
    alt: { hair: '#5a5254', tip: '#8a8284', swaps: [['#a57a42', '#46586a', 0.34], ['#a8502f', '#2f8a82', 0.3], ['#e2602a', '#3cb4a6', 0.3]] } },
  suzu: { hair: '#264a86', tip: '#58b4dc', tipFrom: 1, brow: '#16213f', iris: '#123f6b', iris2: '#55b8e0', glow: 2.6, sheen: 0.6, glass: 0.26, skirt: '#1f6f7e', skirtIn: '#0f2733',
    alt: { hair: '#c9c2da', tip: '#f0a8c4', iris: '#8a3560', iris2: '#f0a0c4', swaps: [['#1f6f7e', '#7c3557', 0.42], ['#46e6f2', '#ff86b4', 0.4], ['#232c42', '#3a2336', 0.3]] } },
  sayo: { hair: '#3e1c4a', tip: '#c42f82', tipFrom: 1, tailTip: 0.34, brow: '#241029', iris: '#5c1c50', iris2: '#c86ab0', glow: 2.2, sheen: 0.85, glass: 0.4, scarf: '#c0305c', sash: '#c0305c', tie: '#d8b060',
    alt: { hair: '#cfc6d2', tip: '#3f9fc0', iris: '#285a86', iris2: '#7cc4ec', scarf: '#2f7fa8', sash: '#2f7fa8', tie: '#d8dde2', swaps: [['#cc3c78', '#2f84a8', 0.36], ['#63407f', '#2c4c78', 0.3], ['#b0486f', '#3c93ac', 0.34], ['#c23a4c', '#3474a8', 0.3]] } },
};
const SKIN = { rin: [0.55, 1.1], ganji: [1.0, 0.46], suzu: [0.47, 1.05], sayo: [0.55, 1.1] }; // key and fill on the skin: he may be harder than they are
export const RIM2 = { rin: '#6fd8ff', ganji: '#6fd8ff', suzu: '#ff8fc0', sayo: '#7fe0ff' };
const C = {}; export function look4(id, alt) { // once for each of the two sets of colours; everything the shader needs as plain numbers
  const k = id + (alt ? 1 : 0); if (C[k]) return C[k]; const A = L4[id], L = { rim2: RIM2[id], skin: SKIN[id], ...A, ...(alt ? A.alt : null) }; const sw = (alt && A.alt.swaps) || []; L.swaps = sw.length; L.from = new Float32Array(16); L.to = new Float32Array(16); sw.forEach(([f, t, r], i) => { L.from.set([...hex(f), r], i * 4); L.to.set([...hex(t), 1], i * 4); });
  L.hairL = [...hex(L.hair), 1]; L.tipL = hex(L.tip); L.browL = [...hex(L.brow), 1]; L.irisL = hex(L.iris); L.iris2L = hex(L.iris2); L.colors = { skirt: hex(L.skirt || '#444444'), skirtIn: hex(L.skirtIn || '#222222'), scarf: hex(L.scarf || '#444444'), sash: hex(L.sash || '#444444'), tie: L.tie ? hex(L.tie) : null, tailTip: L.tailTip }; return (C[k] = L);
}
