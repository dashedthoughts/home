// Every word on the mountain, on one sheet. Boards here have no light of their own: they are read by a lamp or by your headlamps.
import * as THREE from 'three';
import { U, COMMON } from '../lib.js';

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif', EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';
export function makeSigns() {
  const W = 1024, H = 512, c = document.createElement('canvas'), uv = {}, cells = []; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); let px = 0, py = 0, row = 0;
  const cell = (name, w, h, draw) => { if (px + w > W) { px = 0; py += row + 4; row = 0; } cells.push([px, py, w, h, draw]); uv[name] = [(px + 1) / W, 1 - (py + h - 1) / H, (px + w - 1) / W, 1 - (py + 1) / H]; px += w + 4; row = Math.max(row, h); };
  const bg = (w, h, a, rim) => { g.fillStyle = a; g.fillRect(0, 0, w, h); if (rim) { g.strokeStyle = rim; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); } };
  const txt = (s, x, y, size, col, font = EN, max = 999, align = 'center') => { g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.font = `700 ${size}px ${font}`; while (g.measureText(s).width > max && size > 12) g.font = `700 ${(size -= 2)}px ${font}`; g.fillText(s, x, y); };
  for (const d of [1, -1]) cell(d > 0 ? 'chevR' : 'chevL', 116, 116, (w, h) => { bg(w, h, '#e9e4d6'); g.fillStyle = '#c01818'; g.save(); g.translate(w / 2, h / 2); g.scale(d, 1); for (const x of [-34, 14]) { g.beginPath(); g.moveTo(x, -46); g.lineTo(x + 24, -46); g.lineTo(x + 50, 0); g.lineTo(x + 24, 46); g.lineTo(x, 46); g.lineTo(x + 26, 0); g.fill(); } g.restore(); });
  cell('wide', 116, 150, (w, h) => { bg(w, h, '#12438f', '#e8eef5'); txt('待避所', w / 2, 44, 30, '#eef4fa', JP, 96); txt('PASSING', w / 2, 88, 27, '#eef4fa', EN, 96); txt('PLACE', w / 2, 116, 27, '#eef4fa', EN, 96); });
  cell('bend', 130, 130, (w, h) => { g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); g.fillStyle = '#121212'; g.fillRect(-45, -45, 90, 90); g.fillStyle = '#f0b81a'; g.fillRect(-41, -41, 82, 82); g.restore(); g.strokeStyle = '#121212'; g.lineWidth = 10; g.beginPath(); g.moveTo(52, 94); g.lineTo(52, 58); g.arc(66, 58, 14, Math.PI, 0); g.lineTo(80, 78); g.stroke(); });
  cell('plaque', 130, 200, (w, h) => { bg(w, h, '#17120e', '#b98a2e'); ['狐', '火', '峠'].forEach((s, i) => txt(s, w / 2, 42 + i * 58, 52, '#e6bd57', JP)); });
  cell('bore', 260, 92, (w, h) => { bg(w, h, '#4b3a26', '#cdb78a'); txt('旧隧道', 20, 28, 28, '#efe2c2', JP, 150, 'left'); txt('OLD BORE', 20, 64, 38, '#efe2c2', EN, 200, 'left'); arrow(w - 34, 46, 1); });
  cell('char', 260, 92, (w, h) => { bg(w, h, '#2c3a26', '#b9c79a'); txt('炭焼き道', 20, 28, 28, '#e4ecd0', JP, 160, 'left'); txt('CHARCOAL TRACK', 20, 64, 34, '#e4ecd0', EN, 194, 'left'); arrow(w - 34, 46, 1); });
  const arrow = (x, y, d) => { g.save(); g.translate(x, y); g.rotate(d * 0.8); g.fillStyle = '#f2ead2'; g.beginPath(); g.moveTo(0, -30); g.lineTo(20, -6); g.lineTo(7, -6); g.lineTo(7, 28); g.lineTo(-7, 28); g.lineTo(-7, -6); g.lineTo(-20, -6); g.fill(); g.restore(); };
  cell('summit', 300, 150, (w, h) => { bg(w, h, '#3b2a1a', '#d8c08a'); txt('狐火峠 展望所', w / 2, 40, 38, '#f2e4bd', JP, 270); txt('FOXFIRE PASS', w / 2, 84, 40, '#f2e4bd', EN, 270); txt('189 m', w / 2, 122, 32, '#f2e4bd'); });
  cell('spur', 300, 62, (w, h) => { bg(w, h, '#20211f'); txt('尾根隧道', 20, 32, 30, '#d8d6c8', JP, 130, 'left'); txt('SPUR TUNNEL', w - 14, 34, 32, '#d8d6c8', EN, 140, 'right'); });
  cell('tea', 300, 84, (w, h) => { bg(w, h, '#241710', '#6b4a2c'); txt('茶屋 狐', 24, 42, 44, '#e9d6ab', JP, 180, 'left'); txt('TEA', w - 22, 44, 40, '#e9d6ab', EN, 90, 'right'); });
  cell('shutters', 420, 150, (w, h) => { bg(w, h, '#33261a'); for (let x = 0; x < w; x += 52) { g.fillStyle = x % 104 ? '#2a1f16' : '#3b2c1e'; g.fillRect(x, 0, 48, h); } g.fillStyle = '#e6dcc4'; g.fillRect(170, 40, 74, 56); txt('本日休業', 207, 58, 17, '#7a1512', JP, 68); txt('CLOSED', 207, 80, 19, '#26201a', EN, 66); });
  cell('horn', 116, 116, (w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1748a0'; g.beginPath(); g.arc(w / 2, h / 2, 54, 0, 7); g.fill(); g.strokeStyle = '#eef3fa'; g.lineWidth = 5; g.stroke(); txt('警笛', w / 2, 44, 30, '#eef3fa', JP); txt('HORN', w / 2, 78, 26, '#eef3fa'); });
  cell('start', 512, 60, (w, h) => { bg(w, h, '#0d0c0b'); g.fillStyle = '#ece6d6'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillRect(i * 15, j * 15, 15, 15); g.fillRect(w - 60 + i * 15, j * 15, 15, 15); } txt('FOXFIRE PASS', w / 2, h / 2 + 2, 44, '#f0b81a', EN, 350); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const paint = () => { g.clearRect(0, 0, W, H); for (const [x, y, w, h, draw] of cells) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(w, h); g.restore(); } tex.needsUpdate = true; };
  paint(); for (const f of ['700 34px "Noto Sans JP"', '700 40px Rajdhani']) if (document.fonts && !document.fonts.check(f, f.includes('JP') ? '狐' : 'A')) document.fonts.load(f, f.includes('JP') ? '狐火峠旧隧道炭焼き道待避所尾根茶屋本日休業警笛' : 'A').then(paint).catch(() => {});
  return { tex, uv };
}
/** boards: aG is how bright a lamp makes them; your headlamps do the rest */
export const boardMaterial = (tex) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, map: { value: tex } },
  vertexShader: 'attribute float aG; varying float vG; varying vec2 vUv; varying vec3 vWp, vNn; void main(){ vUv = uv; vG = aG; vNn = normal; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: `${COMMON} uniform sampler2D map; varying float vG; varying vec2 vUv; varying vec3 vWp, vNn; void main(){ vec4 t = texture2D(map, vUv); if (t.a < .5) discard; vec3 n = normalize(vNn); if (!gl_FrontFacing) { t.rgb = vec3(.06); n = -n; }
    float head = headlight(vWp, n); vec3 c = t.rgb * (uAmb * .8 + vG + uDay * .3 + vec3(1., .96, .88) * head * (gl_FrontFacing ? 5.5 : 3.) + beacons(vWp, n) * 5.);
    c += t.rgb * sunFall(vWp, n, sunSeen(vWp, n)) * .28; // SUN
    gl_FragColor = vec4(fogged(c, vWp), 1.); }` });
