// The one thing the bake needs that the site does not: a canvas for node (@napi-rs/canvas, MIT). It is not in package.json on purpose.
// Put it anywhere (npm i @napi-rs/canvas in an empty folder) and say where: INK_CANVAS=/that/folder/node_modules/@napi-rs/canvas
module.exports = require(process.env.INK_CANVAS || '@napi-rs/canvas');
