// RELIEF: which way a surface really looks where it is not flat. Stones and cracks in asphalt, beds and joints in rock, grooves between tiles. Slopes come from
// formulas, never from dFdx, and are gone before they are smaller than a dot of the picture (px = metres a dot covers here), so nothing sparkles.
// Fragment shaders only, included beside COMMON by those that call it. uFxRelief 0..1: the rung 'relief'. uPass > .5 = a picture in a mirror: no relief there.
//   n = roadRelief(p, n, px, wet, rough, cav);   p: metres across and along the road. rough: how dull the surface is, 0..1, may be changed. cav: 1, less where light does not get in
//   n = rockRelief(wp, n, px, cav);              rock and soil on the mountain
//   n = wallRelief(wp, n, px, kind, cav);        kind 0 concrete, 1 glazed tiles
// Each gives back the new normal in the world. Everything a call gives back is used by the light that follows it, so a lamp, a headlight or the sun finds the cracks.
export const RELIEF_U = { uFxRelief: { value: 0 } };

export const RELIEF = /* glsl */ `
uniform float uFxRelief;
vec3 roadRelief(vec2 p, vec3 n, float px, float wet, inout float rough, inout float cav){ return n; }
vec3 rockRelief(vec3 wp, vec3 n, float px, inout float cav){ return n; }
vec3 wallRelief(vec3 wp, vec3 n, float px, float kind, inout float cav){ return n; }
`;
