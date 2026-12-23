import { can, toggle, useFullscreen } from '../lib/fullscreen.js';

const ICON = {
  loud: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11',
  mute: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  small: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  back: 'M14.5 5.5L8 12l6.5 6.5',
};
const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

/** The one row every game has on its title and in its pause menu, never while playing: Sound, Full screen, Back to the arcade.
    sound, onSound(next): leave them out if there is nothing to mute. onExit: save first, then go; without it, it is a plain link.
    Colours come from the game: it takes the text colour it stands in, or --bar-ink, --bar-bg, --bar-edge. */
export default function GameBar({ sound, onSound, onExit, className = '' }) {
  const full = useFullscreen(), back = <><Icon d={ICON.back} /><span>Back to the arcade</span></>;
  return (
    <div className={`gamebar ${className}`} role="group" aria-label="Sound, screen and the way out">
      {onSound && <button type="button" aria-pressed={!!sound} aria-label="Sound" title={sound ? 'Sound is on' : 'Sound is off'} onClick={() => onSound(!sound)}><Icon d={sound ? ICON.loud : ICON.mute} /><span className="gamebar__more">{sound ? 'Sound on' : 'Sound off'}</span></button>}
      {can() && <button type="button" aria-pressed={full} aria-label="Full screen" title="Full screen (Alt + Enter)" onClick={toggle}><Icon d={full ? ICON.small : ICON.full} /><span className="gamebar__more">{full ? 'Leave full screen' : 'Full screen'}</span></button>}
      {onExit ? <button type="button" className="gamebar__out" onClick={() => onExit()}>{back}</button> : <a className="gamebar__out" href="#/arcade">{back}</a>}
    </div>
  );
}
