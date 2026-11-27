#!/usr/bin/env python3
"""Film Kit 4.0 — procedural TECH PUPPET for the chibi-biped-v1 skeleton.

NOT PRODUCTION ART. Purpose: prove the skeletal runtime (FK/IK, foot lock, springs, face layers, crowd, LOD)
renders correctly before Gemini delivers real layered parts. Every rig.json is stamped
provenance="tech-puppet (not production art)" and QA refuses it in a release render.

Joint overlap: every limb is a capsule whose round caps extend past both joints, and parents/children overlap
at the pivot, so rotations up to the joint limits never open a gap (the same rule Gemini parts must follow,
see handoff/GEMINI-ASSET-PROMPTS.md §Rig parts).

Usage: make_tech_puppet.py <out_dir> --id previs-extra-01 --skin #f6d7c3 --hair #3b2a20 --top #5a7bd8 \
          --bottom #2f3550 --style skirt|pants [--hair-style short|long|bun]
"""
import argparse, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

SS = 2  # supersampling
LINE = (40, 30, 45, 255)


def hexc(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c[:3]) + (c[3],)


class Part:
    """Canvas in bone-local coordinates. bbox = (x0, y0, x1, y1) in rig px."""

    def __init__(self, bbox):
        self.x0, self.y0, self.x1, self.y1 = bbox
        self.w, self.h = int(self.x1 - self.x0), int(self.y1 - self.y0)
        self.im = Image.new("RGBA", (self.w * SS, self.h * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def p(self, x, y):
        return ((x - self.x0) * SS, (y - self.y0) * SS)

    def ellipse(self, cx, cy, rx, ry, fill, outline=LINE, width=5):
        a = self.p(cx - rx, cy - ry)
        b = self.p(cx + rx, cy + ry)
        self.d.ellipse([a, b], fill=fill, outline=outline, width=width * SS if outline else 0)

    def poly(self, pts, fill, outline=LINE, width=5):
        self.d.polygon([self.p(*q) for q in pts], fill=fill, outline=outline, width=width * SS if outline else 0)

    def line(self, pts, fill=LINE, width=5):
        self.d.line([self.p(*q) for q in pts], fill=fill, width=width * SS, joint="curve")

    def capsule(self, length, r, fill, outline=LINE):
        # vertical capsule from (0,0) to (0,length) with round caps (joint overlap)
        self.d.rounded_rectangle([self.p(-r, -r), self.p(r, length + r)], radius=r * SS, fill=fill, outline=outline, width=5 * SS)
        # cel highlight
        self.d.rounded_rectangle([self.p(-r * 0.55, -r * 0.6), self.p(-r * 0.05, length + r * 0.3)], radius=int(r * 0.5) * SS, fill=shade(fill, 1.12)[:3] + (110,))

    def save(self, path):
        im = self.im.resize((self.w, self.h), Image.LANCZOS)
        im.save(path)
        return {"pivot": [-self.x0, -self.y0], "size": [self.w, self.h]}


def build(out: Path, a):
    out.mkdir(parents=True, exist_ok=True)
    skin, hair, top, bottom = hexc(a.skin), hexc(a.hair), hexc(a.top), hexc(a.bottom)
    far = 0.82  # far limbs darker (depth cue)
    parts = []

    def add(pid, bone, part, z, group=None, variant=None):
        info = part.save(out / f"{pid}.png")
        e = {"id": pid, "bone": bone, "src": f"{pid}.png", "pivot": info["pivot"], "size": info["size"], "z": z}
        if group:
            e["group"], e["variant"] = group, variant
        parts.append(e)

    # ---------------- hair back (bone hairBack at head-local (0,-210))
    hb = Part((-240, -60, 230, 380 if a.hair_style == "long" else 120))
    if a.hair_style == "long":
        hb.poly([(-200, 0), (190, 0), (215, 330), (-215, 340)], fill=shade(hair, 0.85))
    elif a.hair_style == "bun":
        hb.ellipse(-120, -10, 70, 65, fill=shade(hair, 0.9))
        hb.ellipse(0, 40, 200, 70, fill=shade(hair, 0.85))
    else:
        hb.ellipse(0, 40, 205, 75, fill=shade(hair, 0.85))
    add("hairBack", "hairBack", hb, 1)

    # ---------------- far leg
    th = Part((-34, -34, 34, 184)); th.capsule(150, 27, shade(bottom, far)); add("thighF", "thighF", th, 2)
    sh = Part((-30, -30, 30, 180)); sh.capsule(150, 23, shade(skin if a.style == "skirt" else bottom, far)); add("shinF", "shinF", sh, 3)
    ft = Part((-30, -18, 62, 40)); ft.ellipse(14, 12, 42, 20, fill=shade((60, 45, 50, 255), far)); add("footF", "footF", ft, 4)

    # ---------------- far arm
    ua = Part((-24, -24, 24, 116)); ua.capsule(92, 19, shade(top, far)); add("upperArmF", "upperArmF", ua, 5)
    fa = Part((-21, -21, 21, 105)); fa.capsule(84, 17, shade(top, far)); add("foreArmF", "foreArmF", fa, 6)
    for v in ("relaxed", "fist", "open", "grip"):
        hd = Part((-26, -20, 26, 46))
        hd.ellipse(0, 14, 20 if v != "open" else 22, 24 if v != "fist" else 20, fill=shade(skin, far))
        add(f"handF-{v}", "handF", hd, 7, "handF", "default" if v == "relaxed" else v)

    # ---------------- lower torso (spine) + skirt/pants (pelvis)
    lt = Part((-70, -70, 70, 30)); lt.poly([(-58, -65), (58, -65), (62, 20), (-62, 20)], fill=top); add("waist", "spine", lt, 8)
    if a.style == "skirt":
        sk = Part((-100, -25, 100, 120)); sk.poly([(-62, -15), (62, -15), (92, 105), (-92, 105)], fill=bottom)
        for x in (-40, 0, 40):
            sk.line([(x * 0.7, -5), (x * 1.3, 100)], fill=shade(bottom, 0.75), width=3)
        add("skirt", "skirt", sk, 13)
    else:
        hp = Part((-75, -25, 75, 55)); hp.poly([(-64, -15), (64, -15), (68, 45), (-68, 45)], fill=bottom); add("hips", "pelvis", hp, 9)

    # ---------------- near leg
    th = Part((-34, -34, 34, 184)); th.capsule(150, 27, bottom if a.style == "pants" else skin); add("thighN", "thighN", th, 10)
    sh = Part((-30, -30, 30, 180)); sh.capsule(150, 23, skin if a.style == "skirt" else bottom); add("shinN", "shinN", sh, 11)
    ft = Part((-30, -18, 62, 40)); ft.ellipse(14, 12, 42, 20, fill=(60, 45, 50, 255)); add("footN", "footN", ft, 12)

    # ---------------- torso (chest)
    to = Part((-90, -110, 90, 125))
    to.poly([(-72, -70), (72, -70), (64, 115), (-64, 115)], fill=top)
    to.poly([(-22, -75), (22, -75), (0, -30)], fill=(250, 250, 250, 255), outline=LINE, width=3)  # collar
    to.ellipse(0, -88, 26, 22, fill=skin)  # neck stub (overlaps head joint)
    add("torso", "chest", to, 14)
    if a.tie:
        tie = Part((-16, -10, 16, 95)); tie.poly([(-9, 0), (9, 0), (14, 70), (0, 88), (-14, 70)], fill=hexc(a.tie)); add("tie", "tie", tie, 15)

    # ---------------- head (bone head) with ears; face features are separate layers
    hd = Part((-235, -450, 245, 25))
    hd.ellipse(8, -215, 212, 205, fill=skin)
    add("head", "head", hd, 16)
    hf = Part((-245, -200, 245, 160))
    # bangs + sideburns, authored in head space then shifted into hairFront bone space (+260 y)
    H0 = [(-218, -120), (-214, -300), (-150, -392), (0, -434), (150, -394), (222, -302), (228, -120), (192, -150), (180, -250),
          (150, -262), (112, -302), (76, -252), (36, -296), (0, -250), (-40, -294), (-80, -254), (-122, -292), (-160, -252), (-186, -150)]
    if a.hair_style == "long":
        H0 = H0[:1] + [(-222, 20)] + H0[1:-1] + [(232, 30)][:0] + H0[-1:]
    hf.poly([(x, y + 260) for x, y in H0], fill=hair)
    hf.line([(-90, -360 + 260), (-30, -400 + 260)], fill=shade(hair, 1.35), width=10)
    hf.line([(60, -380 + 260), (110, -360 + 260)], fill=shade(hair, 1.25), width=7)
    add("hairFront", "hairFront", hf, 20)

    # ---------------- near arm (in front of torso)
    ua = Part((-24, -24, 24, 116)); ua.capsule(92, 19, top); add("upperArmN", "upperArmN", ua, 21)
    fa = Part((-21, -21, 21, 105)); fa.capsule(84, 17, top); add("foreArmN", "foreArmN", fa, 22)
    for v in ("relaxed", "fist", "open", "grip", "point", "phone", "hold"):
        hdn = Part((-34, -24, 40, 70))
        if v == "point":
            hdn.ellipse(0, 14, 19, 21, fill=skin)
            hdn.line([(6, 20), (8, 58)], fill=LINE, width=12); hdn.line([(6, 20), (8, 56)], fill=skin, width=7)
        elif v == "phone":
            hdn.poly([(-8, 0), (26, 0), (26, 58), (-8, 58)], fill=(35, 38, 52, 255)); hdn.poly([(-3, 5), (21, 5), (21, 50), (-3, 50)], fill=(170, 210, 255, 255), outline=None)
            hdn.ellipse(0, 22, 18, 20, fill=skin)
        else:
            hdn.ellipse(0, 14, 20 if v != "open" else 23, 24 if v != "fist" else 19, fill=skin)
            if v == "open":
                hdn.line([(-14, 8), (-24, -6)], fill=LINE, width=10); hdn.line([(-14, 8), (-23, -5)], fill=skin, width=5)
        add(f"handN-{v}", "handN", hdn, 23, "handN", "default" if v == "relaxed" else v)

    # ---------------- face layers (head-bone space)
    face = {"bone": "head", "eyes": {}, "brows": {}, "mouth": {}}
    EY = -205  # eye centre y in head space

    def eyes_img(name, kind):
        pt = Part((-80, EY - 40, 125, EY + 40))
        for cx, rx in ((70, 30), (-35, 24)):
            if kind == "open" or kind == "wide":
                ry = 36 if kind == "open" else 42
                pt.ellipse(cx, EY, rx, ry, fill=(255, 255, 255, 255), width=4)
                pt.line([(cx - rx - 2, EY - ry + 8), (cx + rx + 4, EY - ry + 2)], width=8)  # lash line
            elif kind == "half":
                pt.ellipse(cx, EY + 10, rx, 22, fill=(255, 255, 255, 255), width=4)
                pt.line([(cx - rx - 2, EY - 6), (cx + rx + 4, EY - 10)], width=9)
            elif kind == "closed":
                pt.line([(cx - rx, EY + 4), (cx, EY + 12), (cx + rx, EY + 2)], width=7)
            elif kind == "happy":
                pt.line([(cx - rx, EY + 10), (cx, EY - 6), (cx + rx, EY + 10)], width=7)
        info = pt.save(out / f"face-eyes-{name}.png")
        return {"src": f"face-eyes-{name}.png", "at": [-80, EY - 40], "size": info["size"]}

    for k in ("open", "wide", "half", "closed", "happy"):
        face["eyes"][k] = eyes_img(k, k)
    face["eyes"]["closed-soft"] = face["eyes"]["closed"]
    face["eyes"]["look-down"] = face["eyes"]["half"]
    # iris + mask (eye whites) for gaze
    ir = Part((-80, EY - 40, 125, EY + 40))
    for cx, rx in ((72, 18), (-33, 14)):
        ir.ellipse(cx, EY + 4, rx, 25, fill=shade(hexc(a.eye), 1.0), outline=None)
        ir.ellipse(cx, EY + 8, rx * 0.5, 13, fill=(25, 20, 30, 255), outline=None)
        ir.ellipse(cx - 6, EY - 6, 5, 6, fill=(255, 255, 255, 255), outline=None)
    iinfo = ir.save(out / "face-iris.png")
    mk = Part((-80, EY - 40, 125, EY + 40))
    for cx, rx in ((70, 30), (-35, 24)):
        mk.ellipse(cx, EY, rx - 3, 33, fill=(255, 255, 255, 255), outline=None)
    mk.save(out / "face-iris-mask.png")
    face["iris"] = {"src": "face-iris.png", "mask": "face-iris-mask.png", "at": [-80, EY - 40], "size": iinfo["size"], "range": [9, 6]}

    BY = -262
    for k, pts in {
        "neutral": [((40, BY), (98, BY - 6)), ((-58, BY - 2), (-12, BY - 4))],
        "raised": [((40, BY - 14), (98, BY - 22)), ((-58, BY - 16), (-12, BY - 20))],
        "angry": [((40, BY - 12), (98, BY + 4)), ((-58, BY + 4), (-12, BY - 10))],
        "sad": [((40, BY + 2), (98, BY - 14)), ((-58, BY - 14), (-12, BY + 2))],
        "worried": [((40, BY - 2), (98, BY - 16)), ((-58, BY - 16), (-12, BY - 2))],
        "skeptical": [((40, BY - 16), (98, BY - 10)), ((-58, BY + 2), (-12, BY))],
    }.items():
        pt = Part((-70, BY - 34, 110, BY + 20))
        for seg in pts:
            pt.line(list(seg), fill=shade(hair, 0.7), width=9)
        info = pt.save(out / f"face-brows-{k}.png")
        face["brows"][k] = {"src": f"face-brows-{k}.png", "at": [-70, BY - 34], "size": info["size"]}

    MX, MYc = 42, -100
    shapes = {
        "X": ("line", [(-14, 0), (14, 2)]),
        "MBP": ("line", [(-16, 2), (16, 2)]),
        "smile": ("line", [(-18, -4), (0, 6), (18, -4)]),
        "smirk": ("line", [(-14, 4), (6, 2), (18, -6)]),
        "frown": ("line", [(-16, 6), (0, -2), (16, 6)]),
        "pout": ("ell", (0, 2, 7, 6)),
        "A": ("ell", (0, 6, 15, 17)),
        "E": ("ell", (0, 4, 17, 9)),
        "I": ("ell", (0, 2, 16, 5)),
        "O": ("ell", (0, 5, 11, 13)),
        "U": ("ell", (0, 4, 7, 8)),
        "FV": ("ell", (0, 3, 14, 5)),
        "open-shock": ("ell", (0, 8, 14, 20)),
        "grit": ("rect", (-16, -5, 16, 7)),
    }
    for k, (kind, g) in shapes.items():
        pt = Part((MX - 40, MYc - 35, MX + 40, MYc + 40))
        if kind == "line":
            pt.line([(MX + x, MYc + y) for x, y in g], width=5)
        elif kind == "ell":
            cx, cy, rx, ry = g
            pt.ellipse(MX + cx, MYc + cy, rx, ry, fill=(150, 50, 60, 255), width=4)
            if ry > 8:
                pt.ellipse(MX + cx, MYc + cy + ry * 0.45, rx * 0.6, ry * 0.35, fill=(230, 120, 130, 255), outline=None)
        else:
            x0, y0, x1, y1 = g
            pt.poly([(MX + x0, MYc + y0), (MX + x1, MYc + y0), (MX + x1, MYc + y1), (MX + x0, MYc + y1)], fill=(255, 255, 255, 255), width=4)
        info = pt.save(out / f"face-mouth-{k}.png")
        face["mouth"][k] = {"src": f"face-mouth-{k}.png", "at": [MX - 40, MYc - 35], "size": info["size"]}
    bl = Part((-120, -170, 150, -110))
    for cx in (85, -55):
        bl.ellipse(cx, -140, 34, 14, fill=(255, 120, 140, 120), outline=None)
    binfo = bl.save(out / "face-blush.png")
    face["blush"] = {"src": "face-blush.png", "at": [-120, -170], "size": binfo["size"]}

    rig = {
        "id": a.id,
        "skeleton": "chibi-biped-v1",
        "height": 1000,
        "provenance": "tech-puppet (not production art)",
        "views": {"q-right": {"parts": parts, "face": face}},
    }
    (out / "rig.json").write_text(json.dumps(rig, indent=1))
    print(f"{a.id}: {len(parts)} parts, face layers {sum(len(face[k]) for k in ('eyes','brows','mouth'))} -> {out/'rig.json'}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out", type=Path)
    ap.add_argument("--id", required=True)
    ap.add_argument("--skin", default="#f6d9c6")
    ap.add_argument("--hair", default="#3b2a20")
    ap.add_argument("--eye", default="#5a4030")
    ap.add_argument("--top", default="#f2f2f2")
    ap.add_argument("--bottom", default="#2f3550")
    ap.add_argument("--tie", default=None)
    ap.add_argument("--style", choices=["skirt", "pants"], default="pants")
    ap.add_argument("--hair-style", dest="hair_style", choices=["short", "long", "bun"], default="short")
    args = ap.parse_args()
    build(args.out, args)
