import { useEffect, useRef, useState } from 'react';

// The songs' face: YouTube's picture on top, and under it the name, how far along it is, and the same buttons as the car radio. It is one piece
// that is never taken apart while a song plays (a moved player starts again), so garage, road and pause only change where it stands.
export default function SongPanel({ songs, on, mode, touch, onPlay, onPause, muteKey = true }) {
  const [, bump] = useState(0), box = useRef(null), line = useRef(null), s = songs.song(), state = songs.state(), live = on && (state === 'playing' || state === 'loading'), seen = live || (state === 'paused' && mode !== 'race');
  useEffect(() => songs.on(() => bump((n) => n + 1)), [songs]);
  useEffect(() => { songs.mount(box.current); }, [songs]);
  useEffect(() => { const t = setInterval(() => line.current?.style.setProperty('--p', songs.progress()), 500); return () => clearInterval(t); }, [songs]);
  const press = (f) => (e) => { f(); if (mode === 'race') e.currentTarget.blur(); };
  return (
    <section className={`rl-yt rl-yt--${mode} ${seen ? 'seen' : ''} ${live ? '' : 'off'}`} aria-label="Songs">
      <div className="rl-yt__pic"><div ref={box} /></div>
      <div className="rl-yt__bar">
        <div className="rl-yt__txt"><b>{s.name}</b><span>{!on ? 'Music off' : state === 'loading' ? 'Finding it on YouTube' : s.by}</span><i ref={line} /></div>
        <div className="rl-fm__btns">
          {!touch && <button type="button" aria-label="Previous song" onClick={press(() => { onPlay(); songs.next(-1); })}><svg viewBox="0 0 24 24"><path d="M6 5h3v14H6zM20 5v14L10 12z" /></svg></button>}
          <button type="button" aria-label={live ? 'Pause the song' : 'Play the song'} aria-pressed={!live} onClick={press(live ? onPause : () => { onPlay(); songs.play(); })}><svg viewBox="0 0 24 24">{live ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4v16l13-8z" />}</svg>{!touch && muteKey && <kbd>M</kbd>}</button>
          <button type="button" aria-label="Next song" onClick={press(() => { onPlay(); songs.next(); })}><svg viewBox="0 0 24 24"><path d="M15 5h3v14h-3zM4 5l10 7L4 19z" /></svg>{!touch && <kbd>N</kbd>}</button>
        </div>
      </div>
    </section>
  );
}
