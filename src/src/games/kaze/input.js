// KAZE input: keyboard (remappable), gamepad (standard mapping) and touch, merged into one held-state snapshot.
import { DEFAULT_KEYS } from './save.js';
const ACTIONS = Object.keys(DEFAULT_KEYS);
export class Input {
  constructor() { this.latch = {}; this.keys = {}; this.map = JSON.parse(JSON.stringify(DEFAULT_KEYS)); this.touch = {}; this.script = {}; this.mode = 'kb'; this.pad = {}; this.choose = 0; this.onEsc = null; this.capture = null; this.live = null; this.raw = {}; this.hush = {}; this.nav = {}; this.tap = {}; }
  setMap(m) { this.map = Object.assign(JSON.parse(JSON.stringify(DEFAULT_KEYS)), m || {}); }
  attach(target) {
    this.kd = (e) => {
      if (this.capture) { e.preventDefault(); this.capture(e.code); return; }
      const c = e.code; this.mode = 'kb';
      if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); this.onEsc && this.onEsc(); return; }
      // the keys belong to the fight only while there is one. In a menu they are the browser's: Tab, arrows, Space, Enter.
      // live(): 2 the road and the fight, 1 the haiku (its numbers, and the key that stands him up), 0 a menu
      if (c === 'NumpadEnter' && this.live && this.live() === 1) this.keys.Enter = true;
      const live = this.live ? this.live() : 2; if (live === 0 || (live === 1 && !/^Digit[123]$/.test(c))) { if (live && !e.repeat) { this.keys[c] = true; if (this.map.dodge.includes(c)) e.preventDefault(); for (const a of ACTIONS) if (this.map[a].includes(c)) this.latch[a] = true; } return; }
      // a key held down since before this moment repeats, but it is not a new press; only walking may go on
      if (e.repeat && !this.keys[c] && !['left', 'right', 'run'].some((a) => this.map[a].includes(c))) { if (this.isGameKey(c)) e.preventDefault(); return; }
      if (c === 'Digit1' || c === 'Digit2' || c === 'Digit3') this.choose = +c.slice(5);
      if (c === 'Enter' || c === 'NumpadEnter') this.keys.Enter = true;
      if (this.isGameKey(c)) e.preventDefault();
      this.keys[c] = true;
      // [combat] latch the press: a tap that starts and ends between two frames (a slow frame) still reaches the sim once
      if (!e.repeat) for (const a of ACTIONS) if (this.map[a].includes(c)) this.latch[a] = true;
    };
    this.ku = (e) => { this.keys[e.code] = false; if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') this.choose = 0; if (e.code === 'Enter' || e.code === 'NumpadEnter') this.keys.Enter = false; };
    this.blur = () => { this.keys = {}; this.settle(); };
    // right mouse button parries; the context menu is suppressed on the play surface
    this.md = (e) => { if (e.button === 2) { this.mouseParry = true; this.mode = 'kb'; } };
    // the left button cuts: it is the first thing anyone with a mouse tries. (A finger makes mouse clicks of its own: only a real mouse counts)
    this.pd = (e) => { if (e.pointerType === 'mouse' && e.button === 0 && e.target && e.target.tagName === 'CANVAS' && (!this.live || this.live() === 2)) { this.latch.slash = true; this.mode = 'kb'; } };
    this.mu = (e) => { if (e.button === 2) this.mouseParry = false; };
    this.cm = (e) => { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); };
    target.addEventListener('keydown', this.kd); target.addEventListener('keyup', this.ku); window.addEventListener('blur', this.blur);
    window.addEventListener('mousedown', this.md); window.addEventListener('pointerdown', this.pd); window.addEventListener('mouseup', this.mu); window.addEventListener('contextmenu', this.cm);
    this.target = target;
  }
  // the screen has changed: fingers that were on the glass, presses still waiting and pad buttons still down belong to the last one.
  // (keys keep their true state: keyup is heard on every screen)
  settle() { this.latch = {}; for (const k in this.touch) this.touch[k] = false; this.mouseParry = false; for (const k in this.raw) if (this.raw[k] && !['left', 'right', 'run', 'walk'].includes(k)) this.hush[k] = 1; }
  detach() { if (!this.target) return; this.target.removeEventListener('keydown', this.kd); this.target.removeEventListener('keyup', this.ku); window.removeEventListener('blur', this.blur); window.removeEventListener('mousedown', this.md); window.removeEventListener('pointerdown', this.pd); window.removeEventListener('mouseup', this.mu); window.removeEventListener('contextmenu', this.cm); }
  isGameKey(c) { if (c === 'Space' || c.startsWith('Arrow')) return true; for (const a of ACTIONS) if (this.map[a].includes(c)) return true; return false; }
  pollPad() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && [...pads].find((x) => x && x.connected);
    const o = this.pad; for (const k in o) o[k] = false; this.tap = {}; if (!p) { this.raw = {}; this.nav = {}; this.hush = {}; return; }
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    o.left = ax < -0.35 || b(14); o.right = ax > 0.35 || b(15); o.down = ay > 0.6 || b(13); o.run = Math.abs(ax) > 0.85 || b(10); o.walk = Math.abs(ax) > 0.35 && Math.abs(ax) <= 0.85; // [combat] a light push walks (running is the default)
    o.up = b(0) || b(12); o.dodge = b(1); o.slash = b(2); o.heavy = b(3); o.parry = b(5) || b(7); o.focus = b(6); o.wind = b(4); o.interact = b(0) || b(12); o.heal = b(13) && !(ay > 0.6); o.confirm = b(0); o.swap = b(11) || b(8);
    o.start = b(9);
    if (p.buttons.some((x) => x && x.pressed) || Math.abs(ax) > 0.4) this.mode = 'pad';
    { const N = { up: b(12) || ay < -0.6, down: b(13) || ay > 0.6, left: b(14) || ax < -0.6, right: b(15) || ax > 0.6, ok: b(0), back: b(1) }; for (const k in N) if (N[k] && !this.nav[k]) this.tap[k] = true; this.nav = N; } // for the menus: each push once
    this.raw = Object.assign({}, o); for (const k in this.hush) if (o[k]) o[k] = false; else delete this.hush[k];
    if (o.start && !this.padStart) this.onEsc && this.onEsc(); this.padStart = o.start;
  }
  // while a blow stops time the sim reads nothing, so watch every device here: a tap made in the freeze reaches the sim as one
  // fresh press when time moves on, and a key let go is seen to have been let go
  hold(prev) {
    this.pollPad();
    for (const a of ACTIONS) {
      let v = !!this.pad[a] || !!this.touch[a] || !!this.script[a] || (a === 'parry' && !!this.mouseParry); for (const c of this.map[a]) if (this.keys[c]) v = true;
      if (!prev[a]) { if (v) this.latch[a] = true; } else if (!v) { prev[a] = false; this.latch[a] = false; }
    }
  }
  snapshot(out) {
    this.pollPad();
    for (const a of ACTIONS) { let v = false; for (const c of this.map[a]) if (this.keys[c]) { v = true; break; } out[a] = v || !!this.pad[a] || !!this.touch[a] || !!this.script[a] || (a === 'parry' && !!this.mouseParry) || !!this.latch[a]; this.latch[a] = false; }
    // [combat] running is the default; the run key (Shift) or a light stick push walks outside a fight
    out.walk = !!(out.run && !this.pad.run) || !!this.pad.walk || !!this.script.walk;
    out.confirm = !!(this.keys.Enter || this.pad.confirm || this.touch.confirm || this.script.confirm);
    out.cancel = !!this.script.cancel;
    out.choose = this.choose || this.script.choose || 0;
    // the shared interact key also works to sit/bow on a pad (A)
    return out;
  }
  labels() {
    if (this.mode === 'pad') return { left: 'LS', right: 'LS', up: 'A', dodge: 'B', slash: 'X', heavy: 'Y', parry: 'RB', focus: 'LT', interact: 'A', wind: 'LB', heal: 'Down', swap: 'R3', click: '', rclick: '' };
    if (this.mode === 'touch') return { left: 'Stick', right: 'Stick', up: 'Stick up', dodge: 'Dodge', slash: 'Cut', heavy: 'Heavy', parry: 'Parry', focus: 'Focus', interact: 'Red circle', wind: 'Wind', heal: 'Heal', swap: 'Change', click: '', rclick: '' };
    const o = { click: 'left click', rclick: 'right click' }; for (const a of ACTIONS) o[a] = keyName(this.map[a][0]); return o;
  }
}
export function keyName(c) {
  if (!c) return '?'; if (c.startsWith('Key')) return c.slice(3); if (c.startsWith('Digit')) return c.slice(5);
  return { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ControlLeft: 'Ctrl', AltLeft: 'Alt', Enter: 'Enter', Tab: 'Tab' }[c] || c;
}
export { ACTIONS };
