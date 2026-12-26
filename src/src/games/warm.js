// The first frame of a 3D game asks for every shader at once, and on many machines each of them takes a while. Here they are all handed to
// the driver together, off the main thread, and the game begins when they are done (or after `limit` ms, whatever is ready).
// jobs: [scene, camera, target]; gone(): the player has left. -> a promise
export function warm(gl, jobs, gone, limit = 8000) {
  const P = new Set(), T0 = performance.now(), was = gl.getRenderTarget();
  for (const [scene, cam, target] of jobs) { gl.setRenderTarget(target || null); for (const m of gl.compile(scene, cam)) { const p = gl.properties.get(m).currentProgram; if (p) P.add(p); } }
  gl.setRenderTarget(was);
  return new Promise((done) => {
    const look = () => { if (gone()) return done(false); for (const p of P) if (p.isReady()) P.delete(p); if (!P.size || performance.now() - T0 > limit) done(true); else setTimeout(look, 16); };
    look();
  });
}
