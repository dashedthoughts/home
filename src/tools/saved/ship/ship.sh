# ship.sh <lane or commit> <test...> : merges it, builds privately, runs its tests three at a time in snap2. Stops at the first conflict. Look at the pictures, then go-live.sh
R=/tmp/claude-0/s/358011932596/scratchpad/rv; W=$R/tmp-white; echo -16 > /proc/self/autogroup; C=$1; shift; cd $R/join
git merge --no-edit -q $C || { git diff --name-only --diff-filter=U; echo CONFLICT; exit 1; }
git log --oneline -1; cd $R/snap2 && git checkout -q -f --detach wt/join; cd $R/join/src; (OUT_DIR=$R/film3/b2 npm run build 2>&1 | tail -1) &
cd $R/snap2/src; printf '%s\n' names type links white cars "$@" | sort -u | xargs -P5 -I{} bash -c 'timeout 1700 node $(echo "{}" | sed "s#^\([a-z-]*\)\(.*\)#test/\1.test.mjs\2#;s#:# #") > '$W'/s-$(echo "{}" | tr " /:" "___").log 2>&1; echo "{} exit $?"'; wait; echo "tested $(TZ=Asia/Kolkata date +%H:%M)"
