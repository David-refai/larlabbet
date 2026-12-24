#!/bin/sh
# Everything on island 7: all pieces of its inside for computer (w) and phone (n), the things that stand on it, the island from outside, and from them the pictures of the page.
# About 35 minutes on 4 cores. Needs Blender 4.2 from blender.org (it has the denoiser) and baloo.ttf in this folder (font.py makes it).
#   BLENDER=/path/to/blender sh run.sh [folder for the big pictures]
set -e; cd "$(dirname "$0")"; OUT=${1:-/tmp/isle7}; B=${BLENDER:-blender}; APP=../../../app; mkdir -p "$OUT"
go() { SAMPLES=$1; shift; SAMPLES=$SAMPLES $B -b --python inside.py -- "$OUT" "$@" 2>&1 | grep "DONE\|Error"; }
for k in w n; do go 16 $k gate back-grass back-grass2 back-grass3 row-grass-l row-grass-r row-grass2-l row-grass2-r row-grass3-l row-grass3-r step-grass-r step-grass2-l step-grass2-r step-grass3-l step-grass3-r top-l top-r; done
go 32 w sprites stations
W=1300 $B -b --python g7.py -- "$OUT/out.png"
python3 clouds.py $APP/public/body
python3 cut.py "$OUT" $APP/public/body $APP/src/ui/horisont/isle/pieces.json
