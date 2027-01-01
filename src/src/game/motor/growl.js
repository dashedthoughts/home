// THE MACHINE OF THE RACE OF LIGHT: a heavy electric turbine, and nothing in it that could be taken for a note. Two pairs of low tones that never hold still, all of them below 160 Hz, and over them the teeth of the rotor:
// noise that is let through and held back as often as the rotor turns. Noise that is chopped has a beat and no line, so it growls and does not sing. The same way in and out as hum.js; model.js hands over to it when a sheet says `growls`.
import { LONG } from './hum.js';
const PI2 = 2 * Math.PI, OF = [1, 1.031, 1.985, 2.03], clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Hz of the rotor for a share of the top speed */
export const rotor = (h, x) => h.at * 2 ** (h.rise * clamp(x, 0, 1) ** 0.75);
/** THE HUM, over the growl: two soft tones a little apart that lean on each other, and their octave, so that a small speaker has it too. Hz at rest and how many octaves it climbs to the top, the octave's share, beats a second. It rises with the speed, comes up with the throttle and swells while the cell burns */
export const PURR = { at: 104, rise: 0.85, over: 0.34, beat: 1.3, foot: 0.45, burn: 0.7 };
export function createGrowl(sr, seed0 = 1) {
  const outA = new Float64Array(LONG), outB = new Float64Array(LONG), ph = new Float64Array(4), off = new Float64Array(4), to = new Float64Array(4), lv = new Float64Array(4), z = new Float64Array(6);
  let seed = seed0 | 0 || 1, tone = 0, push = 0, u = 0, turn = 0, slow = 0, rough = 0, heave = 0, grit = 0, f0 = 0, air = 0, hp = 0, hq = 0, hl = 0, hf = 0, full = 1, p0 = 0, p1 = 0, pl = 0, pf = 0;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  function reset() { for (const a of [off, to, lv, z]) a.fill(0); for (let i = 0; i < 4; i++) ph[i] = rnd(); tone = push = u = turn = slow = rough = heave = grit = f0 = air = hp = hq = hl = hf = p0 = p1 = pl = pf = 0; full = 1; }
  /** the next N samples. w = what is asked for: x 0..1 of its top speed, load, boost 0|1, deep, tank 0..1: how much is left to burn. While it burns a low hum lies under the rest, two tones that rub against each other, and it sinks as the tank runs out */
  function block(h, w, N) {
    const dt = N / sr, glide = (s) => 1 - Math.exp(-dt / s); u = w.x; tone += (w.load - tone) * glide(w.load > tone ? 0.09 : 0.2); push += (w.boost - push) * glide(w.boost > push ? 0.14 : 0.35);
    const f = rotor(h, u) * (1 - 0.35 * w.deep) * (1 + 0.02 * push), was = f0 || f, open = clamp(0.6 * tone + 0.4 * u, 0, 1); f0 = f;
    rough += (rnd() * 2 - 1 - rough) * glide(0.03); heave += dt * (0.23 + 0.2 * u); if (heave > 1) heave -= 1; const breath = 1 + h.breath * Math.sin(PI2 * heave) + 1.1 * rough;
    const loud = (0.5 + 0.5 * tone + 0.03 * push) * (0.72 + 0.28 * Math.min(1, u * 2)) * breath, body = h.body, by = [0, 0, 0, 0], d = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) { to[i] += (rnd() * 2 - 1 - to[i]) * glide(0.12); off[i] += (to[i] - off[i]) * glide(0.1); by[i] = (f * OF[i] * (1 + 0.16 * clamp(off[i], -0.12, 0.12))) / sr; d[i] = (body[i] * loud * (1 + 1.6 * off[i]) - lv[i]) / N; }
    full += ((w.tank ?? 1) - full) * glide(0.08); const hw = hf || (52 + 44 * full) / sr, dh = ((52 + 44 * full) / sr - hw) / N, hg = 0.34 * push * (0.6 + 0.4 * full), dl = (hg - hl) / N; hf = hw + dh * N;
    const pw = (PURR.at * 2 ** (PURR.rise * clamp(u, 0, 1) ** 0.8) * (1 - 0.3 * w.deep) * (1 + 0.05 * push + 0.015 * tone)), ps = pf || pw, pg = (h.purr || 0) * (1 - PURR.foot + PURR.foot * tone) * (0.35 + 0.65 * Math.min(1, u * 3)) * (1 + PURR.burn * push), pd = (pg - pl) / N; pf = pw;
    // the teeth: how high they reach and how hard they bite
    const k1 = 1 - Math.exp((-PI2 * (h.teeth[0] + h.teeth[1] * open + h.teeth[2] * push)) / sr), k0 = 1 - Math.exp((-PI2 * 95) / sr), ka = 1 - Math.exp((-PI2 * 1500) / sr), g1 = h.teeth[3] * loud * (0.55 + 0.45 * open + 0.12 * push), dg = (g1 - grit) / N, a1 = h.air * push * (0.4 + 0.6 * u), da = (a1 - air) / N;
    for (let i = 0; i < N; i++) {
      let low = 0; for (let k = 0; k < 4; k++) { ph[k] += by[k]; if (ph[k] > 1) ph[k] -= 1; lv[k] += d[k]; low += Math.sin(PI2 * ph[k]) * lv[k]; }
      if (hl > 1e-5 || dl > 0) { const f = hw + dh * i; hl += dl; hp += f; if (hp > 1) hp -= 1; hq += f * 1.07; if (hq > 1) hq -= 1; low += (Math.sin(PI2 * hp) + 0.7 * Math.sin(PI2 * hq)) * hl; }
      if (pl > 1e-5 || pd > 0) { const f = (ps + ((pw - ps) * i) / N) / sr; pl += pd; p0 += f; if (p0 > 1) p0 -= 1; p1 += f + PURR.beat / sr; if (p1 > 1) p1 -= 1; low += (Math.sin(PI2 * p0) + 0.7 * Math.sin(PI2 * p1) + PURR.over * Math.sin(PI2 * 2 * p0)) * pl; }
      turn += (was + ((f - was) * i) / N) / sr; if (turn > 1) turn -= 1; slow += (0.271 * f) / sr; if (slow > 1) slow -= 1; const c = 0.5 + 0.5 * Math.sin(PI2 * turn), bite = (0.16 + 1.5 * c * c * c) * (0.8 + 0.35 * Math.sin(PI2 * slow));
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0; const no = seed * 4.656612873e-10; z[0] += k1 * (no - z[0]); z[1] += k1 * (z[0] - z[1]); z[2] += k0 * (z[1] - z[2]); z[3] += ka * (no - z[3]); z[4] += ka * (z[3] - z[4]); grit += dg; air += da;
      const g = (z[1] - z[2]) * bite * grit, y = low + g + z[4] * air; outA[i] = y; outB[i] = y + 0.15 * low;
    }
  }
  return { reset, block, outA, outB, look: () => ({ x: u, tone, push, hz: f0 }) };
}
/** a machine waking up, as one short piece: it turns over out of nothing, growls once and settles. For the row at the start */
export function waking(sr, sheet, sec = 1.5) {
  const g = createGrowl(sr, 7), out = new Float32Array(Math.floor((sec * sr) / LONG) * LONG), w = { x: 0, load: 0, boost: 0, deep: 0 }; g.reset(); let peak = 0;
  for (let i = 0; i < out.length; i += LONG) { const t = i / sr, up = Math.min(1, t / 0.32) ** 2, down = Math.exp(-Math.max(0, t - 0.4) / 0.3), end = Math.min(1, (sec - t) / 0.25); w.load = up * down; w.x = 0.55 * up * down; g.block(sheet.hum, w, LONG); for (let k = 0; k < LONG; k++) { out[i + k] = g.outA[k] * Math.min(1, t / 0.12) * end; peak = Math.max(peak, Math.abs(out[i + k])); } }
  for (let i = 0; i < out.length; i++) out[i] /= peak || 1; return out;
}
