#!/usr/bin/env node
// Takes the cabinet pictures: one 960x540 still per game from the current build, with every HUD and menu hidden.
//
//   npm run build && node tools/arcade-shots.cjs [game ...] [--dir ../] [--out ../media/arcade] [--at 2.5]
//
//   game    any of: redline ito kumite kaze machi (default: all five)
//   --dir   the built site (default: the repo root)
//   --out   where <game>.jpg goes (default: media/arcade in the repo). Try a scratch folder first and look.
//   --at    seconds of play before the picture, to pick another moment (default: per game, below)
//   --fine  how many dots to a point: 2 gives the same picture in 1920x1080, for big screens (<game>-1920.webp)
//   CHROME=/path/to/chromium uses that browser. Software GL is slow: allow a few minutes per game.
//
// The lead cabinet on a wide screen is nearly square, so the subject has to sit in the middle 540 px of the frame.
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const pw = (() => { try { return require('playwright'); } catch { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); } })();

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(name); return i < 0 ? d : args.splice(i, 2)[1]; };
const DIR = path.resolve(opt('--dir', path.join(__dirname, '../..'))), OUT = path.resolve(opt('--out', path.join(__dirname, '../../media/arcade')));
const AT = opt('--at', null), FINE = +opt('--fine', 1);
const W = 960, H = 540;

// Each `play` runs in the page and leaves one frame on the canvas, using the games' own test hooks.
const GAMES = {
  redline: { // the white VESPERA 12 turns into the Kabukicho hairpin, tail out: the nose points where the street goes. The lens stands behind the slide
    route: '/play', at: 1.3, ready: () => window.__redline && document.querySelector('.rl-btn--go'), before: async (page) => { await page.evaluate(() => { window.__redline.configure({ car: 'vespera', livery: 'white' }); document.querySelector('.rl-btn--go').click(); }); await page.waitForFunction(() => document.querySelector('.rl--race') && window.__redline.world.ink.ready, null, { timeout: 120000, polling: 500 }); },
    play: (t) => { const g = window.__redline, S = g.state(), V = 18, slide = () => { S.cars.length = S.rivals.length = 0; if (S.police) S.police.on = false; S.x = 2; S.pi = 0; Object.assign(S.B, { V, drift: 1, driftT: 1.6, beta: -0.6, rubR: 0.95, gear: 3 }); }; g.fx.pin = 'all'; g.sim.reset(11); g.skipGrid(); S.count = 0; S.d = 1469 - V * t; g.world.recut(); g.world.snap(true); g.pause(); for (let i = 0; i < t * 60; i++) { slide(); g.advance(1 / 60, 1 / 60, false); } S.d = 1469;
      g.fx.photo = (cam) => { const R = g.world.player().root, h = -R.rotation.y, C = Math.cos(h), N = Math.sin(h), to = (x, y, z) => [R.position.x + C * x + N * z, R.position.y + y, R.position.z + N * x - C * z]; cam.position.set(...to(-3.7, 1.25, -4.7)); cam.up.set(0, 1, 0); cam.lookAt(...to(2.1, 0.4, 3.2)); cam.fov = 56; }; for (let i = 0; i < 3; i++) { slide(); g.advance(1 / 60, 1 / 60); } },
  },
  ito: { route: '/arcade/ito', at: 7.6, ready: () => window.__game?.id === 'ito', play: (t) => { const g = window.__game; g.engine.setSettings({ ...g.engine.settings, quality: 'high' }); g.startRun(1); g.bot(true); g.advance(t); } },
  kumite: { // the flying knee in front of the noodle bars: seconds, then on to the next blow
    route: '/arcade/kumite', at: 1.2, ready: () => window.__game?.id === 'kumite', wide: 1280, high: 720, x: () => 800, y: 110,
    play: (t) => { const g = window.__game, R = g.renderer, draw = R.draw; R.draw = (S, dt, o) => draw.call(R, S, dt, { ...o, noHud: true }); g.startMatch({ p1: 'rin', p2: 'ganji', cpu1: true, cpu2: true, manual: true, stage: 'viaduct' }); const hp = () => g.sim().f.map((f) => f.hp).join(), blow = (s) => { g.advance(s); const h = hp(); for (let n = 0; n < 400 && hp() === h; n++) g.advance(1 / 60); g.advance(1 / 60); }; blow(3); blow(t); },
  },
  kaze: { route: '/arcade/kaze', at: 6, ready: () => window.__game?.id === 'kaze', wide: 1280, high: 720, x: () => 640, y: 95, play: (t) => { const g = window.__game; g.engine.r.drawHUD = () => {}; g.goto(0, 1); g.bot(true); g.advance(t, { render: true }); } },
  machi: { route: '/arcade/machi', at: 2, ready: () => window.__game?.id === 'machi', play: (t) => { const g = window.__game; g.jump(12); g.setTime(18.2); g.pause(); g.advance(t); } },
};

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  let p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); } });
});

server.listen(0, async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of args.length ? args : Object.keys(GAMES)) {
    const G = GAMES[id]; if (!G) { console.error(`no game called ${id}`); bad = 1; continue; }
    const w = G.wide || W, page = await browser.newPage({ viewport: { width: w, height: G.high || H }, deviceScaleFactor: FINE });
    try {
      await page.addInitScript(() => { let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); localStorage.setItem('nc2:redline', JSON.stringify({ map: 'tokyo', car: 'wedge', mode: 'race', radio: 'synth', v: 2, quality: 'high' })); }); // the same picture every time
      await page.goto(`http://127.0.0.1:${server.address().port}/#${G.route}`);
      await page.waitForFunction(G.ready, null, { timeout: 120000, polling: 500 });
      await page.waitForTimeout(2500); // type and pictures
      if (G.before) await G.before(page);
      await page.evaluate(G.play, AT == null ? G.at : +AT);
      // the picture is the biggest canvas; everything drawn over it goes
      await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; c.dataset.shot = '1'; const s = document.createElement('style'); s.textContent = 'body::before,body::after{display:none!important} body *{visibility:hidden!important} [data-shot]{visibility:visible!important;opacity:1!important}'; document.head.append(s); });
      await page.waitForTimeout(400);
      const x = G.x ? Math.max(0, Math.min(w - W, Math.round(await page.evaluate(G.x)) - W / 2)) : 0; // the subject in the middle of the clip
      const file = path.join(OUT, `${id}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 82, timeout: 90000, clip: { x, y: G.y || 0, width: W, height: H } });
      console.log(file, Math.round(fs.statSync(file).size / 1024), 'KB');
    } catch (e) { bad = 1; console.error(id, 'failed:', e.message.split('\n')[0]); }
    await page.close();
  }
  await browser.close(); server.close(); process.exit(bad);
});
