// Time of day: hour (0..24) -> sky, fog and light settings. Pure.
// The colour script of the street: a clean blue noon with tall white cloud, a low orange sun under violet at dusk,
// a red band that dies into blue-green, and a night that is deep blue, never black, so the lamps have something to glow against.
const row = (h, zenith, mid, horizon, anti, glow, fog, skyAmb, dirCol, blockGain, emGain, night, stars, exposure, cloudLit, cloudShade) =>
  ({ h, zenith, mid, horizon, anti, glow, fog, skyAmb, dirCol, blockGain, emGain, night, stars, exposure, cloudLit, cloudShade });
const NIGHT = ['#040a1e', '#0a1a36', '#143646', '#0c1832', '#2c1a34', '#0a1426', [0.03, 0.045, 0.09], [0.07, 0.1, 0.17], 2.1, 2.3, 1, 1, 1.14, '#2e4064', '#0b1326'];
const K = [
  row(0, ...NIGHT),
  row(4.6, '#07102a', '#122442', '#1e3c50', '#101c38', '#3a2440', '#121c30', [0.045, 0.06, 0.11], [0.08, 0.11, 0.18], 1.9, 2.1, 1, 0.9, 1.12, '#34466a', '#0e1830'),
  row(5.6, '#2c4478', '#b08898', '#ffb080', '#6a6a94', '#4a2a3a', '#6e6884', [0.25, 0.27, 0.36], [1.0, 0.6, 0.42], 1.0, 1.5, 0.45, 0.2, 1.05, '#ffc4a0', '#5a5a80'),
  row(7, '#3a78c8', '#8fbbe6', '#d6e2ea', '#c2d6ea', '#000000', '#a9bdd0', [0.5, 0.56, 0.68], [1.3, 1.14, 0.95], 0.4, 1.0, 0, 0, 1, '#fff6ea', '#9fb2cc'),
  row(12, '#2a68c4', '#6aa6e2', '#c4dcee', '#b8d4ec', '#000000', '#b0c6dc', [0.52, 0.6, 0.76], [1.5, 1.36, 1.16], 0.35, 1.0, 0, 0, 0.95, '#ffffff', '#a2b6d4'),
  row(16.5, '#3566b8', '#8fb0d0', '#f8d49a', '#b8c0d8', '#000000', '#c4b4a0', [0.2, 0.27, 0.5], [2.0, 1.2, 0.58], 0.5, 1.0, 0.05, 0, 0.97, '#fff0d0', '#8a94b8'),
  row(17.7, '#27407e', '#8f5f8e', '#ff8a3a', '#58507e', '#5a2a20', '#96686a', [0.1, 0.135, 0.33], [2.3, 0.9, 0.3], 1.1, 1.6, 0.3, 0, 1.0, '#ffb070', '#5a4a78'),
  row(18.6, '#142052', '#4a3c7c', '#e0603c', '#2a2c58', '#7a3a4a', '#3a3862', [0.1, 0.12, 0.26], [0.3, 0.26, 0.42], 1.6, 1.9, 0.7, 0.3, 1.1, '#e07a5a', '#2c2a54'),
  row(19.4, '#0a1436', '#162a50', '#4a3458', '#101c3c', '#5a2a48', '#1a2040', [0.05, 0.065, 0.14], [0.1, 0.13, 0.22], 1.9, 2.2, 0.9, 0.7, 1.12, '#4a4470', '#10162e'),
  row(20.5, '#050c22', '#0c1e3a', '#163848', '#0d1a34', '#42223a', '#0d182a', [0.032, 0.048, 0.095], [0.07, 0.1, 0.17], 2.1, 2.3, 1, 1, 1.14, '#30426a', '#0c1428'),
  row(24, ...NIGHT),
];
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); };
const COLS = ['zenith', 'mid', 'horizon', 'anti', 'glow', 'fog', 'cloudLit', 'cloudShade'], VECS = ['skyAmb', 'dirCol'], NUMS = ['blockGain', 'emGain', 'night', 'stars', 'exposure'];
const KK = K.map((k) => { const o = { ...k }; for (const c of COLS) o[c] = hex(k[c]); return o; });
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function envAt(hour) {
  hour = ((hour % 24) + 24) % 24;
  let i = 0; while (i < KK.length - 2 && KK[i + 1].h <= hour) i++;
  const a = KK[i], b = KK[i + 1];
  let t = (hour - a.h) / (b.h - a.h); t = t * t * (3 - 2 * t);
  const out = {};
  for (const c of COLS) out[c] = lerp3(a[c], b[c], t);
  for (const c of VECS) out[c] = lerp3(a[c], b[c], t);
  for (const c of NUMS) out[c] = lerp(a[c], b[c], t);
  // sun path: rises east (+x) at 6, sets west (behind the shrine) at about 18:20, leaning south (+z)
  const sa = (hour - 6) / 12.4 * Math.PI;
  // it leans south at noon and swings round to set straight down the shopping street, so the last light runs along it
  const up = Math.max(0, Math.sin(sa)), sun = [Math.cos(sa), Math.sin(sa), 0.07 + 0.42 * up * up];
  const sl = Math.hypot(...sun); out.sunDir = sun.map((v) => v / sl);
  const moon = [-0.45, 0.62, 0.64]; const ml = Math.hypot(...moon); out.moonDir = moon.map((v) => v / ml);
  out.sunVis = Math.max(0, Math.min(1, out.sunDir[1] * 6 + 0.3));
  // the directional light follows the sun by day and the moon by night
  // one hands over to the other in the dark: both are faded out where they change places, so nothing jumps
  const DUSK = 0.04, y = out.sunDir[1], byDay = y > DUSK, k0 = Math.min(1, Math.abs(y - DUSK) / (byDay ? 0.12 : 0.16)), k = k0 * k0 * (3 - 2 * k0);
  out.lightDir = byDay ? out.sunDir : out.moonDir;
  out.dirCol = out.dirCol.map((v) => v * k);
  out.byDay = byDay;
  return out;
}
