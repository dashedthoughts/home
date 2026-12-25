// How many points the picture is drawn with.
export const QUALITY = {
  low: { name: 'LOW', pixels: 0.42e6, dot: 5, traffic: 0.5 },
  balanced: { name: 'BALANCED', pixels: 0.85e6, dot: 6, traffic: 1 },
  high: { name: 'HIGH', pixels: 1.3e6, dot: 6.5, traffic: 1 },
};
export const PHONE_MOST = 1.0e6; // a phone gets warm: about 1.7 points to each of its own on a 390 x 844 screen
export const MOST = 3.7e6; // a whole 2560 x 1440 screen
/** how many points a step starts with. High chosen by hand is never less than Auto */
export const points = (q, auto, rich, phone) => (rich && (auto || q === 'high') ? MOST : q === 'high' && !phone ? 2.1e6 : QUALITY[q].pixels);
/** drawn points to one CSS pixel, never more than the screen has and never more than 2 */
export const ratioFor = (w, h, dpr, most) => Math.max(0.4, Math.min(dpr, 2, Math.sqrt(most / Math.max(1, w * h))));
