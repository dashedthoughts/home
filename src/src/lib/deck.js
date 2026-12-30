// The deck, without a page: where everything lies, how the record moves, when the deck comes and when it goes (components/Deck.jsx draws it).
// It is REDLINE's loading screen, and a place of its own where one just plays records (#/records, and the garage).

export const TURN = 1800, TAU = 0.42; // one turn at 33 and a third takes this long (ms); how fast the record finds back to it (s)
export const RIM = 0.955, END = 0.415; // where the arm begins and where it ends, in parts of the record: the first groove and the last one beside the label
export const REST = 1.085; // the arm put away, beside the record
const REACH = 1.17, ARM = 1.02; // how far the arm's post stands from the middle, and how long the arm is
const DEG = 180 / Math.PI;

/** the needle's place for how far the loading is, in parts of the record */
export const grooveAt = (p) => RIM + (END - RIM) * Math.max(0, Math.min(1, p));
/** how far the arm is swung out of the line to the middle, in degrees, with its needle at r */
export const swing = (r) => Math.acos((REACH ** 2 + ARM ** 2 - r ** 2) / (2 * REACH * ARM)) * DEG;
/** seconds of record (or turns, or whatever a runs in) after t seconds, let go at speed v (1 = its own). to = the speed it finds: 1, or 0 for a deck switched off */
export const glide = (a, v, t, to = 1) => a + to * t + (v - to) * TAU * (1 - Math.exp(-t / TAU));
export const speedAt = (v, t, to = 1) => to + (v - to) * Math.exp(-t / TAU);

/** what the notch and the home bar take */
export const notch = () => { const p = document.createElement('i'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(p); const q = getComputedStyle(p), v = { t: parseFloat(q.paddingTop) || 0, r: parseFloat(q.paddingRight) || 0, b: parseFloat(q.paddingBottom) || 0, l: parseFloat(q.paddingLeft) || 0 }; p.remove(); return v; };
/** where everything lies in a window of w by h. safe = what the notch and the home bar take. stay = room for the songs too. All in pixels from the top left */
export function layout(w, h, safe = {}, stay = false) {
  if (w / h < 0.9) { w = Math.max(240, w); h = Math.max(360, h); } else { w = Math.max(520, w); h = Math.max(120, h); } // a window smaller than this shows a part of it: worked out for less, circles come out smaller than nothing and the page breaks
  const { l = 0, r = 0, t = 0, b = 0 } = safe, tall = w / h < 0.9, low = !tall && h <= 520, g = tall || low ? 14 : Math.max(18, Math.min(30, w * 0.018)), kind = tall ? 'tall' : low ? 'low' : 'wide';
  let R, cx, cy, post, side; // side = the crate and the words, x y w h
  if (tall) { const wide = Math.min(560, w - l - r), top = h - b - (stay ? (h - b - t < 600 ? 356 : h - b - t < 740 ? 388 : 434) : h - b - t < 600 ? 238 : 268); side = { x: (w - wide) / 2, y: top, w: wide, h: h - top }; R = Math.min(0.82 * w, (top - t) * 0.62, (top - t - 74) / 1.47); /* the last one: the arm's post stays clear of the button above it */ cx = w * 0.41; cy = top - R * 0.36; post = 58; }
  else { const cw = Math.round(low ? (stay ? Math.max(284, Math.min(312, w * 0.37)) : Math.max(226, Math.min(264, w * 0.3))) : Math.max(stay ? 310 : 290, Math.min(400, w * 0.215))); side = { x: w - r - g - cw, y: t, w: cw, h: h - t - b }; cx = l + (low ? 0.31 : 0.345) * w; R = Math.min((low ? 0.78 : 0.63) * h, (side.x - g - cx) / 1.19); cy = h * (low ? 0.98 : 0.93); post = 37; }
  const a = post / DEG, px = cx + REACH * R * Math.cos(a), py = cy - REACH * R * Math.sin(a), home = 180 - post; // home = from the post to the middle of the record, in degrees, the way a page turns (clockwise)
  return { kind, stay, w, h, g, R, cx, cy, px, py, len: ARM * R, home, side };
}
/** the arm's angle on the page. It comes down from the rim to the label along the top of the record, where nothing hides it */
export const armAngle = (L, p) => L.home + swing(grooveAt(p));
/** the same for a needle at r, and back: how far from the middle the needle is with the arm at this angle. Inside the last groove it goes no further */
export const armAt = (L, r) => L.home + swing(r);
export const reachAt = (L, a) => { let s = (a - L.home) % 360; if (s > 180) s -= 360; if (s < -180) s += 360; return s <= 0 ? REACH - ARM : Math.sqrt(REACH ** 2 + ARM ** 2 - 2 * REACH * ARM * Math.cos(Math.min(170, s) / DEG)); };
/** which part of the song (0 to 1) lies under a needle at r */
export const partAt = (r) => Math.max(0, Math.min(1, (RIM - r) / (RIM - END)));
/** 65 -> 1:05 */
export const mmss = (s) => { const n = Math.max(0, Math.floor(s || 0)), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(n % 60).padStart(2, '0')}`; };
/** where the needle stands on the page then */
export const needle = (L, p) => { const a = armAngle(L, p) / DEG; return { x: L.px + L.len * Math.cos(a), y: L.py + L.len * Math.sin(a) }; };

/** When the deck comes and when it goes. It comes only if the load takes longer than a moment; when the game is ready it goes at once, unless a hand is
    on the record or has only just let go. after(ms, f) hands back a way to call it off; tell(what): 'show' | 'hold' (ready, and waiting for the hand) | 'leave' */
export function createGate({ after, now, tell, wait = 1200, /* 0: it is there from the first picture on */ least = 900, linger = 2500, near = 0.86 }) {
  let p = 0, shown = false, at = 0, ready = false, left = false, hands = 0, last = -1e9, held = false; const off = new Set();
  const later = (ms, f) => { const stop = after(ms, () => { off.delete(stop); f(); }); off.add(stop); }, clear = () => { off.forEach((f) => f()); off.clear(); };
  const come = () => { if (left || ready || shown) return; shown = true; at = now(); tell('show'); }, go = () => { if (left) return; left = true; clear(); tell('leave'); };
  const look = () => { if (left || !ready) return; clear(); if (!shown) { go(); return; } const hand = last + linger - now(), rest = Math.max(hand, at + least - now()); if ((hands || hand > 0) && !held) { held = true; tell('hold'); } if (hands) return; if (rest <= 0) go(); else later(rest, look); };
  return {
    open() { if (!wait) { come(); return; } later(wait, () => { if (p < near) come(); else later(1200, come); }); }, // nearly there: it would only flash
    /** nothing is loading here: it is there at once, and goes only when it is told to */
    stay() { come(); },
    /** how far it is, 0 to 1. Never backwards */
    step(v) { if (v > p) p = Math.min(1, v); return p; },
    ready() { if (ready) return; ready = true; p = 1; look(); },
    down() { hands++; last = now(); if (ready) look(); }, up() { hands = Math.max(0, hands - 1); last = now(); if (ready) look(); }, /** a key, a letter typed */ touch() { last = now(); if (ready) look(); },
    /** the button, or Enter */ press() { if (ready) go(); return ready; }, /** to the garage, ready or not */ skip: go,
    get: () => p, shown: () => shown, isReady: () => ready, left: () => left, stop() { left = true; clear(); },
  };
}

// ---------------------------------------------------------------- the picture: a few flat shapes, cut by chance but always the same
const dice = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const box = (x, y, w, h) => `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}z`;
/** the city behind the window: two rows of houses, and lit panes in two lots, one for each half of the beat. dark = the panes without a light, masts = the tips of the aerials. bars = the window's own, [x, y, w, h]: no pane lies under one */
export function city(x, y, w, h, u, bars = []) {
  const rnd = dice(41), far = [], near = [], lit = ['', ''], warm = ['', ''], dark = [], panes = [], masts = []; const base = y + h;
  for (let q = x - u; q < x + w; ) { const b = u * (2.2 + rnd() * 3.4), t = h * (0.42 + 0.36 * rnd()); far.push(box(q, base - t, b + 1, t)); q += b; }
  for (let q = x - u * 2; q < x + w; ) {
    const b = Math.round(u * (3.6 + rnd() * 4.2)), t = h * (0.2 + 0.4 * rnd()), top = base - t; near.push(box(q, top, b, t)); if (rnd() > 0.7) { near.push(box(q + b * 0.42, top - u * 1.7, u * 0.18, u * 1.7)); masts.push([q + b * 0.42 + u * 0.09, top - u * 1.7]); }
    const cols = Math.max(2, Math.floor((b - u) / (u * 1.05))), pad = (b - cols * u * 1.05 + u * 0.5) / 2; for (let c = 0; c < cols; c++) for (let r = 0; r * u * 1.35 < t - u; r++) {
      const on = rnd() > 0.52, k = on && rnd() > 0.5 ? 1 : 0, X = q + pad + c * u * 1.05, Y = top + u * 0.8 + r * u * 1.35, hidden = X < x + 3 || X + u > x + w || bars.some((s) => X < s[0] + s[2] + 3 && X + u * 0.55 + 5 > s[0] && Y < s[1] + s[3] + 3 && Y + u * 0.72 + 5 > s[1]);
      if (!on) { if (!hidden) dark.push([X, Y, u * 0.55, u * 0.72]); continue; } if (hidden) { rnd(); continue; } const d = box(X, Y, u * 0.55, u * 0.72); panes.push([X, Y, u * 0.55, u * 0.72]); if (rnd() > 0.76) warm[k] += d; else lit[k] += d;
    }
    q += b + (rnd() > 0.6 ? u * 0.9 : 0);
  }
  return { far: far.join(''), near: near.join(''), lit, warm, panes, dark, masts };
}

/** a tone laid down in print dots on a slanted grid: size(y) is how much of it stands there, 0 to 1. A row is one line of nothing but round ends: three thousand dots in seventy lines.
    What it hands back goes into a group with a stroke, its ends round and its dashes 0 long, s apart */
export function dots(x, y, w, h, s, size) {
  let d = ''; for (let j = 0; j * s * 0.5 < h; j++) { const X = x + (j % 2 ? 0.75 : 0.25) * s, Y = y + (j + 0.5) * s * 0.5, r = s * 0.36 * Math.sqrt(Math.max(0, Math.min(1, size(Y)))); if (r > 0.5) d += `<path stroke-width="${(2 * r).toFixed(2)}" d="M${X.toFixed(1)} ${Y.toFixed(1)}h${((Math.ceil(w / s) - 1) * s + 0.1).toFixed(1)}"/>`; }
  return d;
}

/** The vinyl, painted once: every groove a ring of its own shade, four gaps between the songs, and the light on it. It stands still: only label and tape turn */
export function vinyl(c, R, dpr) {
  const n = Math.round(R * 2 * dpr), x = c.getContext('2d'), m = n / 2, rnd = dice(97); if (c.width !== n) { c.width = c.height = n; } x.clearRect(0, 0, n, n);
  const disc = (r, f) => { x.beginPath(); x.arc(m, m, r, 0, Math.PI * 2); x.fillStyle = f; x.fill(); }; disc(m - 0.5, '#0a0913'); x.lineWidth = Math.max(1, dpr * 0.75);
  const gaps = [0.83, 0.7, 0.575, 0.485]; for (let r = m * 0.965; r > m * 0.4; r -= x.lineWidth * 1.7) { const q = r / m, gap = gaps.some((s) => Math.abs(q - s) < 0.0045), v = gap ? 0 : 0.035 + 0.085 * rnd() * (0.6 + 0.4 * Math.sin(q * 60)); x.strokeStyle = `rgba(214,206,255,${v.toFixed(3)})`; x.beginPath(); x.arc(m, m, r, 0, Math.PI * 2); x.stroke(); }
  if (x.createConicGradient) { // the lamp in the grooves: two fans, warm on its side and cold on the window's
    x.save(); x.beginPath(); x.arc(m, m, m * 0.968, 0, Math.PI * 2); x.arc(m, m, m * 0.4, 0, Math.PI * 2, true); x.clip(); x.globalCompositeOperation = 'lighter';
    for (const [a, wide, col] of [[-0.62, 0.3, '255,150,96'], [-0.62 + Math.PI, 0.3, '255,150,96'], [-2.2, 0.24, '126,132,255'], [-2.2 + Math.PI, 0.24, '126,132,255']]) { const g = x.createConicGradient(a - wide, m, m), k = wide / Math.PI; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(k * 0.62, `rgba(${col},.1)`); g.addColorStop(k, `rgba(${col},.34)`); g.addColorStop(k * 1.24, `rgba(${col},.12)`); g.addColorStop(k * 2, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, n, n); }
    x.restore(); x.save(); x.globalCompositeOperation = 'source-atop'; for (const s of gaps) { x.lineWidth = m * 0.006; x.strokeStyle = 'rgba(6,5,12,.62)'; x.beginPath(); x.arc(m, m, m * s, 0, Math.PI * 2); x.stroke(); } x.restore();
  }
  x.lineWidth = dpr * 1.2; x.strokeStyle = 'rgba(226,218,255,.3)'; x.beginPath(); x.arc(m, m, m - dpr, 0, Math.PI * 2); x.stroke();
}
