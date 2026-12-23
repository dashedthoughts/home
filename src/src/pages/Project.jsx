import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import GlitchText from '../components/GlitchText.jsx';
import { Caption, Scribble, Strip, SFX, Halftone } from '../components/Comic.jsx';
import { projects, caseStudies, ROOT } from '../data/content.js';
import { DEFAULT_TITLE } from '../lib/title.js';
import { calm } from '../lib/scroll.js';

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
// the same three sizes for every deck page: 160 for the strip, 800 and 1600 for the stage (tools/webp.py)
const page = (d, k, w) => `${ROOT}${d.dir}/${d.files[k]}${w === 1600 ? '' : `-${w}`}.webp`;
const SIZES = '(max-width: 1000px) 100vw, 62vw';
const early = (d, k) => { const im = new Image(); im.sizes = SIZES; im.srcset = `${page(d, k, 800)} 800w, ${page(d, k, 1600)} 1600w`; };
/** somebody is pointing at this file: its first page can start coming */
export function ahead(slug) { const d = shape(caseStudies[slug] || []).items[0]; if (d?.kind === 'deck') early(d.data, 0); }
const upright = () => window.innerHeight > window.innerWidth;

function DeckStage({ d }) {
  const [i, setI] = useState(0);
  const stage = useRef(null);
  const strip = useRef(null);
  const start = useRef(null);
  const turned = useRef(false);
  const bigRef = useRef(null);
  const closeRef = useRef(null);
  const [big, setBig] = useState(false); // phones: the page on its own, turned to fill the long side
  const [pinched, setPinched] = useState(false);
  const tall = d.ratio < 0.95;
  const n = d.files.length;
  const src = (k, w) => page(d, k, w);
  const go = useCallback((k) => setI((cur) => Math.max(0, Math.min(n - 1, typeof k === 'function' ? k(cur) : k))), [n]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go((c) => c + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go((c) => c - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);
  useEffect(() => {
    // keep the active thumbnail in view
    // scroll the strip itself; scrollIntoView would also scroll the page
    const el = strip.current, li = el?.children[i];
    if (el && li) el.scrollTo({ left: li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2, behavior: calm() ? 'instant' : 'smooth' });
  }, [i]);

  const full = () => {
    const el = stage.current;
    if (document.fullscreenElement) document.exitFullscreen?.();
    // full screen leaves a wide slide just as small on an upright phone, and iPhones do not offer it at all
    else if (el?.requestFullscreen && !window.matchMedia(HANDHELD).matches) el.requestFullscreen().catch(() => {});
    else setBig(true);
  };
  useEffect(() => {
    if (!big) return undefined;
    bigRef.current.showModal();
    closeRef.current.focus();
    // while zoomed in, a finger pans the page instead of turning it
    const vv = window.visualViewport, see = () => setPinched((vv?.scale || 1) > 1.05);
    vv?.addEventListener('resize', see);
    return () => { vv?.removeEventListener('resize', see); setPinched(false); };
  }, [big]);

  // one finger: a swipe along the slide turns the page, a tap opens it large (on click: any earlier and the tap's
  // own late mouse events would land in the open dialog and take the focus)
  const finger = (large) => ({
    onPointerDown: (e) => { start.current = e.isPrimary ? [e.clientX, e.clientY] : null; turned.current = false; },
    onPointerCancel: () => { start.current = null; },
    onPointerUp: (e) => {
      if (!start.current || (large && pinched)) return;
      const dx = e.clientX - start.current[0], dy = e.clientY - start.current[1];
      start.current = null;
      const run = large && !tall && upright() ? dy : dx; // the large slide lies on its side when the phone is upright
      turned.current = Math.hypot(dx, dy) >= 8;
      if (Math.abs(run) > 40) go((c) => c + (run < 0 ? 1 : -1));
    },
    onClick: large ? undefined : () => { if (!turned.current && window.matchMedia(HANDHELD).matches) setBig(true); },
  });

  return (
    <div className="deckstage" ref={stage}>
      <div
        className={`deckstage__view ${tall ? 'is-tall' : ''}`}
        style={{ '--ratio': d.ratio, ...(!tall && { containerType: 'size' }) }}
        {...(tall ? { tabIndex: 0, role: 'region', 'aria-label': `${d.label}, page ${i + 1}, scrollable` } : {})}
        {...finger(false)}
      >
        <img
          key={i}
          src={src(i, 800)}
          width={1600}
          height={Math.round(1600 / d.ratio)}
          fetchpriority="high"
          onLoad={() => [i + 1, i - 1].filter((k) => k >= 0 && k < n).forEach((k) => early(d, k))}
          srcSet={`${src(i, 800)} 800w, ${src(i, 1600)} 1600w`}
          sizes={SIZES}
          // its own place from the start, with the strip's small copy in it until the page itself is there
          style={{ ...(!tall && { width: `min(100cqw, 100cqh * ${d.ratio}, 1600px)` }), aspectRatio: d.ratio, backgroundImage: `url("${src(i, 160)}")`, backgroundSize: '100% 100%' }}
          alt={`${d.label}, page ${i + 1} of ${n}`}
          draggable="false"
        />
      </div>
      <button type="button" className="deckstage__nav deckstage__nav--prev" onClick={() => go((c) => c - 1)} disabled={i === 0} aria-label="Previous page">‹</button>
      <button type="button" className="deckstage__nav deckstage__nav--next" onClick={() => go((c) => c + 1)} disabled={i === n - 1} aria-label="Next page">›</button>
      <div className="deckstage__bar">
        <span className="deckstage__count" aria-live="polite">{pad(i + 1)} <i>/ {pad(n)}</i></span>
        <ol className="deckstage__thumbs" ref={strip}>
          {d.files.map((f, k) => (
            <li key={f}>
              <button type="button" className={k === i ? 'on' : ''} onClick={() => go(k)} aria-label={`Page ${k + 1}`} aria-current={k === i ? 'true' : undefined}>
                <img src={src(k, 160)} alt="" loading="lazy" decoding="async" />
              </button>
            </li>
          ))}
        </ol>
        <span className="deckstage__tools">
          <button type="button" onClick={full} aria-label="Full screen">⤢</button>
          <a href={ROOT + d.pdf} download aria-label={`Download PDF, ${d.mb} MB`}>PDF ↓</a>
        </span>
      </div>
      <dialog className={`deckbig ${tall ? 'is-tall' : 'is-wide'}`} ref={bigRef} aria-label={d.label} onClose={() => setBig(false)}>
        {big && (<>
          <div className="deckbig__view" key={i} style={{ touchAction: pinched ? 'auto' : undefined }} {...finger(true)}>
            <img src={src(i, 1600)} alt={`${d.label}, page ${i + 1} of ${n}`} draggable="false" />
          </div>
          <div className="deckbig__bar">
            <button type="button" onClick={() => go((c) => c - 1)} disabled={i === 0} aria-label="Previous page">‹</button>
            <span className="deckstage__count">{pad(i + 1)} <i>/ {pad(n)}</i></span>
            <button type="button" onClick={() => go((c) => c + 1)} disabled={i === n - 1} aria-label="Next page">›</button>
            <button type="button" className="deckbig__x" ref={closeRef} onClick={() => bigRef.current.close()} aria-label="Close">✕</button>
          </div>
        </>)}
      </dialog>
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

function EmbedStage({ url, title }) {
  return (
    <div className="embedstage">
      <span className="embedstage__chrome" aria-hidden="true"><i /><i /><i /><em>{host(url)}</em></span>
      <iframe src={url} title={`${title}: live prototype`} loading="lazy" allow="fullscreen" />
      <a className="embedstage__open" href={url} target="_blank" rel="noreferrer">OPEN IN A NEW TAB ↗</a>
    </div>
  );
}

export function NotFound() {
  return (
    <main id="content" className="project project--404">
      <Nav />
      <p className="hud-label">// ERROR 404</p>
      <GlitchText as="h1" text="NO FILE HERE" className="project__title" />
      <p className="project__lost">This page was moved, renamed or never existed. Try one of these.</p>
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
  const [tab, setTab] = useState(0);
  useEffect(() => setTab(0), [slug]);
  useEffect(() => {
    document.title = p ? `${p.title} · case file · Anuraag Dash` : 'No file here · Anuraag Dash';
    return () => { document.title = DEFAULT_TITLE; };
  }, [p]);

  if (!p) return <NotFound />;

  const next = projects[(idx + 1) % projects.length];
  const prev = projects[(idx - 1 + projects.length) % projects.length];
  const item = items[tab];

  return (
    <main id="content" className="cf" key={slug}>
      <Nav />
      <div className="cf__grid">
        <aside className="cf__file">
          <div className="cf__panel">
            <Halftone corner="br" cols={22} rows={14} />
            <Strip tone="signal" className="strip--cap" />
            <SFX word={`${p.sticker}!`} />
            <Link className="cf__back" to="/#work">← ALL CASE FILES</Link>
            <Caption>FILE {pad(idx + 1)} · {p.category}</Caption>
            <h1 className="cf__title plates">{p.title}</h1>
            <p className="cf__tagline">{p.tagline}</p>
            {p.collaborators.length > 0 && <p className="cf__collab">Built with {p.collaborators.join(', ')}</p>}
            {notes.map((n, i) => <p className="cf__note" key={i}><Rich segs={n} /></p>)}
            <Scribble>
              <span className="tags">{p.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</span>
            </Scribble>
          </div>
          <nav className="cf__pager" aria-label="More case files">
            <Link to={`/p/${prev.slug}`}><span>‹ PREV</span><b>{prev.title}</b></Link>
            <Link to={`/p/${next.slug}`}><span>NEXT ›</span><b>{next.title}</b></Link>
            <CopyLink slug={p.slug} key={p.slug} />
          </nav>
        </aside>

        <section className="cf__stage" aria-label="The work">
          {items.length > 1 && (
            <div className="cf__tabs" role="tablist">
              {items.map((it, i) => (
                <button key={i} role="tab" type="button" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>
                  <i>{it.kind === 'deck' ? `${it.data.pages}P DECK` : it.kind === 'embed' ? 'LIVE' : 'VIDEO'}</i>
                  {it.label}
                </button>
              ))}
            </div>
          )}
          {items.length === 1 && <p className="cf__single"><i>{item.kind === 'deck' ? `${item.data.pages}-PAGE DECK` : 'LIVE'}</i> {item.label}</p>}
          <div className="cf__screen" role="tabpanel">
            {item?.kind === 'deck' && <DeckStage d={item.data} key={`${slug}-${tab}`} />}
            {item?.kind === 'embed' && <EmbedStage url={item.data} title={p.title} key={`${slug}-${tab}`} />}
            {item?.kind === 'video' && <VideoStage v={item.data} key={`${slug}-${tab}`} />}
          </div>
        </section>
      </div>
    </main>
  );
}
