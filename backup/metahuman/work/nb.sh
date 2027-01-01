#!/bin/bash
# nb.sh : body with the present scan.npz + him_neck.bin + shape.json + pose.json (standing pose) -> body2_*.bin, numbers
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M; [ "$1" = check ] || ./body.sh > body_sh.txt; node pose.mjs "$(cat pose.json)" >/dev/null; node shape.mjs '{"left":{"himNeckMap":99.9}}' >/dev/null; node bodyout.mjs body2 >/dev/null; $PY shapem.py body2 | head -1 2>/dev/null; $PY necksil.py body2 | cut -c1-62; $PY neckdepth.py body2 | awk '$2>=1194&&$2<=1218' | cut -c1-80
