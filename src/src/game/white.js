// The white machine, the first one of its kind. It is in the game and in no list: everything that goes through the vehicles one by one (the garage, rivals, the records) passes it by, whoever asks for 'white' by name gets it.
// How it is won and shown comes later. Its shape: render/bikes/vektor-white.js. It rides as VEKTOR does, a touch better everywhere.
export const WHITE = 'white';
/** put one more into a list without its being seen there */
export const hide = (list, what) => Object.defineProperty(list, WHITE, { value: what, enumerable: false, configurable: true, writable: true });
export const whiteOf = (v) => ({ ...v, name: 'WHITE', kind: 'The first one', blurb: 'Before all the others there was this one.', paint: 0,
  works: { name: 'FIRST', body: '#f4f5f7', line: '#ffffff', stripe: '#f4f5f7', trim: '#0b0b0d', flake: 0, rim: '#e6e8ec', alloy: '#e6e8ec', metal: ['#b9bdc4', 0.4, 0.3, 0, 0] },
  kw: v.kw * 1.03, grip: v.grip * 1.02, brake: v.brake * 1.02, top: v.top * 1.01, w: 0.66, l: 2.55 });
