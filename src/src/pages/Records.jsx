import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Deck from '../components/Deck.jsx';
import { createSongs, parseYT, ARTISTS } from '../game/songs.js';
import { getRaceConfig, setRaceConfig } from '../lib/store.js';
import { stayAwake } from '../lib/awake.js';
import { useTitle } from '../lib/title.js';

// SIDE A (#/records): the deck of REDLINE without the game. Nothing of the game is fetched for it, but both share one set of settings,
// so the artist, the link and the volume chosen here are the ones the garage has, and the other way round.
const phone = () => !!window.matchMedia?.('(pointer: coarse)').matches;
/** the settings as the game would read them. It keeps more in there than concerns us: written back whole, with only our words changed */
const mine = () => { const { radio = 'songs', radioLink = '', artist = '', volume } = getRaceConfig(); return { radio, radioLink, artist, volume }; };
/** which sleeve that is */
export const sleeveOf = (c) => (c.radio === 'synth' ? 'house' : c.radio === 'link' && parseYT(c.radioLink || '') ? 'link' : c.artist || ARTISTS[0].id);

export default function Records() {
  useTitle('SIDE A · Arcade · Anuraag Dash');
  const go = useNavigate(), box = useRef(null), [touch] = useState(phone), [cfg, setCfg] = useState(mine), now = useRef(cfg), [songs, setSongs] = useState(null), [plays, setPlays] = useState(false);
  const update = useCallback((patch) => { now.current = { ...now.current, ...patch }; setCfg(now.current); setRaceConfig({ ...getRaceConfig(), ...patch }); }, []);
  useLayoutEffect(() => { const c = document.documentElement.classList; c.add('is-gaming'); return () => c.remove('is-gaming'); }, []);
  useEffect(() => {
    const s = createSongs({ onRefused: () => update({ radio: 'songs' }) }), c = now.current, off = s.on(() => setPlays(s.state() === 'playing'));
    s.volume(c.volume); s.use(c.radio === 'link' ? parseYT(c.radioLink || '') : null, sleeveOf(c)); s.mount(box.current); setSongs(s); return () => { off(); s.destroy(); };
  }, [update]);
  useEffect(() => { songs?.volume(cfg.volume); }, [songs, cfg.volume]);
  useEffect(() => (plays ? stayAwake() : undefined), [plays]); // a phone that goes dark stops YouTube
  /** a sleeve: an artist (v = one song), our own beat, or a link. False if the link is none */
  const pick = useCallback((id, url, v) => {
    if (id === 'house') { songs.pause(); update({ music: true, radio: 'synth' }); return true; }
    const link = id === 'link' ? parseYT(url || now.current.radioLink || '') : null; if (id === 'link' && !link) return false;
    update(link ? { music: true, radio: 'link', radioLink: url || now.current.radioLink } : { music: true, radio: 'songs', artist: id }); songs.use(link, id);
    if (v) songs.at(v); else if (songs.state() !== 'playing') songs.play(); return true;
  }, [songs, update]);
  return (
    <main id="content" className="rec" style={{ position: 'fixed', inset: 0, zIndex: 9999, overflow: 'hidden', background: '#231f52', '--g': 'clamp(14px, 2.2vw, 26px)' }}>
      <h1 className="sr-only">Side A, a record player</h1>
      {/* YouTube's player, unseen like the one in the garage (game/SongPanel.jsx) */}
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: 200, height: 200, opacity: 0, pointerEvents: 'none' }}><div ref={box} /></div>
      {songs && <Deck stay="Back to the arcade" modal={false} phone={touch} songs={songs} choice={sleeveOf(cfg)} link={cfg.radioLink} volume={cfg.volume} onPick={pick} onVolume={(volume) => update({ volume })} onDone={() => go('/arcade')} />}
    </main>
  );
}
