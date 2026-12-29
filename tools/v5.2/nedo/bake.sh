#!/bin/bash
# Calculates the folds of one piece again, after its model or the body changed.   WORK=<empty folder> NEDO=<copy of github.com/zhojyu/nedo at c9134bf> tools/v5.2/nedo/bake.sh <piece> [<piece> …]
# <piece>: leather-tee leather-leggings camo-shorts waffle-long-sleeve strapped-hoodie strapped-hoodie-short black grey. Results that are already in WORK are kept, so a stopped run goes on where it was.
# Needs Python with torch, warp-lang, trimesh, PyYAML, numba, scipy, scikit-image, pillow (PY=<python> picks one), Node and Playwright. About 20 minutes per piece on 4 processor cores (J=<runs at once>), no graphics card.
# PLAIN=1 tools/v5.2/nedo/bake.sh <piece>   calculates the same positions with NeDO as downloaded, without our lasting creases: <piece>/plain in WORK, then v5.2/<piece>-folds-plain.bin. Only the comparison page needs it
# (v5.2/compare-pants.html, leather-leggings). Run it after the normal one, it uses the same recorded positions. The plain file of the tee was made by an earlier version of this script and is kept as it is.
set -e
H=$(cd "$(dirname "$0")" && pwd); export ROOT=$(cd "$H/../../.." && pwd) PY=${PY:-python3} WORK NEDO H TH=1 OMP_NUM_THREADS=1; J=${J:-4}; mkdir -p "$WORK"
# cloth that was bent hard on the floor keeps a kink: NeDO has no such thing, kinks.patch adds it to a copy
[ -d "$WORK/nedo-kinks" ]||{ mkdir "$WORK/nedo-kinks"; cp -r "$NEDO/nedo" "$NEDO/LICENSE" "$WORK/nedo-kinks/"; patch -s -d "$WORK/nedo-kinks" -p1 < "$H/kinks.patch"; }
tee(){ export WORK="$WORK/leather-tee"; mkdir -p "$WORK/flat" "$WORK/kinks"; ln -sfn ../nedo-kinks "$WORK/nedo-kinks"; M="qr=.006 damp=12 b=.014 mix=.85 ex=1.03 ey=1.01 att=.04"
  "$PY" "$H/mesh.py" "$ROOT/m/leather-tee.bin" "$WORK/tee.npz"                    # the tee as one welded sheet, with the size of its flat panels
  [ -f "$WORK/poses.json" ]||node "$H/poses.js"                                   # 32 positions on both bodies, taken from the live v5.1 page
  one(){ [ -f "$WORK/$1/$2.npz" ]||"$PY" "$H/sim.py" "$2" "$WORK/$1/$2.npz" "${@:3}" > "$WORK/$1/$2.log" 2>&1; }; export -f one; export M
  printf 'worn\nfloorA\nT_floor\n'|xargs -P$J -I{} bash -c 'one flat {} n=60 $M'
  "$PY" -c "import json;print('\n'.join(json.load(open('$WORK/poses.json'))['order']))" > "$WORK/names"
  FLAT="$WORK/flat" KINK=1 xargs -P$J -I{} bash -c 'one kinks {} n=44 it=8 kink=.6 $M' < "$WORK/names"
  "$PY" "$H/check.py" "$WORK/kinks"; "$PY" "$H/cross.py" "$WORK/kinks" .008 1 2 80   # how close the page gets on positions it is not given; does the cloth pass through itself
  TR=$(paste -sd, "$WORK/names") "$PY" "$H/pack.py" "$WORK/kinks" "$ROOT/v5.2/m/leather-tee-folds.bin" .008 2 .2 60 1 6; }
piece(){ export PIECE="$WORK/$1"; mkdir -p "$PIECE/first" "$PIECE/run"; case $1 in black|grey) B="$ROOT/$1.bin" m=4;; strapped*) B="$ROOT/m/$1.bin" m=3;; *) B="$ROOT/m/$1.bin" m=4;; esac
  [ -f "$PIECE/sheet.npz" ]||"$PY" "$H/sheet.py" "$B" $m "$PIECE"                 # the moving cloth, every triangle cut into m x m
  case $1 in black|grey) [ -f "$PIECE/flat.npz" ]||{ echo "$1: first the smooth surface, see tools/v5.2/fabric (flat.npz into $PIECE)"; exit 1; };; esac
  [ -f "$PIECE/poses.json" ]||for h in free w m; do node "$H/hands.js" "$1" "$PIECE" $h; done   # 28 positions: empty and on the floor, on the woman, on the man
  one(){ [ -f "$PIECE/$1/$2.npz" ]||"$PY" "$H/drape.py" "$2" "$PIECE/$1/$2.npz" "${@:3}" > "$PIECE/$1/$2.log" 2>&1; }; export -f one
  if [ -n "$PLAIN" ]; then mkdir -p "$PIECE/plain"
    "$PY" -c "import json;print('\n'.join(json.load(open('$PIECE/poses.json'))['order']))"|env -u KINK -u FLAT xargs -P$J -I{} bash -c 'one plain {} n=36'
    "$PY" "$H/pack2.py" "$PIECE/plain" "$ROOT/v5.2/$1-folds-plain.bin"; return; fi
  printf 'empty\nfloor0\nfloor1\n'|xargs -P$J -I{} bash -c 'one first {} n=32'    # first without kinks, to see where the floor bends the cloth
  "$PY" -c "import json;print('\n'.join(json.load(open('$PIECE/poses.json'))['order']))"|FLAT="$PIECE/first" KINK=1 xargs -P$J -I{} bash -c 'one run {} n=36'
  "$PY" "$H/calm.py" "$PIECE/run"                                                 # softer where cloth is pinched or sinks into a gap of the mannequin
  "$PY" "$H/check2.py" "$PIECE/run"; PAGE=1 "$PY" "$H/look2.py" "$PIECE/look.png" "$PIECE"/run/{pull0,pull1,empty,floor0}.npz
  "$PY" "$H/pack2.py" "$PIECE/run" "$ROOT/v5.2/m/$1-folds.bin"; }
for p in "$@"; do ( if [ "$p" = leather-tee ]; then [ -z "$PLAIN" ]||{ echo "leather-tee: its plain file stays as it is, see the top of this script"; exit 1; }; tee; else piece "$p"; fi ); done
cd "$ROOT"; node tools/v5.2/build.js; node tools/v5.2/test.js
