# everything after a change of shape: bash go.sh <out> <kind> <pictures, comma>
BL="/c/Program Files/Blender Foundation/Blender 4.0"; O=$1; mkdir -p "$O"; ("$BL/4.0/python/bin/python.exe" measure.py > "$O/m.txt" 2>&1) & (node helmet.mjs "$O/helmet.json" > "$O/h.txt" 2>&1) &
"$BL/blender.exe" -b --factory-startup --python build.py -- "$O" 2>&1 | grep -E "BUILT (suit: fine|glove: fine|boot: fine|all|[0-9])|Error|anifold|failed"; wait; grep -vE "[0-9] +$" "$O/m.txt"
[ -n "$3" ] && "$BL/blender.exe" -b "$O/rider.blend" --python look.py -- "$O" "$O/helmet.json" ${2:-clay} $3 2>&1 | grep -E "Error|error|LOOK" | tail -2
