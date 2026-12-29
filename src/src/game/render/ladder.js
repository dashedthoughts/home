// THE LADDER. Everything that was laid over the plain picture stands on a rung of its own. When the card is short of time the picture never gets smaller first:
// the effects go, from the last rung down, and only when none is left may the sharpness follow (govern.js decides, this file only knows who stands).
// Pure numbers, no screen: test/govern.test.mjs climbs it. engine.js walks it once a picture and writes what stands into the uniforms uFx* (lib.js).
//   on('shadow') 0..1, eased over half a second, so nothing ever pops. An effect that reads 0 must cost nothing: skip its pass, and its sum in the shader

/** From the one that stays longest to the one that goes first. ms: a guess at what it costs a quick card at 2560 x 1400, only until it has been measured.
 *  low: LOW, phones and the home page have it as well. That is for what lies in the shaders anyway and costs next to nothing there; those never take a step */
export const LADDER = [
  { id: 'fog', ms: 0.15, low: true }, { id: 'coat', ms: 0.2, low: true }, { id: 'relief', ms: 0.5 },
  { id: 'shadow', ms: 1.2 }, { id: 'ao', ms: 0.7 }, { id: 'rays', ms: 0.5 }, { id: 'blur', ms: 0.6 },
  { id: 'beam', ms: 0.4 },
  { id: 'night', ms: 0.35 },
  { id: 'skin', ms: 0.1 }, { id: 'sky', ms: 0.2 },
];
const EASE = 0.5, N = LADDER.length, AT = Object.fromEntries(LADDER.map((r, i) => [r.id, i]));

/** strong: a real graphics card. phone, lite (the home page), quality 'low': none of the rungs that take a pass of their own */
export function createLadder({ strong = false, phone = false, lite = false, quality = 'balanced' } = {}) {
  let top = 0, level = 0, pins = null, held = null; const now = new Float32Array(N), ms = LADDER.map((r) => r.ms);
  const wants = (i) => (pins ? pins.has(LADDER[i].id) : !held?.has(LADDER[i].id) && (i < level || (!top && !!LADDER[i].low)));
  const api = {
    get level() { return level; }, get top() { return top; }, get pinned() { return pins ? [...pins] : null; },
    /** how much of it is there, 0..1 */
    on: (id) => now[AT[id]] ?? 0,
    /** another quality, or the start of a drive. from: how many stand at once, all when left out (a small card: only what lies in the shaders, and it climbs if it is quick) */
    reset(o = {}) {
      if (o.strong != null) strong = o.strong; if (o.phone != null) phone = o.phone; if (o.lite != null) lite = o.lite; if (o.quality != null) quality = o.quality;
      top = phone || lite || quality === 'low' ? 0 : N; level = Math.min(top, o.from ?? (strong ? N : AT.relief + 1)); if (o.now) for (let i = 0; i < N; i++) now[i] = +wants(i);
    },
    /** n rungs down. False when there is none left */
    down(n = 1) { if (!level) return false; level = Math.max(0, level - n); return true; },
    up() { if (level >= top) return false; level++; return true; },
    /** a list of those whose shaders are not there yet: they stand at nought whatever the level says, and fade in when they are let go (null) */
    hold(l) { held = l?.length ? new Set(l) : null; }, get held() { return held ? [...held] : null; },
    /** ms of the card's time that those will take when they come */
    get owed() { let c = 0; if (held) for (let i = 0; i < level; i++) if (held.has(LADDER[i].id)) c += ms[i]; return c; },
    /** what the next one up, or the one that would go first, is thought to cost: ms of the card's time */
    cost: (i) => ms[i] ?? 0, learn(i, v) { if (i >= 0 && i < N && v > 0) ms[i] = v; },
    /** measured on this card (prices.js): ms by name. Held within four times of the guess either way, for a card that dozed or was busy while it was asked must not turn the ladder's head */
    know(v) { LADDER.forEach((r, i) => { const p = v?.[r.id]; if (Number.isFinite(p)) ms[i] = Math.min(r.ms * 4, Math.max(r.ms / 4, p)); }); },
    /** the names of all that this machine may have */
    get mine() { return LADDER.filter((r) => top || r.low).map((r) => r.id); },
    /** for pictures and tests: 'all', 'none', a list ['shadow', 'ao'] or 'shadow+ao', a number of rungs. null = as it was. At once, without easing */
    pin(p) {
      if (p == null || p === '') { if (pins) { pins = null; for (let i = 0; i < N; i++) now[i] = +wants(i); } return; }
      const l = p === 'all' ? LADDER.map((r) => r.id) : p === 'none' ? [] : typeof p === 'number' ? LADDER.slice(0, p).map((r) => r.id) : Array.isArray(p) ? p : String(p).split(/[+, ]+/);
      for (const id of l) if (!(id in AT)) throw new Error(`no such rung: ${id}. There are ${LADDER.map((r) => r.id).join(' ')}`);
      pins = new Set(l); for (let i = 0; i < N; i++) now[i] = +wants(i);
    },
    /** once a picture, dt in seconds */
    step(dt) { for (let i = 0; i < N; i++) { const to = +wants(i), d = to - now[i]; if (d) now[i] = Math.abs(d) <= dt / EASE ? to : now[i] + Math.sign(d) * (dt / EASE); } },
    /** { fog: 1, shadow: 0.4 ... } */
    all: () => Object.fromEntries(LADDER.map((r, i) => [r.id, +now[i].toFixed(2)])),
  };
  api.reset({ now: true }); return api;
}
