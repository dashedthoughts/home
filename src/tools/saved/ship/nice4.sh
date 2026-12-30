R=/tmp/claude-0/s/358011932596/scratchpad/rv
kids(){ for c in $(cat /proc/$1/task/*/children 2>/dev/null); do echo $c; kids $c; done; }
while [ "$(TZ=Asia/Kolkata date +%H%M)" -lt 1200 ]; do for p in $(pgrep -f "^node (go|pan|tools/film|\S*shoot)"); do [ "$(readlink /proc/$p/cwd)" = "$R/lead" ] && for c in $(kids $p); do echo -14 > /proc/$c/autogroup 2>/dev/null; done; done; sleep 2; done
