// WHAT IS LAID OVER THE FINISHED PICTURE OF THE WORLD: dark corners (AO), the rays of the air (air.js, createRays) and the smear of motion.
// Everything here reads the picture's own depth. It is worked out small and laid on in a shader that touches every point anyway, so it never costs a pass of its own:
//   nobody in the seat: in the last pass (post.js, Final).   in the seat: in the pass that puts the world behind the cabin (seats.js, CockpitPass), so the cabin stays clean.
//   photo mode: in the three shaders there that look at the raw picture (photo.js), without the smear.
//   c = screen(uv, c);     uv: 0..1, c: what the picture shows there. Whoever includes SCREEN has first said #define WORLD <the sampler with the picture>
// uFxAo, uFxRays, uFxBlur 0..1: the rungs. 0 = skip it. What burns (brighter than about 1) is not darkened. The car you drive and what stands still are never smeared.
import * as THREE from 'three';

const none = (v) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; }, m4 = (n) => Array.from({ length: n }, () => new THREE.Matrix4());
export const MOVERS = 12; // so many cars have a movement of their own

/** the uniforms all of it shares. post.js fills them for every picture */
export const EYE_U = {
  uFxAo: { value: 0 }, uFxRays: { value: 0 }, uFxBlur: { value: 0 },
  uLaid: { value: 1 },                                 // 0 = this shader is not to lay anything on: somebody before it has
  tAo: { value: none([255, 255, 255, 255]) }, tRays: { value: none([0, 0, 0, 0]) },
  tDepth: { value: null },                             // the depth of the world, 0..1 as the card keeps it, one sample a point. Read it with texelFetch or textureLod
  uDots: { value: new THREE.Vector4(1, 1, 1, 1) },       // 1 / width, 1 / height, width, height of the whole picture
  uNearFar: { value: new THREE.Vector2(0.12, 4200) },
  uInvP: { value: new THREE.Matrix4() },               // from the screen (-1..1) to the eye's own space: metres right, up, minus ahead
  uCamW: { value: new THREE.Matrix4() },               // from there into the world
  uBack: { value: new THREE.Matrix4() },               // from the eye's space now to where that point stood on the screen in the last picture, for whatever stands still
  uCut: { value: 1 },                                  // 1 = the last picture was of something else: nothing may smear
  uShut: { value: 0 },                                 // how much of the way between two pictures the shutter was open
  uTick: { value: 0 },                                 // counts the pictures, 0..63: turns the noise
  uMoverN: { value: 0 }, uMoverIn: { value: m4(MOVERS) }, // from the eye's space into the box of car i: inside when all three lie within -1..1
  uMoverBack: { value: m4(MOVERS) },                   // like uBack, for a point that rides on car i
};

/** helpers, for every pass that reads the depth: metres(uv) ahead of the lens, eyeAt(uv) = the point in the eye's space */
export const DEPTH = /* glsl */ `
uniform highp sampler2D tDepth; uniform vec4 uDots; uniform vec2 uNearFar; uniform mat4 uInvP, uCamW; uniform float uTick;
float deep(vec2 uv){ return textureLod(tDepth, uv, 0.).x; }
float metres(vec2 uv){ return uNearFar.x * uNearFar.y / (uNearFar.y - deep(uv) * (uNearFar.y - uNearFar.x)); }
vec3 eyeAt(vec2 uv){ vec4 p = uInvP * vec4(vec3(uv, deep(uv)) * 2. - 1., 1.); return p.xyz / p.w; }
`;

const AO_R = '1.1', AO_FAR = '70.'; // metres: how far a corner reaches, and where there is none any more

export const SCREEN = /* glsl */ `
${DEPTH}
uniform float uFxAo, uFxRays, uFxBlur, uLaid, uCut, uShut; uniform highp sampler2D tAo; uniform sampler2D tRays; uniform mat4 uBack;
// The corners are half the size. Each point takes from the four round it only what lies as deep as itself: the edge of a car never gets the shade of the wall behind it
float corners(vec2 uv){ float d = deep(uv); if (d >= 1.) return 1.; float z = uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); if (z > ${AO_FAR}) return 1.;
  vec2 q = (uv * uDots.zw - .5) * .5, f = fract(q); ivec2 i = ivec2(floor(q)), m = textureSize(tAo, 0) - 1; float s = 0., n = 0.;
  for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec2 a = texelFetch(tAo, clamp(i + o, ivec2(0), m), 0).xy; float w = ((o.x == 1 ? f.x : 1. - f.x) * (o.y == 1 ? f.y : 1. - f.y) + .02) / (.004 + abs(a.y - z) / z); s += a.x * w; n += w; }
  return s / n; }
vec3 screen(vec2 uv, vec3 c){
  if (uFxAo > 0.) { float hot = max(c.r, max(c.g, c.b)); if (hot < 1.) c *= mix(1., corners(uv), uFxAo * .92 * (1. - smoothstep(.35, 1., hot))); } // a tube, a lamp or a flame has no dark corners
  return c; }
`;

/** THE CORNERS, a small picture. E: see createRays in air.js
 *  Half the size. Every point looks along two lines on the screen, four steps each way, how high the things beside it stand over its own ground (its horizon), and how much of the open
 *  sky that leaves. The lines are turned from point to point in a square of four by four, and the two sweeps after it are exactly four points wide: the turning cancels out to nothing,
 *  so there is no grain, and it is the same in every picture, so nothing crawls. x = how open it is, y = how many metres ahead */
const AO_VERT = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
export function createAo(E) {
  const { u, draw } = E, make = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), a = make(), b = make();
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: AO_VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const look = pass({ tDepth: u.tDepth, uDots: u.uDots, uNearFar: u.uNearFar, uInvP: u.uInvP, uCamW: u.uCamW, uTick: u.uTick }, /* glsl */ `precision highp float; precision highp int;
    ${DEPTH}
    const float R = ${AO_R}, PI = 3.14159265;
    vec3 at(ivec2 p){ p = clamp(p, ivec2(0), ivec2(uDots.zw) - 1); float d = texelFetch(tDepth, p, 0).x; vec4 q = uInvP * vec4((vec3((vec2(p) + .5) * uDots.xy, d)) * 2. - 1., 1.); return q.xyz / q.w; }
    float bow(float x){ x = clamp(x, -1., 1.); float a = abs(x), r = (1.5707288 + a * (-.2121144 + a * (.074261 - a * .0187293))) * sqrt(1. - a); return x < 0. ? PI - r : r; } // acos, and never out of its range
    float raw(ivec2 p){ return texelFetch(tDepth, clamp(p, ivec2(0), ivec2(uDots.zw) - 1), 0).x; } // on a flat wall this number runs in a straight line over the screen, metres do not
    float off(ivec2 c, ivec2 o){ return abs(raw(c) - 2. * raw(c + o) + raw(c + o * 2)); }
    void main(){
      ivec2 c = ivec2(gl_FragCoord.xy) * 2; vec3 p = at(c); float z = -p.z; if (z > ${AO_FAR}) { gl_FragColor = vec4(1., min(z, 6e4), 0., 1.); return; }
      // which way the ground faces: from the neighbours on the side where the slope goes on as it is. Not simply from the nearer one: paint on the road lies a little nearer in the depth than it is, and would bend it
      vec3 l = p - at(c - ivec2(1, 0)), r = at(c + ivec2(1, 0)) - p, d = p - at(c - ivec2(0, 1)), t = at(c + ivec2(0, 1)) - p; ivec2 e = ivec2(uDots.zw) - 3;
      bool lf = c.x > 1 && (c.x > e.x || off(c, ivec2(-1, 0)) < off(c, ivec2(1, 0))), dn = c.y > 1 && (c.y > e.y || off(c, ivec2(0, -1)) < off(c, ivec2(0, 1)));
      vec3 n = cross(lf ? l : r, dn ? d : t); float nl = dot(n, n); n = nl > 0. ? n * inversesqrt(nl) : vec3(0., 0., 1.);
      vec3 V = normalize(-p); float far = R / z * uDots.w * .5 / uInvP[1][1], reach = min(far, uDots.w * .17), rad = R * reach / far; // rad: up close the wide shade would need more steps than there are, so it is drawn in
      ivec2 cell = ivec2(gl_FragCoord.xy) & 3; int k = ((cell.x + cell.y) & 3) * 4 + cell.x; float turn = (float(k) + .5) / 16., slip = fract(float((cell.y - cell.x) & 3) * .25 + .125 + float(cell.x) * .0625); float open = 0., low = .02 + z * .002;
      if (reach > 1.5) {
        for (int i = 0; i < 2; i++) {
          float f = (float(i) + turn) * PI * .5; vec2 w = vec2(cos(f), sin(f)); vec3 dir = vec3(w, 0.), ort = dir - V * dot(dir, V), ax = normalize(cross(ort, V)), pn = n - ax * dot(n, ax); float pl = max(length(pn), 1e-4), cn = clamp(dot(pn, V) / pl, 0., 1.), na = (dot(ort, pn) < 0. ? -1. : 1.) * bow(cn);
          float lo0 = cos(na + PI * .5), lo1 = cos(na - PI * .5), h0 = lo0, h1 = lo1;
          for (int j = 0; j < 4; j++) { float s = (float(j) + slip) * .25; s = s * s * reach + 1.4; ivec2 o = ivec2(round(w * s));
            vec3 q0 = at(c + o) - p, q1 = at(c - o) - p; float d0 = max(length(q0), 1e-4), d1 = max(length(q1), 1e-4);
            // what stands far in front of this point is no wall beside it: it lets go before the end of the reach, and sooner towards the lens
            float g0 = clamp(2.2 - 2.2 * length(vec3(q0.xy, q0.z * 1.7)) / rad, 0., 1.), g1 = clamp(2.2 - 2.2 * length(vec3(q1.xy, q1.z * 1.7)) / rad, 0., 1.);
            g0 *= clamp((dot(q0, n) - low) * 16., 0., 1.); g1 *= clamp((dot(q1, n) - low) * 16., 0., 1.); // and what hardly stands up from the ground, a strip of paint or a patch in the road, is no wall at all
            h0 = max(h0, mix(lo0, dot(q0, V) / d0, g0)); h1 = max(h1, mix(lo1, dot(q1, V) / d1, g1)); }
          float a0 = -bow(h1), a1 = bow(h0), sn = sin(na); open += pl * (cn + 2. * a0 * sn - cos(2. * a0 - na) + cn + 2. * a1 * sn - cos(2. * a1 - na)) * .25;
        }
        open = clamp(open * .5, 0., 1.);
      } else open = 1.;
      gl_FragColor = vec4(mix(open, 1., smoothstep(${AO_FAR} * .45, ${AO_FAR}, z)), z, 0., 1.);
    }`);
  const sweep = pass({ t: { value: null }, uWay: { value: new THREE.Vector2(1, 0) } }, /* glsl */ `precision highp float; precision highp int; uniform highp sampler2D t; uniform vec2 uWay;
    void main(){ ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1, w = ivec2(uWay); vec2 o = texelFetch(t, c, 0).xy; float s = o.x * 2., n = 2.;
      for (int i = -2; i <= 2; i++) { if (i == 0) continue; vec2 q = texelFetch(t, clamp(c + w * i, ivec2(0), m), 0).xy; float k = (abs(i) == 2 ? 1. : 2.) * clamp(2. - abs(q.y - o.y) / (.03 * o.y + .02), 0., 1.); s += q.x * k; n += k; }
      gl_FragColor = vec4(s / n, o.y, 0., 1.); }`);
  return {
    get texture() { return a.texture; }, materials: () => [look, sweep],
    setSize(W, H) { const w = Math.max(1, Math.ceil(W / 2)), h = Math.max(1, Math.ceil(H / 2)); a.setSize(w, h); b.setSize(w, h); },
    render() { draw(look, a); sweep.uniforms.t.value = a.texture; sweep.uniforms.uWay.value.set(1, 0); draw(sweep, b); sweep.uniforms.t.value = b.texture; sweep.uniforms.uWay.value.set(0, 1); draw(sweep, a); },
    dispose() { a.dispose(); b.dispose(); look.dispose(); sweep.dispose(); },
  };
}

/** does the smear stand in for the old streaks at the edge of the picture (uSpeed, uBoost in post.js)? 1 when it is written: engine.js then turns those down by as much of it as there is */
export const SMEARS = 0;
export const SHUTTER = 0.3 / 60; // seconds it stays open: three tenths of a picture at sixty

/** Who moves, and where he was in the last picture. world.js tells it while it puts the cars in their places; a car is known by any object that is his alone */
export function createMovers(most = 40) {
  const all = Array.from({ length: most }, () => ({ key: null, now: new THREE.Matrix4(), was: new THREE.Matrix4(), W: 1, H: 1, L: 1, d: 0, on: false, old: false })), near = []; let n = 0;
  const inv = new THREE.Matrix4(), box = new THREE.Matrix4(), nearer = (a, b) => a.d - b.d;
  return {
    /** before the cars are put in their places */
    begin() { for (const e of all) e.on = false; },
    /** key: his own object. m: where he stands (matrixWorld). W, L: half his width and length, H: his height */
    add(key, m, W, H, L) {
      let e = null, free = null; for (const q of all) { if (q.key === key) { e = q; break; } if (!free && !q.on) free = q; } if (!e) { if (!free) return; e = free; e.key = key; e.old = false; }
      e.now.copy(m); e.W = W; e.H = H; e.L = L; e.on = true;
    },
    /** the nearest of them into the uniforms, first your own. lastPV: what the last picture was seen with */
    fill(u, camera, lastPV) {
      near.length = 0; const c = camera.matrixWorld.elements; for (const e of all) if (e.on) { const p = e.now.elements; e.d = Math.hypot(p[12] - c[12], p[13] - c[13], p[14] - c[14]); if (e.d < 160) near.push(e); } near.sort(nearer); n = Math.min(MOVERS, near.length); u.uMoverN.value = n;
      for (let i = 0; i < n; i++) {
        const e = near[i]; box.makeScale(e.W + 0.12, e.H / 2 + 0.04, e.L + 0.15); box.elements[13] = e.H / 2 + 0.08; box.premultiply(e.now); // the box, a hand wider than the car. Its floor is just over the road, which does not ride with it
        u.uMoverIn.value[i].copy(box).invert().multiply(camera.matrixWorld); inv.copy(e.now).invert(); u.uMoverBack.value[i].copy(lastPV).multiply(e.old ? e.was : e.now).multiply(inv).multiply(camera.matrixWorld);
      }
    },
    /** the picture is made: this is now the last one */
    turn() { for (const e of all) if (e.on) { e.was.copy(e.now); e.old = true; } else { e.old = false; e.key = null; } },
    clear() { for (const e of all) { e.key = null; e.on = e.old = false; } }, get count() { return n; },
  };
}
