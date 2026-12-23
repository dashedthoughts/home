// How a thing stands on the road. The road climbs (g) and is banked (cam), and a car across it leans the way the road leans under it, not the way
// it would if it pointed down the lane. Pure numbers, so the checks can use it without a screen.
/**
 * rel = which way it points, from the road's own direction (right +). lean = its own lean (a bike), right +.
 * Returns the pitch and roll of the road plane under it, for rotation order YXZ with yaw = -(road + rel)
 */
export function tilt(g, cam, rel, out = {}) {
  const c = Math.cos(rel), n = Math.sin(rel), side = Math.sin(cam);
  out.pitch = Math.atan(g * c - side * n);                              // the climb the way the nose points
  out.roll = Math.atan(-(side * c + g * n) * Math.cos(out.pitch));      // and the fall from its left wheels to its right ones
  return out;
}
const T = {};
/** put it there: o = the road at that spot (track sample), x = metres to the right of the middle */
export function stand(root, o, x, rel, lean = 0, lift = 0) {
  tilt(o.g, o.cam, rel, T);
  root.position.set(o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + lift, o.z + Math.sin(o.h) * x);
  root.rotation.set(T.pitch, -(o.h + rel), T.roll - lean, 'YXZ'); root.userData.roll = T.roll;
  return o;
}
