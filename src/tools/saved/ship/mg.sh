R=/tmp/claude-0/s/358011932596/scratchpad/rv; cd $R/join
for b in "$@"; do echo "=== $b"; if ! git merge --no-edit -q wt/$b >../lead/m.log 2>&1; then if git ls-files -u | grep -q .; then for f in $(git ls-files -u | awk '{print $4}' | sort -u); do echo "--- $f"; python3 - $f <<'E'
import re,sys
RX=r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n'
try: t=open(sys.argv[1]).read()
except Exception as e: print('binary'); sys.exit()
for i,(a,b) in enumerate(re.findall(RX,t,re.S)): print('##',i,'\nO',a[:1800],'\nT',b[:1800])
E
done; echo STOP; break; else git diff --name-only | head -3; git commit -q --no-edit; echo replayed; fi; fi; done; git log --oneline -1
