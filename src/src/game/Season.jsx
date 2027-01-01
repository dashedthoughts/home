// STREET FIGHT on the page: the season's part of the garage (levels, five roads, money, shop) and its part of the results (what the race paid and what it cost).
// The rules are in season.js, the figures in config.js. Shell.jsx mounts both and starts the race; here is also what it tells the engine.
import { useEffect, useState } from 'react';
import { createSeason, LEVELS } from './season.js';
import { SHOP, STAKES, TIMES } from './config.js';
import { mapOf } from './track/circuit.js';
import { routeArt } from './map.js';
import { RouteMap } from './Races.jsx';
import { getBestBy, setBestBy } from '../lib/store.js';
import LastRider, { lastRider } from './LastRider.jsx';
import { isLast, lastPatch } from './last.js';

let book = null;
/** the one season there is, read from the records the first time somebody asks */
export const season = () => (book ||= createSeason({ get: getBestBy, set: setBestBy }));
export const yen = (n) => `¥${Math.round(n).toLocaleString('en-GB')}`;
const NTH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th'], TRAFFIC = ['light traffic', 'more traffic', 'heavy traffic'];
const nth = (p) => NTH[p] || '';

/** the road these settings mean, or null for a single race. Nobody has to say: without a choice it is the next one that still counts, on the map you are on if there is one */
export function streetOf(c) {
  const Z = season(), s = c.street; if (s === null) return null; const level = s && Z.open(s.level) ? s.level : Z.last(), picked = s && typeof s === 'object' && Z.road(s.road, level); if (picked) return picked;
  const all = Z.roads.map((r) => Z.road(r.id, level)); return all.find((r) => r.map === mapOf(c.map) && !r.through) || all.find((r) => !r.through) || all[0];
}
/** what changes in the settings when you pick a road, or a single race (null) */
export function streetPatch(c, to = streetOf(c)) { if (!to) return { street: null, route: null }; return { street: { road: to.id, level: to.level }, map: to.map, route: to.route.id, ...(mapOf(c.map) === to.map ? {} : { start: null }), ...(c.street && c.street.road !== to.id ? { ownSky: false } : {}) }; }
/** what the engine is told on top of the settings: the sky, the riders and the kit of this road. Only while settings and road agree, so that it never lays one map and waits for another */
export function streetTold(c) { const r = c.mode === 'brawl' ? streetOf(c) : null; if (!r || r.map !== mapOf(c.map) || r.route.id !== c.route) return { fight: null }; const { difficulty, time, weather, fight } = season().start(r.id, r.level); return { difficulty, time, weather, fight }; }
/** the road in a line: how far, when, how busy */
export const roadLine = (r) => `${routeArt(r.route).km} km, ${TIMES[r.route.sky].name.toLowerCase()}${r.route.rain ? ' and rain' : ''}, ${TRAFFIC[r.level]}.`;
/** where you stand on it, for the big map */
export const standing = (r) => (r.place ? `Your best: ${nth(r.place)}${r.through ? '' : '. Third or better counts'}` : 'Not ridden yet');

/** after the race: the ledger, and the words over it */
export function bookIn(e) { const bill = season().settle(e); return bill && { ...bill, name: season().road(bill.road, bill.level).name, next: season().next(bill.road, bill.level), said: words(e, bill) }; }
function words(e, b) {
  const Z = season(), name = Z.road(b.road).name, left = Z.roads.filter((r) => !Z.road(r.id, b.level).through).length, togo = `${['', 'One road', 'Two roads', 'Three roads', 'Four roads'][left]} to go on this level.`, short = b.short > 0 ? ' You had less than the bill. They took what there was.' : '';
  if (e.reason === 'wreck') return { title: 'Wrecked', line: `The bike is in the workshop, and so is the bill.${short}` }; if (e.reason === 'busted') return { title: 'Busted', line: `They wrote you a ticket. Cash only.${short}` }; if (!b.place) return { title: 'Off the road', line: 'No flag, no purse.' };
  const title = b.place === 1 ? 'You won' : `${nth(b.place)} place`; if (b.finished) return { title, line: 'Fifteen roads, and you came through on all of them. Now somebody waits for you: the last rider.' }; if (b.opened) return { title, line: `That was the last road of level ${b.level + 1}. Level ${b.opened + 1} is open.` };
  if (!b.passed) return { title, line: Z.road(b.road, b.level).through ? 'You have done better here. The old place stands.' : `Only the first three count. ${name} is still to do.` }; return { title, line: left ? `${b.place === 1 ? `First home on ${name}` : `${name} counts`}. ${togo}` : `${name} again, and through again. This level is done.` };
}

const Lock = () => <svg viewBox="0 0 12 14" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2h1.5v7h-9V6zM4.6 6h2.8V4a1.4 1.4 0 0 0-2.8 0z" fillRule="evenodd" /></svg>;
/** the season in the garage. children = what a single race has instead: the maps. coat = the phones' button for paint, which shares a row with the line about the road. onPick(patch) = new settings, turned = something in the book has changed */
export default function Season({ cfg, onPick, turned, coat, eng, children }) {
  const [peek, setPeek] = useState(false), last = peek || isLast(cfg); // the tab of the last rider (LastRider.jsx): shut, it is only looked at
  const Z = season(), at = streetOf(cfg), [ask, setAsk] = useState(''), level = at ? at.level : -1, patch = streetPatch(cfg, at);
  useEffect(() => { if (at && (at.map !== mapOf(cfg.map) || at.route.id !== cfg.route || !cfg.street)) onPick(patch); }, [at?.route.id, cfg.map, cfg.route, !cfg.street]); // eslint-disable-line react-hooks/exhaustive-deps -- the settings came from somewhere else, an old save or another mode: put them on the road that is shown
  useEffect(() => { setAsk(''); }, [cfg.street]);
  const pick = (r) => onPick(streetPatch(cfg, r)), buy = (k) => { if (ask !== k) { setAsk(k); return; } if (Z.buy(k)) turned('buy'); setAsk(''); }; // the first press asks, the second pays
  const it = SHOP[ask], cost = ask && Z.price(ask), cash = Z.state.cash;
  return (
    <div className="rl-season">
      <div className="rl-seg rl-seg--wide" role="radiogroup" aria-label="Season or single race"><div>
        {Array.from({ length: LEVELS }, (_, l) => <button key={l} type="button" role="radio" aria-checked={!last && level === l} disabled={!Z.open(l)} title={Z.open(l) ? undefined : `First three on all five roads of level ${l} opens it`} onClick={() => { setPeek(false); pick(Z.road(at?.id || 0, l)); }}>Level {l + 1}{!Z.open(l) && <Lock />}</button>)}
        <button type="button" role="radio" className="rl-last__tab" aria-checked={last} onClick={() => { if (lastRider().open) onPick(lastPatch()); else setPeek(true); }}>Last{!lastRider().open && <Lock />}</button>
        <button type="button" role="radio" aria-checked={!last && !at} onClick={() => { setPeek(false); onPick(streetPatch(cfg, null)); }}>Single race</button></div></div>
      {last ? <LastRider cfg={cfg} eng={eng} /> : !at ? children : <>
        <div className="rl-roads" role="radiogroup" aria-label="Road">
          {Z.roads.map((q) => { const r = Z.road(q.id, level); return <button key={q.id} type="button" role="radio" aria-checked={r.id === at.id} className={r.through ? 'done' : ''} title={r.line} onClick={() => pick(r)}><RouteMap route={r.route} /><b>{r.name.split(' ')[0]}<span> {r.name.split(' ')[1]}</span></b><i>{r.place ? nth(r.place) : 'New'}</i></button>; })}
        </div>
        <div className="rl-shop">
          <p><span>Money</span><b>{yen(cash)}</b></p>
          {Object.entries(SHOP).map(([k, q]) => { const p = Z.price(k), kit = Z.kit(), have = q.weapon ? kit.weapon === k : !p, no = !have && (p > cash || (q.weapon && !!kit.weapon)); return (
            <button key={k} type="button" aria-pressed={ask === k} aria-disabled={have || no || undefined} className={`${have ? 'have' : ''} ${no ? 'no' : ''}`} onClick={() => { if (!have) buy(k); }}><span>{q.name}{!q.weapon && <em aria-label={`${kit[k]} of ${q.price.length}`}>{q.price.map((_, i) => <u key={i} className={i < kit[k] ? 'on' : ''} />)}</em>}</span><b>{have ? (q.weapon ? 'Ready' : 'Fitted') : ask === k && !no ? 'Buy' : yen(p)}</b></button>); })}
        </div>
        <div className="rl-pair">{coat}<p className="rl-mode" role="status">{it ? (!cost ? `${it.name}: you have it.` : cost > cash ? `${it.name}, ${yen(cost)}. You are ${yen(cost - cash)} short.` : `${it.name}, ${yen(cost)}. ${it.note}. Press again to buy.`) : Z.finished ? <>All fifteen roads are yours. <button type="button" className="rl-anew" onClick={() => { Z.anew(); turned('anew'); onPick(streetPatch(cfg, Z.road(0, 0))); }}>Start a new season</button></> : <>{roadLine(at)} <span>First pays {yen(STAKES.purse[0] * STAKES.times[level])}. </span><span>The first three go on.</span></>}</p></div>
      </>}
    </div>
  );
}

/** the results: what it paid and what it cost, line by line */
export function Bill({ b }) {
  const rows = [b.place > 0 && [`Purse, ${nth(b.place)} place`, b.purse], b.bonus > 0 && [b.downs ? `Knock downs, ${b.downs}` : 'Knock downs', b.bonus], b.fine > 0 && ['Fine', -b.fine], b.repair > 0 && ['Repairs', -b.repair]].filter(Boolean);
  return <dl className="rl-bill">{rows.map(([t, v]) => <div key={t} className={v < 0 ? 'out' : ''}><dt>{t}</dt><dd>{v < 0 ? `−${yen(-v)}` : `+${yen(v)}`}</dd></div>)}<div className="sum"><dt>You have</dt><dd>{yen(b.total)}</dd></div></dl>;
}
