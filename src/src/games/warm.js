import { breathe } from './pace.js';
// The first frame of a 3D game asks for every shader at once, and on many machines each of them takes a while. Here they are all handed to
// the driver together, off the main thread, and the game begins when they are done (or after `limit` ms, whatever is ready).
// A shader that is ready is read out here as well (the names of its numbers, its pictures handed to the card), a few milliseconds at a time: the first
// frame would otherwise do that for all of them in one go.
// jobs: [scene, camera, target]; gone(): the player has left. -> a promise
const SLICE = 6; // ms of the page's time before it may draw again
const pictures = (v, out) => { if (Array.isArray(v)) for (const x of v) pictures(x, out); else if (v && v.isTexture && !v.isRenderTargetTexture && !v.isDepthTexture && v.version > 0) out.push(v); return out; };
export function warm(gl, jobs, gone, limit = 8000) {
  const P = new Map(), T0 = performance.now(), was = gl.getRenderTarget();
  for (const [scene, cam, target] of jobs) { gl.setRenderTarget(target || null); for (const m of gl.compile(scene, cam)) { const p = gl.properties.get(m).currentProgram; if (p) { if (!P.has(p)) P.set(p, []); P.get(p).push(m); } } }
  gl.setRenderTarget(was);
  // everything one shader needs, piece by piece
  function* read(p, mats) {
    const names = p.getUniforms().map; yield;
    for (const m of mats) for (const k in m.uniforms) if (names[k]) for (const t of pictures(m.uniforms[k].value, [])) { gl.initTexture(t); yield; }
  }
  return (async () => {
    let t = performance.now(); const rest = async () => { if (performance.now() - t < SLICE) return; await breathe(); t = performance.now(); };
    while (P.size && performance.now() - T0 <= limit) {
      let some = false;
      for (const [p, mats] of P) { if (gone()) return false; if (!p.isReady()) continue; some = true; P.delete(p); for (const _ of read(p, mats)) { await rest(); if (gone()) return false; } }
      if (P.size && !some) { await new Promise((go) => { setTimeout(go, 16); }); t = performance.now(); }
    }
    return !gone();
  })();
}
