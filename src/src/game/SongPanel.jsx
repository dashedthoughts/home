import { useEffect, useRef, useState } from 'react';

// The songs' face: a slit with the level bars, the name and the buttons. In the menus there is a line for any YouTube link. YouTube's player
// (Tube.jsx) mostly stays out of sight, and the little screen here brings it out; it does not let a page listen in, so these bars dance while a song plays and rest when it does not: they do not measure it.
const EQ = Array.from({ length: 22 }, (_, i) => ({ '--h': (0.42 + 0.58 * Math.abs(Math.sin(i * 1.7 + 0.6))).toFixed(2), '--t': `${(0.46 + 0.42 * Math.abs(Math.sin(i * 2.9))).toFixed(2)}s`, '--d': `${(-(i * 0.37) % 1.6).toFixed(2)}s` }));

export default function SongPanel({ songs, on, mode, touch, hush, onPlay, onPause, onLink, onArtist, link = '', muteKey = true }) {
  const [, bump] = useState(0), seen = songs.seen?.() || '', [text, setText] = useState(link), [bad, setBad] = useState(false), s = songs.song(), list = songs.list(), state = songs.state(), live = on && (state === 'playing' || state === 'loading'), menu = mode === 'garage' || mode === 'pause', strip = mode === 'race' && !touch, [rest, setRest] = useState(false), t = useRef(0);
  const fold = (ms) => { clearTimeout(t.current); setRest(false); if (ms && strip) t.current = setTimeout(() => setRest(true), ms); }; // while you drive it folds down to the name after a few seconds
  useEffect(() => { fold(6000); return () => clearTimeout(t.current); }, [strip, s.name, live]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => songs.on(() => bump((n) => n + 1)), [songs]);
  const press = (f) => (e) => { f(); if (mode === 'race') e.currentTarget.blur(); };
  const send = (e) => { e.preventDefault(); setBad(!onLink(text.trim())); document.activeElement?.blur?.(); };
  return (
    <section className={`rl-fm rl-slit ${on && state === 'playing' ? 'live' : ''} ${hush ? 'hush' : ''} ${strip && rest ? 'rest' : ''}`} aria-label="Songs" onPointerEnter={() => fold(0)} onPointerLeave={() => fold(1500)} onFocus={() => fold(6000)}>
      <div className="rl-slit__eq" aria-hidden="true">{EQ.map((v, i) => <i key={i} style={v} />)}</div>
      <button type="button" className="rl-slit__txt" title="J" aria-label={`Next artist or playlist. Now ${s.name}, ${s.by}, ${list.name}, ${list.at} of ${list.of}`} onClick={press(onArtist)}><b>{s.name}</b><span>{!on ? 'Music off' : seen === 'advert' ? 'Advert first' : songs.note() || (state === 'loading' ? s.own ? 'Loading' : `${list.name}, ${list.at} of ${list.of}` : s.by)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l6 7H6zM12 21l-6-7h12z" /></svg></button>
      <div className="rl-slit__btns">
        {!touch && <button type="button" aria-label="Previous song" onClick={press(() => { onPlay(); songs.next(-1); })}><svg viewBox="0 0 24 24"><path d="M6 5h3v14H6zM20 5v14L10 12z" /></svg></button>}
        <button type="button" title={muteKey ? 'M' : undefined} aria-label={live ? 'Pause the song' : 'Play the song'} aria-pressed={!live} onClick={press(live ? onPause : () => { onPlay(); songs.play(); })}><svg viewBox="0 0 24 24">{live ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4v16l13-8z" />}</svg></button>
        <button type="button" title="N" aria-label="Next song" onClick={press(() => { onPlay(); songs.next(); })}><svg viewBox="0 0 24 24"><path d="M15 5h3v14h-3zM4 5l10 7L4 19z" /></svg></button>
        {(!touch || menu) && on && <button type="button" className="rl-slit__see" aria-label={seen === 'hand' ? 'Hide the YouTube player' : 'Show the YouTube player'} aria-pressed={!!seen} disabled={!!seen && seen !== 'hand'} onClick={press(() => songs.show())}><svg viewBox="0 0 24 24"><path fillRule="evenodd" d="M2 5h20v14H2zM4 7v10h16V7zM10 9l5 3-5 3z" /></svg></button>}
      </div>
      {menu && <form className="rl-slit__link" onSubmit={send}><input type="text" inputMode="url" value={text} placeholder="Paste any YouTube link" aria-label="YouTube link" aria-invalid={bad} onChange={(e) => { setText(e.target.value); setBad(false); }} />{(text.trim() || link) && <button type="submit">{bad ? 'Not a link' : text.trim() ? 'Play' : 'Our list'}</button>}</form>}
    </section>
  );
}
