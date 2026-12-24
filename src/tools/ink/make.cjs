// node make.cjs: draws every flipbook and lays them on one sheet, media/redline/ink.webp, with where each drawing lies in src/game/render/ink-atlas.js.
// Needs a canvas (canvas.cjs) and Pillow. No clock, no chance: two runs give the same sheet.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { createCanvas } = require('./canvas.cjs'), { fit } = require('./bake.cjs'), S = require('./smoke.cjs'), M = require('./moments.cjs');
// name, how it is drawn, drawings, width and height of one, its foot in the units it is drawn in, 1 = goes round for ever, colours for shot.cjs, squash
const LOW = 0.7; // drift smoke is pressed flat by the wind: a low roll, never a tower
const BOOKS = [['driftA', S.driftA, 9, 256, 192, [0, 240], 0, 'bone', LOW], ['driftB', S.driftB, 9, 256, 192, [0, 252], 0, 'bone', LOW], ['burn', M.burn, 8, 256, 192, [-4, 196], 1, 'bone', 1], ['whip', M.whip, 8, 256, 256, [128, 128], 0, 'hot', 1],
  ['crashL', M.crashL, 7, 256, 256, [128, 128], 0, 'hot', 1], ['crashM', M.crashM, 7, 176, 176, [128, 128], 0, 'hot', 1], ['crashS', M.crashS, 7, 128, 128, [128, 128], 0, 'hot', 1], ['near', M.near, 5, 128, 128, [128, 128], 0, 'hot', 1],
  ['nitro', M.nitro, 8, 256, 80, [0, 64], 1, 'cyan', 1], ['scrape', M.scrape, 8, 192, 112, [0, 110], 1, 'hot', 1], ['streak', M.streak, 6, 256, 32, [0, 32], 0, 'bone', 1], ['lay', M.lay, 4, 512, 64, [0, 32], 1, 'cyan', 1]];
const PAD = 8, cells = ([name, fn, n, w, h, , , , sq]) => fit(fn, n, w, h, PAD, sq, name.startsWith('drift') ? 6.5 : 0);
module.exports = { BOOKS, cells };
if (require.main === module) {
  const SIZE = 2048, A = createCanvas(SIZE, SIZE), g = A.getContext('2d'), J = { size: SIZE, fps: 12, books: {} }; let x = 0, y = 0, row = 0;
  for (const b of [...BOOKS].sort((p, q) => q[4] - p[4])) { const [name, , n, w, h, foot, loop] = b, F = cells(b), at = []; for (const c of F.cells) { if (x + w > SIZE) { x = 0; y += row; row = 0; } if (y + h > SIZE) throw new Error('the sheet is full'); g.drawImage(c, x, y); at.push([x, y]); x += w; row = Math.max(row, h); } J.books[name] = { n, w, h, loop: loop ? 1 : 0, foot: F.map(...foot).map((v) => +v.toFixed(4)), box: F.box.map((v) => +v.toFixed(4)), at }; }
  const root = path.join(__dirname, '..', '..', '..'), tmp = path.join(require('os').tmpdir(), `ink-${process.pid}.png`), out = path.join(root, 'media/redline/ink.webp'); fs.writeFileSync(tmp, A.toBuffer('image/png'));
  // sixteen steps a channel are plenty for an edge that the shader cuts again, and half the bytes
  execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA").point(lambda v: min(255, (v + 8) // 17 * 17)); im.save(sys.argv[2], "WEBP", lossless=True, quality=100, method=6)', tmp, out]); fs.unlinkSync(tmp);
  fs.writeFileSync(path.join(root, 'src/src/game/render/ink-atlas.js'), `// made by tools/ink/make.cjs: where each drawing lies on media/redline/ink.webp. foot = the point it stands on, box = what of a cell is ever drawn on, both 0 to 1\nexport default ${JSON.stringify(J)};\n`); console.log('sheet', fs.statSync(out).size, 'bytes, filled to', y + row);
}
