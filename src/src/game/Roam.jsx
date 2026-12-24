// Free drive, the parts a player sees: the small map that turns with the car, the map of everything, the garage stop, the photo screen,
// and what is remembered between visits. Shell.jsx puts them on the page. What there is to do is decided in roam.js.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MAPS, paths } from './track/circuit.js';
import { art, routeArt, sheet, along, nearest, placeOn, driven, share, spot, cellOf } from './map.js';
import { PoliceMap } from './PoliceHud.jsx';
import { goals, paintOf } from './goals.js';
import { ROUTES } from './track/routes.js';
import { about, Ends } from './Races.jsx';
import { ROAM } from './story.js';
import { placeWord } from './radio.js';
import { getBestBy, setBestBy } from '../lib/store.js';

const RAD = 57.2958, title = (n) => n.toLowerCase().replace(/(^| )\w/g, (c) => c.toUpperCase());
export const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
export const placeName = (id) => MAPS[id].name.replace(/ (Night )?Loop$/, '');
/** a district as people say it: Daikoku PA, not Daikoku Pa */
export const district = (n) => placeWord(n).replace(/^the /, 'The ');
const speed = (v, metric) => `${Math.round(v * 3.6 * (metric ? 1 : 0.6214))} ${metric ? 'km/h' : 'mph'}`;
const GLYPH = { drift: 'M-8 7C-8-1-1-3 1-6M-1 8C-1 2 5 1 7-3M4-5l4 1-1 4', camera: 'M-8 5A9 9 0 1 1 8 5M0 3L5-3', garage: 'M-8 7V-2L0-7l8 5V7M-4 7V1H4V7', file: 'M-7-5H7V5H-7ZM-7-5L0 1L7-5', photo: 'M-8-3H-4L-2-6H2L4-3H8V7H-8ZM0-1a3 3 0 1 0 .1 0', race: 'M-7 8V-7H7V8M-7-2H7M-3.5-7V-2M0-7V-2M3.5-7V-2', safe: 'M-9 1L0-7L9 1M0 3a2 2 0 1 0 .1 0' };
export const Mark = ({ kind, at, r = 1, ...p }) => <g className={`rl-mark rl-mark--${kind}`} transform={`translate(${at[0].toFixed(0)} ${at[1].toFixed(0)}) scale(${r})`} {...p}><circle r="15" /><path d={GLYPH[kind]} /></g>;

const Glyph = ({ kind }) => <svg className={`rl-map rl-mark rl-mark--${kind}`} viewBox="-17 -17 34 34" aria-hidden="true"><circle r="15" /><path d={GLYPH[kind]} /></svg>;

// ---------------------------------------------------------------- what is remembered
// { zones, cams, wins, runs, duels: records by id · races: the gates found, by race · files: { map: [numbers] } · seen: { map: [cells] } }
// real = kept since the cars have real figures. What was found before that stays found, but its speeds and scores are nobody's to beat now
export const memory = () => { const M = { zones: {}, cams: {}, wins: {}, runs: {}, duels: {}, races: {}, files: {}, seen: {}, ...(getBestBy('rl:roam') || {}) }; if (!M.real) { for (const k of ['zones', 'cams', 'runs']) M[k] = Object.fromEntries(Object.keys(M[k]).map((id) => [id, BEFORE])); for (const id of Object.keys(M.duels)) M.duels[id] = { ...M.duels[id], t: 0 }; M.real = 1; } return M; };
const BEFORE = 0.01;
/** keeps a drive as it goes along. note(tick) every tick (true when it has just written a few more roads down), save() when something is worth keeping */
export function createDiary() {
  let M = memory(), seen = {}, last = -1, dirty = false;
  const setOf = (id) => (seen[id] ||= new Set(M.seen[id] || []));
  return {
    get: () => M,
    open() { M = memory(); seen = {}; last = -1; return M; },
    note(t) { const p = paths[t.pi]; if (!p || t.next) return; const k = cellOf(t.pi, p.twin ? p.L - t.s : t.s), id = `${t.map}${k}`; if (id === last) return; last = id; const S = setOf(t.map); if (!S.has(k)) { S.add(k); dirty = true; if (S.size % 5 === 0 || share(t.map, [...S]) >= 1) { this.save(); return true; } } },
    save(S, map) { if (S?.marks) { M = { ...M, zones: { ...S.marks.zones }, cams: { ...S.marks.cams }, wins: { ...S.marks.wins }, runs: { ...S.marks.runs }, duels: { ...S.marks.duels }, races: { ...M.races, ...S.marks.races }, files: { ...M.files, [map]: [...new Set([...(M.files[map] || []), ...S.found])] } }; dirty = true; } if (!dirty) return; for (const id in seen) M.seen = { ...M.seen, [id]: [...seen[id]] }; setBestBy('rl:roam', M); dirty = false; },
    cells: (id) => [...setOf(id)],
  };
}

// ---------------------------------------------------------------- the small map: the car stays put, the city turns
export const MiniMap = forwardRef(function MiniMap({ map, touch }, ref) {
  const A = art(map), SPOTS = useMemo(() => [...A.SPOTS, ...A.RACES], [A]), el = useRef({}), was = useRef({ a: null }), cops = useRef(null), r = (k) => (n) => { el.current[k] = n; };
  useEffect(() => { was.current.jump = 2; was.current.f = null; }, [map]);
  useImperativeHandle(ref, () => ({
    tick(t) {
      const e = el.current, w = was.current; if (!e.world || t.map !== map) return; // between two maps for a moment
      cops.current?.tick(t); const p = spot(t.pi, t.s, t.x), h = p[2] * RAD; if (w.a == null) w.a = h; w.a += ((h - w.a + 540) % 360 + 360) % 360 - 180; // the short way round, so it never spins
      e.world.style.transition = w.jump > 0 ? 'none' : ''; if (w.jump > 0) w.jump--;
      e.world.style.transform = `rotate(${(-w.a).toFixed(2)}deg) translate(${(-p[0]).toFixed(1)}px, ${(-p[1]).toFixed(1)}px)`;
      const den = t.police?.heat > 0 && t.police.den; SPOTS.forEach((s, i) => { const n = e[`s${i}`], far = Math.hypot(s.at[0] - p[0], s.at[1] - p[1]), way = den && s.kind === 'safe' && s.id === den.id, near = far < 460 || way, k = way && far > 225 ? 225 / far : 1; /* the way to a safe house stays on the edge of the glass */ if (w[`s${i}`] !== near) { w[`s${i}`] = near; n.style.display = near ? '' : 'none'; } if (near) n.setAttribute('transform', `translate(${(p[0] + (s.at[0] - p[0]) * k).toFixed(0)} ${(p[1] + (s.at[1] - p[1]) * k).toFixed(0)}) rotate(${w.a.toFixed(0)}) scale(${way ? 2.6 : 2})`); });
      const k = t.rivals[0], q = k && spot(0, k.s, k.x); e.rival.style.display = k ? '' : 'none'; if (k) { e.rival.setAttribute('cx', q[0].toFixed(0)); e.rival.setAttribute('cy', q[1].toFixed(0)); }
      if (w.f !== t.files) { w.f = t.files; A.FILES.forEach((_, i) => { e[`f${i}`].style.display = t.found.includes(i) ? 'none' : ''; }); }
    },
  }), [map, A, SPOTS]);
  return (
    <svg className={`rl-map rl-mini ${touch ? 'rl-mini--touch' : ''}`} viewBox="-300 -390 600 600" role="img" aria-label="Map of the road around you">
      <g ref={r('world')} className="rl-mini__world">
        <path className="rl-map__case" d={A.LOOP} />{A.CUTS.map((c) => <path key={c.id} className="rl-map__case" d={c.d} />)}{A.LINKS.map((l) => <path key={l.id} className="rl-map__case" d={l.all} />)}
        {A.LINKS.map((l) => <path key={l.id} className="rl-map__link" d={l.all} />)}{A.CUTS.map((c) => <path key={c.id} className="rl-map__cut" d={c.d} />)}<path className="rl-map__line" d={A.LOOP} />
        {A.FILES.map((p, i) => <rect key={i} ref={r(`f${i}`)} className="rl-map__file" x={p[0] - 17} y={p[1] - 13} width="34" height="26" />)}
        {SPOTS.map((s, i) => <g key={s.kind + s.id} ref={r(`s${i}`)} className={`rl-mark rl-mark--${s.kind}`} style={{ display: 'none' }}><circle r="15" /><path d={GLYPH[s.kind]} /></g>)}
        <circle ref={r('rival')} className="rl-map__rival" r="19" style={{ display: 'none' }} />
        <PoliceMap ref={cops} />
      </g>
      <path className="rl-map__me" d="M0 -30L21 24L0 12L-21 24Z" />
    </svg>
  );
});

// ---------------------------------------------------------------- the map of everything
const shapeOf = () => { const w = window.innerWidth, h = window.innerHeight; return w < h * 0.9 ? 'tall' : h < 560 && w > h * 1.4 ? 'row' : 'wide'; };
/** just before a mark, for a car facing that way */
const before = (map, m, flip) => { const L = art(map).L, s = flip ? m.s[1] + 90 : m.s[0] - 90; return ((s % L) + L) % L; };
/** you = { map, pi, s, x, link: { road, u } | null } where the car is, or null · pick = { map, s, flip } chosen start · onGo(pick) · onRace(id, map) starts a race at once.
 *  duel = the head to head you are in, or null: its route is drawn over everything else.
 *  Roads are faint until you have driven them. A race is on the map once you have been near its gate */
export function WorldMap({ you, duel, pick: first, diary, files, metric, go, onGo, onRace, onClose }) {
  const [shape, setShape] = useState(shapeOf), [k, setK] = useState(6), [pick, setPick] = useState(first), [mark, setMark] = useState(null), svg = useRef(null), btn = useRef(null);
  const W = useMemo(() => sheet(shape), [shape]), M = diary.get();
  useLayoutEffect(() => { const f = () => { const b = svg.current?.getBoundingClientRect(); if (b?.width) setK(Math.max(W.SIZE[0] / b.width, W.SIZE[1] / b.height)); }, o = new ResizeObserver(f); f(); o.observe(svg.current); return () => o.disconnect(); }, [W]); // k = metres of road to a pixel: words and marks keep their size on every screen
  useEffect(() => { const f = () => setShape(shapeOf()); window.addEventListener('resize', f); btn.current?.focus({ preventScroll: true }); return () => window.removeEventListener('resize', f); }, []);
  const roads = useMemo(() => Object.fromEntries(Object.keys(MAPS).map((id) => [id, driven(id, diary.cells(id))])), [diary]);
  const P = pick && placeOn(pick.map, pick.s);
  const onMap = (id) => [...art(id).SPOTS, ...art(id).RACES.filter((r) => M.races[r.id])];
  const choose = (e) => {
    const g = svg.current, m = g.getScreenCTM(); if (!m) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); let best = null, hit = null;
    for (const id in MAPS) for (const m of onMap(id)) { const d = Math.hypot(m.at[0] + W.at[id][0] - q.x, m.at[1] + W.at[id][1] - q.y); if (d < 22 * k && !(hit?.d < d)) hit = { d, m, id }; } // a thumb is 40 px wide
    if (hit) { setMark({ ...hit.m, map: hit.id }); setPick((p) => { const flip = hit.m.back ?? !!p?.flip; return { map: hit.id, s: before(hit.id, hit.m, flip), flip }; }); return; }
    for (const id in MAPS) { const n = nearest(id, q.x - W.at[id][0], q.y - W.at[id][1]); if (!best || n.off < best.off) best = { ...n, map: id }; }
    if (best && best.off < 420) { setMark(null); setPick((p) => ({ map: best.map, s: best.s, flip: !!p?.flip })); }
  };
  const key = (e) => {
    const step = { ArrowRight: 100, ArrowUp: 100, ArrowLeft: -100, ArrowDown: -100 }[e.key]; if (!step) return; e.preventDefault(); e.stopPropagation();
    setMark(null); setPick((p) => { const q = p || { map: Object.keys(MAPS)[0], s: 0, flip: false }, L = art(q.map).L; return { ...q, s: (q.s + step + L) % L }; });
  };
  let me = null; if (you) { if (you.link) { const r = W.ROADS.find((k) => k.road === you.link.road); if (r) { const on = r.from === you.map, c = along(r.line, on ? you.link.u : 1 - you.link.u); me = [c[0], c[1], c[2] + (on === !!you.link.back ? Math.PI : 0)]; } } if (!me) { const q = spot(you.pi, you.s, you.x); me = [q[0] + W.at[you.map][0], q[1] + W.at[you.map][1], q[2]]; } }
  const best = mark && (mark.kind === 'drift' ? (M.zones[mark.id] > 1 ? fill(ROAM.old, { n: M.zones[mark.id].toLocaleString('en-GB') }) : ROAM.none) : mark.kind === 'camera' ? (M.cams[mark.id] > 1 ? fill(ROAM.old, { n: speed(M.cams[mark.id], metric) }) : ROAM.none) : '');
  const race = mark?.kind === 'race' ? ROUTES.find((q) => q.id === mark.id) : null;
  const all = goals(M, files), list = [{ id: 'races', kind: 'race', name: 'Races found', n: ROUTES.filter((q) => M.races[q.id]).length, of: ROUTES.length }, ...all.filter((g) => g.id !== 'roads')].map((g) => ({ ...g, done: g.n >= g.of })), road = all.find((g) => g.id === 'roads'), roadPaint = paintOf('roads'), r = Math.max(3.6, (10 * k) / 15), big = Math.max(118, 15 * k);
  return (
    <div className="rl-world" role="dialog" aria-modal="true" aria-label="Map">
      <header><h2>Map</h2><p className={road.done ? 'done' : ''} title={roadPaint && `Pays the ${roadPaint.name} paint. ${roadPaint.how}`}><b>{road.n} of {road.of}</b> roads driven</p><button type="button" className="rl-x" aria-label="Close the map" onClick={onClose}>×</button></header>
      <svg ref={svg} className="rl-map rl-sheet" viewBox={W.VIEW} preserveAspectRatio="xMidYMid meet" tabIndex={0} role="application" aria-label="All the roads. Click one to choose where to start, or use the arrow keys" onClick={choose} onKeyDown={key}>
        {W.ROADS.map((r) => <path key={r.id} className="rl-map__tunnel" d={r.d} />)}
        {Object.keys(MAPS).map((id) => { const A = art(id), [x, z] = W.at[id], found = M.files[id] || []; return (
          <g key={id} transform={`translate(${x.toFixed(0)} ${z.toFixed(0)})`}>
            <path className="rl-map__case" d={A.LOOP} />{A.LINKS.map((l) => <path key={l.id} className="rl-map__link" d={l.d} />)}{A.CUTS.map((c) => <path key={c.id} className="rl-map__cut" d={c.d} />)}
            <path className="rl-map__line" d={A.LOOP} /><path className="rl-map__seen" d={roads[id] || 'M0 0'} />
            {A.FILES.map((p, i) => (duel || found.includes(i) ? null : <rect key={i} className="rl-map__file" x={p[0] - 9 * r} y={p[1] - 7 * r} width={18 * r} height={14 * r} />))}
            {race?.map === id && <path className="rl-map__race" d={routeArt(race).d} />}
            {duel?.map === id && <g className="rl-map__duel"><path d={routeArt(duel).d} /></g>}
            {onMap(id).filter(() => !duel).map((s) => <Mark key={s.kind + s.id} kind={s.kind} at={s.at} r={r} />)}
          </g>); })}
        {Object.keys(MAPS).map((id) => <text key={id} className="rl-sheet__name" x={W.NAMES[id][0]} y={W.NAMES[id][1]} textAnchor="middle" style={{ fontSize: big }}>{placeName(id)}</text>)}
        {P && <g className="rl-pin" transform={`translate(${(P.x + W.at[pick.map][0]).toFixed(0)} ${(P.z + W.at[pick.map][1]).toFixed(0)}) rotate(${(P.h * RAD + (pick.flip ? 180 : 0)).toFixed(0)})`}><g transform={`scale(${Math.max(1, k / 6).toFixed(2)})`}><circle r="70" /><path d="M0 -150L62 -60H-62Z" /></g></g>}
        {duel && <g transform={`translate(${W.at[duel.map][0].toFixed(0)} ${W.at[duel.map][1].toFixed(0)})`}><Ends route={duel} k={Math.max(1, k / 6) * 1.1} /></g>}
        {me && <path className="rl-map__me" d="M0 -100L70 78L0 40L-70 78Z" transform={`translate(${me[0].toFixed(0)} ${me[1].toFixed(0)}) rotate(${(me[2] * RAD).toFixed(0)}) scale(${Math.max(1, k / 6).toFixed(2)})`} />}
      </svg>
      <ul className="rl-key">
        {list.map((g) => { const P = g.lock && paintOf(g.lock); return <li key={g.id} className={g.done ? 'done' : ''} title={P && `${g.done ? 'You have' : 'Pays'} the ${P.name} paint. ${P.how}`}>{g.kind ? <Glyph kind={g.kind} /> : null}<span>{g.name} <b>{g.n}/{g.of}</b></span>{P && <i style={{ '--a': P.body, '--b': P.stripe }} aria-label={`${P.name} paint`} />}</li>; })}
        <li><Glyph kind="garage" /><span>Garage</span></li><li><Glyph kind="photo" /><span>Lookout</span></li>
      </ul>
      <footer>
        <p role="status">{race ? <><b>{race.name}</b><span>{about(race)}</span></> : mark ? <><b>{title(mark.name)}</b><span>{ROAM.kinds[mark.kind]}{best ? `. ${best}` : ''}</span></> : duel && !pick ? <><b>{duel.name}</b><span>{about(duel)}</span></> : P ? <><b>{district(P.name)}</b><span>{placeName(pick.map)}</span></> : <><b>Pick a road</b><span>Start anywhere, facing either way</span></>}</p>
        <button type="button" className="rl-btn" disabled={!pick} onClick={() => setPick((p) => ({ ...p, flip: !p.flip, ...(mark ? { s: before(mark.map, mark, !p.flip) } : {}) }))}>Face the other way</button>
        <button ref={btn} type="button" className={`rl-btn ${race ? '' : 'rl-btn--go'}`} disabled={!pick} onClick={() => onGo(pick)}>{go}</button>
        {race && <button type="button" className="rl-btn rl-btn--go" onClick={() => onRace(race.id, race.map)}>Race it</button>}
      </footer>
    </div>
  );
}
/** a start in the engine's terms: s counted the way the car faces */
export const startOf = (p) => (p ? { map: p.map, s: p.flip ? art(p.map).L - p.s : p.s, flip: !!p.flip } : null);
export const pickOf = (st) => (st && MAPS[st.map] ? { map: st.map, s: st.flip ? art(st.map).L - st.s : st.s, flip: !!st.flip } : null);

// ---------------------------------------------------------------- the lookout: walk round the car and take a picture
export function Photo({ engine, onClose }) {
  const v = useRef({ az: 2.5, el: 0.12, dist: 8 }), drag = useRef(new Map()), [got, setGot] = useState(false), btn = useRef(null);
  const look = useCallback(() => { const p = v.current; p.el = Math.min(1.1, Math.max(-0.02, p.el)); p.dist = Math.min(22, Math.max(4, p.dist)); engine()?.photo(p); }, [engine]);
  const save = useCallback(async () => { const b = await engine()?.picture(); if (!b) return; const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = `redline-${Date.now()}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); setGot(true); setTimeout(() => setGot(false), 1600); }, [engine]);
  useEffect(() => {
    look(); btn.current?.focus({ preventScroll: true });
    const k = (e) => { const p = v.current, s = { ArrowLeft: ['az', -0.08], ArrowRight: ['az', 0.08], ArrowUp: ['el', 0.05], ArrowDown: ['el', -0.05], '+': ['dist', -0.6], '=': ['dist', -0.6], '-': ['dist', 0.6] }[e.key]; if (s) { p[s[0]] += s[1]; look(); e.preventDefault(); } };
    window.addEventListener('keydown', k); return () => { window.removeEventListener('keydown', k); engine()?.photo(null); };
  }, [engine, look]);
  const move = (e) => { const D = drag.current, was = D.get(e.pointerId); if (!was) return; const p = v.current, other = [...D].find(([id]) => id !== e.pointerId)?.[1]; if (other) { const a = Math.hypot(was.x - other.x, was.y - other.y), b = Math.hypot(e.clientX - other.x, e.clientY - other.y); p.dist *= a / Math.max(20, b); } else { p.az -= (e.clientX - was.x) * 0.006; p.el += (e.clientY - was.y) * 0.004; } D.set(e.pointerId, { x: e.clientX, y: e.clientY }); look(); };
  const off = (e) => drag.current.delete(e.pointerId);
  return (
    <div className="rl-photo" role="dialog" aria-modal="true" aria-label="Photo">
      <div className="rl-photo__pad" onPointerDown={(e) => { drag.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); e.currentTarget.setPointerCapture?.(e.pointerId); }} onPointerMove={move} onPointerUp={off} onPointerCancel={off} onWheel={(e) => { v.current.dist *= e.deltaY > 0 ? 1.08 : 0.93; look(); }} />
      <footer><p>{got ? 'Saved' : 'Drag to look around. Scroll or pinch to move closer'}</p><button ref={btn} type="button" className="rl-btn rl-btn--go" onClick={save}>Save photo</button><button type="button" className="rl-btn" onClick={onClose}>Drive on</button></footer>
    </div>
  );
}

// ---------------------------------------------------------------- what happens on the road, as one line each
export function roamNews(e, say, { metric, chased }) {
  const n = (v) => Math.round(v).toLocaleString('en-GB');
  switch (e.type) {
    case 'heading': { const o = { name: title(e.name), road: title(e.road) }, L = ROAM.heading[1]; say(fill(ROAM.heading[0], o), fill(chased ? ROAM.chased : L[(Math.random() * L.length) | 0], o), '', 3600); break; }
    case 'arrive': break;
    case 'out': { const R = e.run, o = R && { v: speed(R.V, metric), n: speed(R.old, metric) }; say(fill(ROAM.arrive[0], { name: title(e.name) }), !R ? ROAM.arrive[1] : fill(R.best ? (R.old > 1 ? ROAM.run.best : ROAM.run.first) : ROAM.run.was, o), R?.best ? 'good' : '', 3200); break; }
    case 'zone': say(fill(ROAM.zone, { n: n(e.pts) }), e.best ? `${title(e.name)}. ${ROAM.best}` : `${title(e.name)}. ${fill(ROAM.old, { n: n(e.old) })}`, e.best ? 'good' : '', 2200); break;
    case 'camera': say(fill(ROAM.camera, { v: speed(e.V, metric) }), e.best ? `${title(e.name)}. ${ROAM.best}` : `${title(e.name)}. ${fill(ROAM.old, { n: speed(e.old, metric) })}`, e.best ? 'good' : '', 1900); break;
    default:
  }
}
