// REDLINE on eight phones in a real browser: while you drive, nothing on the glass overlaps anything else, nothing lies on the car or on the road ahead of it, nothing is cut off
// by the edge or by the notch, and whatever is pressed is 44 px or more. The real game is brought into every state and measured at every size; then every place is filled with its
// longest words and measured again.
//   OUT_DIR=<dir> npm run build && node test/redline-phone.cjs <dir> [pictures dir] [only: part of a state's name]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, shots, only = ''] = process.argv.slice(2); if (shots) fs.mkdirSync(shots, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const sv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
// width, height, and what the phone keeps for itself: top, right, bottom, left
const SIZES = [[320, 568], [375, 553], [375, 667], [390, 844, 47, 0, 34, 0], [430, 932, 59, 0, 34, 0], [667, 375], [844, 390, 0, 47, 21, 47], [932, 430, 0, 59, 21, 59]];

/** runs in the page: what is wrong with what is on the glass now */
function look([safe, name]) {
  const W = innerWidth, H = innerHeight, G = window.__redline, out = [], root = document.querySelector('.rl'), race = root.matches('.rl--race:not(.rl--paused, .rl--panel, .rl--nabbed)');
  const seen = (e) => { if (!e.getClientRects().length) return false; for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || +c.opacity < 0.05) return false; } return getComputedStyle(e).visibility === 'visible'; };
  const box = (e) => { let r = e.getBoundingClientRect(), b = e.matches('.rl-rear b') ? [1e4, 1e4, -1e4, -1e4] : [r.left, r.top, r.right, r.bottom]; if (e.closest('svg')) return b; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.data.trim() || !seen(n.parentElement)) continue; const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) if (q.width) b = [Math.min(b[0], q.left), Math.min(b[1], q.top + q.height * 0.2), Math.max(b[2], q.right), Math.max(b[3], q.bottom - q.height * 0.2)]; /* the letters, not the air over and under them */ } return b; };
  const text = (e) => e.textContent.trim().slice(0, 34), px = (b) => b.map(Math.round).join(' ');
  const [t, r, b, l] = safe;
  if (race) {
    const SEL = ['.rl-pos', '.rl-lap', '.rl-lead', '.rl-heat', '.rl-tr > svg', '.rl-pausebtn', '.rl-viewbtn', '.rl-sign', '.rl-bust', '.rl-gap', '.rl-chain', '.rl-toast', '.rl-how', '.rl-count', '.rl-call', '.rl-fm', '.rl-duel__txt', '.rl-duel__btns', '.rl-ask', '.rl-speed', '.rl-revs', '.rl-hp i', '.rl-files', '.rl-stick', '.rl-lean', '.rl-stick__note', '.rl-tb--drift', '.rl-tb--brake', '.rl-tb--boost', '.rl-tb--slow', '.rl-rear b'];
    const list = SEL.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => seen(e) && (e.matches('.rl-revs, .rl-tr > svg, .rl-hp i, .rl-stick, .rl-lean, .rl-pausebtn, .rl-viewbtn') || e.textContent.trim())).map((e) => { const q = box(e); if (s === '.rl-revs') q[3] -= (q[3] - q[1]) * 0.35; return { s, e, q }; }));
    const main = list.filter((o) => ['.rl-lead', '.rl-heat', '.rl-sign', '.rl-bust', '.rl-gap', '.rl-chain', '.rl-toast', '.rl-how', '.rl-count', '.rl-call', '.rl-fm', '.rl-duel__txt'].includes(o.s) || (o.s === '.rl-lap' && !list.some((k) => k.s === '.rl-pos'))); if (main.length > 3) out.push(`${main.length} things under the top edge`);
    const mid = list.filter((o) => ['.rl-sign', '.rl-bust', '.rl-gap', '.rl-chain', '.rl-toast', '.rl-how', '.rl-count', '.rl-call', '.rl-fm', '.rl-duel__txt'].includes(o.s)); if (mid.length > 1) out.push(`${mid.map((o) => o.s)} at the same time`);
    const E = 1.5, hit = (a, c) => a[0] < c[2] - E && c[0] < a[2] - E && a[1] < c[3] - E && c[1] < a[3] - E;
    list.forEach((a, i) => list.slice(i + 1).forEach((c) => { if (a.e.contains(c.e) || c.e.contains(a.e) || (a.s === '.rl-speed' && c.s === '.rl-revs')) return; if (hit(a.q, c.q)) out.push(`${a.s} [${px(a.q)}] on ${c.s} [${px(c.q)}]`); }));
    for (const o of list) { const [x0, y0, x1, y1] = o.q; if (x0 < l - 1 || y0 < t - 1 || x1 > W - r + 1 || (y1 > H - b + 1 && o.s !== '.rl-rear b')) out.push(`${o.s} over the edge [${px(o.q)}]`); for (const e of [o.e, ...o.e.querySelectorAll('*')]) if (!e.closest('svg') && getComputedStyle(e).overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1 && text(e) && !(o.s === '.rl-fm')) out.push(`${o.s} cut off: ${text(e)}`); }
    // the car, and the road for the next two and a half seconds of it
    const me = G.world.player(), cam = G.camera, V = me.root.position.clone(), see = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) * W / 2, (1 - V.y) * H / 2, V.z]; }, S = G.state();
    if (!S.house && ['chase', 'far', undefined].includes(G.fx.cam)) {
      const c = [1e9, 1e9, -1e9, -1e9], put = (d, p) => { d[0] = Math.min(d[0], p[0]); d[1] = Math.min(d[1], p[1]); d[2] = Math.max(d[2], p[0]); d[3] = Math.max(d[3], p[1]); }, L = me.L / 2, m = me.root.matrixWorld;
      for (const x of [-0.92, 0.92]) for (const y of [0.05, 0.75]) for (const z of [-L, L]) { V.set(x, y, z).applyMatrix4(m); put(c, see(V.x, V.y, V.z)); }
      for (const x of [-0.5, 0.5]) { V.set(x, 1.15, 0.2).applyMatrix4(m); put(c, see(V.x, V.y, V.z)); }
      const road = [1e9, 1e9, -1e9, -1e9], h = me.root.rotation.y; for (const f of [14, 30, 60, 90]) for (const x of [-2, 2]) { V.set(x, 0, -f).applyMatrix4(m); const q = [V.x, me.root.position.y, V.z]; const p = see(...q); if (p[2] < 1) put(road, p); }
      window.__car = c.map(Math.round); window.__road = road.map(Math.round);
      for (const o of list) { if (hit(o.q, c)) out.push(`${o.s} [${px(o.q)}] on the car [${px(c)}]`); if (mid.includes(o) && o.q[3] > road[1] + 1 && !S.count) out.push(`${o.s} [${px(o.q)}] down on the road, which begins at ${road[1] | 0}`); }
    }
  }
  // thumbs: every screen
  for (const e of document.querySelectorAll('.rl button, .rl a, .rl input:not([type=range])')) { if (!seen(e) || e.closest('[aria-hidden=true]') || e.closest('.rl-credit')) continue; const q = e.closest('label') || e, R = q.getBoundingClientRect(), y = getComputedStyle(e, '::after'); if (R.bottom < 0 || R.top > H) { if (!e.closest('.rl-pause, .rl-end, .rl-more')) out.push(`${text(e)} off the screen`); continue; } if ((R.width < 43.5 || R.height < 43.5) && !(e.type === 'text' && R.height > 33)) out.push(`button ${text(e) || e.getAttribute('aria-label')} is ${R.width | 0} x ${R.height | 0}`); if (R.left < -1 || R.right > W + 1) out.push(`button ${text(e)} over the side [${R.left | 0} ${R.right | 0}] of ${W}`); }
  if (!race) for (const [s, inside] of [['.rl-pause__btns', 1], ['.rl-end__btns', 1], ['.rl-nab__btns', 1], ['.ph-bar', 1]]) for (const e of document.querySelectorAll(s)) if (inside && seen(e)) { const R = e.getBoundingClientRect(); if (R.right > W + 1 || R.left < -1 || (s === '.ph-bar' || s === '.rl-nab__btns' ? R.bottom > H - b + 1 : false)) out.push(`${s} over the edge`); const tray = e.querySelector('.ph-tray'); if (tray && (tray.scrollWidth > tray.clientWidth + 1 || tray.scrollHeight > tray.clientHeight + 1)) out.push(`photo choices off to the side: ${tray.scrollWidth} in ${tray.clientWidth}, ${tray.scrollHeight} in ${tray.clientHeight}`); }
  return [...new Set(out)];
}

/** the longest words for every place, as the page makes them */
const LONG = {
  sign: () => { const e = document.querySelector('.rl-sign'); e.classList.add('show'); e.querySelector('b').textContent = 'Shin-Yamashita Exit'; e.querySelector('span').textContent = 'Side road, keep right'; },
  brake: () => { const e = document.querySelector('.rl-sign'); e.classList.add('show', 'brake'); e.querySelector('b').textContent = 'Wrong way'; e.querySelector('span').textContent = 'Back on the road in a moment'; },
  gap: () => { const e = document.querySelector('.rl-gap'); e.classList.add('show'); e.querySelector('b').textContent = 'Keep right'; e.querySelector('span').textContent = '250 m'; },
  bust: () => { const e = document.querySelector('.rl-bust'); e.classList.add('show'); e.querySelector('b').textContent = 'Boxed in. Get moving'; },
  chain: () => { const e = document.querySelector('.rl-chain'); e.classList.add('show'); e.querySelector('b').textContent = '128,460'; e.querySelector('em').textContent = '×12'; e.querySelector('span').textContent = 'Over the crest'; },
  call: () => { const e = document.querySelector('.rl-call'); e.classList.add('show'); e.querySelector('b').textContent = 'Highway patrol'; e.querySelector('span').textContent = 'Control, a white grand tourer just went past me. I spilled my tea.'; },
  toast: () => { document.querySelector('.rl').insertAdjacentHTML('beforeend', '<div class="rl-toast test"><b>YouTube is not answering</b><span>You can change it in a garage, and the Dinosaur Teeth livery</span></div>'); },
  flag: () => { document.querySelector('.rl').insertAdjacentHTML('beforeend', '<div class="rl-toast flag good test"><b>4th place</b><span>12:34.56</span></div>'); },
  how: () => { document.querySelector('.rl-how') || document.querySelector('.rl').insertAdjacentHTML('beforeend', '<div class="rl-how test"><div class="rl-how__dots"><i></i><i></i><i></i><i></i></div><b>Hold BRAKE before the corner</b></div>'); },
  count: () => { document.querySelector('.rl-count') || document.querySelector('.rl').insertAdjacentHTML('beforeend', '<div class="rl-count test"><i class="on"></i><i></i><i></i><b>Rev with Nitro, be in the green at Go</b><u></u></div>'); },
  music: () => { document.querySelector('.rl-fm b').textContent = 'A Rather Long Song Name, Live'; },
  slit: () => { document.querySelector('.rl-fm').style.display = 'none'; document.querySelector('.rl').insertAdjacentHTML('beforeend', '<section class="rl-fm rl-slit live test"><div class="rl-slit__eq"><i></i></div><div class="rl-slit__txt"><b>Somewhere Over the Bay</b><span>Loading</span></div><div class="rl-slit__btns"><button type="button">a</button><button type="button">b</button></div></section>'); }, // the songs' strip, and the phone as the wheel
  tilt: () => { document.querySelector('.rl-stick').style.display = 'none'; document.querySelector('.rl-touch').insertAdjacentHTML('beforeend', '<div class="rl-lean test"><i></i></div>'); },
  note: () => { document.querySelector('.rl-touch').insertAdjacentHTML('beforeend', '<p class="rl-stick__note test">Motion was not allowed. The stick steers.</p>'); },
  offer: () => { document.querySelector('.rl-duel') || document.querySelector('.rl').insertAdjacentHTML('beforeend', '<section class="rl-duel test"><div class="rl-duel__txt"><h2>Kurogane<small>VESPERA 12</small></h2><p class="rl-duel__way">Brakes last, shuts the door</p><p><b>Hairpin and Spoon</b><span>2.1 km, ends on the Bayshore Line</span></p></div><div class="rl-duel__btns"><button type="button" class="rl-btn rl-btn--go">Next: Kurogane</button><button type="button" class="rl-btn">Drive on</button></div></section>'); },
};
const FILL = () => { // the places at the sides, all of them full
  const q = (s) => document.querySelector(s), put = (s, t) => { if (q(s)) q(s).textContent = t; };
  put('.rl-lap span', q('.rl--roam') ? 'Inner Circular Route, average' : '12.4 km to go'); put('.rl-lap b', '12:34.5'); put('.rl-lap small', 'Kurogane +12.3s'); put('.rl-speed b', '388'); q('.rl-speed span').textContent = 'km/h';
  q('.rl-hp')?.classList.remove('hide'); q('.rl-hp')?.classList.add('hurt'); if (!q('.rl-lead.show')) { q('.rl-heat').classList.add('show'); put('.rl-heat p b', '128,460'); q('.rl-den').classList.add('show'); put('.rl-den span', '1300 m on the right'); q('.rl').dataset.chase = '1'; } /* no head to head goes on with the police behind you */ q('.rl-tb--slow').style.display = '';
  if (q('.rl-lead.show')) { put('.rl-lead b', 'Kurogane is through the gate'); put('.rl-lead span', 'Finish in 860 m'); } const r = q('.rl-rear b'); if (r) { r.parentElement.classList.add('show'); r.textContent = 'Police 250 m'; }
};
const CLEAN = () => { document.querySelectorAll('.rl-toast:not(.test)').forEach((e) => { e.style.display = 'none'; }); document.querySelectorAll('.test').forEach((e) => e.remove()); document.querySelectorAll('.rl-fm, .rl-stick').forEach((e) => { e.style.display = ''; }); document.querySelectorAll('.rl-sign, .rl-gap, .rl-bust, .rl-chain, .rl-call').forEach((e) => e.classList.remove('show', 'brake')); };

(async () => {
  await new Promise((z) => sv.listen(0, z)); const url = `http://127.0.0.1:${sv.address().port}/`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let n = 0, bad = 0; const T0 = Date.now();
  const page = async (cfg, learned) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => { bad++; console.log('  FAIL page error:', e.message); });
    await p.addInitScript(([cfg, learned]) => { localStorage.setItem('nc2:redline', JSON.stringify({ radio: 'synth', music: true, sound: false, v: 2, tunes: 2, quality: 'low', police: true, map: 'tokyo', ...cfg })); if (learned) localStorage.setItem('nc2:best:rl:learned', '1'); let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      window.__paint = false; const P = WebGL2RenderingContext.prototype; for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[n]; P[n] = function (...a) { if (window.__paint) return o.apply(this, a); }; } }, [cfg, learned]); // nothing is drawn unless a picture is wanted
    await p.goto(`${url}#/play`); await p.waitForFunction(() => window.__redline && document.querySelector('.rl-btn--go')); await p.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    await p.evaluate(() => document.querySelector('.rl-btn--go').click()); await p.waitForFunction(() => document.querySelector('.rl--race')); await p.evaluate(() => { __redline.skipGrid(); __redline.pause(); }); return p;
  };
  const go = async (p, sec = 0.4) => { await p.evaluate((s) => __redline.advance(s, 1 / 30, false), sec); await p.waitForTimeout(110); await p.evaluate(() => __redline.advance(0.001, 0.001, false)); };
  const size = async (p, [w, h, ...safe]) => { await p.setViewportSize({ width: w, height: h }); const s = safe.length ? safe : [0, 0, 0, 0]; await p.evaluate(([t, r, b, l]) => { const e = document.querySelector('.rl').style; e.setProperty('--gt', `max(var(--g), ${t + 6 * !!t}px)`); e.setProperty('--gr', `max(var(--g), ${r}px)`); e.setProperty('--gb', `max(var(--g), ${b + 4 * !!b}px)`); e.setProperty('--gl', `max(var(--g), ${l}px)`); }, s); return s; };
  const all = async (p, name, { tick = true, fill = false } = {}) => {
    const wrong = [], told = new Set(); for (const z of SIZES) {
      const s = await size(p, z), say = async (what) => { n++; const o = await p.evaluate(look, [s, name]); if (o.length) { bad++; wrong.push(...o.filter((q) => !told.has(z + q) && told.add(z + q)).map((q) => `${z[0]}x${z[1]}${what ? ` ${what}` : ''}: ${q}`)); } };
      await p.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); })); if (tick) { await go(p, 0.02); await go(p, 0.001); }
      if (shots) { if (tick) await p.evaluate(() => { window.__paint = true; __redline.advance(0.0001); }); await p.screenshot({ path: path.join(shots, `${name.replace(/\W+/g, '-')}-${z[0]}x${z[1]}.png`) }); await p.evaluate(() => { window.__paint = false; }); } await say('');
      if (fill) { const html = await p.evaluate(() => document.querySelector('.rl').dataset.say); await p.evaluate(FILL); for (const k of Object.keys(LONG)) { if (k === 'offer' && (await p.$('.rl-lead.show'))) continue; await p.evaluate(CLEAN); await p.evaluate(LONG[k]); await p.evaluate((k) => { document.querySelector('.rl').dataset.say = { slit: 'music', tilt: 'sign', note: 'sign' }[k] || k; }, k); await say(k); if (shots && process.env.LONG && ['toast', 'offer', 'sign'].includes(k)) await p.screenshot({ path: path.join(shots, `long-${name.replace(/\W+/g, '-')}-${k}-${z[0]}x${z[1]}.png`) }); } await p.evaluate(CLEAN); }
    }
    console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${name} (${((Date.now() - T0) / 1000) | 0} s)`, await p.evaluate(() => `car ${window.__car} road ${window.__road}`)); for (const w of wrong) console.log('     ', w);
  };
  const want = (s) => s.includes(only); let p;
  const V = (v, d) => p.evaluate(([v, d]) => { const S = __redline.state(); S.B.V = v; S.B.gear = 4; if (d != null) { S.d = d; S.x = 0; __redline.world.recut(); } }, [v, d]);
  if (['first lesson', 'free drive', 'chase', 'safe house', 'pause', 'photo', 'busted'].some(want)) {
    p = await page({ mode: 'roam' }, false); await go(p, 0.5);
    if (want('first lesson')) await all(p, 'first lesson');
    await V(35); if (want('free drive')) { await p.evaluate(() => { __redline.sim.input.up = true; }); await go(p, 1.5); await all(p, 'free drive', { fill: true }); }
    if (want('chase')) { await p.evaluate(() => { __redline.sim.police.force(5, true); }); await go(p, 2.5); await all(p, 'chase at level 5', { fill: true }); }
    if (want('pause')) { await p.evaluate(() => { __redline.resume(); document.querySelector('.rl-pausebtn').click(); }); await p.waitForSelector('.rl-pause'); await all(p, 'pause', { tick: false }); await p.evaluate(() => { document.querySelector('.rl-pause .rl-btn--go').click(); __redline.pause(); }); }
    if (want('photo')) { await size(p, SIZES[3]); await p.evaluate(() => { __redline.resume(); document.querySelector('.rl-pausebtn').click(); }); await p.waitForSelector('.rl-pause'); await p.evaluate(() => { [...document.querySelectorAll('.rl-pause button')].find((e) => e.textContent === 'Photo').click(); window.__paint = !!window.__pics; }); await p.waitForSelector('.ph-bar'); for (const k of ['Look', 'Camera', 'Focus', 'Light', 'Sky', 'Frame']) { await p.evaluate((k) => { [...document.querySelectorAll('.ph-bar nav button')].find((e) => e.textContent === k).click(); }, k); await all(p, `photo ${k}`, { tick: false }); } await p.evaluate(() => { document.querySelectorAll('.ph-end .ph-chip')[1].click(); }); await p.waitForSelector('.rl-pause'); await p.evaluate(() => { document.querySelector('.rl-pause .rl-btn--go').click(); __redline.pause(); }); }
    if (want('safe house')) { await p.evaluate(() => { const g = __redline, S = g.state(); g.restart(5); g.pause(); g.sim.police.force(3, true); S.bust = 0; S.B.V = 9; const h = g.sim.den.at(0); S.d += ((h.s - 26 - S.d) % 1e5); S.x = 0; S.seen = false; g.sim.den.turnIn(0); g.world.recut(); }); for (let i = 0; i < 40; i++) { await p.evaluate(() => { const S = __redline.state(); S.cops.length = 0; S.seen = false; __redline.advance(0.25, 1 / 30, false); }); /* nobody looks */ if (await p.evaluate(() => __redline.state().house?.phase === 'held' && __redline.state().house.t > 1)) break; } await go(p, 0.1); if (!(await p.$('.rl--hid'))) { bad++; console.log('FAIL not in a safe house'); } await all(p, 'safe house', { tick: false }); await p.evaluate(() => { __redline.sim.den.skip(); }); await go(p, 9); }
    if (want('busted')) { await p.evaluate(() => { const g = __redline, S = g.state(); S.B.V = 1; g.sim.police.force(4, true); g.advance(0.3, 1 / 30, false); S.bust = 1.01; }); for (let i = 0; i < 40 && !(await p.$('.rl-nab.done')); i++) await p.evaluate(() => __redline.advance(0.3, 1 / 20, false)); await p.waitForSelector('.rl-nab', { timeout: 2000 }).catch(() => { bad++; console.log('FAIL no arrest'); }); await all(p, 'busted', { tick: false }); }
    await p.context().close();
  }
  if (['duel', 'offer'].some(want)) {
    p = await page({ mode: 'roam', police: false }, true); await p.evaluate(() => __redline.advance(25.2, 1 / 15, false)); await V(35, 5700); for (let i = 0; i < 30 && !(await p.evaluate(() => __redline.state().duel)); i++) { await V(35); await p.evaluate(() => __redline.advance(0.2, 1 / 30, false)); } await go(p, 0.2); await p.waitForTimeout(400); await all(p, 'offer of a duel');
    await p.evaluate(() => { const g = __redline; g.input.act = true; g.advance(0.1, 1 / 30, false); g.input.act = false; const S = g.state(); S.d = S.duel.from - 30; S.B.V = 30; g.world.recut(); }); await go(p, 2.6); await all(p, 'duel', { fill: true }); await p.context().close();
  }
  if (['race', 'results'].some(want)) {
    p = await page({ mode: 'race', route: 'tokyo' }, true); await go(p, 0.6); if (want('race')) { await all(p, 'grid of a race'); await p.evaluate(() => { __redline.sim.input.up = true; }); await go(p, 6); await all(p, 'race', { fill: true }); }
    if (want('results')) { if (!want('race')) await go(p, 5); await p.evaluate(() => { const g = __redline, S = g.state(); S.busts = 0; g.park(); }); for (let i = 0; i < 40 && !(await p.$('.rl-end')); i++) await p.evaluate(() => __redline.advance(0.3, 1 / 20, false)); await p.waitForSelector('.rl-end', { timeout: 5000 }); await p.waitForTimeout(700); await all(p, 'results', { tick: false }); } await p.context().close();
  }
  await b.close(); sv.close(); console.log(bad ? `redline-phone: ${bad} of ${n} pictures are wrong, ${((Date.now() - T0) / 1000) | 0} s` : `redline-phone: ok, ${n} pictures on ${SIZES.length} phones, ${((Date.now() - T0) / 1000) | 0} s`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
