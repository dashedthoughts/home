// What a gantry over the road and a barrier in a bend leave to see in the dark (the race of light, night.js): one thin line each. Whoever builds them says where it runs, once.
export const EDGES = new Map();
export const edge = (a, b) => EDGES.set([...a, ...b].map((v) => v.toFixed(1)).join(), [a, b]);
