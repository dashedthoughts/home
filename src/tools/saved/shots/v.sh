# v.sh <tag> <bike> <swap> [views]
S=/tmp/claude-0/s/358011932596/scratchpad; TAG=$1 SWAP="$3" timeout 55 node $S/thu/head.cjs $2 ${4:-side,three,front,back,front@0.9,three@0.9,rear@0.9,side@0.9} --src $S/fight/xall/src/src/game --out $S/thu/o
