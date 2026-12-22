// The chase camera, pure so the tests can measure it (never inside a wall, never whips).
// A pivot follows the courier with a little lag (so an arc swoops through the frame), an arm trails behind the view
// direction, a swept sphere shortens the arm before a wall can cut it, and two side feelers lean the view away from
// facades ahead of time so the arm rarely has to shorten at all.
import { boxesInRect } from './city.js';
import { MODE } from './physics.js';
import { assistCamera } from './assist.js';

const buf = new Int32Array(4096);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const RAD = 0.5; // camera body radius

export function newCam() {
  return { yaw: 0, pitch: -0.12, bias: 0, lift: 0, px: 0, py: 0, pz: 0, arm: 5, init: false, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1, fov: 62, roll: 0, manualT: 9, near: false };
}

// how far a sphere can travel from (x,y,z) along (dx,dy,dz) (unit) before touching a building, up to len
export function sweep(city, x, y, z, dx, dy, dz, len, r = RAD) {
  const n = boxesInRect(city, Math.min(x, x + dx * len) - r, Math.min(z, z + dz * len) - r, Math.max(x, x + dx * len) + r, Math.max(z, z + dz * len) + r, buf);
  let best = len;
  const test = (b) => {
    let t0 = 0, t1 = best;
    const slab = (o, d, lo, hi) => {
      if (Math.abs(d) < 1e-9) return o > lo && o < hi;
      let a = (lo - o) / d, c = (hi - o) / d; if (a > c) { const s = a; a = c; c = s; }
      if (a > t0) t0 = a; if (c < t1) t1 = c;
      return t0 < t1;
    };
    // starting inside the grown box: that box cannot block (the courier is touching it)
    if (x > b.x0 - r && x < b.x1 + r && y > b.y0 - r && y < b.y1 + r && z > b.z0 - r && z < b.z1 + r) {
      // use the real box instead, so leaving along the wall is free and going through it is not
      const e = 0.12;
      if (slab(x, dx, b.x0 - e, b.x1 + e) && slab(y, dy, b.y0 - e, b.y1 + e) && slab(z, dz, b.z0 - e, b.z1 + e) && t0 < best) best = t0;
      return;
    }
    if (slab(x, dx, b.x0 - r, b.x1 + r) && slab(y, dy, b.y0 - r, b.y1 + r) && slab(z, dz, b.z0 - r, b.z1 + r) && t0 < best) best = t0;
  };
  for (let k = 0; k < n; k++) if (city.boxes[buf[k]].kind !== 11) test(city.boxes[buf[k]]); // thin steelwork never yanks the camera in
  for (let k = 0; k < city.dyn.length; k++) test(city.dyn[k]);
  if (dy < -1e-6) { const tg = (y - 0.7) / -dy; if (tg < best) best = Math.max(0, tg); }
  return best;
}

// o: { assist, manual (s since the player last turned the camera), target (ring or null), aspect, reduced, bot }
export function stepCam(city, cam, pl, hx, hy, hz, dt, o) {
  const sp = Math.hypot(pl.vx, pl.vy, pl.vz), hs = Math.hypot(pl.vx, pl.vz);
  const wy = hy + sweep(city, hx, hy, hz, 0, 1, 0, 0.95, 0.35); // shoulder height, lower under a ceiling
  if (!cam.init) { cam.px = hx; cam.py = wy; cam.pz = hz; cam.init = true; cam.arm = 4.6; cam.bias = 0; cam.lift = 0; }
  // pivot: tight sideways, looser up and down, so the bottom of an arc dips and the top floats
  const kxz = 1 - Math.exp(-dt * 20), ky = 1 - Math.exp(-dt * 17);
  cam.px += (hx - cam.px) * kxz; cam.pz += (hz - cam.pz) * kxz; cam.py += (wy - cam.py) * ky;
  // never let the pivot trail so far that the courier leaves the frame, or sit inside something the courier has just cleared
  const ox = cam.px - hx, oy = cam.py - wy, oz = cam.pz - hz, ol = Math.hypot(ox, oy, oz), cap = 1.7;
  if (ol > cap) { cam.px = hx + (ox / ol) * cap; cam.py = wy + (oy / ol) * cap; cam.pz = hz + (oz / ol) * cap; }

  cam.calm = o.reduced;
  if (o.assist && o.manual > 1.1 && pl.mode !== MODE.ZIP) {
    if (pl.mode === MODE.WALL) { // look along the run, a little away from the wall; up the face when climbing
      const ty = pl.wallUp ? Math.atan2(pl.wnx, pl.wnz) : Math.atan2(-pl.vx - pl.wnx * 6, -pl.vz - pl.wnz * 6);
      cam.yaw += wrap(ty - cam.yaw) * Math.min(1, dt * 2.6);
      cam.pitch += ((pl.wallUp ? 0.3 : -0.05) - cam.pitch) * Math.min(1, dt * 2);
    } else if (hs > 5 || (o.target && pl.mode !== MODE.GROUND)) assistCamera(cam, pl, dt, o.target);
  }
  // side feelers: a facade close on one side of the arm leans the view to the other side, early and gently
  const bx = Math.sin(cam.yaw), bz = Math.cos(cam.yaw); // backwards (from courier to camera), horizontal
  const c1 = Math.cos(0.6), s1 = Math.sin(0.6), FL = 7;
  const fl = sweep(city, hx, wy, hz, bx * c1 + bz * s1, 0.18, bz * c1 - bx * s1, FL, 0.3);
  const fr = sweep(city, hx, wy, hz, bx * c1 - bz * s1, 0.18, bz * c1 + bx * s1, FL, 0.3);
  const wantBias = ((fl - fr) / FL) * 0.55;
  cam.bias += (wantBias - cam.bias) * Math.min(1, dt * 3.2);

  const portrait = o.aspect < 1 ? 1 - o.aspect : 0;
  const wantArm = 3.45 + Math.min(sp, 60) * 0.02 + (pl.mode === MODE.GROUND ? 0.9 : 0) + (pl.dive ? 1.2 : 0) + portrait * 2.6;
  // when the arm is squeezed, climb over the courier's head instead of pressing into their back
  const yaw = cam.yaw + cam.bias;
  const cast = (pitch) => { const cp = Math.cos(pitch); return sweep(city, hx, wy, hz, Math.sin(yaw) * cp, -Math.sin(pitch) + 0.12, Math.cos(yaw) * cp, wantArm + 0.6); };
  let free = cast(cam.pitch - cam.lift);
  const wantLift = free < 2.6 ? 0.85 : 0;
  cam.lift += (wantLift - cam.lift) * Math.min(1, dt * (wantLift ? 3.4 : 1.1));
  const pitch = Math.max(-1.35, Math.min(1.1, cam.pitch - cam.lift));
  const cp = Math.cos(pitch);
  const fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp;
  // the real arm: from the courier's shoulders (always a clear point) to pivot + arm, swept
  cam.arm += (wantArm - cam.arm) * Math.min(1, dt * 3);
  let tx = cam.px - fx * cam.arm, ty = cam.py - fy * cam.arm + 0.35, tz = cam.pz - fz * cam.arm;
  let dx = tx - hx, dy = ty - wy, dz = tz - hz;
  const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
  free = sweep(city, hx, wy, hz, dx, dy, dz, dl);
  const wantLen = Math.max(0.05, free - 0.02);
  // shorten at once (never through a wall), lengthen slowly
  cam.len = cam.len === undefined || !o.dtOk ? wantLen : wantLen < cam.len ? wantLen : Math.min(wantLen, cam.len + (wantLen - cam.len) * Math.min(1, dt * 3.5));
  cam.x = hx + dx * cam.len; cam.y = Math.max(0.7, wy + dy * cam.len); cam.z = hz + dz * cam.len;
  cam.fx = fx; cam.fy = fy; cam.fz = fz;
  cam.near = cam.len < 1.15;
  // lean with the line
  let roll = 0;
  if (!o.reduced && pl.mode === MODE.SWING) roll = Math.max(-0.13, Math.min(0.13, -((pl.ax - pl.x) * Math.cos(yaw) - (pl.az - pl.z) * Math.sin(yaw)) / Math.max(pl.L, 1) * 0.3 * Math.min(1, sp / 26)));
  else if (!o.reduced && pl.mode === MODE.WALL && !pl.wallUp) roll = (pl.wnx * Math.cos(yaw) - pl.wnz * Math.sin(yaw)) * 0.12;
  cam.roll += (roll - cam.roll) * Math.min(1, dt * 3);
  const wantFov = 58 + Math.max(0, Math.min(1, (sp - 12) / 44)) * (o.reduced ? 7 : 14) + (portrait ? 6 : 0) + (cam.kick || 0);
  if (cam.kick) cam.kick *= Math.exp(-dt * 5);
  cam.fov += (wantFov - cam.fov) * Math.min(1, dt * 3.2);
}
