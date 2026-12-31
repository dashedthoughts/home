import { Component, lazy, useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { painted } from '../lib/chunks.js';
import GameFrame from '../components/GameFrame.jsx';
import { ARTISTS } from '../game/songs.js';
import { createFront, coarse } from '../game/front.js';
import { choiceOf } from '../game/tunes.js';
import { stillFor } from '../game/still.js';
import Tube from '../game/Tube.jsx';

// The record that turns while the city loads (components/Deck.jsx) is this page's first picture; the page is drawn once its file is there (lib/chunks.js, ready). If that does not come, the game does without
let Deck = null; export const ready = import('../components/Deck.jsx').then((m) => { Deck = m.default; }, () => {});
// The game, its map and its HUD load only when someone comes here, so the rest of the site stays light.
const Shell = lazy(() => { import('../game/engine.js').catch(() => {}); return import('../game/Shell.jsx'); }); // both at once: the menu does not have to come first for the city to be fetched
/** the record is there to pass the time. If it ever breaks, it goes, and the game stays */
class Spare extends Component { state = { broke: false }; static getDerivedStateFromError() { return { broke: true }; } componentDidCatch(e) { console.error(e); this.props.onDone(); } render() { return this.state.broke ? null : this.props.children; } }
/** before the garage itself has come: the picture it will stand on, for whoever goes there early, so the page is never black */
const First = ({ map, line }) => <main className={`rl ${line ? 'rl--line' : ''}`}><div className="rl-still" style={stillFor(map)} aria-hidden="true" /></main>;

export default function Play() {
  const [front] = useState(() => createFront()), [phone] = useState(coarse), [go, setGo] = useState(false), { cfg, songs, ready: open, off, wait, side, here } = useSyncExternalStore(front.on, front.get), leave = () => front.set({ wait: false });
  useLayoutEffect(() => front.open(), [front]);
  useLayoutEffect(() => { const s = document.getElementById('still'); front.tap = s?.dataset.tap; s?.remove(); front.deckless = !Deck; if (!Deck) leave(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the same record, put there by the page itself before any script had come (lib/deckstill.js). It goes in the very frame the real one stands in
  useEffect(() => { let gone = false; painted().then(() => { if (!gone) setGo(true); }); return () => { gone = true; }; }, [front]); // the engine only when the record is on the screen: unpacking it holds the page still for a moment.
  useEffect(() => { const t = front.tap; if (!t || !songs) return; front.tap = ''; front.deck.current?.tap(t); }, [front, songs]); // tapped before the real record was there: that counts, once there is a player it can ask
  // Every other page draws under the notch and keeps clear of it by itself (tokens.css: --sl --sr --st --sb). This game's screens hug the edges
  // (play.css), so here the browser keeps the notch and the home bar free. Take this out when play.css uses those four. (On a visit straight to here index.html has done it already.)
  useLayoutEffect(() => {
    const m = document.querySelector('meta[name=viewport]'); if (!m) return undefined; const bare = m.content.replace(/,\s*viewport-fit=cover/, '');
    m.content = bare;
    return () => { m.content = `${bare}, viewport-fit=cover`; };
  }, []);
  return (
    <>
      <GameFrame first={<First map={cfg.map} line={cfg.line?.on} />}>{go ? <Shell front={front} /> : <First map={cfg.map} line={cfg.line?.on} />}</GameFrame>
      {songs && <Tube songs={songs} />}
      {Deck && wait && !off && <Spare onDone={leave}><div className="dk-home"><Deck ref={front.deck} step={front.far()} ready={open} here={here} phone={phone} songs={songs} choice={choiceOf(cfg, ARTISTS[0].id)} link={cfg.radioLink || ''} music={!!cfg.music} sound={cfg.sound !== false} volume={cfg.volume} onPick={front.pick} onDone={leave} onStay={front.stay} /></div></Spare>}
      {Deck && side && !wait && <Spare onDone={() => front.records(false)}><div className="dk-home"><Deck stay="Back to the garage" came={front.came} phone={phone} songs={songs} choice={choiceOf(cfg, ARTISTS[0].id)} link={cfg.radioLink || ''} volume={cfg.volume} onPick={front.pick} onVolume={(volume) => front.update({ volume })} onMusic={(music) => front.update({ music })} onShuffle={front.shuffle} onDone={(last) => front.records(false, last)} /></div></Spare>}
    </>
  );
}
