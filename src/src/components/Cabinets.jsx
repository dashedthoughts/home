import { Link } from 'react-router-dom';
import { GAMES } from '../games/registry.js';
import { LARGE } from '../games/big.js';
import { dwell } from '../lib/dwell.js';

// a hand on a cabinet: its game is already on its way when the click comes
let hand = () => {};
const rest = () => hand(), wake = (g) => { rest(); if (g.load) { import('../pages/GameHost.jsx').catch(() => {}); g.load().catch(() => {}); } };

// One cabinet per game. The screen shows a real capture of the game (media/arcade/<id>-*.webp,
// in three sizes, see tools/webp.py); if that file is missing the kanji tile underneath is the whole screen.
export default function Cabinets({ compact = false, first = false }) {
  return (
    <div className={`cabs${compact ? ' cabs--row' : ''}`}>
      {GAMES.map((g, i) => (
        <Link key={g.id} to={g.route || `/arcade/${g.id}`} className={`cab${i === 0 && !compact ? ' cab--lead' : ''} reveal`} style={{ '--accent': g.accent, '--i': i }} onPointerEnter={() => { rest(); hand = dwell(() => wake(g)); }} onPointerLeave={rest} onPointerDown={() => wake(g)} onFocus={() => wake(g)}>
          <span className="cab__screen" aria-hidden="true">
            <i>{g.jp}</i>
            <picture>
            {/* a big screen: the same picture in 1920 x 1080 for the large cabinet */}
            <source media="(min-width: 1537px)" srcSet={`media/arcade/${g.id}-480.webp 480w, media/arcade/${g.id}-960.webp 960w${LARGE.includes(g.id) ? `, media/arcade/${g.id}-1920.webp 1920w` : ''}`} sizes={i === 0 && !compact ? '55vw' : '19vw'} />
            <img
              src={`media/arcade/${g.id}-960.webp`} srcSet={`media/arcade/${g.id}-480.webp 480w, media/arcade/${g.id}-960.webp 960w`}
              sizes={i === 0 && !compact ? '(max-height: 500px) and (orientation: landscape) 34vw, (max-width: 1000px) 100vw, 600px' : `(max-width: 560px) ${first ? 50 : 100}vw, (max-width: 1000px) 50vw, 300px`}
              width={960} height={540} alt="" decoding="async" {...(first && i === 0 ? { fetchpriority: 'high' } : { loading: 'lazy' })}
              onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </picture>
            <span className="cab__no">{String(i + 1).padStart(2, '0')}</span>
          </span>
          <span className="cab__body">
            <span className="cab__genre">{g.genre}<em lang="ja">{g.jp}</em></span>
            <b className="cab__title">{g.title}</b>
            <span className="cab__tag">{g.tagline}</span>
            <span className="cab__foot"><span>{g.meta}</span><span className="cab__go">PLAY ▸</span></span>
          </span>
        </Link>
      ))}
    </div>
  );
}
