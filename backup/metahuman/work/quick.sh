#!/bin/bash
# quick.sh <tag> '<set json>' : small picture, only the two-sides table
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M; timeout 60 node set.mjs "$2" >/dev/null; $S/bin/slot timeout 100 node 8.mjs front '{}' '' $1 .5 ${WAIT:-9000} >/dev/null; $PY lr.py $1_front.png
