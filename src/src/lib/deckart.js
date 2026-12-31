// The deck of the loading screen as a drawing, in plain markup: the room, the record's label, the arm, the crate. Two draw with it, and that is why it stands alone:
// the page itself, before any script of the game has come (deckstill.js, put into index.html by build.mjs), and the real deck (components/Deck.jsx). So nothing jumps when one takes the other's place.
import { armAngle, grooveAt, city, dots } from './deck.js';
import { PLAYLISTS } from '../game/tunes.js';

export const CREAM = '#f6e3bf', RED = '#ff5238', NIGHT = '#17143a';
/** markup with its numbers cut short, or a picture of the city would be twice as long */
const t = (s, ...v) => s.reduce((a, q, i) => { const x = v[i - 1]; return a + (typeof x === 'number' ? +x.toFixed(2) : x ?? '') + q; });
const P = (fill, d, more = '') => t`<path fill="${fill}" d="${d}"${more}/>`, O = (cx, cy, r, fill) => t`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`, B = (x, y, w, h) => t`M${x} ${y}h${w}v${h}h${-w}z`;
const tone = (ink, rows, s, more = '') => t`<g stroke="${ink}" stroke-linecap="round" stroke-dasharray="0 ${s}"${more}>${rows}</g>`;
export const box = (x, y, w, h = w) => t`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;

const beam = (lamp, side, w, h) => t`M${lamp.x - lamp.r * 0.9} ${lamp.y + lamp.r * 0.5}L${side.x - side.w * 0.14} ${h}H${w}V${lamp.y + side.w * 0.62}L${lamp.x + lamp.r * 0.9} ${lamp.y + lamp.r * 0.5}z`;
/** where everything of the room is in this window: the box of the loudspeaker, the window with its bars and its town, the lamp */
export function plan(L) {
  const { kind, w, h, R, cx, cy, px, py, side } = L, tall = kind === 'tall', low = kind === 'low', edge = Math.max(4, R * 0.017), sill = cy - R * (tall ? 0.6 : 0.845);
  const S = { x: tall ? w * 0.045 : Math.max(low ? 14 : 24, w * 0.022), w: w * (tall ? 0.25 : 0.105) }, mid = S.x + S.w / 2, seen = Math.min(sill, cy - Math.sqrt(Math.max(0, R * R - (cx - mid) ** 2))), cone = { r: S.w * 0.34, x: mid }, horn = { r: S.w * 0.13, x: mid }; // seen: where the record or the deck begins to hide the loudspeaker
  cone.y = seen - S.w * 0.5; horn.y = cone.y - S.w * 0.66; S.y = horn.y - S.w * 0.27; const one = S.y < (tall ? 0 : -9); if (one) { cone.y -= S.w * 0.16; S.y = cone.y - S.w * 0.52; } /* no room for both: the big cone alone */ S.h = sill - S.y;
  const W = { x: S.x + S.w + w * (tall ? 0.06 : 0.035), y: tall ? 0 : h * 0.075 }; W.w = (tall ? w + 20 : side.x - w * 0.045) - W.x; W.h = sill - W.y;
  const bars = [[W.x + W.w * (tall ? 0.42 : 0.36), W.y, edge, W.h], ...(tall ? [] : [[W.x + W.w * 0.36, W.y + W.h * 0.3, W.w * 0.64, edge]])], u = Math.max(5, Math.min(15, W.w / 58)), board = tall ? { x: px - R * 0.19, y: py - R * 0.19 } : null; // board: upright, the corner of the deck the arm stands on
  // the two lights of the room, in print dots: the town's own glow over the roofs, and the lamp
  const lamp = tall ? null : { x: side.x + side.w * 0.5, y: low ? -side.w * 0.3 : h * 0.085, r: side.w * 0.2 }, s = Math.max(6, Math.min(16, w / 122)), top = lamp ? lamp.y + lamp.r * 0.57 : 0, far = h * (L.stay ? 0.15 : low ? 0.6 : 0.33); /* gone where the words begin */
  const glow = dots(W.x, W.y, W.w, W.h * 0.66, s, (Y) => ((Y - W.y) / W.h - 0.1) * 1.5), shine = lamp && !(low && L.stay) ? dots(side.x - side.w * 0.2, Math.max(0, top), w - side.x + side.w * 0.2, far, s, (Y) => 0.95 * (1 - (Y - top) / far) ** 1.5) : '';
  const street = tall ? W.y + W.h * 0.62 : 0, town = city(W.x, W.y, W.w, W.h * (tall ? 0.62 : 1), u, board ? [...bars, [board.x, board.y, w, h]] : bars);
  return { S, W, bars, sill, edge, board, street, town, cone, horn: one ? null : horn, lamp, shine, glow, s, off: Math.max(1.4, R * 0.0045) };
}
/** The room, drawn once for this window: wall, window, city, the box of the loudspeaker, the deck under the record */
export function room(L) {
  const { w, h, kind, side } = L, { S, W, bars, sill, edge, board, street, town, cone, horn, lamp, shine, glow, s, off } = plan(L), tall = kind === 'tall', wide = tall ? w : side.x - side.w * 0.14, frame = t`width="${W.w}" height="${W.h}" viewBox="${W.x} ${W.y} ${W.w} ${W.h}"`;
  return t`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${P('#231f52', B(0, 0, w, h))}`
    + (lamp ? t`<clipPath id="dk-cone"><path d="${beam(lamp, side, w, h)}"/></clipPath>${P('#4a2a52', beam(lamp, side, w, h))}${tone('#a8504c', shine, s, ' clip-path="url(#dk-cone)"')}${P(NIGHT, B(lamp.x - 1, 0, 2, lamp.y))}${P(RED, t`M${lamp.x - lamp.r} ${lamp.y + lamp.r * 0.5}a${lamp.r} ${lamp.r * 0.62} 0 0 1 ${lamp.r * 2} 0z`, t` transform="translate(${off} ${off})"`)}${P(CREAM, B(lamp.x - lamp.r, lamp.y + lamp.r * 0.5, lamp.r * 2, lamp.r * 0.07))}` : '')
    + P('#363a9c', B(W.x, W.y, W.w, W.h)) + t`<svg x="${W.x}" y="${W.y}" ${frame}>` + tone('#7c4590', glow, s) + P('#2a2a78', town.far) + P(NIGHT, town.near + (street ? B(W.x, street - 1, W.w, h) : '')) + '</svg>'
    + bars.map((b) => P('#231f52', B(...b))).join('') + P('#110e2b', B(0, sill, wide, h - sill)) + P('#5a3560', B(0, sill, wide, Math.max(1.5, edge * 0.4)))
    + P(NIGHT, B(S.x, S.y, S.w, S.h)) + P('#5a3560', B(S.x + S.w - edge * 0.7, S.y, edge * 0.7, S.h)) + O(cone.x, cone.y, cone.r * 1.16, '#0c0a20') + (horn ? O(horn.x, horn.y, horn.r * 1.25, '#0c0a20') : '')
    + (board ? P('#110e2b', B(board.x, board.y, w - board.x, h - board.y)) + P('#5a3560', B(board.x, board.y, w - board.x, 2)) : '') + '</svg>'
    + [0, 1].map((k) => t`<svg class="dk-lit dk-lit--${k}" style="left:${W.x}px;top:${W.y}px" ${frame}><g transform="translate(${off} ${off * 0.8})">${P(RED, town.lit[k])}</g>${P(CREAM, town.lit[k])}${P(RED, town.warm[k])}</svg>`).join('')
    + [cone, horn].map((c, i) => c && t`<svg class="dk-cone" style="${box(c.x - c.r * 1.1, c.y - c.r * 1.1, c.r * 2.2)}" viewBox="-110 -110 220 220">${O(0, 0, 100, i ? CREAM : RED)}${O(0, 0, 86, '#1b1744')}${i ? '' : O(0, 0, 58, '#231f52')}${O(0, 0, 34, i ? RED : CREAM)}</svg>`).join('');
}

/** the label: a rev counter, with the needle's last stretch in full ink. The tape beside it is what shows that the record turns */
export function label() {
  let d = ''; for (let i = 0; i < 41; i++) { const a = (-210 + i * 6) / 57.29578, big = i % 5 === 0, r = big ? 76 : 83, k = i > 32; d += t`<path stroke-width="${big ? 3.4 : k ? 2.6 : 1.3}" stroke="${k ? CREAM : NIGHT}" d="M${r * Math.cos(a)} ${r * Math.sin(a)}L${89 * Math.cos(a)} ${89 * Math.sin(a)}"/>`; }
  const word = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
  return `<i></i><div><svg viewBox="-105 -105 210 210">${O(0, 0, 100, CREAM)}${O(0.9, 0.7, 97.4, RED)}<g>${d}</g><text class="dk-name" y="-26" text-anchor="middle" textLength="112" lengthAdjust="spacingAndGlyphs" fill="${CREAM}">REDLINE</text><g class="dk-small" fill="${NIGHT}">${word(-46, 5, 'SIDE A')}${word(46, 5, '33 RPM')}${word(0, 40, 'Night pressing')}</g>${O(0, 0, 7, '#0a0913')}</svg></div>`;
}

/** the arm, lying along the line from its post to the needle: pipe, head and weight */
export function arm(L, shade = false) {
  const l = L.len, u = L.R / 100, c = (a) => (shade ? '#05040d' : a), D = t`M0 0C${l * 0.3} ${-5 * u} ${l * 0.62} ${-5 * u} ${l * 0.86} ${-1.2 * u}`, pipe = (ink, wide, more) => t`<path d="${D}" fill="none" stroke="${ink}" stroke-width="${wide * u}"${more}/>`;
  return t`<div><svg style="left:${-26 * u}px;top:${-20 * u}px" width="${l + 34 * u}" height="${40 * u}" viewBox="${-26 * u} ${-20 * u} ${l + 34 * u} ${40 * u}">` + (shade ? '' : O(0, 0, 11.5 * u, '#231f52') + O(0, 0, 8.4 * u, NIGHT))
    + P(c(RED), B(-22 * u, -4.6 * u, 13 * u, 9.2 * u)) + P(c(CREAM), B(-9 * u, -1.4 * u, 9 * u, 2.8 * u)) + pipe(c(CREAM), 2.5, ' stroke-linecap="round"') + (shade ? '' : pipe('#b98f7c', 0.7, t` transform="translate(0 ${0.85 * u})"`)) + O(0, 0, 4.6 * u, c(CREAM)) + (shade ? '' : O(0, 0, 1.8 * u, RED))
    + t`<g transform="translate(${l} 0) rotate(9)">${P(c(CREAM), t`M${-17 * u} ${-3.6 * u}h${13 * u}l${4.8 * u} ${2 * u}v${4.4 * u}l${-4.8 * u} ${1.4 * u}h${-13 * u}z`)}${shade ? '' : P(RED, B(-13 * u, -3.6 * u, 3.2 * u, 7.8 * u)) + P(RED, B(-1.1 * u, -1 * u, 1.9 * u, 2.6 * u))}</g></svg></div>`;
}

/** the sleeves of the front row */
export const LISTED = new Set(PLAYLISTS.map((p) => p.id));
/** what one can ask for: the playlists (one row), the artists of game/songs.js, our own beat, a link */
export const sleeves = (artists) => [...PLAYLISTS, ...artists, { id: 'house', name: 'House beat' }, { id: 'link', name: 'Paste a link' }];
export const FIRST = (phone) => [phone ? 'Tap to drop the needle' : 'Click to drop the needle', 'The city is still loading'];
/** where record and arm stand: two numbers for the sheet (styles/deck.css) */
export const pose = (L, p = 0) => ({ '--arm': `${armAngle(L, p).toFixed(3)}deg`, '--ring': grooveAt(p).toFixed(4) });

/** the whole of it, as it stands before anybody has touched it. The names of its parts are those of components/Deck.jsx */
export function deck(L, { artists, choice, phone }) {
  const { R, cx, cy, side } = L, at = (r) => box(cx - r, cy - r, 2 * r), post = t`left:${L.px}px;top:${L.py}px`, [big, small] = FIRST(phone);
  return `<section class="dk dk--${L.kind}" style="${Object.entries(pose(L)).map((q) => q.join(':')).join(';')}"><div class="dk-room">${room(L)}</div><canvas class="dk-disc" style="${at(R)}"></canvas><i class="dk-ring" style="${at(R)}"></i><div class="dk-turn" style="${at(R * 0.6)}">${label()}</div><div class="dk-grab" style="${at(R)}"></div><div class="dk-arm dk-arm--shade" style="${post}">${arm(L, true)}</div><div class="dk-arm" style="${post}">${arm(L)}</div>`
    + `<div class="dk-side" style="${box(side.x, side.y, side.w, side.h)}"><div class="dk-say"><p><b>${big}</b><span>${small}</span></p></div><div class="dk-crate">${sleeves(artists).map((q) => `<button type="button" class="dk-sleeve dk-sleeve--${q.id}${LISTED.has(q.id) ? ' dk-list' : ''}" data-id="${q.id}" aria-pressed="${choice === q.id}">${q.name}</button>`).join('')}</div></div><div class="dk-skips"><button type="button" class="dk-skip" data-id="skip">To the garage</button><button type="button" class="dk-skip" data-id="stay">Just play records</button></div></section>`;
}
