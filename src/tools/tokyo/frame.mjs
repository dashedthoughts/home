// The words and the reader that go round the data in lots.js.
export const HEAD = `// THE REAL STREETS, MEASURED. Written by tools/tokyo/survey.mjs: change that, not this file.
// Map data (c) OpenStreetMap contributors, under the Open Database License. Shapes, heights and uses only: no shop or company name is in here.
//
// Metres. x east, z south, from the origin of each place (its best known crossing). SURVEY.<place> holds:
//   name, floor (usual floor height), guess (share of the building heights along the streets that are guesswork)
//   streets  by id; read one with street(place, id)
//   rail     [{ id, y (top of rail), under (clear height below, 0 = no way under), w, tracks, how, kind, line }]
//   deck     [{ y (road surface), n (lanes), w, line }]  expressways and ramps in the air
//   scramble, zebras, corners, alley, tower, lots, aisles, blocks ([x, z, long, short, high, heading])  where a place has them
// how: map, aerial (measured on a photograph, to a metre or so), known (published or common knowledge), est (worked out from a layer number)
//
// street(place, id) gives { name, len, wall: [left, right] (middle of the road to the usual wall line), road (kerb to kerb), lanes, pave: [left, right],
//   how (where road and pave come from: aerial = measured by hand, pavements = from the mapped pavements, shared = people and cars together, no kerb, guess), rise (percent, up is plus), trees: { n, every, off (from the middle) }, line: [[x, z]...], left: [...], right: [...] }
// left and right are what you pass, in order, each with at (metres from the start to its near end), w (along the street) and kind:
//   'lot'   a building: d (depth), h (height), set (its front stands this far behind the wall line; minus = in front), turn (degrees its front is off the
//           street; plus = it falls away as you go forward), use, corner (0 none, 1 near end, 2 far end, 3 both), src (0 height mapped, 1 from floors, 2 guess),
//           tenants (places of business counted inside, at most 9)
//   'road' or 'lane'  a side street or a footway, w = the opening from wall to wall, lean = degrees off square
//   'gap'   a slot between buildings; 'open'  a forecourt, a car park, a park
// USE: s shops (food, bars and rooms above), o offices, r station, h homes, i hotel, p school or public, t temple, shrine or church
// Use a street from either end with turned(), but never mirror one: signs, traffic on the left and the way a street bends are all handed.
`;
export const FOOT = `export const SURVEY = RAW;
const KIND = { r: 'road', l: 'lane', g: 'gap', o: 'open' }, seen = new Map();
function side(text) {
  const out = []; let at = 0;
  for (const s of text ? text.split(';') : []) {
    if (s[0] === '=') { const m = /^=(\\d+)([rlgo])(\\d*)$/.exec(s), w = m[1] / 10; out.push({ kind: KIND[m[2]], at, w, lean: +m[3] || 0 }); at += w; continue; }
    const [gap, w, set, d, h, turn, tag] = s.split(','); at += gap / 10;
    out.push({ kind: 'lot', at, w: w / 10, set: set / 10, d: +d, h: +h, turn: +turn, use: tag[0], corner: +tag[1], src: +tag[2], tenants: +tag[3] }); at += w / 10;
  }
  return out;
}
/** one street, unpacked (and kept: do not change what you get) */
export function street(place, id) {
  const key = place + '/' + id; if (seen.has(key)) return seen.get(key);
  const { L, R, line, ...rest } = RAW[place].streets[id], pts = []; for (let i = 0; i < line.length; i += 2) pts.push([line[i], line[i + 1]]);
  const s = { ...rest, line: pts, left: side(L), right: side(R) }; seen.set(key, s); return s;
}
/** the same street walked from the other end */
export function turned(s) {
  const f = (list) => list.map((o) => (o.kind === 'lot' ? { ...o, at: s.len - o.at - o.w, turn: -o.turn, corner: ((o.corner & 1) << 1) | (o.corner >> 1) } : { ...o, at: s.len - o.at - o.w })).reverse();
  return { ...s, wall: [s.wall[1], s.wall[0]], pave: [s.pave[1], s.pave[0]], line: [...s.line].reverse(), left: f(s.right), right: f(s.left), ...(s.rise !== undefined ? { rise: -s.rise } : {}) };
}
`;
