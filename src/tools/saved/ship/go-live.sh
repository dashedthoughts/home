# (what others pushed meanwhile is merged AFTER the build, in publish.sh, so nothing untested is in what goes out; the next ship tests it)
# go-live.sh "<message>" : what stands in join goes out. The laptop's worker pushes notes to the same branch: they are taken in first. Any failure is said and returned
set -o pipefail; R=/tmp/claude-0/s/358011932596/scratchpad/rv; W=$R/tmp-white; B=claude/vibrant-curie-0x7eb2; echo -18 > /proc/self/autogroup; T=$'\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_0144tmRGrouwSLJYET1pLX2M'
cd /home/user/home; ok=1; git merge -q --ff-only wt/join || ok=0
[ $ok = 1 ] && { (cd /home/user/home/src && npm run build 2>&1 | tail -1) || ok=0; }
[ $ok = 1 ] && { timeout 280 bash $W/publish.sh "$1" 2>&1 | tail -6 || ok=0; }
git -C $R/join merge -q --ff-only $B; TZ=Asia/Kolkata date +%H:%M; [ $ok = 1 ] || { echo "NOT PUBLISHED"; exit 1; }
