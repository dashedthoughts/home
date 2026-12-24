// GLSL for the place itself: block surfaces painted by material, a real sun with a shadow map, the sky, water and the film finish.
// People keep their own shader (shaders.js). Everything here is procedural: one small noise texture baked in code, no pictures.
// Rules kept for graphics drivers that are strict: every variable set where it is declared, one exit, constant loops,
// no test at exactly a value a function returns, texture lookups up front and never inside a branch that depends on another lookup.

export const P_COMMON = /* glsl */`
float hash3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// the film grade: a little less colour, cool shadows, warm lights, a soft shoulder
vec3 filmGrade(vec3 c){
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 0.9);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  c += vec3(-0.012, 0.002, 0.026) * (1.0 - smoothstep(0.0, 0.45, l));
  c *= mix(vec3(1.0), vec3(1.035, 1.0, 0.95), smoothstep(0.45, 1.0, l));
  return clamp(c, 0.0, 1.0);
}
`;

export const PLACE_VERT = /* glsl */`
attribute vec4 aDat;
attribute vec4 aLit;
uniform float uTime;
uniform float uSway;
varying vec3 vPos;
varying vec4 vLit;
varying float vAo;
varying float vId;
varying float vFace;
varying float vFlags;
varying float vDist;
varying vec3 vW;
varying vec3 vN;
#ifdef ENTITY
uniform vec4 uEntLit;
#endif
void main(){
  vec3 p = position;
  float code = aDat.y;
  // normal: six cube faces, or one of 24 directions round the cell at three tilts (rounded shapes)
  vec3 n = vec3(0.0, 1.0, 0.0);
  if (code < 0.5) n = vec3(1.0, 0.0, 0.0);
  else if (code < 1.5) n = vec3(-1.0, 0.0, 0.0);
  else if (code < 2.5) n = vec3(0.0, 1.0, 0.0);
  else if (code < 3.5) n = vec3(0.0, -1.0, 0.0);
  else if (code < 4.5) n = vec3(0.0, 0.0, 1.0);
  else if (code < 5.5) n = vec3(0.0, 0.0, -1.0);
  else { float k = code - 6.0; float el = floor(k / 24.0 + 0.01); float az = (k - el * 24.0) * 0.2617994; n = normalize(vec3(cos(az), (el - 1.0) * 0.8, sin(az))); }
  float shape = floor(aDat.w / 64.0 + 0.01);
  vec3 cell = floor(p);
  float ph = cell.x * 1.7 + cell.z * 2.3 + cell.y * 0.7;
  if (shape > 0.5 && shape < 1.5 && mod(aDat.w, 2.0) > 0.5) { // a loose sheet of leaves: it breathes
    p += vec3(sin(uTime * 1.1 + p.y * 1.3 + p.z), sin(uTime * 0.9 + p.x * 1.7) * 0.6, cos(uTime * 1.3 + p.x + p.y)) * 0.045 * uSway;
  } else if (shape > 0.5 && shape < 1.5) { // a plant: the top leans with the wind
    float h = fract(p.y);
    p.xz += vec2(sin(uTime * 1.7 + ph) + 0.4 * sin(uTime * 3.1 + ph * 2.0), cos(uTime * 1.3 + ph * 1.3)) * 0.06 * h * h * uSway;
  } else if (shape > 1.5 && shape < 2.5) { // cloth: hangs from its top edge, the hem swings most
    float k = clamp((0.97 - fract(p.y)) / 0.67, 0.0, 1.0);
    float alongZ = mod(aDat.w, 2.0);
    float a = mix(p.x, p.z, alongZ);
    float sw = (sin(uTime * 1.5 + a * 1.9 + cell.y) * 0.075 + sin(uTime * 2.7 + a * 4.3) * 0.03 + 0.035) * k * k * uSway;
    p.x += sw * alongZ; p.z += sw * (1.0 - alongZ); p.y += abs(sw) * 0.35 * k;
  } else if (shape > 2.5) { // a hung lantern: a slow pendulum from the top of its cell
    vec3 piv = cell + vec3(0.5, 1.0, 0.5); vec3 d = p - piv;
    float a1 = sin(uTime * 1.15 + ph) * 0.07 * uSway; float a2 = sin(uTime * 0.9 + ph * 1.7) * 0.05 * uSway;
    d.xy = vec2(d.x * cos(a1) - d.y * sin(a1), d.x * sin(a1) + d.y * cos(a1));
    d.zy = vec2(d.z * cos(a2) - d.y * sin(a2), d.z * sin(a2) + d.y * cos(a2));
    p = piv + d;
  }
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vPos = position;
  vW = wp.xyz;
  vN = n;
  vId = aDat.x; vFace = code; vAo = aDat.z; vFlags = aDat.w;
#ifdef ENTITY
  vLit = uEntLit;
#else
  vLit = aLit;
#endif
  vec4 mv = viewMatrix * wp;
  vDist = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

// what the sun cannot reach: only depth is written, leaves keep their holes
export const DEPTH_FRAG = /* glsl */`
uniform vec4 uPal[96];
uniform sampler2D tN;
varying vec3 vPos; varying float vId; varying float vFlags; varying float vFace; varying vec3 vN;
void main(){
  int id = int(vId + 0.5);
  float pat = uPal[id].w;
  int f = int(min(vFace, 5.0) + 0.5);
  vec2 wuv = (f < 2) ? vPos.zy : (f < 4) ? vPos.xz : vPos.xy;
  vec4 nC = texture2D(tN, wuv * 0.17);
  vec4 nB = texture2D(tN, wuv * 0.5);
  float fl = floor(vFlags + 0.5);
  float tuftK = step(63.5, fl) * step(fl, 127.5) * mod(fl, 2.0);
  float leaf = step(7.5, pat) * step(pat, 8.5);
  if (leaf * tuftK > 0.5 && nC.g * 0.62 + nB.b * 0.38 < 0.5) discard;
  gl_FragColor = vec4(1.0);
}
`;

const SHADOW = /* glsl */`
uniform highp sampler2DShadow tSh;
uniform mat4 uShM;
uniform vec2 uShTexel;
uniform float uShOn;
float sunShadow(vec3 wp, vec3 n, vec3 L){
  vec4 sc = uShM * vec4(wp + n * 0.07 + L * 0.05, 1.0);
  vec3 q = sc.xyz * 0.5 + 0.5;
  float s = 0.0;
  s += texture2D(tSh, vec3(q.xy + uShTexel * vec2(-0.75, -0.25), q.z));
  s += texture2D(tSh, vec3(q.xy + uShTexel * vec2(0.25, -0.75), q.z));
  s += texture2D(tSh, vec3(q.xy + uShTexel * vec2(0.75, 0.25), q.z));
  s += texture2D(tSh, vec3(q.xy + uShTexel * vec2(-0.25, 0.75), q.z));
  s *= 0.25;
  float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * step(q.z, 1.0);
  return mix(1.0, s, inside * uShOn);
}
`;

export const PLACE_FRAG = /* glsl */`
uniform vec4 uPal[96];
uniform float uEm[96];
uniform float uTime;
uniform float uNight;
uniform float uBlockGain;
uniform float uEmGain;
uniform float uWet;
uniform float uSnow;
uniform float uFogDensity;
uniform float uExposure;
uniform float uFlicker;
uniform float uGradeFwd;
uniform vec3 uSkyAmb;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uFogCol;
uniform vec3 uFogSun;
uniform vec3 uSunTrue;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uTrainA;
uniform vec3 uTrainB;
uniform vec3 uTrainCol;
uniform vec2 uWorldC;
uniform vec2 uFade;
uniform sampler2D tN;
varying vec3 vPos;
varying vec4 vLit;
varying float vAo;
varying float vId;
varying float vFace;
varying float vFlags;
varying float vDist;
varying vec3 vW;
varying vec3 vN;
${P_COMMON}
${SHADOW}
vec3 skyColor(vec3 d){ float e = clamp(d.y, 0.0, 1.0); return mix(uHorizon, uZenith, pow(e, 0.55)); }
void main(){
  int id = int(vId + 0.5);
  vec4 pal = uPal[id];
  int pat = int(pal.w + 0.5);
  float fc = min(vFace, 6.0);
  int f = int(fc + 0.5);
  vec3 n = normalize(vN);
  vec3 gN = normalize(cross(dFdx(vW), dFdy(vW)));
  gN *= sign(dot(gN, cameraPosition - vW) + 0.00001);
  float fl = floor(vFlags + 0.5);
  float shape = floor(fl / 64.0 + 0.01);
  float bits = fl - shape * 64.0;
  bool cube = shape < 0.5;
  bool rnd = f > 5;
  vec3 cell = rnd ? floor(vPos) : floor(vPos - n * 0.002);
  vec3 lp = vPos - cell;
  vec2 uv = (f < 2) ? lp.zy : (f < 4) ? lp.xz : lp.xy;
  vec2 wuv = (f < 2) ? vPos.zy : (f < 4) ? vPos.xz : vPos.xy;
  bool side = f != 2 && f != 3;
  bool top = f == 2;
  bool tuftB = shape > 0.5 && shape < 1.5 && mod(bits, 2.0) > 0.5;
  if (pat == 4 && shape < 0.5) { n = gN; top = gN.y > 0.25; side = !top && gN.y > -0.5; } // roofs are drawn as true slopes
  float h = hash3(cell);
  // open edges of this face (set by the mesher): a real corner, a ledge, a foot on the ground, an eave overhead
  float eU0 = cube ? mod(bits, 2.0) : 0.0;
  float eU1 = cube ? mod(floor(bits / 2.0), 2.0) : 0.0;
  float eV0 = cube ? mod(floor(bits / 4.0), 2.0) : 0.0;
  float eV1 = cube ? mod(floor(bits / 8.0), 2.0) : 0.0;
  float foot = cube ? mod(floor(bits / 16.0), 2.0) : 0.0;
  float eave = cube ? floor(bits / 32.0 + 0.01) : 0.0;
  // the noise sheet, read up front: big blotches, fine tooth, long streaks down the wall
  vec4 nA = texture2D(tN, wuv * 0.0625 + vec2(0.37, 0.11) * fc);
  vec4 nB = texture2D(tN, wuv * 0.5);
  vec4 nC = texture2D(tN, pat == 8 ? wuv * 0.17 : (f != 2 && f != 3) ? vec2(wuv.x * 0.75, wuv.y * 0.05) : vec2(wuv.x * 0.05, wuv.y * 0.75));
  float alongW = (f < 2) ? vPos.z : vPos.x;
  float tS = uTime * uFlicker;
  float seedS = hash2(vec2(floor(alongW / 3.0), 7.0));
  vec4 nS = texture2D(tN, vec2(alongW * 0.11 + sin(tS * 0.9 + seedS * 20.0) * 0.12 * (0.3 + lp.y), wuv.y * 0.11 + seedS)); // a branch behind paper
  float near = 1.0 - smoothstep(14.0, 48.0, vDist); // far away the small marks calm down, as in a painted background
  vec3 base = pal.rgb;
  vec3 col = base;
  float em = uEm[id];
  float seam = 0.0;   // dark joint between blocks
  float lip = 0.5;    // how much the open edges catch light and wear
  float rough = 1.0;  // how much the blotches and streaks show
  float gloss = 0.0;
  float kill = 0.0;
  float lampGlow = 0.0;
  float aoMix = 1.0;
  // ---- one painter per material ----
  if (pat == 0) { // concrete: board marks, tie holes, rain stains
    vec2 t = wuv * vec2(1.0, 0.5);
    float board = smoothstep(0.0, 0.03, abs(fract(t.y) - 0.5) - 0.47);
    float hole = smoothstep(0.045, 0.03, length(fract(wuv * vec2(1.0, 0.5) + vec2(0.5, 0.25)) - 0.5) );
    col *= 0.9 + 0.2 * nB.r;
    col *= 1.0 - 0.12 * board * float(side) - 0.25 * hole * float(side);
    col = mix(col, col * vec3(0.72, 0.74, 0.76), smoothstep(0.45, 0.8, nC.g) * 0.5 * float(side));
    seam = 0.0; lip = 0.6;
  } else if (pat == 1) { // glazed facade tile
    vec2 t = wuv * 4.0; vec2 ft = fract(t);
    float line = max(smoothstep(0.1, 0.04, ft.x), smoothstep(0.1, 0.04, ft.y));
    float tv = hash2(floor(t));
    col *= (0.86 + 0.22 * tv) * (0.94 + 0.1 * smoothstep(0.1, 0.9, ft.y));
    col = mix(col, base * 0.5 + vec3(0.03), line * mix(0.25, 0.6, near));
    gloss = 0.2 * (1.0 - line); rough = 0.5; lip = 0.3;
  } else if (pat == 2) { // brick, some bricks burnt darker, soot in the joints
    vec2 t = vec2(wuv.x * 2.0, wuv.y * 4.0);
    t.x += 0.5 * mod(floor(t.y), 2.0); vec2 ft = fract(t);
    float mortar = max(smoothstep(0.07, 0.03, ft.x), smoothstep(0.12, 0.06, ft.y));
    float bv = hash2(floor(t));
    col *= 0.78 + 0.34 * bv;
    col = mix(col, col * vec3(0.55, 0.5, 0.55), step(0.86, bv));
    col *= 0.9 + 0.2 * nB.g;
    col = mix(col, vec3(0.42, 0.38, 0.34) * (0.7 + 0.3 * nB.r), mortar * 0.85);
    rough = 0.8; lip = 0.35;
  } else if (pat == 3) { // timber: boards with grain, a nail line at each rail, bleached above and dark at the foot
    float along = side ? wuv.y : wuv.x;
    float across = side ? wuv.x : wuv.y;
    float plank = floor(across * 3.0);
    float pf = fract(across * 3.0);
    float pv = hash2(vec2(plank, 3.0));
    float grain = nC.r * 0.6 + nC.b * 0.4;
    float lacquer = step(0.3, base.r) * step(base.g, 0.1); // painted gate red: smoother
    col *= mix(0.72 + 0.5 * grain, 0.92 + 0.14 * grain, lacquer) * (0.88 + 0.24 * pv);
    float gap = smoothstep(0.07, 0.02, pf) + smoothstep(0.95, 1.0, pf) * 0.5;
    col *= 1.0 - mix(0.25, 0.5, near) * gap * (1.0 - 0.6 * lacquer);
    col *= 1.0 + 0.1 * smoothstep(0.1, 0.3, pf) * smoothstep(0.5, 0.3, pf); // a soft light down each board
    float nail = smoothstep(0.045, 0.02, length(vec2(pf - 0.5, fract(along * 0.5) - 0.9)));
    col *= 1.0 - 0.4 * nail * near * float(side) * (1.0 - lacquer);
    col = mix(col, col * vec3(0.8, 0.86, 0.92) + 0.03, smoothstep(0.55, 0.9, nA.r) * 0.35 * (1.0 - lacquer)); // silvered by weather
    rough = 0.7; lip = 0.45;
  } else if (pat == 4) { // roof tiles on a true slope: rows of round tiles, each row with a lit lip over a dark gap
    vec2 sd = abs(gN.x) > abs(gN.z) ? vec2(sign(gN.x), 0.0) : vec2(0.0, sign(gN.z));          // downhill
    float flat_ = 1.0 - smoothstep(0.08, 0.2, length(gN.xz));
    if (flat_ > 0.5) sd = (eV0 + eV1) > (eU0 + eU1) - 0.5 ? vec2(0.0, eV0 > 0.5 ? -1.0 : 1.0) : vec2(eU0 > 0.5 ? -1.0 : 1.0, 0.0);
    float across = dot(vPos.xz, vec2(sd.y, sd.x));
    float down = dot(vPos.xz, sd);
    if (top) {
      float ch = abs(fract(across * 3.0) - 0.5) * 2.0;        // 0 at the crown of a tile, 1 in the gutter between
      float crown = 1.0 - ch * ch;
      float row = fract(down * 2.0);                           // two rows of tile to a block
      float lipT = smoothstep(0.8, 0.95, row);
      float gapT = smoothstep(0.14, 0.0, row);
      float tv = hash2(vec2(floor(across * 3.0), floor(down * 2.0)));
      col *= (0.5 + 0.62 * crown) * (0.84 + 0.3 * tv) * (0.88 + 0.24 * nB.r);
      col *= 1.0 - 0.62 * gapT * near;
      col += base * (0.5 + 0.5 * near) * lipT * crown;
      col = mix(col, col * vec3(0.7, 0.85, 0.7) + vec3(0.0, 0.015, 0.0), smoothstep(0.6, 0.85, nA.g) * ch * 0.6); // moss in the gutters
      gloss = 0.32 * crown;
    } else { // under the eave you see the row of round tile ends; a gable end is plain
      float k = fract((f < 2 ? vPos.z : vPos.x) * 3.0) - 0.5;
      float yy = fract(vPos.y * 2.0);
      float r = length(vec2(k, (yy - 0.55) * 0.5));
      float disc = smoothstep(0.42, 0.36, r);
      float ring = smoothstep(0.06, 0.0, abs(r - 0.3));
      float endRow = eV1 * step(0.5, lp.y);
      vec3 ends = base * mix(0.4, 0.95, disc) * (0.85 + 0.25 * nB.r) * (1.0 - 0.35 * ring * disc) + base * 0.45 * disc * smoothstep(0.3, 0.75, yy);
      col = mix(base * (0.5 + 0.2 * nB.r), ends, endRow);
      gloss = 0.2 * disc * endRow;
    }
    rough = 0.5; lip = 0.0;
  } else if (pat == 5) { // corrugated tin: ribs, rust that starts at the fixings and runs down
    float u2 = side ? wuv.x : wuv.x;
    float rib = sin(u2 * 6.2831 * 4.0);
    col *= 0.78 + 0.24 * rib;
    col += 0.05 * smoothstep(0.6, 1.0, rib);
    float rust = smoothstep(0.42, 0.78, nC.r * 0.65 + nA.g * 0.5);
    col = mix(col, vec3(0.36, 0.17, 0.08) * (0.7 + 0.6 * nB.r), rust * 0.75);
    float sheet = smoothstep(0.03, 0.0, abs(fract(wuv.y * 0.5) - 0.5) - 0.47);
    col *= 1.0 - 0.3 * sheet * float(side);
    gloss = 0.15 * (1.0 - rust); rough = 0.4; lip = 0.3;
  } else if (pat == 6) { // paving: big worn slabs, not a checkerboard
    vec2 t = wuv * vec2(1.0, 0.5) + vec2(0.0, 0.5 * mod(floor(wuv.x), 2.0)); vec2 ft = fract(t);
    float joint = max(smoothstep(0.035, 0.01, min(ft.x, 1.0 - ft.x)), smoothstep(0.018, 0.005, min(ft.y, 1.0 - ft.y)));
    float sv = hash2(floor(t));
    col *= (0.9 + 0.14 * sv) * (0.86 + 0.26 * nB.r) * (0.9 + 0.2 * nA.r);
    col = mix(col, col * 0.5, joint);
    col = mix(col, col * vec3(0.8, 0.9, 0.75), smoothstep(0.7, 0.9, nA.g) * joint); // a little green in the joints
    float crack = smoothstep(0.008, 0.0, abs(nA.r - 0.5)) * step(0.8, sv) * near;
    col *= 1.0 - 0.2 * crack;
    gloss = 0.05; rough = 0.6; lip = 0.25;
  } else if (pat == 7) { // moss and grass
    col *= 0.7 + 0.6 * nB.g;
    col = mix(col, col * vec3(1.25, 1.2, 0.7), smoothstep(0.4, 0.8, nA.r));
    col = mix(col, col * vec3(0.6, 0.8, 0.7), smoothstep(0.55, 0.9, nA.g) * 0.6);
    if (side) col = mix(col, vec3(0.2, 0.15, 0.11) * (0.7 + 0.6 * nB.r), smoothstep(0.78, 0.6, lp.y + (nB.b - 0.5) * 0.25));
    rough = 0.3; lip = 0.0;
  } else if (pat == 8) { // leaves and blossom: soft masses in three tones, pale petals catching light; they stir
    vec2 lw = wuv + vec2(sin(uTime * 1.3 + cell.y * 1.7 + wuv.y * 2.0), cos(uTime * 1.1 + cell.x)) * 0.02 * uFlicker;
    float k = hash2(floor(lw * 5.0) + cell.y);
    if (tuftB) { if (nC.g * 0.62 + nB.b * 0.38 < 0.5) kill = 1.0; }
    else if (shape > 0.5) { if (lp.y > 0.88 || (k < 0.22 && lp.y > 0.2)) kill = 1.0; }
    float lobe = nC.r + (nB.b - 0.5) * 0.22;                  // cloud-like lobes with scalloped edges
    float t1 = smoothstep(0.4, 0.46, lobe), t2 = smoothstep(0.6, 0.66, lobe);
    col = base * (0.5 + 0.3 * t1 + 0.3 * t2);
    col = mix(col, col * vec3(0.74, 0.7, 1.0), (1.0 - t1) * 0.6);                   // violet in the hollows
    col += base * 0.22 * smoothstep(0.7, 0.8, nB.a) * t1;                            // petals turned to the light
    col *= tuftB ? 1.1 : 0.96;
    em *= uNight;
    aoMix = 0.5; rough = 0.0; lip = 0.0;
  } else if (pat == 10) { // neon tube
    col = base;
    em *= 0.92 + 0.08 * sin(uTime * 3.0 + h * 40.0) * uFlicker;
    rough = 0.0; lip = 0.0;
  } else if (pat == 11) { // vending window: rows of lit bottles
    vec2 t = vec2((f < 2 ? vPos.z : vPos.x) * 4.0, lp.y);
    float slot = hash2(vec2(floor(t.x), cell.y));
    vec3 bottle = 0.5 + 0.5 * cos(6.2831 * (slot + vec3(0.0, 0.33, 0.67)));
    float inBottle = smoothstep(0.18, 0.24, fract(t.x)) * smoothstep(0.82, 0.76, fract(t.x)) * smoothstep(0.18, 0.22, lp.y) * smoothstep(0.78, 0.7, lp.y);
    col = mix(base, bottle * 1.2, inBottle * 0.85);
    col *= 1.0 - 0.5 * smoothstep(0.08, 0.02, lp.y);
    rough = 0.0; lip = 0.0; gloss = 0.1;
  } else if (pat == 12) { // noren: dyed cloth in panels, folds that take the light
    float u2 = (f < 2) ? vPos.z : vPos.x;
    float slit = abs(fract(u2 * 2.0) - 0.5);
    if (slit > 0.475 && lp.y < 0.82) kill = 1.0;
    float fold = sin(u2 * 21.0 + sin(lp.y * 5.0 + uTime * 1.5 * uFlicker) * 0.8);
    col *= 0.78 + 0.2 * fold + 0.1 * nB.r;
    col = mix(col, col * 1.5 + 0.03, smoothstep(0.1, 0.0, abs(lp.y - 0.36)) * 0.25); // sun-faded hem band
    if (lp.y > 0.9) col = vec3(0.09, 0.06, 0.05); // the rod
    rough = 0.2; lip = 0.0;
  } else if (pat == 13) { // gravel and soil
    col *= 0.66 + 0.5 * nB.a + 0.2 * nB.r;
    col *= 0.9 + 0.2 * nA.r;
    rough = 0.3; lip = 0.1;
  } else if (pat == 14) { // asphalt: patched, with a pale worn track
    col *= 0.8 + 0.25 * nB.a * nB.r + 0.2 * nA.r;
    col = mix(col, col * 0.72, smoothstep(0.62, 0.7, nA.g));
    gloss = 0.08; rough = 0.3; lip = 0.1;
  } else if (pat == 15) { // lantern
    if (rnd) { // a paper barrel: ribs, a seam of glue, the flame brightest at the waist
      float ang = atan(lp.z - 0.5, lp.x - 0.5);
      float yy = clamp((lp.y - 0.2) / 0.58, 0.0, 1.0);
      float rib = sin(yy * 3.14159 * 11.0);
      float capK = step(lp.y, 0.205) + step(0.775, lp.y);
      float waist = 1.0 - abs(yy - 0.45) * 1.6;
      float flick = 1.0 + (sin(uTime * 7.0 + h * 50.0) * 0.05 + sin(uTime * 2.3 + h * 20.0) * 0.06) * uFlicker;
      col = base * (0.84 + 0.12 * rib) * (0.92 + 0.12 * sin(ang * 6.0 + h * 9.0) * nB.r);
      lampGlow = (1.0 - min(capK, 1.0)) * clamp(0.45 + 0.75 * waist, 0.0, 1.3) * flick * (0.9 + 0.1 * rib);
      col = mix(col, vec3(0.035, 0.03, 0.03), min(capK, 1.0));
      em *= lampGlow * 1.7;
      col = mix(col, col + vec3(0.5, 0.32, 0.12), clamp(waist, 0.0, 1.0) * 0.5 * (1.0 - min(capK, 1.0)));
      gloss = 0.0;
    } else {
      float rib = 0.82 + 0.18 * sin(lp.y * 3.14159 * 9.0);
      float capK = min(step(lp.y, 0.18) + step(0.82, lp.y) + float(!side), 1.0);
      col = mix(base * rib, vec3(0.05), capK);
      em *= (1.0 - capK) * (0.75 + 0.5 * (1.0 - abs(lp.y - 0.5) * 2.0));
    }
    rough = 0.0; lip = 0.0;
  } else if (pat == 16) { // window: a frame, a sill; lit ones show the room, dark ones the sky
    vec2 q = uv;
    float fr = max(smoothstep(0.09, 0.07, min(q.x, 1.0 - q.x)), smoothstep(0.09, 0.07, min(q.y, 1.0 - q.y)));
    float mull = max(smoothstep(0.03, 0.015, abs(q.x - 0.5)), smoothstep(0.025, 0.012, abs(q.y - 0.56)));
    vec3 Vw = normalize(vW - cameraPosition);
    if (em > 0.0) {
      // a room with depth: back wall, ceiling lamp, a curtain or a blind, somebody's shelf
      vec3 tu = (f < 2) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
      float vz = max(-dot(Vw, n), 0.05);
      vec2 par = vec2(dot(Vw, tu), Vw.y) / vz;
      vec2 rq = q + par * 0.45;                      // where the eye meets the back wall
      float back = step(0.0, rq.x) * step(rq.x, 1.0) * step(0.0, rq.y) * step(rq.y, 1.0);
      float tone = hash3(cell + 17.0);
      vec3 wall = base * (0.55 + 0.5 * tone) * (0.7 + 0.5 * smoothstep(0.0, 1.0, rq.y));
      wall *= 1.0 - 0.45 * step(0.5, hash3(cell + 3.0)) * smoothstep(0.02, 0.0, abs(rq.y - 0.4) - 0.12) * step(abs(rq.x - 0.3 - 0.4 * tone), 0.22); // a shelf or a picture
      vec3 sidew = base * (0.32 + 0.3 * tone);
      vec3 room = mix(sidew, wall, back);
      float lamp = smoothstep(0.5, 0.0, length(vec2(rq.x - 0.5, rq.y - 0.95)));
      room += base * lamp * 0.5;
      float blind = step(0.62, h);
      float curt = step(h, 0.3) * smoothstep(0.26, 0.2, min(q.x, 1.0 - q.x) + 0.04 * sin(q.y * 30.0));
      room = mix(room, base * 0.85 * (0.8 + 0.2 * sin(q.y * 60.0)), blind * step(0.45 + 0.4 * tone, q.y) * 0.9);
      room = mix(room, base * vec3(0.9, 0.8, 0.7) * (0.75 + 0.25 * sin(q.x * 50.0)), curt * 0.85);
      col = room;
      em *= mix(0.25, 1.0, uNight) * (0.75 + 0.5 * tone);
    } else {
      vec3 r = reflect(Vw, n);
      float fr2 = pow(1.0 - abs(dot(Vw, n)), 3.0);
      vec3 sk = skyColor(r);
      col = mix(base * (0.7 + 0.5 * h), sk * 0.55, 0.16 + 0.5 * fr2);
      col *= 0.85 + 0.3 * smoothstep(0.3, 0.9, q.y + (q.x - 0.5) * 0.6); // a slant of light on the glass
      gloss = 0.15;
    }
    col = mix(col, col * 0.25, mull * 0.9);
    col = mix(col, vec3(0.1, 0.095, 0.1) * (0.8 + 0.4 * nB.r), fr); em *= (1.0 - fr) * (1.0 - mull * 0.8);
    rough = 0.0; lip = 0.0;
  } else if (pat == 17) { // unknown block
    col = mod(floor(wuv.x * 4.0) + floor(wuv.y * 4.0), 2.0) < 1.0 ? vec3(1.0, 0.0, 1.0) : vec3(0.02);
    rough = 0.0; lip = 0.0;
  } else if (pat == 19) { // cut stone: courses with soft joints, lichen
    vec2 t = wuv * vec2(1.0, 2.0); t.x += 0.5 * mod(floor(t.y), 2.0);
    vec2 ft = fract(t);
    float joint = max(smoothstep(0.05, 0.015, min(ft.x, 1.0 - ft.x)), smoothstep(0.08, 0.03, min(ft.y, 1.0 - ft.y)));
    col *= (0.8 + 0.32 * hash2(floor(t))) * (0.82 + 0.36 * nB.r);
    col = mix(col, col * 0.5, joint);
    col += 0.05 * smoothstep(0.75, 0.95, ft.y) * (1.0 - joint);
    col = mix(col, col * vec3(0.78, 0.9, 0.7), smoothstep(0.6, 0.85, nA.g) * 0.5);
    rough = 0.8; lip = 0.35;
  } else if (pat == 20) { // plaster: trowel sweeps, hairline cracks, a patch where it was mended
    float trowel = nA.b * 0.5 + nB.r * 0.5;
    col *= 0.9 + 0.16 * trowel;
    col *= 1.0 - 0.07 * smoothstep(0.012, 0.0, abs(nA.r - 0.52)) * step(0.62, nA.g) * near;
    col = mix(col, col * vec3(1.04, 1.02, 0.96) + 0.02, smoothstep(0.7, 0.72, nA.g) * 0.35);
    rough = 1.0; lip = 0.5;
  } else if (pat == 21) { // shoji: paper over a lattice, lamplight and moving shadows behind it
    float lat = max(smoothstep(0.075, 0.055, abs(fract(uv.x * 3.0) - 0.5)), smoothstep(0.065, 0.045, abs(fract(uv.y * 4.0) - 0.5)));
    float frame = max(smoothstep(0.05, 0.03, min(uv.x, 1.0 - uv.x)) * max(eU0 * step(uv.x, 0.5), eU1 * step(0.5, uv.x)), smoothstep(0.05, 0.03, min(uv.y, 1.0 - uv.y)) * max(eV0 * step(uv.y, 0.5), eV1 * step(0.5, uv.y)));
    if (!side) lat = 1.0;
    lat = max(lat, frame);
    // behind the paper: a pool of lamp, a leaf that sways, now and then somebody passing
    float walk = fract(tS * 0.03 + seedS * 7.0) * 30.0 - 8.0 + floor(alongW / 14.0) * 14.0;
    float wd = 0.4 * mix(1.0, smoothstep(0.98, 0.5, lp.y), eV1) * (1.0 + 0.08 * sin(tS * 6.0));
    float person = smoothstep(wd, wd * 0.5, abs(alongW - walk));
    float leaf = smoothstep(0.58, 0.72, nS.b) * step(0.5, seedS);
    float lampPool = 0.62 + 0.5 * nA.r - 0.25 * abs(lp.y - 0.5);
    float paper = 0.9 + 0.1 * nB.a;
    col = base * paper;
    float shade = clamp(1.0 - 0.5 * person - 0.35 * leaf, 0.2, 1.0);
    em *= lampPool * shade;
    col = mix(col, col * vec3(1.0, 0.8, 0.52), uNight * 0.8);
    col = mix(col, vec3(0.13, 0.085, 0.06) * (0.8 + 0.4 * nC.r), lat);
    em *= (1.0 - lat) * mix(0.2, 1.0, uNight);
    rough = 0.0; lip = 0.0;
  } else if (pat == 22) { // rail bed: ballast, sleepers, rails
    col *= 0.7 + 0.45 * nB.a;
    if (f == 2) {
      if (fract(vPos.z * 2.0) < 0.3) col = vec3(0.16, 0.12, 0.1) * (0.8 + 0.4 * nB.r);
      if (abs(vPos.x - (uTrainA.x - 1.05)) < 0.12 || abs(vPos.x - (uTrainA.x + 1.05)) < 0.12) { col = vec3(0.55, 0.55, 0.58); gloss = 0.8; }
    }
    rough = 0.2; lip = 0.0;
  } else if (pat == 23) { // painted sheet: panel seams, runs of dirt under them
    col *= 0.95 + 0.08 * nB.r;
    seam = 0.22;
    gloss = 0.1; rough = 0.6; lip = 0.4;
  } else if (pat == 24) { // books on shelves
    vec2 t = vec2((f < 2 ? vPos.z : vPos.x) * 7.0, wuv.y * 2.0);
    float b = hash2(floor(t));
    vec3 spine = 0.5 + 0.4 * cos(6.2831 * (b + vec3(0.0, 0.3, 0.6)));
    spine = mix(spine, vec3(dot(spine, vec3(0.33))), 0.35);
    float shelf = step(fract(t.y), 0.12);
    float lean = step(0.9, fract(t.y) + b * 0.25);
    col = mix(spine * 0.55 * (0.8 + 0.4 * smoothstep(0.0, 0.3, fract(t.x))), vec3(0.2, 0.12, 0.08), max(shelf, lean));
    if (!side) col = base;
    rough = 0.2; lip = 0.0;
  } else if (pat == 25) { // crate
    vec2 q = side ? uv : fract(wuv); float e = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y));
    float dg = abs(q.x - q.y);
    float slat = step(fract(q.y * 5.0), 0.12);
    col *= (0.74 + 0.2 * hash2(vec2(floor(q.y * 5.0), h * 9.0)) + 0.2 * nC.r) * mix(1.0, 0.55, slat);
    if (e < 0.14 || dg < 0.09) col = base * (0.9 + 0.3 * nC.b);
    col *= mix(1.0, 0.55, step(abs(e - 0.14), 0.018) + step(abs(dg - 0.09), 0.016) * step(0.14, e));
    seam = 0.3; rough = 0.5; lip = 0.3;
  } else if (pat == 26) { // roller shutter: slats, sun fade, rust at the foot
    float rib = fract(wuv.y * 5.0);
    col *= (0.74 + 0.34 * smoothstep(0.0, 0.55, rib) - 0.2 * smoothstep(0.8, 1.0, rib)) * (0.9 + 0.16 * nA.r);
    col = mix(col, vec3(0.34, 0.2, 0.13), smoothstep(0.55, 0.85, nC.r * 0.6 + nA.g * 0.5) * 0.4);
    gloss = 0.12; rough = 0.4; lip = 0.0;
  }
  if (kill > 0.5) discard;
  // ---- what weather and years do to any built face ----
  float built = cube && em < 0.01 ? 1.0 : 0.0;
  float dU = min(uv.x, 1.0 - uv.x), dV = min(uv.y, 1.0 - uv.y);
  float chip = 0.035 + 0.075 * nB.b * nB.r;
  if (built > 0.5) {
    // blotches and long streaks, so a big plane is never one flat colour
    col *= 1.0 + rough * (0.16 * (nA.r - 0.5) + 0.1 * (nA.g - 0.5));
    if (side) {
      float streak = smoothstep(0.5, 0.85, nC.g) * rough;
      col = mix(col, col * vec3(0.7, 0.72, 0.78), streak * 0.3);
      // dirt runs down from an eave or a ledge overhead
      float run = eave * smoothstep(0.0, 1.0, uv.y) * (0.35 + 0.65 * smoothstep(0.3, 0.7, nC.r));
      col = mix(col, col * vec3(0.5, 0.5, 0.55), run * 0.55);
      // splash and moss where the wall meets the ground
      float fz = foot * smoothstep(0.5, 0.0, uv.y + (nB.g - 0.5) * 0.35);
      col = mix(col, col * vec3(0.55, 0.56, 0.52), fz * 0.6);
      float moss = foot * smoothstep(0.28, 0.0, uv.y + (nB.b - 0.5) * 0.3) * smoothstep(0.35, 0.7, nA.g) * (1.0 - 0.6 * smoothstep(0.7, 1.0, vLit.x));
      col = mix(col, vec3(0.17, 0.24, 0.1) * (0.6 + 0.8 * nB.r), moss * 0.8);
      // open edges: a lit lip on top, a dark line beneath, worn corners
      float lt = eV1 * smoothstep(chip, chip * 0.4, 1.0 - uv.y);
      float lb = eV0 * (1.0 - foot) * smoothstep(0.05, 0.0, uv.y);
      float lc = max(eU0 * smoothstep(chip, chip * 0.3, uv.x), eU1 * smoothstep(chip, chip * 0.3, 1.0 - uv.x));
      col = mix(col, col * 1.35 + 0.035, lt * lip);
      col *= 1.0 - 0.45 * lb * lip;
      col = mix(col, col * 1.22 + 0.02, lc * lip * 0.8);
    } else if (top) {
      float rim = max(max(eU0 * smoothstep(chip, 0.0, uv.x), eU1 * smoothstep(chip, 0.0, 1.0 - uv.x)), max(eV0 * smoothstep(chip, 0.0, uv.y), eV1 * smoothstep(chip, 0.0, 1.0 - uv.y)));
      col = mix(col, col * 1.25 + 0.02, rim * lip);
      // dirt gathers against a wall
      col *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.9, (vAo - 1.0) * 0.5)) * rough;
    }
    col *= 1.0 - seam * (1.0 - smoothstep(0.0, 0.05, min(dU, dV)));
  }
  // ---- snow settles on anything open to the sky ----
  if (uSnow > 0.0 && vLit.x > 0.75) {
    float up = top ? 1.0 : (side ? smoothstep(0.86, 0.98, lp.y + (nB.r - 0.5) * 0.16) * 0.9 * (cube ? eV1 : 1.0) : 0.0);
    float cover = up * smoothstep(1.0 - uSnow * 1.15, 1.12 - uSnow * 1.15, 0.45 + 0.55 * nA.r) * smoothstep(0.75, 0.95, vLit.x);
    cover *= step(em, 0.001);
    col = mix(col, vec3(0.86, 0.9, 0.97) * (0.93 + 0.07 * nB.a), cover);
    gloss *= 1.0 - cover;
  }
  // ---- wet ground ----
  vec3 V = normalize(vW - cameraPosition);
  if (uWet > 0.0 && top) {
    float puddle = smoothstep(0.5, 0.62, nA.g * 0.7 + nA.r * 0.3);
    col *= mix(1.0, 0.55, uWet);
    gloss = max(gloss, uWet * mix(0.35, 1.0, puddle));
  }
  // ---- light: a warm key with real shadows, a cool sky in the shade, lamps, bounce ----
  float ao = clamp(vAo / 3.0, 0.0, 1.0);
  float aoF = mix(1.0, 0.36 + 0.64 * ao * ao * (3.0 - 2.0 * ao), aoMix);
  float sky = vLit.x;
  vec3 bl = vLit.yzw;
  vec3 blk = pow(bl, vec3(2.0)) * uBlockGain;
  blk = mix(blk, vec3(dot(blk, vec3(0.35, 0.45, 0.2))), 0.2);
  vec3 nl = pat == 8 ? normalize(n + (nB.rgb - 0.5) * 1.3) : n;
  float ndl = dot(nl, uSunDir);
  float wrap = pat == 8 ? 0.45 : 0.0;
  float lam = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
  lam = lam * 1.22 / (lam + 0.22); // painted light: what the low sun touches is lit, even the ground it only grazes
  float sh = sunShadow(vW, n, uSunDir);
  sh *= mix(1.0, smoothstep(0.35, 0.9, sky), 1.0 - uShOn);
  vec3 sun = uSunCol * lam * sh;
  float hemi = 0.62 + 0.38 * n.y;
  float skyK = pow(sky, 1.6);
  vec3 amb = uSkyAmb * skyK * hemi;
  amb += uZenith * 0.35 * skyK * max(n.y, 0.0);                                  // the sky's own colour falls into the shade
  float low = 1.0 - smoothstep(4.0, 9.0, vW.y);
  amb += uSunCol * vec3(0.9, 0.75, 0.6) * 0.07 * skyK * (1.0 - max(n.y, 0.0)) * (0.4 + 0.6 * low); // light thrown back up from the street
  vec3 tr = vec3(0.0);
  if (uTrainCol.r > 0.0) {
    vec3 ab = uTrainB - uTrainA; float tt = clamp(dot(vW - uTrainA, ab) / dot(ab, ab), 0.0, 1.0);
    vec3 dv = uTrainA + ab * tt - vW; float d2 = dot(dv, dv);
    tr = uTrainCol * max(dot(n, normalize(dv)) * 0.7 + 0.3, 0.0) / (1.0 + d2 * 0.09);
  }
  vec3 light = (amb + blk + tr) * aoF + sun * mix(aoF, 1.0, 0.5);
  if (pat == 8 && pal.r > pal.g * 1.25 && pal.b > pal.g) light = mix(light, vec3(dot(light, vec3(0.3, 0.5, 0.2))), 0.6);
  vec3 c = col * light;
  if (gloss > 0.0) {
    vec3 r = reflect(V, n);
    float fres = pow(1.0 - max(dot(-V, n), 0.0), 4.0);
    vec3 refl = skyColor(r) * (0.25 + 0.75 * sky) + blk * 0.6 + uSunCol * sh * pow(max(dot(r, uSunDir), 0.0), 24.0) * 0.6;
    c = mix(c, refl, clamp(gloss * (0.15 + fres), 0.0, 0.9));
  }
  c += col * em * uEmGain;
  // ---- air: haze that warms toward the sun, and the far city fading out ----
  float fd = vDist * uFogDensity;
  float fog = 1.0 - exp(-fd * fd);
  float rw = length(vW.xz - uWorldC);
  fog = max(fog, smoothstep(uFade.x, uFade.y, rw));
  float toSun = pow(max(dot(V, uSunTrue), 0.0), 3.0);
  c = mix(c, mix(uFogCol, uFogSun, toSun), fog);
  c = aces(c * uExposure);
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(c, filmGrade(c), uGradeFwd);
  float alpha = 1.0;
#ifdef GHOST
  alpha = 0.55;
#endif
  gl_FragColor = vec4(c, alpha);
}
`;

export const PLACE_SKY_FRAG = /* glsl */`
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uMid; uniform vec3 uAnti; uniform vec3 uGlow; uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform vec3 uSunCol;
uniform vec3 uCloudLit; uniform vec3 uCloudShade; uniform float uCloud;
uniform float uStars; uniform float uNight; uniform float uExposure; uniform float uTime; uniform vec3 uFogCol; uniform float uSunVis; uniform float uGradeFwd; uniform float uDrift;
uniform sampler2D tN;
varying vec3 vDir;
${P_COMMON}
void main(){
  vec3 d = normalize(vDir);
  float e = d.y;
  float az = atan(d.z, d.x);
  float u = az / 6.2831853 + 0.5;
  // everything read from the noise sheet, up front
  vec2 wind = vec2(uTime * 0.0006 * uDrift, 0.0);
  vec4 c1 = texture2D(tN, vec2(u * 2.0, 0.21) + wind);                 // the line of the cloud tops
  vec4 c2 = texture2D(tN, vec2(u * 6.0, e * 1.6 + 0.4) + wind * 3.0);   // their puffs
  vec4 c3 = texture2D(tN, vec2(u * 14.0, e * 4.0) + wind * 5.0);        // the small curls
  vec2 pl = d.xz / max(e + 0.12, 0.05);
  vec4 c4 = texture2D(tN, vec2(pl.x * 0.035 + uTime * 0.0004 * uDrift, pl.y * 0.11)); // long high streaks
  vec4 hl = texture2D(tN, vec2(u * 3.0, 0.63));                          // hills
  vec4 hl2 = texture2D(tN, vec2(u * 9.0, 0.37));
  // ---- the dome: zenith, a middle band, and a horizon that burns only on the sun's side ----
  vec3 sunFlat = normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + vec3(0.0001, 0.0, 0.0));
  float toSun = dot(normalize(vec3(d.x, 0.0, d.z) + vec3(0.0001, 0.0, 0.0)), sunFlat) * 0.5 + 0.5;
  float ee = clamp(e, 0.0, 1.0);
  vec3 hz = mix(uAnti, uHorizon, toSun * toSun * (3.0 - 2.0 * toSun));
  vec3 c = mix(hz, uMid, smoothstep(0.0, 0.22 + 0.1 * toSun, ee));
  c = mix(c, uZenith, smoothstep(0.12, 0.75, ee));
  c += uGlow * exp(-max(e, 0.0) * 9.0);
  float sd = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (pow(sd, 900.0) * 7.0 + pow(sd, 40.0) * 0.35 + pow(sd, 6.0) * 0.12) * uSunVis;
  // ---- moon and stars ----
  float md = max(dot(d, uMoonDir), 0.0);
  float disc = smoothstep(0.99945, 0.9996, md);
  vec3 mu = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0))); vec3 mv = cross(mu, uMoonDir);
  vec2 mq = vec2(dot(d, mu), dot(d, mv)) * 30.0;
  float mare = texture2D(tN, mq * 0.6 + 0.3).r;
  vec3 moonC = vec3(1.0, 0.95, 0.84) * disc * (0.72 + 0.4 * mare) * uNight * 1.7;
  c += moonC + vec3(0.5, 0.62, 0.85) * (pow(md, 70.0) * 0.3 + pow(md, 900.0) * 0.5) * uNight;
  vec3 sp = d * 240.0; vec3 scell = floor(sp);
  float st = hash3(scell);
  vec3 cp = scell + 0.5 + (vec3(hash3(scell + 1.0), hash3(scell + 2.0), hash3(scell + 3.0)) - 0.5) * 0.6;
  float tw = 0.75 + 0.25 * sin(uTime * 2.0 * uDrift + st * 100.0);
  float starK = smoothstep(0.984, 0.99, st) * smoothstep(0.38, 0.0, length(sp - cp)) * (0.4 + 0.6 * hash3(scell + 9.0));
  vec3 starC = mix(vec3(0.8, 0.88, 1.0), vec3(1.0, 0.86, 0.7), hash3(scell + 5.0));
  float skyStars = uStars * smoothstep(0.03, 0.4, e);
  c += starC * starK * tw * skyStars * 1.3;
  c += vec3(0.25, 0.3, 0.45) * smoothstep(0.55, 0.9, c4.g * 0.6 + c2.r * 0.4) * skyStars * 0.05; // star dust
  // ---- high streaks of cloud, lit from below when the sun is low ----
  float streak = smoothstep(0.52, 0.8, c4.r * 0.7 + c4.b * 0.3) * smoothstep(0.02, 0.3, e) * (1.0 - smoothstep(0.5, 0.95, e)) * uCloud;
  vec3 streakC = mix(uCloudShade, uCloudLit, 0.35 + 0.65 * toSun);
  c = mix(c, streakC, streak * 0.55);
  // ---- tall cumulus standing on the horizon: three painted tones with a lit edge toward the sun ----
  float topLine = 0.05 + 0.3 * smoothstep(0.25, 0.8, c1.r) * (0.55 + 0.45 * c1.g);
  float puff = (c2.r - 0.5) * 0.11 + (c3.g - 0.5) * 0.035;
  float body = topLine + puff - e;
  float cloud = smoothstep(0.0, 0.012, body) * smoothstep(0.3, 0.42, c1.r) * uCloud;
  float depth = clamp(body / 0.16, 0.0, 1.0);                       // 0 at the top edge, 1 deep inside or low
  float litSide = clamp(0.5 + (c2.g - c2.r) * 3.0 * (toSun - 0.3) + (c3.r - 0.5) * 0.8, 0.0, 1.0);
  float tone = (1.0 - depth) * 0.75 + litSide * 0.45;
  vec3 cl = mix(uCloudShade, uCloudLit, smoothstep(0.38, 0.5, tone));
  cl = mix(cl, uCloudLit * 1.25 + uSunCol * 0.06 * toSun, smoothstep(0.78, 0.86, tone));
  cl = mix(cl, mix(uCloudShade, hz, 0.55), smoothstep(0.1, 0.0, e) * 0.9);   // their feet sink into the haze
  cl += uSunCol * 0.25 * pow(sd, 8.0) * (1.0 - depth);
  c = mix(c, cl, cloud * 0.96);
  // ---- distance in three steps of haze: far hills, nearer hills with pylons, then the roofs of the town ----
  vec3 haze = mix(uFogCol, hz, 0.6);
  float h1 = 0.035 + 0.055 * hl.r;
  c = mix(c, mix(haze, uFogCol * 0.8, 0.25), smoothstep(0.002, -0.002, e - h1) * 0.85);
  float h2 = 0.012 + 0.05 * hl.g + 0.008 * hl2.r;
  vec3 hillC = mix(haze, uFogCol * 0.55, 0.55);
  float hill2 = smoothstep(0.0015, -0.0015, e - h2);
  // pylons on the nearer ridge and the wires swung between them
  float pyl = 0.0;
  float wires = 0.0;
  for (int i = 0; i < 5; i++) {
    float pa = (float(i) * 0.2 + 0.07);
    float du = (fract(u - pa + 0.5) - 0.5) * 6.2831853;
    float sc = 0.75 + 0.35 * fract(float(i) * 0.37);
    float baseE = 0.03;
    float hgt = 0.085 * sc;
    float y = (e - baseE) / hgt;
    float x = du / hgt;
    float inY = step(0.0, y) * step(y, 1.0);
    float half_ = mix(0.16, 0.035, y);
    float legs = smoothstep(0.02, 0.008, abs(abs(x) - half_));
    float zig = smoothstep(0.025, 0.008, abs(abs(fract(y * 5.0) - 0.5) * 2.0 * half_ - abs(x))) * step(abs(x), half_);
    float arm = 0.0;
    arm += smoothstep(0.012, 0.004, abs(y - 0.72)) * step(abs(x), 0.3);
    arm += smoothstep(0.012, 0.004, abs(y - 0.86)) * step(abs(x), 0.24);
    arm += smoothstep(0.012, 0.004, abs(y - 0.98)) * step(abs(x), 0.16);
    pyl = max(pyl, inY * max(max(legs, zig * 0.8), arm));
    // wires to the next pylon: three sagging lines
    float nx = du / 1.2566;                       // 0..1 toward the next one
    float sag = nx * (1.0 - nx) * 0.05;
    float inSpan = step(0.0, nx) * step(nx, 1.0);
    float sc2 = 0.75 + 0.35 * fract(float(i + 1) * 0.37);
    float topA = baseE + 0.085 * sc * 0.72; float topB = baseE + 0.085 * sc2 * 0.72;
    float wy = mix(topA, topB, nx) - sag;
    float lw = 0.0009;
    wires = max(wires, inSpan * (smoothstep(lw, lw * 0.3, abs(e - wy)) + smoothstep(lw, lw * 0.3, abs(e - wy - 0.011)) + smoothstep(lw, lw * 0.3, abs(e - wy - 0.021))));
  }
  c = mix(c, hillC * 0.9, min(wires, 1.0) * 0.55);
  c = mix(c, hillC * 0.8, pyl * 0.85 * (1.0 - hill2));
  c = mix(c, hillC, hill2);
  // the town's roofline, with a few lit windows at night
  float bx = floor(az * 70.0);
  float bh = 0.008 + 0.035 * pow(hash2(vec2(bx, 3.0)), 2.5) + 0.012 * hl2.g;
  float inB = smoothstep(0.0008, -0.0008, e - bh) * step(-0.2, e);
  vec3 sil = uFogCol * 0.6;
  vec2 wc = vec2(az * 1000.0, e * 1000.0);
  float win = step(0.84, hash2(floor(wc))) * step(0.3, fract(wc.x)) * step(0.3, fract(wc.y)) * uNight;
  sil += vec3(1.0, 0.72, 0.4) * win * 0.55;
  c = mix(c, sil, inB * 0.92);
  c = mix(c, uFogCol, smoothstep(0.0, -0.05, e));
  c = aces(c * uExposure);
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(c, filmGrade(c), uGradeFwd);
  gl_FragColor = vec4(c, 0.0);
}
`;

// the finish: lights that bloom into the air, shafts of sun, grade, grain, vignette
export const PLACE_COMP_FRAG = /* glsl */`
uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tBlur; uniform sampler2D tShaft;
uniform float uBloom; uniform float uTilt; uniform float uFocus; uniform float uVignette; uniform vec2 uTexel; uniform float uShaft; uniform vec3 uShaftCol;
uniform float uGrain; uniform float uSeed; uniform vec2 uRes;
varying vec2 vUv;
${P_COMMON}
void main(){
  vec3 c = texture2D(tScene, vUv).rgb;
  vec3 b = vec3(0.0);
  float k = clamp(abs(vUv.y - uFocus) * 2.6 - 0.25, 0.0, 1.0) * uTilt;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; b += texture2D(tBlur, vUv + vec2(cos(a), sin(a)) * uTexel * 3.0 * k).rgb; }
  c = mix(c, b / 8.0, smoothstep(0.0, 0.6, k) * step(0.001, uTilt));
  vec3 sf = texture2D(tShaft, vUv).rgb;
  c += uShaftCol * sf.r * uShaft * (1.0 - c * 0.6);
  vec3 bl = texture2D(tBloom, vUv).rgb * 0.25;
  bl *= vec3(1.06, 0.98, 0.9);                         // halation: the glow leans warm, like film
  c = 1.0 - (1.0 - c) * (1.0 - bl * uBloom);
  c = filmGrade(c);
  vec2 q = vUv - 0.5;
  float vg = dot(q, q);
  c *= 1.0 - uVignette * vg * 1.7;
  c = mix(c, c * vec3(0.93, 0.96, 1.04), smoothstep(0.1, 0.5, vg) * 0.5);
  float g = hash2(floor(vUv * uRes) + uSeed * 37.0) - 0.5;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c += g * uGrain * (0.5 + 0.5 * (1.0 - l));
  gl_FragColor = vec4(c, 1.0);
}
`;

// shafts of sun in the haze: a short march from the eye to each point, asking the shadow map who is lit. Quarter size.
export const SHAFT_FRAG = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uInvVP; uniform vec3 uCam; uniform vec3 uSunDir; uniform float uFar;
varying vec2 vUv;
${P_COMMON}
${SHADOW}
void main(){
  float z = texture2D(tDepth, vUv).r;
  vec4 ndc = vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  vec4 wp = uInvVP * ndc;
  vec3 p1 = wp.xyz / wp.w;
  vec3 ray = p1 - uCam;
  float len = min(length(ray), uFar);
  vec3 dir = normalize(ray);
  float jit = hash2(gl_FragCoord.xy);
  float acc = 0.0;
  for (int i = 0; i < 14; i++) {
    float t = (float(i) + jit) / 14.0;
    vec3 p = uCam + dir * len * t;
    vec4 sc = uShM * vec4(p, 1.0);
    vec3 q = sc.xyz * 0.5 + 0.5;
    float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * step(q.z, 1.0);
    float s = texture2D(tSh, q);
    acc += mix(0.35, s, inside) * smoothstep(-2.0, 6.0, p.y) * (1.0 - smoothstep(30.0, 60.0, p.y));
  }
  acc /= 14.0;
  float phase = 0.16 + 0.84 * pow(max(dot(dir, uSunDir), 0.0), 3.0);
  float amt = acc * (1.0 - exp(-len * 0.022)) * phase;
  gl_FragColor = vec4(amt, amt, amt, 1.0);
}
`;
export const SHAFT_BLUR_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel;
varying vec2 vUv;
void main(){
  float c = texture2D(tSrc, vUv).r * 0.4;
  c += texture2D(tSrc, vUv + uTexel * vec2(1.5, 0.5)).r * 0.15; c += texture2D(tSrc, vUv + uTexel * vec2(-1.5, -0.5)).r * 0.15;
  c += texture2D(tSrc, vUv + uTexel * vec2(-0.5, 1.5)).r * 0.15; c += texture2D(tSrc, vUv + uTexel * vec2(0.5, -1.5)).r * 0.15;
  gl_FragColor = vec4(c, c, c, 1.0);
}
`;
