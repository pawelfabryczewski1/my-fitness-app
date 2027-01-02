"""Cuts the people out of realistic exercise pictures for the Today page styles (D153).

Needs Python with numpy, pillow and scipy:  python3 scripts/cut-today-figures.py
Downloads the pictures listed in src/data/seed/realisticMedia.ts from the media store, writes src/features/today/figures/<name>.webp and prints each size.
To add one: a name, the exercise, and the part of its picture with one person (left, top, right, bottom as 0..1),
then list it in src/features/today/figures.ts.
"""
import io
import os
import re
import urllib.request

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src/features/today/figures')
LONGEST = 1000
FIGURES = {
    'run': ('alternating-bounds', (.49, 0, 1, 1)),
    'jump': ('180-jump', (.36, 0, .64, 1)),
    'feet': ('5-second-max-speed-footwork', (0, 0, .35, 1)),
    'knee': ('alternating-single-leg-hops', (0, 0, .35, 1)),
    'push': ('archer-push-up', (0, 0, 1, .52)),
    'rollout': ('ab-rollout', (0, .52, 1, 1)),
    'row': ('single-arm-dumbbell-row', (0, .5, 1, 1)),
    'press': ('dumbbell-shoulder-press', (.5, 0, 1, 1)),
    'squat': ('bodyweight-squat', (.66, .2, 1, 1)),
    'lunge': ('alternating-lunge', (.655, .1, 1, 1)),
    'split': ('active-split-pulses', (0, 0, 1, .5)),
    'reach': ('90-90-overhead-reach', (.47, 0, 1, 1)),
}


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def picture(exercise):
    file = re.search(rf'"(realistic/{re.escape(exercise)}/(?![^"]*-thumb\.)[^"]+\.webp)"', LIST)[1]
    with urllib.request.urlopen(urllib.request.Request(STORE + file, headers={'User-Agent': 'levelapp-scripts'})) as res:
        return Image.open(io.BytesIO(res.read())).convert('RGB')


def cut(name, exercise, part):
    im = picture(exercise)
    w, h = im.size
    im = im.crop((int(part[0] * w), int(part[1] * h), int(part[2] * w), int(part[3] * h)))
    a = np.asarray(im).astype(np.int16)
    edge = np.concatenate([a[:6].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    backdrop = np.median(edge, 0)
    d = backdrop - a
    # Skin has colour, clothes are dark; the soft shadow on the floor is neither.
    solid = nd.binary_closing((d.max(2) - d.min(2) > 22) | (d.mean(2) > 75), iterations=2)
    label, _ = nd.label(solid)
    size = np.bincount(label.ravel())
    size[0] = 0
    keep = np.isin(label, np.where(size > size.max() * .02)[0])
    # Holes inside the person: fill small and dark ones, leave gaps where the backdrop shows through.
    holes, n = nd.label(nd.binary_fill_holes(keep) & ~keep)
    away = np.abs(d).max(2)
    for i in range(1, n + 1):
        m = holes == i
        if m.sum() < 60 or away[m].mean() > 40:
            keep |= m
    alpha = nd.gaussian_filter(nd.binary_erosion(keep).astype(np.float32), .9)
    share = np.clip(alpha, .15, 1)[..., None]
    rgb = np.where((alpha < .98)[..., None], np.clip((a - backdrop * (1 - share)) / share, 0, 255), a).astype(np.uint8)
    rgb[alpha < .02] = 20
    ys, xs = np.where(alpha > .5)
    out = Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    out.thumbnail((LONGEST, LONGEST), Image.LANCZOS)
    path = f'{OUT}/{name}.webp'
    out.save(path, quality=84, method=6)
    print(name, *out.size, f'{os.path.getsize(path) // 1024} KB')


STORE = re.search(r"MEDIA_ADDRESS: string = '(.+?)'", read('src/data/mediaAddress.ts'))[1]
LIST = read('src/data/seed/realisticMedia.ts')
os.makedirs(OUT, exist_ok=True)
for name, (exercise, part) in FIGURES.items():
    cut(name, exercise, part)
