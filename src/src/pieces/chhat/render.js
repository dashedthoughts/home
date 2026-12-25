// The LED-board look for a colour buffer: each cell becomes a round, slightly soft dot on a
// near-black grid, bright dots bloom, and every dot has its own small brightness error.
// Per frame: one putImageData on a 96×104 canvas, a nearest-neighbour upscale to a whole-pixel
// pitch, one multiply by a cached mask, and one glow layer (scaled up in two smooth steps) added
// with 'lighter'.
import { W, H, render } from './scene.js';

const KNEE = 0.82; // above this, colours roll off softly instead of clipping
// The curves are worked out once, finer than a screen can show, and looked up after that.
const curve = (n, fine, f) => Float32Array.from({ length: n * fine + 1 }, (_, k) => f((k + 0.5) / fine));
const TONE = curve(3, 2048, (v) => (KNEE + (1 - KNEE) * (1 - Math.exp(-(v - KNEE) / (1 - KNEE)))) * 255);

function tone(v) {
  if (v <= KNEE) return v < 0 ? 0 : v * 255;
  return v < 3 ? TONE[(v * 2048) | 0] : 255;
}

// separable box blur of a picture with c numbers a dot, in place (uses tmp). The window slides: one number
// goes in, one falls out, whatever its size.
function pass(from, to, r, lines, line, n, step, c) {
  const last = (n - 1) * step, reach = r * step, k = 1 / (2 * r + 1);
  for (let l = 0; l < lines; l++) for (let q = 0; q < c; q++) {
    const o = l * line + q;
    let sum = from[o] * (r + 1);
    for (let i = 1; i <= r; i++) sum += from[o + i * step];
    for (let i = 0; i <= last; i += step) {
      to[o + i] = sum * k;
      sum += from[o + (i + reach + step > last ? last : i + reach + step)] - from[o + (i < reach ? 0 : i - reach)];
    }
  }
}
function blur(src, tmp, r, c = 3) {
  pass(src, tmp, r, H, W * c, W, c, c);
  pass(tmp, src, r, W, c, H, W * c, c);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// One dot: a round, slightly soft white disc in a pitch × pitch tile. Solid to 80% of its radius,
// gone at the radius (DOT_R of the pitch): big, bright dots with a thin dark gutter between them.
const DOT_R = 0.47;
function dotTile(pitch) {
  const tile = makeCanvas(pitch, pitch), d = tile.getContext('2d');
  const r = pitch * DOT_R, c = pitch / 2;
  const g = d.createRadialGradient(c, c, 0, c, c, r);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.8, 'rgba(255,255,255,1)');
  g.addColorStop(0.92, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  d.fillStyle = g;
  d.fillRect(0, 0, pitch, pitch);
  return tile;
}

// The vignette, per cell: 1 in the middle, ~0.62 in the corners.
const VIG = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const dx = (x + 0.5) / W - 0.5, dy = (y + 0.5) / H - 0.48;
  VIG[y * W + x] = 1 - 0.38 * Math.min(1, Math.max(0, (Math.hypot(dx, dy) - 0.22) / 0.5)) ** 1.3;
}

const cellHash = (i, n) => {
  let h = Math.imul(i + 1, 0x27d4eb2d) ^ Math.imul(n + 13, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

// The mask: a near-black field with one disc per cell (each a touch brighter or dimmer than its
// neighbours), darkened toward the corners. Every dot is drawn at a whole-pixel position, so all
// dots are identical: no moiré lines across the picture.
function buildMask(pitch) {
  const cw = W * pitch, ch = H * pitch;
  // how strong each dot is, one point a cell
  const cells = makeCanvas(W, H), k = cells.getContext('2d'), im = k.createImageData(W, H);
  for (let i = 0; i < W * H; i++) im.data[i * 4 + 3] = (0.9 + 0.1 * cellHash(i, 1)) * VIG[i] * 255;
  k.putImageData(im, 0, 0);
  // the same disc everywhere, in one stroke; then its strength; then the dark field behind it all
  const mask = makeCanvas(cw, ch), m = mask.getContext('2d');
  m.fillStyle = m.createPattern(dotTile(pitch), 'repeat');
  m.fillRect(0, 0, cw, ch);
  m.imageSmoothingEnabled = false;
  m.globalCompositeOperation = 'destination-in';
  m.drawImage(cells, 0, 0, cw, ch);
  m.globalCompositeOperation = 'destination-over';
  m.fillStyle = 'rgb(16,17,18)';
  m.fillRect(0, 0, cw, ch);
  return mask;
}

// Smaller dots give less light. Every frame gets a little gain; dark frames (night, storm) also get
// their darks and mids lifted back, so the lamps and the rain still read. Bright skies are left alone.
// Exposure, like a camera's: each frame is metered and brought toward one brightness, so a monsoon
// afternoon or a Diwali night is as bright on screen as a summer noon (the dark sky turns a rich blue,
// not grey). Night may sit a little lower than day. Then the colour is pushed a touch, since the
// black gutters wash it out.
const TARGET_DAY = 0.48, TARGET_NIGHT = 0.44, EXPOSE_MAX = 6, SAT = 1.32;
const LEVELS_TOP = 0.95, LEVELS_MAX = 2.2; // how far a flat frame may be stretched
const AMBIENT_GLOW = 0.16;              // every lit dot spills a little light into the gutters
const GAIN = 1, NIGHT_LIFT = 0.22;
const lift = (v, night) => { const u = (v - 0.35) / 0.55; return v * (GAIN + night * (1 - (u < 0 ? 0 : u > 1 ? 1 : u))); };
const BLOOM = 0.5;   // how much the glow adds
const knee = (v) => 255 * (1 - Math.exp(-v / 255)); // soft ceiling for the glow, like tone()

const KNEES = curve(2048, 4, knee), soft = (v) => (v < 8192 ? KNEES[v | 0] : 255);

export function createRenderer(canvas, opts = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const base = makeCanvas(W, H), bctx = base.getContext('2d');
  const W2 = W * 2, H2 = H * 2;
  const glow = makeCanvas(W2, H2), gctx = glow.getContext('2d');
  const baseImg = bctx.createImageData(W, H), glowImg = gctx.createImageData(W2, H2);
  const light = new Float32Array(W * H * 3), wide = new Float32Array(W2 * H * 3), lit = new Float64Array(W * H * 3);
  const glowA = new Float32Array(W * H * 3), glowB = new Float32Array(W * H * 3), tmp = new Float32Array(W * H * 3);
  const lum = new Float32Array(W * H), lumTmp = new Float32Array(W * H);
  const hist = new Uint32Array(256);
  const breath = [new Float32Array(W * H), new Float32Array(W * H)], breathOf = [-1, -1]; // each dot's own brightness, this step and the next
  let mask = null, pitch = 0;
  let calm = !!opts.calm;

  // Size to the largest whole-pixel dot pitch that fits; returns the CSS size the canvas should take
  // so that one canvas pixel is one device pixel.
  function size(cssW, cssH, dpr = 1) {
    const p = Math.max(2, Math.floor(Math.min((cssW * dpr) / W, (cssH * dpr) / H)));
    if (p !== pitch || !mask) {
      pitch = p;
      canvas.width = W * p; canvas.height = H * p;
      mask = buildMask(p);
    }
    return { pitch, width: (W * pitch) / dpr, height: (H * pitch) / dpr };
  }

  function draw(t) {
    const out = render(t, { calm });
    const rgb = out.rgb, px = baseImg.data;
    // each dot breathes a little (±2.5%), on a cycle that closes with the year (6 steps a second)
    const step = ((t * 6) % 144 + 144) % 144, n0 = Math.floor(step), f = step - n0, n1 = (n0 + 1) % 144;
    const life = calm ? 0.0125 : 0.025, frame = Math.floor(((t * 30) % 720 + 720) % 720);
    if (breathOf[1] === n0) { breath.reverse(); breathOf.reverse(); }
    [n0, n1].forEach((n, k) => { if (breathOf[k] !== n) { breathOf[k] = n; for (let i = 0; i < W * H; i++) breath[k][i] = cellHash(i, n); } });
    const [now, next] = breath;
    let mean = 0;
    for (let j = 0; j < W * H * 3; j += 3) mean += 0.3 * rgb[j] + 0.55 * rgb[j + 1] + 0.15 * rgb[j + 2];
    const m = mean / (W * H), dark = Math.min(1, Math.max(0, (0.4 - m) / 0.25));
    const target = TARGET_DAY + (TARGET_NIGHT - TARGET_DAY) * dark;
    const expose = Math.min(EXPOSE_MAX, Math.max(1, target / Math.max(0.02, m * (1 + NIGHT_LIFT * dark))));
    // levels: a flat frame (fog, haze) is stretched so its darkest and lightest dots sit apart again
    hist.fill(0);
    const night = NIGHT_LIFT * dark;
    for (let j = 0; j < W * H * 3; j += 3) {
      const r = lit[j] = lift(rgb[j], night) * expose, g = lit[j + 1] = lift(rgb[j + 1], night) * expose, b = lit[j + 2] = lift(rgb[j + 2], night) * expose;
      const l = (0.3 * r + 0.55 * g + 0.15 * b) * 170;
      hist[l < 0 ? 0 : l > 255 ? 255 : l | 0]++;
    }
    const pct = (q) => { let acc = 0; for (let k = 0; k < 256; k++) { acc += hist[k]; if (acc >= q * W * H) return k / 170; } return 1.5; };
    const lo = pct(0.02) * 0.65, hi = Math.max(lo + 0.05, pct(0.97));
    const stretch = Math.min(LEVELS_MAX, Math.max(1, (LEVELS_TOP - lo) / (hi - lo)));
    for (let i = 0, j = 0, p = 0; i < W * H; i++, j += 3, p += 4) {
      const jit = 1 + life * (2 * (now[i] * (1 - f) + next[i] * f) - 1);
      const dither = (cellHash(i, 1000 + frame) - 0.5) * 4;
      let r = lo + (lit[j] - lo) * stretch, g = lo + (lit[j + 1] - lo) * stretch, b = lo + (lit[j + 2] - lo) * stretch;
      const l = 0.3 * r + 0.55 * g + 0.15 * b;
      r = l + (r - l) * SAT; g = l + (g - l) * SAT; b = l + (b - l) * SAT; // tone() takes what fell below nought as nought
      px[p] = tone(r * jit) + dither; px[p + 1] = tone(g * jit) + dither;
      px[p + 2] = tone(b * jit) + dither; px[p + 3] = 255;
      lum[i] = Math.max(rgb[j], rgb[j + 1], rgb[j + 2]);
    }
    // only dots brighter than their surroundings bloom: lamps, flames, sparks, not a bright sky
    lumTmp.set(lum);
    blur(lumTmp, tmp, 3, 1);
    for (let i = 0, j = 0; i < W * H; i++, j += 3) {
      const v = lum[i], k = (Math.max(0, v - Math.max(0.8, lumTmp[i] + 0.12)) / Math.max(1e-3, v) + AMBIENT_GLOW * expose * Math.min(1, v * 1.4)) * VIG[i];
      glowA[j] = rgb[j] * k; glowA[j + 1] = rgb[j + 1] * k; glowA[j + 2] = rgb[j + 2] * k;
    }
    glowB.set(glowA);
    blur(glowA, tmp, 1);
    blur(glowB, tmp, 3);
    // the glow goes up in two smooth steps (here to 2×, softened, then to the canvas), so sparks
    // get round halos rather than diamonds
    for (let j = 0; j < W * H * 3; j++) light[j] = glowA[j] * 190 + glowB[j] * 260;
    // Twice as wide, then twice as high. A new point lies a quarter or three quarters of the way between two dots,
    // and is softened with its neighbours (a quarter, a half, a quarter): together that is 5, 10 and 1 sixteenths of the
    // dot before, the dot itself and the dot after for the first point of a dot, and 1, 10 and 5 for its second.
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 6) {
      const j = (y * W + x) * 3, a = x ? j - 3 : j, b = x < W - 1 ? j + 3 : j;
      for (let c = 0; c < 3; c++) {
        const l = light[a + c], m = light[j + c] * 0.625, r = light[b + c];
        wide[o + c] = l * 0.3125 + m + r * 0.0625;
        wide[o + 3 + c] = l * 0.0625 + m + r * 0.3125;
      }
    }
    // the table is looked up four steps to a level
    const ga = glowImg.data, line = W2 * 3;
    for (let y = 0; y < H; y++) {
      const m0 = y * line, up = y ? -line : 0, down = y < H - 1 ? line : 0;
      for (let x = 0, p = y * 2 * W2 * 4, q = p + W2 * 4; x < line; x += 3, p += 4, q += 4) {
        const j = m0 + x;
        let l = wide[j + up], m = wide[j] * 2.5, r = wide[j + down];
        ga[p] = soft(l * 1.25 + m + r * 0.25); ga[q] = soft(l * 0.25 + m + r * 1.25);
        l = wide[j + 1 + up]; m = wide[j + 1] * 2.5; r = wide[j + 1 + down];
        ga[p + 1] = soft(l * 1.25 + m + r * 0.25); ga[q + 1] = soft(l * 0.25 + m + r * 1.25);
        l = wide[j + 2 + up]; m = wide[j + 2] * 2.5; r = wide[j + 2 + down];
        ga[p + 2] = soft(l * 1.25 + m + r * 0.25); ga[q + 2] = soft(l * 0.25 + m + r * 1.25);
        ga[p + 3] = ga[q + 3] = 255;
      }
    }
    bctx.putImageData(baseImg, 0, 0);
    gctx.putImageData(glowImg, 0, 0);
    const cw = canvas.width, ch = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base, 0, 0, cw, ch);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.globalAlpha = BLOOM;
    ctx.drawImage(glow, 0, 0, cw, ch);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return out;
  }

  return { size, draw, setCalm: (v) => { calm = !!v; }, W, H };
}
