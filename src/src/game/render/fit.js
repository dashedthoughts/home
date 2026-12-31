// What Customise bolts on to your car (game/custom.js): a lip or a track wing on the tail, and a number plate of your own over the one it came with.
// A few hundred points each, made when somebody asks for them, set by the body's own points so they stand on it. Nothing of the car itself is touched: as built is only the empty list.
import { tag, GL } from './marques/tools.js';

/** where the plate of each car sits: its middle over the road, how wide, how high. How far back is read off the body, unless it stands here, and then how far it leans */
const AT = { wedge: [0.478, 0.46, 0.11], yoru: [0.603, 0.335, 0.138], vespera: [0.41, 0.37, 0.165], tenrai: [0.489, 0.44, 0.092], ryusei: [0.405, 0.31, 0.15], skadi: [0.597, 0.3, 0.15, 2.009, -0.193], aliseo: [0.427, 0.46, 0.108], sturm: [0.51, 0.42, 0.112, 2.3], colosse: [0.556, 0.46, 0.112], white: [0.85, 0.2, 0.088, 0.955, 0.12] };
const OWN = { wedge: 'RL 077', yoru: 'YOR-90', vespera: 'DASH', tenrai: 'TNR-01', ryusei: 'RYU-026', skadi: 'SKA-08', aliseo: 'ALI-06', sturm: 'STU-08', colosse: 'COL-16', white: 'DASH' };
export const plateFor = (kind) => OWN[kind] || '';
export const letters = Object.keys(GL);

export function createFit({ kind, G, mat, body, Mesh, SLOT, material }) {
  const P = G.body.attributes.position, made = {}; let on = [], plate = null;
  /** the highest of the skin about x, z, and the furthest back of what lies about the plate */
  const top = (x, z) => { for (let r = 0.06; r < 0.5; r *= 1.5) { let y = -1; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x) < r && Math.abs(P.getZ(i) - z) < r && P.getY(i) > y && P.getY(i) < 1.05) y = P.getY(i); if (y > 0) return y; } return 0.8; };
  const back = (y0, w, h, more = 0) => { let z = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < w / 2 - 0.03 + more && Math.abs(P.getY(i) - y0) < h / 2 - 0.015 + more && P.getZ(i) > z) z = P.getZ(i); return z > 0 || more > 0.2 ? z : back(y0, w, h, more + 0.03); };
  /** the edge of the tail: as far back as the skin goes above y */
  const tail = () => { let z = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.4 && P.getY(i) > 0.72 && P.getZ(i) > z) z = P.getZ(i); return z; };
  const wide = (z) => { let x = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getZ(i) - z) < 0.12 && P.getY(i) > 0.55) x = Math.max(x, P.getX(i)); return x; };
  const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
  /** a bar from side to side: loop = its section as [back, up], at(u) = [y, z] of it at u -1..1, k(u) = how much of the section is left there */
  function bar(m, W, loop, at, k, slot) { const n = loop.length; m.surf((u, q0) => { const t = Math.max(0, Math.min(n - 1e-6, q0)), i = Math.floor(t), f = t - i, a = loop[i], b = loop[(i + 1) % n], [y, z] = at(u), q = k(u); return [u * W, y + (a[1] + (b[1] - a[1]) * f) * q, z + a[0] + (b[0] - a[0]) * f]; }, lin(-1, 1, 41), Array.from({ length: n + 1 }, (_, i) => Math.min(i, n - 1e-6)), slot); for (const s of [-1, 1]) { const [y, z] = at(s), q = k(s); m.surf((t, r) => { const i = Math.max(0, Math.min(n - 1, Math.round(t))), a = loop[i]; return [s * W, y + a[1] * q * r, z + a[0] * r + 0.02 * (1 - r)]; }, Array.from({ length: n }, (_, i) => i), [0, 1], slot); } }
  const SHAPES = {
    /** it follows the edge of the tail: at each place across the car as far back and as high as the skin is there */
    lip() { const m = new Mesh(), W = wide(tail() - 0.05) * 0.8, N = 41, one = lin(0, 1, 21).map((k) => { const x = k * W; let z = -9; for (let i = 0; i < P.count; i++) if (Math.abs(Math.abs(P.getX(i)) - x) < 0.09 && P.getY(i) > 0.72 && P.getZ(i) > z) z = P.getZ(i); return z; }), run = (l) => l.map((_, i) => { let s = 0, c = 0; for (let d = -3; d <= 3; d++) { const v = l[Math.min(20, Math.abs(i + d))]; s += v; c++; } return s / c; }), zs = run(one), ys = run(zs.map((z, i) => top((i / 20) * W, z - 0.07))), of = (l, u) => { const f = Math.min(1, Math.abs(u)) * 20, i = Math.min(19, Math.floor(f)); return l[i] + (l[i + 1] - l[i]) * (f - i); };
      bar(m, W, [[-0.09, -0.006], [-0.045, 0.01], [0, 0.03], [0.03, 0.05], [0.036, 0.046], [0.026, 0.016], [0.006, -0.012]], (u) => [Math.max(of(ys, u), ys[0] - 0.07), of(zs, u) - 0.05], (u) => 0.15 + 0.85 * (1 - Math.abs(u) ** 5), SLOT.TRIM); return m.build(); },
    wing() { const m = new Mesh(), z = tail() - 0.2, W = Math.min(0.88, wide(z) * 0.93), y0 = top(0, z), y = y0 + 0.27, foil = [[-0.15, 0.008], [-0.13, 0.024], [-0.06, 0.03], [0.02, 0.034], [0.09, 0.05], [0.14, 0.074], [0.144, 0.068], [0.09, 0.034], [0.02, 0.008], [-0.06, -0.004], [-0.13, -0.004]];
      bar(m, W, foil, (u) => [y - 0.012 * u * u, z], () => 1, SLOT.TRIM);
      for (const s of [-1, 1]) { m.box(s * (W + 0.006), y - 0.01, z + 0.005, 0.01, 0.15, 0.33, SLOT.TRIM); m.box(s * (W + 0.0125), y + 0.045, z + 0.005, 0.002, 0.012, 0.3, SLOT.STRIPE);
        const x = s * 0.4, base = top(x, z - 0.02) - 0.02; for (const q of [-1, 1]) m.surf((v, t) => { const c = 0.1 - 0.035 * v; return [x + q * 0.007 * (1 - t ** 4), base + (y + 0.01 - base) * v, z - 0.05 * (1 - v) + c * t]; }, lin(0, 1, 5), q > 0 ? [1, 0.75, 0, -0.75, -1] : [-1, -0.75, 0, 0.75, 1], SLOT.TRIM); m.box(x, base + 0.022, z - 0.05, 0.05, 0.012, 0.22, SLOT.TRIM); }
      return m.build(); },
  };
  function plateGeo(text) { const a = AT[kind]; if (!a) return null; const [y, w, h, z = back(y, w, h) + 0.007, lean = 0] = a, m = new Mesh(); tag({ m, hi: true, RIM: SLOT.RIM, RUBBER: SLOT.RUBBER }, [0, 0, 0], 1, text || OWN[kind], w + 0.006, h + 0.006, 0.0085); return m.build().rotateX(lean).translate(0, y, z); }
  const part = (id) => (made[id] ||= SHAPES[id]());
  /** the plate has a palette of its own and shares the light, the dents and all the rest with the car */
  const coloured = (m, p) => { for (const [k, col] of [[SLOT.RIM, p.color], [SLOT.RUBBER, p.ink]]) { m.uniforms.uCol.value[k].set(col); m.uniforms.uMt.value[k].set(0.05, 0.35, 0, 0); } return m; };
  function hang(geo, m, name) { const src = body.children[0], o = new src.constructor(geo, m); o.name = name; o.userData.now = true; body.add(o); on.push(o); }
  return {
    /** what this paint would bolt on, for the small pictures (portrait.js): [geometry, colours or null]. The caller throws the plate away */
    parts: (p) => [...(p.rear && SHAPES[p.rear] ? [{ geo: part(p.rear) }] : []), ...(p.plate && AT[kind] ? [{ geo: plateGeo(p.plate.text), plate: p.plate, once: true }] : [])], coloured,
    set(p) {
      for (const o of on) { o.removeFromParent(); if (o.name === 'plate') o.geometry.dispose(); } on = [];
      if (p.rear && SHAPES[p.rear]) hang(part(p.rear), mat, 'rear');
      if (p.plate && AT[kind]) { plate ||= Object.assign(material(), { uniforms: { ...mat.uniforms, uCol: { value: mat.uniforms.uCol.value.map((c) => c.clone()) }, uMt: { value: mat.uniforms.uMt.value.map((c) => c.clone()) } } }); coloured(plate, p.plate); hang(plateGeo(p.plate.text), plate, 'plate'); }
    },
    dispose() { for (const o of on) if (o.name === 'plate') o.geometry.dispose(); for (const k in made) made[k].dispose(); plate?.dispose(); },
  };
}
