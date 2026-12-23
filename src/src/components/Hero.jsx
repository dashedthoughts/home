import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import GameCanvas from './GameCanvas.jsx';
import { jumpTo } from '../lib/scroll.js';
import { SITE } from '../data/content.js';

// The first screen. build.mjs also renders this once into index.html, so it paints before any script arrives.
export default function Hero() {
  const [tele, setTele] = useState({ kmh: 0, heat: 0 });
  const box = useRef(null), panel = useRef(null), view = useRef(null);

  // On a tall screen the words fill the lower part, so the lens tilts until the car sits in the gap above them.
  const aim = useCallback(() => {
    const W = box.current?.clientWidth, H = box.current?.clientHeight;
    if (!W || !H) return;
    const tall = W / H <= 1.1, nav = document.querySelector('.nav')?.offsetHeight || 61;
    const y = (nav + panel.current.offsetTop) / 2;
    if (tall) box.current.style.setProperty('--car-y', `${Math.round(y)}px`); else box.current.style.removeProperty('--car-y');
    view.current?.engine?.frame(tall ? { x: 0, y: 0.5 + FOOT - (panel.current.offsetTop || H) / H, zoom: ZOOM } : null);
  }, []);
  useEffect(() => {
    aim();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(aim);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [aim]);

  return (
    <header className="hero" ref={box}>
      <GameCanvas
        ref={view}
        mode="attract"
        className="hero__canvas"
        lite
        onTick={setTele}
        onReady={aim}
        label="Animated backdrop: a courier car on autopilot down a neon night highway"
      />
      <div className="hero__shade" aria-hidden="true" />

      <div className="hero__panel" ref={panel}>
        <blockquote className="hero__quote">
          &ldquo;Aut viam inveniam aut faciam.&rdquo;
          <cite>~ Hannibal // find a way, or make one</cite>
        </blockquote>
        <p className="hud-label hero__hi">
          <span className="caret-mark">&gt;</span> HELLO THERE, I&apos;M<span className="caret">_</span>
        </p>
        <h1 className="hero__name" aria-label="Anuraag Dash">
          {'ANURAAG DASH'.split(' ').map((w, wi) => (
            <span className="hero__word" key={wi}>
              {w.split('').map((c, ci) => (
                <span className="hero__ch" key={ci} style={{ '--d': `${(wi * 7 + ci) * 45}ms` }} aria-hidden="true">
                  {c}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p className="hero__sub">
          Marketer, math-head, and resident Ferrari wonk. Brand wiz and traveling salesman (pun intended) at{' '}
          <b>
            <img
              className="inline-brand"
              src="https://cdn.simpleicons.org/unilever/00A0DF"
              alt=""
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />{' '}
            Unilever
          </b>
          . Scaled Reddit&apos;s <b>r/memes</b> from 15.9M to <b>35.4M members</b>. <b>ISB</b> MBA grad and recovering
          engineer.
        </p>
        <div className="btn-row">
          <a className="btn btn--signal" href={`mailto:${SITE.email}`}>
            PING ME <span className="btn__k">↗</span>
          </a>
          <a className="btn btn--ghost" href="#work" onClick={(e) => { e.preventDefault(); jumpTo('work'); }}>
            OPEN CASE FILES ↓
          </a>
          <Link className="btn btn--data" to="/play">
            PLAY REDLINE ▸
          </Link>
        </div>
      </div>

      <aside className="hero__tele" aria-label="Backdrop telemetry">
        <span>AUTOPILOT</span>
        <b>{tele.kmh} KM/H</b>
        <span className="heatbar heatbar--sm">
          <i style={{ width: `${tele.heat}%` }} />
        </span>
        <Link to="/play">TAKE THE WHEEL ›</Link>
      </aside>
    </header>
  );
}

// the backdrop on a tall screen, in shares of its height
const FOOT = 0.105, ZOOM = 0.8; // wheels just over the headline, the horizon a tenth of the screen above that, the Tower in what is left
