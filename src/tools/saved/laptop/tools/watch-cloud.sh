# Ends as soon as from-cloud.md, or a file BLENDER.md, differs from what was last read (the commit given).
cd "${REPO:?folder of this repository}" || exit 1; B=origin/claude/vibrant-curie-0x7eb2; bad=0
seen() { git ls-tree -r "$1" -- src/tools/review/together/from-cloud.md | cat; git ls-tree -r "$1" | grep 'BLENDER.md'; }
old="$(seen "$1")"; echo "watching since $(date +%H:%M), last read $1"
while true; do if git fetch -q origin 2>/dev/null; then bad=0; else bad=$((bad+1)); [ $bad -ge 30 ] && { echo "NO CONTACT with GitHub for an hour, $(date +%H:%M)"; exit 1; }; fi
  if [ "$(seen $B)" != "$old" ]; then echo "NEW NOTE at $(date +%H:%M)"; git log --format='%h %an %s' "$1"..$B -- src/tools/review/together src/tools/blender | cat; git diff "$1" $B -- src/tools/review/together/from-cloud.md | grep '^+' | cut -c1-1500; exit 0; fi; sleep 120; done
