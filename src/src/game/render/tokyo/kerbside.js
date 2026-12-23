// THE KERB: where people have pulled in. A taxi rank, a van unloading, a bus at its stop, and the zebras and stop lines between the blocks.
// The bays are SCENE.bays (track/tokyo.js). Nothing here stands on the asphalt you drive on: the pavement gives up two metres to them.
//   const K = createKerb({ lap, spot, floor, park, items, clearOfRoads, heading, r, lean, phone });
//   yield* K.bays(); K.crossing(s, { lights }); K.tidy(items)      tidy: throw out whatever was put where a car now stands
import { SCENE } from '../../track/circuit.js';
import { GROUND } from './floor.js';

const cosine = Math.cos, sine = Math.sin, LONG = { bus: 9.4, truck: 8.2, van: 5.6, cab: 5.5, kei: 4.3, hatch: 5, long: 5.6, coupe: 5.4, box: 5.3 }, OUT = { bus: 2.28, truck: 2.3 };
const MIX = { cab: ['cab'], bus: ['bus', 'cab', 'van'], work: ['van', 'kei', 'van', 'cab', 'kei', 'van'], mix: ['cab', 'kei', 'van', 'cab', 'kei', 'cab', 'van'] };
export function createKerb({ lap, spot, floor, park, items, clearOfRoads, heading, r, lean, phone }) {
  const stood = [], o = {};
  return {
    *bays() {
      let n = 0; const lot = []; for (const b of SCENE.bays || []) {
        const strip = [], line = []; for (let s = b.s0 + 1; s <= b.s1 - 1; s += 3) { const a = spot(lap, s, b.side, 0.5), e = spot(lap, s, b.side, 3.2), g = spot(lap, s, b.side, 3.05), up = (p, h) => [p.x, p.y + h, p.z]; strip.push(b.side < 0 ? [up(e, 0.028), up(a, 0.028), s] : [up(a, 0.028), up(e, 0.028), s]); line.push(b.side < 0 ? [up(e, 0.036), up(g, 0.036), s] : [up(g, 0.036), up(e, 0.036), s]); } floor.strip(GROUND.ASPHALT, strip); floor.strip(GROUND.ZEBRA, line);
        const cars = lot, deck = MIX[b.kind], turn = b.side < 0 ? 0 : Math.PI; let s = b.s0 + 1.5, i = (r() * deck.length) | 0; if (b.kind === 'bus') i = 0;
        while (s < b.s1 - 4) {
          const kind = deck[i++ % deck.length], L = LONG[kind] || 5.3; if (s + L > b.s1 - 0.5) { if (L < 6) break; continue; } const p = spot(lap, s + L / 2, b.side, OUT[kind] || 2.02); s += L + (r() < 0.22 ? 2 + r() * 5 : 0.3 + r() * 0.5); if (!clearOfRoads(p.x, p.z, 2, L, p.h, 0.8)) continue;
          cars.push({ s, kind, x: p.x, z: p.z, y: p.y + 0.02, h: heading(p.h + turn) + (r() - 0.5) * 0.03, open: false, glow: false, paint: kind === 'cab' ? ['#07080b', '#0a0c12', '#0b1024', '#07080b', '#b07a08'][(r() * 5) | 0] : undefined, on: kind === 'bus' ? 0.32 : kind === 'cab' ? 0.75 : r() < 0.3 ? 0.6 : 0 }); stood.push([p.x, p.z, L / 2 + 0.4]);
          if (!phone && (kind === 'truck' || kind === 'van') && r() < 0.6) { const q = spot(lap, s + 0.4, b.side, 1.5); items.push({ kind: 'cones', n: 3, x: q.x, z: q.z, y: q.y, h: heading(p.h + Math.PI / 2), keep: 1 }); }
        }
        n++; yield;
      }
      // one long rank to a couple of hundred metres: both kerbs together, so twenty cars cost no more to draw than three
      lot.sort((a, b) => a.s - b.s); while (lot.length) { let j = 1; while (j < lot.length && lot[j].s - lot[0].s < 400 && lot[j].s - lot[j - 1].s < 70) j++; const g = lot.splice(0, j), x = g.reduce((a, c) => a + c.x, 0) / j, z = g.reduce((a, c) => a + c.z, 0) / j; park({ cars: g, seed: 40 + n++, owners: 0, near: 14, ...(lean ? {} : { quality: 'mid' }) }, x, z, Math.max(...g.map((c) => Math.hypot(c.x - x, c.z - z))) + 3, 60); yield; }
    },
    /** a zebra across the street with a stop line either side of it. s: its middle */
    crossing(s, { lights = true, wide = 4 } = {}) {
      lap.at(s, o); const c = Math.cos(o.h), n = Math.sin(o.h), W = o.wl + o.wr - 1, up = o.y + 0.026, at = (u, f) => [o.x + c * u + n * f, up, o.z + n * u - c * f]; if (Math.abs(o.cam) > 0.03) return;
      for (let u = -W / 2 + 0.45; u < W / 2 - 0.2; u += 0.9) { const p = at(u + (o.wr - o.wl) / 2, 0); floor.rect(GROUND.ZEBRA, p[0], p[1], p[2], o.h, 0.45, wide); }
      for (const f of [-1, 1]) { const u = (f * W) / 4 + (o.wr - o.wl) / 2, p = at(u, f * (wide / 2 + 2.6)); floor.rect(GROUND.ZEBRA, p[0], p[1], p[2], o.h, W / 2 - 0.3, 0.42); }
      if (lights) for (const f of [-1, 1]) { const p = spot(lap, s + f * (wide / 2 + 0.8), -f, 0.95); if (clearOfRoads(p.x, p.z, 0.4, 0.4, 0, 0.6)) items.push({ kind: 'signal', x: p.x, z: p.z, y: p.y, h: heading(p.h + (f > 0 ? Math.PI : 0)), reach: 4.6, height: 5.8, ped: [Math.PI / 2] }); }
    },
    /** a real crossroads wherever a side street wide enough for cars comes out: a zebra over every arm, the kerb cut back at the corner, and the black taxis that wait there */
    corners(roads) {
      let last = -99; const cabs = []; for (const m of [...roads].sort((a, b) => a.s - b.s)) {
        const e = m.w / 2 + 3.4; for (const s of [m.s - e, m.s + e]) if (s - last > 14 || s < last - 14) { this.crossing(s, { lights: s < m.s || true }); last = s; }
        for (const u of [-1, 1]) { const p = spot(lap, m.s + u * (m.w / 2 + 0.4), m.side, 1.6); floor.rect(GROUND.DOT, p.x, p.y + 0.03, p.z, p.h, 1.6, 0.6); }
        for (let i = 0; i < (m.town === 'ginza' ? 3 : 1); i++) { const d = 11.5 + i * 5.7, x = m.x + m.f[0] * d + cosine(m.h) * m.w * 0.2, z = m.z + m.f[1] * d + sine(m.h) * m.w * 0.2; if (d + 3 < m.L && clearOfRoads(x, z, 2, 5, m.h, 1)) cabs.push({ kind: 'cab', x, z, y: m.y + 0.2, h: heading(m.h + Math.PI), open: false, glow: false, paint: ['#07080b', '#0a0c12', '#0b1024'][i % 3], on: 1 }); }
      }
      for (let i = 0; i < cabs.length; i += 12) { const g = cabs.slice(i, i + 12), x = g.reduce((a, c) => a + c.x, 0) / g.length, z = g.reduce((a, c) => a + c.z, 0) / g.length; park({ cars: g, seed: 90 + i, owners: 0, near: 14 }, x, z, Math.max(...g.map((c) => Math.hypot(c.x - x, c.z - z))) + 4, 130); }
    },
    tidy(list) { return list.filter((i) => i.keep || i.kind === 'cables' || i.kind === 'wire' || i.kind === 'lanterns' || !stood.some(([x, z, R]) => Math.hypot(i.x - x, i.z - z) < R - 0.6 + (i.kind === 'tree' ? 0.6 : 0))); },
    stood,
  };
}
