#!/bin/bash
# front.sh <tag> <map> : front only, with all layers (state_full.json + full.json), bridge numbers
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M; $PY layers.py $2 >/dev/null || exit 1; $PY paint.py base_uv.png face_base.png >/dev/null || exit 1; $PY eyepaint.py || exit 1; export FOLDS=face_folds.png
timeout 100 node restorefull.mjs ${STATE:-body_full.json} >/dev/null || exit 1; node set.mjs "$(cat full.json)" >/dev/null || exit 1
$S/bin/slot timeout 108 node 8.mjs front '{}' face_base.png $1 ${SC:-1} ${WAIT:-20000} | tail -1; $PY $S/v7/bridge/bridge.py $1_front.png meta_$1 > $1.txt; cut -c1-62 $1.txt
