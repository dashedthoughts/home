// WHAT STANDS BEHIND THE BLACK FLOOR: the rim of a dark world, so large that one sees only its upper edge, a third of the horizon wide. Light comes over it while you cross, goes slowly along it and sinks again behind you. It lies once more in the glass, and a knee of mist over the glass takes its light.
// The machines part that mist: each leaves a clear lane behind it, and what it throws aside glows in the colour of its wall.
//   const l = limb({ M, low });  l.group · l.update(dt, S, calm) · l.dispose()
// Two draws: the rim in the sky (direction only, it never comes nearer) and one sheet over the lake, which is the upper side of the mist and carries the image in the glass. All of it hangs on the metre of the lap: on the other places there is nothing of it. low: fewer looks for the mist, three lanes instead of six. calm: the mist stands and so does the light.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { LAKE, shore } from './plan.js';
import { sample } from '../../track/circuit.js';

/** on, off: metres of the lap over which it comes and goes · way: which way it stands (the heading of a road that leads at it), wide: its radius as an angle, rise: how high its edge stands over the horizon · sweep: how far the light goes along it, to each side · mist: height in metres */
export const LIMB = { on: [3800, 4040], off: [4500, 4690], way: (-208 * Math.PI) / 180, wide: 1.25, rise: 0.29, sweep: 0.3, mist: 0.42, lanes: [6, 3] };
const up = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** how much of it there is at metre s, 0..1, and where along the rim the light stands */
export const there = (s) => up(...LIMB.on, s) * (1 - up(...LIMB.off, s));
export const light = (s) => LIMB.sweep * (1 - 2 * up(LIMB.on[0], LIMB.off[1], s));

const W = LIMB, f = (x) => x.toFixed(5), F0 = [Math.sin(W.way), -Math.cos(W.way)], R0 = [Math.cos(W.way), Math.sin(W.way)], DOWN = W.rise - W.wide; // the middle of that world lies deep under the horizon
/** d = a direction. x: the line itself, y: the near shine, z: the far one, w: how much of the dark body stands there */
const RIM = /* glsl */ `uniform vec4 uLimb; // how much of it, where the light stands, how strong that is, the tide
  const vec3 ICE = vec3(.80, .94, 1.), AIRY = vec3(.16, .50, .64);
  vec2 along(vec3 d){ return vec2(dot(d.xz, vec2(${f(R0[0])}, ${f(R0[1])})), dot(d.xz, vec2(${f(F0[0])}, ${f(F0[1])}))); }
  vec4 rim(vec3 d){ vec2 a = along(d); float e = acos(clamp(a.y * ${f(Math.cos(DOWN))} + d.y * ${f(Math.sin(DOWN))}, -1., 1.)) - ${f(W.wide)}, w = max(.0010, fwidth(e) * .8), o = max(e, 0.), n = max(-e, 0.), u = a.x - uLimb.y;
    float here = .035 + .965 * exp(-abs(u) / .17), core = exp(-sq(u / .035)), haze = smoothstep(.03, .2, d.y);
    return vec4(exp(-sq(e / w)) * .0010 / w * (here + 3. * core) * haze, (exp(-o / .011) * step(0., e) + exp(-n / .0035) * step(e, 0.)) * (here + 1.4 * core) * haze, exp(-o / .085) * exp(-n / .012) * (.10 + .90 * exp(-sq(u / .34))) * smoothstep(-.02, .16, d.y), smoothstep(.002, -.004, e) * smoothstep(.02, .24, d.y)); }
  vec3 shine(vec4 r){ return (ICE * r.x * 2.2 + mix(AIRY, ICE, .35) * r.y * .30 + AIRY * r.z * .16) * uLimb.z; }`;

/** the piece of sky it stands in, and no more */
function patch() {
  const p = [], ix = [], nx = 28, ny = 10; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = ((i / nx) * 2 - 1) * 1.35, e = (j / ny) * (W.rise + 0.36), c = Math.cos(e); p.push((F0[0] * Math.cos(a) + R0[0] * Math.sin(a)) * c, Math.sin(e), (F0[1] * Math.cos(a) + R0[1] * Math.sin(a)) * c); if (i < nx && j < ny) { const o = j * (nx + 1) + i; ix.push(o, o + 1, o + nx + 2, o, o + nx + 2, o + nx + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
/** the lake as eight pieces round its middle. aE: 1 in the middle, 0 at the shore */
function sheet() {
  const P = shore(), y = LAKE.y + W.mist, p = [LAKE.x, y, LAKE.z], e = [1], ix = []; P.forEach((q, i) => { p.push(q[0], y, q[1]); e.push(0); ix.push(0, 1 + ((i + 1) % P.length), 1 + i); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(ix); return g;
}
const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

export function limb({ M, low = false }) {
  const n = W.lanes[+low], own = { uLimb: { value: new THREE.Vector4(0, 0, 0, 0) }, uAt: { value: Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 1)) }, uOf: { value: Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0)) } }, group = new THREE.Group(); group.name = 'limb'; group.visible = false;
  const sky = new THREE.Mesh(patch(), new THREE.ShaderMaterial({ ...over, uniforms: { ...U, uLimb: own.uLimb },
    vertexShader: 'varying vec3 vD; uniform float uPass; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 10., 1.); gl_Position = uPass == 1. ? vec4(0., 0., 2., 1.) : p.xyww; }', // the image in the glass is worked out by the sheet: finer than the mirror has it
    fragmentShader: `${COMMON} varying vec3 vD; ${RIM}
      void main(){ vec3 d = normalize(vD); vec4 r = rim(d); vec2 a = along(d); float rest = smoothstep(.97, .70, abs(a.x)) * smoothstep(${f(W.rise + 0.35)}, ${f(W.rise + 0.12)}, d.y) * uLimb.x; gl_FragColor = vec4((shine(r) + (h21(gl_FragCoord.xy) - .5) / 700.) * rest, r.w * .74 * rest); }` })); sky.name = 'glow'; sky.frustumCulled = false; sky.renderOrder = -1;
  const mist = new THREE.Mesh(sheet(), new THREE.ShaderMaterial({ ...over, defines: { LANES: n, ...(low ? { LOW: 1 } : {}) }, uniforms: { ...U, ...own },
    vertexShader: 'attribute float aE; varying float vE; varying vec3 vP; uniform float uPass; void main(){ vE = aE; vP = position; gl_Position = uPass == 1. ? vec4(0., 0., 2., 1.) : projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `${COMMON} varying float vE; varying vec3 vP; uniform vec4 uAt[LANES], uOf[LANES]; ${RIM}
      void main(){
        vec3 v = vP - cameraPosition; float D = length(v); vec3 w = v / D; float low_ = max(-w.y, .004), way = min(${f(W.mist)} / low_, 120.), shore_ = smoothstep(.0, .22, vE), t = uLimb.w;
        vec2 p = vP.xz + w.xz * way * .5, q = p + vec2(t * 1.1, t * .5); float fine = smoothstep(260., 40., D);
        float n = vn(q / vec2(64., 41.)) * .62 + vn(q.yx / 17. + 9.) * .38;
        #ifndef LOW
        n += (vn(q / 5.5 + vec2(t * .07, 0.)) - .5) * .30 * fine;
        #endif
        n = smoothstep(.30, .86, n);
        vec3 lit = vec3(0.); float gone = 0., bank = 0.;
        for (int i = 0; i < LANES; i++) { vec2 o = p - uAt[i].xy; float l = -dot(o, uAt[i].zw), c = abs(dot(o, vec2(-uAt[i].w, uAt[i].z)) - .5 * uOf[i].w * l * l), wide = .8 + .030 * max(l, 0.), k = smoothstep(-3., 4., l) * smoothstep(60., 8., l), side = exp(-sq((c - wide * 1.8) / (wide * .9))) * k; gone = max(gone, exp(-sq(c / (wide * 1.3))) * k); bank += side; lit += uOf[i].rgb * side; }
        float thick = .034 * way * (.06 + n) * (1. - .92 * gone) + .010 * way * min(bank, 1.2) * smoothstep(5., 22., D) * (.5 + n), a = (1. - exp(-thick)) * shore_ * uLimb.x; a = min(a, .62);
        vec2 to = along(w); float ahead = step(0., to.y), toward = exp(-sq((to.x - uLimb.y) / .42)) * ahead;
        // its image: glass under mist draws a light out into one long pillar that comes towards you, and never into a line, which one would take for a wall. Its ripples hang on the way you look and not on the ground, which goes by far too fast for them
        float row = vn(vec2(to.x * 3., low_ * 95. - t * .5)), thin_ = vn(vec2(to.x * 9. + 7., low_ * 215. + t * .6)), u = (to.x - uLimb.y + (row - .5) * .30 * low_) / (.012 + .115 * low_), rip = mix(.75, .10 + 1.75 * smoothstep(.34, .80, row * .5 + thin_ * .5), smoothstep(.015, .08, low_)), far_ = exp(-sq((low_ - .14) / .17));
        vec3 im = (mix(AIRY, ICE, .62) * .30 * exp(-u * u) * rip + AIRY * .13 * exp(-abs(u) * .34)) * far_ * ahead * uLimb.z;
        vec3 body = uFog * .95 + AIRY * (.18 + .80 * toward * uLimb.z) + lit * .4;
        gl_FragColor = vec4(body * a + im * (1. - a * .7) * shore_ * uLimb.x + (h21(gl_FragCoord.xy) - .5) / 700. * uLimb.x, a);
      }` })); mist.name = 'glow'; mist.frustumCulled = false; mist.renderOrder = 1; group.add(sky, mist);
  const L = M.main.L, o = {}, b = {}, c = new THREE.Color(); let t = 0;
  /** lane i belongs to whoever is at metre d, x to the side, and has this colour */
  const lane = (i, d, x, line, k) => { sample(M.main, ((d % L) + L) % L, o); sample(M.main, (((d - 30) % L) + L) % L, b); const turn = Math.atan2(Math.sin(o.h - b.h), Math.cos(o.h - b.h)) / 30; own.uAt.value[i].set(o.x + Math.cos(o.h) * x, o.z + Math.sin(o.h) * x, Math.sin(o.h), -Math.cos(o.h)); c.set(line).multiplyScalar(k); own.uOf.value[i].set(c.r, c.g, c.b, turn); };
  return {
    group, his: own,
    update(dt, S, calm) {
      const s = ((S.d % L) + L) % L, k = there(s); group.visible = k > 0.002; if (!group.visible) return; if (!calm) t = (t + dt) % 3600;
      own.uLimb.value.set(k, calm ? 0 : light(s), 0.45 + 0.55 * up(3900, 4250, s), t); const G = S.light; lane(0, S.d, S.x || 0, G?.me.line || '#bfe6ff', G && !S.down ? 1 : 0);
      for (let i = 1, j = 0; i < n; i++) { while (G && j < S.rivals.length && (S.rivals[j].gone || !G.others[j] || Math.abs(S.rivals[j].d - S.d) > (low ? 90 : 400))) j++; const r = G && S.rivals[j]; if (r) lane(i, r.d, r.x || 0, G.others[j].line, 1); else own.uAt.value[i].set(0, 1e5, 0, 1); j++; }
    },
    dispose() { for (const m of [sky, mist]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
