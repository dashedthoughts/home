// REDLINE · everything the garage can change. Pure data, shared by sim, renderer and UI.
// All names, cars and liveries are original.

// top m/s · accel peak m/s² · grip lateral m/s² · brake m/s² · turn = how fast it answers the wheel · slide = how far it hangs out
// charge = boost earned from drifting · tough = damage taken (lower is tougher) · w, l = footprint in metres
export const CARS = {
  wedge: {
    name: 'VANTA GT', kind: 'Grand tourer', blurb: 'Planted and honest. Brake late, trust it.',
    top: 79, accel: 15.5, grip: 25, brake: 33, turn: 1, slide: 1, charge: 1, tough: 1, mass: 1.3, w: 1.98, l: 4.6,
    stats: { SPEED: 0.8, LAUNCH: 0.74, GRIP: 0.92, SLIDE: 0.6 },
  },
  yoru: {
    name: 'YORU 90', kind: 'Drift coupe', blurb: 'Boxy, loud and tail-happy. Slides fill the boost fast.',
    top: 77, accel: 16, grip: 23.6, brake: 31, turn: 1.12, slide: 1.28, charge: 1.5, tough: 0.9, mass: 1.2, w: 1.86, l: 4.35,
    stats: { SPEED: 0.7, LAUNCH: 0.78, GRIP: 0.74, SLIDE: 1 },
  },
  bike: {
    name: 'TSUBAME', kind: 'Superbike', blurb: 'Violent off the line, thin enough for any gap. Hates walls.',
    top: 85, accel: 21, grip: 22.4, brake: 28, turn: 0.8, slide: 0.55, charge: 0.8, tough: 1.7, mass: 0.35, w: 0.8, l: 2.15, bike: true,
    stats: { SPEED: 1, LAUNCH: 1, GRIP: 0.66, SLIDE: 0.35 },
  },
};

// body = paint, stripe = livery stripe, trim = wing / rims / accents
export const LIVERIES = [
  { name: 'BONE', body: '#d9d3c4', line: '#ff2448', stripe: '#ff003c', trim: '#15121d', flake: 0.2 },
  { name: 'SIGNAL', body: '#f0c800', line: '#ffb800', stripe: '#0d0d0d', trim: '#0d0d0d', flake: 0.15 },
  { name: 'MIDNIGHT', body: '#0d1a3c', line: '#00f0ff', stripe: '#00f0ff', trim: '#0b0b12', flake: 0.9 },
  { name: 'ROSSO', body: '#a80a1c', line: '#ffd9cc', stripe: '#f5f2ea', trim: '#111111', flake: 0.35 },
  { name: 'EMBER', body: '#d6480c', line: '#ff4a08', stripe: '#1a0d0f', trim: '#1a0d0f', flake: 0.6 },
  { name: 'GHOST', body: '#7d8696', line: '#b8ff2e', stripe: '#b8ff2e', trim: '#1b1b22', flake: 1, lock: 'win', how: 'Win a race' },
  { name: 'JADE', body: '#0b4a3a', line: '#ff9d2e', stripe: '#e9c46a', trim: '#0d1412', flake: 0.8, lock: 'files', how: 'Find 5 files' },
];

export const GLOWS = [
  { name: 'CYAN', color: '#00f0ff' },
  { name: 'MAGENTA', color: '#ff2bd6' },
  { name: 'ACID', color: '#b8ff2e' },
  { name: 'AMBER', color: '#ffb000' },
  { name: 'OFF', color: null },
];

// Time of day: sky, haze, ambient light and the colour of the windows. Blacks stay black; colour comes from lamps.
// win = warm, neutral, and two accents that only a few windows get. body = moon or sun: direction, size (radians), colour
export const TIMES = {
  tokyo: {
    name: 'MIDNIGHT', zenith: '#03050d', horizon: '#141c38', glow: '#8a5a3c', fog: '#0a0e1c', fogTop: '#161f3c', amb: '#27304f',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0.35, body: [-0.5, 0.42, -0.75, 0.028], bodyColor: '#e8ecff', haze: 0.0013, day: 0,
  },
  dusk: {
    name: 'DUSK', zenith: '#0c1033', horizon: '#8a3f45', glow: '#d9774a', fog: '#2a2038', fogTop: '#5a3448', amb: '#4a4468',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0.25, body: [0.6, 0.3, -0.7, 0.032], bodyColor: '#ffe9d6', haze: 0.0013, day: 0.12,
  },
  midnight: {
    name: 'BLUE HOUR', zenith: '#040a22', horizon: '#1f3f78', glow: '#4a78b8', fog: '#0c1a36', fogTop: '#1b3462', amb: '#30477a',
    win: ['#ffd29a', '#eef4ff', '#ffb060', '#8fd8ff'], stars: 0.6, body: [-0.5, 0.42, -0.75, 0.03], bodyColor: '#dfe9ff', haze: 0.0012, day: 0,
  },
  dawn: {
    name: 'DAWN', zenith: '#22305e', horizon: '#f09a62', glow: '#ffb27a', fog: '#6b5468', fogTop: '#c98468', amb: '#6d6a90',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0, body: [0.34, 0.1, 0.94, 0.05], bodyColor: '#ffd9a0', haze: 0.0012, day: 0.55,
  },
  outrun: {
    name: 'OUTRUN', zenith: '#150a33', horizon: '#c23a72', glow: '#ff7a59', fog: '#35163f', fogTop: '#7a2a5a', amb: '#4d3468',
    win: ['#ffd08a', '#ffe9c0', '#ff7ab0', '#8fe9ff'], stars: 0.2, body: [0.15, 0.14, -1, 0.16], bodyColor: '#ffb35c', haze: 0.0013, day: 0.16, sun: true,
  },
};

export const WEATHER = {
  clear: { name: 'CLEAR', grip: 1.0, brake: 1, rain: 0, wet: 0.55 },
  // rain: less grip and longer braking. Tunnels stay dry.
  rain: { name: 'RAIN', grip: 0.8, brake: 0.78, rain: 1, wet: 1.0 },
};

// difficulty = how quick the other drivers are and how much traffic there is
export const DIFFICULTY = {
  chill: { name: 'EASY', pace: 0.83, band: 0.27, traffic: 0.6, damage: 0.14 },
  street: { name: 'NORMAL', pace: 0.925, band: 0.15, traffic: 1, damage: 0.24 },
  redline: { name: 'HARD', pace: 1.0, band: 0.05, traffic: 1.25, damage: 0.45 },
};

// what each mode turns on. laps 0 = until you park or open the tenth file
export const MODES = {
  race: { name: 'RACE', laps: 2, ghost: true, rivals: true, traffic: 1, police: true, damage: true, files: true, blurb: 'Two laps, three couriers. Grab files on the way.' },
  trial: { name: 'TIME TRIAL', laps: 1, rolling: true, ghost: true, rivals: false, traffic: 0, police: false, damage: false, files: false, blurb: 'A flying lap on an empty road, against your own ghost.' },
  zen: { name: 'ZEN', laps: 1, rivals: false, traffic: 0.6, police: false, damage: false, files: true, assist: true, blurb: 'One slow lap towards sunrise. Nothing can go wrong.' },
  free: { name: 'FREE RUN', laps: 0, rivals: false, traffic: 0.9, police: true, damage: false, files: true, blurb: 'The whole city, no finish line. Park up when you like.' },
};
export const RIVALS = [
  { id: 'kurogane', name: 'KUROGANE', car: 'wedge', body: '#0b0b0f', stripe: '#ff1f3d', pace: 1.0, bold: 1 },
  { id: 'mira', name: 'MIRA', car: 'yoru', body: '#e8e4da', stripe: '#ff7a2a', pace: 0.965, bold: 0.6 },
  { id: 'otto', name: 'OTTO', car: 'wedge', body: '#1f5a4a', stripe: '#e9c46a', pace: 0.935, bold: 0.3 },
];

// Render budgets are in pixels, not device ratios: a 4K laptop and a phone both get a frame they can hold at 60.
// AUTO (default) resolves to BALANCED on desktops and LOW on phones, and steps down to LOW by itself if a machine can't hold the frame rate.
export const QUALITY = {
  auto: { name: 'AUTO' },
  low: { name: 'LOW', pixels: 0.72e6, samples: 2, bloom: 0.25, mirror: 0, reach: 520, detail: 0.6 },
  balanced: { name: 'BALANCED', pixels: 1.25e6, samples: 4, bloom: 0.4, mirror: 0.35, reach: 900, detail: 1 },
  high: { name: 'HIGH', pixels: 2.4e6, samples: 4, bloom: 0.5, mirror: 0.5, reach: 1400, detail: 1 },
};
export const isPhone = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
export const resolveQuality = (q) => (q === 'auto' || !QUALITY[q] ? (isPhone() ? 'low' : 'balanced') : q);

export const DEFAULT_CONFIG = {
  mode: 'race',      // race | trial | zen | free
  car: 'wedge',
  livery: 0,
  glow: 4,
  time: 'tokyo',
  weather: 'clear',
  difficulty: 'street',
  assist: null,      // steers with the road and keeps you off the walls: null = on for touch, off for keys
  police: true,
  auto: null,        // automatic throttle: null = on for touch, off for keys
  effects: 'full',   // 'full' | 'reduced' (no shake, no flashes, no blur)
  quality: 'auto',
  sound: true,
  music: true,
  volume: 0.7,
  units: 'kmh',
};

export const SLOGANS = [
  'FIND A WAY', 'SAID ≠ MEANT', 'BRAND IS A MEMORY', 'MEMELORE',
  'NO FREE LUNCH', 'SHIP IT', 'STAY CURIOUS', 'KEEP DRIVING',
];

// Night Shift's city: plain Tokyo street signage instead of the site's own lines
export const TOKYO_SIGNS = ['ラーメン', '喫茶 夜', 'カラオケ', '居酒屋', '東京 24H', '夜行バス', 'ネオン', '銭湯', '深夜営業', '高速 出口'];
