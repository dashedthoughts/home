// NIGHT SHIFT's small rules, without a page: test/shift.test.mjs holds them.
/** START, PAUSE or RESUME was pressed: a clock that has run out starts over, it does not ring again at 00:00 */
export const press = ({ on, left, total }) => ({ on: !on, left: !on && left <= 0 ? total : left });
export const word = ({ on, left, total }) => (on ? 'PAUSE' : left <= 0 ? 'AGAIN' : left < total ? 'RESUME' : 'START');
export const state = ({ on, left, total }) => (on ? '' : left <= 0 ? 'TIME IS UP' : left < total ? 'PAUSED' : 'READY');
/** ms until the weather is asked for again: a quarter of an hour, or sooner after a refusal (1, 2, 4, 8 minutes, so that nobody is pestered) */
export const askAgain = (fails) => 60e3 * (fails ? Math.min(15, 2 ** (fails - 1)) : 15);
