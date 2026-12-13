import{c as Ba,d as Da,e as Va,f as Wa}from"./chunk-NZLWZZB3.js";import{a as Ia,b as Ge,c as Ca,d as na,e as Pa,f as K,g as Fa,h as sa,i as Xe,j as At,l as Ga}from"./chunk-NGSRMLUJ.js";import{$ as gt,A as wa,B as Ea,Ca as ft,Da as St,G as Ft,I as ga,J as Ma,K as ct,L as X,Ma as La,N as Et,S as Ke,T as xe,U as Ue,V as te,W as Ze,Y as ye,Z as Ra,a as ma,aa as za,b as pa,c as Je,ca as Ta,da as ot,ea as ba,f as xt,g as va,ga as Yt,h as yt,ha as ta,i as rt,ia as aa,j as wt,ja as Mt,k as Ht,ka as lt,na as Gt,oa,ra as ka,sa as Ha,ta as Rt,u as ea,ua as Sa,x as xa,y as ya,ya as Aa}from"./chunk-LYJMSZ4T.js";import{c as Se}from"./chunk-TMUNWG64.js";Se();Se();var Lt=1/60,Ua=2.4,lo=.2,Qt=[],Re={mx:0,my:1,swing:!1,dash:!1,zip:!1,dive:!1,yaw:0,pitch:0};function Bt(){return{t:0,plan:null,replanT:0,yaw:null,swing:!1,lastMode:-1,modeT:0,pressCool:0,zipCool:0,target:null,ring:-1,lastD:1e9,stuckT:0,magnet:null}}var fo=e=>{for(;e>Math.PI;)e-=2*Math.PI;for(;e<-Math.PI;)e+=2*Math.PI;return e};function uo(e,s,f,R,n,r,d){let p=R-e,b=n-s,y=r-f,u=p*p+b*b+y*y,c=u>1e-9?((d.x-e)*p+(d.y-s)*b+(d.z-f)*y)/u:0;return c=c<0?0:c>1?1:c,Math.hypot(e+p*c-d.x,s+b*c-d.y,f+y*c-d.z)}function Na(e,s,f,R){let n=s.x-e.x,r=s.z-e.z,d=s.y-e.y,p=Math.hypot(n,r);R.yaw=f,R.pitch=Math.atan2(d+2,Math.max(p,1))*.9;let b=e.vx*Math.cos(f)-e.vz*Math.sin(f);R.my=1,R.mx=Math.max(-1,Math.min(1,-b*.15))}function ho(e,s,f,R){let n=Object.assign({},e.S.pl),r=e.city,d=Math.atan2(-(f.x-n.x),-(f.z-n.z));Re.swing=n.prevSwing,Re.dash=!1,Re.zip=!1,Re.dive=!1,Re.guide=e.input.guide;let p=e.S.run?e.runs[e.S.run.idx].assist.magnet:44,b=0,y=s.hold,u=n.mode===K.SWING,c=1e9,A=0,_=0,E=!1,C=Math.ceil(Ua/Lt);for(let H=0;H<C;H++){Na(n,f,d,Re),Re.dash=s.dash&&!E,E=!0,Re.dive=b<(s.dive||0),n.mode===K.SWING?y!==null?(y-=Lt,Re.swing=y>0,Re.swing||(y=null)):(_-=Lt,Re.swing=_>0):n.mode===K.AIR?y!==null&&s.attach?Re.swing=!0:(Re.swing=n.vy<0&&n.airT>.3&&n.aim>=0,Re.swing&&(_=1.3)):n.mode===K.WALL?Re.swing=n.wallT>.3&&!Re.swing:n.mode===K.GROUND?Re.swing=!Re.swing:Re.swing=!1,y!==null&&!s.attach&&n.mode!==K.SWING&&(y=null),Qt.length=0;let G=n.x,V=n.y,J=n.z;Fa(r,n,Re,Lt,Qt,0),b+=Lt;for(let h=0;h<Qt.length;h++){let v=Qt[h].type;v==="bounce"?A+=40:v==="wall"?A+=4:v==="land"&&(A+=3)}n.y<12&&(A+=(12-n.y)*Lt*2);let k=uo(G,V,J,n.x,n.y,n.z,f);if(k<c&&(c=k),k<8)return A+b}let L=Math.hypot(f.x-n.x,f.y-n.y,f.z-n.z),P=A+Ua+6+Math.min(c,L)*.25+L*.35;return n.y<14&&(P+=(14-n.y)*1.5),P-=Math.hypot(n.vx,n.vz)*.12,P}var mo=[{attach:!1,hold:null},{attach:!0,hold:.5},{attach:!0,hold:.85},{attach:!0,hold:1.2},{attach:!0,hold:1.6},{attach:!0,hold:2.1},{attach:!1,hold:null,dive:.5},{attach:!1,hold:null,dash:!0}],po=[{hold:0},{hold:.2},{hold:.45},{hold:.8},{hold:1.2}];function _a(e,s,f,R,n){let r=s.S,d=r.pl,p=e.target;if(r.run&&!r.run.done&&(p=s.runs[r.run.idx].rings[r.run.next]),f.dash=!1,f.zip=!1,f.dive=!1,!p){f.mx=0,f.my=0,f.swing=!1;return}let b=n||e.magnet||(()=>{}),y=Math.hypot(p.x-d.x,p.y-d.y,p.z-d.z);if(y<e.lastD-1?(e.lastD=y,e.stuckT=0):e.stuckT+=R,e.stuckT>6&&!e.escape){let C=p.x-d.x,L=p.z-d.z,P=Math.hypot(C,L)||1;e.escSide=-(e.escSide||1),e.escape={x:d.x-C/P*40+-L/P*40*e.escSide,y:d.y+25,z:d.z-L/P*40+C/P*40*e.escSide,until:e.t+2.2},e.stuckT=0,e.lastD=1e9,e.plan=null}e.escape&&(e.t>e.escape.until?(e.escape=null,e.plan=null):p=e.escape),e.t+=R,e.modeT+=R,e.replanT-=R,e.pressCool-=R,e.zipCool-=R,d.mode!==e.lastMode&&(e.lastMode=d.mode,e.modeT=0,e.replanT=0);let u=r.run?r.run.next:e.target;e.ring!==u&&(e.ring=u,e.replanT=0,e.plan=null,e.lastD=1e9,e.stuckT=0,e.escape=null);let c=Math.atan2(-(p.x-d.x),-(p.z-d.z));e.yaw===null&&(e.yaw=c),e.yaw+=fo(c-e.yaw)*Math.min(1,R*6),Na(d,p,e.yaw,f);let A=p.y-d.y,_=Math.hypot(p.x-d.x,p.z-d.z),E=e.swing;switch(d.mode){case K.GROUND:E=e.modeT>.1&&!e.swing;break;case K.WALL:E=e.modeT>(d.wallUp?.55:.3)&&!e.swing;break;case K.ZIP:E=!1;break;case K.AIR:case K.SWING:{if(e.replanT<=0||!e.plan){e.replanT=lo;let L=d.mode===K.SWING?po:mo,P=null,H=1e9;for(let G of L){if(G.attach&&d.aim<0||G.dash&&d.dash<1)continue;let V=d.mode===K.SWING?{attach:!1,hold:G.hold}:G,J=ho(s,V,p,b);J<H&&(H=J,P=G)}e.plan=P?{...P,start:e.t}:null}let C=e.plan;d.mode===K.SWING?E=(C&&C.hold!==void 0&&C.hold!==null?C.hold-(e.t-C.start):1)>0&&d.lineT<2.6:(E=!!(C&&C.attach)&&d.aim>=0,C&&C.dash&&e.t-C.start<R*1.5&&(f.dash=!0),C&&C.dive&&(f.dive=e.t-C.start<C.dive),E&&!e.swing&&e.pressCool>0&&(E=!1),E&&(e.plan={attach:!1,hold:C.hold,start:e.t,fromAttach:!0})),!E&&e.swing&&(e.pressCool=.1),d.mode===K.AIR&&A>25&&_<120&&d.zipAim>=0&&e.zipCool<=0&&s.city.perches[d.zipAim*4+1]<p.y+12&&(f.zip=!0,e.zipCool=1.5);break}default:}e.swing=E,f.swing=E}Se();var Oa=e=>{for(;e>Math.PI;)e-=2*Math.PI;for(;e<-Math.PI;)e+=2*Math.PI;return e};function qa(e,s,f,R){let n=Math.hypot(s.vx,s.vz);if(s.mode===K.WALL)return;let r=null,d=0;if(n>6&&(r=Math.atan2(-s.vx,-s.vz),d=.5+n*.035),R){let b=R.x-s.x,y=R.z-s.z,u=Math.hypot(b,y),c=Math.atan2(-b,-y);if(r===null)r=c,d=1.2;else if(u>8){let A=Oa(c-r);r+=Math.abs(A)<2?A*.65:Math.sign(A)*1}}r!==null&&(e.yaw+=Oa(r-e.yaw)*Math.min(1,f*d));let p=-.14-Math.max(-.3,Math.min(.3,s.vy*.006));if(R){let b=Math.hypot(R.x-s.x,R.z-s.z);b<90&&(p=p*.5+.5*Math.max(-.5,Math.min(.25,Math.atan2(R.y-s.y-1,Math.max(b,1)))))}(n>6||R)&&(e.pitch+=(p-e.pitch)*Math.min(1,f*1.2))}Se();Se();var $t=e=>{let s=parseInt(e.replace("#",""),16);return new X((s>>16&255)/255,(s>>8&255)/255,(s&255)/255)},ja={ink:"#140a2a",paper:"#f4ecd8",night:"#1a1038",fog:"#3a1d5c",fogFar:"#5a2470",magenta:"#ff2bd6",cyan:"#18e7ff",yellow:"#ffe14a",orange:"#ff7a3d",red:"#ff3355",sun:new X(-.45,.72,.53).normalize()};var Ka=232,Ee={uTime:{value:0},uDot:{value:6},uRes:{value:new Ft(1,1)},uFogC:{value:$t(ja.fog)},uFogD:{value:.0024},uSun:{value:ja.sun.clone()},uFlicker:{value:1},uCamPos:{value:new X}},nt=`
uniform float uTime; uniform float uDot; uniform vec2 uRes; uniform vec3 uFogC; uniform float uFogD; uniform vec3 uSun; uniform float uFlicker; uniform vec3 uCamPos;
float hash11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// Ben-Day dots: screen-space grid at 45 degrees; coverage 0..1
float halftone(vec2 fc, float cov, float cell) {
  vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / cell;
  vec2 f = fract(p) - 0.5;
  float d = length(f);
  float r = sqrt(clamp(cov, 0.0, 1.0)) * 0.66;
  float aa = 0.75 / cell;
  return 1.0 - smoothstep(r - aa, r + aa, d);
}
// three cel bands for a light term
float cel(float ndl) { return ndl > 0.42 ? 1.0 : ndl > -0.08 ? 0.66 : 0.42; }
vec3 fogIt(vec3 c, float dist) { float f = 1.0 - exp(-dist * uFogD); return mix(c, uFogC, clamp(f, 0.0, 0.92)); }
`;function Za(){return new ye({uniforms:{...Ee},vertexShader:`
      attribute float aId; attribute float aTone; attribute float aSeed; attribute float aLit;
      varying vec3 vW; varying vec3 vN; varying float vId; varying float vTone; varying float vSeed; varying float vLit;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vId = aId; vTone = aTone; vSeed = aSeed; vLit = aLit;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,fragmentShader:`
      ${nt}
      varying vec3 vW; varying vec3 vN; varying float vId; varying float vTone; varying float vSeed; varying float vLit;
      vec3 tone(float t) {
        if (t < 0.5) return vec3(0.27, 0.20, 0.50);
        if (t < 1.5) return vec3(0.18, 0.25, 0.48);
        if (t < 2.5) return vec3(0.33, 0.20, 0.42);
        if (t < 3.5) return vec3(0.20, 0.31, 0.42);
        if (t < 4.5) return vec3(0.38, 0.25, 0.52);
        if (t < 5.5) return vec3(0.24, 0.21, 0.38);
        if (t < 6.5) return vec3(0.42, 0.40, 0.48); // concrete (viaduct, walkway)
        if (t < 7.5) return vec3(0.62, 0.10, 0.16); // shrine vermilion
        return vec3(0.10, 0.09, 0.14);              // dark steel
      }
      void main() {
        vec3 n = normalize(vN);
        vec3 base = tone(vTone);
        float ndl = dot(n, uSun);
        float band = cel(ndl);
        vec3 col = base * (0.5 + 0.8 * band);
        // moonlight tint on lit faces, cold in shadow
        col *= band > 0.9 ? vec3(1.08, 1.0, 1.04) : vec3(0.82, 0.88, 1.14);
        float dist = length(vW - uCamPos);
        bool vertical = abs(n.y) < 0.5;
        float side = hash11(vSeed * 7.0 + n.x * 3.0 + n.z * 5.0);
        if (vertical) {
          // neon spill from the street on the lower floors
          vec3 neon = side < 0.5 ? vec3(1.0, 0.17, 0.84) : vec3(0.1, 0.9, 1.0);
          col += neon * 0.38 * exp(-vW.y / 16.0) * (0.6 + 0.4 * band);
        } else if (n.y > 0.5) {
          // roofs: flat, with a faint slab grid so scale reads when you land
          col = base * 0.6 + vec3(0.04, 0.03, 0.08);
          vec2 g = abs(fract(vW.xz / 3.0) - 0.5);
          col *= 1.0 - 0.12 * step(0.46, max(g.x, g.y)) * (1.0 - smoothstep(30.0, 80.0, dist));
        }
        // Ben-Day dots in the shadow bands (wall only; lit glass is light, it doesn't take ink)
        float cov = band > 0.9 ? 0.0 : band > 0.6 ? 0.2 : 0.48;
        if (cov > 0.0) col = mix(col, col * 0.42, halftone(gl_FragCoord.xy, cov, uDot));
        // windows, composited over the printed wall
        if (vertical && vLit > 0.0) {
          float u = abs(n.x) > 0.5 ? vW.z : vW.x;
          vec2 cell = vec2(u / 3.0, vW.y / 3.8);
          vec2 id = floor(cell), f = fract(cell);
          float row = hash21(vec2(id.y, vSeed));
          float rate = vLit * (0.3 + 0.7 * row * row);
          float h = hash21(id + vSeed * 13.1);
          float lit = step(h, rate);
          float pick = hash21(id.yx + vSeed);
          vec3 wc = pick < 0.72 ? vec3(1.0, 0.84, 0.56) : pick < 0.97 ? vec3(0.78, 0.92, 1.0) : vec3(1.0, 0.55, 0.85);
          vec3 glass = col * 0.55 + vec3(0.03, 0.04, 0.1);
          float win = step(0.18, f.x) * step(f.x, 0.82) * step(0.3, f.y) * step(f.y, 0.82);
          // close up: frames, a spandrel band per floor, blinds and a ceiling glow inside lit rooms
          float px = max(fwidth(cell.x), fwidth(cell.y));
          float closeK = 1.0 - smoothstep(0.012, 0.05, px);
          float frame = win * (1.0 - step(0.2, f.x) * step(f.x, 0.8) * step(0.32, f.y) * step(f.y, 0.8));
          float band = step(0.9, f.y) + step(f.y, 0.06);
          float blinds = step(0.55, fract(f.y * 14.0)) * step(0.5, hash21(id * 1.7 + vSeed));
          vec3 room = wc * (0.82 + 0.3 * smoothstep(0.3, 0.82, f.y)) * (1.0 - 0.18 * blinds * closeK);
          vec3 wall = col * (1.0 - 0.18 * band * closeK);
          vec3 near = mix(wall, mix(glass, room, lit), win);
          near = mix(near, col * 0.35, frame * closeK);
          // far away: average the pattern instead of letting it shimmer
          float far = smoothstep(0.1, 0.28, px);
          vec3 avg = mix(col, mix(glass, wc, rate * 0.75), 0.4);
          col = mix(near, avg, far);
        }
        col = fogIt(col, dist);
        gl_FragColor = vec4(col, vId);
      }`})}function Xa(e){return new ye({uniforms:{...Ee,uMap:{value:e}},side:Je,vertexShader:`
      attribute float aId; attribute vec4 aUv; attribute float aSeed;
      varying vec2 vUv; varying vec4 vCell; varying float vId; varying float vSeed; varying vec3 vW;
      void main() {
        vUv = uv; vCell = aUv; vId = aId; vSeed = aSeed;
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,fragmentShader:`
      ${nt}
      uniform sampler2D uMap;
      varying vec2 vUv; varying vec4 vCell; varying float vId; varying float vSeed; varying vec3 vW;
      void main() {
        // both faces of a blade sign read the right way round
        vec2 u = vec2(gl_FrontFacing ? vUv.x : 1.0 - vUv.x, vUv.y);
        vec4 t = texture2D(uMap, vCell.xy + u * vCell.zw);
        // the odd tube buzzes (steps, not strobes: never a flash)
        float fl = 1.0 - uFlicker * 0.35 * step(0.985, hash11(floor(uTime * 9.0) + vSeed * 31.0)) * step(0.7, hash11(vSeed));
        vec3 c = t.rgb * fl;
        c = fogIt(c, length(vW - uCamPos) * 0.6);
        gl_FragColor = vec4(c, vId);
      }`})}function Ya(e){return new ye({uniforms:{...Ee,uMap:{value:e}},vertexShader:`
      attribute float aId; attribute float aSeed;
      varying vec2 vUv; varying float vId; varying float vSeed; varying vec3 vW;
      void main() { vUv = uv; vId = aId; vSeed = aSeed; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`
      ${nt}
      uniform sampler2D uMap;
      varying vec2 vUv; varying float vId; varying float vSeed; varying vec3 vW;
      void main() {
        float t = uTime * 0.25 + vSeed * 7.0;
        float k = floor(t), f = fract(t);
        float a = mod(k + floor(vSeed * 8.0), 8.0), b = mod(a + 1.0, 8.0);
        vec2 cellA = vec2(mod(a, 4.0), floor(a / 4.0)) * vec2(0.25, 0.5);
        vec2 cellB = vec2(mod(b, 4.0), floor(b / 4.0)) * vec2(0.25, 0.5);
        float wipe = smoothstep(0.86, 1.0, f);
        float useB = step(vUv.x, wipe);
        vec2 uv = vUv * vec2(0.25, 0.5);
        vec3 c = mix(texture2D(uMap, cellA + uv).rgb, texture2D(uMap, cellB + uv).rgb, useB);
        c *= 0.86 + 0.14 * step(0.5, fract(vUv.y * 60.0)); // scanlines
        c = fogIt(c * 1.05, length(vW - uCamPos) * 0.6);
        gl_FragColor = vec4(c, vId);
      }`})}function Qa(e){let s=e.sx.slice(),f=e.sz.slice(),R=e.wx.slice(),n=e.wz.slice();return new ye({uniforms:{...Ee,uSX:{value:s},uSZ:{value:f},uWX:{value:R},uWZ:{value:n},uPark:{value:new ga(e.park.x0,e.park.z0,e.park.x1,e.park.z1)}},vertexShader:"varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",fragmentShader:`
      ${nt}
      uniform float uSX[7]; uniform float uSZ[7]; uniform float uWX[7]; uniform float uWZ[7]; uniform vec4 uPark;
      varying vec3 vW;
      void main() {
        vec2 p = vW.xz;
        float dist = length(vW - uCamPos);
        vec3 side = vec3(0.16, 0.13, 0.24); // sidewalk / plaza
        vec3 asphalt = vec3(0.08, 0.07, 0.13);
        vec3 col = side;
        float onRoad = 0.0;
        vec3 mark = vec3(0.0);
        float kerb = 0.0;
        for (int i = 0; i < 7; i++) {
          float dx = abs(p.x - uSX[i]), dz = abs(p.y - uSZ[i]);
          float hx = uWX[i] * 0.5 - 3.0, hz = uWZ[i] * 0.5 - 3.0;
          kerb = max(kerb, (1.0 - step(0.35, abs(dx - hx))) + (1.0 - step(0.35, abs(dz - hz))));
          if (dx < hx) {
            onRoad = 1.0;
            // centre double line + lane dashes
            float cl = step(abs(dx - 0.35), 0.12);
            float lane = step(abs(dx - hx * 0.5), 0.1) * step(0.5, fract(p.y / 9.0));
            mark = max(mark, vec3(1.0, 0.82, 0.3) * cl + vec3(0.8) * lane);
          }
          if (dz < hz) {
            onRoad = 1.0;
            float cl = step(abs(dz - 0.35), 0.12);
            float lane = step(abs(dz - hz * 0.5), 0.1) * step(0.5, fract(p.x / 9.0));
            mark = max(mark, vec3(1.0, 0.82, 0.3) * cl + vec3(0.8) * lane);
          }
        }
        // zebra crossings at the edges of the nearest intersection
        int bi = 0, bj = 0; float bx = 1e9, bz = 1e9;
        for (int i = 0; i < 7; i++) { float dx = abs(p.x - uSX[i]); if (dx < bx) { bx = dx; bi = i; } float dz = abs(p.y - uSZ[i]); if (dz < bz) { bz = dz; bj = i; } }
        float hx = 0.0, hz = 0.0;
        for (int i = 0; i < 7; i++) { if (i == bi) hx = uWX[i] * 0.5 - 3.0; if (i == bj) hz = uWZ[i] * 0.5 - 3.0; }
        if (bx < hx && bz > hz && bz < hz + 4.0) mark = max(mark, vec3(0.85) * step(0.5, fract(p.x / 1.6)));
        if (bz < hz && bx > hx && bx < hx + 4.0) mark = max(mark, vec3(0.85) * step(0.5, fract(p.y / 1.6)));
        if (bx < hx && bz < hz) mark = vec3(0.0); // the box itself stays clear
        // close up the street has a surface: asphalt grain, paving joints on the pavement, a kerb line
        float nearK = 1.0 - smoothstep(25.0, 90.0, dist);
        float grain = hash21(floor(p * 3.0)) * 0.5 + hash21(floor(p * 0.7)) * 0.5;
        vec3 asph = asphalt * (0.8 + 0.45 * grain * nearK) + vec3(0.02, 0.015, 0.04) * step(0.93, hash21(floor(p * 0.5))) * nearK;
        vec2 tile = abs(fract(p / 1.5) - 0.5);
        vec3 pave = side * (1.0 - 0.22 * step(0.45, max(tile.x, tile.y)) * nearK) * (0.92 + 0.16 * grain * nearK);
        col = mix(pave, asph, onRoad);
        // park
        if (p.x > uPark.x && p.x < uPark.z && p.y > uPark.y && p.y < uPark.w) {
          col = vec3(0.07, 0.17, 0.15);
          float path = step(abs(p.x - (uPark.x + uPark.z) * 0.5), 3.0);
          col = mix(col, vec3(0.32, 0.27, 0.22), path);
        }
        // street-lamp pools along the kerbs
        float pool = 0.0;
        for (int i = 0; i < 7; i++) {
          float dx = abs(abs(p.x - uSX[i]) - (uWX[i] * 0.5 - 2.0));
          float dz = abs(abs(p.y - uSZ[i]) - (uWZ[i] * 0.5 - 2.0));
          pool = max(pool, (1.0 - smoothstep(0.0, 6.0, length(vec2(dx, mod(p.y, 24.0) - 12.0)))));
          pool = max(pool, (1.0 - smoothstep(0.0, 6.0, length(vec2(dz, mod(p.x, 24.0) - 12.0)))));
        }
        col += vec3(1.0, 0.55, 0.3) * pool * 0.22;
        col = mix(col, vec3(0.42, 0.36, 0.52), clamp(kerb, 0.0, 1.0) * 0.6 * (1.0 - smoothstep(40.0, 160.0, dist)));
        float far = smoothstep(80.0, 220.0, dist);
        col = mix(col + mark * 0.85, col + mark * 0.2, far);
        col = mix(col, col * 0.5, halftone(gl_FragCoord.xy, 0.3 * (1.0 - pool), uDot));
        col = fogIt(col, dist);
        gl_FragColor = vec4(col, 1.0 / 255.0);
      }`})}function $a(){return new ye({uniforms:{...Ee,uMoon:{value:new X(-.5,.42,-.76).normalize()}},side:pa,depthWrite:!1,vertexShader:"varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }",fragmentShader:`
      ${nt}
      uniform vec3 uMoon;
      varying vec3 vD;
      void main() {
        vec3 d = normalize(vD);
        float h = d.y;
        vec3 zen = vec3(0.07, 0.04, 0.17), mid = vec3(0.2, 0.08, 0.38), hor = vec3(0.74, 0.17, 0.5), glow = vec3(1.0, 0.45, 0.45);
        vec3 c = mix(hor, mid, smoothstep(0.02, 0.28, h));
        c = mix(c, zen, smoothstep(0.25, 0.75, h));
        c = mix(glow, c, smoothstep(-0.04, 0.06, h));
        // dots: a magenta plate over the upper sky, denser toward the top
        float cov = smoothstep(0.05, 0.6, h) * 0.45;
        c = mix(c, c * 0.55 + vec3(0.12, 0.0, 0.12), halftone(gl_FragCoord.xy, cov, uDot * 1.3));
        // stars
        vec2 sp = vec2(atan(d.z, d.x) * 120.0, h * 120.0);
        float st = step(0.996, hash21(floor(sp))) * smoothstep(0.15, 0.4, h);
        c += vec3(0.9, 0.85, 1.0) * st * 0.7;
        // moon
        float m = dot(d, uMoon);
        float r = 0.9975;
        if (m > r - 0.0006) {
          vec3 mc = vec3(1.0, 0.94, 0.78);
          // shaded side in dots
          vec3 t = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)));
          float side = dot(d - uMoon * m, t) * 400.0;
          mc = mix(mc, mc * 0.7, halftone(gl_FragCoord.xy, smoothstep(-0.2, 1.2, side) * 0.6, uDot * 0.8));
          c = m > r ? mc : vec3(0.08, 0.04, 0.16);
        }
        // a halo around the moon
        c += vec3(0.5, 0.3, 0.5) * smoothstep(0.97, 0.997, m) * 0.25;
        gl_FragColor = vec4(c, 0.0);
      }`})}function ia(e,s,f=0){return new ye({uniforms:{...Ee,uColor:{value:$t(e)},uId:{value:s/255},uEm:{value:f},uGhost:{value:0}},vertexShader:"varying vec3 vN; varying vec3 vV; void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",fragmentShader:`
      ${nt}
      uniform vec3 uColor; uniform float uId; uniform float uEm;
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec3 n = normalize(vN);
        vec3 L = normalize(vec3(-0.55, 0.65, 0.5)); // view space: from upper left of the camera
        float band = cel(dot(n, L));
        vec3 c = uColor * (0.5 + 0.6 * band);
        // rim: a hard magenta kicker from the city behind
        float rim = 1.0 - max(dot(n, normalize(vV)), 0.0);
        c = mix(c, vec3(1.0, 0.35, 0.85), step(0.66, rim) * 0.45 * (1.0 - uEm));
        // a thin cream rim on the silhouette keeps the courier readable against dark walls
        c = mix(c, vec3(1.0, 0.96, 0.86), step(0.86, rim) * 0.8 * (1.0 - uEm));
        float cov = band > 0.9 ? 0.0 : band > 0.6 ? 0.2 : 0.45;
        c = mix(c, c * 0.45, halftone(gl_FragCoord.xy, cov, uDot * 0.8) * (1.0 - uEm));
        c = mix(c, uColor * 1.15, uEm);
        gl_FragColor = vec4(c, uId);
      }`})}function Ja(){return new ye({uniforms:{...Ee},transparent:!0,depthWrite:!1,blending:xt,blendSrc:wt,blendDst:Ht,blendSrcAlpha:yt,blendDstAlpha:rt,vertexShader:"varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
      ${nt}
      varying vec3 vN;
      void main() {
        float f = 0.25 + 0.35 * pow(1.0 - abs(normalize(vN).z), 2.0);
        float dots = halftone(gl_FragCoord.xy, 0.6, uDot * 0.7);
        gl_FragColor = vec4(vec3(0.5, 0.95, 1.0), f * (0.35 + 0.65 * dots));
      }`})}function It(e={}){return{transparent:!0,depthWrite:!1,blending:xt,blendEquation:va,blendSrc:wt,blendDst:rt,blendSrcAlpha:yt,blendDstAlpha:rt,...e}}function Jt(e={}){return{transparent:!0,depthWrite:!1,blending:xt,blendSrc:wt,blendDst:Ht,blendSrcAlpha:yt,blendDstAlpha:rt,...e}}function Ye(e,s,f={}){return new ye({uniforms:{...Ee,uColor:{value:$t(e)},uId:{value:s/255},uGlow:{value:f.glow||0}},side:f.side||ma,vertexShader:`
      varying vec3 vN; varying vec3 vW; varying float vInst;
      void main() {
        vInst = 0.0;
        #ifdef USE_INSTANCING
        vInst = float(gl_InstanceID);
        #endif
        vec3 p = position;
        #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
        vec4 w = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        #endif
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,fragmentShader:`
      ${nt}
      uniform vec3 uColor; uniform float uId; uniform float uGlow;
      varying vec3 vN; varying vec3 vW; varying float vInst;
      void main() {
        float band = cel(dot(normalize(vN), uSun));
        vec3 c = uColor * (0.55 + 0.6 * band);
        float cov = band > 0.9 ? 0.0 : band > 0.6 ? 0.2 : 0.45;
        c = mix(c, c * 0.45, halftone(gl_FragCoord.xy, cov, uDot) * (1.0 - uGlow));
        c = mix(c, uColor * 1.2, uGlow);
        c = fogIt(c, length(vW - uCamPos) * (1.0 - uGlow * 0.7));
        // instances get their own ID so neighbours are inked apart
        gl_FragColor = vec4(c, uId + mod(floor(vInst + 0.5), 13.0) / 255.0);
      }`})}function vo(){let e=[],s=[],f=[],R=[],n=[],r=[],d=[],p=0;function b(c,A,_,E,C,L,P,H,G){for(let V of[c,A,_,E])e.push(V[0],V[1],V[2]),s.push(C[0],C[1],C[2]),f.push(L),R.push(P),n.push(H),r.push(G);d.push(p,p+1,p+2,p,p+2,p+3),p+=4}function y(c,A,_,E,C,L,P,H,G,V,J=!1){let k=h=>(1+(V*7+h*3)%229)/255;b([c,A,L],[c,C,L],[c,C,_],[c,A,_],[-1,0,0],k(0),P,H,G),b([E,A,_],[E,C,_],[E,C,L],[E,A,L],[1,0,0],k(1),P,H,G),b([c,A,_],[c,C,_],[E,C,_],[E,A,_],[0,0,-1],k(2),P,H,G),b([E,A,L],[E,C,L],[c,C,L],[c,A,L],[0,0,1],k(3),P,H,G),b([c,C,_],[c,C,L],[E,C,L],[E,C,_],[0,1,0],k(4),P,H,G),J&&b([c,A,_],[E,A,_],[E,A,L],[c,A,L],[0,-1,0],k(5),P,H,G)}function u(){let c=new Ue;return c.setAttribute("position",new xe(e,3)),c.setAttribute("normal",new xe(s,3)),c.setAttribute("aId",new xe(f,1)),c.setAttribute("aTone",new xe(R,1)),c.setAttribute("aSeed",new xe(n,1)),c.setAttribute("aLit",new xe(r,1)),c.setIndex(d),c.computeBoundingSphere(),c}return{box:y,quad:b,build:u,count:()=>p}}function eo(e,s,f={}){let R=[],n=h=>(R.push(h),h),r=Ia(e.seed*3+1),d=new ot;s.add(d);let p=vo(),b=h=>h.kind===Ge.TOWER?.35+.45*(h.bid*.618%1):h.kind===Ge.PODIUM?.55:0;for(let h of e.boxes){let v=h.tone;h.kind===Ge.VIADUCT||h.kind===Ge.PILLAR||h.kind===Ge.WALKWAY?v=6:h.kind===Ge.TORII?v=7:h.kind===Ge.SHRINE||h.kind===Ge.BOARD?v=8:h.kind===Ge.CROWN&&(v=(h.tone+2)%6),p.box(h.x0,h.y0,h.z0,h.x1,h.y1,h.z1,v,(h.bid+1)*.137,b(h),h.i,h.kind===Ge.VIADUCT||h.kind===Ge.WALKWAY||h.kind===Ge.BOARD)}for(let h of e.towers){let v=e.boxes.filter(w=>w.bid===h.bid&&Math.abs(w.y1-h.top)<.01&&w.kind===Ge.TOWER)[0];if(!v)continue;let Z=v.x1-v.x0,I=v.z1-v.z0,S=1+Math.floor(r()*3);for(let w=0;w<S;w++){let a=2+r()*5,O=2+r()*5,i=1.5+r()*2.5,Y=v.x0+2+r()*Math.max(.1,Z-4-a),D=v.z0+2+r()*Math.max(.1,I-4-O);p.box(Y,v.y1,D,Y+a,v.y1+i,D+O,8,.5,0,900+w+h.bid*3)}let g=1.1,M=.5;p.box(v.x0,v.y1,v.z0,v.x1,v.y1+g,v.z0+M,v.tone,.2,0,1e3+h.bid),p.box(v.x0,v.y1,v.z1-M,v.x1,v.y1+g,v.z1,v.tone,.2,0,1001+h.bid),p.box(v.x0,v.y1,v.z0,v.x0+M,v.y1+g,v.z1,v.tone,.2,0,1002+h.bid),p.box(v.x1-M,v.y1,v.z0,v.x1,v.y1+g,v.z1,v.tone,.2,0,1003+h.bid)}for(let h of e.masts){p.box(h.x-.35,h.y0,h.z-.35,h.x+.35,h.y1,h.z+.35,8,.3,0,1200+Math.floor(h.x));for(let v=h.y0+4;v<h.y1-2;v+=5)p.box(h.x-1.6,v,h.z-.12,h.x+1.6,v+.25,h.z+.12,8,.3,0,1300+Math.floor(v))}let y=e.viaduct;p.box(y.x-y.half,y.y1,y.z0,y.x-y.half+.6,y.y1+1.2,y.z1,6,.4,0,1400),p.box(y.x+y.half-.6,y.y1,y.z0,y.x+y.half,y.y1+1.2,y.z1,6,.4,0,1401);for(let h of[-4.2,-2.6,2.6,4.2])p.box(y.x+h-.12,y.y1,y.z0,y.x+h+.12,y.y1+.25,y.z1,8,.4,0,1402);let u=e.walk;p.box(u.x0,u.y1,u.z-u.half,u.x1,u.y1+1.1,u.z-u.half+.25,6,.4,0,1410),p.box(u.x0,u.y1,u.z+u.half-.25,u.x1,u.y1+1.1,u.z+u.half,6,.4,0,1411);let c=e.park;{let h=c.hall.x,v=c.hall.z;p.box(h-10.5,7,v-7.5,h+10.5,8.2,v+7.5,8,.6,0,1420),p.box(h-8,8.2,v-5,h+8,10.4,v+5,8,.6,0,1421);let Z=c.torii;p.box(Z.x-6.2,7.6,Z.z-.35,Z.x+6.2,8.2,Z.z+.35,7,.7,0,1422),p.box(Z.x-8.2,10.2,Z.z-.8,Z.x+8.2,10.8,Z.z+.8,8,.7,0,1423)}for(let h=0;h<260;h++){let v=r()*Math.PI*2,Z=430+r()*600,I=Math.cos(v)*Z,S=Math.sin(v)*Z;if(Math.abs(I)<390&&Math.abs(S)<390)continue;let g=20+r()*40,M=20+r()*40,w=30+r()*r()*200;p.box(I-g/2,0,S-M/2,I+g/2,w,S+M/2,Math.floor(r()*6),r(),.4,2e3+h)}let A=n(Za()),_=n(p.build()),E=new te(_,A);E.matrixAutoUpdate=!1,d.add(E);let C=n(new gt(2600,2600,1,1));C.rotateX(-Math.PI/2);let L=n(Qa(e)),P=new te(C,L);P.matrixAutoUpdate=!1,d.add(P);let H=n(Ba());{let h=[],v=[],Z=[],I=[],S=[],g=[],M=0;e.signs.forEach((O,i)=>{let D=O.nx,q=O.nz,ee=O.x+D*.3,ue=O.z+q*.3,re=O.x+D*2.6,ne=O.z+q*2.6,se=O.y0,et=O.y0+O.h;h.push(ee,se,ue,re,se,ne,re,et,ne,ee,et,ue),v.push(0,0,1,0,1,1,0,1);let Qe=O.kind%16,j=Qe%8/8,Le=1-(Math.floor(Qe/8)+1)/2;for(let Ie=0;Ie<4;Ie++)Z.push(j+.004,Le+.004,1/8-.008,1/2-.008),I.push((233+i%3*0)/255*0+(1+i*11%229)/255),S.push(i*.377%1);g.push(M,M+1,M+2,M,M+2,M+3),M+=4});let w=n(new Ue);w.setAttribute("position",new xe(h,3)),w.setAttribute("uv",new xe(v,2)),w.setAttribute("aUv",new xe(Z,4)),w.setAttribute("aId",new xe(I,1)),w.setAttribute("aSeed",new xe(S,1)),w.setIndex(g),w.computeBoundingSphere();let a=new te(w,n(Xa(H)));a.matrixAutoUpdate=!1,d.add(a)}let G=n(Da());{let h=[],v=[],Z=[],I=[],S=[],g=0,M=(i,Y,D)=>{h.push(...i.flat()),v.push(0,0,1,0,1,1,0,1);for(let q=0;q<4;q++)Z.push((1+(D*13+5)%229)/255),I.push(Y);S.push(g,g+1,g+2,g,g+2,g+3),g+=4};e.screens.forEach((i,Y)=>{let D=i.t,q=.35,ee=i.y0,ue=i.y0+i.h;if(i.face===0){let re=D.cx,ne=D.z0-q;M([[re+i.w/2,ee,ne],[re-i.w/2,ee,ne],[re-i.w/2,ue,ne],[re+i.w/2,ue,ne]],i.seed%1e3/1e3,Y)}else if(i.face===1){let re=D.cx,ne=D.z1+q;M([[re-i.w/2,ee,ne],[re+i.w/2,ee,ne],[re+i.w/2,ue,ne],[re-i.w/2,ue,ne]],i.seed%1e3/1e3,Y)}else if(i.face===2){let re=D.cz,ne=D.x0-q;M([[ne,ee,re-i.w/2],[ne,ee,re+i.w/2],[ne,ue,re+i.w/2],[ne,ue,re-i.w/2]],i.seed%1e3/1e3,Y)}else{let re=D.cz,ne=D.x1+q;M([[ne,ee,re+i.w/2],[ne,ee,re-i.w/2],[ne,ue,re-i.w/2],[ne,ue,re+i.w/2]],i.seed%1e3/1e3,Y)}});let w=100;for(let i of e.boxes){if(i.kind!==Ge.BOARD)continue;let Y=i.i*.61%1,D=i.x1-i.x0>i.z1-i.z0,q=.05;D?(M([[i.x1,i.y0,i.z0-q],[i.x0,i.y0,i.z0-q],[i.x0,i.y1,i.z0-q],[i.x1,i.y1,i.z0-q]],Y,w++),M([[i.x0,i.y0,i.z1+q],[i.x1,i.y0,i.z1+q],[i.x1,i.y1,i.z1+q],[i.x0,i.y1,i.z1+q]],(Y+.3)%1,w++)):(M([[i.x0-q,i.y0,i.z0],[i.x0-q,i.y0,i.z1],[i.x0-q,i.y1,i.z1],[i.x0-q,i.y1,i.z0]],Y,w++),M([[i.x1+q,i.y0,i.z1],[i.x1+q,i.y0,i.z0],[i.x1+q,i.y1,i.z0],[i.x1+q,i.y1,i.z1]],(Y+.3)%1,w++))}let a=n(new Ue);a.setAttribute("position",new xe(h,3)),a.setAttribute("uv",new xe(v,2)),a.setAttribute("aId",new xe(Z,1)),a.setAttribute("aSeed",new xe(I,1)),a.setIndex(S),a.computeBoundingSphere();let O=new te(a,n(Ya(G)));O.matrixAutoUpdate=!1,d.add(O)}let V=xo(e,r,n,f.trafficScale??1);d.add(V);{let h=n(new Aa(1,1)),v=n(Ye("#1d7a5e",180)),Z=n(new Rt(.25,.35,1,6));Z.translate(0,.5,0);let I=n(Ye("#3a2433",179)),S=c.trees.length,g=new lt(h,v,S*2),M=new lt(Z,I,S),w=new Et,a=new ct,O=new X,i=new X,Y=new X(0,1,0);c.trees.forEach((D,q)=>{a.setFromAxisAngle(Y,q),i.set(D.x,D.h*.66,D.z),O.set(D.r,D.h*.3,D.r),w.compose(i,a,O),g.setMatrixAt(q*2,w),i.set(D.x+D.r*.45,D.h*.86,D.z-D.r*.3),O.set(D.r*.62,D.h*.2,D.r*.62),w.compose(i,a,O),g.setMatrixAt(q*2+1,w),i.set(D.x,0,D.z),O.set(1,D.h*.5,1),w.compose(i,a,O),M.setMatrixAt(q,w)}),g.instanceMatrix.needsUpdate=!0,M.instanceMatrix.needsUpdate=!0,g.computeBoundingSphere(),M.computeBoundingSphere(),d.add(g,M)}let J=yo(e,n);d.add(J);let k=wo(e,n);return d.add(k.group),{group:d,update(h,v){k.update(h)},dispose(){for(let h of R)h.dispose?.();s.remove(d)},buildings:E}}function xo(e,s,f,R){let n=[],r=[],d=[],p=[],b=[],y=[],u=H=>H>=28?[3,7.5]:[2.6,6.2],c=(H,G,V,J,k,h)=>{for(let v of u(h))for(let Z of[1,-1]){let I=Math.floor(k/26*R),S=9+s()*6;for(let g=0;g<I;g++){let M=s()*k;for(let w of[-.8,.8]){let a=-J*(v*Z+w),O=V*(v*Z+w);n.push(Z>0?H+a:H+a+V*k,.9,Z>0?G+O:G+O+J*k),r.push(V*Z,0,J*Z),d.push(k),p.push(S*(.9+s()*.2)),b.push(M),y.push(Z>0?1:0)}}}},A=2*350;for(let H=0;H<e.sx.length;H++)H!==5&&c(e.sx[H],-350,0,1,A,e.wx[H]);for(let H=0;H<e.sz.length;H++)c(-350,e.sz[H],1,0,A,e.wz[H]);let _=d.length,E=f(new gt(1,1)),C=f(new La);C.index=E.index,C.setAttribute("position",E.getAttribute("position")),C.setAttribute("uv",E.getAttribute("uv")),C.setAttribute("aStart",new Mt(new Float32Array(n),3)),C.setAttribute("aDir",new Mt(new Float32Array(r),3)),C.setAttribute("aLen",new Mt(new Float32Array(d),1)),C.setAttribute("aSpeed",new Mt(new Float32Array(p),1)),C.setAttribute("aPhase",new Mt(new Float32Array(b),1)),C.setAttribute("aCol",new Mt(new Float32Array(y),1)),C.instanceCount=_;let L=f(new ye({uniforms:{...Ee},...It(),vertexShader:`
      uniform float uTime; uniform vec3 uCamPos;
      attribute vec3 aStart; attribute vec3 aDir; attribute float aLen; attribute float aSpeed; attribute float aPhase; attribute float aCol;
      varying vec2 vUv; varying float vCol; varying float vFade;
      void main() {
        float t = mod(aPhase + uTime * aSpeed, aLen);
        vec3 c = aStart + aDir * t;
        vec4 mv = viewMatrix * vec4(c, 1.0);
        float d = length(c - uCamPos);
        float s = 0.9 + d * 0.006; // keep far lights a pixel or two wide instead of vanishing (no shimmer)
        mv.xy += position.xy * s * vec2(1.0, 0.7);
        vUv = uv; vCol = aCol; vFade = smoothstep(900.0, 300.0, d) * smoothstep(8.0, 20.0, t) * smoothstep(8.0, 20.0, aLen - t);
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      varying vec2 vUv; varying float vCol; varying float vFade;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.0, 1.0, r));
        a = a * a;
        vec3 c = vCol > 0.5 ? vec3(1.0, 0.92, 0.7) : vec3(1.0, 0.12, 0.2);
        gl_FragColor = vec4(c * 1.4, a * vFade);
      }`})),P=new te(C,L);return P.frustumCulled=!1,P}function yo(e,s){let f=[],R=[],n=[],r=[],d=e.park;for(let c=-3;c<=3;c++)c!==0&&(f.push(d.hall.x+c*2.6,6.2,d.hall.z+6.6),R.push(1,.55,.25),n.push(1.8),r.push(0));for(let c=0;c<8;c++)f.push(d.torii.x+(c%2?7:-7),1.6,d.torii.z+6+Math.floor(c/2)*9),R.push(1,.6,.3),n.push(1.6),r.push(0);for(let c of e.masts)f.push(c.x,c.y1+.4,c.z),R.push(1,.1,.15),n.push(3.2),r.push(1);for(let c of e.towers)c.H>150&&(f.push(c.x0,c.top+.5,c.z0,c.x1,c.top+.5,c.z1),R.push(1,.1,.15,1,.1,.15),n.push(2.6,2.6),r.push(1,1));let p=e.walk;for(let c=p.x0+6;c<p.x1;c+=12)f.push(c,p.y1+3,p.z),R.push(.75,.95,1),n.push(1.4),r.push(0);let b=s(new Ue);b.setAttribute("position",new xe(f,3)),b.setAttribute("aCol",new xe(R,3)),b.setAttribute("aSize",new xe(n,1)),b.setAttribute("aBlink",new xe(r,1));let y=s(new ye({uniforms:{...Ee},...It(),vertexShader:`
      uniform float uTime; uniform vec2 uRes; uniform float uFlicker;
      attribute vec3 aCol; attribute float aSize; attribute float aBlink;
      varying vec3 vCol;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float on = aBlink > 0.5 ? 0.35 + 0.65 * step(0.5, fract(uTime * 0.7 + position.x * 0.01)) : 1.0;
        vCol = aCol * on;
        gl_PointSize = clamp(aSize * uRes.y * 0.9 / -mv.z, 2.0, 48.0);
      }`,fragmentShader:`
      varying vec3 vCol;
      void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(0.1, 1.0, r); gl_FragColor = vec4(vCol * 1.3, a * a); }`})),u=new Gt(b,y);return u.frustumCulled=!1,u}function wo(e,s){let f=e.viaduct,R=new ot,n=8,r=19,d=.8,p=s(new Ze(3,3.4,r)),b=s(new Ze(3.06,.9,r-2)),y=s(Ye("#c9c6d8",214)),u=s(Ye("#ffe3a0",215,{glow:1})),c=s(new Ze(3.08,.35,r-.4)),A=s(Ye("#18e7ff",216,{glow:.6})),_=[new lt(p,y,n),new lt(b,u,n),new lt(c,A,n)];for(let L of _)L.frustumCulled=!1,R.add(L);let E=new Et,C=[0,.5,-.65];return{group:R,update(L){let P=f.z1-f.z0+400,H=L*22%P,G=Math.floor(L*22/P)%2===0?1:-1,V=G>0?f.z0-200+H:f.z1+200-H;for(let J=0;J<n;J++){let k=V-G*J*(r+d);for(let h=0;h<3;h++)E.makeTranslation(f.x+2.6*G*-1*0+(G>0?-2.6:2.6),f.y1+2+C[h],k),_[h].setMatrixAt(J,E)}for(let J of _)J.instanceMatrix.needsUpdate=!0}}}Se();var ge={jacket:"#ffd21f",lining:"#ff2bd6",visor:"#18e7ff",mask:"#231541",pants:"#4b37b0",pad:"#18e7ff",shoe:"#f6f1e6",sole:"#ff2bd6",glove:"#1b1030",pack:"#ff2bd6",stripe:"#fff6e0",launcher:"#18e7ff"},ra=["spine","chest","neck","shL","elL","shR","elR","hipL","knL","hipR","knR"],Ce={idle:{spine:[.08,0,0],chest:[.05,0,0],neck:[-.05,0,0],shL:[.1,0,.18],elL:[-.3,0,0],shR:[.1,0,-.18],elR:[-.3,0,0],hipL:[-.15,0,.06],knL:[.25,0,0],hipR:[-.05,0,-.06],knR:[.15,0,0]},runA:{spine:[.3,0,0],chest:[.1,.15,0],neck:[-.25,0,0],shL:[.9,0,.15],elL:[-1.2,0,0],shR:[-1,0,-.15],elR:[-1.4,0,0],hipL:[-1.1,0,.05],knL:[.6,0,0],hipR:[.5,0,-.05],knR:[1.4,0,0]},runB:{spine:[.3,0,0],chest:[.1,-.15,0],neck:[-.25,0,0],shL:[-1,0,.15],elL:[-1.4,0,0],shR:[.9,0,-.15],elR:[-1.2,0,0],hipL:[.5,0,.05],knL:[1.4,0,0],hipR:[-1.1,0,-.05],knR:[.6,0,0]},swing:{spine:[-.15,0,0],chest:[-.1,0,.1],neck:[-.35,0,0],shR:[-2.95,0,-.12],elR:[-.12,0,0],shL:[.7,0,1.1],elL:[-.9,0,0],hipL:[-1,0,.12],knL:[1.5,0,0],hipR:[-.35,0,-.08],knR:[.5,0,0]},swingLow:{spine:[-.3,0,0],chest:[-.15,0,.12],neck:[-.45,0,0],shR:[-3,0,-.1],elR:[-.05,0,0],shL:[1.1,0,.6],elL:[-.6,0,0],hipL:[-1.55,0,.1],knL:[.6,0,0],hipR:[-1.3,0,-.1],knR:[.4,0,0]},tuck:{spine:[.75,0,0],chest:[.4,0,0],neck:[.2,0,0],shL:[-.9,0,.35],elL:[-2,0,0],shR:[-.9,0,-.35],elR:[-2,0,0],hipL:[-2.1,0,.2],knL:[2.4,0,0],hipR:[-2,0,-.2],knR:[2.4,0,0]},soar:{spine:[-.25,0,0],chest:[-.15,0,0],neck:[-.4,0,0],shL:[-2.6,0,.5],elL:[-.2,0,0],shR:[.4,0,-.9],elR:[-.5,0,0],hipL:[-.9,0,.1],knL:[1.6,0,0],hipR:[.45,0,-.1],knR:[.4,0,0]},fall:{spine:[.05,0,0],chest:[0,0,0],neck:[-.3,0,0],shL:[-.4,0,2],elL:[-.5,0,0],shR:[-.4,0,-2],elR:[-.5,0,0],hipL:[-.6,0,.25],knL:[1,0,0],hipR:[-.2,0,-.25],knR:[.5,0,0]},dive:{spine:[-.1,0,0],chest:[-.1,0,0],neck:[-.7,0,0],shL:[.5,0,.35],elL:[-.15,0,0],shR:[.5,0,-.35],elR:[-.15,0,0],hipL:[.1,0,.08],knL:[.25,0,0],hipR:[.15,0,-.08],knR:[.15,0,0]},wallA:{spine:[.2,0,0],chest:[.05,.2,0],neck:[-.3,0,0],shL:[1.1,0,.3],elL:[-1.3,0,0],shR:[-1.2,0,-.3],elR:[-1.4,0,0],hipL:[-1.4,0,.1],knL:[.9,0,0],hipR:[.4,0,-.1],knR:[1.6,0,0]},wallB:{spine:[.2,0,0],chest:[.05,-.2,0],neck:[-.3,0,0],shL:[-1.2,0,.3],elL:[-1.4,0,0],shR:[1.1,0,-.3],elR:[-1.3,0,0],hipL:[.4,0,.1],knL:[1.6,0,0],hipR:[-1.4,0,-.1],knR:[.9,0,0]},dash:{spine:[.55,0,0],chest:[.2,0,0],neck:[-.6,0,0],shL:[1.3,0,.5],elL:[-.3,0,0],shR:[1.3,0,-.5],elR:[-.3,0,0],hipL:[-1.3,0,.1],knL:[1.2,0,0],hipR:[.6,0,-.1],knR:[.5,0,0]},zip:{spine:[.1,0,0],chest:[0,0,.1],neck:[-.3,0,0],shR:[-2.9,0,-.1],elR:[0,0,0],shL:[-2.6,0,.4],elL:[-.4,0,0],hipL:[.2,0,.1],knL:[.6,0,0],hipR:[.35,0,-.1],knR:[.3,0,0]},land:{spine:[.7,0,0],chest:[.3,0,0],neck:[-.4,0,0],shL:[-.4,0,.9],elL:[-.6,0,0],shR:[.5,0,-.5],elR:[-.4,0,0],hipL:[-1.6,0,.3],knL:[2.2,0,0],hipR:[-.6,0,-.3],knR:[2.3,0,0]}};function to(e){let s={};for(let f of ra){let R=f;f.endsWith("L")?R=f.slice(0,-1)+"R":f.endsWith("R")&&(R=f.slice(0,-1)+"L");let n=e[R]||[0,0,0];s[f]=[n[0],-n[1],-n[2]]}return s}function Wt(e,s,f){let R=new ka(e,s,3,10);return R.translate(0,-s/2-e*.4,0),new te(R,f)}function ca(e,s={}){let f=!!s.ghost,R=[],n=Ka,r=(l,U=0)=>{let ce=f?d:ia(l,n++,U);return f||R.push(ce),ce},d=f?Ja():null;d&&R.push(d);let p=new ot,b=new ot;p.add(b);let y={},u=(l,U,ce,me,Te)=>{let Pe=new ot;return Pe.position.set(ce,me,Te),l.add(Pe),y[U]=Pe,Pe},c=(l,U,ce=0,me=0,Te=0)=>(U.position.set(ce,me,Te),l.add(U),R.push(U.geometry),U),A=u(b,"hips",0,0,0);c(A,new te(new ft(.15,12,8),r(ge.pants)),0,-.02,0).scale.set(1.15,.8,.85);let _=c(A,new te(new Rt(.19,.23,.2,14,1,!0),r(ge.jacket)),0,.02,-.01);_.scale.set(1.05,1,.85),f||(_.material.side=Je);let E=u(A,"spine",0,.06,0);c(E,Wt(.165,.22,r(ge.jacket)),0,.42,0).scale.set(1.12,1,.82);let L=u(E,"chest",0,.3,0);c(L,new te(new Ze(.04,.32,.02),r(ge.glove)),0,-.08,.145);let P=c(L,new te(new Ze(.34,.38,.2),r(ge.pack)),0,-.02,-.24);if(c(L,new te(new Ze(.35,.06,.205),r(ge.stripe,.6)),0,.02,-.24),!f){let l=Wa(),U=new ye({uniforms:{uMap:{value:l},uId:{value:n++/255}},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",fragmentShader:"uniform sampler2D uMap; uniform float uId; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(uMap, vUv).rgb, uId); }"});R.push(U,l);let ce=c(L,new te(new gt(.28,.28),U),0,-.01,-.342);ce.rotation.y=Math.PI}let H=u(L,"neck",0,.2,0);c(H,new te(new ft(.115,14,10),r(ge.mask)),0,.14,.01);let G=c(H,new te(new St(.105,.03,6,16,Math.PI*1.1),r(ge.visor,1)),0,.16,.012);G.rotation.set(Math.PI/2,0,Math.PI*.45-Math.PI*.55+Math.PI),G.scale.set(1,1,.75);let V=c(H,new te(new ft(.17,16,10,0,Math.PI*2,0,Math.PI*.64),r(ge.jacket)),0,.15,-.045);V.rotation.x=-.6,V.scale.set(1,1.08,1.12);let J=c(H,new te(new Sa(.07,.2,8),r(ge.jacket)),0,.24,-.19);J.rotation.x=-2.2;let k=new St(.13,.022,6,18),h=c(H,new te(k,r(ge.lining)),0,.17,.035);h.rotation.x=-.35,h.scale.set(1,1.15,1);for(let l of[1,-1]){let U=l>0?"L":"R",ce=u(L,"sh"+U,.215*l,.13,0);c(ce,Wt(.058,.2,r(ge.jacket)));let me=u(ce,"el"+U,0,-.29,0);c(me,Wt(.052,.17,r(ge.jacket))),c(me,new te(new Rt(.06,.06,.1,10),r(ge.launcher,1)),0,-.22,0);let Te=u(me,"hand"+U,0,-.31,0);c(Te,new te(new ft(.055,10,8),r(ge.glove)))}for(let l of[1,-1]){let U=l>0?"L":"R",ce=u(A,"hip"+U,.1*l,-.06,0);c(ce,Wt(.078,.3,r(ge.pants))),c(ce,new te(new Ze(.02,.3,.05),r(ge.jacket)),.075*l,-.2,0);let me=u(ce,"kn"+U,0,-.42,0);c(me,Wt(.066,.3,r(ge.pants))),c(me,new te(new ft(.075,10,8),r(ge.pad)),0,-.02,.03).scale.set(1,1.1,.8);let Te=u(me,"ft"+U,0,-.42,0);c(Te,new te(new Ze(.11,.09,.25),r(ge.shoe)),0,-.03,.06),c(Te,new te(new Ze(.115,.035,.255),r(ge.sole)),0,-.085,.06)}let v=7,Z=new Float32Array(v*2*3),I=new Ue;I.setAttribute("position",new Ke(Z,3));let S=[];for(let l=0;l<v-1;l++){let U=l*2;S.push(U,U+1,U+2,U+1,U+3,U+2)}I.setIndex(S);let g=new Float32Array(v*2*3);for(let l=0;l<v*2;l++)g[l*3+2]=1;I.setAttribute("normal",new Ke(g,3));let M=f?d:ia(ge.lining,n++,.2);f||(M.side=Je,R.push(M)),R.push(I);let w=new te(I,M);w.frustumCulled=!1;let a=Array.from({length:v},()=>new X),O=!1;e.add(p),f||e.add(w);let i={};for(let l of ra)i[l]=[0,0,0];let Y=new ct,D=new ct,q=new Et,ee=new X,ue=new X,re=new X,ne=0,se=0,et="idle",Qe=0;function j(l){let U=Math.hypot(l.vx,l.vy,l.vz);switch(l.mode){case K.SWING:{let me=(l.y-l.ay)/Math.max(l.L,1)<-.85?Ce.swingLow:Ce.swing;return l.hand>0?me:to(me)}case K.WALL:return se%2?Ce.wallA:Ce.wallB;case K.ZIP:return Ce.zip;case K.GROUND:return l.rollT>0?Ce.tuck:l.landT<.2?Ce.land:Math.hypot(l.vx,l.vz)>2?se%2?Ce.runA:Ce.runB:Ce.idle;default:return l.dashT<.25?Ce.dash:l.dive?Ce.dive:l.releaseT<.3||l.kickT<.25?Ce.tuck:l.vy>2?l.side>0?Ce.soar:to(Ce.soar):Ce.fall}}function Le(l,U){let ce=Math.hypot(l.vx,l.vy,l.vz)||1;ue.set(l.vx/ce,l.vy/ce,l.vz/ce);let me=Math.hypot(l.vx,l.vz);switch(l.mode){case K.SWING:ee.set(l.ax-l.x,l.ay-l.y,l.az-l.z).normalize();break;case K.ZIP:ee.set(l.zx-l.x,l.zy-l.y+3,l.zz-l.z).normalize();break;case K.WALL:ee.set(l.wnx*.35,1,l.wnz*.35).normalize(),l.wallUp&&(ee.set(-l.wnx,.25,-l.wnz).normalize(),ue.set(0,1,0));break;case K.GROUND:ee.set(0,1,0);break;default:l.dive?(ee.copy(ue),ue.set(0,-1,0),Math.abs(ee.y)>.98&&ue.set(Math.sin(l.yaw),0,Math.cos(l.yaw))):ee.set(l.vx*.012,1,l.vz*.012).normalize()}return me<.5&&l.mode!==K.WALL&&!l.dive&&ue.set(Math.sin(l.yaw),0,Math.cos(l.yaw)),ue.addScaledVector(ee,-ue.dot(ee)),ue.lengthSq()<1e-4&&ue.set(Math.sin(l.yaw),0,Math.cos(l.yaw)).addScaledVector(ee,-Math.sin(l.yaw)*ee.x-Math.cos(l.yaw)*ee.z),ue.normalize(),re.crossVectors(ee,ue).normalize(),q.makeBasis(re,ee,ue),U.setFromRotationMatrix(q),l.mode===K.GROUND&&l.rollT>0&&(D.setFromAxisAngle(re.set(1,0,0),(1-l.rollT/.45)*Math.PI*2),U.multiply(D)),U}let Ie=new ct;return{root:p,joints:y,scarf:w,update(l,U,ce,me,Te,Pe){let ve=l.mode===K.GROUND?l.rollT>0?.05:l.landT<.2?.12:.38:0;Qe+=(ve-Qe)*.35,p.position.set(U,ce+Qe,me);let dt=Math.floor(Te*12);if(dt!==ne||Pe==="force"){ne=dt,se++;let Ct=j(l),Be=.7;for(let oe of ra){let de=i[oe],Ne=Ct[oe]||[0,0,0];de[0]+=(Ne[0]-de[0])*Be,de[1]+=(Ne[1]-de[1])*Be,de[2]+=(Ne[2]-de[2])*Be,y[oe].rotation.set(de[0],de[1],de[2])}Le(l,Ie),Y.slerp(Ie,.75),b.quaternion.copy(Y),et=l.mode,p.updateMatrixWorld(!0);let tt=y.neck.getWorldPosition(new X),Oe=Math.hypot(l.vx,l.vy,l.vz),st=new X(-l.vx,-l.vy,-l.vz).multiplyScalar(1/Math.max(Oe,1));if(Oe<3&&st.set(-Math.sin(l.yaw)*.35,-1,-Math.cos(l.yaw)*.35).normalize(),!O){for(let oe of a)oe.copy(tt);O=!0}a[0].copy(tt);let qe=.09+Math.min(Oe,40)*.0035;for(let oe=1;oe<v;oe++){let de=a[oe-1],Ne=Math.sin(se*1.7+oe*1.3)*.06*Math.min(1,Oe/20),ht=new X().copy(de).addScaledVector(st,qe).add(new X(0,-.03*(1-Math.min(1,Oe/15))+Ne,Ne));a[oe].lerp(ht,.8);let mt=a[oe].clone().sub(de);mt.length()>qe&&a[oe].copy(de).addScaledVector(mt.normalize(),qe)}let De=new X().crossVectors(st,new X(0,1,0));De.lengthSq()<1e-4&&De.set(1,0,0),De.normalize().multiplyScalar(.07);for(let oe=0;oe<v;oe++){let de=1-oe/v*.5;Z[oe*6]=a[oe].x-De.x*de,Z[oe*6+1]=a[oe].y-De.y*de,Z[oe*6+2]=a[oe].z-De.z*de,Z[oe*6+3]=a[oe].x+De.x*de,Z[oe*6+4]=a[oe].y+De.y*de,Z[oe*6+5]=a[oe].z+De.z*de}I.attributes.position.needsUpdate=!0,I.computeBoundingSphere()}},handWorld(l,U){return y[l>0?"handR":"handL"].getWorldPosition(U)},setVisible(l){p.visible=l,w.visible=l&&!f},pose:()=>et,dispose(){e.remove(p),e.remove(w);for(let l of R)l.dispose?.()}}}Se();function ao(e,s,f={}){let R=[],n=t=>(R.push(t),t),r=new ot;e.add(r);let d=!!f.reduced,p=24,b=new Float32Array(p*2*3),y=new Float32Array(p*2*2),u=[];for(let t=0;t<p-1;t++){let x=t*2;u.push(x,x+1,x+2,x+1,x+3,x+2)}for(let t=0;t<p;t++)y[t*4]=t/(p-1),y[t*4+1]=0,y[t*4+2]=t/(p-1),y[t*4+3]=1;let c=n(new Ue);c.setAttribute("position",new Ke(b,3)),c.setAttribute("uv",new Ke(y,2)),c.setIndex(u);let A=n(new ye({uniforms:{...Ee,uA:{value:1},uCue:{value:0}},side:Je,vertexShader:"varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",fragmentShader:`
      uniform float uA; uniform float uCue; varying vec2 vUv;
      void main() {
        float core = 1.0 - smoothstep(0.18, 0.42, abs(vUv.y - 0.5));
        // in the perfect-release window the line burns yellow: let go now
        vec3 edge = mix(vec3(0.05, 0.85, 1.0), vec3(1.0, 0.88, 0.15), uCue);
        vec3 c = mix(edge, vec3(1.0), core);
        gl_FragColor = vec4(c, 251.0 / 255.0);
      }`})),_=new te(c,A);_.frustumCulled=!1,_.visible=!1,r.add(_);let E={t:0,on:!1,ax:0,ay:0,az:0,fade:0,hx:0,hy:0,hz:0,zip:!1,slack:0,twangT:9,snapped:!1},C=.12,L=.17,P=.25,H=new X,G=new X,V=new X,J=new X,k=new X,h=new X;function v(t,x,F){let z=E.on;if(!z&&E.fade<=0){_.visible=!1;return}_.visible=!0,E.t+=F,z||(E.fade-=F*7);let N=E.ax,Q=E.ay,$=E.az;V.copy(x),J.set(N-V.x,Q-V.y,$-V.z);let le=J.length();J.multiplyScalar(1/Math.max(le,1e-4));let fe=E.t,Ve=d?1:Math.min(1,fe/C),Fe=le*(z?1-Math.pow(1-Ve,3):Math.max(0,E.fade)),we=d?0:(z?Math.max(0,1-fe/.22):.6)*Math.min(2.2,le*.05),pe;if(d)pe=0;else if(!z)pe=.55;else if(fe<L)pe=Math.sin(Math.PI/2*Math.min(1,fe/L));else if(fe<P){let ie=(fe-L)/(P-L);pe=1-ie*ie}else pe=Math.min(1,E.slack*4);z&&!d&&fe>=P&&!E.snapped&&(E.snapped=!0,E.twangT=0),E.twangT+=F;let be=d||!z?0:Math.exp(-E.twangT*9)*Math.sin(E.twangT*58)*Math.min(.45,le*.012),We=d||!z?0:Math.exp(-E.twangT*12)*.7;h.copy(t.position).sub(V).normalize(),k.crossVectors(J,h).normalize();let he=.03+le*5e-4,ke=le*.075*pe;for(let ie=0;ie<p;ie++){let Me=ie/(p-1),T=Me*Fe,W=Math.sin(Me*Math.PI),ze=Math.sin(Me*9-fe*40)*we*W+be*W;G.copy(V).addScaledVector(J,T).addScaledVector(k,ze),G.y-=W*ke;let _e=G.distanceTo(t.position),He=Math.max(he,_e*.0019)*(1-.3*Me)*(1+We);b[ie*6]=G.x-k.x*He,b[ie*6+1]=G.y-k.y*He,b[ie*6+2]=G.z-k.z*He,b[ie*6+3]=G.x+k.x*He,b[ie*6+4]=G.y+k.y*He,b[ie*6+5]=G.z+k.z*He}c.attributes.position.needsUpdate=!0}let Z=n(Eo()),I=(t,x,F)=>{let z=n(new ta({map:t,color:x,sizeAttenuation:!1,depthTest:!1,depthWrite:!1,transparent:!0}));z.blending=xt,z.blendSrc=wt,z.blendDst=Ht,z.blendSrcAlpha=yt,z.blendDstAlpha=rt;let N=new aa(z);return N.scale.set(F,F,1),N.renderOrder=10,N.visible=!1,r.add(N),N},S=I(Z.ring,16777215,.045),g=I(Z.diamond,16777215,.05),M=(t,x)=>({sprite:t,size:x,has:!1,x:0,y:0,z:0,tx:0,ty:0,tz:0,a:0,lockT:9}),w=M(S,.045),a=M(g,.05);function O(t,x,F,z,N){if(x){(Math.abs(x.x-t.tx)+Math.abs(x.y-t.ty)+Math.abs(x.z-t.tz)>.05||!t.has)&&(t.lockT=0,t.tx=x.x,t.ty=x.y,t.tz=x.z);let Fe=Math.hypot(x.x-t.x,x.y-t.y,x.z-t.z)>90;if(!t.has||d||Fe||t.a<.05)t.x=x.x,t.y=x.y,t.z=x.z;else{let we=1-Math.exp(-F*18);t.x+=(x.x-t.x)*we,t.y+=(x.y-t.y)*we,t.z+=(x.z-t.z)*we}t.has=!0,t.a=d?1:Math.min(1,t.a+F*9)}else t.a=d?0:Math.max(0,t.a-F*7),t.a<=0&&(t.has=!1);t.lockT+=F;let Q=t.sprite;if(Q.visible=t.a>.01,!Q.visible)return;Q.position.set(t.x,t.y,t.z);let $=d?1:Math.min(1,t.lockT/.22),le=1-(1-$)*(1-$)*(1-$),fe=t.size*(1+.8*(1-le))*(N?1:1+(d?0:Math.sin(z*6)*.08));Q.scale.set(fe,fe,1),Q.material.opacity=t.a,N&&(Q.material.rotation=d?0:z*.8+(1-le)*1.6)}let i=40,Y=new Float32Array(i*3),D=new Float32Array(i),q=new Float32Array(i),ee=n(new Ue);ee.setAttribute("position",new Ke(Y,3)),ee.setAttribute("aA",new Ke(D,1)),ee.setAttribute("aS",new Ke(q,1));let ue=n(new ye({uniforms:{...Ee},...Jt(),vertexShader:"uniform vec2 uRes; attribute float aA; attribute float aS; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vA = aA; gl_PointSize = clamp(aS * uRes.y * 0.5 / -mv.z, 2.0, 160.0); }",fragmentShader:"varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float rim = smoothstep(0.72, 0.9, r); vec3 c = mix(vec3(0.93, 0.89, 0.8), vec3(0.08, 0.04, 0.16), rim); gl_FragColor = vec4(c, vA * (1.0 - smoothstep(0.9, 1.0, r))); }"})),re=new Gt(ee,ue);re.frustumCulled=!1,r.add(re);let ne=Array.from({length:i},()=>({x:0,y:-1e4,z:0,vx:0,vy:0,vz:0,life:0,max:1,size:1})),se=0;function et(t,x,F,z=1){if(d)return;let N=Math.round(10+14*z);for(let Q=0;Q<N;Q++){let $=ne[se++%i],le=Q/N*Math.PI*2+Math.random()*.4,fe=(3+Math.random()*3)*(.6+.6*z);$.x=t+Math.cos(le)*.4,$.y=x+.15,$.z=F+Math.sin(le)*.4,$.vx=Math.cos(le)*fe,$.vz=Math.sin(le)*fe,$.vy=.6+Math.random()*1.2,$.max=$.life=.45+Math.random()*.3,$.size=(.9+Math.random()*.7)*(.8+.5*z)}}function Qe(t){let x=Math.exp(-t*5.5);for(let F=0;F<i;F++){let z=ne[F];z.life>0&&(z.life-=t,z.vx*=x,z.vz*=x,z.vy=z.vy*x-t*.6,z.x+=z.vx*t,z.y+=z.vy*t,z.z+=z.vz*t);let N=z.life>0?z.life/z.max:0;Y[F*3]=z.x,Y[F*3+1]=z.life>0?z.y:-1e4,Y[F*3+2]=z.z,D[F]=N*N*.85,q[F]=z.size*(1.6-N*.8)}ee.attributes.position.needsUpdate=!0,ee.attributes.aA.needsUpdate=!0,ee.attributes.aS.needsUpdate=!0}let j=n(new St(At,.75,8,48)),Le=n(Ye("#ffe14a",228,{glow:.35})),Ie=n(Ye("#18e7ff",229,{glow:.2})),l=new te(j,Le),U=new te(j,Ie);l.visible=U.visible=!1,r.add(l,U);let ce=n(new St(At-1.6,.25,6,48)),me=new te(ce,n(Ye("#ff2bd6",227,{glow:.5})));l.add(me);let Te=n(new Rt(1.6,1.6,1,16,1,!0));Te.translate(0,.5,0);let Pe=n(new ye({uniforms:{...Ee},...It({side:Je}),vertexShader:"varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
      uniform float uTime; varying vec2 vUv;
      void main() {
        float a = (1.0 - vUv.y) * 0.55 + 0.1;
        float bands = 0.75 + 0.25 * step(0.5, fract(vUv.y * 40.0 - uTime * 1.5));
        gl_FragColor = vec4(vec3(1.0, 0.88, 0.3) * bands, a * 0.6);
      }`})),ve=new te(Te,Pe);ve.visible=!1,r.add(ve);let dt=n(go()),Ct=n(Ye("#fff6e0",160,{side:Je,glow:.15})),Be=new lt(dt,Ct,s.cranes.length);Be.frustumCulled=!1,r.add(Be);let tt=n(new Ue);tt.setAttribute("position",new xe(s.cranes.flatMap(t=>[t.x,t.y,t.z]),3));let Oe=new Gt(tt,n(new ye({uniforms:{...Ee,uHide:{value:new Float32Array(32)}},...It(),vertexShader:"uniform vec2 uRes; uniform float uTime; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vA = 0.6 + 0.4 * sin(uTime * 3.0 + position.x); gl_PointSize = clamp(9.0 * uRes.y * 0.5 / -mv.z, 3.0, 90.0); }",fragmentShader:"varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(0.0, 1.0, r); gl_FragColor = vec4(vec3(1.0, 0.85, 0.4), a * a * vA * 0.5); }"})));Oe.frustumCulled=!1,r.add(Oe);let st=new Et,qe=new ct,De=new X,oe=new X,de=new X(0,1,0),Ne={shu:["\u30B7\u30E5\u30C3","#ffe14a","#ff2bd6"],don:["\u30C9\u30F3!","#fff6e0","#ff3355"],byun:["\u30D3\u30E5\u30F3","#18e7ff","#ff2bd6"],zaza:["\u30BA\u30B6\u30C3","#ffe14a","#18e7ff"],suta:["\u30B9\u30BF\u30C3","#fff6e0","#18e7ff"],hyu:["\u30D2\u30E5\u30AA\u30C3","#18e7ff","#3b1d78"],perfect:["PERFECT","#ffe14a","#ff2bd6",!0],crane:["\u6298\u308A\u9DB4","#fff6e0","#ff2bd6"]},ht={},mt=t=>ht[t]||(ht[t]=n(Va(...Ne[t].slice(0,3),!!Ne[t][3]))),pt=[];for(let t=0;t<6;t++){let x=n(new ta({transparent:!0,depthTest:!1,depthWrite:!1}));x.blending=xt,x.blendSrc=wt,x.blendDst=Ht,x.blendSrcAlpha=yt,x.blendDstAlpha=rt;let F=new aa(x);F.visible=!1,F.renderOrder=20,r.add(F),pt.push({s:F,t:0,life:0,base:1,rot:0})}let Nt=0,vt=1;function Pt(t,x,F,z,N=1){let Q=pt[Nt++%pt.length];Q.s.material.map=mt(t),Q.s.material.needsUpdate=!0,vt=-vt,Q.x=x,Q.y=F,Q.z=z,Q.side=vt,Q.t=0,Q.life=.7,Q.base=N,Q.s.visible=!0,Q.rot=vt*(.08+Math.random()*.12),Q.s.material.rotation=Q.rot}let zt=new X,Tt=new X,je=36,it=n(new Ue),Ae=new Float32Array(je*4*3),at=new Float32Array(je*4),bt=[];for(let t=0;t<je;t++){let x=t*4;bt.push(x,x+1,x+2,x,x+2,x+3)}it.setAttribute("position",new Ke(Ae,3)),it.setAttribute("aA",new Ke(at,1)),it.setIndex(bt);let _t=n(new ye({...Jt({side:Je}),vertexShader:"attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",fragmentShader:"varying float vA; void main() { gl_FragColor = vec4(1.0, 0.98, 0.92, vA); }"})),Ot=new te(it,_t);Ot.frustumCulled=!1,r.add(Ot);let qt=Array.from({length:je},()=>({x:0,y:0,z:0,life:0,len:0})),jt=0,kt=0,o=n(new Ha(.8,20));o.rotateX(-Math.PI/2);let m=n(new ye({...Jt(),uniforms:{uA:{value:.5}},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",fragmentShader:"uniform float uA; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(0.05, 0.02, 0.1, (1.0 - smoothstep(0.5, 1.0, r)) * uA); }"})),B=new te(o,m);return r.add(B),{group:r,line:_,attach(t,x,F){E.on=!0,E.t=0,E.ax=t,E.ay=x,E.az=F,E.fade=1,E.snapped=!1,E.twangT=9},puff:et,detach(){E.on&&(E.on=!1,E.fade=1)},sticker:Pt,update(t){let{camera:x,dt:F,t:z,pl:N,handPos:Q,aimPos:$,zipPos:le,rings:fe,cranesHidden:Ve,roofY:Fe,speed:we}=t;if(E.on&&t.lineAnchor&&(E.ax=t.lineAnchor.x,E.ay=t.lineAnchor.y,E.az=t.lineAnchor.z),A.uniforms.uCue.value=t.cue?.75+.25*Math.sin(z*40):t.cueStatic?1:0,E.slack=N.mode===1&&N.L>1?Math.max(0,Math.min(.3,(N.L-Math.hypot(N.x-N.ax,N.y-N.ay,N.z-N.az))/N.L)):0,v(x,Q,F),O(w,$,F,z,!0),O(a,le,F,z,!1),Qe(F),fe&&fe.next){let T=fe.next;l.visible=!0,l.position.set(T.x,T.y,T.z),l.lookAt(T.x+T.fx,T.y,T.z+T.fz);let W=d?1:1+Math.sin(z*5)*.03;l.scale.setScalar(W),ve.visible=!0,ve.position.set(T.x,0,T.z),ve.scale.set(1,Math.max(1,T.y-At),1)}else l.visible=!1,ve.visible=!1;if(fe&&fe.after){let T=fe.after;U.visible=!0,U.position.set(T.x,T.y,T.z),U.lookAt(T.x+T.fx,T.y,T.z+T.fz),U.scale.setScalar(.7)}else U.visible=!1;for(let T=0;T<s.cranes.length;T++){let W=s.cranes[T],ze=Ve===!0||Ve&&Ve[T];qe.setFromAxisAngle(de,z*1.3+T),oe.set(W.x,W.y+Math.sin(z*2+T)*.3,W.z),De.setScalar(ze?0:1.4),st.compose(oe,qe,De),Be.setMatrixAt(T,st)}Be.instanceMatrix.needsUpdate=!0,Oe.visible=Ve!==!0,zt.setFromMatrixColumn(x.matrixWorld,0),Tt.setFromMatrixColumn(x.matrixWorld,1);for(let T of pt){if(!T.s.visible)continue;T.t+=F;let W=T.t/T.life;if(W>=1){T.s.visible=!1;continue}let ze=d?1:W<.12?.4+W/.12*.8:W<.2?1.2-(W-.12)/.08*.2:1;G.set(T.x,T.y,T.z);let _e=Math.max(3,G.distanceTo(x.position)),He=_e*.085*T.base*ze;T.s.position.copy(G).addScaledVector(zt,T.side*(He*1.25+_e*.04)).addScaledVector(Tt,He*.55+(d?0:W*_e*.02)),T.s.scale.set(He*2,He,1),T.s.material.opacity=W>.7?1-(W-.7)/.3:1}let pe=we||0;kt+=F*Math.max(0,pe-26)*1.6;let be=N.vx,We=N.vy,he=N.vz,ke=Math.hypot(be,We,he)||1;for(;kt>1&&!d;){kt-=1;let T=qt[jt++%je],W=Math.random()*Math.PI*2,ze=1.4+Math.random()*3.5;k.set(-he,0,be).normalize(),k.lengthSq()<.5&&k.set(1,0,0),h.crossVectors(k,G.set(be/ke,We/ke,he/ke)).normalize(),T.x=t.hx+(k.x*Math.cos(W)+h.x*Math.sin(W))*ze+be/ke*6,T.y=t.hy+(k.y*Math.cos(W)+h.y*Math.sin(W))*ze+We/ke*6,T.z=t.hz+(k.z*Math.cos(W)+h.z*Math.sin(W))*ze+he/ke*6,T.life=.28,T.len=2+pe*.06}h.copy(x.position);for(let T=0;T<je;T++){let W=qt[T];W.life-=F;let ze=W.life>0?Math.min(1,W.life/.12)*.55:0,_e=W.x-be/ke*W.len,He=W.y-We/ke*W.len,Kt=W.z-he/ke*W.len;G.set(W.x-h.x,W.y-h.y,W.z-h.z),k.set(be/ke,We/ke,he/ke).cross(G).normalize().multiplyScalar(.025+G.length()*.0012);let ae=T*12;Ae[ae]=W.x-k.x,Ae[ae+1]=W.y-k.y,Ae[ae+2]=W.z-k.z,Ae[ae+3]=W.x+k.x,Ae[ae+4]=W.y+k.y,Ae[ae+5]=W.z+k.z,Ae[ae+6]=_e+k.x,Ae[ae+7]=He+k.y,Ae[ae+8]=Kt+k.z,Ae[ae+9]=_e-k.x,Ae[ae+10]=He-k.y,Ae[ae+11]=Kt-k.z,at[T*4]=at[T*4+1]=ze,at[T*4+2]=at[T*4+3]=0}it.attributes.position.needsUpdate=!0,it.attributes.aA.needsUpdate=!0;let ie=Math.max(0,t.hy-Fe);B.position.set(t.hx,Fe+.06,t.hz);let Me=1+ie*.03;B.scale.set(Me,1,Me),m.uniforms.uA.value=Math.max(0,.55-ie*.012)},dispose(){e.remove(r);for(let t of R)t.dispose?.()}}}function Eo(){let e=document.createElement("canvas");e.width=e.height=128;let s=e.getContext("2d");s.lineWidth=12,s.strokeStyle="#140a2a",s.beginPath(),s.arc(64,64,44,0,7),s.stroke(),s.lineWidth=6,s.strokeStyle="#18e7ff";for(let r=0;r<4;r++)s.beginPath(),s.arc(64,64,44,r*Math.PI/2+.25,r*Math.PI/2+Math.PI/2-.25),s.stroke();s.fillStyle="#140a2a",s.beginPath(),s.arc(64,64,11,0,7),s.fill(),s.fillStyle="#ffffff",s.beginPath(),s.arc(64,64,6,0,7),s.fill();let f=document.createElement("canvas");f.width=f.height=128,s=f.getContext("2d"),s.translate(64,64),s.rotate(Math.PI/4),s.lineWidth=14,s.strokeStyle="#140a2a",s.strokeRect(-34,-34,68,68),s.lineWidth=7,s.strokeStyle="#ffe14a",s.strokeRect(-34,-34,68,68),s.fillStyle="#ffe14a",s.fillRect(-10,-10,20,20);let R=new oa(e),n=new oa(f);return R.colorSpace=n.colorSpace=Ea,{ring:R,diamond:n,dispose(){R.dispose(),n.dispose()}}}function go(){let e=[[0,0,.8,.25,.2,0,0,0,-.8],[0,0,.8,-.25,.2,0,0,0,-.8],[.15,.15,.35,1.5,.8,-.1,.15,.15,-.35],[-.15,.15,.35,-1.5,.8,-.1,-.15,.15,-.35],[0,0,.6,.08,.1,.65,0,.9,1.2],[0,.9,1.2,0,.75,1.5,.05,.85,1.25],[0,0,-.6,.08,.1,-.65,0,.95,-1.2]],s=[];for(let R of e)s.push(...R);let f=new Ue;return f.setAttribute("position",new xe(s,3)),f.computeVertexNormals(),f.scale(1.3,1.3,1.3),f}Se();function oo(e){let s=new Ma(4,4,{type:xa,format:wa,depthBuffer:!0,stencilBuffer:!1,samples:0});s.texture.minFilter=ea,s.texture.magFilter=ea,s.texture.generateMipmaps=!1,s.depthTexture=new Ta(4,4),s.depthTexture.type=ya;let f={tColor:{value:s.texture},tDepth:{value:s.depthTexture},uPx:{value:new Ft(1/4,1/4)},uRes:{value:new Ft(4,4)},uNear:{value:.3},uFar:{value:3e3},uLine:{value:1.4},uMis:{value:1},uGrain:{value:1},uHatch:{value:1},uSpeed:{value:0},uPanel:{value:0},uTime:{value:0},uFrame:{value:0},uBoil:{value:1},uInk:{value:new X(.078,.039,.165)},uFlash:{value:0},uVig:{value:.35}},R=new ye({uniforms:f,depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",fragmentShader:`
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uPx; uniform vec2 uRes;
      uniform float uNear; uniform float uFar; uniform float uLine; uniform float uMis; uniform float uGrain; uniform float uHatch;
      uniform float uSpeed; uniform float uPanel; uniform float uTime; uniform float uFrame; uniform float uBoil; uniform vec3 uInk; uniform float uFlash; uniform float uVig;
      varying vec2 vUv;
      float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      float idAt(vec2 uv) { return floor(texture2D(tColor, uv).a * 255.0 + 0.5); }
      // edge strength between centre and a neighbour
      float edge(float idc, float zc, vec2 uv) {
        float id = idAt(uv);
        float z = lin(texture2D(tDepth, uv).x);
        float e = id != idc ? 1.0 : 0.0;
        float dz = abs(z - zc) / max(min(z, zc), 1.0);
        e = max(e, smoothstep(0.06, 0.14, dz) * step(id + idc, 509.0));
        return e;
      }
      void main() {
        vec2 uv = vUv;
        vec4 c0 = texture2D(tColor, uv);
        vec3 col = c0.rgb;
        float idc = floor(c0.a * 255.0 + 0.5);
        float zc = lin(texture2D(tDepth, uv).x);
        bool sky = idc < 0.5;
        // ---- plate misregistration: magenta/cyan plates slip a pixel on bright colour ----
        if (uMis > 0.0) {
          vec2 o = uPx * vec2(1.3, 0.7) * uMis;
          float m = smoothstep(0.55, 0.95, max(col.r, max(col.g, col.b)));
          col.r = mix(col.r, texture2D(tColor, uv + o).r, m);
          col.b = mix(col.b, texture2D(tColor, uv - o).b, m);
        }
        // ---- hatching on far buildings ----
        if (!sky && uHatch > 0.0) {
          float far = smoothstep(240.0, 520.0, zc) * (1.0 - smoothstep(900.0, 1400.0, zc));
          vec2 fc = gl_FragCoord.xy;
          float lum = dot(col, vec3(0.3, 0.55, 0.15));
          float h = step(0.72, fract((fc.x + fc.y) / max(4.0, uLine * 3.4)));
          col = mix(col, col * 0.55, h * far * smoothstep(0.5, 0.15, lum) * uHatch);
        }
        // ---- ink lines ----
        float w = uLine;
        // the hero gets a heavier line so they always read against the city
        vec2 d1 = uPx * w;
        float e = 0.0;
        e += edge(idc, zc, uv + vec2(d1.x, 0.0));
        e += edge(idc, zc, uv - vec2(d1.x, 0.0));
        e += edge(idc, zc, uv + vec2(0.0, d1.y));
        e += edge(idc, zc, uv - vec2(0.0, d1.y));
        float hero = 0.0;
        if (idc >= 232.0 && idc <= 250.0) hero = 1.0;
        vec2 d2 = uPx * w * 2.2;
        float e2 = 0.0;
        for (int k = 0; k < 4; k++) {
          vec2 o = k == 0 ? vec2(d2.x, 0.0) : k == 1 ? vec2(-d2.x, 0.0) : k == 2 ? vec2(0.0, d2.y) : vec2(0.0, -d2.y);
          float idn = idAt(uv + o);
          bool hn = idn >= 232.0 && idn <= 250.0;
          if ((hero > 0.5 || hn) && idn != idc) e2 += 1.0;
        }
        float ink = clamp(e * 0.5, 0.0, 1.0);
        ink = max(ink, clamp(e2 * 0.6, 0.0, 1.0));
        // lines thin out with distance so the skyline doesn't turn to mush
        float fade = mix(1.0, 0.45, smoothstep(150.0, 700.0, zc)) ;
        if (hero > 0.5) fade = 1.0;
        col = mix(col, uInk, ink * fade);
        // ---- speed lines: radial streaks from the centre at high speed (drawn on twos) ----
        if (uSpeed > 0.0) {
          vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
          float r = length(p);
          float a = atan(p.y, p.x);
          float band = floor(a * 70.0);
          float n = hash(vec2(band, uFrame));
          float streak = step(0.86, n) * smoothstep(0.42, 0.8, r) * smoothstep(0.0, 0.4, fract(a * 70.0)) * (1.0 - smoothstep(0.6, 1.0, fract(a * 70.0)));
          col = mix(col, vec3(1.0, 0.97, 0.9), streak * uSpeed * 0.38);
        }
        // ---- paper grain + a little vignette ----
        vec2 g = floor(gl_FragCoord.xy / max(1.0, uLine * 0.8));
        float gr = hash(g + uBoil * floor(uFrame)) - 0.5;
        col *= 1.0 + gr * 0.07 * uGrain;
        vec2 q = uv - 0.5;
        col *= 1.0 - dot(q, q) * uVig;
        // ---- panel: perfect release freeze ----
        if (uPanel > 0.0) {
          vec2 px = uv * uRes;
          float m = min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y));
          float bw = uRes.y * 0.035;
          float paper = 1.0 - step(bw, m);
          float rule = step(bw, m) * (1.0 - step(bw + uRes.y * 0.008, m));
          col = mix(col, vec3(0.97, 0.94, 0.86), paper * uPanel);
          col = mix(col, uInk, rule * uPanel);
          // burst behind: halftone radial focus
          vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
          float a = atan(p.y, p.x);
          float rays = step(0.5, fract(a * 9.0 / 3.14159));
          col = mix(col, col * 1.18 + vec3(0.06, 0.0, 0.06), rays * smoothstep(0.25, 0.8, length(p)) * uPanel * 0.6);
        }
        col += uFlash;
        gl_FragColor = vec4(col, 1.0);
      }`}),n=new te(new gt(2,2),R);n.frustumCulled=!1;let r=new Yt;r.add(n);let d=new za(-1,1,1,-1,0,1);return{rt:s,uniforms:f,setSize(p,b){s.setSize(p,b),f.uPx.value.set(1/p,1/b),f.uRes.value.set(p,b),f.uLine.value=Math.max(1,b/620)},render(p,b){f.uNear.value=b.near,f.uFar.value=b.far,e.setRenderTarget(s),e.render(p,b),e.setRenderTarget(null),e.render(r,d)},dispose(){s.dispose(),s.depthTexture?.dispose(),R.dispose(),n.geometry.dispose()}}}Se();function no(){let e=null,s=null,f=null,R=null,n=null,r=null,d=null,p=null,b=null,y=!0,u=!0,c=!1,A=0,_=0,E=0;function C(){if(e)return!0;let I=typeof window<"u"&&(window.AudioContext||window.webkitAudioContext);if(!I)return!1;try{e=new I}catch{return!1}s=e.createGain(),s.gain.value=y?.8:0,s.connect(e.destination);let S=e.createDynamicsCompressor();S.threshold.value=-14,S.ratio.value=4,S.connect(s),f=e.createGain(),f.gain.value=.9,f.connect(S),R=e.createGain(),R.gain.value=u?.32:0,R.connect(S),b=e.createBuffer(1,e.sampleRate*2,e.sampleRate);let g=b.getChannelData(0);for(let a=0;a<g.length;a++)g[a]=Math.random()*2-1;let M=e.createBufferSource();M.buffer=b,M.loop=!0,r=e.createBiquadFilter(),r.type="bandpass",r.frequency.value=400,r.Q.value=.7,n=e.createGain(),n.gain.value=0,M.connect(r),r.connect(n),n.connect(f),M.start(),p=e.createOscillator(),p.type="triangle",p.frequency.value=70;let w=e.createBiquadFilter();return w.type="lowpass",w.frequency.value=500,d=e.createGain(),d.gain.value=0,p.connect(w),w.connect(d),d.connect(f),p.start(),!0}function L(I,S,g,M,w="bandpass",a=1,O=0){let i=e.currentTime+O,Y=e.createBufferSource();Y.buffer=b;let D=e.createBiquadFilter();D.type=w,D.Q.value=a,D.frequency.setValueAtTime(S,i),D.frequency.exponentialRampToValueAtTime(Math.max(20,g),i+I);let q=e.createGain();q.gain.setValueAtTime(0,i),q.gain.linearRampToValueAtTime(M,i+Math.min(.02,I*.2)),q.gain.exponentialRampToValueAtTime(8e-4,i+I),Y.connect(D),D.connect(q),q.connect(f),Y.start(i,Math.random()*1.5),Y.stop(i+I+.05)}function P(I,S,g,M,w,a=f,O=0){let i=e.currentTime+O,Y=e.createOscillator();Y.type=I,Y.frequency.setValueAtTime(S,i),Y.frequency.exponentialRampToValueAtTime(Math.max(20,g),i+M);let D=e.createGain();D.gain.setValueAtTime(0,i),D.gain.linearRampToValueAtTime(w,i+.008),D.gain.exponentialRampToValueAtTime(8e-4,i+M),Y.connect(D),D.connect(a),Y.start(i),Y.stop(i+M+.05)}let H=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[55,60,62,65],[58,62,65,69],[57,60,64,67],[55,58,62,65],[48,52,55,58]],G=[41,40,38,43,46,45,43,36],V=I=>440*Math.pow(2,(I-69)/12),J=84,k=60/J;function h(I,S,g,M){for(let[w,a]of[[1,1],[2,.18]]){let O=e.createOscillator();O.type="sine",O.frequency.value=V(I)*w;let i=e.createGain();i.gain.setValueAtTime(0,S),i.gain.linearRampToValueAtTime(M*a,S+.02),i.gain.exponentialRampToValueAtTime(8e-4,S+g),O.connect(i),i.connect(R),O.start(S),O.stop(S+g+.05)}}function v(I,S){if(I==="k"){let g=e.createOscillator();g.frequency.setValueAtTime(120,S),g.frequency.exponentialRampToValueAtTime(45,S+.18);let M=e.createGain();M.gain.setValueAtTime(.5,S),M.gain.exponentialRampToValueAtTime(.001,S+.25),g.connect(M),M.connect(R),g.start(S),g.stop(S+.3)}else{let g=e.createBufferSource();g.buffer=b;let M=e.createBiquadFilter();M.type=I==="s"?"bandpass":"highpass",M.frequency.value=I==="s"?1800:7e3;let w=e.createGain(),a=I==="s"?.28:.07,O=I==="s"?.16:.04;w.gain.setValueAtTime(a,S),w.gain.exponentialRampToValueAtTime(.001,S+O),g.connect(M),M.connect(w),w.connect(R),g.start(S,Math.random()),g.stop(S+O+.02)}}function Z(){if(!e||!u)return;let I=e.currentTime+.25;for(_<e.currentTime&&(_=e.currentTime+.05);_<I;){let S=Math.floor(E/4)%8,g=E%4,M=_;if(g===0){for(let w of H[S])h(w,M+Math.random()*.02,k*3.6,.05);h(G[S]-12,M,k*1.8,.16)}g===2&&h(G[S]-12+7,M,k*1.2,.1),g===0&&v("k",M),g===2&&v("k",M+k*.5),(g===1||g===3)&&v("s",M),v("h",M),v("h",M+k*.66),(S*7+g*3)%5===0&&h(H[S][(g+S)%4]+12,M+k*.5,k*1.4,.035),_+=k,E++}}return{start(){C()&&(e.state==="suspended"&&e.resume().catch(()=>{}),c=!0)},get started(){return c},setSound(I){y=I,s&&s.gain.setTargetAtTime(I?.8:0,e.currentTime,.05)},setMusic(I){u=I,R&&R.gain.setTargetAtTime(I?.32:0,e.currentTime,.2)},suspend(){e&&e.state==="running"&&e.suspend().catch(()=>{})},resume(){e&&c&&e.state==="suspended"&&e.resume().catch(()=>{})},update(I,S,g,M){if(!e||!c)return;let w=e.currentTime,a=g?Math.min(1,Math.max(0,(I-6)/50)):0;n.gain.setTargetAtTime(a*a*.5,w,.08),r.frequency.setTargetAtTime(300+a*1700,w,.1),d.gain.setTargetAtTime(g?Math.min(.06,S*.06):0,w,.05),p.frequency.setTargetAtTime(60+S*40,w,.1),A-=M,A<=0&&(A=.1,Z())},sfx(I,S=1){if(!(!e||!c||!y))switch(I){case"fire":L(.12,5200,1400,.22,"bandpass",3),P("square",1500,600,.05,.03);break;case"catch":P("sine",180,90,.12,.18),L(.06,900,400,.08);break;case"release":L(.32,700,2600,.22*S,"bandpass",.8);break;case"perfect":L(.35,900,3200,.25,"bandpass",.8),P("triangle",880,1760,.18,.06),P("triangle",1320,2640,.2,.04,f,.06);break;case"dash":L(.3,3e3,300,.3,"bandpass",1.2),P("sawtooth",220,80,.2,.04);break;case"zip":L(.5,400,3e3,.18,"bandpass",2);break;case"land":P("sine",140,50,.18,.35*S),L(.1,1200,300,.15*S,"lowpass");break;case"bounce":P("sine",110,40,.35,.5),L(.25,600,120,.3,"lowpass"),P("square",220,180,.08,.04);break;case"wall":L(.18,2500,900,.12,"bandpass",2);break;case"kick":P("sine",200,80,.12,.2),L(.15,1500,3e3,.1);break;case"ring":P("triangle",988,988,.12,.08),P("triangle",1319,1319,.2,.07,f,.07);break;case"finish":[659,784,988,1319].forEach((g,M)=>P("triangle",g,g,.35,.07,f,M*.09));break;case"crane":P("sine",1568,1568,.25,.07),P("sine",2093,2093,.35,.05,f,.08);break;case"close":L(.2,1800,600,.12,"bandpass",1.5);break;case"radio":L(.08,2600,1800,.05,"bandpass",3),P("square",1320,1320,.05,.025,f,.06),P("square",990,990,.06,.025,f,.13);break;case"ui":P("square",1200,1200,.03,.03);break;case"uiback":P("square",700,700,.04,.03);break;case"chain":P("triangle",660+Math.min(12,S)*40,660+Math.min(12,S)*40,.08,.04);break;default:}},dispose(){try{e&&e.close()}catch{}e=null}}}var Ut={low:{name:"LOW",pixels:42e4,dot:5,hatch:0,traffic:.5},balanced:{name:"BALANCED",pixels:85e4,dot:6,hatch:1,traffic:1},high:{name:"HIGH",pixels:13e5,dot:6.5,hatch:1,traffic:1}},ro=()=>typeof navigator<"u"&&navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<820,so=e=>Ut[e]?e:ro()?"low":"balanced",la=e=>{for(;e>Math.PI;)e-=2*Math.PI;for(;e<-Math.PI;)e+=2*Math.PI;return e},io=new Int32Array(256);function ln(){try{return!!document.createElement("canvas").getContext("webgl2")}catch{return!1}}function fn(e,s={}){let f=s.onEvent||(()=>{}),R=s.onHud||(()=>{}),n=!!s.reduced,r={quality:"auto",sens:1,invertY:!1,assist:!0,sound:!0,music:!0,...s.settings||{}},d=new ba({canvas:e,antialias:!1,alpha:!1,stencil:!1,depth:!0,powerPreference:"high-performance"});d.setClearColor(0,0),d.info.autoReset=!1,d.autoClear=!0;let p=!1,b=o=>{o.preventDefault(),p=!0,f({type:"contextlost"})};e.addEventListener("webglcontextlost",b);let y=Ga(),u=y.S,c=new Yt,A=new Ra(66,1,.3,3e3),_=new te(new ft(1800,32,16),$a());_.frustumCulled=!1,_.renderOrder=-1,c.add(_);let E=so(r.quality),C=eo(y.city,c,{trafficScale:Ut[E].traffic}),L=ca(c),P=ca(c,{ghost:!0});P.setVisible(!1);let H=ao(c,y,{reduced:n}),G=oo(d);n&&(G.uniforms.uMis.value=0,G.uniforms.uBoil.value=0,Ee.uFlicker.value=0);let V=no();V.setSound(r.sound),V.setMusic(r.music);let J=1,k=0,h=0,v=16;function Z(){let o=Math.max(1,e.clientWidth),m=Math.max(1,e.clientHeight),B=Math.sqrt(Ut[E].pixels/(o*m));return Math.max(.4,Math.min(window.devicePixelRatio||1,2,B))*J}function I(){if(e.clientWidth<1||e.clientHeight<1)return;let o=e.clientWidth,m=e.clientHeight,B=Z();d.setPixelRatio(B),d.setSize(o,m,!1);let t=Math.max(1,Math.floor(o*B)),x=Math.max(1,Math.floor(m*B));G.setSize(t,x),Ee.uRes.value.set(t,x),Ee.uDot.value=Math.max(3.5,Ut[E].dot*x/900),G.uniforms.uHatch.value=Ut[E].hatch,A.aspect=o/m,A.updateProjectionMatrix()}let S=new ResizeObserver(I);S.observe(e),I();let g=new Set,M={swing:!1,dash:!1,zip:!1},w={mouseL:!1,lockLook:!1,dragLook:!1,lastLook:-9,stickX:0,stickY:0,touch:{swing:!1,dash:!1,zip:!1,dive:!1}},a={yaw:0,pitch:-.12,roll:0,fov:66,tx:0,ty:0,tz:0,init:!1,shake:0,lx:0,ly:0,lz:0},O=(o,m,B=.0024)=>{a.yaw-=o*B*r.sens,a.pitch-=m*B*r.sens*(r.invertY?-1:1),a.pitch=Math.max(-1.25,Math.min(.95,a.pitch)),w.lastLook=ce},i={KeyW:1,KeyA:1,KeyS:1,KeyD:1,ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1,Space:1,ShiftLeft:1,ShiftRight:1,KeyE:1,KeyC:1,ControlLeft:1,ControlRight:1,KeyQ:1};function Y(o){if(o.repeat&&i[o.code]){o.preventDefault();return}o.type==="keydown"?(i[o.code]&&(g.add(o.code),o.preventDefault(),ne(),o.code==="Space"&&(M.swing=!0),(o.code==="ShiftLeft"||o.code==="ShiftRight")&&(M.dash=!0),(o.code==="KeyE"||o.code==="KeyQ")&&(M.zip=!0)),o.code==="KeyR"&&(j==="run"||j==="free")&&(tt(),o.preventDefault()),(o.code==="Escape"||o.code==="KeyP")&&f({type:"escape"})):g.delete(o.code)}function D(o){if(!(j==="title"||Le)&&(ne(),o.button===0&&(w.mouseL=!0,M.swing=!0),o.button===2&&(w.dragLook=!0,o.preventDefault()),o.button===0&&!ro()&&document.pointerLockElement!==e&&e.requestPointerLock&&s.pointerLock!==!1))try{let m=e.requestPointerLock();m&&m.catch&&m.catch(()=>{})}catch{}}function q(o){o.button===0&&(w.mouseL=!1),o.button===2&&(w.dragLook=!1)}function ee(o){Le||j==="title"||(document.pointerLockElement===e?O(o.movementX,o.movementY):w.dragLook&&O(o.movementX,o.movementY,.004))}let ue=o=>o.preventDefault();function re(){g.clear(),w.mouseL=!1,w.dragLook=!1}window.addEventListener("keydown",Y),window.addEventListener("keyup",Y),e.addEventListener("mousedown",D),window.addEventListener("mouseup",q),window.addEventListener("mousemove",ee),e.addEventListener("contextmenu",ue),window.addEventListener("blur",re);function ne(){V.started||V.start()}let se={swing:!1,dash:!1,zip:!1,dive:!1,mx:0,my:0,start:!1,back:!1};function et(o){let m=navigator.getGamepads?navigator.getGamepads():null,B=null;if(m){for(let $=0;$<m.length;$++)if(m[$]&&m[$].connected){B=m[$];break}}if(!B){se.swing=se.dash=se.zip=se.dive=!1,se.mx=se.my=0;return}let t=$=>Math.abs($)>.15?$:0;se.mx=t(B.axes[0]||0),se.my=-t(B.axes[1]||0);let x=t(B.axes[2]||0),F=t(B.axes[3]||0);(x||F)&&O(x*900*o,F*700*o);let z=$=>!!(B.buttons[$]&&(B.buttons[$].pressed||B.buttons[$].value>.4));se.swing=z(0)||z(7)||z(5),se.dash=z(2)||z(4),se.zip=z(3),se.dive=z(1)||z(6);let N=z(9),Q=z(8);N&&!se.start&&f({type:"escape"}),Q&&!se.back&&(j==="run"||j==="free")&&tt(),se.start=N,se.back=Q,(se.swing||se.dash)&&ne()}function Qe(){let o=y.input,m=0,B=0;(g.has("KeyA")||g.has("ArrowLeft"))&&(m-=1),(g.has("KeyD")||g.has("ArrowRight"))&&(m+=1),(g.has("KeyW")||g.has("ArrowUp"))&&(B+=1),(g.has("KeyS")||g.has("ArrowDown"))&&(B-=1),m+=se.mx+w.stickX,B+=se.my+w.stickY,o.mx=Math.max(-1,Math.min(1,m)),o.my=Math.max(-1,Math.min(1,B)),o.swing=g.has("Space")||w.mouseL||se.swing||w.touch.swing||M.swing,o.dash=g.has("ShiftLeft")||g.has("ShiftRight")||se.dash||w.touch.dash||M.dash,o.zip=g.has("KeyE")||g.has("KeyQ")||se.zip||w.touch.zip||M.zip,M.swing=M.dash=M.zip=!1,o.dive=g.has("KeyC")||g.has("ControlLeft")||g.has("ControlRight")||se.dive||w.touch.dive,o.yaw=a.yaw,o.pitch=a.pitch+.12,o.zipCone=j==="tutorial"&&ve.step===3?.72:.9}let j="title",Le=!1,Ie=!1,l=!1,U=0,ce=0,me=0,Te=Bt(),Pe=null,ve={step:0,done:!1,t:0},dt=0;function Ct(){let o=u.pl;a.yaw=Math.atan2(-Math.sin(o.yaw),-Math.cos(o.yaw))+0,a.yaw=la(o.yaw+Math.PI),a.pitch=-.12,a.init=!1,y.input.yaw=a.yaw}function Be(o,m){j=o,Le=!1,U=0,me=0,g.clear(),w.mouseL=!1,H.detach(),o==="run"?(dt=m,y.startRun(m),Pe=s.ghosts&&s.ghosts[m]||null):o==="free"?(y.startFree(),Pe=null):o==="tutorial"?(y.startFree(),ve.step=0,ve.done=!1,ve.t=0,Pe=null):o==="title"&&(y.startRun(0),Pe=null);let B=u.pl;a.yaw=la(B.yaw+Math.PI),a.pitch=o==="run"||o==="title"?y.runs[u.run.idx].start.pitch:-.12,a.init=!1,w.lastLook=ce,y.input.yaw=a.yaw,Object.assign(Te,Bt()),l=o==="title",Ie=l,u.events.length=0}function tt(){j==="run"?Be("run",dt):j==="free"?Be("free"):j==="tutorial"&&Be("tutorial"),f({type:"restart"})}let Oe=new X;function st(o){let m=u.pl;switch(o.type){case"attach":V.sfx("fire"),setTimeout(()=>V.sfx("catch"),90),H.attach(m.lx,m.ly,m.lz);break;case"release":H.detach(),o.rising&&H.sticker(o.perfect?"perfect":"shu",m.x,m.y+1.6,m.z,o.perfect?1.1:1),V.sfx(o.perfect?"perfect":"release",Math.min(1,o.speed/40)),o.perfect&&!n&&!Ie&&(U=.12),j==="tutorial"&&ve.step===1&&o.lineT>.35&&qe();break;case"dash":H.detach(),H.sticker("byun",m.x,m.y+1.2,m.z,1),V.sfx("dash"),j==="tutorial"&&ve.step===2&&qe();break;case"zip":H.attach(m.zx,m.zy,m.zz),V.sfx("zip");break;case"perch":H.detach(),H.sticker("suta",m.x,m.y+1.5,m.z,.92),j==="tutorial"&&ve.step===3&&qe();break;case"land":{let B=Math.max(0,Math.min(1,((o.fall||0)-3)/18));Ie||H.puff(o.x??m.x,o.y??m.y,o.z??m.z,o.hard?1:.35+.4*B),o.hard&&H.sticker("don",m.x,m.y+1.2,m.z,1.08),!n&&!Ie&&(a.shake=Math.max(a.shake,o.hard?.55:.18*B)),V.sfx("land",o.hard?1:.5),H.detach();break}case"bounce":H.detach(),H.sticker("don",m.x,m.y+2,m.z,1.33),V.sfx("bounce"),Ie||H.puff(m.x,m.y-.2,m.z,.8),a.shake=n?0:Math.max(a.shake,.7);break;case"wall":H.detach(),H.sticker("zaza",m.x,m.y+1.2,m.z,.83),V.sfx("wall");break;case"kick":V.sfx("kick");break;case"vault":V.sfx("kick");break;case"close":V.sfx("close");break;case"ring":V.sfx(o.last?"finish":"ring");break;case"crane":V.sfx("crane"),H.sticker("crane",m.x,m.y+1.8,m.z,.92);break;case"style":o.chain>=3&&V.sfx("chain",o.chain);break;case"finish":j="results";break;default:}o.type==="attach"&&j==="tutorial"&&ve.step===0&&(ve.wait=!0),f(o)}function qe(){ve.step++,f({type:"tut",step:ve.step}),ve.step>=4&&(ve.done=!0)}function De(o,m,B,t){let x=-o*t,F=-m*t+.9,z=-B*t,N=a.tx+x,Q=a.tz+z,$=Ca(y.city,Math.min(a.tx,N)-1,Math.min(a.tz,Q)-1,Math.max(a.tx,N)+1,Math.max(a.tz,Q)+1,io),le=1;for(let fe=0;fe<$;fe++){let Ve=y.city.boxes[io[fe]];if(!na(Ve,a.tx,a.ty,a.tz,x,F,z,.45,0,le))continue;let Fe=0,we=le;for(let pe=0;pe<12;pe++){let be=(Fe+we)/2;na(Ve,a.tx,a.ty,a.tz,x,F,z,.45,0,be)?we=be:Fe=be}le=Math.max(.05,Fe*.96)}return a.ty+F*le<1.2&&(le=Math.min(le,Math.max(.05,(a.ty-1.2)/Math.max(.001,-F)))),le}let oe=new X,de=new X,Ne=new X;function ht(o,m,B,t){let x=u.pl,F=Math.hypot(x.vx,x.vy,x.vz);a.init||(a.tx=m,a.ty=B+1,a.tz=t,a.lx=a.ly=a.lz=0,a.init=!0);let z=j==="results"?2:16-6*Math.min(1,F/45),N=1-Math.exp(-o*z),Q=n||j==="results"?0:.055,$=1-Math.exp(-o*3),le=ae=>Math.max(-2.4,Math.min(2.4,ae*Q));a.lx+=(le(x.vx)-a.lx)*$,a.ly+=(le(x.vy)*.5-a.ly)*$,a.lz+=(le(x.vz)-a.lz)*$,a.tx+=(m+a.lx-a.tx)*N,a.ty+=(B+1+a.ly-a.ty)*N,a.tz+=(t+a.lz-a.tz)*N;let fe=ce-w.lastLook<1.1,Ve=Math.atan2(-x.vx,-x.vz),Fe=Math.hypot(x.vx,x.vz);if(Ie)a.yaw+=la(y.input.yaw-a.yaw)*Math.min(1,o*5);else if(r.assist&&!fe&&j!=="results"){let ae=u.run&&!u.run.done&&j==="run"?y.runs[u.run.idx].rings[u.run.next]:null;(Fe>6||ae&&x.mode!==K.GROUND)&&qa(a,x,o,ae)}j==="results"&&(a.yaw+=o*.15);let we=4.9+Math.min(F,60)*.03+(x.mode===K.GROUND?-.4:0)+(A.aspect<1?2.2*(1-A.aspect):0),pe=null;for(let ae=0;ae<6;ae++){let $e=a.yaw+(ae===2?.55:ae===3?-.55:ae===4?1.1:0)-0,Zt=ae===0?a.pitch:ae===5?-1.3:Math.min(a.pitch,-.75),fa=Math.cos(Zt),co=Math.sin(Zt),ua=-Math.sin($e)*fa,da=co,ha=-Math.cos($e)*fa,Xt=De(ua,da,ha,we);if((!pe||Xt*we>pe.d+.3)&&(pe={d:Xt*we,t:Xt,fx:ua,fy:da,fz:ha,c:ae}),Xt*we>2.8)break}de.set(pe.fx,pe.fy,pe.fz);let be=pe.t,We=-de.x*we,he=-de.y*we+.9,ke=-de.z*we,ie=be;a.t=a.t===void 0||ie<a.t?ie:a.t+(ie-a.t)*Math.min(1,o*2.5);let Me=a.tx+We*a.t,T=Math.max(1,a.ty+he*a.t),W=a.tz+ke*a.t;if(pe.c!==a.lastC&&a.px!==void 0&&(a.blend=1),a.blend=Math.max(0,(a.blend||0)-o*3.5),a.blend>0){let ae=a.blend*a.blend;Me+=(a.px-Me)*ae,T+=(a.py-T)*ae,W+=(a.pz-W)*ae}a.lastC=pe.c,a.px=Me,a.py=T,a.pz=W;let ze=0;if(a.shake>0){a.shake=Math.max(0,a.shake-o*1.8);let ae=a.shake*a.shake,$e=ce;Me+=ae*.45*(Math.sin($e*39.3)*.6+Math.sin($e*67.1+1.1)*.4),T+=ae*.35*(Math.sin($e*47.7+2.3)*.6+Math.sin($e*73.9)*.4),ze=ae*.05*Math.sin($e*55.1+.4)}A.position.set(Me,T,W);let _e=A.aspect<1?-1.1*(1-A.aspect)-.2:.3;Ne.set(a.tx+de.x*6,a.ty+de.y*6+_e,a.tz+de.z*6),A.lookAt(Ne);let He=0;if(!n&&x.mode===K.SWING){oe.set(x.ax-x.x,0,x.az-x.z);let ae=Math.cos(a.yaw),$e=-Math.sin(a.yaw),Zt=(oe.x*ae+oe.z*$e)/Math.max(x.L,1);He=Math.max(-.17,Math.min(.17,-Zt*.32*Math.min(1,F/30)))}a.roll+=(He-a.roll)*Math.min(1,o*(He===0?2:3.5)),A.rotateZ(a.roll+ze);let Kt=62+Math.max(0,Math.min(1,(F-14)/44))*(n?8:12);a.fov+=(Kt-a.fov)*Math.min(1,o*2.5),Math.abs(A.fov-a.fov)>.05&&(A.fov=a.fov,A.updateProjectionMatrix())}function mt(){Ie?((!u.run||u.run.done)&&l&&(y.startRun((u.run?u.run.idx+1:0)%3),Object.assign(Te,Bt())),_a(Te,y,y.input,Xe)):Qe(),y.step();for(let o=0;o<u.events.length;o++)st(u.events[o]);u.events.length=0,j==="tutorial"&&(ve.t+=Xe,ve.step===0&&u.pl.mode===K.SWING&&u.pl.lineT>.5&&qe())}let pt=new X,Nt=new X,vt=new X,Pt=new X,zt=0;function Tt(o,m,B=!1){let t=u.pl,x=t.px+(t.x-t.px)*m,F=t.py+(t.y-t.py)*m,z=t.pz+(t.z-t.pz)*m,N=u.t;if(Ee.uTime.value=N,B||ht(o,x,F,z),Ee.uCamPos.value.copy(A.position),L.update(t,x,F,z,N),L.root.updateMatrixWorld(!0),L.handWorld(t.mode===K.ZIP?1:t.hand,pt),Pe&&j==="run"&&u.run&&u.run.started){let pe=u.run.t*10,be=Math.floor(pe),We=pe-be,he=Pe,ke=he.length/5;if(be+1<ke){let ie=be*5,Me=ie+5,T=(he[ie]+(he[Me]-he[ie])*We)/10,W=(he[ie+1]+(he[Me+1]-he[ie+1])*We)/10,ze=(he[ie+2]+(he[Me+2]-he[ie+2])*We)/10,_e={mode:he[ie+4],vx:he[Me]-he[ie],vy:he[Me+1]-he[ie+1],vz:he[Me+2]-he[ie+2],yaw:he[ie+3]/100,ax:T,ay:W+30,az:ze,L:30,x:T,y:W,z:ze,hand:1,side:1,rollT:0,landT:9,dashT:9,releaseT:9,kickT:9,dive:!1,wnx:0,wnz:1,zx:T,zy:W,zz:ze};P.setVisible(!0),P.update(_e,T,W,ze,N)}else P.setVisible(!1)}else P.setVisible(!1);let Q=j==="run"||j==="free"||j==="tutorial",$=y.city.anchors,le=Q&&t.aim>=0&&t.mode!==K.SWING&&t.mode!==K.ZIP;le&&Nt.set($[t.aim*4],$[t.aim*4+1],$[t.aim*4+2]);let fe=y.city.perches,Ve=Q&&t.zipAim>=0&&t.mode!==K.ZIP;Ve&&vt.set(fe[t.zipAim*4],fe[t.zipAim*4+1]+1.2,fe[t.zipAim*4+2]),t.mode===K.SWING?Pt.set(t.lx,t.ly,t.lz):t.mode===K.ZIP&&Pt.set(t.zx,t.zy,t.zz);let Fe=null;if(u.run&&!u.run.done&&(j==="run"||j==="title")){let pe=y.runs[u.run.idx].rings;Fe={next:pe[u.run.next],after:pe[u.run.next+1]}}let we=Math.hypot(t.vx,t.vy,t.vz);H.update({cue:Q&&!n?sa(t):!1,cueStatic:Q&&n&&sa(t),camera:A,dt:o,t:N,pl:t,handPos:pt,aimPos:le?Nt:null,zipPos:Ve?vt:null,rings:Fe,cranesHidden:j==="free"?u.cranes:!0,roofY:Pa(y.city,x,z,F),speed:we,hx:x,hy:F,hz:z,lineAnchor:t.mode===K.SWING||t.mode===K.ZIP?Pt:null}),C.update(N,o),G.uniforms.uTime.value=N,G.uniforms.uFrame.value=Math.floor(N*12),G.uniforms.uSpeed.value=n?0:Math.max(0,Math.min(1,(we-34)/26)),G.uniforms.uPanel.value=U>0?1:0,d.info.reset(),G.render(c,A),zt-=o,zt<=0&&(zt=1/30,R(it(we)))}let je=new X;function it(o){let m=u.pl,B={phase:j,speed:o,dash:m.dash,mode:m.mode,chain:u.style.chain,score:u.style.score,cranes:u.craneCount,totalCranes:y.cranes.length,tut:ve.step,canZip:m.zipAim>=0,canSwing:m.aim>=0||m.mode===K.SWING,noLine:(j==="run"||j==="free"||j==="tutorial")&&m.mode===K.AIR&&m.aim<0&&m.zipAim<0};if(u.run){B.t=u.run.t,B.ring=u.run.next,B.rings=y.runs[u.run.idx].rings.length,B.run=u.run.idx,B.started=u.run.started;let t=y.runs[u.run.idx].rings[u.run.next];if(t&&!u.run.done){B.dist=Math.hypot(t.x-m.x,t.y-m.y,t.z-m.z),je.set(t.x,t.y,t.z).project(A);let x=je.z>1,F=je.x,z=je.y;x&&(F=-F,z=-z),B.on=!x&&Math.abs(F)<.92&&Math.abs(z)<.88,B.sx=F,B.sy=z,B.rr=At/Math.max(1,B.dist*Math.tan(A.fov*Math.PI/360)),B.ang=Math.atan2(z,F)}}return B}let Ae=0,at=0,bt=!1;function _t(o){if(Ae=requestAnimationFrame(_t),p||!e.clientWidth||!e.clientHeight)return;let m=Math.min(.1,Math.max(0,(o-at)/1e3||0));if(at=o,ce+=m,v+=(m*1e3-v)*.05,r.quality==="auto"&&(v>22?(k+=m,h=0):v<14?(h+=m,k=0):(k=Math.max(0,k-m),h=Math.max(0,h-m)),k>2&&J>.55&&(J=Math.max(.55,J*.85),k=0,I()),h>6&&J<1&&(J=Math.min(1,J*1.1),h=0,I())),et(m),!Le&&j!=="results")if(U>0)U-=m;else{me+=m;let B=0;for(;me>=Xe&&B<12;)mt(),me-=Xe,B++;B===12&&(me=0)}V.update(Math.hypot(u.pl.vx,u.pl.vy,u.pl.vz),u.pl.mode===K.SWING?Math.min(1,Math.hypot(u.pl.vx,u.pl.vy,u.pl.vz)/45):0,!Le&&j!=="title",m),Tt(m,Math.min(1,me/Xe))}function Ot(){bt||(bt=!0,at=performance.now(),Ae=requestAnimationFrame(_t))}function qt(){bt=!1,cancelAnimationFrame(Ae)}function jt(){document.hidden?(j!=="title"&&j!=="results"&&!Le&&f({type:"escape",hidden:!0}),V.suspend()):V.resume()}document.addEventListener("visibilitychange",jt),Be("title"),Ot();let kt={sim:y,S:u,camera:A,renderer:d,scene:c,get phase(){return j},get paused(){return Le},begin:Be,restart:tt,pause(o){Le=o,g.clear(),w.mouseL=!1;for(let m in w.touch)w.touch[m]=!1;w.stickX=0,w.stickY=0,o&&document.pointerLockElement===e&&document.exitPointerLock?.()},setSettings(o){let m=E;r={...r,...o},V.setSound(r.sound),V.setMusic(r.music),E=so(r.quality),(m!==E||o.quality)&&(J=1,I())},get settings(){return r},audioStart:ne,sfx:o=>V.sfx(o),touch:{stick(o,m){w.stickX=o,w.stickY=m},look(o,m){O(o,m,.005)},button(o,m){w.touch[o]=m,m&&(ne(),o in M&&(M[o]=!0))}},tutorial:ve,setGhosts(o){s.ghosts=o},advance(o){let m=Math.round(o/Xe);for(let B=0;B<m;B++){U>0?U-=Xe:j!=="results"&&!Le&&mt(),ce+=Xe;let t=u.pl;ht(Xe,t.x,t.y,t.z)}return me=0,Tt(Math.max(Xe,o),1,!0),kt.state()},freeze(o){U=o,Tt(0,1)},bot(o){Ie=!!o,Object.assign(Te,Bt())},look:(o,m)=>{a.yaw=o,m!==void 0&&(a.pitch=m),w.lastLook=ce},state(){let o=u.pl;return{phase:j,paused:Le,t:u.t,mode:["air","swing","wall","ground","zip"][o.mode],pos:[o.x,o.y,o.z],vel:[o.vx,o.vy,o.vz],speed:Math.hypot(o.vx,o.vy,o.vz),aim:o.aim,zipAim:o.zipAim,dash:o.dash,run:u.run?{idx:u.run.idx,t:u.run.t,next:u.run.next,done:u.run.done,rings:y.runs[u.run.idx].rings.length}:null,chain:u.style.chain,cranes:u.craneCount,tut:ve.step,quality:E,scale:J,fps:Math.round(1e3/v)}},stats(){return{calls:d.info.render.calls,tris:d.info.render.triangles,geometries:d.info.memory.geometries,textures:d.info.memory.textures,pixels:Math.round(G.rt.width*G.rt.height)}},dispose(){qt(),S.disconnect(),document.removeEventListener("visibilitychange",jt),window.removeEventListener("keydown",Y),window.removeEventListener("keyup",Y),e.removeEventListener("mousedown",D),window.removeEventListener("mouseup",q),window.removeEventListener("mousemove",ee),e.removeEventListener("contextmenu",ue),window.removeEventListener("blur",re),e.removeEventListener("webglcontextlost",b),document.pointerLockElement===e&&document.exitPointerLock?.(),H.dispose(),L.dispose(),P.dispose(),C.dispose(),G.dispose(),_.geometry.dispose(),_.material.dispose(),V.dispose(),d.dispose(),d.forceContextLoss?.()}};return kt}export{Ut as QUALITY,fn as createIto,ro as isPhone,so as resolveQuality,ln as webglOk};
