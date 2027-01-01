#!/bin/bash
# body.sh [state] : fresh page, his state, program fit of the body (scan = body_full.obj), head scale and neck from shape.json, body read back as body2
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M
timeout 100 node restore.mjs ${1:-state_e8.json} >/dev/null || exit 1; node bodyfit.mjs fit | grep -o '"finalRmsMm":[0-9.]*'; node bodyfit.mjs apply | grep -o '"applied":[a-z]*'; node shape.mjs "$(cat shape.json)" >/dev/null; node bodyout.mjs body2 >/dev/null; $PY shapem.py body2
