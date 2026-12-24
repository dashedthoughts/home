// The picture that stands behind the menu until the city does: media/redline/<map>[-low|-tall].webp, taken from the real garage by
// tools/redline-stills.cjs. It has to lie on the live picture dot for dot, so the lens is set here for both of them.
const VER = 3; // count up after new pictures, or browsers go on showing the old ones
/** where the car sits beside the panels, by the shape of the window: x and y move the lens (parts of the window), zoom is how far off it stands */
export const lensFor = (w, h) => (w / h < 0.9 ? { kind: 'tall', x: 0, y: 0.285, zoom: 1.34 } : h < 480 ? { kind: 'low', x: 0.27, y: 0.03, zoom: 1.5 } : { kind: 'wide', x: 0.18, y: 0.1, zoom: 1.24 });
/** how wide each picture is for its height */
export const SHAPE = { wide: 2, low: 2.2, tall: 390 / 844 };
const NEW = ['kite', 'pass']; // the maps with a stage of their own and three pictures; the others still have the one old picture
/** the still for a window. Both pictures are made with the same lens at the same height, so the middle of the lens in one has to lie on the middle in the other */
export const stillFor = (map, w = window.innerWidth, h = window.innerHeight) => {
  if (!NEW.includes(map)) return { backgroundImage: `url(./media/redline/${map}.webp?2)` };
  const L = lensFor(w, h), A = SHAPE[L.kind]; return { backgroundImage: `url(./media/redline/${map}${L.kind === 'wide' ? '' : `-${L.kind}`}.webp?${VER})`, backgroundSize: w / h > A ? 'cover' : 'auto 100%', backgroundPosition: `${(50 + L.x * 100).toFixed(0)}% 50%` };
};
