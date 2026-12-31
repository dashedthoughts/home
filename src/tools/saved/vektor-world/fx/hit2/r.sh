# args: moment width samples; 2 threads at most
export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1; S=$(date +%s); /tmp/claude-0/s/358011932596/scratchpad/bl/bin/python -I /tmp/claude-0/s/358011932596/scratchpad/night/field/fx/hit2/hit.py "$@" 2>&1 | grep -v "Saved\|^$\|^Fra\|Fra:" | tail -12; echo "$(( $(date +%s)-S )) s"
