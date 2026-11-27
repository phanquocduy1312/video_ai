#!/usr/bin/env python3
"""Separate camera motion from local (character/environment) motion.
Dense Farneback flow at low res -> RANSAC affine fit (= camera/global) -> residual = local motion.
Usage: motion_audit.py <video> <out.json> [sample_fps=10] [start_s] [dur_s]"""
import sys, json, cv2, numpy as np
vid, out = sys.argv[1], sys.argv[2]
sfps = float(sys.argv[3]) if len(sys.argv) > 3 else 10
start = float(sys.argv[4]) if len(sys.argv) > 4 else 0
dur = float(sys.argv[5]) if len(sys.argv) > 5 else None
cap = cv2.VideoCapture(vid)
fps = cap.get(cv2.CAP_PROP_FPS); n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
step = max(1, round(fps / sfps))
f0 = int(start * fps); f1 = n if dur is None else min(n, int((start + dur) * fps))
cap.set(cv2.CAP_PROP_POS_FRAMES, f0)
prev = None; rows = []
ys, xs = np.mgrid[0:180:6, 0:320:6]
pts = np.stack([xs.ravel(), ys.ravel()], 1).astype(np.float32)
for fi in range(f0, f1):
    ok, fr = cap.read()
    if not ok: break
    if (fi - f0) % step: continue
    g = cv2.cvtColor(cv2.resize(fr, (320, 180), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    if prev is not None:
        diff = float(np.mean(cv2.absdiff(g, prev)))
        flow = cv2.calcOpticalFlowFarneback(prev, g, None, 0.5, 3, 15, 3, 5, 1.2, 0)
        fv = flow[ys.ravel(), xs.ravel()]
        dst = pts + fv
        M, inl = cv2.estimateAffinePartial2D(pts, dst, ransacReprojThreshold=1.0)
        if M is None:
            glob = float(np.median(np.linalg.norm(fv, axis=1))); resid = np.linalg.norm(fv, axis=1)
        else:
            pred = pts @ M[:, :2].T + M[:, 2]
            resid = np.linalg.norm(dst - pred, axis=1)
            glob = float(np.median(np.linalg.norm(pred - pts, axis=1)))
        rows.append({"t": round(fi / fps, 2), "diff": round(diff, 2), "camera": round(glob, 3),
                     "local_p90": round(float(np.percentile(resid, 90)), 3),
                     "local_area": round(float(np.mean(resid > 0.6)), 4)})
    prev = g
json.dump({"video": vid, "sample_fps": sfps, "rows": rows}, open(out, "w"))
print(len(rows), "samples ->", out)
