import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { notch } from '../lib/deck.js';
import { placeTube } from '../lib/tubeplace.js';
import css from '../styles/tube.css?raw';

// YouTube's real player. It is always there, in one place of the page, because moving it would start the song again. Mostly it is out of sight. It comes out by itself only while an advert runs, so that YouTube's own
// Skip button can be pressed, and goes when the song begins; or somebody asks for it. A slow line alone brings nothing out. What is in it is YouTube's: nothing here touches an advert.
const WHY = { advert: ['Advert', 'Press Skip'], hand: ['YouTube player', ''] };
const KEEP = '.rl-pause button, .rl-end button, .rl-touch button, .rl-touch [role=slider], .rl-touch .rl-stick, .rl-dials > *, .rl-gauge, .rl-speed, .rl-pausebtn, .rl-viewbtn, .rl-mapbtn, .rl-slit, .rl-count, .rl-toast, .rl-hud > :not(.rl-police), .rl-police > *, .rl-go, .rl-panel, .rl-top > *, .dk-side, .dk-skips, .rl-end, .rl-pause, .rlv-sets > *, .rlv-slit, .rlv-name, .rlv-hud > *';
// what the opening shot of a race still hides counts too: it is laid out already, and the player would have to jump when it comes
const boxes = (sel, least = 0) => [...document.querySelectorAll(sel)].map((n) => { const q = n.getBoundingClientRect(), c = getComputedStyle(n); return q.width * q.height > least && (c.visibility !== 'hidden' || n.closest('.rl--intro')) && c.opacity !== '0' && c.display !== 'none' ? { x: q.left, y: q.top, w: q.width, h: q.height } : null; }).filter((q) => q && q.w * q.h < window.innerWidth * window.innerHeight * 0.72);

export default function Tube({ songs }) {
  const [, bump] = useState(0), [at, setAt] = useState(null), box = useRef(null), seen = songs?.seen?.() || '', why = seen === 'slow' ? '' : seen, said = useRef('hand'); if (why) said.current = why;
  useEffect(() => songs?.on(() => bump((n) => n + 1)), [songs]);
  useLayoutEffect(() => { if (box.current) songs?.mount(box.current, true); }, [songs]);
  useLayoutEffect(() => { // it looks for its place when it comes out, and again when the screen under it has become another one
    if (!why) return undefined; let was = ''; const w = () => window.innerWidth, h = () => window.innerHeight;
    const look = () => { const deck = document.querySelector('.dk'), main = document.querySelector('.rl'), k = `${w()} ${h()} ${deck ? 'deck' : ''} ${(main?.className || '').split(/\s+/).filter((c) => !/--(intro|hid|led|seat|roam|season)$/.test(c)).join(' ')}`; if (k === was) return; was = k;
      const race = !deck && main?.classList.contains('rl--race') && !main.classList.contains('rl--paused'), near = deck ? null : boxes('.rl-slit, .rlv-slit')[0] || null, keep = boxes(deck ? '.dk-side, .dk-skips' : KEEP, 60);
      setAt(placeTube(w(), h(), { safe: notch(), near, keep, avoid: race ? [w() < h() ? { x: w() * 0.14, y: h() * 0.24, w: w() * 0.72, h: h() * 0.37 } : { x: w() * 0.3, y: h() * 0.36, w: w() * 0.4, h: h() * 0.6 }] : [] })); };
    look(); const t = setInterval(look, 400); window.addEventListener('resize', look); return () => { clearInterval(t); window.removeEventListener('resize', look); };
  }, [!why]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // a press in there takes the keys with it. The car gets them back at once (in a race Shell.jsx does it and lets go of the pedals too)
    let t = 0; const back = () => { t = setTimeout(() => { const f = document.activeElement; if (f?.tagName === 'IFRAME' && box.current?.contains(f)) { f.blur(); window.focus(); } }, 60); };
    window.addEventListener('blur', back); return () => { clearTimeout(t); window.removeEventListener('blur', back); };
  }, []);
  const [head, more] = WHY[why || said.current];
  return (
    <aside className={`rl-tube ${why && at ? 'on' : ''} ${why === 'advert' ? 'ad' : ''}`} style={why && at ? { left: at.x, top: at.y, width: at.w, '--h': `${at.h}px` } : undefined} aria-label="YouTube player" aria-hidden={!why}>
      <style>{css}</style>
      <p role="status">{why && <><b>{head}</b>{more && <span>{more}</span>}</>}{why === 'hand' && <button type="button" aria-label="Hide the YouTube player" onClick={() => songs.show(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>}</p>
      <div className="rl-tube__box"><div ref={box} /></div>
    </aside>
  );
}
