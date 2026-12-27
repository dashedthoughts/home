// Grandstands: concrete steps, a roof, and a few thousand people drawn by one shader. They sway, some hold up a light, cameras go off.
import * as THREE from 'three';
import { main, sample, LAP_LENGTH } from '../../track/circuit.js';
import { U, COMMON } from '../lib.js';
import { Batch, quad, beam, rgb } from '../batch.js';

export function crowdMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...U, uCheer: { value: 0 }, uFlash: { value: 1 } },
    vertexShader: 'attribute vec4 aC; varying vec4 vC; varying vec3 vWp; void main(){ vC = aC; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `${COMMON}
      uniform float uCheer, uFlash; varying vec4 vC; varying vec3 vWp; // metres along the row, height 0..1 of 1.5 m, row, colour of the stand
      void main(){
        float seat = floor(vC.x / .56), id = seat + vC.z * 173.; vec2 f = vec2((fract(vC.x / .56) - .5) * .56, vC.y * 1.5);
        float fw = fwidth(vC.x), far = smoothstep(.12, .5, fw);
        float here = step(.09, h11(id * 1.7)), hop = here * (.05 + .16 * uCheer) * max(0., sin(uTime * (3. + 3. * h11(id * 3.1)) + id * 1.9)); f.y -= hop; f.x += (h11(id * 5.3) - .5) * .1;
        float head = step(length((f - vec2(0., 1.02)) / vec2(.105, .135)), 1.), body = step(abs(f.x), .21 - .07 * smoothstep(.7, .88, f.y)) * step(f.y, .88);
        float up = step(.86, h11(id * 7.7 + floor(uTime * .4 + h11(id) * 5.))), arm = up * step(abs(abs(f.x) - .19), .045) * step(.7, f.y) * step(f.y, 1.3);
        float stick = step(.93, h11(id * 9.1)) * step(abs(f.x - .2), .025) * step(1.05, f.y) * step(f.y, 1.45);
        float k = h11(id * 11.3); vec3 shirt = k < .3 ? vec3(.5, .5, .52) : k < .48 ? vec3(.5, .03, .04) : k < .6 ? vec3(.04, .09, .36) : k < .7 ? vec3(.5, .32, .03) : vec3(.05, .05, .065);
        vec3 skin = vec3(.42, .25, .17), hair = vec3(.02);
        vec3 c = body * shirt; c = mix(c, f.y > 1.05 ? hair : skin, head); c = mix(c, skin, arm);
        float a = here * max(max(head, body), max(arm, stick)); vec3 tip = mix(vec3(1., .18, .3), vec3(.2, .85, 1.), step(.5, h11(floor(vC.w * 7. + .5) * .143 + .3)));
        vec3 avg = shirt * .3 + .02; c = mix(c, avg, far); a = mix(a, here * step(vC.y, .62), far);
        // a camera: one seat, one twentieth of a second
        float t = floor(uTime * 14.), fl = uFlash * step(.9994 - .0009 * uCheer, h21(vec2(floor(id / (1. + 3. * far)), t))) * step(length(f - vec2(0., .95)), mix(.2, .8, far));
        if (a < .5 && fl < .5) discard;
        vec3 col = c * (uAmb * 1.4 + vec3(.95, .97, 1.) * (.3 + .3 * vC.y)); col += tip * stick * 1.4 * (1. - far) + tip * far * .035; col += vec3(1., .98, .95) * fl * 7.;
        col += c * sunFall(vWp, vec3(0., 1., 0.), sunSeen(vWp, vec3(0., 1., 0.))); // SUN
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}
export const crowdBatch = () => new Batch({ position: 3, aC: 4 });

/** a stand along the lap from s0 to s1 on one side. rows, roof (true/false), back: metres from the wall to the first row */
export function stand(ctx, { s0, s1, side, rows = 12, roof = true, back = 3.4, color = '#ff4d6d', rise = 0.62, first = 1.6 }) {
  const { S, crowd, land, taken } = ctx, step = 8, o = {}, sec = [], CON = [0.13, 0.133, 0.145], DK = [0.035, 0.036, 0.045], led = rgb(color, 0.9), deep = 0.92;
  const at = (s) => { sample(main, s, o); const w = side < 0 ? o.wl + o.gl : o.wr + o.gr, c = Math.cos(o.h), n = Math.sin(o.h), ox = o.x, oy = o.y, oz = o.z; return { s, h: o.h, y: oy, p: (d, y) => { const x = side * (w + 0.55 + d); return [ox + c * x, oy + y, oz + n * x]; } }; };
  for (let s = s0; s <= s1 + 0.1; s += step) { const q = at(s), e = q.p(back + rows * deep + 2.5, 0); if (land.out(e[0], e[2]) < 5) { if (sec.length > 1) break; sec.length = 0; continue; } sec.push(q); taken.push([e[0], e[2], 13], [q.p(back + 2, 0)[0], q.p(back + 2, 0)[2], 9]); }
  if (sec.length < 3) return null;
  const top = first + rows * rise, D = back + rows * deep; let u = 0;
  for (let i = 0; i < sec.length; i++) {
    const A = sec[i], B = sec[i + 1], b = S.at(...[0, 2].map((k) => A.p(D / 2, 0)[k]));
    if (roof && i % 2 === 0) { beam(b, ...A.p(D + 0.4, -3), ...A.p(D + 0.4, top + 7.5), 0.55, CON); beam(b, ...A.p(D + 0.4, top + 7.3), ...A.p(back - 1.5, top + 6), 0.34, CON); beam(b, ...A.p(D + 0.4, top + 3.6), ...A.p(back + 5, top + 6.4), 0.2, CON); }
    if (!B) break;
    const face = (d0, y0, d1, y1, c, g = 0, sh = true) => { const p = [A.p(d0, y0), B.p(d0, y0), B.p(d1, y1), A.p(d1, y1)]; if (side < 0) quad(b, p[0], p[1], p[2], p[3], c, g, sh); else quad(b, p[1], p[0], p[3], p[2], c, g, sh); };
    face(back, -2.5, back, first, CON); face(back - 0.02, first - 0.42, back - 0.02, first - 0.24, led, 0.35);
    const cb = crowd.at(...[0, 2].map((k) => A.p(D / 2, 0)[k])), len = Math.hypot(B.p(back, 0)[0] - A.p(back, 0)[0], B.p(back, 0)[2] - A.p(back, 0)[2]);
    for (let r = 0; r < rows; r++) {
      const d = back + r * deep, y = first + r * rise; face(d, y, d + deep, y, [0.06, 0.062, 0.072]); face(d + deep, y, d + deep, y + rise, [0.085, 0.087, 0.1]);
      if (i % 5 === 4 && r) continue; // a stair every so often
      const P = [A.p(d + 0.45, y), B.p(d + 0.45, y), B.p(d + 0.45, y + 1.5), A.p(d + 0.45, y + 1.5)], n = cb.n;
      P.forEach((p, k) => { cb.a.position.push(...p); cb.a.aC.push(u + (k === 1 || k === 2 ? len : 0), k > 1 ? 1 : 0, r + s0, (s0 % 7) / 7); }); cb.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); cb.n += 4;
    }
    u += len; face(D + 0.2, -3, D + 0.2, top + (roof ? 1.2 : 1), DK);
    { const p = [B.p(D + 0.5, -3), A.p(D + 0.5, -3), A.p(D + 0.5, top + (roof ? 7.4 : 1)), B.p(D + 0.5, top + (roof ? 7.4 : 1))]; quad(b, ...(side < 0 ? p : [p[1], p[0], p[3], p[2]]), [0.045, 0.047, 0.058]); }
    if (roof) { face(back - 1.8, top + 6.1, D + 0.8, top + 7.6, [0.16, 0.165, 0.18], 0, false); face(back - 1.8, top + 5.75, back - 1.8, top + 6.1, led, 0.5); face(back + 3, top + 6.3, back + 3.4, top + 6.34, [0.95, 0.97, 1], 0.5); }
  }
  const mid = sec[sec.length >> 1]; return { top: top + (roof ? 7.6 : 1), roofed: roof, mid, D, back, at, first: sec[0], last: sec[sec.length - 1], L: LAP_LENGTH };
}
