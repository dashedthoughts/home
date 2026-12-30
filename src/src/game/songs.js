// The songs: real records, played by YouTube's own player from the uploads of the artists and their labels. Nothing is copied or stored here, and
// nothing is fetched from YouTube before somebody wants music. The owner wants a slit and no picture (23 Dec 2026), and to be able to press Skip on an advert
// (29 Dec): so the real player comes out while an advert runs, while YouTube keeps us waiting, or when somebody asks for it (Tube.jsx). Adverts are never stopped, muted or passed over here.
// Asked of YouTube one by one, 23 and 27 Dec 2026, on the live address: these play on other people's pages. Most Tame Impala uploads, and Nightcall,
// refuse (error 150): their label allows them on YouTube only. So do Metro Boomin's Creepin', Too Many Nights, Around Me, Trance and, by now, Self Love. The three with Tame Impala
// below are a remix on the band's own channel and two songs made with friends whose labels do allow it.
/** whom you can ask for. a = the artist's mark in the list below */
export const ARTISTS = [{ id: 'metro', name: 'Metro Boomin' }, { id: 'fred', name: 'Fred again..' }, { id: 'kavinsky', name: 'Kavinsky' }, { id: 'tame', name: 'Tame Impala' }, { id: 'metallica', name: 'Metallica' }];
export const SONGS = [
  { v: 'BZlgYDu1PTs', a: 'metro', name: 'Superhero', by: 'Metro Boomin, Future and Chris Brown' },
  { v: '8fK1kA9Q-3Y', a: 'metro', name: 'Space Cadet', by: 'Metro Boomin and Gunna' },
  { v: '48LvZVrlY9A', a: 'metro', name: '10 Freaky Girls', by: 'Metro Boomin and 21 Savage' },
  { v: 'N8ZAx_OvKpM', a: 'kavinsky', name: 'Roadgame', by: 'Kavinsky' },
  { v: '08C987fQEKU', a: 'fred', name: 'Victory Lap', by: 'Fred again.. x Skepta x PlaqueBoyMax' },
  { v: '1LaBS0oElZA', a: 'kavinsky', name: 'Odd Look', by: 'Kavinsky and The Weeknd' },
  { v: 'l4UkYBr1NnA', a: 'fred', name: 'Marea', by: 'Fred again.. and The Blessed Madonna' },
  { v: '41_svUt5_e0', a: 'kavinsky', name: 'ProtoVision', by: 'Kavinsky' },
  { v: 'qJ1GBL1TPLg', a: 'fred', name: 'Danielle', by: 'Fred again..' },
  { v: 'tfr-h6BaYN8', a: 'tame', name: 'Let It Happen, Soulwax remix', by: 'Tame Impala' },
  { v: 'E7FU_mqhFGk', a: 'tame', name: 'Neverender', by: 'Justice and Tame Impala' },
  { v: 'qJa-VFwPpYA', a: 'tame', name: 'New Gold', by: 'Gorillaz, Tame Impala and Bootie Brown' },
  // asked on 30 Dec 2026, the same way. Another upload of the first one, APNhPKBpfD4, is refused
  { v: 'noQtxQMbR_M', a: 'metallica', name: 'Ride the Lightning', by: 'Metallica' },
  { v: 'CD-E-LDc384', a: 'metallica', name: 'Enter Sandman', by: 'Metallica' },
  { v: 'c65yR7FWJsM', a: 'metallica', name: 'Master of Puppets', by: 'Metallica' },
];
const of = Object.fromEntries(ARTISTS.map(({ id }) => [id, SONGS.filter((s) => s.a === id)]));
/** whose turn it is after (or before) this one, round and round */
export const nextArtist = (id, d = 1) => { const n = ARTISTS.length, i = ARTISTS.findIndex((a) => a.id === id); return ARTISTS[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n].id; };
/** the songs of one artist, or all of them when nobody has asked for one */
export const songsOf = (artist) => (Object.hasOwn(of, artist || '') ? of[artist] : SONGS);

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
export function createSongs({ onGone = () => {}, onRefused = () => {}, onRoll = () => {}, load = loadApi, start = 0, wait = 15000, every = 500, settle = 600, ear = createEar() } = {}) {
  let list = SONGS, home0 = SONGS, i = Math.max(0, Math.min(SONGS.length - 1, start | 0)), state = 'idle', player = null, up = null, box = null, bad = 0, vol = 70, wanted = false, hush = false, dead = false, guard = 0, own = '', stays = false, loaded = null, said = '', saidT = 0, aim = null, fresh = true, beat = 0, held = '', asked = false, spy = 0;
  const subs = new Set(), clocks = new Set(), tell = () => { subs.forEach((f) => f()); wind(); watchful(); }, set = (s) => { if (s !== state) { state = s; if (s === 'loading') { held = ''; ear.reset(performance.now()); } tell(); } };
  // how far the song is. YouTube answers from its own notes, so asking once a second costs nothing; nobody is asked while no clock hangs on the wall
  const time = () => { const d = player?.getDuration?.() || 0, now = player?.getCurrentTime?.() || 0; if (aim && (performance.now() - aim.at > 1500 || Math.abs(now - aim.t) < 1.5)) aim = null; return fresh || loaded !== (list[i] || list[0]) ? { t: 0, d: 0 } : { t: aim ? aim.t : now, d }; }; // fresh: put on, but not heard yet, and YouTube still speaks of the one before
  const tick = () => { if (clocks.size && !globalThis.document?.hidden) { const { t, d } = time(); clocks.forEach((f) => f(t, d, state)); } };
  function wind() { const on = clocks.size > 0 && state === 'playing' && !dead; if (on && !beat) beat = setInterval(tick, 1000); if (!on && beat) { clearInterval(beat); beat = 0; } if (!dead) tick(); }
  // an advert, or a line that keeps us waiting: looked for twice a second while a song is on its way or being heard
  function listen() {
    const p = player, st = p?.getPlayerState?.(); if (typeof st !== 'number' || loaded !== now()) return;
    const w = ear.look(st, p.getCurrentTime?.() || 0, custom() ? 0 : p.getDuration?.() || 0, performance.now(), state === 'playing'); if (w === 'advert' && state === 'loading') watch(wait * 5); // somebody else's film is running: that is not a song that never starts
    if (w !== held) { held = w; tell(); }
  }
  function watchful() { const on = !dead && wanted && (state === 'loading' || state === 'playing'); if (on && !spy) spy = setInterval(listen, every); if (!on && spy) { clearInterval(spy); spy = 0; } if (!on) held = ''; }
  const custom = () => !!list[0].own, now = () => list[i] || list[0];
  const watch = (ms = wait) => { clearTimeout(guard); guard = setTimeout(() => { if (wanted && state === 'loading') skip(); }, ms); }; // a song that never starts is passed over
  const note = (t) => { said = t; clearTimeout(saidT); saidT = setTimeout(() => { said = ''; tell(); }, 5000); tell(); };
  function gone() {
    if (custom()) { list = home0; i = 0; bad = 0; note('That one may not play here'); onRefused(); if (wanted && player) put(); return; } // a link that is not allowed on other pages: back to our list
    if (list !== SONGS && player) { // none of one artist's songs plays here: the others are asked before we give up
      const { a } = list[0]; note(`${ARTISTS.find((x) => x.id === a).name} may not play here`); list = home0 = SONGS; i = Math.max(0, SONGS.findIndex((x) => x.a !== a)); bad = 0; if (wanted) put(); return;
    }
    wanted = false; clearTimeout(guard); try { player?.stopVideo?.(); } catch { /* it never got that far */ } bad = 0; set('idle'); onGone();
  }
  /** one song on. After the last of an artist the next artist's turn comes, round and round: the radio never runs out. onRoll is told whose turn it is */
  function step(d) { const n = i + d; if (list === SONGS || custom() || (n >= 0 && n < list.length)) { i = (n + list.length) % list.length; return; } const a = nextArtist(list[0].a, d); list = home0 = songsOf(a); i = d > 0 ? 0 : list.length - 1; onRoll(a); }
  function skip() { if (dead || !wanted) return; bad++; if (bad >= Math.min(4, list.length)) { gone(); return; } step(1); put(); }
  function put() { const s = now(); own = ''; if (!player) return; loaded = s; aim = null; fresh = true; state = 'loading'; held = ''; ear.reset(performance.now()); tell(); watch(); if (s.list) player.loadPlaylist({ listType: 'playlist', list: s.list }); else player.loadVideoById(s.v); }
  function begin() {
    if (up) return up; if (!box) return null; const s = now();
    const home = box, mine = () => !dead && home === box; // the panel can be put away and come back: an old player has no say any more
    return (up = load().then((YT) => new Promise((ok) => {
      if (!mine()) return; const el = document.createElement('div'); box.replaceChildren(el);
      const p = new YT.Player(el, { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', ...(s.v ? { videoId: s.v } : {}), playerVars: { autoplay: 1, playsinline: 1, rel: 0, disablekb: 1, fs: 0, origin: window.location.origin, ...(s.list ? { listType: 'playlist', list: s.list } : {}) },
        events: {
          onReady: () => { if (!mine()) return; player = p; loaded = s; { const f = p.getIframe?.(); if (f) f.tabIndex = -1; } p.setVolume?.(vol); if (now() !== s) put(); else if (wanted) p.playVideo(); else p.pauseVideo?.(); ok(); },
          onStateChange: ({ data }) => { if (!mine()) return; if ((data === -1 || data === 3) && state === 'loading') watch(wait * 5); // it is there, but an advert or a slow line comes first
            if (data === 1) { fresh = false; if (state !== 'playing') { held = ''; ear.reset(performance.now()); } if (hush) { hush = false; p.pauseVideo(); return; } wanted = true; bad = 0; clearTimeout(guard); own = custom() ? p.getVideoData?.()?.title || '' : ''; state = 'playing'; tell(); } else if (data === 2) { if (state === 'loading') { const s = now(); setTimeout(() => { if (mine() && state === 'loading' && now() === s && p.getPlayerState?.() === 2) set('paused'); }, settle); return; /* the song before says goodbye with this one, 30 ms after the new one was asked for: only a player that stays paused is paused */ } if (wanted && state === 'playing') wanted = false; set('paused'); } else if (data === 0) { wanted = true; /* it was heard to the end: YouTube may say paused just before, and nobody pressed that */ if (!now().list) { step(1); put(); } else { const s = now(); clearTimeout(guard); guard = setTimeout(() => { if (mine() && wanted && now() === s && p.getPlayerState?.() === 0) p.playVideoAt?.(0); }, 3000); /* a list of theirs goes on by itself, but stops after its last song: from the top */ } } },
          onAutoplayBlocked: () => mine() && gone(), // nobody can press play on a picture that is not there
          onError: () => mine() && skip(), // taken down, or not allowed on other people's pages
        } });
    })).catch(() => { up = null; if (!dead) gone(); }));
  }
  return {
    on(f) { subs.add(f); return () => subs.delete(f); },
    /** the element the picture lives in. Moving it would start the song again, so it is given once. stay: this place outlives every panel that comes later and offers its own */
    mount(el, stay = false) { if (!el || box === el || stays) return; stays = stay; box = el; if (up) { try { player?.destroy?.(); } catch { /* its place is gone already */ } player = null; up = null; } if (wanted) begin(); },
    play() { wanted = true; hush = false; if (player && loaded !== now()) put(); else if (player) { set('loading'); watch(); player.playVideo(); } else { set('loading'); watch(); begin(); } },
    pause() { hush = state === 'loading'; wanted = false; clearTimeout(guard); player?.pauseVideo?.(); set(state === 'idle' ? 'idle' : 'paused'); },
    next(d = 1) { wanted = true; hush = false; const s = now(); if (s.list && player) { if (d > 0) player.nextVideo(); else player.previousVideo(); return; } step(d); bad = 0; if (player) put(); else { set('loading'); watch(); begin(); } tell(); },
    /** this one song of the list that is in. False if it is not there */
    at(v) { const n = list.findIndex((s) => s.v === v); if (n < 0) return false; i = n; bad = 0; wanted = true; hush = false; if (player) put(); else { set('loading'); watch(); begin(); tell(); } return true; },
    /** a clock: f(seconds, length, state) once a second while a song plays, and at every change. → take it down */
    clock(f) { clocks.add(f); wind(); return () => { clocks.delete(f); wind(); }; },
    time,
    /** to this second of the song. A song that is stopped stays stopped */
    seek(t) { const { d } = time(); if (!player?.seekTo || !d) return false; const to = Math.max(0, Math.min(d - 0.5, t)); player.seekTo(to, true); aim = { t: to, at: performance.now() }; tick(); return true; },
    /** back to its beginning, and quiet */
    stop() { this.pause(); this.seek(0); },
    /** a link of the visitor's own, { v, list }, or null for the songs above: all of them, or one artist's, from this one (v) on. True if that has put another song on */
    use(own_, artist, v) { home0 = songsOf(artist); const L = own_ ? [{ ...own_, own: true, name: 'Your link', by: 'YouTube' }] : home0, same = own_ ? custom() && list[0].v === own_.v && list[0].list === own_.list : list === L; if (same) return false; list = L; i = Math.max(0, v ? L.findIndex((s) => s.v === v) : 0); bad = 0; const on = !!player && wanted; if (on) put(); tell(); return on; },
    volume(v) { vol = Math.round(Math.max(0, Math.min(1, v)) * 100); player?.setVolume?.(vol); },
    note: () => said, state: () => state, index: () => i, wanted: () => wanted, song: () => ({ ...now(), ...(own ? { name: own } : {}) }),
    /** why the real player is to be seen: 'advert' (its Skip button is in there), 'slow', 'hand' (somebody asked for it) or '' */
    seen: () => held || (asked && !dead ? 'hand' : ''), /** by hand: out, and away again */ show(on = !asked) { asked = on; tell(); },
    /** 0..1 through the song */
    progress() { const d = player?.getDuration?.() || 0; return d ? Math.min(1, (player.getCurrentTime?.() || 0) / d) : 0; },
    destroy() { dead = true; wanted = false; clocks.clear(); clearInterval(beat); beat = 0; clearInterval(spy); spy = 0; clearTimeout(guard); clearTimeout(saidT); subs.clear(); try { player?.destroy?.(); } catch { /* gone already */ } player = null; },
  };
}
