// Single objects of the street that are drawn by their own files in place of blocks: tree crowns, the train, shop signs,
// counter lamps. This file only ties them to the renderer, from outside, so that the renderer itself stays as it is.
import { ID } from '../core/blocks.js';
import { HOOK } from '../core/mesher.js';
import { Crowns } from './crown.js';

const SAKURA = ID.sakura, LEAVES = ID.leaves;
HOOK.hide = (id) => id === SAKURA || id === LEAVES;

export function installObjects(Renderer) {
  const P = Renderer.prototype, wrap = (name, after) => { const was = P[name]; P[name] = function (...a) { const r = was.apply(this, a); after.apply(this, a); return r; }; };
  wrap('setWorld', function () { if (!this.crowns) this.crowns = new Crowns(this); this.crowns.dirty = true; this.crowns.t = 0; });
  wrap('remesh', function () { if (this.crowns) this.crowns.dirty = true; });
  const render = P.render; P.render = function (...a) { if (this.crowns && this.world && !this.lost) this.crowns.step(performance.now()); return render.apply(this, a); };
  const dispose = P.dispose; P.dispose = function (...a) { if (this.crowns) { this.crowns.dispose(); this.crowns = null; } return dispose.apply(this, a); };
}
