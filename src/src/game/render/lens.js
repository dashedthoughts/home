// How far back, how low and how wide the lens is at a speed. Pure sums, so that a test can hold them (test/feel.test.mjs).
// The cars reach 355 to 420 km/h. Everything here keeps growing up to there: 400 has to look faster than 300.
export const FLAT = 420 / 3.6; // m/s, as fast as the fastest of them goes
const part = (V) => Math.min(1.1, Math.abs(V) / FLAT);

/** the lens behind the car. It opens with speed, so it also moves in: a wide lens makes what is in front of it small, and a car the size of a stamp is not being driven by anybody */
export function behind(V, bike) { const q = part(V); return { fov: 56 + 24 * q ** 1.25, dist: bike ? 4.9 - 0.3 * q : 6.1 - 0.5 * q, h: bike ? 2.15 - 0.4 * q : 2.05 - 0.45 * q }; }
/** the lens in the driver's head: less of it, or the cabin runs away from you */
export const seatFov = (V) => 57 + 13 * part(V) ** 1.25;
/** how far down the road it looks to see which way it goes, metres: three quarters of a second and a bit */
export const sight = (V) => 8 + Math.abs(V) * 0.75;
/** a fine shake that starts at a speed and grows to the last km/h */
export const shiver = (V, from) => Math.max(0, Math.min(1.8, Math.abs(V) / 68) - from) * 0.012;
