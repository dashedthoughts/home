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
  redline: { route: '/play', at: 6, ready: () => window.__redline, play: (t) => { const g = window.__redline; g.setView('chase'); g.setMode('attract'); g.restart(7); g.pause(); g.advance(t); } },
  ito: { route: '/arcade/ito', at: 6, ready: () => window.__game?.id === 'ito', play: (t) => { const g = window.__game; g.startRun(0); g.bot(true); g.advance(t); } },
  kumite: { // without its HUD this camera leaves room for a menu on the left, so shoot wide and frame the fight
    route: '/arcade/kumite', at: 7, ready: () => window.__game?.id === 'kumite', wide: 1846, x: () => innerWidth * 0.74,
    play: (t) => { const g = window.__game, R = g.renderer, draw = R.draw; R.draw = (S, dt, o) => draw.call(R, S, dt, { ...o, noHud: true }); g.startMatch({ p1: 'rin', p2: 'ganji', cpu1: true, cpu2: true, manual: true }); g.advance(t); },
  },
  kaze: { route: '/arcade/kaze', at: 13, ready: () => window.__game?.id === 'kaze', wide: 1600, x: () => { const E = window.__game.engine, s = E.s, foe = s.foes.filter((f) => f.st !== 'dead' && Math.abs(f.x - s.p.x) < 320).sort((a, b) => Math.abs(a.x - s.p.x) - Math.abs(b.x - s.p.x))[0]; return E.r.worldToScreenX(foe ? (foe.x + s.p.x) / 2 : s.p.x); }, play: (t) => { const g = window.__game; g.engine.r.drawHUD = () => {}; g.goto(0, 0); g.bot(true); g.advance(t, { render: true }); } },
  machi: { route: '/arcade/machi', at: 2, ready: () => window.__game?.id === 'machi', play: (t) => { const g = window.__game; g.jump(12); g.setTime(20.5); g.pause(); g.advance(t); } },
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
    const w = G.wide || W, page = await browser.newPage({ viewport: { width: w, height: H }, deviceScaleFactor: FINE });
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/#${G.route}`);
      await page.waitForFunction(G.ready, null, { timeout: 120000, polling: 500 });
      await page.waitForTimeout(2500); // type and pictures
      await page.evaluate(G.play, AT == null ? G.at : +AT);
      // the picture is the biggest canvas; everything drawn over it goes
      await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; c.dataset.shot = '1'; const s = document.createElement('style'); s.textContent = 'body::before,body::after{display:none!important} body *{visibility:hidden!important} [data-shot]{visibility:visible!important;opacity:1!important}'; document.head.append(s); });
      await page.waitForTimeout(400);
      const x = G.x ? Math.max(0, Math.min(w - W, Math.round(await page.evaluate(G.x)) - W / 2)) : 0; // the subject in the middle of the clip
      const file = path.join(OUT, `${id}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 82, timeout: 90000, clip: { x, y: 0, width: W, height: H } });
      console.log(file, Math.round(fs.statSync(file).size / 1024), 'KB');
    } catch (e) { bad = 1; console.error(id, 'failed:', e.message.split('\n')[0]); }
    await page.close();
  }
  await browser.close(); server.close(); process.exit(bad);
});
