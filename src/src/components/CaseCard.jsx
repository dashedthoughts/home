import { Link } from 'react-router-dom';
import { caseStudies, ROOT } from '../data/content.js';

// Each file gets its own colour field (a swatch, not a brand colour), like a record sleeve.
const SWATCH = {
  reelationships: '#ff5a36', 'makemytrip-maps': '#2f6bff', 'tathya-dpi': '#13a46e', 'netflix-remixed': '#b3122a',
  'spotify-remixed': '#1f9d55', 'nothing-frame': '#6b7280', 'zepto-teardown': '#7b2ff7', 'zerodha-teardown': '#ff7a1a',
  ferrari: '#e8b100', 'finance-chatbot': '#0aa5a0',
};

// project artwork that should front a tile instead of the deck's first page
export const COVERS = { reelationships: 'cases/reelationships/cover-800.webp' };

function inside(slug) {
  const body = caseStudies[slug] || [];
  const decks = body.filter((b) => b[0] === 'deck').map((b) => b[1]);
  const pages = decks.reduce((n, d) => n + d.pages, 0);
  const live = body.some((b) => b[0] === 'embed');
  const video = body.some((b) => b[0] === 'video');
  const d = decks[0];
  const own = COVERS[slug];
  const cover = own ? { src: ROOT + own, tall: false, full: true } : d ? { src: `${ROOT}${d.dir}/${d.files[0]}-800.webp`, tall: d.ratio < 0.95 } : null;
  const parts = [pages ? (decks.length > 1 ? `${decks.length} decks` : pages > 1 ? `${pages}-page deck` : 'one-page poster') : null, live ? 'live prototype' : null, video ? 'demo' : null].filter(Boolean);
  return { cover, label: parts.join(' · ') };
}

// how wide the cover is drawn: a share of its card (site.css), one card to a phone's width, two to a tablet's, three to a laptop's.
// The card of a section of its own is wider and its cover much the same.
const sizesOf = ({ tall, full }) => { const k = full ? 1 : tall ? 0.38 : 0.62, q = (n) => Math.ceil(n * k); return `(max-width: 640px) ${Math.max(q(100), 45)}vw, (max-width: 1000px) ${q(50)}vw, (max-width: 1599px) ${full ? 720 : tall ? 200 : 310}px, ${full ? 52 : tall ? 14 : 22}vw`; };

// Case card: a colour field, the deck's own cover set at an angle, and big editorial type.
// won: this file was picked up in REDLINE, so it carries the stamp.
export default function CaseCard({ p, fileNo, won = false }) {
  const { cover, label } = inside(p.slug);
  return (
    <Link to={`/p/${p.slug}`} className="tile reveal" style={{ '--c': SWATCH[p.slug] || '#ff5a36' }}>
      <span className="tile__field" aria-hidden="true">
        {cover && <img className={`tile__cover ${cover.tall ? 'is-tall' : ''} ${cover.full ? 'is-full' : ''}`} src={cover.src} srcSet={`${cover.src.replace('-800.', '-480.')} 480w, ${cover.src} 800w`} sizes={sizesOf(cover)} alt="" loading="lazy" decoding="async" />}
        <span className="tile__no">{String(fileNo).padStart(2, '0')}</span>
        {(p.brand || p.brandUrl) && (
          <img className="tile__brand" src={p.brandUrl || `https://cdn.simpleicons.org/${p.brand}/ffffff`} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} />
        )}
        {won && <span className="tile__stamp">Brought<br />home</span>}
      </span>
      <span className="tile__body">
        <h3 className="tile__title">{p.title}</h3>
        <span className="tile__tagline">{p.tagline}</span>
        {won && <span className="sr-only">Brought home from Redline.</span>}
        {label && <span className="tile__meta">{label}<i aria-hidden="true">→</i></span>}
      </span>
    </Link>
  );
}
