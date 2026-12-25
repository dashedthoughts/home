// Where the camera stands. Every view the game chooses for you is written here, and before the camera moves it is
// checked against the block as it is now: nothing big in front of the lens, and the person or the place in plain sight.
// If something is in the way (a wall, a tree, a tower you built) the nearest clear view is taken instead. Pure.
import { SHAPE } from './blocks.js';

const V = (target, yaw, pitch, dist, k) => ({ target, yaw, pitch, dist, k });
// the first picture of the evening: the cherry tree with its foot in sight (that is where the bench goes), the gate, Hana
// in the open with nothing in front of her, and the street behind. It sways by DRIFT either way until it is touched
export const OPENING = { opening: { target: [16, 6.8, 37.2], yaw: -1.27, pitch: 0.25, dist: 28 }, openingTall: { target: [17, 9, 38], yaw: -1.83, pitch: 0.36, dist: 47 } };
export const DRIFT = 0.05;
// the part of the block that is about to light up, one view each. `tall`: where an upright phone stands instead. `then`:
// some places open downstairs first and light a sign high up after that, so the camera moves on once to see it.
// `keep`: more that nobody may stand in front of
export const WAKE_VIEWS = {
  shrine: V([15, 7, 14.5], 0.9, 0.2, 22), sento: V([8.5, 12, 52], -2.24, 0.2, 31), ramen: { ...V([39.5, 7.5, 40.5], -0.9, 0.2, 18), tall: V([39.5, 6.8, 40], -1.03, 0.16, 20.6, 1), then: { ...V([36.8, 32, 40], 0.2, 0.2, 42), tall: V([37, 30, 40], -0.25, 0.2, 44, 1) } },
  homes: V([69, 9, 51], -2.05, 0.4, 21), southhomes: V([40, 8, 86], -1.9, 0.4, 60, 1.35),
  kissa: { ...V([55, 7.5, 51], -1.95, 0.24, 21), tall: V([53, 8, 51], -1.95, 0.24, 28, 1), then: { ...V([52, 14.6, 47], -1.74, 0.12, 36), tall: V([52, 14.5, 47], -1.74, 0.12, 40, 1) } },
  bookshop: V([22.5, 11, 52], 2.92, 0.2, 29), vending: V([41.5, 7, 57], 0.36, 0.36, 29), arches: V([76, 7, 45], -1.571, 0.16, 34),
  karaoke: { ...V([63.5, 6.5, 37], 0.22, 0.5, 15.7), tall: V([64, 6.5, 38], 0, 0.8, 23, 1), keep: [[60.5, 5, 40], [64, 5, 40], [67.5, 5, 40], [64, 8, 38]], then: { ...V([67, 23, 41], 0.24, 0.62, 58), tall: V([68.3, 26.5, 40.8], 0.2, 0.62, 52, 1) } },
  konbini: V([52, 8, 41], 1.12, 0.24, 28), canal: V([36, 7, 78], -1.35, 0.32, 52, 1.35),
  izakaya: V([34, 12, 52], -2.05, 0.14, 29), east: { ...V([80, 26, 41], 0.3, 0.2, 56), tall: V([90, 25, 41], 0.1, 0.28, 46, 1) }, strings: V([46, 11, 46], -1.8, 0.2, 46),
};
// the last two pictures of the evening: down the street under the lanterns while the last dark windows come on, then up
// over the cherry and the red gate, with the whole street of lanterns and signs running away between lit walls
export const END_STREET = { ...V([32, 12, 45], -1.62, 0.09, 46, 1.25), fixed: true, tall: { ...V([32, 16, 38], -1.62, 0.16, 58, 1), fixed: true } };
export const END_WIDE = { ...V([29.2, 15.8, 47.1], -1.83, 0.32, 58), tall: V([41.5, 17.5, 46.6], -1.6, 0.3, 56, 1) };
export const viewFor = (v, aspect) => (aspect < 1 && v.tall ? { ...v.tall, see: v.see } : v);

export const eyeOf = (v) => { const c = Math.cos(v.pitch); return [v.target[0] + Math.sin(v.yaw) * c * v.dist, v.target[1] + Math.sin(v.pitch) * v.dist, v.target[2] + Math.cos(v.yaw) * c * v.dist]; };
const big = (b) => SHAPE[b] < 6; // lanterns, posts, flowers and curtains do not count as in the way

// how much of the picture is taken up by something right in front of the lens, 0..1 (1 = the eye is inside a block)
export function crowding(world, v, aspect = 1.78) {
  const e = eyeOf(v), c = Math.cos(v.pitch), f = [-Math.sin(v.yaw) * c, -Math.sin(v.pitch), -Math.cos(v.yaw) * c];
  const r = [Math.cos(v.yaw), 0, -Math.sin(v.yaw)], u = [-Math.sin(v.yaw) * Math.sin(v.pitch), c, -Math.cos(v.yaw) * Math.sin(v.pitch)];
  const T = 0.414, near = Math.max(7, v.dist * 0.42); let n = 0, bad = 0;
  if (world.inside(...e.map(Math.floor)) && big(world.get(...e.map(Math.floor))) && world.get(...e.map(Math.floor))) return 1;
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
    const a = i / 3.3 * T * aspect, b = j / 2.3 * T, h = world.raycast(e[0], e[1], e[2], f[0] + r[0] * a + u[0] * b, f[1] + u[1] * b, f[2] + r[2] * a + u[2] * b, near, big);
    n++; if (h && h.y > 3) bad++; // the paving is not in the way
  }
  // a lantern or a post is nothing across the street, and half the picture an arm's length from the lens
  let small = 0; const R = 8, [ex, ey, ez] = e.map(Math.floor);
  for (let y = ey - R; y <= ey + R; y++) for (let z = ez - R; z <= ez + R; z++) for (let x = ex - R; x <= ex + R; x++) {
    if (!world.inside(x, y, z)) continue; const b = world.get(x, y, z); if (!b || big(b)) continue;
    const dx = x + 0.5 - e[0], dy = y + 0.5 - e[1], dz = z + 0.5 - e[2], w = dx * f[0] + dy * f[1] + dz * f[2]; if (w < 0.6 || w > R) continue;
    if (Math.abs(dx * r[0] + dz * r[2]) > w * T * aspect + 0.4 || Math.abs(dx * u[0] + dy * u[1] + dz * u[2]) > w * T + 0.4) continue;
    small += Math.min(0.6, 1 / (w * w * 4 * T * T * aspect)) * (SHAPE[b] === 7 ? 1 : 0.4);
  }
  return Math.min(1, bad / n + (small > 0.035 ? small : 0));
}
// can the point be seen from there?
export function sees(world, v, p, slack = 1.8) {
  const e = eyeOf(v), d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], L = Math.hypot(...d);
  const h = world.raycast(e[0], e[1], e[2], d[0], d[1], d[2], Math.max(0.1, L - slack), big);
  return !h || !!h.ground;
}
// how much of a person standing there can be seen: rays to the face, its two sides and the chest, and here a lamp post or
// a lantern is as much in the way as a wall
export function seesPerson(world, v, [x, y, z]) {
  const e = eyeOf(v), L = Math.hypot(x - e[0], z - e[2]) || 1, rx = (z - e[2]) / L, rz = -(x - e[0]) / L; let n = 0;
  for (const [s, h] of [[0, 3.1], [0.45, 3.1], [-0.45, 3.1], [0, 1.9]]) {
    const d = [x + rx * s - e[0], y + h - e[1], z + rz * s - e[2]], D = Math.hypot(...d);
    const hit = world.raycast(e[0], e[1], e[2], d[0], d[1], d[2], Math.max(0.1, D - 0.7)); if (!hit || hit.ground) n++;
  }
  return n / 4;
}
// the view itself when it is clear, else the nearest one that is. `see`: points that must be in plain sight; `who`: where
// somebody stands who must not be behind anything at all
export function clearView(world, v, { aspect = 1.78, see = [], who = null } = {}) {
  let best = null, cost = Infinity;
  for (const dp of [0, 0.14, 0.32, 0.55]) for (const dy of [0, 0.22, -0.22, 0.45, -0.45, 0.8, -0.8, 1.2, -1.2]) for (const k of [1, 0.78, 0.6]) {
    const c0 = Math.abs(dy) + dp * 1.4 + (1 - k) * 0.9; if (c0 >= cost) continue;
    const q = { ...v, target: [...v.target], yaw: v.yaw + dy, pitch: Math.min(1.3, v.pitch + dp), dist: v.dist * k };
    const hid = see.length ? see.filter((p) => !sees(world, q, p)).length / see.length : 0, crowd = crowding(world, q, aspect);
    const lost = who ? 1 - seesPerson(world, q, who) : 0;
    const c = c0 + (lost ? 0.8 + lost * 2 : 0) + (crowd > 0.1 ? 2 + crowd * 6 : crowd) + (hid > 0.34 ? 1.5 + hid * 3 : hid * 0.4);
    if (c < cost) { cost = c; best = q; }
  }
  best.cost = cost;
  return best;
}
// two ways of looking along the street at someone who stands in it: from the west or from the east, whichever is
// clear and asks for less turning
export function askView(world, p, yaw0, { dist = 25, pitch = 0.24, aspect = 1.78 } = {}) {
  const lane = p.z > 78 ? 82 : 46, see = [[p.x, p.y + 2.6, p.z]]; let best = null;
  for (const s of [-1, 1]) {
    const c = Math.max(-0.75, Math.min(0.75, (lane - p.z) / (dist * Math.cos(pitch))));
    const q = clearView(world, { target: [p.x, p.y + 0.9, p.z], yaw: s * Math.acos(c), pitch, dist }, { aspect, see, who: [p.x, p.y, p.z] });
    const turn = Math.abs(Math.atan2(Math.sin(q.yaw - yaw0), Math.cos(q.yaw - yaw0)));
    q.cost += turn * 0.22; if (!best || q.cost < best.cost) best = q;
  }
  return best;
}
