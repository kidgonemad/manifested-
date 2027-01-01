#!/bin/bash
# go.sh <state.json> <tag> <views> [scale]: fresh page, his state, him.json, face map, pictures
. /tmp/claude-0/s/561182722596/scratchpad/bin/env.sh; M=$S/v7/lane/meta; cd $M; timeout 100 node restore.mjs $1 | head -1; timeout 60 node set.mjs "{\"him\":$(cat him.json),\"look\":{\"textureOverrides\":true}}" >/dev/null; node 4.mjs - 'humanoit.ruler=false;humanoit.stage.render();"ruler off"'
$S/bin/slot timeout 108 node 8.mjs $3 '{}' ${MAP:-face_pad.png} $2 ${4:-1} ${WAIT:-22000}
