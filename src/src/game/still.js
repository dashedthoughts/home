// The picture that stands behind the menu until the city does: media/redline/<map>[-low|-tall].webp, taken from the real garage by
// tools/redline-stills.cjs. It has to lie on the live picture dot for dot, so the lens is set here for both of them.
// build.mjs puts stillFor into the head of the page as well, where it paints before any script of the game has come: keep this file free of imports.
const VER = 4; // count up after new pictures, or browsers go on showing the old ones
/** where the car sits beside the panels, by the shape of the window: x and y move the lens (parts of the window), zoom is how far off it stands */
export const lensFor = (w, h) => (w / h < 0.9 ? { kind: 'tall', x: 0, y: 0.285, zoom: 1.34 } : h < 480 ? { kind: 'low', x: 0.27, y: 0.03, zoom: 1.5 } : { kind: 'wide', x: 0.18, y: 0.1, zoom: 1.24 });
/** how wide each picture is for its height */
export const SHAPE = { wide: 2, low: 2.2, tall: 390 / 844 };
/** the light of each place from the top of the picture to the bottom: what is there while the picture itself is still on its way */
const TONE = { tokyo: ['#10131f', '#2a2433', '#1a1b23', '#121319'], suzuka: ['#12141f', '#2c2b35', '#22232a', '#17181d'], kite: ['#0b0f1f', '#1c2336', '#16181f', '#101217'], pass: ['#1c1210', '#3a231a', '#4a3a2e', '#3a2f27'] };
/** the still for a window. Both pictures are made with the same lens at the same height, so the middle of the lens in one has to lie on the middle in the other */
export const stillFor = (map, w = window.innerWidth, h = window.innerHeight) => {
  const m = TONE[map] ? map : 'tokyo', L = lensFor(w, h), T = TONE[m];
  return { backgroundImage: `url(./media/redline/${m}${L.kind === 'wide' ? '' : `-${L.kind}`}.webp?${VER}), linear-gradient(${T[0]}, ${T[1]} 38%, ${T[2]} 60%, ${T[3]})`, backgroundSize: `${w / h > SHAPE[L.kind] ? 'cover' : 'auto 100%'}, cover`, backgroundPosition: `${50 + L.x * 100}% 50%, 0 0`, backgroundRepeat: 'no-repeat' };
};
