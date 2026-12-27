// THE COAT: the clear lacquer over a car's paint, a second, sharper shine above the softer one of the colour underneath. Only vehicles.js includes it.
//   n = coatSkin(n, vL, px)                          which way the lacquer looks (a little orange peel close up)
//   c = coat(c, base, refl, n, V, F, rough, paint)   c: the finished colour as it is today. base: the paint's own, refl: what the panel mirrors at its own roughness,
//                                                    F: its share of mirror, paint: 1 on lacquered bodywork, 0 on rubber, glass, bare metal and matt film
// uFxCoat 0..1: the rung 'coat'. Phones have it too, so nothing heavy: city() may be asked once more only where uFxRelief is up as well
export const COAT_U = { uFxCoat: { value: 0 } };

export const COAT = /* glsl */ `
uniform float uFxCoat;
vec3 coatSkin(vec3 n, vec3 l, float px){ return n; }
vec3 coat(vec3 c, vec3 base, vec3 refl, vec3 n, vec3 V, float F, float rough, float paint){ return c; }
`;
