// Single objects of the street that are drawn by their own files in place of blocks: tree crowns, the train, shop signs,
// counter lamps. This file only ties them to the renderer, from outside, so that the renderer itself stays as it is.
import { ID } from '../core/blocks.js';
import { HOOK } from '../core/mesher.js';
import { Crowns, treeHidden } from './crown.js';
import { ShopSigns } from './signs.js';
import { Lamps, lampKind } from './lamps.js';
import { Shrine, shrineHidden } from './shrine.js';
import { Store } from './store.js';
import * as THREE from 'three';
import { trainCar, CAR } from './train.js';

function geom(m) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('aDat', new THREE.BufferAttribute(m.dat, 4)); g.setAttribute('aLit', new THREE.BufferAttribute(m.lit, 4, true)); g.setAttribute('aNor', new THREE.BufferAttribute(m.nor, 4));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingSphere(); return g;
}

const SAKURA = ID.sakura, LEAVES = ID.leaves, BARK = ID.bark;
HOOK.hide = (id, x, y, z, at) => id === SAKURA || ((id === BARK || id === LEAVES) && treeHidden(x, y, z)) || lampKind(id, x, y, z, at) > 0 || shrineHidden(x, y, z);

export function installObjects(Renderer) {
  const P = Renderer.prototype, wrap = (name, after) => { const was = P[name]; P[name] = function (...a) { const r = was.apply(this, a); after.apply(this, a); return r; }; };
  const setting = P.settingWorld; P.settingWorld = function* (w) { yield* setting.call(this, w); yield; this._dressWorld(); }; // setWorld goes through it too
  P._dressWorld = function () { if (!this.crowns) this.crowns = new Crowns(this); this.crowns.dirty = true; this.crowns.t = 0; this.crowns.analyse(); if (!this.shrine) this.shrine = new Shrine(this); this.shrine.analyse(); this.shrine.dirty = true; this.shrine.t = 0; this.world.markAll(); if (!this.lamps) this.lamps = new Lamps(this); this.lamps.dirty = true; this.lamps.t = 0; if (!this.store) this.store = new Store(this); this.store.dirty = true; this.store.t = 0; this.store.sig = ''; };
  wrap('setQuality', function () { if (this.crowns) this.crowns.dirty = true; });
  wrap('remesh', function () { if (this.crowns) this.crowns.dirty = true; if (this.lamps) this.lamps.dirty = true; if (this.shrine) this.shrine.dirty = true; if (this.store) this.store.dirty = true; });
  const render = P.render; P.render = function (...a) { if (this.crowns && this.world && !this.lost) { const now = performance.now(); this.crowns.step(now); if (this.lamps) this.lamps.step(now); if (this.shrine) this.shrine.step(now); if (this.store) this.store.step(now); } return render.apply(this, a); };
  const buildSigns = P._buildSigns; P._buildSigns = function (...a) { if (!this.shopSigns) this.shopSigns = new ShopSigns(this); this.shopSigns.clear(); return buildSigns.apply(this, a); };
  wrap('_drawSign', function (q) { if (this.shopSigns) this.shopSigns.draw(q, this.world.meta.signs); });
  wrap('_signVis', function () { if (this.shopSigns && this.signs) this.shopSigns.sync(this.signs); });
  // the train: the same three cars in the same place, drawn anew
  wrap('setTrain', function () { const T = this.train; if (!T || !T.lit) return; const on = (this.env ? this.env.night : 1) > 0.22; if (T.lit[0].visible !== on) { for (const m of T.lit) m.visible = on; for (const m of T.day) m.visible = !on; } });
  wrap('_buildEntities', function () {
    const T = this.train; if (!T) return;
    for (const m of [...T.grp.children]) { T.grp.remove(m); m.geometry.dispose(); }
    // two sets of cars, one with the windows lit for the dark hours and one with dark glass for the day
    T.lit = []; T.day = [];
    for (const on of [true, false]) ['head', 'mid', 'tail'].forEach((kind, k) => { const m = new THREE.Mesh(geom(trainCar(kind, k + 1, on)), T.mat); m.position.set(0, 0, -k * (CAR + 0.6) - CAR); m.visible = on; T.grp.add(m); (on ? T.lit : T.day).push(m); });
  });
  const dispose = P.dispose; P.dispose = function (...a) { if (this.crowns) { this.crowns.dispose(); this.crowns = null; } if (this.shopSigns) { this.shopSigns.dispose(); this.shopSigns = null; } if (this.lamps) { this.lamps.dispose(); this.lamps = null; } if (this.shrine) { this.shrine.dispose(); this.shrine = null; } if (this.store) { this.store.dispose(); this.store = null; } return dispose.apply(this, a); };
}
