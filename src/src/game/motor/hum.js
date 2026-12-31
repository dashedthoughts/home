// A machine in which nothing burns. No pushes, so no pipes: only tones, two of each and never quite the same, so that they beat; over them voices that open with the foot;
// a note that sinks when the foot comes off and the motor turns into a dynamo; and the air and the tyre, which no engine covers here. model.js hands over to it when a sheet has `hum` (specs.js).
// Pure like the model: numbers in, samples out. It follows the speed itself and not a gear, for there is none.
const PI2 = 2 * Math.PI, MAX = 40, HUM = 0, VOICE = 1, TURBINE = 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (x) => x * x * (3 - 2 * x);

export const LONG = 64;
export function createHum(sr, seed0 = 1) {
  // a tone is a point that turns on a circle: its sine and cosine, its angle for one sample, its level now and where that is going. They come in twos, and a two belongs to one of three choirs
  const S = new Float64Array(MAX), C = new Float64Array(MAX), by = new Float64Array(MAX), lv = new Float64Array(MAX), was = new Float64Array(MAX), of = new Uint8Array(MAX), sum = [0, 1, 2].map(() => new Float64Array(64)), outA = new Float64Array(64), outB = new Float64Array(64), hiss = new Float64Array(64), drift = new Float64Array(MAX), to = new Float64Array(MAX);
  let seed = seed0 | 0 || 1, n = 0, u = 0, open = 0, tone = 0, spin = 0, lift = 0, fall = 0, foot = 0, turn = 0, rough = 0, tick = 0, next = 0, stood = 0, hit = 0, hitPh = 0, brake = 0, push = 0, also = 0; const z = new Float64Array(16);
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  function reset() { for (const a of [by, lv, was, drift, to, z]) a.fill(0); for (let i = 0; i < MAX; i++) { const p = PI2 * rnd(); S[i] = Math.sin(p); C[i] = Math.cos(p); } u = open = tone = spin = lift = fall = foot = turn = rough = tick = next = hit = hitPh = brake = push = stood = also = 0; }
  /** two tones: Hz and level of each, and whose they are. They come in the same order every time, and glide */
  const see = (hz) => clamp((hz - 18) / 14, 0, 1) * clamp((sr * 0.42 - hz) / 800, 0, 1);
  function sing(f1, l1, f2, l2, who) { if (n + 1 >= MAX) return; by[n] = (PI2 * f1) / sr; by[n + 1] = (PI2 * f2) / sr; lv[n] += (l1 * see(f1) - lv[n]) * 0.08; lv[n + 1] += (l2 * see(f2) - lv[n + 1]) * 0.08; of[n] = who; n += 2; }
  /** all of them, N samples: each sample of a tone is made from the two before it, two tones side by side */
  function choirs(N) {
    for (const a of sum) a.fill(0, 0, N);
    for (let q = 0; q < n; q += 2) {
      const r = q + 1, a1 = lv[q], a2 = lv[r]; if (a1 < 1e-6 && a2 < 1e-6 && was[q] < 1e-6 && was[r] < 1e-6) continue;
      const out = sum[of[q]], w1 = by[q], w2 = by[r], c1 = Math.cos(w1), c2 = Math.cos(w2), s1 = Math.sin(w1), s2 = Math.sin(w2), k1 = 2 * c1, k2 = 2 * c2, d1 = (a1 - was[q]) / N, d2 = (a2 - was[r]) / N; let l1 = was[q], l2 = was[r], x1 = S[q], x2 = S[r], p1 = x1 * c1 - C[q] * s1, p2 = x2 * c2 - C[r] * s2;
      for (let i = 0; i < N; i++) { const y1 = k1 * x1 - p1, y2 = k2 * x2 - p2; p1 = x1; x1 = y1; p2 = x2; x2 = y2; l1 += d1; l2 += d2; out[i] += y1 * l1 + y2 * l2; }
      was[q] = a1; was[r] = a2; { const c = (x1 * c1 - p1) / s1, g = 1.5 - 0.5 * (x1 * x1 + c * c); S[q] = x1 * g; C[q] = c * g; } { const c = (x2 * c2 - p2) / s2, g = 1.5 - 0.5 * (x2 * x2 + c * c); S[r] = x2 * g; C[r] = c * g; }
    }
  }
  /** what a fixed throat lets through at this pitch: the voices sing the same vowel however high they climb */
  const vowel = (h, hz) => { let g = h.throat[3]; for (let i = 0; i < 3; i++) { const x = Math.log2(hz / h.throat[i]) * 2.6; g += Math.exp(-x * x); } return g; };
  /** the pitch it stands at for a share of its speed: up by whole steps of its inverter, each of them taken softly */
  const climb = (h, x) => { const p = h.rise * x ** 0.75; if (!h.step) return h.at * 2 ** p; const q = h.step[0] / 12, k = Math.floor(p / q), f = p / q - k; return h.at * 2 ** (q * (k + h.step[1] * f + (1 - h.step[1]) * smooth(clamp((f - 0.7) / 0.3, 0, 1)))); };

  /** the next N samples (LONG of them: what moves slowly is worked out once for all) into outA, outB. w = what is asked for: x 0..1 of its top speed, load, brake 0|1, boost 0|1, deep */
  function block(h, w, N) {
    const dt = N / sr, glide = (s) => 1 - Math.exp(-dt / s); n = 0; u = w.x; tone += (w.load - tone) * glide(w.load > tone ? 0.03 : 0.07); open += (w.load * (1 + 0.35 * w.boost) - open) * glide(w.load > open ? 0.16 : 0.24); brake += (w.brake - brake) * glide(0.05); push += (w.boost - push) * glide(0.12);
    const slow = 1 - 0.42 * w.deep, f = climb(h, u) * slow * (1 + 0.012 * push), go = Math.min(1, u * 9), beat = h.beat[0] + (h.beat[1] - h.beat[0]) * u;
    { const race = h.whine ? u * (0.75 + 0.25 * w.load) + 0.12 * w.load : 0; spin += (race - spin) * glide(race > spin ? h.whine?.[4] ?? 0.2 : 0.5); }
    // the growl: the two rotors pass each other so many times a turn
    turn += dt * f * h.growl[1]; if (turn > 1) turn -= Math.floor(turn); rough += (rnd() * 2 - 1 - rough) * glide(0.02); const gr = 1 + h.growl[0] * (0.35 + 0.65 * tone) * (0.8 * Math.sin(PI2 * turn) + 0.9 * rough);
    const loud = (0.5 + 0.5 * tone + 0.12 * push) * (0.68 + 0.32 * Math.min(1, u * 2.2));
    for (let k = 0; k < h.off.length; k++) { const l = (h.off[k] + (h.on[k] - h.off[k]) * tone) * loud * gr, hz = f * (k + 1); sing(hz, l, hz * h.other + beat * (1 + 0.37 * k), l * h.beat[2], HUM); }
    if ((also += ((w.second || 0) - also) * glide(0.6)) > 1e-4) { const l = 0.355 * also * (h.off[0] + (h.on[0] - h.off[0]) * tone) * loud; sing(f * 2, l, f * 2 * h.other + beat, l * h.beat[2], HUM); } // a second voice, an octave up and 9 dB under the first: the second lap of the race of light
    // the voices
    for (let k = 0; k < h.choir.length; k++) { const l0 = h.choir[k][1], hz = f * h.choir[k][0], l = l0 * vowel(h, hz) * open * (0.45 + 0.55 * u), i = n; for (let q = i; q < i + 2; q++) { to[q] += (rnd() * 2 - 1 - to[q]) * glide(0.3); drift[q] += (to[q] - drift[q]) * glide(0.25); } sing(hz * (1 - h.wide + 0.045 * drift[i]), l * (1 + 3 * drift[i]), hz * (1 + h.wide + 0.045 * drift[i + 1]), l * (1 + 3 * drift[i + 1]), VOICE); }
    // the turbine: it has weight, so it comes late and leaves late
    if (h.whine) { const [a, b, l0] = h.whine, hz = (a + b * spin) * slow, l = l0 * Math.min(1, spin * 3) * (0.3 + 0.7 * tone); sing(hz, l, hz * 1.0062 + 3, l * 0.7, TURBINE); z[8] += (2 * Math.sin(Math.PI * Math.min(0.2, hz / sr)) - z[8]) * 0.18; z[9] = l * h.whine[3]; }
    // foot off: the motor is a dynamo now, and its note sinks
    if (w.load > 0.5) foot = 1; if (w.load < 0.16) { if (foot) { foot = 0; fall = 0; } fall += dt; } lift += ((w.load < 0.16 && u > 0.03 ? Math.min(1, 0.25 + 1.6 * u) * (0.75 + 0.45 * brake) : 0) - lift) * glide(w.load < 0.16 ? 0.09 : 0.06);
    { const [from, end, s, l0] = h.lift, hz = f * (end + (from - end) * Math.exp(-fall / s)), l = l0 * lift * (0.55 + 0.45 * Math.exp(-fall / (s * 2.5))); sing(hz, l, hz + beat * 1.6 + 0.7, l * 0.45, VOICE); sing(hz * 2, l * 0.28, hz * 0.5, l * 0.4, VOICE); }
    // from a standstill with all it has: something heavy takes up its slack
    if (w.V < 0.3) stood = Math.min(1, stood + dt * 3); else if (w.V > 3) stood = 0; if (h.thud && stood > 0.6 && w.load > 0.6 && w.V > 0.3) { stood = 0; hit = 1; hitPh = 0; }
    choirs(N);
    // air, tyre, the turbine's breath, the pawl of the brake, and the blow
    const [wind, tyre] = h.air, kw = 1 - Math.exp((-PI2 * (260 + 900 * u)) / sr), aw = wind * u * u, at = tyre * Math.sqrt(u) * go, ft = 2 * Math.sin((Math.PI * 210) / sr), fw = z[8], lw = z[9], rk = h.ratchet, ra = rk ? 2 * Math.sin((Math.PI * rk[2]) / sr) : 0, rb = rk ? 2 * Math.sin((Math.PI * rk[2] * 2.37) / sr) : 0, die = rk ? Math.exp(-1 / (0.0045 * sr)) : 0;
    if (rk && brake > 0.05 && u > 0.015) { next -= dt * (rk[0] + rk[1] * u); if (next <= 0) { next += 1; tick = brake * (0.75 + 0.5 * rnd()) * Math.min(1, 0.35 + 2 * u); } } const kh = h.thud ? Math.exp(-1 / (h.thud[2] * 0.001 * sr)) : 0;
    const sa = sum[0], sb = sum[1], sc = sum[2], e0 = h.seat[0], e1 = h.seat[1], e2 = h.seat[2], e3 = h.seat[3];
    { let q = seed, a0 = z[0], a1 = z[1], t0 = z[2], t1 = z[3]; for (let i = 0; i < N; i++) { q = (Math.imul(q, 1664525) + 1013904223) | 0; const no = q * 4.656612873e-10; hiss[i] = no; a0 += kw * (no - a0); a1 += kw * (a0 - a1); t0 += ft * t1; t1 += ft * (no - t0 - 0.9 * t1); const a = a1 * aw + t1 * at; outA[i] = a + sa[i] + sb[i] + sc[i]; outB[i] = a * e3 + sa[i] * e0 + sb[i] * e1 + sc[i] * e2; } seed = q; z[0] = a0; z[1] = a1; z[2] = t0; z[3] = t1; }
    if (lw > 1e-6) { let a = z[4], b = z[5]; for (let i = 0; i < N; i++) { a += fw * b; b += fw * (hiss[i] - a - 0.14 * b); const y = b * lw; outA[i] += y; outB[i] += y * e2; } z[4] = a; z[5] = b; }
    if (tick > 1e-7 || Math.abs(z[11]) + Math.abs(z[13]) > 1e-7) for (let i = 0; i < N; i++) { tick *= die; z[14] += 0.25 * (tick - z[14]); const e = z[14] * (0.6 + 0.8 * hiss[i]); z[10] += ra * z[11]; z[11] += ra * (e - z[10] - 0.16 * z[11]); z[12] += rb * z[13]; z[13] += rb * (e - z[12] - 0.2 * z[13]); const y = (z[11] + 0.6 * z[13]) * rk[3]; outA[i] += y; outB[i] += y * 0.9; }
    if (hit > 1e-4 || z[15] > 1e-6) for (let i = 0; i < N; i++) { hitPh += (h.thud[0] * (0.6 + 0.9 * hit)) / sr; hit *= kh; z[15] += 0.004 * (hit - z[15]); const y = (Math.sin(PI2 * hitPh) + 0.35 * Math.sin(PI2 * hitPh * 2.3) + 0.5 * hit * hiss[i]) * z[15] * h.thud[1]; outA[i] += y; outB[i] += y * 1.15; } else z[15] = 0;
  }
  return { reset, block, outA, outB, look: () => ({ x: u, open, lift, spin, hit, tick }) };
}
