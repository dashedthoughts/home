// WHEN THE GARAGE OPENS. Pure numbers, no screen (test/open.test.mjs). A card builds its shaders when it likes, and one that is late, or never answers, must not keep the door shut:
// for a wall or a sign something plain can stand in (plain.js), so after a while the passes, your car and the ground are enough.
/** milliseconds. plain: then the stand-ins are asked for. core: then it opens without the rest. passes: then even your car may be a plain one. stop: then it opens whatever is missing. across: how long the drawings may take after the last shader.
 *  hands: how many shaders a card is given at once beside those it cannot do without. More than it has hands for only makes the ones that matter wait */
export const OPEN = { plain: 1500, core: 2500, passes: 9000, stop: 15000, across: 2500, hands: Math.max(4, Math.min(12, (globalThis.navigator?.hardwareConcurrency || 8) >> 1)) };
/** t: since it was asked for. there: its drawings are across. done, at: every shader of the first picture is there, and since when. passes, core: those of them. garage: somebody is waiting for a car, not for a view of the city */
export const opens = ({ t, there, done, at, passes, core, garage = true }) => (done && there) || t > OPEN.stop || (!!at && t > at + OPEN.across) || (garage && there && ((core && t > OPEN.core) || (passes && t > OPEN.passes)));
