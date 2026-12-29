import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GAMES } from '../games/registry.js';
import { LARGE } from '../games/big.js';
import { stock } from '../lib/stock.js';
import Redline from './tricks/redline.jsx';
import Kumite from './tricks/kumite.jsx';
import Kaze from './tricks/kaze.jsx';
import Machi from './tricks/machi.jsx';
import Records from './tricks/records.jsx';

// The hall: every game's own picture from wall to wall, its name on it, one word to press. How large each picture stands on the screen, for sizes=:
// a picture covers its poster, so a tall poster needs a wider one than the poster is. One large, then two by two (arcade.css, .hall).
const UPRIGHT = '(max-width: 760px) and (orientation: portrait)';
const LEAD = `${UPRIGHT} 200vw, 100vw`, PAIR = `${UPRIGHT} 190vw, max(62vw, 128vh)`;
// Every poster has one trick of its own (tricks/<id>.jsx, styles/tricks/<id>.css). It plays while the poster is "on": under the mouse, in focus, or on
// a touch screen the one in the middle. "boom": pressed. --px, --py: where the pointer is, -1 to 1.
const TRICKS = { redline: Redline, kumite: Kumite, kaze: Kaze, machi: Machi, records: Records };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const Letters = ({ text }) => <>{[...text].map((c, n) => <i key={n} style={{ '--n': n }}>{c === ' ' ? '\u00a0' : c}</i>)}</>;

export default function Posters() {
  const hall = useRef(null), go = useNavigate(), [pick, setPick] = useState(false);
  useEffect(() => stock(hall.current), []); // the games somebody stands in front of come while he reads
  useEffect(() => {
    const el = hall.current, all = [...el.querySelectorAll('.poster')], off = [], hear = (t, k, f) => { t.addEventListener(k, f, { passive: true }); off.push(() => t.removeEventListener(k, f)); };
    const only = (p) => all.forEach((a) => a.classList.toggle('on', a === p));
    let box = null, asked = 0, x = 0, y = 0, late = 0;
    const lean = () => { asked = 0; if (!box) return; box.p.style.setProperty('--px', (((x - box.l) / box.w) * 2 - 1).toFixed(3)); box.p.style.setProperty('--py', (((y - box.t) / box.h) * 2 - 1).toFixed(3)); };
    all.forEach((p) => {
      hear(p, 'pointerenter', (e) => { if (e.pointerType !== 'mouse') return; const r = p.getBoundingClientRect(); box = { p, l: r.left, t: r.top + scrollY, w: r.width, h: r.height }; only(p); });
      hear(p, 'pointermove', (e) => { if (e.pointerType !== 'mouse' || calm()) return; x = e.clientX; y = e.clientY + scrollY; asked ||= requestAnimationFrame(lean); });
      hear(p, 'pointerleave', (e) => { if (e.pointerType !== 'mouse') return; box = null; p.style.removeProperty('--px'); p.style.removeProperty('--py'); p.classList.remove('on'); });
      hear(p, 'focus', () => { if (p.matches(':focus-visible')) only(p); });
      hear(p, 'blur', () => p.classList.remove('on'));
      hear(p, 'pointerdown', () => { p.classList.add('boom'); clearTimeout(late); late = setTimeout(() => p.classList.remove('boom'), 450); });
    });
    let io = null;
    if (matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) { // no mouse: the one in the middle of the screen
      io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-49% 0px -50% 0px' });
      all.forEach((p) => io.observe(p));
    }
    return () => { off.forEach((f) => f()); io?.disconnect(); cancelAnimationFrame(asked); clearTimeout(late); };
  }, []);

  /** a light runs over the posters, slower and slower, stops on one, and that is what you play */
  const roll = () => {
    const all = [...hall.current.querySelectorAll('.poster')], end = Math.floor(Math.random() * GAMES.length), g = GAMES[end], to = g.route || `/arcade/${g.id}`;
    if (calm()) { go(to); return; }
    setPick(true); hall.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const steps = GAMES.length * 2 + end; let i = 0;
    const step = () => {
      if (!hall.current) return; // gone to another page meanwhile
      all.forEach((a, k) => a.classList.toggle('lit', k === i % GAMES.length));
      if (i % GAMES.length === end && i >= steps) { all[end].classList.add('on', 'boom'); all[end].scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => hall.current && go(to), 1100); return; }
      i++; setTimeout(step, 70 + (i / steps) ** 3 * 330);
    };
    setTimeout(step, 350);
  };

  return (
    <>
      <button type="button" className="roll" onClick={roll} disabled={pick}><span aria-hidden="true" className="roll__coin">¥</span>{pick ? 'ROLLING' : 'PICK ONE FOR ME'}</button>
      <div ref={hall} className={`hall${pick ? ' hall--rolling' : ''}`}>
        {GAMES.map((g, i) => { const Trick = TRICKS[g.id]; return (
          <Link key={g.id} data-game={g.id} to={g.route || `/arcade/${g.id}`} className="poster reveal" style={{ '--accent': g.accent }}>
            <span className="poster__pic" aria-hidden="true">
              <img
                src={`media/arcade/${g.id}-960.webp`} srcSet={`media/arcade/${g.id}-480.webp 480w, media/arcade/${g.id}-960.webp 960w${LARGE.includes(g.id) ? `, media/arcade/${g.id}-1920.webp 1920w` : ''}`}
                sizes={i ? PAIR : LEAD} width={1920} height={1080} alt="" decoding="async" {...(i ? { loading: 'lazy' } : { fetchpriority: 'high' })}
                onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </span>
            {Trick && <span className="trick" aria-hidden="true"><Trick /></span>}
            <span className="poster__words">
              <b className="poster__name"><span className="sr-only">{g.title}</span><span aria-hidden="true"><Letters text={g.title} /></span></b>
              <span className="poster__line">{g.tagline}</span>
              <span className="poster__go">PLAY ▸</span>
            </span>
          </Link>); })}
      </div>
    </>
  );
}
