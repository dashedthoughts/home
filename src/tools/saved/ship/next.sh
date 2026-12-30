# next.sh <wait-for-output-file> <commit> "<tests>" "<message>" : waits for the one before, ships, publishes
R=/tmp/claude-0/s/358011932596/scratchpad/rv; [ -n "$1" ] && until tail -3 "$1" | grep -q "LIVE\|STOPPED\|exited with code"; do sleep 2; done; F=$R/tmp-white/next-$(echo $2 | cut -c1-8).txt
bash $R/lead/ship.sh $2 $3 2>&1 | tee $F; grep -q "exit [1-9]\|CONFLICT" $F && { echo STOPPED $2; exit 1; }; set -o pipefail; if bash $R/lead/go-live.sh "$4" 2>&1 | tail -4; then echo "LIVE $2"; else echo "STOPPED $2 (not published)"; exit 1; fi
