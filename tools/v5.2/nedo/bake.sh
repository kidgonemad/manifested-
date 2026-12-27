#!/bin/bash
# Calculates the folds of the Crop Tee again, after its model changed.   WORK=<empty folder> NEDO=<copy of github.com/zhojyu/nedo at c9134bf> tools/v5.2/nedo/bake.sh
# Needs Python with torch, warp-lang, numba, scipy, pillow (PY=<python> picks one), Node and Playwright. About 45 minutes on 4 processor cores, no graphics card.
set -e
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../../.." && pwd); PY=${PY:-python3}; export WORK NEDO; mkdir -p "$WORK/flat" "$WORK/kinks"
"$PY" "$H/mesh.py" "$R/m/leather-tee.bin" "$WORK/tee.npz"                       # the tee as one welded sheet, with the size of its flat panels
node "$H/poses.js"                                                              # 32 positions, taken from the live v5.1 page
LIST=$("$PY" -c "import json;print('\n'.join(json.load(open('$WORK/poses.json'))['order']))"); M="qr=.006 damp=12 b=.014 mix=.85 ex=1.03 ey=1.01 att=.04"
echo "$LIST" | xargs -P4 -I{} sh -c "TH=1 '$PY' '$H/sim.py' {} '$WORK/flat/{}.npz' n=70 $M > '$WORK/flat/{}.log' 2>&1"
# leather that was bent hard on the floor keeps a kink: NeDO has no such thing, kinks.patch adds it to a copy
rm -rf "$WORK/nedo-kinks"; mkdir "$WORK/nedo-kinks"; cp -r "$NEDO/nedo" "$NEDO/LICENSE" "$WORK/nedo-kinks/"; patch -s -d "$WORK/nedo-kinks" -p1 < "$H/kinks.patch"
echo "$LIST" | FLAT="$WORK/flat" KINK=1 xargs -P4 -I{} sh -c "TH=1 '$PY' '$H/sim.py' {} '$WORK/kinks/{}.npz' n=36 $M kink=.6 'from=$WORK/flat/{}.npz' > '$WORK/kinks/{}.log' 2>&1"
"$PY" "$H/check.py" "$WORK/kinks"                                               # how close the page gets on 4 positions it is not given
"$PY" "$H/cross.py" "$WORK/kinks" .008 1 2 80                                   # does the cloth pass through itself
"$PY" "$H/clean.py" "$R/m/leather-tee-a.webp" "$R/m/leather-tee.bin" "$WORK/tee.npz" "$R/m/leather-tee-s.webp" 3.5 6
TR=$(echo "$LIST" | paste -sd,) "$PY" "$H/pack.py" "$WORK/kinks" "$R/m/leather-tee-folds.bin" .008 2 .2 60 1 6
PLAIN=1 TR=$(echo "$LIST" | paste -sd,) "$PY" "$H/pack.py" "$WORK/flat" "$R/v5.2/leather-tee-folds-plain.bin" .008 2 .2 60 1 6   # NeDO as downloaded, for compare.html
cd "$R"; node tools/stamp.js; node tools/v5.2/build.js; node tools/v5.2/stills.js; node tools/stamp.js; node tools/v5.2/build.js; node tools/v5.2/test.js
