// What lies in the paint: the street as long soft light, no drawn window in it, and the road from below. And a finished photograph has smooth edges. node test/paint.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (t, k) => t[k] ?? (() => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window = globalThis;
const { vehicleMaterial } = await import('../src/game/render/vehicles.js'), city = (o) => { const t = vehicleMaterial(o).fragmentShader; return t.slice(t.indexOf('vec3 city('), t.indexOf('void signs(')); };
const paint = city({}), fleet = city({ instanced: true }), glass = city({ glass: true });
for (const [name, t] of Object.entries({ paint, fleet })) { assert.ok(t.length > 2000, name); assert.ok(!/vec2\(3\.4, 3\.1\)/.test(t), `${name}: no window drawn into the paint`); assert.ok(!/step\([^)]*\) \* step\(/.test(t), `${name}: a building ends softly`); }
assert.ok(/vec2\(3\.4, 3\.1\)/.test(glass), 'flat glass keeps the windows'); assert.ok(/uWet \* uWet/.test(paint) && /uRs\.z\) \/ wide/.test(paint), 'below the horizon lies the road, wet or dry, with its lines');
// asked for once or twice by every point of a car: it may not become dearer than it was (seven small sums of chance; vn is four of them, h11 and h21 one)
for (const [name, t] of Object.entries({ paint, glass })) { const body = t.replace(/\/\/.*$/gm, ''), n = (body.match(/\bvn\(/g) || []).length * 4 + (body.match(/\bh(11|21)\(/g) || []).length; assert.ok(n <= 12, `${name}: ${n}, the showroom's four among them`); assert.ok((body.match(/airAt\(/g) || []).length === 1, `${name}: one look at the light in the air`); }
// the light of a sign lies on the carriageway, not a hand above it on somebody's tyres (a house stands on its kerb, 0.17 up)
const street = fs.readFileSync('src/game/render/tokyo/streets.js', 'utf8'), down = +street.match(/reach, y: y - ([\d.]+)/)[1]; assert.ok(0.17 - down < 0.012 && 0.17 - down > 0, `${down}`);
// four pictures, each a part of a point aside, all inside the point and evenly round it
const photo = fs.readFileSync('src/game/render/photo.js', 'utf8'), side = JSON.parse(photo.match(/const SIDE = (\[\[.*?\]\]);/)[1]); assert.equal(side.length, 4); for (const k of [0, 1]) { assert.ok(Math.abs(side.reduce((a, p) => a + p[k], 0)) < 1e-9); assert.equal(new Set(side.map((p) => p[k])).size, 4); assert.ok(side.every((p) => Math.abs(p[k]) < 0.5)); }
assert.ok(/fetch\(700\); fold\(/.test(photo), 'what is saved is folded'); console.log('paint: ok'); process.exit(0);
