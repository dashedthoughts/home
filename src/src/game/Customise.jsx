// Customise: the one place for everything you can change on a car, a bike and the garage behind it. The panel lies where the menu lies, so the car stays in view and wears each choice at once.
// The pictures are your own car, taken by the game's own graphics card (render/portrait.js), one at a time. What there is to pick stands in config.js and custom.js.
// Keyboard: arrows walk along a row, Escape shuts it. A pad: the bumpers change the tab, up and down on the cross walk along the first row, B shuts it (Shell.jsx sends them on as 'rl-custom').
import { useEffect, useMemo, useRef, useState } from 'react';
import css from '../styles/customise.css?raw';
import { CARS, DEFAULT_CONFIG, LIVERIES, WRAPS, GLOWS, TIMES, WEATHER, coatOf, paintNo, paintFor } from './config.js';
import { FIT, RIMS, BRAKES, REARS, LAMPS, PLATES, SEATS, HELMETS, fits, plateOf, helmetOf } from './custom.js';
import { REAL, isReal } from './real.js';
import { MAPS, mapOf } from './track/circuit.js';

const W = 264, H = 156, shelf = new Map(); // the pictures already taken, the last few dozen
const nice = (n) => n.charAt(0) + n.slice(1).toLowerCase(), named = (l) => l.map((o) => ({ ...o, name: nice(o.name) }));
const I = { // small drawings for the tabs
  paint: 'M4 13c0-5 4-9 9-9 4 0 7 3 7 6 0 2-1 4-4 4h-2c-1 0-2 1-1 2 1 2 0 4-2 4-4 0-7-3-7-7zM9 9h.1M13 7.5h.1M16.5 10h.1', livery: 'M3 15l2-5 4-3h6l4 3 2 5v2H3zM8 7l-3 10M12 7l-3 10', wheels: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v6M12 15v6M3.5 9.5l5.6 1.7M14.9 12.8l5.6 1.7M6 18.5l4.2-4M13.8 9.5l4.2-4',
  rear: 'M3 7h18M6 7v4M18 7v4M4 11h16v7H4zM6 14h3M15 14h3', plate: 'M3 8h18v8H3zM7 14v-4M10 10h2v4h-2zM15 10h2v2h-2v2h2', helmet: 'M4 14c0-6 4-10 9-10s7 4 7 8v2h-8l-2 3H6c-1 0-2-1-2-3zM12 14l1-4h7', seat: 'M8 3h4l1 9h4c2 0 2 3 2 5H8L6 5c0-1 1-2 2-2zM9 17v4M17 17v4',
  glow: 'M4 12l2-4 3-2h6l3 2 2 4v2H4zM5 18h2M10 18h4M17 18h2', place: 'M3 18l6-9 4 5 2-3 6 7zM16 7a1.5 1.5 0 1 0 .1 0', stats: 'M4 20V11M10 20V5M16 20v-7M21 20H3',
};
const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const Seat = ({ c }) => <svg className="rl-cu__seat" viewBox="0 0 88 52" aria-hidden="true"><path d="M30 5c0-3 3-4 6-4s6 1 7 5l5 23h13c6 0 8 3 8 8v5H37c-3 0-5-2-5-5z" fill={c} /><path d="M35 8l6 27M41 7l5 22M46 33h20" stroke="rgba(255,255,255,.28)" strokeWidth="1.2" fill="none" /><path d="M34 44h36v4H34z" fill="#0c0d11" /></svg>;
const Plate = ({ o, text }) => <svg viewBox="0 0 88 52" aria-hidden="true"><rect x="7" y="14" width="74" height="24" rx="2" fill={o.color || '#c9c8c2'} /><rect x="9.5" y="16.5" width="69" height="19" rx="1" fill="none" stroke={o.ink || '#14151a'} strokeWidth="1" /><text x="44" y="31.5" textAnchor="middle" fontSize="14" fontWeight="700" fill={o.ink || '#14151a'} textLength={text.length > 6 ? 60 : undefined}>{text}</text></svg>;
const twoFor = (car) => 'rider' in DEFAULT_CONFIG && car !== 'vektor'; // there are two riders to pick from. The one of vektor belongs to his machine
/** a rider from behind the shoulders up, the helmet in hand's reach: broad, or narrow with the hair tied back */
const Rider = ({ her }) => <svg viewBox="0 0 88 52" aria-hidden="true">{her && <path d="M52 18c7 3 9 12 6 22-1 3-4 2-4-1 1-8 0-14-5-17z" fill="#2a1a14" />}<path d={her ? 'M27 52c0-10 4-15 10-17l3-3h8l3 3c6 2 10 7 10 17z' : 'M20 52c0-12 5-17 14-19l4-3h12l4 3c9 2 14 7 14 19z'} fill="#16181f" /><path d={her ? 'M33 52l3-13 8 6 8-6 3 13z' : 'M29 52l4-15 11 7 11-7 4 15z'} fill="#b3202a" /><path d="M33 20c0-9 4-14 11-14s11 5 11 14c0 8-4 13-11 13s-11-5-11-13z" fill="#e9e7e0" /><path d="M34 17c6-2 14-2 20 0l-1 7c-5 2-13 2-18 0z" fill="#11131a" /></svg>;
const Sky = ({ t }) => <svg viewBox="0 0 88 52" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={`rl-sky-${t.name.replace(/\W/g, '')}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.zenith} /><stop offset=".72" stopColor={t.horizon} /><stop offset="1" stopColor={t.glow} /></linearGradient></defs><rect width="88" height="52" fill={`url(#rl-sky-${t.name.replace(/\W/g, '')})`} /><path d="M0 52V38h8v-7h7v9h9V27h8v12h10V33h9v8h8V24h7v15h9v-6h8v19z" fill="#07080d" /><path d="M10 34h2M28 30h2M28 35h2M62 28h2M62 33h2M80 37h2" stroke={t.win[0]} strokeWidth="1.5" /></svg>;
const Rain = ({ wet }) => <svg viewBox="0 0 88 52" aria-hidden="true"><rect width="88" height="52" fill={wet ? '#1a222e' : '#18203c'} />{wet ? <path d="M12 6l-4 14M30 2l-4 14M50 8l-4 14M70 3l-4 14M20 26l-4 14M42 28l-4 14M62 26l-4 14M82 24l-4 14" stroke="#a9c4dd" strokeWidth="1.6" /> : <path d="M62 11a9 9 0 1 0 8 14 8 8 0 0 1-8-14zM16 12h1M30 24h1M42 10h1M22 36h1M48 34h1" fill="#e8ecff" stroke="#e8ecff" strokeWidth="1.5" />}</svg>;

/** one row of things to pick, each with its picture. A locked one stays there and says how it is earned */
function Tiles({ label, list, value, onPick, onTell, open, small }) {
  const row = useRef(null), shut = (o) => !!o.lock && !open(o), at = Math.max(0, list.findIndex((o) => o.id === value));
  const go = (o) => { if (shut(o)) onTell(o); else { onTell(null); if (o.id !== value) onPick(o); } };
  const key = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const free = list.filter((o) => !shut(o)), o = free[(Math.max(0, free.findIndex((q) => q.id === value)) + d + free.length) % free.length]; go(o); row.current.children[list.indexOf(o)]?.focus(); };
  return (
    <section className="rl-cu__row"><h3>{label}</h3>
      <div ref={row} role="radiogroup" aria-label={label} className={small ? 'small' : ''} onKeyDown={key}>
        {list.map((o, i) => { const s = shut(o); return <button key={o.id} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} aria-disabled={s || undefined} aria-label={s ? `${o.name}, locked. ${o.how}` : o.name} className={s ? 'shut' : ''} onClick={() => go(o)}><span style={o.back ? { background: o.back } : undefined}>{o.shot ? <canvas data-k={o.shot.k} data-dim={s || undefined} width={W} height={H} aria-hidden="true" /> : o.pic}</span><b>{o.name}</b>{s && <i>{o.how}</i>}</button>; })}
      </div>
    </section>
  );
}

const kph = (v, metric) => `${Math.round(v * (metric ? 1 : 0.6214))} ${metric ? 'km/h' : 'mph'}`;
const LINES = (metric) => [['Power', (p) => `${p[0].toLocaleString('en-GB')} PS`, 0, 1], ['Weight', (p) => `${p[1].toLocaleString('en-GB')} kg`, 1, 0], ['0 to 100', (p) => `${p[2].toFixed(1)} s`, 2, 0], ['Top speed', (p) => kph(p[3], metric), 3, 1], ['Grip', (p) => `${p[4].toFixed(2)} g`, 4, 1]];
export const STATS = {
  balanced: { name: 'Balanced', line: (it) => `Every ${it} is within 20% of the best at everything. Any of them can win.` },
  real: { name: 'Real', line: (it) => `The true power, weight, grip and brakes of each ${it}. Some are far quicker than others.` },
};

export default function Customise({ cfg, unlocks, metric, eng, update, onTab, onClose, driving, sound, circuit }) {
  const bike = !!CARS[cfg.car].bike, fit = cfg.fit || FIT, can = (k) => fits(k, cfg.car, bike), paint = paintFor(cfg);
  const tabs = useMemo(() => [['paint', 'Paint'], ['livery', 'Livery'], can('rim') && ['wheels', 'Wheels'], ['rear', 'Rear'], can('plate') && ['plate', 'Plate'], can('helmet') && ['helmet', twoFor(cfg.car) ? 'Rider' : 'Helmet'], can('seat') && ['seat', 'Seats'], ['glow', 'Glow'], ['place', 'Background'], !driving && ['stats', 'Stats']].filter(Boolean), [cfg.car, driving]); // eslint-disable-line react-hooks/exhaustive-deps -- can() asks for the car only. Not on the road: a lap belongs to one of the two
  const [tab0, setTab] = useState('paint'), tab = tabs.some(([k]) => k === tab0) ? tab0 : 'paint', [told, setTold] = useState(null), past = useRef([]), [n, setN] = useState(0), root = useRef(null), nav = useRef(null), now = useRef({}), stats = isReal(cfg) ? 'real' : 'balanced';
  const change = (patch) => { past.current.push(Object.fromEntries(Object.keys(patch).map((k) => [k, cfg[k]]))); if (past.current.length > 60) past.current.shift(); setN(past.current.length); setTold(null); update(patch); sound(); };
  const undo = () => { const p = past.current.pop(); setN(past.current.length); if (p) { setTold(null); update(p); sound(); } };
  const put = (k) => (o) => change({ fit: { ...fit, [k]: o.id } }), open = (o) => !o.lock || !!unlocks[o.lock] || o.own;
  const stock = { livery: 0, painted: false, wrap: '', glow: 4, fit: { ...FIT }, stats: 'balanced', ...('rider' in DEFAULT_CONFIG ? { rider: 'man' } : {}) }, asBuilt = Object.entries(stock).every(([k, v]) => (k === 'stats' && driving) || (k === 'fit' ? Object.keys(FIT).every((q) => (fit[q] || '') === '') : (cfg[k] ?? v) === v));
  useEffect(() => { onTab(tab); root.current?.querySelector('.rl-cu__body')?.scrollTo(0, 0); const b = nav.current?.querySelector('[aria-selected="true"]'); if (b) nav.current.scrollTo({ left: b.offsetLeft - nav.current.clientWidth / 2 + b.clientWidth / 2, behavior: 'instant' }); setTold(null); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { past.current = []; setN(0); nav.current?.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true }); return () => onTab(null); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // what stands on each tab
  const shot = (patch, how = '') => { const c = { ...cfg, ...patch }, p = paintFor(c); return { k: `${cfg.car}|${how}|${p.key}|${helmetOf(c, bike)}`, p, how }; };
  const ofFit = (list, k, how) => list.filter((o) => !o.for || o.for.includes(cfg.car)).map((o) => ({ ...o, shot: shot({ fit: { ...fit, [k]: o.id } }, how) }));
  const text = fit.plate || '', rows = {
    paint: () => [{ label: 'Paint', value: paintNo(cfg), list: LIVERIES.map((_, i) => { const l = coatOf(cfg, i), own = CARS[cfg.car].paint === i, patch = own ? { livery: 0, painted: false } : { livery: i, painted: true }; return { ...l, id: i, name: nice(l.name), own, patch, shot: shot(patch) }; }), pick: (o) => change(o.patch) }],
    livery: () => [{ label: 'Livery', value: cfg.wrap || '', list: [{ id: '', name: 'No livery', shot: shot({ wrap: '' }) }, ...WRAPS.map((w) => ({ ...w, name: nice(w.name), shot: shot({ wrap: w.id }) }))], pick: (o) => change({ wrap: o.id }) }],
    wheels: () => [{ label: 'Wheels', value: fit.rim, list: ofFit(RIMS, 'rim', 'wheel'), pick: put('rim') }, { label: 'Brakes', value: fit.brake, list: ofFit(BRAKES, 'brake', 'wheel'), pick: put('brake') }],
    rear: () => [can('rear') && { label: 'On the tail', value: fit.rear, list: ofFit(REARS, 'rear', 'rear'), pick: put('rear') }, { label: 'Rear lamps', value: fit.lamps, list: ofFit(LAMPS, 'lamps', 'lamps'), pick: put('lamps') }].filter(Boolean),
    plate: () => [{ label: 'Colour of the plate', value: fit.plateBy, list: PLATES.map((o) => ({ ...o, pic: <Plate o={o} text={text || 'PLATE'} /> })), pick: put('plateBy') }],
    helmet: () => [twoFor(cfg.car) && { label: 'Rider', value: cfg.rider || 'man', list: [{ id: 'man', name: 'Him', pic: <Rider /> }, { id: 'woman', name: 'Her', pic: <Rider her /> }], pick: (o) => change({ rider: o.id }) }, { label: 'Helmet', value: fit.helmet, list: HELMETS.filter((o) => !o.for || o.for.includes(cfg.car)).map((o) => ({ ...o, shot: { ...shot({}, `helmet:${o.id}`), k: `${cfg.car}|helmet:${o.id}|${paint.key}` } })), pick: put('helmet') }].filter(Boolean),
    seat: () => [{ label: 'Seats', value: fit.seat, list: SEATS.map((o) => ({ ...o, pic: <Seat c={o.color || '#3a3d45'} /> })), pick: put('seat') }],
    glow: () => [{ label: 'Light under the car', value: cfg.glow, list: GLOWS.map((g, i) => ({ id: i, name: nice(g.name), back: g.color ? `radial-gradient(60% 34% at 50% 80%, ${g.color}, transparent 100%), #14161d` : undefined, shot: shot({}) })), pick: (o) => change({ glow: o.id }) }],
    place: () => [!driving && cfg.mode !== 'brawl' && { label: 'Place', value: mapOf(cfg.map), list: Object.entries(MAPS).map(([k, m]) => ({ id: k, name: m.name.replace(' Loop', ''), pic: circuit(k) })), pick: (o) => change({ map: o.id, start: null, route: o.id }) },
      { label: 'Sky', value: cfg.time, list: Object.entries(TIMES).map(([k, t]) => ({ id: k, name: nice(t.name), pic: <Sky t={t} /> })), pick: (o) => change({ time: o.id, ownSky: true }) },
      { label: 'Weather', value: cfg.weather, list: Object.entries(WEATHER).map(([k, w]) => ({ id: k, name: nice(w.name), pic: <Rain wet={w.rain} /> })), pick: (o) => change({ weather: o.id, ownSky: true }) }].filter(Boolean),
    stats: () => [],
  }[tab]();
  const shots = rows.flatMap((r) => r.list).filter((o) => o.shot).map((o) => o.shot), sig = shots.map((s) => s.k).join('~');
  useEffect(() => {
    let gone = false, t = 0; const from = performance.now(), list = [...root.current.querySelectorAll('canvas[data-k]')], put2 = (cv, pic) => { const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); if (pic) c.drawImage(pic, 0, 0); cv.classList.toggle('on', !!pic); };
    for (const cv of list) put2(cv, shelf.get(cv.dataset.k)); const todo = list.filter((cv) => !shelf.has(cv.dataset.k)); if (!todo.length) return undefined; const later = (f, ms) => { t = setTimeout(f, ms); };
    import('./render/portrait.js').then(({ portrait }) => {
      const next = async () => {
        if (gone || !todo.length) return; const b = eng()?.booth, v = b?.v; if (!v || v.kind !== cfg.car || (!v.near && b.full && performance.now() - from < 6000)) { later(next, 160); return; } // the car is still on its way, or stands there in its far form
        const cv = todo.shift(), s = shots.find((q) => q.k === cv.dataset.k), pic = document.createElement('canvas'); pic.width = W; pic.height = H; if (!s) { later(next, 10); return; }
        try { await portrait(b.renderer, v, s.p, pic, s.how); } catch { later(next, 40); return; } if (v.near || !b.full) { shelf.set(s.k, pic); if (shelf.size > 90) shelf.delete(shelf.keys().next().value); } if (!gone) { for (const c of root.current?.querySelectorAll('canvas[data-k]') || []) if (c.dataset.k === s.k) put2(c, pic); later(next, 30); }
      }; later(next, 60);
    });
    return () => { gone = true; clearTimeout(t); };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps -- the names of the pictures say all of it
  useEffect(() => () => { import('./render/portrait.js').then((m) => setTimeout(m.forget, 400)); }, []);

  // the pad: Shell.jsx sends on what it hears
  now.current = { tabs, tab, rows, open, onClose, change, stats };
  useEffect(() => {
    const hear = ({ detail }) => { const q = now.current; if (detail === 'close') { q.onClose(); return; } if (detail === 'next' || detail === 'back') { const i = q.tabs.findIndex(([k]) => k === q.tab); setTab(q.tabs[(i + (detail === 'next' ? 1 : -1) + q.tabs.length) % q.tabs.length][0]); return; }
      const d = detail === 'down' ? 1 : -1; if (q.tab === 'stats') { q.change({ stats: q.stats === 'real' ? 'balanced' : 'real' }); return; } const r = q.rows.find((w) => w.list.length > 2) || q.rows[0], free = r?.list.filter(q.open); if (free?.length) r.pick(free[(Math.max(0, free.findIndex((o) => o.id === r.value)) + d + free.length) % free.length]); };
    window.addEventListener('rl-custom', hear); return () => window.removeEventListener('rl-custom', hear);
  }, []);
  const tabKey = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const i = tabs.findIndex(([k]) => k === tab), j = (i + d + tabs.length) % tabs.length; setTab(tabs[j][0]); nav.current.children[j].focus(); };
  const a = CARS[cfg.car].papers, b = REAL[cfg.car].papers;
  return (
    <section ref={root} className="rl-cu" role="dialog" aria-label="Customise" onPointerDownCapture={() => root.current.classList.remove('keys')} onKeyDownCapture={() => root.current.classList.add('keys')} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } }}>
      <style>{css}</style>
      <header><h2>Customise<small>{CARS[cfg.car].name}</small></h2><button type="button" className="rl-btn" disabled={!n} onClick={undo}>Undo</button><button type="button" className="rl-btn rl-cu__done" onClick={onClose}>Done</button></header>
      <nav ref={nav} role="tablist" aria-label="What to change" onKeyDown={tabKey}>{tabs.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={k === tab} tabIndex={k === tab ? 0 : -1} onClick={() => { setTab(k); sound(); }}><Icon d={I[k]} />{t}</button>)}</nav>
      <div className="rl-cu__body" role="tabpanel" aria-label={tabs.find(([k]) => k === tab)[1]}>
        {tab === 'plate' && <label className="rl-cu__text"><h3>Your own letters</h3><input type="text" value={text} maxLength={7} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="7 letters or figures" onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); }} onChange={(e) => change({ fit: { ...fit, plate: plateOf(e.target.value) } })} /></label>}
        {rows.map((r) => <Tiles key={r.label} label={r.label} list={r.list} value={r.value} onPick={r.pick} onTell={setTold} open={open} />)}
        {tab === 'seat' && <p className="rl-cu__note">You see them from the driver&apos;s seat: change the view while you drive.</p>}
        {tab === 'livery' && cfg.wrap && <p className="rl-cu__note">{WRAPS.find((w) => w.id === cfg.wrap)?.note}</p>}
        {tab === 'stats' && <>
          <div className="rl-cu__stats" role="radiogroup" aria-label="Stats">{Object.entries(STATS).map(([k, s]) => <button key={k} type="button" role="radio" aria-checked={stats === k} onClick={() => stats !== k && change({ stats: k })}><b>{s.name}</b><span>{s.line(bike ? 'bike' : 'car')}</span></button>)}</div>
          <table className="rl-cu__table"><thead><tr><th>{CARS[cfg.car].name}</th><th className={stats === 'balanced' ? 'on' : ''}>Balanced</th><th className={stats === 'real' ? 'on' : ''}>Real</th></tr></thead><tbody>{LINES(metric).map(([t, f]) => <tr key={t}><th>{t}</th><td className={stats === 'balanced' ? 'on' : ''}>{f(a)}</td><td className={stats === 'real' ? 'on' : ''}>{f(b)}</td></tr>)}</tbody></table>
          <p className="rl-cu__note">Your rivals drive by the same rule. Lap times, ghosts and records are kept apart for the two.</p>
        </>}
        <button type="button" className="rl-btn rl-cu__back" disabled={asBuilt} onClick={() => { const { stats: _, ...rest } = stock; change(driving ? rest : stock); }}>Back to default</button>
      </div>
      <p role="status" aria-live="polite">{told && <><b>{told.name}</b> is locked. {told.how} to open it.</>}</p>
    </section>
  );
}
