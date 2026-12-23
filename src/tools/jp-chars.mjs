// every Japanese character in the source
import { readFileSync, readdirSync } from 'node:fs';
export function chars() { const s = new Set(); for (const f of [...readdirSync('src', { recursive: true }).filter((n) => /\.jsx?$/.test(n)).map((n) => `src/${n}`), 'template.html']) for (const c of readFileSync(f, 'utf8').match(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/g) || []) s.add(c); return [...s].sort(); }
