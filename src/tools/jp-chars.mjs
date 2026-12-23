// every Japanese character that can reach the screen, by who shows it: the pages, or one game (its scripts and its sheet).
// Comments are left out: the scripts are read the way they ship.
import { readFileSync, readdirSync } from 'node:fs';
import { transformSync } from 'esbuild';
const JP = /[\u3000-\u30ff\u3400-\u9ffe\uff00-\uffef]/g; // 9fff is the end of a range in a pattern, not a letter
export const GAMES = ['redline', 'ito', 'kaze', 'kumite', 'machi'];
const home = (n) => (/^game\//.test(n) ? 'redline' : n.match(/^(?:styles\/)?games\/(\w+?)(?:\/|-police)?(?:\.css|\/|$)/)?.[1]);
export const read = (n) => { const s = readFileSync(`src/${n}`, 'utf8'); return /\.css$/.test(n) ? s.replace(/\/\*[\s\S]*?\*\//g, '') : transformSync(s, { loader: 'jsx', jsx: 'automatic', minifyWhitespace: true, legalComments: 'none', charset: 'utf8' }).code; };
export const sources = () => readdirSync('src', { recursive: true }).map(String).map((n) => n.replace(/\\/g, '/')).filter((n) => /\.(jsx?|css)$/.test(n) && !/test\.|^styles\/type/.test(n)).sort();
/** { page: '...', redline: '...', ... }: sorted, each game with everything it shows itself */
export function groups() {
  const g = Object.fromEntries(['page', ...GAMES].map((k) => [k, new Set()]));
  for (const n of sources()) { const k = home(n); for (const c of read(n).match(JP) || []) g[GAMES.includes(k) ? k : 'page'].add(c); }
  for (const c of readFileSync('template.html', 'utf8').match(JP) || []) g.page.add(c);
  return Object.fromEntries(Object.entries(g).map(([k, s]) => [k, [...s].sort().join('')]));
}
