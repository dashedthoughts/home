// SATIN BLACK: a paint that stays black under any sky. Only vehicles.js includes it, where the panel's own mirror picture (refl) is known. ink is 1 on such paint, 0 on everything else.
// It mirrors how bright a thing is and hardly its warmth: a red or orange sky on black paint is brown. Cold and violet light keeps its colour: that is a wall of light going by.
// What is very bright is held back, so that no lamp becomes a scribble; one long soft light from above draws the shape instead.
export const INK = /* glsl */ `
        if (ink > .5) { float l = dot(refl, vec3(.3, .5, .2)), hi = max(refl.r, max(refl.g, refl.b)), warm = clamp((refl.r - refl.b) / max(hi, .001), 0., 1.);
          refl = mix(refl, l * vec3(.86, .97, 1.14), .3 + .7 * smoothstep(.02, .3, warm)) / (1. + 1.1 * l);
          float up1 = hill(sq((R.y - .66) * 5.5)), along = abs(dot(R.xz, uRd)); // the long light: a soft line on the shoulder of every curve that runs with the road, fading where the panel turns to its front
          refl += vec3(.78, .9, 1.1) * ((.05 + .4 * dot(uFogTop, vec3(.3, .5, .2))) * smoothstep(.35, .95, R.y) + 1.3 * up1 * (1. - .8 * along) * (1. - .55 * step(.5, uEnv.w)) * (1. - .8 * max(0., uFuzz - 1.))); }`;
// WHITE CERAMIC: white in the dark and white under a hundred lamps. How bright it is moves between two bounds, so its form stays: it neither goes grey in the black world nor burns out to paper in the city.
export const PALE = /* glsl */ `if (pale > .5) { float l = max(dot(c, vec3(.3, .55, .15)), 1e-4); c = mix(c / l, vec3(.99, 1., 1.02), .8) * (.23 + .3 * l / (l + .5)) * mix(.66, 1., smoothstep(-.6, .5, n.y)); }
        `;
