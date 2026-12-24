// NEON KUMITE · Arcade story. One night, one sealed box on its way to a bar under the Shimbashi tracks, four people who want it.
// Rin has to deliver it. Ganji's pay is in it. Suzu's stolen drone core is in it. Sayo wants to know what is in it.
export const PREMISE = 'One sealed box. Four people who want it. One night to settle it.';
export const STORY = {
  intro: {
    rin: ['Rin is a bike courier. She has one last box to deliver before two in the morning.', 'Three people want to stop her. She does not do late.'],
    ganji: ['Ganji guards the door of a small bar. He has not been paid for three months.', 'Tonight his pay is coming in a box. Nobody else gets to touch it.'],
    suzu: ['Suzu builds drones. Last week a thief stole the core of her best one.', 'Her tracker says it is inside a courier’s box. She wants it back.'],
    sayo: ['Sayo is a stunt double with a free night and too much curiosity.', 'Everyone is fighting over a sealed box. She wants to see what is in it.'],
  },
  // one exchange before each fight: [what the player's fighter says, what the opponent says]
  banter: {
    'rin>ganji': ['I have a box for your bar. Let me in.', 'Give me the box first. Then you can leave.'],
    'rin>suzu': ['This box is sealed. It is not yours.', 'Something in it is mine. Hand it over.'],
    'rin>sayo': ['Stop following me.', 'Then tell me what is in the box.'],
    'ganji>rin': ['My pay is in that box.', 'Then wait at the door like everyone else.'],
    'ganji>suzu': ['No drones in the bar.', 'I am not here to drink.'],
    'ganji>sayo': ['You are not coming in.', 'I already did. Nice kitchen.'],
    'suzu>rin': ['You are carrying something stolen from me.', 'I only carry it. Take it up with the sender.'],
    'suzu>ganji': ['That box is going to your bar. Move.', 'My pay is in it. You move.'],
    'suzu>sayo': ['My drone cannot keep you in focus.', 'Good. I hate photos.'],
    'sayo>rin': ['What is in the box?', 'I do not know. I do not ask.'],
    'sayo>ganji': ['They say your pay is in that box.', 'Then you know why you cannot open it.'],
    'sayo>suzu': ['Your drone keeps staring at me.', 'You keep breaking in.'],
    'rin>rin': ['Nice jacket. Whose is it?', 'Mine. And that is my delivery.'],
    'ganji>ganji': ['This bar has one doorman.', 'Yes. Me.'],
    'suzu>suzu': ['You copied my visor.', 'I improved it.'],
    'sayo>sayo': ['You took my job.', 'I did the jump you would not.'],
  },
  // before the last fight: who is standing there, and why
  rival: {
    rin: 'Last fight. A rival courier wants the same delivery. Only one of them gets the signature.',
    ganji: 'Last fight. The bar has hired a second doorman. There is only enough pay for one.',
    suzu: 'Last fight. The thief is waiting on the roof, wearing a copy of her gear.',
    sayo: 'Last fight. The double who took her last film job wants the box too.',
  },
  // after a won arcade fight: the winner, about the box
  after: {
    'rin>sayo': 'It says FRAGILE. That is all you get to know.',
    'rin>ganji': 'You will get your box. At the door, with a signature.',
    'rin>suzu': 'It hums when you are near it. Fine. After delivery.',
    'ganji>suzu': 'If something in my box is yours, you can ask nicely. Inside.',
    'ganji>sayo': 'Nobody opens that box before I do. Not even through the kitchen.',
    'ganji>rin': 'Good delivery. Now put the box down slowly.',
    'suzu>ganji': 'Keep your pay. I only want the part that hums.',
    'suzu>sayo': 'You do not know what is in it. I built what is in it.',
    'suzu>rin': 'I will sign for it. Hold the box still.',
    'sayo>ganji': 'Three months of pay in one box? Now I have to look.',
    'sayo>suzu': 'So it hums. That box gets better every fight.',
    'sayo>rin': 'You never even shook it? Give it here. Go and rest.',
  },
  ending: {
    rin: ['1:58. The box arrives sealed and two minutes early.', 'Ganji pays the tip in grilled chicken. She eats it on the ride home.'],
    ganji: ['His pay is in the box. All three months of it.', 'He buys a round for everyone he knocked down tonight.'],
    suzu: ['The core is in the box. Her drone flies again before sunrise.', 'She writes Rin a bill for the trouble, then tears it up.'],
    sayo: ['She opens the box on the roof, under the water tank.', 'A drone core, a doorman’s pay and a note that says FRAGILE.', 'She tapes it shut and leaves it at the right door.'],
  },
};
export const bant = (a, b) => STORY.banter[a + '>' + b] || null;
