// Somebody else's engine, as it reaches you: the same model at half the rate, sent through the air. The air is a delay as long as the way, so when the way
// grows shorter the note rises and when it grows longer it falls: nobody has to work that out. Far off only the low part arrives, and the pipes point backwards.
import { createHalf } from './model.js';

export function createOther(rate, opts) {
  const N = 2 ** Math.ceil(Math.log2(rate * 0.3)), M = N - 1, m = createHalf(rate, opts), air = new Float32Array(N), A = new Float32Array(2048), B = new Float32Array(2048); let pos = 0, on = false, level = 0, d1 = 0, d2 = 0, l = 0, r = 0, lp = 0, lq = 0, cut = 0.3, id = '', next = null, fresh = true;
  const want = { dist: 60, side: 0, tail: 1, on: 0 };
  const sit = (n) => { id = n[0]; m.seat(n[0], n[1]); fresh = true; };
  return {
    seat(name, spec) { if (name === id && !next) return; if (level < 0.001) sit([name, spec]); else next = [name, spec]; },
    /** dist = metres from your ear, side = -1..1, tail = 1 if you look at its pipes, 0 if at its nose; and what the model wants to know */
    set(x) { for (const k of ['dist', 'side', 'tail']) if (x[k] !== undefined && !Number.isFinite(x[k])) x = { ...x, [k]: want[k] }; if (Math.abs((x.dist ?? want.dist) - want.dist) > 12) fresh = 'jump'; Object.assign(want, x); m.set({ ...x, on: 1 }); if (x.on !== undefined) on = !!x.on; if (x.on) { /* already there */ } },
    shift: (e) => m.shift(e),
    quiet() { on = false; },
    render(left, right, n) {
      const away = next || !on || fresh === 'jump', steps = 1 - Math.exp(-n / rate / 0.045), was = d2, lv0 = level, open = fresh && level < 0.002;
      if (level < 0.002) { if (next) { const q = next; next = null; sit(q); } if (fresh) { d1 = d2 = want.dist; air.fill(0); fresh = false; } }
      if (!on && level < 0.0005) { level = 0; m.quiet(0.01); left.fill(0); right.fill(0); if (m.look().on < 0.01) return false; }
      if (!open) { d1 += (want.dist - d1) * steps; d2 += (d1 - d2) * steps; } const from = open ? d2 : was, to = away ? 0 : Math.min(1, 7 / Math.max(4, d2)) * Math.max(0, Math.min(1, (95 - d2) / 25)); level += (to - level) * (1 - Math.exp(-n / rate / (away ? 0.03 : 0.08)));
      m.render(A, B, n); const p = (Math.max(-1, Math.min(1, want.side)) * 0.8 + 1) * Math.PI / 4, tl = Math.cos(p) * 1.2, tr = Math.sin(p) * 1.2, hz = (900 + 7500 * (0.25 + 0.75 * want.tail) / (1 + d2 / 22)), kc = 1 - Math.exp((-6.2832 * hz) / rate);
      for (let i = 0; i < n; i++) {
        const u = i / n, at = ((from + (d2 - from) * u) / 343) * rate + 2, j = Math.floor(at), f = at - j; air[pos & M] = A[i]; const x = air[(pos - j) & M] * (1 - f) + air[(pos - j - 1) & M] * f; cut += (kc - cut) * 0.002; lp += cut * (x - lp); lq += cut * (lp - lq); l += (tl - l) * 0.002; r += (tr - r) * 0.002;
        const y = lq * (lv0 + (level - lv0) * u); left[i] = y * l; right[i] = y * r; pos++;
      }
      return true;
    },
    look: () => ({ ...m.look(), level, dist: d2 }),
  };
}
