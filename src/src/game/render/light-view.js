// THE RACE OF LIGHT in the picture: the one place where render/world.js and engine.js hand over to it. Outside such a race nothing in here runs, and the picture is the one it always was.
// It draws nothing itself. It says which light a machine draws behind it, where the lens stands, and passes everything else on to five parts, each with a file and an owner of its own:
//   dress.js        the city in the dark: lamps out, lines of light along the kerbs (Tokyo). The other world has its places in render/field/
//   tokyo/night.js the one thing of light in each stretch of that city that would only be dark
//   field/switch.js the change in the garage, 2000 ms from the tap to the hit
//   field/gone.js   somebody breaks into points of light and is built again
//   field/chop.js   a rival in pieces, in the race of solid light: his wall goes out, and he is built again
//   field/graze.js  you scrape along a wall that cuts
//   field/ends.js   won and lost: the light running back into the city, the door
//   (and one line that tells the places of the field what has been cut: field/index.js, call)
//   field/slab.js   the slab outside each right angle: dark, or white when you may tap
// Each of them is made once, with ctx, the first time it is wanted, and gives back an object. It may leave out whatever it does not need:
//   enter(S, see)      the race is on (also after every restart) · step(S, dt, see) every picture while it is · leave() it is over: everything as it was before · on(e, S) something has happened (the events of light-race.js, and 'go', 'complete', 'overtake')
// ctx = { scene, add, U, road, camera, glows, pools, sparks, smoke, me(), rivals(), place(), ripple(i), phone }: road = roadUniforms, me() = the player's vehicle, rivals()[i] belongs to S.rivals[i] and to S.light.others[i], ripple(i) = you have gone through the wall of that one, where you are
// see = { full: nobody has asked for less movement, mode: which view, clock: seconds }
import { Vector3 } from 'three';
import { SCENE } from '../track/circuit.js';
import { LOW, STRUCK, struck } from './lens.js';
import { createSeat } from './light-lens.js';
import { createBurn, BURN } from './burn.js';
import { lightOf, othersOf, mineOf, shineOf, coatOf, sixOf, leanFor, LIGHT, WALLS } from '../light.js';
import { LIGHT_WEIGHT } from '../ride.js';
import { createDress } from './dress.js';
import { createNight } from './tokyo/night.js';
import { createSwitch } from './field/switch.js';
import { createGone } from './field/gone.js';
import { createChop, burnt } from './field/chop.js';
import { createGraze } from './field/graze.js';
import { createSurge } from './field/surge.js'; // the boost in the road and in the air
import { createEnds } from './field/ends.js';
import { createSlabs } from './field/slab.js';
import { createDeck } from './field/leap.js';
import { thin, onFloor } from './field/thin.js';
import { createAnswers } from './field/answers.js';
import { AROUND, aroundTower } from './field/around.js';
import { besideLeap } from './field/passby.js';
import { lifted, follows } from '../deeds.js';
import { TURN } from '../snap.js';
import { createLightAir } from './field/air.js';
/** the lens hangs back while he pulls and comes up to him when he lifts or brakes: metres at so many m/s², eased twice, so that it never starts with a jerk */
const HANGS = { by: 0.7, at: 30, soft: 9 };

export { lightOf, othersOf, mineOf, coatOf, sixOf, LIGHT_WEIGHT };
/** how far away the wall of another rider is still drawn, metres */
export const SEEN = 420;
const LAMP = 14; // the lines of light on a machine (vehicles.js, SLOT.LINE)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180;

export function createLightView(ctx) {
  const burns = createBurn(), cell = burns.out, air = createLightAir(ctx); let parts = null, chop = null, on = null, change = null, blow = null; const seat = createSeat(), P = new Vector3(), A = new Vector3(), T1 = new Vector3(), see = { full: true, mode: 'chase', clock: 0 }, each = (what, ...a) => { for (const p of parts) p[what]?.(...a); };
  /** he has just met a barrier: is it the first time in this lap, and which way did he stand */
  function aside(S, full, me, y0) {
    if (!S.down) { if (blow) blow.now = false; return; } if (blow?.now) return;
    const again = blow && blow.S === S && blow.lap === S.lap && S.raceT >= blow.t; blow = { S, lap: S.lap, t: S.raceT, now: true, seen: full && !again, side: S.x > 0 ? -1 : 1, yaw: -me.root.rotation.y, at: { x: me.root.position.x, y: y0, z: me.root.position.z } };
  }
  const made = () => (parts ||= [createDress(ctx), createNight(ctx), createGone(ctx), (chop = createChop(ctx)), createGraze(ctx), createSurge(ctx), createEnds(ctx), createSlabs(ctx), createDeck(ctx), createAnswers(ctx), air]);
  return {
    /** the colour of the wall behind rider i (-1: yours), into c. How bright it is lies in the colour */
    /** how high over the road he flies: rival r, or you */
    lift: (S, r) => lifted(S, r), /** 1 = there is a road under him (i: a rival, -1 = you) */ grounded: (S, i) => (lifted(S, S.rivals[i]) > 0.05 ? 0 : 1), /** 1 = he is on the black floor, his wall stands longer there */ wide: (S, i) => (SCENE?.field ? onFloor((i < 0 ? S.d : S.rivals[i].d) % S.len) : 0), colour(S, i, c) { const L = S.light, r = i < 0 ? L.me : L.others[i]; return c.set(r.line).multiplyScalar(shineOf(r, i < 0) * (i < 0 ? 1 - 0.3 * cell.draw + 0.35 * cell.surge : 1)); },
    /** how far the others lie over, before the weight of a rider comes in (LIGHT_WEIGHT): k = the bend of the road */
    lean: (k, V, vx) => leanFor((k * V * V) / LIGHT.grip + clamp(vx * 0.05, -0.25, 0.25)),
    /** how long and how high the light stands behind a machine. mk = how much this machine can draw: 0 on LOW */
    wall: WALLS, thin: (walls, dt) => thin(walls, ctx.camera, dt, see.full), life: (mk) => (mk ? WALLS.life : WALLS.short), /** is rival i the first of the five? His wall has its whole colour */ leads: (S, i) => i >= 0 && !S.rivals[i].gone && S.rivals.every((r) => r.gone || r.d <= S.rivals[i].d),
    /** how much of all six walls is left: they go out when you have won, the lens is on its way down to where it would stand inside your own */
    left: (S) => (S.done && S.light.won ? clamp(1 - S.doneT / 0.8, 0, 1) : 1),
    /** once a picture, before anything of it is drawn */
    step(S, dt, fx, mode, clock) {
      { const u = ctx.me()?.mat?.uniforms; burns.step(S, dt, !!fx.full, !!S.done || !!S.light?.turn || !!S.light?.swing || S.light?.slab?.far < Math.abs(S.B.V) * 1.2 + 20); if (u?.uCell) { u.uCell.value.set(cell.cells, cell.front, cell.pulse, cell.lines); u.uFlare.value = cell.flare; } if (cell.fired && S.light) ctx.ripple(-1); } // the boost: the cells, the light in the lines, the wave in your own wall
      change?.away(); see.full = !!fx.full; see.cell = cell; see.mode = mode; see.clock = clock; if (on !== S.light) { if (on && !S.light) each('leave'); on = S.light; if (on) { made(); each('enter', S, see); } } if (on) each('step', S, dt, see);
    },
    /** the race of solid light (hard.js). away: there is nothing of this rival, only his wall going out · rival: he is seated, take him apart or build him again (field/chop.js) · blade: his wall for this picture: it cuts, how much of it is out already, and how near he is to coming across your bows */
    away: (v, r) => !!chop?.away(v, r), rival(i, v, r, S, dt) { chop?.rival(i, v, r, S, dt); },
    blade(S, i, wall, v, dt) { const hard = !!(S.light?.hard || S.light?.glitch), r = S.rivals[i], to = hard && r && !r.gone && S.light.hunter === i ? 1 : 0; v.bold = clamp((v.bold || 0) + (to ? dt / 0.12 : -dt / 0.3), 0, 1); wall.cuts(hard, v.bold, r?.gone ? burnt(r.gone) : 0); const m = v.mat?.uniforms.uMt.value[LAMP]; if (m) { v.lampWas ??= m.w; m.w = v.lampWas * (1 + 0.9 * v.bold); } },
    /** the race is gone, whatever the rules say: another map, or the garage */
    stop() { if (on) each('leave'); on = null; air.leave(); },
    on(e, S) { if (!on) return; if (e.type === 'cross' && see.full) ctx.ripple(e.idx); each('on', e, S); },
    /** the change in the garage: t = milliseconds since the tap, null = nothing of it (any more). way = 1 into the race of light, -1 out of it */
    change(t, way, full) { if (t === null && !change) return; (change ||= createSwitch(ctx)).step(t, way, full); },
    /** the garage of this world (field/room.js): true when it is to be drawn in the place of the other one. lit = the settings are those of a race of light */
    inside(lit) { return (change ||= createSwitch(ctx)).inside(lit); }, street(me) { change?.street(me); }, lay(ms, both) { return (change ||= createSwitch(ctx)).lay(ms, both); }, room(me, K, clock) { air.room(); change.show(me, K, clock); }, get bright() { return change ? change.light : 1; }, get stage() { return change?.room || null; },
    /** where the lens stands. cam = the lens as world.js remembers it: yaw, pitch and look are eased there, nothing here is thrown or swung. o = the road where you are, side = which way there is more room, 1 = left */
    lens(S, me, cam, o, mode, dt, full, fovFor) {
      const camera = ctx.camera, B = S.B, L = seat.step(S, dt, cam.first, !full), first = cam.first, go = (k, to, r) => { cam[k] = first || !Number.isFinite(cam[k]) ? to : cam[k] + (to - cam[k]) * (1 - Math.exp(-dt * r)); return cam[k]; }, W = LOW.wheel, low = mode === 'far';
      const T = S.light.turn, Q = S.light.swing; if (Q && Q !== cam.square) { cam.square = Q; cam.from = cam.yaw; cam.by = Math.atan2(Math.sin(Q.c.hb - cam.yaw), Math.cos(Q.c.hb - cam.yaw)); cam.v = clamp(((cam.rate || 0) * TURN.lens) / (cam.by || 1), -0.2, 1); cam.look0 = cam.look; cam.from -= (cam.by * cam.v * Q.t) / TURN.lens; } // a right angle: round with him in one arc. It knows when he is about to turn and sets off a touch before him, at the pace it had, and comes to rest where he points, never beyond it
      if (Q && !first) { const u = clamp(Q.t / TURN.lens, 0, 1), u3 = u * u * u; cam.yaw = cam.from + cam.by * (full ? u3 * (u * (u * 6 - 15) + 10) + cam.v * (u - u3 * (6 - u * (8 - 3 * u))) : Q.on > TURN.time / 2 ? 1 : 0); cam.look = cam.look0 * (1 - u) * (1 - u) * (1 + 2 * u); } /* less movement: no sweep, one cut half way round */ cam.rate = first || !dt || !Number.isFinite(cam.yawWas) ? 0 : clamp(Math.atan2(Math.sin(cam.yaw - cam.yawWas), Math.cos(cam.yaw - cam.yawWas)) / dt, -1.5, 1.5); cam.yawWas = cam.yaw;
      const p = me.root.position, y0 = p.y - (me.laid?.[2] || 0) - lifted(S) + follows(S, cam), turned = low || !full ? 0 : aroundTower(S.d, camera.aspect), yaw = cam.yaw + turned * AROUND.stand, n = Math.sin(yaw), c = -Math.cos(yaw), slope = Math.tan(cam.pitch);
      const h = go('lh', low ? W.h : L.h, 5), back = go('lb', low ? W.back : L.back, 5), up = go('lu', low ? W.up : L.up, 5), to = go('ls', low ? (S.x > 0 ? 1 : -1) : 0, 3), out = -to * W.side; // to the right of the way you go: -n for the side
      const wide = full && T?.how === 'hit' && B.kt > 0 ? 4 : 0; /* the shove opens it a little */ cam.fov = first ? (low ? W.fov : L.fov) : cam.fov + ((low ? W.fov : L.fov) + wide - cam.fov) * (1 - Math.exp(-dt * 4)); cam.roll += (clamp(T || Q ? -B.lean : -B.lat / LIGHT.grip, -1, 1) * 0.05 - cam.roll) * (1 - Math.exp(-dt * 4)); if (!full) cam.roll = 0;
      const near = (low ? 0.4 : 1) * cell.push, pull = full && !low ? cell.wide : 0; { const a = first || !dt || !Number.isFinite(cam.vWas) || Q ? 0 : clamp((B.V - cam.vWas) / dt / HANGS.at, -0.7, 1); cam.vWas = B.V; cam.haul = first ? 0 : (cam.haul || 0) + (a - (cam.haul || 0)) * (1 - Math.exp(-dt * HANGS.soft)); cam.hang = first ? 0 : (cam.hang || 0) + (cam.haul - (cam.hang || 0)) * (1 - Math.exp(-dt * HANGS.soft)); } const B_ = back * (1 - BURN.near * near - 0.03 * cell.draw) + BURN.away * pull + (full && !low ? HANGS.by * cam.hang : 0), O_ = out; // the boost: a breath in, and then the machine pulls away from the lens
      let y = y0 + h - BURN.low * near - slope * B_; if (S.tunnel) y = Math.min(y, y0 + 4.4); camera.position.set(p.x - n * B_ - c * O_, y, p.z - c * B_ + n * O_);
      const a = cam.yaw + turned + (low ? 0 : cam.look * 0.28), t = Math.tan(Math.atan(slope) + up * D) * 20; camera.up.set(0, 1, 0); camera.lookAt(camera.position.x + Math.sin(a) * 20, y + t, camera.position.z - Math.cos(a) * 20); camera.rotateZ(cam.roll); aside(S, full, me, y0); if (!low && besideLeap(S, me, camera, full, fovFor)) return; /* the eased lens goes on behind him all the while, so that it is where it belongs when the picture cuts back */ const k = blow?.seen ? struck(S.down) : 0; if (!k) { camera.fov = fovFor(cam.fov + AROUND.fov * Math.abs(turned / AROUND.turn) + (full ? BURN.wide * pull - BURN.tight * cell.draw : 0)); return; }
      P.copy(camera.position); A.set(0, 0, -back - 1).applyQuaternion(camera.quaternion).add(P); const q = blow.at, fx = Math.sin(blow.yaw), fz = -Math.cos(blow.yaw), w = blow.side * STRUCK.out; // where he broke, in the measure of the machine as it stood then
      camera.position.set(q.x + fx * STRUCK.on - fz * w, q.y + STRUCK.h, q.z + fz * STRUCK.on + fx * w).lerp(P, 1 - k); T1.set(q.x + fx * STRUCK.at[0], q.y + STRUCK.at[1], q.z + fz * STRUCK.at[0]).lerp(A, 1 - k); camera.up.set(0, 1, 0); camera.lookAt(T1); // what it looks at goes over, not how it is turned: he never leaves the picture
      camera.fov = fovFor(cam.fov + (STRUCK.fov - cam.fov) * k);
    },
    dispose() { if (parts) each('dispose'); change?.dispose?.(); },
  };
}
