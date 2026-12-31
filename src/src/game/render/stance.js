// How a car sits at speed. Away from the line the nose may come up and a crest may let the springs out, that is the drama of it. The faster it goes the harder the air holds it down: by 200 km/h
// hardly anything of either is left, the whole of it lies a little lower than at rest and the nose a touch lower than the tail. Brakes and dips keep their say. For the eye only: test/stance.test.mjs
const FROM = 60 / 3.6, HELD = 190 / 3.6, SINK = 0.014, RAKE = 0.0035, LEAST = -0.075;
/** how much the air holds it: 0 up to 60 km/h, 1 from 190 on */
export const held = (V) => { const k = Math.max(0, Math.min(1, (Math.abs(V) - FROM) / (HELD - FROM))); return k * k * (3 - 2 * k); };
/** pitch in radians, nose up + */
export const pitchAt = (pitch, V) => { const k = held(V); return (pitch > 0 ? pitch * (1 - 0.88 * k) : pitch) - RAKE * k; };
/** heave in metres, up + */
export const heaveAt = (heave, V) => { const k = held(V); return Math.max(Math.min(heave, LEAST), (heave > 0 ? heave * (1 - 0.8 * k) : heave) - SINK * k); };
