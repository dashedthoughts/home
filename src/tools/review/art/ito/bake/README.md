# The figure bake

`courier.mjs` sculpts the courier out of signed distances, cuts it into parts, brings it down to about twenty thousand triangles, and writes
`src/src/games/ito/render/courier.json`. Nothing here is loaded by the game.

    npm i meshoptimizer        # in any folder outside the repo
    MESHOPT=<that folder> node courier.mjs

`../studio.cjs` draws poses and movements from the real game code as contact sheets.

`HAIR=bob node courier.mjs` (also `up`, `short`) writes `hair-<name>.json`: the other heads of hair, worn by the people of the night.
