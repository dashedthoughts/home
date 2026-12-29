// The songs: real records, played by YouTube's own player from the uploads of the artists and their labels. Nothing is copied or stored here, and
// nothing is fetched from YouTube before somebody wants music. The owner wants a slit and no picture (23 Dec 2026). YouTube's rules ask for a player
// in sight, 200 x 200 at the least: SongPanel.jsx is the one place to change if they ever mind.
// Asked of YouTube one by one, 23 and 27 Dec 2026, on the live address: these play on other people's pages. Most Tame Impala uploads, and Nightcall,
// refuse (error 150): their label allows them on YouTube only. So do Metro Boomin's Creepin', Too Many Nights, Around Me, Trance and, by now, Self Love. The three with Tame Impala
// below are a remix on the band's own channel and two songs made with friends whose labels do allow it.
/** whom you can ask for. a = the artist's mark in the list below */
export const ARTISTS = [{ id: 'metro', name: 'Metro Boomin' }, { id: 'fred', name: 'Fred again..' }, { id: 'kavinsky', name: 'Kavinsky' }, { id: 'tame', name: 'Tame Impala' }];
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
];
const of = Object.fromEntries(ARTISTS.map(({ id }) => [id, SONGS.filter((s) => s.a === id)]));
/** whose turn it is after (or before) this one, round and round */
export const nextArtist = (id, d = 1) => { const n = ARTISTS.length, i = ARTISTS.findIndex((a) => a.id === id); return ARTISTS[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n].id; };
/** the songs of one artist, or all of them when nobody has asked for one */
export const songsOf = (artist) => (Object.hasOwn(of, artist || '') ? of[artist] : SONGS);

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
export function createSongs({ onGone = () => {}, onRefused = () => {}, onRoll = () => {}, load = loadApi, start = 0, wait = 15000 } = {}) {
  let list = SONGS, home0 = SONGS, i = Math.max(0, Math.min(SONGS.length - 1, start | 0)), state = 'idle', player = null, up = null, box = null, bad = 0, vol = 70, wanted = false, hush = false, dead = false, guard = 0, own = '', stays = false, loaded = null, said = '', saidT = 0, aim = null, fresh = true, beat = 0;
  const subs = new Set(), clocks = new Set(), tell = () => { subs.forEach((f) => f()); wind(); }, set = (s) => { if (s !== state) { state = s; tell(); } };
  // how far the song is. YouTube answers from its own notes, so asking once a second costs nothing; nobody is asked while no clock hangs on the wall
  const time = () => { const d = player?.getDuration?.() || 0, now = player?.getCurrentTime?.() || 0; if (aim && (performance.now() - aim.at > 1500 || Math.abs(now - aim.t) < 1.5)) aim = null; return fresh || loaded !== (list[i] || list[0]) ? { t: 0, d: 0 } : { t: aim ? aim.t : now, d }; }; // fresh: put on, but not heard yet, and YouTube still speaks of the one before
  const tick = () => { if (clocks.size && !globalThis.document?.hidden) { const { t, d } = time(); clocks.forEach((f) => f(t, d, state)); } };
  function wind() { const on = clocks.size > 0 && state === 'playing' && !dead; if (on && !beat) beat = setInterval(tick, 1000); if (!on && beat) { clearInterval(beat); beat = 0; } if (!dead) tick(); }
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
  function put() { const s = now(); own = ''; if (!player) return; loaded = s; aim = null; fresh = true; state = 'loading'; tell(); watch(); if (s.list) player.loadPlaylist({ listType: 'playlist', list: s.list }); else player.loadVideoById(s.v); }
  function begin() {
    if (up) return up; if (!box) return null; const s = now();
    const home = box, mine = () => !dead && home === box; // the panel can be put away and come back: an old player has no say any more
    return (up = load().then((YT) => new Promise((ok) => {
      if (!mine()) return; const el = document.createElement('div'); box.replaceChildren(el);
      const p = new YT.Player(el, { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', ...(s.v ? { videoId: s.v } : {}), playerVars: { autoplay: 1, playsinline: 1, rel: 0, disablekb: 1, fs: 0, origin: window.location.origin, ...(s.list ? { listType: 'playlist', list: s.list } : {}) },
        events: {
          onReady: () => { if (!mine()) return; player = p; loaded = s; { const f = p.getIframe?.(); if (f) f.tabIndex = -1; } p.setVolume?.(vol); if (now() !== s) put(); else if (wanted) p.playVideo(); else p.pauseVideo?.(); ok(); },
          onStateChange: ({ data }) => { if (!mine()) return; if ((data === -1 || data === 3) && state === 'loading') watch(wait * 5); // it is there, but an advert or a slow line comes first
            if (data === 1) { fresh = false; if (hush) { hush = false; p.pauseVideo(); return; } wanted = true; bad = 0; clearTimeout(guard); own = custom() ? p.getVideoData?.()?.title || '' : ''; state = 'playing'; tell(); } else if (data === 2) { if (wanted && state === 'playing') wanted = false; set('paused'); } else if (data === 0) { wanted = true; /* it was heard to the end: YouTube may say paused just before, and nobody pressed that */ if (!now().list) { step(1); put(); } else { const s = now(); clearTimeout(guard); guard = setTimeout(() => { if (mine() && wanted && now() === s && p.getPlayerState?.() === 0) p.playVideoAt?.(0); }, 3000); /* a list of theirs goes on by itself, but stops after its last song: from the top */ } } },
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
    /** 0..1 through the song */
    progress() { const d = player?.getDuration?.() || 0; return d ? Math.min(1, (player.getCurrentTime?.() || 0) / d) : 0; },
    destroy() { dead = true; wanted = false; clocks.clear(); clearInterval(beat); beat = 0; clearTimeout(guard); clearTimeout(saidT); subs.clear(); try { player?.destroy?.(); } catch { /* gone already */ } player = null; },
  };
}
