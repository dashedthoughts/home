#!/usr/bin/env node
// Records छत · Chhat as a seamless 9:16 reel: one year = 24 s = 720 frames at 30 fps, stepped
// deterministically through window.__piece (no real-time clock involved), then encoded with ffmpeg.
//
//   npm run build && node tools/record-chhat.cjs [--dir ../] [--out chhat-reel.mp4] [--ambient]
//
//   --dir      the built site to serve (default: the repo root, where `npm run build` writes)
//   --out      output .mp4 (default: ./chhat-reel.mp4)
//   --frames   record only the first N frames (for a quick test)
//   --ambient  also write <out>-ambient.mp4 with a quiet generated soundtrack: a tanpura-like drone,
//              rain hiss in the monsoon and one far roll of thunder. The silent file is always written.
//   --mux-only with --ambient: skip recording and only add the soundtrack to an existing <out>
//
// One headless Chromium, --disable-gpu (2D canvas only), closed at the end whatever happens.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');

function loadPlaywright() {
  try { return require('playwright'); } catch { /* fall back to a global install */ }
  const root = execSync('npm root -g').toString().trim();
  return require(path.join(root, 'playwright'));
}

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const DIR = path.resolve(opt('--dir', path.join(__dirname, '..', '..')));
const OUT = path.resolve(opt('--out', 'chhat-reel.mp4'));
const FPS = 30, YEAR = 24;
const FRAMES = Math.min(FPS * YEAR, parseInt(opt('--frames', String(FPS * YEAR)), 10));
const AMBIENT = args.includes('--ambient');
const MUX_ONLY = args.includes('--mux-only') && fs.existsSync(OUT);

if (!fs.existsSync(path.join(DIR, 'index.html'))) {
  console.error(`No built site in ${DIR} (run npm run build, or pass --dir)`);
  process.exit(1);
}

// a minimal static server for the built site (module scripts do not load from file://)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = path.resolve(DIR, rel);
  if (!file.startsWith(DIR + path.sep) && file !== DIR) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
});

function ffmpeg(argv, stdin) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', argv, { stdio: [stdin ? 'pipe' : 'ignore', 'ignore', 'pipe'] });
    let log = '';
    p.stderr.on('data', (d) => { log += d; });
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}\n${log.slice(-1500)}`))));
    if (stdin) stdin(p.stdin);
  });
}

async function record() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html#/chhat?reel=1`;
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ args: ['--disable-gpu'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('page error:', e.message));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__piece && document.querySelector('.cp__ln'), null, { timeout: 30000 });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__piece.freeze(true));

    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    let feed;
    const encoding = ffmpeg([
      '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT,
    ], (s) => { feed = s; });
    const t0 = Date.now();
    for (let f = 0; f < FRAMES; f++) {
      // frame 720 would be t = 24 = t = 0, so the last frame leads straight back into the first
      await page.evaluate((t) => window.__piece.set(t), f / FPS);
      const png = await page.screenshot({ type: 'png' });
      if (!feed.write(png)) await new Promise((r) => feed.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`\r  frame ${f}/${FRAMES}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    feed.end();
    await encoding;
    console.log(`\n  wrote ${OUT}`);
  } finally {
    await browser.close();
    server.close();
  }
}

// a quiet soundtrack, made from sine waves and noise; every tone completes whole cycles in 24 s
async function ambient() {
  const out = OUT.replace(/\.mp4$/, '') + '-ambient.mp4';
  const sa = 131, pa = 196.5; // C3 and its fifth, both whole cycles per 24 s
  // tanpura: Pa, Sa, Sa, low Sa, plucked every 1.5 s, each string ringing with a few harmonics
  const str = (f) => `(sin(2*PI*${f}*t)+0.5*sin(4*PI*${f}*t)+0.33*sin(6*PI*${f}*t)+0.2*sin(8*PI*${f}*t))`;
  const pluck = (k) => `exp(-1.1*mod(t-${k * 1.5}+6,6))`;
  const drone = `0.05*(${str(pa)}*${pluck(0)}+${str(sa)}*${pluck(1)}+${str(sa)}*${pluck(2)}+${str(sa / 2)}*${pluck(3)})`;
  // rain swells in with the monsoon (about 6.9 s to 11.5 s), and one far thunder near 9.4 s
  const rainEnv = "min(1,max(0,(t-6.9)/0.8))*min(1,max(0,(11.6-t)/0.6))*(0.75+0.25*sin(2*PI*t/1.7))";
  const thunderEnv = 'exp(-pow((t-9.6)/0.9,2))';
  await ffmpeg([
    '-y', '-loglevel', 'error', '-i', OUT,
    '-f', 'lavfi', '-i', `aevalsrc='${drone}':s=48000:d=${YEAR}`,
    '-f', 'lavfi', '-i', `anoisesrc=color=pink:amplitude=0.5:d=${YEAR}:r=48000`,
    '-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.9:d=${YEAR}:r=48000`,
    '-filter_complex',
    `[1]lowpass=f=2400,volume=0.55[d];`
    + `[2]highpass=f=500,lowpass=f=6000,volume='0.16*${rainEnv}':eval=frame[r];`
    + `[3]lowpass=f=110,volume='0.22*${thunderEnv}':eval=frame[th];`
    + '[d][r][th]amix=inputs=3:normalize=0,alimiter=limit=0.5,afade=t=in:d=0.02,afade=t=out:st=23.98:d=0.02,aformat=channel_layouts=stereo[a]',
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out,
  ]);
  console.log(`  wrote ${out}`);
}

(MUX_ONLY ? Promise.resolve() : record())
  .then(() => (AMBIENT && FRAMES === FPS * YEAR ? ambient() : null))
  .catch((e) => { console.error(e); process.exitCode = 1; server.close(); });
