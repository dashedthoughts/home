import { gameById } from '../games/registry.js';

export const coverOf = (id) => `./media/arcade/${id}-960.webp`;

/** What stands on the screen until a game can: its cabinet's picture, its name, and a thin line. gone: it fades.
    static.jsx draws the same thing into index.html for somebody who arrives straight at a game; whoever comes from the
    hall has the small picture already, so it stands under the big one. */
export default function GameCover({ id, gone = false, step = 0 }) {
  const g = gameById(id);
  if (!g) return null;
  const small = typeof window !== 'undefined' && window.__game0 !== id ? { backgroundImage: `url(./media/arcade/${id}-480.webp)` } : null;
  return (
    <div className={`cover ${gone ? 'cover--gone' : ''}`} style={{ '--accent': g.accent, ...small }} role={gone ? undefined : 'status'} aria-hidden={gone || undefined}>
      <img src={coverOf(id)} alt="" width={960} height={540} decoding="async" fetchpriority="high" />
      <p><i lang="ja" aria-hidden="true">{g.jp}</i><b>{g.title}</b><span className="sr-only">is loading</span></p>
      <span className={`cover__line ${step ? 'cover__line--known' : ''}`} style={step ? { '--p': step } : undefined} aria-hidden="true"><i /></span>
    </div>
  );
}
