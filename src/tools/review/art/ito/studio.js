// A studio for the figures: poses and movements on a plain ground in the game's own light and post pass, as contact sheets.
//   node studio.cjs <out.png> '<json spec>'      spec: { w, h, cols, hour, cells: [{ move, t, cam: [yaw, pitch, dist, fov], look, sun, state }] }
import * as THREE from 'three';
import { createHero } from '../../../../src/games/ito/render/hero.js';
import { createPerson, loadFolk } from '../../../../src/games/ito/render/people.js';
import { createPost } from '../../../../src/games/ito/render/post.js';
import { shared, setHour, skyMaterial } from '../../../../src/games/ito/render/materials.js';
import { MODE } from '../../../../src/games/ito/sim/physics.js';
const base = () => ({ mode: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ax: 0, ay: 0, az: 0, L: 30, x: 0, y: 0.55, z: 0, hand: 1, side: 1, rollT: 0, landT: 9, dashT: 9, releaseT: 9, kickT: 9, vaultT: 9, dive: false, pull: 0, flip: 0, gait: 0, impact: 0, wnx: 0, wnz: 1, zx: 0, zy: 0, zz: 0, zBox: -1, roof: -2, lineT: 9 });
// movements as functions of time: they set the same fields the simulation does
const MOVES = {
  idle: (p) => { p.mode = MODE.GROUND; }, lookout: (p) => { p.mode = MODE.GROUND; p.stage = 'lookout'; }, perch: (p) => { p.mode = MODE.GROUND; p.zBox = p.roof = 3; },
  walk: (p, t) => { p.mode = MODE.GROUND; p.vz = 2; p.z = 2 * t; p.gait = 2 * t; }, jog: (p, t) => { p.mode = MODE.GROUND; p.vz = 6; p.z = 6 * t; p.gait = 6 * t; }, run: (p, t) => { p.mode = MODE.GROUND; p.vz = 15; p.z = 15 * t; p.gait = 15 * t; },
  wall: (p, t) => { p.mode = MODE.WALL; p.vz = 16; p.z = 16 * t; p.gait = 16 * t; p.wnx = 1; p.wnz = 0; p.y = 12; }, wallUp: (p, t) => { p.mode = MODE.WALL; p.wallUp = true; p.vy = 9; p.y = 5 + 9 * t; p.gait = 9 * t; p.wnz = -1; },
  dive: (p, t) => { p.vz = 14; p.vy = -26; p.dive = true; p.y = 80 - 26 * t; p.z = 14 * t; }, fall: (p, t) => { p.vz = 14; p.vy = -14; p.y = 60 - 14 * t; p.z = 14 * t; }, soar: (p, t) => { p.vz = 22; p.vy = 10; p.y = 30 + 10 * t; p.z = 22 * t; }, dash: (p, t) => { p.vz = 30; p.dashT = 0.1; p.y = 30; p.z = 30 * t; }, vault: (p, t) => { p.vz = 14; p.vaultT = 0.1; p.y = 30; p.z = 14 * t; },
  zip: (p, t) => { p.mode = MODE.ZIP; p.vz = 30; p.vy = 14; p.y = 20 + 14 * t; p.z = 30 * t; p.zz = p.z + 30; p.zy = p.y + 15; },
  // one whole swing, 2.2 s: air, catch, down, low, up, let go into a flip
  swing: (p, t) => { const T = 1.7, L = 34, w = 1.05; if (t < 0) { p.vz = 18; p.vy = -8; p.z = -L * Math.sin(w) + 18 * t; p.y = 60 - L * Math.cos(w) - 8 * t; return; } if (t < T) { const a = -w * Math.cos((t / T) * Math.PI), da = w * Math.sin((t / T) * Math.PI) * (Math.PI / T); p.mode = MODE.SWING; p.lineT = t; p.L = L; p.ax = -3; p.ay = 60; p.az = 0; p.z = L * Math.sin(a); p.y = 60 - L * Math.cos(a); p.vz = L * da * Math.cos(a) + 3; p.vy = L * da * Math.sin(a); return; } const q = t - T; p.releaseT = q; p.flip = p.flipN || 2; p.z = L * Math.sin(w) + 20 * q; p.vz = 20; p.vy = 11 - 22 * q; p.y = 60 - L * Math.cos(w) + 11 * q - 11 * q * q; },
  land: (p, t) => { if (t < 0) { p.vy = -16; p.vz = 6; p.y = 0.55 - 16 * t; p.z = 6 * t; } else { p.mode = MODE.GROUND; p.landT = t; p.impact = 16; p.y = 0.55; p.vz = Math.max(0, 6 - 20 * t); p.z = 0.6; } },
};
const W0 = 480;
window.studio = { ready: loadFolk(),
  sheet(spec) {
    const w = spec.w || W0, h = spec.h || W0, canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(w, h, false); gl.setClearColor(0, 0);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, w / h, 0.05, 3000), post = createPost(gl); post.setSize(w, h); shared.uRes.value.set(w, h); shared.uDot.value = 5;
    setHour(spec.hour || 'dusk');
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), skyMaterial()); sky.frustumCulled = false; if (!spec.plain) scene.add(sky);
    const out = document.createElement('canvas'), cols = spec.cols || 4, rows = Math.ceil(spec.cells.length / cols); out.width = cols * w; out.height = rows * h; const g = out.getContext('2d');
    const hero = createHero(scene);
    if (spec.hideParcel) void 0;
    spec.cells.forEach((c, i) => {
      if (c.person) { // one of the people who wait: { person: 'hana', act: 'sit' | 'cook' | 'wave' | 'hold', cam, look: 'head' }
        for (const o of scene.children) if (o !== sky) o.visible = false;
        const m = createPerson(scene, c.person); m.visible = true; m.position.set(0, 0, 0); m.rotation.y = 0; if (c.act === 'sit' || c.act === 'cook') m[c.act] = true; else if (c.act) m[c.act] = 1;
        for (let k = 0; k < 90; k++) m.update(20 + k / 60, 1 / 60);
        const [yaw, pitch, dist, fov] = c.cam || [0.5, 0.05, 5, 30], y = c.y ?? (c.look === 'head' ? 2.1 : 1.15); cam.fov = fov || 30; cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); shared.uCamPos.value.copy(cam.position); sky.position.copy(cam.position);
        for (let k = 0; k < 2; k++) { m.update(21.5, 1 / 60); post.render(scene, cam); } g.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h); g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(c.label || c.person, (i % cols) * w + 10, Math.floor(i / cols) * h + 20); m.dispose(); for (const o of scene.children) o.visible = true; return;
      }
      if (!c.keep) hero.reset(); const pre = c.pre ?? 1.4, t1 = c.t ?? 1, st = 1 / 60; let p;
      const mv = MOVES[c.move || 'idle'], keep = base();
      for (let t = t1 - pre; t <= t1 + 1e-6; t += st) { p = Object.assign(keep, base(), { releaseT: 9 }, c.state || {}); mv(p, t); hero.update(p, p.x, p.y, p.z, t + 20, st); }
      const [yaw, pitch, dist, fov] = c.cam || [0.6, 0.1, 5, 30], f = new THREE.Vector3(p.x, p.y, p.z), look = c.look === 'head' ? hero.headWorld(new THREE.Vector3()) : c.look === 'hand' ? hero.handWorld(c.hand || 1, new THREE.Vector3()) : f.set(hero.root.x, hero.root.y + (c.up || 0), hero.root.z);
      cam.fov = fov || 30; cam.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      shared.uCamPos.value.copy(cam.position); sky.position.copy(cam.position); if (hero.uniforms.uSelf) hero.uniforms.uSelf.value = c.sun ?? spec.sun ?? 0; if (c.blink !== undefined) hero.uniforms.uBlink.value = c.blink;
      post.uniforms.uSpeed.value = 0; post.render(scene, cam); g.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h); if (c.label !== false) { g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(c.label || `${c.move || ''} ${(+t1).toFixed(2)}`, (i % cols) * w + 8, Math.floor(i / cols) * h + 18); }
    });
    return out.toDataURL('image/png');
  },
};
