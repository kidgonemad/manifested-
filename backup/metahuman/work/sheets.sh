#!/bin/bash
# both layer sheets
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M
for q in "S 255,440,240,200 layers_sheet" "J 245,625,250,208 layers_sheet2"; do set -- $q; export TAG=$1 BOX=$2; $S/bin/slot timeout 109 node sheet.mjs 0 3 >/dev/null; $S/bin/slot timeout 109 node sheet.mjs 4 7 >/dev/null; echo "== $3"; $PY sheet.py $3; done
unset BOX; $S/bin/slot timeout 108 node 8.mjs v1,v3 '{}' '' m17 1 15000 >/dev/null; $S/bin/slot timeout 108 node 8.mjs v0,v4 '{}' '' m17 1 15000 >/dev/null; $S/bin/slot timeout 110 $PY inv5.py m17 map14.png - | grep off
