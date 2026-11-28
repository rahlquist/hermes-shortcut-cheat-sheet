#!/usr/bin/env python3
"""Stamp 300-DPI metadata into the print PNGs (so 9450x4725px reads as
800x400mm, not 3.3m) and emit small inline previews."""
from PIL import Image
import os

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for v in ('badge-center', 'badge-right'):
    p = os.path.join(DIR, f'hermes-deskmat-{v}.png')
    im = Image.open(p)
    im.save(p, dpi=(300, 300))            # writes pHYs; lossless re-encode
    prev = im.resize((1800, round(1800 * im.height / im.width)), Image.LANCZOS)
    prev.convert('RGB').save(os.path.join(DIR, f'_preview-{v}.jpg'), quality=88)
    print(v, 'stamped 300dpi', im.size, '| preview', prev.size)
