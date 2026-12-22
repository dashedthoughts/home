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
  constructor(world, rnd = Math.random) { this.world = world; this.rnd = rnd; this.people = []; this.asker = null; this.gather = null; }
  setWorld(w) { this.world = w; this.people = []; this.asker = null; this.gather = null; }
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
  has(id) { return this.people.find((p) => p.id === id); }
  add(id, look, x, z, area, y = GY + 1) {
    let g = this.free(x, z, y);
    for (let k = 1; g < 0 && k < 40; k++) { const a = k * 2.4, r = 0.6 * Math.sqrt(k); const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; g = this.free(nx, nz, y); if (g >= 0) { x = nx; z = nz; } }
    const p = { id, look, x, z, y: g < 0 ? this.standY(x, z, y + 1) : g, yaw: this.rnd() * 6.28, state: 'idle', t: this.rnd() * 3, area, phase: this.rnd() * 6, swing: 0, sit: 0, wave: 0, blink: 0, blinkT: this.rnd() * 4, speed: 1.9 + this.rnd() * 0.8, squash: 0, hopT: 0 };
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
  ask(id) { this.asker = id; const p = id && this.resident(id, true); if (p) { const r = RESIDENTS[id]; p.goal = [...r.post]; p.state = 'walk'; p.t = 12; p.sitAt = null; p.sit = 0; } }
  sitOn(id, x, y, z, yaw) { const p = this.has(id); if (p) { p.sitAt = [x, y, z, yaw]; p.goal = [x + Math.sin(yaw) * 1.4, z + Math.cos(yaw) * 1.4]; p.state = 'walk'; p.t = 9; } }
  hop(id) { const p = this.has(id); if (p) p.hopT = 1; }
  gatherAt(x, z, r) { this.gather = [x, z, r]; this.people.forEach((p, i) => { const a = i * 2.4, q = 2.2 + r * Math.sqrt((i + 0.5) / this.people.length); p.goal = [x + Math.cos(a) * q, z + Math.abs(Math.sin(a)) * q * 0.7]; p.state = 'walk'; p.t = 30; p.sitAt = null; p.speed = Math.max(p.speed, 3); }); }
  step(h, cam) {
    const R = this.rnd;
    for (const p of this.people) {
      p.t -= h; p.blinkT -= h; if (p.blinkT < 0) p.blinkT = 2 + R() * 4; p.blink = p.blinkT < 0.12 ? 1 : 0;
      const asking = this.asker === p.id;
      let want = null, moving = false;
      if (p.state === 'walk' && p.goal) {
        const dx = p.goal[0] - p.x, dz = p.goal[1] - p.z, d = Math.hypot(dx, dz);
        if (d < 0.35 || p.t <= 0) { p.state = p.sitAt ? 'sit' : 'idle'; p.t = 2 + R() * 6; p.goal = null; }
        else {
          want = Math.atan2(dx, dz);
          const sp = p.speed * h; let ok = false;
          for (const turn of [0, 0.6, -0.6, 1.2, -1.2]) { const a = want + turn, nx = p.x + Math.sin(a) * sp, nz = p.z + Math.cos(a) * sp, g = this.free(nx + Math.sin(a) * 0.3, nz + Math.cos(a) * 0.3, p.y); const g2 = g >= 0 ? this.free(nx, nz, p.y) : -1; if (g2 >= 0) { p.x = nx; p.z = nz; p.gy = g2; want = a; ok = true; break; } }
          moving = ok; if (!ok) { p.stuck = (p.stuck || 0) + h; if (p.stuck > 0.6) { p.stuck = 0; p.state = p.sitAt ? 'sit' : 'idle'; p.t = 1; p.goal = null; } } else p.stuck = 0;
        }
      } else if (p.state === 'sit') {
        const s = p.sitAt; if (!s || !this.world.get(Math.floor(s[0]), Math.floor(s[1] - 0.1), Math.floor(s[2]))) { p.sitAt = null; p.state = 'idle'; p.t = 1; }
        else { p.x += (s[0] - p.x) * Math.min(1, h * 8); p.z += (s[2] - p.z) * Math.min(1, h * 8); want = s[3]; }
      } else if (p.state === 'idle') {
        if (asking && cam) want = Math.atan2(cam.x - p.x, cam.z - p.z);
        else if (this.gather) want = Math.PI; // everyone looks up over the shrine
        else if (p.t <= 0) {
          const A = p.area; for (let k = 0; k < 8; k++) { const x = A[0] + R() * (A[2] - A[0]), z = A[1] + R() * (A[3] - A[1]); if (Math.hypot(x - p.x, z - p.z) < 26 && this.free(x, z, p.y) >= 0) { p.goal = [x, z]; p.state = 'walk'; p.t = 14; break; } }
          if (p.state === 'idle') p.t = 1;
        }
      }
      if (want !== null) { let d = want - p.yaw; while (d > Math.PI) d -= 6.28319; while (d < -Math.PI) d += 6.28319; p.yaw += d * Math.min(1, h * 7); }
      // heights: step up and down smoothly, sit with the hips on the seat
      const scale = 0.142 * (p.look.scale || 1);
      const ground = p.state === 'sit' && p.sitAt ? p.sitAt[1] - 6 * scale : (() => { const g = this.standY(p.x, p.z, p.y + 1.05); return g < 0 ? p.y : g; })();
      p.y += (ground - p.y) * Math.min(1, h * 14);
      p.sit += ((p.state === 'sit' ? 1 : 0) - p.sit) * Math.min(1, h * 9);
      if (moving) p.phase += h * p.speed * 3.6;
      p.swing += ((moving ? Math.sin(p.phase) * 0.62 : 0) - p.swing) * Math.min(1, h * 16);
      p.wave += ((asking && p.state === 'idle' && Math.sin(p.blinkT * 1.1) > -0.2 ? 1 : 0) - p.wave) * Math.min(1, h * 8);
      let lift = moving ? Math.abs(Math.sin(p.phase)) * 0.1 : 0;
      if (p.hopT > 0) { p.hopT -= h * 0.9; const k = (1 - p.hopT) * 3 % 1; lift += Math.sin(k * Math.PI) * 0.9; p.wave = 1; }
      p.lift = lift; p.squash = moving ? 0.02 * Math.cos(p.phase * 2) : 0.012 * Math.sin(p.blinkT * 2.4);
    }
  }
}
