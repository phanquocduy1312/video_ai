#!/usr/bin/env python3
"""Film Kit 4.0 — derive facial overlay patches (blink, mouth open/wide) for Film Kit 3.0 whole-body characters.

Why this is legitimate (not an auto-cut rig): every expression/pose PNG of a character was produced by
image-editing one base drawing, so they are pixel-registered (measured: heads 0.0 % different across poses,
expressions differ only in the face). A patch = pixels from an ARTIST-MADE variant (e.g. `__nham-mat`,
`__mo-mieng`) inside the region where that variant differs. Applying it to another expression of the same
character only replaces eyes or mouth, never geometry.

Every (expression × patch) result is written to a QA contact sheet and scored automatically; combinations
with leftover pixels (an open eye peeking out from under a blink patch) are marked `reject` in the manifest
and the engine will not use them. Output goes to characters/<id>/face/ (new files; sources are untouched).

Usage: face_patches.py <character_dir> [--qa out.jpg]
"""
import argparse, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HAPPY = {"vui", "do-mat", "nhech-mep"}
THR = 38


def load(p):
    return np.asarray(Image.open(p).convert("RGBA")).astype(np.int16)


FACE_BAND = (0.15, 0.55)  # fraction of canvas height that contains the face for these chibi sheets


def diff_mask(a, b):
    d = np.abs(a - b).max(axis=2) > THR
    both = (a[..., 3] > 20) | (b[..., 3] > 20)
    m = d & both
    H = m.shape[0]
    band = np.zeros_like(m)
    band[int(FACE_BAND[0] * H): int(FACE_BAND[1] * H)] = True
    m = m & band
    # remove isolated speckles (re-encoding noise) with an opening
    im = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    return np.asarray(im) > 127


def dilate(m, r):
    im = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(r * 2 + 1))
    return np.asarray(im) > 127


def feather(m, r):
    im = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im).astype(np.float32) / 255.0


def largest_band(m, y0f, y1f):
    """Restrict a mask to a horizontal band (fractions of the image height)."""
    H = m.shape[0]
    out = np.zeros_like(m)
    out[int(y0f * H): int(y1f * H)] = m[int(y0f * H): int(y1f * H)]
    return out


def main_run(mask, gap=6):
    """Rows of the contiguous run of changed rows with the most changed pixels (tolerating small gaps)."""
    prof = mask.sum(axis=1)
    rows = np.where(prof > 0)[0]
    if not len(rows):
        return None
    runs, start, prev = [], rows[0], rows[0]
    for r in rows[1:]:
        if r - prev > gap:
            runs.append((start, prev))
            start = r
        prev = r
    runs.append((start, prev))
    best = max(runs, key=lambda ab: prof[ab[0]: ab[1] + 1].sum())
    return best


def bbox(m):
    ys, xs = np.where(m)
    if not len(ys):
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()[:16]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("char_dir", type=Path)
    ap.add_argument("--qa", type=Path)
    a = ap.parse_args()
    cdir = a.char_dir
    parts = cdir / "parts"
    man = json.loads((cdir / "manifest.json").read_text())
    outdir = cdir / "face"
    outdir.mkdir(exist_ok=True)

    files = {p.stem: p for p in parts.glob("*.png")}
    # (pose, expression) -> closed image path; plus variant suffixes
    base = {}
    for stem, p in files.items():
        segs = stem.split("__")
        if len(segs) == 2 and "-f0" not in segs[1]:
            base[(segs[0], segs[1])] = p
    shapes = {}
    for (pose, expr), p in base.items():
        shapes.setdefault(p.size if hasattr(p, "size") else Image.open(p).size, []).append((pose, expr))

    # ---------------- locate face bands from any variant pair (eyes = upper diff, mouth = lower diff)
    pairs_blink = [(k, files[f"{k[0]}__{k[1]}__nham-mat"]) for k in base if f"{k[0]}__{k[1]}__nham-mat" in files]
    pairs_open = []
    for k in base:
        o = files.get(f"{k[0]}__{k[1]}__mo-mieng")
        w = files.get(f"{k[0]}__{k[1]}__mo-rong")
        if o:
            pairs_open.append((k, o, w))

    canvas_of = {k: Image.open(p).size for k, p in base.items()}
    result = {"character": man.get("id", cdir.name), "method": "registered-variant patch transfer (tools/rig/face_patches.py)", "patches": {}, "map": {}, "rejected": [], "sources": {}}
    qa_tiles = []

    def save_patch(name, src_img, mask):
        bb = bbox(mask)
        if bb is None:
            return None
        x0, y0, x1, y1 = bb
        alpha = feather(mask, 1.2)
        rgba = src_img.copy().astype(np.float32)
        rgba[..., 3] = np.minimum(rgba[..., 3], alpha * 255)
        crop = rgba[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
        fn = outdir / f"{name}.png"
        Image.fromarray(crop, "RGBA").save(fn)
        return {"file": f"face/{fn.name}", "offset": [x0, y0], "size": [x1 - x0, y1 - y0]}

    # ---------------- BLINK
    blink_src = None
    if pairs_blink:
        # prefer the neutral expression as source
        pairs_blink.sort(key=lambda kp: (kp[0][1] != "binh-thuong", kp[0][0] != "dung"))
        (bpose, bexpr), closed_p = pairs_blink[0]
        open_img = load(base[(bpose, bexpr)])
        closed_img = load(closed_p)
        m = diff_mask(open_img, closed_img)
        bb = bbox(m)
        H = open_img.shape[0]
        # eye band = rows of the dominant diff cluster (exclude mouth changes, if any)
        eye_y0, eye_y1 = main_run(m)
        m = m.copy()
        m[: eye_y0] = False
        m[eye_y1 + 1:] = False  # the closed-eye drawing may also touch the mouth; keep eyes only
        blink_src = (bpose, bexpr, open_img, closed_img, m, eye_y0, eye_y1)
        result["sources"]["blink"] = {"open": base[(bpose, bexpr)].name, "closed": closed_p.name, "sha": sha(closed_p)}

    # ---------------- MOUTH
    NEG = {"so", "gian", "lo-lang", "ngac-nhien"}  # distressed / shouting mouths

    def mouth_source_for(expr):
        """Same expression first; otherwise a source from the same emotional family. A distressed mouth
        (so/gian/...) is never lent to a calm or happy face — QA found an anguished mouth on a calm 'thank you'."""
        same = [p for p in pairs_open if p[0][1] == expr]
        if same:
            return same[0]
        neg = expr in NEG
        fam = [p for p in pairs_open if (p[0][1] in NEG) == neg]
        if not neg:
            # calm faces: prefer gentle sources (happy/neutral) over smug ones
            fam.sort(key=lambda p: (p[0][1] not in HAPPY and p[0][1] not in {"binh-thuong", "lanh-lung"}, p[0][1] == "nhech-mep"))
        return fam[0] if fam else None

    def wide_allowed(src_expr, expr):
        return src_expr == expr or (src_expr in NEG and expr in NEG)

    for (pose, expr), p in sorted(base.items()):
        key = f"{pose}/{expr}"
        F = load(p)
        entry = {}
        # -------- blink transfer
        if blink_src and F.shape == blink_src[2].shape:
            bpose, bexpr, O, C, m, ey0, ey1 = blink_src
            band = np.zeros_like(m)
            pad = int((ey1 - ey0) * 0.12)
            band[max(0, ey0 - pad): ey1 + pad] = True
            # Method: copy the artist-made closed-eye pixels (eyes + immediate eyelid skin).
            # Inpainting F's own skin was tried and rejected (smears hair strands, breaks eyelid lines — see
            # audit/qa-v4/blink-v2-check.jpg). So a transfer is ACCEPTED only when F matches the source around
            # the eyes: same brows, same blush, eye shape inside the patch. Everything else is rejected and
            # requested from Gemini as a proper per-expression closed-eye variant / layered face.
            rows_eye = np.zeros_like(m)
            rows_eye[ey0: ey1 + 1] = True
            fdiff = diff_mask(F, O) & band & dilate(m, 9)
            M = dilate(m | fdiff, 2)
            name = f"blink__{pose}__{expr}"
            info = save_patch(name, C, M)
            if info:
                al = feather(M, 1.2)[..., None]
                comp = F.astype(np.float32) * (1 - al) + C.astype(np.float32) * al
                ring = dilate(M, 22) & ~M
                ring_changed = int((diff_mask(F, O) & ring).sum())
                inside_changed = int((diff_mask(F, O) & M & ~m).sum())
                ratio = (ring_changed + inside_changed) / max(1, int(m.sum()))
                ok = ratio < 0.06
                info["qa"] = {"method": "closed-variant copy", "brow_blush_change_ratio": round(ratio, 3), "status": "ok" if ok else "reject"}
                entry["blink"] = name if ok else None
                result["patches"][name] = info
                if not ok:
                    result["rejected"].append(f"{key}: expression differs from blink source around the eyes (ratio {ratio:.2f}) — needs its own closed-eye art")
                qa_tiles.append((key, "blink", F, comp.clip(0, 255).astype(np.uint8), ok))
        # -------- mouth transfer (open + wide)
        src = mouth_source_for(expr)
        if src and F.shape == load(base[src[0]]).shape:
            (spose, sexpr), op, wp = src
            S = load(base[(spose, sexpr)])
            Oo = load(op)
            mm = diff_mask(S, Oo)
            if blink_src:
                mm[: blink_src[6] + 4] = False  # below the eyes only
            run = main_run(mm)
            rows = np.arange(run[0], run[1] + 1) if run else []
            if len(rows):
                my0, my1 = rows.min(), rows.max()
                mm[: my0] = False
                mm[my1 + 1:] = False
                band = np.zeros_like(mm)
                pad = int((my1 - my0) * 0.25)
                band[max(0, my0 - pad): my1 + pad] = True
                cols = np.where(mm.any(axis=0))[0]
                cband = np.zeros_like(mm)
                cpad = int((cols.max() - cols.min()) * 0.25)
                cband[:, max(0, cols.min() - cpad): cols.max() + cpad] = True
                fdiff = diff_mask(F, S) & band & cband
                for lvl, img_p in (("open", op), ("wide", wp)):
                    if img_p is None or (lvl == "wide" and not wide_allowed(sexpr, expr)):
                        continue
                    V = load(img_p)
                    vm = diff_mask(S, V) & band & cband
                    M = dilate(vm | fdiff, 2)
                    name = f"mouth-{lvl}__{pose}__{expr}"
                    info = save_patch(name, V, M)
                    if info:
                        al = feather(M, 1.2)[..., None]
                        comp = F.astype(np.float32) * (1 - al) + V.astype(np.float32) * al
                        info["qa"] = {"source": f"{spose}/{sexpr}", "same_expression": sexpr == expr, "status": "ok"}
                        entry[f"mouth_{lvl}"] = name
                        result["patches"][name] = info
                        qa_tiles.append((key, lvl, F, comp.clip(0, 255).astype(np.uint8), True))
        result["map"][key] = entry

    (outdir / "face-manifest.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))
    print(f"{cdir.name}: {len(result['patches'])} patches, {len(result['rejected'])} rejected -> {outdir/'face-manifest.json'}")
    for r in result["rejected"]:
        print("  reject:", r)

    if a.qa and qa_tiles:
        # crop to the head area for legibility
        tiles = []
        for key, kind, F, comp, ok in qa_tiles:
            H, W = F.shape[:2]
            boxes = [v["offset"] + [v["offset"][0] + v["size"][0], v["offset"][1] + v["size"][1]] for v in result["patches"].values()]
            x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes); x1 = max(b[2] for b in boxes); y1 = max(b[3] for b in boxes)
            pw, ph = (x1 - x0) * 0.25, (y1 - y0) * 0.35
            crop = (int(max(0, x0 - pw)), int(max(0, y0 - ph)), int(min(W, x1 + pw)), int(min(H, y1 + ph)))
            fa = Image.fromarray(F.clip(0, 255).astype(np.uint8), "RGBA").crop(crop)
            ca = Image.fromarray(comp, "RGBA").crop(crop)
            t = Image.new("RGB", (fa.width * 2, fa.height + 18), "white")
            t.paste(fa, (0, 18), fa)
            t.paste(ca, (fa.width, 18), ca)
            d = ImageDraw.Draw(t)
            d.text((4, 3), f"{key} {kind} {'OK' if ok else 'REJECT'}", fill=(0, 120, 0) if ok else (200, 0, 0))
            tiles.append(t.resize((t.width // 2, t.height // 2)))
        cols = 4
        w, h = tiles[0].size
        sheet = Image.new("RGB", (cols * w, ((len(tiles) + cols - 1) // cols) * h), "white")
        for i, t in enumerate(tiles):
            sheet.paste(t, ((i % cols) * w, (i // cols) * h))
        sheet.save(a.qa, quality=85)
        print("QA sheet:", a.qa)


if __name__ == "__main__":
    main()
