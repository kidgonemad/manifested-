#!/bin/bash
# round.sh <tag> '<set json>' [map] : set, picture from the photo camera (scale .76 = 864 wide), bridge numbers
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M
[ -n "$2" ] && timeout 60 node set.mjs "$2" | tail -1 | cut -c1-600
$S/bin/slot timeout 105 node 8.mjs front '{}' "$3" $1 ${SC:-1} ${WAIT:-22000} | tail -2; $PY $S/v7/bridge/bridge.py $M/$1_front.png meta_$1 | tee $M/$1.txt
