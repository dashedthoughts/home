// REDLINE · every line a player reads during a run lives here. Plain and short: one idea, no wordplay you have to decode.
// The story: ten case files are loose on the loop tonight, whichever city it is. Pick them up before sunrise. Three other couriers want them too.
export const STORY = {
  title: 'Ten case files are loose on the loop tonight. Race the other couriers, and pick them up on the way.',
  stale: 'Every car now drives on real figures, so lap times start again from today.',
  fileOpen: 'Case file {n} of 10', fileLast: 'That is all ten',
  final: ['Final lap', ''],
  mistake: '{who} braked too late',
};
export const ENDS = {
  win: { title: 'You won', line: 'First home, {gap} clear, with the sun coming up.', alone: 'First home by a long way, with the sun coming up.' },
  podium: { title: '{pos} place', line: 'So close. {who} was only {gap} ahead.', far: '{who} was {gap} up the road.' },
  last: { title: '{pos} place', line: 'Everyone has a first night. Brake earlier, drift more.' },
  trial: { title: 'Lap done', line: 'Your ghost will be waiting.' },
  trialBest: { title: 'New best lap', line: 'That lap is your ghost now.' },
  wreck: { title: 'Wrecked', line: 'The tow truck beat the couriers to you.', files: 'Your files are safe.' },
  busted: { title: 'Busted', line: 'They boxed you in. Next time, do not stop.' },
  zen: { title: 'Sunrise', line: 'Nothing to win. Nice drive, though.' },
  park: { title: 'Parked', line: 'The city is not going anywhere.' },
  slowed: 'A lap with slow time in it does not count as a record.',
  speed: { win: '{v}. Nobody went faster.', lose: '{v}. {who} did {m}.' },
  drift: { win: '{v} points. Nobody scored more.', lose: '{v} points. {who} has {m}.' },
  duel: { won: 'You beat {who}', lost: '{who} won', line: ['First through the gate, by {gap}.', '{who} was first through the gate, by {gap}.'], late: '{who} was home long before you.' },
  files: { title: 'All ten files', line: 'Every case file is home. That is the whole portfolio.' },
};
/** the first line of a race, by kind: what wins it */
export const GOAL = { circuit: '{n} laps', sprint: 'First to the finish wins', duel: 'First through the gate wins', speed: 'Your highest speed counts', drift: 'Your drift points count' };
export const HOW = [
  { id: 'steer', keys: '← →', pad: 'LEFT STICK', touch: 'Slide your left thumb to steer', tilt: 'Turn the phone to steer', text: 'Steer' },
  { id: 'brake', keys: '↓', pad: 'LT', touch: 'Hold BRAKE before the corner', text: 'Brake before the corner' },
  { id: 'drift', keys: 'SPACE', pad: 'X', touch: 'Turn and tap DRIFT', text: 'Turn and tap the handbrake to drift' },
  { id: 'boost', keys: 'SHIFT', pad: 'A', touch: 'Tap NITRO', text: 'Drifting fills the nitrous. Use it' },
];
/** said once to somebody who has driven for a while and never slid: no car does it by itself any more */
export const SLIDE = { text: 'Want to slide? Ask for it', keys: 'Turn and tap Space, or stab the brake with the gas down', pad: 'Turn and tap X, or stab the brake with the gas down', touch: 'Turn and tap Drift' };
/** what a gamepad's buttons are called, and what they do: a hint names what is in the player's hands (engine.js, T.pad) */
export const PAD = { rev: 'RT', yes: '↑', no: '↓', left: 'LB', right: 'RB', skip: 'A skips', back: 'Press the left stick to get back on the road', turn: 'Turn round, or press the left stick', slow: (manual) => `Hold ${manual ? 'B' : 'LB'} to slow time`, bye: ['Y changes the view', 'Down on the cross takes a photo'],
  help: (c, bike) => [['Left stick', c.mode === 'brawl' ? 'Ride' : 'Steer'], ['RT and LT', 'Go and brake'], ...(c.mode === 'brawl' ? [['LB and RB', 'Hit left, hit right']] : []), ['X', 'Handbrake: turn and tap to drift'], ['A', 'Nitrous'], ...(bike ? [['Stick back', 'Hold for a wheelie']] : []), ...(c.mode === 'trial' ? [] : [[c.gears === 'manual' || c.mode === 'brawl' ? 'B' : 'LB', 'Slow time, while the meter lasts']]), ...(c.gears === 'manual' && c.mode !== 'brawl' ? [['RB and LB', 'Gear up, gear down']] : []), ['Y', 'Change the view'], ['Left stick in', 'Back on the road'], ...(c.mode === 'roam' ? [['↑ and ↓', 'Say yes, say no'], ['View', 'Map']] : [['↓', 'Take a photo']]), ['Menu', 'Pause, and drive on']] };

// ---------------------------------------------------------------- one against one
export const DUEL = {
  ways: { otto: 'Waits for your mistake', mira: 'Lives in your slipstream', kurogane: 'Brakes last, shuts the door' }, // how each of them races (racers.js), in a line
  yes: 'Race', no: 'Drive on', length: '{km} km, ends {ends}', win: 'Beaten here', best: 'Best {t}',
  roll: 'Roll up beside {who}', toStart: 'Start in {n}', toGo: 'Finish in {n}', level: 'Side by side', lead: 'You lead by {n} m', trail: '{who} leads by {n} m',
  home: '{who} is through the gate', soon: ['{who} got there first', 'You have {n} seconds to finish'],
  won: 'You beat {who}', lost: '{who} won', by: 'By {m} m, {s}', late: 'You never reached the gate', you: 'You', nowhere: 'no time', newBest: 'Your best time here', first: 'Your first time here',
  next: 'Next: {who}', again: 'Rematch', on: 'Drive on', off: 'Race called off', leave: 'Leave the race',
};

// ---------------------------------------------------------------- free drive
export const ROAM = {
  title: 'Four places, one road. Take any exit, turn round anywhere, find the case files.',
  start: ['Free drive', 'Take any exit'],
  heading: ['Next stop, {name}', ['Road radio: the {road} is moving well tonight.', 'Road radio: {name} ahead. Stay on the {road}.', 'Road radio: long tunnel, then {name}.']],
  chased: 'Road radio: police car in the {road}. Give it room.',
  arrive: ['{name}', 'New roads ahead'],
  run: { first: 'Through the tunnel at {v} on average', best: '{v} through the tunnel. Your best', was: '{v} through the tunnel. Your best is {n}', name: 'Average' },
  allFiles: 'That is all ten on this map', paint: ['New paint: {name}', 'You can change it in a garage'],
  zone: '{n} points', best: 'Your best', old: 'Best {n}', camera: '{v} on camera',
  recover: 'Back on the road',
  found: ['Race found: {name}', 'Stop at the gate to start it'],
  stop: { garage: 'Change car', photo: 'Take a photo', gate: 'Race {name}' }, slow: 'Stop for {name}',
  safe: { hide: 'Hide in {name}', rest: 'Pull in at {name}', slow: 'Slow down for {name}', seen: 'Shake them first', used: 'Shut for now', go: 'Any key to go', tap: 'Tap to go' },
  exit: { 1: 'Exit, keep right', [-1]: 'Exit, keep left' }, cut: { 1: 'Side road, keep right', [-1]: 'Side road, keep left' }, turnIn: 'You are in',
  kinds: { drift: 'Drift spot', camera: 'Speed camera', garage: 'Garage', photo: 'Lookout', safe: 'Safe house', file: 'Case file', race: 'Race' },
  none: 'No record yet',
};
