#!/bin/sh
# Everything on the island of a grade: all pieces of its inside for computer (w) and phone (n), the things that stand on it, the island from outside, and from them the pictures of the page.
# 25-35 minutes on 4 cores. Needs Blender 4.2 from blender.org (it has the denoiser) and baloo.ttf in this folder (font.py makes it).
#   BLENDER=/path/to/blender sh run.sh <grade 4-9> [folder for the big pictures]
set -e; cd "$(dirname "$0")"; export GRADE=$1; OUT=${2:-/tmp/isle$GRADE}; B=${BLENDER:-blender}; APP=../../../app; mkdir -p "$OUT"
go() { SAMPLES=$1; shift; SAMPLES=$SAMPLES $B -b --python inside.py -- "$OUT" "$@" 2>&1 | grep "DONE\|Error"; }
# one ground for each subject, from the bottom up. The first ramp always goes to the right
case $GRADE in 4|7) G="grass grass2 grass3";; *) G="grass grass2";; esac
P="gate top-l top-r step-grass-r"; for g in $G; do P="$P back-$g row-$g-l row-$g-r"; [ $g = grass ] || P="$P step-$g-l step-$g-r"; done
go 16 w $P; go 16 n $P; go 24 w sprites
if [ $GRADE = 7 ]; then go 32 w stations; python3 clouds.py $APP/public/body; fi   # what all islands share
SAMPLES=20 W=1300 $B -b --python outside.py -- "$OUT/out.png"
python3 cut.py $GRADE "$OUT" $APP/public/body $APP/src/ui/horisont/isle/pieces.json
