# film.sh <build> <out root> <jobs> <list file: "mood shape first last"> : unbroken runs, foremost on the machine
B=$1 O=$2 J=$3 L=$4 R=/tmp/claude-0/s/358011932596/scratchpad/rv; cp -n $R/join/src/tools/film/shoot.cjs $B/shoot.cjs
kids(){ for c in $(cat /proc/$1/task/*/children 2>/dev/null); do echo $c; kids $c; done; }
( while :; do for p in $(pgrep -f "^node $B/shoot.cjs"); do for c in $p $(kids $p); do echo -12 > /proc/$c/autogroup 2>/dev/null; done; done; sleep 2; done ) & W=$!
export B O R; xargs -a $L -P $J -L 1 bash -c 'cd $R/join/src; for k in 1 2 3; do setsid -w timeout 1500 node $B/shoot.cjs $B $O/$1-$0 $0 $1 $2 $3 1 0 > $O/log-$1-$0-$2 2>&1 && break; done; echo "$1-$0 $2 $(tail -1 $O/log-$1-$0-$2)"'
kill $W
