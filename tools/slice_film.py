#!/usr/bin/env python3
"""Slice a finished film into a self-consistent test film (same lines, voice, lip-sync data, shifted to t=0).
Usage: slice_film.py <src_film_dir> <dst_film_dir> <scene_id> [<scene_id> ...]
Writes lines.json, subs/timeline.json, subs/voice-sync.json, voice/synced/*.wav (sliced with ffmpeg),
SLICE.json (provenance: source film, t0/t1, scene ids). film.json is NOT written — author it for the test.
"""
import hashlib, json, subprocess, sys
from pathlib import Path

def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()

src, dst, scenes = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
tl = json.loads((src / "subs/timeline.json").read_text())
vs = json.loads((src / "subs/voice-sync.json").read_text())
lines_src = json.loads((src / "lines.json").read_text())
fps = tl["fps"]
sel = [l for l in tl["lines"] if l["scene"] in scenes]
if not sel: sys.exit("no lines for scenes")
ids = [l["id"] for l in sel]
# scene boundaries exactly as prepare.mjs computes them for the source film
allL = sorted(tl["lines"], key=lambda l: l["start"])
i0 = allL.index(sel[0]); i1 = allL.index(sel[-1])
prev_end = allL[i0 - 1]["end"] if i0 > 0 else 0.0
t0 = 0.0 if i0 == 0 else max(prev_end, sel[0]["start"] - 0.3)
nxt = allL[i1 + 1]["start"] if i1 + 1 < len(allL) else tl["duration"]
t1 = max(sel[-1]["end"], nxt - 0.3) if i1 + 1 < len(allL) else tl["duration"]
f0 = round(t0 * fps); t0 = f0 / fps
f1 = round(t1 * fps); t1 = f1 / fps
dur = t1 - t0
(dst / "subs").mkdir(parents=True, exist_ok=True); (dst / "voice/synced").mkdir(parents=True, exist_ok=True)
# lines.json: keep the source entries (index = id-1 in source)
src_lines = lines_src["lines"]
new_lines = {"fps": fps, "lines": [src_lines[l["source_line"] - 1] if l.get("source_line") else {"scene": l["scene"], "speaker": l["speaker"], "text": l["text"]} for l in sel]}
(dst / "lines.json").write_text(json.dumps(new_lines, ensure_ascii=False, indent=1))
out_lines = []
for l in sel:
    n = dict(l)
    for k in ("start", "end"): n[k] = round(l[k] - t0, 4)
    n["end"] = min(n["end"], round(dur, 4))  # frame-rounded slice end may cut the last cue by < 1 frame
    for k in ("start_frame", "end_frame"):
        if k in n: n[k] = l[k] - f0
    out_lines.append(n)
ntl = dict(tl); ntl["lines"] = out_lines; ntl["duration"] = round(dur, 4); ntl["duration_frames"] = f1 - f0
ntl["source_sha256"] = sha(dst / "lines.json")
(dst / "subs/timeline.json").write_text(json.dumps(ntl, ensure_ascii=False, indent=1))
nvs = dict(vs); nvs["timeline_sha256"] = sha(dst / "subs/timeline.json")
nvs["windows"] = {str(i): [[round(a - t0, 4), round(min(b - t0, dur), 4)] for a, b in vs["windows"][str(i)]] for i in ids}
nvs["envelopes"] = {k: v[f0:f1] for k, v in vs["envelopes"].items()}
nvs["visemes"] = {k: v[f0:f1] for k, v in vs.get("visemes", {}).items()}
tracks = []
for t in vs["tracks"]:
    fin = (src / t["file"]).resolve(); fout = dst / "voice/synced" / fin.name
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.4f}", "-t", f"{dur:.4f}", "-i", str(fin), "-c:a", "pcm_s16le", str(fout)], check=True)
    tracks.append({**t, "file": f"./voice/synced/{fin.name}", "sha256": sha(fout)})
nvs["tracks"] = tracks
nvs["alignment_metrics"] = {"note": f"sliced from {src.name} [{t0:.3f},{t1:.3f}] — metrics of source apply"}
(dst / "subs/voice-sync.json").write_text(json.dumps(nvs, ensure_ascii=False))
(dst / "SLICE.json").write_text(json.dumps({"source": str(src), "t0": t0, "t1": t1, "frames": [f0, f1], "scenes": scenes, "line_ids": ids}, indent=1))
print(f"{dst.name}: {len(sel)} lines, t0={t0:.3f} t1={t1:.3f} dur={dur:.3f}s")
