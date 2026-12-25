// One picture of the piece for its card, drawn on a thread of its own: on the page's thread it held up the very scroll that brought the card into view.
import { createRenderer } from './render.js';

globalThis.document = { createElement: () => new OffscreenCanvas(1, 1) }; // all that render.js asks of a page, and only once it draws
onmessage = ({ data: { w, h, dpr, t, calm } }) => {
  const cv = new OffscreenCanvas(1, 1), r = createRenderer(cv, { calm }), s = r.size(w, h, dpr);
  r.draw(t); const pic = cv.transferToImageBitmap(); postMessage({ pic, width: s.width, height: s.height }, [pic]);
};
