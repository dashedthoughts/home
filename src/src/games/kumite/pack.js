// NEON KUMITE · how a sculpted body travels. Triangles are told by the edge they grow from, points by how far they land from where their neighbours point,
// each kind of number in its own zipped stream. This file only unpacks; the packer is in tools/review/art/kumite/bake/packer.mjs.
export const CH = 17; // streams: 0 triangle codes · 1,2 spelled-out points · 3-8 place · 9,10 normal · 11 colour · 12 hollow · 13 line · 14-16 bones + weights (interleaved by kind)
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const tree = (L) => { const count = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(L.length); for (const l of L) count[l]++; count[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + count[i - 1]; L.forEach((l, i) => { if (l) sym[off[l]++] = i; }); return [count, sym]; };
// plain raw deflate, so that nothing depends on what the browser brings along
export function inflate(S, size) {
  const out = new Uint8Array(size); let o = 0, p = 0, hold = 0, nb = 0; const bits = (n) => { while (nb < n) { hold |= S[p++] << nb; nb += 8; } const v = hold & ((1 << n) - 1); hold >>>= n; nb -= n; return v; };
  const read = ([count, sym]) => { let code = 0, first = 0, at = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = count[l]; if (code - c < first) return sym[at + (code - first)]; at += c; first = (first + c) << 1; code <<= 1; } throw new Error('pack'); };
  for (let last = 0; !last;) { last = bits(1); const type = bits(2); let lt, dt;
    if (type === 0) { hold = nb = 0; const n = S[p] | (S[p + 1] << 8); p += 4; out.set(S.subarray(p, p + n), o); o += n; p += n; continue; }
    if (type === 1) { const L = []; for (let i = 0; i < 288; i++) L.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lt = tree(L); dt = tree(Array(30).fill(5)); }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, C = Array(19).fill(0); for (let i = 0; i < nc; i++) C[OR[i]] = bits(3); const ct = tree(C), L = []; while (L.length < nl + nd) { const s = read(ct); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; for (let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); r; r--) L.push(v); } } lt = tree(L.slice(0, nl)); dt = tree(L.slice(nl)); }
    for (;;) { const s = read(lt); if (s < 256) out[o++] = s; else if (s === 256) break; else { let n = LB[s - 257] + bits(LX[s - 257]); const d = read(dt), back = DB[d] + bits(DX[d]); for (; n; n--, o++) out[o] = out[o - back]; } } }
  return out;
}
const raw = (s) => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < o.length; i++) o[i] = b.charCodeAt(i); return o; };
// the walk both sides take. next(): the code of the next triangle · word(): a spelled-out point · born(v, a, b, d): a new point, grown from edge a b opposite d
export function walk(t, next, word, born, tri) {
  const EF = new Int32Array(45).fill(-1), VF = new Int32Array(14).fill(-1); let ep = 0, vp = 0, top = 0; const edge = (a, b, d) => { EF[ep * 3] = a; EF[ep * 3 + 1] = b; EF[ep * 3 + 2] = d; ep = (ep + 1) % 15; }, seen = (v) => { VF[vp] = v; vp = (vp + 1) % 14; };
  for (let i = 0; i < t; i++) { const c = next(EF, VF, ep, vp, top), e = c >> 4, k = c & 15; const get = (k, a, b, d) => { let v; if (k === 0) { v = top++; born(v, a, b, d); seen(v); } else if (k < 15) v = VF[(vp + 14 - k) % 14]; else { v = top - 1 - word(); seen(v); } return v; };
    if (e < 15) { const q = ((ep + 14 - e) % 15) * 3, a = EF[q], b = EF[q + 1], v = get(k, a, b, EF[q + 2]); tri(i, a, b, v); edge(v, b, a); edge(a, v, b); }
    else { const z = top - 1, a = get(k, z, z, -1), b = get(next(EF, VF, ep, vp, top) & 15, a, a, -1), v = get(next(EF, VF, ep, vp, top) & 15, a, b, -1); tri(i, a, b, v); edge(b, a, v); edge(v, b, a); edge(a, v, b); } }
  return top;
}
export function open(J) { // → for each part { n, t, I, V: channels as arrays of numbers }
  const S = J.s.map(([len, s]) => inflate(raw(s), len)), at = new Uint32Array(CH), out = {}; const rd = (c) => S[c][at[c]++];
  for (const [name, n, t] of J.p) { const I = new Uint32Array(t), P = new Int32Array(n * 3), N = new Uint8Array(n * 2), A = new Uint8Array(n * 8); // A: colour, hollow, line, 3 bones, 2 weights
    walk(t / 3, () => rd(0), () => rd(1) | (rd(2) << 8), (v, a, b, d) => { for (let k = 0; k < 3; k++) { const g = guess(P, a, b, d, k), r = rd(3 + k * 2) | (rd(4 + k * 2) << 8); P[v * 3 + k] = g + ((r >> 1) ^ -(r & 1)); } for (let k = 0; k < 2; k++) N[v * 2 + k] = ((a < 0 ? 0 : (N[a * 2 + k] + N[b * 2 + k]) >> 1) + rd(9 + k)) & 255; for (let k = 0; k < 8; k++) A[v * 8 + k] = ((a < 0 ? 0 : A[a * 8 + k]) + rd(k < 3 ? 11 + k : k < 6 ? 14 : k < 7 ? 15 : 16)) & 255; }, (i, a, b, v) => { I[i * 3] = a; I[i * 3 + 1] = b; I[i * 3 + 2] = v; });
    out[name] = { n, t, I, P, N, A }; }
  return out;
}
export const guess = (P, a, b, d, k) => (a < 0 ? 0 : d < 0 ? P[a * 3 + k] : Math.round(((P[a * 3 + k] + P[b * 3 + k]) * 0.9 - P[d * 3 + k] * 0.8)));
