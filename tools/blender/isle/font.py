"""The letters of the gate and the big numbers: Baloo 2 ExtraBold (OFL). Its outlines overlap, which gives holes in Blender, so they are merged first.
  npm pack @fontsource/baloo-2 && tar xf fontsource-baloo-2-*.tgz && pip install fonttools brotli skia-pathops
  python3 font.py package/files/baloo-2-latin-800-normal.woff2 baloo.ttf"""
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
f=TTFont(sys.argv[1]); f.flavor=None; removeOverlaps(f); f.save(sys.argv[2])
