// Do the safe houses really have room? Drives in and out at every door of a map, both ways round, and measures at every step, in metres, the nearest
// solid thing to the car's own box and to the lens, against the real triangles on the page: node tools/redline-doors.cjs <built site> <map> [flip].
// Fails when the car has under 0.3 m or the lens under 0.25 m.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'); const [root, map, flip] = process.argv.slice(2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const sv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }); let bad = 0; p.on('pageerror', (e) => { bad = 1; console.log('PAGE', e.message); });
  p.setDefaultTimeout(150000); await p.addInitScript((c) => localStorage.setItem('nc2:redline', JSON.stringify(c)), { map, mode: 'roam', radio: 'synth', v: 2, quality: 'high', police: true, weather: 'rain', start: { map, s: 60, flip: flip === 'flip' } });
  await p.goto(`http://127.0.0.1:${sv.address().port}/#/play`); await p.waitForFunction(() => window.__redline && document.querySelector('.rl-still.gone'), null, { timeout: 100000 }); await p.click('.rl-btn--go'); await p.waitForFunction(() => window.__redline.state().roam); await p.evaluate(() => window.__redline.pause());
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'solid.js'), 'utf8') });
  const n = await p.evaluate(() => window.__redline.world.houses.list.length);
  for (let i = 0; i < n; i++) { const o = await p.evaluate((i) => {
    const g = window.__redline, S = g.state(), sim = g.sim, D = 1 / 60, H = g.world.houses.list[i].h, step = () => { S.cops = []; S.seen = false; S.unseen = 5; S.cooldown = 0; g.advance(D, D, false); };
    if (!S.house) S.pi = 0; const s = sim.den.at(i).s; S.d = s - 60; S.x = -2.8; S.B.V = 12; S.B.phi = 0; step(); step(); let car = null; g.scene.traverse((o) => { if (!car && o.isMesh && o.userData.now) { let q = o; while (q.parent !== g.scene) q = q.parent; car = q; } });
    const P = window.solidNear(g.scene, [H.o.x, H.o.y, H.o.z], 34, car, /^(traffic|lay-by|shutter|case file)$/); S.cars = []; sim.den.turnIn(i); let c = [9, ''], l = [9, ''], k = 0; const cam = g.world.camera;
    while (S.house && k++ < 2600) { step(); if (!S.house) break; const K = S.house; if (Math.abs(K.a) > 26 || k % 2) continue; const w = `${K.phase} ${K.t.toFixed(1)} a ${K.a.toFixed(1)} u ${K.u.toFixed(1)}`, m = window.boxTo(P, car.position, -car.rotation.y, 1.0, 2.32, 0.3, 1.3), q = window.boxTo(P, cam.position, 0, 0.02, 0.02, -0.02, 0.02); if (m[0] < c[0]) c = [m[0], `${w} ${m[1]}`]; if (q[0] < l[0]) l = [q[0], `${w} ${q[1]}`]; }
    return { id: H.id, points: P.n, car: c, lens: l, ended: !S.house };
  }, i); if (!(o.car[0] >= 0.3 && o.lens[0] >= 0.25 && o.ended && o.points > 2000)) bad = 1; console.log(map, flip || 'usual', o.id, `car ${o.car[0].toFixed(2)} m (${o.car[1]}), lens ${o.lens[0].toFixed(2)} m (${o.lens[1]}), ${o.points} points${o.ended ? '' : ', NEVER CAME OUT'}`); }
  console.log(bad ? 'IN THE WAY' : 'doors: ok'); await b.close(); sv.close(); process.exit(bad);
});
