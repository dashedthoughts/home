// The songs: real records, played by YouTube's own player from the uploads of the artists and their labels. Nothing is copied or stored here, and
// nothing is fetched from YouTube before somebody wants music. The owner wants a slit and no picture (23 Dec 2026), and to be able to press Skip on an advert
// (29 Dec): so the real player comes out while an advert runs, while YouTube keeps us waiting, or when somebody asks for it (Tube.jsx). Adverts are never stopped, muted or passed over here.
// Asked of YouTube one by one, 23 and 27 Dec 2026, on the live address: these play on other people's pages. Most Tame Impala uploads, and Nightcall,
// refuse (error 150): their label allows them on YouTube only. So do Metro Boomin's Creepin', Too Many Nights, Around Me, Trance and, by now, Self Love. The three with Tame Impala
// below are a remix on the band's own channel and two songs made with friends whose labels do allow it.
// Those of 30 Dec 2026 (playlists, and more of each artist) were found as uploads of the artist, the label or YouTube's own "Topic" channels. Tried one by one in the small player on 30 and 31 Dec (tools/review/together/songs-checked.json): they play, or an advert came first, so the upload is allowed. One Dance, Gold, Los Angeles and Resonance have no official upload that plays here.
import { PLAYLISTS } from './tunes.js';
export { PLAYLISTS };
/** whom you can ask for. a = the artist's mark in the table below */
export const ARTISTS = [{ id: 'metro', name: 'Metro Boomin' }, { id: 'fred', name: 'Fred again..' }, { id: 'kavinsky', name: 'Kavinsky' }, { id: 'tame', name: 'Tame Impala' }, { id: 'metallica', name: 'Metallica' }];
/** everybody and everything one can ask for, in the order J goes through */
export const LISTS = [...ARTISTS, ...PLAYLISTS];
// every song once: its address, its name, who made it, a = whose sleeve it stands in, in = the playlists it is in
const TABLE = [
  { v: 'BZlgYDu1PTs', a: 'metro', name: 'Superhero', by: 'Metro Boomin, Future and Chris Brown' },
  { v: '8fK1kA9Q-3Y', a: 'metro', name: 'Space Cadet', by: 'Metro Boomin and Gunna' },
  { v: '48LvZVrlY9A', a: 'metro', name: '10 Freaky Girls', by: 'Metro Boomin and 21 Savage' },
  { v: 'N9bKBAA22Go', a: 'metro', name: 'Like That', by: 'Future, Metro Boomin and Kendrick Lamar' },
  { v: '7aUZtDaxS60', a: 'metro', name: 'Am I Dreaming', by: 'Metro Boomin, A$AP Rocky and Roisee' },
  { v: 'ThRbi74tkLw', a: 'metro', name: 'Overdue', by: 'Metro Boomin and Travis Scott' },
  { v: 'ksv8ChFiiPY', a: 'metro', name: 'Umbrella', by: 'Metro Boomin, 21 Savage and Young Nudy' },
  { v: 'WSHhp-VXTZs', a: 'metro', name: 'No Complaints', by: 'Metro Boomin, Offset and Drake' },
  { v: '_mSYQ1kadYg', a: 'metro', name: 'We Still Don\'t Trust You', by: 'Future, Metro Boomin and The Weeknd' },
  { v: 'iWDxMpLvaUE', a: 'metro', name: 'Calling', by: 'Metro Boomin, Swae Lee, NAV and A Boogie' },

  { v: '08C987fQEKU', a: 'fred', name: 'Victory Lap', by: 'Fred again.. x Skepta x PlaqueBoyMax' },
  { v: 'l4UkYBr1NnA', a: 'fred', name: 'Marea', by: 'Fred again.. and The Blessed Madonna' },
  { v: 'qJ1GBL1TPLg', a: 'fred', name: 'Danielle', by: 'Fred again..' },
  { v: '7z25ZZ3DHds', a: 'fred', name: 'Rumble', by: 'Skrillex, Fred again.. and Flowdan' },
  { v: 'RpCtGsuSnMw', a: 'fred', name: 'Turn On The Lights again..', by: 'Fred again.., Swedish House Mafia and Future' },
  { v: 'Q6MhT4n9nKI', a: 'fred', name: 'Delilah', by: 'Fred again..' },
  { v: 'ZeSoiS2XxxA', a: 'fred', name: 'Jungle', by: 'Fred again..' },
  { v: 'UJEkJoKn-is', a: 'fred', name: 'adore u', by: 'Fred again.. and Obongjayar' },
  { v: 'Ne_8fXkcAZw', a: 'fred', name: 'leavemealone', by: 'Fred again.. and Baby Keem' },
  { v: 'U4htmZsKRWY', a: 'fred', name: 'places to be', by: 'Fred again.., Anderson .Paak and CHIKA' },

  { v: 'N8ZAx_OvKpM', a: 'kavinsky', in: ['night'], name: 'Roadgame', by: 'Kavinsky' },
  { v: '1LaBS0oElZA', a: 'kavinsky', name: 'Odd Look', by: 'Kavinsky and The Weeknd' },
  { v: '41_svUt5_e0', a: 'kavinsky', name: 'ProtoVision', by: 'Kavinsky' },
  { v: 'CzT3UFjL8G4', a: 'kavinsky', in: ['night'], name: 'Nightcall, 2024', by: 'Kavinsky, Angèle and Phoenix' },
  { v: '1-79Pf-s6ec', a: 'kavinsky', name: 'Renegade', by: 'Kavinsky and Cautious Clay' },
  { v: '4VW4yvRVdkw', a: 'kavinsky', name: 'Cameo', by: 'Kavinsky and Kareen Lomax' },
  { v: '_LxD6VncCpY', a: 'kavinsky', name: 'Zenith', by: 'Kavinsky, Prudence and Morgan Phalen' },
  { v: '-5FKNViujeM', a: 'kavinsky', name: 'Pacific Coast Highway', by: 'Kavinsky' },

  { v: 'tfr-h6BaYN8', a: 'tame', name: 'Let It Happen, Soulwax remix', by: 'Tame Impala' },
  { v: 'E7FU_mqhFGk', a: 'tame', name: 'Neverender', by: 'Justice and Tame Impala' },
  { v: 'qJa-VFwPpYA', a: 'tame', name: 'New Gold', by: 'Gorillaz, Tame Impala and Bootie Brown' },
  { v: 'ccdpZl47hwc', a: 'tame', name: 'Dracula', by: 'Tame Impala' },
  { v: 'MX7FSAnRPug', a: 'tame', name: 'Loser', by: 'Tame Impala' },
  { v: 'qX4FtyHQWVc', a: 'tame', name: 'One Night/All Night', by: 'Justice and Tame Impala' },
  { v: 'utCjuKDXQsE', a: 'tame', name: 'Lost in Yesterday', by: 'Tame Impala' },

  // the first one is the owner's. Another upload of it, APNhPKBpfD4, is refused
  { v: 'noQtxQMbR_M', a: 'metallica', name: 'Ride the Lightning', by: 'Metallica' },
  { v: 'CD-E-LDc384', a: 'metallica', in: ['heavy'], name: 'Enter Sandman', by: 'Metallica' },
  { v: 'c65yR7FWJsM', a: 'metallica', in: ['heavy'], name: 'Master of Puppets', by: 'Metallica' },
  { v: 'PvF9PAxe5Ng', a: 'metallica', name: 'Fuel', by: 'Metallica' },
  { v: 'B_HSa1dEL9s', a: 'metallica', name: 'For Whom the Bell Tolls', by: 'Metallica' },
  { v: 'WM8bTdBs-cw', a: 'metallica', name: 'One', by: 'Metallica' },
  { v: 'tAGnKpE4NCI', a: 'metallica', name: 'Nothing Else Matters', by: 'Metallica' },
  { v: '4tdKl-gTpZg', a: 'metallica', name: 'Moth Into Flame', by: 'Metallica' },
  { v: 'uzlOcupu5UE', a: 'metallica', name: 'Battery', by: 'Metallica' },
  { v: 'FLTchCiC0T0', a: 'metallica', name: 'Seek & Destroy', by: 'Metallica' },

  // what the radio played in 2016
  { v: 'dMMUH_ZpbB0', in: ['y2016'], name: 'Starboy', by: 'The Weeknd and Daft Punk' },
  { v: '0zGcUoRlhmw', in: ['y2016'], name: 'Closer', by: 'The Chainsmokers and Halsey' },
  { v: 'kOkQ4T5WO9E', in: ['y2016'], name: 'This Is What You Came For', by: 'Calvin Harris and Rihanna' },
  { v: 'UqyT8IEBkvY', in: ['y2016'], name: '24K Magic', by: 'Bruno Mars' },
  { v: '60ItHLz5WEA', in: ['y2016'], name: 'Faded', by: 'Alan Walker' },
  { v: 'nYh-n7EOtMA', in: ['y2016'], name: 'Cheap Thrills', by: 'Sia and Sean Paul' },
  { v: 'UprcpdwuwCg', in: ['y2016'], name: 'Heathens', by: 'twenty one pilots' },
  { v: 'euCqAq6BRa4', in: ['y2016'], name: 'Let Me Love You', by: 'DJ Snake and Justin Bieber' },
  { v: '7hCdjhQ1_Gc', in: ['y2016'], name: 'Black Beatles', by: 'Rae Sremmurd and Gucci Mane' },
  { v: 'Io0fBr1XBUA', in: ['y2016'], name: 'Don\'t Let Me Down', by: 'The Chainsmokers and Daya' },
  { v: 'nBtDsQ4fhXY', in: ['y2016'], name: 'Cold Water', by: 'Major Lazer, Justin Bieber and MØ' },
  { v: 'Ly7uj0JwgKg', in: ['y2016'], name: 'Never Be Like You', by: 'Flume and Kai' },
  { v: 'Dst9gZkq1a8', in: ['y2016'], name: 'goosebumps', by: 'Travis Scott and Kendrick Lamar' },
  { v: 'YykjpeuMNEk', in: ['y2016'], name: 'Hymn For The Weekend', by: 'Coldplay' },
  { v: 'papuvlVeZg8', in: ['y2016'], name: 'Rockabye', by: 'Clean Bandit, Sean Paul and Anne-Marie' },
  { v: 'pXRviuL6vMY', in: ['y2016'], name: 'Stressed Out', by: 'twenty one pilots' },
  { v: '2Y6Nne8RvaA', in: ['y2016'], name: 'This Girl', by: 'Kungs and Cookin\' on 3 Burners' },
  { v: 'E5ONTXHS2mM', in: ['y2016'], name: 'Panda', by: 'Desiigner' },
  { v: 'vWaRiD5ym74', in: ['y2016'], name: 'Cake By The Ocean', by: 'DNCE' },
  { v: 'HL1UzIK-flA', in: ['y2016'], name: 'Work', by: 'Rihanna and Drake' },
  { v: 'k49I5m1J6Is', in: ['y2016'], name: 'Redbone', by: 'Childish Gambino' },

  { v: 'dX3k_QDnzHE', in: ['night'], name: 'Midnight City', by: 'M83' },
  { v: 'lB_XmsyiL-I', in: ['night'], name: 'Running In The Night', by: 'FM-84 and Ollie Wride' },
  { v: '4NRXx6U8ABQ', in: ['night'], name: 'Blinding Lights', by: 'The Weeknd' },
  { v: '-DSVDcw6iW8', in: ['night'], name: 'A Real Hero', by: 'College and Electric Youth' },
  { v: '9LD3NKlS55g', in: ['night'], name: 'Vampires', by: 'The Midnight' },
  { v: 'er416Ad3R1g', in: ['night'], name: 'Turbo Killer', by: 'Carpenter Brut' },
  { v: 'NmQAW7VtSHc', in: ['night'], name: 'On the Run', by: 'Timecop1983' },
  { v: '-nC5TBv3sfU', in: ['night'], name: 'Tech Noir', by: 'GUNSHIP' },
  { v: '-pfsRJ2n9WQ', in: ['night'], name: 'Accelerated', by: 'Miami Nights 1984' },
  { v: 'URma_gu1aNE', in: ['night'], name: 'Sunset', by: 'The Midnight' },
  { v: 'Y6gv83j9S5k', in: ['night'], name: 'Overdrive', by: 'Lazerhawk' },
  { v: 'SoH0BWBmVZY', in: ['night'], name: 'Under Your Spell', by: 'Desire' },
  { v: 'zh-Gy48m1J8', in: ['night'], name: 'Kill For Love', by: 'Chromatics' },
  { v: 'X0ZIKjX6tHQ', in: ['night'], name: 'Perturbator\'s Theme', by: 'Perturbator' },
  { v: 'm4cgLL8JaVI', in: ['night'], name: 'Derezzed', by: 'Daft Punk' },

  { v: 'v2AC41dglnM', in: ['heavy'], name: 'Thunderstruck', by: 'AC/DC' },
  { v: 'CSvFpBOe8eY', in: ['heavy'], name: 'Chop Suey!', by: 'System Of A Down' },
  { v: 'W3q8Od5qJio', in: ['heavy'], name: 'Du Hast', by: 'Rammstein' },
  { v: 'AkFqg5wAuFk', in: ['heavy'], name: 'Walk', by: 'Pantera' },
  { v: '3mbvWn1EY6g', in: ['heavy'], name: 'Ace Of Spades', by: 'Motörhead' },
  { v: '6fVE8kSM43I', in: ['heavy'], name: 'Duality', by: 'Slipknot' },
  { v: '04F4xlWSFh0', in: ['heavy'], name: 'Bodies', by: 'Drowning Pool' },
  { v: '6_PAHbqq-o4', in: ['heavy'], name: 'Breathe', by: 'The Prodigy' },
  { v: 'nM__lPTWThU', in: ['heavy'], name: 'Painkiller', by: 'Judas Priest' },
  { v: 'LYU-8IFcDPw', in: ['heavy'], name: 'Faint', by: 'Linkin Park' },
  { v: '09LTT0xwdfw', in: ['heavy'], name: 'Down With The Sickness', by: 'Disturbed' },
  { v: 'X4bgXH3sJ2Q', in: ['heavy'], name: 'The Trooper', by: 'Iron Maiden' },
  { v: 'Rm1nCYOZB-s', in: ['heavy'], name: 'Guerrilla Radio', by: 'Rage Against The Machine' },
];
/** the rest of the songs of the other world (line.js). In no other list, so nobody meets them outside it. All from the artist's own channels */
const LINE = [
  { v: '5NV6Rdv1a3I', in: ['line'], name: 'Get Lucky', by: 'Daft Punk' }, // the first one, always
  { v: 'AISkUx8iaBo', in: ['line'], name: 'The Game Has Changed', by: 'Daft Punk' },
  { v: 'NOMa56y_Was', in: ['line'], name: 'End of Line', by: 'Daft Punk' },
  { v: 'q-wvw-oqR9M', in: ['line'], name: 'Fall', by: 'Daft Punk' },
  { v: 'UM6Cts99XdA', in: ['line'], name: 'Outlands', by: 'Daft Punk' },
  { v: 'vsD70GAtVac', in: ['line'], name: 'Recognizer', by: 'Daft Punk' },
  { v: 'f9cKyVJuV2Y', in: ['line'], name: 'Solar Sailer', by: 'Daft Punk' },
  { v: 'Z2tDvcy7s-4', in: ['line'], name: 'Arena', by: 'Daft Punk' },
  { v: '0mcSoEQ9UOU', in: ['line'], name: 'Rectifier', by: 'Daft Punk' },
  { v: 'HdeYwObD-j4', in: ['line'], name: 'Robot Rock', by: 'Daft Punk' },
  { v: 'yydNF8tuVmU', in: ['line'], name: 'Harder, Better, Faster, Stronger', by: 'Daft Punk' },
  { v: 'fnWypQz6X2U', in: ['line'], name: 'Technologic', by: 'Daft Punk' },
  { v: 'Mjpu0-o9iek', in: ['line'], name: 'Aerodynamic', by: 'Daft Punk' },
  { v: 'A2VpR8HahKc', in: ['line'], name: 'One More Time', by: 'Daft Punk' },
  { v: 'dwDns8x3Jb4', in: ['line'], name: 'Around the World', by: 'Daft Punk' },
  { v: 'PwILkY9gRrc', in: ['line'], name: 'Da Funk', by: 'Daft Punk' },
  { v: 'PXYeARRyDWk', in: ['line'], name: 'Human After All', by: 'Daft Punk' },
  { v: 'zhl-Cs1-sG4', in: ['line'], name: 'Giorgio by Moroder', by: 'Daft Punk' },
  { v: 'JI5noh4OyXc', in: ['line'], name: 'Contact', by: 'Daft Punk' },
  { v: 'TCd6PfxOy0Y', in: ['line'], name: 'Veridis Quo', by: 'Daft Punk' },
];
/** several heaps laid into one, each spread evenly over the whole, so that no two of a kind come together if it can be helped */
const spread = (...heaps) => heaps.flatMap((l, h) => l.map((s, k) => ({ s, at: k / l.length, h }))).sort((p, q) => p.at - q.at || p.h - q.h).map((x) => x.s);
const mine = (id) => TABLE.filter((s) => s.a === id), guests = (id) => TABLE.filter((s) => s.a && s.in?.includes(id)), only = (id) => TABLE.filter((s) => !s.a && s.in?.includes(id));
/** all songs, each of them once */
export const SONGS = spread(...ARTISTS.map((a) => mine(a.id)), ...PLAYLISTS.map((p) => only(p.id)));
const of = { ...Object.fromEntries(ARTISTS.map(({ id }) => [id, mine(id)])), ...Object.fromEntries(PLAYLISTS.map(({ id }) => [id, spread(only(id), guests(id))])), all: SONGS, line: [LINE[0], TABLE.find((s) => s.v === 'm4cgLL8JaVI'), ...LINE.slice(1)] /* the other world of the lobby (line.js): one artist, round and round, and no sleeve in the crate */ };
/** whose turn it is after (or before) this one, round and round */
const after = (l, id, d) => { const n = l.length, i = l.findIndex((a) => a.id === id); return l[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n].id; };
export const nextArtist = (id, d = 1) => after(ARTISTS, id, d), nextList = (id, d = 1) => after(LISTS, id, d);
/** what one calls it: 'Fred again..', '2016' */
export const nameOf = (id) => LISTS.find((x) => x.id === id)?.name || (id === 'line' ? 'VEKTOR' : '');
/** the songs of one artist or one playlist, or all of them when nobody has asked for one */
export const songsOf = (id) => (Object.hasOwn(of, id || '') ? of[id] : SONGS);

/**
 * What YouTube is doing while no song is heard, from what its player says of itself: '' | 'advert' | 'slow'. Measured on the live address, 30 Dec 2026: while an advert runs the state stays
 * at -1 and the time goes up, no event comes, and the length is already the song's; a player that is only stuck has -1 with the time at 0. An advert in the middle of a song nobody
 * has measured: there a state of -1, a time that stands still although it says it plays, or another length counts as one. look(state, time, length, at, playing) with at = ms, playing = our song was being heard
 */
export function createEar({ late = 4000, stood = 3000 } = {}) {
  let t0 = -1, moved = 0, born = 0, len = 0, was = '';
  return {
    reset(at = 0) { t0 = -1; moved = born = at; len = 0; was = ''; },
    look(state, t, d, at, playing) {
      const up = t0 >= 0 && t > t0 + 0.05; if (up || t0 < 0) moved = at; const quiet = at - moved; t0 = t;
      if (!playing) {
        if (state === -1 && ((up && t > 0) || (was === 'advert' && quiet < stood))) was = 'advert'; else if (was === 'advert') { was = ''; born = at; /* over: the song has a moment of its own to come */ } else if (state !== 1 && at - born > late) was = 'slow'; return was;
      }
      const other = len > 0 && d > 0 && Math.abs(d - len) > 2; if (!len && state === 1 && up) len = d;
      if (state === -1 || other || (state === 1 && t > 0 && quiet > stood)) was = 'advert'; else if (state === 3 && quiet > late) was = 'slow'; else if (state === 1 && up) was = '';
      return was;
    },
  };
}

let api = null;
/** YouTube's player script, once. A promise that fails when it is blocked or does not answer */
const loadApi = () => (api ||= new Promise((ok, no) => {
  if (window.YT?.Player) { ok(window.YT); return; }
  const before = window.onYouTubeIframeAPIReady, t = setTimeout(() => no(new Error('no answer')), 12000); window.onYouTubeIframeAPIReady = () => { before?.(); clearTimeout(t); ok(window.YT); };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = () => { clearTimeout(t); no(new Error('blocked')); }; document.head.append(s);
}).catch((e) => { api = null; throw e; }));

/**
 * One player for one garage. state: idle | loading | playing | paused. onGone() is told when no song can be played here, so the game can put
 * its own tracks on. load = how to get the API (the test brings its own)
 */
export function createSongs({ onGone = () => {}, onRefused = () => {}, onRoll = () => {}, load = loadApi, start = 0, wait = 15000, every = 500, settle = 600, nudge = [2500, 6500], stuck = 12000, rest = 20000, random = Math.random, ear = createEar() } = {}) {
  let id = 'all', base = SONGS, list = SONGS, mix = false, i = Math.max(0, Math.min(SONGS.length - 1, start | 0)), state = 'idle', player = null, up = null, box = null, bad = 0, vol = 70, wanted = false, hush = false, dead = false, guard = 0, own = '', stays = false, loaded = null, said = '', saidT = 0, aim = null, fresh = true, beat = 0, held = '', asked = false, spy = 0, putT = 0, pushed = 0, rests = 0;
  const subs = new Set(), clocks = new Set(), tell = () => { subs.forEach((f) => f()); wind(); watchful(); }, set = (s) => { if (s !== state) { state = s; if (s === 'loading') { held = ''; ear.reset(performance.now()); } tell(); } };
  // how far the song is. YouTube answers from its own notes, so asking once a second costs nothing; nobody is asked while no clock hangs on the wall
  const time = () => { const d = player?.getDuration?.() || 0, now = player?.getCurrentTime?.() || 0; if (aim && (performance.now() - aim.at > 1500 || Math.abs(now - aim.t) < 1.5)) aim = null; return fresh || loaded !== (list[i] || list[0]) ? { t: 0, d: 0 } : { t: aim ? aim.t : now, d }; }; // fresh: put on, but not heard yet, and YouTube still speaks of the one before
  const tick = () => { if (clocks.size && !globalThis.document?.hidden) { const { t, d } = time(); clocks.forEach((f) => f(t, d, state)); } };
  function wind() { const on = clocks.size > 0 && state === 'playing' && !dead; if (on && !beat) beat = setInterval(tick, 1000); if (!on && beat) { clearInterval(beat); beat = 0; } if (!dead) tick(); }
  // an advert, or a line that keeps us waiting: looked for twice a second while a song is on its way or being heard
  function listen() {
    const p = player, st = p?.getPlayerState?.(); if (typeof st !== 'number' || loaded !== now()) return;
    const w = ear.look(st, p.getCurrentTime?.() || 0, custom() ? 0 : p.getDuration?.() || 0, performance.now(), state === 'playing'); if (w === 'advert' && state === 'loading') watch(wait * 5); // somebody else's film is running: that is not a song that never starts
    if (w !== held) { held = w; tell(); } if (state !== 'loading' || w === 'advert') { if (w === 'advert') { putT = performance.now(); pushed = nudge.length; } return; }
    // no advert, and it does not start: asked again, and again, and then passed over. The next one gets longer, in case it is the line that is slow and not the song. One that is filling up (3) is on its way
    const age = performance.now() - putT; if (pushed < nudge.length && age > nudge[pushed] && st !== 1) { pushed++; p.playVideo?.(); } else if (age > stuck * (1 + bad) * (st === 3 ? 2 : 1) && st !== 1) skip(true);
  }
  function watchful() { const on = !dead && wanted && (state === 'loading' || state === 'playing'); if (on && !spy) spy = setInterval(listen, every); if (!on && spy) { clearInterval(spy); spy = 0; } if (!on) held = ''; }
  // base = the list as it is written, list = the order it is played in: the same, or, with shuffle, every song of it once in an order of its own. no = refused by YouTube today: not asked for again unless somebody picks it
  const no = new Set(), toss = (l) => { const q = [...l]; for (let k = q.length - 1; k > 0; k--) { const j = Math.floor(random() * (k + 1)); [q[k], q[j]] = [q[j], q[k]]; } return q; };
  const deal = (first) => { list = !mix || base.length < 2 ? base : first ? [first, ...toss(base.filter((s) => s !== first))] : toss(base); i = first ? Math.max(0, list.indexOf(first)) : 0; };
  const load_ = (id_, first) => { id = Object.hasOwn(of, id_ || '') ? id_ : 'all'; base = songsOf(id); deal(first); };
  const custom = () => !!list[0].own, now = () => list[i] || list[0];
  const watch = (ms = wait) => { clearTimeout(guard); guard = setTimeout(() => { if (wanted && state === 'loading') skip(true); }, ms); }; // a song that never starts is passed over
  const note = (t) => { said = t; clearTimeout(saidT); saidT = setTimeout(() => { said = ''; tell(); }, 5000); tell(); };
  function gone() {
    if (custom()) { load_(id); bad = 0; note('That one may not play here'); onRefused(); if (wanted && player) put(); return; } // a link that is not allowed on other pages: back to our list
    if (base !== SONGS && id !== 'line' /* that world has no other songs */ && player) { // one song after the other of this list is refused: the others are asked before we give up
      const not = base; note(`${nameOf(id)} may not play here`); load_('all'); i = Math.max(0, list.findIndex((x) => !not.includes(x) && !no.has(x.v))); bad = 0; if (wanted) put(); return;
    }
    wanted = false; clearTimeout(guard); try { player?.stopVideo?.(); } catch { /* it never got that far */ } bad = 0; set('idle'); onGone();
  }
  /** one song on. After the last of an artist the next artist's turn comes (onRoll is told whose), a playlist begins again, and with shuffle it is dealt anew: the radio never runs out */
  function move(d) {
    const n = i + d; if (custom()) return; if (n >= 0 && n < list.length) { i = n; return; }
    if (base[0].a === id) { load_(nextArtist(id, d)); if (d < 0) i = list.length - 1; onRoll(id); return; }
    const last = now(); if (mix && d > 0) { deal(); if (list[0] === last) list.push(list.shift()); } i = d > 0 ? 0 : list.length - 1;
  }
  const step = (d) => { for (let k = 0; k < SONGS.length; k++) { move(d); if (!no.has(now().v)) return; } };
  function skip(slow = false) {
    if (dead || !wanted) return; bad += slow ? 1 : id === 'line' ? 0.2 : 1; /* that world has these songs and no others: a refusal comes at once, so nearly all of them are asked */
    if (bad >= Math.min(4, list.length)) {
      if (id !== 'line' || !player || rests >= 9 || list.filter((s) => !no.has(s.v)).length < 2 /* not slow, but refused */) { gone(); return; }
      rests++; bad = 0; state = 'loading'; putT = Infinity; clearTimeout(guard); guard = setTimeout(() => { if (wanted && state === 'loading') { step(1); put(); } }, rest); note('YouTube is slow, trying again'); return; // nothing else plays in that world: a breath, and on with the next one
    }
    step(1); put();
  }
  function put() { const s = now(); own = ''; if (!player) return; loaded = s; aim = null; fresh = true; putT = performance.now(); pushed = 0; state = 'loading'; held = ''; ear.reset(performance.now()); tell(); watch(); if (s.list) player.loadPlaylist({ listType: 'playlist', list: s.list }); else player.loadVideoById(s.v); }
  function begin() {
    if (up) return up; if (!box) return null; const s = now();
    const home = box, mine = () => !dead && home === box; // the panel can be put away and come back: an old player has no say any more
    return (up = load().then((YT) => new Promise((ok) => {
      if (!mine()) return; const el = document.createElement('div'); box.replaceChildren(el);
      const p = new YT.Player(el, { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', ...(s.v ? { videoId: s.v } : {}), playerVars: { autoplay: 1, playsinline: 1, rel: 0, disablekb: 1, fs: 0, origin: window.location.origin, ...(s.list ? { listType: 'playlist', list: s.list } : {}) },
        events: {
          onReady: () => { if (!mine()) return; player = p; loaded = s; { const f = p.getIframe?.(); if (f) f.tabIndex = -1; } p.setVolume?.(vol); if (now() !== s) put(); else if (wanted) p.playVideo(); else p.pauseVideo?.(); ok(); },
          onStateChange: ({ data }) => { if (!mine()) return; if ((data === -1 || data === 3) && state === 'loading') watch(wait * 5); // it is there, but an advert or a slow line comes first
            if (data === 1) { fresh = false; if (state !== 'playing') { held = ''; ear.reset(performance.now()); } if (hush) { hush = false; p.pauseVideo(); return; } wanted = true; bad = rests = 0; clearTimeout(guard); own = custom() ? p.getVideoData?.()?.title || '' : ''; state = 'playing'; tell(); } else if (data === 2) { if (state === 'loading') { const s = now(); setTimeout(() => { if (!mine() || state !== 'loading' || now() !== s || p.getPlayerState?.() !== 2) return; const still = () => mine() && state === 'loading' && now() === s && p.getPlayerState?.() === 2; pushed = nudge.length; if (wanted) p.playVideo?.(); /* nobody asked for that pause: one push. Who is paused after that as well is paused, and the next touch asks again */ setTimeout(() => { if (still()) { wanted = false; set('paused'); } }, settle / 2); }, settle / 2); return; /* the song before says goodbye with this one, 30 ms after the new one was asked for: only a player that stays paused is paused */ } const { t: at_, d: of_ } = time(), s = now(); if (wanted && state === 'playing') wanted = false; set('paused'); if (of_ > 20 && of_ - at_ < 1.5 && !s.list) setTimeout(() => { if (mine() && !wanted && state === 'paused' && now() === s && p.getPlayerState?.() === 2) { wanted = true; step(1); put(); } }, settle * 3); /* it stopped on its very last second and the word that it is over never came */ } else if (data === 0) { wanted = true; /* it was heard to the end: YouTube may say paused just before, and nobody pressed that */ if (!now().list) { step(1); put(); } else { const s = now(); clearTimeout(guard); guard = setTimeout(() => { if (mine() && wanted && now() === s && p.getPlayerState?.() === 0) p.playVideoAt?.(0); }, 3000); /* a list of theirs goes on by itself, but stops after its last song: from the top */ } } },
          onAutoplayBlocked: () => mine() && gone(), // nobody can press play on a picture that is not there
          onError: ({ data } = {}) => { if (!mine()) return; if (data === 100 || data === 101 || data === 150) no.add(now().v); skip(); }, // taken down, or not allowed on other people's pages
        } });
    })).catch(() => { up = null; if (!dead) gone(); }));
  }
  return {
    on(f) { subs.add(f); return () => subs.delete(f); },
    /** the element the picture lives in. Moving it would start the song again, so it is given once. stay: this place outlives every panel that comes later and offers its own */
    mount(el, stay = false) { if (!el || box === el || stays) return; stays = stay; box = el; if (up) { try { player?.destroy?.(); } catch { /* its place is gone already */ } player = null; up = null; } if (wanted) begin(); },
    play() { wanted = true; hush = false; if (player && loaded !== now()) put(); else if (player) { putT = performance.now(); pushed = 0; set('loading'); watch(); player.playVideo(); } else { set('loading'); watch(); begin(); } },
    pause() { hush = state === 'loading'; wanted = false; clearTimeout(guard); player?.pauseVideo?.(); set(state === 'idle' ? 'idle' : 'paused'); },
    next(d = 1) { wanted = true; hush = false; const s = now(); if (s.list && player) { if (d > 0) player.nextVideo(); else player.previousVideo(); return; } step(d); bad = 0; if (player) put(); else { set('loading'); watch(); begin(); } tell(); },
    /** this one song of the list that is in. False if it is not there */
    at(v) { const was = i, n = list.findIndex((s) => s.v === v); if (n < 0) return false; i = n; if (mix && n !== was) { const l = [...list], [s] = l.splice(n, 1); i = loaded && n > was ? was + 1 : was; l.splice(i, 0, s); list = l; /* it comes next in the order that was dealt, so all the others still have their turn */ } bad = 0; wanted = true; hush = false; if (player) put(); else { set('loading'); watch(); begin(); tell(); } return true; },
    /** a clock: f(seconds, length, state) once a second while a song plays, and at every change. → take it down */
    clock(f) { clocks.add(f); wind(); return () => { clocks.delete(f); wind(); }; },
    time,
    /** to this second of the song. A song that is stopped stays stopped */
    seek(t) { const { d } = time(); if (!player?.seekTo || !d) return false; const to = Math.max(0, Math.min(d - 0.5, t)); player.seekTo(to, true); aim = { t: to, at: performance.now() }; tick(); return true; },
    /** back to its beginning, and quiet */
    stop() { this.pause(); this.seek(0); },
    /** a link of the visitor's own, { v, list }, or null for the songs above: all of them, one artist's or one playlist, from this one (v) on. True if that has put another song on */
    use(own_, artist, v) {
      const to = songsOf(artist), same = own_ ? custom() && list[0].v === own_.v && list[0].list === own_.list : base === to; if (same) return false;
      if (own_) { id = Object.hasOwn(of, artist || '') ? artist : 'all'; base = list = [{ ...own_, own: true, name: 'Your link', by: 'YouTube' }]; i = 0; } else load_(artist, v ? to.find((s) => s.v === v) : undefined); bad = 0; const on = !!player && wanted; if (on) put(); tell(); return on;
    },
    /** every song of the list once, in an order of its own, or as it is written. What plays goes on playing */
    shuffle(on) { on = !!on; if (on === mix) return; mix = on; if (!custom()) deal(state === 'idle' ? undefined : now()); tell(); },
    /** the list that is in: { id, name, at: the how manieth, of: how many, shuffle, songs: in the order they come } */
    list: () => (custom() ? { id: 'link', name: 'Your link', at: 1, of: 1, shuffle: mix, songs: [] } : { id, name: nameOf(id), at: i + 1, of: list.length, shuffle: mix, songs: list }),
    volume(v) { vol = Math.round(Math.max(0, Math.min(1, v)) * 100); player?.setVolume?.(vol); },
    note: () => said, state: () => state, index: () => i, wanted: () => wanted, song: () => ({ ...now(), ...(own ? { name: own } : {}) }),
    /** why the real player is to be seen: 'advert' (its Skip button is in there), 'slow', 'hand' (somebody asked for it) or '' */
    seen: () => held || (asked && !dead ? 'hand' : ''), /** by hand: out, and away again */ show(on = !asked) { asked = on; tell(); },
    /** 0..1 through the song */
    progress() { const d = player?.getDuration?.() || 0; return d ? Math.min(1, (player.getCurrentTime?.() || 0) / d) : 0; },
    destroy() { dead = true; wanted = false; clocks.clear(); clearInterval(beat); beat = 0; clearInterval(spy); spy = 0; clearTimeout(guard); clearTimeout(saidT); subs.clear(); try { player?.destroy?.(); } catch { /* gone already */ } player = null; },
  };
}
