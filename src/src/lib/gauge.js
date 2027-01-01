// What the page #/speed measures (pages/Speed.jsx). Everything happens in this browser; nothing is sent anywhere.
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const mid = (l, at = 0.5) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * at))] : NaN; };

/** the gaps between pictures, in ms → { fps, usual, slow (19 of 20 are quicker), worst, late (parts of a hundred that took more than half again as long as usual) } */
export function sum(gaps) {
  if (gaps.length < 3) return null; const all = gaps.reduce((a, b) => a + b, 0), usual = mid(gaps);
  return { fps: Math.round((1000 * gaps.length) / all), usual, slow: mid(gaps, 0.95), worst: Math.max(...gaps), late: Math.round((100 * gaps.filter((g) => g > usual * 1.5).length) / gaps.length) };
}
/** every picture a window shows for so long. If the tab goes out of sight the count is worth nothing: null */
export const frames = (win, ms) => new Promise((done) => {
  const gaps = []; let last = 0, end = 0, hid = false;
  const look = (t) => { if (win.document.hidden) hid = true; if (last) gaps.push(t - last); else end = t + ms; last = t; if (t < end) win.requestAnimationFrame(look); else { clearTimeout(rope); done(hid ? null : sum(gaps)); } };
  const rope = setTimeout(() => done(null), ms * 2 + 8000); win.requestAnimationFrame(look);
});
async function until(f, ms, step = 16) { const end = performance.now() + ms; for (;;) { let r = null; try { r = f(); } catch { /* not there yet */ } if (r) return r; if (performance.now() > end) return null; await wait(step); } }

/** the home page in a frame: its first picture, the film, and how it runs. on(word): what is going on. alive(): is somebody still waiting for it? */
export async function home(frame, on, alive) {
  const out = {}; on('The home page opens');
  await new Promise((r) => { frame.onload = r; frame.src = `./?speed=${Date.now()}`; setTimeout(r, 20000); });
  const w = frame.contentWindow, P = w.performance; if (!alive()) return out;
  out.first = (await until(() => P.getEntriesByName('first-contentful-paint')[0], 8000))?.startTime ?? null;
  on('Waiting for the film');
  let off = false; try { off = localStorage.getItem('nc2:drive') === 'off'; } catch { /* private mode */ }
  if (off) out.film = 'off'; else { const v = await until(() => { const q = w.document.querySelector('.drive--live video'); return alive() ? q && !q.paused && q.currentTime > 0.05 && q : 'gone'; }, 25000, 8); if (!alive()) return out; out.film = v ? P.now() : null; out.kind = v ? /\.(\w+)\.mp4/.exec(v.currentSrc)?.[1] || '' : ''; }
  out.sent = P.getEntriesByType('resource').reduce((n, e) => n + (/\.mp4/.test(e.name) ? 0 : e.transferSize || 0), 0) + (P.getEntriesByType('navigation')[0]?.transferSize || 0);
  await until(() => w.document.querySelector('.home .tile'), 8000); await wait(1200);
  on('Counting the pictures of the home page'); const v = w.document.querySelector('.drive video'), q = () => v?.getVideoPlaybackQuality?.(), a = q(); out.home = await frames(w, 4000);
  const z = q(); if (a && z && out.film > 0 && z.totalVideoFrames > a.totalVideoFrames) out.lost = Math.round((100 * (z.droppedVideoFrames - a.droppedVideoFrames)) / (z.totalVideoFrames - a.totalVideoFrames));
  return out;
}
const WAY = [['Arcade', '#/arcade', '.arcade .poster'], ['A case file', '#/p/ferrari', '.cf__title'], ['The system', '#/system', '.system h1'], ['Back home', '#/', '.home .hero']];
/** from the change of address to the new page on the screen, for each page of a little walk */
export async function walk(frame, on, alive) {
  const w = frame.contentWindow, out = [];
  for (const [name, to, sel] of WAY) {
    if (!alive()) return out; on(`Going to: ${name.toLowerCase()}`); await wait(900); const t = performance.now();
    w.location.replace(new URL(to, w.location.href)); // replace: the way back stays as it was. In full, or it would count from the page around the frame and load everything anew
    const took = await new Promise((done) => { const rope = setTimeout(() => done(null), 12000), look = () => { if (w.document.querySelector(sel)) w.requestAnimationFrame(() => setTimeout(() => { clearTimeout(rope); done(performance.now() - t); }, 0)); else if (performance.now() - t < 12000) w.requestAnimationFrame(look); }; look(); });
    out.push([name, took]);
  }
  return out;
}

// ---- what each of REDLINE's effects takes. Where the big crossing opens and the sun stands low ahead: long shadows on the road, rays between the towers, and always the very same picture
const SPOT = 330, OF = [['shadow', 'Shadows from the sun'], ['fog', 'Mist'], ['rays', 'Light rays'], ['ao', 'Dark corners'], ['relief', 'Road and rock detail'], ['coat', 'Lacquer on the paint'], ['blur', 'Motion blur'], ['beam', 'Headlight beams in the air'], ['night', 'Shadows at night'], ['skin', 'Light through skin and leaves'], ['sky', 'The sky in the paint']];
/** g: the engine as it drives by itself. Its own card clock weighs one effect after the other (costs, game/engine.js); where there is none the pictures are counted, with the effects and without.
 *  Nothing is saved of what is changed here: this drive has settings of its own, and they go with it */
export async function sunny(g, on, alive) {
  const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, there = () => { g.restart(1); const S = g.state(); S.d = SPOT; S.x = 0; if (S.auto) S.auto.d = SPOT; /* the one who drives it */ g.world.snap(true); }, count = (l) => (l.some((f) => !f) ? null : Math.round(l.reduce((a, f) => a + f.fps, 0) / l.length));
  const was = g.fx.pin; on('REDLINE drives into the sun'); g.configure({ time: 'outrun', weather: 'clear' }); there(); await wait(1500); if (!alive()) return null;
  const drive = still ? null : await frames(window, 4000); if (!alive()) return null;
  const s = g.stats(), out = { still, drive, stands: g.effects(), size: s.size, part: Math.min(1, s.size[0] / (window.innerWidth * (window.devicePixelRatio || 1))), light: !g.ladder.top, clock: s.clock, cost: null, both: null }; there();
  if (s.clock && !out.light) { on('Weighing the effects'); let late = false; const w = g.costs(24, () => alive() && !late); out.cost = await Promise.race([w, wait(30000)]) || null; late = true; if (!out.cost) await Promise.race([w, wait(3000)]); /* it puts back what it held */ if (!alive()) return null; }
  if (!out.cost && !still) {
    on('With the effects, and without'); const seen = [[], []];
    try { for (let i = 0; i < 4; i++) { g.fx.pin = i % 2 ? 'none' : g.ladder.mine; await wait(600); if (!alive()) return null; seen[i % 2].push(await frames(window, 2000)); if (!alive()) return null; } } finally { g.fx.pin = was; } // in turns, for the road is not the same all along
    out.both = seen.map(count);
  }
  return out;
}
const mst = (v) => (v < 0.05 ? 'next to nothing' : `${v.toFixed(2)} ms`);
/** → [[what, value], ...], in the words of somebody who plays it */
export function effects(s) {
  if (!s) return []; const c = s.cost, on = OF.filter(([id]) => s.stands[id] > 0.5).map((q) => q[1]), p = Math.round(100 * s.part);
  return [
    ...(s.still ? [] : [['In the sun it drives at', run(s.drive)]]),
    ...(c ? [['One whole picture, everything on', `${c.all.toFixed(1)} ms of the graphics card's time. At 60 pictures a second it has 16.7`], ['The same picture without effects', `${c.base.toFixed(1)} ms`], ...OF.map(([id, n]) => [n, id === 'blur' && s.still ? 'off, you asked for less movement' : mst(c[id])])] : []),
    ...(s.both ? [['With its effects', s.both[0] ? `${s.both[0]} pictures a second` : 'not measured'], ['Without them', s.both[1] ? `${s.both[1]} pictures a second` : 'not measured']] : []),
    ['On while it drove', on.length === OF.length ? `all ${['seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][OF.length - 7]}` : on.join(', ') || 'none'],
    ['Size of the picture', `${s.size[0]} by ${s.size[1]}, ${p > 98 ? 'as sharp as this screen' : `${p} of 100 of this screen's sharpness`}`],
  ];
}
/** why there are no milliseconds. '' when there are */
export const why = (s) => (!s || s.cost ? '' : (!s.clock ? 'This browser does not say what a single effect takes.' : s.light ? 'The light version of the game runs here, with few effects.' : 'The effects could not be weighed one by one, the machine was too busy.') + (s.still ? ' You asked for less movement, so the game stands still here.' : ' So here is the drive with all it has, and with none.'));

const secs = (ms) => (ms < 995 ? `${Math.round(ms / 10) * 10} ms` : `${(ms / 1000).toFixed(1)} s`);
const run = (f) => (f ? `${f.fps} pictures a second, 19 of 20 within ${Math.round(f.slow)} ms, the longest ${Math.round(f.worst)} ms` : 'not measured, the tab was out of sight or the machine was too busy');
/** → [[what, value], ...] */
export const rows = (r) => [
  ['First picture of the home page', r.first == null ? 'not measured' : secs(r.first)],
  ['The film moves after', r.film === 'off' ? 'you stopped it on the home page' : r.film == null ? 'it did not start' : secs(r.film) + (r.kind ? ` (${r.kind})` : '')],
  ['The home page runs at', run(r.home)],
  ...(r.lost == null ? [] : [['Film pictures left out', `${r.lost} of 100`]]),
  ...(r.walk || []).map(([n, t]) => [`Page change: ${n.toLowerCase()}`, t == null ? 'did not come' : secs(t)]),
  ['REDLINE drives at', r.gameUp ? run(r.game) : 'it does not run here'],
  ...(r.gameUp ? [['REDLINE was ready after', secs(r.gameUp)]] : []),
];
/** one or two plain sentences. The worst thing first */
export function word(r) {
  const bad = [], slow = Math.max(0, ...(r.walk || []).map((x) => x[1] ?? 12000));
  if (!r.gameUp) bad.push('REDLINE does not run in this browser'); else if (r.game && r.game.fps < 45) bad.push(`REDLINE is heavy for this machine (${r.game.fps} pictures a second)`);
  if (r.home && r.home.fps < 45) bad.push('the home page does not run smoothly'); if (r.lost > 10) bad.push('the film leaves pictures out');
  if (typeof r.film !== 'string' && !(r.film < 3000)) bad.push('the film starts late'); if (slow > 400) bad.push('some pages take a moment to open'); if (r.first > 1500) bad.push('the first picture is late');
  if (!bad.length) return 'All quick here. Nothing to wait for.';
  const s = bad.length > 1 ? `${bad.slice(0, -1).join(', ')} and ${bad.at(-1)}` : bad[0]; return `${s[0].toUpperCase()}${s.slice(1)}. ${bad.length > 2 ? '' : 'The rest is quick.'}`.trim();
}
/** what this was measured on */
export function machine() {
  const n = navigator, c = n.connection, l = [`${window.innerWidth} by ${window.innerHeight}, ${+window.devicePixelRatio.toFixed(2)} dots a point`]; let card = '';
  try { const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }), x = g.getExtension('WEBGL_debug_renderer_info'); card = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { card = 'no graphics card in reach'; }
  l.push(card); if (n.hardwareConcurrency) l.push(`${n.hardwareConcurrency} threads`); if (n.deviceMemory) l.push(`${n.deviceMemory} GB or more`); if (c?.downlink) l.push(`line about ${c.downlink} Mbit`); return l;
}
