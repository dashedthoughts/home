// The code beside the picture: 1645 lines, of which only the ones in view are in the page (a few dozen rows, used
// again and again). It asks the browser for its size only when that changes, never while it runs.
import { YEAR, focusAt } from './scene.js';
import { functionMap, tokenize } from './highlight.js';

const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function createPanel(body, source) {
  const lines = source.replace(/\s+$/, '').split('\n'), fn = functionMap(lines), html = [];
  const text = (n) => (html[n] ||= `<i>${n + 1}</i><code>${tokenize(lines[n]).map(([c, s]) => (c === 'ws' || c === 'plain' ? safe(s) : `<span class="t-${c}">${safe(s)}</span>`)).join('')}</code>`);
  const look = (n) => `cp__ln${n >= from && n <= to ? ' is-fn' : ''}${n === cur ? ' is-cur' : ''}`;
  const rows = document.createElement('div');
  rows.className = 'cp__rows';
  let pool = [], lineH = 0, view = 0, y = -1, from = -1, to = -1, cur = -1, whole = false;

  function show() {
    const first = Math.max(0, Math.floor(y / lineH) - 1);
    for (let n = first; n < first + pool.length; n++) {
      const row = pool[n % pool.length];
      const fresh = row.n !== n, c = look(n);
      if (fresh) {
        row.n = n;
        row.el.innerHTML = n < lines.length ? text(n) : '';
        row.el.style.transform = `translateY(${n * lineH}px)`;
      }
      if (!fresh && row.c === c) continue;
      row.el.style.transition = fresh ? 'none' : ''; // another line in the same row does not fade over from the last one
      row.el.className = row.c = c;
    }
    rows.style.transform = `translateY(${-y}px)`;
  }

  return {
    /** the panel or its letters have a new size */
    measure() {
      if (whole) return;
      if (!rows.isConnected) { body.textContent = ''; body.append(rows); }
      if (!pool.length) { pool = [{ el: document.createElement('div') }]; pool[0].el.className = 'cp__ln'; rows.append(pool[0].el); }
      const h = pool[0].el.getBoundingClientRect().height, v = body.clientHeight;
      if (!h || (h === lineH && v === view)) return;
      lineH = h; view = v;
      const need = Math.ceil(v / h) + 3;
      rows.textContent = '';
      pool = Array.from({ length: need }, () => { const el = document.createElement('div'); rows.append(el); return { el, n: -1, c: '' }; });
      y = -1;
    },
    /** go to the function at work and the line being "run": it depends on t alone, so the reel is repeatable */
    follow(t) {
      if (whole || !lineH) return;
      t = ((t % YEAR) + YEAR) % YEAR;
      const f = focusAt(t), now = fn[f.name], before = fn[f.prev];
      if (!now) return;
      const top = (s) => Math.max(0, s.start * lineH - view * 0.2);
      const y1 = before ? top(before) + (top(now) - top(before)) * ease((t - f.since) / 0.55) : top(now);
      const c = now.start + 1 + (Math.floor((t - f.since) * 3.2) % Math.max(1, now.end - now.start - 1));
      if (y1 === y && c === cur && from === now.start) return; // between two steps nothing is touched
      y = y1; cur = c; from = now.start; to = now.end;
      show();
    },
    /** somebody came to read it with the keyboard: every line, to scroll through. → back to the few when they leave */
    all(on) {
      if (on === whole) return;
      whole = on;
      if (!on) { body.scrollTop = 0; y = -1; return; }
      body.innerHTML = lines.map((_, n) => `<div class="${look(n)}">${text(n)}</div>`).join('');
      body.scrollTop = y;
    },
  };
}
