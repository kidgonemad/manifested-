#!/bin/bash
# necki.sh : body.sh with the neck map off, then map from zero and two corrections in the program
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M; rm -f app/public/him_neck.bin
./body.sh > body_sh.txt || exit 1; $PY neckmap.py body2 start; sed -i 's/"himNeckMap": 0/"himNeckMap": 100/' shape.json
for i in 1 2; do node shape.mjs "$(cat shape.json)" >/dev/null; node shape.mjs '{"left":{"himNeckMap":99.9}}' >/dev/null; node bodyout.mjs body2 >/dev/null; $PY necksil.py body2 | cut -c1-62 > necksil.txt; [ $i = 1 ] && $PY neckmap.py body2; done; cat necksil.txt; head -3 body_sh.txt
