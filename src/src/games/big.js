// What a big screen needs from a game that draws for itself.
/** the games that have their arcade picture in 1920 x 1080 too, media/arcade/<id>-1920.webp (template.html names them as well) */
export const LARGE = ['ito', 'kumite', 'machi'];
/** how much larger dials and words are drawn in a window of w x h points: --ui of tokens.css. 1 up to 1536 x 820, so on phones and small laptops always 1 */
export const big = (w, h) => Math.max(1, Math.min(w / 1536, h / 820, 1.75));
/** a graphics card that can fill a big screen: such a one starts with more points, and the game takes them back if its pictures come late */
export function strong(gl) {
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); return /RTX|GTX 1[06-9]|RX [5-9]\d{3}|Arc.*A[57]|Apple M\d/i.test(n); } catch { return false; }
}
