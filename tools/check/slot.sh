#!/bin/bash
# Lets jobs take turns on the processor.   slot.sh <web|sim> <command …>
# There are as many places as processor cores (SLOTS=<n> changes that). A calculation (sim) takes one, a browser with software 3D (web) takes two.
# Whoever finds no free place waits, first come first served. A place is a locked file, so it is free again as soon as the job ends, however it ends.
kind=$1; shift
D=${SLOT_DIR:-${CHECK_WORK:-${TMPDIR:-/tmp}/manifested-check}/slots}; N=${SLOTS:-$(env -u OMP_NUM_THREADS -u OMP_THREAD_LIMIT nproc)}; need=1   # nproc would answer 1 when a calculation is told to use one thread
[ "$kind" = web ] && need=2; [ $need -gt "$N" ] && need=$N
mkdir -p "$D"
# whoever is next stands in the door until there is room, everybody else queues behind: small jobs can't push ahead of one that needs two places
exec 9>"$D/door"; flock 9
got=()
while :; do
  for ((i=0;i<N && ${#got[@]}<need;i++)); do
    [[ " ${mine[*]} " = *" $i "* ]] && continue
    exec {fd}>"$D/$i"; if flock -n $fd; then got+=($fd); mine+=($i); else exec {fd}>&-; fi
  done
  [ ${#got[@]} -ge $need ] && break
  sleep .3
done
flock -u 9; exec 9>&-
exec "$@"   # the locks stay with the command until it ends
