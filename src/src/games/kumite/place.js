// NEON KUMITE · the painted places. Each stage is a street built from our own code, lit by its own lamps and painted once
// (tools/review/art/kumite/bake); here the paintings are hung at their depths. The ground is a painting seen in true perspective, clear where it is wet,
// so the wall stands in it upside down. Until the pictures arrive, or if they never do, stages.js draws the plain street as before.
const MID = 550, CAMH = 120, WALL = 0.65;
// far: [parallax, x0, x1, y0, y1] · wall: [x0, x1, y0, y1], all in units of their own depth · floor: world x0, x1 · dusk: what the eye sees where nothing is
export const PLACES = {
  alley: { far: [0.16, 640, 78, 540], wall: [620, 78, 204], floor: [-350, 1450], dusk: '#081118', top: '#101c2c', wetA: 0.92, crowd: { n: 6, w: 118, up: 232, down: 4, at: [[-168, 3], [-128, 1], [352, 5]] } }, // the underpass: one great arch, cold, nearly nobody
  roof: { far: [0.16, 640, 78, 540], wall: [620, 78, 204], floor: [-350, 1450], dusk: '#15121c', top: '#181739', wetA: 0.4, crowd: { n: 6, w: 118, up: 232, down: 4, at: [[-560, 2], [236, 4], [282, 0]] } }, // the roof: one round tank against the glow of the city
  viaduct: { far: [0.16, 640, 78, 540], wall: [620, 78, 204], floor: [-350, 1450], dusk: '#0a1420', top: '#16263f', wetA: 0.85, train: 1, crowd: { n: 6, w: 118, up: 232, down: 4, at: [[-476, 5], [-398, 2], [-306, 0], [-182, 1], [-136, 3], [64, 4], [226, 0], [268, 2], [398, 3], [452, 5]] } },
};
let base = null; const root = () => { if (base != null) return base; let b = ''; try { b = new URL('media/kumite/', document.baseURI).href; } catch (e) { b = 'media/kumite/'; } return (base = b); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h)); return c; }, gone = (c) => { c.width = c.height = 0; };
const lin = (g, x0, y0, x1, y1, a, b) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
// the place steps back behind the fighters: from the ground to the height of a head its small contrasts and its colour are taken down by about a quarter; the signs above keep theirs.
// Once for each picture, before it is first hung. air: the colour things take as they recede · a: how much · top, end: rows of the picture where it begins and where it is whole
export function hush(img, air, a, top, end) {
  const w = img.width, h = img.height, C = cv(w, h), g = C.getContext('2d'), L = cv(w, h), q = L.getContext('2d'); let s = img; for (let i = 0; i < 5; i++) { const n = cv(s.width / 2, s.height / 2), m = n.getContext('2d'); m.drawImage(s, 0, 0, n.width, n.height); if (s !== img) gone(s); s = n; } // a soft copy: the lights without the clutter
  q.drawImage(s, 0, 0, w, h); if (s !== img) gone(s); q.globalAlpha = 0.45; q.fillStyle = air; q.fillRect(0, 0, w, h); q.globalAlpha = 1; const fade = (k) => { q.globalCompositeOperation = 'destination-in'; q.fillStyle = lin(q, 0, top, 0, Math.max(top + 1, end), `rgba(0,0,0,0)`, `rgba(0,0,0,${k})`); q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; };
  fade(a); g.drawImage(img, 0, 0); g.drawImage(L, 0, 0); q.globalCompositeOperation = 'copy'; q.fillStyle = '#808080'; q.fillRect(0, 0, w, h); fade(a * 0.4); g.globalCompositeOperation = 'saturation'; g.drawImage(L, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0); gone(L); return C; // clear places stay clear
}
export const AIR = { viaduct: '#47363e', alley: '#24424e', roof: '#54405e' };
const quiet = () => new Promise((ok) => setTimeout(ok, 0));
// one picture at a time, before the place is called ready: the first picture of a fight has nothing left to do. The ground and the train become canvases too: an open picture can be let go and opened again in the middle of a fight
async function settle(A, id) {
  const F = A.P.far, W = A.P.wall, row = (img, y0, y1, y) => (img.height * (y1 - y)) / (y0 + y1), c = AIR[id] || AIR.viaduct, a = id === 'viaduct', copy = (i) => { const n = cv(i.width, i.height); n.getContext('2d').drawImage(i, 0, 0); return n; };
  const wet = mirror(A.wall); await quiet(); A.far = hush(A.far, c, a ? 0.3 : 0.44, row(A.far, F[2], F[3], 330), row(A.far, F[2], F[3], 200)); await quiet(); A.wall = hush(A.wall, c, a ? 0.36 : 0.5, row(A.wall, W[1], W[2], 196), row(A.wall, W[1], W[2], 140)); await quiet();
  A.wet = hush(wet, c, 0.2, -1, 0); gone(wet); if (A.crowd) A.crowd = hush(A.crowd, c, 0.3, -1, 0); await quiet(); A.floor = copy(A.floor); if (A.train) A.train = copy(A.train); await quiet();
}
const cache = {};
const pic = (n) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = root() + n + '.webp'; });
// he has left the game: a while later the paintings are let go (some 17 MB each); they come back from the cache
let leave = 0; export const stay = () => clearTimeout(leave); export function forget(ms = 30000) { clearTimeout(leave); leave = setTimeout(() => { for (const id in cache) { const A = cache[id]; if (!A.ready) continue; delete cache[id]; for (const n of ['far', 'wall', 'floor', 'wet', 'crowd', 'train']) if (A[n] && A[n].getContext) gone(A[n]); } }, ms); }
export const fetched = (id) => !!(cache[id] && cache[id].ready);
export function placeOf(id) { if (!PLACES[id] || typeof Image === 'undefined') return null; if (!cache[id]) { const P = PLACES[id], c = (cache[id] = { P, ready: false }); const names = ['far', 'wall', 'floor'].concat(P.train ? ['train'] : [], P.crowd ? ['crowd'] : []); c.all = Promise.all(names.map((n) => pic(`${id}-${n}`).then((i) => { c[n] = i; }))).then(() => settle(c, id)).then(() => { c.ready = true; }, () => { c.failed = true; }); } return cache[id]; }
// what the wet street gives back: the wall drawn small and pulled long, the way water pulls a light
function mirror(img) { const w = Math.round(img.width / 5), h = Math.round(img.height / 5), a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h; const g = a.getContext('2d'), q = b.getContext('2d'); g.drawImage(img, 0, 0, w, h); const N = 9; for (let i = 0; i < N; i++) { q.globalAlpha = 1 / (i + 1); q.drawImage(a, 0, (i - (N >> 1)) * 2.2); } gone(a); return b; }
const sx = (cam, x, k) => cam.W / 2 + (x - MID - (cam.x - MID) * k) * cam.scale;
const wallY = (cam) => cam.gy - (cam.gyOff || 0) * (1 - WALL) + (WALL - 1) * CAMH * cam.scale;
export function paintBack(ctx, A, st, cam) {
  const { W, H, scale: s } = cam, P = A.P, wy = wallY(cam); const [fk, fx, f0, f1] = P.far;
  const ft = wy - (f1) * s * 0.92; if (ft > -20) { ctx.fillStyle = P.top; ctx.fillRect(-20, -20, W + 40, ft + 24); }
  ctx.drawImage(A.far, sx(cam, MID - fx, fk), ft, fx * 2 * s, (f0 + f1) * s * 0.92);
  if (P.train && !st.train.wait) for (let i = 0; i < 3; i++) { const x = sx(cam, st.train.x - i * 522, 0.6); if (x > -300 * s && x < W + 300 * s) ctx.drawImage(A.train, x - 260 * s, wy - 287 * s, 520 * s, 70 * s); }
  const [wx, w0, w1] = P.wall; ctx.drawImage(A.wall, sx(cam, MID - wx, WALL), wy - (w0 + w1) * s, wx * 2 * s, (w0 + w1) * s + 1);
}
export function paintFloor(ctx, A, st, cam) {
  const { W, H, gy, scale: s } = cam, P = A.P, wy = wallY(cam), T = st.t || 0; ctx.fillStyle = P.dusk; ctx.fillRect(-20, wy, W + 40, H - wy + 40);
  const [wx, w0, w1] = P.wall, wl = sx(cam, MID - wx, WALL), ww = wx * 2 * s, wh = (w0 + w1) * s, M = A.wet; // the wall, upside down
  if (!cam.dry) { ctx.globalAlpha = P.wetA; const step = Math.max(3, 5 * s / 2); for (let y = 0; y < Math.min(wh, H - wy + 20); y += step) { const v = 1 - (y + step) / wh; if (v < 0) break; const off = st.reduced ? 0 : Math.sin(y * 0.21 + T * 0.03) * (0.4 + y * 0.012); ctx.drawImage(M, 0, v * M.height, M.width, (step / wh) * M.height, wl + off, wy + y, ww, step + 0.6); } ctx.globalAlpha = 1; }
  const F = A.floor, [x0, x1] = P.floor, fw = F.width, fh = F.height, row = (y) => fh * Math.pow(Math.max(0, Math.min(1, ((1 + (y - gy) / (CAMH * s)) - 0.65) / 3.25)), 1 / 1.7); const d = cam.lowFx ? 3 : 2; let y = Math.floor(wy), a = row(y);
  while (y < H + 12) { const h = y < gy + 40 * s ? d : d * 2, b = Math.max(a + 0.35, row(y + h)), k = Math.max(0.65, 1 + (y + h / 2 - gy) / (CAMH * s)); const l = W / 2 + (x0 - cam.x) * k * s, sh = Math.min(b - a, fh - a); if (sh <= 0) break; ctx.drawImage(F, 0, Math.min(a, fh - 1), fw, sh, l, y, (x1 - x0) * k * s, h + 0.5); y += h; a = row(y); }
}
// one of the crowd, cut out of the sheet: v who, pose 0 watching, 1 arms up, 2 clapping
export function paintPerson(ctx, A, v, pose, x, y, k, flip, breathe) { const C = A.P.crowd, w = A.crowd.width / C.n, h = A.crowd.height / 3; ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -k : k, k * breathe); ctx.drawImage(A.crowd, (v % C.n) * w, pose * h, w, h, -C.w / 2, -C.up, C.w, C.up + C.down); ctx.restore(); }
