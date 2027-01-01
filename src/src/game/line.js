// The other world of the lobby (the switch in the upper right corner): what of it is kept, and what the game drives with while it is on. No drawing in here.
// What you had picked in the ordinary garage is never written over: `lined` lays this over a copy of it, and `merge` keeps whatever is changed meanwhile out of it.
import { settingsFor, LIGHTS } from './light.js';

/** the six colours, in the order of the line. id = the rider whose light it is (light.js) */
export const COLOURS = [['ice', 'Ice', '#8ff2ff'], ['red', 'Red', '#ff1c22'], ['amber', 'Amber', '#ffae00'], ['blue', 'Blue', '#2250ff'], ['green', 'Green', '#1aff1a'], ['rose', 'Rose', '#ff3dc8']].map(([id, name, hex]) => ({ id, name, hex }));
/** the machine that comes out when both races are won: a seventh to choose, and the only one without a colour. light.js knows it by the same id */
export const WHITE = { id: 'white', name: 'White', hex: '#f2f6fa' };
/** one of the seven by its id */
export const colourOf = (id) => (id === WHITE.id ? WHITE : COLOURS.find((c) => c.id === id));
export const PLACES = [{ id: 'field', route: 'light-field', name: 'VEKTOR FIELD', about: 'Two laps, 3:10' }, { id: 'tokyo', route: 'light-tokyo', name: 'Tokyo', about: 'One lap, 2:30' }];
/** their own world is open. false: only Tokyo */
export const FIELD = true;
export const places = (field = FIELD) => PLACES.filter((p) => p.id !== 'field' || field);
/** the three ways to ride them (hard.js). hard: what is kept, and what the settings say (light.js, settingsFor) */
export const RULES = [{ hard: false, name: 'Open Light', about: 'The trails are only light. Just ride.' }, { hard: 'glitch', name: 'Glitch', about: "The trails are solid. Don't get boxed in." }, { hard: true, name: 'Hard Light', about: "Touch a trail and you're gone. Three lives." }];
/** what the rider wears. Plain names; the shapes belong to render/bikes. `offer` is how they say which of them there are: a row with nothing to choose from is not shown */
export const LOOKS = { suit: ['full', 'blade', 'line', 'shadow'], helmet: ['visor', 'blade', 'drop'], rider: ['man', 'woman'] };
const have = { suit: [], helmet: [], rider: [] }; export const offer = (kind, ids) => { have[kind] = LOOKS[kind].filter((k) => ids.includes(k)); };
export const offered = (kind, all = false) => (all ? LOOKS[kind] : have[kind].length > 1 ? have[kind] : []);

export const FRESH = { on: false, colour: 0, place: 'field', music: true, v: 4, white: false, hard: 'glitch', suit: 'full', helmet: 'visor', rider: 'man', used: false }; // music: throwing the switch is asking for its songs, whatever the radio of the ordinary garage does; only a press on pause in there makes it quiet, and stays. v: before 2 a silence could have come from the garage, so it does not count; before 3 the helmet is one of the two that are gone; before 4 there was no Glitch, and nobody can have chosen against it. used: the switch has been thrown once
const one = (v, l) => (l.includes(v) ? v : l[0]);
/** whatever storage says, made whole again */
export const cleanLine = (l) => { const q = { ...FRESH, ...(l && typeof l === 'object' ? l : null) }; return { on: q.on === true, colour: Number.isInteger(q.colour) && COLOURS[q.colour] ? q.colour : 0, place: places().some((p) => p.id === q.place) ? q.place : places()[0].id, music: !(l?.v >= 2 && q.music === false), v: 4, white: q.white === true, hard: q.hard === true || (l?.v >= 4 && q.hard === false ? false : 'glitch'), suit: one(q.suit, LOOKS.suit), helmet: l?.v >= 3 ? one(q.helmet, LOOKS.helmet) : FRESH.helmet, rider: one(q.rider, LOOKS.rider), used: q.used === true }; };

const laid = (l) => ({ ...settingsFor(PLACES.find((p) => p.id === l.place).route, l.white ? WHITE.id : COLOURS[l.colour].id, l.hard), start: null, livery: 0, painted: false, wrap: '', stats: 'balanced', police: false, three: false, radio: 'songs', artist: 'line', shuffle: false, music: l.music !== false, look: { suit: l.suit, helmet: l.helmet, rider: l.rider } });
/** the settings the game drives with. Off: the very same object, untouched */
export const lined = (kept) => (kept.line?.on ? { ...kept, ...laid(kept.line) } : kept);
const OURS = [...Object.keys(laid(FRESH)), 'route', 'fit', 'tune', 'ownSky'].filter((k) => k !== 'music');
/** a change of the settings. In that world nothing it has laid over goes into what is kept; the music is its own */
export function merge(kept, patch) { if (!kept.line?.on || patch.line) return { ...kept, ...patch }; const p = { ...patch }; for (const k of OURS) delete p[k]; if ('music' in p) { p.line = { ...kept.line, music: p.music }; delete p.music; } return { ...kept, ...p }; }
/** the switch thrown */
export const thrown = (kept) => { const l = cleanLine(kept.line); return { ...kept, line: { ...l, on: !l.on, used: true } }; };

/** the races that are won, one for each place: kept for good */
export const WON = 'light.wins', wins = (kept) => LIGHTS.map((r) => !!(kept && kept[r.id])), win = (kept, id, hard = false) => (LIGHTS.some((r) => r.id === id) ? { ...(kept || {}), [id]: 1, ...(hard ? { hard: { ...kept?.hard, [id]: 1 } } : null) } : kept || {}); // hard: the same, and it was in hard light
/** both of them, and the moment under the cover has not been seen: it is due, once */
export const due = (kept) => wins(kept).every(Boolean) && !kept.seen;

/** what comes when the switch is thrown, milliseconds after it, by the clock of the picture (render/field/switch.js). in: the dark room, the four that are drawn as lines, everything full. out: the city, everything back */
export const IN = [500, 1000, 1125, 1250, 1375, 2000], OUT = [500, 750, 1200];
export const stageOf = (t, way) => (way > 0 ? IN : OUT).filter((x) => t >= x).length;

// ---- the race itself, in numbers for whoever writes them down (LineRace.jsx). S = the state of the race (sim.js), S.light and what is in it: light-race.js
/** the six in the order they ride in, by their colours. Once somebody is home, it is the order they came in */
export function runningOrder(S, mine) { const you = { id: mine, d: S.d, home: S.done ? S.raceT : 0 }, L = S.rivals.map((r, i) => ({ id: S.light?.others[i]?.id || r.id, d: r.d, home: r.home || 0 })); return [you, ...L].sort((a, b) => (a.home && b.home ? a.home - b.home : a.home ? -1 : b.home ? 1 : b.d - a.d)).map((q) => q.id); }
/** 'Lap 1 of 2' where there is more than one, else how far it still is */
export function togo(S, metric = true) { if (S.laps > 1) return `Lap ${Math.max(1, Math.min(S.lap || 1, S.laps))} of ${S.laps}`; const m = Math.max(0, (S.end || 0) - S.d); if (metric) return m > 950 ? `${(m / 1000).toFixed(1)} km to go` : `${Math.ceil(m / 50) * 50} m to go`; const mi = m / 1609.344; return mi > 0.19 ? `${mi.toFixed(1)} mi to go` : `${Math.ceil((m * 1.0936) / 50) * 50} yd to go`; }
/** the table at the flag (standings of sim.js) as the card wants it */
export function placed(e, mine) { const T = e.standings || [], id = (s) => (s.you ? mine : COLOURS.find((c) => c.id === s.name.toLowerCase())?.id), order = T.map(id).filter(Boolean), out = e.reason === 'out'; if (out && order.includes(mine)) order.push(...order.splice(order.indexOf(mine), 1)); /* whoever has no life left is behind them all */ return { pos: e.pos, time: e.time, order, out, cuts: e.pos === 1 ? e.cuts || 0 : 0, gap: e.pos > 1 && T[0]?.home ? Math.max(0.01, e.time - T[0].home) : 0 }; }
/** what the picture wants to know of it: Tokyo is won, the field is won, what stood under the cloth has come out, and it is the one in front (render/field/room.js) */
export const undercloth = (kept, l) => [...wins(kept), !!kept?.seen, !!kept?.seen && !!l?.white];
