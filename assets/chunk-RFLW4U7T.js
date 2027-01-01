import{J as w,K as A,N as M,T as d,Y as F,Z as W,_ as I,ba as g,d as B,ha as K,p as x,w as z,x as k}from"./chunk-VN6ZNC7I.js";import{e as f,g as m,i as c,k as v}from"./chunk-ECEWXEA4.js";f();m();c();v();var U=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},$=new K(-1,1,1,-1,0,1),S=class extends W{constructor(){super(),this.setAttribute("position",new F([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new F([0,2,0,0,2,0],2))}},j=new S,_=class{constructor(a){this._mesh=new I(j,a)}dispose(){this._mesh.geometry.dispose()}render(a){a.render(this._mesh,$)}get material(){return this._mesh.material}set material(a){this._mesh.material=a}};f();m();c();v();var T={k:0,wide:.62},N=new M;function me(e,a,o){let i=e.lamps.head,t=e.body;t.updateWorldMatrix(!0,!1);let u=0,l=0,n=0,s=0;for(let h of i)u+=h[0],l+=Math.abs(h[0]),n+=h[1],s+=h[2];let r=i.length||1;return a.set(e.bike?u/r:0,n/r,s/r).applyMatrix4(t.matrixWorld),o.set(0,0,-1).transformDirection(t.parent.matrixWorld),N.set(0,0,-1).transformDirection(t.matrixWorld),o.lerp(N,e.bike?.5:.35).normalize(),l/r}var ce=`
vec3 airBeams(vec2 uv, vec3 c){
  if (uFxBeam <= 0.) return c;
  vec2 n = vec2(textureSize(tBeam, 0)), p = uv * n - .5, b = floor(p), f = p - b; float z = metres(uv), sum = 0.; vec3 a = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = texelFetch(tBeam, ivec2(clamp(b + o, vec2(0.), n - 1.)), 0); vec2 e = mix(1. - f, f, o); float w = (e.x * e.y + .003) / (.02 + abs(q.a - z) / z); a += q.rgb * w; sum += w; } // of the four round it, those that lie as deep as this point
  a /= sum; return c + a / (1. + .8 * max(a.r, max(a.g, a.b))) * (1. - .55 * min(1., max(c.r, max(c.g, c.b)))); // what is bright already hides it
}
`,Z="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",E=4,J=`
uniform vec3 uHeadP, uHeadD; uniform float uHeadI, uHigh, uTime, uBeamK, uBeamW; varying vec2 vUv;
float sq(float x){ return x * x; }
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float drift(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = vec4(h31(i), h31(i + vec3(1., 0., 0.)), h31(i + vec3(0., 1., 0.)), h31(i + vec3(1., 1., 0.))), b = vec4(h31(i + vec3(0., 0., 1.)), h31(i + vec3(1., 0., 1.)), h31(i + vec3(0., 1., 1.)), h31(i + vec3(1.)));
  a = mix(a, b, f.z); a.xy = mix(a.xy, a.zw, f.y); return mix(a.x, a.y, f.x); }
void cut(float a, float b, inout float lo, inout float hi){ if (abs(b) < 1e-5) { if (a < 0.) hi = -1.; } else if (b > 0.) lo = max(lo, -a / b); else hi = min(hi, -a / b); } // keep where a + b t is not below nought
// one lamp. x, y: how far beside and above it. A dipped beam: bright just under the line of the lamp, soft over it, longer below. At the glass it is a hand wide and brightest; it opens from there, and thins out until nothing is left of it
float lamp(float x, float y, float z){ float a = x / (z + .3), e = y / (z + .3) + .012 - .03 * uHigh, s = e > 0. ? .05 + .035 * uHigh : .11;
  return (exp(-a * a / .035) * exp(-e * e / (s * s)) + .16 * exp(-a * a / .16) * exp(-e * e / .022)) * sq(smoothstep(46., 2., z)) / (.16 + .34 * z + .055 * z * z); }
// what one of them lights along the way. o, w: the eye and the way as the lamp sees them. shift: where in its step each look lies
float along(vec3 o, vec3 w, vec3 at, vec3 way, float far, float shift){
  float lo = .05, hi = min(far, 60.); cut(o.z, w.z, lo, hi); cut(.16 + .62 * o.z - o.x, .62 * w.z - w.x, lo, hi); cut(.16 + .62 * o.z + o.x, .62 * w.z + w.x, lo, hi); cut(.12 + .26 * o.z - o.y, .26 * w.z - w.y, lo, hi); cut(.12 + .36 * o.z + o.y, .36 * w.z + w.y, lo, hi);
  if (hi <= lo) return 0.;
  float mid = -dot(o, w), D = max(length(o + w * mid), .1), a0 = atan((lo - mid) / D), a1 = atan((hi - mid) / D), sum = 0.;
  for (int i = 0; i < ${E}; i++) { float t = D * tan(mix(a0, a1, (float(i) + shift) / ${E}.)), s = mid + t; vec3 q = o + w * s, p = at + way * s;
    float n = drift(p * vec3(.42, .75, .42) + vec3(uTime * .16, -uTime * .1, uTime * .11)); n = .35 + 1.3 * n * n * (1.6 - .6 * n);
    sum += lamp(q.x, q.y, q.z) * n * exp(-s * .012) * (t * t + D * D) / D; }
  return sum * (a1 - a0) / ${E}.;
}
void main(){
  float z = metres(vUv); vec3 at = uCamW[3].xyz, way = mat3(uCamW) * eyeAt(vUv); float far = length(way); way /= max(far, .01);
  vec3 r = normalize(vec3(-uHeadD.z, 0., uHeadD.x)), u = cross(r, uHeadD), v = at - uHeadP; vec3 o = vec3(dot(v, r), dot(v, u), dot(v, uHeadD)), w = vec3(dot(way, r), dot(way, u), dot(way, uHeadD)), b = vec3(uBeamW, 0., 0.);
  float lit = (along(o - b, w, at, way, far, .25) + along(o + b, w, at, way, far, .75)) * (1. - .74 * smoothstep(.93, .998, w.z)) * (1. - .93 * smoothstep(.1, .92, -w.z)); // whoever stands before the lamps and looks at the car (photo mode) looks through all of it: that laid milk over the whole front, and in the rain a white wall. A breath of it is left. Straight along the beam there would be thirty metres of it on top of each other, a white ball just where the driver looks
  gl_FragColor = vec4(vec3(1., .95, .86) * min(lit * .29 * uBeamK * uHeadI, 4.), z);
}`;function ve(e,a){let o=new A(1,1,{type:z,format:k,depthBuffer:!1,minFilter:x,magFilter:x}),{U:i,u:t}=e,u={value:0},l={value:.62},n=new g({vertexShader:Z,fragmentShader:a+J,depthTest:!1,depthWrite:!1,blending:B,uniforms:{tDepth:t.tDepth,uDots:t.uDots,uNearFar:t.uNearFar,uInvP:t.uInvP,uCamW:t.uCamW,uTick:t.uTick,uHeadP:i.uHeadP,uHeadD:i.uHeadD,uHeadI:i.uHeadI,uHigh:i.uHigh,uTime:i.uTime,uBeamK:u,uBeamW:l}});return{get texture(){return o.texture},materials:()=>[n],setSize(s,r){o.setSize(Math.max(1,Math.ceil(s/2)),Math.max(1,Math.ceil(r/2)))},render(s,r=!1){if(u.value=s*T.k,l.value=T.wide,!r&&u.value*i.uHeadI.value<.004){t.uFxBeam.value=0;return}e.draw(n,o)},dispose(){o.dispose(),n.dispose()}}}f();m();c();v();var X=(e,a,o)=>e+(a-e)*o,b={uAirS:{value:0},uFxFog:{value:0},uAirY:{value:0},uAirK:{value:new w(0,8,1,0)},uAirC:{value:new d(0,0,0)}},be=`
uniform float uFxFog, uAirY; uniform vec4 uAirK; uniform vec3 uAirC;
float gThin = 1.;  // a shader that says less than 1 before fogged() stays clearer than what stands round it: the road, which has to be read
float gMist = 0.; // how much of the mist lies between the lens and here, 0..1: airThick works it out, airTint and airLit use it
float airEdge(float h){ return log(1. + exp(clamp((uAirK.x - h) / uAirK.y, -30., 30.))); } // the mist above a height, in units of its softness: full underneath, thinning upwards. The sum of 1 / (1 + e^h), so the way through it is exact and needs no steps
float airThick(vec3 wp, vec3 v, float d){
  if (uFxFog <= 0.) return 1.;
  float a = cameraPosition.y, b = wp.y, few = gThin; if (uPass > .5 && uPass < 1.5) { a = 2. * uAirY - a; few *= .3; }   // the lens of the wet road's mirror hangs under the road: what it sees went through the air above it. A third of it there, or wet asphalt turns to milk
  float e = (b - a) / uAirK.y; if (abs(e) < .02) { e = .02; b = a + e * uAirK.y; }
  float m = (airEdge(a) - airEdge(b)) / e;                          // the mean along the line of sight, 0..1
  float D = d + 1.2 * max(0., uAirY - 4. - b); D *= D; m *= D / (D + 12000.) * few;   // it clears towards the car: what is near you stays as sharp as it was. Not down in a valley or on the water beside the road, that is where it lies
  #ifndef LEAN
    m *= .62 + .76 * vn(wp.xz * .011 + uTime * vec2(.021, .013));  // it lies in banks
  #endif
  gMist = clamp(m, 0., 1.);
  return mix(1., uAirK.z + uAirK.w * gMist, uFxFog);
}
// the haze takes the light of what stands in it: the mist that of the lamps and the sky, and all of it the sun when you look towards it
vec3 airTint(vec3 fc, vec3 dir, float d){
  if (uFxFog <= 0.) return fc;
  float s = max(0., dot(dir, uSunD));
  return fc + uFxFog * gMist * (uAirC + uSunC * (.1 * s + .3 * s * s * s * s));
}
/** how strongly the coloured light of the signs hangs in it: more in the mist, a little less above it */
float airLit(){ return mix(1., .8 + 3. * gMist, uFxFog); }
/** the painted sky has no metres. d: the way you look. The mist lies at its foot, so that the far roofs stand out of it as the near ones do */
vec3 airSky(vec3 c, vec3 d){
  if (uFxFog <= 0. || uAirK.w <= 0.) return c;
  bool wet = uPass > .5 && uPass < 1.5;                              // in the wet road: from above it, and a third, as in airThick
  float k = (uFogD * uAirK.w * .8 * min(airEdge(wet ? 2. * uAirY - cameraPosition.y : cameraPosition.y) * uAirK.y / max(d.y, .004), 2500.) + 3. * smoothstep(0., -.03, d.y)) * (wet ? .3 : 1.), s = max(0., dot(d, uSunD));
  return mix(c, uFog + uAirC + uSunC * (.1 * s + .3 * s * s * s * s), (1. - exp(-k * k - k * .35)) * uFxFog);
}
`,O={field:{over:2,soft:10},tokyo:{at:0,over:6,soft:6},kite:{at:0,over:8,soft:6},suzuka:{over:2.5,soft:4},pass:{over:-13,soft:9}},C={tokyo:{even:.8,more:5.5,light:"#606888",k:.19},midnight:{even:.8,more:5.5,light:"#4a78b8",k:.28},dusk:{even:.8,more:5,light:"#c07a78",k:.22},dawn:{even:.78,more:7,light:"#f0a878",k:.36},outrun:{even:.8,more:5.5,light:"#e0507a",k:.22}};Object.defineProperty(C,"lines",{value:{even:1,more:2,light:"#2c5a66",k:.05,lamp:.42}});var y=1,Y=-1;function ze({map:e,time:a,y:o,tunnel:i=!1,rain:t=!1,park:u=!1,dt:l=0,cut:n=0}){let s=O[e]||O.tokyo,r=C[a]||C.tokyo,h=b.uAirK.value;y+=((i?0:1)-y)*(n===Y?Math.min(1,l*3):1),Y=n,T.k=u?0:Math.max(1-y,t?1:e==="pass"?.36:e==="suzuka"?.22:r.lamp??.16),b.uAirY.value=o,b.uAirS.value=e==="pass"?1:0,h.set((s.at??o)+s.over,s.soft,X(1,r.even,y),r.more*y*(t?.5:1)*(u?.35:1)),b.uAirC.value.set(r.light).multiplyScalar(r.k*y)}var ke=`
vec3 airRays(vec2 uv, vec3 c){
  if (uFxRays <= 0.) return c;
  vec2 n = vec2(textureSize(tRays, 0)), p = uv * n - .5, b = floor(p), f = p - b; float z = metres(uv), sum = 0.; vec3 a = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = texelFetch(tRays, ivec2(clamp(b + o, vec2(0.), n - 1.)), 0); vec2 e = mix(1. - f, f, o); float w = (e.x * e.y + .003) / (.02 + abs(q.a - z) / z); a += q.rgb * w; sum += w; }
  a /= sum; float less = min(0., dot(a, vec3(.33)));                // what is taken away is taken from all colours alike: grey stays grey
  return c * max(.6, 1. + less * 1.7) + max(a, vec3(0.));
}
`,Q="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",L=16,ee=220,te=`
varying vec2 vUv;
float bay(vec2 p){ vec2 a = mod(p, 2.), b = mod(floor(p * .5), 2.); return ((mod(a.x * 2. + a.y * 3., 4.)) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
void main(){
  float z = metres(vUv); vec3 e = eyeAt(vUv), at = uCamW[3].xyz, way = mat3(uCamW) * e; float d = length(way); way /= max(d, .01);
  float s = max(0., dot(way, uSunD)), L = min(d, ${ee}.), j = bay(floor(gl_FragCoord.xy)), lit = 0., all = 0.;
  for (int i = 0; i < ${L}; i++) {
    float a = (float(i) + j) / ${L}.; vec3 p = at + way * (L * a * (.35 + .65 * a)); float ds = (.35 + 1.3 * a) * smoothstep(2., 14., L * a);  // closer steps near the lens, where a beam is wide
    float r = ds * (.55 + .9 / (1. + exp(clamp((p.y - uAirK.x) / (uAirK.y * 2.), -20., 20.))));                    // more of it down in the mist
    lit += r * sunSeenFast(p); all += r;
  }
  // and the shafts that fan out from the sun, between trees and houses and under gantries: how much open sky lies on the way from here to it in the picture
  vec3 q = uSunD * mat3(uCamW); float open = 0., of = .001, near = 0.;
  if (q.z < -.05) {
    vec2 to = (q.xy / -q.z - uInvP[3].xy) / vec2(uInvP[0][0], uInvP[1][1]) * .5 + .5 - vUv; float far = length(to * vec2(uDots.z / uDots.w, 1.)); to *= min(1., .5 / max(far, .001)); near = exp(-far * far * 2.2) * smoothstep(.05, .4, -q.z);
    for (int i = 0; i < 10; i++) { float a = (float(i) + j) * .1, g = 1. - .6 * a; vec2 u = vUv + to * a; if (abs(u.x - .5) < .5 && abs(u.y - .5) < .5) { open += g * step(2500., metres(u)); of += g; } }
  }
  float share = lit / max(all, .001), k = 1. - exp(-uFogD * L * 5. * all / ${L}.), s4 = s * s * s * s;
  gl_FragColor = vec4(share, k * (.12 + 1.1 * s4 + s4 * s4 * s4) * (.35 + .65 * smoothstep(-.09, .015, way.y)), open / of * near, z);   // less of it over the ground in front of you, that is the road, and SMOOTH leaves next to none of the shafts there
}`,ae=`
uniform highp sampler2D t; uniform vec3 uSunC; uniform float uFxRays, uAirS; uniform mat4 uInvP, uCamW;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(t, 0) - 1; vec4 me = texelFetch(t, p, 0); float z = me.a, sum = 0., R = float(top.x) * .1; vec3 a = vec3(0.); vec2 wide = vec2(0.);
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), top), 0); float w = 1. / (.08 + abs(q.a - z) / z); a.xy += q.rg * w; sum += w; a.z += q.b / 16.; }
  a.xy /= sum;                                                     // the shafts lie across the picture, near and far alike: all sixteen count the same, or their grain shows on a slope
  for (int i = 0; i < 16; i++) { float f = float(i), g = f * 2.39996; vec2 o = vec2(cos(g), sin(g)) * sqrt((f + .5) / 16.) * R; wide += texelFetch(t, clamp(p + ivec2(floor(o / 4.)) * 4 + ivec2(i & 3, i >> 2), ivec2(0), top), 0).rb; } // one of each of the sixteen starts, so this is smooth too
  wide /= 16.; vec2 n = (vec2(p) + .5) / vec2(top + 1) * 2. - 1.; float up = normalize(mat3(uCamW) * vec3(n * vec2(uInvP[0][0], uInvP[1][1]) + uInvP[3].xy, -1.)).y;
  // in front of a slope or a tree beside the road there are only a few metres of air, and a shaft on it stood there like smoke over a fire
  float cut = 2.4 * (a.r - wide.x) + .4 * (a.r - .85); if (cut > 0.) cut *= mix(1., smoothstep(50., 320., z), uAirS);   // along the mountain the sun that comes through a gap lay on the slope as a warm stripe
  float beam = (a.g * cut + 1.15 * (a.b - wide.y) * (.05 + .95 * smoothstep(-.03, .04, up)) * smoothstep(50., 320., z)) * (z > 1500. ? .6 : 1.); beam /= 1. + 1.6 * max(beam, 0.); // never so much that what stands behind it is gone, and less of it on the bare sky
  gl_FragColor = vec4(uSunC * uFxRays * beam, z); }`;function Ae(e,a){let o=()=>new A(1,1,{type:z,format:k,depthBuffer:!1,minFilter:x,magFilter:x}),i=o(),t=o(),u={vertexShader:Q,depthTest:!1,depthWrite:!1},l=!1,n=new g({...u,uniforms:{...e.U,...e.u},fragmentShader:a+te}),s=new g({...u,uniforms:{t:{value:i.texture},uSunC:e.U.uSunC,uFxRays:e.u.uFxRays,uAirS:b.uAirS,uInvP:e.u.uInvP,uCamW:e.u.uCamW},fragmentShader:ae});return{get texture(){return l?t.texture:null},materials:()=>[n,s],setSize(r,h){let p=Math.max(1,Math.ceil(r/4)),q=Math.max(1,Math.ceil(h/4));i.setSize(p,q),t.setSize(p,q),l=!1},render(r,h=!1){let p=e.U.uSunC.value;if(l=e.U.uFxSun.value>0&&Math.max(p.r,p.g,p.b)>.01,!l&&!h){e.u.uFxRays.value=0;return}e.draw(n,i),e.draw(s,t)},dispose(){for(let r of[i,t,n,s])r.dispose()}}}f();m();c();v();var oe=e=>Array.from({length:e},()=>new w(0,-1e4,0,1)),ie=e=>Array.from({length:e},()=>new d(0,0,0)),Pe={uGas:{value:new w(0,0,12,0)},uGasF:{value:new d(0,0,0)},uGasB:{value:new d(0,0,0)},uGasT:{value:new w(0,0,1e4,0)},uGasTc:{value:new d(0,0,0)},uGasP:{value:oe(3)},uGasPc:{value:ie(3)},uAirZ:{value:new w(0,0,0,0)},uAirMost:{value:0}},Ee=`
uniform vec4 uGas, uGasT, uGasP[3]; uniform vec3 uGasF, uGasB, uGasTc, uGasPc[3];
// the light of a lamp that falls into even haze along a line of sight of L metres. oo, ow, ww: from the lamp to the lens (o) and the way you look (w), multiplied with one another; r = how wide the lamp is. 1 = you look right into it from far away
float gasLamp(float oo, float ow, float ww, float r, float L){ float h = sqrt(max((ww * (oo + r * r) - ow * ow), 1e-3)), k = (atan((ww * L + ow) / h) - atan(ow / h)) * r / h * .3183; return k * k; }
vec3 gasBall(vec4 p, vec3 c, vec3 at, vec3 w, float L){ vec3 o = at - p.xyz; return c * gasLamp(dot(o, o), dot(o, w), 1., p.w, L); }
vec3 gas(vec2 uv, vec3 c){
  if (uGas.x <= 0.) return c;
  float z = deep(uv); vec4 q = uInvP * vec4(vec3(uv, z) * 2. - 1., 1.); vec3 at = uCamW[3].xyz, v = mat3(uCamW) * (q.xyz / q.w); float d = max(length(v), .01), L = z >= 1. ? 5000. : d; vec3 w = v / d;
  vec3 lit = uGasB * L / (L + 7.);                                   // no black is ever quite black, but for the machine under your hands
  // the tower: a tube that stands on end. Looked at from above it is a lamp on a map
  vec2 o = at.xz - uGasT.xy; float ow = dot(o, w.xz), ww = dot(w.xz, w.xz) + 1e-4, y = at.y + w.y * clamp(-ow / ww, 0., L);
  lit += uGasTc * gasLamp(dot(o, o), ow, ww, 60., L) * smoothstep(uGasT.z + 70., uGasT.z - 90., y) * (.35 + .65 * exp(-max(0., y - uGasT.w) / 110.));
  lit += gasBall(uGasP[0], uGasPc[0], at, w, L) + gasBall(uGasP[1], uGasPc[1], at, w, L) + gasBall(uGasP[2], uGasPc[2], at, w, L);
  // the mist far under a bridge: the sum of e^-height along the way, known exactly. Whatever goes down into it is gone, and from above it is one still surface
  float a = clamp((at.y - uGas.y) / uGas.z, -1., 14.), e = clamp(-w.y * L / uGas.z, -20., a + 1.), way = exp(-a) * (abs(e) < .02 ? L : L * (exp(e) - 1.) / e), t = exp(-min(uGas.w * way, 20.));
  return mix(c, mix(uGasF, c, t) + lit, uGas.x);
}
`,re=`
uniform vec4 uAirZ;
vec3 lightAir(float y){ y = max(y, 0.); return mix(mix(uFog, uFogTop, clamp(y * 3.2 + .1 - .1 * exp(-y * 30.), 0., 1.)), uAirZ.rgb, smoothstep(.24, .8, y)) + uFog * .34 * exp(-y / .045); }
`,Le=`${re}
// lightest at the horizon, nearly black overhead, and two level bands that stand still. In the field the dome of field/vast.js lies over it, with the same air
vec3 lightSky(vec3 d, float az){
  float y = d.y, a = abs(fract(az + .17) - .5), b = abs(fract(az + .62) - .5);
  return lightAir(y) + uFog * (.16 * exp(-sq((y - .139) / .012)) * smoothstep(.36, .25, a) + .13 * exp(-sq((y - .242) / .013)) * smoothstep(.30, .19, b)); }
`,D=e=>{let a=(e/255)**2.2,o=(a+Math.sqrt(a*a+.0128*a))/2,i=2.51-2.43*o,t=.03-.59*o;return(-t+Math.sqrt(t*t+.56*i*o))/(2*i)/1.15},Ce=(e,a=new d)=>a.setRGB(D(e[0]),D(e[1]),D(e[2]));export{U as a,_ as b,T as c,me as d,ce as e,ve as f,b as g,be as h,ze as i,ke as j,Ae as k,Pe as l,Ee as m,re as n,Le as o,Ce as p};
