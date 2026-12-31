// REDLINE, STREET FIGHT: what they say to you over the noise. One short line at a time, and never the same one twice in a race (brawl.js, createLines below).
//
//   threat   he comes for you   ·   again   he comes for you, and he has not forgotten the last time   ·   hurt   you put him on the road   ·   win   he put you there   ·   thanks   you took somebody off his back
//   siren    the police are coming, and he is not staying for it
//
// Six people who can be told apart with the names covered:
//   KUROGANE  cold and correct: speaks as if to staff            MIRA   has been watching you for a while, and tells you what she saw
//   OTTO      a gentleman, and sorry about all this              TETSU  few words, all of them heavy
//   SABLE     dry, counts things, is never impressed             JUNO   delighted to be here, whatever happens to her
//   UNIT      the police: forms, regulations, and a baton
export const LINES = {
  kurogane: {
    threat: ['You are in my lane. All of them are my lane.', 'I will be brief.', 'Move over. I will not ask, I am telling you what happens next.', 'Your elbow is out. Allow me.'],
    again: ['I have corrected my mistake. Now yours.', 'You again. Good. I kept the evening free.'],
    hurt: ['The road was uneven. I shall write to them.', 'You will remember that. So will I.', 'I meant to inspect the asphalt.'],
    win: ['Stay down. It suits the picture.', 'That was the short version.', 'Precisely where I put you.'],
    siren: ['The authorities. I have an appointment elsewhere.', 'Do not look round. Ride.'],
    thanks: ['I had him. But noted.', 'Useful. Do not make a habit of it.'],
  },
  mira: {
    threat: ['You look left before you turn right. Did you know?', 'I have been behind you since the start.', 'You are leaning on the wrong side.', 'Three bends I watched you. Three times late.'],
    again: ['I saw how you did that. My turn.', 'I took notes last time.'],
    hurt: ['That one I did not see. Interesting.', 'So you can learn.', 'Fine. You have my attention.'],
    win: ['You blinked.', 'I did say late.', 'Look up. That is the sky.'],
    siren: ['Two lights, one siren. I counted.', 'I heard them before you did.'],
    thanks: ['I saw that. Thank you.', 'He was next on my list. I owe you a page.'],
  },
  otto: {
    threat: ['Awfully sorry about this.', 'Do hold still, would you.', 'After you. No? Then after me.', 'Forgive the glove, it is new.'],
    again: ['I hate to bring up the last time.', 'I am a patient man. I was, this morning.'],
    hurt: ['No, no, entirely my fault for being there.', 'Oh dear. That was my good jacket.', 'Well struck. Terribly rude, but well struck.'],
    win: ['Do mind the kerb.', 'I am told ice helps.', 'Shall I send somebody?'],
    siren: ['Oh dear. Constables.', 'I believe that is for all of us.'],
    thanks: ['Most kind. Dinner is on me.', 'My thanks. He had no manners at all.'],
  },
  tetsu: {
    threat: ['You. Off.', 'Small bike. Small problem.', 'I bend steel. You are not steel.', 'This is the quiet part.'],
    again: ['I got up.', 'Second round. Mine.'],
    hurt: ['Hm. Good arm.', 'The road lost more than I did.', 'I have had worse breakfasts.'],
    win: ['Timber.', 'Sit.', 'Next.'],
    siren: ['Police. Good. More people.', 'Louder than last time.'],
    thanks: ['We are even.', 'Good. You ride. I look away.'],
  },
  sable: {
    threat: ['One free tip. Duck.', 'I give this eleven seconds.', 'Oh look, a volunteer.', 'I had better plans tonight. Two, in fact.'],
    again: ['One all. I count these things.', 'That was a loan. I want it back.'],
    hurt: ['Four out of ten. The landing was mine.', 'Great. Gravel.', 'I will be adding that to the bill.'],
    win: ['Nine seconds. I overestimated you.', 'That is one. I can stop whenever I like.', 'You are holding up traffic.'],
    siren: ['There goes my quiet evening.', 'Mine are the unpaid ones.'],
    thanks: ['Huh. That makes one friend.', 'Did not ask. Did not mind.'],
  },
  juno: {
    threat: ['Hi! Bye!', 'Is this the queue for getting hit?', 'Hold my line! No, really, hold it!', 'I practised this one on a mattress!'],
    again: ['Remember me? I am the one you dropped!', 'I walked it off! Mostly!'],
    hurt: ['Again! No, wait. Not again!', 'I can see my house from down here!', 'My phone! My phone is fine!'],
    win: ['It worked! It actually worked!', 'Sorry! Not very, but sorry!', 'Best night ever!'],
    siren: ['They came! They actually came!', 'Is that for me? That is for me!'],
    thanks: ['You are my favourite! Do not tell the others!', 'I was about to lose that one!'],
  },
  unit: {
    threat: ['Pull over. This is the polite one.', 'You are doing one of three things wrong. Pick.', 'Licence, registration, elbow.', 'Slow down or I will help you to.'],
    again: ['Assaulting an officer. Twice. Bold.', 'My report has your name on it now.'],
    hurt: ['That was public property.', 'Officer on the floor. I will need the long form.', 'I am still writing this down.'],
    win: ['Remain seated.', 'Thank you for your cooperation.', 'You have the right to walk home.'],
    thanks: ['Noted. You are still speeding.'],
  },
};
export const MOODS = { threat: 'threat', again: 'threat', hurt: 'hurt', win: 'win', thanks: 'thanks', siren: 'hurt' }, REST = 7; // what the screen is told · seconds between any two lines

/** one voice at a time. say(who, about, time) gives a line nobody has heard yet in this race, or null when it is too soon or he has nothing left to say about it */
export function createLines(rnd) {
  let said = new Set(), last = -99;
  return {
    reset() { said = new Set(); last = -99; },
    ready: (t) => t - last >= REST,
    say(R, about, t) {
      if (t - last < REST) return null; const book = LINES[R.cop ? 'unit' : R.id]; if (!book) return null;
      const left = (book[about] || []).filter((l) => !said.has(l)); if (!left.length) return null;
      const line = left[Math.min(left.length - 1, (rnd() * left.length) | 0)]; said.add(line); last = t; return line;
    },
  };
}
