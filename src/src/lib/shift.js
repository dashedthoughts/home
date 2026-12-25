// NIGHT SHIFT's small rules, without a page: test/shift.test.mjs holds them.
/** START, PAUSE or RESUME was pressed: a clock that has run out starts over, it does not ring again at 00:00 */
export const press = ({ on, left, total }) => ({ on: !on, left: !on && left <= 0 ? total : left });
export const word = ({ on, left, total }) => (on ? 'PAUSE' : left <= 0 ? 'AGAIN' : left < total ? 'RESUME' : 'START');
export const state = ({ on, left, total }) => (on ? '' : left <= 0 ? 'TIME IS UP' : left < total ? 'PAUSED' : 'READY');
