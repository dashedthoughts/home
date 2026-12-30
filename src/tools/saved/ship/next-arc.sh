# next-arc.sh <wait-for> <commit> "<tests>" "<message>" "<games>" : like next.sh, plus the tests of the small games named
R=/tmp/claude-0/s/358011932596/scratchpad/rv; [ -n "$1" ] && until tail -3 "$1" | grep -q "LIVE\|STOPPED\|exited with code"; do sleep 2; done; F=$R/tmp-white/next-$(echo $2 | cut -c1-8).txt
bash $R/lead/ship.sh $2 $3 2>&1 | tee $F; cd $R/snap2/src; echo -14 >/proc/self/autogroup
for g in $5; do (timeout 1700 node src/games/$g/test.mjs > $R/tmp-white/ng-$g.log 2>&1; echo "$g exit $?" | tee -a $F) & done; case " $5 " in *" kaze "*) (timeout 1700 node src/games/kaze/test-craft.mjs > $R/tmp-white/cn.log 2>&1; echo "CRAFT exit $?" | tee -a $F) & ;; esac; wait
grep -q "exit [1-9]\|CONFLICT" $F && { echo STOPPED $2; exit 1; }; set -o pipefail; if bash $R/lead/go-live.sh "$4" 2>&1 | tail -4; then echo "LIVE $2"; else echo "STOPPED $2 (not published)"; exit 1; fi
