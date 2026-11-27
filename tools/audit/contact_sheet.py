#!/usr/bin/env python3
"""Tile labelled frames into contact sheets. Usage: contact_sheet.py <frames_dir> <interval_s> <out_prefix> [per_sheet] [cols] [offset_s]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, step, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
per = int(sys.argv[4]) if len(sys.argv) > 4 else 60
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 6
off = float(sys.argv[6]) if len(sys.argv) > 6 else 0.0
files = sorted(glob.glob(os.path.join(d, "*.jpg")))
for si in range(0, len(files), per):
    chunk = files[si:si + per]
    w, h = Image.open(chunk[0]).size
    rows = (len(chunk) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w, rows * h), "black")
    dr = ImageDraw.Draw(sheet)
    for i, f in enumerate(chunk):
        x, y = (i % cols) * w, (i // cols) * h
        sheet.paste(Image.open(f), (x, y))
        t = off + (si + i) * step
        dr.rectangle([x, y, x + 62, y + 14], fill="black")
        dr.text((x + 3, y + 2), f"{int(t//60):02d}:{t%60:05.2f}", fill="yellow")
    p = f"{out}-{si//per+1}.jpg"
    sheet.save(p, quality=82)
    print(p)
