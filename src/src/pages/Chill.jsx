import { useCallback, useEffect, useRef, useState } from 'react';
import Nav from '../components/Nav.jsx';
import GameCanvas from '../components/GameCanvas.jsx';
import { useAwake } from '../lib/awake.js';
import { press, word, state, askAgain } from '../lib/shift.js';

// NIGHT SHIFT · an ambient desk: the car on autopilot at sunset, local weather, a pomodoro with a runner,
// a plain timer, a notes pad and a song. Everything stays in this browser.

const pad = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
const mmss = (s) => `${pad(s / 60)}:${pad(s % 60)}`;
const load = (k, f) => { try { const v = localStorage.getItem('nc2:' + k); return v == null ? f : JSON.parse(v); } catch { return f; } };
const save = (k, v) => { try { localStorage.setItem('nc2:' + k, JSON.stringify(v)); } catch { /* private mode */ } };

// ---------------------------------------------------------------- sound: a soft two-note chime, no files
let ac = null;
// an iPhone lets sound begin only straight from a press: START opens it, so the bell rings when the time is up
const bell = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { /* no audio */ } };
function chime() {
  try {
    bell();
    [0, 0.18].forEach((t, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = i ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, ac.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.18, ac.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.9);
      o.connect(g); g.connect(ac.destination);
      o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 1);
    });
  } catch { /* no audio */ }
}

// ---------------------------------------------------------------- weather (Open-Meteo, no key)
const WMO = [
  [[0], 'CLEAR', '☀', '☾'], [[1, 2], 'PARTLY CLOUDY', '⛅', '☁'], [[3], 'OVERCAST', '☁', '☁'], [[45, 48], 'FOG', '≋', '≋'],
  [[51, 53, 55, 56, 57], 'DRIZZLE', '☂', '☂'], [[61, 63, 65, 66, 67, 80, 81, 82], 'RAIN', '☔', '☔'],
  [[71, 73, 75, 77, 85, 86], 'SNOW', '❄', '❄'], [[95, 96, 99], 'THUNDER', '⚡', '⚡'],
];
const describe = (code, day) => { const w = WMO.find(([c]) => c.includes(code)) || WMO[0]; return { label: w[1], glyph: day ? w[2] : w[3], wet: code >= 51 && code < 70 || code >= 80 }; };

function useWeather(onWet) {
  const [w, setW] = useState({ place: 'TOKYO', note: 'Default city · use yours', loading: true });
  const [say, setSay] = useState(''); // a word about your place, for a few seconds, over whatever the sky says
  const next = useRef(0), fails = useRef(0), turn = useRef(0);
  useEffect(() => { if (!say) return undefined; const t = setTimeout(setSay, 6000, ''); return () => clearTimeout(t); }, [say]);
  const get = useCallback(async (lat, lon, place) => {
    const mine = ++turn.current; // only the last one asked for may answer
    clearTimeout(next.current);
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m&timezone=auto`);
      const j = await r.json();
      if (mine !== turn.current) return;
      const c = j.current;
      const d = describe(c.weather_code, c.is_day);
      setW({ place, temp: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature), wind: Math.round(c.wind_speed_10m), hum: c.relative_humidity_2m, ...d, tz: j.timezone });
      onWet?.(d.wet);
      fails.current = 0;
    } catch {
      if (mine !== turn.current) return;
      fails.current += 1;
      setW((x) => ({ ...x, loading: false, note: 'No weather just now. The drive goes on.' }));
    }
    next.current = setTimeout(() => get(lat, lon, place), askAgain(fails.current));
  }, [onWet]);
  const locate = useCallback(() => {
    if (!navigator.geolocation) { setSay('This browser does not share a place'); return; }
    setSay('Finding you…');
    navigator.geolocation.getCurrentPosition(async ({ coords: { latitude: la, longitude: lo } }) => {
      let place = 'YOUR SKY';
      try {
        const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${la}&longitude=${lo}&localityLanguage=en`);
        const j = await r.json();
        place = (j.city || j.locality || j.principalSubdivision || place).toUpperCase();
      } catch { /* name is optional */ }
      save('wx', { la, lo, place });
      setSay('');
      get(la, lo, place);
    }, () => setSay('Your place is not shared. The city stays.'), { maximumAge: 6e5, timeout: 10000 });
  }, [get]);
  useEffect(() => {
    const last = load('wx', null);
    if (last) get(last.la, last.lo, last.place);
    else get(35.6762, 139.6503, 'TOKYO');
    navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted') locate(); }).catch(() => {});
    return () => { turn.current = -1e9; clearTimeout(next.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [w, locate, say];
}

// ---------------------------------------------------------------- the runner: an original pixel courier (12×16 grid, two frames)
function Runner({ mode }) {
  const px = (rows, fill) => rows.flatMap((r, y) => [...r].map((ch, x) => (ch === '#' ? <rect key={`${fill}${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={fill} /> : null)));
  const HAIR = ['....####....', '...######...', '..##.####...'];
  const FACE = ['', '', '', '...######...', '...#....#...', '...######...'];
  const VISOR = ['', '', '', '', '...######...'];
  const JACKET = ['', '', '', '', '', '', '..########..', '.##########.', '.##.####.##.', '.##.####.##.', '....####....'];
  const SCARF = ['', '', '', '', '', '', '#######.....', '.#....#.....'];
  const LEGS_A = ['', '', '', '', '', '', '', '', '', '', '', '....#..#....', '...##...#...', '..##.....#..', '.##......##.', '.#.........#'];
  const LEGS_B = ['', '', '', '', '', '', '', '', '', '', '', '....#..#....', '....#..#....', '....##.#....', '....#..##...', '...##...#...'];
  const SIT = ['', '', '', '', '', '', '', '', '', '', '', '....######..', '....#....#..', '....#....#..', '', ''];
  return (
    <svg className={`runner runner--${mode}`} viewBox="0 0 12 16" width="48" height="64" aria-hidden="true" shapeRendering="crispEdges">
      <g fill="none">{px(HAIR, '#1b1830')}{px(FACE, '#f2c9a0')}{px(VISOR, '#00e5ff')}{px(JACKET, '#13b5a6')}{px(SCARF, '#ff2bd6')}</g>
      {mode === 'run' ? (<><g className="f1">{px(LEGS_A, '#2a2440')}</g><g className="f2">{px(LEGS_B, '#2a2440')}</g></>) : <g>{px(SIT, '#2a2440')}</g>}
    </svg>
  );
}

// ---------------------------------------------------------------- pomodoro + timer
const MODES = { focus: { label: 'FOCUS', min: 25 }, break: { label: 'BREAK', min: 5 }, long: { label: 'LONG BREAK', min: 15 }, timer: { label: 'TIMER', min: 10 } };

function Clockwork() {
  const [mode, setMode] = useState('focus');
  const [mins, setMins] = useState(load('timerMin', 10));
  const total = (mode === 'timer' ? mins : MODES[mode].min) * 60;
  const [left, setLeft] = useState(total);
  const [on, setOn] = useState(false);
  const [rounds, setRounds] = useState(load('rounds', 0));
  const end = useRef(0);

  useEffect(() => { setOn(false); setLeft(total); }, [mode, total]);
  useEffect(() => {
    if (!on) return undefined;
    end.current = Date.now() + left * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(t);
        setOn(false);
        chime();
        if (mode === 'focus') { const r = rounds + 1; setRounds(r); save('rounds', r); setMode(r % 4 === 0 ? 'long' : 'break'); }
        else if (mode !== 'timer') setMode('focus');
      }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  useEffect(() => {
    const base = 'NIGHT SHIFT · Anuraag Dash';
    document.title = on ? `${mmss(left)} · ${MODES[mode].label}` : base;
    return () => { document.title = 'ANURAAG DASH · home'; };
  }, [left, on, mode]);

  const [face, setFace] = useState(load('timerFace', 'digital'));
  const p = 1 - left / total, c = { on, left, total };
  const go = () => { bell(); const n = press(c); setLeft(n.left); setOn(n.on); };
  return (
    <section className="ch-card ch-pomo" aria-label="Pomodoro and timer">
      <div className="ch-seg" role="tablist">
        {Object.entries(MODES).map(([k, m]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{m.label}</button>
        ))}
      </div>
      <div className="ch-face" role="group" aria-label="Timer face">
        {['digital', 'analog'].map((k) => <button key={k} type="button" aria-pressed={face === k} className={face === k ? 'on' : ''} onClick={() => { setFace(k); save('timerFace', k); }}>{k}</button>)}
      </div>
      {face === 'analog' ? (
        <div className="ch-dial">
          <svg viewBox="0 0 220 220" aria-hidden="true">
            {Array.from({ length: 60 }, (_, i) => <line key={i} x1="110" y1={i % 5 ? 8 : 4} x2="110" y2={i % 5 ? 13 : 16} transform={`rotate(${i * 6} 110 110)`} className={i / 60 <= p ? 'tick on' : 'tick'} />)}
            <circle cx="110" cy="110" r="92" className="ch-dial__base" />
            <circle cx="110" cy="110" r="92" className="ch-dial__arc" strokeDasharray={578} strokeDashoffset={578 * (1 - p)} transform="rotate(-90 110 110)" />
            <line x1="110" y1="110" x2="110" y2="34" className="ch-dial__hand" transform={`rotate(${p * 360} 110 110)`} />
            <circle cx="110" cy="110" r="4" className="ch-dial__hub" />
          </svg>
          <span className="ch-dial__runner" style={{ transform: `rotate(${p * 360}deg)` }}>
            <span style={{ transform: `rotate(${-p * 360}deg)` }}><Runner mode={on && (mode === 'focus' || mode === 'timer') ? 'run' : 'sit'} /></span>
          </span>
          <div className="ch-dial__read"><b className="ch-time">{mmss(left)}</b><span className="ch-k">{state(c) || MODES[mode].label}</span></div>
        </div>
      ) : (<>
      <div className="ch-digital">
        <b className="ch-time">{mmss(left)}</b>
        <span className="ch-k">{on ? MODES[mode].label : left < total ? state(c) : `${MODES[mode].label} · READY`}</span>
      </div>
      <div className="ch-track" style={{ '--p': p }}>
        <span className="ch-track__fill" />
        <span className="ch-track__runner"><Runner mode={on && (mode === 'focus' || mode === 'timer') ? 'run' : 'sit'} /></span>
      </div>
      </>)}
      <div className="ch-row">
        <button type="button" className="ch-btn ch-btn--go" onClick={go}>{word(c)}</button>
        <button type="button" className="ch-btn" onClick={() => { setOn(false); setLeft(total); }}>RESET</button>
        {mode === 'timer' ? (
          <label className="ch-min">
            <input type="number" min="1" max="180" value={mins} onChange={(e) => { const v = Math.max(1, Math.min(180, +e.target.value || 1)); setMins(v); save('timerMin', v); }} aria-label="Timer minutes" /> MIN
          </label>
        ) : (
          <span className="ch-rounds" title="Focus rounds finished">{'●'.repeat(rounds % 4)}{'○'.repeat(4 - (rounds % 4))}<i> · {rounds} done</i></span>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- analog wall clock
function Analog({ t }) {
  const h = (t.getHours() % 12) * 30 + t.getMinutes() * 0.5, m = t.getMinutes() * 6 + t.getSeconds() * 0.1, sec = t.getSeconds() * 6;
  return (
    <svg className="ch-analog" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" className="face" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1="60" y1="8" x2="60" y2={i % 3 ? 14 : 19} transform={`rotate(${i * 30} 60 60)`} className={i % 3 ? 'tk' : 'tk tk--q'} />)}
      <line x1="60" y1="64" x2="60" y2="32" className="h" transform={`rotate(${h} 60 60)`} />
      <line x1="60" y1="66" x2="60" y2="16" className="m" transform={`rotate(${m} 60 60)`} />
      <line x1="60" y1="70" x2="60" y2="12" className="s" transform={`rotate(${sec} 60 60)`} />
      <circle cx="60" cy="60" r="3" className="hub" />
    </svg>
  );
}

// ---------------------------------------------------------------- drive controls: scene + speed
const SCENES = [['outrun', 'Outrun'], ['tokyo', 'Midnight Tokyo'], ['dusk', 'Dusk'], ['midnight', 'Neon Blue'], ['dawn', 'Dawn']];
const PAINT = { vespera: 'white', bike: 0 };
function Drive({ engine, asleep, waiting, wake, dim, setDim, vibe, setVibe, scene, setScene }) {
  const [speed, setSpeed] = useState(load('chillSpeed', 0.8));
  // waiting is in these lists on purpose: what is chosen while the drive is still loading is given to it when it comes
  useEffect(() => { engine()?.configure({ time: scene }); save('chillScene', scene); }, [scene, engine, waiting]);
  useEffect(() => { engine()?.configure({ cruise: speed }); save('chillSpeed', speed); }, [speed, engine, waiting]);
  const [ride, setRide] = useState(load('chillRide', 'car') === 'bike' ? 'bike' : 'vespera'); // the car here is the white VESPERA 12 of the home page
  useEffect(() => { engine()?.configure({ car: ride, livery: PAINT[ride] }); save('chillRide', ride); }, [ride, engine, waiting]);
  return (
    <div className="ch-drive ch-drive--line" id="ch-drive" role="group" aria-label="Drive">
      <span className="ch-seg2">
        {[['vespera', 'Car'], ['bike', 'Bike']].map(([k, n]) => <button key={k} type="button" aria-pressed={ride === k} className={ride === k ? 'on' : ''} onClick={() => setRide(k)}>{n}</button>)}
      </span>
      <label className="ch-sel"><span>Scene</span>
        <select value={scene} onChange={(e) => setScene(e.target.value)} aria-label="Scene">{SCENES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      </label>
      <label className="ch-rng"><span>Cruise</span><input type="range" min="0.25" max="1.3" step="0.05" value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Cruising speed" /><b>{Math.round(speed * 252)}</b></label>
      <label className="ch-rng"><span>Dim</span><input type="range" min="0" max="0.75" step="0.05" value={dim} onChange={(e) => { setDim(+e.target.value); save('chillDim', +e.target.value); }} aria-label="Dim the screen" /></label>
      {waiting && <span className="ch-wait" role="status">Starting the drive</span>}
      {asleep && <button type="button" className="ch-vibe ch-wake" onClick={wake}>Start the drive</button>}
      <button type="button" className="ch-vibe ch-hide" aria-pressed={vibe} onClick={() => setVibe((v) => !v)}>{vibe ? 'Show' : 'Vibe'} <kbd>H</kbd></button>
    </div>
  );
}

// ---------------------------------------------------------------- a phone's one row: the drive and the song open over it, Vibe puts everything else away
const THUMB = {
  drive: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  music: 'M9 17.5V5.5l10-2v12M9 17.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z',
  vibe: 'M20 14.5A8.5 8.5 0 0 1 9.5 4A8.5 8.5 0 1 0 20 14.5z',
  show: 'M4 5h7v6H4zM15 5h5v6h-5zM4 15h16v4H4z',
};
const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
function Thumb({ sheet, setSheet, vibe, setVibe }) {
  return (
    <div className="ch-thumb" role="group" aria-label="Drive, music and view">
      {[['drive', 'Drive'], ['music', 'Music']].map(([k, n]) => (
        <button key={k} type="button" aria-expanded={sheet === k} aria-controls={`ch-${k}`} className={sheet === k ? 'on' : ''} onClick={() => setSheet((x) => (x === k ? null : k))}><Icon d={THUMB[k]} />{n}</button>
      ))}
      <button type="button" aria-pressed={vibe} onClick={() => { setSheet(null); setVibe((v) => !v); }}><Icon d={vibe ? THUMB.show : THUMB.vibe} />{vibe ? 'Show' : 'Vibe'}</button>
    </div>
  );
}

// ---------------------------------------------------------------- notes
function Notes() {
  const [text, setText] = useState(load('notes', ''));
  useEffect(() => { const t = setTimeout(() => save('notes', text), 300); return () => clearTimeout(t); }, [text]);
  return (
    <section className="ch-card ch-notes" aria-label="Notes">
      <span className="ch-k">NOTES <i>saved in this browser</i></span>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="What are we making tonight?" spellCheck="true" />
      <span className="ch-k ch-k--end">{text.trim() ? text.trim().split(/\s+/).length : 0} WORDS</span>
    </section>
  );
}

// ---------------------------------------------------------------- music: any YouTube link; Superhero by default. YouTube is not touched before somebody presses play
const DEFAULT_SONG = { v: 'BZlgYDu1PTs', title: 'Superhero', by: 'Metro Boomin, Future and Chris Brown' };
const OLD = 'MV_3Dpw-BRY'; // the default before this one: its owner does not let other sites play it
const parseYT = (str) => {
  const list = String(str).match(/[?&]list=([\w-]+)/);
  const v = String(str).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || String(str).match(/^([\w-]{11})$/);
  return list ? { list: list[1], v: v ? v[1] : undefined } : v ? { v: v[1] } : null;
};
const ytSrc = (s) => (s.list
  ? `https://www.youtube-nocookie.com/embed/${s.v ? `${s.v}?list=${s.list}&` : `videoseries?list=${s.list}&`}autoplay=1&rel=0`
  : `https://www.youtube-nocookie.com/embed/${s.v}?autoplay=1&loop=1&playlist=${s.v}&rel=0`);

function Music() {
  const [song, setSong] = useState(() => { const x = load('song2', null); return x && (x.v || x.list) && x.v !== OLD ? x : DEFAULT_SONG; });
  const [on, setOn] = useState(false);
  const [draft, setDraft] = useState('');
  const pick = (e) => {
    e.preventDefault();
    const r = parseYT(draft.trim());
    if (!r) return;
    const next = { ...r, title: r.list ? 'Your mix' : 'Your track', by: 'YouTube' };
    setSong(next); save('song2', next); setDraft(''); setOn(true);
    if (r.v) fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${r.v}&format=json`).then((x) => x.json()).then((j) => { const n = { ...next, title: j.title, by: j.author_name }; setSong(n); save('song2', n); }).catch(() => {});
  };
  return (
    <section className="ch-card ch-music" aria-label="Music">
      <span className="ch-k">NOW PLAYING <i>{song.title}</i></span>
      {on ? <iframe className="ch-yt" src={ytSrc(song)} title={`${song.title} · ${song.by}`} allow="autoplay; encrypted-media" /> : (
        <button type="button" className="ch-cover ch-cover--front" onClick={() => setOn(true)} aria-label={`Play ${song.title}, ${song.by}, on YouTube`}>
          <span className="ch-cover__t"><b>{song.title}</b><i>{song.by}</i></span>
          <span className="ch-cover__play" aria-hidden="true">▶</span>
        </button>
      )}
      <form className="ch-pick" onSubmit={pick}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Paste a YouTube video, playlist or Mix" aria-label="YouTube link" />
        <button type="submit" className="ch-btn">LOAD</button>
        {(song.v !== DEFAULT_SONG.v || song.list) && <button type="button" className="ch-btn" title="Back to Superhero" aria-label="Back to Superhero" onClick={() => { setSong(DEFAULT_SONG); save('song2', DEFAULT_SONG); }}>↺</button>}
      </form>
    </section>
  );
}

// ---------------------------------------------------------------- street lines: original, rotating
const LINES = [
  ['Find a way, or make one.', 'attributed to Hannibal'],
  ['The best way out is always through.', 'Robert Frost'],
  ['Stay hungry. Stay foolish.', 'Whole Earth Catalog, 1974'],
  ['Simplicity is the ultimate sophistication.', 'attributed to Leonardo da Vinci'],
  ['Make it work, make it right, make it fast.', 'Kent Beck'],
  ['It always seems impossible until it is done.', 'attributed to Nelson Mandela'],
  ['Act as if what you do makes a difference. It does.', 'William James'],
  ['Fortune favours the bold.', 'Virgil'],
  ['The night is darkest just before the dawn.', 'Thomas Fuller, 1650'],
  ['Chrome fades. Good work ships.', 'Night Shift'],
  ['At 3 a.m. the highway is the only honest thing in town.', 'Night Shift'],
  ['The city never sleeps. It just dims the lights and waits for you.', 'Night Shift'],
];
function StreetLine() {
  const [i, setI] = useState(() => Math.floor(Math.random() * LINES.length));
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % LINES.length), 18000); return () => clearInterval(t); }, []);
  return <blockquote className="ch-line" key={i}>“{LINES[i][0]}”<cite>{LINES[i][1]}</cite></blockquote>;
}

// ---------------------------------------------------------------- page
export default function Chill() {
  const canvas = useRef(null);
  const [now, setNow] = useState(new Date());
  const [rain, setRain] = useState(false);
  const [asleep, setAsleep] = useState(false); // a data saver or a small machine keeps the still picture until asked
  const [waiting, setWaiting] = useState(true);
  const [still] = useState(() => `${['outrun', 'dusk', 'dawn'].includes(load('chillScene', 'outrun')) ? 'outrun' : 'tokyo'}-${load('chillRide', 'car') === 'bike' ? 'bike' : 'car'}`); // the picture that waits for the drive: the ride and the light you left it with
  const [dim, setDim] = useState(load('chillDim', 0.2));
  const [vibe, setVibe] = useState(false);
  const [scene, setScene] = useState(load('chillScene', 'outrun'));
  const [sheet, setSheet] = useState(null); // on a phone: drive | music, open over the row at the bottom
  const [quiet, setQuiet] = useState(false); // vibe on a phone: after a few seconds the row goes too, a touch brings it back
  useAwake(vibe); // nobody touches it for minutes, that is the point
  useEffect(() => {
    if (!sheet) return undefined;
    const away = (e) => { if (e.key ? e.key === 'Escape' : !e.target.closest?.('.ch-drive, .ch-musicbox, .ch-thumb')) setSheet(null); };
    addEventListener('pointerdown', away); addEventListener('keydown', away);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', away); };
  }, [sheet]);
  useEffect(() => {
    setQuiet(false);
    if (!vibe || sheet) return undefined;
    let t = 0; const stay = () => { setQuiet(false); clearTimeout(t); t = setTimeout(setQuiet, 4000, true); };
    stay(); addEventListener('pointerdown', stay); addEventListener('keydown', stay);
    return () => { clearTimeout(t); removeEventListener('pointerdown', stay); removeEventListener('keydown', stay); };
  }, [vibe, sheet]);
  const [shown, setShown] = useState(() => load('chillShown', { timer: true, search: true, music: true, notes: true }));
  // symmetry: the right column ends where the left column's last panel ends
  const leftRef = useRef(null);
  const [rightEnd, setRightEnd] = useState(0);
  useEffect(() => {
    const el = leftRef.current;
    if (!el || !('ResizeObserver' in window)) return undefined;
    const fit = () => {
      const kids = [...el.children].filter((k) => !k.hidden && k.offsetHeight);
      if (!kids.length || innerWidth <= 1100) { setRightEnd(0); return; }
      const bottom = Math.max(...kids.map((k) => k.getBoundingClientRect().bottom));
      const right = el.parentElement.querySelector('.ch-side--r');
      const top = right ? right.getBoundingClientRect().top : 0;
      // never run down into the drive bar
      const bar = el.parentElement.querySelector('.ch-bottom > :first-child');
      const limit = bar ? bar.getBoundingClientRect().top - 12 : innerHeight - 130;
      // the right column needs room for its own cards even when the left one is short (timer hidden)
      const mus = right ? right.querySelector('.ch-music') : null;
      const floor = (mus ? mus.offsetHeight : 0) + (shown.notes ? 212 : 0);
      setRightEnd(Math.max(0, Math.min(Math.max(bottom, top + floor), limit) - top));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el); [...el.children].forEach((k) => ro.observe(k));
    addEventListener('resize', fit);
    fit();
    return () => { ro.disconnect(); removeEventListener('resize', fit); };
  }, [shown]);
  const toggle = (k) => setShown((x) => { const n = { ...x, [k]: !x[k] }; save('chillShown', n); return n; });
  useEffect(() => {
    const k = (e) => { if (e.key.toLowerCase() === 'h' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) setVibe((v) => !v); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const onWet = useCallback((wet) => setRain(wet), []);
  const engine = useCallback(() => canvas.current?.engine, []);
  const [w, locate, say] = useWeather(onWet);
  useEffect(() => { canvas.current?.engine?.configure({ weather: rain ? 'rain' : 'clear' }); }, [rain, waiting]); // the sky often answers before the drive is there

  return (
    <main id="content" className={`chill ${vibe ? 'chill--vibe' : ''}${quiet ? ' chill--quiet' : ''}`}>
      <Nav />
      <GameCanvas
        ref={canvas}
        mode="attract"
        lockTime
        polite
        eager
        autoPause
        className={`chill__bg chill__bg--${still}`}
        onState={(s) => { setAsleep(s === 'still'); setWaiting(s === 'loading'); }}
        config={{ time: load('chillScene', 'outrun'), cruise: load('chillSpeed', 0.8), weather: rain ? 'rain' : 'clear', difficulty: 'chill', effects: 'full', signs: 'tokyo', ...(load('chillRide', 'car') === 'bike' ? { car: 'bike', livery: 0 } : { car: 'vespera', livery: 'white' }) }}
        label="Ambient backdrop: a car on autopilot down a sunset highway"
      />
      <div className="chill__shade" aria-hidden="true" />
      <div className="chill__dim" aria-hidden="true" style={{ opacity: dim }} />
      {/* ambient readout: no card, just light type over the drive */}
      <h1 className="sr-only">Night Shift</h1>
      <div className="ch-ambient" aria-label="Time and weather">
        <Analog t={now} />
        <div>
          <b className="ch-clock">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</b>
          <span className="ch-amb__wx">
            <span role="status">{say || (w.temp != null ? <>{w.glyph} {w.temp}° {w.label.toLowerCase()} · {w.place.toLowerCase()}</> : w.note)}</span>
            {' '}<button type="button" className="ch-link" onClick={locate} aria-label="Use my location for the weather">◎</button>
          </span>
        </div>
      </div>

      {/* tools live on the sides; each one toggles from the dock. Music stays mounted so it keeps playing */}
      <aside className="ch-side ch-side--l" ref={leftRef} aria-label="Timer and search">
        <div hidden={!shown.timer} className="ch-timerbox"><Clockwork /></div>
        <div hidden={!shown.search} className="ch-searchbox">
          <form className="ch-card ch-search" action="https://www.google.com/search" method="get" target="_blank">
            <span className="ch-k">SEARCH THE NET</span>
            <div className="ch-pick"><input name="q" placeholder="Search Google" aria-label="Search Google" autoComplete="off" /><button type="submit" className="ch-btn">GO ↗</button></div>
          </form>
        </div>
        <StreetLine />
      </aside>
      <aside className="ch-side ch-side--r" aria-label="Music and notes" style={rightEnd ? { bottom: 'auto', height: rightEnd } : undefined}>
        <div id="ch-music" className={`ch-musicbox${shown.music ? '' : ' ch-keep'}${sheet === 'music' ? ' is-open' : ''}`}><Music /></div>
        <div hidden={!shown.notes} className="ch-notes-wrap"><Notes /></div>
      </aside>

      <div className={`ch-bottom${sheet === 'drive' ? ' is-open' : ''}`}>
        <Drive engine={engine} asleep={asleep} waiting={waiting} wake={() => canvas.current?.wake()} dim={dim} setDim={setDim} vibe={vibe} setVibe={setVibe} scene={scene} setScene={setScene} />
        <nav className="ch-dock" aria-label="Show or hide tools">
          {[['timer', '◷', 'Timer'], ['search', '⌕', 'Search'], ['music', '♪', 'Music'], ['notes', '✎', 'Notes']].map(([k, g, n]) => (
            <button key={k} type="button" aria-pressed={!!shown[k]} className={shown[k] ? 'on' : ''} onClick={() => toggle(k)} title={`${shown[k] ? 'Hide' : 'Show'} ${n}`}>
              <span aria-hidden="true">{g}</span><i>{n}</i>
            </button>
          ))}
        </nav>
      </div>
      <Thumb sheet={sheet} setSheet={setSheet} vibe={vibe} setVibe={setVibe} />
    </main>
  );
}
