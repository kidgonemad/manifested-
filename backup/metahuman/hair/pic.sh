#!/bin/bash
# pic.sh <tag> [views] [wait ms]: picture(s) of what is on him now; front also with the outline ruler -> <tag>_outline.jpg (green photo, red mine)
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; H=$S/v7/lane/hair/mh; cd $H; rm -f $1_front.png; FOLDS=face_folds.png $S/bin/slot timeout 600 node 8.mjs ${2:-front} '{}' face_base.png $1 ${SC:-1} ${3:-14000} | tail -1
[ -s $1_front.png ] && $PY ruler.py $1
