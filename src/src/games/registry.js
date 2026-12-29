// The arcade. Each game is its own lazy chunk: nothing here downloads until someone opens it.
// A game module default-exports a React component: ({ onExit }) => JSX, filling its parent (.gamehost__stage).
// toy: something to play with, but no game, so it is not counted as one.
// To take a cabinet off the floor without deleting it, set hidden: true. Nothing on the site names it then, and its old address leads to the arcade;
// while it is being worked on it can be played at #/workshop/<id>.
const ALL = [
  { id: 'redline', route: '/play', title: 'REDLINE', jp: '首都高', genre: 'Night racing', meta: 'Free drive · Race · Time trial · Zen', tagline: 'Ten case files loose on the loop, three other couriers, and the police.', accent: '#fcee0a' },
  { id: 'ito', title: 'ITO', jp: '糸', genre: 'Swing traversal', meta: '3D · one player', tagline: 'A courier, two grapple lines, and the whole Shinjuku skyline to cross.', accent: '#ff2bd6', load: () => import('./ito/index.jsx') },
  { id: 'kumite', hidden: true, title: 'NEON KUMITE', jp: '組手', genre: 'Versus fighter', meta: '1P vs CPU · 2P on one keyboard', tagline: 'Four fighters. Three Tokyo nights. First to two rounds.', accent: '#00f0ff', load: () => import('./kumite/index.jsx') },
  { id: 'kaze', title: 'KAZE', jp: '風', genre: 'Ink-wash duels', meta: 'Side-on · one player', tagline: 'Ten years ago you ran with your master\'s sword. Now a letter calls you home.', accent: '#e9e4d8', load: () => import('./kaze/index.jsx') },
  { id: 'machi', title: 'MACHI', jp: '街', genre: 'World builder', meta: 'Sandbox · saves in your browser', tagline: 'A block of Tokyo has gone to sleep. Wake it, one small favour at a time.', accent: '#b8ff2e', load: () => import('./machi/index.jsx') },
  { id: 'records', route: '/records', toy: true, title: 'SIDE A', jp: '33', genre: 'Record player', meta: 'Real songs · Turn it by hand', tagline: 'A deck, a crate of records and the city at night. Drop the needle and stay a while.', accent: '#ff5238' },
];
export const GAMES = ALL.filter((g) => !g.hidden);
export const gameById = (id) => GAMES.find((g) => g.id === id);
export const benchById = (id) => ALL.find((g) => g.hidden && g.id === id);
