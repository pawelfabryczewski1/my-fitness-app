#!/usr/bin/env bash
# Blurs the gym-logo plates on the wall rigs in Mixkit clip 52088 (1920x1080) before encoding.
# Usage: scripts/blur-intro-logos.sh <source-1080p.mp4> <output.mp4>
# Ellipses are centre-x, centre-y, radius-x, radius-y in 720p coordinates, padded for the slow camera drift.
set -euo pipefail
src="$1"; out="$2"; mask="$(mktemp --suffix=.png)"
python3 -I - "$mask" <<'PY'
import sys
from PIL import Image, ImageDraw, ImageFilter
s = 1.5
m = Image.new('L', (1920, 1080), 0); d = ImageDraw.Draw(m)
for x, y, rx, ry in [(170, 40, 34, 34), (255, 77, 34, 34), (332, 113, 32, 32), (385, 138, 30, 30), (430, 157, 30, 30),
                     (682, 210, 44, 26), (803, 210, 44, 26), (937, 210, 44, 26), (1089, 210, 46, 26), (1245, 210, 46, 26)]:
    d.ellipse([(x - rx) * s, (y - ry) * s, (x + rx) * s, (y + ry) * s], fill=255)
m.filter(ImageFilter.GaussianBlur(10)).save(sys.argv[1])
PY
dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src")"
ffmpeg -y -i "$src" -loop 1 -i "$mask" -filter_complex \
  "[0:v]format=gbrp,split[a][b];[b]boxblur=20:3[bl];[1:v]format=gbrp[m];[a][bl][m]maskedmerge,format=yuv420p[v]" \
  -map '[v]' -t "$dur" -an -c:v libx264 -crf 12 -preset fast "$out"
rm -f "$mask"
