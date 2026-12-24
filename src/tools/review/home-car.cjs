#!/usr/bin/env node
// The car on the home page, in every case somebody can meet it. node tools/review/home-car.cjs <built folder> <picture folder>
// Runs by itself (also with less motion and on a saved line); a phone that refuses video gets moving pictures, and its first real
// touch the film; the button stops it, that is remembered, and then nothing is downloaded.
const fs = require('fs'), path = require('path'), assert = require('assert'), L = require('../film-lib.cjs');
const [ROOT, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const PHONE = { viewport: { width: 393, height: 660 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
// an iPhone in Low Power Mode, as far as it can be played: play() says no until a finger has left the screen or clicked
const refuse = () => { let hand = false; for (const k of ['touchend', 'click']) addEventListener(k, () => { hand = true; }, true); const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { return hand ? play.call(this) : Promise.reject(new DOMException('no', 'NotAllowedError')); }; };
const state = (p) => p.evaluate(() => document.querySelector('.drive').className.match(/drive--(\w+)/)[1]);
const until = (p, s) => p.waitForFunction((x) => document.querySelector('.drive')?.classList.contains(`drive--${x}`), s, { timeout: 20000 });
const pixels = (p, sel) => p.evaluate((q) => { const c = document.createElement('canvas'); c.width = 80; c.height = 60; c.getContext('2d').drawImage(document.querySelector(q), 0, 0, 80, 60); return [...c.getContext('2d').getImageData(0, 0, 80, 60).data]; }, sel);
const moves = async (p, sel, ms = 1200) => { const a = await pixels(p, sel); await p.waitForTimeout(ms); const b = await pixels(p, sel); return a.reduce((n, v, i) => n + (Math.abs(v - b[i]) > 12), 0); };
const run = async (name, opts, prep, fn) => { await L.run(path.resolve(ROOT), async (p, url) => {
  const asked = [], bad = []; p.on('request', (r) => { if (/media\/drive/.test(r.url())) asked.push(r.url().split('/').pop().split('?')[0]); }); p.on('pageerror', (e) => bad.push(e.message));
  if (prep) await p.addInitScript(prep); await p.goto(url, { waitUntil: 'load' }); await fn(p, asked); await p.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 85 }); assert.deepEqual(bad, []); console.log('ok  ', name, asked.join(' '));
}, opts); };
(async () => {
  await run('phone', PHONE, null, async (p, asked) => { await until(p, 'live'); assert(await moves(p, '.drive video') > 50, 'the film moves'); assert(!asked.some((f) => /reel/.test(f)), 'no pictures fetched for nothing'); });
  await run('less motion', { ...PHONE, reducedMotion: 'reduce' }, null, async (p) => { await until(p, 'live'); });
  await run('refused', PHONE, refuse, async (p, asked) => {
    await until(p, 'reel'); assert(await moves(p, '.drive canvas') > 50, 'the pictures move'); assert(asked.includes('tall-street.reel'));
    await p.screenshot({ path: path.join(OUT, 'pictures.jpg'), type: 'jpeg', quality: 85 });
    await p.touchscreen.tap(120, 420); await until(p, 'live'); await p.waitForTimeout(700); assert(await moves(p, '.drive video') > 50, 'after a touch the film moves'); });
  await run('stopped', PHONE, null, async (p, asked) => {
    await until(p, 'live'); await p.locator('.hero__pause').tap(); await p.waitForTimeout(300); assert(await moves(p, '.drive video') < 5, 'it stands'); assert.equal(await p.locator('.hero__pause').getAttribute('aria-label'), 'Start the drive');
    asked.length = 0; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2000); assert.equal(await state(p), 'loading'); assert(!asked.some((f) => /mp4|reel/.test(f)), 'stopped: nothing is downloaded');
    await p.locator('.hero__pause').tap(); await until(p, 'live'); });
  await run('refused and stopped', PHONE, refuse, async (p) => { await until(p, 'reel'); await p.evaluate(() => document.querySelector('.hero__pause').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(400); const v = await p.evaluate(() => document.querySelector('.drive').className); assert(await moves(p, /live/.test(v) ? '.drive video' : '.drive canvas') < 5, 'it stands'); });
  await run('turned', PHONE, null, async (p, asked) => { await until(p, 'live'); await p.setViewportSize({ width: 740, height: 340 }); await p.waitForTimeout(400); await until(p, 'live'); assert(asked.some((f) => /^wide-.*mp4/.test(f))); assert(await moves(p, '.drive video') > 50); });
  await run('refused, on its side, Outrun', { ...PHONE, viewport: { width: 740, height: 340 } }, `(${refuse})(); localStorage.setItem('nc2:mood', '"outrun"');`, async (p, asked) => { await until(p, 'reel'); assert(asked.includes('wide-outrun.reel')); assert(await moves(p, '.drive canvas') > 50, 'the pictures move'); });
})().catch((e) => { console.log('FAILED', e.message); process.exit(1); });
