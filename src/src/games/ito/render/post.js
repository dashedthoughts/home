// ITO post: what the camera does to the drawing.
//   a thin line in the drawing's own colour where the object/face ID (alpha) or the depth changes, a little firmer on the courier;
//   the wet street mirrors what stands on it; lights bloom the way they do on film; a grade, soft grain, speed streaks.
import * as THREE from 'three';
import { shared } from './materials.js';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function createPost(renderer, opts = {}) {
  const lean = !!opts.lean;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false, samples: 0 });
  rt.texture.minFilter = THREE.NearestFilter; rt.texture.magFilter = THREE.NearestFilter; rt.texture.generateMipmaps = false;
  rt.depthTexture = new THREE.DepthTexture(4, 4);
  rt.depthTexture.type = THREE.UnsignedIntType;
  const small = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), B = [small(), small(), small(), small(), small()]; // 1/4 1/8 1/16, then back up 1/8 1/4
  const wetRT = small();
  const uniforms = {
    tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, tGlow: { value: B[4].texture }, tWet: { value: wetRT.texture },
    uPx: { value: new THREE.Vector2(1 / 4, 1 / 4) }, uRes: { value: new THREE.Vector2(4, 4) },
    uNear: { value: 0.3 }, uFar: { value: 3000 }, uVP: { value: new THREE.Matrix4() }, uIVP: { value: new THREE.Matrix4() }, uCamPos: shared.uCamPos,
    uZen: shared.uZen, uMid: shared.uMid, uHor: shared.uHor, uGlowC: shared.uGlowC, uSun: shared.uSun, uNz: shared.uNz,
    uLine: { value: 1.4 }, uGrain: { value: 1 }, uSpeed: { value: 0 }, uTime: shared.uTime, uFrame: { value: 0 }, uBoil: { value: 1 }, uFlash: { value: 0 }, uVig: { value: 0.5 }, uGlowK: { value: 1 }, uWetOn: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, vertexShader: VS,
    fragmentShader: /* glsl */ `
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tGlow; uniform sampler2D tWet; uniform sampler2D uNz; uniform vec2 uPx; uniform vec2 uRes;
      uniform float uNear; uniform float uFar; uniform float uLine; uniform float uGrain; uniform float uSpeed; uniform float uTime; uniform float uFrame; uniform float uBoil; uniform float uFlash; uniform float uVig; uniform float uGlowK; uniform float uWetOn;
      uniform mat4 uVP; uniform mat4 uIVP; uniform vec3 uCamPos; uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlowC; uniform vec3 uSun;
      varying vec2 vUv;
      float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      float plain(float a) { float i = floor(a * 255.0 + 0.5); return i > 251.5 ? 1.0 : i; } // the ground's four kinds of wet are one thing to the line
      void main() {
        vec2 uv = vUv; vec4 c0 = textureLod(tColor, uv, 0.0); vec3 col = c0.rgb;
        float raw = floor(c0.a * 255.0 + 0.5), idc = plain(c0.a), zc = lin(textureLod(tDepth, uv, 0.0).x);
        // ---- the wet street, mirrored small and laid back soft ----
        if (raw > 251.5 && uWetOn > 0.5) {
          float wet = (raw - 252.0) / 3.0; vec4 fp = uIVP * vec4(uv * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize(fp.xyz / fp.w - uCamPos); vec3 g = uCamPos + rd * min(-uCamPos.y / min(rd.y, -1e-4), 4000.0);
          vec2 rip = textureLod(uNz, g.xz / 7.0, 0.0).rg + textureLod(uNz, g.xz / 2.3 + 0.4, 0.0).gb - 1.0, w = rip * vec2(0.006, 0.014) * (1.3 - wet) * smoothstep(90.0, 10.0, zc); vec3 refl = vec3(0.0); float sum = 0.0;
          for (int k = -3; k <= 3; k++) { float y = float(k), q = exp(-y * y * 0.16); vec4 t = textureLod(tWet, uv + w + vec2(0.0, y * uPx.y * 5.0), 0.0); refl += t.rgb * q * t.a; sum += q * t.a; }
          refl /= max(sum, 1e-3); float fr = 0.14 + 0.86 * pow(1.0 - clamp(-rd.y, 0.0, 1.0), 4.0);
          col = mix(col, refl, step(0.01, sum) * clamp(fr * (0.22 + 0.95 * wet) * smoothstep(0.0, 0.34, wet), 0.0, 0.88) * (1.0 - smoothstep(180.0, 420.0, zc)));
        }
        // ---- the line ----
        float e = 0.0, e2 = 0.0; vec3 avg = vec3(0.0); vec2 d1 = uPx * uLine;
        for (int k = 0; k < 4; k++) {
          vec2 o = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
          vec4 cw = textureLod(tColor, uv + o * d1, 0.0), cn = ${lean ? 'cw' : 'textureLod(tColor, uv + o * uPx, 0.0)'}; float id = plain(cw.a), z = lin(textureLod(tDepth, uv + o * d1, 0.0).x);
          avg += cn.rgb * 0.25; float dz = abs(z - zc) / max(min(z, zc), 1.0), inner = step(z, zc + 0.01);
          e += max(abs(id - idc) > 0.5 ? 1.0 : 0.0, smoothstep(0.06, 0.14, dz)) * (abs(id - idc) > 0.5 && dz < 0.004 ? 0.62 : 1.0);
          float hn = step(231.5, id) * step(id, 250.5), hc = step(231.5, idc) * step(idc, 250.5); if (max(hn, hc) > 0.5 && abs(hn - hc) > 0.5) e2 += 1.0;
        }
        float cloth = step(abs(raw - 246.0), 0.5), seam = clamp(e * 0.5, 0.0, 1.0); col = mix(col, avg, seam * 0.5 * (1.0 - 0.7 * cloth) * step(raw, 251.5));
        float hero = step(231.5, idc) * step(idc, 250.5), lum = dot(col, vec3(0.3, 0.55, 0.15));
        float press = 0.72 + 0.5 * (hash(floor(gl_FragCoord.xy / (uLine * 9.0))) - 0.5), fade = mix(mix(0.78, 0.3, smoothstep(40.0, 260.0, zc)) * press, 0.9, hero) * (1.0 - smoothstep(500.0, 1100.0, zc));
        fade *= 1.0 - 0.55 * smoothstep(0.55, 0.9, lum) * (1.0 - hero); // light eats the line
        fade *= 1.0 - 0.75 * cloth; // the scarf keeps its red however thin it turns
        vec3 ink = col * vec3(0.3, 0.27, 0.38) + vec3(0.008, 0.006, 0.02);
        col = mix(col, ink, max(seam * fade, clamp(e2 * 0.5, 0.0, 1.0) * 0.85 * (1.0 - 0.8 * cloth)));
        // ---- light on film ----
        vec3 gl = texture2D(tGlow, uv).rgb * uGlowK; col = 1.0 - (1.0 - min(col, 1.0)) * (1.0 - gl * vec3(0.9, 0.74, 0.7));
        // ---- speed: thin streaks from the edge, drawn on twos ----
        vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float r1 = length(p); if (uSpeed > 0.02 && r1 > 0.46) { float an = atan(p.y, p.x) * 90.0, n = hash(vec2(floor(an), uFrame));
        float streak = step(0.9, n) * smoothstep(0.46, 0.95, r1) * smoothstep(0.0, 0.4, fract(an)) * (1.0 - smoothstep(0.6, 1.0, fract(an)));
        col = mix(col, vec3(0.92, 0.9, 1.0), streak * uSpeed * 0.2); }
        // ---- the grade: cold in the dark, warm in the light, black that is never quite black ----
        col = max(col, 0.0); lum = dot(col, vec3(0.3, 0.55, 0.15));
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.36); col += mix(vec3(0.014, 0.018, 0.042), vec3(0.018, 0.004, -0.012), smoothstep(0.0, 0.75, lum));
        vec2 q = uv - 0.5; col *= 1.0 - dot(q, q) * uVig;
        float gr = hash(floor(gl_FragCoord.xy / max(1.0, uLine * 0.75)) + uBoil * floor(uFrame) * 7.0) - 0.5; col += gr * 0.034 * uGrain * (1.0 - 0.5 * lum);
        gl_FragColor = vec4(col + uFlash, 1.0);
      }`,
  });
  // the mirror: march from the street up into the picture that has just been drawn, at a third of its size
  const wetMat = new THREE.ShaderMaterial({ uniforms: { ...uniforms, tWet: { value: null } }, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: /* glsl */ `
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tGlow; uniform vec2 uPx; uniform float uNear; uniform float uFar; uniform mat4 uVP; uniform mat4 uIVP; uniform vec3 uCamPos; uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlowC; uniform vec3 uSun; varying vec2 vUv;
      float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      vec3 skyCol(vec3 d) {
        float h = max(d.y, 0.0), to = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-4)), normalize(uSun.xz + vec2(1e-4))), w = to * to * to;
        vec3 c = mix(mix(mix(uHor, uMid, 0.5 * (1.0 - to)), uGlowC, w * 0.92), uMid, smoothstep(0.0, 0.17 + 0.16 * w, h)); return mix(c, uZen, smoothstep(0.1, 0.72, h));
      }
      void main() {
        vec2 uv = vUv; float raw = floor(textureLod(tColor, uv, 0.0).a * 255.0 + 0.5); vec4 outc = vec4(0.0);
        vec4 fp = uIVP * vec4(uv * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize(fp.xyz / fp.w - uCamPos); float down = min(rd.y, -1e-4); vec3 g = uCamPos + rd * min(-uCamPos.y / down, 4000.0);
        if (raw > 251.5) {
          vec3 r = vec3(rd.x, -rd.y, rd.z); float t = 0.4, hitK = 0.0, jit = ign(gl_FragCoord.xy), t0 = 0.0, t1 = 0.0; vec2 huv = vec2(0.5);
          for (int i = 0; i < ${lean ? 11 : 20}; i++) {
            float st = t * ${lean ? '0.5' : '0.28'} + 0.3, tt = t + st * jit; vec4 q = uVP * vec4(g + r * tt, 1.0); vec2 s = q.xy / max(q.w, 1e-3) * 0.5 + 0.5; float sz = lin(textureLod(tDepth, s, 0.0).x), id = textureLod(tColor, s, 0.0).a;
            if (hitK < 0.5 && q.w > 0.0 && s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && sz < q.w && sz > q.w - st * 2.0 - 1.5 && id < 0.985) { hitK = 1.0; huv = s; t0 = max(tt - st, 0.0); t1 = tt; }
            t += st;
          }
          for (int i = 0; i < 4; i++) { float m = (t0 + t1) * 0.5; vec4 q = uVP * vec4(g + r * m, 1.0); vec2 s = q.xy / max(q.w, 1e-3) * 0.5 + 0.5; if (hitK > 0.5) { if (lin(textureLod(tDepth, s, 0.0).x) < q.w) { t1 = m; huv = s; } else t0 = m; } }
          vec3 miss = mix(uMid * 0.42, skyCol(r), smoothstep(0.12, 0.6, r.y)), m1 = textureLod(tColor, huv, 0.0).rgb + textureLod(tGlow, huv, 0.0).rgb * 0.7;
          vec2 e = smoothstep(vec2(0.0), vec2(0.08), huv) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - huv); outc = vec4(mix(miss, m1, hitK * e.x * e.y), 1.0);
        }
        gl_FragColor = outc;
      }` });
  // the last pass smooths the steps off every edge
  const outRT = small(), smooth = new THREE.ShaderMaterial({ uniforms: { tA: { value: outRT.texture }, uPx: uniforms.uPx }, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: /* glsl */ `uniform sampler2D tA; uniform vec2 uPx; varying vec2 vUv; float L(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
    void main() {
      vec3 m = textureLod(tA, vUv, 0.0).rgb; float a = L(textureLod(tA, vUv + uPx * vec2(-0.5, -0.5), 0.0).rgb), b = L(textureLod(tA, vUv + uPx * vec2(0.5, -0.5), 0.0).rgb), c = L(textureLod(tA, vUv + uPx * vec2(-0.5, 0.5), 0.0).rgb), d = L(textureLod(tA, vUv + uPx * vec2(0.5, 0.5), 0.0).rgb), l = L(m);
      float lo = min(l, min(min(a, b), min(c, d))), hi = max(l, max(max(a, b), max(c, d))); vec2 dir = vec2(c + d - a - b, a + c - b - d);
      dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03, 0.008)), -8.0, 8.0) * uPx;
      vec3 A = 0.5 * (textureLod(tA, vUv - dir / 6.0, 0.0).rgb + textureLod(tA, vUv + dir / 6.0, 0.0).rgb), D = A * 0.5 + 0.25 * (textureLod(tA, vUv - dir * 0.5, 0.0).rgb + textureLod(tA, vUv + dir * 0.5, 0.0).rgb); float q = L(D);
      vec3 e = q < lo || q > hi ? A : D; gl_FragColor = vec4(mix(m, e, smoothstep(0.03, 0.07, hi - lo)), 1.0); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const pscene = new THREE.Scene(); pscene.add(quad);
  const pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // the glow: bright things only, down three sizes and back up
  const U = (o) => ({ tA: { value: null }, tB: { value: null }, uP: { value: new THREE.Vector2() }, ...o });
  const pick = new THREE.ShaderMaterial({ uniforms: U(), depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: /* glsl */ `uniform sampler2D tA; uniform vec2 uP; varying vec2 vUv;
    vec3 br(vec2 o) { vec4 c = textureLod(tA, vUv + o * uP, 0.0); float l = max(c.r, max(c.g, c.b)), hero = step(0.908, c.a) * step(c.a, 0.982); return c.rgb * smoothstep(0.62, 1.0, l) * (c.a < 0.002 ? 0.35 : 1.0) * (1.0 - hero * 0.75) + c.rgb * step(0.9825, c.a) * step(c.a, 0.9855) * 0.6; }
    void main() { gl_FragColor = vec4((br(vec2(-1.0, -1.0)) + br(vec2(1.0, -1.0)) + br(vec2(-1.0, 1.0)) + br(vec2(1.0, 1.0))) * 0.25, 1.0); }` });
  const soft = new THREE.ShaderMaterial({ uniforms: U({ uK: { value: 0 } }), depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: /* glsl */ `uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uP; uniform float uK; varying vec2 vUv;
    void main() { vec3 c = texture2D(tA, vUv).rgb * 0.25; c += (texture2D(tA, vUv + uP * vec2(1.4, 0.0)).rgb + texture2D(tA, vUv - uP * vec2(1.4, 0.0)).rgb + texture2D(tA, vUv + uP * vec2(0.0, 1.4)).rgb + texture2D(tA, vUv - uP * vec2(0.0, 1.4)).rgb) * 0.125; c += (texture2D(tA, vUv + uP).rgb + texture2D(tA, vUv - uP).rgb + texture2D(tA, vUv + uP * vec2(1.0, -1.0)).rgb + texture2D(tA, vUv - uP * vec2(1.0, -1.0)).rgb) * 0.0625;
      gl_FragColor = vec4(c + texture2D(tB, vUv).rgb * uK, 1.0); }` });
  const gq = new THREE.Mesh(quad.geometry, pick); gq.frustumCulled = false; const gs = new THREE.Scene(); gs.add(gq);
  const pass = (m, a, b, k, out, w, h) => { gq.material = m; m.uniforms.tA.value = a; m.uniforms.tB.value = b; m.uniforms.uP.value.set(w, h); if (m.uniforms.uK) m.uniforms.uK.value = k; renderer.setRenderTarget(out); renderer.render(gs, pcam); };
  // what a frame can do without: 0 nothing but the picture and its line, 1 and the glow, 2 and the mirror, 3 and the last smoothing. Low stops at the glow, Medium on a slower card at the mirror
  const most = lean ? 1 : opts.plain ? 2 : 3; let level = 0, top = most; const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  let W = 4, H = 4; const ag = new THREE.Scene(), am = new THREE.Mesh(quad.geometry, smooth); am.frustumCulled = false; ag.add(am); const wg = new THREE.Scene(), wm = new THREE.Mesh(quad.geometry, wetMat); wm.frustumCulled = false; wg.add(wm); const sg = new THREE.Scene(), sm = new THREE.Mesh(quad.geometry, soft); sm.frustumCulled = false; sg.add(sm);
  return {
    rt, uniforms,
    setSize(w, h) {
      W = w; H = h; rt.setSize(w, h); outRT.setSize(w, h); wetRT.setSize(Math.max(1, w / 3 | 0), Math.max(1, h / 3 | 0)); [4, 8, 16, 8, 4].forEach((k, i) => B[i].setSize(Math.max(1, w / k | 0), Math.max(1, h / k | 0)));
      uniforms.uPx.value.set(1 / w, 1 / h); uniforms.uRes.value.set(w, h); uniforms.uLine.value = Math.max(1, h / 760);
    },
    render(scene, camera) {
      uniforms.uNear.value = camera.near; uniforms.uFar.value = camera.far;
      uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); uniforms.uIVP.value.copy(uniforms.uVP.value).invert();
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      const glow = level > 0, wet = level > 1 && shared.uWet.value > 0.02, sm2 = level > 2; uniforms.tGlow.value = glow ? B[4].texture : black; uniforms.uWetOn.value = wet ? 1 : 0;
      if (glow) {
        pass(pick, rt.texture, null, 0, B[0], 1 / W, 1 / H); pass(soft, B[0].texture, B[0].texture, 0, B[1], 4 / W, 4 / H); pass(soft, B[1].texture, B[1].texture, 0, B[2], 8 / W, 8 / H);
        pass(soft, B[2].texture, B[1].texture, 0.8, B[3], 16 / W, 16 / H); pass(soft, B[3].texture, B[0].texture, 0.55, B[4], 8 / W, 8 / H);
      }
      if (wet) { gq.material = wetMat; renderer.setRenderTarget(wetRT); renderer.render(gs, pcam); }
      renderer.setRenderTarget(sm2 ? outRT : null); renderer.render(pscene, pcam);
      if (sm2) { gq.material = smooth; renderer.setRenderTarget(null); renderer.render(gs, pcam); }
      if (level < top) level++;
    },
    jobs: () => [[pscene, pcam, null], [gs, pcam, B[0]], [sg, pcam, B[0]], ...(most > 1 ? [[wg, pcam, wetRT]] : []), ...(most > 2 ? [[ag, pcam, null]] : [])],
    // go without the mirror and the smoothing when a machine cannot keep up, and take them back when it can
    spare(on) { top = on ? 1 : most; level = Math.min(level, top); }, get spared() { return !lean && top === 1; },
    dispose() { black.dispose(); rt.dispose(); rt.depthTexture?.dispose(); for (const b of B) b.dispose(); outRT.dispose(); smooth.dispose(); wetRT.dispose(); wetMat.dispose(); mat.dispose(); pick.dispose(); soft.dispose(); quad.geometry.dispose(); },
  };
}
