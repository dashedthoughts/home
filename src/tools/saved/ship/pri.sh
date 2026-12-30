# pri.sh <seconds> <command...>: runs it with its browsers foremost (a browser starts a session of its own and would be last in the line)
T=$1; shift; echo -19 > /proc/self/autogroup; kids(){ for c in $(cat /proc/$1/task/*/children 2>/dev/null); do echo $c; kids $c; done; }
"$@" & P=$!; for i in $(seq $T); do kill -0 $P 2>/dev/null || break; for c in $(kids $P); do echo -19 > /proc/$c/autogroup 2>/dev/null; done; sleep 1; done; kill $P 2>/dev/null; wait $P 2>/dev/null
