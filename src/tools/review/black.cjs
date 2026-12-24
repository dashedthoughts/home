// black.cjs <built folder> <ito|machi|kaze|kumite|redline> : turns and resizes the window five times and counts the frames in which
// a game's canvas was emptied by a new size and not drawn again before the browser showed it. It must say 0.
const L = require('../film-lib.cjs'), [,, root, game] = process.argv;
L.run(require('path').resolve(root), async (p, url) => {
  await p.addInitScript(() => {
    const S = window.__b = { wiped: 0 }, big = (c) => c.isConnected && c.clientHeight > 200; let empty = false;
    for (const k of ['width', 'height']) { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k); Object.defineProperty(HTMLCanvasElement.prototype, k, { get: d.get, set(v) { d.set.call(this, v); if (big(this)) empty = true; } }); }
    const wrap = (P, names) => names.forEach((m) => { const o = P[m]; P[m] = function (...a) { if (this.canvas && big(this.canvas)) empty = false; return o.apply(this, a); }; });
    wrap(WebGL2RenderingContext.prototype, ['drawArrays', 'drawElements', 'drawElementsInstanced', 'drawArraysInstanced']); wrap(CanvasRenderingContext2D.prototype, ['fillRect', 'drawImage', 'fill']);
    const after = new MessageChannel(); after.port1.onmessage = () => { if (empty) S.wiped++; }; const loop = () => { requestAnimationFrame(loop); after.port2.postMessage(0); }; requestAnimationFrame(loop);
  });
  await p.goto(url + (game === 'redline' ? '#/play' : `#/arcade/${game}`));
  await p.waitForFunction((g) => (g === 'redline' ? window.__redline && !document.querySelector('.rl-load') : window.__game) && !document.querySelector('.cover'), game, { timeout: 60000 }); await p.waitForTimeout(6000);
  await p.evaluate(() => { __b.wiped = 0; });
  for (const [width, height] of [[340, 740], [740, 340], [393, 660], [393, 600], [393, 660]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(1500); }
  const n = await p.evaluate(() => __b.wiped); console.log(`${game}: ${n} empty frames after 5 changes of size`); process.exitCode = n ? 1 : 0;
}, { viewport: { width: 1000, height: 600 } }).then(() => process.exit(), (e) => { console.log('FAIL', e.message.slice(0, 200)); process.exit(1); });
