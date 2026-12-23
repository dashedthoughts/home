// REDLINE · what the police say to each other. Dry, short, original. One caption at a time, most important first.
//   {car} = kind of car, {colour} = its paint, {place} = the district you are in, {unit} = who is talking
export const CAPTAIN = 'Captain Arakawa';
export const RADIO = {
  spotted: ['{colour} {car}, {place}, going far too fast. Following.', 'I have a {colour} {car} in {place}. Not here for the view.', 'Control, a {colour} {car} just went past me. I spilled my tea.'],
  called: ['Reports of a {colour} {car} in {place}. Somebody take a look.', 'Complaints from {place} about a {colour} {car}. Any unit?'],
  follow: ['Still behind the {colour} {car}. They have seen me.', 'This one is not stopping. They never stop.', 'Matching speed. Trying to.'],
  slow: ['This car is older than I am.', 'They are pulling away. I am flat out.'],
  level2: ['Second unit joining in {place}.', 'Two cars on the {colour} {car} now. Box them in.'],
  level3: ['Send the fast ones to {place}.', 'Swift units are on the road.'],
  level4: ['Heavy units and spikes to {place}. Get the helicopter up.', 'All right. Close the road.'],
  level5: ['This is Arakawa. I will take it from here.', 'Arakawa here. I know how this one drives. Stay out of my way.'],
  box: ['I am in front. Close the door behind them.', 'Hold them there. Slow it down.', 'Left side is mine.'],
  brake: ['Braking now.', 'Let us see how good those brakes are.'],
  pit: ['Going for the rear corner.', 'Tapping them round.', 'Turning them.'],
  pitHit: ['They are sideways.', 'That got some attention.'],
  rolling: ['Rolling block ahead. All lanes.', 'We are across the road and slowing.'],
  static: ['Block is set in {place}. One gap, for the ambulance.', 'Road closed in {place}. Mostly.'],
  spikes: ['Spikes are down.', 'Mind the strip, it is one of ours.'],
  spiked: ['They hit the strip. Tyres are gone.', 'Running on the rims now.'],
  through: ['Straight through the gap.', 'They found the gap. Of course they did.'],
  ram: ['Somebody has just driven through my road block.', 'That was a new car.'],
  heavy: ['Anvil rolling.', 'Anvil has them in sight.'],
  heliUp: ['Nightjar overhead. Lamp is on.', 'Nightjar here. I can see all of {place}.'],
  heliLost: ['Lamp has lost them.', 'Under something. I see roof.'],
  heliBack: ['Got them again.', 'There. Light on.'],
  down: ['Unit is out. Driver is fine, only cross.', 'That is one car fewer.', 'I am in the wall. Carry on without me.', 'Send a tow truck. Send two.'],
  oops: ['Too fast. Too fast.', 'I had that corner wrong.', 'Wall.'],
  captainDown: ['Into the wall. Nicely done.', 'My car is finished. I am not.'],
  reads: ['Always the inside line here.', 'Same line as last time.', 'Brakes late here. Wait for it.'],
  lost: ['I have lost them in {place}.', 'No sight of the {colour} {car}.', 'They were right there.'],
  search: ['Check the side roads.', 'Look in the alleys. Look under the bridges.', 'It has to be somewhere in {place}.'],
  found: ['There.', 'Found them. {place}.', '{colour} {car}, moving. Go.'],
  gone: ['Call it off. They are gone.', 'Back to the station. Nobody say a word.', 'We will see that car tomorrow. We always do.'],
  safeSeen: ['I can see you turning in. Nice shutter.', 'They are trying a door. It is not opening.', 'Somebody has a garage here. Watch the shutters.'],
  bored: ['Let them go. I have seen bicycles go faster.', 'This one is only going home. So am I.', 'Call it off. My tea is getting cold.'],
  tired: ['That is enough damage for one night. Everybody back.', 'Call it off. I am not writing up another car.'],
  bust: ['Engine off. Hands where I can see them.', 'That is it. Stay there.'],
  busted: ['Got them. {colour} {car}, {place}. Put the kettle on.', 'It is stopped. Everybody breathe.'],
  loose: ['Out again. Move, move.', 'I had them. I had them.'],
};
export const POLICE_WORDS = {
  title: 'Police', heat: 'Heat', bounty: 'Bounty', best: 'Best chase', hide: 'Lose them', cooling: 'Lie low', search: 'They are looking for you', hidden: 'Hidden. Stay still',
  boxed: 'Boxed in. Get moving', out: 'Boost to break out', flat: 'Tyres gone', takedown: 'Takedown', wrecked: 'They crashed', block: 'Road block',
  heat1: ['Police behind you', 'Break their sight, then lie low'], heat2: ['Heat 2', 'They work in pairs now'], heat3: ['Heat 3', 'Fast cars. Moving road blocks'],
  heat4: ['Heat 4', 'Spikes, heavy trucks, a helicopter'], heat5: ['Heat 5', 'Captain Arakawa wants you herself'],
  escaped: ['You lost them', '{n} bounty is yours'], busted: ['Busted', '{n} bounty gone'], bored: ['They gave up on you', '{n} bounty is yours'],
  safeIn: ['Hidden', '{n} bounty banked. Car mended'], safeRest: ['Car mended', 'Good as new'], safeShutSeen: ['The shutter stays shut', 'They saw you turn in'], safeShutUsed: ['Shut for now', 'Try the next one'],
  safeWay: ['{n} m on the left', '{n} m', '{n} m on the right'], safeWait: 'Opens in {t}', safeShake: 'Shake them first', banked: 'Banked',
  sign: ['Gap on the left', 'Gap in the middle', 'Gap on the right'], behind: '{n} m',
  flag: 'They were still behind you at the line. {n} of that bounty came with you.', slipped: 'You parked where they could not see you. {n} of that bounty is from the last chase.', kept: 'You stopped with the police still on you. They kept {n} bounty.',
};
const hsl = (hex) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, h = !d ? 0 : a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? d / (1 - Math.abs(a + i - 1)) : 0, (a + i) / 2]; };
/** what a policeman would call this paint */
export function colourWord(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return 'dark';
  const [h, s, l] = hsl(hex);
  if (l < 0.07) return 'black'; if (s < 0.24) return l > 0.72 ? 'white' : l > 0.3 ? 'grey' : 'black';
  return h < 14 || h > 340 ? 'red' : h < 40 ? 'orange' : h < 68 ? 'yellow' : h < 170 ? 'green' : h < 255 ? 'blue' : h < 300 ? 'purple' : 'pink';
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const SMALL = { pa: 'PA' };
export const placeWord = (name) => (name || 'the city').toLowerCase().split(' ').map((w, i) => SMALL[w] || (i && w === 'the' ? w : cap(w))).join(' ').replace(/^The /, 'the ');
/** fills a line in, and starts every sentence with a capital */
export const speak = (line, o) => line.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '').replace(/(^|[.?] )([a-z])/g, (_, a, b) => a + b.toUpperCase());
