// Shared uniforms, light maths and materials for the REDLINE world. Real geometry, no bent space: the road is where it looks.
// The city is lit without real-time lights: street lamps repeat at a known spacing, so any surface that knows its
// place on the road (s, x) can work out how much lamplight falls on it, and the wet road can work out its reflection.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  uFog: { value: new THREE.Color('#0a0d1e') },
  uFogTop: { value: new THREE.Color('#141c40') },
  uFogD: { value: 0.0016 },
  uAmb: { value: new THREE.Color('#1a2040') },
  uGlowC: { value: new THREE.Color('#ff7a4a') },
  uHeadP: { value: new THREE.Vector3() },
  uHeadD: { value: new THREE.Vector3(0, 0, -1) },
  uHeadI: { value: 1 },
  uWet: { value: 0.55 },
  uDay: { value: 0 },           // 0 night .. 1 sunrise
  uWin: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()] },
};
export const LAMP_H = 8.4, TUBE_H = 5.3;

export const COMMON = /* glsl */ `
uniform vec3 uFog, uFogTop, uAmb, uGlowC, uHeadP, uHeadD;
uniform float uTime, uFogD, uHeadI, uWet, uDay;
float spow(float a, float b){ return pow(max(a, 1e-6), b); }
vec3 spow(vec3 a, vec3 b){ return pow(max(a, vec3(1e-6)), b); }
float sq(float a){ return a * a; }
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec3 fogged(vec3 col, vec3 wp){
  vec3 v = wp - cameraPosition; float d = length(v), k = uFogD * d;
  float f = 1. - exp(-k*k - k*.35);
  vec3 fc = mix(uFog, uFogTop, clamp(v.y / max(d, 1.) * 3.2 + .1, 0., 1.));
  return mix(col, fc, f);
}
// the player's headlights on any surface
float headlight(vec3 wp, vec3 n){
  vec3 v = wp - uHeadP; float d = length(v); v /= max(d, .01);
  float c = dot(v, uHeadD);
  float cone = smoothstep(.9, .985, c) + .35 * smoothstep(.72, .95, c);
  return uHeadI * cone * smoothstep(75., 12., d) * (.35 + .65 * max(0., dot(-v, n))) * 26. / (26. + d*d*.12);
}
`;

const base = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });

// ---------------------------------------------------------------- the road
export const roadUniforms = { tMirror: { value: null }, uMirror: { value: 0 }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorY: { value: 0 } };
export function roadMaterial() {
  return base({
    uniforms: roadUniforms,
    vertexShader: /* glsl */ `
      attribute vec2 aP;    // x across, s along
      attribute vec4 aW;    // left edge, right edge, lane half width, lamp spacing
      attribute vec4 aL;    // tunnel, alley, kerb left, kerb right
      attribute vec3 aT;    // lamp colour
      varying vec2 vP; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; attribute vec2 aD; varying vec2 vD;
      void main(){ vD = aD; vP = aP; vW = aW; vL = aL; vT = aT; vNn = normal; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tMirror; uniform float uMirror; uniform mat4 uMirrorM;
      varying vec2 vP; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; varying vec2 vD;
      float line(float x, float w, float aa){ return 1. - smoothstep(w - aa, w + aa, abs(x)); }
      float lampE(vec2 d, float h){ float q = h*h / (h*h + dot(d, d)); return q*q; }
      void main(){
        float x = vP.x, s = vP.y, wl = vW.x, wr = vW.y, wb = vW.z, G = vW.w;
        float aa = max(fwidth(x), .004), as = max(fwidth(s), .004);
        vec3 V = normalize(cameraPosition - vWp), N = normalize(vNn);
        float dist = length(cameraPosition - vWp);
        // asphalt: fine grain up close, long polished wheel tracks, patches, joints
        float grain = mix(.5, h21(floor(vP * 26.)), smoothstep(26., 4., dist));
        float blot = vn(vP * vec2(.55, .13)), blot2 = vn(vP * vec2(.22, .03) + 9.);
        float track = 0.; for (int i = 0; i < 4; i++) { float c = (float(i) - 1.5) * wb * .5; track += exp(-sq((abs(x - c) - .8) * 2.4)); }
        vec3 alb = vec3(.036, .037, .044) * (.72 + .36 * blot + .24 * grain) * (1. - .28 * track);
        float joint = vL.x < .5 ? line(mod(s + 9., 18.) - 9., .035, as) * smoothstep(120., 30., dist) : 0.;
        alb *= 1. - .5 * joint;
        // paint: solid edges, dashed lanes. Kept bright: this is what you steer by
        float dash = smoothstep(-as, as, abs(mod(s, 12.) - 6.) - 3.8);
        float far = smoothstep(500., 120., dist);
        float edge = line(x + wl - .32, .085, aa) + line(x - wr + .32, .085, aa);
        float lanes = (line(x, .06, aa) + line(x - wb * .5, .06, aa) + line(x + wb * .5, .06, aa)) * dash * far;
        lanes *= 1. - vL.y;
        float paint = clamp(edge + lanes, 0., 1.) * (.72 + .28 * vn(vP * 3.));
        alb = mix(alb, vec3(.62, .61, .57), paint);
        // kerbs on the corners that matter
        float kl = smoothstep(aa, -aa, x + wl - .9) * smoothstep(-aa, aa, x + wl + .05) * vL.z;
        float kr = smoothstep(aa, -aa, -x + wr - .9) * smoothstep(-aa, aa, -x + wr + .05) * vL.w;
        float kb = clamp(kl + kr, 0., 1.);
        float st = smoothstep(-as, as, abs(mod(s, 4.) - 2.) - 1.);
        alb = mix(alb, mix(vec3(.42, .025, .03), vec3(.6, .58, .54), st), kb * .95);

        // lamplight: the four nearest heads
        float e = 0., spec = 0.;
        vec3 R = reflect(-V, N);
        float wet = clamp(uWet * (1. - vL.x * .7), 0., 1.);
        float pud = smoothstep(.62 - .34 * wet, .8, blot * .62 + blot2 * .5) * wet;   // puddles
        float rough = mix(.5, .1, max(pud, wet * .45)) * (1. - .5 * paint) + .28 * paint;
        if (vL.x < .5) {
          float lh = mix(${LAMP_H.toFixed(1)}, 4.6, vL.y);
          // where the mirrored ray crosses the height of the lamps, in road space
          float t = R.y > .02 ? lh / R.y : 1e4;
          vec2 hit = vec2(x + dot(R.xz, vec2(-vD.y, vD.x)) * t, s + dot(R.xz, vD) * t);
          for (int i = 0; i < 2; i++) {
            float sd = i == 0 ? -1. : 1.;
            float lx = vL.y > .5 ? 0. : (sd < 0. ? -(wl - 1.5) : (wr - 1.5));
            float off = (sd < 0. || vL.y > .5) ? 0. : G * .5;
            float ds = mod(s - off + G * .5, G) - G * .5;
            e += lampE(vec2(x - lx, ds), lh) + lampE(vec2(x - lx, abs(ds) - G), lh);
            float hs = mod(hit.y - off + G * .5, G) - G * .5;
            spec += exp(-sq((hit.x - lx) / (.5 + rough * 2.2))) * exp(-sq(hs / ((1.2 + rough * 9.) * mix(2.6, 1., uMirror)))) * step(t, 90.);
            if (vL.y > .5) break;
          }
          e *= .95;
        } else {
          float ds = mod(s + 4.5, 9.) - 4.5;
          e = .5 * (lampE(vec2(x - 2.7, ds * .6), 5.) + lampE(vec2(x + 2.7, ds * .6), 5.)) + .16;
        }
        vec3 lampW = mix(vT, vec3(dot(vT, vec3(.33))), .62 * (1. - vL.x)); // the lamp's colour belongs in the wet streaks, not in the asphalt. The tunnel stays amber
        vec3 light = uAmb * .7 + lampW * e * 2.3 * (1. - uDay * .7) + vec3(1., .62, .42) * uDay * .35;
        light += vec3(1., .95, .84) * headlight(vWp, N) * 5.;
        vec3 col = alb * light;

        // reflections: a real mirror of the city, pulled long and broken up by the surface
        float fres = .03 + .97 * spow(1. - max(0., dot(N, V)), 5.);
        vec3 sky = mix(uFogTop, uFog, .35) * .8 + uGlowC * uDay * .25;
        vec3 refl = sky + vT * spec * mix(1.5 * smoothstep(3., 16., dist), .0, uMirror) * (1. - uDay);
        if (uMirror > .5) {
          vec4 mp = uMirrorM * vec4(vWp, 1.);
          vec2 m = mp.xy / mp.w;
          float bump = ((vn(vP * vec2(9., 3.2)) - .5) * mix(.012, .003, pud) + (h21(gl_FragCoord.xy + 7.) - .5) * mix(.012, .002, pud)) * smoothstep(60., 4., dist);
          m.x += bump * .7;
          float str = mix(.15, .03, pud) * smoothstep(1., 22., dist);
          vec3 a = vec3(0.); float wsum = 0.;
          float jit = h21(gl_FragCoord.xy) - .5;
          for (int i = 0; i < 8; i++) { float t = (float(i) + jit) / 7.; float w = 1. - .75 * abs(t - .4); vec3 q = texture2D(tMirror, m + vec2(bump * .3 * t, (t - .4) * str * 2.)).rgb; if (q.r + q.g + q.b < 1e3) a += q * w; wsum += w; }
          refl = a / wsum;
        }
        float k = mix(.22, 1., pud) * mix(.55, 1.15, wet) * (1. - .75 * paint) * (1. - .6 * kb);
        col += refl * (fres * .8 + .07) * k * 1.5;
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}

// ---------------------------------------------------------------- static structures: light baked into the vertices
export function structMaterial({ side = THREE.FrontSide } = {}) {
  return base({
    side,
    vertexShader: /* glsl */ `
      attribute vec4 aC;   // baked colour, a = glow (adds unlit light of its own)
      varying vec4 vC; varying vec3 vWp; varying vec3 vNn;
      void main(){ vC = aC; vNn = normal; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec4 vC; varying vec3 vWp; varying vec3 vNn;
      void main(){
        vec3 n = normalize(vNn);
        float g = .9 + .2 * vn(vWp.xz * .7 + vWp.y * 1.3);
        if (vC.a < -.5) { // glazed tiles: grout, a sheen from the tubes, a grimy skirting
          vec2 t = vec2(dot(vWp.xz, normalize(vec2(-n.z, n.x) + 1e-4)), vWp.y * 1.02) / vec2(.62, .31); vec2 f = abs(fract(t) - .5), fw = fwidth(t); float a = smoothstep(.6, .15, max(fw.x, fw.y));
          g = mix(1., 1. - .45 * smoothstep(.44, .49, max(f.x, f.y)), a) * (.9 + .16 * h21(floor(t)) * a);
          vec3 V = normalize(cameraPosition - vWp); g *= .62 + 1.1 * spow(1. - abs(dot(V, n)), 3.); }
        vec3 col = vC.a > .02 ? vC.rgb * (1. + vC.a * 5.) : vC.rgb * g * (1. + uDay * vec3(1.3, .8, .6)) + vC.rgb * vec3(1., .95, .85) * headlight(vWp, n) * 4.;
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}

// ---------------------------------------------------------------- facades: five ways to build a wall of windows
export function facadeMaterial() {
  return base({
    vertexShader: /* glsl */ `
      attribute vec4 aF;   // u along the face (m), height above its base (m), seed, style
      attribute vec2 aH;   // face height, base glow
      varying vec4 vF; varying vec2 vH; varying vec3 vWp; varying vec3 vNn;
      void main(){ vF = aF; vH = aH; vNn = normal; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uWin[4];
      varying vec4 vF; varying vec2 vH; varying vec3 vWp; varying vec3 vNn;
      void main(){
        float seed = floor(vF.z * 997. + .5) / 997., style = floor(vF.w + .5);
        vec3 n = normalize(vNn), V = normalize(cameraPosition - vWp);
        float wk = h11(seed * 71.); // four families: blue-black glass, pale concrete, green tile, brick
        vec3 wall = (wk < .4 ? vec3(.02, .023, .034) : wk < .7 ? vec3(.052, .054, .058) : wk < .87 ? vec3(.028, .043, .042) : vec3(.068, .036, .028)) * (.6 + .8 * h11(seed * 13.));
        vec3 col;
        if (n.y > .5) { col = wall * .5; }
        else {
          vec2 uv = vF.xy;
          vec2 cell = style < .5 ? vec2(1.7, 3.7) : style < 1.5 ? vec2(3.3, 3.) : style < 2.5 ? vec2(2.6, 3.2) : style < 3.5 ? vec2(7., 5.) : vec2(1.35, 3.9);
          cell *= mix(vec2(.78, .9), vec2(1.5, 1.14), vec2(h11(seed * 19.), h11(seed * 83.))); // no two buildings share a grid
          vec2 q = uv / cell, id = floor(q), f = fract(q), fw = fwidth(q);
          vec4 m = style < .5 ? vec4(.04, .96, .24, .86) : style < 1.5 ? vec4(.2, .8, .22, .78) : style < 2.5 ? vec4(.14, .86, .2, .8) : style < 3.5 ? vec4(.1, .9, .72, .9) : vec4(.03, .97, .05, .95);
          float ax = max(fw.x, .02), ay = max(fw.y, .02);
          float win = smoothstep(m.x - ax, m.x + ax, f.x) * smoothstep(m.y + ax, m.y - ax, f.x) * smoothstep(m.z - ay, m.z + ay, f.y) * smoothstep(m.w + ay, m.w - ay, f.y);
          float cover = (m.y - m.x) * (m.w - m.z);
          // who is still up: whole floors in the offices, odd rooms in the flats
          float r = h21(id + seed * 57.), fl = h21(vec2(id.y * 1.31, seed * 91.));
          float grp = h21(vec2(floor(id.x / 4.), id.y) + seed * 23.);
          float on = style < .5 || style > 3.5 ? step(.74, fl) * step(.18, grp) + step(.93, grp) : step(style > 2.5 ? .55 : .77, r);
          on = clamp(on, 0., 1.) * step(.4, vF.y);
          float avg = style < .5 || style > 3.5 ? .27 : .23;
          float a = clamp(max(fw.x, fw.y) * 1.6 - .35, 0., 1.);
          float bay = 3. + floor(4. * h11(seed * 7.)), pier = step(mod(id.x, bay), .5) * step(.45, h11(seed * 41.)) * smoothstep(0., ax * 1.5, f.x) * smoothstep(1., 1. - ax * 1.5, f.x) * (1. - a); // blind columns, gone before they can shimmer
          win = mix(win, cover, a) * (1. - pier); on = mix(on, mix(on, avg, .85), a);
          vec3 warm = mix(uWin[0], uWin[1], step(.45, h11(seed * 31. + floor(id.y * .34) * .7)));
          if (style > .5 && style < 2.5) warm = mix(uWin[1], uWin[0], step(.7, r));
          vec3 tint = mix(warm, uWin[2 + int(step(.5, h11(seed * 5.)))], step(.965, h21(id * 1.7 + seed)));
          // inside: brighter towards the ceiling, a blind here and there, a dim back wall
          vec2 g = (f - m.xz) / (m.yw - m.xz);
          float room = .35 + .75 * smoothstep(.1, 1., g.y);
          float blind = step(1. - .55 * h21(id + 3.1 + seed), g.y) * step(.5, h21(id * 3.3 + seed));
          room *= 1. - .55 * blind;
          room *= mix(1., .75 + .25 * sin(g.x * 9. + r * 20.), 1. - a);
          room = mix(room, .7, a);
          float lum = .5 + .8 * h21(id * 7.7 + seed * 3.);
          col = wall * (1. + .3 * step(f.y, .06)) * (1. + .3 * pier);
          vec3 glass = mix(uFog, uFogTop, .5) * (.12 + .7 * spow(1. - max(0., dot(n, V)), 3.));
          col = mix(col, glass, win * .9);
          col += tint * win * on * room * lum * (style > 2.5 && style < 3.5 ? .5 : .92);
          // balconies
          if (style > .5 && style < 1.5) col *= 1. - .45 * smoothstep(.24, .2, f.y) * smoothstep(.02, .05, f.y);
          // street glow climbing the first floors
          col += mix(uGlowC, vec3(dot(uGlowC, vec3(.33))), .6) * wall * 7. * vH.y * exp(-vF.y / 7.) + uAmb * wall * 1.2;
          // the crown
          float top = vH.x - vF.y;
          float crown = step(.6, h11(seed * 47.)) * step(26., vH.x) * smoothstep(.75, .55, abs(top - 1.6));
          col += mix(uWin[0], uWin[3], h11(seed * 3.)) * crown * .85;
        }
        col += wall * uDay * vec3(5., 3., 2.6) * (.4 + .6 * max(0., n.x * .25 + n.z * .7 + n.y * .5));
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}

// ---------------------------------------------------------------- lit signs (one atlas)
export function signMaterial(tex) {
  return base({
    side: THREE.DoubleSide, transparent: true, depthWrite: true,
    uniforms: { map: { value: tex } },
    vertexShader: /* glsl */ `
      attribute float aG; varying float vG; varying vec2 vUv; varying vec3 vWp;
      void main(){ vUv = uv; vG = aG; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D map; varying float vG; varying vec2 vUv; varying vec3 vWp;
      void main(){ vec4 t = texture2D(map, vUv); if (t.a < .4) discard; if (!gl_FrontFacing) t.rgb = vec3(.012, .013, .018) / max(vG, .1); gl_FragColor = vec4(fogged(t.rgb * vG, vWp), 1.); }`,
  });
}

// ---------------------------------------------------------------- soft light: camera-facing glows (instanced)
export function glowMaterial({ gain = 1, fog = true } = {}) {
  return base({
    uniforms: { uGain: { value: gain }, uFogOn: { value: fog ? 1 : 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uFogOn; uniform float uFogD;
      varying vec2 vUv; varying vec3 vCol;
      void main(){
        vec4 c = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        float s = length(instanceMatrix[0].xyz);
        vec4 mv = viewMatrix * c; mv.xy += position.xy * s; mv.xyz *= 1. - min(min(s * .3, 1.) / length(mv.xyz), .5); // nearer along the line of sight, so it stays on its lamp
        vUv = uv;
        vCol = vec3(1.);
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        float k = uFogD * -mv.z; vCol *= mix(1., exp(-k*k*.6), uFogOn);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGain; varying vec2 vUv; varying vec3 vCol;
      void main(){ float d = length(vUv - .5) * 2.; float a = max(0., 1. - d); a = pow(a, 2.6) * .5 + pow(a, 9.) * .9; gl_FragColor = vec4(vCol * a * uGain, 1.); }`,
  });
}

// where a car stands: the dark patch that seats it on the road
export function shadeMaterial() {
  return base({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    vertexShader: /* glsl */ `varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = instanceColor.r; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying float vA; void main(){ vec2 p = abs(vUv - .5) * 2.; vec2 q = max(p - vec2(.55, .68), 0.) / vec2(.45, .32); float a = smoothstep(1., 0., length(q)); gl_FragColor = vec4(0., 0., 0., a * a * vA); }`,
  });
}
// the lookout deck: wet concrete with the bay in it, one warm pool of light, painted bays
export function stageMaterial() {
  return base({
    uniforms: { ...roadUniforms, uCar: { value: new THREE.Vector3() }, uAx: { value: new THREE.Vector2(0, 1) } },
    vertexShader: /* glsl */ `varying vec3 vWp; varying vec2 vP; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tMirror; uniform float uMirror; uniform mat4 uMirrorM; uniform vec3 uCar; varying vec3 vWp; varying vec2 vP;
      float ln(float x, float w){ float a = max(fwidth(x), .004); return 1. - smoothstep(w - a, w + a, abs(x)); }
      void main(){
        vec3 V = normalize(cameraPosition - vWp); float dist = length(cameraPosition - vWp), r = length(vWp.xz - uCar.xz);
        float blot = vn(vP * .55) * .6 + vn(vP * 1.7 + 4.) * .4, grain = mix(.5, h21(floor(vP * 40.)), smoothstep(18., 3., dist));
        vec3 alb = vec3(.034, .035, .041) * (.7 + .4 * blot + .2 * grain);
        vec2 jt = abs(fract(vP / 5. + .5) - .5) * 5.; alb *= 1. - .4 * max(ln(jt.x, .02), ln(jt.y, .02));
        float bay = ln(mod(vP.x + 2.4, 4.8) - 2.4, .06) * step(abs(vP.y + 1.), 5.2) * step(6., abs(vP.x)); float ring = 0.;
        float paint = bay * (.6 + .4 * vn(vP * 4.)); alb = mix(alb, vec3(.5, .49, .46), paint);
        vec3 light = uAmb * .9 + vec3(1., .82, .62) * (2.1 * exp(-r * r / 34.) + .12) * (1. - uDay * .5) + vec3(1., .6, .4) * uDay * .5;
        vec3 col = alb * light; float pud = smoothstep(.42, .62, blot);
        float fres = .04 + .96 * spow(1. - max(0., V.y), 5.); vec3 refl = mix(uFogTop, uFog, .5) * .7;
        if (uMirror > .5) {
          vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 m = mp.xy / mp.w; float jit = h21(gl_FragCoord.xy) - .5;
          float str = mix(.05, .008, pud) * smoothstep(0., 9., dist); vec3 a = vec3(0.); float ws = 0.;
          for (int i = 0; i < 8; i++) { float t = (float(i) + jit) / 7., w = 1. - .7 * abs(t - .4); vec3 q = texture2D(tMirror, m + vec2((h21(gl_FragCoord.xy + float(i)) - .5) * str * .25, (t - .4) * str * 2.)).rgb; if (q.r + q.g + q.b < 1e3) a += q * w; ws += w; }
          refl = a / ws;
        }
        col += refl * (fres * .95 + .1) * mix(.5, 1., pud) * (1. - .7 * paint);
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}

// flat pools of light lying on the road (tail lamps, underglow, beams, files)
export function poolMaterial({ gain = 1 } = {}) {
  return base({
    uniforms: { uGain: { value: gain } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vCol;
      void main(){ vUv = uv; vCol = vec3(1.);
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      uniform float uGain; varying vec2 vUv; varying vec3 vCol;
      void main(){ float d = length(vUv - .5) * 2.; float a = max(0., 1. - d); a *= a; gl_FragColor = vec4(vCol * a * uGain, 1.); }`,
  });
}

// ---------------------------------------------------------------- sky with a painted skyline ring
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { ...U, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBand: { value: new THREE.Color() }, uStars: { value: 0 }, uBody: { value: new THREE.Vector4(0, .2, -1, .03) }, uBodyC: { value: new THREE.Color() }, uSun: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uZen, uHor, uBand, uBodyC; uniform float uStars, uSun; uniform vec4 uBody; uniform vec3 uWin[4];
      varying vec3 vD;
      float tower(float a, float n, float seed, float lo, float hi, out float id){
        float q = a * n; id = floor(q); float f = fract(q);
        float h = lo + (hi - lo) * spow(h11(id + seed), 2.2);
        float w = .5 + .5 * h11(id * 3.7 + seed);
        return step(abs(f - .5), w * .5) * h;
      }
      void main(){
        vec3 d = normalize(vD); float y = d.y, az = atan(d.x, -d.z) / 6.28318 + .5;
        vec3 col = mix(uHor, uZen, spow(clamp(y * 1.15, 0., 1.), .5));
        col += uBand * exp(-max(y, 0.) * 11.) * .5;
        float cl = vn(vec2(d.x * 4.3 + d.z * 1.7, y * 14. + d.z * 2.1) + 3.) * .6 + vn(vec2(d.x * 9. - d.z * 3., y * 40. + d.z * 5.)) * .4;
        col += (uBand * .5 + uHor * .4) * smoothstep(.45, .95, cl) * smoothstep(.02, .16, y) * smoothstep(.6, .18, y) * .32;
        vec2 g = vec2(az * 420., y * 200.); float s = h21(floor(g));
        col += vec3(.9, .95, 1.) * step(.9925, s) * smoothstep(.2, 0., length(fract(g) - .5)) * uStars * fract(s * 917.) * smoothstep(.12, .4, y) * (.6 + .4 * sin(uTime * (1. + s * 3.) + s * 40.));
        // moon or sun
        float r = acos(clamp(dot(d, normalize(uBody.xyz)), -1., 1.)) / uBody.w;
        float disc = smoothstep(1.03, .97, r);
        if (uSun > .5) { float yy = (d.y - normalize(uBody.xyz).y) / uBody.w; disc *= yy < .1 ? step(.42, fract((yy + 1.) * (5. + (1. - yy) * 3.))) : 1.; }
        col += uBodyC * (disc * (uSun > .5 ? 1.5 : 1.05 - .25 * vn(d.xy * 260.)) + exp(-max(r - 1., 0.) * 1.3) * .16);
        // skyline: three rings of towers, the nearer the darker and the taller
        for (int L = 0; L < 3; L++) {
          float fl = float(L), id, n = 190. - fl * 45.;
          float h = tower(az, n, fl * 17.3 + 1., .012 + fl * .004, .062 + fl * .04, id);
          float m = smoothstep(.0008, -.0008, y - h);
          if (m > 0. && y > -.02) {
            vec3 b = mix(mix(uFog, uFogTop, .7), uFog * .55, fl / 2.2);
            vec2 w = vec2(fract(az * n) * 9., y * (420. - fl * 90.)); vec2 wi = floor(w), wf = fract(w);
            float lit = step(.72, h21(wi + id * 7.1)) * step(.25, wf.x) * step(wf.x, .8) * step(.3, wf.y) * step(wf.y, .75);
            b += uWin[int(h11(id + fl) * 2.99)] * lit * (.16 + .1 * fl) * (1. - uDay * .6);
            col = mix(col, b, m);
            float bc = step(.75, h11(id * 1.9 + fl)) * smoothstep(.0035, 0., length(vec2((fract(az * n) - .5) / n * 6.28, y - h - .002))) * (.5 + .5 * sin(uTime * 2. + id));
            col += vec3(1., .08, .06) * bc * 1.4;
          }
        }
        col = mix(col, uFog, smoothstep(.012, -.03, y));
        gl_FragColor = vec4(col, 1.);
      }`,
  });
}

// ---------------------------------------------------------------- water: the skyline, broken up
export function waterMaterial() {
  return base({
    vertexShader: /* glsl */ `varying vec3 vWp; void main(){ vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uWin[4]; varying vec3 vWp;
      void main(){
        vec3 v = vWp - cameraPosition; float d = length(v); v /= d;
        vec2 p = vWp.xz;
        float a = vn(p * vec2(.35, .35) + uTime * .5) + vn(p * vec2(.9, .8) - uTime * .4) * .5 + vn(p * .06 + uTime * .1) * .6 - 1.05;
        a *= smoothstep(900., 60., d) * .9 + .1;
        float az = atan(v.x, -v.z) + a * .02, n = 210.;
        float id = floor(az * n / 6.28318);
        float col1 = step(.55, h11(id * 1.37)) * (.4 + .6 * h11(id * 3.1));
        float len = smoothstep(.34, .01, -v.y + a * .05);
        vec3 c = mix(uFog * .6, uFogTop * .9, spow(1. - abs(v.y), 6.) * .8);
        c += uWin[int(h11(id * 7.7) * 3.99)] * col1 * len * (.55 + .75 * smoothstep(-.1, .5, a)) * .34;
        c += vec3(1., .55, .35) * uDay * .3 * smoothstep(.2, .7, a);
        gl_FragColor = vec4(fogged(c, vWp), 1.);
      }`,
  });
}

// ---------------------------------------------------------------- the city floor, seen from the skyway: streets, blocks, moving lights
export function groundMaterial(mask, box) {
  return base({
    uniforms: { tMask: { value: mask }, uBox: { value: new THREE.Vector4(...box) } },
    vertexShader: /* glsl */ `varying vec3 vWp; void main(){ vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tMask; uniform vec4 uBox; varying vec3 vWp;
      void main(){
        vec2 m = (vWp.xz - uBox.xy) / uBox.zw;
        if (m.x > 0. && m.x < 1. && m.y > 0. && m.y < 1. && texture2D(tMask, m).r > .5) discard;
        vec2 p = vWp.xz; float d = length(vWp - cameraPosition);
        vec2 q = abs(fract(p / vec2(74., 58.)) - .5) * vec2(74., 58.);
        float street = max(smoothstep(31.5, 32.5, q.x), smoothstep(23.5, 24.5, q.y));
        vec3 c = vec3(.012, .013, .02) * (.7 + .6 * vn(p * .11));
        float lamps = exp(-sq(length(vec2(q.x - 37., mod(p.y, 19.) - 9.5)) / 6.)) + exp(-sq(length(vec2(q.y - 29., mod(p.x, 19.) - 9.5)) / 6.));
        c += street * (vec3(.03, .028, .03) + vec3(1., .66, .38) * lamps * .2);
        c += uAmb * .06 + vec3(1., .95, .85) * headlight(vWp, vec3(0., 1., 0.)) * .1;
        gl_FragColor = vec4(fogged(c, vWp), 1.);
      }`,
  });
}
