# waits until one more lane says it is ready: ready.sh <names already seen, space separated>
R=/tmp/claude-0/s/358011932596/scratchpad/rv; for i in $(seq 1400); do for f in $R/swarm/*.ready; do [ -s "$f" ] || continue; n=$(basename $f .ready); case " $1 " in *" $n "*) ;; *) echo "READY $n $(cat $f)"; exit;; esac; done; sleep 5; done
