import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import Deck from '../components/Deck.jsx';
import { ARTISTS } from '../game/songs.js';
import { createFront, coarse } from '../game/front.js';
import { choiceOf } from '../game/tunes.js';
import { stayAwake } from '../lib/awake.js';
import { useTitle } from '../lib/title.js';

// SIDE A (#/records): the deck of REDLINE without the game. Nothing of the game is fetched for it, but both share one set of settings and the way to change them (game/front.js),
// so the artist, the link and the volume chosen here are the ones the garage has, and the other way round.
export default function Records() {
  useTitle('SIDE A · Arcade · Anuraag Dash');
  const go = useNavigate(), [front] = useState(() => createFront()), [phone] = useState(coarse), { cfg, songs } = useSyncExternalStore(front.on, front.get), [plays, setPlays] = useState(false);
  useLayoutEffect(() => { const c = document.documentElement.classList; c.add('is-gaming'); return () => c.remove('is-gaming'); }, []);
  useLayoutEffect(() => front.open(), [front]);
  useEffect(() => { songs?.volume(cfg.volume); }, [songs, cfg.volume]);
  useEffect(() => songs?.on(() => setPlays(songs.state() === 'playing')), [songs]);
  useEffect(() => (plays ? stayAwake() : undefined), [plays]); // a phone that goes dark stops YouTube
  return (
    <main id="content" className="dk-home" style={{ background: '#231f52' }}>
      <h1 className="sr-only">Side A, a record player</h1>
      {/* YouTube's player, unseen like the one in the garage (pages/Play.jsx) */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: 200, height: 200, opacity: 0, pointerEvents: 'none' }} ref={(el) => { if (el) songs?.mount(el, true); }} aria-hidden="true" />
      {songs && <Deck stay="Back to the arcade" modal={false} phone={phone} songs={songs} choice={choiceOf(cfg, ARTISTS[0].id)} link={cfg.radioLink || ''} volume={cfg.volume} onPick={front.pick} onVolume={(volume) => front.update({ volume })} onMusic={(music) => front.update({ music })} onDone={() => go('/arcade')} />}
    </main>
  );
}
