// The neighbours. Small people who stroll the street, stop to look, wait to ask for something, sit on a bench
// you built, and come running when the block is awake. Movement is a straight walk with step-up; no pathfinding.
import { ID, SOLID, SHAPE } from './blocks.js';
import { RESIDENTS } from './requests.js';
import { GY } from './gen.js';

const STREET = [3, 41, 75, 50], PROM = [3, 81, 75, 83];
const EXTRAS = [
  { hair: 'short', skin: '#e9bd95', hairCol: '#1f1c22', top: '#33475e', legs: '#22262e', accent: '#e6e0d2', scale: 1.02 },
  { hair: 'long', skin: '#f2cda9', hairCol: '#2b1d1a', top: '#efe6d3', legs: '#8a4a5a', accent: '#d0584a', scale: 0.95 },
  { hair: 'cap', skin: '#c89064', hairCol: '#1d1a1a', top: '#4f7a4c', legs: '#30343c', accent: '#d8c24a', scale: 1.05 },
  { hair: 'bob', skin: '#eec09a', hairCol: '#5a3325', top: '#d0584a', legs: '#262a36', accent: '#f4f1ea', scale: 0.93 },
  { hair: 'hat', skin: '#e4b48c', hairCol: '#a19ca4', top: '#5a6b8a', legs: '#3b3a42', accent: '#6b4c36', scale: 0.98 },
  { hair: 'tails', skin: '#f3cba8', hairCol: '#1f1a20', top: '#6cc3a0', legs: '#5a4a7a', accent: '#6cc3a0', scale: 0.72 },
];

export class Life {
  constructor(world, rnd = Math.random) { this.world = world; this.rnd = rnd; this.people = []; this.asker = null; this.gather = null; this.lane = null; }
  setWorld(w) { this.world = w; this.people = []; this.asker = null; this.gather = null; this.lane = null; }
  standY(x, z, from) {
    const w = this.world; x = Math.floor(x); z = Math.floor(z);
    if (x < 0 || z < 0 || x >= w.W || z >= w.D) return GY;
    for (let y = Math.min(w.H - 1, Math.floor(from)); y >= 0; y--) { const b = w.get(x, y, z); if (b && SOLID[b]) return y + (SHAPE[b] >= 1 && SHAPE[b] <= 5 ? 0.5 : 1); if (b === ID.water) return -1; }
    return 0;
  }
  // can someone stand here with their head clear?
  free(x, z, y) {
    const g = this.standY(x, z, y + 1.05); if (g < 0 || Math.abs(g - y) > 1.05) return -1;
    for (const [ox, oz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) { const X = Math.floor(x + ox), Z = Math.floor(z + oz); for (let k = 0; k < 3; k++) { const b = this.world.get(X, Math.floor(g + 0.02) + k, Z); if (b && SOLID[b] && (k > 0 || SHAPE[b] === 0)) return -1; } }
    return g;
  }
  // a wall to put one's back to, within reach of a spot: [x, z, the way one then faces], or null.
  // A goal with that third number is a place to lean
  wallBy(x, z, y) {
    const g = this.standY(x, z, y + 1.05); if (g < 0) return null; const full = (X, Z) => { for (let k = 0; k < 3; k++) { const b = this.world.get(X, Math.floor(g + 0.02) + k, Z); if (!b || !SOLID[b] || SHAPE[b] !== 0) return false; } return true; };
    for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (let r = 0; r < 6; r++) {
      const X = Math.floor(x) + dx * r, Z = Math.floor(z) + dz * r; if (!full(X, Z)) continue;
      const px = dx ? X + 0.5 - dx * 1.0 : x, pz = dz ? Z + 0.5 - dz * 1.0 : z; if (this.free(px, pz, y) >= 0) return [px, pz, Math.atan2(-dx, -dz)]; break;
    }
    return null;
  }
  has(id) { return this.people.find((p) => p.id === id); }
  add(id, look, x, z, area, y = GY + 1) {
    let g = this.free(x, z, y);
    for (let k = 1; g < 0 && k < 40; k++) { const a = k * 2.4, r = 0.6 * Math.sqrt(k); const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; g = this.free(nx, nz, y); if (g >= 0) { x = nx; z = nz; } }
    const p = { id, look, x, z, y: g < 0 ? this.standY(x, z, y + 1) : g, yaw: this.rnd() * 6.28, state: 'idle', t: this.rnd() * 3, area, phase: this.rnd() * 6, swing: 0, sit: 0, wave: 0, blink: 0, blinkT: this.rnd() * 4, speed: 1.7 + this.rnd() * 0.7, hopT: 0 };
    this.people.push(p); return p;
  }
  resident(id, atPost = false) {
    let p = this.has(id); const r = RESIDENTS[id]; if (!r) return null;
    if (!p) p = this.add(id, r.look, r.post[0], r.post[1], id === 'rin' ? PROM : id === 'yui' || id === 'hana' ? [2, 40, 40, 50] : STREET);
    else if (atPost && Math.hypot(p.x - r.post[0], p.z - r.post[1]) > 14) { p.x = r.post[0]; p.z = r.post[1]; p.y = Math.max(GY, this.free(p.x, p.z, GY + 1)); }
    return p;
  }
  extras(n, area = STREET) { for (let i = 0; i < Math.min(n, EXTRAS.length); i++) if (!this.has('x' + i)) this.add('x' + i, EXTRAS[i], area[0] + this.rnd() * (area[2] - area[0]), area[1] + this.rnd() * (area[3] - area[1]), area); }
  // who is waiting to ask, and where the camera is, so they can face it
  ask(id) { this.asker = id; const p = id && this.resident(id, true); if (p) { const r = RESIDENTS[id]; p.goal = [...r.post]; p.state = 'walk'; p.t = 12; p.talkT = 5; p.sitAt = null; p.sit = 0; } }
  sitOn(id, x, y, z, yaw) { const p = this.has(id); if (p) { p.sitAt = [x, y, z, yaw]; p.goal = [x + Math.sin(yaw) * 1.4, z + Math.cos(yaw) * 1.4]; p.state = 'walk'; p.t = 9; } }
  // The lane: { eye, to: [points] }, what the player is meant to be looking at. While it is set nobody stands or strolls
  // between the two. Would somebody at x, z cover any of it?
  inLane(x, z, y = GY, tall = 4.6) {
    const L = this.lane; if (!L) return false; const [ex, ey, ez] = L.eye;
    for (const [px, py, pz] of L.to) {
      const dx = px - ex, dz = pz - ez, D = Math.hypot(dx, dz) || 1, along = ((x - ex) * dx + (z - ez) * dz) / D; if (along < 0 || along > D - 0.9) continue;
      if (Math.abs((x - ex) * -dz + (z - ez) * dx) / D < 1.15 && ey + (py - ey) * along / D < y + tall) return true;
    }
    return false;
  }
  // does the walk there cross the lane? Stepping out of it is fine
  crosses(p, x, z) { let out = !this.inLane(p.x, p.z, p.y); for (let i = 1; i <= 8; i++) { const c = this.inLane(p.x + (x - p.x) * i / 8, p.z + (z - p.z) * i / 8, p.y); if (c && (out || i === 8)) return true; if (!c) out = true; } return false; }
  // the nearest place to stand that covers nothing
  sidestep(p) {
    for (let r = 1.5; r < 14; r += 1.25) for (let k = 0; k < 12; k++) {
      const a = k * 0.5236 + p.phase, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (this.free(x, z, p.y) < 0 || this.inLane(x, z, p.y) || this.crosses(p, x, z) || this.people.some((o) => o !== p && Math.hypot(o.x - x, o.z - z) < 1.3)) continue;
      return [x, z];
    }
    return null;
  }
  // a door opens: the nearest few wander over and stand to the sides of it, never between it and the camera.
  // Fronts at z 39 face south, at z 52 north
  visit(x0, x1, front, n = 3) {
    const s = front < 46 ? 1 : -1, cx = (x0 + x1) / 2, spots = [];
    for (let x = x0 - 6; x <= x1 + 6; x += 0.9) for (const d of [2.4, 3.8, 5.4]) { const z = front + 0.5 + s * d; if (this.free(x, z, GY) >= 0 && !this.inLane(x, z)) spots.push([x, z, Math.max(0, x0 - x, x - x1) + d * 0.4]); }
    spots.sort((a, b) => a[2] - b[2]);
    const near = this.people.filter((p) => p.id !== this.asker && p.state !== 'sit' && p.z > 38 && p.z < 54).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx)), took = [];
    for (const p of near) {
      if (took.length >= n) break; const at = spots.find((q) => took.every((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) > 1.9) && !this.crosses(p, q[0], q[1])); if (!at) continue; took.push(at);
      p.goal = [at[0], at[1]]; p.state = 'walk'; p.t = 16; p.sitAt = null; p.look2 = Math.atan2(cx - at[0], front + 0.5 - at[1]); p.lookT = 7;
    }
    return took.length;
  }
  // where to go next: of a dozen places in reach, the one with the most room around it, so that nobody ends up in a knot
  spot(p) {
    const A = p.area, R = this.rnd; let best = null, most = 2.4;
    for (let k = 0; k < 12; k++) {
      const x = A[0] + R() * (A[2] - A[0]), z = A[1] + R() * (A[3] - A[1]); if (Math.hypot(x - p.x, z - p.z) > 26 || this.free(x, z, p.y) < 0 || (this.lane && this.crosses(p, x, z))) continue;
      let room = 12; for (const q of this.people) if (q !== p) room = Math.min(room, Math.hypot((q.goal ? q.goal[0] : q.x) - x, (q.goal ? q.goal[1] : q.z) - z)); if (room > most) { most = room; best = [x, z]; }
    }
    return best;
  }
  hop(id) { const p = this.has(id); if (p) p.hopT = 1; }
  gatherAt(x, z, r) { this.gather = [x, z, r]; this.people.forEach((p, i) => { const a = i * 2.4, q = 2.2 + r * Math.sqrt((i + 0.5) / this.people.length); p.goal = [x + Math.cos(a) * q, z + Math.abs(Math.sin(a)) * q * 0.7]; p.state = 'walk'; p.t = 30; p.sitAt = null; p.speed = Math.max(p.speed, 3); p.pace = 0; }); }
  step(h, cam) {
    const R = this.rnd;
    for (const p of this.people) {
      p.t -= h; p.blinkT -= h; if (p.state !== 'idle') p.lean = false; if (p.talkT > 0 && p.state === 'idle') p.talkT -= h; if (p.blinkT < 0) p.blinkT = 2 + R() * 4; p.blink = p.blinkT < 0.12 ? 1 : 0;
      const asking = this.asker === p.id;
      if (this.lane && !asking && p.state !== 'sit') { // out of the picture, please
        p.laneT = (p.laneT || 0) - h;
        if (p.laneT <= 0) { p.laneT = 0.4; if (p.state === 'walk' && this.inLane(p.x, p.z, p.y)) p.rush = Math.max(p.rush || 0, 0.8); const g = p.state === 'walk' && p.goal; if (g ? this.inLane(g[0], g[1], p.y) || this.crosses(p, g[0], g[1]) : this.inLane(p.x, p.z, p.y)) { const q = this.sidestep(p); if (q) { p.goal = q; p.state = 'walk'; p.t = 8; p.rush = 1.5; } else if (g && !this.inLane(p.x, p.z, p.y)) { p.goal = null; p.state = 'idle'; p.t = 1; } } }
      }
      let want = null, moving = false;
      if (p.state === 'walk' && p.goal) {
        const dx = p.goal[0] - p.x, dz = p.goal[1] - p.z, d = Math.hypot(dx, dz);
        if (d < 0.35 || p.t <= 0) { p.state = p.sitAt ? 'sit' : 'idle'; p.t = 2 + R() * 6; p.wall = d < 0.35 && p.goal.length > 2 ? p.goal[2] : null; if (p.wall !== null) p.t += 12; p.goal = null; }
        else {
          want = Math.atan2(dx, dz);
          if (p.rush > 0) p.rush -= h; const sp = (p.pace || p.speed) * h * (p.rush > 0 ? 1.8 : 1); let ok = false;
          if (p.goal.length > 2 && d < 1.2) { p.x += dx / d * Math.min(sp, d); p.z += dz / d * Math.min(sp, d); ok = true; } // the last step up to the wall
          else           for (const turn of [0, 0.6, -0.6, 1.2, -1.2]) { const a = want + turn, nx = p.x + Math.sin(a) * sp, nz = p.z + Math.cos(a) * sp, g = this.free(nx + Math.sin(a) * 0.3, nz + Math.cos(a) * 0.3, p.y); const g2 = g >= 0 ? this.free(nx, nz, p.y) : -1; if (g2 >= 0) { p.x = nx; p.z = nz; p.gy = g2; want = a; ok = true; break; } }
          // shoulders: nobody walks through anybody
          for (const q of this.people) if (q !== p) { const ex = p.x - q.x, ez = p.z - q.z, e = Math.hypot(ex, ez); if (e < 1.15 && e > 0.001 && Math.abs(q.y - p.y) < 2) { const k = Math.min(1.15 - e, h * 2.4) / e, nx = p.x + ex * k, nz = p.z + ez * k, g = this.free(nx, nz, p.y); if (g >= 0) { p.x = nx; p.z = nz; } } }
          moving = ok; if (!ok) { p.stuck = (p.stuck || 0) + h; if (p.stuck > 0.6) { p.stuck = 0; p.state = p.sitAt ? 'sit' : 'idle'; p.t = 1; p.goal = null; } } else p.stuck = 0;
        }
      } else if (p.state === 'sit') {
        const s = p.sitAt; if (!s || !this.world.get(Math.floor(s[0]), Math.floor(s[1] - 0.1), Math.floor(s[2]))) { p.sitAt = null; p.state = 'idle'; p.t = 1; }
        else { p.x += (s[0] - p.x) * Math.min(1, h * 8); p.z += (s[2] - p.z) * Math.min(1, h * 8); want = s[3]; }
      } else if (p.state === 'idle') {
        p.lean = p.wall !== null && p.wall !== undefined && !asking && !this.gather && !(p.lookT > 0);
        if (asking && cam) want = Math.atan2(cam.x - p.x, cam.z - p.z);
        else if (this.gather) want = Math.PI; // everyone looks up over the shrine
        else if (p.lookT > 0) { p.lookT -= h; want = p.look2; p.t = Math.max(p.t, 0.5); }
        else if (p.lean && p.t > 0) want = p.wall;
        else if (p.t <= 0) {
          const at = this.spot(p); if (at) {
            const pal = !this.lane && R() < 0.35 && Math.hypot(at[0] - p.x, at[1] - p.z) > 9 ? this.people.find((q) => q !== p && q.state === 'idle' && q.area === p.area && q.id !== this.asker && !q.lean && !(q.lookT > 0) && !(q.talkT > 0) && Math.hypot(q.x - p.x, q.z - p.z) < 9) : null;
            const wall = this.lane || pal || R() > 0.6 ? null : this.wallBy(at[0], at[1], p.y); p.goal = wall || at; p.state = 'walk'; p.t = 14; p.pace = 0;
            if (pal) { // two go the same way, side by side, at one pace
              const dx = at[0] - p.x, dz = at[1] - p.z, D = Math.hypot(dx, dz), s = (pal.x - p.x) * dz - (pal.z - p.z) * dx > 0 ? 1.5 : -1.5, gx = at[0] + dz / D * s, gz = at[1] - dx / D * s;
              if (this.free(gx, gz, pal.y) >= 0) { pal.goal = [gx, gz]; pal.state = 'walk'; pal.wall = null; pal.t = p.t = 22; const ahead = ((pal.x - p.x) * dx + (pal.z - p.z) * dz) / D; pal.pace = 1.6 - Math.max(-0.35, Math.min(0.35, ahead * 0.06)); p.pace = 3.2 - pal.pace; }
            }
          }
          if (p.state === 'idle') p.t = 1;
        }
      }
      if (want !== null) { let d = want - p.yaw; while (d > Math.PI) d -= 6.28319; while (d < -Math.PI) d += 6.28319; p.yaw += d * Math.min(1, h * 7); }
      // heights: step up and down smoothly, sit with the hips on the seat
      const ground = p.state === 'sit' && p.sitAt ? p.sitAt[1] : (() => { const g = this.standY(p.x, p.z, p.y + 1.05); return g < 0 ? p.y : g; })();
      p.y += (ground - p.y) * Math.min(1, h * 14);
      p.sit += ((p.state === 'sit' ? 1 : 0) - p.sit) * Math.min(1, h * 9);
      if (moving) p.phase += h * p.speed * 3.6;
      p.swing += ((moving ? Math.sin(p.phase) * 0.62 : 0) - p.swing) * Math.min(1, h * 16);
      p.wave += ((asking && p.state === 'idle' && Math.sin(p.blinkT * 1.1) > -0.2 ? 1 : 0) - p.wave) * Math.min(1, h * 8);
      if (p.hopT > 0) { p.hopT -= h * 0.9; p.wave = 1; }
    }
  }
}
