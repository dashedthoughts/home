// Files that run on a thread of their own. Each is bundled by itself into the assets folder, beside the chunks, and its name is given to the
// game or page as a constant, so that new URL(name, import.meta.url) finds it wherever the site lives (/, /home/, a preview folder).
import { build } from 'esbuild';
import { basename, join } from 'node:path';
const LIST = { __KAZE_MIX__: ['kaze-mix', 'src/games/kaze/mix.worker.js'], __CHHAT_STILL__: ['chhat-still', 'src/pieces/chhat/still.worker.js'] }, OWN = { __REDLINE_MOTOR__: ['redline-motor', 'src/game/motor/motor.worklet.js'] }; // the last one runs on the audio thread, and belongs to every build
export async function workers(here, OUT, games = true) {
  const define = {};
  for (const [k, [name, src]] of Object.entries(games ? { ...LIST, ...OWN } : OWN)) {
    const r = await build({ entryPoints: { [name]: join(here, src) }, bundle: true, format: 'iife', outdir: OUT, entryNames: '[name]-[hash]', minify: true, target: ['es2020'], legalComments: 'none', metafile: true, logLevel: 'warning' });
    define[k] = JSON.stringify('./' + basename(Object.keys(r.metafile.outputs)[0]));
  }
  return define;
}
