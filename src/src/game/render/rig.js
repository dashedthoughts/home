// Photo mode, the tripod: where a camera may stand round a car. It keeps to the open air between the walls of the road (or the open floor round
// the garage's car), over the ground, under a tunnel's roof and outside the car itself. What only the picture knows (a lorry, a gantry, a sign)
// is measured by photo.js, which hands the free distance in as `far`. No graphics in here, so node can try it: test/photo.test.mjs
import { sample, paths, inTunnel } from '../track/circuit.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), o = {};
const SIDE = 0.36, FLOOR = 0.2, KERB = 0.34, SKY = 16, ROOF = 4.2, REACH = 46, YARD = 10.5;
export const LENS = [18, 135], DIST = [0.6, 34], WANDER = 14;

/** the open air round a place on the road. pi, s: where the car is. → at(x, z, y) = { lo, hi } the camera may use there, or null: a wall, or off the road */
export function roadRoom(pi, s, p) {
  const P = [];
  paths.forEach((path, i) => {
    const step = 1.5, own = i === pi, a = own ? s - REACH - 14 : 0, b = own ? s + REACH + 14 : path.L, L = [];
    for (let q = a; q <= b; q += step) {
      if (!path.closed && (q < 0 || q > path.L)) continue; sample(path, q, o); if (Math.hypot(o.x - p.x, o.z - p.z) > REACH + 12) continue;
      if (Math.abs(o.y - p.y) > (own ? 9 : 2.6)) continue; // a road over this one, or under it
      const f = [o.x, o.y, o.z, Math.cos(o.h), Math.sin(o.h), o.wl + o.gl, o.wr + o.gr, Math.sin(o.cam), o.g, o.bl, o.br, inTunnel(i, q)]; L.push(f);
      for (const e of [q - step / 2, q + step / 2]) { sample(path, path.closed ? e : clamp(e, 0, path.L), o); f[5] = Math.min(f[5], o.wl + o.gl); f[6] = Math.min(f[6], o.wr + o.gr); } // where a wall closes in, the narrower of the two
    }
    if (L.length) P.push(L);
  });
  return (x, z) => {
    let lo = Infinity, hi = -Infinity, ok = false;
    for (const L of P) {
      let best = 1e9, n = null; for (const f of L) { const d = (x - f[0]) ** 2 + (z - f[2]) ** 2; if (d < best) { best = d; n = f; } }
      const dx = x - n[0], dz = z - n[2], u = dx * n[3] + dz * n[4], along = dx * n[4] - dz * n[3]; if (u < SIDE - n[5] || u > n[6] - SIDE || Math.abs(along) > 2.2) continue;
      const y = n[1] - n[7] * u + n[8] * along; if (ok && y < lo) continue; ok = true; lo = y + (u < -n[9] + 0.1 || u > n[10] - 0.1 ? KERB : FLOOR); hi = y + (n[11] ? ROOF : SKY);
    }
    return ok ? { lo, hi } : null;
  };
}
/** the floor of the garage: open all round the car, and it may slope a little (g along heading h) */
export function yardRoom(p, h = 0, g = 0) {
  return (x, z) => { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > YARD * YARD) return null; const y = p.y + g * (dx * Math.sin(h) - dz * Math.cos(h)); return { lo: y + FLOOR, hi: y + 7 }; };
}

/** car = { x, y, z, h: heading, W: half its width, L: its length, H: its height } */
export function createRig(room, car) {
  const c = Math.cos(car.h), n = Math.sin(car.h), W = car.W + 0.34, L = car.L / 2 + 0.34, H = car.H + 0.24, out = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, d: 0 };
  const inCar = (x, y, z) => { const dx = x - car.x, dz = z - car.z; return y < car.y + H && Math.abs(dx * c + dz * n) < W && Math.abs(dx * n - dz * c) < L; };
  /** where the camera ends up for a wish r = { x, y, z: what it looks at, metres from the car, az, el, dist }. The wish itself is kept within bounds as well */
  function settle(r, far = Infinity) {
    r.el = clamp(r.el, -0.35, 1.5); r.dist = clamp(r.dist, ...DIST); { const k = Math.hypot(r.x, r.z); if (k > WANDER) { r.x *= WANDER / k; r.z *= WANDER / k; } }
    // the point it looks at walks out from the car and stops at the first wall
    let m = Math.hypot(r.x, r.z), t = 0; for (let q = 0.25; q <= m + 0.01; q += 0.25) { if (!room(car.x + (r.x * q) / m, car.z + (r.z * q) / m)) break; t = q; } if (m > 0.25 && t < m - 0.25) { r.x *= t / m; r.z *= t / m; }
    const tx = car.x + r.x, tz = car.z + r.z, R0 = room(tx, tz) || { lo: car.y + FLOOR, hi: car.y + 4 }; r.y = clamp(r.y, R0.lo - car.y - 0.1, Math.min(9, R0.hi - car.y - 0.4)); const ty = car.y + r.y;
    const ce = Math.cos(r.el), vx = Math.sin(r.az) * ce, vy = Math.sin(r.el), vz = -Math.cos(r.az) * ce, want = Math.min(r.dist, far);
    const at = (d) => { const x = tx + vx * d, z = tz + vz * d, R = room(x, z); return R && { x, z, y: clamp(ty + vy * d, R.lo, R.hi) }; };
    let last = null, d = 0; for (let q = 0; ; q = Math.min(want, q + 0.2)) { const p = at(q); if (!p) break; if (!inCar(p.x, p.y, p.z)) { last = p; d = q; } if (q >= want) break; }
    const w = at(want); if (!last || (d < want && w && inCar(w.x, w.y, w.z))) { // the wish is inside the car: on through it to the open air, or over its roof
      let p = null; for (let q = want; q < Math.min(far, want + 8); q += 0.1) { const k = at(q); if (!k) break; if (!inCar(k.x, k.y, k.z)) { p = k; d = q; break; } }
      if (p) last = p; else if (!last) { const R = room(car.x, car.z) || { hi: car.y + 4 }; last = { x: tx, z: tz, y: Math.min(R.hi, car.y + H + 0.3) }; d = 0.01; if (!room(tx, tz)) { last.x = car.x; last.z = car.z; } }
    }
    out.x = last.x; out.y = last.y; out.z = last.z; out.tx = tx; out.ty = ty; out.tz = tz; out.d = d; return out;
  }
  return { settle, inCar };
}

/** the first picture: a low three quarter view of the nose, from whichever side has the room */
export function openingPose(room, car) {
  let best = null;
  for (const a of [0.62, -0.62, 0.42, -0.42, 0.85, -0.85, 2.5, -2.5, 0.2]) { let d = 0; while (d < 8.2 && room(car.x + Math.sin(car.h + a) * (d + 0.4), car.z - Math.cos(car.h + a) * (d + 0.4))) d += 0.4; if (!best || d > best.d + 1.2) best = { a, d }; if (d >= 7) break; }
  return { x: 0, y: car.H * 0.38, z: 0, az: car.h + best.a, el: 0.1, dist: clamp(best.d - 0.3, 3.4, car.L < 3 ? 5.6 : 7.4) };
}
