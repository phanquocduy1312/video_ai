#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
charkit.py - Bien anh nhan vat tao bang AI thanh bo "nhan vat cat san" cho engine:
phong to (Real-ESRGAN anime / Lanczos) -> tach nen (rembg isnet-anime) -> canh trung cac bien the
-> manifest.json + sheet.png de kiem tra.

Ho tro Film Kit 2.1:
  - 3 muc mieng: binh-thuong (closed), __mo-mieng (open), __mo-rong (wide), __nham-mat (blink)
  - Chu ky di bo / hanh dong da frame: <tu-the>__f01.png .. <tu-the>__f08.png
    hoac <tu-the>__<bieu-cam>__f01.png .. f08.png
  - Canh trung va tao manifest.json + sheet.png cho moi tu the, bieu cam, chu ky.

Lenh:
  build   <thu-muc-nhan-vat>     Chay tron quy trinh cho mot nhan vat (raw/ -> parts/).
  cutout  <anh...> --out <dir>   Chi tach nen (dung cho hieu ung, dao cu).
  upscale <anh...> --out <dir>   Chi phong to (dung cho boi canh).
  todo    <thu-muc-nhan-vat>     Liet ke anh con thieu so voi bo bieu cam chuan.
  sheet   <thu-muc-nhan-vat>     Tao lai anh tong hop de kiem tra.
"""
import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

VARIANTS = ("mo-mieng", "mo-rong", "nham-mat")
NAME_RE = re.compile(r"^([a-z0-9-]+)__([a-z0-9-]+?)(?:__(mo-mieng|mo-rong|nham-mat|f\d{2}))?$")
CYCLE_ONLY_RE = re.compile(r"^([a-z0-9-]+)__(f\d{2})$")
_SESSION = None


def log(msg):
    print(msg, flush=True)


def newer(src, dst):
    return not os.path.exists(dst) or os.path.getmtime(src) > os.path.getmtime(dst)


def find_esrgan(arg):
    if arg:
        return arg if os.path.exists(arg) else None
    for name in ("realesrgan-ncnn-vulkan", "realesrgan-ncnn-vulkan.exe"):
        p = shutil.which(name)
        if p:
            return p
    here = os.path.dirname(os.path.abspath(__file__))
    for p in glob.glob(os.path.join(here, "..", "bin", "**", "realesrgan-ncnn-vulkan*"), recursive=True):
        if os.path.isfile(p):
            return p
    return None


def upscale(src, dst, scale, esrgan):
    original = Image.open(src)
    transparent = "A" in original.getbands() and original.getchannel("A").getextrema()[0] < 255
    if transparent:
        im = original.convert("RGBA")
        im.resize((im.width * scale, im.height * scale), Image.LANCZOS).save(dst)
        return "Lanczos (giữ alpha)"
    if scale <= 1:
        original.convert("RGB").save(dst)
        return "giữ nguyên"
    if esrgan:
        models = os.path.join(os.path.dirname(esrgan), "models")
        cmd = [esrgan, "-i", src, "-o", dst, "-n", "realesr-animevideov3", "-s", str(scale)]
        if os.path.isdir(models):
            cmd += ["-m", models]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode == 0 and os.path.exists(dst):
            return "Real-ESRGAN"
        log(f"  ! Real-ESRGAN lỗi ({r.stderr.strip()[-200:]}), chuyển sang Lanczos")
    im = Image.open(src).convert("RGB")
    im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    im.save(dst)
    return "Lanczos"


def get_session():
    global _SESSION
    if _SESSION is None:
        try:
            from rembg import new_session
        except ImportError:
            sys.exit('Chưa cài rembg. Chạy: pip install "rembg[cpu]"')
        _SESSION = new_session("isnet-anime")
    return _SESSION


def white_key(im, thresh=28):
    key = (255, 0, 255)
    work = im.copy()
    w, h = work.size
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if all(c > 235 for c in work.getpixel(xy)[:3]):
            ImageDraw.floodfill(work, xy, key, thresh=thresh)
    arr = np.array(work)
    bgmask = (arr[..., 0] == 255) & (arr[..., 1] == 0) & (arr[..., 2] == 255)
    a = np.where(bgmask, 0, 255).astype(np.uint8)
    a = np.array(Image.fromarray(a).filter(ImageFilter.GaussianBlur(0.8)))
    out = im.convert("RGBA")
    out.putalpha(Image.fromarray(a))
    return out


def cutout(src, dst, pad=24, mode="anime"):
    original = Image.open(src)
    im = original.convert("RGB")
    out = original.convert("RGBA") if "A" in original.getbands() and original.getchannel("A").getextrema()[0] < 255 else None
    if out is None and mode in ("anime", "auto"):
        session = get_session()
        from rembg import remove
        out = remove(im, session=session, post_process_mask=True)
        cover = (np.array(out.split()[-1]) > 128).mean()
        if mode == "auto" and cover < 0.005:
            out = None
    if out is None:
        out = white_key(im)
    a = np.array(out.split()[-1])
    a[a < 10] = 0
    try:
        from scipy import ndimage
        lab, n = ndimage.label(a > 40)
        if n > 1:
            sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
            keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * 0.004])
            a[~keep & (a > 0)] = 0
    except ImportError:
        pass
    out.putalpha(Image.fromarray(a))
    bbox = out.getbbox()
    if bbox is None:
        raise RuntimeError(f"Không tách được nhân vật trong {src}")
    x0, y0, x1, y1 = bbox
    out = out.crop((max(0, x0 - pad), max(0, y0 - pad), min(out.width, x1 + pad), min(out.height, y1 + pad)))
    out.save(dst)
    return out.size


def alpha_box(im):
    a = np.array(im.split()[-1]) > 128
    ys, xs = np.where(a)
    if not len(xs):
        raise ValueError("Ảnh không có vùng nhân vật đủ rõ để canh chỉnh")
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def phase_shift(ref, mov):
    f = np.fft.fft2(ref) * np.conj(np.fft.fft2(mov))
    f /= np.abs(f) + 1e-9
    corr = np.abs(np.fft.ifft2(f))
    dy, dx = np.unravel_index(np.argmax(corr), corr.shape)
    h, w = ref.shape
    if dy > h // 2:
        dy -= h
    if dx > w // 2:
        dx -= w
    return int(dx), int(dy)


def align_group(items, is_cycle=False):
    base_name, base = items[0]
    bx0, by0, bx1, by1 = alpha_box(base)
    bh = by1 - by0
    W = int(max(im.width for _, im in items) * 1.2) + 80
    H = int(max(im.height for _, im in items) * 1.18) + 80
    warnings = []

    def place(im, ox, oy):
        c = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        c.alpha_composite(im, (ox, oy))
        return c

    ox = (W - base.width) // 2
    oy = H - 40 - by1
    canvas_base = place(base, ox, oy)
    small = max(1, int(max(W, H) / 900))
    ref = np.array(canvas_base.split()[-1].reduce(small), dtype=np.float32)
    out = [(base_name, canvas_base, (0, 0))]
    for name, im in items[1:]:
        x0, y0, x1, y1 = alpha_box(im)
        diff = abs((y1 - y0) - bh) / bh
        limit = 0.22 if is_cycle else 0.15
        if 0.015 < diff <= limit:
            r = bh / (y1 - y0)
            im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
            x0, y0, x1, y1 = alpha_box(im)
            if not is_cycle:
                warnings.append(f"{name}: lệch tỉ lệ {diff:.0%}, đã tự chỉnh về bằng ảnh gốc (xem lại sheet.png)")
        elif diff > limit:
            warnings.append(f"{name}: chiều cao lệch {diff:.0%} so với ảnh gốc, có thể đã đổi tư thế, nên tạo lại")
        px, py = (W - im.width) // 2 + ((bx0 + bx1) - (x0 + x1)) // 2, H - 40 - y1
        if is_cycle:
            # Chu ky di bo: canh cung tam chan & day mat dat (khong ep phase_shift vi tay chan doi tu the)
            out.append((name, place(im, px, py), (0, 0)))
        else:
            first = place(im, px, py)
            mov = np.array(first.split()[-1].reduce(small), dtype=np.float32)
            dx, dy = phase_shift(ref, mov)
            dx, dy = dx * small, dy * small
            if abs(dx) > W * 0.08 or abs(dy) > H * 0.08:
                warnings.append(f"{name}: lệch vị trí quá nhiều ({dx},{dy}px), có thể đổi tư thế, nên kiểm tra")
                dx = dy = 0
            out.append((name, place(im, px + dx, py + dy), (dx, dy)))
    return out, warnings


def checker(w, h, s=16):
    bg = Image.new("RGB", (w, h), (255, 255, 255))
    d = ImageDraw.Draw(bg)
    for y in range(0, h, s):
        for x in range((y // s % 2) * s, w, 2 * s):
            d.rectangle([x, y, x + s - 1, y + s - 1], fill=(222, 222, 222))
    return bg


def make_sheet(files, out_path, labels, thumb_h=420):
    cells = []
    for f, lab in zip(files, labels):
        im = Image.open(f).convert("RGBA")
        r = thumb_h / im.height
        im = im.resize((max(1, int(im.width * r)), thumb_h), Image.LANCZOS)
        cell = checker(im.width, thumb_h + 28)
        cell.paste(im, (0, 0), im)
        ImageDraw.Draw(cell).text((6, thumb_h + 8), lab, fill=(30, 30, 30))
        cells.append(cell)
    cols = min(6, len(cells))
    rows = (len(cells) + cols - 1) // cols
    cw = max(c.width for c in cells)
    sheet = Image.new("RGB", (cols * (cw + 10) + 10, rows * (thumb_h + 38) + 10), (60, 60, 60))
    for i, c in enumerate(cells):
        sheet.paste(c, (10 + (i % cols) * (cw + 10), 10 + (i // cols) * (thumb_h + 38)))
    sheet.save(out_path)


def cmd_build(a):
    root = a.dir.rstrip("/\\")
    raw = os.path.join(root, "raw")
    work = os.path.join(root, ".work")
    parts = os.path.join(root, "parts")
    os.makedirs(work, exist_ok=True)
    os.makedirs(parts, exist_ok=True)
    files = sorted(f for f in glob.glob(os.path.join(raw, "*")) if f.lower().endswith((".png", ".jpg", ".jpeg", ".webp")))
    if not files:
        sys.exit(f"Không có ảnh trong {raw}")
    esrgan = find_esrgan(a.esrgan)
    log(f"Phóng to bằng: {'Real-ESRGAN' if esrgan else 'Lanczos (chưa có Real-ESRGAN)'} x{a.scale}")

    groups, bad, seen = {}, [], set()
    settings = {"scale": a.scale, "esrgan": esrgan, "mode": a.mode, "version": 3}
    cache = os.path.join(work, "settings.json")
    if not os.path.exists(cache) or json.load(open(cache, encoding="utf-8")) != settings:
        for old in glob.glob(os.path.join(work, "*.png")):
            os.remove(old)
    with open(cache, "w", encoding="utf-8") as f:
        json.dump(settings, f)
    for f in files:
        stem = os.path.splitext(os.path.basename(f))[0].lower()
        cm = CYCLE_ONLY_RE.match(stem)
        if cm:
            pose, expr, var = cm.group(1), a.base_expression, cm.group(2)
        else:
            m = NAME_RE.match(stem)
            if not m:
                bad.append(os.path.basename(f))
                continue
            pose, expr, var = m.group(1), m.group(2), m.group(3) or "goc"
        if stem in seen:
            sys.exit(f"Trùng tên ảnh biến thể: {stem} (chỉ giữ một định dạng)")
        seen.add(stem)
        up = os.path.join(work, stem + "__up.png")
        cut = os.path.join(work, stem + "__cut.png")
        if newer(f, up):
            how = upscale(f, up, a.scale, esrgan)
            log(f"  {stem}: phóng to ({how})")
        if newer(up, cut):
            size = cutout(up, cut, mode=a.mode)
            log(f"  {stem}: tách nền {size[0]}x{size[1]}")
        groups.setdefault(pose, []).append((expr, var, stem, cut))
    if bad:
        log("  ! Bỏ qua file sai tên (cần <tư-thế>__<biểu-cảm>[__mo-mieng|__mo-rong|__nham-mat|__f01] hoặc <tư-thế>__f01): " + ", ".join(bad))

    if not groups:
        sys.exit("Không có ảnh đúng quy ước tên file.")
    for pose, items in groups.items():
        is_cycle_pose = all(v.startswith("f") for _, v, _, _ in items)
        if not is_cycle_pose and not any(e == a.base_expression and v == "goc" for e, v, _, _ in items):
            sys.exit(f"Tư thế {pose} thiếu ảnh gốc {a.base_expression}.")

    manifest = {"id": os.path.basename(root), "name": a.name or os.path.basename(root), "poses": {}}
    sheet_files, sheet_labels, warnings = [], [], []
    for pose, items in groups.items():
        is_cycle_pose = all(v.startswith("f") for _, v, _, _ in items)
        items.sort(key=lambda t: (t[0] != a.base_expression, t[0], t[1] != "goc", t[1]))
        loaded = [(stem, Image.open(cut).convert("RGBA")) for _, _, stem, cut in items]
        aligned, w = align_group(loaded, is_cycle=is_cycle_pose)
        warnings += w
        exprs = {}
        pose_cycle_frames = []
        for (expr, var, stem, _), (_, im, shift) in zip(items, aligned):
            out_name = f"{stem}.png"
            path = os.path.join(parts, out_name)
            im.save(path)
            rel = os.path.relpath(path, root).replace("\\", "/")
            if var.startswith("f"):
                exprs.setdefault(expr, {}).setdefault("frames", []).append(rel)
                if expr == a.base_expression:
                    pose_cycle_frames.append(rel)
            else:
                kmap = {"goc": "closed", "mo-mieng": "open", "mo-rong": "wide", "nham-mat": "blink"}
                exprs.setdefault(expr, {})[kmap[var]] = rel
            sheet_files.append(path)
            sheet_labels.append(f"{pose} / {expr} / {var}")
        for e, v in exprs.items():
            if "frames" in v and "closed" not in v:
                v["closed"] = v["frames"][0]
        W, H = aligned[0][1].size
        x0, y0, x1, y1 = alpha_box(aligned[0][1])
        missing_base = [e for e, v in exprs.items() if "closed" not in v]
        for e in missing_base:
            warnings.append(f"{pose}/{e}: thiếu ảnh gốc (chỉ có biến thể)")
        p_entry = {
            "canvas": [W, H],
            "anchor": [(x0 + x1) // 2, y1],
            "height": y1 - y0,
            "width": x1 - x0,
            "expressions": exprs,
        }
        if pose_cycle_frames:
            p_entry["frames"] = pose_cycle_frames
            p_entry["cycleFps"] = a.cycle_fps
        manifest["poses"][pose] = p_entry

    with open(os.path.join(root, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    make_sheet(sheet_files, os.path.join(root, "sheet.png"), sheet_labels)
    log(
        f"Xong: {sum(len(p['expressions']) for p in manifest['poses'].values())} biểu cảm, "
        f"{len(manifest['poses'])} tư thế -> {root}/manifest.json, {root}/sheet.png"
    )
    for w in warnings:
        log("  ! " + w)
    return 1 if warnings and a.strict else 0


def cmd_cutout(a):
    os.makedirs(a.out, exist_ok=True)
    esrgan = find_esrgan(a.esrgan)
    outs = []
    for f in a.images:
        stem = os.path.splitext(os.path.basename(f))[0]
        tmp = os.path.join(a.out, f".{stem}__up.png")
        upscale(f, tmp, a.scale, esrgan)
        dst = os.path.join(a.out, stem + ".png")
        cutout(tmp, dst, mode=a.mode)
        os.remove(tmp)
        outs.append(dst)
        log(f"  {stem} -> {dst}")
    if outs:
        make_sheet(outs, os.path.join(a.out, "sheet.png"), [os.path.basename(o) for o in outs], thumb_h=240)


def cmd_upscale(a):
    os.makedirs(a.out, exist_ok=True)
    esrgan = find_esrgan(a.esrgan)
    for f in a.images:
        dst = os.path.join(a.out, os.path.splitext(os.path.basename(f))[0] + ".png")
        if newer(f, dst):
            how = upscale(f, dst, a.scale, esrgan)
            w, h = Image.open(dst).size
            log(f"  {os.path.basename(f)} -> {dst} ({w}x{h}, {how})")


SETS = {
    "phu": [("binh-thuong", ["mo-mieng", "nham-mat"]), ("vui", []), ("gian", [])],
    "chinh": [
        ("binh-thuong", ["mo-mieng", "mo-rong", "nham-mat"]),
        ("vui", ["mo-mieng"]),
        ("gian", ["mo-mieng", "mo-rong"]),
        ("buon", ["mo-mieng"]),
        ("so", ["mo-mieng", "mo-rong"]),
        ("ngac-nhien", ["mo-mieng"]),
        ("do-mat", ["mo-mieng"]),
    ],
}
SETS["tong-tai"] = SETS["chinh"] + [("lanh-lung", ["mo-mieng"]), ("nhech-mep", ["mo-mieng"])]


def cmd_todo(a):
    raw = os.path.join(a.dir, "raw")
    have = {os.path.splitext(os.path.basename(f))[0].lower() for f in glob.glob(os.path.join(raw, "*"))}
    poses = sorted({h.split("__")[0] for h in have if "__" in h and not CYCLE_ONLY_RE.match(h)}) or ["dung"]
    missing = []
    for pose in poses:
        for expr, variants in SETS[a.set]:
            base = f"{pose}__{expr}"
            if base not in have:
                ref = f"{pose}__binh-thuong" if expr != "binh-thuong" else ("dung__binh-thuong" if pose != "dung" else "(ảnh gốc, tạo đầu tiên)")
                missing.append((base, ref))
            for v in variants:
                if f"{base}__{v}" not in have:
                    missing.append((f"{base}__{v}", base))
    if not missing:
        log(f"Đủ bộ '{a.set}' cho {len(poses)} tư thế.")
        return 0
    log(f"Còn thiếu {len(missing)} ảnh (bộ '{a.set}'). Tạo theo thứ tự, mỗi ảnh dùng đúng ảnh tham chiếu:")
    for name, ref in missing:
        log(f"  raw/{name}.png   <- tham chiếu: {ref}")
    return 1


def cmd_sheet(a):
    with open(os.path.join(a.dir, "manifest.json"), encoding="utf-8") as f:
        man = json.load(f)
    files, labels = [], []
    for pose, p in man["poses"].items():
        for expr, v in p["expressions"].items():
            for k, rel in v.items():
                if k == "frames" and isinstance(rel, list):
                    for idx, fr in enumerate(rel, 1):
                        files.append(os.path.join(a.dir, fr))
                        labels.append(f"{pose} / {expr} / f{idx:02d}")
                elif isinstance(rel, str):
                    files.append(os.path.join(a.dir, rel))
                    labels.append(f"{pose} / {expr} / {k}")
    make_sheet(files, os.path.join(a.dir, "sheet.png"), labels)
    log(f"Đã tạo {a.dir}/sheet.png")


def main():
    ap = argparse.ArgumentParser(description="Bộ công cụ nhân vật cắt sẵn cho phim hoạt hình")
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build")
    b.add_argument("dir")
    b.add_argument("--name", default="")
    b.add_argument("--scale", type=int, default=2)
    b.add_argument("--cycle-fps", type=float, default=8.0)
    b.add_argument("--base-expression", default="binh-thuong")
    b.add_argument("--esrgan", default="")
    b.add_argument("--mode", choices=["anime", "white"], default="anime")
    b.add_argument("--strict", action="store_true")
    c = sub.add_parser("cutout")
    c.add_argument("images", nargs="+")
    c.add_argument("--out", required=True)
    c.add_argument("--scale", type=int, default=2)
    c.add_argument("--esrgan", default="")
    c.add_argument("--mode", choices=["auto", "anime", "white"], default="auto")
    t = sub.add_parser("todo")
    t.add_argument("dir")
    t.add_argument("--set", choices=sorted(SETS), default="chinh")
    u = sub.add_parser("upscale")
    u.add_argument("images", nargs="+")
    u.add_argument("--out", required=True)
    u.add_argument("--scale", type=int, default=2)
    u.add_argument("--esrgan", default="")
    s = sub.add_parser("sheet")
    s.add_argument("dir")
    a = ap.parse_args()
    if hasattr(a, "scale") and a.scale not in (1, 2, 3, 4):
        ap.error("scale must be 1, 2, 3 or 4")
    sys.exit({"build": cmd_build, "cutout": cmd_cutout, "upscale": cmd_upscale, "todo": cmd_todo, "sheet": cmd_sheet}[a.cmd](a) or 0)


if __name__ == "__main__":
    main()
