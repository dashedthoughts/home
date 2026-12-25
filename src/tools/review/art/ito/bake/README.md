# The figure bake

`courier.mjs` sculpts the courier out of signed distances, cuts it into parts, brings it down to about twenty thousand triangles, and writes
`src/src/games/ito/render/courier.json`. Nothing here is loaded by the game.

    npm i meshoptimizer        # in any folder outside the repo
    MESHOPT=<that folder> node courier.mjs

`../studio.cjs` draws poses and movements from the real game code as contact sheets.

`HAIR=up node courier.mjs` (also `short`) writes `hair-<name>.json`, and `HAIR=head` writes `head.json`: hair and head of the grown-ups met on the way. Without `HAIR` it writes the courier. `kid.json` was cut out of the earlier `courier.json`: leave it.
