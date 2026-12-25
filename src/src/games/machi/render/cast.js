// Who they are: build, clothes, hair and habits of everybody on the street. One entry per id (residents and passers-by).
// Read by the figures (figure.js), the drawn sheets (sheet.js), the acting (acting.js) and the portraits (faces.js).
export const CAST = {
  // sixty-eight, straight backed for the customers, sore knees when nobody looks
  hana: { heads: 6.5, height: 3.05, build: { sh: 0.76, chest: 0.6, waist: 0.56, hip: 0.6, limb: 0.9, belly: 0.03 }, skin: '#e3b795', seed: 1,
    hair: { style: 'bun', color: '#b9b6bd', pin: '#7a3a2a' }, face: { eye: 'soft', eyeCol: '#4a3a34', brow: '#8f8a90', age: 2, mouth: 'smile', jaw: 0.98 },
    top: { color: '#6a5470', cut: 'kimono', trim: '#d9cfc4', sleeveWide: 0.17, fold: 0.012, hem: -0.35, print: 'stripe' }, lower: { type: 'kimono', color: '#6a5470', len: 0.42, print: 'stripe' }, obi: '#b08a52', apron: { color: '#dcd5c6', len: 1.5, span: 1.15 },
    shoes: { type: 'geta', color: '#8a6a48', thong: '#7a2a32', sole: '#5a4030' }, tabi: '#e9e4da', act: 'hana', gait: { stride: 0.74, arm: 0.4, hunch: 0.08 } },
  // thirty-four, too thin for a cook, a towel always within reach
  kenta: { heads: 7.65, height: 3.7, build: { sh: 0.95, chest: 0.66, waist: 0.5, hip: 0.56, limb: 0.96 }, skin: '#cf9a70', seed: 2,
    hair: { style: 'short', color: '#201c22', wild: 0.9, fringe: 0.6, under: false }, hat: { type: 'band', color: '#e6dfcf' }, face: { eye: 'keen', eyeCol: '#a8622a', brow: '#1d181c', browW: 1.15, mouth: 'smirk', jaw: 1.03 },
    top: { color: '#2c3654', cut: 'samue', trim: '#1e2640', pipe: '#d9a85a', sleeve: 'rolled', cuff: '#38446a', hem: 0.35, slack: 0.1, fold: 0.03 }, lower: { type: 'pants', color: '#272a35', wide: 0.12 }, apron: { color: '#1f2233', tie: '#d9d2c2', len: 1.35 },
    shoes: { type: 'boot', color: '#232226' }, hold: 'towel', act: 'cook', gait: { stride: 1, arm: 0.8 } },
  // seven and a half
  yui: { heads: 5.3, height: 2.36, headScale: 1.0, build: { sh: 0.74, chest: 0.62, waist: 0.58, hip: 0.62, limb: 0.92 }, skin: '#efc6a4', seed: 3,
    hair: { style: 'tails', color: '#33211f', tie: '#c33e2c' }, face: { eye: 'child', eyeCol: '#5a3a26', brow: '#33211f', mouth: 'smile', blush: 0.5, jaw: 1.02, nose: 0.6 },
    top: { color: '#c4994a', cut: 'hoodie', trim: '#f0e2c0', slack: 0.12, hem: 0.2 }, lower: { type: 'skirt', color: '#8c3a34', len: 2.15, flare: 0.5 }, sock: '#e9e3d6', shoes: { type: 'sneaker', color: '#c8463a', sole: '#e9e3d6', size: 1.05 }, pack: '#8f2f2a', act: 'child', gait: { stride: 0.95, arm: 1.2, bounce: 1.4 } },
  // seventy-three, owns the plot and an opinion on it
  ono: { heads: 7.0, height: 3.42, build: { sh: 0.86, chest: 0.66, waist: 0.6, hip: 0.6, limb: 0.94, belly: 0.06 }, skin: '#d5a47c', seed: 4,
    hair: { style: 'short', color: '#a7a3a6', wild: 0.1, under: true, moustache: '#b4b0b2' }, hat: { type: 'hat', color: '#54483a', band: '#2c241e' }, face: { eye: 'narrow', eyeCol: '#3e342c', brow: '#9a9698', age: 2, mouth: 'flat', jaw: 0.96, nose: 1.4 },
    top: { color: '#5f5442', cut: 'coat', trim: '#c9bfa8', inner: '#8a7a5c', tie: '#6e2f2a', hem: 1.5, flare: 0.09, slack: 0.1, collar: 'fold' }, lower: { type: 'pants', color: '#3d372f', wide: 0.09 }, shoes: { type: 'shoe', color: '#3a261c' }, hold: 'cane', act: 'cane', gait: { stride: 0.78, arm: 0.5, hunch: 0.1 } },
  // twenty-six, half in the shop and half in whatever she is reading
  aoi: { heads: 7.45, height: 3.46, build: { sh: 0.78, chest: 0.56, waist: 0.45, hip: 0.58, limb: 0.84, bust: 0.07 }, skin: '#eac3a4', seed: 5,
    hair: { style: 'bob', color: '#23222c' }, glasses: '#2c2a30', face: { eye: 'cool', eyeCol: '#3f8a92', brow: '#23222c', mouth: 'flat', jaw: 0.95, lip: '#b8635a' },
    top: { color: '#47736a', cut: 'cardigan', inner: '#e9e4d8', trim: '#3a5f58', pipe: '#e2c98c', bow: '#8e3a44', slack: 0.12, hem: 0.5, fold: 0.03, sleeveWide: 0.02 }, lower: { type: 'skirt', color: '#2c3240', len: 0.95, flare: 0.26, pleats: 7 }, sock: '#23232b', shoes: { type: 'shoe', color: '#4a2c24' }, hold: 'book', act: 'read', gait: { stride: 0.95, arm: 0.6 } },
  // thirty-one, drives all night, sleeps standing up
  taro: { heads: 7.7, height: 3.8, build: { sh: 0.96, chest: 0.66, waist: 0.52, hip: 0.56, limb: 0.98 }, skin: '#bf8a62', seed: 6,
    hair: { style: 'short', color: '#2a2529', wild: 0.8, under: true }, hat: { type: 'cap', color: '#34516e', brim: '#28405a' }, face: { eye: 'tired', eyeCol: '#7d7a3a', brow: '#2a2529', browW: 1.1, mouth: 'smirk', jaw: 1.02 },
    top: { color: '#a9aeb0', cut: 'work', inner: '#3c4048', trim: '#34516e', pipe: '#d8763a', slack: 0.13, hem: 0.3, fold: 0.04, collar: 'fold' }, lower: { type: 'pants', color: '#35465e', wide: 0.1 }, shoes: { type: 'boot', color: '#5a4430' }, act: 'pockets', gait: { stride: 1.06, arm: 0, hunch: 0.07, slouch: 1 } },
  // twenty-five, has wanted this since she was six
  emi: { heads: 7.45, height: 3.48, build: { sh: 0.77, chest: 0.56, waist: 0.44, hip: 0.6, limb: 0.83, bust: 0.09 }, skin: '#ecc5a3', seed: 7,
    hair: { style: 'long', color: '#6a4430' }, face: { eye: 'bright', eyeCol: '#6f8f3c', brow: '#5a3828', mouth: 'smile', blush: 0.25, jaw: 0.95, lip: '#c86a5e' },
    top: { color: '#c98a86', cut: 'shirt', trim: '#e9dccb', pipe: '#8c3f4c', bow: '#4d6e55', sleeve: 'rolled', slack: 0.09, hem: 0.15 }, lower: { type: 'skirt', color: '#d8cdb8', len: 0.8, flare: 0.42 }, apron: { color: '#4d6e55', bib: true, len: 1.35 }, sock: '#d9cdb8', shoes: { type: 'boot', color: '#6b4a34' }, hold: 'flowers', act: 'flowers', gait: { stride: 0.95, arm: 0.8 } },
  // twenty-two, counts everything in kilometres
  rin: { heads: 7.65, height: 3.58, build: { sh: 0.82, chest: 0.57, waist: 0.45, hip: 0.56, limb: 0.86, bust: 0.05 }, skin: '#d09a72', seed: 8,
    hair: { style: 'tail', color: '#2b2020', tie: '#e8e2d6' }, tail: { y: 0.8 }, hat: { type: 'sweat', color: '#e4ddd0' }, face: { eye: 'bright', eyeCol: '#a5562c', brow: '#2b2020', mouth: 'smirk', jaw: 0.96, lip: '#b2604e' },
    top: { color: '#b8583c', cut: 'track', trim: '#ece4d4', pipe: '#26262f', collar: 'high', slack: 0.08, hem: 0.2 }, lower: { type: 'pants', slim: true, color: '#26262f', print: 'side' }, shoes: { type: 'sneaker', color: '#e5e1d8', sole: '#d8623e' }, act: 'runner', gait: { stride: 1.12, arm: 1.3, bounce: 1.2 } },
  // fifty-two, was a wrestler for one season and never says which
  goro: { heads: 6.9, height: 3.78, build: { sh: 1.16, chest: 0.86, waist: 0.8, hip: 0.74, limb: 1.24, belly: 0.16, neck: 1.35 }, skin: '#cd9870', seed: 9,
    hair: { style: 'bald', color: '#2f292c', beard: 'full', beardColor: '#393033' }, face: { eye: 'narrow', eyeCol: '#2f241e', brow: '#2a2226', browW: 1.5, mouth: 'flat', jaw: 1.14, wide: 1.04, nose: 1.4, age: 1 },
    top: { color: '#6b322d', cut: 'samue', trim: '#2b2024', sleeve: 'rolled', cuff: '#8c3c36', slack: 0.1, hem: 0.35, fold: 0.03 }, lower: { type: 'pants', color: '#2a2630', wide: 0.13 }, apron: { color: '#d6c8a8', tie: '#d6c8a8', len: 1.5 }, shoes: { type: 'geta', color: '#7a5a3c', thong: '#2a2226' }, act: 'folded', gait: { stride: 0.95, arm: 0.8, wide: 0.12 } },
  // nine, knows the timetable
  haru: { heads: 5.7, height: 2.6, build: { sh: 0.78, chest: 0.6, waist: 0.54, hip: 0.56, limb: 0.88 }, skin: '#e9be98', seed: 10,
    hair: { style: 'short', color: '#2a2020', wild: 0.8, under: true }, hat: { type: 'cap', color: '#2d3d63', brim: '#1e2a48' }, face: { eye: 'child', eyeCol: '#3a4a62', brow: '#2a2020', mouth: 'open', jaw: 1, nose: 0.7 },
    top: { color: '#6f93ad', cut: 'striped', trim: '#e6e0d2', sleeve: 'half', slack: 0.12, hem: 0.15 }, lower: { type: 'shorts', color: '#5a5344', wide: 0.1 }, sock: '#e6e0d4', shoes: { type: 'sneaker', color: '#3a5a86', sole: '#e6e0d2', size: 1.05 }, hold: 'camera', act: 'watcher', gait: { stride: 1, arm: 1.1, bounce: 1.3 } },
  // ---- passers-by ----
  // the last one out of the office, collar open, a cigarette he keeps meaning to give up
  x0: { heads: 7.6, height: 3.72, build: { sh: 0.95, chest: 0.64, waist: 0.5, hip: 0.54, limb: 0.94 }, skin: '#d8a782', seed: 11, hair: { style: 'short', color: '#1f1b20', wild: 0.65, fringe: 0.5 }, face: { eye: 'tired', eyeCol: '#5c6f94', brow: '#1f1b20', browW: 1.05, mouth: 'smirk', jaw: 0.98 },
    top: { color: '#31343f', cut: 'suit', inner: '#dcd9d2', tie: '#5b3036', pin: '#d9c48a', hem: 0.62, collar: 'fold', slack: 0.08 }, lower: { type: 'pants', color: '#2b2e38', wide: 0.06 }, shoes: { type: 'shoe', color: '#241a18' }, hold: 'cig', act: 'smoke', gait: { stride: 1.05, arm: 0.6, slouch: 0.6 } },
  // a long coat, a phone, nobody she is in a hurry for
  x1: { heads: 7.7, height: 3.6, build: { sh: 0.78, chest: 0.56, waist: 0.45, hip: 0.56, limb: 0.82, bust: 0.06 }, skin: '#e9c1a2', seed: 12, hair: { style: 'long', color: '#231c22' }, face: { eye: 'cool', eyeCol: '#80639a', brow: '#231c22', mouth: 'flat', jaw: 0.94, lip: '#a8443e' },
    top: { color: '#a08a68', cut: 'trench', inner: '#25252c', pipe: '#5c3a34', hem: 2.15, flare: 0.16, slack: 0.08, collar: 'fold' }, belt: '#8a7656', lower: { type: 'pants', slim: true, color: '#22222a' }, shoes: { type: 'boot', color: '#2a1e1c' }, hold: 'phone', act: 'phone', gait: { stride: 1.1, arm: 0.5 } },
  x2: { heads: 7.3, height: 3.6, build: { sh: 0.96, chest: 0.68, waist: 0.56, hip: 0.58, limb: 1 }, skin: '#bb865c', seed: 13, hair: { style: 'short', color: '#241e20', wild: 0.4, under: true }, hat: { type: 'cap', color: '#7c6a3a', brim: '#5e5130' }, face: { eye: 'keen', eyeCol: '#8a6a30', brow: '#241e20', browW: 1.15, mouth: 'smirk', jaw: 1.04 },
    top: { color: '#4d5a44', cut: 'work', inner: '#b9b0a0', trim: '#3a4634', pipe: '#c9a052', hem: 0.3, slack: 0.13, fold: 0.04, collar: 'fold' }, lower: { type: 'pants', color: '#3a3a3e', wide: 0.12 }, shoes: { type: 'boot', color: '#4a3828' }, hold: 'can', act: 'coffee', gait: { stride: 1, arm: 0.8 } },
  x3: { heads: 7.5, height: 3.48, build: { sh: 0.78, chest: 0.57, waist: 0.46, hip: 0.58, limb: 0.83, bust: 0.07 }, skin: '#e4b893', seed: 14, hair: { style: 'bob', color: '#4a2b24' }, face: { eye: 'bright', eyeCol: '#96603a', brow: '#43261f', mouth: 'smile', jaw: 0.96, lip: '#b8544c' },
    top: { color: '#7d423c', cut: 'knit', slack: 0.13, hem: 0.2, collar: 'high', fold: 0.03 }, lower: { type: 'skirt', color: '#3a3f4a', len: 1.35, flare: 0.34 }, sock: '#2a2730', shoes: { type: 'boot', color: '#33241f' }, scarf: '#cbb58c', hold: 'bag', act: 'waiting', gait: { stride: 1, arm: 0.7 } },
  x4: { heads: 6.9, height: 3.36, build: { sh: 0.85, chest: 0.66, waist: 0.62, hip: 0.6, limb: 0.92, belly: 0.09 }, skin: '#d3a37e', seed: 15, hair: { style: 'short', color: '#9d999d', wild: 0.1, under: true }, hat: { type: 'cap', color: '#5a5650', brim: '#48443f' }, face: { eye: 'soft', eyeCol: '#3e342c', brow: '#8d898c', age: 2, mouth: 'flat', jaw: 1 },
    top: { color: '#566274', cut: 'vest', inner: '#cfc6b4', sleeveColor: '#cfc6b4', slack: 0.1, hem: 0.2 }, lower: { type: 'pants', color: '#4a443c', wide: 0.1 }, shoes: { type: 'shoe', color: '#4a3426' }, hold: 'paper', act: 'paper', gait: { stride: 0.8, arm: 0.5, hunch: 0.08 } },
  x5: { heads: 5.8, height: 2.62, build: { sh: 0.75, chest: 0.6, waist: 0.55, hip: 0.6, limb: 0.88 }, skin: '#edc3a0', seed: 16, hair: { style: 'bob', color: '#2a2026' }, face: { eye: 'child', eyeCol: '#4a3a5a', brow: '#2a2026', mouth: 'smile', blush: 0.4, jaw: 1.02, nose: 0.6 },
    top: { color: '#5d8a7a', cut: 'hoodie', trim: '#e3dccb', slack: 0.13, hem: 0.2 }, lower: { type: 'shorts', color: '#4a4560', wide: 0.12 }, sock: '#e6e0d4', shoes: { type: 'sneaker', color: '#d9b64a', sole: '#ece6d8' }, act: 'child', gait: { stride: 1, arm: 1.2, bounce: 1.4 } },
};
