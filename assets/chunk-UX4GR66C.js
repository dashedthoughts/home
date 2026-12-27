import{J as R,K as z,T,Y as g,Z as C,_ as E,ba as y,ga as P,p as x,w as A,x as S}from"./chunk-NCLNC27H.js";import{e as c,g as v,i as d,k as p}from"./chunk-VLU3YOOV.js";c();v();d();p();var H=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},W=new P(-1,1,1,-1,0,1),w=class extends C{constructor(){super(),this.setAttribute("position",new g([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new g([0,2,0,0,2,0],2))}},Y=new w,K=class{constructor(t){this._mesh=new E(Y,t)}dispose(){this._mesh.geometry.dispose()}render(t){t.render(this._mesh,W)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}};c();v();d();p();var O=(e,t,o)=>e+(t-e)*o,b={uFxFog:{value:0},uAirY:{value:0},uAirK:{value:new R(0,8,1,0)},uAirC:{value:new T(0,0,0)}},te=`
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
`,M={tokyo:{at:0,over:6,soft:6},kite:{at:0,over:8,soft:6},suzuka:{over:2.5,soft:4},pass:{over:-13,soft:9}},D={tokyo:{even:.8,more:5.5,light:"#606888",k:.19},midnight:{even:.8,more:5.5,light:"#4a78b8",k:.28},dusk:{even:.8,more:5,light:"#c07a78",k:.22},dawn:{even:.78,more:7,light:"#f0a878",k:.36},outrun:{even:.8,more:5.5,light:"#e0507a",k:.22}},f=1,q=-1;function ae({map:e,time:t,y:o,tunnel:r=!1,rain:i=!1,park:m=!1,dt:n=0,cut:u=0}){let s=M[e]||M.tokyo,a=D[t]||D.tokyo,h=b.uAirK.value;f+=((r?0:1)-f)*(u===q?Math.min(1,n*3):1),q=u,b.uAirY.value=o,h.set((s.at??o)+s.over,s.soft,O(1,a.even,f),a.more*f*(i?.5:1)*(m?.35:1)),b.uAirC.value.set(a.light).multiplyScalar(a.k*f)}var oe=`
vec3 airRays(vec2 uv, vec3 c){
  if (uFxRays <= 0.) return c;
  vec2 n = vec2(textureSize(tRays, 0)), p = uv * n - .5, b = floor(p), f = p - b; float z = metres(uv), sum = 0.; vec3 a = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = texelFetch(tRays, ivec2(clamp(b + o, vec2(0.), n - 1.)), 0); vec2 e = mix(1. - f, f, o); float w = (e.x * e.y + .003) / (.02 + abs(q.a - z) / z); a += q.rgb * w; sum += w; }
  a /= sum; float less = min(0., dot(a, vec3(.33)));                // what is taken away is taken from all colours alike: grey stays grey
  return c * max(.6, 1. + less * 1.7) + max(a, vec3(0.));
}
`,N="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",F=16,B=220,$=`
varying vec2 vUv;
float bay(vec2 p){ vec2 a = mod(p, 2.), b = mod(floor(p * .5), 2.); return ((mod(a.x * 2. + a.y * 3., 4.)) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
void main(){
  float z = metres(vUv); vec3 e = eyeAt(vUv), at = uCamW[3].xyz, way = mat3(uCamW) * e; float d = length(way); way /= max(d, .01);
  float s = max(0., dot(way, uSunD)), L = min(d, ${B}.), j = bay(floor(gl_FragCoord.xy)), lit = 0., all = 0.;
  for (int i = 0; i < ${F}; i++) {
    float a = (float(i) + j) / ${F}.; vec3 p = at + way * (L * a * (.35 + .65 * a)); float ds = (.35 + 1.3 * a) * smoothstep(2., 14., L * a);  // closer steps near the lens, where a beam is wide
    float r = ds * (.55 + .9 / (1. + exp(clamp((p.y - uAirK.x) / (uAirK.y * 2.), -20., 20.))));                    // more of it down in the mist
    lit += r * sunSeenFast(p); all += r;
  }
  // and the shafts that fan out from the sun, between trees and houses and under gantries: how much open sky lies on the way from here to it in the picture
  vec3 q = uSunD * mat3(uCamW); float open = 0., of = .001, near = 0.;
  if (q.z < -.05) {
    vec2 to = (q.xy / -q.z - uInvP[3].xy) / vec2(uInvP[0][0], uInvP[1][1]) * .5 + .5 - vUv; float far = length(to * vec2(uDots.z / uDots.w, 1.)); to *= min(1., .5 / max(far, .001)); near = exp(-far * far * 2.2) * smoothstep(.05, .4, -q.z);
    for (int i = 0; i < 10; i++) { float a = (float(i) + j) * .1, g = 1. - .6 * a; vec2 u = vUv + to * a; if (abs(u.x - .5) < .5 && abs(u.y - .5) < .5) { open += g * step(2500., metres(u)); of += g; } }
  }
  float share = lit / max(all, .001), k = 1. - exp(-uFogD * L * 5. * all / ${F}.), s4 = s * s * s * s;
  gl_FragColor = vec4(share, k * (.12 + 1.1 * s4 + s4 * s4 * s4) * (.35 + .65 * smoothstep(-.09, .015, way.y)), open / of * near, z);   // less of it over the ground in front of you, that is the road, and SMOOTH leaves next to none of the shafts there
}`,j=`
uniform highp sampler2D t; uniform vec3 uSunC; uniform float uFxRays; uniform mat4 uInvP, uCamW;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(t, 0) - 1; vec4 me = texelFetch(t, p, 0); float z = me.a, sum = 0., R = float(top.x) * .1; vec3 a = vec3(0.); vec2 wide = vec2(0.);
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), top), 0); float w = 1. / (.08 + abs(q.a - z) / z); a.xy += q.rg * w; sum += w; a.z += q.b / 16.; }
  a.xy /= sum;                                                     // the shafts lie across the picture, near and far alike: all sixteen count the same, or their grain shows on a slope
  for (int i = 0; i < 16; i++) { float f = float(i), g = f * 2.39996; vec2 o = vec2(cos(g), sin(g)) * sqrt((f + .5) / 16.) * R; wide += texelFetch(t, clamp(p + ivec2(floor(o / 4.)) * 4 + ivec2(i & 3, i >> 2), ivec2(0), top), 0).rb; } // one of each of the sixteen starts, so this is smooth too
  wide /= 16.; vec2 n = (vec2(p) + .5) / vec2(top + 1) * 2. - 1.; float up = normalize(mat3(uCamW) * vec3(n * vec2(uInvP[0][0], uInvP[1][1]) + uInvP[3].xy, -1.)).y;
  // in front of a slope or a tree beside the road there are only a few metres of air, and a shaft on it stood there like smoke over a fire
  float beam = (a.g * (2.4 * (a.r - wide.x) + .4 * (a.r - .85)) + 1.15 * (a.b - wide.y) * (.05 + .95 * smoothstep(-.03, .04, up)) * smoothstep(50., 320., z)) * (z > 1500. ? .6 : 1.); beam /= 1. + 1.6 * max(beam, 0.); // never so much that what stands behind it is gone, and less of it on the bare sky
  gl_FragColor = vec4(uSunC * uFxRays * beam, z); }`;function se(e,t){let o=()=>new z(1,1,{type:A,format:S,depthBuffer:!1,minFilter:x,magFilter:x}),r=o(),i=o(),m={vertexShader:N,depthTest:!1,depthWrite:!1},n=!1,u=new y({...m,uniforms:{...e.U,...e.u},fragmentShader:t+$}),s=new y({...m,uniforms:{t:{value:r.texture},uSunC:e.U.uSunC,uFxRays:e.u.uFxRays,uInvP:e.u.uInvP,uCamW:e.u.uCamW},fragmentShader:j});return{get texture(){return n?i.texture:null},materials:()=>[u,s],setSize(a,h){let l=Math.max(1,Math.ceil(a/4)),k=Math.max(1,Math.ceil(h/4));r.setSize(l,k),i.setSize(l,k),n=!1},render(a,h=!1){let l=e.U.uSunC.value;if(n=e.U.uFxSun.value>0&&Math.max(l.r,l.g,l.b)>.01,!n&&!h){e.u.uFxRays.value=0;return}e.draw(u,r),e.draw(s,i)},dispose(){for(let a of[r,i,u,s])a.dispose()}}}export{H as a,K as b,b as c,te as d,ae as e,oe as f,se as g};
