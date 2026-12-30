#!/bin/bash
# all car tests at once in a worktree
R="${RIG:?folder of the rig}"; cd "$R/wt/${1:-ship}/src"; for t in cars names liveries figures cabins hits white roof damage; do [ -f test/$t.test.mjs ] && ( node test/$t.test.mjs > "$R/out/t-$1-$t.txt" 2>&1; echo "$t exit $?"; grep "FAILED" -A7 "$R/out/t-$1-$t.txt" | cut -c1-260 | head -40 ) & done; wait
