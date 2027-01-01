#!/bin/sh
# make.sh <python that has bpy, numpy, scipy, pillow> <work folder>: the officer's clothes from the riders' body to src/game/render/suit/patrol.js, in about two minutes. Run it from src/
set -e; P=$1; W=$2; T=tools/suit/officer; mkdir -p "$W"
"$P" $T/body.py src/game/render/suit "$W"
"$P" $T/drape.py "$W" .0125 -.1 12 j
"$P" $T/drape.py "$W" .0115 -.13 5 bo
"$P" $T/cut.py "$W"
"$P" $T/dress.py "$W"
"$P" $T/maps.py "$W" tools/suit/pack.py src/game/render/suit/patrol.js
