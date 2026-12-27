// TWO MAKES OF EVERY HEAVY SHADER. The rich one carries the shadows of the sun, the relief and what is laid over the picture, and a card on Windows takes seconds to build it.
// The plain one is the same text with all of that cut out (#define EARLY; BARE and CALM in the last passes, whose material says in userData.pass what the rich make of it is told): it is what the picture is opened with. While an effect stands at nought
// both draw the very same picture, so one can take the place of the other behind it, and then the effect fades in (warm.js, lift; ladder.js, hold).
//   makesOf(renderer).dress(m)     before a material is first shown to the card. Says true when there is a rich make of it to be fetched later
//   makesOf(renderer).wear(m, rich)     which of the two the next compile is about
// A phone's shaders are short for good (LEAN, lib.js): there is nothing to fetch.
import { isPhone } from '../config.js';

const PHONE = isPhone(), DEAR = '(sunSeenFast|sunSeen|roadRelief|rockRelief|wallRelief)\\(', texts = new Map();
/** does this text ask for anything the plain make leaves out? What it only declares does not count: the card throws that away by itself */
export function heavy(text) { let h = texts.get(text); if (h === undefined) texts.set(text, (h = new RegExp(`\\b${DEAR}`).test(text.replace(new RegExp(`\\b(float|vec3) ${DEAR}`, 'g'), '')))); return h; }
/** its switches, but for ours: two materials are alike whichever make they wear just now (bundle.js) */
export const switches = (m) => { const { EARLY, BARE, CALM, ...d } = m.defines || {}; return JSON.stringify(d); };

const all = new WeakMap();
export const makesOf = (renderer) => { let a = all.get(renderer); if (!a) all.set(renderer, (a = createMakes(!!renderer.extensions?.has('KHR_parallel_shader_compile')))); return a; };
function createMakes(calm) { // calm: where the browser cannot say whether a shader is ready it may stay with the plain ones for good, so those keep what a drive wants to see
  const known = new Set(), seen = new WeakMap(), two = (m) => !!m.userData.pass || heavy(m.fragmentShader), name = (m) => `${m.fragmentShader}|${m.side}|${switches(m)}|${m.userData.pass ? JSON.stringify(m.userData.pass) : ''}`; // known: the rich ones that stand already, so that a car picked later does not go through the plain one again
  const wear = (m, rich) => { const { EARLY, BARE, CALM, ...d } = m.defines || {}, p = m.userData.pass; m.defines = rich ? { ...d, ...p } : p ? { ...d, BARE: 1, ...(calm && { CALM: 1 }) } : { ...d, EARLY: 1 }; };
  return {
    wear,
    dress(m) {
      if (PHONE || !m.isShaderMaterial) return false; let s = seen.get(m); if (s !== undefined) return s;
      s = two(m) && !known.has(name(m)); seen.set(m, s); if (two(m)) wear(m, !s); else if (m.uniforms.uFxSun) wear(m, false); /* it asks for none of it: what it would only carry along is cut out for good */ return s;
    },
    /** what is only drawn when the rich ones are there never needs a plain one */
    only(m) { if (!PHONE) seen.set(m, false); },
    /** it has its rich make, and so has whoever comes with the same text */
    done(m) { known.add(name(m)); seen.set(m, false); },
    /** is the rich make of this one there? */
    has: (m) => PHONE || known.has(name(m)),
  };
}
