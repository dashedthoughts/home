# The figure bake

`courier.mjs` sculpts the courier out of signed distances, cuts it into parts, brings it down to about twenty thousand triangles, and writes
`src/src/games/ito/render/courier.json`. Nothing here is loaded by the game.

    npm i meshoptimizer        # in any folder outside the repo
    MESHOPT=<that folder> node courier.mjs

`../studio.cjs` draws poses and movements from the real game code as contact sheets.

`courier.mjs` now writes the body only. Heads and hair come from `heads.mjs`, one name per run (runs can go side by side):

    MESHOPT=<that folder> node heads.mjs head-courier    # also head-young, head-grown, head-old
    MESHOPT=<that folder> node heads.mjs hair-courier    # also long, knot, crop, comb, wave, swept, white

Face normals are turned toward an egg, so that light leaves one clean edge. `figure.js` (`joinFigure`) puts body, head and hair together when the game loads. `kid.json` was cut out of the first `courier.json`: leave it.

`squeeze.mjs` packs a figure as text that zips well (no loss beyond the grid the points are rounded to; it reads every figure back and stops if a number differs); `render/mesh.js` unpacks it. The body and the kid are kept on their first grid, everything else is within a tenth of a millimetre.
