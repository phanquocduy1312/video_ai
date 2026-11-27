#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_movie_plan.py — Sinh film.json (99 shot dien anh Film Kit 3.0), STORYBOARD.md,
SHOT-PLAN.md, ASSET-REGISTRY.json va YOUTUBE-METADATA.md dong bo tuyet doi voi
films/tong-tai-movie-01/subs/timeline.json (600.000s / 18,000 frames @ 30fps).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MOVIE = Path(__file__).resolve().parent
TL = json.loads((MOVIE / "subs" / "timeline.json").read_text(encoding="utf-8"))
FPS = int(TL["fps"])
TOTAL_SEC = float(TL["duration"])
LINES = TL["lines"]


def fmt_mmss(sec):
    m, s = divmod(max(0.0, sec), 60)
    return f"{int(m):02d}:{s:05.2f}"


def fmt_chap(sec):
    m, s = divmod(int(round(max(0.0, sec))), 60)
    return f"{m:02d}:{s:02d}"


# Tinh khoang thoi gian thuc te cua tung shot (khop 100% logic prepare.mjs)
runs = []
for l in LINES:
    if not runs or runs[-1]["id"] != l["scene"]:
        runs.append({"id": l["scene"], "lines": [l]})
    else:
        runs[-1]["lines"].append(l)

shot_timing = {}
for i, r in enumerate(runs):
    st = 0.0 if i == 0 else max(runs[i - 1]["lines"][-1]["end"], r["lines"][0]["start"] - 0.3)
    en = TOTAL_SEC if i == len(runs) - 1 else max(r["lines"][-1]["end"], runs[i + 1]["lines"][0]["start"] - 0.3)
    shot_timing[r["id"]] = {
        "index": i + 1,
        "start_sec": round(st, 3),
        "end_sec": round(en, 3),
        "dur": round(en - st, 3),
        "start_frame": int(round(st * FPS)),
        "end_frame": int(round(en * FPS)),
        "lines": r["lines"],
    }


def sc_base(loc, bg, shot, camera="push-in", lighting="morning-sun", atmo="dust", blur=2,
            fg=None, amb="room-van-phong", amb_vol=0.12, trans="none", trans_sec=0.45,
            vig=0.22, actors=None, props=None, sfx=None, cam_kfs=None, impacts=None,
            speed_lines=None, shakes=None, atmo_extra=None, safe_zone=True, note=""):
    d = {
        "shot": shot,
        "location": loc,
        "background": bg,
        "blur": blur,
        "camera": camera,
        "lighting": lighting,
        "atmosphere": atmo,
        "vignette": vig,
        "transition": trans,
        "ambience": {"name": amb, "volume": amb_vol},
        "actors": actors or [],
    }
    if trans != "none":
        d["transitionSeconds"] = trans_sec
    if fg:
        d["foreground"] = fg
        d["foregroundBlur"] = 3
        d["foregroundOpacity"] = 0.86
    if not safe_zone:
        d["safeZone"] = False
    if props:
        d["props"] = props
    if sfx:
        d["sfx"] = sfx
    if cam_kfs:
        d["cameraKeyframes"] = cam_kfs
    if impacts:
        d["impacts"] = impacts
    if speed_lines:
        d["speedLines"] = speed_lines
    if shakes:
        d["shakes"] = shakes
    if atmo_extra:
        d["atmosphereExtra"] = atmo_extra
    return d, note


def act(aid, pose, expr, x, y=0.98, size=0.72, facing="right", z=5, enter="none",
        blur=None, parallax=None, hidden=False, keyframes=None, actions=None):
    a = {"id": aid, "pose": pose, "expression": expr, "x": x, "y": y, "size": size, "facing": facing, "z": z, "enter": enter}
    if blur is not None:
        a["blur"] = blur
    if parallax is not None:
        a["parallax"] = parallax
    if hidden:
        a["hidden"] = True
    if keyframes:
        a["keyframes"] = keyframes
    if actions:
        a["actions"] = actions
    return a


BG_SANH = "library/backgrounds/sanh-tap-doan.png"
FG_SANH = "library/backgrounds/sanh-foreground.png"
BG_INSERT = "library/backgrounds/insert-sanh-blur.png"
BG_VP_NGAY = "library/backgrounds/van-phong-ngay.png"
BG_VP_GHE = "library/backgrounds/van-phong-ngay-ghe.png"
BG_WORK = "library/backgrounds/khu-lam-viec.png"
BG_HALL = "library/backgrounds/hanh-lang-thang-may.png"
BG_CAFE = "library/backgrounds/quan-ca-phe.png"
FG_CAFE = "library/backgrounds/quan-ca-phe-foreground.png"
BG_VP_DEM = "library/backgrounds/van-phong-dem.png"
BG_BOARD = "library/backgrounds/phong-hop.png"
BG_ROOF = "library/backgrounds/san-thuong.png"

# Dinh nghia chi tiet ca 99 shot theo dung 8 hoi & truc 180 do
SPECS = {}
NOTES = {}


def reg(sid, tup):
    SPECS[sid], NOTES[sid] = tup


# ==================== HOI 1: LY CA PHE MUOI TY (m01..m10) ====================
d01 = shot_timing["m01-hook-spill"]["dur"]
reg("m01-hook-spill", sc_base(
    "sanh-tap-doan", BG_INSERT, "insert", camera="static", lighting="morning-sun", atmo="dust", blur=0,
    amb="room-sanh", amb_vol=0.14, trans="none", vig=0.22, safe_zone=False,
    cam_kfs=[
        {"at": 0.0, "x": 0.48, "y": 0.50, "zoom": 1.0, "rotate": -2.0},
        {"at": 0.95, "x": 0.52, "y": 0.52, "zoom": 1.12, "rotate": 1.4, "ease": "expo-out"},
        {"at": round(d01 - 0.1, 2), "x": 0.54, "y": 0.53, "zoom": 1.2, "rotate": 2.1, "ease": "smooth"},
    ],
    speed_lines=[{"at": 0.12, "duration": 2.0, "style": "horizontal", "intensity": 0.7}],
    impacts=[{"at": 0.68, "frames": 2, "style": "flash"}],
    shakes=[{"at": 0.68, "strength": 1.2}],
    sfx=[{"name": "giay-bay", "at": 0.14, "volume": 0.62, "pan": 0.2}, {"name": "ca-phe-do", "at": 0.55, "volume": 0.85}],
    props=[
        {"id": "m01-hoso", "file": "library/props/ho-so-hop-dong.png", "z": 2, "keyframes": [
            {"at": 0.0, "x": 0.59, "y": 0.67, "size": 0.62, "rotate": -6, "opacity": 1},
            {"at": 0.95, "x": 0.61, "y": 0.71, "size": 0.64, "rotate": 4, "ease": "back-out"},
            {"at": round(d01 - 0.1, 2), "x": 0.60, "y": 0.69, "size": 0.64, "rotate": 2, "ease": "smooth"},
        ]},
        {"id": "m01-ly", "file": "library/props/ly-ca-phe.png", "z": 6, "motionBlur": True, "keyframes": [
            {"at": 0.0, "x": 0.18, "y": 0.26, "size": 0.44, "rotate": -10, "opacity": 0.96},
            {"at": 0.65, "x": 0.36, "y": 0.34, "size": 0.49, "rotate": 106, "opacity": 1, "ease": "expo-out"},
            {"at": round(d01 - 0.1, 2), "x": 0.45, "y": 0.43, "size": 0.47, "rotate": 132, "opacity": 1, "ease": "smooth"},
        ]},
        {"id": "m01-splash", "file": "library/props/vet-ca-phe-vang.png", "z": 8, "motionBlur": True, "keyframes": [
            {"at": 0.52, "x": 0.43, "y": 0.40, "size": 0.16, "scaleX": 0.35, "scaleY": 0.35, "rotate": -12, "opacity": 0},
            {"at": 1.0, "x": 0.54, "y": 0.56, "size": 0.66, "scaleX": 1.12, "scaleY": 1.06, "rotate": 12, "opacity": 1, "ease": "back-out"},
            {"at": round(d01 - 0.1, 2), "x": 0.58, "y": 0.61, "size": 0.72, "scaleX": 1.14, "scaleY": 1.05, "rotate": 18, "opacity": 0.98, "ease": "smooth"},
        ]},
        {"id": "m01-giay", "file": "library/props/giay-bay.png", "z": 12, "motionBlur": True, "keyframes": [
            {"at": 0.2, "x": 0.80, "y": 0.42, "size": 0.32, "rotate": -12, "opacity": 0, "blur": 1.2},
            {"at": 1.2, "x": 0.84, "y": 0.24, "size": 0.40, "rotate": 16, "opacity": 1.0, "blur": 1.4, "ease": "ease-out"},
            {"at": round(d01 - 0.1, 2), "x": 0.88, "y": 0.14, "size": 0.44, "rotate": 32, "opacity": 0.9, "blur": 2.0, "ease": "smooth"},
        ]},
    ],
    note="Cold-open hook 0.2s: ly cà phê nghiêng đổ thẳng xuống hợp đồng 10 tỷ."
))

d02 = shot_timing["m02-flashback-arrive"]["dur"]
reg("m02-flashback-arrive", sc_base(
    "sanh-tap-doan", BG_SANH, "establishing", camera="reveal-up", lighting="morning-sun", atmo="dust", blur=1,
    fg=FG_SANH, amb="room-sanh", amb_vol=0.15, trans="fade", trans_sec=0.45,
    sfx=[
        {"name": "chuyen-canh-nhe", "at": 0.0, "volume": 0.45},
        {"name": "cua-mo", "at": 0.35, "volume": 0.55, "pan": -0.5},
        {"name": "buoc-chan", "at": 1.2, "volume": 0.45, "pan": -0.5},
        {"name": "buoc-chan", "at": 1.8, "volume": 0.48, "pan": -0.35},
        {"name": "buoc-chan", "at": 2.4, "volume": 0.48, "pan": -0.2},
    ],
    actors=[
        act("ha-my", "di-bo-ca-phe", "binh-thuong", 0.14, 0.95, 0.64, "right", 5, keyframes=[
            {"at": 0.0, "x": 0.10, "y": 0.95, "pose": "di-bo-ca-phe"},
            {"at": 4.2, "x": 0.40, "y": 0.95, "pose": "di-bo-ca-phe", "ease": "linear"},
            {"at": 4.3, "x": 0.40, "y": 0.95, "pose": "dung", "expression": "vui"},
            {"at": round(d02 - 0.2, 2), "x": 0.42, "y": 0.95, "pose": "dung", "expression": "vui", "ease": "smooth"},
        ]),
    ],
    note="Hồi tưởng 10 phút trước: Hạ My bước vào sảnh Tập đoàn Trần Thị vui vẻ."
))

reg("m03-pov-walk-folder", sc_base(
    "sanh-tap-doan", BG_SANH, "pov", camera="push-in", lighting="morning-sun", atmo="dust", blur=3,
    fg=FG_SANH, amb="room-sanh", amb_vol=0.15, trans="none",
    sfx=[{"name": "buoc-chan", "at": 0.4, "volume": 0.5}, {"name": "lat-giay", "at": 1.1, "volume": 0.55}, {"name": "buoc-chan", "at": 1.8, "volume": 0.52}],
    props=[
        {"id": "m03-hoso-pov", "file": "library/props/ho-so-hop-dong.png", "z": 12, "keyframes": [
            {"at": 0.0, "x": 0.34, "y": 0.86, "size": 0.42, "rotate": -8, "opacity": 0.96},
            {"at": 2.6, "x": 0.36, "y": 0.82, "size": 0.45, "rotate": -4, "opacity": 0.98, "ease": "smooth"},
            {"at": 5.3, "x": 0.38, "y": 0.85, "size": 0.46, "rotate": -6, "opacity": 0.96, "ease": "smooth"},
        ]},
    ],
    actors=[
        act("minh-luan", "cam-ho-so", "binh-thuong", 0.68, 0.94, 0.56, "left", 4, keyframes=[
            {"at": 0.0, "x": 0.78, "y": 0.94, "size": 0.48},
            {"at": 5.3, "x": 0.58, "y": 0.96, "size": 0.72, "ease": "linear"},
        ]),
    ],
    note="Góc nhìn POV từ phía Hạ My vừa đi vừa xem hồ sơ, Minh Luân tiến gần từ phía trước."
))

reg("m04-walk-collision", sc_base(
    "sanh-tap-doan", BG_SANH, "wide", camera="track-right", lighting="morning-sun", atmo="dust", blur=2,
    fg=FG_SANH, amb="room-sanh", amb_vol=0.15, trans="none",
    impacts=[{"at": 2.35, "frames": 3, "style": "comic-burst"}],
    speed_lines=[{"at": 2.35, "duration": 0.75, "style": "radial", "intensity": 0.82}],
    shakes=[{"at": 2.35, "strength": "strong"}],
    sfx=[
        {"name": "buoc-chan", "at": 0.25, "volume": 0.5, "pan": -0.5},
        {"name": "buoc-chan", "at": 0.75, "volume": 0.52, "pan": -0.35},
        {"name": "buoc-chan", "at": 1.25, "volume": 0.55, "pan": -0.2},
        {"name": "buoc-chan", "at": 1.75, "volume": 0.58, "pan": -0.05},
        {"name": "va-cham", "at": 2.35, "volume": 0.88, "pan": 0.0},
        {"name": "giay-bay", "at": 2.45, "volume": 0.7, "pan": 0.1},
    ],
    props=[
        {"id": "m04-ly-vang", "file": "library/props/ly-ca-phe.png", "z": 10, "motionBlur": True,
         "attachTo": {"actor": "ha-my", "anchor": "hand-front", "offsetX": 0.05, "offsetY": -0.02, "from": 2.28, "to": 2.35},
         "keyframes": [
             {"at": 2.28, "x": 0.51, "y": 0.65, "size": 0.12, "rotate": 12, "opacity": 0},
             {"at": 2.36, "x": 0.525, "y": 0.62, "size": 0.15, "rotate": 38, "opacity": 1.0, "ease": "expo-out"},
             {"at": 2.8, "x": 0.585, "y": 0.54, "size": 0.16, "rotate": 108, "opacity": 1.0, "ease": "ease-out"},
             {"at": 3.45, "x": 0.61, "y": 0.66, "size": 0.15, "rotate": 142, "opacity": 0.0, "ease": "smooth"},
         ]},
        {"id": "m04-giay", "file": "library/props/giay-bay.png", "z": 12, "motionBlur": True, "keyframes": [
            {"at": 2.35, "x": 0.53, "y": 0.54, "size": 0.12, "rotate": -22, "opacity": 0},
            {"at": 2.65, "x": 0.52, "y": 0.22, "size": 0.25, "rotate": 12, "opacity": 0.92, "ease": "expo-out"},
            {"at": 4.0, "x": 0.5, "y": 0.06, "size": 0.27, "rotate": 34, "opacity": 0.0, "ease": "smooth"},
        ]},
    ],
    actors=[
        act("ha-my", "di-bo-ca-phe", "binh-thuong", 0.14, 0.95, 0.65, "right", 5, keyframes=[
            {"at": 0.0, "x": 0.14, "y": 0.95, "pose": "di-bo-ca-phe"},
            {"at": 2.34, "x": 0.495, "y": 0.95, "pose": "di-bo-ca-phe", "ease": "linear"},
            {"at": 2.36, "x": 0.485, "y": 0.95, "pose": "om-ho-so", "expression": "so"},
            {"at": 3.3, "x": 0.35, "y": 0.95, "pose": "om-ho-so", "expression": "so", "ease": "ease-out"},
        ], actions=[{"at": 2.35, "duration": 0.78, "kind": "stumble", "strength": 1.05}]),
        act("minh-luan", "cam-ho-so", "binh-thuong", 0.90, 0.95, 0.70, "left", 4, keyframes=[
            {"at": 0.0, "x": 0.90, "y": 0.95, "pose": "cam-ho-so"},
            {"at": 2.34, "x": 0.595, "y": 0.95, "pose": "cam-ho-so", "ease": "smooth"},
            {"at": 2.36, "x": 0.605, "y": 0.95, "pose": "dung", "expression": "ngac-nhien"},
            {"at": 3.35, "x": 0.69, "y": 0.95, "pose": "dung", "expression": "ngac-nhien", "ease": "ease-out"},
        ], actions=[{"at": 2.35, "duration": 0.65, "kind": "bump", "strength": 0.85}]),
    ],
    note="Va chạm vật lý vai chạm vai (0.495 vs 0.595), foot-locked walk cycle, ly cà phê bật khỏi tay."
))

d05 = shot_timing["m05-insert-spill"]["dur"]
reg("m05-insert-spill", sc_base(
    "sanh-tap-doan", BG_INSERT, "insert", camera="static", lighting="morning-sun", atmo="dust", blur=0,
    amb="room-sanh", amb_vol=0.14, trans="none", vig=0.22, safe_zone=False,
    cam_kfs=[
        {"at": 0.0, "x": 0.5, "y": 0.5, "zoom": 1.02, "rotate": -1.5},
        {"at": 0.85, "x": 0.53, "y": 0.52, "zoom": 1.15, "rotate": 1.8, "ease": "expo-out"},
        {"at": round(d05 - 0.1, 2), "x": 0.55, "y": 0.54, "zoom": 1.2, "rotate": 2.2, "ease": "smooth"},
    ],
    sfx=[{"name": "ca-phe-do", "at": 0.45, "volume": 0.86}],
    props=[
        {"id": "m05-hoso", "file": "library/props/ho-so-hop-dong.png", "z": 2, "keyframes": [
            {"at": 0.0, "x": 0.58, "y": 0.68, "size": 0.62, "rotate": -5, "opacity": 1},
            {"at": round(d05 - 0.1, 2), "x": 0.60, "y": 0.70, "size": 0.64, "rotate": 3, "ease": "smooth"},
        ]},
        {"id": "m05-ly", "file": "library/props/ly-ca-phe.png", "z": 6, "motionBlur": True, "keyframes": [
            {"at": 0.0, "x": 0.26, "y": 0.28, "size": 0.46, "rotate": 68, "opacity": 1},
            {"at": 0.75, "x": 0.40, "y": 0.36, "size": 0.48, "rotate": 122, "opacity": 1, "ease": "expo-out"},
            {"at": round(d05 - 0.1, 2), "x": 0.44, "y": 0.42, "size": 0.47, "rotate": 136, "opacity": 1, "ease": "smooth"},
        ]},
        {"id": "m05-splash", "file": "library/props/vet-ca-phe-vang.png", "z": 8, "motionBlur": True, "keyframes": [
            {"at": 0.35, "x": 0.45, "y": 0.44, "size": 0.2, "opacity": 0},
            {"at": 0.85, "x": 0.56, "y": 0.58, "size": 0.68, "rotate": 14, "opacity": 1, "ease": "back-out"},
            {"at": round(d05 - 0.1, 2), "x": 0.59, "y": 0.62, "size": 0.72, "rotate": 20, "opacity": 0.98, "ease": "smooth"},
        ]},
    ],
    note="Insert cận cảnh cà phê đổ thẳng xuống tập hợp đồng mười tỷ."
))

reg("m06-cu-ceo-angry", sc_base(
    "sanh-tap-doan", BG_SANH, "close-up", camera="dolly-zoom", lighting="cold-office", atmo="aura-cold", blur=6,
    amb="room-sanh", amb_vol=0.12, vig=0.32,
    actors=[act("minh-luan", "dung", "gian", 0.5, 1.56, 1.38, "left", 5)],
    note="Close-up Minh Luân tức giận nhìn tập hợp đồng."
))

reg("m07-ots-ha-my-sorry", sc_base(
    "sanh-tap-doan", BG_SANH, "ots", camera="handheld", lighting="morning-sun", atmo="dust", blur=3,
    amb="room-sanh", amb_vol=0.14,
    actors=[
        act("ha-my", "om-ho-so", "so", 0.34, 1.22, 0.96, "right", 5),
        act("minh-luan", "nhin-tu-sau", "binh-thuong", 0.84, 1.66, 1.55, "left", 20, blur=6, parallax=1.35),
    ],
    note="OTS qua vai mờ Minh Luân thấy Hạ My hoảng hốt xin lỗi."
))

reg("m08-reveal-ceo", sc_base(
    "sanh-tap-doan", BG_SANH, "reveal", camera="pull-out", lighting="dramatic-rim", atmo="dust", blur=2,
    fg=FG_SANH, amb="room-sanh", amb_vol=0.14, vig=0.28,
    actors=[
        act("ha-my", "om-ho-so", "so", 0.28, 0.95, 0.65, "right", 5),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.68, 0.95, 0.70, "left", 4),
    ],
    note="Reveal kéo lùi giới thiệu Tổng giám đốc Trần Minh Luân."
))

reg("m09-wipe-sleeve", sc_base(
    "sanh-tap-doan", BG_SANH, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=3,
    amb="room-sanh", amb_vol=0.14,
    props=[
        {"id": "m09-khan", "file": "library/props/khan-giay-lau.png", "z": 12,
         "attachTo": {"actor": "ha-my", "anchor": "hand-front", "offsetX": 0.08, "offsetY": -0.02, "from": 0.2, "to": 7.0},
         "keyframes": [
             {"at": 0.2, "x": 0.45, "y": 0.68, "size": 0.14, "rotate": -15, "opacity": 0.0},
             {"at": 0.6, "x": 0.48, "y": 0.66, "size": 0.16, "rotate": 12, "opacity": 1.0, "ease": "ease-out"},
             {"at": 3.6, "x": 0.54, "y": 0.64, "size": 0.17, "rotate": -18, "opacity": 1.0, "ease": "smooth"},
             {"at": 5.6, "x": 0.56, "y": 0.67, "size": 0.17, "rotate": 22, "opacity": 1.0, "ease": "smooth"},
             {"at": 7.0, "x": 0.52, "y": 0.70, "size": 0.15, "rotate": 8, "opacity": 0.0, "ease": "smooth"},
         ]},
    ],
    actors=[
        act("ha-my", "om-ho-so", "so", 0.34, 1.02, 0.74, "right", 5, keyframes=[
            {"at": 0.0, "x": 0.34, "y": 1.02},
            {"at": 2.2, "x": 0.44, "y": 1.02, "ease": "ease-out"},
            {"at": 5.5, "x": 0.46, "y": 1.02, "ease": "smooth"},
        ]),
        act("minh-luan", "dung", "ngac-nhien", 0.65, 1.02, 0.78, "left", 4, keyframes=[
            {"at": 0.0, "x": 0.65, "y": 1.02},
            {"at": 4.0, "x": 0.68, "y": 1.02, "expression": "gian", "ease": "ease-out"},
        ]),
    ],
    note="Hạ My cầm khăn giấy gắn tay lau áo sơ mi khiến vết cà phê càng loang rộng."
))

reg("m10-lobby-ultimatum", sc_base(
    "sanh-tap-doan", BG_SANH, "medium", camera="static", lighting="cold-office", atmo="dust", blur=2,
    fg=FG_SANH, amb="room-sanh", amb_vol=0.14, vig=0.26,
    actors=[
        act("ha-my", "om-ho-so", "phung-phiu", 0.30, 0.98, 0.70, "right", 5),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.67, 0.98, 0.74, "left", 4),
    ],
    note="Kết Hồi 1: Minh Luân lạnh lùng ra lệnh mang hồ sơ lên phòng ngay lập tức."
))

# ==================== HOI 2: AN PHAT CUA TONG TAI (m11..m21) ====================
reg("m11-office-enter", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "wide", camera="reveal-up", lighting="morning-sun", atmo="dust", blur=1,
    amb="room-van-phong", amb_vol=0.13, trans="fade", trans_sec=0.5,
    sfx=[{"name": "cua-mo", "at": 0.15, "volume": 0.58, "pan": -0.4}, {"name": "buoc-chan", "at": 0.85, "volume": 0.46, "pan": -0.3}],
    actors=[
        act("ha-my", "om-ho-so", "so", 0.20, 0.95, 0.64, "right", 5, enter="slide", keyframes=[
            {"at": 0.2, "x": 0.20, "y": 0.95}, {"at": 2.2, "x": 0.30, "y": 0.95, "ease": "ease-out"},
        ]),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.70, 0.95, 0.68, "left", 4),
    ],
    note="Mở Hồi 2: Hạ My bước vào phòng tổng giám đốc."
))

reg("m12-office-interrogate", sc_base(
    "van-phong-ngay", BG_VP_GHE, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "om-ho-so", "binh-thuong", 0.31, 1.0, 0.72, "right", 5),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.68, 1.0, 0.76, "left", 4),
    ],
    note="Minh Luân thẩm vấn lý lịch thực tập sinh của Hạ My."
))

reg("m13-office-penalty-cu", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "close-up", camera="dolly-zoom", lighting="cold-office", atmo="aura-cold", blur=5,
    amb="room-van-phong", amb_vol=0.12, vig=0.28,
    props=[{"id": "m13-hoso", "file": "library/props/ho-so-hop-dong.png", "z": 10, "keyframes": [
        {"at": 0.1, "x": 0.24, "y": 0.86, "size": 0.34, "rotate": -10, "opacity": 0},
        {"at": 0.65, "x": 0.24, "y": 0.74, "size": 0.38, "rotate": -4, "opacity": 1.0, "ease": "back-out"},
        {"at": 9.8, "x": 0.24, "y": 0.74, "size": 0.38, "rotate": -4, "opacity": 1.0},
    ]}],
    actors=[act("minh-luan", "khoanh-tay", "nhech-mep", 0.58, 1.48, 1.28, "left", 5)],
    note="Cận cảnh Minh Luân giao án phạt 50 trang hợp đồng trước giờ trưa."
))

reg("m14-office-pout", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "reaction", camera="handheld", lighting="morning-sun", atmo="dust", blur=4,
    amb="room-van-phong", amb_vol=0.12,
    actors=[act("ha-my", "om-ho-so", "phung-phiu", 0.5, 1.32, 1.12, "right", 5)],
    note="Reaction Hạ My phụng phịu đấu khẩu hài hước."
))

reg("m15-office-standoff", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "medium", camera="static", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "om-ho-so", "phung-phiu", 0.31, 1.0, 0.72, "right", 5),
        act("minh-luan", "khoanh-tay", "nhech-mep", 0.68, 1.0, 0.76, "left", 4),
    ],
    note="Hạ My nhận lời thách thức không chịu thua."
))

reg("m16-montage-typing", sc_base(
    "khu-lam-viec", BG_WORK, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.13, trans="fade", trans_sec=0.35,
    sfx=[{"name": "keo-ghe", "at": 0.1, "volume": 0.5}, {"name": "go-ban-phim", "at": 0.9, "volume": 0.6}],
    props=[{"id": "m16-laptop", "file": "library/props/laptop-hop-dong.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.60, "y": 0.74, "size": 0.34, "opacity": 1.0},
        {"at": 5.0, "x": 0.60, "y": 0.74, "size": 0.35, "opacity": 1.0},
    ]}],
    actors=[act("ha-my", "ngoi-lam-viec", "binh-thuong", 0.42, 0.96, 0.74, "right", 5)],
    note="Montage làm việc 1: Hạ My ngồi vào bàn gõ máy tính tập trung."
))

reg("m17-montage-clock-docs", sc_base(
    "khu-lam-viec", BG_WORK, "insert", camera="pan-right", lighting="morning-sun", atmo="dust", blur=4,
    amb="room-van-phong", amb_vol=0.12, safe_zone=False,
    sfx=[{"name": "dong-ho-tich-tac", "at": 0.1, "volume": 0.62, "pan": -0.3}, {"name": "go-ban-phim", "at": 1.2, "volume": 0.58, "pan": 0.2}, {"name": "lat-giay", "at": 3.0, "volume": 0.6}],
    props=[
        {"id": "m17-clock", "file": "library/props/dong-ho-van-phong.png", "z": 8, "keyframes": [
            {"at": 0.0, "x": 0.25, "y": 0.34, "size": 0.32, "rotate": -4, "opacity": 0.0},
            {"at": 0.45, "x": 0.27, "y": 0.34, "size": 0.34, "rotate": 0, "opacity": 1.0, "ease": "back-out"},
            {"at": 4.6, "x": 0.29, "y": 0.34, "size": 0.35, "rotate": 6, "opacity": 1.0},
        ]},
        {"id": "m17-laptop", "file": "library/props/laptop-hop-dong.png", "z": 10, "keyframes": [
            {"at": 0.0, "x": 0.65, "y": 0.62, "size": 0.46, "opacity": 1.0},
            {"at": 4.6, "x": 0.63, "y": 0.60, "size": 0.49, "opacity": 1.0, "ease": "smooth"},
        ]},
    ],
    note="Montage làm việc 2: Đồng hồ chạy, bàn phím, chồng tài liệu."
))

reg("m18-montage-tired-watch", sc_base(
    "khu-lam-viec", BG_WORK, "wide", camera="pull-out", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "ngoi-lam-viec", "binh-thuong", 0.34, 0.96, 0.68, "right", 6),
        act("minh-luan", "khoanh-tay", "tram-tu", 0.78, 0.90, 0.56, "left", 3, blur=2),
    ],
    note="Montage làm việc 3: Hạ My mệt mỏi, tổng tài lặng lẽ quan sát từ phía xa."
))

reg("m18b-ceo-silent-observe", sc_base(
    "khu-lam-viec", BG_WORK, "close-up", camera="push-in", lighting="morning-sun", atmo="dust", blur=5,
    amb="room-van-phong", amb_vol=0.11,
    actors=[act("minh-luan", "khoanh-tay", "tram-tu", 0.52, 1.48, 1.30, "left", 5)],
    note="Cận cảnh Minh Luân quan sát đầy đánh giá trước sự kiên trì của Hạ My."
))

reg("m19-insert-clause4-spot", sc_base(
    "khu-lam-viec", BG_WORK, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=3,
    amb="room-van-phong", amb_vol=0.12,
    props=[{"id": "m19-hoso", "file": "library/props/hop-dong-danh-dau.png", "z": 10, "keyframes": [
        {"at": 0.1, "x": 0.66, "y": 0.72, "size": 0.34, "rotate": -6, "opacity": 0},
        {"at": 0.6, "x": 0.64, "y": 0.68, "size": 0.38, "rotate": 0, "opacity": 1.0, "ease": "back-out"},
        {"at": 5.5, "x": 0.64, "y": 0.68, "size": 0.40, "rotate": 2, "opacity": 1.0},
    ]}],
    actors=[act("ha-my", "dung", "tram-tu", 0.34, 1.06, 0.80, "right", 5)],
    note="GIEO CHI TIẾT CAO TRÀO: Hạ My phát hiện ngày giao hàng & thanh toán lệch nhau ở Điều khoản 4."
))

reg("m20-flag-sticky-note", sc_base(
    "khu-lam-viec", BG_WORK, "insert", camera="push-in", lighting="morning-sun", atmo="dust", blur=5,
    amb="room-van-phong", amb_vol=0.11, safe_zone=False,
    props=[
        {"id": "m20-hoso", "file": "library/props/hop-dong-danh-dau.png", "z": 8, "keyframes": [
            {"at": 0.0, "x": 0.50, "y": 0.55, "size": 0.64, "rotate": -4, "opacity": 1.0},
            {"at": 5.5, "x": 0.50, "y": 0.53, "size": 0.70, "rotate": 2, "opacity": 1.0, "ease": "smooth"},
        ]},
        {"id": "m20-but", "file": "library/props/but-ky-hop-dong.png", "z": 10, "keyframes": [
            {"at": 0.4, "x": 0.70, "y": 0.44, "size": 0.24, "rotate": -25, "opacity": 0.0},
            {"at": 1.1, "x": 0.58, "y": 0.52, "size": 0.25, "rotate": -15, "opacity": 1.0, "ease": "ease-out"},
            {"at": 4.2, "x": 0.62, "y": 0.50, "size": 0.25, "rotate": -10, "opacity": 1.0, "ease": "smooth"},
        ]},
    ],
    note="Insert đánh dấu giấy nhớ và lưu bản dự thảo gốc làm bằng chứng về sau."
))

reg("m21-finish-work-breath", sc_base(
    "khu-lam-viec", BG_WORK, "medium", camera="pull-out", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12,
    actors=[act("ha-my", "dung", "vui", 0.5, 1.04, 0.78, "right", 5)],
    note="Hạ My hoàn thành sớm 15 phút, tươi tắn tự hào."
))

# ==================== HOI 3: TRUONG PHONG THAO VY (m22..m31) ====================
reg("m22-rival-entrance", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "wide", camera="pan-right", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12, trans="fade", trans_sec=0.45,
    sfx=[{"name": "cua-mo", "at": 0.05, "volume": 0.58, "pan": 0.55}, {"name": "buoc-chan", "at": 0.55, "volume": 0.48, "pan": 0.45}],
    actors=[
        act("ha-my", "dung", "binh-thuong", 0.22, 0.95, 0.64, "right", 4),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.52, 0.95, 0.68, "left", 3),
        act("thao-vy", "dung", "nhech-mep", 0.80, 0.95, 0.65, "left", 5, enter="slide"),
    ],
    note="Mở Hồi 3: Thảo Vy bước vào phòng tổng tài tìm cách đổ lỗi cho Hạ My."
))

reg("m23-rival-propose-fire", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "medium", camera="push-in", lighting="cold-office", atmo="dust", blur=3,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "dung", "gian", 0.25, 1.0, 0.70, "right", 4),
        act("thao-vy", "dung", "nhech-mep", 0.74, 1.0, 0.72, "left", 5),
    ],
    note="Thảo Vy mỉa mai đề nghị sa thải thực tập sinh."
))

reg("m23b-rival-pressure", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "close-up", camera="push-in", lighting="cold-office", atmo="dust", blur=5,
    amb="room-van-phong", amb_vol=0.12,
    actors=[act("thao-vy", "dung", "nhech-mep", 0.52, 1.48, 1.30, "left", 5)],
    note="Close-up Thảo Vy ép bằng lý do dự án trọng điểm 10 tỷ."
))

reg("m24-ha-my-rebut", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=3,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "dung", "gian", 0.30, 1.02, 0.74, "right", 5),
        act("minh-luan", "khoanh-tay", "tram-tu", 0.70, 1.0, 0.72, "left", 4),
    ],
    note="Hạ My phản bác bằng lý lẽ rõ ràng, Minh Luân lắng nghe chăm chú."
))

reg("m25-rival-snap", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "close-up", camera="handheld", lighting="cold-office", atmo="dust", blur=5,
    amb="room-van-phong", amb_vol=0.12,
    actors=[act("thao-vy", "dung", "gian", 0.52, 1.48, 1.30, "left", 5)],
    note="Thảo Vy nổi cáu quát Hạ My dám cãi cấp trên."
))

reg("m26-ceo-shutdown-cu", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "close-up", camera="dolly-zoom", lighting="dramatic-rim", atmo="aura-cold", blur=6,
    amb="room-van-phong", amb_vol=0.11, vig=0.32,
    actors=[act("minh-luan", "khoanh-tay", "lanh-lung", 0.5, 1.52, 1.34, "left", 5)],
    note="Minh Luân lạnh lùng ngắt lời Thảo Vy."
))

reg("m26b-ceo-assess", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "dung", "ngac-nhien", 0.28, 0.98, 0.70, "right", 4),
        act("minh-luan", "dung", "binh-thuong", 0.68, 0.98, 0.74, "left", 5),
    ],
    note="Minh Luân đánh giá cao bản lĩnh và tốc độ xử lý việc của Hạ My."
))

reg("m27-ceo-promote", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "reveal", camera="pull-out", lighting="dramatic-rim", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "dung", "ngac-nhien", 0.23, 0.95, 0.65, "right", 4),
        act("minh-luan", "khoanh-tay", "nhech-mep", 0.52, 0.95, 0.69, "left", 5),
        act("thao-vy", "dung", "ngac-nhien", 0.80, 0.95, 0.66, "left", 4),
    ],
    note="Bổ nhiệm bất ngờ: Lê Hạ My trở thành trợ lý riêng của tổng giám đốc."
))

reg("m28-rival-shock", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "reaction", camera="handheld", lighting="cold-office", atmo="dust", blur=4,
    amb="room-van-phong", amb_vol=0.12,
    actors=[act("thao-vy", "dung", "gian", 0.54, 1.36, 1.18, "left", 5)],
    note="Thảo Vy sững sờ tức tối trước quyết định của tổng tài."
))

reg("m29-rival-glare-folder", sc_base(
    "hanh-lang-thang-may", BG_HALL, "medium", camera="pan-right", lighting="cold-office", atmo="dust", blur=2,
    amb="room-hanh-lang", amb_vol=0.12, vig=0.28,
    sfx=[{"name": "buoc-chan", "at": 0.4, "volume": 0.48, "pan": 0.2}, {"name": "buoc-chan", "at": 1.1, "volume": 0.45, "pan": 0.45}],
    props=[{"id": "m29-hoso-focus", "file": "library/props/ho-so-hop-dong.png", "z": 8, "keyframes": [
        {"at": 0.0, "x": 0.26, "y": 0.76, "size": 0.28, "opacity": 0.95},
        {"at": 5.5, "x": 0.26, "y": 0.74, "size": 0.32, "opacity": 1.0, "ease": "smooth"},
    ]}],
    actors=[act("thao-vy", "dung", "nhech-mep", 0.66, 1.02, 0.76, "left", 5, keyframes=[
        {"at": 0.0, "x": 0.62, "y": 1.02, "facing": "right"},
        {"at": 2.4, "x": 0.72, "y": 1.02, "facing": "left", "ease": "smooth"},
    ])],
    note="GIEO ÂM MƯU: Thảo Vy rời phòng nhưng ngoái lại nhìn chằm chằm đầy toan tính vào tập hợp đồng."
))

reg("m30-assistant-shock", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "reaction", camera="push-in", lighting="morning-sun", atmo="dust", blur=4,
    amb="room-van-phong", amb_vol=0.12,
    actors=[act("ha-my", "dung", "ngac-nhien", 0.48, 1.28, 1.06, "right", 5)],
    note="Hạ My bất ngờ chưa hoàn hồn vì được thăng chức."
))

reg("m31-office-comic-banter", sc_base(
    "van-phong-ngay", BG_VP_NGAY, "medium", camera="static", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-van-phong", amb_vol=0.12,
    actors=[
        act("ha-my", "dung", "phung-phiu", 0.31, 1.0, 0.72, "right", 5),
        act("minh-luan", "khoanh-tay", "nhech-mep", 0.68, 1.0, 0.76, "left", 4),
    ],
    note="Kết Hồi 3 bằng màn đấu khẩu hài hước phạt gấp đôi & sai mua cà phê không đường."
))

# ==================== HOI 4: TONG TAI CUNG BIET CUOI (m32..m41) ====================
reg("m32-cafe-establish", sc_base(
    "quan-ca-phe", BG_CAFE, "establishing", camera="pan-right", lighting="golden-hour", atmo="petals", blur=1,
    fg=FG_CAFE, amb="room-ca-phe", amb_vol=0.16, trans="fade", trans_sec=0.5, vig=0.18,
    sfx=[{"name": "tieng-chuong-cua", "at": 0.25, "volume": 0.58, "pan": 0.35}],
    actors=[act("ha-my", "dung", "binh-thuong", 0.36, 0.96, 0.66, "right", 5, enter="fade")],
    note="Mở Hồi 4: Quán cà phê nắng trưa dịu đối diện công ty."
))

reg("m33-cafe-mutter", sc_base(
    "quan-ca-phe", BG_CAFE, "medium", camera="push-in", lighting="golden-hour", atmo="petals", blur=2,
    fg=FG_CAFE, amb="room-ca-phe", amb_vol=0.16,
    props=[{"id": "m33-cup", "file": "library/props/ly-ca-phe.png", "z": 10,
            "attachTo": {"actor": "ha-my", "anchor": "hand-front", "offsetX": 0.04, "offsetY": -0.02},
            "keyframes": [{"at": 0.0, "x": 0.45, "y": 0.68, "size": 0.16, "rotate": -4, "opacity": 1.0},
                          {"at": 4.2, "x": 0.45, "y": 0.68, "size": 0.16, "rotate": 4, "opacity": 1.0}]}],
    actors=[act("ha-my", "dung", "phung-phiu", 0.38, 1.0, 0.74, "right", 5)],
    note="Hạ My cầm ly cà phê lẩm bẩm nói xấu sếp là tảng băng di động."
))

reg("m34-cafe-ceo-reveal", sc_base(
    "quan-ca-phe", BG_CAFE, "reveal", camera="pull-out", lighting="golden-hour", atmo="petals", blur=2,
    fg=FG_CAFE, amb="room-ca-phe", amb_vol=0.16,
    props=[{"id": "m34-cup", "file": "library/props/ly-ca-phe.png", "z": 10,
            "attachTo": {"actor": "ha-my", "anchor": "hand-front", "offsetX": 0.04, "offsetY": -0.02},
            "keyframes": [{"at": 0.0, "x": 0.44, "y": 0.68, "size": 0.15, "opacity": 1.0}, {"at": 3.5, "x": 0.44, "y": 0.68, "size": 0.15, "opacity": 1.0}]}],
    actors=[
        act("ha-my", "dung", "phung-phiu", 0.32, 0.98, 0.70, "right", 5),
        act("minh-luan", "dung", "nhech-mep", 0.68, 0.98, 0.74, "left", 4, hidden=True, enter="slide"),
    ],
    note="Minh Luân bất ngờ xuất hiện sau lưng bắt quả tang."
))

reg("m35-cafe-panic", sc_base(
    "quan-ca-phe", BG_CAFE, "reaction", camera="handheld", lighting="golden-hour", atmo="dust", blur=4,
    amb="room-ca-phe", amb_vol=0.15,
    actors=[act("ha-my", "dung", "ngac-nhien", 0.46, 1.28, 1.08, "right", 5)],
    note="Hạ My giật nảy suýt đổ cà phê lần hai."
))

reg("m35b-cafe-comic-excuse", sc_base(
    "quan-ca-phe", BG_CAFE, "medium", camera="static", lighting="golden-hour", atmo="dust", blur=2,
    amb="room-ca-phe", amb_vol=0.15,
    actors=[
        act("ha-my", "om-ho-so", "so", 0.31, 1.0, 0.72, "right", 5),
        act("minh-luan", "khoanh-tay", "nhech-mep", 0.68, 1.0, 0.76, "left", 4),
    ],
    note="Hạ My chữa ngượng hài hước về tảng băng mùa hè mát mẻ."
))

reg("m36-cafe-contract-insert", sc_base(
    "quan-ca-phe", BG_CAFE, "medium", camera="push-in", lighting="golden-hour", atmo="dust", blur=3,
    amb="room-ca-phe", amb_vol=0.15,
    props=[{"id": "m36-hoso", "file": "library/props/hop-dong-danh-dau.png", "z": 12, "keyframes": [
        {"at": 0.15, "x": 0.50, "y": 0.86, "size": 0.26, "rotate": -6, "opacity": 0},
        {"at": 0.75, "x": 0.50, "y": 0.74, "size": 0.34, "rotate": 0, "opacity": 1.0, "ease": "back-out"},
        {"at": 10.5, "x": 0.50, "y": 0.74, "size": 0.34, "rotate": 2, "opacity": 1.0},
    ]}],
    actors=[
        act("ha-my", "dung", "vui", 0.26, 1.0, 0.72, "right", 5),
        act("minh-luan", "cam-ho-so", "binh-thuong", 0.74, 1.0, 0.76, "left", 4),
    ],
    note="Đạo cụ hợp đồng đánh dấu giấy nhớ: Minh Luân hỏi về lỗi Điều khoản 4."
))

reg("m37-cafe-praise-cu", sc_base(
    "quan-ca-phe", BG_CAFE, "close-up", camera="push-in", lighting="golden-hour", atmo="dust", blur=6,
    amb="room-ca-phe", amb_vol=0.14,
    actors=[act("minh-luan", "dung", "vui", 0.5, 1.54, 1.36, "left", 5)],
    note="Minh Luân khen Hạ My tinh mắt hơn cả phòng pháp chế (tiết chế, không lạm dụng lấp lánh)."
))

reg("m38-cafe-postpone-sign", sc_base(
    "quan-ca-phe", BG_CAFE, "medium", camera="static", lighting="golden-hour", atmo="dust", blur=2,
    amb="room-ca-phe", amb_vol=0.15,
    actors=[
        act("ha-my", "dung", "binh-thuong", 0.31, 1.0, 0.72, "right", 4),
        act("minh-luan", "dung", "binh-thuong", 0.68, 1.0, 0.76, "left", 5),
    ],
    note="Minh Luân thông báo dời ký hợp đồng sang sáng mai để xác minh điều khoản bất thường."
))

reg("m38b-cafe-natural-chat", sc_base(
    "quan-ca-phe", BG_CAFE, "ots", camera="push-in", lighting="golden-hour", atmo="dust", blur=3,
    amb="room-ca-phe", amb_vol=0.15,
    actors=[
        act("ha-my", "dung", "vui", 0.34, 1.20, 0.94, "right", 5),
        act("minh-luan", "nhin-tu-sau", "binh-thuong", 0.84, 1.66, 1.55, "left", 20, blur=6, parallax=1.35),
    ],
    note="Hạ My cười trêu tổng tài nhớ đừng trừ lương."
))

reg("m39-cafe-blush-cu", sc_base(
    "quan-ca-phe", BG_CAFE, "close-up", camera="handheld", lighting="golden-hour", atmo="dust", blur=6,
    amb="room-ca-phe", amb_vol=0.14, vig=0.18,
    actors=[act("ha-my", "dung", "do-mat", 0.5, 1.48, 1.30, "right", 5)],
    note="Close-up Hạ My đỏ mặt tự nhiên (không lạm dụng trái tim)."
))

reg("m40-cafe-smile-moment", sc_base(
    "quan-ca-phe", BG_CAFE, "close-up", camera="push-in", lighting="golden-hour", atmo="petals", blur=6,
    amb="room-ca-phe", amb_vol=0.14,
    actors=[act("minh-luan", "khoanh-tay", "vui", 0.5, 1.54, 1.36, "left", 5)],
    note="Khoảnh khắc ánh mắt và nụ cười nhẹ hiếm hoi của tổng tài."
))

reg("m41-cafe-departure", sc_base(
    "quan-ca-phe", BG_CAFE, "wide", camera="pan-right", lighting="golden-hour", atmo="petals", blur=2,
    fg=FG_CAFE, amb="room-ca-phe", amb_vol=0.16,
    sfx=[{"name": "buoc-chan", "at": 1.1, "volume": 0.45, "pan": 0.25}, {"name": "buoc-chan", "at": 1.7, "volume": 0.42, "pan": 0.45}, {"name": "tieng-chuong-cua", "at": 2.9, "volume": 0.52, "pan": 0.65}],
    props=[{"id": "m41-cup", "file": "library/props/ly-ca-phe.png", "z": 10,
            "attachTo": {"actor": "minh-luan", "anchor": "hand-front", "offsetX": 0.04, "offsetY": -0.02},
            "keyframes": [{"at": 0.0, "x": 0.65, "y": 0.68, "size": 0.15, "opacity": 1.0}, {"at": 4.2, "x": 0.98, "y": 0.68, "size": 0.15, "opacity": 0.0}]}],
    actors=[
        act("ha-my", "dung", "do-mat", 0.32, 0.95, 0.66, "right", 4),
        act("minh-luan", "dung", "vui", 0.64, 0.95, 0.70, "right", 5, keyframes=[
            {"at": 0.0, "x": 0.64, "y": 0.95, "facing": "left", "opacity": 1.0},
            {"at": 0.65, "x": 0.66, "y": 0.95, "facing": "right", "opacity": 1.0},
            {"at": 3.5, "x": 1.08, "y": 0.95, "facing": "right", "opacity": 0.0, "ease": "smooth"},
        ]),
    ],
    note="Minh Luân cầm ly cà phê rời quán, Hạ My đứng nhìn tim đập loạn nhịp."
))

# ==================== HOI 5: BI MAT TIEU THU (m42..m52) ====================
reg("m42-night-overtime", sc_base(
    "van-phong-dem", BG_VP_DEM, "establishing", camera="push-in", lighting="night-city", atmo="bokeh", blur=2,
    amb="room-dem", amb_vol=0.11, trans="fade", trans_sec=0.55, vig=0.26,
    sfx=[{"name": "lat-giay", "at": 2.1, "volume": 0.55}, {"name": "tieng-suyt", "at": 3.5, "volume": 0.7}],
    actors=[act("ha-my", "ngoi-lam-viec", "binh-thuong", 0.44, 0.98, 0.72, "right", 5, enter="fade")],
    note="Mở Hồi 5: 8 giờ tối tăng ca, Hạ My bị mép giấy cứa tay."
))

reg("m43-night-papercut", sc_base(
    "van-phong-dem", BG_VP_DEM, "close-up", camera="handheld", lighting="night-city", atmo="bokeh", blur=5,
    amb="room-dem", amb_vol=0.11,
    actors=[act("ha-my", "om-ho-so", "phung-phiu", 0.48, 1.38, 1.18, "right", 5)],
    note="Hạ My nhăn mặt xuýt xoa vừa rát tay vừa đói bụng."
))

reg("m44-night-tray-place", sc_base(
    "van-phong-dem", BG_VP_DEM, "medium", camera="push-in", lighting="night-city", atmo="bokeh", blur=3,
    amb="room-dem", amb_vol=0.11,
    sfx=[{"name": "dat-ly", "at": 1.1, "volume": 0.72, "pan": 0.05}],
    props=[{"id": "m44-tray", "file": "library/props/ca-cao-banh-dau.png", "z": 12, "keyframes": [
        {"at": 0.2, "x": 0.62, "y": 0.68, "size": 0.24, "rotate": -6, "opacity": 0.0},
        {"at": 1.1, "x": 0.50, "y": 0.78, "size": 0.30, "rotate": 0, "opacity": 1.0, "ease": "back-out"},
        {"at": 4.4, "x": 0.50, "y": 0.78, "size": 0.30, "rotate": 0, "opacity": 1.0},
    ]}],
    actors=[
        act("ha-my", "dung", "ngac-nhien", 0.28, 1.0, 0.72, "right", 5),
        act("minh-luan", "dung", "binh-thuong", 0.72, 1.0, 0.76, "left", 4, enter="slide"),
    ],
    note="Minh Luân bước vào đặt khay ca cao nóng & bánh dâu lên bàn."
))

reg("m45-night-tray-insert", sc_base(
    "van-phong-dem", BG_VP_DEM, "insert", camera="push-in", lighting="night-city", atmo="bokeh", blur=6,
    amb="room-dem", amb_vol=0.10, safe_zone=False,
    props=[{"id": "m45-tray-cu", "file": "library/props/ca-cao-banh-dau.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.50, "y": 0.54, "size": 0.66, "rotate": -2, "opacity": 1.0},
        {"at": 4.6, "x": 0.50, "y": 0.52, "size": 0.72, "rotate": 1, "opacity": 1.0, "ease": "smooth"},
    ]}],
    note="Insert cận cảnh ly ca cao nóng, bánh kem dâu tây và miếng băng cá nhân hồng."
))

reg("m46-night-blush-ceo", sc_base(
    "van-phong-dem", BG_VP_DEM, "medium", camera="push-in", lighting="night-city", atmo="bokeh", blur=3,
    amb="room-dem", amb_vol=0.11,
    props=[{"id": "m46-tray", "file": "library/props/ca-cao-banh-dau.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.50, "y": 0.85, "size": 0.22, "opacity": 0.95},
        {"at": 10.2, "x": 0.50, "y": 0.85, "size": 0.22, "opacity": 0.95},
    ]}],
    actors=[
        act("ha-my", "dung", "vui", 0.30, 1.02, 0.74, "right", 5),
        act("minh-luan", "khoanh-tay", "do-mat", 0.69, 1.02, 0.78, "left", 4),
    ],
    note="Cảnh chăm sóc đáng yêu, Minh Luân đỏ mặt né tránh."
))

reg("m47-night-warmth", sc_base(
    "van-phong-dem", BG_VP_DEM, "ots", camera="push-in", lighting="night-city", atmo="bokeh", blur=4,
    amb="room-dem", amb_vol=0.11,
    sfx=[{"name": "cua-bat-tung", "at": 8.65, "volume": 0.9, "pan": 0.45}],
    shakes=[{"at": 8.65, "strength": "strong"}],
    actors=[
        act("ha-my", "dung", "vui", 0.34, 1.20, 0.94, "right", 5),
        act("minh-luan", "nhin-tu-sau", "binh-thuong", 0.84, 1.66, 1.55, "left", 20, blur=6, parallax=1.35),
    ],
    note="Khoảnh khắc dịu dàng bị cắt ngang bởi tiếng cửa bật tung."
))

reg("m48-night-burst-reveal", sc_base(
    "van-phong-dem", BG_VP_DEM, "wide", camera="handheld", lighting="dramatic-rim", atmo="aura-dark", blur=2,
    amb="room-dem", amb_vol=0.11, vig=0.34,
    impacts=[{"at": 0.05, "frames": 2, "style": "flash"}],
    actors=[
        act("ha-my", "dung", "ngac-nhien", 0.22, 0.95, 0.65, "right", 4),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.50, 0.95, 0.69, "left", 3),
        act("thao-vy", "dung", "nhech-mep", 0.80, 0.95, 0.66, "left", 5, enter="slide"),
    ],
    note="Thảo Vy xông cửa vạch trần Hạ My là con gái chủ tịch Tập đoàn Lê Thị."
))

reg("m49-ceo-calm-truth", sc_base(
    "van-phong-dem", BG_VP_DEM, "close-up", camera="dolly-zoom", lighting="spotlight", atmo="bokeh", blur=5,
    amb="room-dem", amb_vol=0.10, vig=0.30,
    actors=[act("minh-luan", "khoanh-tay", "lanh-lung", 0.5, 1.52, 1.34, "left", 5)],
    note="Minh Luân bình tĩnh nói đã biết thân phận Hạ My và hé lộ lời hứa hôn."
))

reg("m50-ha-my-stunned", sc_base(
    "van-phong-dem", BG_VP_DEM, "reaction", camera="push-in", lighting="night-city", atmo="bokeh", blur=5,
    amb="room-dem", amb_vol=0.10,
    actors=[act("ha-my", "dung", "ngac-nhien", 0.48, 1.40, 1.22, "right", 5)],
    note="Hạ My sửng sốt trước tin lời hứa hôn."
))

reg("m50b-rival-disbelief", sc_base(
    "van-phong-dem", BG_VP_DEM, "reaction", camera="push-in", lighting="cold-office", atmo="bokeh", blur=5,
    amb="room-dem", amb_vol=0.10,
    actors=[act("thao-vy", "dung", "ngac-nhien", 0.52, 1.40, 1.22, "left", 5)],
    note="Thảo Vy cũng chết lặng vì kế hoạch phá bĩnh phản tác dụng."
))

reg("m51-legal-phone-alert", sc_base(
    "van-phong-dem", BG_VP_DEM, "insert", camera="push-in", lighting="cold-office", atmo="aura-dark", blur=5,
    amb="room-dem", amb_vol=0.10, safe_zone=False,
    props=[{"id": "m51-phone", "file": "library/props/dien-thoai-thong-bao.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.50, "y": 0.54, "size": 0.52, "rotate": -4, "opacity": 1.0},
        {"at": 0.35, "x": 0.51, "y": 0.54, "size": 0.54, "rotate": 4, "opacity": 1.0},
        {"at": 0.70, "x": 0.49, "y": 0.54, "size": 0.54, "rotate": -4, "opacity": 1.0},
        {"at": 4.8, "x": 0.50, "y": 0.53, "size": 0.56, "rotate": 0, "opacity": 1.0, "ease": "smooth"},
    ]}],
    note="Chuyển tông sang căng thẳng: Điện thoại pháp chế báo khẩn."
))

reg("m52-tamper-shock", sc_base(
    "van-phong-dem", BG_VP_DEM, "close-up", camera="dolly-zoom", lighting="dramatic-rim", atmo="aura-cold", blur=5,
    amb="room-dem", amb_vol=0.10, vig=0.34,
    actors=[act("minh-luan", "dung", "gian", 0.5, 1.54, 1.36, "left", 5)],
    note="Cao trào Hồi 5: Phát hiện bản hợp đồng mười tỷ vừa bị sửa trái phép!"
))

# ==================== HOI 6: AM MUU PHIA SAU HOP DONG (m53..m63) ====================
reg("m53-rival-accuse-tamper", sc_base(
    "van-phong-dem", BG_VP_DEM, "medium", camera="push-in", lighting="dramatic-rim", atmo="aura-dark", blur=3,
    amb="room-dem", amb_vol=0.11,
    actors=[
        act("ha-my", "dung", "ngac-nhien", 0.28, 1.0, 0.72, "right", 4),
        act("thao-vy", "dung", "gian", 0.72, 1.0, 0.74, "left", 5),
    ],
    note="Mở Hồi 6: Thảo Vy lập tức đổ tội Hạ My sửa sai và đánh cắp tài liệu."
))

reg("m54-ha-my-cornered", sc_base(
    "van-phong-dem", BG_VP_DEM, "close-up", camera="handheld", lighting="cold-office", atmo="bokeh", blur=5,
    amb="room-dem", amb_vol=0.10,
    actors=[act("ha-my", "dung", "ngac-nhien", 0.48, 1.38, 1.20, "right", 5)],
    note="Hạ My bị đặt vào thế khó xử nhưng vẫn kiên định thanh minh."
))

reg("m55-ceo-fair-judge", sc_base(
    "van-phong-dem", BG_VP_DEM, "wide", camera="push-in", lighting="cold-office", atmo="bokeh", blur=2,
    amb="room-dem", amb_vol=0.11,
    actors=[
        act("ha-my", "dung", "tram-tu", 0.23, 0.95, 0.65, "right", 4),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.51, 0.95, 0.69, "left", 5),
        act("thao-vy", "dung", "lo-lang", 0.79, 0.95, 0.66, "left", 4),
    ],
    note="Minh Luân công tâm không kết luận vội, lệnh pháp chế khóa tệp gốc kiểm tra log."
))

reg("m56-ha-my-recall-clue", sc_base(
    "van-phong-dem", BG_VP_DEM, "close-up", camera="push-in", lighting="spotlight", atmo="bokeh", blur=5,
    amb="room-dem", amb_vol=0.10,
    actors=[act("ha-my", "dung", "tram-tu", 0.48, 1.44, 1.26, "right", 5)],
    note="Hạ My nhớ lại bản dự thảo đánh dấu giấy nhớ sáng nay."
))

reg("m57-inv-montage-docs", sc_base(
    "khu-lam-viec", BG_WORK, "medium", camera="track-right", lighting="night-city", atmo="dust", blur=2,
    amb="room-dem", amb_vol=0.11, trans="fade", trans_sec=0.35,
    props=[{"id": "m57-hoso", "file": "library/props/hop-dong-danh-dau.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.66, "y": 0.72, "size": 0.36, "rotate": -6, "opacity": 1.0},
        {"at": 5.5, "x": 0.62, "y": 0.68, "size": 0.40, "rotate": 2, "opacity": 1.0, "ease": "smooth"},
    ]}],
    actors=[act("ha-my", "ngoi-lam-viec", "binh-thuong", 0.36, 0.98, 0.74, "right", 5)],
    note="Montage điều tra 1: Lật đối chiếu xấp bản thảo sáng nay."
))

reg("m57b-inv-mismatch-detail", sc_base(
    "khu-lam-viec", BG_WORK, "insert", camera="push-in", lighting="cold-office", atmo="dust", blur=5,
    amb="room-dem", amb_vol=0.10, safe_zone=False,
    props=[
        {"id": "m57b-orig", "file": "library/props/hop-dong-danh-dau.png", "z": 8, "keyframes": [
            {"at": 0.0, "x": 0.32, "y": 0.56, "size": 0.52, "rotate": -6, "opacity": 1.0},
            {"at": 6.5, "x": 0.34, "y": 0.54, "size": 0.55, "rotate": -4, "opacity": 1.0},
        ]},
        {"id": "m57b-alt", "file": "library/props/ho-so-hop-dong.png", "z": 9, "keyframes": [
            {"at": 0.0, "x": 0.68, "y": 0.56, "size": 0.52, "rotate": 6, "opacity": 1.0},
            {"at": 6.5, "x": 0.66, "y": 0.54, "size": 0.55, "rotate": 4, "opacity": 1.0},
        ]},
    ],
    note="Montage điều tra 2: Cận cảnh đặt song song hai bản điều khoản không khớp."
))

reg("m58-inv-montage-screen", sc_base(
    "khu-lam-viec", BG_WORK, "insert", camera="push-in", lighting="night-city", atmo="dust", blur=5,
    amb="room-dem", amb_vol=0.10, safe_zone=False,
    sfx=[{"name": "go-ban-phim", "at": 0.1, "volume": 0.5}],
    props=[{"id": "m58-laptop", "file": "library/props/laptop-hop-dong.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.50, "y": 0.55, "size": 0.68, "opacity": 1.0},
        {"at": 6.0, "x": 0.50, "y": 0.52, "size": 0.76, "opacity": 1.0, "ease": "smooth"},
    ]}],
    note="Montage điều tra 3: Màn hình máy tính hiện lịch sử chỉnh sửa 12:20 trưa."
))

reg("m59-inv-montage-clock", sc_base(
    "khu-lam-viec", BG_WORK, "insert", camera="static", lighting="night-city", atmo="dust", blur=5,
    amb="room-dem", amb_vol=0.10, safe_zone=False,
    sfx=[{"name": "dong-ho-tich-tac", "at": 0.1, "volume": 0.68}],
    props=[{"id": "m59-clock", "file": "library/props/dong-ho-van-phong.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.50, "y": 0.50, "size": 0.52, "rotate": 0, "opacity": 1.0},
        {"at": 5.5, "x": 0.50, "y": 0.50, "size": 0.58, "rotate": 4, "opacity": 1.0, "ease": "smooth"},
    ]}],
    note="Montage điều tra 4: Đồng hồ đêm gõ nhịp, khớp bằng chứng ngoại phạm lúc 12:20 ở quán cà phê."
))

reg("m60-inv-minh-luan-listen", sc_base(
    "van-phong-dem", BG_VP_DEM, "medium", camera="push-in", lighting="night-city", atmo="bokeh", blur=3,
    amb="room-dem", amb_vol=0.11,
    actors=[
        act("ha-my", "dung", "tram-tu", 0.31, 1.0, 0.72, "right", 4),
        act("minh-luan", "dung", "tram-tu", 0.68, 1.0, 0.76, "left", 5),
    ],
    note="Minh Luân lắng nghe & nhận báo cáo quyền truy cập từ pháp chế."
))

reg("m61-inv-rival-nervous", sc_base(
    "hanh-lang-thang-may", BG_HALL, "medium", camera="handheld", lighting="night-city", atmo="aura-dark", blur=3,
    amb="room-hanh-lang", amb_vol=0.11, vig=0.32,
    props=[{"id": "m61-phone", "file": "library/props/dien-thoai-thong-bao.png", "z": 10,
            "attachTo": {"actor": "thao-vy", "anchor": "hand-front", "offsetX": 0.03, "offsetY": -0.02},
            "keyframes": [{"at": 0.0, "x": 0.56, "y": 0.68, "size": 0.14, "opacity": 1.0}, {"at": 5.5, "x": 0.56, "y": 0.68, "size": 0.14, "opacity": 1.0}]}],
    actors=[act("thao-vy", "dung", "lo-lang", 0.54, 1.06, 0.80, "left", 5)],
    note="Ngoài hành lang tối đèn, Thảo Vy lo lắng siết chặt điện thoại."
))

reg("m61b-inv-rival-whisper", sc_base(
    "hanh-lang-thang-may", BG_HALL, "close-up", camera="push-in", lighting="night-city", atmo="aura-dark", blur=5,
    amb="room-hanh-lang", amb_vol=0.10,
    actors=[act("thao-vy", "dung", "lo-lang", 0.52, 1.48, 1.30, "left", 5)],
    note="Thảo Vy tự trấn an đầy chột dạ về mã quản trị phòng hành chính."
))

reg("m62-inv-ha-my-think", sc_base(
    "khu-lam-viec", BG_WORK, "close-up", camera="push-in", lighting="night-city", atmo="dust", blur=5,
    amb="room-dem", amb_vol=0.10,
    actors=[act("ha-my", "dung", "tram-tu", 0.48, 1.44, 1.26, "right", 5)],
    note="Hạ My xâu chuỗi dấu giờ ký nhận và lịch sử in ấn."
))

reg("m63-inv-aha-resolve", sc_base(
    "khu-lam-viec", BG_WORK, "close-up", camera="dolly-zoom", lighting="spotlight", atmo="dust", blur=5,
    amb="room-dem", amb_vol=0.10,
    actors=[act("ha-my", "dung", "vui", 0.5, 1.46, 1.28, "right", 5)],
    note="Kết Hồi 6: 'Tôi biết phải tìm bằng chứng ở đâu rồi.'"
))

# ==================== HOI 7: LAT NGUOC TINH THE (m64..m76) ====================
reg("m64-boardroom-establish", sc_base(
    "phong-hop", BG_BOARD, "establishing", camera="reveal-up", lighting="morning-sun", atmo="dust", blur=1,
    amb="room-phong-hop", amb_vol=0.12, trans="fade", trans_sec=0.55,
    sfx=[{"name": "keo-ghe", "at": 0.9, "volume": 0.45, "pan": -0.3}],
    actors=[
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.52, 0.94, 0.64, "left", 4),
        act("thao-vy", "dung", "nhech-mep", 0.78, 0.95, 0.65, "left", 5),
    ],
    note="Mở Hồi 7: Phòng họp điều hành sáng hôm sau, không khí căng thẳng."
))

reg("m65-boardroom-rival-attack", sc_base(
    "phong-hop", BG_BOARD, "medium", camera="push-in", lighting="cold-office", atmo="dust", blur=3,
    amb="room-phong-hop", amb_vol=0.11,
    actors=[
        act("minh-luan", "khoanh-tay", "tram-tu", 0.34, 0.98, 0.70, "right", 4),
        act("thao-vy", "dung", "nhech-mep", 0.68, 1.0, 0.74, "left", 5),
    ],
    note="Thảo Vy tiếp tục đổ lỗi và đề nghị đình chỉ Hạ My trước giờ ký kết."
))

reg("m66-boardroom-ha-my-enter", sc_base(
    "phong-hop", BG_BOARD, "wide", camera="pan-left", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-phong-hop", amb_vol=0.11,
    sfx=[{"name": "buoc-chan", "at": 0.8, "volume": 0.48, "pan": -0.45}, {"name": "buoc-chan", "at": 1.4, "volume": 0.48, "pan": -0.3}],
    actors=[
        act("ha-my", "om-ho-so", "binh-thuong", 0.22, 0.95, 0.66, "right", 5, enter="slide"),
        act("minh-luan", "khoanh-tay", "binh-thuong", 0.52, 0.95, 0.68, "left", 4),
        act("thao-vy", "dung", "nhech-mep", 0.80, 0.95, 0.66, "left", 4),
    ],
    note="Hạ My bình tĩnh bước vào phòng họp đặt 2 tập hồ sơ đối chiếu lên bàn."
))

reg("m67-boardroom-ev1-draft", sc_base(
    "phong-hop", BG_BOARD, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=3,
    amb="room-phong-hop", amb_vol=0.11,
    props=[{"id": "m67-orig", "file": "library/props/hop-dong-danh-dau.png", "z": 10, "keyframes": [
        {"at": 0.2, "x": 0.66, "y": 0.74, "size": 0.32, "opacity": 0.0},
        {"at": 0.8, "x": 0.64, "y": 0.70, "size": 0.36, "opacity": 1.0, "ease": "back-out"},
        {"at": 7.5, "x": 0.64, "y": 0.70, "size": 0.36, "opacity": 1.0},
    ]}],
    actors=[act("ha-my", "dung", "binh-thuong", 0.34, 1.04, 0.78, "right", 5)],
    note="Bằng chứng 1: Bản dự thảo gốc bàn giao 11:45 sáng hôm qua."
))

reg("m68-boardroom-ev2-altered", sc_base(
    "phong-hop", BG_BOARD, "insert", camera="push-in", lighting="cold-office", atmo="dust", blur=5,
    amb="room-phong-hop", amb_vol=0.10, safe_zone=False,
    props=[{"id": "m68-laptop", "file": "library/props/laptop-hop-dong.png", "z": 10, "keyframes": [
        {"at": 0.0, "x": 0.50, "y": 0.54, "size": 0.66, "opacity": 1.0},
        {"at": 5.4, "x": 0.50, "y": 0.52, "size": 0.74, "opacity": 1.0, "ease": "smooth"},
    ]}],
    note="Bằng chứng 2: Bản bị chỉnh sửa trái phép đổi tài khoản trung gian & hạ điều khoản phạt."
))

reg("m69-boardroom-ev3-time", sc_base(
    "phong-hop", BG_BOARD, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=3,
    amb="room-phong-hop", amb_vol=0.11,
    actors=[
        act("ha-my", "dung", "vui", 0.30, 1.0, 0.74, "right", 5),
        act("minh-luan", "khoanh-tay", "binh-thuong", 0.70, 1.0, 0.74, "left", 4),
    ],
    note="Bằng chứng 3: Mốc 12:20 trưa Hạ My đang ở quán cà phê cùng chính Tổng giám đốc."
))

reg("m69b-boardroom-receipt-proof", sc_base(
    "phong-hop", BG_BOARD, "close-up", camera="push-in", lighting="morning-sun", atmo="dust", blur=5,
    amb="room-phong-hop", amb_vol=0.11,
    actors=[act("ha-my", "dung", "binh-thuong", 0.48, 1.42, 1.22, "right", 5)],
    note="Hạ My chốt bằng chứng hóa đơn quán cà phê & camera sảnh."
))

reg("m70-boardroom-rival-panic", sc_base(
    "phong-hop", BG_BOARD, "reaction", camera="handheld", lighting="cold-office", atmo="dust", blur=5,
    amb="room-phong-hop", amb_vol=0.11,
    actors=[act("thao-vy", "dung", "lo-lang", 0.52, 1.42, 1.24, "left", 5)],
    note="Thảo Vy luống cuống chối cãi đầy sơ hở."
))

reg("m71-boardroom-ev4-legal", sc_base(
    "phong-hop", BG_BOARD, "close-up", camera="dolly-zoom", lighting="dramatic-rim", atmo="aura-cold", blur=6,
    amb="room-phong-hop", amb_vol=0.10, vig=0.32,
    actors=[act("minh-luan", "khoanh-tay", "lanh-lung", 0.5, 1.52, 1.34, "left", 5)],
    note="Bằng chứng 4: Minh Luân công bố xác minh niêm phong từ Pháp chế thuộc tài khoản Đỗ Thảo Vy."
))

reg("m72-boardroom-truth-exposed", sc_base(
    "phong-hop", BG_BOARD, "wide", camera="pull-out", lighting="dramatic-rim", atmo="dust", blur=2,
    amb="room-phong-hop", amb_vol=0.11,
    actors=[
        act("ha-my", "dung", "binh-thuong", 0.22, 0.95, 0.65, "right", 4),
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.50, 0.95, 0.69, "left", 5),
        act("thao-vy", "dung", "lo-lang", 0.80, 0.95, 0.66, "left", 4),
    ],
    note="Sự thật sáng tỏ hoàn toàn giữa phòng họp."
))

reg("m73-boardroom-rival-defeat", sc_base(
    "phong-hop", BG_BOARD, "close-up", camera="handheld", lighting="cold-office", atmo="dust", blur=5,
    amb="room-phong-hop", amb_vol=0.10,
    actors=[act("thao-vy", "dung", "ngac-nhien", 0.52, 1.44, 1.24, "left", 5)],
    note="Thảo Vy sụp đổ lỡ miệng thừa nhận điều chỉnh cho đối tác quen."
))

reg("m74-boardroom-ceo-verdict", sc_base(
    "phong-hop", BG_BOARD, "medium", camera="static", lighting="cold-office", atmo="dust", blur=2,
    amb="room-phong-hop", amb_vol=0.11,
    actors=[
        act("minh-luan", "khoanh-tay", "lanh-lung", 0.44, 1.0, 0.76, "right", 5),
        act("thao-vy", "dung", "ngac-nhien", 0.78, 1.0, 0.70, "left", 4),
    ],
    note="Minh Luân chuyển vụ việc sang thanh tra và pháp chế xử lý nội bộ."
))

reg("m75-boardroom-recognition", sc_base(
    "phong-hop", BG_BOARD, "medium", camera="push-in", lighting="morning-sun", atmo="dust", blur=2,
    amb="room-phong-hop", amb_vol=0.12,
    actors=[
        act("ha-my", "dung", "vui", 0.30, 1.0, 0.74, "right", 5),
        act("minh-luan", "dung", "vui", 0.68, 1.0, 0.76, "left", 4),
    ],
    note="Minh Luân công nhận đóng góp của Hạ My trước toàn thể cuộc họp."
))

reg("m75b-boardroom-ha-my-proud", sc_base(
    "phong-hop", BG_BOARD, "close-up", camera="push-in", lighting="morning-sun", atmo="dust", blur=5,
    amb="room-phong-hop", amb_vol=0.12,
    actors=[act("ha-my", "dung", "vui", 0.48, 1.44, 1.24, "right", 5)],
    note="Hạ My mỉm cười tự hào vì đứng vững bằng năng lực thật sự."
))

reg("m76-boardroom-signing", sc_base(
    "phong-hop", BG_BOARD, "insert", camera="push-in", lighting="morning-sun", atmo="dust", blur=5,
    amb="room-phong-hop", amb_vol=0.12, safe_zone=False,
    props=[
        {"id": "m76-hoso", "file": "library/props/ho-so-hop-dong.png", "z": 8, "keyframes": [
            {"at": 0.0, "x": 0.48, "y": 0.56, "size": 0.62, "rotate": -3, "opacity": 1.0},
            {"at": 6.2, "x": 0.48, "y": 0.54, "size": 0.68, "rotate": 0, "opacity": 1.0, "ease": "smooth"},
        ]},
        {"id": "m76-but", "file": "library/props/but-ky-hop-dong.png", "z": 10, "keyframes": [
            {"at": 0.3, "x": 0.66, "y": 0.48, "size": 0.28, "rotate": -20, "opacity": 0.0},
            {"at": 0.9, "x": 0.56, "y": 0.56, "size": 0.28, "rotate": -12, "opacity": 1.0, "ease": "ease-out"},
            {"at": 2.4, "x": 0.62, "y": 0.54, "size": 0.28, "rotate": -5, "opacity": 1.0, "ease": "smooth"},
            {"at": 6.2, "x": 0.66, "y": 0.50, "size": 0.28, "rotate": 0, "opacity": 0.95},
        ]},
    ],
    note="Hợp đồng mười tỷ được ký kết thành công giữa tràng pháo tay nhẹ nhõm."
))

# ==================== HOI 8: BAN HON UOC BI MAT (m77..m88) ====================
reg("m77-rooftop-establish", sc_base(
    "san-thuong", BG_ROOF, "establishing", camera="reveal-up", lighting="golden-hour", atmo="petals", blur=1,
    amb="room-san-thuong", amb_vol=0.15, trans="fade", trans_sec=0.65, vig=0.16,
    sfx=[{"name": "buoc-chan", "at": 4.2, "volume": 0.42, "pan": 0.45}, {"name": "buoc-chan", "at": 4.8, "volume": 0.45, "pan": 0.3}],
    actors=[
        act("ha-my", "dung", "tram-tu", 0.34, 0.96, 0.68, "right", 4, enter="fade"),
        act("minh-luan", "dung", "binh-thuong", 0.72, 0.96, 0.72, "left", 5, enter="slide"),
    ],
    note="Mở Hồi 8: Sân thượng nắng chiều vàng ấm sau cơn sóng gió."
))

reg("m78-rooftop-ask-fiance", sc_base(
    "san-thuong", BG_ROOF, "medium", camera="push-in", lighting="golden-hour", atmo="petals", blur=2,
    amb="room-san-thuong", amb_vol=0.15,
    actors=[
        act("ha-my", "dung", "tram-tu", 0.32, 1.0, 0.74, "right", 5),
        act("minh-luan", "dung", "binh-thuong", 0.68, 1.0, 0.76, "left", 4),
    ],
    note="Hạ My hỏi thẳng Minh Luân về lời hứa hôn."
))

reg("m79-rooftop-ceo-admit", sc_base(
    "san-thuong", BG_ROOF, "ots", camera="push-in", lighting="golden-hour", atmo="petals", blur=3,
    amb="room-san-thuong", amb_vol=0.14,
    actors=[
        act("minh-luan", "dung", "binh-thuong", 0.66, 1.20, 0.96, "left", 5),
        act("ha-my", "dung", "tram-tu", 0.18, 1.62, 1.48, "right", 20, blur=6, parallax=1.35),
    ],
    note="Minh Luân thẳng thắn thừa nhận mong muốn của hai gia đình."
))

reg("m79b-rooftop-ceo-honest", sc_base(
    "san-thuong", BG_ROOF, "close-up", camera="push-in", lighting="golden-hour", atmo="petals", blur=5,
    amb="room-san-thuong", amb_vol=0.14,
    actors=[act("minh-luan", "dung", "vui", 0.52, 1.48, 1.32, "left", 5)],
    note="Minh Luân chân thành bày tỏ anh giữ cô lại vì khâm phục chính con người cô."
))

reg("m80-rooftop-ha-my-stance", sc_base(
    "san-thuong", BG_ROOF, "close-up", camera="push-in", lighting="golden-hour", atmo="petals", blur=5,
    amb="room-san-thuong", amb_vol=0.14,
    actors=[act("ha-my", "dung", "binh-thuong", 0.48, 1.44, 1.24, "right", 5)],
    note="Hạ My bày tỏ lập trường độc lập: không cưới vì sự sắp đặt."
))

reg("m81-rooftop-ceo-smile-cu", sc_base(
    "san-thuong", BG_ROOF, "extreme-close-up", camera="push-in", lighting="golden-hour", atmo="bokeh", blur=6,
    amb="room-san-thuong", amb_vol=0.13, safe_zone=False,
    actors=[act("minh-luan", "dung", "vui", 0.5, 1.72, 1.56, "left", 5)],
    note="Khoảng nghỉ tinh tế: ánh mắt tổng tài dịu hẳn dưới nắng chiều."
))

reg("m82-rooftop-confess", sc_base(
    "san-thuong", BG_ROOF, "medium", camera="push-in", lighting="golden-hour", atmo="petals", blur=2,
    amb="room-san-thuong", amb_vol=0.14,
    actors=[
        act("ha-my", "dung", "do-mat", 0.32, 1.0, 0.74, "right", 4),
        act("minh-luan", "dung", "vui", 0.66, 1.0, 0.76, "left", 5),
    ],
    note="Minh Luân mỉm cười: 'Được. Vậy tôi có thể bắt đầu theo đuổi cô từ hôm nay không?'"
))

reg("m83-rooftop-ha-my-blush", sc_base(
    "san-thuong", BG_ROOF, "close-up", camera="handheld", lighting="golden-hour", atmo="petals", blur=5,
    amb="room-san-thuong", amb_vol=0.14,
    actors=[act("ha-my", "dung", "do-mat", 0.48, 1.46, 1.26, "right", 5)],
    note="Hạ My đỏ mặt cố bình tĩnh: 'Trước hết, anh phải trả tiền tăng ca cho tôi đã!'"
))

reg("m84-rooftop-laugh", sc_base(
    "san-thuong", BG_ROOF, "wide", camera="pull-out", lighting="golden-hour", atmo="petals", blur=2,
    amb="room-san-thuong", amb_vol=0.15,
    actors=[
        act("ha-my", "dung", "vui", 0.34, 0.96, 0.70, "right", 5),
        act("minh-luan", "dung", "vui", 0.64, 0.96, 0.74, "left", 4),
    ],
    note="Hai người bật cười rạng rỡ giữa nắng chiều."
))

reg("m85-rooftop-coffee-handoff", sc_base(
    "san-thuong", BG_ROOF, "medium", camera="push-in", lighting="golden-hour", atmo="petals", blur=3,
    amb="room-san-thuong", amb_vol=0.14,
    props=[{"id": "m85-cup-handoff", "file": "library/props/ly-ca-phe.png", "z": 12,
            "attachTo": {"actor": "minh-luan", "anchor": "hand-front", "offsetX": 0.04, "offsetY": -0.02, "from": 0.0, "to": 1.6},
            "keyframes": [
                {"at": 0.0, "x": 0.56, "y": 0.68, "size": 0.16, "rotate": 0, "opacity": 1.0},
                {"at": 1.65, "x": 0.54, "y": 0.68, "size": 0.16, "rotate": -3, "opacity": 1.0},
                {"at": 2.9, "x": 0.44, "y": 0.68, "size": 0.16, "rotate": 3, "opacity": 1.0, "ease": "smooth"},
                {"at": 4.6, "x": 0.43, "y": 0.68, "size": 0.16, "rotate": 0, "opacity": 1.0},
            ]}],
    actors=[
        act("ha-my", "dung", "vui", 0.34, 1.0, 0.74, "right", 5),
        act("minh-luan", "dung", "vui", 0.62, 1.0, 0.76, "left", 4),
    ],
    note="Tương tác vật lý trao–nhận ly cà phê mới giữa Minh Luân và Hạ My."
))

reg("m86-rooftop-joke", sc_base(
    "san-thuong", BG_ROOF, "close-up", camera="push-in", lighting="golden-hour", atmo="petals", blur=5,
    amb="room-san-thuong", amb_vol=0.14,
    props=[{"id": "m86-cup", "file": "library/props/ly-ca-phe.png", "z": 10,
            "attachTo": {"actor": "ha-my", "anchor": "hand-front", "offsetX": 0.03, "offsetY": -0.02},
            "keyframes": [{"at": 0.0, "x": 0.56, "y": 0.80, "size": 0.22, "opacity": 1.0}, {"at": 2.2, "x": 0.56, "y": 0.80, "size": 0.22, "opacity": 1.0}]}],
    actors=[act("ha-my", "dung", "vui", 0.46, 1.44, 1.24, "right", 5)],
    note="Hạ My đùa: 'Ly này không đáng mười tỷ đấy chứ?'"
))

reg("m87-rooftop-priceless", sc_base(
    "san-thuong", BG_ROOF, "medium", camera="push-in", lighting="golden-hour", atmo="petals", blur=2,
    amb="room-san-thuong", amb_vol=0.14,
    props=[{"id": "m87-cup", "file": "library/props/ly-ca-phe.png", "z": 10,
            "attachTo": {"actor": "ha-my", "anchor": "hand-front", "offsetX": 0.04, "offsetY": -0.02},
            "keyframes": [{"at": 0.0, "x": 0.43, "y": 0.68, "size": 0.16, "opacity": 1.0}, {"at": 3.5, "x": 0.43, "y": 0.68, "size": 0.16, "opacity": 1.0}]}],
    actors=[
        act("ha-my", "dung", "do-mat", 0.35, 1.0, 0.74, "right", 4),
        act("minh-luan", "dung", "vui", 0.63, 1.0, 0.76, "left", 5),
    ],
    note="Minh Luân đáp: 'Không. Nhưng người đang cầm nó thì vô giá.'"
))

d88 = shot_timing["m88-ending-sunset"]["dur"]
reg("m88-ending-sunset", sc_base(
    "san-thuong", BG_ROOF, "wide", camera="pull-out", lighting="golden-hour", atmo="petals", atmo_extra=["bokeh"], blur=1,
    amb="room-san-thuong", amb_vol=0.15, vig=0.20,
    props=[{"id": "m88-cup", "file": "library/props/ly-ca-phe.png", "z": 10,
            "attachTo": {"actor": "ha-my", "anchor": "hand-front", "offsetX": 0.04, "offsetY": -0.02},
            "keyframes": [{"at": 0.0, "x": 0.44, "y": 0.69, "size": 0.15, "opacity": 1.0}, {"at": round(d88 - 0.1, 2), "x": 0.44, "y": 0.69, "size": 0.15, "opacity": 1.0}]}],
    actors=[
        act("ha-my", "dung", "vui", 0.37, 0.96, 0.68, "right", 5),
        act("minh-luan", "dung", "vui", 0.61, 0.96, 0.72, "left", 4),
    ],
    note="Kết phim ấm áp trọn vẹn giữa nắng hoàng hôn sân thượng với dư âm lắng đọng trước fade-out (600.000s / 18,000 frames)."
))

# Kiem tra 100% shot trong timeline da duoc dinh nghia
missing = [r["id"] for r in runs if r["id"] not in SPECS]
assert not missing, f"Thieu dinh nghia shot trong build_movie_plan.py: {missing}"

# 1. Ghi film.json hoan chinh
film_json = {
    "id": "tong-tai-movie-01",
    "title": "Trợ Lý Bất Đắc Dĩ Của Tổng Tài — Ly Cà Phê Mười Tỷ Và Bản Hôn Ước Bí Mật",
    "format": {"width": 1920, "height": 1080, "fps": 30},
    "captions": {"mode": "none"},
    "music": {"file": "library/music/score-tong-tai-movie-01-cc0.wav", "volume": 0.14, "duck": 0.35},
    "library": {"effects": "library/effects-tong-tai", "sfx": "library/sfx"},
    "cast": {
        "ha-my": "characters/ha-my",
        "minh-luan": "characters/minh-luan",
        "thao-vy": "characters/thao-vy",
    },
    "actingProfiles": {
        "ha-my": "heiress-lively",
        "minh-luan": "ceo-calm",
        "thao-vy": "rival-sharp",
    },
    "defaults": {"camera": "push-in", "blur": 2, "transition": "none", "vignette": 0.22, "lighting": "morning-sun"},
    "scenes": {r["id"]: SPECS[r["id"]] for r in runs},
}
(MOVIE / "film.json").write_text(json.dumps(film_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# 2. Ghi STORYBOARD.md day du cac truong Muc 9
sb = [
    "# CINEMATIC STORYBOARD — TRỢ LÝ BẤT ĐẮC DĨ CỦA TỔNG TÀI (10 PHÚT — 99 SHOTS)",
    "",
    f"- **Tổng thời lượng:** `600,000s` (`18.000 frames @ 30fps`) | **Tổng số shot:** `{len(runs)}` | **Tổng số dòng thoại:** `{len(LINES)}`",
    "- **Quy tắc liên kết:** Giữ chặt trục 180° theo `location`, diễn xuất theo `actingProfiles`, đạo cụ gắn tay `attachTo`, không đối thoại tĩnh kéo dài.",
    "",
    "| # | Shot ID | Frames | Thời lượng | Bối cảnh (`location`) | Cỡ cảnh / Camera | Nhân vật & Biểu cảm | Đạo cụ / Ánh sáng / SFX | Chuyển cảnh & Ghi chú đạo diễn |",
    "|---:|---|---|---:|---|---|---|---|---|",
]
for r in runs:
    sid = r["id"]
    tm = shot_timing[sid]
    sc = SPECS[sid]
    act_str = ", ".join(f"{a['id']}({a['pose']}/{a['expression']})" for a in sc["actors"]) or "*(Insert/Không nhân vật)*"
    prop_str = ", ".join(p["id"] for p in sc.get("props", [])) or "—"
    sfx_str = ", ".join(s["name"] for s in sc.get("sfx", [])) or "—"
    cam_str = f"{sc['shot']} / {sc['camera']}" + (" + KFs" if sc.get("cameraKeyframes") else "")
    sb.append(
        f"| {tm['index']:02d} | `{sid}` | `{tm['start_frame']}–{tm['end_frame']}` | {tm['dur']:.2f}s | "
        f"`{sc['location']}` (`{Path(sc['background']).name}`) | {cam_str} | {act_str} | "
        f"Prop: {prop_str} · Light: `{sc['lighting']}` · SFX: {sfx_str} | `{sc['transition']}` · {NOTES[sid]} |"
    )
(MOVIE / "STORYBOARD.md").write_text("\n".join(sb) + "\n", encoding="utf-8")

# 3. Ghi SHOT-PLAN.md theo 8 hoi
act_defs = [
    ("Hồi 1 — Ly Cà Phê Mười Tỷ", 1, 10),
    ("Hồi 2 — Án Phạt Của Tổng Tài", 11, 21),
    ("Hồi 3 — Trưởng Phòng Thảo Vy", 22, 31),
    ("Hồi 4 — Tổng Tài Cũng Biết Cười", 32, 41),
    ("Hồi 5 — Bí Mật Tiểu Thư", 42, 52),
    ("Hồi 6 — Âm Mưu Phía Sau Hợp Đồng", 53, 63),
    ("Hồi 7 — Lật Ngược Tình Thế", 64, 76),
    ("Hồi 8 — Bản Hôn Ước Bí Mật", 77, 88),
]
sp = [
    "# SHOT PLAN 8 HỒI — `tong-tai-movie-01` (`600,000s` / `18.000 frames`)",
    "",
    "| Hồi | Mốc thời gian | Thời lượng | Số shot | Số dòng |",
    "|---|---|---:|---:|---:|",
]
chap_lines = []
for name, a0, a1 in act_defs:
    aruns = [r for r in runs if a0 <= int(r["id"][1:3]) <= a1]
    t0 = shot_timing[aruns[0]["id"]]["start_sec"]
    t1 = shot_timing[aruns[-1]["id"]]["end_sec"]
    n_ln = sum(len(r["lines"]) for r in aruns)
    sp.append(f"| **{name}** | `{fmt_mmss(t0)} – {fmt_mmss(t1)}` | {t1 - t0:.2f}s | {len(aruns)} | {n_ln} |")
    chap_lines.append(f"{fmt_chap(t0)} {name}")
(MOVIE / "SHOT-PLAN.md").write_text("\n".join(sp) + "\n", encoding="utf-8")

# 4. Ghi YOUTUBE-METADATA.md voi Chapters chinh xac theo timeline 600s
yt = f"""# YOUTUBE METADATA — TRỢ LÝ BẤT ĐẮC DĨ CỦA TỔNG TÀI (BẢN PHIM HOÀN CHỈNH 10 PHÚT)

## 1. Tiêu đề chính (Đề xuất đăng YouTube)
`Ngày Đầu Đi Làm, Tiểu Thư Giấu Thân Phận Đổ Cà Phê Lên Hợp Đồng 10 Tỷ Của Tổng Tài | Hoạt Hình Chibi Ngôn Tình`

## 2. Tiêu đề thay thế
`Trợ Lý Bất Đắc Dĩ Của Tổng Tài — Ly Cà Phê Mười Tỷ Và Bản Hôn Ước Bí Mật [Phim Hoạt Hình Chibi Full 10 Phút]`

## 3. Mô tả video (Description)
```text
Giấu thân phận tiểu thư Tập đoàn Lê Thị để tự xin làm thực tập sinh, Lê Hạ My nào ngờ ngay tám giờ sáng ngày đầu đi làm đã đâm sầm vào Tổng giám đốc Trần Minh Luân và làm đổ nguyên ly cà phê lên bản hợp đồng mười tỷ!

Từ án phạt gõ lại 50 trang hợp đồng trước giờ trưa, cú thăng chức trợ lý riêng khiến Trưởng phòng Đỗ Thảo Vy ghen tức, cho tới buổi tăng ca đêm với ly ca cao nóng và miếng băng cá nhân nhỏ xíu — Hạ My cứ tưởng mọi chuyện đã yên bình. Nào ngờ cánh cửa bật tung, thân phận tiểu thư cùng lời hứa hôn năm xưa bị phơi bày đúng lúc hợp đồng mười tỷ bị chỉnh sửa trái phép!

Liệu Lê Hạ My có kịp tìm ra bằng chứng minh oan trước phòng họp điều hành và lựa chọn tương lai theo cách của riêng mình?

📌 Phân đoạn (Chapters):
{chr(10).join(chap_lines)}

🔔 Đăng ký kênh và bật chuông thông báo để đón xem thêm nhiều bộ phim hoạt hình chibi ngôn tình trọn vẹn mới nhất!
💬 Bạn thích khoảnh khắc nào nhất của Hạ My và Tổng giám đốc Trần Minh Luân trong phim? Hãy bình luận bên dưới nhé!

#HoạtHìnhChibi #NgônTìnhTổngTài #TrợLýBấtĐắcDĩ #ChibiAnime #PhimHoạtHìnhNgônTình #TổngTàiTiểuThư #LyCàPhêMườiTỷ
```

## 4. Bình luận ghim (Pinned Comment)
> Câu nói nào khiến bạn "lụi tim" nhất trong phim: màn lật ngược tình thế ở phòng họp hay câu chốt *"Không. Nhưng người đang cầm nó thì vô giá"* trên sân thượng? 😂💛 Bình luận cho kênh biết nhé!

## 5. Bộ từ khóa (Tags)
`hoạt hình chibi, ngôn tình tổng tài, tổng tài tiểu thư, trợ lý bất đắc dĩ của tổng tài, ly cà phê mười tỷ, bản hôn ước bí mật, phim hoạt hình ngôn tình 10 phút, chibi anime ngôn tình, drama công sở, hoạt hình vietsub`
"""
(MOVIE / "YOUTUBE-METADATA.md").write_text(yt, encoding="utf-8")

# 5. Ghi ASSET-REGISTRY.json thong minh: liet ke 100% asset dang dung, chia ro DA CO vs CAN SINH
needed_bgs = sorted({SPECS[r["id"]]["background"] for r in runs if SPECS[r["id"]].get("background")})
needed_fgs = sorted({SPECS[r["id"]]["foreground"] for r in runs if SPECS[r["id"]].get("foreground")})
needed_props = sorted({p["file"] for r in runs for p in SPECS[r["id"]].get("props", [])})
needed_sfx = sorted({s["name"] for r in runs for s in SPECS[r["id"]].get("sfx", [])} |
                    {s["name"] for l in LINES for s in l.get("sfx", [])} |
                    {SPECS[r["id"]]["ambience"]["name"] for r in runs if SPECS[r["id"]].get("ambience")})

reg_data = {
    "schema": "film-kit-asset-registry/3.0",
    "film_id": "tong-tai-movie-01",
    "duration_sec": TOTAL_SEC,
    "total_frames": int(TL["duration_frames"]),
    "total_shots": len(runs),
    "backgrounds": [{"file": f, "exists": (ROOT / f).exists()} for f in needed_bgs + needed_fgs],
    "props": [{"file": f, "exists": (ROOT / f).exists()} for f in needed_props],
    "sfx_and_ambience": [{"name": n, "exists": (ROOT / "library/sfx" / f"{n}.wav").exists()} for n in needed_sfx],
    "music": {"file": "library/music/score-tong-tai-movie-01-cc0.wav", "license": "CC0 original felt-piano composition", "exists": (ROOT / "library/music/score-tong-tai-movie-01-cc0.wav").exists()},
    "required_new_ai_assets": [
        {"kind": "background", "target": "library/backgrounds/raw/khu-lam-viec.jpg", "ref": "library/backgrounds/van-phong-ngay.png"},
        {"kind": "background", "target": "library/backgrounds/raw/hanh-lang-thang-may.jpg", "ref": "library/backgrounds/sanh-tap-doan.png"},
        {"kind": "background", "target": "library/backgrounds/raw/phong-hop.jpg", "ref": "library/backgrounds/van-phong-ngay.png"},
        {"kind": "background", "target": "library/backgrounds/raw/san-thuong.jpg", "ref": "library/backgrounds/van-phong-ngay.png"},
        {"kind": "prop", "target": "library/props/raw/dong-ho-van-phong.jpg", "ref": "library/props/ly-ca-phe.png"},
        {"kind": "prop", "target": "library/props/raw/laptop-hop-dong.jpg", "ref": "library/props/ho-so-hop-dong.png"},
        {"kind": "prop", "target": "library/props/raw/dien-thoai-thong-bao.jpg", "ref": "library/props/ly-ca-phe.png"},
        {"kind": "prop", "target": "library/props/raw/but-ky-hop-dong.jpg", "ref": "library/props/ho-so-hop-dong.png"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__vui.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__vui__mo-mieng.jpg", "ref": "characters/ha-my/raw/dung__vui.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__do-mat.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__do-mat__mo-mieng.jpg", "ref": "characters/ha-my/raw/dung__do-mat.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__ngac-nhien.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__gian.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__phung-phiu.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__tram-tu.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/ngoi-lam-viec__binh-thuong.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/ha-my/raw/dung__binh-thuong__nham-mat.jpg", "ref": "characters/ha-my/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/khoanh-tay__nhech-mep.jpg", "ref": "characters/minh-luan/raw/khoanh-tay__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/khoanh-tay__nhech-mep__mo-mieng.jpg", "ref": "characters/minh-luan/raw/khoanh-tay__nhech-mep.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/khoanh-tay__vui.jpg", "ref": "characters/minh-luan/raw/khoanh-tay__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/khoanh-tay__do-mat.jpg", "ref": "characters/minh-luan/raw/khoanh-tay__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/khoanh-tay__tram-tu.jpg", "ref": "characters/minh-luan/raw/khoanh-tay__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/dung__nhech-mep.jpg", "ref": "characters/minh-luan/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/dung__vui.jpg", "ref": "characters/minh-luan/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/minh-luan/raw/dung__tram-tu.jpg", "ref": "characters/minh-luan/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/thao-vy/raw/dung__nhech-mep.jpg", "ref": "characters/thao-vy/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/thao-vy/raw/dung__nhech-mep__mo-mieng.jpg", "ref": "characters/thao-vy/raw/dung__nhech-mep.jpg"},
        {"kind": "character", "target": "characters/thao-vy/raw/dung__gian.jpg", "ref": "characters/thao-vy/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/thao-vy/raw/dung__lo-lang.jpg", "ref": "characters/thao-vy/raw/dung__binh-thuong.jpg"},
        {"kind": "character", "target": "characters/thao-vy/raw/dung__ngac-nhien.jpg", "ref": "characters/thao-vy/raw/dung__binh-thuong.jpg"},
        {"kind": "thumbnail", "target": "films/tong-tai-movie-01/out/thumbnail-clean.png", "ref": "characters/ha-my + characters/minh-luan + characters/thao-vy + library/backgrounds/sanh-tap-doan.png"}
    ]
}
(MOVIE / "ASSET-REGISTRY.json").write_text(json.dumps(reg_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"OK build_movie_plan.py: {len(runs)} shots -> film.json, STORYBOARD.md, SHOT-PLAN.md, YOUTUBE-METADATA.md, ASSET-REGISTRY.json")

