// NEON KUMITE · measures the four fighters from the sculpt itself, with the head (chin to top of the skull, no hair) as the unit.
// Bones never change length (skel.js), so what is true at rest holds in every cut; only the camera foreshortens. Run: node measure.mjs
import * as Bd from './bake/body.mjs'; import { BUILD } from './bake/build.mjs';
const SHOE = 13.2; // heel and toe beyond the ankle and the ball (bake/rin.mjs shoe)
const edge = (f, a, d, far = 60) => { let t = far; while (t > 0 && f(a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t) > 0) t -= 0.05; return t; };
export function measure(id) {
  const o = BUILD[id], sk = Bd.skeleton(id), { J, B } = sk, A = Bd.anatomy(sk, o.body), h = Bd.head(sk, o.head), H = J.H;
  const top = H[1] + edge(h.skull, H, [0, 1, 0]), chin = H[1] - edge(h.skull, [H[0], H[1], H[2] + 0.6 * h.r], [0, -1, 0], 20), hd = top - chin;
  const U = A.UR, E = A.ER, at = (l, t) => { const p = l(t); return edge(A.armR, p, l.O, 14) + edge(A.armR, p, l.O.map((v) => -v), 14); };
  const wide = (f, y, z = 0) => edge(f, [0, y, z], [1, 0, 0], 40) * 2; let waist = 1e9; for (let u = -0.25; u < 0.3; u += 0.02) waist = Math.min(waist, wide(A.trunk, A.y(u))); let hip = 0; for (let y = J.P[1] - 10; y < J.P[1] + 6; y++) hip = Math.max(hip, wide((x, a, b) => Math.min(A.trunk(x, a, b), A.legL(x, a, b)), y));
  const shoulders = 2 * (B.sw + Math.max(...[0.02, 0.06, 0.1, 0.14, 0.18].map((t) => edge(A.armR, U(t), U.O, 14)))), HN = Bd.hand(sk, 'R', 'blade', o.hand); let hand = 0; for (let t = 10; t < 32; t += 0.1) for (let k = -4; k <= 4; k += 0.5) if (HN.f(...HN.V(t / (o.hand.len || 1), k, -1)) < 0 || HN.f(...HN.V(t / (o.hand.len || 1), k, -2.5)) < 0 || HN.f(...HN.V(t / (o.hand.len || 1), k, 0)) < 0) hand = t;
  const neckY = (J.N[1] + chin) / 2 + 1, r = (v, n = 2) => +(v / hd).toFixed(n);
  return { id, heads: r(top), shoulders: r(shoulders), waist: r(waist), hips: r(hip), 'neck/headwide': +(wide(h.neck, neckY, -1.6) / wide(h.skull, H[1] + 0.2 * h.r)).toFixed(2), hand: r(hand), foot: r(B.foot * 0.72 + SHOE), 'wrist below hip': r(J.QR[1] - (J.SR[1] - B.uarm - B.farm)), upperarm: r(at(U, 0.5)), forearm: r(at(E, 0.22)), wrist: r(at(E, 0.92)), leg: +(J.QR[1] / top).toFixed(3), chinToShoulder: r(chin - J.SR[1]) };
}
if ((process.argv[1] || '').endsWith('measure.mjs')) console.table(Object.fromEntries(Object.keys(BUILD).map((i) => { const { id, ...m } = measure(i); return [id, m]; })));
