#!/usr/bin/env node
// The standing photograph test: every screen of the site, at every size that counts, photographed and read for faults.
//
//   node tools/review/screens.cjs <built folder> <picture folder> [options]
//
//   --screens home,redline    a whole walk (redline), or single pictures of it (redline-drive). Default: all. --list names them
//   --sizes phone,1440x810    groups: up side phone laptop full tablet all, or WIDTHxHEIGHT. Default: phone and 1440x810
//   --mood outrun             the other colours      --calm   less motion      --keys   Tab three times before each picture
//   --against <folder>        an earlier picture folder: says how much of each picture has changed (needs ImageMagick)
//   --down                    pages: go on photographing one screen at a time to the end of the page
//
// A phone gets the edges of an iPhone (notch, round corners, home bar) forced on it, and a finger instead of a mouse.
// Faults: things on top of each other, cut off, inside those edges or under the dock, to press but smaller than 44 px,
// text under 12 px, squashed pictures and ovals, a page that scrolls sideways, errors. It ends with 1 if there is one.
// Whatever it finds, LOOK at the pictures: it cannot see ugly. Keep one job under 100 seconds: one walk, two or three sizes.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const L = require('../film-lib.cjs');

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 && !!args.splice(i, 1); }, opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const LIST = flag('--list'), CALM = flag('--calm'), KEYS = flag('--keys'), DOWN = flag('--down');
const PICK = opt('--screens', ''), SIZES = opt('--sizes', 'phone,1440x810'), MOOD = opt('--mood', ''), AGAINST = opt('--against', '');
const [ROOT, OUT] = args;

const GROUPS = { up: ['393x660', '375x553'], side: ['667x331', '740x340', '852x340'], laptop: ['1440x810', '1536x730'], full: ['1536x960', '2560x1440'], tablet: ['820x1180'] };
GROUPS.phone = [...GROUPS.up, ...GROUPS.side]; GROUPS.all = [...GROUPS.phone, ...GROUPS.laptop, ...GROUPS.full, ...GROUPS.tablet];
const sizes = [...new Set(SIZES.split(',').flatMap((s) => GROUPS[s] || [s]))];

// ---- the walks. go(hash) opens a page from nothing, shot(name) photographs and reads it, tap(selector), game(function) runs in the page once the game is there
const page = (hash, wait = 1.6) => async ({ go, wait: w, shot, name, down }) => { await go(hash); await w(wait); await shot(name); if (DOWN) await down(name); };
const at = (id) => async ({ go, wait, shot, p, name }) => { await go('#/'); await wait(1.2); await p.evaluate((q) => document.getElementById(q)?.scrollIntoView({ block: 'start', behavior: 'instant' }), id); await wait(1.4); await shot(name); };
const opening = (hash, chunk) => async ({ go, wait, shot, p, name }) => { await p.route('**/*.js', async (r) => { if (chunk(await (await r.fetch()).text())) await new Promise((t) => setTimeout(t, 6000)); await r.continue().catch(() => {}); }); await go(hash); await wait(1.5); await shot(name); await p.unrouteAll({ behavior: 'ignoreErrors' }); };
const WALKS = {
  home: page('#/'),
  work: at('work'), memes: at('memes'), photos: at('photos'), contact: at('contact'),
  case: page('#/p/zepto-teardown'),
  system: page('#/system'), lost: page('#/nowhere'), hall: page('#/arcade'),
  chill: async ({ go, wait, shot, tap, down, p }) => { await go('#/chill'); await wait(4); const thumb = await p.locator('.ch-thumb').isVisible(); await shot('chill'); if (DOWN) await down('chill'); if (thumb) { const row = async (n) => { await tap(`.ch-thumb [aria-controls="ch-${n}"]`); await wait(0.6); }; await row('drive'); await shot('chill-drive'); await row('music'); await shot('chill-music'); await row('music'); } await tap(thumb ? '.ch-thumb [aria-pressed]' : '.ch-hide'); await wait(1.5); await shot('chill-vibe'); },
  chhat: page('#/chhat', 3),
  opening: opening('#/arcade/machi', (t) => t.includes('MACHI needs WebGL')),
  redline: async ({ go, wait, shot, tap, p, T }) => {
    await go('#/play'); await p.waitForFunction(() => window.__redline && !document.querySelector('.rl-load'), null, { timeout: 60000 }); await wait(2.5); await shot('redline-menu');
    for (const n of ['More', 'Tune']) { await tap(`.rl-go button:text-is("${n}")`); await wait(0.6); await shot(`redline-${n.toLowerCase()}`); await tap('.rl-more .rl-x'); await wait(0.3); }
    await tap('button.rl-from'); await wait(1.5); await shot('redline-map'); await p.keyboard.press('Escape'); await wait(0.4);
    await tap('.rl-go button:text-is("Drive")'); await wait(9); await shot('redline-drive');
    if (T) await tap('.rl-pausebtn'); else await p.keyboard.press('Escape'); await wait(1); await shot('redline-pause');
  },
  ito: async ({ go, wait, shot, tap, p }) => {
    await go('#/arcade/ito'); await p.waitForSelector('.ito-title__menu', { timeout: 60000 }); await wait(2); await shot('ito-title');
    await tap('.ito-btn--go'); await wait(5); await shot('ito-play');
    await tap('.ito-pausebtn'); await wait(1); await shot('ito-pause');
    await tap('.ito-panel button:has-text("Settings")'); await wait(0.6); await shot('ito-settings');
  },
  machi: async ({ go, wait, shot, tap, p, T }) => {
    await go('#/arcade/machi'); await p.waitForFunction(() => window.__game?.id === 'machi', null, { timeout: 60000 }); await wait(6); await shot('machi-intro');
    if (T) await p.touchscreen.tap(150, 200); else await p.mouse.click(600, 300); await wait(4); await shot('machi-build');
    await tap('.machi [aria-label*="enu"]'); await wait(1); await shot('machi-menu');
  },
  kaze: async ({ go, wait, shot, tap, game, p }) => {
    await go('#/arcade/kaze'); await p.waitForSelector('.kz-menu', { timeout: 60000 }); await wait(3); await shot('kaze-title');
    await game((g) => g.goto(0, 0)); await wait(5); await shot('kaze-play');
    await tap('.kz-pausebtn', () => window.__game.pause()); await wait(0.8); await shot('kaze-pause');
    for (const n of ['Settings', 'Controls']) { await tap(`.kz-menu button:has-text("${n}")`); await wait(0.7); await shot(`kaze-${n.toLowerCase()}`); await tap('.kz-menu button:has-text("Back")'); await wait(0.4); }
  },
  kumite: async ({ go, wait, shot, tap, game, p }) => {
    await go('#/arcade/kumite'); await p.waitForSelector('.nk-menu', { timeout: 60000 }); await wait(2); await shot('kumite-title');
    await tap('.nk-menu .nk-btn'); await wait(1.5); await shot('kumite-select');
    await game((g) => g.startMatch({ manual: false, mode: 'arcade' })); await wait(4); await shot('kumite-fight');
    await tap('.nk [aria-label*="ause"]', () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }))); await wait(0.8); await shot('kumite-pause');
    await tap('.nk button:has-text("Settings")'); await wait(0.6); await shot('kumite-settings');
    await game((g) => g.overlay('moves')); await wait(0.6); await shot('kumite-moves');
    await game((g) => { g.overlay(null); g.show('result', { ids: ['rin', 'ganji'], next: true }); }); await wait(1); await shot('kumite-result');
  },
  // every screen of the small games, deeper than the walks above
  itob: async ({ go, wait, shot, tap, p, game }) => {
    await p.addInitScript(() => { try { localStorage.setItem('nc2:ito3', JSON.stringify({ best: { first: 40.2, second: 55 }, album: {} })); localStorage.setItem('nc2:turned', '1'); } catch {} });
    await go('#/arcade/ito'); await p.waitForSelector('.ito-title__menu', { timeout: 60000 }); await wait(0.5);
    await tap('.ito-btn--go'); await wait(0.8); await shot('ito-jobs');
    await game((g) => { g.startRun(2); g.bot(true); }); await wait(4); await shot('ito-run');
    await game((g) => { g.engine.S.run.done = true; const m = g.sim.runs[2]; }); 
    await game((g) => g.startFree()); await wait(2.5); await shot('ito-free');
    await tap('.ito-hud__free button'); await wait(0.8); await shot('ito-view');
    await tap('.ito-shutter'); await wait(1); await shot('ito-shot');
  },
  itor: async ({ go, wait, shot, tap, p, game }) => {
    await p.addInitScript(() => { try { localStorage.setItem('nc2:ito3', JSON.stringify({ best: { first: 40.2 }, album: {} })); localStorage.setItem('nc2:turned', '1'); } catch {} });
    await go('#/arcade/ito'); await p.waitForSelector('.ito-title__menu', { timeout: 60000 }); await wait(0.3);
    await game((g) => { g.startRun(0); g.bot(true); for (let i = 0; i < 60 && !g.engine.S.run.done; i++) g.advance(1); });
    await p.waitForSelector('.ito-res', { timeout: 40000 }).catch(() => {}); await wait(1); await shot('ito-results');
  },
  machia: async ({ go, wait, shot, tap, p, T, game }) => {
    await p.addInitScript(() => { try { localStorage.setItem('nc2:turned', '1'); } catch {} });
    await go('#/arcade/machi'); await p.waitForFunction(() => window.__game?.id === 'machi' && !window.__game.game.drying, null, { timeout: 60000 }); await wait(1.5); await shot('machi-intro');
    await game((g) => g.skipIntro()); await wait(3); await shot('machi-say');
    await tap('.m-cta'); await wait(2); await shot('machi-job');
    await game((g) => { g.game.set({ doing: null }); g.favour('later'); g.setTool('place'); }); await wait(0.6); await shot('machi-build');
    await tap('.m-tools [title="More tools"]'); await wait(0.5); await shot('machi-more'); await game((g) => g.ui({ more: false }));
    await tap('.machi [aria-label="Menu"]'); await wait(0.5); await shot('machi-menu');
    await p.evaluate(() => { const e = document.querySelector('.m-menu'); e.scrollTop = 1e5; const b = e.querySelector('.m-menu__body'); if (b) b.scrollTop = 1e5; }); await wait(0.3); await shot('machi-menu-end');
  },
  machib: async ({ go, wait, shot, tap, p, T, game }) => {
    await p.addInitScript(() => { try { localStorage.setItem('nc2:turned', '1'); } catch {} });
    await go('#/arcade/machi'); await p.waitForFunction(() => window.__game?.id === 'machi' && !window.__game.game.drying, null, { timeout: 60000 });
    await game((g) => g.skipIntro()); await wait(2.5); await game((g) => g.favour('later')); await wait(0.4);
    await game((g) => g.setTool('stamp')); await wait(0.6); await shot('machi-stamp');
    await tap('.m-tray__tabs button:has-text("Signs")'); await wait(0.4); await shot('machi-signs');
    await game((g) => g.setTool('box')); await wait(0.4); await shot('machi-box');
    await game((g) => { g.setTool('place'); g.ui({ panel: 'palette' }); }); await wait(0.5); await shot('machi-palette');
    await game((g) => g.ui({ panel: 'time' })); await wait(0.4); await shot('machi-time');
    await game((g) => g.ui({ panel: 'help' })); await wait(0.4); await shot('machi-help');
    await game((g) => g.ui({ panel: 'new' })); await wait(2); await shot('machi-new');
  },
  machiw: async ({ go, wait, shot, tap, p, T, game }) => {
    await p.addInitScript(() => { try { localStorage.setItem('nc2:turned', '1'); } catch {} });
    await go('#/arcade/machi'); await p.waitForFunction(() => window.__game?.id === 'machi' && !window.__game.game.drying, null, { timeout: 60000 });
    await game((g) => { g.skipIntro(); }); await wait(2.5); await tap('.m-cta'); await wait(0.5);
    await game((g) => g.finish()); await wait(1); await shot('machi-thanks'); await p.waitForSelector('.m-line--news', { timeout: 15000 }).catch(() => {}); await wait(0.5); await shot('machi-news');
    await game((g) => { g.skipShow(); g.favour('later'); g.setMode('walk'); }); await wait(1.5); await shot('machi-walk');
    await game((g) => { g.setMode('build'); g.ui({ photo: true, fov: 45 }); }); await wait(1); await shot('machi-photo');
    await tap('.m-pbtn >> nth=1'); await wait(0.4); await shot('machi-look');
    await tap('.m-shutter'); await wait(2); await shot('machi-card');
  },
  kz1: async ({ go, wait, shot, tap, game, p }) => {
    await go('#/arcade/kaze'); await p.waitForSelector('.kz-menu', { timeout: 60000 }); await wait(2.5); await shot('kz-title');
    await tap('.kz-menu button:has-text("Settings")'); await wait(0.6); await shot('kz-tset'); await tap('.kz-veil button:has-text("Back")'); await wait(0.3);
    await tap('.kz-menu button:has-text("Controls")'); await wait(0.6); await shot('kz-tctl'); await tap('.kz-veil button:has-text("Back")'); await wait(0.3);
    await tap('.kz-menu button:has-text("Haiku")'); await wait(0.5); await shot('kz-empty');
    await p.evaluate(() => { const g = window.__game, P = g.engine.progress; Object.assign(P, { chapter: 2, checkpoint: 1, maxChapter: 4, finished: true, lethal: true, charms: [] }); g.engine.haiku = [0, 1, 2, 3].map((c) => ({ ch: c, jp: '竹', lines: ['The wind has a name', 'and it calls me in the dark', 'over the cold hill'] })); g.go('title'); }); await wait(0.8); await shot('kz-title2');
    await tap('.kz-menu button:has-text("Chapters")'); await wait(0.6); await shot('kz-chapters'); await game((g) => g.go('title')); await wait(0.3);
    await tap('.kz-menu button:has-text("Haiku")'); await wait(0.5); await shot('kz-scroll');
  },
  kz2: async ({ go, wait, shot, tap, game, p }) => {
    await go('#/arcade/kaze'); await p.waitForSelector('.kz-menu', { timeout: 60000 }); await wait(1.5); await p.touchscreen.tap(5, 5).catch(() => {});
    await game((g) => g.goto(0, 0)); await wait(4); await shot('kz-play');
    await tap('.kz-pausebtn', () => window.__game.pause()); await wait(0.6); await shot('kz-pause');
    await tap('.kz-menu button:has-text("Settings")'); await wait(0.6); await shot('kz-pset'); await tap('.kz-veil button:has-text("Back")'); await wait(0.3); await game((g) => g.resume());
    await p.evaluate(() => { const g = window.__game, s = g.state(); s.p.hp = 2; s.p.res = 2; s.arms = ['sword', 'spear']; }); await wait(1); await shot('kz-swap');
    await p.evaluate(() => { const g = window.__game, s = g.state(); s.phase = 'haiku'; s.hk = { step: 1, done: false, picks: [0], ch: 0 }; }); await wait(1.4); await shot('kz-haiku');
    await p.evaluate(() => { const g = window.__game, s = g.state(); s.hk = { step: 3, done: true, picks: [0, 1, 2], ch: 0 }; g.engine.emit(true); }); await wait(1); await shot('kz-haiku2');
    await game((g) => { g.start({ chapter: 0, checkpoint: 0, seed: 1 }); }); await wait(4); await shot('kz-story');
    await game((g) => { g.state().phase = 'fin'; }); await wait(1); await shot('kz-fin');
    await game((g) => { g.state().phase = 'credits'; }); await wait(7); await shot('kz-credits');
  },
  kz3: async ({ go, wait, shot, tap, game, p }) => {
    await go('#/arcade/kaze'); await p.waitForSelector('.kz-menu', { timeout: 60000 }); await wait(1.5); await p.touchscreen.tap(5, 5).catch(() => {});
    await game((g) => { g.goto(1, 0); g.bot(true); }); await p.waitForFunction(() => window.__game.state().phase === 'standoff', null, { timeout: 40000 }).catch(() => {}); await game((g) => g.bot(false)); await wait(1); await shot('kz-standoff');
    await game((g) => { const n = g.engine; g.goto(0, 9); }); await wait(5); await shot('kz-boss');
  },
  nk1: async ({ go, wait, shot, tap, game, p }) => {
    await go('#/arcade/kumite'); await p.waitForSelector('.nk-menu', { timeout: 60000 }); await wait(2); await shot('nk-title');
    await tap('.nk-menu button:has-text("Move list")'); await wait(0.6); await shot('nk-moves'); await game((g) => g.overlay('settings')); await wait(0.5); await shot('nk-settings'); await game((g) => g.overlay(null)); await wait(0.3);
    await tap('.nk-menu .nk-btn'); await wait(1.2); await shot('nk-select'); await tap('.nk-card'); await wait(1); await shot('nk-story');
    await game((g) => g.setScreen('title')); await wait(0.4); await tap('.nk-menu button:has-text("Versus CPU")'); await wait(0.8); await tap('.nk-card'); await wait(0.8); await shot('nk-select2'); await tap('.nk-card >> nth=1'); await wait(1.2); await shot('nk-stage'); await tap('.nk-stage'); await wait(0.9); await shot('nk-vs');
    await wait(2.4); await shot('nk-tip'); await game((g) => { g.setScreen('title'); }); await wait(0.4); await tap('.nk-menu .nk-btn'); await wait(0.6); await tap('.nk-card'); await wait(0.6); await tap('.nk-story .nk-btn'); await wait(2.6); await shot('nk-talk');
  },
  nk2: async ({ go, wait, shot, tap, game, p }) => {
    await go('#/arcade/kumite'); await p.waitForSelector('.nk-menu', { timeout: 60000 }); await wait(1);
    await game((g) => g.startMatch({ manual: false, mode: 'arcade' })); await wait(3); await shot('nk-fight');
    await tap('.nk-pausebtn', () => window.__game.pause()); await wait(0.6); await shot('nk-pause');
    await game((g) => g.startMatch({ manual: false, mode: 'training', cpu2: false })); await wait(1.5); await shot('nk-training'); await game((g) => g.pause()); await wait(0.5); await shot('nk-tpause'); await game((g) => g.overlay('train')); await wait(0.5); await shot('nk-train');
    await game((g) => { g.overlay(null); g.lesson('rin'); }); await wait(1); await shot('nk-lesson');
    await game((g) => g.show('result', { ids: ['rin', 'ganji'], next: true })); await wait(0.8); await shot('nk-result');
    await game((g) => { g.startMatch({ level: 3 }); g.show('result', { ids: ['suzu', 'ganji'], winner: 1, wins: [1, 2], lost: true }); }); await wait(0.8); await shot('nk-lost');
    await game((g) => g.show('ending', { ids: ['sayo', 'ganji'] })); await wait(1); await shot('nk-ending');
  },
};
const NAMES = Object.entries(WALKS).flatMap(([k, f]) => { const n = [...String(f).matchAll(/shot\('([\w-]+)'\)/g)].map((m) => m[1]); return [[k, k === 'redline' ? ['redline-menu', 'redline-more', 'redline-tune', 'redline-map', 'redline-drive', 'redline-pause'] : k === 'kaze' ? [...n, 'kaze-settings', 'kaze-controls'] : n.length ? n : [k]]]; });
if (LIST || !ROOT || !OUT) { if (!LIST) console.log('node tools/review/screens.cjs <built folder> <picture folder> [options]: see the top of the file\n'); for (const [k, n] of NAMES) console.log(k.padEnd(9), n.filter((x) => x !== k).join(' ')); console.log('sizes    ', Object.entries(GROUPS).map(([k, v]) => `${k} (${v.join(' ')})`).join('  ')); process.exit(LIST ? 0 : 1); }
const want = PICK ? PICK.split(',') : Object.keys(WALKS), known = new Set(NAMES.flat(2));
for (const w of want) if (!known.has(w)) { console.log(`no screen called ${w}: see --list`); process.exit(1); }

// ---- read one screen. Runs in the page, → a list of faults in words
function read({ touch, edge }) {
  const W = innerWidth, H = innerHeight, out = [], say = (kind, what) => out.push(`${kind}: ${what}`);
  const css = (x) => getComputedStyle(x), name = (x) => (x.getAttribute?.('aria-label') || x.innerText?.trim() || x.alt || x.placeholder || x.querySelector?.('img')?.alt || String(x.className?.baseVal ?? x.className) || x.tagName).toString().trim().replace(/\s+/g, ' ').slice(0, 28);
  const shown = (x) => x.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && (() => { let o = 1; for (let e = x; e; e = e.parentElement) o *= +css(e).opacity; return o > 0.12; })();
  const up = (x, f) => { for (let e = x; e && e !== document.documentElement; e = e.parentElement) if (f(e)) return e; return null; };
  const flows = (x) => !up(x, (e) => css(e).position === 'fixed'); // it goes up and down with the page
  const scrolls = document.documentElement.scrollHeight > H + 4 && css(document.documentElement).overflowY !== 'hidden', atEnd = scrollY + H >= document.documentElement.scrollHeight - 4;
  /** what is left of a box after everything round it that cuts or scrolls. side, down: it can be brought into view that way */
  const cutBy = (x, r) => { const b = { l: r.left, t: r.top, r: r.right, b: r.bottom, side: false, down: false }; for (let e = x.parentElement, pos = css(x).position; e && e !== document.body; e = e.parentElement) { const s = css(e); if (pos === 'fixed') break; if (pos === 'absolute' && s.position === 'static') continue; pos = s.position; if (s.animationName !== 'none') b.side = true; if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const q = e.getBoundingClientRect(); if (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2) b.side = true; if (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2) b.down = true; b.l = Math.max(b.l, q.left); b.r = Math.min(b.r, q.right); b.t = Math.max(b.t, q.top); b.b = Math.min(b.b, q.bottom); } return b; };
  const PRESS = 'a[href],button,input,select,textarea,[role=button],[role=radio],[role=switch],[role=tab],[role=slider]';
  const things = [];
  for (const x of document.querySelectorAll('body *')) {
    if (x.closest('script,style,noscript,svg text') || x.closest('.sr-only,.skip-link')) continue;
    const press = x.matches(PRESS), own = [...x.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()); if (!press && !own.length) continue; if (!shown(x)) continue;
    const lines = []; let r = x.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue;
    if (!press) { const g = document.createRange(); let l = 1e9, t = 1e9, q = -1e9, b = -1e9; for (const n of own) { g.selectNodeContents(n); for (const c of g.getClientRects()) { const m = Math.max(0, (c.height - parseFloat(css(x).fontSize)) / 2) * 0.6; lines.push({ l: c.left, r: c.right, t: c.top + m, b: c.bottom - m }); l = Math.min(l, c.left); t = Math.min(t, c.top); q = Math.max(q, c.right); b = Math.max(b, c.bottom); } } if (q < l) continue; const lead = Math.max(0, (b - t - parseFloat(css(x).fontSize)) / 2) * 0.6; r = { left: l, top: t + lead, right: q, bottom: b - lead, width: q - l, height: b - t - 2 * lead }; }
    const b = cutBy(x, r); if (b.r - b.l < 3 || b.b - b.t < 3 || b.t >= H || b.b <= 0 || b.l >= W || b.r <= 0) { if (!b.side && !b.down && !flows(x) && b.r - b.l > 3 && b.b - b.t > 3) say('off the screen', name(x)); continue; }
    // what the eye takes for it: a bare link is its words, not the whole line it can be pressed on
    const s = css(x), v = { ...b }; if (press && x.innerText && s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.backgroundImage === 'none' && s.boxShadow === 'none' && parseFloat(s.borderTopWidth) === 0) { const g = document.createRange(); g.selectNodeContents(x); const q = g.getBoundingClientRect(); v.l = Math.max(v.l, q.left); v.r = Math.min(v.r, q.right); v.t = Math.max(v.t, q.top); v.b = Math.min(v.b, q.bottom); }
    const parts = (lines.length ? lines : [v]).map((q) => ({ l: Math.max(q.l, v.l), r: Math.min(q.r, v.r), t: Math.max(q.t, v.t), b: Math.min(q.b, v.b) }));
    things.push({ x, press, r, b, parts, flow: flows(x), size: parseFloat(css(x).fontSize), own: own.length > 0 });
  }
  // text too small to read (Japanese beside Latin and the numbers on a map count too)
  const tiny = {}; for (const t of things) if (t.own && t.size && t.size < 11.95) (tiny[t.size.toFixed(1)] ||= []).push(name(t.x)); for (const [s, a] of Object.entries(tiny)) say('small text', `${s} px: ${[...new Set(a)].slice(0, 5).join(' | ')}`);
  // to press, with a finger. A link inside a sentence may be as high as its line, and a border that catches the finger outside the drawing counts
  if (touch) for (const t of things.filter((q) => q.press)) {
    const w = t.r.width, h = t.r.height; if (Math.min(w, h) >= 43.5) continue;
    if (t.x.tagName === 'A' && css(t.x).display === 'inline' && [...t.x.parentElement.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 2)) continue;
    const box = t.x.closest('label'), q = box?.getBoundingClientRect(); if (q && Math.min(q.width, q.height) >= 43.5) continue;
    const cx = (t.r.left + t.r.right) / 2, cy = (t.r.top + t.r.bottom) / 2, hit = (dx, dy) => { const e = document.elementFromPoint(cx + dx, cy + dy); return !!e && (t.x === e || t.x.contains(e)); };
    if ((w >= 43.5 || (hit(-21, 0) && hit(21, 0))) && (h >= 43.5 || (hit(0, -21) && hit(0, 21)))) continue;
    say('small to press', `${name(t.x)} ${Math.round(w)}x${Math.round(h)}`);
  }
  // what the eye sees: everything answers to the point, also what a finger goes through
  const all = document.createElement('style'); all.textContent = '*,*::before,*::after{pointer-events:auto!important}'; document.head.append(all);
  const solid = (e) => { const s = css(e), a = s.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1].split(/[ ,/]+/)[3]; return (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && (a === undefined || +a > 0.85)) || /IMG|VIDEO|CANVAS|IFRAME/.test(e.tagName) && +s.opacity > 0.8; };
  const seenAt = (t, x, y) => { const pile = document.elementsFromPoint(x, y); if (!pile.some((e) => e === t.x || t.x.contains(e))) return null; for (const e of pile) { if (e === t.x || t.x.contains(e) || e.contains(t.x)) return null; if (solid(e) && shown(e)) return e; } return null; };
  for (const t of things) { let n = 0, over = null; for (const fx of [0.08, 0.5, 0.92]) for (const fy of [0.15, 0.5, 0.85]) { const c = seenAt(t, Math.min(W - 1, Math.max(0, t.b.l + (t.b.r - t.b.l) * fx)), Math.min(H - 1, Math.max(0, t.b.t + (t.b.b - t.b.t) * fy))); if (c) { n++; over = c; } } t.hid = n / 9; t.over = over; }
  // a panel that opens over a menu covers it: that is its job
  const sheet = (e) => { const q = e.getBoundingClientRect(); return q.width * q.height > W * H * 0.2 && solid(e); }, sheetOf = (t) => up(t.x, sheet);
  const panelOver = (a, b, x, y) => { const s = sheetOf(a); if (!s || s.contains(b.x)) return false; const pile = document.elementsFromPoint(x, y), i = pile.indexOf(s), j = pile.findIndex((e) => e === b.x || b.x.contains(e)); return i >= 0 && (j < 0 || i < j); };
  const loose = (t) => t.flow && scrolls; // half under a bar only until somebody scrolls
  for (const t of things) if (t.hid > 0 && t.hid < 0.99 && !up(t.over, (e) => !e.contains(t.x) && sheet(e)) && !(loose(t) && !(atEnd && !flows(t.over)) && !flows(t.over))) say('half covered', `${name(t.x)}, by ${name(t.over)}`);
  const seen = things.filter((t) => t.hid < 0.99), big = (t) => (t.b.r - t.b.l) * (t.b.b - t.b.t) > W * H * 0.35;
  if (atEnd && scrolls) for (const t of things) if (t.flow && t.hid >= 0.99 && t.over && !flows(t.over)) say('under a bar at the end of the page', `${name(t.x)}, under ${name(t.over)}`);
  if (scrolls && scrollY < 2) for (const t of things) if (t.press && t.flow && t.hid > 0.3 && t.over && !flows(t.over) && t.b.b - t.b.t < 80) say('behind a bar on the first screen', `${name(t.x)}, under ${name(t.over)}`);
  const said = new Set();
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
    const a = seen[i], b = seen[j]; if (a.x.contains(b.x) || b.x.contains(a.x) || (a.x.textContent.length === 1 && b.x.textContent.length === 1) || big(a) || big(b) || (loose(a) !== loose(b))) continue;
    let x = 0, y = 0; for (const p of a.parts) for (const q of b.parts) if (Math.min(p.r, q.r) - Math.max(p.l, q.l) > 4 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 4) { x = (Math.min(p.r, q.r) + Math.max(p.l, q.l)) / 2; y = (Math.min(p.b, q.b) + Math.max(p.t, q.t)) / 2; }
    if (!x || panelOver(a, b, x, y) || panelOver(b, a, x, y)) continue;
    const k = `${name(a.press ? a.x : a.x.closest(PRESS) || a.x)} x ${name(b.press ? b.x : b.x.closest(PRESS) || b.x)}`; if (!said.has(k)) { said.add(k); say('on top of each other', k); }
  }
  const told = {}, once = (kind, t, n) => { const a = told[kind] ||= []; if (!a.some((e) => e.contains(t.x))) { a.push(t.x); say(kind, n); } };
  for (const t of seen) {
    const q = t.b, held = !loose(t), n = name(t.x); if (big(t)) continue;
    if (!q.side && !t.x.closest('pre,code') && (t.r.left < -2 || t.r.right > W + 2)) say('cut off at the side', n);
    if (!q.side && (t.r.left < q.l - 3 || t.r.right > q.r + 3) && css(t.x).textOverflow !== 'ellipsis' && !t.x.closest('pre,code')) say('cut off at the side', `${n} (by its box)`);
    if (t.press && !t.flow && q.down && (t.b.b - t.b.t) < t.r.height * 0.8) say('note, in view only after scrolling', n);
    if (held && !q.down && (t.r.top < -2 || t.r.bottom > H + 2)) say('cut off above or below', n);
    if (edge.left && !q.side && (q.l < edge.left - 1 || q.r > W - edge.right + 1)) once('behind the notch', t, n);
    if (edge.bottom && held && !q.down && q.b > H - edge.bottom + 1) once('on the home bar', t, n);
  }
  for (const i of [...document.images, ...document.querySelectorAll('video,canvas')]) {
    const w0 = i.naturalWidth || i.videoWidth || i.width, h0 = i.naturalHeight || i.videoHeight || i.height; if (!w0 || !h0 || (i.tagName === 'CANVAS' && w0 === 300 && h0 === 150) || i.clientWidth < 8 || !shown(i) || (css(i).objectFit !== 'fill')) continue;
    if (Math.abs(i.clientWidth / i.clientHeight / (w0 / h0) - 1) > 0.03 && Math.abs(i.clientWidth - i.clientHeight * w0 / h0) > 2) say('squashed', `${name(i)} ${i.clientWidth}x${i.clientHeight}, made ${w0}x${h0}`);
  }
  for (const x of document.querySelectorAll('button,i,span,b')) { const r = x.offsetWidth, h = x.offsetHeight; if (r > 9 && r < 120 && css(x).borderRadius === '50%' && Math.abs(r - h) > 2 && shown(x)) say('oval', `${name(x)} ${r}x${h}`); }
  const wide = document.documentElement.scrollWidth; if (wide > W + 1) say('scrolls sideways', `${wide} in ${W}`);
  all.remove(); return [...new Set(out)];
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); let bad = 0; const t0 = Date.now(), log = [];
  const tell = (s) => { console.log(s); log.push(s); };
  for (const size of sizes) {
    const [w, h] = size.split('x').map(Number), T = Math.min(w, h) <= 500 || size === '820x1180', phone = Math.min(w, h) <= 500, side = w > h;
    const edge = phone ? (side ? { left: 59, right: 59, top: 0, bottom: 21 } : { left: 0, right: 0, top: 0, bottom: 34 }) : { left: 0, right: 0, top: 0, bottom: 0 };
    await L.run(path.resolve(ROOT), async (p, url) => {
      const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
      if (phone) await (await p.context().newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets: edge });
      if (MOOD) await p.context().addInitScript((m) => { try { localStorage.setItem('nc2:mood', JSON.stringify(m)); } catch { /* no storage */ } }, MOOD);
      const wait = (s) => p.waitForTimeout(s * 1000), done = new Map();
      for (const [walk, names] of NAMES) {
        const list = want.includes(walk) ? names : names.filter((n) => want.includes(n)); if (!list.length) continue;
        const left = new Set(list), STOP = new Error('all taken');
        const shot = async (n, more) => {
          if (!more && !left.has(n)) return; const file = `${n}_${size}.jpg`;
          if (KEYS) for (let i = 0; i < 3; i++) await p.keyboard.press('Tab');
          await p.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 3000); })); // what was pressed last has been drawn
          await p.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 88, timeout: 45000 });
          const f = [...await p.evaluate(read, { touch: T, edge }), ...errors.splice(0).map((e) => `error: ${e}`)];
          const before = done.get(walk) || new Set(), fresh = f.filter((x) => !before.has(x)); done.set(walk, new Set([...before, ...f])); const real = fresh.filter((x) => !x.startsWith('note')); bad += real.length;
          let diff = ''; if (AGAINST && fs.existsSync(path.join(AGAINST, file))) { const c = spawnSync('compare', ['-metric', 'AE', '-fuzz', '4%', path.join(AGAINST, file), path.join(OUT, file), 'null:']); const n0 = parseFloat(String(c.stderr)); diff = c.status > 1 ? ', not the same size as before' : `, ${(n0 / (w * h * (phone ? 4 : 1)) * 100).toFixed(2)}% changed`; }
          tell(`${file.slice(0, -4)}${diff}: ${real.length ? '' : 'nothing found'}`);
          const kinds = {}; for (const x of fresh) { const i = x.indexOf(': '); (kinds[x.slice(0, i)] ||= []).push(x.slice(i + 2)); }
          for (const [k, a] of Object.entries(kinds)) { console.log(`   ${k}${a.length > 1 ? ` (${a.length})` : ''}: ${a.slice(0, 8).join(' | ')}${a.length > 8 ? ' | ...' : ''}`); log.push(`   ${k} (${a.length}): ${a.join(' | ')}`); }
          left.delete(n); if (!more && !left.size && !(DOWN && n === walk)) throw STOP;
        };
        const tap = async (sel, other) => { if (await p.locator(sel).first().waitFor({ state: 'attached', timeout: other ? 4000 : 10000 }).then(() => true, () => false)) { await p.locator(sel).first().click({ timeout: 30000, force: true }).catch(() => tell(`   could not press: ${sel}`)); return; } if (typeof other === 'function') await p.evaluate(other); else if (other) await p.locator(other).first().click({ timeout: 4000, force: true }).catch(() => tell(`   nothing to press: ${other}`)); else tell(`   nothing to press: ${sel}`); };
        const down = async (n) => { for (let i = 2; i < 24; i++) { const more = await p.evaluate(() => { const y = scrollY; scrollBy({ top: innerHeight * 0.8, behavior: 'instant' }); return scrollY > y + 2; }); if (!more) break; await wait(0.7); await shot(`${n}-${i}`, true); } if (!left.size) throw STOP; };
        const game = async (f) => { await p.waitForFunction(() => window.__game, null, { timeout: 30000 }); await p.evaluate(`(${f})(window.__game)`); };
        const go = async (hash) => { await p.goto('about:blank'); await p.goto(url + hash, { waitUntil: 'load' }); };
        try { await WALKS[walk]({ p, go, wait, shot, tap, game, down, T, name: walk }); if (left.size) tell(`${walk} ${size}: not photographed: ${[...left].join(' ')}`); } catch (e) { if (e !== STOP) { bad++; tell(`${walk} ${size}: FAILED at ${[...left][0]}: ${e.message.split('\n')[0].slice(0, 200)}`); } }
      }
    }, { viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: T, hasTouch: T, reducedMotion: CALM ? 'reduce' : 'no-preference' });
  }
  tell(`${bad} faults, ${Math.round((Date.now() - t0) / 1000)} s`); fs.writeFileSync(path.join(OUT, 'faults.txt'), log.join('\n') + '\n');
  process.exit(bad ? 1 : 0);
})();
