// What the settings say about music, for whoever asks: the garage (Shell.jsx), the record it loads behind (front.js), and the page's first picture (lib/deckstill.js).
// That one goes into index.html, so keep this file free of imports.
export const parseYT = (s) => { const l = String(s).match(/[?&]list=([\w-]+)/), v = String(s).match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/) || String(s).match(/^([\w-]{11})$/); return l ? { list: l[1], v: v ? v[1] : undefined } : v ? { v: v[1] } : null; };
export const onYT = (c) => c.radio === 'songs' || (c.radio === 'link' && !!parseYT(c.radioLink || ''));
/** the settings as they are when the game opens. The songs are what plays (the owner, 25 Dec 2026): a garage that ended up on our own tracks comes back to them once (tunes), and after that what you pick stays */
export const opened = (saved) => { const c = { radio: 'songs', ...saved }; if (c.tunes !== 3) { c.tunes = 3; if (c.radio !== 'link') c.radio = 'songs'; } else if (!['synth', 'songs', 'link'].includes(c.radio)) c.radio = 'songs'; return c; };
/** the playlists: they stand beside the artists. Which song is in which, game/songs.js says */
export const PLAYLISTS = [{ id: 'y2016', name: '2016' }, { id: 'night', name: 'Night drive' }, { id: 'heavy', name: 'Heavy' }, { id: 'all', name: 'Everything' }];
/** the list somebody has asked for, an artist or a playlist. '' was how 'all' was written before there were playlists */
export const listOf = (c, first) => (c.artist === '' ? 'all' : c.artist || first);
/** the sleeve that stands out of the crate. first: the artist when nobody has asked for one */
export const choiceOf = (c, first) => (c.radio === 'synth' ? 'house' : c.radio === 'link' && parseYT(c.radioLink || '') ? 'link' : listOf(c, first));
