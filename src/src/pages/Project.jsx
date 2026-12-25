import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import GlitchText from '../components/GlitchText.jsx';
import { Caption, Scribble, Sheet, Strip, SFX, Halftone } from '../components/Comic.jsx';
import { COVERS } from '../components/CaseCard.jsx';
import { projects, caseStudies, ROOT } from '../data/content.js';
import { DEFAULT_TITLE } from '../lib/title.js';
import { calm } from '../lib/scroll.js';
import { can, on as whole, toggle } from '../lib/fullscreen.js';
import useMedia from '../lib/useMedia.js';

const fetchViewer = () => import('../components/Viewer.jsx');
const Viewer = lazy(fetchViewer);

const pad = (n) => String(n).padStart(2, '0');
const host = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

function Rich({ segs }) {
  return segs.map((s, i) => {
    const node = s.b ? <b>{s.t}</b> : s.t;
    return s.a ? <a key={i} href={s.a} target="_blank" rel="noreferrer">{node}</a> : <span key={i}>{node}</span>;
  });
}

// Split the imported body into the file column (text) and the stage (decks, prototypes, video).
function shape(body) {
  const notes = [], items = [];
  let pending = null;
  for (const b of body) {
    if (b[0] === 'h') pending = b[1];
    else if (b[0] === 'p') notes.push(b[1]);
    else {
      const label = pending || (b[0] === 'deck' ? b[1].label : b[0] === 'embed' ? 'Live prototype' : 'Demo video');
      items.push({ kind: b[0], data: b[1], label });
      pending = null;
    }
  }
  return { notes, items };
}

const HANDHELD = '(max-width: 1000px), (pointer: coarse)';
// one under the other instead of side by side: the work comes straight after the title, and nothing scrolls inside the page (comic.css)
const STACK = '(max-width: 1000px), (max-height: 500px) and (orientation: landscape)';
// the same three sizes for every deck page: 160 for the strip, 800 and 1600 for the stage (tools/webp.py)
const page = (d, k, w) => `${ROOT}${d.dir}/${d.files[k]}${w === 1600 ? '' : `-${w}`}.webp`;
const SIZES = '(max-width: 1000px) 100vw, 62vw';
const early = (d, k) => { const im = new Image(); im.sizes = SIZES; im.srcset = `${page(d, k, 800)} 800w, ${page(d, k, 1600)} 1600w`; };
/** somebody is pointing at this file: its first page can start coming */
export function ahead(slug) { const d = shape(caseStudies[slug] || []).items[0]; if (d?.kind === 'deck') early(d.data, 0); }

function DeckStage({ d, stack }) {
  const [i, setI] = useState(0);
  const strip = useRef(null);
  const start = useRef(null);
  const turned = useRef(false);
  const opener = useRef(null);
  const [big, setBig] = useState(null); // the page on its own, over the whole window. 'full': over the whole screen
  const tall = d.ratio < 0.95;
  const n = d.files.length;
  const src = (k, w) => page(d, k, w);
  const alt = (k) => `${d.label}, page ${k + 1} of ${n}`;
  const go = useCallback((k) => setI((cur) => Math.max(0, Math.min(n - 1, typeof k === 'function' ? k(cur) : k))), [n]);
  const pages = useMemo(() => d.files.map((f, k) => ({ src: page(d, k, 1600), small: page(d, k, 160), alt: `${d.label}, page ${k + 1} of ${n}`, w: 1600, h: Math.round(1600 / d.ratio), tall })), [d, n, tall]);

  useEffect(() => {
    if (big) return undefined; // the big view has the keys
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go((c) => c + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go((c) => c - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, big]);
  useEffect(() => {
    // keep the active thumbnail in view
    // scroll the strip itself; scrollIntoView would also scroll the page
    const el = strip.current, li = el?.children[i];
    if (el && li) el.scrollTo({ left: li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2, behavior: calm() ? 'instant' : 'smooth' });
  }, [i]);

  const full = async () => {
    // on a laptop the page takes the whole screen first; iPhones do not offer it, and on a phone the window is the screen anyway
    const ask = can() && !whole() && !window.matchMedia(HANDHELD).matches;
    if (ask) await toggle();
    setBig(ask && whole() ? 'full' : 'window');
  };

  // one finger: a swipe along the slide turns the page, a tap opens it large (on click: any earlier and the tap's
  // own late mouse events would land in the open dialog and take the focus)
  const finger = {
    onPointerDown: (e) => { start.current = e.isPrimary ? [e.clientX, e.clientY] : null; turned.current = false; },
    onPointerCancel: () => { start.current = null; },
    onPointerUp: (e) => {
      if (!start.current) return;
      const dx = e.clientX - start.current[0], dy = e.clientY - start.current[1];
      start.current = null;
      turned.current = Math.hypot(dx, dy) >= 8;
      if (Math.abs(dx) > 40) go((c) => c + (dx < 0 ? 1 : -1));
    },
    onClick: () => { if (!turned.current && window.matchMedia(HANDHELD).matches) setBig('window'); },
  };
  const scrolls = tall && !stack;

  return (
    <div className="deckstage">
      <div
        className={`deckstage__view ${tall ? 'is-tall' : ''}`}
        style={{ '--ratio': d.ratio, ...(!tall && { containerType: 'size' }) }}
        {...(scrolls ? { tabIndex: 0, role: 'region', 'aria-label': `${d.label}, page ${i + 1}, scrollable` } : {})}
        {...finger}
      >
        <img
          key={i}
          src={src(i, 800)}
          width={1600}
          height={Math.round(1600 / d.ratio)}
          fetchpriority="high"
          onLoad={() => { [i + 1, i - 1].filter((k) => k >= 0 && k < n).forEach((k) => early(d, k)); fetchViewer().catch(() => {}); }}
          srcSet={`${src(i, 800)} 800w, ${src(i, 1600)} 1600w`}
          sizes={SIZES}
          // its own place from the start, with the strip's small copy in it until the page itself is there
          style={{ ...(!tall && { width: `min(100cqw, 100cqh * ${d.ratio}, 1600px)` }), aspectRatio: d.ratio, backgroundImage: `url("${src(i, 160)}")`, backgroundSize: '100% 100%' }}
          alt={alt(i)}
          draggable="false"
        />
        {tall && stack && <button type="button" className="deckstage__read" onClick={(e) => { e.stopPropagation(); setBig('window'); }}>Tap to read</button>}
      </div>
      <div className="deckstage__bar">
        <span className="deckstage__turn">
          {n > 1 && <button type="button" onClick={() => go((c) => c - 1)} aria-disabled={i === 0} aria-label="Previous page">‹</button>}
          {(n > 1 || !stack) && <span className="deckstage__count" aria-live="polite">{pad(i + 1)} <i>/ {pad(n)}</i></span>}
          {n > 1 && <button type="button" onClick={() => go((c) => c + 1)} aria-disabled={i === n - 1} aria-label="Next page">›</button>}
        </span>
        {(n > 1 || !stack) && <ol className="deckstage__thumbs" ref={strip}>
          {d.files.map((f, k) => (
            <li key={f}>
              <button type="button" className={k === i ? 'on' : ''} onClick={() => go(k)} aria-label={`Page ${k + 1}`} aria-current={k === i ? 'true' : undefined}>
                <img src={src(k, 160)} alt="" loading="lazy" decoding="async" />
              </button>
            </li>
          ))}
        </ol>}
        <span className="deckstage__tools">
          <button type="button" ref={opener} onClick={full} aria-label="Full screen">⤢</button>
          <a href={ROOT + d.pdf} download aria-label={`Download PDF, ${d.mb} MB`}>PDF ↓</a>
        </span>
      </div>
      {big && <Suspense fallback={null}><Viewer items={pages} at={i} onTurn={setI} onClose={() => setBig(null)} label={d.label} from={opener.current} full={big === 'full'} turn /></Suspense>}
    </div>
  );
}

// Each file has a plain address (p/<slug>/, written by build.mjs) that carries its own preview card into a chat.
function CopyLink({ slug }) {
  const [state, setState] = useState('idle'); // idle | done | refused
  const url = new URL(`p/${slug}/`, window.location.href.split('#')[0]).href;
  useEffect(() => { if (state !== 'done') return undefined; const t = setTimeout(() => setState('idle'), 2400); return () => clearTimeout(t); }, [state]);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setState('done'); } catch { setState('refused'); } };
  if (state === 'refused') return <input className="cf__link" readOnly value={url} aria-label="Link to this case file" autoFocus onFocus={(e) => e.target.select()} />;
  return <button type="button" className="cf__link" onClick={copy}><span aria-live="polite">{state === 'done' ? 'LINK COPIED' : 'COPY LINK TO THIS FILE'}</span></button>;
}

// still: on a phone the prototype waits behind a picture, or it would catch the finger that wants to scroll past it
function EmbedStage({ url, title, still }) {
  const [on, setOn] = useState(false);
  const back = useRef(false); // the keyboard stays with the button that was pressed
  if (still && !on) return (
    <div className="embedstage embedstage--still" style={{ backgroundImage: `url("${still}")` }}>
      <button type="button" className="btn btn--signal" autoFocus={back.current} onClick={() => { back.current = true; setOn(true); }}>START THE PROTOTYPE</button>
      <a className="embedstage__out" href={url} target="_blank" rel="noreferrer">NEW TAB ↗</a>
    </div>
  );
  return (
    <div className="embedstage">
      <span className="embedstage__chrome"><span aria-hidden="true"><i /><i /><i /><em>{host(url)}</em></span>
        {still && <button type="button" autoFocus onClick={() => setOn(false)} aria-label="Close the prototype">✕</button>}
      </span>
      <iframe src={url} title={`${title}: live prototype`} loading="lazy" allow="fullscreen" />
      <a className="embedstage__open" href={url} target="_blank" rel="noreferrer">{still ? 'NEW TAB ↗' : 'OPEN IN A NEW TAB ↗'}</a>
    </div>
  );
}

function Tabs({ items, tab, setTab }) {
  const row = useRef(null);
  // more to the right: its end fades (comic.css)
  const look = useCallback(() => { const el = row.current; el?.classList.toggle('is-over', el.scrollLeft + el.clientWidth < el.scrollWidth - 3); }, []);
  useEffect(() => {
    const ro = new ResizeObserver(look); ro.observe(row.current); document.fonts?.ready.then(look);
    return () => ro.disconnect();
  }, [look]);
  useEffect(() => { // the open one in view
    const el = row.current, b = el.children[tab];
    if (b) el.scrollTo({ left: b.offsetLeft - el.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: calm() ? 'instant' : 'smooth' });
  }, [tab]);
  return (
    <div className="cf__tabs" role="tablist" ref={row} onScroll={look}>
      {items.map((it, i) => (
        <button key={i} role="tab" type="button" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>
          <i>{it.kind === 'deck' ? `${it.data.pages}P DECK` : it.kind === 'embed' ? 'LIVE' : 'VIDEO'}</i>
          <span>{it.label}</span>
        </button>
      ))}
    </div>
  );
}

export function NotFound() {
  return (
    <main id="content" className="project project--404 project--lost">
      <Nav />
      <picture className="project__road" aria-hidden="true"><source media="(max-aspect-ratio: 1/1)" srcSet={ROOT + 'media/lost-tall.webp'} /><img src={ROOT + 'media/lost.webp'} alt="" width={1280} height={720} decoding="async" /></picture>
      <p className="hud-label">// ERROR 404</p>
      <GlitchText as="h1" text="WRONG TURN" className="project__title" />
      <p className="project__lost">No page at the end of this road. It was moved, renamed or never built.</p>
      <div className="project__ways">
        <Link className="btn btn--signal" to="/">← GO HOME</Link>
        <Link className="btn btn--ghost" to="/#work">CASE FILES</Link>
        <Link className="btn btn--ghost" to="/arcade">ARCADE</Link>
      </div>
    </main>
  );
}

function VideoStage({ v }) {
  return (
    <div className="videostage">
      <video src={ROOT + v.src} poster={ROOT + v.poster} controls playsInline preload="none" />
    </div>
  );
}

export default function Project() {
  const { slug } = useParams();
  const idx = projects.findIndex((p) => p.slug === slug);
  const p = projects[idx];
  const { notes, items } = useMemo(() => shape(caseStudies[slug] || []), [slug]);
  // the open tab belongs to its file: turning to the next one starts at its first tab, in the very first frame
  const [open, setOpen] = useState({ slug, tab: 0 });
  const tab = open.slug === slug ? open.tab : 0;
  const setTab = (i) => setOpen({ slug, tab: i });
  const stack = useMedia(STACK);
  useEffect(() => {
    document.title = p ? `${p.title} · case file · Anuraag Dash` : 'No file here · Anuraag Dash';
    return () => { document.title = DEFAULT_TITLE; };
  }, [p]);

  if (!p) return <NotFound />;

  const next = projects[(idx + 1) % projects.length];
  const prev = projects[(idx - 1 + projects.length) % projects.length];
  const item = items[tab];
  const deck = items.find((x) => x.kind === 'deck')?.data;
  const cover = COVERS[slug] ? ROOT + COVERS[slug] : deck && page(deck, 0, 800);

  const story = (<>
    {p.collaborators.length > 0 && <p className="cf__collab">Built with {p.collaborators.join(', ')}</p>}
    {notes.map((n, i) => <p className="cf__note" key={i}><Rich segs={n} /></p>)}
    <Scribble>
      <span className="tags">{p.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</span>
    </Scribble>
  </>);
  const head = (
    <div className={`cf__panel${p.title.length > 22 ? ' is-long' : ''}`}>
      <Sheet />
      <Halftone corner="br" cols={22} rows={14} />
      <Strip tone="signal" className="strip--cap" />
      <SFX word={`${p.sticker}!`} />
      <Link className="cf__back" to="/#work">← ALL CASE FILES</Link>
      <Caption>FILE {pad(idx + 1)} · {p.category}</Caption>
      <h1 className="cf__title plates">{p.title}</h1>
      {/* on a low laptop these words scroll, the frame and the title stay where they are */}
      <div className="cf__words">
        <p className="cf__tagline">{p.tagline}</p>
        {!stack && story}
      </div>
    </div>
  );
  const pager = (
    <nav className="cf__pager" aria-label="More case files">
      <Link to={`/p/${prev.slug}`}><span>‹ PREV</span><b>{prev.title}</b></Link>
      <Link to={`/p/${next.slug}`}><span>NEXT ›</span><b>{next.title}</b></Link>
      <CopyLink slug={p.slug} key={p.slug} />
    </nav>
  );

  return (
    <main id="content" className="cf" key={slug}>
      <Nav />
      {/* side by side: the whole file left, the work right. Stacked: title, work, story, the way on. The stage keeps its
          key, so turning a phone or resizing a window does not start it over */}
      <div className="cf__grid">
        {stack ? head : <aside className="cf__file" key="file">{head}{pager}</aside>}
        <section className="cf__stage" key="stage" aria-label="The work">
          {items.length > 1 && <Tabs items={items} tab={tab} setTab={setTab} />}
          {items.length === 1 && <p className="cf__single"><i>{item.kind === 'deck' ? (item.data.pages > 1 ? `${item.data.pages}-PAGE DECK` : 'ONE PAGE') : 'LIVE'}</i> {item.label}</p>}
          <div className="cf__screen" role="tabpanel">
            {item?.kind === 'deck' && <DeckStage d={item.data} stack={stack} key={`${slug}-${tab}`} />}
            {item?.kind === 'embed' && <EmbedStage url={item.data} title={p.title} still={stack ? cover : null} key={`${slug}-${tab}`} />}
            {item?.kind === 'video' && <VideoStage v={item.data} key={`${slug}-${tab}`} />}
          </div>
        </section>
        {stack && <div className="cf__story" key="story">{story}</div>}
        {stack && pager}
      </div>
    </main>
  );
}
