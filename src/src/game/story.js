// REDLINE · every line a player reads during a run lives here. Plain and short: one idea, no wordplay you have to decode.
// The story: ten case files are loose on the Kite Bay Loop tonight. Pick them up before sunrise. Three other couriers want them too.
export const STORY = {
  title: 'Ten case files are loose on the loop tonight. Race the other couriers, and pick them up on the way.',
  fileOpen: 'Case file {n} of 10', fileLast: 'That is all ten',
  police: ['Police behind you', 'Outrun them, or keep moving above 60 km/h'],
  escaped: ['You lost them', 'Boost refilled'],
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
  files: { title: 'All ten files', line: 'Every case file is home. That is the whole portfolio.' },
};
export const HOW = [
  { id: 'steer', keys: '← →', touch: 'Slide your left thumb to steer', text: 'Steer' },
  { id: 'brake', keys: '↓', touch: 'Hold BRAKE before the corner', text: 'Brake before the corner' },
  { id: 'drift', keys: 'SPACE', touch: 'Turn and tap DRIFT', text: 'Turn and tap the handbrake to drift' },
  { id: 'boost', keys: 'SHIFT', touch: 'Tap BOOST', text: 'Drifting fills the boost. Use it' },
];
