#!/bin/bash
# v5.sh <tag> <map> : paint the map, pictures of all five views (light turns along), bridge + five-view numbers
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M; $PY layers.py $2 >/dev/null; $PY paint.py base_uv.png face_base.png >/dev/null; export FOLDS=face_folds.png
timeout 100 node restore.mjs ${STATE:-state_full.json} >/dev/null; node set.mjs "$(cat full.json)" >/dev/null
$S/bin/slot timeout 108 node 8.mjs front,v1 '{}' face_base.png $1 1 ${WAIT:-17000} >/dev/null;$S/bin/slot timeout 108 node 8.mjs v3,v0,v4 '{}' '' $1 1 ${WAIT:-15000} >/dev/null
$PY $S/v7/bridge/bridge.py $1_front.png meta_$1 > $1.txt; grep -v hair $1.txt
