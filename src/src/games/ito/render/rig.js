// The courier's skeleton, shared by the game and by the tool that bakes the figure (tools/review/art/ito/bake).
// Metres, 1.76 m tall. x is the courier's left, y up, z forward. BIND: where each bone sits and how it is turned in the pose the figure was sculpted in.
export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, uaL: 5, laL: 6, haL: 7, fiL: 8, uaR: 9, laR: 10, haR: 11, fiR: 12, ulL: 13, llL: 14, ftL: 15, toL: 16, ulR: 17, llR: 18, ftR: 19, toR: 20, pack: 21 }, NB = 22;
export const UA = 0.285, LA = 0.255, UL = 0.43, LL = 0.415, FOOT = 0.085, HIPX = 0.088, HIPY = 0.97, HIPJ = 0.93;
export const SHX = 0.178, SHY = 1.405, SPINE = 1.06, CHEST = 1.22, NECK = 1.475, HEAD = 1.56;
const A = 0.72, G = 0.06; // arms and legs a little apart while sculpting
const down = (o, r, l) => [o[0] + Math.sin(r) * l, o[1] - Math.cos(r) * l, o[2]];
const side = (s) => {
  const ua = [s * SHX, SHY, -0.01], la = down(ua, s * A, UA), ha = down(la, s * A, LA), fi = down(ha, s * A, 0.086), ul = [s * HIPX, HIPJ, 0], ll = down(ul, s * G, UL), ft = down(ll, s * G, LL);
  return { ua: { o: ua, r: [0, 0, s * A] }, la: { o: la, r: [0, 0, s * A] }, ha: { o: ha, r: [0, 0, s * A] }, fi: { o: fi, r: [0, 0, s * A] }, ul: { o: ul, r: [0, 0, s * G] }, ll: { o: ll, r: [0, 0, s * G] }, ft: { o: ft, r: [0, 0, 0] }, to: { o: [ft[0], ft[1] - 0.05, ft[2] + 0.098], r: [0, 0, 0] } };
};
export const BIND = { hips: { o: [0, HIPY, 0], r: [0, 0, 0] }, spine: { o: [0, SPINE, 0], r: [0, 0, 0] }, chest: { o: [0, CHEST, 0], r: [0, 0, 0] }, neck: { o: [0, NECK, -0.015], r: [0, 0, 0] }, head: { o: [0, HEAD, -0.005], r: [0, 0, 0] }, pack: { o: [0.012, 1.19, -0.118], r: [0.05, 0, -0.16] } };
for (const [k, s] of [['L', 1], ['R', -1]]) { const q = side(s); for (const n in q) BIND[n + k] = q[n]; }
