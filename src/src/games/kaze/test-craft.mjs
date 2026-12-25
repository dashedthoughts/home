// KAZE seams, in node: the drawing chooser, the brushes and packs, and every scene and run starting and ending clean.
// test.mjs runs this with the rest; alone: node src/games/kaze/test-craft.mjs. (Browser half: test/kaze-seams.cjs)
import { createSim, step, blankInput, setDifficulty, DT } from './sim.js';
import { BOSSES, ARMS, DIFF } from './data.js';
import { Input } from './input.js';
import { readFileSync } from 'node:fs';

// a canvas that draws nothing and remembers nothing, enough to run the real painters
const ctx = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createImageData' ? (w, h) => ({ data: {}, width: w, height: h }) : /Gradient|Pattern/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
const canvas = () => ({ width: 0, height: 0, getContext() { return this._g || (this._g = ctx()); } });

export async function craft(ok) {
  const had = globalThis.document, fetch0 = globalThis.fetch; const A = await import('./actors.js'), C = await import('./cine.js'); // (loaded before the stand-in page exists)
  // ---- the ronin's drawings answer to this moment, never to an old one
  const names = 'idle run start stop walk jump land dodge look draw guardidle slash1 slash2 slash3 slash1b stalk guardin guard parry block runsword hit dash heavy sheathe counter airslash zan1 zan2 zan3 chiburi parry2 block2'.split(' ');
  const clips = Object.fromEntries(names.map((n) => [n, { name: n, dur: 0.6, n: 12, st: 3 }])), asked = [];
  const cast = { p: new Map([['ren', { clips }]]), has: () => true, get: (w, n) => { asked.push(n); return clips[n]; }, ready: () => true }, r = { cast, hitstop: 0 };
  const P = (o) => Object.assign({ st: 'idle', stt: 0, vx: 0, vy: 0, y: 0, face: 1, drawn: true, combo: 0, cid: 1, arm: 'sword' }, o);
  const run = (fig, list, foes = []) => { const out = [], s = { phase: 'play', pt: 0, wind: { gust: 0 }, foes }; for (const [st, sec, o] of list) for (let t = DT; t < sec; t += DT) { const q = A.chooseRonin(r, s, P(Object.assign({ st, stt: t }, o)), fig, DT, 'play'); if (out[out.length - 1] !== q.n) out.push(q.n); } return out; };
  let f = A.newFig(); run(f, [['idle', 0.5]]); f.pfx = { t: 0, big: true }; run(f, [['guard', 0.05], ['slash', 0.4, { cid: 2 }], ['idle', 3]]); let q = run(f, [['guard', 0.6]]);
  ok(q[0] === 'guardin', `a fresh guard three seconds after a parry opens with ${q[0]}, not the parry's bright drawing`);
  f = A.newFig(); run(f, [['idle', 0.5]]); f.after = 'zan3'; f.afterCid = 1; q = run(f, [['move', 1, { vx: 255, drawn: false }], ['idle', 1, { drawn: false }], ['air', 0.5, { drawn: false }], ['idle', 2, { drawn: false }]]);
  f.after = 'zan3'; f.afterCid = 1; const q2 = run(f, [['dodge', 0.4, { cid: 1 }], ['idle', 1]]); ok(!q2.includes('zan3'), 'a victory pose does not survive a roll');
  f = A.newFig(); f.after = 'zan3'; f.afterCid = 4; q = run(f, [['slash', 0.5, { cid: 4 }], ['idle', 1, { cid: 4 }]]); ok(q.includes('zan3') && q.includes('chiburi'), `the cut that ends a fight still has its last pose (${q})`);
  clips.slash1b.st = 0; f = A.newFig(); q = []; for (let i = 0; i < 12; i++) q.push(...run(f, [['slash', 0.2, { cid: 50 + i }], ['idle', 0.1]])); ok(!q.includes('slash1b') && asked.includes('slash1b'), 'a drawing that is not decoded is asked for, and not chosen');
  f = A.newFig(); f.steel = false; f.home = { cid: 9 }; q = run(f, [['heavy', 0.5, { cid: 9 }], ['idle', 2, { cid: 9 }], ['move', 0.5, { cid: 9, vx: 120 }]], [{ st: 'dead' }]); ok(!q.some((n) => /heavy|draw|guardidle|stalk|zan/.test(n)), `after the last cut's painting the sword stays home (${q})`);
  q = run(f, [['idle', 1, { cid: 9 }]], [{ st: 'ready' }]); ok(q[0] === 'draw', 'and comes out again when someone new stands there');

  { // a cut begun while time is held is still drawn on his short guard for a moment: its ink stays inside the pictures there are
    const c3 = { name: 'guardin', n: 3, pack: { who: 'ren' }, tip: [[40, -60], [44, -52], [46, -44]], base: [[8, -50], [9, -48], [10, -46]] }; let q3 = null; try { q3 = A.newSlash(c3, 1, 3, 0, 0, 1); } catch (e) { q3 = null; } ok(q3 && q3.P.length > 2, 'the ink of a cut never reads past the last drawing');
  }

  // ---- he moves without a jump: the drawings themselves, as the page gets them
  {
    const b = readFileSync(new URL('../../../../media/kaze/fig/ren.m.bin', import.meta.url)), J = JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))); for (const k in J) { const c = J[k]; c.name = k; c.st = 3; c.n = c.dt.length; c.T = [0]; for (const d of c.dt) c.T.push(c.T[c.T.length - 1] + d); c.dur = c.T[c.n]; }
    for (const [k, n] of [['run', 40], ['runsword', 40], ['walk', 32], ['stalk', 32]]) {
      const c = J[k]; let w = 0, m = 0; for (let i = 0; i < c.n; i++) for (const e of [0, 1]) { const p = c.feet[i][e], q = c.feet[(i + 1) % c.n][e]; if (p == null || q == null) continue; m++; w = Math.max(w, Math.abs(p - q - c.stride * c.dt[i] / c.dur)); }
      ok(c.n >= n && m >= c.n * 0.5 && w < 2.2, `${k}: ${c.n} drawings to a stride, and the foot on the ground goes back as fast as the ground (${w.toFixed(1)} off at most)`);
    }
    const cast2 = { tick: 0, p: new Map([['ren', { clips: J }]]), has: (_, n) => !!J[n], get: (_, n) => J[n], ready: () => true }, r2 = { cast: cast2, hitstop: 0 }, S = { phase: 'play', pt: 0, wind: { gust: 0 }, foes: [], arena: {} };
    for (const [n, vx, drawn, to, o] of [['run', 255, false, 'jump', { st: 'air', vy: 400, y: 9 }], ['run', 255, false, 'dodge', { st: 'dodge', dodgeDir: 1 }], ['runsword', 255, true, 'guardin', { st: 'guard' }], ['stalk', 150, true, 'guardin', { st: 'guard' }], ['stalk', 150, true, 'dodge', { st: 'dodge', dodgeDir: 1 }]]) {
      const bad = []; for (let g = 0.02; g < 1; g += 0.09) { const F = A.newFig(); F.steel = drawn; for (let i = 0; i < 3; i++) { F.cn = n; F.gp = g; A.chooseRonin(r2, S, P({ st: 'move', vx, drawn }), F, 0, 'play'); } const c = J[n + '2' + to], L = []; for (let i = 0; i < 6; i++) L.push(A.chooseRonin(r2, S, P(Object.assign({ stt: i * DT, vx, drawn }, o)), F, DT, 'play')); if (!c || L[0].n !== c.name || Math.floor(L[0].i / (c.n / 4)) !== Math.floor(g * 4) || L[4].n !== to) bad.push(g.toFixed(2) + ':' + L.map((q) => q.n + (q.i ?? ''))); }
      ok(!bad.length, `from ${n} to ${to}: on his way in the very next picture, from the foot he is on, and there within five ${bad.slice(0, 2)}`);
    }
    for (const st of ['hit', 'dodge']) for (const key of [false, true]) { // out of a blow or a roll: no key, no step
      const F = A.newFig(), Q = { ...S, prev: { right: key } }, q = []; F.steel = true; for (let i = 0; i < 24; i++) A.chooseRonin(r2, Q, P({ st, stt: i / 60, vx: 80, dodgeDir: 1, drawn: true }), F, 1 / 60, 'play');
      for (let i = 0; i < 9; i++) q.push(A.chooseRonin(r2, Q, P({ st: i ? 'move' : 'idle', vx: key ? 24 + i * 12 : 24 * 0.75 ** i, drawn: true }), F, 1 / 60, 'play').n);
      ok(q.some((n) => /^(stalk|runsword)/.test(n)) === key, `out of ${st} ${key ? 'with the key held he walks on' : 'with no key held he stays where he stands'} (${[...new Set(q)]})`);
    }
    for (const k of ['slash1', 'slash2', 'slash3', 'slashrun', 'heavy']) ok(J[k].path && J[k].path.tip.length === J[k].path.d.length, `${k}: the way of the blade is known, so its ink can be laid`);
  }

  // ---- one move runs into the next: out of a cut or a roll, with the key still held, there is nothing between the last drawing and the run
  for (const st of ['slash', 'dodge']) {
    f = A.newFig(); run(f, [['idle', 0.5], [st, 0.4, { cid: 70 }]]); f.last = { c: clips[st === 'slash' ? 'slash1' : st], i: 11 }; q = run(f, [['idle', DT * 1.5, { cid: 70 }], ...Array.from({ length: 14 }, (_, i) => ['move', DT * 1.5, { cid: 70, vx: 18 * (i + 1) }]), ['move', 0.4, { cid: 70, vx: 255 }]]);
    ok(q.length === 2 && q[0] === f.last.c.name && q[1] === 'runsword', `out of a ${st} he runs at once (${q})`);
  }

  globalThis.document = { createElement: canvas };
  try {
    // ---- the grand scenes: every master's brushes are prepared, and no more than his scenes lay down
    const asks = new Set(), clip = { dur: 1, n: 4, st: 3, f: Array(9).fill([0, 0, 1, 1, 0, 0]), T: [0, 0.2, 0.4, 0.6, 1], pack: { px: 1 }, bmp: {} }, pack = { warm() {}, clips: {} };
    const cc = { pack: (w) => { asks.add(w); return pack; }, ready: () => true, has: () => true, get: () => clip }, c = new C.Cine(cc), g = ctx(); let worst = 0;
    for (const b in BOSSES) {
      C.dropBrushes(true); c.drop(true); asks.clear(); c.warm(b); while (c.todo && c.todo.length) c.idle(); const made = new Set(C.brushKeys()); worst = Math.max(worst, made.size);
      const arm = Object.keys(ARMS).find((k) => ARMS[k].from === b && ARMS[k].fig), may = new Set(['x_ren', 'x_' + b, b, 'ren', arm && ARMS[arm].fig, arm && 'x_' + ARMS[arm].fig]);
      ok(made.size >= 5 && ![...asks].some((w) => !may.has(w) || /undefined|true/.test(w)), `${b}: warming asks only for his own packs (${[...asks]})`);
      c.drop(true); for (const k of ['shift', 'fall', b === 'sotetsu' ? 'ran' : '', arm ? 'gift' : '']) for (const [W, H] of [[1688, 780], [780, 1688]]) for (const reduced of [false, true]) if (k) { c.start(k, k === 'gift' ? arm : b); for (let i = 0; i < 500 && c.on; i++) c.draw(g, 0.02, { W, H, reduced, labels: {} }); ok(!c.on, `${b} ${k}: the scene ends`); }
      const used = new Set(C.brushKeys()), miss = [...used].filter((k) => !made.has(k)), idle = [...made].filter((k) => !used.has(k)); ok(!miss.length, `${b}: brushes painted in the middle of a scene: ${miss}`); ok(!idle.length, `${b}: brushes prepared for nothing: ${idle}`);
      c.drop(true); ok(!C.brushKeys().length && !c.sheet && !c.flats && !c.inks.m && !c.duel.m && !c.halos.size, `${b}: the brushes are let go`);
    }
    console.log(`  scenes: five masters, at most ${worst} brushes each, all let go`);
    // ---- the finishing blows: every weapon on the road and every master, painted ahead and never in the way
    { const K = await import('./kill.js'), b = readFileSync(new URL('../../../../media/kaze/fig/x_ren.d.bin', import.meta.url)), J = JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))), sz = (await import('./actors.js')).sizeOf('ren'); // the closing shot after each master: his whole head and hat, and paper over it
      for (const id of ['gonroku', 'ono', 'shizu', 'hyoe']) for (const [W, H] of [[1280, 720], [1920, 1080], [844, 390], [390, 844], [768, 1024], [1024, 768]]) { const V = c.view(W, H), S = K.lastShot(id, V), top = -Math.max(...J[S.Z.clip].head.map((q) => q[1])) - 13; ok(J[S.Z.clip] && S.y + top * S.s * sz > -V.hh * 0.95, `${id} ${W}x${H}: his hat is cut off by the edge of the paper (${(S.y + top * S.s * sz).toFixed(0)} of ${(-V.hh).toFixed(0)})`); } }
    { const K = await import('./kill.js'), clips = { fin_sword: { dur: 2.5, hold: 0.6, beats: [0, 0.5, 0.62, 1.8] }, fall_arch: { dur: 1.9, beats: [0, 0.07, 0.62, 1.35] } }, cs = { p: new Map([['ren', { clips }], ['bandit', { clips }]]) }, bare = { p: new Map() };
      const f = K.finPose(cs, 'sword', 'sword_level'); ok(f.clip === 'fin_sword' && f.t > 0.6 && f.t < 0.62 && f.t0 < 0.5 && K.keyOf(cs, 'sword', 'sword_level') === 'fin_sword', 'a finishing clip is held on the drawing of its cut'); ok(K.finPose(bare, 'sword', 'sword_level').clip === 'counter' && K.keyOf(bare, 'sword', 'sword_level') === 'level', 'without one he uses a move he has');
      ok(K.fallClip(cs, 'bandit') === 'fall_arch' && K.fallAt(cs, 'bandit', 'fall_arch', 1.9, 0, 0.8) === 0.07 && Math.abs(K.fallAt(cs, 'bandit', 'fall_arch', 1.9, 1, 0.8) - 1.4) < 1e-9, 'a falling clip waits upright and ends on the ground'); }
    { const K = await import('./kill.js'), VW = c.view(480, 270); for (const arm of ['sword', 'split', 'spear', 'fans']) { const L = K.roadPictures(arm); ok(L.length >= 1, `${arm}: has a finishing stroke of its own (${L})`);
        for (const id of L) for (const dir of [1, -1]) { c.drop(true); c.kills = L.indexOf(id); c.prepare('', arm, 480, 270); ok(!c.finish({ foe: 'bandit', fall: 'die1', arm, dir }), `${id}: no ink mixed yet, so nobody waits for it`); c.kills = L.indexOf(id); let n = 0; while (!c.inks.m.sheet && n++ < 9e4) c.idle();
          ok(c.finish({ foe: 'bandit', fall: 'die1', arm, dir }) && c.on.pic === id && c.on.kind === 'kill', `${id}: the last cut lays it`); const T = c.on.T; let t = 0; while (c.on && t < 9) { c.draw(g, 0.02, { W: 480, H: 270, labels: {} }); t += 0.02; } ok(T <= 1.7 && t <= 1.75, `${id}: over in ${t.toFixed(2)} s`); } }
      for (const b in BOSSES) { c.start(b === 'sotetsu' ? 'ran' : 'fall', b); ok(c.on.T >= 4 && c.on.T <= 6.3 && c.on.pic === b, `${b}: his own end, ${c.on.T} s`); c.on = null; }
      const { strokeInk } = await import('./bristle.js'), o = { w: 300, h: 160, lines: [{ P: (u) => [20 + 260 * u, 80], W: 70, press: () => 1, speed: (u) => 0.3 + u, seed: 4 }] }, A1 = strokeInk(o), A2 = strokeInk(o), sum = (x0, x1) => { let v = 0; for (let y = 0; y < 160; y++) for (let x = x0; x < x1; x++) v += A1.a[y * 300 + x]; return v; };
      ok(A1.a.every((v, i) => v === A2.a[i]) && A1.t.every((v, i) => v === A2.t[i]), 'the same brush with the same seed makes the same stroke'); ok(sum(40, 100) > sum(200, 260) * 1.5, `a stroke starts wet and ends dry (${(sum(40, 100) / Math.max(1, sum(200, 260))).toFixed(1)}x)`); c.drop(true);
      // a sheet that grows lays down only what is new: after every step it must hold just what the whole sheet would
      { const { inkSheet } = await import('./bristle.js'), page = globalThis.document, px = new Uint32Array(300 * 160); globalThis.document = { ...page, createElement: () => ({ width: 0, height: 0, getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w }), putImageData(D, X, Y, x, y, w, h) { const q = new Uint32Array(D.data.buffer); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px[j * 300 + i] = q[j * 300 + i]; } }) }) };
        const S = inkSheet(o, A1); let bad = 0; for (const [u, lo] of [[0.1, 0], [0.35, 0], [0.36, 0], [1, 0], [1, 0.4], [1, 0.9], [0.5, 0.2], [0, 0], [0.7, 0]]) { S.upto(u, lo); const z = Math.round(u * 255), l = Math.round(lo * 255); if (!px.every((v, i) => (v >>> 24) === (A1.t[i] && A1.t[i] <= z && A1.t[i] > l ? A1.a[i] : 0))) bad++; } globalThis.document = page; ok(bad === 0, `a growing stroke is at every step what the whole sheet would be (${bad} steps are not)`); } }
    { const { PACKS, INDEX } = await import('./packs.js'), at = (f) => readFileSync(new URL('../../../../media/kaze/fig/' + f, import.meta.url)); for (const w in INDEX) for (const t in INDEX[w]) { const b = at(`${w}.${t}.bin`), head = 4 + b.readUInt32LE(0); ok(INDEX[w][t] === head && b.subarray(4, head).equals(at(`${w}.${t}.json`)) && b.length === PACKS[w][t].at(-1), `${w}.${t}: the list beside the pack is the list in the pack`); } }
    // a scene waits for its people, but not for ever
    clip.st = 1; c.start('shift', 'ono'); let n = 0; while (c.on.t === 0 && n < 100) { c.draw(g, DT, { W: 800, H: 400, labels: {} }); n++; } ok(n > 55 && n < 65, `a scene holds its breath one second for a drawing that does not come (${n} frames)`); c.on = null;
    clip.st = 3; c.duel.prep('ono', c.view(800, 400)); c.duel.work(1e9); c.start('shift', 'ono'); c.draw(g, DT, { W: 800, H: 400, labels: {} }); ok(c.on.t > 0, 'and starts at once when he is there'); c.on = null;

    // ---- the renderer: a new run, and the world after a painting, carry nothing over
    const { registerHooks } = await import('node:module'); registerHooks({ load: (url, c0, next) => (url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + readFileSync(new URL(url), 'utf8') } : next(url, c0)) }); // (esbuild reads the json import for the page)
    const { Renderer } = await import('./render.js'); globalThis.fetch = () => new Promise(() => {}); const R = new Renderer(canvas()); R.resize(844, 390, 1);
    const s = createSim({ seed: 1, chapter: 0 }), ui = { mode: 'play', labels: {} }; ok(!s.card || (R.frame(s, 1, DT, ui), R.cine.on && R.cine.on.kind === 'open'), 'a chapter opens with its name'); { let k = 0; while (R.cine.on && k++ < 600) R.frame(s, 1, DT, ui); ok(!R.cine.on, 'and then lets him walk'); R.frame(s, 1, DT, ui); ok(!R.cine.on, 'once'); } s.p.cid = 7; s.p.st = 'slash'; s.p.stt = 0.1; s.arena = { ev: 0, x0: 0, x1: 900, boss: true }; s.foes = [{ id: 5, boss: 'gonroku', type: 'brute', x: 300, ox: 300, face: -1, st: 'dead', stt: 0, hp: 0, hpMax: 9, phase: 2 }];
    s.cues.push({ k: 'kill', id: 5, boss: 'gonroku', x: 300, how: 'slash', t: 0 }); R.frame(s, 1, DT, ui); ok(R.cine.on && R.cine.on.kind === 'fall', 'the last cut opens its painting');
    let k = 0; while (R.cine.on && k++ < 1200) R.frame(s, 1, DT, ui); const co = R.corpses.find((x) => x.boss);
    ok(!R.cine.on && co && co.t >= 2.3 && co.landed && !R.inkFrame && !R.flash && R.hitstop <= 0 && !R.slashes.length && R.pfig.steel === false, `after it he is already down and nothing flashes (t ${co && co.t.toFixed(2)}, ink ${R.inkFrame}, flash ${R.flash}, stop ${R.hitstop})`);
    R.cine.start('shift', 'gonroku'); R.giftT = 1; R.reset(); ok(!R.cine.on && !R.corpses.length && !R.figs.size && !R.cam.init && !R.slashes.length && !R.parts.some((p) => p.on), 'a new run finds a clean sheet');
    ok(R.waiting(s).length > 0, 'with no drawings the fight waits'); for (const w of ['ren']) R.cast.pack(w).stood = true; s.foes = []; ok(!R.waiting(s).length, 'and goes on when they are there'); R.dispose();
    ok(!C.brushKeys().length && !R.cast.p.size, 'leaving the game gives everything back');

    // ---- a pack never gives up
    const T0 = globalThis.setTimeout, waits = []; let tries = 0; globalThis.setTimeout = (fn, ms) => { waits.push(ms); T0(fn, 0); return 0; }; globalThis.fetch = () => { tries++; return Promise.reject(new Error('tunnel')); };
    const K = new A.Cast(), pk = K.pack('ren'); for (let i = 0; i < 100 && tries < 9; i++) await new Promise((z) => T0(z, 50)); /* (a busy machine is slow, not stubborn) */ ok(tries > 6 && Math.max(...waits) <= 8000 && waits[waits.length - 1] === 8000, `a pack keeps trying (${tries} times, at most ${Math.max(...waits)} ms apart)`);
    globalThis.fetch = () => { tries++; return Promise.resolve({ ok: false, status: 404 }); }; const n0 = tries, no = K.pack('nobody'); await new Promise((z) => T0(z, 60)); ok(no.gone && K.stands('nobody'), `but a pack that does not exist is not asked for all evening (${tries - n0})`); globalThis.fetch = () => { tries++; return Promise.reject(new Error('tunnel')); };
    K.dispose(); const at = tries; await new Promise((z) => T0(z, 40)); ok(tries <= at + 1 && pk.gone, 'and stops when he has left'); globalThis.setTimeout = T0;
  } finally { globalThis.document = had; if (had === undefined) delete globalThis.document; globalThis.fetch = fetch0; }

  // ---- difficulty taken up on the way
  { const s = createSim({ seed: 1, difficulty: 'blade' }); s.p.hp = 2; ok(setDifficulty(s, 'story') && s.diff === 'story' && s.p.hpMax === DIFF.story.hp && s.p.hp === DIFF.story.hp - 2, 'Story at a shrine: longer life, the same two wounds'); setDifficulty(s, 'lethal'); ok(s.p.hp >= 1 && s.p.hp <= s.p.hpMax, 'Lethal never kills by itself'); setDifficulty(s, 'blade', true); ok(s.p.hp === DIFF.blade.hp, 'a new chapter starts whole'); ok(!setDifficulty(s, 'nonsense') && s.diff === 'blade', 'an unknown difficulty is ignored'); }
  // ---- the second weapon is spoken of once, on the quiet road, and not again after he has used it
  { const s = createSim({ seed: 1, chapter: 1 }); let at = 0; for (let i = 0; i < 60 * 9 && !at; i++) { step(s, Object.assign(blankInput(), { right: true })); if (s.hint && s.hint.id === 'gift') at = s.t; } ok(at > 0 && !s.arena, `chapter 2 says how to change what he carries (${at.toFixed(1)} s)`); step(s, blankInput()); step(s, Object.assign(blankInput(), { swap: true })); step(s, blankInput()); ok(s.p.arm !== 'sword' && !(s.hint && s.hint.id === 'gift'), 'and the words go when he does it');
    const z = createSim({ seed: 1, chapter: 0 }); for (let i = 0; i < 600; i++) step(z, blankInput()); ok(!z.hintsSeen.gift, 'with one sword there is nothing to change'); }
  { const s = createSim({ seed: 1, chapter: 1 }); for (let i = 0; i < 30; i++) step(s, blankInput()); step(s, Object.assign(blankInput(), { up: true, interact: true, confirm: true })); step(s, blankInput()); ok(s.p.st === 'air', 'the A button, which also bows and sits, jumps where there is nothing to bow to'); }
  // ---- keys belong to the fight only while there is one
  { const I = new Input(), L = {}, w0 = globalThis.window; globalThis.window = { addEventListener() {}, removeEventListener() {} }; I.attach({ addEventListener: (k, fn) => { L[k] = fn; }, removeEventListener() {} }); let live = 0, stopped = 0; I.live = () => live; const key = (code, repeat) => L.keydown({ code, repeat, preventDefault: () => { stopped++; } }), out = {};
    key('Tab'); key('Space'); key('ArrowLeft'); ok(!stopped && !Object.keys(I.latch).length && !Object.keys(I.keys).length, 'a menu keeps its own keys'); live = 1; key('Digit2'); key('Tab'); ok(I.choose === 2 && !stopped, 'the haiku hears its numbers'); key('Space'); ok(I.latch.dodge, 'and the key that stands him up'); stopped = 0; key('Enter'); I.snapshot(out); ok(out.confirm && !stopped, 'and Enter, which still belongs to the page');
    I.settle(); live = 2; key('KeyJ', true); I.snapshot(out); ok(!out.slash, 'a key held since the menu is not a cut'); key('KeyD', true); I.snapshot(out); ok(out.right, 'but he may keep walking'); key('KeyJ'); L.keyup({ code: 'KeyJ' }); I.snapshot(out); ok(out.slash, 'a quick tap still arrives');
    I.touch.right = I.touch.run = true; I.settle(); I.snapshot(out); ok(!I.touch.right && !I.touch.run, 'a thumb does not outlive its stick'); I.detach();
    let down = new Set([0, 9]); const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [{ connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.has(i) })) }] } }); let esc = 0; I.onEsc = () => esc++;
    I.pollPad(); ok(I.tap.ok && esc === 1, 'a pad press is one press'); I.settle(); I.snapshot(out); I.snapshot(out); ok(!out.up && !out.interact && esc === 1 && !I.tap.ok, 'the button that pressed Resume does not jump'); down = new Set(); I.pollPad(); down = new Set([0]); I.snapshot(out); ok(out.up, 'the next press does'); if (nav) Object.defineProperty(globalThis, 'navigator', nav); if (w0 === undefined) delete globalThis.window; else globalThis.window = w0; }
}
if (process.argv[1] && /test-craft\.mjs$/.test(process.argv[1])) { let n = 0, bad = 0; await craft((c, m) => { n++; if (!c) { bad++; console.log('  FAIL ' + m); } }); console.log(`${n - bad}/${n} seam checks passed`); process.exit(bad ? 1 : 0); }
