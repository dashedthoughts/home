# check.sh <shader folder> <out folder> [parts] : every program through ANGLE and Microsoft's compiler, in parts side by side
F=/tmp/claude-0/s/358011932596/scratchpad/load/fxc; I=$1; O=$2; K=${3:-3}; mkdir -p $O; ids=$(ls $I/*.f | xargs -n1 basename | sed 's/\.f//')
for k in $(seq 0 $((K-1))); do sleep $k; timeout 500 $F/run.sh $I $O/p$k $(echo "$ids" | awk "NR%$K==$k") > $O/p$k.log 2>&1 & done; wait
echo "programs $(echo "$ids" | wc -l), linked $(cat $O/p?.log | grep -aP '^\d+\ttranslate' | wc -l), compiler calls $(cat $O/p?/calls.tsv | wc -l), programs refused $(cat $O/p?/calls.tsv | awk -F'\t' '$7!="0"{print $1}' | sort -u | wc -l): $(cat $O/p?/calls.tsv | awk -F'\t' '$7!="0"{print $1}' | sort -u | tr '\n' ' ')"
cat $O/p?/calls.tsv | awk -F'\t' '{t+=$6} END{print "compiler time in all",int(t),"ms"}'; cat $O/p?/calls.tsv | sort -t$'\t' -k6 -nr | head -6 | cut -f1,3,6,7; cat $O/p?/err.txt 2>/dev/null | grep -o "error X.*" | sort | uniq -c
