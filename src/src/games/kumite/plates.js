// NEON KUMITE · fighters who exist as finished pictures. Outside the fight they are shown as they are: cut out of their studio, set in front of the
// street, given the light of the place at their edges and, in the large views, a breath and a little wind in the hair. All numbers are points of the picture.
//   hero head to foot, fists up · threeq head and shoulders, looking to the right · front the same, looking at you
const ROOT = 'media/kumite/', VER = '?v=1';
const P = {
  rin: {
    // stand: where the soles touch, [x, y, half width] · air: [y where the breath begins, y where it is full, how far it lifts, how much of it reaches the head] · head: chin
    hero: { w: 770, h: 1850, eye: [430, 180], chin: 307, mid: 392, feet: [[82, 1826, 78], [628, 1738, 122]], split: 370, air: [830, 540, 3.4, 0.6], wind: [[232, 262, 78, 3.4], [499, 232, 30, 1.8]] },
    threeq: { w: 666, h: 1005, eye: [440, 312], chin: 540, air: [1500, 700, 2.6, 0.45], wind: [[40, 480, 190, 7], [566, 430, 82, 4.5]] },
    front: { w: 667, h: 1005, eye: [338, 312], chin: 540, air: [1500, 700, 2.4, 0.45], wind: [[140, 470, 74, 4], [530, 470, 76, 4]] },
    // the second jacket: lime to burnt orange, while grey stays grey. Only where the mask of the jacket is
    dye: [0.728, 0.57, -0.299, 0.416, -0.15, 0.734, 0.092, -0.311, 1.219],
  },
};
const OF = { bust: 'threeq', stand: 'hero', vs: 'hero', win: 'front', cut: 'threeq', cutr: 'front', cuts: 'threeq', cutrs: 'front', end: 'threeq', title: 'hero' }, of = (kind, a) => (kind === 'bust' && a > 1.12 ? 'hero' : OF[kind]); // cut at the left, cutr at the right; with an s on a phone held sideways. A wide card shows both shoulders: only the whole figure has them
export const hasPlates = (id) => !!P[id];

// ---------------------------------------------------------------- the files: the small one first, the large one when somebody needs its points
const IMG = {}, eyes = new Set(); export const onPlate = (f) => { eyes.add(f); return () => eyes.delete(f); };
const get = (n) => { let q = IMG[n]; if (q) return q.i; q = IMG[n] = { i: null, no: 0 }; const go = () => { const i = new Image(); i.decoding = 'async'; i.onload = () => { const ok = () => { q.i = i; for (const f of eyes) f(n.split('-')[0]); }; i.decode ? i.decode().then(ok, ok) : ok(); }; i.onerror = () => { if (++q.no < 4) setTimeout(go, 2500 * q.no); }; i.src = `${ROOT}${n}.webp${VER}`; }; go(); return null; };
export const street = (n) => get('back-' + n), prop = (n) => get(n);
// the others are painted by the graphics card, which takes a moment: until then a finished still of each, by tools/review/art/kumite/cards/stills.cjs. [height of the head, its place, the top of the hair] in points of the picture
const STILL = { ganji: { bust: [149, 273, 256, 140], vs: [113, 349, 195, 106] }, suzu: { bust: [149, 292, 191, 91], vs: [113, 364, 145, 75] }, sayo: { bust: [149, 336, 336, 231], vs: [113, 394, 255, 181] } };
const stillOf = (kind) => (kind === 'stand' || kind === 'bust' ? kind : 'vs');
export const stillReady = (id, kind) => !!(STILL[id] && get(`${id}-s-${stillOf(kind)}`));
export function still(id, kind, w, h, at) { const n = stillOf(kind), i = get(`${id}-s-${n}`); if (!i) return null; const c = layer(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (n === 'stand') { const k = Math.min((w * 0.9) / i.width, (h * 0.9) / i.height); g.drawImage(i, (w - i.width * k) / 2, h * 0.955 - i.height * k, i.width * k, i.height * k); return c; } const [head, x, y, top] = STILL[id][n], k = Math.min(at[0] / head, (at[2] - 0.035 * h) / (y - top)); g.drawImage(i, at[1] - x * k, at[2] - y * k, i.width * k, i.height * k); return c; }
const SMALL = { hero: 0.42, threeq: 0.45, front: 0.45 };
function best(id, n, k) { const s = `${id}-p-${n}`, L = IMG[s] && IMG[s].i; if (L) return L; const S = get(s + '-s'); if (k > SMALL[n] * 1.12 && (S || (IMG[s + '-s'] && IMG[s + '-s'].no))) get(s); return S; }
/** is there anything to show yet? asks for it if not */
export const plateReady = (id, kind, a) => !!best(id, of(kind, a), 0);
/** a number that changes when a better picture is there */
export const plateRank = (id, kind, alt, a) => { const s = `${id}-p-${of(kind, a)}`, f = (n) => (IMG[n] && IMG[n].i ? 1 : 0); return f(s + '-s') + 2 * f(s) + (alt ? 4 * f(s + '-j') : 0); };

// ---------------------------------------------------------------- where the picture lies in a frame of w by h: k points a point, its corner at ox, oy
export function lay(id, kind, w, h) {
  const a = w / h, n = of(kind, a), q = P[id][n]; let k, ox, oy;
  if (kind === 'stand') { k = Math.min((h * 0.895) / (q.h - 24), (w * 0.93) / 740); ox = w * 0.5 - q.mid * k; oy = h * 0.95 - 1834 * k; }
  else if (kind === 'vs') { k = Math.min((h * 0.325) / 291, (w * 0.95) / 700); ox = w * 0.455 - q.mid * k; oy = h * 0.4 - q.eye[1] * k; }
  else if (kind === 'title') { // the front door: beside the menu on a wide screen, over it on a phone held upright, left of it on one held sideways
    if (a < 1) { k = Math.min(w / 730, (h * 0.5) / 800); ox = w * 0.5 - 385 * k; oy = h * 0.655 - 800 * k; } else if (small()) { k = h / 860; ox = w * 0.185 - 385 * k; oy = h * 0.05 - 14 * k; } else { k = Math.min(h / 1190, (w * 0.46) / 700); ox = w * 0.7 - 400 * k; oy = h - 1112 * k; } }
  else if (kind === 'bust' && n === 'hero') { k = h / 362; ox = w * 0.5 - 392 * k; oy = h * 0.515 - q.eye[1] * k; }
  else if (kind === 'end') { k = h / 842; ox = -3 * k; oy = h * 0.075 - 35 * k; }
  else if (kind === 'cuts') { k = h / 592; ox = Math.min(-3 * k, w * 0.335 - q.eye[0] * k); oy = -14 * k; }
  else if (kind === 'cutrs') { k = h / 592; ox = w * 0.74 - q.eye[0] * k; oy = -14 * k; }
  else if (n === 'threeq' && a > 0.95) { k = h / 712; ox = -3 * k; oy = 2 * k; } // wide: the picture ends at the left shoulder, so that is where the frame ends
  else if (kind === 'cutr' && a > 0.95) { k = h / 622; ox = w - 664 * k; oy = 4 * k; }
  else { k = Math.max(w / 652, h / 985); ox = w * 0.5 - (n === 'front' ? 333 : 340) * k; ox = Math.min(-3 * k, Math.max(w - (q.w - 3) * k, ox)); oy = Math.min(26 * k, Math.max(h - (q.h - 4) * k, h * (kind === 'win' ? 0.47 : kind === 'bust' ? 0.43 : 0.36) - q.eye[1] * k)); }
  if ((kind === 'cut' || kind === 'cutr') && a < 0.95) oy = Math.max(h - (q.h - 4) * k, Math.min(h * 0.095 - 35 * k, 60 * k)); // the cap stays clear of the bars of the fight
  return { k, ox, oy, q, n };
}
const small = () => typeof window !== 'undefined' && window.innerHeight <= 500;
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const put = (g, i, L, q) => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(i, L.ox, L.oy, q.w * L.k, q.h * L.k); };

function dye(c, id, L, q, w, h) { // the jacket turned to the second colour
  const m = get(`${id}-p-${L.n}-j`); if (!m) return; const t = layer(w, h), tg = t.getContext('2d', { willReadFrequently: true }); put(tg, m, L, q); const g = c.getContext('2d'), x0 = Math.max(0, Math.floor(L.ox)), y0 = Math.max(0, Math.floor(L.oy)), x1 = Math.min(w, Math.ceil(L.ox + q.w * L.k)), y1 = Math.min(h, Math.ceil(L.oy + q.h * L.k)); if (x1 <= x0 || y1 <= y0) return;
  const I = g.getImageData(x0, y0, x1 - x0, y1 - y0), d = I.data, M = tg.getImageData(x0, y0, x1 - x0, y1 - y0).data, D = P[id].dye;
  for (let i = 0; i < d.length; i += 4) { const a = M[i] / 255; if (a < 0.02 || !d[i + 3]) continue; const r = d[i], e = d[i + 1], b = d[i + 2]; d[i] = r + (r * D[0] + e * D[1] + b * D[2] - r) * a; d[i + 1] = e + (r * D[3] + e * D[4] + b * D[5] - e) * a; d[i + 2] = b + (r * D[6] + e * D[7] + b * D[8] - b) * a; } g.putImageData(I, x0, y0);
}
// light of the place that creeps round the edge: the wall behind, kept only where the figure is about to end, laid over it like a glow
function wrap(c, wall, w, h, r, amt) {
  const s = Math.min(1, 420 / Math.max(w, h)), W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)), e = layer(W, H), g = e.getContext('2d'), n = Math.max(2, Math.round((r * s) / 1.5)); g.imageSmoothingQuality = 'high';
  const a = layer(W / n, H / n), ag = a.getContext('2d'); ag.imageSmoothingQuality = 'high'; ag.drawImage(c, 0, 0, a.width, a.height); // the outline, softened by making it tiny
  g.drawImage(wall, 0, 0, W, H); g.globalCompositeOperation = 'destination-out'; g.drawImage(a, 0, 0, W, H); g.drawImage(a, 0, 0, W, H);
  const o = c.getContext('2d'); o.save(); o.globalCompositeOperation = 'source-atop'; const b = layer(w, h), bg = b.getContext('2d'); bg.imageSmoothingQuality = 'high'; bg.drawImage(e, 0, 0, w, h); bg.globalCompositeOperation = 'destination-in'; bg.drawImage(c, 0, 0); o.globalCompositeOperation = 'screen'; o.globalAlpha = amt; o.drawImage(b, 0, 0); o.restore();
}
/** lanterns in front of her: the white cap and the near cheek take their colour, the side towards the street stays cool */
export function warmth(c, w, h) { const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'source-atop'; const m = layer(w, h), q = m.getContext('2d'); q.drawImage(c, 0, 0); g.globalCompositeOperation = 'multiply'; const x = h * 0.12, y = h * 0.8, a = g.createLinearGradient(x, 0, y, 0); a.addColorStop(0, '#a49a9e'); a.addColorStop(0.55, '#f3c39a'); a.addColorStop(1, '#ffcf9c'); g.fillStyle = a; const t = layer(w, h), tg = t.getContext('2d'); tg.fillStyle = a; tg.fillRect(0, 0, w, h); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0); g.drawImage(t, 0, 0); g.globalCompositeOperation = 'screen'; const b = tg.createRadialGradient(h * 0.86, h * 0.42, 0, h * 0.86, h * 0.42, h * 0.6); b.addColorStop(0, 'rgba(255,146,66,0.5)'); b.addColorStop(1, 'rgba(255,140,60,0)'); tg.globalCompositeOperation = 'copy'; tg.fillStyle = b; tg.fillRect(0, 0, w, h); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0); g.drawImage(t, 0, 0); g.restore(); }
/** the figure on nothing, w by h points, in the light of the wall behind it. tone: the dark of that wall */
export function plate(id, kind, alt, w, h, wall, tone) {
  const L = lay(id, kind, w, h), q = L.q, i = best(id, L.n, L.k); if (!i) return null; const c = layer(w, h), g = c.getContext('2d', alt ? { willReadFrequently: true } : undefined); put(g, i, L, q); if (alt) dye(c, id, L, q, w, h);
  g.save(); g.globalCompositeOperation = 'source-atop'; // the studio was brighter than the street: the depth of the night goes into the lower half, the face stays as it is
  const y0 = kind === 'stand' ? h * 0.45 : Math.max(0, L.oy + q.chin * L.k), v = g.createLinearGradient(0, y0, 0, h); v.addColorStop(0, tone + '00'); v.addColorStop(1, tone + '40'); g.fillStyle = v; g.fillRect(0, y0, w, h - y0); g.restore();
  if (wall) wrap(c, wall, w, h, Math.max(5, (kind === 'stand' ? 18 : 24) * L.k), 0.42);
  c.lay = L; c.id = id; return c;
}
/** what a wet street gives back under each foot, and the dark where the sole touches. Drawn before the figure */
export function ground(g, c, w, h) {
  const L = c.lay, q = L.q, X = (x) => L.ox + x * L.k, Y = (y) => L.oy + y * L.k; g.save();
  q.feet.forEach(([, fy], n) => { const y = Y(fy), sx = X(q.split), x0 = n ? sx : 0, x1 = n ? w : sx, hh = Math.min(h - y, h * 0.16); if (hh < 2) return; const m = layer(x1 - x0, hh), mg = m.getContext('2d'); mg.translate(-x0, 0); mg.scale(1, -1); mg.drawImage(c, 0, -y); mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = 'destination-in'; const v = mg.createLinearGradient(0, 0, 0, hh); v.addColorStop(0, 'rgba(0,0,0,0.42)'); v.addColorStop(1, 'rgba(0,0,0,0)'); mg.fillStyle = v; mg.fillRect(0, 0, x1 - x0, hh); g.drawImage(m, x0, y); });
  const blot = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const r = g.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(0, `rgba(5,6,10,${a})`); r.addColorStop(0.5, `rgba(5,6,10,${a * 0.55})`); r.addColorStop(1, 'rgba(5,6,10,0)'); g.fillStyle = r; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  blot(X(400), Y(1750), 430 * L.k, 95 * L.k, 0.5); for (const [x, y, r] of q.feet) { blot(X(x + 14), Y(y - 10), r * 1.5 * L.k, 34 * L.k, 0.75); blot(X(x), Y(y - 4), r * 1.05 * L.k, 15 * L.k, 0.9); } g.restore();
}

// ---------------------------------------------------------------- a breath, and wind in the loose hair: the finished figure, bent a few points by a small shader. One card for all of them
const VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}';
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 S;uniform vec3 L;uniform vec4 A;uniform float T;uniform vec4 W[3];
void main(){vec2 p=(v*S-L.xy)/L.z,d=vec2(0.);float b=.5-.5*cos(T*1.55);float up=smoothstep(A.x,A.y,p.y);d.y-=up*mix(A.w,1.,smoothstep(A.y*.45,A.y,p.y))*A.z*b;
for(int i=0;i<3;i++){vec2 q=p-W[i].xy;float r=length(q)/max(W[i].z,1.);if(r<1.){float w=(1.-r*r);w*=w*W[i].w;float f=float(i)*2.1;float a=sin(T*1.35+f-q.y*.011)*.75+sin(T*3.1+f*1.7+q.y*.021-q.x*.013)*.3;d+=w*vec2(a,.28*sin(T*1.9+f+q.x*.02));}}
o=texture(s,(v*S-d*L.z)/S);}`;
let G = null; function card() {
  if (G) return G.gl && !G.gl.isContextLost() ? G : null; G = { gl: null }; try { const c = document.createElement('canvas'), gl = c.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return null; const p = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, x); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.bindAttribLocation(p, 0, 'a'); const at = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); G = { gl, c, u: Object.fromEntries(['S', 'L', 'A', 'T', 'W'].map((n) => [n, gl.getUniformLocation(p, n)])), tex: new Map() }; } catch (e) { return null; } return G;
}
/** the figure c (from plate()) at the time t in seconds: a canvas to draw from now, its lower left corner. Null where it cannot be done */
export function stir(c, t) {
  const X = card(); if (!X || !c.lay) return null; const { gl, u } = X, w = c.width, h = c.height, L = c.lay, q = L.q; let T = X.tex.get(c);
  if (!T) { for (const [k, o] of X.tex) { if (X.tex.size < 4) break; gl.deleteTexture(o); X.tex.delete(k); } T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); X.tex.set(c, T); } else gl.bindTexture(gl.TEXTURE_2D, T);
  if (X.c.width < w || X.c.height < h) { X.c.width = Math.max(X.c.width, w); X.c.height = Math.max(X.c.height, h); } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const W = new Float32Array(12); q.wind.forEach((b, i) => W.set(b, i * 4)); gl.uniform2f(u.S, w, h); gl.uniform3f(u.L, L.ox, L.oy, L.k); gl.uniform4f(u.A, ...q.air); gl.uniform1f(u.T, t); gl.uniform4fv(u.W, W); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return X.c;
}
/** nobody is looking any more: the pictures on the card are let go */
export function rest(c) { if (!G || !G.gl || !G.tex.has(c)) return; G.gl.deleteTexture(G.tex.get(c)); G.tex.delete(c); }
