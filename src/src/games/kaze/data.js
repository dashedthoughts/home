// KAZE data: chapters, foes, attacks, difficulty, haiku and narration. Shared by sim and renderer. No DOM.
export const DIFF = {
  // react: the minimum telegraph (seconds from glint to the hit frame) any attack may have on this difficulty.
  // lead: the glint comes this long before the blow, whatever the attack: the body warns, the glint says now. dodge: how long a
  // fresh roll protects him; hold: how long a tapped guard stays up. oneBlow: a single blow may take all his health.
  story: { id: 'story', name: 'Story', hp: 6, lead: 0.48, dodge: 0.42, hold: 0.42, parry: 0.26, react: 0.48, wind: 1.3, standoff: 0.62, feint: 0.6, aggr: 0.7, dmg: 1, rec: 1.15, guard: 5, chip: 0 },
  blade: { id: 'blade', name: 'Blade', lead: 0.42, boss2: 2, heal: 1, rec: 0.85, guard: 3, chip: 1, hp: 4, parry: 0.17, react: 0.4, wind: 1, standoff: 0.42, feint: 1, aggr: 1.35, dmg: 1 },
  lethal: { id: 'lethal', name: 'Lethal', lead: 0.36, oneBlow: 1, hp: 3, parry: 0.13, react: 0.3, wind: 0.82, standoff: 0.3, feint: 1.4, aggr: 1.3, dmg: 2, rec: 0.75, guard: 2, chip: 1, heal: 1 },
};

// wind: telegraph seconds (glint to hit), act: hit frames, rec: recovery, reach in px, red: unblockable (dodge or jump),
// low: a sweep you can jump, dash: lunge distance during the hit, next: combo follow-up (it gets its own telegraph).
export const ATK = {
  cut: { wind: 0.55, act: 0.12, rec: 0.6, reach: 96, dmg: 1 },
  combo: { wind: 0.55, act: 0.12, rec: 0.22, reach: 96, dmg: 1, next: 'cut2' },
  cut2: { wind: 0.44, act: 0.12, rec: 0.65, reach: 100, dmg: 1 },
  thrust: { wind: 0.6, act: 0.14, rec: 0.75, reach: 168, dmg: 1 },
  dthrust: { wind: 0.55, act: 0.12, rec: 0.25, reach: 168, dmg: 1, next: 'thrust' },
  lunge: { wind: 0.75, act: 0.22, rec: 1.0, reach: 120, dash: 140, dmg: 2, red: 1 },
  sweep: { wind: 0.7, act: 0.16, rec: 0.85, reach: 175, dmg: 1, red: 1, low: 1 },
  shoot: { wind: 0.85, act: 0.06, rec: 0.95, arrow: 620, dmg: 1 },
  overhead: { wind: 0.85, act: 0.14, rec: 0.95, reach: 118, dmg: 2 },
  bash: { wind: 0.65, act: 0.16, rec: 0.85, reach: 96, dmg: 1, red: 1, push: 170 },
  flurry: { wind: 0.5, act: 0.1, rec: 0.18, reach: 96, dmg: 1, next: 'flurry2' },
  flurry2: { wind: 0.44, act: 0.1, rec: 0.18, reach: 96, dmg: 1, next: 'flurry3' },
  flurry3: { wind: 0.46, act: 0.12, rec: 0.75, reach: 104, dmg: 1 },
  rthrust: { wind: 0.65, act: 0.16, rec: 0.85, reach: 110, dash: 80, dmg: 1, red: 1 },
};

// Foe archetypes. moves: weighted picks. guard: how many blocked hits his guard takes before it breaks (0 = never guards;
// a heavy cut counts twice). settle: seconds standing square to the ronin before the guard is up. shield: the guard is a
// front shield (a heavy cut breaks it outright, quick cuts fill it). armor: trades through quick cuts while committed.
export const FOES = {
  bandit: { hp: 3, w: 30, speed: 105, range: 88, guard: 3, settle: 0.32, moves: [['cut', 3], ['combo', 2]] },
  spear: { hp: 3, w: 30, speed: 85, range: 150, guard: 3, settle: 0.4, moves: [['thrust', 3], ['lunge', 1]] },
  archer: { hp: 2, w: 28, speed: 95, range: 420, keep: [270, 335], guard: 0, moves: [['shoot', 1]] },
  brute: { hp: 4, w: 42, speed: 64, range: 96, guard: 3, settle: 0.45, shield: 1, armor: 1, moves: [['overhead', 3], ['bash', 2]] },
  duelist: { hp: 3, w: 30, speed: 125, range: 92, guard: 4, settle: 0.2, feint: 0.3, moves: [['cut', 2], ['flurry', 2], ['rthrust', 1]] },
};

// boss2: his blows in the second phase, times this and rounded to whole strokes (1.4: only the heavy ones grow); recs: a longer
// recovery after one move.
export const BOSSES = {
  gonroku: { jp: '竹割りの権六', name: 'Gonroku the Bamboo-Splitter', look: 'bandit', hp: 17, boss2: 1.5, w: 32, speed: 120, range: 92, guard: 4, settle: 0.28,
    p1: [['cut', 5], ['combo', 1]], p2: [['combo', 2], ['flurry', 2], ['lunge', 2]], feint: [0, 0.12] },
  ono: { jp: '案山子の大野', name: 'Ōno the Scarecrow', look: 'spear', hp: 23, boss2: 1.4, recLong: 1.5, w: 32, speed: 95, range: 150, guard: 4, settle: 0.3,
    p1: [['thrust', 3], ['sweep', 2]], p2: [['dthrust', 2], ['lunge', 2], ['sweep', 2], ['thrust', 1]], feint: [0.08, 0.2] },
  shizu: { jp: '門番の静', name: 'Shizu the Gatekeeper', look: 'duelist', hp: 27, boss2: 1.5, w: 30, speed: 140, range: 92, guard: 4, settle: 0.2,
    p1: [['cut', 2], ['flurry', 2], ['combo', 1]], p2: [['flurry', 2], ['rthrust', 2], ['combo', 2]], feint: [0.3, 0.5] },
  hyoe: { jp: '灯籠の兵衛', name: 'Hyōe of the Lanterns', look: 'brute', hp: 19, boss2: 1, recs: { overhead: 1.4, combo: 1.5 }, w: 44, speed: 70, range: 100, guard: 4, settle: 0.35, armor: 1,
    p1: [['overhead', 3], ['bash', 1], ['sweep', 1]], p2: [['overhead', 2], ['bash', 2], ['combo', 2]], shieldP2: 1, feint: [0, 0.1] },
  sotetsu: { jp: '早瀬宗鉄', name: 'Hayase Sōtetsu', look: 'master', hp: 31, boss2: 1.5, w: 30, speed: 135, range: 94, guard: 4, settle: 0.2,
    p1: [['cut', 2], ['combo', 2], ['rthrust', 1], ['thrust', 1]], p2: [['flurry', 3], ['lunge', 2], ['sweep', 1], ['overhead', 1]], feint: [0.3, 0.55] },
};

// What answers what, by the weight of things. Steel meets steel: a cut or a thrust can be parried. A club crushes a raised
// blade: slip it. A sweep at the shins: jump it. An arrow is too small and too fast for a blade: the wind turns it, or roll.
export const CRUSH = { brute: 1, hyoe: 1 };
export function answerTo(f, atk) { const A = ATK[atk] || {}; return A.arrow ? 'wind' : A.low ? 'jump' : A.red || CRUSH[f.boss || f.type] ? 'dodge' : 'parry'; }
// what answers it with this weapon in his hands: the Splitter is heavy enough to stop a club (and only a club)
export function answerWith(f, atk, arm) { const how = answerTo(f, atk); return how === 'dodge' && CRUSH[f.boss || f.type] && ARMS[arm] && ARMS[arm].parry.crush ? 'parry' : how; }
// how much of him there is to move
export const MASS = { bandit: 1, spear: 1, archer: 0.8, duelist: 0.9, brute: 2.2, gonroku: 1.7, ono: 1.1, shizu: 0.9, hyoe: 2.6, sotetsu: 1.1 };

// The four things he can carry. Each is given to him by someone he has beaten, and each answers danger its own way.
// parry: what a timed guard turns ('steel' cuts and thrusts, 'crush' clubs and heavy blows); win: how wide that window is;
// arrows: what a raised guard does to an arrow ('through', 'drop' it knocks it down, 'return' a timed guard throws it back).
// gm: how much each blocked cut fills a guard; push: how far a landed cut throws a man. parryRes: the resolve a clean parry
// gives back (the sword he was raised with gives a whole gourd, the others half).
const S3 = (a, b, c) => [a, b, c];
export const ARMS = {
  sword: { jp: '早瀬', name: 'The Hayase blade', short: 'Blade', fig: null, from: null, note: 'Turns steel. Every clean parry fills a gourd of resolve.', parryRes: 1,
    slash: S3({ wind: 0.07, act: 0.08, rec: 0.24, reach: 104 }, { wind: 0.07, act: 0.08, rec: 0.26, reach: 104 }, { wind: 0.12, act: 0.1, rec: 0.42, reach: 112 }), heavy: { wind: 0.36, act: 0.1, rec: 0.46, reach: 122 }, counter: { wind: 0.08, act: 0.12, rec: 0.34, reach: 150 },
    dmg: 1, hdmg: 2, gm: 1, push: 1, parry: { steel: 1 }, win: 1, arrows: 'through', step: 70, run: 1 },
  split: { jp: '竹割', name: 'The Splitter', short: 'Splitter', fig: 'r_split', from: 'gonroku', note: 'Slow and heavy. Breaks guards, and it can meet a club.', parryRes: 0.5,
    slash: S3({ wind: 0.17, act: 0.1, rec: 0.36, reach: 112 }, { wind: 0.17, act: 0.1, rec: 0.38, reach: 112 }, { wind: 0.26, act: 0.12, rec: 0.52, reach: 122 }), heavy: { wind: 0.48, act: 0.12, rec: 0.58, reach: 140, dash: 260 }, counter: { wind: 0.1, act: 0.12, rec: 0.36, reach: 130 },
    dmg: 1.7, hdmg: 3.4, gm: 2, push: 1.7, parry: { steel: 1, crush: 1 }, win: 0.95, arrows: 'through', step: 100, run: 0.9 },
  spear: { jp: '案山子', name: 'The Scarecrow Spear', short: 'Spear', fig: 'r_spear', from: 'ono', note: 'Keeps them far away. Its wheel knocks arrows down.', parryRes: 0.5,
    slash: S3({ wind: 0.11, act: 0.08, rec: 0.28, reach: 158 }, { wind: 0.11, act: 0.08, rec: 0.3, reach: 162 }, { wind: 0.2, act: 0.12, rec: 0.46, reach: 158 }), heavy: { wind: 0.38, act: 0.1, rec: 0.46, reach: 168 }, counter: { wind: 0.09, act: 0.12, rec: 0.34, reach: 185 },
    dmg: 0.9, hdmg: 2, gm: 1, push: 1.35, parry: { steel: 1 }, win: 0.7, arrows: 'drop', step: 45, run: 0.96 },
  fans: { jp: '鉄扇', name: 'The Gatekeeper Fans', short: 'Fans', fig: 'r_fans', from: 'shizu', note: 'Close and quick. A timed guard throws arrows back.', parryRes: 0.5,
    slash: S3({ wind: 0.05, act: 0.07, rec: 0.17, reach: 84 }, { wind: 0.05, act: 0.07, rec: 0.18, reach: 86 }, { wind: 0.1, act: 0.09, rec: 0.32, reach: 98 }), heavy: { wind: 0.3, act: 0.1, rec: 0.4, reach: 150 }, counter: { wind: 0.08, act: 0.12, rec: 0.32, reach: 130 },
    dmg: 0.7, hdmg: 1.4, gm: 0.7, push: 0.7, parry: { steel: 1 }, win: 1.35, arrows: 'return', step: 105, run: 1.08 },
};
export const ARM_ORDER = ['sword', 'split', 'spear', 'fans'];
export const armsAt = (ch) => ARM_ORDER.filter((a, i) => i <= ch);

// Combat rules (sim.js hurtFoe). Every number here is something the player can see happen.
export const COMBAT = {
  slipT: 0.7, slipOver: 0.4, slipBonus: 1, // a blow dodged at the last moment: he overextends this much longer and the next cut within slipT bites deeper
  gustV: 1150, gustR: 520, gustCd: 2.4, gustTurn: 190, gustPush: 260, // the fighting gust: front speed, reach, cooldown; an arrow this close when it is called goes back to its archer; light men are pushed
  domino: 130, // a man thrown faster than this into another knocks him off balance
  slash: 1, heavy: 2, counter: 3, arrow: 2, // damage of a landed cut on a regular foe
  bossQuick: 0.65, // a landed quick cut on a boss, as a share of a normal hit
  riposteBoss: 3, // a riposte on an opened boss (regular foes die to it)
  dodgeRest: 0.75, dodgeTired: 0.1, dashTired: 0.16, // breath: a roll begun this soon after the last one barely protects him (a tired dash, only while he crosses)
  turnReach: 220, // behind his guard he turns to a man this close at his back
  setAt: 170, // a man who has seen him stops this far off and sets his feet, guard up, before he comes on
  maxFoes: 2, hintRead: 2.4, sight: 430, // never more than this many in a fight at once (the rest wait their turn); nobody shoots from further away
  surpriseBossStun: 0.5, // a boss caught before he has fought: a full cut and a long stagger (regular foes die)
  bossFlinch: 0.22, // the first landed quick cut of a combo staggers a boss this long
  bossPoise: 1.4, // after that flinch he will not flinch again from quick cuts for this long
  bossAnswer: [0.12, 0.55], // a boss back on his feet (from a flinch or an opening) attacks again this soon (seconds, min..max)
  stun: 0.32, stagger: 0.9, // a regular foe's flinch from a quick cut, and from a heavy one
  block: 0.3, recoil: 0.28, // a block: the foe holds the parry pose this long; the ronin cannot cut again this long
  posture: { slash: 0.2, heavy: 1, counter: 1.5 }, // landed hits fill a boss's guard meter too
  postureRest: 2, postureEbb: 0.7, // seconds without pressure before the meter ebbs, then pips per second
  openBroken: 1.25, openBrokenBoss: 0.95, // how long a broken guard stays open for the riposte
  // parry: the window (DIFF.parry) is measured from the key press; parryEarly widens it for a press a little early,
  // parryHold keeps a tapped guard up that long, parrySpam: a press this soon after the last one opens no new window
  // standoff draw: the tell (cue drawtell) comes this long before the release window opens; a release up to drawGrace
  // before the window opens or after it closes still wins; the first standoff runs its clock at drawTeachSlow from the tell
  drawTell: 0.42, drawGrace: 0.08, drawTeachSlow: 0.4,
  parryEarly: 0.1, parryHold: 0.32, parrySpam: 0.45, parryWaste: [1, 0.9, 0.5, 0.25], parryCalm: 1.1, // a guard thrown up when nobody has shown the glint is a guess: each guess narrows the next window, and one is forgiven every parryCalm seconds
  bossIntro: 1.4, introGap: 200, // a boss speaks from this far away before the duel begins (speech()); after a death he only waits this long
  dashT: 0.16, // the dash through a foe crosses in this long (ease-out), the rest of the dodge is the skid and recovery
  turnT: 0.12, // a foe whose back is to the ronin turns to face him after this long
  vaultReach: 140, vaultPast: 110, // a dodge toward a foe this close dashes through him, landing this far past his hip
  passPast: 120, passDash: 0.12, passHold: 0.16, passSheathe: 0.9, // the standoff pass: lands this far beyond him; dash, held extreme, sheathe
  foeGap: 200, bigGap: 240, // between two men on the same side of him: a man and his blade are 130 to 190 wide, so the one who waits stands clear behind the one who fights (a man with a club needs more room)
  kneelGap: 110, // a beaten master is left his piece of ground: nobody walks onto a man who is kneeling
  space: 112, bodyMin: 64, // hips apart: where a foe holds at rest, and the closest anyone gets (a roll passes under)
  reachIn: 30, // a melee foe starts his windup from this far outside his reach (he closes it while winding)
  caughtT: 0.55, // a boss's blow that lands while the ronin is mid-swing (he cut into the glint) leaves him reeling this long, and spills the resolve he was gathering
  // pace: recovery after a strike (x the attack's rec) and the pause before the next one (x a 0.4..1.3 s roll), [phase 1, phase 2]
  bossRec: [0.9, 0.8], bossReady: [0.9, 0.45], foeRec: 0.8, foeReady: 0.7,
};

// Ground profiles are [x, height] (height up, px). Events are triggered as the ronin reaches them.
export const CHAPTERS = [
  {
    id: 1, key: 'bamboo', jp: '竹の朝', en: 'Bamboo Morning', accent: '#8fae74', paper: '#efe8d5', ground: 'grass', len: 6600, wind: 0.45,
    groundPts: [[0, 0], [1500, 10], [2400, -10], [3300, 20], [4200, 46], [4750, 46], [5200, 20], [6600, 20]],
    ev: [
      { t: 'shrine', x: 300 }, { t: 'fight', x: 1250, foes: ['bandit'], say: 'Put that down, and walk on.' }, { t: 'hidden', x: 2050, id: 'c1h' },
      { t: 'fight', x: 2750, foes: ['bandit', 'bandit'] }, { t: 'standoff', x: 3450, foes: ['bandit'], feints: [0, 0] },
      { t: 'shrine', x: 3950 }, { t: 'haiku', x: 4480 }, { t: 'fight', x: 5100, foes: ['bandit', 'archer'] },
      { t: 'shrine', x: 5700 }, { t: 'boss', x: 6150, boss: 'gonroku' },
    ],
  },
  {
    id: 2, key: 'terraces', jp: '黄金の棚田', en: 'Golden Terraces', accent: '#c8963a', paper: '#f0e3c6', ground: 'earth', len: 6900, wind: 0.35,
    groundPts: [[0, 0], [800, 0], [900, -22], [1700, -22], [1800, -44], [2600, -44], [2700, -22], [3600, -22], [3700, 0], [4800, 0], [4900, 22], [6900, 22]],
    ev: [
      { t: 'shrine', x: 260 }, { t: 'haiku', x: 960 }, { t: 'fight', x: 1500, foes: ['spear'], say: 'Ten years we have watched this road.' },
      { t: 'fox', x: 1950, path: [2280, 2620], id: 'fox1' },
      { t: 'fight', x: 3050, foes: ['bandit', 'spear'] }, { t: 'standoff', x: 3650, foes: ['bandit', 'bandit'], feints: [0, 1] },
      { t: 'shrine', x: 4150 }, { t: 'fight', x: 5100, foes: ['spear', 'archer'] },
      { t: 'shrine', x: 5950 }, { t: 'boss', x: 6420, boss: 'ono' },
    ],
  },
  {
    id: 3, key: 'torii', jp: '千の鳥居', en: 'A Thousand Gates', accent: '#c4442b', paper: '#ece8de', ground: 'stone', len: 6900, wind: 0.3,
    groundPts: [[0, 0], [600, 0], [1400, 120], [1850, 120], [2600, 250], [3050, 250], [3800, 370], [4350, 370], [5100, 480], [6600, 480], [6900, 480]],
    ev: [
      { t: 'shrine', x: 250 }, { t: 'standoff', x: 1000, foes: ['bandit', 'duelist'], feints: [1, 2], say: 'Forty of us started. Hand it over.' }, { t: 'hidden', x: 1750, id: 'c3h' },
      { t: 'fight', x: 2450, foes: ['archer', 'bandit'] },
      { t: 'shrine', x: 3250 }, { t: 'haiku', x: 3500 }, { t: 'fight', x: 4150, foes: ['brute'] }, { t: 'fight', x: 4850, foes: ['brute', 'archer'] },
      { t: 'shrine', x: 5450 }, { t: 'boss', x: 5980, boss: 'shizu' },
    ],
  },
  {
    id: 4, key: 'snow', jp: '雪の峠', en: 'The Snow Pass', accent: '#6d8fb4', paper: '#e7e6e1', ground: 'snow', len: 7000, wind: 0.75,
    groundPts: [[0, 0], [1000, 30], [2000, 10], [3000, 60], [4000, 40], [5000, 80], [6000, 60], [7000, 60]],
    ev: [
      { t: 'shrine', x: 250 }, { t: 'fight', x: 1000, foes: ['duelist', 'archer'], say: 'The lord is dead. We still want it.' },
      { t: 'fox', x: 1700, path: [2020, 2380], id: 'fox2' },
            { t: 'shrine', x: 3950 }, { t: 'haiku', x: 4450 }, { t: 'standoff', x: 5250, foes: ['bandit', 'spear', 'duelist'], feints: [1, 2] },
      { t: 'shrine', x: 6000 }, { t: 'boss', x: 6500, boss: 'hyoe' },
    ],
  },
  {
    id: 5, key: 'castle', jp: '暁の城', en: 'Castle at Daybreak', accent: '#d48a9c', paper: '#f1e7e0', ground: 'wood', len: 6700, wind: 0.4,
    groundPts: [[0, 0], [1900, 0], [2300, 14], [4200, 30], [6200, 14], [6700, 14]],
    bridge: [2200, 6500],
    ev: [
      { t: 'shrine', x: 260 }, { t: 'fight', x: 950, foes: ['duelist', 'bandit'] }, { t: 'standoff', x: 1750, foes: ['duelist', 'duelist', 'duelist'], feints: [2, 3] },
      { t: 'shrine', x: 2350 }, { t: 'fight', x: 3100, foes: ['brute', 'archer'] }, { t: 'haiku', x: 3900 },
      { t: 'shrine', x: 4700 }, { t: 'boss', x: 5600, boss: 'sotetsu' },
    ],
  },
];

export function groundH(ch, x) {
  const P = CHAPTERS[ch].groundPts;
  if (x <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const a = P[i - 1], b = P[i], t = (x - a[0]) / (b[0] - a[0]), u = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * u; }
  return P[P.length - 1][1];
}

// The through-line: years ago you took the old master's sword and left. Tonight the wind turned and you walk home.
// The people on the road are old friends he asked to stand in your way; none of them wants to stop you. At the end the
// master never mentions the sword. He asks whether you have eaten.
// The story, in one breath. Soldiers burned the Hayase school. Ren, sixteen, ran with the master's sword and has thought
// himself a thief for ten years. A letter calls him home. Each person on the road saw one piece of that night; the last one
// has the piece that matters. (scenes.js paints the night five times over, once for each of them.)
export const PROLOGUE = [
  'Ten years ago soldiers came to the Hayase school at night, and it burned.',
  'You were sixteen. You ran, with the master\'s sword in your arms.',
  'You have called yourself a thief ever since.',
  'Then a letter. "Come home. Bring the sword. They will ask you why."',
];
export const OPENINGS = [
  'The bamboo is taller than when you left. It did not wait for you.',
  'Someone has kept the paddies full. The frogs are louder than your footsteps.',
  'A thousand gates, and somebody sweeps every one. You used to help.',
  'Snow keeps every footprint until morning. Yours only go one way.',
  'The cherry by the well has flowered. Nobody told it to.',
];
// kept for the narration screen: prologue first, then the opening of the chapter you are walking into
export const NARRATION = [PROLOGUE.join(' '), ...OPENINGS.slice(1)];

// what each of them saw that night, told on the way to the next chapter
export const MEMORIES = [
  ['What Gonroku saw: the roof coming down, and the smallest ones under his coat.', 'He counted heads at the river. One was missing. He has been angry for ten years because he counted you.'],
  ['What \u014cno saw: soldiers who walked past the silver, the rice and the children.', 'They only ever asked one thing. Where is the sword?'],
  ['What Shizu saw: a barefoot boy at the gate, carrying something too long for him.', 'And forty torches, turning to follow him.'],
  ['What Hy\u014de saw: forty pilgrims who asked him to light the pass. They were not pilgrims.', 'He never slept well again. So he lights it for everyone.'],
];
export const ENDING = [
  'You were never a thief. You were the only one fast enough.',
  'He did not ask for the sword. He asked whether you had eaten.',
  'Outside, the wind went on north without you. You let it.',
];
// The night, told in pictures (scenes.js): which painting is up, which words sit under it, and when, in seconds.
// One line at a time, with silence between them; the picture always arrives before the words.
export function storyOf(s) {
  if (s.phase === 'ending') return { from: 3, end: 26, scenes: [['night5', 3, 11.6], ['ending_house', 11.6, 26.5]], lines: [[ENDING[0], 5, 11], [ENDING[1], 13.2, 18.4], [ENDING[2], 19.2, 25.4]] };
  if (s.prologue) return { from: 0, end: 26, scenes: [['prologue_ferry', 0, 15.6], ['prologue_letter', 15.6, 27]], lines: [[PROLOGUE[0], 1.8, 6.2], [PROLOGUE[1], 6.9, 10.6], [PROLOGUE[2], 11.3, 15], [PROLOGUE[3], 18.6, 25.2]] };
  const m = MEMORIES[s.ch] || [], o = OPENINGS[Math.min(OPENINGS.length - 1, s.ch + 1)];
  return { from: 0, end: 21, scenes: [['night' + (s.ch + 1), 0, 22]], lines: [[m[0], 1.8, 7.6], [m[1], 8.5, 14.7], [o, 15.8, 20.4]].filter((l) => l[0]) };
}
// one for each chapter, said once at each shrine
export const DEATH_LINES = [
  'The grass is soft here. Get up.',
  'The frogs did not even stop.',
  'She will only sweep around you.',
  'The snow is warm. Do not believe it.',
  'He can hear you breathing. Get up.',
];
// the last duel cannot be won with a cut: he has to be shown (sim.js, 'lesson')
export const LESSON = ['Again. As you did that night.', 'Run, boy.'];
// How tall everyone stands beside the ronin (1). Every drawing of a person, in a fight or in a grand scene, is scaled by this.
export const SIZE = { bandit: 0.98, archer: 0.97, spear: 1, duelist: 1, brute: 1.1, gonroku: 1.1, ono: 1, shizu: 0.94, hyoe: 1.13, sotetsu: 0.97 };
// What a master says before the duel, line by line: [text, from, to] in seconds after he appears, and when it is over.
export function speech(id) {
  const out = []; let t = 0.4; for (const x of BOSS_LINES[id].before) { const d = Math.min(3.2, 1.2 + x.length / 26); out.push([x, t, t + d]); t += d + 0.25; }
  return { lines: out, end: t + 0.45 };
}
export const SHRINE_LINE = 'Someone left rice here. Rest.';
// What each of them says before the duel, and as they fall.
export const BOSS_LINES = {
  gonroku: { before: ['Look who comes home. Ten years, boy.', 'I carried the little ones out under my coat. Where were you?'], fall: ['Ha. You stood your ground. Take the splitter.'] },
  ono: { before: ['They walked right past the silver. Did you never wonder why?', 'I gave an arm to ask them. I still have the other.'], fall: ['It was the sword they wanted. Take my spear.'] },
  shizu: { before: ['You left your sandals at this gate. I kept them out of the rain.', 'Forty torches went after you. I counted them go.'], fall: ['You led them away from us. Take the fans.'] },
  hyoe: { before: ['I lit the pass for them. They said they were pilgrims.', 'I have lit it every night since. For anyone. Even you.'], fall: ['Go up. He has kept your bowl on the shelf.'] },
  sotetsu: { before: ['You are late. One question, then breakfast. Why did you run?', 'Do not tell me. Show me.'], fall: ['Because I told you to.', 'I put it in your hands, and eleven children grew up.'] },
};

// Haiku spots: three lines, three choices each (5, 7, 5 syllables). Title in Japanese.
export const HAIKU = [
  { jp: '竹の声', en: 'Voice of the bamboo', lines: [
    ['Bamboo creaks at dawn', 'Dew on my sandals', 'A broom somewhere near'],
    ['someone is sweeping the path', 'the old fence I mended once', 'a sparrow eats from my hand'],
    ['I know this place still', 'my feet remember', 'it did not wait up'] ] },
  { jp: '稲穂', en: 'Ears of rice', lines: [
    ['A frog on the dike', 'Wet sandals, cold feet', 'Rice up to my knees'],
    ['smoke from a kitchen downhill', 'the water keeps the last light', 'an old man calls in his ox'],
    ['someone\'s making soup', 'nobody looks up', 'I walk a bit slow'] ] },
  { jp: '霧', en: 'Mist', lines: [
    ['The sound of a broom', 'Red gates in the mist', 'Stone steps, worn in two'],
    ['a girl sweeps leaves off the stairs', 'an offering of two plums', 'my breath and the mist are one'],
    ['I used to do that', 'the fox statue grins', 'the gods are asleep'] ] },
  { jp: '雪明かり', en: 'Snow light', lines: [
    ['Snow on the lantern', 'Cold rice in my hands', 'A crow on the post'],
    ['someone trimmed the wick for me', 'my footprints fill as I go', 'a dog barks once and gives up'],
    ['the pass is quiet', 'my ears hurt with cold', 'I eat the rice cold'] ] },
  { jp: '朝焼け', en: 'Morning glow', lines: [
    ['Petals in the well', 'Rain on the old roof', 'Tea steam at sunrise'],
    ['two cups set out on the step', 'my hands smell of oil and rain', 'someone has swept the doorway'],
    ['I can smell the rice', 'the gate is open', 'my hands will not rest'] ] },
];

export const CHARMS = {
  fox1: { name: 'Fox charm of the fields', jp: '狐の守り', effect: 'Parry window a little wider.' },
  fox2: { name: 'Fox charm of the snow', jp: '雪狐の守り', effect: 'Healing restores one more.' },
};
