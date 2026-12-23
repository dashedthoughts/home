// A film as single pictures, drawn on a canvas: for a phone that refuses to start any video (iPhone in Low Power Mode).
// One file (tools/film-reel.py): how many pictures, pictures a second, the length of each one, then the pictures.
// It starts once the first two seconds are here and goes on loading while it plays.
const AHEAD = 2;

/** onLive: the first picture is drawn. onLost: it cannot be shown here at all. → play, pause, end, and at(): seconds into the loop */
export default function reel(canvas, url, { onLive, onLost }) {
  const stop = new AbortController(), ctx = canvas.getContext('2d');
  let data = null, have = 0, ends = [], fps = 15, playing = false, over = false, t = 0, last = 0, raf = 0, drawn = -1, busy = false;
  const lost = () => { if (!over) { end(); onLost(); } };
  const ready = (i) => ends.length > 0 && have >= ends[Math.min(i, ends.length - 1) + 1];

  async function load() {
    const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error(url);
    const pieces = r.body?.getReader ? r.body.getReader() : null, head = [];
    const take = (p) => { data.set(p.subarray(0, data.length - have), have); have += p.length; };
    const start = () => { // the lengths first: they say how big the whole is
      const b = new Uint8Array(head.reduce((n, p) => n + p.length, 0)); let n = 0; for (const p of head) { b.set(p, n); n += p.length; }
      if (n < 8) return; const v = new DataView(b.buffer), count = v.getUint32(0, true), top = 8 + count * 4; if (n < top) return;
      const e = [top]; for (let i = 0; i < count; i++) e.push(e[i] + v.getUint32(8 + i * 4, true));
      fps = v.getUint32(4, true); data = new Uint8Array(e[count]); take(b); ends = e;
    };
    const got = (p) => { if (data) take(p); else { head.push(p); start(); } };
    if (!pieces) { got(new Uint8Array(await r.arrayBuffer())); return; }
    for (;;) { const { done, value } = await pieces.read(); if (done) break; got(value); }
  }

  function draw(i) {
    busy = true; drawn = i;
    createImageBitmap(new Blob([data.subarray(ends[i], ends[i + 1])], { type: 'image/webp' })).then((b) => {
      busy = false; if (over) return;
      const first = canvas.width !== b.width || canvas.height !== b.height; if (first) { canvas.width = b.width; canvas.height = b.height; }
      ctx.drawImage(b, 0, 0); b.close(); if (first) onLive();
    }).catch(lost);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (drawn < 0) { if (ready(AHEAD * fps)) draw(0); return; }
    const n = ends.length - 1, next = (t + dt) % (n / fps), i = Math.floor(next * fps);
    if (!ready(i)) return; // the line is slower than the film: hold the picture
    t = next; if (i !== drawn && !busy) draw(i);
  }

  function pause() { playing = false; cancelAnimationFrame(raf); }
  function end() { pause(); over = true; stop.abort(); data = null; }
  load().catch(lost);
  return { play() { if (playing || over) return; playing = true; last = performance.now(); raf = requestAnimationFrame(tick); }, pause, end, at: () => t };
}
