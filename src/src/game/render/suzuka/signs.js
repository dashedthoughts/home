// Everything lettered at the circuit. The boards sell things that do not exist. The screens do not sell anything: they all cut to the
// same card at once, the rules are white on black, and one number counts down to the lap you have to beat. The big suits are in calls.js.
import * as THREE from 'three';
import { U, COMMON, signMaterial } from '../lib.js';
import { signBatch, Batch, finish } from '../batch.js';
import { drawSuit, figure, SUITS } from '../tokyo/kit/cardart.js';
import { takeover } from '../tokyo/kit/cards.js';

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif', EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';
export const BOARDS = [['NAMIURA TYRES', '#f2efe6', '#0d2a6b'], ['TOBIUO FUEL', '#ffd21a', '#141414'], ['ORIBE GLASS', '#0e4f48', '#eaf6ee'], ['SUZUMUSHI AUDIO', '#d4101f', '#fff3df'], ['HARUKAZE SODA', '#e9eef5', '#0a7f8c'], ['MUKUDORI BRAKES', '#101218', '#ff8a3c'],
  ['ASAGIRI HOTEL', '#27466f', '#fff3df'], ['MOMIJI NOODLES', '#c8102e', '#ffe2a8'], ['TSUKIMI LAMPS', '#141420', '#ffe9a0'], ['ISOBE MARINE', '#0b5c7a', '#e8f6f4'], ['YAMABIKO RADIO', '#4b2a86', '#f5ecff'], ['HACHI TOOLS', '#f2a531', '#26120a']];
/** the lap everybody has to beat until they have one of their own, in seconds */
export const HOUSE = 110;
const CARDS = [['spade'], ['1', 'LIFT AND YOU LOSE', '緩めたら負け'], ['heart'], ['2', 'NOBODY WAITS FOR YOU', '誰も待たない'], ['diamond'], ['3', 'CROSS YOUR OWN PATH', '自分の道を越えろ'], ['club'], ['arrow']];
const red = (n) => n === 'heart' || n === 'diamond';

/** what the figures say: minutes and seconds left of the lap to beat, held at nought once it has gone. With the lights still on they
 *  count the lights. third = which word goes under them */
export function counter(S) {
  if (S && S.count > 0) return { left: Math.min(3, Math.ceil(S.count)), third: 'dark' };
  if (S && S.raceT > 0 && S.raceT < 1.6 && !(S.lapT > 2)) return { left: 0, third: 'go' };
  const beat = (S && S.record) || HOUSE; return { left: Math.min(599, Math.max(0, Math.ceil(beat - ((S && S.lapT) || 0)))), third: S && S.record ? 'record' : 'house' };
}

/** in steps */
export function* makeSigns({ names, quiet }) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d', { willReadFrequently: true }), uv = {}, cells = []; let px = 0, py = 0, rh = 0;
  const cell = (n, w, h, draw) => { if (px + w > 2048) { px = 0; py += rh + 4; rh = 0; } cells.push([px, py, w, h, draw]); uv[n] = [(px + 2) / 2048, 1 - (py + h - 2) / 1024, (px + w - 2) / 2048, 1 - (py + 2) / 1024]; px += w + 4; rh = Math.max(rh, h); };
  const txt = (k, s, x, y, size, color, o = {}) => { k.textAlign = o.a || 'center'; k.textBaseline = 'middle'; do { k.font = `${o.w || 700} ${size}px ${o.jp ? JP : EN}`; size -= 2; } while (o.max && k.measureText(s).width > o.max && size > 10); k.fillStyle = color; k.fillText(s, x, y); };
  BOARDS.forEach(([t, a, b], i) => cell(`ad${i}`, 676, 92, (w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.beginPath(); if (i % 3 === 0) g.arc(56, h / 2, 26, 0, 7); else if (i % 3 === 1) { g.moveTo(28, 70); g.lineTo(56, 20); g.lineTo(84, 70); } else { g.rect(30, 24, 18, 44); g.rect(56, 24, 28, 44); } g.fill(); txt(g, t, w / 2 + 44, h / 2 + 5, 76, b, { max: w - 150 }); }));
  for (const n of [150, 100, 50]) cell(`m${n}`, 150, 100, (w, h) => { g.fillStyle = '#d8d7d0'; g.fillRect(0, 0, w, h); txt(g, String(n), w / 2, h / 2 + 5, 92, '#000', { max: 134 }); });
  cell('title', 900, 100, (w, h) => { g.fillStyle = '#07070a'; g.fillRect(0, 0, w, h); txt(g, 'SUZUKA', w * 0.32, h / 2 + 6, 96, '#f4f3ee', {}); txt(g, '鈴鹿', w * 0.72, h / 2, 74, '#ff2f4e', { jp: 1, w: 900 }); });
  cell('arrow', 300, 100, (w, h) => { g.fillStyle = '#07070a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd21a'; g.lineWidth = 15; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(26 + k * 68, 16); g.lineTo(70 + k * 68, 50); g.lineTo(26 + k * 68, 84); g.stroke(); } });
  names.forEach((n, i) => cell(`c${i}`, 404, 120, (w, h) => { g.fillStyle = '#07070a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b80d1a'; g.fillRect(0, 0, 108, h); txt(g, n[0], 54, h / 2 + 5, 96, '#f4f3ee', { max: 96 }); txt(g, n[1], 124, h / 2 - (n[2] ? 20 : -4), 62, '#f4f3ee', { a: 'left', max: 268 }); if (n[2]) txt(g, n[2], 126, h / 2 + 36, 34, '#ff5a6e', { a: 'left', jp: 1, max: 262 }); }));
  // the screens: eight rows of four. 0..7 the cards, 8..17 figures, 18 GO, 19 dark, 20 and 21 what the figures count, 22..25 a called suit, 26..28 the lights: 1, 2, 3
  const sc = document.createElement('canvas'); sc.width = 2048; sc.height = 2304; const k = sc.getContext('2d', { willReadFrequently: true });
  const paintScreens = function* () { k.fillStyle = '#030305'; k.fillRect(0, 0, 2048, 2304); k.lineCap = 'round'; k.lineJoin = 'round';
    const inCell = (i, f) => { k.save(); k.translate((i % 4) * 512, Math.floor(i / 4) * 288); k.beginPath(); k.rect(0, 0, 512, 288); k.clip(); f(); k.restore(); };
    for (const [i, C] of CARDS.entries()) { inCell(i, () => {
      if (SUITS.includes(C[0])) drawSuit(k, C[0], 256, 144, 126, red(C[0]) ? '#ff1428' : '#e8eefb');
      else if (C[0] === 'arrow') { k.fillStyle = '#ffd21a'; k.beginPath(); k.moveTo(80, 112); k.lineTo(290, 112); k.lineTo(290, 48); k.lineTo(440, 144); k.lineTo(290, 240); k.lineTo(290, 176); k.lineTo(80, 176); k.fill(); }
      else { txt(k, `RULE ${C[0]}`, 24, 50, 92, '#f4f3ee', { a: 'left' }); k.fillStyle = '#ff1428'; k.fillRect(24, 96, 464, 9); txt(k, C[1], 24, 156, 62, '#f4f3ee', { a: 'left', max: 464 }); txt(k, C[2], 24, 236, 54, '#ff2f4e', { a: 'left', jp: 1, w: 900, max: 464 }); }
    }); if (i % 2) yield; }
    yield; for (let d = 0; d < 10; d++) { inCell(8 + d, () => { k.scale(3.3, 1); figure(k, d, 14, 16, 127, 256, '#ff2f4e', '#030305', 0.23); }); if (d % 3 === 2) yield; } // drawn wide: these screens stand on end
    yield; inCell(18, () => txt(k, 'GO', 256, 156, 260, '#3dff8a'));
    for (const d of [1, 2, 3]) inCell(25 + d, () => figure(k, d, 180, 22, 152, 244, '#ff2f4e', '#030305', 0.23));
    for (const [i, a, b, jp] of [[20, 'TO BEAT', 'YOUR BEST LAP', '自己ベストまで'], [21, 'TO BEAT', '1:50', '基準タイムまで']]) inCell(i, () => { txt(k, jp, 256, 48, 50, '#ff2f4e', { jp: 1, w: 900, max: 460 }); txt(k, a, 256, 128, 78, '#f4f3ee', { max: 460 }); txt(k, b, 256, 220, 104, '#f4f3ee', { max: 470 }); });
    SUITS.forEach((n, i) => inCell(22 + i, () => { k.fillStyle = red(n) ? '#e00f1e' : '#cfdcf2'; k.fillRect(0, 0, 512, 288); drawSuit(k, n, 256, 144, 118, '#030305'); })); };
  const tex = new THREE.CanvasTexture(c), stex = new THREE.CanvasTexture(sc); for (const t of [tex, stex]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  const steps = function* () { for (const [x, y, w, h, d] of cells) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); d(w, h); g.restore(); if (x === 0) yield; } yield; yield* paintScreens(); tex.needsUpdate = stex.needsUpdate = true; };
  yield* steps(); const late = (f, t) => { try { if (document.fonts.check(f, t)) return; } catch { /* ask for it anyway */ } document.fonts?.load?.(f, t).then(() => finish(steps())).catch(() => {}); };
  late('700 60px Rajdhani', 'A'); if (!quiet) late('900 60px "Noto Sans JP"', '鈴鹿緩めたら負け誰も待たない自分の道を越えろ己ベストまで基準タイム');

  // slot 0: the card everybody shows. 5, 1, 2, 3: minutes and seconds. 4: the word under them
  const SM = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...U, map: { value: stex }, uCell: { value: [0, 8, 8, 8, 19, 8] }, uCut: { value: 9 }, uDim: { value: 1 } },
    vertexShader: 'attribute vec4 aS; varying vec4 vS; varying vec3 vWp; void main(){ vS = aS; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `${COMMON}
      uniform sampler2D map; uniform float uCell[6]; uniform float uCut, uDim; varying vec4 vS; varying vec3 vWp; // u, v, slot + metres high / 100, metres wide
      void main(){
        if (!gl_FrontFacing) { gl_FragColor = vec4(fogged(vec3(.012), vWp), 1.); return; }
        float sl = floor(vS.z + .001), id = floor((sl < .5 ? uCell[0] : sl < 1.5 ? uCell[1] : sl < 2.5 ? uCell[2] : sl < 3.5 ? uCell[3] : sl < 4.5 ? uCell[4] : uCell[5]) + .5), cut = sl < .5 ? uCut : 9., tall = (vS.z - sl) * 100.; vec2 u = clamp(vS.xy, .004, .996);
        float tear = step(cut, .22) * (h11(floor(u.y * 22.) + floor(cut * 40.)) - .5) * .5; u.x = fract(u.x + tear);
        vec3 c = texture2D(map, vec2((mod(id, 4.) + u.x) / 4., 1. - (floor(id / 4.) + 1. - u.y) / 8.)).rgb;
        vec2 q = vS.xy * vec2(vS.w, tall) * 9.; float fw = max(fwidth(q.x), fwidth(q.y)); float dots = smoothstep(.62, .3, length(fract(q) - .5)) * 1.7;
        c = c * mix(dots, 1., smoothstep(.25, .7, fw)) * (1.35 + 2.2 * exp(-cut * 7.)) * (sl < .5 ? uDim : 1.) + vec3(.004, .005, .008);
        gl_FragColor = vec4(mix(c, fogged(c, vWp), .6), 1.); }`,
  });
  const G = signBatch(), SB = new Batch({ position: 3, aS: 4 });
  return {
    uv, G, material: signMaterial(tex), SB, SM,
    /** a screen, w metres wide. You face heading h to read it */
    screen(x, y, z, w, h, slot = 0, tall = w * 0.5625) { const b = SB.at(x, z), c1 = Math.cos(h), s1 = Math.sin(h), i = b.n; for (const [a, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { b.a.position.push(x + c1 * (a - 0.5) * w, y + (v - 0.5) * tall, z + s1 * (a - 0.5) * w); b.a.aS.push(a, v, slot + tall / 100, w); } b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); b.n += 4; },
    /** every frame: all the screens change together, and nobody says why */
    tick(clock, S, calm = false) {
      const T = 7, k = Math.floor(clock / T), u = SM.uniforms, C = u.uCell.value, q = takeover(clock), n = counter(S), lights = S && S.count > 0 && S.count < 3.4;
      C[0] = q.on ? 22 + SUITS.indexOf(q.suit) : lights ? 25 + n.left : n.third === 'go' ? 18 : k % 8; u.uDim.value = q.on ? 1 : 1 - q.hush;
      u.uCut.value = calm ? 9 : q.on ? 9 : lights ? 1 - (S.count % 1) : clock - k * T; // no tear and no burst for those who asked for none
      const m = Math.floor(n.left / 60), s = n.left % 60; C[5] = 8; C[1] = 8 + m; C[2] = 8 + Math.floor(s / 10); C[3] = 8 + (s % 10); C[4] = { dark: 19, go: 18, record: 20, house: 21 }[n.third];
    },
  };
}
