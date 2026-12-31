// What a place of the field shows when somebody does something in it (rules: deeds.js, light-race.js; how a part is made: render/light-view.js): the block slides, the landing runs through the deck, the pillars answer or break, the ring goes out.
// The places know nothing of a race, so they are only told. On a map without them, or while they are bare, nothing happens.
const soft = (u) => u * u * (3 - 2 * u);
export function createAnswers(ctx) {
  let out = [0, 0]; const tell = (...a) => ctx.place().city?.call?.(...a);
  return {
    enter() { out = [-1, -1]; tell('hall', 'cut', -1); },
    step(S) { const K = S.light.block; if (!K) return; for (const i of [0, 1]) { const k = i === K.which ? soft(K.k) : 0; if (k !== out[i]) tell('red', 'slide', (out[i] = k), i); } },
    on(e) {
      if (e.type === 'ring') tell('floor', 'take'); else if (e.type === 'leapt') { if (!e.slow) tell('bridge', 'land', e.s); }
      else if (e.type === 'thread') tell('hall', 'cut', e.i); else if (e.type === 'pillar') tell('hall', 'hit', e.i, e.V, e.side); else if (e.type === 'lap' || e.type === 'go') tell('hall', 'cut', -1);
    },
    leave() { for (const i of [0, 1]) tell('red', 'slide', 0, i); },
  };
}
