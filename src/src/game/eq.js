/**
 * Bars for music the page cannot hear. YouTube's player lets nobody listen in, so with one of its songs on, the screen in the car keeps a beat of
 * its own, as the strip on the page does: a kick in the low bars, a clap in the middle, quick hats on top. It is a picture of music, not a
 * measurement. out = the bars, 0..1, low notes first. t = seconds. bpm = the beat
 */
export function dance(out, t, bpm = 116) {
  const n = out.length, beat = (t * bpm) / 60, hit = (x, k) => Math.exp(-(x - Math.floor(x)) * k), kick = hit(beat, 4.2), clap = hit(beat / 2 + 0.5, 6), hat = hit(beat * 2 + 0.5, 3.4), swell = 0.82 + 0.18 * Math.sin(beat * 0.196);
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), low = Math.max(0, 1 - f * 3.2), mid = Math.max(0, 1 - Math.abs(f - 0.45) * 3), top = Math.max(0, (f - 0.55) / 0.45);
    const own = 0.5 + 0.3 * Math.sin(t * (2.3 + (i % 5) * 0.9) + i * 1.9) + 0.2 * Math.sin(t * (5.1 + (i % 3) * 1.7) + i * 4.1); // every bar has a little life of its own
    out[i] = Math.max(0.04, Math.min(1, swell * (0.12 + 0.34 * own + 0.62 * low * kick + mid * (0.3 * clap + 0.16 * own) + 0.34 * top * hat)));
  }
  return out;
}
