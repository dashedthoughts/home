// A tiny JavaScript tokenizer for the code panel: comments, strings, numbers, keywords,
// function names and the rest. Good enough for code we wrote ourselves; not a parser.
const KEYWORDS = new Set(('const let var function return if else for while do break continue new of in '
  + 'export import from typeof instanceof true false null undefined this class extends switch case default').split(' '));
const BUILTINS = new Set('Math Float32Array Uint8Array Int8Array Array Object Number String'.split(' '));

const RULES = [
  ['com', /\/\/.*/y],
  ['str', /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/y],
  ['num', /\b(?:0x[\da-f]+|\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)\b/iy],
  ['word', /[A-Za-z_$][\w$]*/y],
  ['ws', /\s+/y],
  ['punct', /=>|[{}()[\];,.]|[-+*/%=<>!&|?:^~]+/y],
];

// one line → [[class, text], ...]
export function tokenize(line) {
  const out = [];
  let i = 0;
  while (i < line.length) {
    let hit = null;
    for (const [type, re] of RULES) {
      re.lastIndex = i;
      const m = re.exec(line);
      if (m && m[0].length) { hit = [type, m[0]]; break; }
    }
    if (!hit) hit = ['plain', line[i]];
    let [type, text] = hit;
    if (type === 'word') {
      const next = line.slice(i + text.length).match(/^\s*\(/);
      const prev = out.length ? out[out.length - 1][1] : '';
      if (KEYWORDS.has(text)) type = 'kw';
      else if (BUILTINS.has(text)) type = 'bi';
      else if (/^[A-Z][A-Z0-9_]+$/.test(text)) type = 'const';
      else if (next) type = 'fn';
      else if (prev === '.') type = 'prop';
      else type = 'plain';
    }
    out.push([type, text]);
    i += text.length;
  }
  return out;
}

// where each top-level function starts and ends (0-based line numbers)
export function functionMap(lines) {
  const map = {};
  lines.forEach((l, n) => {
    const m = l.match(/^(?:export )?function (\w+)\(/);
    if (!m) return;
    let end = n + 1;
    while (end < lines.length && !/^}/.test(lines[end])) end++;
    map[m[1]] = { start: n, end };
  });
  return map;
}
