// It does not rain under a roof: every tunnel, on the lap, on the shortcuts and on the roads between the maps, driven both ways.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as T from '../src/game/track/circuit.js';
import { readFileSync } from 'node:fs';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const side = (m, x, z) => (m ? ss(-0.5, 1.5, (x - m[0]) * m[2] + (z - m[1]) * m[3]) : 1);
/** the same sum as dry() in render/rain.js */
const dry = (r, x, y, z) => { if (!r) return 0; const l = r.line, X = x - l[0], Z = z - l[1], off = Math.max(Math.abs((r.bend * (X * X + Z * Z)) / 2 + X * l[3] - Z * l[2]) - r.reach, y - r.top); return side(r.a, x, z) * side(r.b, x, z) * (1 - ss(0, 2, off)); };
test('the shader does the sum that is tested here', () => { const g = readFileSync(new URL('../src/game/render/rain.js', import.meta.url), 'utf8'); assert.match(g, /abs\(uTr\.z \* dot\(l, l\) \* \.5 \+ l\.x \* uTl\.w - l\.y \* uTl\.z\) - uTr\.x, p\.y - uTr\.y/); assert.doesNotMatch(g, /uTun/); });
for (const map of ['tokyo', 'kite', 'pass', 'suzuka']) for (const back of [false, true]) test(`${map}${back ? ', the other way round' : ''}: dry inside, wet outside`, () => {
  T.useMap(map, back); T.openLinks(true); let seen = 0, o = {};
  T.allPaths.forEach((path, pi) => { const roofs = pi ? path.TUN || [] : T.TUNNELS, L = path.L;
    for (const [t0, t1] of roofs) for (let s = t0 - 100; s <= t1 + 100; s += 4) { const here = pi ? s : T.wrap(s); if (pi && (s < 1 || s > L - 1)) continue; const r = T.roofAt(pi, here), eye = T.sample(path, here, {}).h;
      if (T.inTunnel(pi, here)) { seen++; assert.ok(r?.inside, `${pi} ${s | 0}`); }
      for (let q = -70; q <= 70; q += 7) { const p = here + q; if (pi && (p < 1 || p > L - 1)) continue; T.sample(path, pi ? p : T.wrap(p), o); const w = Math.min(o.wl, o.wr) - 0.4;
        const near = (a) => T.inTunnel(pi, p - a) || T.inTunnel(pi, p + a), all = T.inTunnel(pi, p - 4) && T.inTunnel(pi, p + 4);
        for (const x of [-w, 0, w]) { const X = o.x + Math.cos(o.h) * x, Z = o.z + Math.sin(o.h) * x, d = dry(r, X, o.y + 2, Z);
          if (all && (r?.inside || Math.cos(o.h - eye) > 0.88)) assert.ok(d > 0.95, `rain inside: road ${pi} at ${s | 0}, drop ${q} m along, ${x.toFixed(1)} across, dry ${d.toFixed(2)}`);
          else if (!near(5) && Math.abs(q) < 40) assert.ok(d < 0.05, `no rain outside: road ${pi} at ${s | 0}, drop ${q} m along, dry ${d.toFixed(2)}`); } } } });
  if (map !== 'suzuka' || T.allPaths.length > 1) assert.ok(seen > 5, `tunnels seen ${seen}`);
});
