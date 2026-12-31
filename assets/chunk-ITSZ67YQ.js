import{$ as W,K as D,L as z,O as C,U as P,Z as F,_ as M,ca as w,d as E,ia as q,p,w as g,x as b}from"./chunk-OHHTZ56T.js";import{e as m,g as c,i as v,k as d}from"./chunk-S74WAIYA.js";m();c();v();d();var B=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},$=new q(-1,1,1,-1,0,1),A=class extends M{constructor(){super(),this.setAttribute("position",new F([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new F([0,2,0,0,2,0],2))}},j=new A,I=class{constructor(i){this._mesh=new W(j,i)}dispose(){this._mesh.geometry.dispose()}render(i){i.render(this._mesh,$)}get material(){return this._mesh.material}set material(i){this._mesh.material=i}};m();c();v();d();var k={k:0,wide:.62},N=new C;function ue(e,i,r){let o=e.lamps.head,t=e.body;t.updateWorldMatrix(!0,!1);let u=0,l=0,n=0,s=0;for(let h of o)u+=h[0],l+=Math.abs(h[0]),n+=h[1],s+=h[2];let a=o.length||1;return i.set(e.bike?u/a:0,n/a,s/a).applyMatrix4(t.matrixWorld),r.set(0,0,-1).transformDirection(t.parent.matrixWorld),N.set(0,0,-1).transformDirection(t.matrixWorld),r.lerp(N,e.bike?.5:.35).normalize(),l/a}var le=`
vec3 airBeams(vec2 uv, vec3 c){
  if (uFxBeam <= 0.) return c;
  vec2 n = vec2(textureSize(tBeam, 0)), p = uv * n - .5, b = floor(p), f = p - b; float z = metres(uv), sum = 0.; vec3 a = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = texelFetch(tBeam, ivec2(clamp(b + o, vec2(0.), n - 1.)), 0); vec2 e = mix(1. - f, f, o); float w = (e.x * e.y + .003) / (.02 + abs(q.a - z) / z); a += q.rgb * w; sum += w; } // of the four round it, those that lie as deep as this point
  a /= sum; return c + a / (1. + .8 * max(a.r, max(a.g, a.b))) * (1. - .55 * min(1., max(c.r, max(c.g, c.b)))); // what is bright already hides it
}
`,V="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",T=4,J=`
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
  for (int i = 0; i < ${T}; i++) { float t = D * tan(mix(a0, a1, (float(i) + shift) / ${T}.)), s = mid + t; vec3 q = o + w * s, p = at + way * s;
    float n = drift(p * vec3(.42, .75, .42) + vec3(uTime * .16, -uTime * .1, uTime * .11)); n = .35 + 1.3 * n * n * (1.6 - .6 * n);
    sum += lamp(q.x, q.y, q.z) * n * exp(-s * .012) * (t * t + D * D) / D; }
  return sum * (a1 - a0) / ${T}.;
}
void main(){
  float z = metres(vUv); vec3 at = uCamW[3].xyz, way = mat3(uCamW) * eyeAt(vUv); float far = length(way); way /= max(far, .01);
  vec3 r = normalize(vec3(-uHeadD.z, 0., uHeadD.x)), u = cross(r, uHeadD), v = at - uHeadP; vec3 o = vec3(dot(v, r), dot(v, u), dot(v, uHeadD)), w = vec3(dot(way, r), dot(way, u), dot(way, uHeadD)), b = vec3(uBeamW, 0., 0.);
  float lit = (along(o - b, w, at, way, far, .25) + along(o + b, w, at, way, far, .75)) * (1. - .74 * smoothstep(.93, .998, w.z)) * (1. - .93 * smoothstep(.1, .92, -w.z)); // whoever stands before the lamps and looks at the car (photo mode) looks through all of it: that laid milk over the whole front, and in the rain a white wall. A breath of it is left. Straight along the beam there would be thirty metres of it on top of each other, a white ball just where the driver looks
  gl_FragColor = vec4(vec3(1., .95, .86) * min(lit * .29 * uBeamK * uHeadI, 4.), z);
}`;function he(e,i){let r=new z(1,1,{type:g,format:b,depthBuffer:!1,minFilter:p,magFilter:p}),{U:o,u:t}=e,u={value:0},l={value:.62},n=new w({vertexShader:V,fragmentShader:i+J,depthTest:!1,depthWrite:!1,blending:E,uniforms:{tDepth:t.tDepth,uDots:t.uDots,uNearFar:t.uNearFar,uInvP:t.uInvP,uCamW:t.uCamW,uTick:t.uTick,uHeadP:o.uHeadP,uHeadD:o.uHeadD,uHeadI:o.uHeadI,uHigh:o.uHigh,uTime:o.uTime,uBeamK:u,uBeamW:l}});return{get texture(){return r.texture},materials:()=>[n],setSize(s,a){r.setSize(Math.max(1,Math.ceil(s/2)),Math.max(1,Math.ceil(a/2)))},render(s,a=!1){if(u.value=s*k.k,l.value=k.wide,!a&&u.value*o.uHeadI.value<.004){t.uFxBeam.value=0;return}e.draw(n,r)},dispose(){r.dispose(),n.dispose()}}}m();c();v();d();var X=(e,i,r)=>e+(i-e)*r,y={uAirS:{value:0},uFxFog:{value:0},uAirY:{value:0},uAirK:{value:new D(0,8,1,0)},uAirC:{value:new P(0,0,0)}},xe=`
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
`,O={tokyo:{at:0,over:6,soft:6},kite:{at:0,over:8,soft:6},suzuka:{over:2.5,soft:4},pass:{over:-13,soft:9}},S={tokyo:{even:.8,more:5.5,light:"#606888",k:.19},midnight:{even:.8,more:5.5,light:"#4a78b8",k:.28},dusk:{even:.8,more:5,light:"#c07a78",k:.22},dawn:{even:.78,more:7,light:"#f0a878",k:.36},outrun:{even:.8,more:5.5,light:"#e0507a",k:.22}};Object.defineProperty(S,"lines",{value:{even:.8,more:7,light:"#2c5a66",k:.1}});var x=1,Y=-1;function we({map:e,time:i,y:r,tunnel:o=!1,rain:t=!1,park:u=!1,dt:l=0,cut:n=0}){let s=O[e]||O.tokyo,a=S[i]||S.tokyo,h=y.uAirK.value;x+=((o?0:1)-x)*(n===Y?Math.min(1,l*3):1),Y=n,k.k=u?0:Math.max(1-x,t?1:e==="pass"?.36:e==="suzuka"?.22:.16),y.uAirY.value=r,y.uAirS.value=e==="pass"?1:0,h.set((s.at??r)+s.over,s.soft,X(1,a.even,x),a.more*x*(t?.5:1)*(u?.35:1)),y.uAirC.value.set(a.light).multiplyScalar(a.k*x)}var ye=`
vec3 airRays(vec2 uv, vec3 c){
  if (uFxRays <= 0.) return c;
  vec2 n = vec2(textureSize(tRays, 0)), p = uv * n - .5, b = floor(p), f = p - b; float z = metres(uv), sum = 0.; vec3 a = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = texelFetch(tRays, ivec2(clamp(b + o, vec2(0.), n - 1.)), 0); vec2 e = mix(1. - f, f, o); float w = (e.x * e.y + .003) / (.02 + abs(q.a - z) / z); a += q.rgb * w; sum += w; }
  a /= sum; float less = min(0., dot(a, vec3(.33)));                // what is taken away is taken from all colours alike: grey stays grey
  return c * max(.6, 1. + less * 1.7) + max(a, vec3(0.));
}
`,Z="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",H=16,Q=220,ee=`
varying vec2 vUv;
float bay(vec2 p){ vec2 a = mod(p, 2.), b = mod(floor(p * .5), 2.); return ((mod(a.x * 2. + a.y * 3., 4.)) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
void main(){
  float z = metres(vUv); vec3 e = eyeAt(vUv), at = uCamW[3].xyz, way = mat3(uCamW) * e; float d = length(way); way /= max(d, .01);
  float s = max(0., dot(way, uSunD)), L = min(d, ${Q}.), j = bay(floor(gl_FragCoord.xy)), lit = 0., all = 0.;
  for (int i = 0; i < ${H}; i++) {
    float a = (float(i) + j) / ${H}.; vec3 p = at + way * (L * a * (.35 + .65 * a)); float ds = (.35 + 1.3 * a) * smoothstep(2., 14., L * a);  // closer steps near the lens, where a beam is wide
    float r = ds * (.55 + .9 / (1. + exp(clamp((p.y - uAirK.x) / (uAirK.y * 2.), -20., 20.))));                    // more of it down in the mist
    lit += r * sunSeenFast(p); all += r;
  }
  // and the shafts that fan out from the sun, between trees and houses and under gantries: how much open sky lies on the way from here to it in the picture
  vec3 q = uSunD * mat3(uCamW); float open = 0., of = .001, near = 0.;
  if (q.z < -.05) {
    vec2 to = (q.xy / -q.z - uInvP[3].xy) / vec2(uInvP[0][0], uInvP[1][1]) * .5 + .5 - vUv; float far = length(to * vec2(uDots.z / uDots.w, 1.)); to *= min(1., .5 / max(far, .001)); near = exp(-far * far * 2.2) * smoothstep(.05, .4, -q.z);
    for (int i = 0; i < 10; i++) { float a = (float(i) + j) * .1, g = 1. - .6 * a; vec2 u = vUv + to * a; if (abs(u.x - .5) < .5 && abs(u.y - .5) < .5) { open += g * step(2500., metres(u)); of += g; } }
  }
  float share = lit / max(all, .001), k = 1. - exp(-uFogD * L * 5. * all / ${H}.), s4 = s * s * s * s;
  gl_FragColor = vec4(share, k * (.12 + 1.1 * s4 + s4 * s4 * s4) * (.35 + .65 * smoothstep(-.09, .015, way.y)), open / of * near, z);   // less of it over the ground in front of you, that is the road, and SMOOTH leaves next to none of the shafts there
}`,te=`
uniform highp sampler2D t; uniform vec3 uSunC; uniform float uFxRays, uAirS; uniform mat4 uInvP, uCamW;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(t, 0) - 1; vec4 me = texelFetch(t, p, 0); float z = me.a, sum = 0., R = float(top.x) * .1; vec3 a = vec3(0.); vec2 wide = vec2(0.);
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), top), 0); float w = 1. / (.08 + abs(q.a - z) / z); a.xy += q.rg * w; sum += w; a.z += q.b / 16.; }
  a.xy /= sum;                                                     // the shafts lie across the picture, near and far alike: all sixteen count the same, or their grain shows on a slope
  for (int i = 0; i < 16; i++) { float f = float(i), g = f * 2.39996; vec2 o = vec2(cos(g), sin(g)) * sqrt((f + .5) / 16.) * R; wide += texelFetch(t, clamp(p + ivec2(floor(o / 4.)) * 4 + ivec2(i & 3, i >> 2), ivec2(0), top), 0).rb; } // one of each of the sixteen starts, so this is smooth too
  wide /= 16.; vec2 n = (vec2(p) + .5) / vec2(top + 1) * 2. - 1.; float up = normalize(mat3(uCamW) * vec3(n * vec2(uInvP[0][0], uInvP[1][1]) + uInvP[3].xy, -1.)).y;
  // in front of a slope or a tree beside the road there are only a few metres of air, and a shaft on it stood there like smoke over a fire
  float cut = 2.4 * (a.r - wide.x) + .4 * (a.r - .85); if (cut > 0.) cut *= mix(1., smoothstep(50., 320., z), uAirS);   // along the mountain the sun that comes through a gap lay on the slope as a warm stripe
  float beam = (a.g * cut + 1.15 * (a.b - wide.y) * (.05 + .95 * smoothstep(-.03, .04, up)) * smoothstep(50., 320., z)) * (z > 1500. ? .6 : 1.); beam /= 1. + 1.6 * max(beam, 0.); // never so much that what stands behind it is gone, and less of it on the bare sky
  gl_FragColor = vec4(uSunC * uFxRays * beam, z); }`;function ge(e,i){let r=()=>new z(1,1,{type:g,format:b,depthBuffer:!1,minFilter:p,magFilter:p}),o=r(),t=r(),u={vertexShader:Z,depthTest:!1,depthWrite:!1},l=!1,n=new w({...u,uniforms:{...e.U,...e.u},fragmentShader:i+ee}),s=new w({...u,uniforms:{t:{value:o.texture},uSunC:e.U.uSunC,uFxRays:e.u.uFxRays,uAirS:y.uAirS,uInvP:e.u.uInvP,uCamW:e.u.uCamW},fragmentShader:te});return{get texture(){return l?t.texture:null},materials:()=>[n,s],setSize(a,h){let f=Math.max(1,Math.ceil(a/4)),R=Math.max(1,Math.ceil(h/4));o.setSize(f,R),t.setSize(f,R),l=!1},render(a,h=!1){let f=e.U.uSunC.value;if(l=e.U.uFxSun.value>0&&Math.max(f.r,f.g,f.b)>.01,!l&&!h){e.u.uFxRays.value=0;return}e.draw(n,o),e.draw(s,t)},dispose(){for(let a of[o,t,n,s])a.dispose()}}}export{B as a,I as b,k as c,ue as d,le as e,he as f,y as g,xe as h,we as i,ye as j,ge as k};
