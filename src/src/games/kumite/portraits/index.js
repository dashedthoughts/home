// NEON KUMITE · the drawn portraits. Points in, picture out, sharp at any size.
import { pen, painted } from './pen.js';
import * as rin from './rin.js';
import * as rinFull from './full/rin.js';
import * as suzuFull from './full/suzu.js';
import * as sayoFull from './full/sayo.js';
import * as ganjiFull from './full/ganji.js';
import * as suzu from './suzu.js';
import * as sayo from './sayo.js';
import * as ganji from './ganji.js';
export const DRAWN = { rin, suzu, sayo, ganji };
// every cut is framed from the skull: heads the same size, eyes on the same line, whoever it is.
// head: skull height as a part of the picture's height, never wider than `wide` of its width · eye: where the eyes sit from the top · x: where the head stands
export const skull = (id) => { const m = DRAWN[id].marks; return Math.hypot(m.crown[0] - m.chin[0], m.crown[1] - m.chin[1]); };
export function frame(g, id, W, H, { head = 0.42, wide = 0.5, eye = 0.4, x = 0.5 } = {}) { const m = DRAWN[id].marks, s = Math.min(H * head, W * wide) / skull(id), cx = (m.crown[0] + m.chin[0] + m.eye[0]) / 3; g.translate(W * x - cx * s, H * eye - m.eye[1] * s); g.scale(s, s); return s; }
export const drawn = (id) => !!(DRAWN[id] && DRAWN[id].draw);
export function drawPortrait(g, id, alt) { const D = DRAWN[id]; if (!drawn(id)) return false; const C = alt && D.alt ? { ...D.pal, ...D.alt } : D.pal; const a = ((D.view.tilt || 0) * Math.PI) / 180; g.save(); g.lineJoin = 'round'; if (a) { g.translate(560, 484); g.rotate(a); g.translate(-560, -484); } // how the head is carried
  D.draw(pen(g, C.ink, C.weight), C); g.restore(); return true; }
// the whole figure, on a sheet 1000 wide and 1320 tall. The head is the portrait's own, set on the neck: chin says where [x, y], how large and how it is carried
const FULL = { rin: rinFull, suzu: suzuFull, sayo: sayoFull, ganji: ganjiFull };
export const stands = (id) => !!(FULL[id] && FULL[id].draw);
export function drawStanding(g, id, alt) { const F = FULL[id], D = DRAWN[id]; if (!stands(id)) return false; const C = alt && D.alt ? { ...D.pal, ...D.alt } : D.pal, T = painted(pen(g, C.ink, 0.86), C.ink), [cx, cy, s, a] = F.chin; g.save(); F.draw(T, C, () => { g.save(); g.translate(cx, cy); g.rotate((a * Math.PI) / 180); g.scale(s, s); g.translate(-(D.view.chin || [598, 722])[0], -(D.view.chin || [598, 722])[1]); D.draw(pen(g, C.ink, 1.5), C, 'head'); g.restore(); }); g.restore(); return true; }
