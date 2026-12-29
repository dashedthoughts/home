// The ground a circuit lies on: grass and gravel to the wall, banks, the hill it is all cut into, and the trees.
import * as THREE from 'three';
import { main, paths, sample, SCENE } from '../../track/circuit.js';
import { U, COMMON, MASTS } from '../lib.js';
import { THIN } from '../env.js';
import { Batch } from '../batch.js';
import { beside } from './slip.js';

const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const base = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });

/** the shape of the land. land.at(x, z) = its height, land.clear(x, z, r) = nothing within r metres of a wall */
export function makeLand() {
  const P = [], st = 4; for (let i = 0; i < main.n; i += st) P.push([main.X[i], main.Z[i], main.Y[i], main.WL[i] + main.GL[i] + 1.2, main.WR[i] + main.GR[i] + 1.2, Math.cos(main.H[i]), Math.sin(main.H[i])]);
  // the slip roads to the other maps, down to their portals; behind a portal the land lies over the tunnel
  const lids = [], holes = [];
  for (const p of paths) if (p.TUN) {
    const [t0, t1] = p.TUN[0], ds = p.ds, m = Math.round(p.mouth / ds); holes.push(new THREE.Vector4(p.X[m], p.Z[m], p.H[m] + (t0 > 0 ? 0 : Math.PI), p.WL[m] + 1.4));
    for (let i = 0; i <= p.n; i += st) { const s = i * ds, c = Math.cos(p.H[i]), n = Math.sin(p.H[i]); if (s <= t0 || s >= t1) P.push([p.X[i], p.Z[i], p.Y[i], p.WL[i] + 2.4, p.WR[i] + 2.4, c, n]); else if (Math.abs(s - p.mouth) < 260) lids.push([p.X[i], p.Z[i], p.Y[i] + 7.4, p.WL[i] + 7]); }
  }
  // for every 60 m square of country, only the bits of lap that could matter there
  const Q = 120, cells = new Map(), near = (x, z, more) => { const i = Math.floor(x / Q), j = Math.floor(z / Q), k = (i * 4096 + j) * 2 + (more ? 1 : 0); let c = cells.get(k); if (!c) { const cx = (i + 0.5) * Q, cz = (j + 0.5) * Q, d = P.map((p) => Math.hypot(cx - p[0], cz - p[1])), m = Math.min(...d) + Q * 1.5 + 34 + (more ? 110 : 0); cells.set(k, (c = P.filter((_, n) => d[n] < m))); } return c; };
  /** nearest wall: metres outside it (negative = on the circuit) */
  const out = (x, z) => { let b = 1e9; for (const p of near(x, z)) { const dx = x - p[0], dz = z - p[1], d = Math.sqrt(dx * dx + dz * dz) - (dx * p[5] + dz * p[6] > 0 ? p[4] : p[3]); if (d < b) b = d; } return b; };
  /** what the country does by itself: up to the mountains in the west, down to the sea in the east */
  const wild = (x, z) => { const e = x * 0.92 + z * 0.38; return 46 * smooth(700, -900, e) + 70 * smooth(-1500, -2700, e) - 5 * smooth(500, 900, e) + (Math.sin(x * 0.011 + 2) * Math.cos(z * 0.013) * 5 + Math.sin(x * 0.027 + z * 0.021) * 2.4) * smooth(760, 250, e); };
  const at = (x, z) => {
    let sw = 0, sy = 0, dm = 1e9, low = 1e9; const cross = Math.hypot(x - SCENE.cross.x, z - SCENE.cross.z) < 60; // where one road goes over the other the hill keeps a whole square of itself off the lower one, or its slope lies across the asphalt
    for (const p of near(x, z, true)) { const dx = x - p[0], dz = z - p[1], d2 = dx * dx + dz * dz + 30, w = 1 / (d2 * d2); sw += w; sy += w * p[2]; const d = Math.sqrt(d2) - (dx * p[5] + dz * p[6] > 0 ? p[4] : p[3]); if (d < dm) dm = d; if (d < (cross ? 19 : 7) && p[2] < low) low = p[2]; }
    const t = smooth(40, 420, dm), y = (sy / sw - 0.8) * (1 - t) + wild(x, z) * t + Math.sin(x * 0.05) * Math.cos(z * 0.043) * 1.6 * smooth(8, 60, dm);
    let lid = -1e9; for (const p of lids) if (Math.hypot(x - p[0], z - p[1]) < p[3] && p[2] > lid) lid = p[2];
    if (lid > -1e8 && dm > 1) return Math.max(lid, y);
    return low < 1e8 ? Math.min(low - 1.7, y) : y;
  };
  return { at, out, wild, holes };
}

// ---------------------------------------------------------------- how it looks: mown grass, raked gravel, all under the floodlights
/** holes: where a road goes into the hill, no grass in the doorway. xz, heading in, half width */
export function landMaterial(holes = []) {
  return base({
    uniforms: { uHole: { value: holes.length ? holes : [new THREE.Vector4()] } }, defines: { HOLES: Math.max(1, holes.length) },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec4 aG; varying vec4 vG; varying vec3 vWp, vN; void main(){ vG = aG; vWp = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${MASTS}
      varying vec4 vG; varying vec3 vWp, vN; uniform vec4 uHole[HOLES]; // metres from the asphalt, distance along the lap, gravel, floodlight (minus on the left of the road)
      void main(){
        for (int i = 0; i < HOLES; i++) { vec2 e = vWp.xz - uHole[i].xy; float a = uHole[i].z, u = dot(e, vec2(cos(a), sin(a))), f = dot(e, vec2(sin(a), -cos(a))); if (abs(u) < uHole[i].w && f > -15. && f < 24.) discard; }
        float dist = length(cameraPosition - vWp), near = smoothstep(70., 6., dist), d = vG.x; vec2 p = vWp.xz;
        float a = vn(p * .09), b = vn(p * .7), px = dist * .0016, g = .5 + (vn(p * 12.) - .5) * .8 * (1. - smoothstep(.3, .9, px * 12.)) + (vn(mat2(.8, .6, -.6, .8) * p * 31.) - .5) * .9 * (1. - smoothstep(.3, .9, px * 31.)); // blades and stones, soft and no smaller than a dot of the picture. They were squares of seven centimetres
        float mow = smoothstep(-.12, .12, sin(vG.y * .262)) ;                                     // two mower widths, light and dark
        vec3 grass = mix(vec3(.026, .058, .018), vec3(.046, .084, .026), mow * .6 + .4 * a) * (.62 + .5 * b + .42 * g);
        vec3 wild = vec3(.02, .034, .016) * (.5 + .7 * a + .5 * b);
        grass = mix(grass, wild, smoothstep(22., 40., d));
        vec3 sand = vec3(.23, .2, .155) * (.6 + .3 * b + .36 * g) * (1. - .22 * (.5 + .5 * sin(d * 5.2 + b * 2.)) * near);
        float strip = smoothstep(1.7, 1.5, d);                                                        // a paved strip behind the kerb, painted
        float gv = vG.z * smoothstep(2.6, 3.2, d + b * .5);
        vec3 alb = mix(grass, sand, clamp(gv, 0., 1.)); alb = mix(alb, mix(vec3(.05, .052, .058), vec3(.045, .075, .1), .5) * (.8 + .4 * g), strip * step(-.5, d));
        vec3 n = normalize(vN); if (n.y < 0.) n = -n;
        float pool = mix(.3 + .95 * masts(vG.y, sign(vG.w) * (1. + max(d, 0.) * .05)), .5, smoothstep(12., 25., d)); // the pools of the masts, melting together towards the hill
        vec3 light = uAmb * .8 + vec3(.96, .98, 1.) * abs(vG.w) * pool * (.55 + .45 * n.y) * (1. - uDay * .5) + vec3(1., .6, .4) * uDay * .7 + vec3(1., .95, .85) * headlight(vWp, n) * 3.;
        light += sunFall(vWp, n, sunSeen(vWp, n));                   // SUN
        gl_FragColor = vec4(fogged(alb * light, vWp), 1.);
      }`,
  });
}

/** verge, shoulder and hill as one kind of mesh. X = the crossing */
export function* buildLand({ add, addStatic, land, X, lite, calls }) {
  const M = landMaterial(land.holes), n = main.n, st = 2, o = {}, q = new THREE.Vector3(), far = (s, t) => Math.abs(((s - t + 1.5 * main.L) % main.L) - main.L / 2);
  const mesh = (P, G, I, stat = true) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 4)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, M); m.matrixAutoUpdate = false; (stat ? addStatic : add)(m); };
  const CH = 120, next = beside(); yield;
  for (const side of [-1, 1]) for (let c = 0; c < n; c += CH) {
    const P = [], G = [], I = []; const end = Math.min(n, c + CH), rows = 7; let k = 0, w0 = 0;
    for (let i = c; i <= end; i = i < end ? Math.min(end, i + st) : end + 1) { // the last step may be a short one: with an odd number of them two metres of ground were missing at the line
      if (i > c && (i - c) % 24 === 0) yield;
      const s = i * main.ds; sample(main, i >= n ? 0 : s, o); const w = side < 0 ? o.wl : o.wr, g = side < 0 ? o.gl : o.gr, cx = Math.cos(o.h), sz = Math.sin(o.h), sd = (side < 0 ? main.SL : main.SR)[i % n], up = far(s, X.over) < X.half + 6, dim = calls.dark(s), slip = next(i, side), room = slip ? Math.max(0.02, slip.room - 0.5) : up ? 1.03 : 1e9; /* on the bridge it ends inside the parapet (1.05), or a strip of grass comes out through the sign on its side */ // a slip road beside it: the lap's own ground stops under that road's wall
      const pt = (out, y, fl) => { out = Math.min(out, room); const x = side * (w + out); q.set(o.x + cx * x, o.y - Math.sin(o.cam) * x + y, o.z + sz * x); P.push(q.x, q.y, q.z); G.push(out, s, sd, fl * dim * side); };
      pt(0.1, -0.03, 1); pt(Math.min(g, 1.6) + 0.2, 0.02, 1); pt(g * 0.6 + 0.3, 0.03, 1); pt(g + 0.55, 0.05, 1); pt(g + 1.6, 0.05, 0.9);
      // the bank: as far out as there is room, down or up to the land
      let e = up ? 1.7 : 13; for (; e > 2; e -= 2) { const x = side * (w + g + e); if (land.out(o.x + cx * x, o.z + sz * x) > e - 3.4) break; }
      if (g + e > room) e = room - g; const x = side * (w + g + e), bx = o.x + cx * x, bz = o.z + sz * x, y = up ? o.y - 0.3 : slip && g + e >= room - 0.01 ? slip.y - 0.3 : land.at(bx, bz) - 0.2; const m2 = (x + side * (w + Math.min(room, g + 1.6))) / 2;
      P.push(o.x + cx * m2, (o.y + y) / 2 + (up || slip ? 0 : 0.4), o.z + sz * m2); G.push(g + e / 2, s, 0, 0.7 * dim * side); P.push(bx, y, bz); G.push(g + e + 4, s, 0, 0.42 * dim * side);
      if (k && Math.abs(w - w0) < 2) { const a = (k - 1) * rows, b = k * rows; for (let r = 0; r < rows - 1; r++) { if (up && r > 3) continue; I.push(a + r, a + r + 1, b + r + 1, a + r, b + r + 1, b + r); } }
      k++; w0 = w; // (where the lap narrows behind a slip road's mouth there is nothing to join up)
    }
    mesh(P, G, I); yield;
  }
  // the hill, in tiles: ten metres to a square near the lap, never drawn where the sea begins
  const T = 400, cell = lite ? 20 : 12.5;
  for (let tx = -2400; tx < 1200; tx += T) for (let tz = -1400; tz < 1400; tz += T) {
    const near = Math.max(0, land.out(tx + T / 2, tz + T / 2)), cs = near > 620 ? 50 : near > 330 ? 25 : cell, N = T / cs, P = [], G = [], I = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = tx + i * cs, z = tz + j * cs, d = land.out(x, z), edge = cs > cell && (i === 0 || j === 0 || i === N || j === N) ? -1.2 : 0; P.push(x, land.at(x, z) + edge, z); G.push(Math.max(26, d + 20), x * 0.3, 0, 0.5 * Math.exp(-Math.max(0, d) / 46)); if (i && j) { const a = j * (N + 1) + i; I.push(a, a - N - 1, a - 1, a - 1, a - N - 1, a - N - 2); } if (i === N && j % 4 === 3) yield; }
    mesh(P, G, I); yield;
  }
}

// ---------------------------------------------------------------- trees: three crossed cards each, the leaves cut out by the shader
export function* buildTrees({ addBatch, land, r, free, sea, count, avoid }) {
  const T = new Batch({ position: 3, aU: 2, aV: 4 });
  const M = base({
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec2 aU; attribute vec4 aV; uniform float uTime; varying vec2 vU; varying vec4 vV; varying vec3 vWp; void main(){ vU = aU; vV = aV; vec3 p = position; float k = max(0., aU.y - .25); p.x += sin(uTime * 1.1 + aV.x * 40.) * .16 * k; vWp = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${THIN}
      varying vec2 vU; varying vec4 vV; varying vec3 vWp; // seed, conifer, floodlight, metres high
      void main(){
        vec2 u = vec2(vU.x - .5, vU.y), q = vU * vec2(7., 9.) + vV.x * 91.; float fine = vn(q * 3.1), n = vn(q) * .6 + fine * .4, lit;
        vec2 lq = mat2(.8, .6, -.6, .8) * vU * vV.w; float px = length(fwidth(vU)) * vV.w, near = smoothstep(.16, .03, px), l1 = vn(lq * 3.1 + vV.x * 37.), l2 = vn(mat2(.6, -.8, .8, .6) * lq * 7.3 + vV.x * 11.), leaf = mix(.5, l1 * .5 + l2 * .5, near); // leaves by the metre, not by the card, and only where a pixel is smaller than one: up close a crown was a few soft squares
        float trunk = step(abs(u.x), .018) * step(u.y, .4);
        float body;
        if (vV.y > .5) { float t = fract(u.y * 6.5 + .1); body = (.46 * (1.02 - u.y)) * (.55 + .5 * (1. - t)) + (n - .5) * .16 + (leaf - .5) * .14 - abs(u.x); body *= step(.1, u.y); lit = .5 + .5 * (1. - t); }
        else { vec2 e = (u - vec2(0., .62)) / vec2(.44, .36), f = (u - vec2(.14 * (vV.x - .5), .5)) / vec2(.36, .26); body = 1. - min(dot(e, e), dot(f, f)) + (n - .5) * .95 + (leaf - .5) * .9; lit = (.35 + .9 * smoothstep(.3, .75, n)) * (.4 + 1.2 * smoothstep(.25, .75, leaf)); }
        if (body < .02 && trunk < .5) discard;
        vec3 alb = mix(vec3(.02, .04, .018), vec3(.05, .08, .026), fine) * (.7 + .6 * fract(vV.x * 17.)) * (trunk > .5 && body < .02 ? .5 : lit);
        vec3 c = alb * (uAmb * 1.1 + vec3(.95, .98, 1.) * vV.z * 2.2 * smoothstep(1.15, .1, u.y) + vec3(1., .6, .4) * uDay);
        c += alb * sunFall(vWp, vec3(0., 1., 0.), sunSeen(vWp, vec3(0., 1., 0.))); // SUN
        #if defined(LEAN) || defined(EARLY)
        #else
          if (uFxSkin > 0.) c += alb * vec3(1.5, 1.25, .5) * (uSunC * 1.6 + vec3(.5, .64, 1.) * .35 * (1. - uDay)) * through(normalize(cameraPosition - vWp), uSunD) * (.35 + .65 * smoothstep(.7, .1, body)) * (1. - trunk) * uFxSkin; // light behind a leaf comes through it, yellower than it went in
        #endif
        gl_FragColor = vec4(fogged(c, vWp), 1.);
      }`,
  });
  const put = (x, z, hgt, pine, flood) => { const b = T.at(x, z), y = land.at(x, z) - 0.4, w = hgt * (pine ? 0.5 : 0.95) / 2, sd = r(), t0 = r() * 3; for (let k = 0; k < 3; k++) { const a = t0 + (k * Math.PI) / 3, c = Math.cos(a) * w, s = Math.sin(a) * w, i = b.n; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { b.a.position.push(x + c * (u * 2 - 1), y + v * hgt, z + s * (u * 2 - 1)); b.a.aU.push(u, v); b.a.aV.push(sd, pine ? 1 : 0, flood, hgt); } b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); b.n += 4; } };
  let n = 0;
  for (let tries = 0; tries < count * 9 && n < count; tries++) {
    if (tries % (tries < 1200 ? 10 : 60) === 9) yield; // the first ones ask about country nobody has asked about yet
    // most of them in belts just behind the banks, the rest over the hills
    let x, z; if (r() < 0.72) { const i = (r() * main.n) | 0, side = r() < 0.5 ? -1 : 1, d = 22 + r() * r() * 150; x = main.X[i] + Math.cos(main.H[i]) * side * d; z = main.Z[i] + Math.sin(main.H[i]) * side * d; } else { x = -2100 + r() * 2700; z = -900 + r() * 1900; }
    const grove = Math.sin(x * 0.021) * Math.cos(z * 0.027 + 1) + Math.sin((x + z) * 0.009); if (grove < -0.35 + r() * 0.5 - 0.2 || sea(x, z)) continue;
    const d = land.out(x, z); if (d < 9 || avoid(x, z, 7) || !free(x, z, 5)) continue;
    const pine = Math.sin(x * 0.013 + z * 0.01) > 0.1, hgt = (pine ? 11 : 8) + r() * 7; put(x, z, hgt, pine, 0.55 * Math.exp(-Math.max(0, d - 8) / 34)); n++;
  }
  addBatch(T, M);
}
