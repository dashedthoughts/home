// The filming build: node tools/film/build.mjs <out dir>. The game as it is, with the film's own road and places in place of Tokyo's (road.js,
// scene.js) and a handful of changes that only the film needs, listed here. Every one of them must still find its place, or the build stops.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKY } from './sky.js';

const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '../../src/game'), out = resolve(process.argv[2] || 'film-build');
// noise that would tell one end of the take from the other counts along the road, and starts again every TAKE metres
const PATCH = {
  'track/build.js': [
    ['function closedPath(def) {', 'function closedPath(def) { if (def.open) { const q = def.lap.map((p) => ({ ...p })), l = curvatureProfile(q).L; q[q.length - 1].len += Math.ceil(l / 2) * 2 - l; return buildPath("main", q, def.startH, ...def.start, true, def.linear); }'],
  ],
  'render/track3d.js': [
    ['if (side < 0) quad(b, p0, p1, p2, p3, c0, glow, true, c1); else quad(b, p1, p0, p3, p2, c1, glow, true, c0);', 'window.FILM.tun = inTun; if (side < 0) quad(b, p0, p1, p2, p3, c0, glow, true, c1); else quad(b, p1, p0, p3, p2, c1, glow, true, c0); window.FILM.tun = false;'],
    ['if (path.closed && j === path.n) sample(path, 0, o1);', ''], // the road is open: no wall from its end back to its start
    ["if (dir > 0) panel(G.at(o.x, o.z), atlas.uv.underline, ...at(0, 7.7, -1.65), 13, 1.9, o.h, 1.2);", ''],
    ["const led = mapId === 'tokyo' ? rgb(DISTRICTS[d].lamp, 0.3)", "const led = window.FILM.mood === 'outrun' ? rgb('#ff3fa4', 1.5) : mapId === 'tokyo' ? rgb(DISTRICTS[d].lamp, 0.3)"],
  ],
  'render/post.js': [
    ['bp.compositeMaterial.uniforms.bloomFactors.value =', 'bp.highPassUniforms.luminosityThreshold.value = 0.3; bp.highPassUniforms.smoothWidth.value = 0.9; bp.compositeMaterial.uniforms.bloomFactors.value ='], // a tube thinner than a point lights up in one picture and not in the next: here it begins to glow gradually
  ],
  'render/batch.js': [
    ['const k = glow > 0 || !sh ? 1 : shade(nn.x, nn.y, nn.z), i = b.n;', 'const [nx, nz] = window.FILM.turn ? window.FILM.turn(nn, p0[2]) : [nn.x, nn.z], k = glow > 0 || !sh ? 1 : shade(nx, nn.y, nz), i = b.n;'],
  ],
  'render/lib.js': [
    // a wet road draws what it mirrors out long, and past the foot of a tunnel's wall that is the town behind it: in the tunnels it looks no further than the wall
    ['vec3 q = texture2D(tMirror, m + vec2(bump * .3 * t, (t - .4) * str * 2.)).rgb; if (q.r + q.g + q.b < 1e3) a += q * w; wsum += w; }', 'float up = (t - .4) * str * 2.; if (s > 30. && s < 262.) up = min(up, 0.) - .012; vec3 q = texture2D(tMirror, m + vec2(bump * .3 * t, up)).rgb; if (q.r + q.g + q.b < 1e3) a += q * w; wsum += w; } if (s > 30. && s < 262.) a *= smoothstep(.2, 2., min(wl + x, wr - x));'],
    // the walls count in metres of the map. Those of the second tunnel count as if they stood where the first one does (road.js, same)
    ["float g = .9 + .2 * vn(vWp.xz * .7 + vWp.y * 1.3);\n        if (vC.a < -.5)", "vec3 pw = vWp, nw = n; ${window.FILM.same()} float g = .9 + .2 * vn(pw.xz * .7 + pw.y * 1.3);\n        if (vC.a < -.5)"],
    ['vec2 t = vec2(dot(vWp.xz, normalize(vec2(-n.z, n.x) + 1e-4)), vWp.y * 1.02)', 'vec2 t = vec2(dot(pw.xz, normalize(vec2(-nw.z, nw.x) + 1e-4)), pw.y * 1.02)'],
    ['float x = vP.x, s = vP.y, wl', 'vec2 vP = vec2(vP_.x, mod(vP_.y, FILM_TAKE)); float x = vP.x, s = vP.y, wl'],
    ['varying vec2 vP; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; attribute vec2 aD; varying vec2 vD;\n      void main(){ vD = aD; vP = aP;', 'varying vec2 vP_; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; attribute vec2 aD; varying vec2 vD;\n      void main(){ vD = aD; vP_ = aP;'],
    ['varying vec2 vP; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; varying vec2 vD;\n      float line', 'varying vec2 vP_; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; varying vec2 vD;\n      float line'],
  ],
  'render/world.js': [
    ['clock += dt; U.uTime.value += dt;', 'clock = U.uTime.value = window.FILM.clock;'], // the wheel, the water and the clouds go by the take's own clock (film.js)
    ['mCam.projectionMatrix.copy(camera.projectionMatrix);', 'mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrix.elements[8] *= -1;'], // a mirror swaps left and right, so a lens that is moved aside is moved to the other side
    ['if (lite && fx.frame) { camera.fov /= fx.frame.zoom;', 'if (fx.frame) { camera.fov /= fx.frame.zoom;'],
    ['const tall = lite && fx.frame, D = cam.dist', 'const tall = fx.frame?.tall, D = cam.dist'],
  ],
};
const film = { name: 'film', setup(b) {
  b.onResolve({ filter: /tokyo\.js$/ }, (a) => (/circuit\.js$/.test(a.importer) ? { path: join(here, 'road.js') } : null));
  b.onResolve({ filter: /tokyo\/index\.js$/ }, () => ({ path: join(here, 'scene.js') }));
  for (const [f, list] of Object.entries(PATCH)) b.onLoad({ filter: new RegExp(`game/${f.replace(/[/.]/g, '\\$&')}$`) }, (a) => {
    let t = readFileSync(a.path, 'utf8'); for (const [was, is] of list) { if (t.split(was).length !== 2) throw new Error(`film: ${f} has changed, and this is no longer found once: ${was.slice(0, 80)}`); t = t.replace(was, () => is); }
    if (f === 'render/lib.js') { t = t.replaceAll('FILM_TAKE', '1296.'); t = SKY(t); }
    return { contents: t, loader: 'js' };
  });
} };
mkdirSync(out, { recursive: true });
await build({ entryPoints: { film: join(here, 'film.js') }, bundle: true, format: 'esm', outdir: out, minify: false, target: ['es2020'], define: { 'process.env.NODE_ENV': '"production"' }, loader: { '.json': 'json', '.glsl': 'text' }, plugins: [film], logLevel: 'warning', nodePaths: [join(here, '../../node_modules')] });
writeFileSync(join(out, 'index.html'), '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style><canvas id="c"></canvas><script type="module" src="film.js"></script>');
void game;
