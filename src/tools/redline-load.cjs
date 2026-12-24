// How Redline loads and how much work a crowded street is, counted, because a software renderer's clock says nothing about a real card.
//   node tools/redline-load.cjs <built site> [scenes] [options]
//   scenes   start,shibuya,shinjuku,akiba,ginza,kite,suzuka (default: start). start = open the page, press Drive as soon as a person can, twenty seconds of road
//   --slow=150-400   a card that builds shaders slowly: this many ms each, --slots=4 at a time. Asking such a shader anything before it is done is a stall, and is counted
//   --press=0        seconds between the first picture and the press on Drive (also 3, 10)
//   --film=dir       pictures while it runs: every --every=0.25 s for --for=5 s after Drive. Without it nothing is painted, only counted
//   --size=1280x720  --touch  --quality=high|balanced|low  --speed=60 (metres a second through a district)
//   --json=file      the numbers, for a table of before and after (--compare=a.json,b.json prints two of them side by side)
// What is counted: programs linked, shaders asked before they were ready, bytes handed to the card (buffers and drawings) in every frame, draws and triangles
// of a frame, the page's own time in a frame, and how many things the lens should see that are not drawn because their shader is not there yet ("missing"),
// with the nearest of them. Drawing calls are counted and not carried out, so the page's own time is its own; time spent on filming is taken off its clock.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? '1']; })), [root, only] = args.filter((a) => !a.startsWith('--'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
const ROWS = [['first', 'first picture, s'], ['wait', 'wait after pressing Drive, s'], ['garageLinks', 'programs before Drive'], ['links', 'programs linked in the drive'], ['stalls', 'shaders waited for'], ['held', 'longest the old picture stood in the drive, s'], ['worstUp', 'worst frame uploaded, KB'], ['up', 'uploaded in the drive, MB'], ['cpu', 'own time a frame, ms (median)'], ['cpu95', 'own time, 95 of 100'], ['cpuMax', 'own time, worst'], ['calls', 'draws, median'], ['callsMax', 'draws, worst'], ['tris', 'triangles, median (thousands)'], ['trisMax', 'triangles, worst (thousands)'], ['missing1', 'things missing in the first second (most)'], ['missing', 'things missing later (most)'], ['near', 'nearest thing missing, m'], ['missT', 'seconds with something missing within 150 m']];
const table = (cols) => { const names = [...new Set(cols.flatMap((c) => Object.keys(c.data)))]; for (const n of names) { console.log(`\n${n.padEnd(46)}${cols.map((c) => c.name.padStart(12)).join('')}`); for (const [k, t] of ROWS) if (cols.some((c) => c.data[n]?.[k] != null)) console.log(`  ${t.padEnd(44)}${cols.map((c) => String(c.data[n]?.[k] ?? '').padStart(12)).join('')}`); } };
if (opt.compare) { table(opt.compare.split(',').map((f) => ({ name: path.basename(f, '.json').slice(0, 11), data: JSON.parse(fs.readFileSync(f)) }))); process.exit(0); }

/** in the page, before anything else: every call to the card goes through here */
function probe({ slow, slots, film }) {
  const P = WebGL2RenderingContext.prototype, X = 0x91B1, L = window.__load = { frames: [], on: true, paint: false, skew: 0, stalls: [], log: [] }, now = performance.now.bind(performance), ready = new WeakMap(), lanes = new Array(slots).fill(0); let f = null, seed = 7;
  const fresh = () => ({ t: performance.now(), links: 0, up: 0, tex: 0, big: '', calls: 0, puts: 0, before: 0, tris: 0, cpu: 0 }); f = fresh(); performance.now = () => now() - L.skew;
  const wrap = (n, g) => { const old = P[n]; P[n] = function (...a) { return g.call(this, old, a); }; };
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stall = (p, what) => { const t = ready.get(p); if (t > performance.now()) { L.stalls.push([Math.round(performance.now()), Math.round(t - performance.now()), what]); ready.set(p, 0); } };
  wrap('linkProgram', function (old, a) { f.links++; if (window.__redline) L.log.push([Math.round(performance.now()), (this.getAttachedShaders(a[0])[1] && this.getShaderSource(this.getAttachedShaders(a[0])[1]).replace(/\s+/g, ' ').slice(-260)) || '']); let i = 0; for (let k = 1; k < slots; k++) if (lanes[k] < lanes[i]) i = k; if (slow) { lanes[i] = Math.max(performance.now(), lanes[i]) + slow[0] + rnd() * (slow[1] - slow[0]); ready.set(a[0], lanes[i]); } return old.apply(this, a); });
  wrap('getProgramParameter', function (old, a) { if (a[1] === X) return performance.now() >= (ready.get(a[0]) || 0); stall(a[0], 'param'); return old.apply(this, a); });
  wrap('useProgram', function (old, a) { if (a[0]) stall(a[0], 'use'); return old.apply(this, a); });
  for (const n of ['getUniformLocation', 'getActiveUniform', 'getAttribLocation']) wrap(n, function (old, a) { stall(a[0], n); return old.apply(this, a); });
  const bytes = (n, what) => { if (window.__redline?.mode === 'play') f.up += n; else { f.before += n; return; } if (n > 2e5) f.big += ` ${what}:${Math.round(n / 1024)}`; };
  wrap('bufferData', function (old, a) { bytes(typeof a[1] === 'number' ? 0 : a[4] ? a[4] * a[1].BYTES_PER_ELEMENT : a[1]?.byteLength || 0, 'buffer'); return old.apply(this, a); });
  wrap('bufferSubData', function (old, a) { bytes(a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : a[2]?.byteLength || 0, 'sub'); return old.apply(this, a); });
  const size = (a) => { const s = a[a.length - 1]; if (!s || typeof s !== 'object') return 0; return s.byteLength ?? (s.width || s.videoWidth || 0) * (s.height || s.videoHeight || 0) * 4; };
  for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) wrap(n, function (old, a) { const s = size(a.length > 9 && typeof a[a.length - 1] === 'number' ? a.slice(0, -1) : a); f.tex += s; bytes(s, n); return old.apply(this, a); });
  const tri = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0);
  wrap('drawElements', function (old, a) { if (a[1] === 3) f.puts++; else f.calls++; /* a single triangle: a pass over the picture, or a thing being tried out where nobody looks */ f.tris += tri(a[0], a[1]); if (L.paint) return old.apply(this, a); }); wrap('drawArrays', function (old, a) { if (a[2] === 3) f.puts++; else f.calls++; f.tris += tri(a[0], a[2]); if (L.paint) return old.apply(this, a); });
  wrap('drawElementsInstanced', function (old, a) { if (a[1] === 3) f.puts++; else f.calls++; f.tris += tri(a[0], a[1]) * a[4]; if (L.paint) return old.apply(this, a); }); wrap('drawArraysInstanced', function (old, a) { f.calls++; f.tris += tri(a[0], a[2]) * a[3]; if (L.paint) return old.apply(this, a); });
  // nothing is painted, so an empty card is always done and its clock stays out of it: the frame's own rate decides nothing here
  { const e = document.createElement('canvas').getContext('webgl2')?.getExtension('WEBGL_multi_draw'), M = e && Object.getPrototypeOf(e), old = M?.multiDrawElementsWEBGL; // many stretches with one call: one call, and all of their triangles
    if (old) M.multiDrawElementsWEBGL = function (...a) { f.calls++; for (let i = 0; i < a[6]; i++) f.tris += tri(a[0], a[1][a[2] + i]); if (L.paint) return old.apply(this, a); }; }
  const ext = P.getExtension; P.getExtension = function (n) { return /timer_query/.test(n) ? null : /parallel_shader/.test(n) ? { COMPLETION_STATUS_KHR: X } : ext.call(this, n); }; const sup = P.getSupportedExtensions; P.getSupportedExtensions = function () { return [...new Set([...sup.call(this), 'KHR_parallel_shader_compile'])]; };
  /** what the lens should see and does not get: [how many, metres to the nearest, its names] */
  const missing = () => {
    const g = window.__redline; if (!g?.scene) return [0, 0, '']; const cam = g.camera, e = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, m = new Array(16), c = cam.matrixWorld.elements; let n = 0, near = 1e9; const who = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[j * 4 + i] = p[i] * e[j * 4] + p[4 + i] * e[j * 4 + 1] + p[8 + i] * e[j * 4 + 2] + p[12 + i] * e[j * 4 + 3];
    const sees = (x, y, z, r) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < -r) return false; const X2 = m[0] * x + m[4] * y + m[8] * z + m[12], Y2 = m[1] * x + m[5] * y + m[9] * z + m[13], k = r * 2.2; return Math.abs(X2) < w + k && Math.abs(Y2) < w + k; };
    const go = (o) => { if (!o.visible) return; if ((o.isMesh || o.isPoints || o.isLine) && (o.layers.mask === 0 || o.userData.waits) && !(o.isInstancedMesh && !o.count)) { const G = o.geometry, S = G.boundingSphere || (G.computeBoundingSphere(), G.boundingSphere), M = o.matrixWorld.elements; let d = 1e9;
      const one = (E) => { const s = S.center, x = E[0] * s.x + E[4] * s.y + E[8] * s.z + E[12], y = E[1] * s.x + E[5] * s.y + E[9] * s.z + E[13], z = E[2] * s.x + E[6] * s.y + E[10] * s.z + E[14], r = S.radius * Math.hypot(E[0], E[1], E[2]); if (!(r > 1e4) && !sees(x, y, z, r)) return; d = Math.min(d, Math.max(0, Math.hypot(x - c[12], y - c[13], z - c[14]) - r)); };
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) one(o.instanceMatrix.array.subarray(i * 16, i * 16 + 16)); else one(M); if (d < 1e9 && (!o.geometry.isInstancedBufferGeometry || o.geometry.instanceCount)) { n++; near = Math.min(near, d); if (who.length < 6) who.push(`${o.name || o.userData.kit || o.parent.name || Object.keys(o.geometry.attributes).slice(2).join('.')}@${Math.round(d)}`); } }
      for (const k of o.children) go(k); }; go(g.scene); return [n, near, who.join(' ')];
  };
  L.missing = missing;
  const raf = window.requestAnimationFrame.bind(window); let round = null, tick = 0;
  // every frame: the callbacks of the page, timed, then what it did. Work between two frames (the city is laid there) counts for the frame after it
  window.requestAnimationFrame = (cb) => raf(() => {
    const t = performance.now(), snap = L.film && t >= L.film.next; if (round === null) { round = t; raf(() => {}); queueMicrotask(() => {}); }
    if (snap) { L.paint = true; } const a = now(), n0 = f.calls; let took = 0; try { cb(t); } finally { took = now() - a; if (snap) { L.paint = false; const c = document.querySelector('canvas'); if (c && f.calls > n0 + 40) { L.shots.push([+(t - L.film.t0).toFixed(0), c.toDataURL('image/jpeg', 0.86)]); L.film.next = t + L.film.every; if (t - L.film.t0 > L.film.long) L.film = null; } L.skew += now() - a - 8; } else f.cpu += took; }
    round = null;
  });
  L.shots = []; let last = 0;
  const beat = () => { raf(beat); const t = performance.now(); f.dt = t - last; last = t; if (tick++ % 4 === 0 && window.__redline && f.calls) { const a = now(), m = missing(); f.miss = m[0]; f.near = m[1]; f.who = m[2]; L.skew += now() - a; } f.phase = window.__redline?.mode === 'play' ? 'race' : 'garage'; f.gone = !!document.querySelector('.rl-still.gone'); if (f.calls || f.links || f.up || f.cpu > 0.5) L.frames.push(f); f = fresh(); }; raf(beat);
}

const med = (l, k = 0.5) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))] : 0; }, r1 = (v) => +v.toFixed(1);
/** the numbers of one drive: frames from the press on */
function sums(F, t0) {
  const D = F.filter((f) => f.phase === 'race' && f.calls > 40), a = D[0]?.t ?? t0, seen = D.filter((f) => f.miss != null), gap = (f) => f.miss && f.near < 150; let missT = 0; seen.forEach((f, i) => { if (gap(f)) missT += ((seen[i + 1]?.t ?? f.t) - f.t) / 1000; });
  const early = seen.filter((f) => f.t - a < 1000), late = seen.filter((f) => f.t - a >= 1000), all = F.filter((f) => f.t >= a), some = all.filter((f) => f.calls <= 40), held = Math.max(0, ...some.map((f) => { let k = F.indexOf(f), i = k; while (F[i + 1]?.calls <= 40) i++; return (F[i + 1]?.t ?? F[i].t) - f.t; }));
  return { links: all.reduce((n, f) => n + f.links, 0), held: r1(held / 1000), worstUp: Math.round(Math.max(0, ...D.map((f) => f.up)) / 1024), up: r1(all.reduce((n, f) => n + f.up, 0) / 1048576), cpu: r1(med(D.map((f) => f.cpu))), cpu95: r1(med(D.map((f) => f.cpu), 0.95)), cpuMax: r1(Math.max(0, ...D.map((f) => f.cpu))), calls: Math.round(med(D.map((f) => f.calls))), callsMax: Math.max(0, ...D.map((f) => f.calls)), tris: Math.round(med(D.map((f) => f.tris)) / 1000), trisMax: Math.round(Math.max(0, ...D.map((f) => f.tris)) / 1000), missing1: Math.max(0, ...early.map((f) => f.miss)), missing: Math.max(0, ...late.map((f) => f.miss)), near: seen.some((f) => f.miss) ? Math.round(Math.min(...seen.filter((f) => f.miss).map((f) => f.near))) : '', missT: r1(missT) };
}
// where the crowds are: map, the piece of road it starts on (track/tokyo.js), metres before it, seconds
const PLACES = { shibuya: ['tokyo', 'scramble', 260, 9], shinjuku: ['tokyo', 'gate', 120, 12], akiba: ['tokyo', 'akiba', 120, 9], ginza: ['tokyo', 'ginza', 120, 9], kite: ['kite', 'lantern', 60, 9], suzuka: ['suzuka', 'start', 300, 9] };
let T0 = null; const metres = async ([m, id, back]) => { T0 ||= await import(path.join(__dirname, '../src/game/track/circuit.js')); T0.useMap(m); let s = T0.map.at[id]?.s0; for (let k = 0; s == null && k < T0.LAP_LENGTH; k += 5) { const d = T0.districtAt(T0.main, k); if ((d?.id || d) === id) s = k; } if (s == null) throw new Error('no such place: ' + id); return s - back; };
async function scene(b, url, name) {
  const [w, h] = (opt.size || '1280x720').split('x').map(Number), ctx = await b.newContext({ viewport: { width: w, height: h }, ...(opt.touch && { hasTouch: true, isMobile: true }) }), p = await ctx.newPage(), where = PLACES[name] && [...PLACES[name]], out = {}; if (where) where[2] = await metres(where);
  const said = new Set(), cry = (t) => { if (!said.has(t) && !/Failed to load resource/.test(t)) { said.add(t); console.log('ERR', t); } }; p.on('pageerror', (e) => cry(opt.verbose ? e.stack.slice(0, 600) : e.message)); p.on('console', (m) => { if (m.type() === 'error' || /WebGL|THREE/.test(m.text())) cry(m.text().slice(0, 200)); });
  await p.addInitScript(([m, q]) => { localStorage.setItem('nc2:redline', JSON.stringify({ map: m, radio: 'synth', v: 2, ...(q && { quality: q }) })); localStorage.setItem('rl:learned', '1'); }, [where?.[0] || 'tokyo', opt.quality]); await p.addInitScript(probe, { slow: opt.slow ? opt.slow.split('-').map(Number) : null, slots: +(opt.slots || 4), film: !!opt.film });
  await p.goto(`${url}#/play`); await p.waitForFunction(() => window.__redline && window.__load.frames.some((f) => f.gone && f.calls), null, { timeout: 90000, polling: 50 });
  const first = await p.evaluate(() => __load.frames.find((f) => f.gone && f.calls).t); out.first = r1(first / 1000); await p.waitForTimeout(1000 * (opt.press || 0));
  const t0 = await p.evaluate(([film, every, long]) => { const t = performance.now(); document.querySelector('.rl-btn--go').click(); if (film) __load.arm = [every, long]; return t; }, [!!opt.film && !where, 1000 * (opt.every || 0.25), 1000 * (opt.for || 5)]);
  await p.waitForFunction(() => { const r = document.querySelector('.rl--race'); if (r && __load.arm) { __load.film = { t0: performance.now(), next: 0, every: __load.arm[0], long: __load.arm[1] }; __load.arm = null; } return !!r; }, null, { timeout: 60000, polling: 16 });
  const t1 = await p.evaluate(() => performance.now()); out.wait = r1((t1 - t0) / 1000);
  if (where) { // set down before the district and driven through it at a steady speed by hand of the test
    await p.evaluate(([, , s0, secs, v, film]) => { const g = __redline, S = g.state(); __load.frames.length = 0; __load.stalls.length = 0; __load.drive = { s0, v, t: performance.now(), secs };
      S.d = s0; S.x = 0; if (S.police) S.police.on = false; const step = g.sim.step.bind(g.sim); let d = s0; g.sim.step = (dt) => { d += v * dt; const r = step(dt); S.d = d; S.x = 0; S.pi = 0; S.B.V = v; S.B.phi = S.B.beta = 0; S.hp = 1; return r; }; if (film) __load.film = { t0: performance.now(), next: 0, every: film[0], long: film[1] }; }, [...where, +(opt.speed || 60), opt.film ? [1000 * (opt.every || 0.25), 1000 * (opt.for || 5)] : null]);
    await p.waitForFunction(() => performance.now() - __load.drive.t > __load.drive.secs * 1000, null, { timeout: 80000 });
  } else { await p.keyboard.down('ArrowUp'); await p.waitForFunction((t) => performance.now() - t > 20000, t1, { timeout: 80000 }); }
  const { F, stalls, shots, stats, log } = await p.evaluate(() => ({ log: __load.log, F: __load.frames, stalls: __load.stalls, shots: __load.shots, stats: __redline.stats() })); Object.assign(out, sums(F, t1)); out.stalls = stalls.length; if (!where) out.garageLinks = F.filter((f) => f.phase !== 'race').reduce((n, f) => n + f.links, 0);
  if (opt.film) { fs.mkdirSync(opt.film, { recursive: true }); shots.forEach(([t, d], i) => fs.writeFileSync(path.join(opt.film, `${name}-${String(i).padStart(2, '0')}-${t}.jpg`), Buffer.from(d.split(',')[1], 'base64'))); }
  if (opt.verbose) { const race = F.filter((f) => f.phase === 'race'), a = race[0]?.t || 0; console.log(name, JSON.stringify(stats)); for (const f of [...race].sort((x, y) => y.up - x.up).slice(0, 6)) console.log('  up', r1((f.t - a) / 1000), Math.round(f.up / 1024), 'KB', f.big); for (const f of [...race].sort((x, y) => y.cpu - x.cpu).slice(0, 6)) console.log('  cpu', r1((f.t - a) / 1000), r1(f.cpu), 'ms, up', Math.round(f.up / 1024), 'links', f.links); let was = ''; for (const f of race) if (f.miss && f.who !== was) { was = f.who; console.log('  gap', r1((f.t - a) / 1000), f.miss, f.who); } for (const s of stalls.slice(0, 12)) console.log('  stall', r1((s[0] - a) / 1000), ...s.slice(1)); for (const s of log.filter((l) => l[0] > a).slice(0, 8)) console.log('  link', r1((s[0] - a) / 1000), s[1]); console.log('  frames', race.length, 'links at', race.filter((f) => f.links).map((f) => `${r1((f.t - a) / 1000)}:${f.links}`).join(' ')); }
  await ctx.close(); return out;
}
const sv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  // not localhost: there the engine asks every shader how it went, and a visitor's browser does not
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP redline.test 127.0.0.1', '--disable-background-timer-throttling', '--autoplay-policy=no-user-gesture-required'] }), data = {}; let bad = 0;
  for (const n of (only || 'start').split(',')) try { data[n] = await scene(b, `http://redline.test:${sv.address().port}/`, n); } catch (e) { bad = 1; console.log(n, 'FAILED', e.message.slice(0, 400)); }
  await b.close(); sv.close(); table([{ name: opt.name || 'now', data }]); if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(data, null, 1)); process.exit(bad);
});
