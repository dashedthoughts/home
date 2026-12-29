import { benchById, gameById } from '../games/registry.js';
import { LARGE } from '../games/big.js';

const large = '(min-width: 1537px)', at = (id, w) => `./media/arcade/${id}-${w}.webp`;
export const coverOf = (id) => at(id, LARGE.includes(id) && typeof window !== 'undefined' && window.matchMedia(large).matches ? 1920 : 960);

/** What stands on the screen until a game can: its cabinet's picture, its name, and a thin line. gone: it fades.
    static.jsx draws the same thing into index.html for somebody who arrives straight at a game; whoever comes from the
    hall has the small picture already, so it stands under the big one. */
export default function GameCover({ id, gone = false, step = 0 }) {
  const g = gameById(id) || benchById(id);
  if (!g) return null;
  const small = typeof window !== 'undefined' && window.__game0 !== id ? { backgroundImage: `url(./media/arcade/${id}-480.webp)` } : null;
  return (
    <div className={`cover ${gone ? 'cover--gone' : ''}`} style={{ '--accent': g.accent, ...small }} role={gone ? undefined : 'status'} aria-hidden={gone || undefined}>
      <picture>{LARGE.includes(id) && <source media={large} srcSet={at(id, 1920)} />}<img src={at(id, 960)} alt="" width={960} height={540} decoding="async" fetchpriority="high" /></picture>
      <p><i lang="ja" aria-hidden="true">{g.jp}</i><b>{g.title}</b><span className="sr-only">is loading</span></p>
      <span className={`cover__line ${step ? 'cover__line--known' : ''}`} style={step ? { '--p': step } : undefined} aria-hidden="true"><i /></span>
    </div>
  );
}
