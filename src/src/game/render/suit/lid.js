// The helmets there are. Each is worked out in a file of its own and comes as a mesh in two sizes: near = up close, in the garage, or on the road.
import { edge } from './helmet-edge.js'; import { shell } from './shell.js';
const MAKE = { blade: edge, visor: shell }, made = {};
export const LIDS = Object.keys(MAKE);
/** { n, P, N, U, slot, I }. slot = which part (EDGE, MADE), U = what cloth.js wants to know of a point besides, a name that is not known is the first one */
export const lidOf = (kind, near) => (made[`${kind} ${!!near}`] ||= (MAKE[kind] || edge)(near));
