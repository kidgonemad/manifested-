#!/bin/bash
# full.sh <tag> <map> [hair color] : front with hair (strands), all layers, bridge numbers. SC scale, WAIT ms, GROOM json in full.json him.groom
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M; $PY layers.py $2 >/dev/null || exit 1; $PY paint.py base_uv.png face_base.png >/dev/null || exit 1; $PY eyepaint.py || exit 1; export FOLDS=face_folds.png
timeout 100 node restorefull.mjs ${STATE:-body_full.json} >/dev/null || exit 1; node set.mjs "$(cat full.json)" >/dev/null || exit 1; node hairon.mjs ${3:-#2a1c14} | cut -c1-200
$S/bin/slot timeout 109 node 8.mjs ${VIEWS:-front} '{}' face_base.png $1 ${SC:-1} ${WAIT:-12000} | tail -1; [ -s $1_front.png ] && $PY $S/v7/bridge/bridge.py $1_front.png meta_$1 > $1.txt; cut -c1-62 $1.txt
