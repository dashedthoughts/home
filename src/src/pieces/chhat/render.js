// The LED-board look for a colour buffer: each cell becomes a round, slightly soft dot on a
// near-black grid, bright dots bloom, and every dot has its own small brightness error.
// Per frame: one putImageData on a 96×104 canvas, a nearest-neighbour upscale to a whole-pixel
// pitch, one multiply by a cached mask, and one glow layer (scaled up in two smooth steps) added
// with 'lighter'.
import { W, H, render } from './scene.js';

const KNEE = 0.82; // above this, colours roll off softly instead of clipping

function tone(v) {
  if (v <= KNEE) return v < 0 ? 0 : v * 255;
  return (KNEE + (1 - KNEE) * (1 - Math.exp(-(v - KNEE) / (1 - KNEE)))) * 255;
}

// separable box blur on a small float RGB buffer, in place (uses tmp)
function blur(src, tmp, r) {
  const n = 2 * r + 1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let a = 0, b = 0, c = 0;
      for (let k = -r; k <= r; k++) {
        const xx = x + k < 0 ? 0 : x + k >= W ? W - 1 : x + k, j = (y * W + xx) * 3;
        a += src[j]; b += src[j + 1]; c += src[j + 2];
      }
      const j = (y * W + x) * 3;
      tmp[j] = a / n; tmp[j + 1] = b / n; tmp[j + 2] = c / n;
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let a = 0, b = 0, c = 0;
      for (let k = -r; k <= r; k++) {
        const yy = y + k < 0 ? 0 : y + k >= H ? H - 1 : y + k, j = (yy * W + x) * 3;
        a += tmp[j]; b += tmp[j + 1]; c += tmp[j + 2];
      }
      const j = (y * W + x) * 3;
      src[j] = a / n; src[j + 1] = b / n; src[j + 2] = c / n;
    }
  }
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
  const mask = makeCanvas(cw, ch), m = mask.getContext('2d');
  m.fillStyle = 'rgb(16,17,18)';
  m.fillRect(0, 0, cw, ch);
  const tile = dotTile(pitch);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      m.globalAlpha = (0.9 + 0.1 * cellHash(y * W + x, 1)) * VIG[y * W + x];
      m.drawImage(tile, x * pitch, y * pitch);
    }
  }
  m.globalAlpha = 1;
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
const lift = (v, dark) => v * (GAIN + NIGHT_LIFT * dark * (1 - Math.min(1, Math.max(0, (v - 0.35) / 0.55))));
const BLOOM = 0.5;   // how much the glow adds
const knee = (v) => 255 * (1 - Math.exp(-v / 255)); // soft ceiling for the glow, like tone()

// single-channel box blur, in place
function blur1(src, tmp, r) {
  const n = 2 * r + 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 0;
    for (let k = -r; k <= r; k++) a += src[y * W + Math.min(W - 1, Math.max(0, x + k))];
    tmp[y * W + x] = a / n;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 0;
    for (let k = -r; k <= r; k++) a += tmp[Math.min(H - 1, Math.max(0, y + k)) * W + x];
    src[y * W + x] = a / n;
  }
}

export function createRenderer(canvas, opts = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const base = makeCanvas(W, H), bctx = base.getContext('2d');
  const W2 = W * 2, H2 = H * 2;
  const glow = makeCanvas(W2, H2), gctx = glow.getContext('2d');
  const baseImg = bctx.createImageData(W, H), glowImg = gctx.createImageData(W2, H2);
  const up = new Float32Array(W2 * H2 * 3), upTmp = new Float32Array(W2 * H2 * 3);
  const glowA = new Float32Array(W * H * 3), glowB = new Float32Array(W * H * 3), tmp = new Float32Array(W * H * 3);
  const lum = new Float32Array(W * H), lumTmp = new Float32Array(W * H);
  const hist = new Uint32Array(256);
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
    let mean = 0;
    for (let j = 0; j < W * H * 3; j += 3) mean += 0.3 * rgb[j] + 0.55 * rgb[j + 1] + 0.15 * rgb[j + 2];
    const m = mean / (W * H), dark = Math.min(1, Math.max(0, (0.4 - m) / 0.25));
    const target = TARGET_DAY + (TARGET_NIGHT - TARGET_DAY) * dark;
    const expose = Math.min(EXPOSE_MAX, Math.max(1, target / Math.max(0.02, m * (1 + NIGHT_LIFT * dark))));
    // levels: a flat frame (fog, haze) is stretched so its darkest and lightest dots sit apart again
    hist.fill(0);
    for (let j = 0; j < W * H * 3; j += 3) {
      const l = (0.3 * lift(rgb[j], dark) + 0.55 * lift(rgb[j + 1], dark) + 0.15 * lift(rgb[j + 2], dark)) * expose;
      hist[Math.min(255, Math.max(0, Math.floor(l * 170)))]++;
    }
    const pct = (q) => { let acc = 0; for (let k = 0; k < 256; k++) { acc += hist[k]; if (acc >= q * W * H) return k / 170; } return 1.5; };
    const lo = pct(0.02) * 0.65, hi = Math.max(lo + 0.05, pct(0.97));
    const stretch = Math.min(LEVELS_MAX, Math.max(1, (LEVELS_TOP - lo) / (hi - lo)));
    for (let i = 0, j = 0; i < W * H; i++, j += 3) {
      const jit = 1 + life * (2 * (cellHash(i, n0) * (1 - f) + cellHash(i, n1) * f) - 1);
      const dither = (cellHash(i, 1000 + frame) - 0.5) * 4;
      let r = lift(rgb[j], dark) * expose, g = lift(rgb[j + 1], dark) * expose, b = lift(rgb[j + 2], dark) * expose;
      r = lo + (r - lo) * stretch; g = lo + (g - lo) * stretch; b = lo + (b - lo) * stretch;
      const l = 0.3 * r + 0.55 * g + 0.15 * b;
      r = Math.max(0, l + (r - l) * SAT); g = Math.max(0, l + (g - l) * SAT); b = Math.max(0, l + (b - l) * SAT);
      px[i * 4] = tone(r * jit) + dither; px[i * 4 + 1] = tone(g * jit) + dither;
      px[i * 4 + 2] = tone(b * jit) + dither; px[i * 4 + 3] = 255;
      lum[i] = Math.max(rgb[j], rgb[j + 1], rgb[j + 2]);
    }
    // only dots brighter than their surroundings bloom: lamps, flames, sparks, not a bright sky
    lumTmp.set(lum);
    blur1(lumTmp, tmp, 3);
    for (let i = 0, j = 0; i < W * H; i++, j += 3) {
      const v = lum[i], k = (Math.max(0, v - Math.max(0.8, lumTmp[i] + 0.12)) / Math.max(1e-3, v) + AMBIENT_GLOW * expose * Math.min(1, v * 1.4)) * VIG[i];
      glowA[j] = rgb[j] * k; glowA[j + 1] = rgb[j + 1] * k; glowA[j + 2] = rgb[j + 2] * k;
    }
    glowB.set(glowA);
    blur(glowA, tmp, 1);
    blur(glowB, tmp, 3);
    // the glow goes up in two smooth steps (here to 2×, softened, then to the canvas), so sparks
    // get round halos rather than diamonds
    for (let y = 0; y < H2; y++) {
      const sy = Math.min(H - 1, Math.max(0, (y - 0.5) / 2)), y0 = Math.floor(sy), fy = sy - y0, y1 = Math.min(H - 1, y0 + 1);
      for (let x = 0; x < W2; x++) {
        const sx = Math.min(W - 1, Math.max(0, (x - 0.5) / 2)), x0 = Math.floor(sx), fx = sx - x0, x1 = Math.min(W - 1, x0 + 1);
        const o = (y * W2 + x) * 3;
        for (let c = 0; c < 3; c++) {
          const v = (q) => glowA[q + c] * 190 + glowB[q + c] * 260;
          const a = v((y0 * W + x0) * 3), b = v((y0 * W + x1) * 3), d = v((y1 * W + x0) * 3), e = v((y1 * W + x1) * 3);
          up[o + c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
        }
      }
    }
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const o = (y * W2 + x) * 3, l = (y * W2 + Math.max(0, x - 1)) * 3, r = (y * W2 + Math.min(W2 - 1, x + 1)) * 3;
      for (let c = 0; c < 3; c++) upTmp[o + c] = (up[l + c] + 2 * up[o + c] + up[r + c]) / 4;
    }
    const ga = glowImg.data;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const o = (y * W2 + x) * 3, u = (Math.max(0, y - 1) * W2 + x) * 3, d = (Math.min(H2 - 1, y + 1) * W2 + x) * 3, p = (y * W2 + x) * 4;
      for (let c = 0; c < 3; c++) ga[p + c] = knee((upTmp[u + c] + 2 * upTmp[o + c] + upTmp[d + c]) / 4);
      ga[p + 3] = 255;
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
