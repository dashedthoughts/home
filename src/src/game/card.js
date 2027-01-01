// Which graphics card draws the page, and what a player can do about it. The game asks for the strong one (powerPreference in engine.js) and a Mac gives it.
// On Windows the browser draws every page with the card Windows picked for it, whatever a page asks: there only the player can change it, in the settings of Windows.
// Pure words and numbers, no screen: test/card.test.mjs
const STRONG = /RTX|GTX 1[06-9]|RX [5-9]\d{3}|Arc.*[AB][57]\d\d|Apple M\d/i, NONE = /SwiftShader|llvmpipe|Basic Render/i, SMALL = /Intel|Radeon\(TM\) Graphics|Radeon(\(TM\))? \d{3}M\b|Vega \d/i;
/** 'strong', 'small' or '' = not known. What draws without any card counts as small */
export const kindOf = (name) => (STRONG.test(name) ? 'strong' : NONE.test(name) || SMALL.test(name) ? 'small' : '');
/** the name as its owner knows it, out of "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11)" */
export function plainName(name) {
  const like = /,? or similar$/.test(name), raw = name.replace(/,? or similar$/, ''), m = /^ANGLE \([^,]*, (.*?)(, [^,]*)?\)$/.exec(raw); // Firefox names a card of the same kind, not the card itself, and says so
  const s = (m ? m[1] : raw).replace(/^ANGLE Metal Renderer: /, '').replace(/\s*\(0x[\da-f]+\)/i, '').replace(/\s*(Direct3D|OpenGL|Vulkan).*$/i, '').replace(/\((R|TM)\)/gi, '').replace(/\s+/g, ' ').trim() + (like ? ' or similar' : '');
  return NONE.test(name) || s.length < 3 ? '' : s;
}
/** what there is to say in the garage. 'none': the browser draws without a card. 'small': the little one of a Windows computer, which may have another. '' = nothing to say */
export const advice = (name, agent = '') => (NONE.test(name) ? 'none' : kindOf(name) === 'small' && /Windows/.test(agent) ? 'small' : '');
export const WAY = ['Open Windows Settings, then System, Display, Graphics', 'Choose your browser in the list, or add it', 'Set it to High performance', 'Close the browser fully and open it again'];
export const SAYS = { none: ['Your browser is not using a graphics card.', 'In its settings, under System, turn on graphics acceleration. Then restart it.'], small: ['You are on the small graphics chip.', 'If this computer has a faster card, Windows can give it to your browser.'] };
