// NEON KUMITE · the drawn portraits. Points in, picture out, sharp at any size.
import { pen } from './pen.js';
import * as rin from './rin.js';
import * as suzu from './suzu.js';
import * as sayo from './sayo.js';
import * as ganji from './ganji.js';
export const DRAWN = { rin, suzu, sayo, ganji };
export const drawn = (id) => !!(DRAWN[id] && DRAWN[id].draw);
export function drawPortrait(g, id, alt) { const D = DRAWN[id]; if (!drawn(id)) return false; const C = alt && D.alt ? { ...D.pal, ...D.alt } : D.pal; const a = ((D.view.tilt || 0) * Math.PI) / 180; g.save(); g.lineJoin = 'round'; if (a) { g.translate(560, 484); g.rotate(a); g.translate(-560, -484); } // how the head is carried
  D.draw(pen(g, C.ink, C.weight), C); g.restore(); return true; }
