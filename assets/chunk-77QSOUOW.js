import{a as tt,b as j,c as kt,d as et,e as ot,f as nt,g as at,h as st,i as rt,j as it,k as bt,l as Mt,m as L,n as Yt,o as vt}from"./chunk-JU6J3XQO.js";import{i as mt,j as gt}from"./chunk-I5AKMFPR.js";import{a as Ut,b as wt}from"./chunk-BY3AMQQ6.js";import{b as Q,c as I}from"./chunk-TMUNWG64.js";I();var r=Q(Ut(),1);var At=`// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
//  \u091B\u0924 \xB7 chhat.js                                       @dashedthoughts
//  One year on the terrace of an old town house, on a 24 second loop.
//  Each dot is one cell of a 96 \xD7 104 grid, coloured by the code below.
//  Nothing here is random: a given moment of the year always looks the
//  same, so the loop can be paused, scrubbed and filmed frame by frame.
//  Until you reach in: what your hands do is kept in \`you\`, at the end.
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550

export const W = 96;
export const H = 104;
export const YEAR = 24; // seconds: two to a month, April round to March
export const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep',
  'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];

// \u2500\u2500 where everything stands, in dots \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
const EYE = 50;        // eye level: on tiptoe, chin on the wall
const COPING = 57;     // the top of the parapet, still warm at night
const FOOT = 71;       // where the parapet meets the floor
const POLES = [20, 57]; // the clothesline: two pipes set in cement
const POLE_TOP = 34;
const POLE_FOOT = 84;
const TANK = { x0: 70, x1: 93, cap: 45, lid: 47, rim: 51, base: 70, foot: 86 };
const TEMPLE = 64;     // the shikhara two lanes over
const TOWER = 42;      // the mobile tower that went up one summer

// what each dot belongs to (the fog and the lamps like to know)
const SKY = 0, FAR = 1, NEAR = 2, LEAF = 3, WALL = 4, GROUND = 5;
const WATER = 6, PLASTIC = 7, CLOTH = 8, FIRE = 9;

const img = new Float32Array(W * H * 3);   // the colour you see
const alb = new Float32Array(W * H * 3);   // the colour things really are
const far = new Float32Array(W * H);       // 0 at your feet, 1 the sky
const kind = new Uint8Array(W * H);
const leafMap = new Float32Array(W * H);   // the tree's outline, for shade
const linePlane = new Float32Array(W * H); // poles, rope and laundry
const tankPlane = new Float32Array(W * H); // the tank's outline
const scratch = new Float32Array(W * 3);

// \u2500\u2500 small maths \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
const TAU = Math.PI * 2;
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const between = (a, b, v) => ease((v - a) / (b - a));
const bump = (a, b, c, d, v) => between(a, b, v) * (1 - between(c, d, v));
// a wave that turns n whole times a year, so the loop always closes
const wave = (t, n, phase = 0) => Math.sin(TAU * (n * t / YEAR + phase));
const hex = (s) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16) / 255);
const into = (out, a, b, u) => {
  out[0] = mix(a[0], b[0], u); out[1] = mix(a[1], b[1], u); out[2] = mix(a[2], b[2], u);
  return out;
};

function hash(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x3c6ef372);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function noise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = ease(x - xi), v = ease(y - yi);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s = 0) => 0.55 * noise(x, y, s) + 0.3 * noise(x * 2, y * 2, s + 1)
  + 0.15 * noise(x * 4, y * 4, s + 2);

// \u2500\u2500 the year, as dials that turn \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Each dial is a list of [second, value]; between them the value eases.
// April is second 0, so the monsoon breaks at 6 and Diwali falls near 15.
const DIALS = {
  summer:  [[0, 1], [4.8, 1], [6.2, 0], [21.8, 0], [23.6, 1]],
  monsoon: [[4.8, 0], [6.2, 1], [11.2, 1], [12.6, 0]],
  diwali:  [[11.2, 0], [12.6, 1], [16.6, 1], [17.8, 0]],
  winter:  [[16.6, 0], [17.8, 1], [21.8, 1], [23.6, 0]],
  heat:    [[0, 0.55], [2.6, 1], [4.6, 1], [6, 0], [22.4, 0], [23.8, 0.4]],
  cloud:   [[4.6, 0], [6.8, 1], [10.6, 0.92], [11.9, 0.3], [12.9, 0]],
  rain:    [[6.9, 0], [7.6, 0.9], [9.3, 1], [9.9, 0.4], [10.5, 0.85], [11, 0.7], [11.5, 0]],
  wet:     [[6.2, 0], [7.6, 1], [11.5, 1], [13.4, 0]],
  puddle:  [[7.3, 0], [8.8, 1], [11.3, 1], [12.9, 0]],
  dusk:    [[11.4, 0], [12.9, 1], [16.3, 1], [17.8, 0]],
  fog:     [[16.7, 0], [17.9, 1], [18.9, 0.85], [20.2, 0.1], [21.2, 0]],
  leaf:    [[0, 1], [8, 1.05], [14, 1], [17, 0.9], [19.5, 0.68], [21.6, 0.7], [23.3, 0.93]],
  dust:    [[15.5, 0], [18.5, 1], [21.4, 1], [23, 0]],
  flush:   [[0, 0.25], [2, 0], [20.4, 0], [22, 1], [23.5, 0.7]],
  blossom: [[0, 0], [20.2, 0], [21.4, 1], [23.2, 0.7], [23.9, 0.1]],
  fruit:   [[0, 0.3], [2.5, 0.7], [4.5, 1], [5.6, 1], [6.3, 0], [23.3, 0], [23.9, 0.2]],
  ripe:    [[0, 0], [0.5, 0], [3, 0.35], [5.2, 1], [6.2, 1], [6.3, 0]],
  wind:    [[0, 0.5], [5.4, 0.6], [6.2, 0.8], [6.55, 1.7], [6.9, 1], [11, 0.85], [12.6, 0.3], [17, 0.15], [18.8, 0.6],
    [21.6, 0.5], [23, 0.5]],
  washing: [[0, 1], [5.2, 1], [6.1, 0], [22.6, 0], [23.4, 1]],
  gamchha: [[7, 0], [7.6, 1], [11.6, 1], [12.2, 0]],
  toran:   [[12.2, 0], [12.9, 1], [16.6, 1], [17.2, 0]],
  quilt:   [[17.3, 0], [18, 1], [21.3, 1], [22, 0]],
  chai:    [[17.4, 0], [17.8, 1], [20.6, 1], [21.3, 0]],
  pigeons: [[0, 1], [7.2, 1], [7.3, 0], [21.3, 0], [21.4, 1]],
  litter:  [[0, 0.1], [2, 0], [17.5, 0], [19.5, 0.6], [22, 1], [23.4, 0.5]],
  chillies: [[0, 1], [4.9, 1], [5.7, 0], [22.6, 0], [23.4, 1]],
  charpai: [[17.4, 0], [18, 1], [21.4, 1], [22, 0]],
  rangoli: [[12.1, 0], [12.6, 1], [16.8, 1], [17.4, 0]],
};

function dial(keys, t) {
  const n = keys.length;
  let a = keys[n - 1], ta = a[0] - YEAR, b = keys[0], tb = b[0];
  for (let k = 0; k < n; k++) {
    if (keys[k][0] <= t) {
      a = keys[k]; ta = a[0];
      b = keys[(k + 1) % n]; tb = b[0] + (k + 1 === n ? YEAR : 0);
    }
  }
  return mix(a[1], b[1], ease((t - ta) / (tb - ta)));
}

// Four looks, one per season; each frame is a blend of them.
//               summer      monsoon     diwali      winter
const LOOKS = {
  skyTop:     ['#5f97c4', '#0c2630', '#0a0b2e', '#9fb0bf'],
  skyMid:     ['#d8c79c', '#2f5d63', '#1d2263', '#cdd2d2'],
  skyLow:     ['#f2bf78', '#86a0a0', '#3d3a78', '#ebe1cf'],
  sunColour:  ['#ffd49a', '#c9d6d2', '#ffb070', '#f8d6a4'],
  sunPower:   [1.0, 0.16, 0, 0.8],
  ambColour:  ['#9eaac2', '#8ea6a6', '#4a5296', '#c3c6cf'],
  ambPower:   [0.46, 0.7, 0.42, 0.66],
  haze:       ['#e9c58c', '#3e6a6a', '#2c2560', '#e3ded4'],
  cloudLit:   ['#fff0d6', '#9aabab', '#d08aa0', '#f6f1e8'],
  cloudDark:  ['#e8e6de', '#192226', '#1d1846', '#cfd0cd'],
  highCloud:  [0.45, 0.55, 0.3, 0.3],
};

const SEASONS = ['summer', 'monsoon', 'diwali', 'winter'];
for (const k in LOOKS) LOOKS[k] = LOOKS[k].map((v) => (typeof v === 'string' ? hex(v) : v));

// what the light is doing this frame, shared by every surface
const L = { amb: [0, 0, 0], sun: [0, 0, 0], up: 1, front: 0.4, sv: [0, 0.1], power: 1, bounce: 0 };

function theYear(t) {
  t = ((t % YEAR) + YEAR) % YEAR;
  const Y = { t, look: {} };
  for (const k in DIALS) Y[k] = dial(DIALS[k], t);
  const w = [Y.summer, Y.monsoon, Y.diwali, Y.winter];
  for (const k in LOOKS) {
    const v = LOOKS[k];
    Y.look[k] = Array.isArray(v[0])
      ? [0, 1, 2].map((c) => w[0] * v[0][c] + w[1] * v[1][c] + w[2] * v[2][c] + w[3] * v[3][c])
      : w[0] * v[0] + w[1] * v[1] + w[2] * v[2] + w[3] * v[3];
  }

  // the sun: high and white over the temple in May, a pale coin in January
  const share = Y.winter / Math.max(1e-3, Y.summer + Y.winter);
  const ts = t > 20 ? t - YEAR : t;
  const us = clamp((ts + 1.6) / 7.6), uw = clamp((t - 17.2) / 6.4);
  Y.sunX = mix(mix(70, 114, us), mix(26, 60, uw), share);
  Y.sunY = mix(-6 - 8 * Math.sin(Math.PI * us), 50 - 28 * Math.sin(uw * Math.PI / 2), share);
  Y.glare = Y.summer * (0.75 + 0.25 * Y.heat);
  Y.disc = Y.winter * (1 - 0.55 * Y.fog);
  // light through the day: noon in summer, sun-breaks in the rains
  const breaks = 0.5 + 0.5 * wave(t, 5, 0.3);
  L.power = Y.look.sunPower * (1 - 0.88 * Y.cloud * (0.75 + 0.25 * breaks)) * (1 - 0.5 * Y.fog)
    * (1 - 0.6 * between(17, 18.2, t) * (1 - between(18.6, 20, t)));
  for (let c = 0; c < 3; c++) {
    // fog scatters the light: everything is lit softly from all sides
    L.amb[c] = Y.look.ambColour[c] * Y.look.ambPower + 0.12 * Y.fog;
    L.sun[c] = Y.look.sunColour[c] * L.power;
  }
  L.up = mix(0.95, 0.6, share);
  L.front = mix(0.42, 0.12, share);
  L.bounce = 0.22 * L.power * L.up;   // the hot floor throws light back up at the walls
  L.sv[0] = clamp((48 - Y.sunX) / W * 0.8, -0.45, 0.3);
  L.sv[1] = mix(0.28, 0.46, clamp((Y.sunY + 10) / 60));

  // the camera breathes: the rooftops drift a dot or so against the wall
  Y.drift = 0.8 * wave(t, 1, 0.15) + 0.25 * wave(t, 2, 0.4);
  Y.skyDrift = 1.6 * wave(t, 1, 0.15);
  Y.flash = lightningAt(t);

  Y.month = MONTHS[t >= 16 && t < 16.8 ? 7 : Math.floor(t / 2) % 12]; // Diwali stays in Nov
  let best = 0;
  for (let s = 1; s < 4; s++) if (w[s] > w[best]) best = s;
  Y.season = t > 21.4 && t < 23.6 ? 'spring' : SEASONS[best];
  return Y;
}

// \u2500\u2500 painting \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
const SHADE = 0.6; // how much a shadow takes away: the sky still lights what the sun cannot reach

// A surface is lit by the sky (ambient) and the sun, if it faces the sun
// and nothing stands in the way. Lamps add their light later on.
function surface(x, y, c, up, front, shade, k, d, a = 1) {
  if (x < 0 || x >= W || y < 0 || y >= H || a <= 0) return;
  const i = y * W + x, j = i * 3;
  const s = Math.max(0, up * L.up + front * L.front) * (1 - SHADE * shade) + front * L.bounce;
  for (let q = 0; q < 3; q++) {
    alb[j + q] = mix(alb[j + q], c[q], a);
    img[j + q] = mix(img[j + q], c[q] * (L.amb[q] + L.sun[q] * s), a);
  }
  if (a > 0.5) { kind[i] = k; far[i] = d; }
}

// lay a colour over a dot, as light (glow) or as paint (over)
function glow(x, y, c, k) {
  if (x < 0 || x >= W || y < 0 || y >= H || k <= 0) return;
  const j = (y * W + x) * 3;
  img[j] += c[0] * k; img[j + 1] += c[1] * k; img[j + 2] += c[2] * k;
}
function over(x, y, c, a) {
  if (x < 0 || x >= W || y < 0 || y >= H || a <= 0) return;
  const j = (y * W + x) * 3;
  img[j] = mix(img[j], c[0], a); img[j + 1] = mix(img[j + 1], c[1], a);
  img[j + 2] = mix(img[j + 2], c[2], a);
}
// a point between dots spreads over the four nearest, so it glides
function splat(x, y, c, k, fn = glow) {
  const x0 = Math.floor(x - 0.5), y0 = Math.floor(y - 0.5);
  const fx = x - 0.5 - x0, fy = y - 0.5 - y0;
  fn(x0, y0, c, k * (1 - fx) * (1 - fy)); fn(x0 + 1, y0, c, k * fx * (1 - fy));
  fn(x0, y0 + 1, c, k * (1 - fx) * fy); fn(x0 + 1, y0 + 1, c, k * fx * fy);
}
// small pictures drawn with letters; '.' is empty
function sprite(rows, x0, y0, colours, up = 0.3, front = 0.8, k = CLOTH, d = 0.35, a = 1) {
  for (let r = 0; r < rows.length; r++) {
    for (let q = 0; q < rows[r].length; q++) {
      const ch = rows[r][q];
      if (ch !== '.') surface(x0 + q, y0 + r, colours[ch], up, front, 0, k, d, a);
    }
  }
}

// \u2500\u2500 the sky \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
function sky(Y) {
  const { skyTop, skyMid, skyLow, sunColour } = Y.look;
  const c = [0, 0, 0];
  for (let y = 0; y < FOOT; y++) {
    const u = y / 54;
    if (u < 0.55) into(c, skyTop, skyMid, ease(u / 0.55));
    else into(c, skyMid, skyLow, ease((u - 0.55) / 0.45));
    for (let x = 0; x < W; x++) {
      const i = y * W + x, j = i * 3;
      let halo = 0, disc = 0;
      if (Y.glare + Y.disc > 0.005) {
        const d = Math.hypot(x - Y.sunX, y - Y.sunY);
        halo = Y.glare * 0.32 * Math.exp(-d / 26) + Y.disc * 0.2 * Math.exp(-d / 7);
        disc = Y.disc * clamp(2.6 - d) * 0.32;
      }
      const glowBand = Y.dusk * (1 - between(12.9, 15, Y.t)) * between(8, 54, y) * 0.75;
      img[j] = Math.min(0.85, c[0] + sunColour[0] * halo + glowBand * 0.9) + disc;
      img[j + 1] = Math.min(0.85, c[1] + sunColour[1] * halo + glowBand * 0.42) + disc * 0.97;
      img[j + 2] = Math.min(0.85, c[2] + sunColour[2] * halo + glowBand * 0.3) + disc * 0.9;
      // Diwali is the night of no moon at all, so the stars come out
      if (Y.dusk > 0.2 && y < 36 && hash(x, y, 7) > 0.982) {
        const tw = 0.55 + 0.45 * wave(Y.t, 9, hash(x, y, 8));
        glow(x, y, [0.75, 0.78, 1], 0.4 * Y.dusk * tw * (1 - y / 40));
      }
      alb[j] = alb[j + 1] = alb[j + 2] = 0;
      kind[i] = SKY; far[i] = 1;
    }
  }
}

// Two layers of cloud at two speeds. Near the end of the year the old
// sky dissolves into the new one, so March runs on into April.
function clouds(Y) {
  const { cloudLit, cloudDark, highCloud } = Y.look;
  const roll = clamp((Y.cloud * 150 - 10) / 40);
  const seam = between(22.2, 23.9, Y.t);
  const c = [0, 0, 0];
  const field = (x, y, speed, sc, sy, seed) => {
    const a = fbm((x - speed * Y.t) * sc, y * sy, seed);
    return seam > 0 ? mix(a, fbm((x - speed * (Y.t - YEAR)) * sc, y * sy, seed + 9), seam) : a;
  };
  for (let y = 0; y < COPING; y++) {
    for (let x = 0; x < W; x++) {
      const sx = x - Y.skyDrift + Y.drift;
      // high and thin, slow: mares' tails in summer, grey sheets in the rains
      const hi = field(sx, y, 0.45, 0.035, 0.16, 11);
      const ah = between(1 - highCloud * 0.55, 1.1 - highCloud * 0.4, hi + 0.15 - y / 140) * 0.5;
      // low and heavy, faster: the monsoon arrives from the left
      const reach = clamp((roll * 140 - x) / 34);
      const lo = field(sx, y, 1.4, 0.035, 0.085, 3) + 0.22 * (1 - y / 50);
      const cover = Y.cloud * reach;
      const al = between(1.02 - cover * 0.6, 1.25 - cover * 0.6, lo) * Math.min(1, cover * 1.6);
      if (ah + al < 0.01) continue;
      const below = field(sx, y + 3, 1.4, 0.035, 0.085, 3);
      const lit = clamp(0.3 + (lo - below) * 9 + (0.7 - lo) * 1.5 + (y - 25) / 60);
      into(c, cloudDark, cloudLit, lit);
      over(x, y, cloudLit, ah);
      over(x, y, c, al);
    }
  }
  if (Y.flash > 0) {
    // the lightning lights the clouds from inside, far off to the right
    for (let y = 0; y < 46; y++) {
      for (let x = 40; x < W; x++) {
        const k = Y.flash * Math.exp(-Math.hypot(x - 70, y - 14) / 22) * 0.3;
        glow(x, y, [0.55, 0.58, 0.72], k);
      }
    }
  }
}

// One storm in August: a soft far-off flash, a thin bolt, a second flicker.
function lightningAt(t) {
  const a = Math.exp(-(((t - 8.9) / 0.2) ** 2));
  const b = 0.4 * Math.exp(-(((t - 9.35) / 0.22) ** 2));
  return calm ? 0.35 * Math.exp(-(((t - 9) / 0.6) ** 2)) : a + b;
}
const BOLT = [];
for (let y = 6, x = 76; y < 47; y++) {
  x += (hash(y, 3) - 0.5) * 1.8 + 0.1;
  BOLT.push([x, y]);
}

function lightning(Y) {
  if (calm || Y.flash < 0.3) return;
  for (const [x, y] of BOLT) splat(x, y, [0.9, 0.9, 1], 0.7 * Y.flash);
}

// \u2500\u2500 things in the sky \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Far away over the old market, three small ones, spaced out.
const ROCKETS = [
  { at: 13.9, x: 52, y: 20, hue: hex('#ffcf73') },
  { at: 14.9, x: 82, y: 15, hue: hex('#ff8fc2') },
  { at: 15.9, x: 57, y: 26, hue: hex('#a6f5c0') },
];

function fireworks(Y) {
  let n = 0;
  for (const f of ROCKETS) {
    const age = Y.t - f.at;
    if (age < -1 || age > 2.2) continue;
    n++;
    if (age < 0) {
      // the climb: one spark and a short tail
      const u = 1 - (-age) ** 1.6;
      const y = mix(48, f.y, u);
      splat(f.x + 0.4 * Math.sin(age * 9), y, f.hue, 0.8);
      splat(f.x, y + 1.6, f.hue, 0.25);
      continue;
    }
    // the burst opens, droops, and falls as sparks
    const open = 1 - Math.exp(-age * 3);
    const fade = (1 - age / 2.2) ** 1.4;
    for (let k = 0; k < 16; k++) {
      const a = TAU * (k + hash(k, f.x)) / 16;
      const r = 7.5 * open * (0.6 + 0.5 * hash(k, f.x, 2));
      const x = f.x + Math.cos(a) * r;
      const y = f.y + Math.sin(a) * r * 0.85 + 1.8 * age * age;
      const twinkle = age > 1.1 ? 0.5 + 0.5 * Math.sin(age * 30 + k) : 1;
      splat(x, y, f.hue, 1.2 * fade * twinkle * open ** 1.5); // a young burst is faint, not a moon
      for (let q = 1; q < 3; q++) {
        splat(x - Math.cos(a) * q * 0.9, y - Math.sin(a) * q * 0.8 - q * 0.4 * age, f.hue, 0.3 * fade / q);
      }
    }
    if (age < 0.35) glow(Math.round(f.x), Math.round(f.y), f.hue, 0.7 * (1 - age / 0.35));
  }
  // an anaar on the green house's roof, before the rockets: a fountain of gold sparks
  const age = Y.t - 12.8;
  if (age > 0 && age < 1.4) {
    const fade = 1 - between(1, 1.4, age);
    for (let k = 0; k < 14; k++) {
      const life = (age * 2.2 + hash(k, 211)) % 1, a = -Math.PI / 2 + (hash(k, 212) - 0.5) * 0.9;
      const v = 7 * (0.7 + 0.3 * hash(k, 213));
      splat(51 + Math.cos(a) * v * life, 44 + Math.sin(a) * v * life + 6 * life * life, hex('#ffd27a'), 0.9 * fade * (1 - life));
    }
    n++;
  }
  return n;
}

// Birds: a cheel circling in the heat, egrets in the rain, crows going home.
const DARK_BIRD = hex('#2a2422');
const EGRET = hex('#f4f2ea');
const CROW = hex('#1e1c1c');

function birds(Y) {
  const t = Y.t;
  // the black kite (cheel) gliding across the April sky, forked tail and all
  const P = cheelAt(t);
  if (P) bird(CHEEL_SPRITE, P.x, P.y, CHEEL, Math.sin(t * 3) > 0.92 ? 1 : 0);
  // a line of egrets crossing the dark August sky, right to left
  flock(t, 8.1, 11.2, 7, EGRET, 100, -6, 8, 1);
  // crows flying home as the Diwali sky goes dark
  flock(t, 12.3, 14.6, 4, DARK_BIRD, -4, 100, 25, 0.9);
  // and in January, two crows over the fog
  flock(t, 19.4, 21.6, 2, CROW, 100, -6, 21, 1);
}

const WINGS = [['#...#', '.#.#.', '..#..'], ['.....', '##.##', '..#..']]; // wings up, wings down
const CHEEL_SPRITE = [['##...##', '.##.##.', '...#...', '..#.#..'], ['.......', '###.###', '...#...', '..#.#..']];
const CHEEL = hex('#3a2e28');

function cheelAt(t) {
  if (t < 0.2 || t > 4.6) return null;
  const u = (t - 0.2) / 4.4;
  return { x: mix(-8, 104, u), y: 11 + 2.5 * Math.sin(u * Math.PI * 1.5) };
}

function bird(frames, x, y, colour, f) {
  const rows = frames[f], x0 = Math.round(x - rows[0].length / 2), y0 = Math.round(y);
  for (let r = 0; r < rows.length; r++) {
    for (let q = 0; q < rows[r].length; q++) if (rows[r][q] === '#') over(x0 + q, y0 + r, colour, 1);
  }
}

function flock(t, t0, t1, n, colour, xa, xb, y0, k) {
  if (t < t0 || t > t1) return;
  const u = (t - t0) / (t1 - t0);
  for (let b = 0; b < n; b++) {
    const lag = b * 0.045;
    const x = mix(xa, xb, clamp(u - lag)) + b * 0.3;
    const y = y0 + (b % 3) * 1.4 + Math.sin(u * 3 + b);
    bird(WINGS, x, y, colour, Math.sin((t - t0) * 7 + b * 1.7) > 0 ? 0 : 1);
  }
}

// the cheel's shadow slides across the hot floor
function birdShadow(Y) {
  const P = cheelAt(Y.t);
  if (!P || L.sv[1] <= 0) return;
  const sx = P.x - L.sv[0] * 40, sy = 86 + (P.x / W) * 6;
  for (let y = Math.floor(sy - 1); y <= sy + 1; y++) {
    for (let x = Math.floor(sx - 3); x <= sx + 3; x++) {
      const i = y * W + x;
      if (x < 0 || x >= W || y >= H || kind[i] !== GROUND) continue;
      const k = clamp(1 - Math.hypot((x + 0.5 - sx) / 3.2, (y + 0.5 - sy) / 1.4));
      over(x, y, [0.25, 0.2, 0.17], 0.35 * k * Y.summer);
    }
  }
}

// \u2500\u2500 Sankranti: kites over every roof in town \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Each string runs down to someone on another roof (the first to us).
const KITES = [
  { x: 50, y: 18, size: 3.4, a: hex('#e63a4f'), b: hex('#f6d04d'), to: [33.5, 61], swoop: 19.6 },
  { x: 70, y: 11, size: 2.8, a: hex('#28a08f'), b: hex('#f3efe0'), to: [86, 47], swoop: 20.9 },
  { x: 83, y: 26, size: 3, a: hex('#6b35b8'), b: hex('#ff9d1c'), to: [63, 48], swoop: 0 },
  { x: 38, y: 29, size: 2.4, a: hex('#ef3f8c'), b: hex('#5cc8ec'), to: [5, 46], swoop: 18.9 },
];
const CUT = 2;          // the purple one: it loses the fight
const MANJA = hex('#59404d'), FIGHT_MANJA = hex('#b8325a');
const CUT_AT = 20.55;

const RATES = [5, 7, 8, 9]; // each kite bobs at its own slow pace (whole cycles a year)

// where a kite is while someone still holds it
function held(k, t) {
  const K = KITES[k];
  // ducking and swooping on the string, leaning with the breeze, never just sliding
  const sw = K.swoop ? Math.exp(-(((t - K.swoop) / 0.8) ** 2)) : 0;
  let x = K.x + wave(t, RATES[k], k * 0.21) + 1.5 * wave(t, 2, k * 0.3) + 2.5 * sw;
  let y = K.y + 0.8 * wave(t, RATES[k] + 1, k * 0.37) + 3.2 * sw;
  let tilt = 0.15 * wave(t, RATES[k] - 1, k * 0.13) + 0.5 * sw;
  if (k === CUT) {
    // the fight: it closes slowly on the green one, the strings cross and saw
    const close = between(19.3, 20.35, t);
    x = mix(x, 74 + 0.4 * (x - K.x), close); y = mix(y, 15 + 0.4 * (y - K.y), close);
    tilt += 0.25 * close * Math.sin(t * 5);
  }
  return { x, y, tilt };
}

function kitePose(k, Y) {
  const K = KITES[k], t = Y.t;
  const up = between(17.9 + k * 0.22, 19.4 + k * 0.22, t) * (1 - between(21.3, 23.1, t)); // let out slowly, reeled in slowly
  const age = t - CUT_AT;
  if (k === CUT && age > 0) {
    // cut loose: it rises a little on the breeze into open sky, turns, then sinks away
    const P = held(k, CUT_AT), e = ease(age / 0.4);
    return {
      x: P.x + (3.2 * age + 0.5 * age * age) * e,
      y: P.y + (-1.8 * age + 1.25 * age * age) * e,
      tilt: P.tilt + (0.9 * age + 0.4 * Math.sin(age * 2.2)) * e,
      up: 1 - between(2.3, 2.9, age), free: true,
    };
  }
  const P = held(k, t);
  return { x: mix(K.to[0], P.x, up), y: mix(K.to[1] - 2, P.y, up), tilt: P.tilt, up, free: false };
}

function kites(Y, cutOnly = false) {
  if (Y.t < 18 || Y.t > 23.6) return 0;
  let flying = 0;
  for (let k = 0; k < KITES.length; k++) {
    if (you && you.won[k]) continue; // you cut it: it flies off in yourKites()
    const P = kitePose(k, Y);
    if (P.up <= 0.02) continue;
    const front = P.free || k === 0;
    if (cutOnly && !front) continue;
    if (!cutOnly && P.free) continue;
    const K = KITES[k];
    flying++;
    const s = K.size * clamp(P.up * 1.4), hh = s * 1.15;
    // the string (manja, dyed and glassed): a long sag down to the hand that holds it.
    // Our own kite's string is drawn later, in front of the wall, down to the child's hand.
    if (!P.free && (k !== 0 || cutOnly)) {
      const [ax, ay] = K.to;
      const fight = (k === 1 || k === CUT) ? bump(19.6, 19.9, 20.45, 20.6, Y.t) : 0;
      const col = fight > 0 ? into([0, 0, 0], MANJA, FIGHT_MANJA, fight) : MANJA;
      for (let q = 0.03; q < 1; q += 0.018) {
        const sx = mix(P.x, ax, q), sy = mix(P.y + hh * 0.5, ay, q) + 5 * Math.sin(Math.PI * q) * q;
        splat(sx, sy, col, (0.5 + 0.25 * fight) * P.up, over);
      }
    } else if (P.free) {
      // the cut string trails behind it, slack
      for (let q = 0; q < 9; q++) {
        const sx = P.x - 0.6 * q + Math.sin(q * 0.9 + Y.t * 3) * 0.7, sy = P.y + hh + q * 0.85;
        splat(sx, sy, MANJA, 0.5 * (1 - q / 11) * P.up, over);
      }
    }
    // the moment of the cut: a small warm spark where the strings crossed
    if (k === CUT && cutOnly && Math.abs(Y.t - CUT_AT - 0.03) < 0.05) {
      const C = held(CUT, CUT_AT);
      for (const [dx, dy, s] of [[0, 0, 1.4], [1, 0, 0.5], [-1, 0, 0.5], [0, 1, 0.5], [0, -1, 0.5]]) {
        glow(Math.round(C.x + 1) + dx, Math.round(C.y + 4) + dy, hex('#ffd49a'), s);
      }
    }
    if (cutOnly && !P.free) continue; // our kite itself was drawn in the far pass
    paper(P.x, P.y, s, P.tilt, K.a, K.b, P.up);
  }
  return flying;
}

// the paper diamond, two colours split down the spine, a little tail
function paper(px, py, s, tilt, ca, cb, up) {
  const cs = Math.cos(tilt), sn = Math.sin(tilt);
  const hw = s, hh = s * 1.15, R = Math.ceil(hh + 2);
  for (let y = Math.floor(py - R); y <= py + R; y++) {
    for (let x = Math.floor(px - R); x <= px + R; x++) {
      const dx = x + 0.5 - px, dy = y + 0.5 - py;
      const lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs;
      const d = (Math.abs(lx) / hw + Math.abs(ly) / hh - 1) * Math.min(hw, hh);
      let a = clamp(0.6 - d);
      const tail = ly > hh - 0.3 && ly < hh + 1.6 && Math.abs(lx) < 0.25 + (ly - hh) * 0.5;
      if (tail) a = Math.max(a, 0.9);
      if (a <= 0) continue;
      const col = tail ? ca : Math.abs(lx) < 0.35 ? [0.25, 0.18, 0.12] : lx < 0 ? ca : cb;
      over(x, y, col.map((v) => v * (L.amb[1] * 0.9 + L.power * 0.5 + 0.15)), a * up);
      if (a > 0.5 && x >= 0 && x < W && y >= 0 && y < H) far[y * W + x] = 0.55;
    }
  }
}

// \u2500\u2500 across the lane \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// The far rooftops: a jumble of boxes, pale with distance.
const FAR_ROOF = new Int8Array(W + 8);
const FAR_PAINT = [];
for (let x = 0, b = 0; x < W + 8; b++) {
  const w = 3 + Math.floor(hash(b, 1) * 7), top = 44 + Math.floor(hash(b, 2) * 6);
  const paint = hex(['#c9b8a8', '#b7c2bd', '#d6c6a4', '#c4b2b8', '#d8d2c4'][b % 5]);
  for (let q = 0; q < w && x < W + 8; q++, x++) { FAR_ROOF[x] = top; FAR_PAINT[x] = paint; }
}

// The near neighbours, left to right. Every house its own colour.
const NEIGHBOURS = [
  { from: 0, to: 12, roof: 42, paint: '#cf8f8a', lights: 'gold' },            // pink
  { from: 12, to: 22, roof: 47, paint: '#e4dac4', room: [14, 20, 41] },         // a stair-room
  { from: 22, to: 34, roof: 44, paint: '#5fa496', tank: 27, lights: 'gold' },  // turquoise
  { from: 34, to: 45, roof: 49, paint: '#d3a45a', rods: true },                 // ochre: rods
  { from: 45, to: 58, roof: 45, paint: '#a7bd78', dish: 52, lights: 'many' },   // pista green
  { from: 58, to: 70, roof: 50, paint: '#b9c6d1' },                             // behind the temple
  { from: 70, to: 83, roof: 41, paint: '#d68a5c', room: [74, 80, 37] },         // terracotta
  { from: 83, to: 96, roof: 45, paint: '#8aa3c9', tank: 89, lights: 'gold' },  // sky blue
].map((n) => ({ ...n, paint: hex(n.paint) }));

function farRooftops(Y) {
  const c = [0, 0, 0];
  for (let x = 0; x < W; x++) {
    const top = FAR_ROOF[x + 4];
    for (let y = top; y < COPING; y++) {
      into(c, FAR_PAINT[x + 4], Y.look.haze, 0.45);
      const win = y > top + 2 && (x + y) % 3 === 0 && hash(x, y, 5) > 0.55;
      if (win) into(c, c, [0.2, 0.2, 0.24], 0.35);
      surface(x, y, c, y === top ? 1 : 0, 0.7, 0, FAR, 0.94);
      if (win && hash(x, y, 6) > 0.4) glow(x, y, [1, 0.72, 0.35], 0.5 * Y.dusk);
    }
  }
}

// The shikhara: a curved stone tower, a ribbed amalaka, a saffron flag.
function temple(Y) {
  const base = 50, top = 22, stone = hex('#e2c896'), c = [0, 0, 0];
  for (let y = top - 3; y < base; y++) {
    const u = (base - y) / (base - top);
    const hw = u <= 1 ? 5.6 * Math.pow(1 - u, 0.5) + 0.8 : 0;
    for (let x = TEMPLE - 6; x <= TEMPLE + 6; x++) {
      const dx = x + 0.5 - TEMPLE;
      let col = null, up = 0, front = 0.7;
      if (Math.abs(dx) < hw) {
        const tier = (base - y) % 3 === 0 ? 0.78 : 1;
        const rib = Math.abs(dx) < 1 ? 1.1 : Math.abs(Math.abs(dx) - hw * 0.55) < 0.5 ? 0.8 : 1;
        into(c, stone, stone, 0); c[0] *= tier * rib; c[1] *= tier * rib; c[2] *= tier * rib;
        front = 0.75 + 0.25 * (-dx / hw);
        col = c;
      } else if (y >= top - 2 && y < top && Math.abs(dx) < 2.6) {
        col = hex('#d8bf8c'); up = 0.6;                // the amalaka, a ribbed stone disc
      } else if (y === top - 3 && Math.abs(dx) < 1) {
        col = hex('#d9a531'); up = 0.4;                // the kalash, in brass
      }
      if (col) surface(x, y, col, up, front, 0, FAR, 0.88);
    }
  }
  // the flag on its pole, fluttering
  for (let y = top - 8; y < top - 3; y++) surface(TEMPLE, y, [0.35, 0.3, 0.25], 0, 0.6, 0, FAR, 0.88);
  const saffron = hex('#ff8a1f');
  for (let q = 1; q <= 5; q++) {
    const fy = top - 8 + q * 0.18 + 0.6 * wave(Y.t, 15, -q * 0.143) * (q / 5) * (0.4 + Y.wind);
    const span = 2 - q * 0.35;
    for (let r = 0; r < span; r++) splat(TEMPLE + q + 0.5, fy + r + 0.5, saffron, 0.95, over);
  }
  // Diwali: the temple outlined in little bulbs
  if (Y.dusk > 0) {
    const on = between(13.8, 14.2, Y.t) * (1 - between(16.6, 17, Y.t));
    for (let y = top; y < base; y += 2) {
      const u = (base - y) / (base - top), hw = 5.6 * Math.pow(1 - u, 0.5) + 0.8;
      for (const s of [-1, 1]) glow(Math.round(TEMPLE + s * hw - 0.5), y, [1, 0.7, 0.3], on * 0.9);
    }
  }
}

// The mobile tower: red and white bands, a lattice, a lamp that blinks.
function mobileTower(Y) {
  const base = 46, top = 7, lattice = [0.18, 0.17, 0.17];
  for (let y = top; y < base; y++) {
    const w = y > 34 ? 4 : y > 20 ? 3 : 2, left = TOWER - (w >> 1);
    const band = Math.floor((y - top) / 4) % 2 ? hex('#e9e4dc') : hex('#cc5a4c');
    for (let x = left; x < left + w; x++) {
      // an X of dark braces down the trunk
      const brace = w > 2 && ((x - left + y) % 3 === 0 || (left + w - 1 - x + y) % 3 === 0);
      surface(x, y, brace ? lattice : band, 0, 0.7, 0, FAR, 0.9);
    }
  }
  // the antenna panels, sticking out on both sides near the top
  for (const [x, y0] of [[TOWER - 3, 10], [TOWER + 2, 10], [TOWER + 3, 15]]) {
    for (let y = y0; y < y0 + 3; y++) surface(x, y, [0.88, 0.88, 0.86], 0, 0.85, 0, FAR, 0.9);
  }
  const blink = 0.5 + 0.5 * wave(Y.t, 18);
  glow(TOWER, top - 1, [1, 0.15, 0.1], (0.15 + 1.1 * Y.dusk) * blink);
}

function neighbours(Y) {
  const c = [0, 0, 0];
  for (const n of NEIGHBOURS) {
    for (let x = n.from; x < n.to; x++) {
      const gap = x === n.from;
      for (let y = n.roof; y < COPING; y++) {
        const grime = (0.86 + 0.14 * noise(x * 0.6, y * 0.3, 21) - (y === n.roof + 1 ? 0.1 : 0)) * (1 - 0.35 * Y.wet);
        into(c, n.paint, n.paint, 0);
        c[0] *= grime; c[1] *= grime; c[2] *= grime * 0.98;
        // the roof's own parapet catches the light; walls below it do not
        const isTop = y === n.roof;
        const storey = (y - n.roof - 3) % 6;
        const win = y > n.roof + 2 && storey >= 0 && storey < 2 && (x - n.from) % 4 === 2;
        const ledge = y > n.roof + 2 && storey === 3;
        if (win) { c[0] *= 0.28; c[1] *= 0.28; c[2] *= 0.34; }
        if (ledge) { c[0] *= 0.82; c[1] *= 0.82; c[2] *= 0.84; }
        if (y === n.roof + 1) { c[0] *= 0.78; c[1] *= 0.78; c[2] *= 0.8; }
        if (gap) { c[0] *= 0.5; c[1] *= 0.5; c[2] *= 0.54; }
        surface(x, y, c, isTop ? 1 : 0, 0.85, 0, NEAR, 0.8);
        if (win && hash(x, n.roof, 9) > 0.3) {
          const when = 11.9 + 1.8 * hash(x, n.roof, 10);
          glow(x, y, [1, 0.74, 0.38], 0.85 * Y.dusk * between(when, when + 0.25, Y.t));
        }
      }
    }
    // things on the roof: a stair-room, a black tank, rods, a dish
    if (n.room) {
      const [a, b, top] = n.room;
      for (let y = top; y < n.roof; y++) for (let x = a; x < b; x++) {
        surface(x, y, n.paint.map((v) => v * (y === top ? 1 : 0.9)), y === top ? 1 : 0, 0.8, 0, NEAR, 0.8);
      }
      for (let y = top + 2; y < n.roof; y++) surface(a + 2, y, [0.35, 0.25, 0.2], 0, 0.6, 0, NEAR, 0.8);
    }
    if (n.tank) {
      for (let y = n.roof - 3; y < n.roof; y++) for (let x = n.tank - 1; x <= n.tank + 1; x++) {
        surface(x, y, [0.06, 0.065, 0.07], y === n.roof - 3 ? 1 : 0.2, 0.6, 0, NEAR, 0.8);
      }
    }
    if (n.rods) {
      for (let x = n.from + 1; x < n.to; x += 3) {
        for (let y = n.roof - 2; y < n.roof; y++) surface(x, y, [0.38, 0.26, 0.2], 0, 0.6, 0, NEAR, 0.8);
      }
    }
    if (n.dish) {
      for (const [dx, dy] of [[0, -2], [1, -2], [-1, -1], [0, -1], [1, -1], [0, -3]]) {
        surface(n.dish + dx, n.roof + dy, [0.9, 0.9, 0.88], 0.6, 0.6, 0, NEAR, 0.8);
      }
    }
  }
}

// Diwali on the lane: curtains of tiny bulbs hung from every roof.
const BULBS = { gold: ['#ffd27a', '#ffe9b0', '#ffb84d'], many: ['#ff5d8f', '#ffd166', '#5ce1e6', '#9b7bff'] };
function fairyLights(Y) {
  if (Y.dusk <= 0) return 0;
  let lit = 0, h = 0;
  for (const n of NEIGHBOURS) {
    if (!n.lights) continue;
    h++;
    const on = between(13.4 + h * 0.25, 13.6 + h * 0.25, Y.t) * (1 - between(16.4 + h * 0.15, 16.8 + h * 0.15, Y.t));
    if (on <= 0) continue;
    const pal = BULBS[n.lights].map(hex);
    for (let x = n.from + 1; x < n.to - 1; x += 2) {
      const len = 3 + Math.floor(hash(x, 4) * 4);
      for (let q = 0; q < len && n.roof + 1 + q < COPING; q++) {
        const y = n.roof + 1 + q;
        const k = calm ? 0.8 : 0.55 + 0.45 * wave(Y.t, 11 + (x % 5), hash(x, y));
        glow(x, y, pal[(x + q) % pal.length], 1.05 * on * k);
        lit++;
      }
    }
    // and a swag along the roof edge
    for (let x = n.from; x < n.to; x++) glow(x, n.roof, pal[x % pal.length], 0.5 * on);
  }
  return lit;
}

// The air over hot roofs wobbles; the whole view breathes a little.
// Rows are slid sideways by a fraction of a dot and re-sampled.
function heatShimmer(Y) {
  for (let y = 0; y < COPING; y++) {
    const heat = Y.heat * Y.summer * between(30, 46, y) * (1 - between(53, 57, y));
    for (let x = 0; x < W; x++) {
      const s = Y.drift + heat * 0.55 * Math.sin(y * 1.7 + x * 0.21 + TAU * 41 * Y.t / YEAR);
      let sx = clamp(x - s, 0, W - 1.001);
      const x0 = Math.floor(sx), f = sx - x0, j0 = (y * W + x0) * 3;
      for (let c = 0; c < 3; c++) scratch[x * 3 + c] = mix(img[j0 + c], img[j0 + 3 + c], f);
    }
    img.set(scratch, y * W * 3);
  }
}

// \u2500\u2500 the mango tree \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// It grows in the lane and leans over our wall. Mangoes in May, deep and
// dripping in August, dusty in December, copper new leaves in March.
const CLUMPS = [
  [5, 5, 11], [17, 2, 10], [28, 8, 8], [8, 18, 10], [21, 18, 8.5],
  [31, 21, 6], [2, 29, 7], [14, 28, 6.5], [25, 28, 5],
];
const BRANCHES = [[[6, 57], [9, 36]], [[9, 36], [24, 20]], [[9, 36], [4, 16]], [[12, 31], [30, 26]],
  [[8, 40], [2, 30]], [[24, 20], [26, 9]]];
const MANGOES = [];
for (let k = 0; k < 16; k++) {
  const [cx, cy, r] = CLUMPS[k % CLUMPS.length];
  const a = Math.PI * (0.15 + 0.7 * hash(k, 31));
  MANGOES.push([cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.78, hash(k, 32)]);
}
const LEAVES = {
  summer: ['#16341f', '#3e6a2a', '#7ea33c', '#c6d873'].map(hex),
  monsoon: ['#16341f', '#1f6b3c', '#3f8f4a', '#8cc26a'].map(hex),
  winter: ['#2f3626', '#58603e', '#8c8e5e', '#bdb88a'].map(hex),
  copper: hex('#a4462c'),
};

function mangoTree(Y) {
  const t = Y.t, c = [0, 0, 0], d = [0, 0, 0];
  leafMap.fill(0);
  const bark = hex('#3d302a');
  // the trunk and the big limbs, a little behind the leaves
  for (const [[ax, ay], [bx, by]] of BRANCHES) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
    for (let q = 0; q <= n; q++) {
      const u = q / n, x = mix(ax, bx, u) + Y.drift * 0.6, y = mix(ay, by, u);
      const r = ay > 50 ? 2.6 : 1.2 - u * 0.5;
      for (let ox = -r; ox <= r; ox += 1) {
        const px = Math.round(x + ox), py = Math.round(y);
        if (py >= COPING) continue;
        surface(px, py, bark, 0, 0.5 + 0.4 * (ox / (r + 0.01)), 0, LEAF, 0.7);
      }
    }
  }
  // the leaves: clumps that sway, lit from the sun's side, dotted with glints
  const sway = (k) => (0.5 + 0.6 * Y.wind) * (0.7 * wave(t, 19, k * 0.13) + 0.3 * wave(t, 31, k * 0.29));
  const lx = clamp((Y.sunX - 20) / 60, -1, 1), ly = -0.8;
  const green = [0, 1, 2, 3].map((s) => {
    into(c, LEAVES.summer[s], LEAVES.monsoon[s], Y.monsoon + Y.diwali * 0.6);
    return into([0, 0, 0], c, LEAVES.winter[s], Y.dust * 0.8);
  });
  const swayX = CLUMPS.map(([cx, cy], k) => cx + sway(k) * (1 - cy / 50) + Y.drift * 0.6 + rustle(k, cy));
  const breeze = sway(1) * 0.3;
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 42; x++) {
      let best = -1, bx = 0, by = 0, br = 1;
      for (let k = 0; k < CLUMPS.length; k++) {
        const [, cy, r] = CLUMPS[k];
        const ox = swayX[k];
        const q = 1 - Math.hypot(x + 0.5 - ox, (y + 0.5 - cy) * 1.1) / r;
        if (q > best) { best = q; bx = (x + 0.5 - ox) / r; by = (y + 0.5 - cy) / r; br = r; }
      }
      const tex = noise(x * 0.55 + breeze, y * 0.55, 41);
      const cover = best + 0.35 * (tex - 0.5) + 0.24 * (fbm(x * 0.3, y * 0.3, 43) - 0.5);
      const thin = 0.02 + (1 - Y.leaf) * 1.1;
      // a few stray leaves just outside the crown break its round outline
      const stray = cover > thin - 0.09 && hash(x, y, 44) > 0.8;
      if (cover < thin && !stray) continue;
      // light across the clump; the inside of the crown stays dark
      let b = 0.45 + 0.5 * (bx * lx + by * ly) + 0.35 * (tex - 0.5) - 0.25 * clamp(0.25 - best) * 4;
      b += 0.12 * wave(t, 23, hash(x, y, 4)) + 0.18 * (hash(x, y, 3) - 0.5);
      b = clamp(b, 0, 1) * 3;
      const s = Math.min(2, Math.floor(b));
      into(d, green[s], green[s + 1], b - s);
      // copper new leaves on the tips in March
      if (Y.flush > 0 && by < -0.2) into(d, d, LEAVES.copper, Y.flush * clamp(-by - 0.2) * 1.2);
      surface(x, y, d, clamp(-by), 0.4 + 0.4 * clamp(bx * lx), 0, LEAF, 0.7);
      const rim = clamp((thin + 0.16 - cover) / 0.16) * clamp(-by * 2 + 0.3);
      if (rim > 0) glow(x, y, Y.look.skyMid, rim * (0.25 + 0.45 * Y.dusk));
      leafMap[y * W + x] = 1;
    }
  }
  // April sun through the leaves: a few warm dapples on the upper clumps
  if (Y.summer > 0.02) {
    for (const [dx, dy] of [[14, 3], [6, 8], [24, 12], [19, 15], [29, 7]]) {
      const x = Math.round(dx + swayX[0] - CLUMPS[0][0]);
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) {
        if (leafMap[(dy + oy) * W + x + ox]) surface(x + ox, dy + oy, hex('#e8d27a'), 1, 0.6, 0, LEAF, 0.7, 0.85 * Y.summer);
      }
    }
  }
  // wet leaves catch the light, one dot at a time
  if (Y.wet > 0.05) {
    for (let k = 0; k < 14; k++) {
      const [cx, cy, r] = CLUMPS[k % CLUMPS.length];
      const x = Math.round(swayX[k % CLUMPS.length] + (hash(k, 45) - 0.5) * r * 1.2), y = Math.round(cy - r * 0.5 * hash(k, 46));
      const tw = Math.max(0, wave(Y.t, 31 + k, hash(k, 47)));
      if (x >= 0 && y >= 0 && leafMap[y * W + x]) glow(x, y, [0.85, 0.95, 0.95], 0.5 * Y.wet * tw * Y.monsoon);
    }
  }
  blossoms(Y);
  return mangoes(Y);
}

// Manjari: the pale flower spikes of February, standing up off the crown.
function blossoms(Y) {
  if (Y.blossom <= 0.02) return;
  for (let k = 0; k < 26; k++) {
    if (hash(k, 51) > Y.blossom) continue;
    const [cx, cy, r] = CLUMPS[k % CLUMPS.length];
    const a = -Math.PI * (0.15 + 0.7 * hash(k, 52));
    const x = Math.round(cx + Math.cos(a) * r * 0.8 + Y.drift * 0.6), y = Math.round(cy + Math.sin(a) * r * 0.85);
    for (let q = 0; q < 3; q++) surface(x, y - q, hex(q ? '#efe2a6' : '#d9c57e'), 0.8, 0.6, 0, LEAF, 0.7);
  }
}

// Small and green in April, gold with a red cheek by June, gone by July
// (into the pickle jars). One drops in June; we hear it land in the lane.
function mangoes(Y) {
  let n = 0;
  const green = hex('#5f9a2c'), gold = hex('#f2bb2e'), blush = hex('#e2572c'), c = [0, 0, 0];
  for (let k = 0; k < MANGOES.length; k++) {
    const [mx, my, h] = MANGOES[k];
    if (h > Y.fruit || (you && you.picked[k])) continue;
    let x = mx + Y.drift * 0.6 + 0.4 * wave(Y.t, 19, k * 0.1) + rustle(k, my), y = my + 1;
    const drop = Y.t - (4.9 + (k % 3) * 0.9);
    if (k < 3 && drop > 0) {
      if (drop > 1.4) continue;
      y += 30 * drop * drop; // gone, down past the wall
    }
    n++;
    const size = Y.fruit > 0.7 ? 2 : 1;
    into(c, green, gold, clamp(Y.ripe * 1.2 - h * 0.3));
    for (let q = 0; q < size + 1; q++) {
      for (let p = 0; p < size; p++) {
        const px = Math.round(x) + p, py = Math.round(y) + q;
        if (py >= COPING) continue;
        const col = p === size - 1 && q === 0 && Y.ripe > 0.6 ? into([0, 0, 0], c, blush, 0.6) : c;
        surface(px, py, col, q === 0 ? 0.8 : 0.3, p === 0 ? 0.9 : 0.5, 0, LEAF, 0.68);
      }
    }
  }
  return n;
}

// Leaves let go in late winter and drift down on to the floor.
function fallingLeaves(Y) {
  const brown = hex('#b08a3a'), yellow = hex('#d8b64a');
  for (let k = 0; k < 14; k++) {
    const start = (k < 10 ? 18.6 + k * 0.42 : 3 + (k - 10) * 1.6) + hash(k, 61) * 0.3;
    const age = Y.t - start;
    if (age < 0 || age > 3.4) continue;
    const [cx, cy] = CLUMPS[k % CLUMPS.length];
    const x = cx + 6 * age + 2.2 * Math.sin(age * 2.6 + k);
    const y = cy + 5 + 13 * age;
    const fade = 1 - between(2.6, 3.4, age);
    splat(x, y, k % 2 ? brown : yellow, 0.9 * fade * (0.6 + 0.4 * Math.abs(Math.sin(age * 5))), over);
  }
}

// \u2500\u2500 our terrace \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// The parapet: lime-washed brick, rain-streaked, worn smooth where we
// sat with our legs dangling over the lane.
function parapet(Y) {
  const lime = into([0, 0, 0], hex('#ebe4d6'), hex('#7a8884'), Y.wet * 0.6);
  const c = [0, 0, 0];
  for (let y = COPING; y < FOOT; y++) {
    for (let x = 0; x < W; x++) {
      const streak = noise(x * 0.9, 0.5, 71) * between(COPING + 1, FOOT, y + noise(x * 0.4, y * 0.2, 72) * 6);
      const damp = between(FOOT - 5, FOOT, y) * (0.3 + 0.5 * Y.wet);
      const g = 0.94 + 0.1 * noise(x * 0.5, y * 0.5, 73) - 0.16 * streak - 0.16 * damp;
      into(c, lime, [0.32, 0.4, 0.3], damp * 0.5 * (Y.monsoon + 0.3));
      c[0] *= g; c[1] *= g; c[2] *= g;
      let up = 0, front = 1;
      if (y === COPING) { up = 1; front = 0.2; c[0] *= 1.06; c[1] *= 1.05; c[2] *= 1.02; }
      if (y === COPING + 2) { c[0] *= 0.62; c[1] *= 0.62; c[2] *= 0.66; } // under the lip
      surface(x, y, c, up, front, 0, WALL, 0.45);
      // a wet coping shines
      if (y === COPING && Y.wet > 0) glow(x, y, Y.look.skyLow, 0.25 * Y.wet * noise(x * 0.8, 3, 75));
    }
  }
}

// Two pigeons on the wall all summer: they peck, they bob, they leave
// when the clouds come, and come back with the heat.
function pigeons(Y) {
  const t = Y.t;
  const grey = hex('#68707f'), dark = hex('#3f4452'), neck = hex('#4f8a72'), pink = hex('#c27c7c');
  let n = 0;
  for (let k = 0; k < 2; k++) {
    const home = 44 + k * 5;
    const leave = 5.25 + k * 0.25, back = 23.05 + k * 0.3;
    let x = home + (k ? 0.4 : 0) * wave(t, 7), y = COPING - 2, flying = 0;
    if (t > leave && t < back) {
      const out = t - leave, inn = back - t;
      if (out > 1.6 && inn > 1.6) continue;
      const a = out < 1.6 ? out : inn;
      x = home + a * a * 14 + a * 6; y = COPING - 2 - a * a * 9 - a * 3; flying = 1;
    }
    n++;
    if (flying) {
      const f = Math.sin(t * 22 + k);
      splat(x, y, grey, 1, over); splat(x + 1, y, grey, 1, over);
      splat(x - 0.5, y - f, dark, 0.9, over); splat(x + 1.5, y - f, dark, 0.9, over);
      continue;
    }
    // walking about, head bobbing down to peck
    const peck = Math.max(0, wave(t, 22 + k * 4, k * 0.3)) ** 6;
    const px = Math.round(x);
    sprite(['dbbb.', '.dbb.'], px - 1, y, { b: grey, d: dark }, 0.6, 0.8, WALL, 0.45);
    sprite(['n'], px + 2, y - 1 + (peck > 0.5 ? 1 : 0), { n: neck }, 0.5, 0.8, WALL, 0.45);
    sprite(['h'], px + 3, y - 1 + (peck > 0.5 ? 1 : 0), { h: grey }, 0.8, 0.8, WALL, 0.45);
    sprite(['p'], px + 1, y + 1, { p: pink }, 0, 0.5, WALL, 0.45);
  }
  return n;
}

// The winter morning cup of chai, left on the wall, steaming.
function chai(Y) {
  if (Y.chai <= 0.02) return;
  const clay = hex('#a24f2b'), dark = hex('#6e321b'), x0 = 63;
  sprite(['.rrr.', '.ccc.', '.ccc.', '..d..'], x0, COPING - 4,
    { c: clay, d: dark, r: hex('#ffcf8a') }, 0.5, 0.9, WALL, 0.45, Y.chai);
  // steam: three wisps that rise and curl and thin away
  for (let w = 0; w < 3; w++) {
    for (let q = 0; q < 8; q++) {
      const rise = (q + ((Y.t * 1.6 + w * 0.37) % 1)) / 8;
      const y = COPING - 4.5 - rise * 8;
      const x = x0 + 2.5 + (w - 1) * 0.8 + Math.sin(rise * 5 + Y.t * 1.1 + w * 2) * rise * 1.8;
      splat(x, y, [1, 0.98, 0.95], 0.42 * Y.chai * (1 - rise) ** 1.3, glow);
    }
  }
}

// \u2500\u2500 the laundry \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// What hangs on the line tells you the month: school uniforms and a sari
// in summer, one forgotten gamchha in the rains, marigolds for Diwali, the
// quilt brought up into the sun in January.
const ropeY = (x, Y) => POLE_TOP + 1.5 + (4.2 + 0.6 * Y.wind * wave(Y.t, 23)) *
  Math.sin(Math.PI * clamp((x - POLES[0]) / (POLES[1] - POLES[0])));

const WASH = {
  sari: (u, v, k) => (v > 0.84 ? (v > 0.9 ? 'G' : 'g') : (k % 3 === 0 && Math.floor(v * 18) % 3 === 0 ? 'g' : 'M')),
  kurta: (u, v) => (v < 0.25 ? 'K' : u < 0.2 || u > 0.8 ? null : 'K'),
  shirt: (u, v) => (v < 0.3 ? 'S' : u < 0.2 || u > 0.8 ? null : v < 0.38 && Math.abs(u - 0.5) < 0.12 ? 's' : 'S'),
  vest: (u, v) => (v < 0.2 && u > 0.3 && u < 0.7 ? null : 'V'),
  shorts: (u, v) => (v > 0.55 && u > 0.35 && u < 0.65 ? null : 'N'),
  gamchha: (u, v, k, r) => ((k + r) % 2 === 0 || r % 3 === 0 ? 'R' : 'r'),
  quilt: (u, v, k, r) => {
    const patch = (Math.floor(k / 5) + Math.floor(r / 4) * 2) % 5;
    return (r % 4 === 3 && k % 2 === 0) ? 'q' : 'QABCD'[patch];
  },
  sweater: (u, v, k, r) => (r % 2 === 0 && k % 2 === 1 ? 'w' : 'W'),
};
const DYES = {
  M: '#c2265e', g: '#e3b247', G: '#1f6b4c', K: '#2e4f93', S: '#a9c6e4', s: '#e9eef2',
  V: '#f1efe8', N: '#3d4157', R: '#c33a32', r: '#efe6dc', Q: '#8e2b3a', A: '#d6a23c',
  B: '#2f3f7a', C: '#2f6b4a', D: '#d27d8b', q: '#f3ece0', W: '#7a2533', w: '#5e1b26',
};
for (const k in DYES) DYES[k] = hex(DYES[k]);

// where each piece hangs: [left edge, width, length, pattern, which dial]
const LINE = [
  [23, 8, 16, 'sari', 'washing'], [33, 6, 10, 'kurta', 'washing'], [41, 5, 7, 'shirt', 'washing'],
  [47, 4, 6, 'vest', 'washing'], [52, 4, 5, 'shorts', 'washing'],
  [36, 5, 9, 'gamchha', 'gamchha'],
  [24, 20, 17, 'quilt', 'quilt'], [47, 5, 7, 'sweater', 'quilt'],
];
const cloth = new Float32Array(W * H * 4); // colour + coverage

function laundry(Y) {
  cloth.fill(0);
  linePlane.fill(0);
  for (const px of POLES) for (let y = POLE_TOP - 1; y <= POLE_FOOT; y++) linePlane[y * W + px] = 1;
  for (let x = POLES[0] + 1; x < POLES[1]; x++) linePlane[Math.round(ropeY(x, Y)) * W + x] = 1;
  const t = Y.t;
  // the gust: in September the gamchha lifts off the line and sails away
  const gust = t - 10.3;
  for (let g = 0; g < LINE.length; g++) {
    const [at, w, len, pattern, dialName] = LINE[g];
    const here = clamp(Y[dialName] * 1.6 - g % 5 * 0.12);
    if (here <= 0) continue;
    const heavy = pattern === 'quilt' || pattern === 'gamchha' ? 0.35 : 1;
    const flying = pattern === 'gamchha' && gust > 0;
    const rows = Math.round(len * here);
    for (let r = 0; r < rows; r++) {
      const v = r / len;
      // flapping: a ripple runs down the cloth, more at the free end
      const flap = Y.wind * heavy * (1.4 * v ** 1.3) * Math.sin(TAU * 29 * t / YEAR - r * 0.45 + g)
        + 0.6 * Y.wind * heavy * v * wave(t, 11, g * 0.2);
      for (let k = 0; k < w; k++) {
        const u = w > 1 ? k / (w - 1) : 0.5;
        const key = WASH[pattern](u, v, k, r);
        if (!key) continue;
        let x = at + k + flap, y = ropeY(at + k, Y) + 1 + r;
        if (flying) {
          // up and over the wall in one piece, turning slowly as it goes
          const a = gust, turn = a * 1.3, lx = k - w / 2, ly = r * (1 - 0.25 * Math.sin(a * 3));
          if (a > 1.75) continue;
          x = at + w / 2 + 18 * a * a + 6 * a + lx * Math.cos(turn) - ly * Math.sin(turn);
          y = ropeY(at, Y) + 1 - 11 * a + 1.5 * a * a + lx * Math.sin(turn) + ly * Math.cos(turn);
        }
        const px = Math.round(x), py = Math.round(y);
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        const j = (py * W + px) * 4, col = DYES[key];
        cloth[j] = col[0]; cloth[j + 1] = col[1]; cloth[j + 2] = col[2]; cloth[j + 3] = 1;
        linePlane[py * W + px] = 1;
      }
    }
  }
}

// \u2500\u2500 the floor \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Old cement squares, bleached in May, dark and shining in August.
// Shadows are found by walking from each dot back toward the sun.
function cast(plane, x, y, foot) {
  const h = (y + 0.5 - foot) / L.sv[1];
  if (h < 0) return 0;
  const px = x + 0.5 - L.sv[0] * h - 0.5, py = foot - h - 0.5;
  const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
  const at = (a, b) => (a < 0 || a >= W || b < 0 || b >= H ? 0 : plane[b * W + a]);
  return mix(mix(at(x0, y0), at(x0 + 1, y0), fx), mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx), fy);
}

function shadowAt(x, y) {
  if (L.sv[1] <= 0.01) return 0;
  let s = clamp(14 * L.sv[1] - (y - FOOT) + 0.5);       // the parapet itself
  s = Math.max(s, cast(tankPlane, x, y, TANK.foot - 6));  // the tank on its bricks
  s = Math.max(s, cast(linePlane, x, y, POLE_FOOT));      // poles, rope, laundry
  s = Math.max(s, 0.8 * cast(leafMap, x, y, FOOT - 4));   // the mango tree
  return s;
}

const PUDDLES = [
  { x: 34, y: 94, rx: 13, ry: 4.2, big: true },
  { x: 62, y: 79, rx: 6, ry: 1.8 },
  { x: 11, y: 77, rx: 5, ry: 1.6 },
  { x: 56, y: 100, rx: 8, ry: 2.4 },
];

function puddleAt(x, y, Y) {
  if (Y.puddle <= 0) return 0;
  let best = 0;
  for (const p of PUDDLES) {
    const e = 1 - ((x + 0.5 - p.x) / p.rx) ** 2 - ((y + 0.5 - p.y) / p.ry) ** 2;
    const f = e + 0.4 * (noise(x * 0.3, y * 0.6, 81) - 0.5);
    best = Math.max(best, clamp((f - (1 - Y.puddle * 1.05)) * 4));
  }
  return best;
}

function floor(Y) {
  const base = [0, 0, 0], c = [0, 0, 0];
  into(base, hex('#d6c2a0'), hex('#5f6b68'), Y.monsoon);
  into(base, base, hex('#a9a69c'), Y.winter);
  into(base, base, hex('#6d6a86'), Y.diwali * 0.3);
  for (let y = FOOT; y < H; y++) {
    const z = 21 / (y + 0.5 - EYE);
    const seamRow = Math.floor(z * 6) !== Math.floor((21 / (y + 1.5 - EYE)) * 6);
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const wx = (x - 48) * z / 9, seamCol = Math.floor(wx) !== Math.floor((x + 1 - 48) * z / 9);
      const slab = hash(Math.floor(z * 6), Math.floor(wx), 95);
      let g = 0.8 + 0.12 * slab + 0.14 * noise(x * 0.25 / z, y * 0.6, 91) + 0.07 * (hash(x, y, 92) - 0.5);
      if (seamRow || seamCol) g *= 0.7;
      g *= 1 - 0.25 * between(FOOT + 3, FOOT, y);             // dark along the wall's foot
      const tileWet = clamp((Y.wet * 1.8 - slab * 0.8) * 3);          // one tile, then the next
      g *= 1 - 0.45 * tileWet * (0.6 + 0.4 * noise(x * 0.2, y * 0.4, 93));
      c[0] = base[0] * g; c[1] = base[1] * g; c[2] = base[2] * g;
      surface(x, y, c, 1, 0, shadowAt(x, y), GROUND, 0.1 + 0.35 * (H - y) / (H - FOOT));
      // the wet floor gives back a little of the sky
      if (Y.wet > 0) glow(x, y, Y.look.skyLow, 0.12 * Y.wet * noise(x * 0.5, y * 0.8, 94));
    }
  }
  // the first fat drops, before the rain proper: a splash here, a splash there
  for (let k = 0; k < 12; k++) {
    const age = Y.t - (6.2 + k * 0.1);
    if (age < 0 || age > 0.25) continue;
    const x = Math.floor(4 + hash(k, 221) * 88), y = Math.floor(FOOT + 3 + hash(k, 222) * 28);
    if (kind[y * W + x] === GROUND) glow(x, y, [0.8, 0.88, 0.9], 0.5 * (1 - age / 0.25));
  }
}

// Dadi's tulsi in its whitewashed planter, a niche for a diya in front.
function tulsi(Y) {
  const x0 = 5, top = 80, lime = hex('#e8e1d2'), c = [0, 0, 0];
  for (let y = top; y <= top + 8; y++) {
    for (let x = x0; x < x0 + 8; x++) {
      const niche = y >= top + 3 && y <= top + 6 && x >= x0 + 3 && x <= x0 + 4;
      into(c, lime, [0.18, 0.12, 0.1], niche ? 0.85 : 0);
      const g = y === top ? 1.08 : y === top + 1 ? 0.8 : 0.95 + 0.08 * hash(x, y, 171);
      c[0] *= g; c[1] *= g; c[2] *= g;
      surface(x, y, c, y === top ? 1 : 0, 0.9, 0, WALL, 0.2);
    }
  }
  // the plant: small leaves, a little purple at the tips
  const leafy = into([0, 0, 0], hex('#3f7a34'), hex('#6c6a3a'), Y.dust * 0.5);
  for (let y = top - 7; y < top; y++) {
    const hw = 1.2 + (y - top + 7) * 0.45;
    for (let x = Math.round(x0 + 4 - hw); x < x0 + 4 + hw; x++) {
      const sway = 0.5 * wave(Y.t, 21, x * 0.1) * (top - y) / 7;
      if (hash(x, y, 172) < 0.25) continue;
      const tip = y < top - 5 ? 0.45 : 0;
      into(c, leafy, hex('#6e3b5e'), tip);
      const b = 0.75 + 0.5 * hash(x, y, 173);
      c[0] *= b; c[1] *= b; c[2] *= b;
      surface(Math.round(x + sway), y, c, 0.7, 0.6, 0, LEAF, 0.2);
    }
  }
  if (Y.dusk > 0) {
    const on = between(12.2, 12.4, Y.t) * (1 - between(16.9, 17.2, Y.t));
    glow(x0 + 3, top + 5, [1, 0.75, 0.35], 1.6 * on);
    glow(x0 + 4, top + 5, [1, 0.75, 0.35], 0.6 * on);
  }
}

// Winter leaves on the floor, swept away in March.
function litter(Y) {
  if (Y.litter <= 0.02) return;
  for (let k = 0; k < 40; k++) {
    if (hash(k, 191) > Y.litter) continue;
    const x = Math.floor(2 + hash(k, 192) * 60), y = Math.floor(FOOT + 2 + hash(k, 193) * 30);
    if (kind[y * W + x] !== GROUND) continue;
    surface(x, y, hash(k, 194) > 0.5 ? hex('#a6813c') : hex('#c9a54a'), 1, 0, shadowAt(x, y), GROUND, 0.1);
  }
}

// The rangoli by the tulsi, drawn in the afternoon, seen only once the lamps are lit.
function rangoli(Y) {
  if (Y.rangoli <= 0.01) return;
  const white = hex('#f3ede0'), pink = hex('#d43a7a'), gold = hex('#f29a1d');
  for (let y = 89; y <= 95; y++) {
    for (let x = 13; x <= 23; x++) {
      const dx = (x + 0.5 - 18.5) / 5.2, dy = (y + 0.5 - 92.5) / 3.2, r = Math.hypot(dx, dy);
      const petal = Math.cos(Math.atan2(dy, dx) * 8) > 0.2;
      const c = r < 0.3 ? white : r < 0.62 ? pink : r < 1 && petal ? gold : r < 1.05 ? white : null;
      if (c) surface(x, y, c, 1, 0, 0, GROUND, 0.1, Y.rangoli);
    }
  }
}

// May: red chillies drying on an old dhoti in the middle of the floor.
function chillies(Y) {
  if (Y.chillies <= 0.01) return;
  const cloth = hex('#efe2b8'), red = hex('#c8281e'), dark = hex('#8e1a14');
  for (let y = 92; y <= 96; y++) {
    const inset = (96 - y) * 0.5;
    for (let x = Math.round(39 + inset); x <= 50 - inset; x++) {
      const n = hash(x, y, 201), edge = y === 92 || y === 96;
      const c = !edge && n > 0.45 ? (n > 0.85 ? dark : red) : cloth;
      surface(x, y, c, 1, 0, shadowAt(x, y), CLOTH, 0.1, Y.chillies);
    }
  }
}

// January: the charpai carried up into the sun, the quilt folded on it.
function charpai(Y) {
  const a = Y.charpai;
  if (a <= 0.01) return;
  const wood = hex('#6b4226'), jute = hex('#c9a66b'), jute2 = hex('#a8854e');
  const patches = ['#8e2b3a', '#d6a23c', '#2f3f7a', '#2f6b4a', '#d27d8b'].map(hex);
  for (let x = 17; x <= 39; x++) over(x, 97, [0.08, 0.07, 0.06], 0.3 * a); // its shadow
  for (let y = 88; y <= 94; y++) {
    const u = (y - 88) / 6, left = Math.round(mix(20, 17, u)), right = Math.round(mix(36, 39, u));
    for (let x = left; x <= right; x++) {
      const rail = y === 88 || y === 94 || x === left || x === right;
      let c = rail ? wood : (x + y) % 2 ? jute : jute2;
      const quilt = !rail && y >= 89 && y <= 92 && x >= left + 3 && x <= left + 11;
      if (quilt) c = patches[(Math.floor((x - left) / 3) + (y - 89) * 2) % 5];
      surface(x, y, c, rail ? 0.6 : 1, rail ? 0.6 : 0.1, shadowAt(x, y), CLOTH, 0.12, a);
    }
  }
  for (const lx of [17, 39]) for (let y = 95; y <= 96; y++) surface(lx, y, wood, 0, 0.8, 0, CLOTH, 0.12, a);
}

// Diwali on the floor: little lamps along the foot of the wall, by the tulsi and the rangoli,
// one in front of the tank, and a string of bulbs over the tank's lid. Lit one by one.
const FLOOR_DIYAS = [[10, 74], [19, 75], [28, 74], [37, 75], [46, 74], [54, 75], [63, 74],
  [14, 82], [33, 83], [52, 82], [2, 89], [13, 89], [24, 92], [44, 91], [64, 90], [76, 89], [88, 89],
  [6, 99], [34, 100], [56, 98], [78, 100]];

// A small pool of light on the floor around a lamp: wider than tall (the floor recedes), and
// falling off quickly, so it reads as a lamp on the ground and not as a haze.
function lampLight(lx, ly, f, rx, ry) {
  const warm = [1, 0.56, 0.2];
  for (let y = Math.max(0, Math.floor(ly - ry)); y < Math.min(H, Math.ceil(ly + ry + 1)); y++) {
    for (let x = Math.max(0, Math.floor(lx - rx)); x < Math.min(W, Math.ceil(lx + rx + 1)); x++) {
      const i = y * W + x, j = i * 3;
      if (kind[i] === SKY || kind[i] === FAR) continue;
      const d = Math.hypot((x - lx) / rx, (y - ly) / ry);
      if (d >= 1) continue;
      const k = f * (1 - d) ** 2.4;
      img[j] += (alb[j] + 0.05) * warm[0] * k;
      img[j + 1] += (alb[j + 1] + 0.05) * warm[1] * k;
      img[j + 2] += (alb[j + 2] + 0.05) * warm[2] * k;
    }
  }
}

function floorLamps(Y) {
  if (Y.dusk <= 0) return 0;
  const clay = hex('#8c4a2a'), core = hex('#ffb347');
  let lit = 0;
  for (let k = 0; k < FLOOR_DIYAS.length; k++) {
    const [x, y] = FLOOR_DIYAS[k];
    const on = between(13.2 + k * 0.065, 13.35 + k * 0.065, Y.t) * (1 - between(16.4 + k * 0.03, 16.9 + k * 0.03, Y.t));
    const flick = calm ? 0.9 : 0.8 + 0.12 * Math.sin(Y.t * 11 + k * 1.7) + 0.08 * Math.sin(Y.t * 29 + k);
    if (on > 0) {
      lit++;
      lampLight(x, y, (y < FOOT + 6 ? 4.2 : 5.4) * on * flick, 8, 3.6);
    }
    // the clay cup itself, three dots wide, lit by its own flame
    const cupLit = into([0, 0, 0], clay, hex('#d27a3a'), on);
    for (const dx of [-1, 0, 1]) surface(x + dx, y, dx ? clay : cupLit, 0.6, 0.8, 0, WALL, 0.2, Y.dusk);
    if (on > 0) {
      glow(x + 1, y, cupLit, 0.25 * on);
      glow(x - 1, y, cupLit, 0.25 * on);
      // the flame: one dot, pale gold to almost white as it flickers
      over(x, y - 1, into([0, 0, 0], hex('#ffd49a'), hex('#fff1c4'), flick), on);
      glow(x, y - 1, core, 0.9 * on * flick);
    }
  }
  // bulbs over the tank's lid
  const on = between(14.2, 14.6, Y.t) * (1 - between(16.5, 16.9, Y.t));
  if (on > 0) {
    for (let q = 0; q < 6; q++) {
      const x = 72 + q * 4, y = TANK.lid + 1 + Math.round(1.6 * Math.sin(Math.PI * (q + 0.5) / 6));
      const tw = calm ? 1 : 0.7 + 0.3 * wave(Y.t, 17, q * 0.19);
      glow(x, y, q % 2 ? hex('#ffd27a') : hex('#ff9fc0'), 1.1 * on * tw);
    }
  }
  return lit;
}

// Puddles mirror the sky and the rooftops; rain pricks them into rings.
function puddles(Y) {
  if (Y.puddle <= 0) return;
  const t = Y.t, slot = 0.16;
  const s0 = Math.floor(t / slot);
  for (let y = FOOT + 2; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = puddleAt(x, y, Y);
      if (p <= 0) continue;
      // rings from drops landing in the last half second
      let ring = 0, bend = 0;
      for (let s = s0 - 3; s <= s0; s++) {
        for (let k = 0; k < 7; k++) {
          const age = t - (s * slot + hash(s, k, 1) * slot);
          if (age < 0 || age > 0.6 || hash(s, k, 2) > Y.rain * 1.1 + 0.05) continue;
          const P = PUDDLES[Math.floor(hash(s, k, 3) * PUDDLES.length)];
          const ex = P.x + (hash(s, k, 4) - 0.5) * P.rx * 1.4, ey = P.y + (hash(s, k, 5) - 0.5) * P.ry * 1.2;
          const d = Math.hypot(x + 0.5 - ex, (y + 0.5 - ey) * 2.6), r = age * 7;
          const on = clamp(1 - Math.abs(d - r) * 1.4) * (1 - age / 0.6);
          ring += on; bend += on * 0.8;
        }
      }
      // a slow sheen sliding across the water
      const sheen = between(0.6, 0.85, noise(x * 0.25 + t * 0.6, y * 0.9, 85));
      // the reflection: the world above the wall, upside down and darker
      const ry = clamp(Math.round(FOOT - 20 - (y - FOOT) * 0.8), 0, FOOT - 1);
      const rx = clamp(Math.round(x + bend + 0.4 * Math.sin(y * 1.3 + t * 3)), 0, W - 1);
      const j = (y * W + x) * 3, jr = (ry * W + rx) * 3;
      for (let c = 0; c < 3; c++) {
        const mirror = img[jr + c] * 0.85 + 0.02;
        img[j + c] = mix(img[j + c], mirror + Y.look.skyLow[c] * 0.3 + sheen * 0.22, p * 0.92) + ring * 0.25 * p;
      }
      kind[y * W + x] = WATER;
    }
  }
}

// The paper boat my sister folded from the morning paper. It turns
// slowly in the eddy by the drain and never quite goes anywhere.
function paperBoat(Y) {
  const on = between(9.3, 9.45, Y.t) * (1 - between(12.1, 12.3, Y.t)) * clamp(Y.puddle * 3 - 1.5);
  if (on <= 0) return 0;
  const P = PUDDLES[0], t = Y.t;
  // it drifts in from the edge where it was set down, then circles slowly in the eddy
  const into_ = ease((t - 9.3) / 1.4), a = (t - 9.3) * 0.7;
  const cx = mix(P.x - 9, P.x + 2.5 * Math.cos(a), into_), cy = P.y + 0.3 + 0.8 * Math.sin(a) * into_;
  const turn = Math.cos((t - 9.3) * 0.9) > 0;          // which side faces us as it spins
  const paper = hex('#ece6d6'), shade = hex('#b9b3a4');
  const BOAT = ['..s..', '.sss.', 'hhhhh'];
  const x0 = Math.round(cx) - 2, y0 = Math.round(cy) - 2;
  for (let r = 0; r < 3; r++) {
    for (let q = 0; q < 5; q++) {
      if (BOAT[r][q] === '.') continue;
      const lit = (q < 2) === turn || q === 2;
      over(x0 + q, y0 + r, lit ? paper : shade, clamp(on * 3));
      kind[(y0 + r) * W + x0 + q] = CLOTH;
    }
  }
  for (let q = 0; q < 5; q++) over(x0 + q, y0 + 3, [0.06, 0.09, 0.1], 0.5 * on);   // the waterline
  glow(x0 + 2, y0, [1, 0.97, 0.9], 0.35 * on);                                         // a little bloom
  return 1;
}

// The black tank on its brick stand. It boils the water by May.
function tankShape(x, y) {
  const cx = (TANK.x0 + TANK.x1) / 2, R = (TANK.x1 - TANK.x0) / 2;
  const dx = Math.abs(x + 0.5 - cx);
  if (y >= TANK.cap && y < TANK.lid) return dx < 2.5 ? 'cap' : null;
  if (y >= TANK.lid && y < TANK.rim) return dx < R * Math.sqrt(1 - ((TANK.rim - y) / 4.4) ** 2) ? 'lid' : null;
  if (y >= TANK.rim && y < TANK.base) return dx < R ? 'body' : null;
  if (y >= TANK.base && y <= TANK.foot) return dx < R - 2 ? 'stand' : null;
  return null;
}

for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tankPlane[y * W + x] = tankShape(x, y) ? 1 : 0;

function tank(Y) {
  const cx = (TANK.x0 + TANK.x1) / 2, R = (TANK.x1 - TANK.x0) / 2;
  const black = into([0, 0, 0], hex('#25292d'), hex('#2e3236'), Y.summer), brick = hex('#9a4c34'), mortar = hex('#c4b49a'), c = [0, 0, 0];
  const glint = clamp((Y.sunX - cx) / 40, -0.8, 0.8);
  for (let y = TANK.cap; y <= TANK.foot; y++) {
    for (let x = TANK.x0; x < TANK.x1; x++) {
      const part = tankShape(x, y);
      if (!part) continue;
      const nx = (x + 0.5 - cx) / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx));
      if (part === 'stand') {
        const course = y - TANK.base, joint = (x + (course % 2) * 2) % 4 === 0;
        into(c, brick, mortar, course % 2 === 0 || joint ? 0.8 : 0);
        const g = 0.85 + 0.3 * hash(Math.floor((x + (course % 2) * 2) / 4), course, 111);
        c[0] *= g; c[1] *= g; c[2] *= g;
        const under = y === TANK.base ? 0.35 : 1;            // dark under the tank
        c[0] *= under; c[1] *= under; c[2] *= under;
        surface(x, y, c, 0, 0.9, 0, WALL, 0.3);
        continue;
      }
      // ribbed black plastic: each rib catches the light on its top edge
      const rib = (y - TANK.rim) % 4;
      const up = part === 'body' ? (rib === 0 ? 0.7 : 0) : 0.4 + 0.6 * (1 - Math.abs(nx));
      const shade = part === 'body' && rib === 1 ? 0.6 : 0;
      surface(x, y, black, up, nz * (0.7 - 0.3 * nx), shade, PLASTIC, 0.3);
      // a soft sheen where the sun or the sky slides across the curve
      const spec = Math.exp(-(((nx - glint) / 0.28) ** 2)) * (0.05 + 0.16 * L.power + 0.3 * Y.wet);
      glow(x, y, Y.look.skyLow, spec * (rib === 0 ? 1.6 : 0.7) + 0.05 * (1 - nz) + (rib === 0 ? 0.03 : 0));
      // the sun catches the top of the lid and the right-hand edge
      const edge = (part === 'lid' && !tankShape(x, y - 1)) || (part !== 'cap' && !tankShape(x + 1, y));
      if (edge) glow(x, y, hex('#e9c58c'), 0.4 * Y.summer * L.power);
    }
  }
  // the outlet pipe, down the side and into the roof
  const pvc = hex('#8f938c');
  for (let x = 67; x < TANK.x0; x++) surface(x, 69, pvc, 0.6, 0.8, 0, PLASTIC, 0.3);
  for (let y = 69; y < 87; y++) surface(67, y, pvc, 0, 0.9, 0, PLASTIC, 0.3);
}

// The clothesline: poles, the blue nylon rope, and whatever is on it.
function clothesline(Y) {
  const pipe = hex('#8b9396'), rope = hex('#4d7fb8');
  for (const px of POLES) {
    for (let y = POLE_TOP - 1; y <= POLE_FOOT; y++) surface(px, y, pipe, 0, 0.9, 0, CLOTH, 0.32);
    for (let x = px - 1; x <= px + 1; x++) {
      surface(x, POLE_TOP - 1, pipe, 0.8, 0.6, 0, CLOTH, 0.32);
      surface(x, POLE_FOOT, hex('#b5ad9b'), 0.8, 0.7, 0, CLOTH, 0.32);
    }
  }
  for (let x = POLES[0] + 1; x < POLES[1]; x++) {
    const y = Math.round(ropeY(x, Y));
    surface(x, y, rope, 0.3, 0.8, 0, CLOTH, 0.33);
  }
  // the toran: marigolds and mango leaves strung along the line for Diwali
  if (Y.toran > 0) {
    const marigold = [hex('#ff9a1f'), hex('#ffc93a')], mangoLeaf = hex('#2f6a2c');
    for (let x = POLES[0] + 1; x < POLES[1]; x++) {
      const y = Math.round(ropeY(x, Y)), drop = (x - POLES[0]) % 5 === 2;
      const n = drop ? Math.round(3 * Y.toran) : 1;
      for (let q = 1; q <= n; q++) surface(x, y + q, marigold[(x + q) % 2], 0.4, 0.9, 0, CLOTH, 0.33);
      if (drop && Y.toran > 0.8) surface(x, y + n + 1, mangoLeaf, 0.3, 0.8, 0, CLOTH, 0.33);
    }
  }
  // the laundry, lit like everything else, glowing a little when backlit
  const c = [0, 0, 0];
  for (let i = 0; i < W * H; i++) {
    const a = cloth[i * 4 + 3];
    if (!a) continue;
    c[0] = cloth[i * 4]; c[1] = cloth[i * 4 + 1]; c[2] = cloth[i * 4 + 2];
    const x = i % W, y = (i / W) | 0;
    const fold = 0.88 + 0.12 * wave(Y.t, 8, x * 0.207);
    c[0] *= fold; c[1] *= fold; c[2] *= fold;
    surface(x, y, c, 0.15, 0.85, 0, CLOTH, 0.34);
    glow(x, y, c, 0.35 * L.power * (1 - L.front * 2));
  }
  // wet laundry drips
  if (Y.wet > 0.3) {
    for (let k = 0; k < 6; k++) {
      const age = (Y.t * 1.3 + hash(k, 121)) % 1, x = 36 + k % 5;
      splat(x + 0.5, 47 + age * 22, [0.8, 0.88, 0.95], 0.35 * Y.gamchha * (1 - age));
    }
  }
}

// The diyas, lit one by one along the wall from left to right, and the
// warm light they throw on everything near them.
const DIYAS = [4, 10, 16, 24, 30, 36, 42, 48, 54, 60, 66];

function diyas(Y) {
  if (Y.dusk <= 0) return 0;
  const clay = hex('#8c4a2a'), flameC = hex('#ffc35a'), warm = [1, 0.56, 0.2];
  let lit = 0;
  for (let k = 0; k < DIYAS.length; k++) {
    const x = DIYAS[k];
    // on their own they light left to right; with your hands here, they wait for you
    const out = 1 - between(16.4 + k * 0.06, 16.9 + k * 0.06, Y.t);
    const on = (you ? between(0, 0.3, you.lit[k]) : between(12.3 + k * 0.14, 12.45 + k * 0.14, Y.t)) * out;
    surface(x, COPING - 1, clay, 0.6, 0.8, 0, WALL, 0.45);
    surface(x + 1, COPING - 1, clay, 0.6, 0.8, 0, WALL, 0.45);
    if (on <= 0) continue;
    lit++;
    const s = you ? you.clock : Y.t; // a lamp you lit flickers even while the year is paused
    const flick = calm ? 1 : 0.82 + 0.1 * Math.sin(s * 13 + k * 2.1) + 0.08 * Math.sin(s * 31 + k);
    const f = on * flick;
    // the light on the wall, the floor, the tank and the laundry nearby
    for (let y = COPING - 8; y < FOOT + 12; y++) {
      for (let x2 = x - 9; x2 <= x + 9; x2++) {
        if (x2 < 0 || x2 >= W || y >= H) continue;
        const i = y * W + x2, j = i * 3;
        if (kind[i] === SKY || kind[i] === FAR) continue;
        const d2 = (x2 - x - 0.5) ** 2 + ((y - COPING + 1) * 1.4) ** 2;
        const k2 = 0.9 * f / (1 + d2 * 0.12);
        img[j] += (alb[j] + 0.03) * warm[0] * k2;
        img[j + 1] += (alb[j + 1] + 0.03) * warm[1] * k2;
        img[j + 2] += (alb[j + 2] + 0.03) * warm[2] * k2;
      }
    }
    glow(x, COPING - 2, flameC, 1.7 * f);
    glow(x, COPING - 3, flameC, 0.45 * f * (0.7 + 0.3 * Math.sin(s * 9 + k)));
    // the match: a bright flare for half a second as the wick catches
    if (you && you.lit[k] < 0.5) {
      const m = 1 - you.lit[k] / 0.5;
      glow(x, COPING - 3, flameC, 1.4 * m * out);
      glow(x, COPING - 4, [1, 0.95, 0.8], 0.8 * m * m * out);
    }
    kind[(COPING - 2) * W + x] = FIRE;
  }
  return lit;
}

// A child, once a season: crouched over the boat in a yellow raincoat,
// with a phuljhadi on Diwali night, holding the first kite's string in January.
const CHILD = {
  rain: ['..hh..', '.hhhh.', '.hffh.', '..yy..', '.yyyy.', 'yyyyyy', '.yyyyy', '.yyyy.', 'yy.yy.'],
  diwali: ['..hh...', '.hhhh..', '.hffh..', '..kk...', '.kkkkaa', '.kkkk..', '.kkkk..', '.kkkk..',
    '..pp...', '..pp...', '..s.s..'],
  winter: ['.....a.', '..hh.a.', '.hhhha.', '.hhhh..', '..ff...', '.wwwwa.', 'wwwww..', 'awwww..', '.wwww..',
    '.nnnn..', '..s.s..', '..s.s..', '.ss.ss.'],
};
const CHILD_DYES = {
  h: hex('#1c1614'), f: hex('#8a5a3c'), y: hex('#f2c230'), k: hex('#d2463a'), a: hex('#8a5a3c'),
  p: hex('#ece3d2'), s: hex('#6b4630'), w: hex('#7a2a3a'), n: hex('#2d3550'),
};

function child(Y) {
  const t = Y.t;
  const rain = bump(9.2, 9.7, 11.2, 11.7, t), lamp = bump(14.9, 15.3, 16.4, 16.8, t);
  const kite = bump(18.6, 19.1, 21.6, 22, t);
  if (rain > 0.5) sprite(CHILD.rain, 16, 88, CHILD_DYES, 0.3, 0.8, CLOTH, 0.2);
  if (lamp > 0.5) {
    sprite(CHILD.diwali, 26, 63, CHILD_DYES, 0.3, 0.8, CLOTH, 0.4);
    // the phuljhadi: a white star throwing sparks
    const hx = 33.5, hy = 66.5;
    glow(Math.floor(hx), Math.floor(hy), [1, 0.95, 0.8], 2.2);
    for (let k = 0; k < 10; k++) {
      const age = (t * 2.4 + hash(k, 131)) % 1, a = TAU * hash(k, 132);
      splat(hx + Math.cos(a) * age * 4, hy + Math.sin(a) * age * 3 + age * age * 2,
        [1, 0.85, 0.5], 0.9 * (1 - age));
    }
  }
  if (kite > 0.5) sprite(CHILD.winter, 28, 61, CHILD_DYES, 0.2, 0.6, CLOTH, 0.4);
  return rain > 0.5 || lamp > 0.5 || kite > 0.5 ? 1 : 0;
}

// \u2500\u2500 weather in front of everything \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Rain comes in sheets: waves of heavier drops sweep across from the left.
function rain(Y) {
  if (Y.rain <= 0.01) return 0;
  const t = Y.t, slant = 0.22 + 0.1 * Y.wind;
  const c = [0.78, 0.85, 0.9];
  let n = 0;
  const N = Math.round(240 * Y.rain);
  for (let k = 0; k < N; k++) {
    const speed = 58 + 22 * hash(k, 141);
    const y = ((hash(k, 142) * (H + 14) + t * speed) % (H + 14)) - 7;
    const x = ((hash(k, 143) * (W + 30) - 15 + y * slant) % (W + 30) + W + 30) % (W + 30) - 8;
    const sheet = 0.45 + 0.55 * clamp(0.5 + 0.8 * Math.sin(x * 0.07 - t * 2.1 + y * 0.03));
    if (hash(k, 144) > sheet) continue;
    n++;
    splat(x, y, c, 0.5 * (0.5 + 0.5 * sheet));
    splat(x - slant, y - 1, c, 0.18 * (0.5 + 0.5 * sheet));
  }
  // splashes on the coping and the floor
  const s0 = Math.floor(t / 0.1);
  for (let k = 0; k < 40 * Y.rain; k++) {
    const x = Math.floor(hash(s0, k, 145) * W);
    const y = hash(s0, k, 146) > 0.25 ? FOOT + 1 + Math.floor(hash(s0, k, 147) * (H - FOOT - 1)) : COPING;
    glow(x, y, c, 0.35);
  }
  return n;
}

// After the rain, the mango tree keeps on dripping on to the wall.
function drips(Y) {
  const on = Y.wet * (Y.monsoon + 0.2);
  if (on < 0.05) return;
  for (let k = 0; k < 9; k++) {
    const x = 6 + k * 3.4, top = 30 + (k % 3) * 2;
    const age = (Y.t * (0.7 + 0.2 * hash(k, 151)) + hash(k, 152)) % 1;
    splat(x, top + age * (COPING - top), [0.85, 0.92, 0.95], 0.55 * on * (1 - age * 0.5));
  }
}

// Haze in summer, grey air in the rains, and the winter fog, which comes
// in bands, hides the lane, and lifts by mid-morning.
function fog(Y) {
  const haze = Y.look.haze, t = Y.t;
  const pearl = into([0, 0, 0], hex('#e6e2da'), Y.look.sunColour, 0.12);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x, j = i * 3, d = far[i];
      let a = 0.28 * d ** 3 * (1 - Y.dusk * 0.5) * (1 - 0.6 * Y.summer * (d > 0.99 ? 1 : 0)) + 0.12 * Y.rain * d;
      if (Y.fog > 0) {
        const band = 0.75 + 0.25 * Math.sin(y * 0.16 - x * 0.025 + t * 0.7)
          + 0.35 * (noise((x - t * 2.2) * 0.06, y * 0.11, 161) - 0.5);
        let thick = Y.fog * (0.07 + 0.95 * d * d) * band; // the terrace stays clear; the lane and the skyline go
        if (you) thick *= 1 - you.clear[i];                // except where your finger wiped it
        const f = 1 - Math.exp(-thick * 2.4);
        img[j] = mix(img[j], pearl[0], f); img[j + 1] = mix(img[j + 1], pearl[1], f);
        img[j + 2] = mix(img[j + 2], pearl[2], f);
      }
      img[j] = mix(img[j], haze[0], a); img[j + 1] = mix(img[j + 1], haze[1], a);
      img[j + 2] = mix(img[j + 2], haze[2], a);
    }
  }
}

// The last touch: each season's colour, and the lightning's soft white.
const GRADES = {
  //          gain                  lift                  saturation  contrast
  summer:  [[1.03, 1.0, 0.96], [0.01, 0.01, 0.018], 1.0, 1.2],
  monsoon: [[0.84, 1.0, 1.0], [0.0, 0.016, 0.022], 0.95, 1.12],
  diwali:  [[1.04, 0.98, 1.0], [0.01, 0.008, 0.03], 1.08, 1.0],
  winter:  [[1.0, 0.99, 0.96], [0.02, 0.02, 0.028], 0.95, 1.16],
};

function grade(Y) {
  const w = [Y.summer, Y.monsoon, Y.diwali, Y.winter];
  const gain = [0, 0, 0], lift = [0, 0, 0];
  let sat = 0, con = 0;
  SEASONS.forEach((s, k) => {
    const [g, l, st, ct] = GRADES[s];
    for (let c = 0; c < 3; c++) { gain[c] += g[c] * w[k]; lift[c] += l[c] * w[k]; }
    sat += st * w[k]; con += ct * w[k];
  });
  const flash = Y.flash * (calm ? 0.1 : 0.11);
  for (let j = 0; j < W * H * 3; j += 3) {
    let r = img[j] * gain[0] + lift[0], g = img[j + 1] * gain[1] + lift[1], b = img[j + 2] * gain[2] + lift[2];
    const lum = 0.3 * r + 0.55 * g + 0.15 * b;
    r = lum + (r - lum) * sat; g = lum + (g - lum) * sat; b = lum + (b - lum) * sat;
    r = 0.45 + (r - 0.45) * con; g = 0.45 + (g - 0.45) * con; b = 0.45 + (b - 0.45) * con;
    img[j] = r + flash * 0.8; img[j + 1] = g + flash * 0.84; img[j + 2] = b + flash;
  }
}

// \u2500\u2500 your hands \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Everything above is a pure function of the moment in the year. This
// part remembers. The page turns a tap, a hold or a drag on the picture
// into one of the calls below (in dots, at a moment of the year), and
// feel() moves whatever you set going, once a frame. Leave it alone and
// the year plays exactly as written.
let you = null;

const PLAYS = ['mango', 'rain', 'diya', 'fog', 'kite'];
const HAND = [46, H + 3];   // yours, holding the string, just below the picture
const MAX_DROPS = 200;
const KAIRI = hex('#4f8f1f'), PAKKA = hex('#f2a81c'), CHEEK = hex('#d8401f'), STALK = hex('#3d302a');
// a fallen mango, bigger than the ones up the tree (it is at our feet): upright as it falls, on its side once down
const FALLING = ['.m.', 'mmm', 'mmm', '.m.'];
const LYING = ['.mmm', 'mmmm', '.mm.'];
const RIM = [[1, 0], [3, 0], [3, 1], [2, 2], [1, 2], [0, 1]]; // where the red cheek can be, going round
const DUST = hex('#d8cdb4'), RAIN = [0.78, 0.85, 0.9], BEAD = [0.85, 0.9, 0.92];
const YOUR_MANJA = hex('#7a2e4f'), SPARK = hex('#ffd49a');
const YOURS = [['#5ce1e6', '#ff4fa0'], ['#f6f1e8', '#2a9d5b'], ['#ffd166', '#5b2aa8']].map((p) => p.map(hex));

// what your hands can do at each part of the year
export function playAt(t) {
  t = ((t % YEAR) + YEAR) % YEAR;
  if (t >= 23.4 || t < 6.2) return 'mango';
  if (t < 12.2) return 'rain';
  if (t < 16.8) return 'diya';
  if (t < 19.3) return 'fog';
  return 'kite';
}

export function newHands() {
  return {
    dt: 0, step: 0, clock: 0, season: '', busy: false, n: 0, pops: [],
    shake: 0, picked: new Uint8Array(MANGOES.length), fallen: [],
    rain: 0, pour: 0, holding: false, held: 0, storm: 0, flash: 0, cloudX: 48,
    drops: new Float32Array(MAX_DROPS * 4), nDrops: 0, spawn: 0, rings: [],
    lit: new Float32Array(DIYAS.length),
    clear: new Float32Array(W * H), cleared: false, wx: NaN, wy: NaN, beads: [], sweep: -1,
    kites: [], grab: null, cut: [], won: new Uint8Array(KITES.length), sparks: [], tug: 0,
  };
}

// a shaken branch: the clumps (and the fruit on them) jostle for a moment
function rustle(k, y) {
  if (!you || you.shake < 0.01) return 0;
  return 1.6 * you.shake * Math.sin(you.clock * 34 + k * 1.9) * (1 - y / 50);
}

// is there something under your finger that answers to a touch right now?
export function within(h, x, y, t) {
  const play = playAt(t);
  if (play === 'mango') return CLUMPS.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) * 1.1) < r + 2.5) ? 'dropMango' : '';
  if (play === 'rain') return y < FOOT ? 'callRain' : '';
  if (play === 'diya') return nearestDiya(h, x, y) >= 0 ? 'lightDiya' : '';
  if (play === 'fog') return y < FOOT ? 'wipeFog' : '';
  return y < COPING + 2 ? 'flyKite' : '';
}

// where the page should point, the first time round each season
export function invite(h, t) {
  const play = playAt(t);
  if (play === 'diya') {
    const k = h.lit.findIndex((v) => v <= 0);
    return k < 0 ? null : { play, x: DIYAS[k] + 1, y: COPING - 1.5 };
  }
  const at = { mango: [17, 13], rain: [64, 12], fog: [48, 34], kite: [62, 16] }[play];
  return { play, x: at[0], y: at[1] };
}

// Tap the tree: the branch shakes and the mango nearest your finger lets
// go. Green in April, gold by June; it bounces, rolls, and stays put.
export function dropMango(h, x, y, t) {
  h.shake = 1;
  const fruit = dial(DIALS.fruit, t);
  let k = -1, best = 1e9;
  for (let q = 0; q < MANGOES.length; q++) {
    if (h.picked[q]) continue;
    const [mx, my, ripe] = MANGOES[q];
    const d = Math.hypot(mx - x, my - y) + (ripe > fruit ? 8 : 0); // the ones you can see come first
    if (d < best) { best = d; k = q; }
  }
  if (k < 0) return { call: 'dropMango()', note: 'none left, the tree just shakes' };
  h.picked[k] = 1;
  const [mx, my, h0] = MANGOES[k], n = h.n++;
  if (h.fallen.length >= 10) h.fallen.shift();
  h.fallen.push({
    x: mx + 0.5, y: my + 1, vx: clamp(mx - x, -4, 4) * 1.5 + (hash(n, 301) - 0.5) * 6, vy: -6,
    floor: FOOT + 5 + hash(n, 302) * 20, ripe: clamp(dial(DIALS.ripe, t) * 1.2 - h0 * 0.3),
    roll: 0, bounces: 0, puff: -1, gone: 0, n,
  });
  return { call: \`dropMango(\${k})\`, note: dial(DIALS.ripe, t) > 0.5 ? 'a ripe one' : 'still a green kairi' };
}

// Tap the sky: a cloud breaks over your finger. Hold on and the whole sky
// opens. The first drops ring out in the puddle nearest your finger.
export function callRain(h, x, y, t) {
  h.rain = Math.min(1.3, h.rain + 0.6);
  h.cloudX = x; h.holding = true; h.held = 0;
  let p = PUDDLES[0];
  for (const q of PUDDLES) if (Math.abs(q.x - x) < Math.abs(p.x - x)) p = q;
  ring(h, p.x + (hash(h.n++, 321) - 0.5) * p.rx * 0.8, p.y, -0.35, false);
  return { call: \`callRain(\${Math.round(x)})\`, note: 'hold on and it pours' };
}

function ring(h, x, y, age, splash) {
  if (h.rings.length >= 24) h.rings.shift();
  h.rings.push({ x, y, age, splash });
}

// Tap a diya: a match, a flare, and it burns until Diwali is over.
export function lightDiya(h, x, y) {
  const k = nearestDiya(h, x, y);
  if (k < 0) return null;
  if (h.lit[k] > 0) return { call: \`lightDiya(\${k})\`, note: 'already burning' };
  h.lit[k] = 1e-3;
  let n = 0;
  for (const v of h.lit) if (v > 0) n++;
  return { call: \`lightDiya(\${k})\`, note: n === DIYAS.length ? 'every diya on the wall is yours' : \`\${n} of \${DIYAS.length} lit\` };
}

// the unlit diya nearest a finger on the wall (or a lit one, right under it)
function nearestDiya(h, x, y) {
  if (y < COPING - 12 || y > COPING + 9) return -1;
  let k = -1, best = 1e9;
  for (let q = 0; q < DIYAS.length; q++) {
    const d = Math.abs(DIYAS[q] + 1 - x) + (h.lit[q] > 0 ? 4 : 0);
    if (d < best) { best = d; k = q; }
  }
  return best < 8 ? k : -1;
}

// Drag over the fog: your finger clears it, like breath on cold glass,
// and it creeps back in from the edges of the stroke a few seconds later.
export function wipeFog(h, x, y) {
  const ax = Number.isNaN(h.wx) ? x : h.wx, ay = Number.isNaN(h.wy) ? y : h.wy;
  const len = Math.hypot(x - ax, y - ay), n = Math.max(1, Math.ceil(len / 1.5));
  for (let q = 1; q <= n; q++) stamp(h, mix(ax, x, q / n), mix(ay, y, q / n), 4.4);
  h.wx = x; h.wy = y;
  // a quick stroke leaves a bead of water that runs down the glass
  if (len > 2.5 && h.beads.length < 8 && hash(h.n++, 331) < 0.3) {
    h.beads.push({ x, y: y + 3, v: 5 + hash(h.n, 332) * 6, age: 0 });
  }
  return { call: \`wipeFog(\${Math.round(x)}, \${Math.round(y)})\`, note: 'it creeps back' };
}

function stamp(h, cx, cy, r) {
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.15) / r;
      if (d < 1) h.clear[y * W + x] = Math.max(h.clear[y * W + x], 1 - d * d * d);
    }
  }
  h.cleared = true;
}

// Press the sky: a kite leaves your hand and climbs to your finger, and
// follows it while you drag. Press near one of yours to take it again.
export function flyKite(h, x, y) {
  y = clamp(y, 4, COPING - 8);
  for (const K of h.kites) {
    if (!K.reel && Math.hypot(K.x - x, K.y - y) < 9) {
      h.grab = K; K.tx = x; K.ty = y;
      return { call: \`flyKite(\${Math.round(x)}, \${Math.round(y)})\`, note: 'took the string again' };
    }
  }
  const up = h.kites.filter((K) => !K.reel);
  if (up.length >= 3) up[0].reel = true; // three at a time: the oldest comes down
  const n = h.n++, c = YOURS[n % YOURS.length];
  const K = { x: HAND[0], y: H - 2, vx: 0, vy: -30, tx: x, ty: y, tilt: 0, up: 0, a: c[0], b: c[1], saw: 0, wait: 0, reel: false, n };
  h.kites.push(K);
  h.grab = K;
  return { call: \`flyKite(\${Math.round(x)}, \${Math.round(y)})\`, note: 'drag to steer, cross a string to cut it' };
}

export function steer(h, x, y) {
  if (h.grab) { h.grab.tx = x; h.grab.ty = clamp(y, 3, COPING - 6); }
}

// Enter, with a kite up: your newest one dives at the nearest string
export function tug(h) {
  const K = h.kites.filter((k) => !k.reel).pop();
  if (!K) return null;
  h.tug = 0.9;
  return { call: 'tug()', note: 'your kite dives at the nearest string' };
}

export function letGo(h) {
  h.holding = false; h.grab = null; h.wx = NaN; h.wy = NaN;
}

// Once a frame, before anything is painted: move what you set going.
function feel(Y) {
  const h = you, dt = Math.min(0.1, h.dt);
  h.dt = 0; h.step = dt; h.clock += dt;
  const play = playAt(Y.t);
  if (play !== h.season) {
    // a season that comes round again starts clean; going back to one keeps what you did
    if (PLAYS[(PLAYS.indexOf(h.season) + 1) % PLAYS.length] === play) {
      if (play === 'mango') h.picked.fill(0);
      if (play === 'diya') h.lit.fill(0);
      if (play === 'kite') h.won.fill(0);
    }
    h.season = play;
  }
  h.shake *= Math.exp(-4 * dt);
  for (let k = 0; k < h.lit.length; k++) if (h.lit[k] > 0) h.lit[k] += dt;

  // mangoes: fall, bounce twice, roll to a stop; gone when the summer is
  let moving = false;
  for (const m of h.fallen) {
    if (m.vy !== 0 || m.y < m.floor) {
      m.vy += 140 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.y >= m.floor) {
        m.y = m.floor;
        if (m.vy > 14) {
          m.vy = -m.vy * 0.38; m.vx = m.vx * 0.8 + (m.bounces ? 0 : (hash(m.n, 303) - 0.5) * 10);
          m.bounces++; m.puff = 0;
        } else m.vy = 0;
      }
    } else {
      m.vx *= Math.exp(-1.6 * dt);
      if (Math.abs(m.vx) < 0.25) m.vx = 0;
      m.x += m.vx * dt;
    }
    if (m.x < 1 || m.x > W - 3) { m.x = clamp(m.x, 1, W - 3); m.vx = -m.vx * 0.5; }
    m.roll += m.vx * dt * 1.3;
    if (m.puff >= 0) m.puff += dt;
    if (play !== 'mango') m.gone += dt;
    if (m.vx !== 0 || m.vy !== 0 || (m.puff >= 0 && m.puff < 0.4) || (m.gone > 0 && m.gone < 0.6)) moving = true;
  }
  if (h.fallen.length && h.fallen[0].gone >= 0.6) h.fallen = h.fallen.filter((m) => m.gone < 0.6);

  // rain: it eases off by itself unless you hold on; held, it pours
  if (play !== 'rain') { h.holding = false; h.rain = 0; }
  if (h.holding) h.held += dt;
  const want = h.holding ? clamp((h.held - 0.3) / 0.9) : 0;
  h.pour += (want - h.pour) * (1 - Math.exp(-(h.holding ? 2.5 : 1.4) * dt));
  if (!h.holding) h.rain *= Math.exp(-1.1 * dt);
  if (h.rain < 0.01) h.rain = 0;
  if (h.pour < 0.005) h.pour = 0;
  const cap = calm ? 60 : MAX_DROPS;
  h.spawn += (calm ? 0.35 : 1) * (110 * h.rain + 330 * h.pour) * dt;
  const D = h.drops;
  while (h.spawn >= 1) {
    h.spawn -= 1;
    if (h.nDrops >= cap) { h.spawn = 0; break; }
    const n = h.n++, spread = 12 + 70 * h.pour, j = h.nDrops++ * 4;
    D[j] = h.cloudX + (hash(n, 311) - 0.5) * 2 * spread - 6;
    D[j + 1] = -1 - hash(n, 312) * 8;
    D[j + 2] = 60 + 22 * hash(n, 313);
    D[j + 3] = hash(n, 314) < 0.2 ? COPING : FOOT + 1 + hash(n, 315) * (H - FOOT - 2);
  }
  for (let q = 0; q < h.nDrops; q++) {
    const j = q * 4;
    D[j + 1] += D[j + 2] * dt; D[j] += D[j + 2] * 0.24 * dt;
    if (D[j + 1] < D[j + 3]) continue;
    // it lands: a ring if it found a puddle, a splash if it found cement
    const x = D[j], y = D[j + 3];
    if (h.n % 3 === 0 || y === COPING) {
      ring(h, x, y, 0, y === COPING || puddleAt(Math.floor(x), Math.floor(y), Y) < 0.3);
    }
    h.n++;
    const last = --h.nDrops * 4;
    D[j] = D[last]; D[j + 1] = D[last + 1]; D[j + 2] = D[last + 2]; D[j + 3] = D[last + 3];
    q--;
  }
  for (const r of h.rings) r.age += dt;
  if (h.rings.length && h.rings[0].age > 0.7) h.rings = h.rings.filter((r) => r.age <= 0.7);
  // a long downpour brings the thunder with it
  if (!calm && h.pour > 0.85) {
    h.storm += dt;
    if (h.storm > 0.8) { h.flash = 1; h.storm = -2.2; }
  } else h.storm = Math.min(h.storm, 0);
  h.flash *= Math.exp(-5 * dt);
  if (h.flash < 0.01) h.flash = 0;
  Y.flash = Math.max(Y.flash, h.flash);

  // the fog comes back in, fastest at the soft edges of each stroke
  if (h.sweep >= 0) {
    // Enter, in the fog: one slow wipe across the middle of the glass
    wipeFog(h, 6 + h.sweep * 110, 36 + 5 * Math.sin(h.sweep * 7));
    h.sweep += dt;
    if (h.sweep > 0.78) { h.sweep = -1; h.wx = NaN; h.wy = NaN; }
  }
  for (const b of h.beads) {
    b.age += dt; b.y += b.v * dt; b.x += 0.12 * Math.sin(b.age * 9 + b.v);
    stamp(h, b.x, b.y, 0.9);
  }
  if (h.beads.length && h.beads[0].age > 1.6) h.beads = h.beads.filter((b) => b.age <= 1.6);
  if (h.cleared) {
    let any = false;
    for (let i = 0; i < W * H; i++) {
      const c = h.clear[i];
      if (c <= 0) continue;
      h.clear[i] = Math.max(0, c - dt * (0.09 + 0.4 * (1 - c)));
      any = true;
    }
    h.cleared = any;
  }

  // kites: each one chases your finger on a springy string and bobs on the breeze
  if (play !== 'kite') { for (const K of h.kites) K.reel = true; h.grab = null; }
  const bob = calm ? 0.3 : 1;
  for (const K of h.kites) {
    if (K.reel) { K.tx = HAND[0]; K.ty = H + 8; }
    let tx = K.tx + bob * 1.3 * Math.sin(h.clock * 1.3 + K.n), ty = K.ty + bob * 0.8 * Math.sin(h.clock * 1.7 + K.n * 2);
    if (h.tug > 0 && K === h.kites[h.kites.length - 1]) { tx = K.dive ? K.dive[0] : tx; ty = K.dive ? K.dive[1] : ty; }
    for (let s = 0; s < 3; s++) {
      const e = dt / 3;
      K.vx += ((tx - K.x) * 18 - K.vx * 7.5) * e; K.vy += ((ty - K.y) * 18 - K.vy * 7.5) * e;
      K.x += K.vx * e; K.y += K.vy * e;
    }
    K.tilt = clamp(K.vx * 0.05, -0.7, 0.7) + bob * 0.12 * Math.sin(h.clock * 2.1 + K.n);
    K.up = Math.min(1, K.up + dt * 2.5);
  }
  h.tug = Math.max(0, h.tug - dt);
  if (h.kites.some((K) => K.reel && K.y > H + 2)) h.kites = h.kites.filter((K) => !(K.reel && K.y > H + 2));
  for (const C of h.cut) {
    C.age += dt; C.vx += (3 - C.vx) * 0.6 * dt; C.vy += 2.2 * dt;
    C.x += C.vx * dt; C.y += C.vy * dt; C.tilt += C.spin * dt;
  }
  if (h.cut.length && h.cut[0].age > 3.4) h.cut = h.cut.filter((C) => C.age <= 3.4);
  for (const s of h.sparks) s.age += dt;
  if (h.sparks.length && h.sparks[0].age > 0.45) h.sparks = h.sparks.filter((s) => s.age <= 0.45);

  const lamps = !calm && play === 'diya' && h.lit.some((v) => v > 0);
  h.busy = moving || lamps || h.shake > 0.01 || h.nDrops > 0 || h.rings.length > 0 || h.rain > 0 || h.pour > 0
    || h.flash > 0 || h.cleared || h.sweep >= 0 || h.kites.length > 0 || h.cut.length > 0 || h.sparks.length > 0;
}

// where two straight strings cross, as a fraction along the first (or -1)
function crossing(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-6) return -1;
  const u = ((cx - ax) * sy - (cy - ay) * sx) / den, v = ((cx - ax) * ry - (cy - ay) * rx) / den;
  return u > 0.02 && u < 0.85 && v > 0.02 && v < 0.98 ? u : -1;
}

// Two strings crossed: the one being pulled saws through the other. Leave
// yours still too long against a moving one and it is yours that goes.
function fight(Y, K) {
  const dt = you.step, speed = Math.hypot(K.vx, K.vy);
  let crossed = false;
  const rivals = [];
  if (Y.t >= 18 && Y.t <= 23.6) {
    for (let k = 0; k < KITES.length; k++) {
      if (you.won[k]) continue;
      const P = kitePose(k, Y);
      if (P.up < 0.6 || P.free) continue;
      rivals.push([P.x, P.y, KITES[k].to[0], KITES[k].to[1], k, P]);
    }
  }
  for (const O of you.kites) if (O !== K && !O.reel && O.up > 0.6) rivals.push([O.x, O.y, HAND[0], HAND[1], -1, O]);
  let near = null, nearD = 1e9;
  for (const [x0, y0, x1, y1, k, P] of rivals) {
    const d = Math.hypot(mix(x0, x1, 0.25) - K.x, mix(y0, y1, 0.25) - K.y);
    if (d < nearD) { nearD = d; near = [mix(x0, x1, 0.3), mix(y0, y1, 0.3)]; }
    const u = crossing(K.x, K.y, HAND[0], HAND[1], x0, y0, x1, y1);
    if (u < 0) continue;
    crossed = true;
    const cx = mix(K.x, HAND[0], u), cy = mix(K.y, HAND[1], u);
    if (speed > 4) K.saw += dt * Math.min(1.6, speed / 9);
    else K.wait += dt;
    if (K.saw > 0.5) {
      // kaate! theirs is cut loose
      if (k >= 0) you.won[k] = 1;
      else P.reel = true;
      const c = k >= 0 ? KITES[k] : { a: P.a, b: P.b, size: 2.8 };
      you.cut.push({ x: P.x, y: P.y, vx: 3 + 2 * hash(you.n++, 341), vy: -2.2, tilt: P.tilt, spin: 0.9, a: c.a, b: c.b, s: c.size, age: 0 });
      if (k < 0) you.kites.splice(you.kites.indexOf(P), 1);
      you.sparks.push({ x: cx, y: cy, age: 0 });
      you.pops.push({ text: 'kaate!', x: cx, y: cy, call: k >= 0 ? \`fight() // cut kite \${k}\` : 'fight() // cut your own' });
      K.saw = 0;
      return;
    }
    if (K.wait > 2.4) {
      // ... or yours is
      you.kites.splice(you.kites.indexOf(K), 1);
      you.cut.push({ x: K.x, y: K.y, vx: 2, vy: -2, tilt: K.tilt, spin: -0.8, a: K.a, b: K.b, s: 2.8, age: 0 });
      you.sparks.push({ x: cx, y: cy, age: 0 });
      you.pops.push({ text: 'kaate!', x: cx, y: cy, call: 'fight() // they cut yours' });
      if (you.grab === K) you.grab = null;
      return;
    }
  }
  if (you.tug > 0 && K === you.kites[you.kites.length - 1]) K.dive = near;
  if (!crossed) { K.saw = Math.max(0, K.saw - dt); K.wait = Math.max(0, K.wait - dt); }
}

// a darker sky while you make it pour
function yourSky(Y) {
  const k = 0.34 * Math.min(1, you.pour + 0.25 * you.rain);
  if (k <= 0.005) return;
  for (let y = 0; y < FOOT; y++) {
    const m = 1 - k * (1 - y / (FOOT * 1.5));
    for (let x = 0; x < W; x++) {
      const j = (y * W + x) * 3;
      img[j] *= m; img[j + 1] *= m; img[j + 2] *= m * 1.02;
    }
  }
}

// the rings and splashes your rain leaves on the floor
function ripples(Y) {
  for (const r of you.rings) {
    if (r.age < 0) continue;
    if (r.splash) {
      const a = 1 - r.age / 0.18;
      if (a <= 0) continue;
      glow(Math.floor(r.x), Math.floor(r.y), RAIN, 0.5 * a);
      glow(Math.floor(r.x) - 1, Math.floor(r.y) - 1, RAIN, 0.2 * a);
      glow(Math.floor(r.x) + 1, Math.floor(r.y) - 1, RAIN, 0.2 * a);
      continue;
    }
    const R = r.age * 7, fade = 1 - r.age / 0.7, ry = R / 2.6 + 2;
    for (let y = Math.floor(r.y - ry); y <= r.y + ry; y++) {
      for (let x = Math.floor(r.x - R - 2); x <= r.x + R + 2; x++) {
        const d = Math.hypot(x + 0.5 - r.x, (y + 0.5 - r.y) * 2.6);
        glow(x, y, Y.look.skyLow, 0.4 * clamp(1 - Math.abs(d - R) * 1.4) * fade);
      }
    }
  }
}

// your rain falls in fat drops, each a short bright streak
function yourRain() {
  const D = you.drops;
  for (let q = 0; q < you.nDrops; q++) {
    const j = q * 4;
    splat(D[j], D[j + 1], RAIN, 0.65);
    splat(D[j] - 0.24, D[j + 1] - 1, RAIN, 0.32);
    splat(D[j] - 0.48, D[j + 1] - 2, RAIN, 0.12);
  }
}

function yourMangoes(Y) {
  const c = [0, 0, 0], s = [0, 0, 0];
  for (const m of you.fallen) {
    const a = 1 - between(0, 0.6, m.gone);
    const x = Math.round(m.x), y = Math.round(m.y), lying = m.y >= m.floor - 0.5;
    // its shadow, smaller and fainter the higher it is
    if (m.y > COPING - 6) {
      const sh = clamp(1 - (m.floor - m.y) / 24) * a;
      for (let p = -1; p <= 2; p++) over(x + p, Math.round(m.floor) + 1, [0.08, 0.07, 0.06], (p < 0 || p > 1 ? 0.2 : 0.4) * sh);
    }
    into(c, KAIRI, PAKKA, m.ripe);
    into(s, c, CHEEK, 0.55 * m.ripe + 0.15);
    const rows = lying ? LYING : FALLING, w = rows[0].length, hgt = rows.length;
    const cheek = lying ? RIM[((Math.floor(m.roll * 1.5) % 6) + 6) % 6] : [2, 1];
    const x0 = x - (w >> 1), y0 = y - hgt + 1;
    for (let q = 0; q < hgt; q++) {
      for (let p = 0; p < w; p++) {
        if (rows[q][p] === '.') continue;
        const isCheek = p === cheek[0] && q === cheek[1];
        surface(x0 + p, y0 + q, isCheek ? s : c, q === 0 ? 0.9 : q === hgt - 1 ? 0 : 0.4, p < w / 2 ? 0.9 : 0.45, 0, GROUND, 0.15, a);
      }
    }
    if (!lying) surface(x0 + 1, y0 - 1, STALK, 0.5, 0.5, 0, GROUND, 0.15, a);
    // a puff of dust off the cement where it hits
    if (m.puff >= 0 && m.puff < 0.4) {
      const f = 1 - m.puff / 0.4, o = 1.5 + m.puff * 9, fy = Math.round(m.floor);
      splat(m.x - o, fy + 0.5 - m.puff * 3, DUST, 0.45 * f, over);
      splat(m.x + 1 + o, fy + 0.5 - m.puff * 3, DUST, 0.45 * f, over);
    }
  }
}

function yourKites(Y) {
  for (const K of you.kites.slice()) if (!K.reel && you.kites.includes(K)) fight(Y, K);
  for (const K of you.kites) {
    const hh = 2.8 * 1.15;
    for (let q = 0.02; q < 1; q += 0.014) {
      const sx = mix(K.x, HAND[0], q), sy = mix(K.y + hh * 0.5, HAND[1], q) + 3 * Math.sin(Math.PI * q) * q;
      splat(sx, sy, YOUR_MANJA, 0.7 * K.up, over);
    }
    paper(K.x, K.y, 2.8 * clamp(K.up * 1.4), K.tilt, K.a, K.b, 1);
  }
  // the ones cut loose: up on the breeze, turning, then sinking out of sight
  for (const C of you.cut) {
    const a = 1 - between(2.6, 3.4, C.age);
    for (let q = 0; q < 9; q++) {
      const sx = C.x - 0.6 * q + Math.sin(q * 0.9 + C.age * 3) * 0.7, sy = C.y + C.s * 1.15 + q * 0.85;
      splat(sx, sy, MANJA, 0.5 * (1 - q / 11) * a, over);
    }
    paper(C.x, C.y, C.s, C.tilt, C.a, C.b, a);
  }
  for (const S of you.sparks) {
    const k = 1 - S.age / 0.45;
    for (const [dx, dy, s] of [[0, 0, 1.6], [1, 0, 0.6], [-1, 0, 0.6], [0, 1, 0.6], [0, -1, 0.6]]) {
      glow(Math.round(S.x) + dx, Math.round(S.y) + dy, SPARK, s * k);
    }
  }
}

// the beads of water your wipe left, running down the glass
function glass() {
  for (const b of you.beads) splat(b.x, b.y, BEAD, 0.45 * (1 - b.age / 1.6));
}

// \u2500\u2500 one frame \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
let calm = false;

export function render(time, options = {}) {
  calm = !!options.calm;
  you = options.hands || null;
  const Y = theYear(time);
  if (you) feel(Y);
  sky(Y);
  clouds(Y);
  if (you) yourSky(Y);
  lightning(Y);
  const bursts = fireworks(Y);
  birds(Y);
  const kitesUp = kites(Y);
  farRooftops(Y);
  temple(Y);
  mobileTower(Y);
  neighbours(Y);
  fairyLights(Y);
  heatShimmer(Y);
  const mangoCount = mangoTree(Y);
  parapet(Y);
  const pigeonCount = Y.pigeons > 0 ? pigeons(Y) : 0;
  laundry(Y);
  floor(Y);
  litter(Y);
  puddles(Y);
  if (you) ripples(Y);
  tulsi(Y);
  rangoli(Y);
  chillies(Y);
  charpai(Y);
  birdShadow(Y);
  const boats = paperBoat(Y);
  tank(Y);
  kites(Y, true);
  clothesline(Y);
  const kid = child(Y);
  const lamps = diyas(Y);
  floorLamps(Y);
  fallingLeaves(Y);
  if (you) { yourMangoes(Y); yourKites(Y); }
  drips(Y);
  const drops = rain(Y);
  if (you) yourRain();
  fog(Y);
  if (you) glass();
  chai(Y); // after the fog: the warm cup stays clear in it
  grade(Y);
  return {
    rgb: img, t: Y.t, season: Y.season, month: Y.month,
    focus: focusAt(Y.t),
    stats: { drops, boats, diyas: lamps, kites: kitesUp, mangoes: mangoCount,
      pigeons: pigeonCount, bursts, child: kid },
  };
}

// \u2500\u2500 what the code panel follows \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// [second, function]: the part of the code doing the most right now.
export const SCRIPT = [
  [0, 'birds'], [1.4, 'mangoes'], [2.8, 'heatShimmer'], [4.2, 'chillies'], [5.4, 'pigeons'],
  [6.3, 'floor'], [7.2, 'rain'], [8.2, 'puddles'], [8.75, 'lightningAt'], [9.4, 'paperBoat'],
  [10.3, 'laundry'], [11.3, 'drips'], [12.1, 'diyas'], [13.4, 'floorLamps'], [14.2, 'fairyLights'],
  [14.9, 'fireworks'], [15.6, 'child'], [16.8, 'fog'], [17.9, 'chai'], [18.6, 'charpai'],
  [19.4, 'held'], [20.4, 'kitePose'], [21.4, 'fallingLeaves'], [22.2, 'blossoms'], [23.0, 'mangoTree'],
];

export function focusAt(t) {
  t = ((t % YEAR) + YEAR) % YEAR;
  let k = SCRIPT.length - 1;
  for (let q = 0; q < SCRIPT.length; q++) if (SCRIPT[q][0] <= t) k = q;
  return { name: SCRIPT[k][1], since: SCRIPT[k][0], prev: SCRIPT[(k + SCRIPT.length - 1) % SCRIPT.length][1] };
}
`;I();var Bt=new Set("const let var function return if else for while do break continue new of in export import from typeof instanceof true false null undefined this class extends switch case default".split(" ")),Jt=new Set("Math Float32Array Uint8Array Int8Array Array Object Number String".split(" ")),Xt=[["com",/\/\/.*/y],["str",/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/y],["num",/\b(?:0x[\da-f]+|\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)\b/iy],["word",/[A-Za-z_$][\w$]*/y],["ws",/\s+/y],["punct",/=>|[{}()[\];,.]|[-+*/%=<>!&|?:^~]+/y]];function Ot(y){let l=[],m=0;for(;m<y.length;){let k=null;for(let[M,v]of Xt){v.lastIndex=m;let A=v.exec(y);if(A&&A[0].length){k=[M,A[0]];break}}k||(k=["plain",y[m]]);let[d,p]=k;if(d==="word"){let M=y.slice(m+p.length).match(/^\s*\(/),v=l.length?l[l.length-1][1]:"";Bt.has(p)?d="kw":Jt.has(p)?d="bi":/^[A-Z][A-Z0-9_]+$/.test(p)?d="const":M?d="fn":v==="."?d="prop":d="plain"}l.push([d,p]),m+=p.length}return l}function Lt(y){let l={};return y.forEach((m,k)=>{let d=m.match(/^(?:export )?function (\w+)\(/);if(!d)return;let p=k+1;for(;p<y.length&&!/^}/.test(y[p]);)p++;l[d[1]]={start:k,end:p}}),l}var a=Q(wt(),1),Nt=At.replace(/\s+$/,"").split(`
`),lt=Lt(Nt),Vt=tt.map(y=>y[0]),Zt=y=>(y=Math.max(0,Math.min(1,y)),y*y*(3-2*y)),P=y=>(y%24+24)%24,Pt=(y,l=3)=>String(y).padEnd(l," "),Qt=8,te=2.8,St="nc2:chhat:tried",ee={mango:"Tap the mango tree to drop a mango",rain:"Tap the sky for rain, hold it down to pour",diya:"Tap a diya on the wall to light it",fog:"Drag over the fog to wipe it clear",kite:"Press the sky to fly a kite, cross a string to cut"},oe={fog:71/104,kite:59/104},Tt=[8,17,26,12,22,30,4];function ne(){try{return new Set(JSON.parse(localStorage.getItem(St)||"[]"))}catch{return new Set}}function ae({bodyRef:y,stateRef:l}){let m=(0,r.useMemo)(()=>Nt.map(Ot),[]);return(0,a.jsxs)("section",{className:"cp","aria-label":"The source code of the scene",children:[(0,a.jsxs)("header",{className:"cp__head",children:[(0,a.jsx)("span",{children:"chhat.js"}),(0,a.jsxs)("span",{className:"cp__run",ref:l,children:[(0,a.jsx)("i",{children:"\u25CF"})," running \xB7 30 fps"]})]}),(0,a.jsx)("div",{className:"cp__body",ref:y,tabIndex:0,children:m.map((k,d)=>(0,a.jsxs)("div",{className:"cp__ln",children:[(0,a.jsx)("i",{children:d+1}),(0,a.jsx)("code",{children:k.map(([p,M],v)=>p==="ws"||p==="plain"?M:(0,a.jsx)("span",{className:`t-${p}`,children:M},v))})]},d))})]})}function se(){let[y]=gt(),l=y.get("reel")==="1",m=(0,r.useMemo)(()=>typeof matchMedia<"u"&&matchMedia("(prefers-reduced-motion: reduce)").matches,[]),k=(0,r.useRef)(null),d=(0,r.useRef)(null),p=(0,r.useRef)(null),M=(0,r.useRef)(null),v=(0,r.useRef)(null),A=(0,r.useRef)(null),F=(0,r.useRef)(null),G=(0,r.useRef)(null),K=(0,r.useRef)(null),u=(0,r.useRef)(0),U=(0,r.useRef)(!1),T=(0,r.useRef)(!0),ct=(0,r.useRef)(null),Et=(0,r.useRef)({fn:null,cur:-1,lineH:0,scroll:0,mine:!1}),s=(0,r.useMemo)(()=>l?null:kt(),[l]),N=(0,r.useRef)(null),S=(0,r.useRef)({on:!1,v:0}),q=(0,r.useRef)(1),z=(0,r.useRef)(-1e9),ht=(0,r.useRef)(null),Ct=(0,r.useRef)(0),O=(0,r.useRef)(null);O.current||(O.current=ne());let[ft,Kt]=(0,r.useState)(!0),[qt,Rt]=(0,r.useState)(0),[$,Dt]=(0,r.useState)("mango"),[B,yt]=(0,r.useState)(null),[R,It]=(0,r.useState)(null),D=(0,r.useCallback)((e,t)=>{let o=p.current;if(!o)return;let i=Et.current;i.lineH||(i.lineH=o.firstChild?.offsetHeight||20);let f=performance.now()/1e3,n=ht.current,h=!!n&&f-n.at<te&&!!lt[n.name],c=Yt(e),w=h?n.name:c.name,x=lt[w],V=lt[c.prev];if(!x)return;let _t=o.clientHeight,E=b=>Math.max(0,(b?b.start:0)*i.lineH-_t*.2);t===void 0?o.scrollTop=V?E(V)+(E(x)-E(V))*Zt((e-c.since)/.55):E(x):document.activeElement!==o&&(i.scroll+=(E(x)-i.scroll)*(m?1:1-Math.exp(-7*t)),Math.abs(o.scrollTop-i.scroll)>.5&&(o.scrollTop=i.scroll));let C=o.children;if(i.fn!==w||i.mine!==h){if(i.span)for(let b=i.span.start;b<=i.span.end;b++)C[b]?.classList.remove("is-fn","is-you");for(let b=x.start;b<=x.end;b++)C[b]?.classList.add("is-fn"),h&&C[b]?.classList.add("is-you");i.fn=w,i.span=x,i.mine=h}let Ft=Math.max(1,x.end-x.start-1),Gt=h?f-n.at:e-c.since,Z=x.start+1+Math.floor(Gt*(h?7:3.2))%Ft;Z!==i.cur&&(C[i.cur]?.classList.remove("is-cur"),C[Z]?.classList.add("is-cur"),i.cur=Z)},[m]),g=(0,r.useCallback)((e,t)=>{if(!e||!s)return;s.busy=!0,z.current=performance.now(),ht.current={name:t,at:performance.now()/1e3},It({...e,id:++Ct.current});let o=j(u.current);if(!O.current.has(o)){O.current.add(o);try{localStorage.setItem(St,JSON.stringify([...O.current]))}catch{}yt(null)}},[s]),ut=(0,r.useCallback)(e=>{let t=A.current;if(!t)return;for(;t.childElementCount>2;)t.firstChild.remove();let o=document.createElement("span");o.className="chhat__pop",o.textContent=e.text,o.style.left=`${Math.max(8,Math.min(88,e.x/96*100))}%`,o.style.top=`${Math.max(6,e.y/104*100)}%`,t.appendChild(o),setTimeout(()=>o.remove(),1500)},[]),Y=(0,r.useCallback)(()=>{let e=ct.current;if(!e)return null;let t=u.current,o=e.draw(t,s||void 0),i=o.stats;F.current&&(F.current.textContent=`${o.season.padEnd(7," ")} \xB7 drops ${Pt(i.drops)} \xB7 boats ${i.boats} \xB7 diyas ${Pt(i.diyas,2)} \xB7 kites ${i.kites} \xB7 ${o.month}`),G.current&&(G.current.textContent=`t ${t.toFixed(2).padStart(5,"0")}s`),K.current&&document.activeElement!==K.current&&(K.current.value=String(t)),l&&D(t);let f=tt.indexOf(o.month);if(Rt(n=>n===f?n:f),s){for(;s.pops.length;){let c=s.pops.shift(),[w,x]=c.call.split(" // ");ut(c),g({call:w,note:`${x}. ${c.text}`},"fight")}let n=j(t);Dt(c=>c===n?c:n);let h=O.current.has(n)?null:ot(s,t);yt(c=>c?.x===h?.x&&c?.y===h?.y?c:h)}return o},[D,s,l,ut,g]);(0,r.useEffect)(()=>{let e=k.current,t=d.current,o=vt(e,{calm:m});ct.current=o;let i=()=>{let n=t.getBoundingClientRect(),h=l?1:Math.min(2,window.devicePixelRatio||1),c=o.size(n.width,n.height,h);e.style.width=`${c.width}px`,e.style.height=`${c.height}px`;let w=v.current;w&&(w.style.width=`${c.width}px`,w.style.height=`${c.height}px`,w.style.left=`${(n.width-c.width)/2}px`,w.style.top=`${(n.height-c.height)/2}px`),Y()},f="ResizeObserver"in window?new ResizeObserver(i):null;return f?.observe(t),i(),()=>f?.disconnect()},[m,l,Y]),(0,r.useEffect)(()=>{let e=0,t=performance.now(),o=-1,i=m?.3:1,f=n=>{let h=Math.min(.1,(n-t)/1e3);t=n,s&&(s.dt+=h);let c=N.current?.mode,w=s&&(n-z.current<2600||c==="wipe"||c==="kite"||c==="rain")?.12:1;q.current+=(w-q.current)*(1-Math.exp(-(w<q.current?6:1.2)*h));let x=S.current;x.on?(u.current=P(u.current+x.v*h),x.v*=Math.exp(-2.8*h),Math.abs(x.v)<.1&&(x.on=!1)):!U.current&&T.current&&c!=="scrub"&&(u.current=P(u.current+h*i*q.current)),!U.current&&(u.current!==o||s?.busy)&&(Y(),o=u.current),l||D(u.current,h),e=requestAnimationFrame(f)};return e=requestAnimationFrame(f),()=>cancelAnimationFrame(e)},[m,Y,D,s,l]),(0,r.useEffect)(()=>{let e={get t(){return u.current},set(t){return u.current=P(+t||0),Y()},freeze(t=!0){U.current=!!t},frame(){return Y()}};return window.__piece=e,()=>{window.__piece===e&&delete window.__piece}},[Y]);let J=(0,r.useCallback)(()=>{T.current=!T.current,Kt(T.current),M.current&&(M.current.innerHTML=T.current?"<i>\u25CF</i> running \xB7 30 fps":"<i>\u25CF</i> paused")},[]),dt=(0,r.useCallback)(()=>{if(!s)return;let e=u.current,t=j(e);if(t==="mango")g(nt(s,Tt[s.n%Tt.length],12,e),"dropMango");else if(t==="rain")g(at(s,30+s.n%5*9,10,e),"callRain");else if(t==="diya"){let o=ot(s,e);g(o?st(s,o.x,o.y):{call:"lightDiya()",note:"every diya is already burning"},"lightDiya")}else if(t==="fog")L(s),s.sweep=0,g({call:"wipeFog(6, 36)",note:"one slow wipe across the glass"},"wipeFog");else{let o=Mt(s);o?g(o,"tug"):(g(it(s,62,16),"flyKite"),L(s))}},[s,g]);(0,r.useEffect)(()=>{let e=document.title;document.title="\u091B\u0924 \xB7 Chhat \xB7 a year on the terrace";let t=document.createElement("link");t.rel="stylesheet",t.href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap",document.head.appendChild(t);let o=n=>n instanceof Element&&n.closest("a, button, input, select, textarea, [contenteditable]"),i=n=>{n.target instanceof HTMLInputElement&&n.key!==" "||(n.key===" "&&(n.preventDefault(),J()),(n.key==="ArrowRight"||n.key==="ArrowLeft")&&(S.current.on=!1,u.current=P(u.current+(n.key==="ArrowRight"?2:-2)),Y()),n.key==="Enter"&&!n.repeat&&!o(n.target)&&(n.preventDefault(),dt()))},f=n=>{n.key==="Enter"&&s&&L(s)};return l||(addEventListener("keydown",i),addEventListener("keyup",f)),l&&document.documentElement.classList.add("is-reel"),document.documentElement.classList.add("is-chhat"),()=>{document.title=e,t.remove(),removeEventListener("keydown",i),removeEventListener("keyup",f),document.documentElement.classList.remove("is-reel","is-chhat")}},[l,J,Y,dt,s]);let X=e=>{let t=k.current.getBoundingClientRect();return[(e.clientX-t.left)/t.width*96,(e.clientY-t.top)/t.height*104,t.width]},jt=e=>{if(!s||e.pointerType==="mouse"&&e.button!==0)return;let[t,o,i]=X(e);if(t<0||t>96||o<0||o>104)return;S.current.on=!1;let f=u.current,n=et(s,t,o,f),h={id:e.pointerId,cx:e.clientX,cy:e.clientY,x:t,y:o,w:i,t0:f,what:n,mode:"pending",trail:[]};n==="wipeFog"?(h.mode="wipe",g(rt(s,t,o),n)):n==="flyKite"?(h.mode="kite",g(it(s,t,o),n)):n==="callRain"?(h.mode="rain",g(at(s,t,o,f),n)):n&&(h.mode="tap"),N.current=h;try{d.current.setPointerCapture(e.pointerId)}catch{}},Wt=e=>{let t=N.current;if(!t&&e.pointerType==="mouse"&&s){let[h,c]=X(e);d.current.style.cursor=et(s,h,c,u.current)?"pointer":""}if(!t||e.pointerId!==t.id)return;let[o,i]=X(e);if(t.mode==="wipe"||t.mode==="kite"){t.mode==="wipe"?rt(s,o,i):bt(s,o,i),s.busy=!0,z.current=performance.now();return}let f=e.clientX-t.cx,n=e.clientY-t.cy;if((t.mode==="pending"||t.mode==="tap"||t.mode==="rain")&&(Math.abs(f)>8&&Math.abs(f)>Math.abs(n)*1.2?(t.mode==="rain"&&L(s),t.mode="scrub",t.cx=e.clientX,t.t0=u.current):t.mode==="tap"&&Math.hypot(f,n)>12&&(t.mode="none")),t.mode==="scrub"){let h=performance.now(),c=t.t0+(e.clientX-t.cx)/t.w*Qt;for(u.current=P(c),t.trail.push([h,c]);t.trail.length>2&&h-t.trail[0][0]>90;)t.trail.shift()}},pt=e=>{let t=N.current;if(!(!t||e.pointerId!==t.id)&&(N.current=null,t.mode==="tap"&&e.type==="pointerup"&&(t.what==="dropMango"&&g(nt(s,t.x,t.y,u.current),"dropMango"),t.what==="lightDiya"&&g(st(s,t.x,t.y),"lightDiya")),L(s),t.mode==="scrub"&&e.type==="pointerup"&&!m&&t.trail.length>1)){let o=t.trail[0],i=t.trail[t.trail.length-1],f=(i[1]-o[1])/Math.max(.016,(i[0]-o[0])/1e3);performance.now()-i[0]<80&&Math.abs(f)>.6&&(S.current={on:!0,v:Math.max(-14,Math.min(14,f))})}},Ht=e=>{S.current.on=!1,u.current=P(parseFloat(e.target.value)),Y()},xt=oe[$];return(0,a.jsxs)("main",{id:"content",className:`chhat${l?" chhat--reel":""}`,children:[!l&&(0,a.jsxs)("header",{className:"chhat__top",children:[(0,a.jsx)(mt,{to:"/arcade",className:"chhat__back",children:"\u2190 arcade"}),(0,a.jsxs)("h1",{className:"chhat__title",children:[(0,a.jsx)("span",{lang:"hi",children:"\u091B\u0924"})," \xB7 Chhat"]}),(0,a.jsx)("p",{className:"chhat__sub",children:"a year on the terrace \xB7 24 seconds a loop \xB7 reach in and play"})]}),(0,a.jsxs)("div",{className:"chhat__stage",children:[(0,a.jsxs)("div",{className:"chhat__left",children:[(0,a.jsxs)("figure",{className:`chhat__screen${l?"":" is-live"}`,ref:d,...l?{}:{onPointerDown:jt,onPointerMove:Wt,onPointerUp:pt,onPointerCancel:pt,onContextMenu:e=>e.preventDefault()},children:[(0,a.jsx)("canvas",{ref:k,role:"img","aria-label":"A dot-matrix picture of a flat Indian rooftop through one year: summer heat, monsoon rain, Diwali lamps, winter fog and kites"}),!l&&(0,a.jsxs)("div",{className:"chhat__over",ref:v,"aria-hidden":"true",children:[xt&&(0,a.jsx)("div",{className:"chhat__hold",style:{height:`${xt*100}%`}}),B&&(0,a.jsx)("span",{className:"chhat__pulse",style:{left:`${B.x/96*100}%`,top:`${B.y/104*100}%`}}),(0,a.jsx)("div",{className:"chhat__pops",ref:A})]})]}),!l&&(0,a.jsxs)("p",{className:"chhat__hint",children:[(0,a.jsx)("i",{"aria-hidden":"true"}),ee[$]]},$),(0,a.jsxs)("div",{className:"chhat__status","aria-live":"off",children:[(0,a.jsxs)("p",{children:[(0,a.jsx)("b",{children:"@dashedthoughts"}),(0,a.jsx)("span",{ref:G,children:"t 00.00s"})]}),(0,a.jsx)("p",{ref:F,children:"summer"}),!l&&(0,a.jsx)("p",{className:"chhat__you","aria-live":"polite",children:R?(0,a.jsxs)("span",{className:"is-on",children:["\u203A ",(0,a.jsx)("b",{children:R.call})," // ",R.note]},R.id):(0,a.jsx)("span",{children:"\u203A // waiting for your hands"})})]}),!l&&(0,a.jsxs)("div",{className:"chhat__controls",children:[(0,a.jsx)("button",{type:"button",className:"chhat__play",onClick:J,"aria-label":ft?"Pause":"Play",children:ft?"\u275A\u275A":"\u25B6"}),(0,a.jsxs)("div",{className:"chhat__scrub",children:[(0,a.jsx)("input",{ref:K,type:"range",min:"0",max:24,step:"0.01",defaultValue:"0",onInput:Ht,"aria-label":"Month of the year"}),(0,a.jsx)("ol",{"aria-hidden":"true",children:Vt.map((e,t)=>(0,a.jsx)("li",{className:t===qt?"on":"",children:e},t))})]})]})]}),(0,a.jsx)(ae,{bodyRef:p,stateRef:M})]}),!l&&(0,a.jsxs)("p",{className:"chhat__note",children:["The flat concrete roof of an old town house, from April round to March. Every dot is one cell of a 96 \xD7 104 grid, coloured by the code beside it. Left alone, any moment of the year always looks the same; reach in, and the code that answers your hand lights up in amber.",(0,a.jsx)("span",{className:"hint-keys",children:"Drag the picture sideways to move through the year. Space pauses, the arrow keys step a month, Enter does what the hint says."})]})]})}export{se as default};
