#!/usr/bin/env python3
"""Extract the circular emblem from the badge artwork into a transparent PNG.

The art is bright line-work on a pure-black plate, so alpha = max-channel and
the colour is un-premultiplied against black: compositing the result back over
any dark background reproduces the original exactly, and the black plate
disappears. Crops to the art's bounding box first (threshold luminance, take
the bbox) so surrounding haze/nebula doesn't pad the frame.

Usage:  python3 prep_emblem.py [path-to-source.jpg]   (default: badge-source.jpg)
Writes: badge-emblem.png and _preview_cutout.png into the desk-mat folder.

Resolution note (kept honest): the emblem is ~759 px across. Printed at ~280 mm
that is only ~66 dpi, so it prints soft. Upscaling adds no detail — supply a
larger or vector original for crisp output.
"""
import os
import sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUTDIR = os.path.dirname(HERE)
SRC = sys.argv[1] if len(sys.argv) > 1 else 'badge-source.jpg'

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
lum = a.max(axis=2)
ys, xs = np.where(lum > 120)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
cx, cy = (x0 + x1) / 2.0, (y0 + y1) / 2.0
side = max(x1 - x0, y1 - y0) * 1.03
half = side / 2.0
box = (int(round(cx - half)), int(round(cy - half)), int(round(cx + half)), int(round(cy + half)))
crop = im.crop(box)
print('source', im.size, 'emblem bbox', (x0, y0, x1, y1), 'crop', crop.size)

b = np.asarray(crop).astype(np.float32)
alpha = b.max(axis=2)
rgb = np.zeros_like(b)
nz = alpha > 0
rgb[nz] = np.clip(b[nz] / (alpha[nz][:, None] / 255.0), 0, 255)
res = np.dstack([rgb, np.clip(alpha, 0, 255)]).astype(np.uint8)
emblem = Image.fromarray(res, 'RGBA')

out = os.path.join(OUTDIR, 'badge-emblem.png')
emblem.save(out, optimize=True)
print('saved', out, emblem.size)

# preview over the mat background colour so the cutout can be eyeballed
bg = Image.new('RGBA', emblem.size, (11, 12, 16, 255))
bg.alpha_composite(emblem)
bg.convert('RGB').save(os.path.join(OUTDIR, '_preview_cutout.png'))
print('preview', os.path.join(OUTDIR, '_preview_cutout.png'))
