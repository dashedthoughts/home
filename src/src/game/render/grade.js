// THE COLOURS OF THE HOUR, the last thing that happens to a picture (post.js, Final). A dozen sums and no look at any picture, so it has no rung of its own: it comes and goes with 'relief' (ladder.js), which no phone and no LOW ever has.
// uGrade 0 = the picture as the tone curve leaves it; by hand, for pictures and tests: fx.grade = false.
// low: what the shadows lean to, high: what the lights lean to (added, in screen values). gain: the light between them. sat: 1 = as it is. gam: under 1 the middle is lifted, over 1 it is deeper. Black stays black: low only comes in above it
const G = (low, high, gain, sat, gam) => ({ low, high, gain, sat, gam });
export const GRADES = {
  tokyo: G([-0.007, 0.001, 0.011], [0.022, 0.006, -0.022], [1.01, 1, 1.01], 1.09, 1.03),      // midnight: blue in the dark, lamps and faces a little warmer than they are
  midnight: G([-0.008, 0.003, 0.011], [0.020, 0.008, -0.016], [0.99, 1, 1.02], 1.05, 1.02),
  dusk: G([-0.003, -0.002, 0.011], [0.022, 0.004, -0.020], [1.01, 1, 0.99], 1.06, 1.02),
  dawn: G([-0.006, 0.001, 0.010], [0.018, 0.008, -0.018], [1, 1, 1], 1.05, 1.01),
  outrun: G([0.001, -0.003, 0.012], [0.016, 0, -0.008], [1, 1, 1], 1.03, 1.02),
};
Object.defineProperty(GRADES, 'lines', { value: G([-0.006, 0.002, 0.006], [0, 0.004, 0.004], [1, 1, 1], 1, 1.03) }); // the race of light
export const GRADE_U = () => ({ uGrade: { value: 0 }, uLow: { value: [0, 0, 0] }, uTop: { value: [0, 0, 0] }, uGain: { value: [1, 1, 1] }, uTone: { value: [1, 1] } });
export const GRADE = /* glsl */ `
uniform float uGrade; uniform vec3 uLow, uTop, uGain; uniform vec2 uTone;
vec3 graded(vec3 c){ float l = dot(c, vec3(.2126, .7152, .0722)); vec3 g = pow(max(c, vec3(0.)), vec3(uTone.y)) * uGain; g = mix(vec3(dot(g, vec3(.2126, .7152, .0722))), g, uTone.x);
  g += uLow * (1. - l) * (1. - l) * min(1., l * 9.) + uTop * l * l * (1. - smoothstep(.8, 1., l)); return mix(c, clamp(g, 0., 1.), uGrade); } // pure white stays white
`;
/** once a picture. on: 0..1, the rung. In rain everything loses a little colour */
export function tint(lens, time, rain, on) {
  const g = GRADES[time] || GRADES.tokyo; lens.uGrade.value = on; if (!(on > 0)) return; const t = lens.uTone.value; t[0] = 1 + (g.sat - 1) * (rain ? 0.5 : 1); t[1] = g.gam;
  for (let i = 0; i < 3; i++) { lens.uLow.value[i] = g.low[i]; lens.uTop.value[i] = g.high[i]; lens.uGain.value[i] = g.gain[i]; }
}
