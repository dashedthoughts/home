import{e as J,j as K,l as Q,m as B}from"./chunk-RFLW4U7T.js";import{A as _,H as I,J as N,K as O,N as q,Q as v,ba as U,d as j,p as D,qa as Y,w as C}from"./chunk-VN6ZNC7I.js";import{e as b,g as R,i as F,k as z}from"./chunk-ECEWXEA4.js";b();R();F();z();var E=(r,t,c,u,n)=>({low:r,high:t,gain:c,sat:u,gam:n}),P={tokyo:E([-.007,.001,.011],[.022,.006,-.022],[1.01,1,1.01],1.09,1.03),midnight:E([-.008,.003,.011],[.02,.008,-.016],[.99,1,1.02],1.05,1.02),dusk:E([-.003,-.002,.011],[.022,.004,-.02],[1.01,1,.99],1.06,1.02),dawn:E([-.006,.001,.01],[.018,.008,-.018],[1,1,1],1.05,1.01),outrun:E([.001,-.003,.012],[.016,0,-.008],[1,1,1],1.03,1.02)};Object.defineProperty(P,"lines",{value:E([-.006,.002,.006],[0,.004,.004],[1,1,1],1,1.03)});var le=()=>({uGrade:{value:0},uLow:{value:[0,0,0]},uTop:{value:[0,0,0]},uGain:{value:[1,1,1]},uTone:{value:[1,1]}}),ce=`
uniform float uGrade; uniform vec3 uLow, uTop, uGain; uniform vec2 uTone;
vec3 graded(vec3 c){ float l = dot(c, vec3(.2126, .7152, .0722)); vec3 g = pow(max(c, vec3(0.)), vec3(uTone.y)) * uGain; g = mix(vec3(dot(g, vec3(.2126, .7152, .0722))), g, uTone.x);
  g += uLow * (1. - l) * (1. - l) * min(1., l * 9.) + uTop * l * l * (1. - smoothstep(.8, 1., l)); return mix(c, clamp(g, 0., 1.), uGrade); } // pure white stays white
`;function se(r,t,c,u){let n=P[t]||P.tokyo;if(r.uGrade.value=u,!(u>0))return;let s=r.uTone.value;s[0]=1+(n.sat-1)*(c?.5:1),s[1]=n.gam;for(let i=0;i<3;i++)r.uLow.value[i]=n.low[i],r.uTop.value[i]=n.high[i],r.uGain.value[i]=n.gain[i]}b();R();F();z();var S=r=>{let t=new Y(new Uint8Array(r),1,1);return t.needsUpdate=!0,t},X=r=>Array.from({length:r},()=>new v),m=12,ye={...Q,uFxAo:{value:0},uFxRays:{value:0},uFxBlur:{value:0},uFxBeam:{value:0},uLaid:{value:1},tAo:{value:S([255,255,255,255])},tRays:{value:S([0,0,0,0])},tBeam:{value:S([0,0,0,0])},tDepth:{value:null},uDots:{value:new N(1,1,1,1)},uNearFar:{value:new I(.12,4200)},uInvP:{value:new v},uCamW:{value:new v},uBack:{value:new v},uCut:{value:1},uShut:{value:0},uTick:{value:0},uMoverN:{value:0},uMoverIn:{value:X(m)},uMoverBack:{value:X(m)},uMoverAt:{value:Array.from({length:m},()=>new N)}},W=`
uniform highp sampler2D tDepth; uniform vec4 uDots; uniform vec2 uNearFar; uniform mat4 uInvP, uCamW; uniform float uTick;
float deep(vec2 uv){ return textureLod(tDepth, uv, 0.).x; }
float metres(vec2 uv){ return uNearFar.x * uNearFar.y / (uNearFar.y - deep(uv) * (uNearFar.y - uNearFar.x)); }
vec3 eyeAt(vec2 uv){ vec4 p = uInvP * vec4(vec3(uv, deep(uv)) * 2. - 1., 1.); return p.xyz / p.w; }
`,re="1.1",A="70.",ge=`
#ifdef BARE
#define uFxBlur 0.
#ifdef AIR
${W}${B}
uniform float uLaid; vec3 screen(vec2 uv, vec3 c){ return gas(uv, c); }
#else
#define uLaid 0.
vec3 screen(vec2 uv, vec3 c){ return c; }
#endif
#else
${W}
uniform float uFxAo, uFxRays, uFxBlur, uFxBeam, uLaid, uCut, uShut; uniform highp sampler2D tAo; uniform sampler2D tRays, tBeam; uniform mat4 uBack;
${K}${J}${B}
// The corners are half the size. Each point takes from the four round it only what lies as deep as itself: the edge of a car never gets the shade of the wall behind it
float corners(vec2 uv){ float d = deep(uv); if (d >= 1.) return 1.; float z = uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); if (z > ${A}) return 1.;
  vec2 q = (uv * uDots.zw - .5) * .5, f = fract(q); ivec2 i = ivec2(floor(q)), m = textureSize(tAo, 0) - 1; float s = 0., n = 0.;
  for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec2 a = texelFetch(tAo, clamp(i + o, ivec2(0), m), 0).xy; float w = ((o.x == 1 ? f.x : 1. - f.x) * (o.y == 1 ? f.y : 1. - f.y) + .02) / (.004 + abs(a.y - z) / z); s += a.x * w; n += w; }
  return s / n; }
// THE SMEAR OF MOTION. What this point did while the shutter was open, and the picture gathered along it: sixteen looks at most, in steps of two and a half points at the most on a screen of 720 lines.
// The world smears by the way the lens has gone, never by the way it has turned: what lies far ahead stays as sharp as it was, and a bend or a knock does not wipe the picture.
// A car rides in a box of its own and has its own way. Nothing is ever gathered from one box into another, or from what stands in front: a car leaves no trail on the road and the road none on the car
#ifdef STILL
vec3 smear(vec2 uv, vec3 c){ return c; }
#else
uniform float uMoverN; uniform mat4 uMoverIn[${m}], uMoverBack[${m}]; uniform vec4 uMoverAt[${m}];
// The three nearest cars whose place on the screen lies within reach of this point. Asked once, so that the looks below ask three boxes at most and most points none at all: every car for every look was
// a loop inside a loop, which Windows takes seconds to translate and the card pays for at every point of the road
ivec3 crowd(vec2 lo, vec2 hi){ ivec3 c = ivec3(-1); int n = int(uMoverN + .5); for (int i = 0; i < ${m}; i++) { vec4 r = uMoverAt[i]; if (i < n && c.z < 0 && lo.x < r.z && lo.y < r.w && hi.x > r.x && hi.y > r.y) { if (c.x < 0) c.x = i; else if (c.y < 0) c.y = i; else c.z = i; } } return c; }
bool rides(int i, vec3 p){ if (i < 0) return false; vec3 q = abs((uMoverIn[i] * vec4(p, 1.)).xyz); return max(q.x, max(q.y, q.z)) < 1.; }
int rider(ivec3 c, vec3 p){ return rides(c.x, p) ? c.x : rides(c.y, p) ? c.y : rides(c.z, p) ? c.z : -1; }
float sane(float x){ uint u = floatBitsToUint(x) & 0x7fffffffu; return u > 0x7f800000u ? 0. : clamp(x, 0., 16.); } // see ok3 in post.js: one bad point must not become sixteen
vec3 lies(vec2 q, float z){ return vec3((q.x * 2. - 1.) * uInvP[0][0] + uInvP[3][0], (q.y * 2. - 1.) * uInvP[1][1] + uInvP[3][1], -1.) * z; } // eyeAt, when the metres are known
vec3 smear(vec2 uv, vec3 c){
  float d = deep(uv); if (d >= 1.) return c;
  vec3 p = eyeAt(uv); vec2 most = 22. * uDots.w / 720. * uDots.xy; ivec3 who = crowd(uv - most, uv + most); int k = rider(who, p); vec4 b = (k < 0 ? uBack : uMoverBack[k]) * vec4(p, 1.); if (b.w < .1) return c;
  vec2 v = (uv - (b.xy / b.w * .5 + .5)) * uShut * uDots.zw; float l = length(v), unit = uDots.w / 720., len = min(max(l - 1.5 * unit, 0.), 40. * unit) * uFxBlur * mix(.35, 1., smoothstep(.1, .42, length((uv - vec2(.5, .54)) * vec2(1.15, 1.)))); // the road you are looking for lies in the middle of the picture, and it stays sharp. And up to a point and a bit nothing happens at all: it comes in from there without a step
  if (len < .3) return c;
  bool rim = false; if (who.x >= 0) for (int i = 0; i < 4; i++) { vec2 q = uv + vec2(i < 2 ? float(i * 2 - 1) : 0., i > 1 ? float(i * 2 - 5) : 0.) * uDots.xy; if (rider(who, lies(q, metres(q))) != k) rim = true; } if (rim) return c; // the outline itself: this point is half car and half road, and has the depth of only one of them. It stays, or the car would get teeth
  v *= len / l; float n = 2. * clamp(ceil(len / (4.8 * unit)), 2., 8.), z = -p.z, near = z - .5 - .02 * z, w = 1.;
  float w0 = 1. / (1. + max(c.r, max(c.g, c.b))); vec3 s = c * w0; w = w0; // a tube many times brighter than white would draw its every look as a step of its own: the brighter, the less it weighs, and the streak runs out evenly. So no noise is needed, and there is none
  for (int j = 0; j < 16; j++) { float i = float(j); vec2 q = uv + v * ((i + .5) / n - .5) * uDots.xy; if (i < n && q.x >= 0. && q.y >= 0. && q.x <= 1. && q.y <= 1.) { // nothing leaves the loop early: Windows writes it out in full, and every way out makes that longer
    float zq = metres(q); if (zq >= near && (who.x < 0 || rider(who, lies(q, zq)) == k)) {
    vec3 a = textureLod(WORLD, q, 0.).rgb; a = vec3(sane(a.r), sane(a.g), sane(a.b)); float wa = 1. / (1. + max(a.r, max(a.g, a.b))); s += a * wa; w += wa; } } }
  return s / w; }
#endif
vec3 screen(vec2 uv, vec3 c){
  if (uFxBlur > 0. && uCut < .5) c = smear(uv, c);
  if (uFxAo > 0.) { float hot = max(c.r, max(c.g, c.b)); if (hot < 1.) { float a = corners(uv); c *= mix(1., a * (.5 + .5 * a), uFxAo * .92 * (1. - smoothstep(.35, 1., hot))); } } // a tube, a lamp or a flame has no dark corners
  c = gas(uv, c);
  c = airRays(uv, c); // the light in the air lies over everything, the dark corners too
#ifndef LATER
  c = airBeams(uv, c); // and that of your own lamps (beam.js). LATER: the photo mode lays it on behind its lens
#endif
  return c; }
#endif
`,ne="void main(){ gl_Position = vec4(position.xy, 0., 1.); }";function Ee(r){let{u:t,draw:c}=r,u=()=>new O(4,4,{type:C,format:_,minFilter:D,magFilter:D,depthBuffer:!1}),n=u(),s=u(),i=(d,y)=>new U({uniforms:d,vertexShader:ne,fragmentShader:y,depthTest:!1,depthWrite:!1,blending:j}),w=i({tDepth:t.tDepth,uDots:t.uDots,uNearFar:t.uNearFar,uInvP:t.uInvP,uCamW:t.uCamW,uTick:t.uTick},`precision highp float; precision highp int;
    ${W}
    const float R = ${re}, PI = 3.14159265;
    vec3 at(ivec2 p){ p = clamp(p, ivec2(0), ivec2(uDots.zw) - 1); float d = texelFetch(tDepth, p, 0).x; vec4 q = uInvP * vec4((vec3((vec2(p) + .5) * uDots.xy, d)) * 2. - 1., 1.); return q.xyz / q.w; }
    float bow(float x){ x = clamp(x, -1., 1.); float a = abs(x), r = (1.5707288 + a * (-.2121144 + a * (.074261 - a * .0187293))) * sqrt(1. - a); return x < 0. ? PI - r : r; } // acos, and never out of its range
    float raw(ivec2 p){ return texelFetch(tDepth, clamp(p, ivec2(0), ivec2(uDots.zw) - 1), 0).x; } // on a flat wall this number runs in a straight line over the screen, metres do not
    float off(ivec2 c, ivec2 o){ return abs(raw(c) - 2. * raw(c + o) + raw(c + o * 2)); }
    void main(){
      ivec2 c = ivec2(gl_FragCoord.xy) * 2; vec3 p = at(c); float z = -p.z; if (z > ${A}) { gl_FragColor = vec4(1., min(z, 6e4), 0., 1.); return; }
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
      gl_FragColor = vec4(mix(open, 1., smoothstep(${A} * .45, ${A}, z)), z, 0., 1.);
    }`),a=i({t:{value:null},uWay:{value:new I(1,0)}},`precision highp float; precision highp int; uniform highp sampler2D t; uniform vec2 uWay;
    void main(){ ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1, w = ivec2(uWay); vec2 o = texelFetch(t, c, 0).xy; float s = o.x * 2., n = 2.;
      for (int i = -2; i <= 2; i++) { if (i == 0) continue; vec2 q = texelFetch(t, clamp(c + w * i, ivec2(0), m), 0).xy; float k = (abs(i) == 2 ? 1. : 2.) * clamp(2. - abs(q.y - o.y) / (.03 * o.y + .02), 0., 1.); s += q.x * k; n += k; }
      gl_FragColor = vec4(s / n, o.y, 0., 1.); }`);return{get texture(){return n.texture},materials:()=>[w,a],setSize(d,y){let M=Math.max(1,Math.ceil(d/2)),k=Math.max(1,Math.ceil(y/2));n.setSize(M,k),s.setSize(M,k)},render(){c(w,n),a.uniforms.t.value=n.texture,a.uniforms.uWay.value.set(1,0),c(a,s),a.uniforms.t.value=s.texture,a.uniforms.uWay.value.set(0,1),c(a,n)},dispose(){n.dispose(),s.dispose(),w.dispose(),a.dispose()}}}var ie=.25/60,Me=(r,t)=>t>0?Math.min(4,ie*r/t):0;function Te(r=40){let t=Array.from({length:r},()=>({key:null,now:new v,was:new v,mine:!1,W:1,H:1,L:1,d:0,on:!1,old:!1})),c=[],u=0,n=new v,s=new v,i=new v,w=new v,a=new q,d=new q,y=new q,M=new v,k=(o,p)=>o.d-p.d;return{begin(){for(let o of t)o.on=!1},add(o,p,g,H,T,l=!1){let e=null,f=null;for(let x of t){if(x.key===o){e=x;break}!f&&!x.key&&(f=x)}if(!e){if(!f)return;e=f,e.key=o,e.old=!1}e.now.copy(p),e.W=g,e.H=H,e.L=T,e.mine=l,e.on=!0},fill(o,p,g,H){c.length=0;let T=p.matrixWorldInverse;for(let l of t)l.on&&(a.setFromMatrixPosition(l.now).applyMatrix4(T),l.d=a.length(),l.d<60&&a.z<l.L+1&&c.push(l));c.sort(k),u=Math.min(m,c.length),o.uMoverN.value=u;for(let l=0;l<u;l++){let e=c[l];s.makeScale(e.W+.12,e.H/2+.04,e.L+.15),s.elements[13]=e.H/2+.08,s.premultiply(e.now),o.uMoverIn.value[l].copy(s).invert().multiply(p.matrixWorld),M.multiplyMatrices(T,s);let f=o.uMoverAt.value[l].set(9,9,-9,-9);for(let h=0;h<8;h++){if(a.set(h&1?1:-1,h&2?1:-1,h&4?1:-1).applyMatrix4(M),a.z>-.2){f.set(-9,-9,9,9);break}a.applyMatrix4(p.projectionMatrix);let V=a.x*.5+.5,$=a.y*.5+.5;f.set(Math.min(f.x,V),Math.min(f.y,$),Math.max(f.z,V),Math.max(f.w,$))}a.setFromMatrixPosition(e.now).applyMatrix4(T),d.setFromMatrixPosition(e.old?e.was:e.now),y.copy(d).applyMatrix4(g.eye),d.applyMatrix4(g.turned);let x=a.distanceTo(d),L=a.distanceTo(y),Z=Math.min(x,L)/Math.max(H,.001),G=e.mine||!e.old?0:Math.min(1,Math.max(0,(Z-6)/10));if(i.copy(p.projectionMatrix),G>0){w.copy(p.projectionMatrix).multiply(x<L?g.turned:g.eye).multiply(e.was).multiply(n.copy(e.now).invert()).multiply(p.matrixWorld);for(let h=0;h<16;h++)i.elements[h]+=(w.elements[h]-i.elements[h])*G}o.uMoverBack.value[l].copy(i)}},turn(){for(let o of t)o.on?(o.was.copy(o.now),o.old=!0):(o.old=!1,o.key=null)},clear(){for(let o of t)o.key=null,o.on=o.old=!1},get count(){return u}}}export{ye as a,W as b,ge as c,Ee as d,Me as e,Te as f,le as g,ce as h,se as i};
