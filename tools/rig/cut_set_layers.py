#!/usr/bin/env python3
"""Cut occluder / environment-animation layers out of a background plate using the polygons in a set layout.
The output layer is the SAME artwork (no new drawing): cropped to the polygon bbox, alpha = polygon mask with
a 1.5 px feather. Writes library/sets/layers/<set>__<id>.png and stores {src, rect} back into the layout.
Usage: cut_set_layers.py library/sets/<set>.json
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

p = Path(sys.argv[1]); L = json.loads(p.read_text())
root = p.parents[2]
bg = Image.open(root / L["background"]).convert("RGBA"); W, H = bg.size
for group in ("occluders", "env"):
    for o in L.get(group, []):
        if "poly" not in o: continue
        pts = [(x * W, y * H) for x, y in o["poly"]]
        x0, y0 = max(0, int(min(q[0] for q in pts)) - 2), max(0, int(min(q[1] for q in pts)) - 2)
        x1, y1 = min(W, int(max(q[0] for q in pts)) + 2), min(H, int(max(q[1] for q in pts)) + 2)
        mask = Image.new("L", (W, H), 0); ImageDraw.Draw(mask).polygon(pts, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(1.5))
        layer = bg.copy(); layer.putalpha(mask)
        out = root / "library/sets/layers" / f"{L['id']}__{o['id']}.png"
        layer.crop((x0, y0, x1, y1)).save(out)
        o["src"] = str(out.relative_to(root)); o["rect"] = [x0 / W, y0 / H, x1 / W, y1 / H]
        print(group, o["id"], o["src"], [round(v, 3) for v in o["rect"]])
p.write_text(json.dumps(L, indent=1))
