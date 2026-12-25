import { SITE } from '../data/content.js';
import { useEffect, useRef, useState } from 'react';
import useMedia from '../lib/useMedia.js';

// touch screens and people who asked for less motion get a row to swipe; the rest get the slow drift
const HELD = '(max-width: 760px) and (orientation: portrait), (hover: none), (prefers-reduced-motion: reduce)';
/* global __SMALL__ */ // photos that have a small copy (tools/webp.py), each with its shape, width by height, and whether there are middle sizes too; a new upload shows as it is until somebody makes one
const SMALL = typeof __SMALL__ === 'undefined' ? {} : __SMALL__;
const IMG = /\.(jpe?g|png|gif|webp|avif)$/i;

// how wide a photo is drawn on a big screen: the frame is 21.25rem by a quarter more, filled, and a rem grows with the window (tokens.css)
const sized = ({ name, r }) => ({ srcSet: [800, 1200, 1600].map((w) => `media/photos/${name}-${w}.webp ${w}w`).join(', '), sizes: `calc((170px + 16.6vw) * ${Math.max(0.8, r)})` });

let asked = false; // this visit

// Reads /photos from the repo at runtime: dropping a file in that folder is all it takes.
export default function PhotoStrip() {
  const [photos, setPhotos] = useState([]);
  const [open, setOpen] = useState(null); // the photo on show, whole
  const box = useRef(null), strip = useRef(null);
  const held = useMedia(HELD);
  useEffect(() => { if (open) box.current.showModal(); }, [open]);
  useEffect(() => {
    // eslint-disable-next-line no-undef
    const baked = typeof __PHOTOS__ !== 'undefined' ? __PHOTOS__.map((name) => ({ name, download_url: null })) : [];
    // the folder listing is cached for the session (GitHub allows 60 unauthenticated calls an hour)
    const key = 'nc2:photos:' + SITE.photosRepo + '/' + SITE.photosFolder;
    const local = SITE.photosRepo === 'dashedthoughts/home'; // same site: serve from Pages' CDN, not raw GitHub
    const show = (list) => setPhotos(list.filter((f) => IMG.test(f.name)).slice(0, 16).map((f) => ({ src: local ? `${SITE.photosFolder}/${f.name}` : f.download_url, name: f.name, small: local && SMALL[f.name] ? `media/photos/${f.name}-800.webp` : null, mid: !!SMALL[f.name]?.[1], r: SMALL[f.name]?.[0] || 1.5 })));
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(key)); } catch { /* private mode */ }
    if (Array.isArray(cached) && cached.length) { show(cached); return undefined; }
    if (local && baked.length) show(baked);
    // is there anything newer? Asked when somebody gets near the photos, not while the first screen is loading
    let gone = false;
    if (local && asked) return undefined; // GitHub said no a moment ago: once a visit is enough
    const ask = () => { asked = true; fetch(`https://api.github.com/repos/${SITE.photosRepo}/contents/${SITE.photosFolder}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => {
        // a failed or rate-limited call keeps the build-time list and is not cached
        if (!Array.isArray(list) || !list.length) return;
        const files = list.map((f) => ({ name: f.name, download_url: f.download_url }));
        try { sessionStorage.setItem(key, JSON.stringify(files)); } catch { /* ignore */ }
        if (!gone) show(files); // left already: the answer is kept for the next time
      })
      .catch(() => {}); };
    if (typeof IntersectionObserver === 'undefined') { ask(); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); ask(); } }, { rootMargin: '1200px 0px' });
    io.observe(strip.current);
    return () => { gone = true; io.disconnect(); };
  }, []);
  const items = photos.length ? photos : Array.from({ length: 5 }, () => null);
  const loop = held ? items : [...items, ...items]; // the drift needs a second copy to loop
  const name = (p, i) => (/^[a-z]+[-_ ]?\d+$/i.test(p.name.replace(IMG, '')) ? `Photograph by Anuraag, ${(i % items.length) + 1} of ${items.length}` : p.name.replace(IMG, '').replace(/[-_]/g, ' '));
  return (<>
    {/* tabbing to a photo off the edge scrolls the strip; put it back when the keyboard leaves */}
    <div ref={strip} className={`photos${held ? ' photos--held' : ''}`} onBlur={(e) => { if (!held && !open && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.scrollLeft = 0; }}>
      <div className="photos__track" style={{ '--count': items.length }}>
        {loop.map((p, i) => (
          <figure className="photo" key={i} aria-hidden={i >= items.length ? 'true' : undefined} style={{ '--r': p?.r || 1.5 }}>
            {p ? (
              <button type="button" aria-haspopup="dialog" tabIndex={i >= items.length ? -1 : undefined} onClick={() => setOpen({ src: p.src, alt: name(p, i) })}>
                <picture>{p.small && <source media="(min-width: 1537px)" {...(p.mid ? sized(p) : { srcSet: p.src })} />}<img src={p.small || p.src} alt={name(p, i)} loading="lazy" decoding="async" onLoad={(e) => { const g = e.currentTarget; if (!p.small && g.naturalHeight) g.closest('.photo').style.setProperty('--r', g.naturalWidth / g.naturalHeight); }} /></picture>
              </button>
            ) : (
              <span className="photo__empty">
                NO SIGNAL
                <br />
                /photos
              </span>
            )}
            <figcaption>CAM {String((i % items.length) + 1).padStart(2, '0')}</figcaption>
          </figure>
        ))}
      </div>
    </div>
    <dialog className="photobig" ref={box} aria-label={open?.alt} onClose={() => setOpen(null)}>
      {open && <button type="button" onClick={() => box.current.close()} aria-label="Close photo"><img src={open.src} alt={open.alt} /><i aria-hidden="true">✕</i></button>}
    </dialog>
  </>);
}
