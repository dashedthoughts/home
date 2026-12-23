import { useEffect, useRef, useState } from 'react';

// The songs' face: a slit with the level bars, the name and the buttons. In the menus there is a line for any YouTube link. YouTube's player sits
// behind it, unseen; it does not let a page listen in, so these bars dance while a song plays and rest when it does not: they do not measure it.
const EQ = Array.from({ length: 22 }, (_, i) => ({ '--h': (0.42 + 0.58 * Math.abs(Math.sin(i * 1.7 + 0.6))).toFixed(2), '--t': `${(0.46 + 0.42 * Math.abs(Math.sin(i * 2.9))).toFixed(2)}s`, '--d': `${(-(i * 0.37) % 1.6).toFixed(2)}s` }));

export default function SongPanel({ songs, on, mode, touch, hush, onPlay, onPause, onLink, link = '', muteKey = true }) {
  const [, bump] = useState(0), box = useRef(null), [text, setText] = useState(link), [bad, setBad] = useState(false), s = songs.song(), state = songs.state(), live = on && (state === 'playing' || state === 'loading'), menu = mode === 'garage' || mode === 'pause';
  useEffect(() => songs.on(() => bump((n) => n + 1)), [songs]);
  useEffect(() => { songs.mount(box.current); }, [songs]);
  const press = (f) => (e) => { f(); if (mode === 'race') e.currentTarget.blur(); };
  const send = (e) => { e.preventDefault(); setBad(!onLink(text.trim())); document.activeElement?.blur?.(); };
  return (
    <section className={`rl-fm rl-slit ${on && state === 'playing' ? 'live' : ''} ${hush ? 'hush' : ''}`} aria-label="Songs">
      <div className="rl-slit__yt" aria-hidden="true"><div ref={box} /></div>
      <div className="rl-slit__eq" aria-hidden="true">{EQ.map((v, i) => <i key={i} style={v} />)}</div>
      <div className="rl-slit__txt"><b>{s.name}</b><span>{!on ? 'Music off' : songs.note() || (state === 'loading' ? 'Loading' : s.by)}</span></div>
      <div className="rl-slit__btns">
        {!touch && <button type="button" aria-label="Previous song" onClick={press(() => { onPlay(); songs.next(-1); })}><svg viewBox="0 0 24 24"><path d="M6 5h3v14H6zM20 5v14L10 12z" /></svg></button>}
        <button type="button" title={muteKey ? 'M' : undefined} aria-label={live ? 'Pause the song' : 'Play the song'} aria-pressed={!live} onClick={press(live ? onPause : () => { onPlay(); songs.play(); })}><svg viewBox="0 0 24 24">{live ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4v16l13-8z" />}</svg></button>
        <button type="button" title="N" aria-label="Next song" onClick={press(() => { onPlay(); songs.next(); })}><svg viewBox="0 0 24 24"><path d="M15 5h3v14h-3zM4 5l10 7L4 19z" /></svg></button>
      </div>
      {menu && <form className="rl-slit__link" onSubmit={send}><input type="text" inputMode="url" value={text} placeholder="Paste any YouTube link" aria-label="YouTube link" aria-invalid={bad} onChange={(e) => { setText(e.target.value); setBad(false); }} />{(text.trim() || link) && <button type="submit">{bad ? 'Not a link' : text.trim() ? 'Play' : 'Our list'}</button>}</form>}
    </section>
  );
}
