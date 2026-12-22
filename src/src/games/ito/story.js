// ITO, the story, told by Hana over the radio while you fly.
// Her noodle stall under the tracks closes tomorrow. Tonight she gives back everything the regulars ever left behind.
// Eight drops, one night. In the morning the regulars come back, and so do the lights.
export const STORY = {
  who: 'Hana',
  premise: 'Hana’s noodle stall closes tomorrow. Tonight you fly back everything her regulars ever left behind.',
  // per delivery: card (menu), start (radio), mid (radio, at a knot), who + thanks (the person at the door), end (Hana)
  jobs: {
    first: {
      card: 'A student left it on stool three. Four winters ago.',
      start: 'This hat has been on my shelf for four winters. Take it to the student on the other side. Follow the thread.',
      mid: [6, 'You are good at this. Did I ever pay you properly?'],
      who: 'The student', thanks: 'My hat! I failed my exam in this hat. Then I passed in it.',
      end: 'She still has the same laugh. One down. Come back, there is a whole shelf.',
    },
    noodles: {
      card: 'The night guard always ordered and always got called away.',
      start: 'One bowl, extra egg. The guard at the old bathhouse has paid for it eleven times and never finished one. Keep it hot.',
      mid: [7, 'Every knot you hit keeps the lid warm. Do not ask me how. Family secret.'],
      who: 'The night guard', thanks: 'Still steaming? In eleven years, this is the first time.',
      end: 'He finished it? All of it? Well. That is something.',
    },
    glass: {
      card: 'A wind chime. Glass. Her husband made it.',
      start: 'This one is glass. It hung over my counter for nine summers. Her husband made it. Go gently.',
      mid: [6, 'If you hear it ring, that is fine. If you hear it stop, that is not.'],
      who: 'The gardener', thanks: 'Oh. Listen. That is exactly how he used to come home.',
      end: 'She let me keep it when he died. I should have given it back sooner.',
    },
    balloon: {
      card: 'It was a birthday present. It has its own plans.',
      start: 'I tied that carp to my roof for a boy’s birthday. The knot was not my best work. Bring it down, please.',
      mid: [3, 'It likes you. That is why it keeps leaving.'],
      who: 'Hana', thanks: 'He is nine tomorrow. He will tell everyone it flew here by itself.',
      end: 'Got it? Good. Do not let go this time.',
    },
    drone: {
      card: 'A love letter against a company drone.',
      start: 'He wrote this at my counter for a year. The company sent a drone with a form letter to the same door. Get there first.',
      mid: [3, 'It only knows the streets. See the gold knot, straight on and up? You know the roofs.'],
      late: 'The drone does not know what is in the envelope. You do.',
      who: 'The writer', thanks: 'You read it? No? You are smiling like you read it.',
      end: 'She said yes, by the way. She said it before she opened it.',
    },
    train: {
      card: 'The driver of the last train forgets it every June.',
      start: 'The last train passes over my roof at the same minute every night. Its driver left this umbrella. Land on the roof and go say hello.',
      mid: [5, 'Knock on the glass at the front. Then jump, before the tunnel.'],
      who: 'The driver', thanks: 'Someone knocked. On the outside. At forty miles an hour. Tell Hana I will be there.',
      end: 'Thirty years he has rattled my cups. I never minded.',
    },
    seek: {
      card: 'Sardines, for five customers who never paid.',
      start: 'Five kittens used to sleep under my stove. They live on the roofs now. The bell on the tin gets faster when one is near.',
      mid: [3, 'The orange one bites. Then it apologises.'],
      who: 'Five kittens', thanks: 'Mrow.',
      end: 'All five? Fat ones? Good. Good.',
    },
    dawn: {
      card: 'Everything that is left, to the top of the tower.',
      start: 'Last one. A thousand paper cranes, and a storm. My mother folded them for the day I closed. Hang them where people can see.',
      mid: [11, 'I can see you from here. Everybody has come outside to look.'],
      who: 'Everyone', thanks: 'The sun came up behind a thousand paper birds, and somebody said: is Hana open?',
      end: 'They are all here. Every stool. Come down and eat something. Looks like we are open.',
    },
  },
  medal: { gold: 'Gold', silver: 'Silver', bronze: 'Bronze', none: 'Delivered' },
  morning: ['Sit. It is on the house. It was always on the house.', 'When you have eaten, go and look at the tower. They are still up there, all thousand.'],
  cut: 'That is not on its map.',
  free: ['No deliveries. Just air. Thirty of my mother’s cranes blew off the shelf, if you see any.', 'Take a photograph or two. I never get to see the top of things.'],
  cranes: { 1: 'One of my mother’s. They always land somewhere with a view.', 10: 'Ten. She would fold them while the broth cooked.', 20: 'Twenty. I am running out of string to hang them.', 30: 'That is all thirty. I am fine. It is the steam.' },
  photo: { tower: 'So that is what it looks like from up there.', stall: 'That is my roof! It needs sweeping.', gate: 'I met my husband under that gate.', torii: 'Pink already. Nobody told me.', chimney: 'Still smoking. Good.', jib: 'They have been building that one since I was forty.', whale: 'You will not believe me, but I have waved at it for years.', train: 'Tell him he is two minutes late.' },
};
