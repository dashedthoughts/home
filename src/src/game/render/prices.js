// What the effects cost on this very card, as the speed page (#/speed) has measured it. Kept in this browser only, for the ladder: it then knows from the first picture which rung is dear here
// and which is cheap, instead of guessing. It stays a hint: govern.js measures again whenever a rung goes or comes, and a card with another name starts from the guesses.
const KEY = 'nc2:redline-costs';
/** card: its name. pixels: how many the picture had. ms: { fog: 0.2, shadow: 1.1 ... } */
export function keep(card, pixels, ms) { try { localStorage.setItem(KEY, JSON.stringify({ card, pixels, ms })); } catch { /* private mode: next time it guesses again */ } }
/** the same for a picture of another size, or null when nothing is known about this card */
export function known(card, pixels) {
  try { const k = JSON.parse(localStorage.getItem(KEY)); if (!card || k?.card !== card || !(k.pixels > 0) || !(pixels > 0)) return null; const by = pixels / k.pixels; return Object.fromEntries(Object.entries(k.ms).filter(([, v]) => Number.isFinite(v)).map(([id, v]) => [id, v * by])); } catch { return null; }
}
