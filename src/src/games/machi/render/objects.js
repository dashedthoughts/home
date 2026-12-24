// Single objects of the street that are drawn by their own files in place of blocks: tree crowns, the train, shop signs,
// counter lamps. This file only ties them to the renderer, from outside, so that the renderer itself stays as it is.
import { ID } from '../core/blocks.js';
import { HOOK } from '../core/mesher.js';
import { Crowns } from './crown.js';
import { ShopSigns } from './signs.js';
import { Lamps, lampKind } from './lamps.js';

const SAKURA = ID.sakura, LEAVES = ID.leaves;
HOOK.hide = (id, x, y, z, at) => id === SAKURA || id === LEAVES || lampKind(id, x, y, z, at) > 0;

export function installObjects(Renderer) {
  const P = Renderer.prototype, wrap = (name, after) => { const was = P[name]; P[name] = function (...a) { const r = was.apply(this, a); after.apply(this, a); return r; }; };
  wrap('setWorld', function () { if (!this.crowns) this.crowns = new Crowns(this); this.crowns.dirty = true; this.crowns.t = 0; if (!this.lamps) this.lamps = new Lamps(this); this.lamps.dirty = true; this.lamps.t = 0; });
  wrap('remesh', function () { if (this.crowns) this.crowns.dirty = true; if (this.lamps) this.lamps.dirty = true; });
  const render = P.render; P.render = function (...a) { if (this.crowns && this.world && !this.lost) { const now = performance.now(); this.crowns.step(now); if (this.lamps) this.lamps.step(now); } return render.apply(this, a); };
  const buildSigns = P._buildSigns; P._buildSigns = function (...a) { if (!this.shopSigns) this.shopSigns = new ShopSigns(this); this.shopSigns.clear(); return buildSigns.apply(this, a); };
  wrap('_drawSign', function (q) { if (this.shopSigns) this.shopSigns.draw(q, this.world.meta.signs); });
  wrap('_signVis', function () { if (this.shopSigns && this.signs) this.shopSigns.sync(this.signs); });
  const dispose = P.dispose; P.dispose = function (...a) { if (this.crowns) { this.crowns.dispose(); this.crowns = null; } if (this.shopSigns) { this.shopSigns.dispose(); this.shopSigns = null; } if (this.lamps) { this.lamps.dispose(); this.lamps = null; } return dispose.apply(this, a); };
}
