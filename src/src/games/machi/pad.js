// Gamepad: sticks move and look, a dot in the middle of the picture is the cursor, and A presses whatever card is open.
const dz = (v) => { const a = Math.abs(v || 0); return a < 0.16 ? 0 : Math.sign(v) * ((a - 0.16) / 0.84) ** 1.5; };

export class Pad {
  constructor(g) { this.g = g; this.was = []; this.rep = 0; this.used = false; this.moved = false; this.still = false; }

  read() {
    const all = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of all || []) if (p && p.connected) return p;
    return null;
  }

  step(dt) {
    const g = this.g, p = this.read();
    if (!p) { if (this.used) this.release(); return; }
    const down = (i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > 0.45); };
    const hit = {}, now = []; for (let i = 0; i < 16; i++) { now[i] = down(i); hit[i] = now[i] && !this.was[i]; }
    this.was = now;
    const lx = dz(p.axes[0]), ly = dz(p.axes[1]), rx = dz(p.axes[2]), ry = dz(p.axes[3]);
    const any = lx || ly || rx || ry || now.some(Boolean);
    if (any && !this.used) { this.used = true; g.set({ pad: true }); }
    if (!this.used) return;
    if (any) { g.audio.resume(); g._userActed = true; }
    const ui = g.ui;
    if (ui.intro) { if (now.some((b, i) => b && hit[i])) g.skipIntro(); return; }

    if (ui.show && !ui.panel && ui.mode !== 'walk' && hit[0]) { g.nudge(); return; }

    // a panel, the postcard or a finished favour: move between its buttons
    const root = g.stage.querySelector('.m-panel, .m-card') || g.stage.querySelector('.m-say, .m-photo');
    const panel = root && !root.matches('.m-say, .m-photo');
    this.rep -= dt;
    const dx = (now[15] ? 1 : 0) - (now[14] ? 1 : 0) || (panel && Math.abs(lx) > 0.3 ? Math.sign(lx) : 0);
    const dy = (now[13] ? 1 : 0) - (now[12] ? 1 : 0) || (panel && Math.abs(ly) > 0.3 ? Math.sign(ly) : 0);
    if (!dx && !dy) this.rep = 0;
    if (root) {
      if ((dx || dy) && this.rep <= 0) { this.rep = 0.17; this.focus(root, dx, dy); }
      if (hit[0]) { const el = root.contains(document.activeElement) ? document.activeElement : root.querySelector('.m-cta, .m-shutter') || root.querySelector('button'); if (el) el.click(); return; }
      if (hit[1]) { if (panel && ui.panel) g.closePanel(); else if (ui.photo) { const all = root.querySelectorAll('button'); (root.matches('.m-card') ? all[all.length - 1] : root.querySelector('.m-pbtn')).click(); } else if (!ui.reqDone) g.requestAction('later'); return; }
      if (hit[9] && ui.panel) { g.closePanel(); return; }
      if (panel) { g.stick = this.moved ? null : g.stick; this.moved = false; return; }
    }
    if (hit[9]) { g.set({ panel: 'menu' }); return; }
    if (hit[8] && !ui.photo) { g.setMode(ui.mode === 'walk' ? 'build' : 'walk'); return; }
    if (hit[11]) { g.set({ photo: !ui.photo, panel: null }); return; }

    if (ui.mode === 'walk') {
      if (lx || ly) { g.stick = { x: lx, y: ly }; this.moved = true; } else if (this.moved) { g.stick = null; this.moved = false; }
      const s = 2.6 * g.settings.sens * dt;
      g.walker.yaw -= rx * s; g.walker.pitch = Math.max(-1.4, Math.min(1.4, g.walker.pitch - ry * s * 0.75 * (g.settings.invertY ? -1 : 1)));
      if (hit[0]) g._jumpPressed = true; g.touchJump = now[0];
      if (hit[7]) g.applyTool('place', g.pick()); if (hit[6] || hit[2]) g.applyTool('remove', g.pick());
      this.cycle(hit); return;
    }
    // build: the left stick slides the town under the dot, the right stick turns it, the triggers zoom
    const o = g.orbitGoal, sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), v = dt * (14 + o.dist * 0.45);
    // the walk has just ended and a thumb is still on the stick: let go first
    if (this.still) { if (lx || ly || rx || ry) return; this.still = false; }
    if (lx || ly || rx || ry || now[6] || now[7]) { g._ease = 0; g._hand(); }
    o.target[0] += (sn * ly + cs * lx) * v; o.target[2] += (cs * ly - sn * lx) * v;
    o.yaw -= rx * dt * 2.2; o.pitch += ry * dt * 1.5 * (g.settings.invertY ? -1 : 1);
    const zoom = (now[6] ? 1 : 0) - (now[7] ? 1 : 0); if (zoom) o.dist *= 1 + zoom * dt * 1.4;
    const r = g.stage.getBoundingClientRect(); g.pointer = { x: r.width / 2, y: r.height / 2, inside: true };
    if (ui.photo || root) return;
    if (hit[0]) { const h = g.pick(g.pointer.x, g.pointer.y); if (['box', 'line', 'select'].includes(ui.tool)) g.shapeTap(h); else g.applyTool(ui.tool, h); }
    if (hit[2]) g.applyTool('remove', g.pick(g.pointer.x, g.pointer.y));
    if (hit[1]) g.undo();
    if (hit[3]) g.setTool(ui.tool === 'stamp' ? 'place' : 'stamp');
    if (hit[12]) g.set({ stampRot: (ui.stampRot + 1) % 4 });
    if (hit[13] && g.request) g.requestAction(ui.doing === g.request.id ? 'do' : 'open');
    this.cycle(hit);
  }

  // shoulder buttons: next block, or next piece when a piece is in hand
  cycle(hit) {
    const g = this.g, ui = g.ui, d = (hit[5] || hit[15] ? 1 : 0) - (hit[4] || hit[14] ? 1 : 0); if (!d) return;
    if (ui.mode === 'build' && ui.tool === 'stamp') { const n = g.stamps.length, i = g.stamps.indexOf(ui.stamp); g.setStamp(g.stamps[(i + d + n) % n]); }
    else g.set({ slot: (ui.slot + d + ui.hotbar.length) % ui.hotbar.length });
    g.audio.click();
  }

  focus(root, dx, dy) {
    const cur = document.activeElement;
    if (dx && cur && cur.type === 'range' && root.contains(cur)) {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(cur, String(+cur.value + dx * (+cur.max - +cur.min) / 30)); cur.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    const els = [...root.querySelectorAll('button:not(:disabled), input:not([hidden]):not(:disabled)')].filter((e) => e.offsetParent !== null);
    if (!els.length) return;
    const at = els.indexOf(cur); if (at < 0) { els[0].focus(); els[0].scrollIntoView({ block: 'nearest' }); return; }
    // nearest control in that direction, by where it sits on screen
    const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [x, y] = c(cur); let best = null, bs = 1e9;
    for (const e of els) { if (e === cur) continue; const [ex, ey] = c(e), along = (ex - x) * dx + (ey - y) * dy, off = Math.abs(dx ? ey - y : ex - x); if (along < 4) continue; const s = along + off * 2.5; if (s < bs) { bs = s; best = e; } }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
  }

  release() { this.used = false; this.was = []; if (this.moved) this.g.stick = null; this.moved = false; this.g.touchJump = false; this.g.set({ pad: false }); }
}
