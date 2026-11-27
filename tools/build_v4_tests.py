#!/usr/bin/env python3
"""Build film.json for the three Film Kit 4.0 comparison tests from tong-tai-movie-01's original scene
definitions. Content, lines, voice and timing are identical to the 3.0 film (sliced by tools/slice_film.py);
only staging/animation changes. Every change is listed in CHANGES so the comparison is auditable.
"""
import copy, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = json.loads((ROOT / "films/tong-tai-movie-01/film.json").read_text())
HEAD = {k: SRC[k] for k in ("format", "captions", "music", "library", "cast", "actingProfiles", "defaults")}
HS = {"ha-my": 0.94, "minh-luan": 1.04, "thao-vy": 1.0}


def base(scene):
    return copy.deepcopy(SRC["scenes"][scene])


def film(fid, title, scenes, changes):
    d = {"id": fid, "title": title, **copy.deepcopy(HEAD), "v4": {"heightScale": HS}, "scenes": scenes}
    out = ROOT / "films" / fid
    (out / "film.json").write_text(json.dumps(d, ensure_ascii=False, indent=1))
    (out / "CHANGES-V4.md").write_text("# 4.0 staging changes vs 3.0 (same lines/voice/timing)\n\n" + "\n".join(f"- {c}" for c in changes) + "\n")
    print(fid, len(scenes), "scenes")


LOBBY_CROWD = {"group": "lobby", "seed": 11, "walkers": 5, "waiters": 2, "talkGroups": 1, "tags": ["lobby", "office"],
               "keepOut": [[0.42, 0.74, 0.74, 0.95]], "speed": [0.08, 0.13]}
RECEPTION = {"id": "receptionist", "rig": "library/extras/previs-reception/rig.json", "label": "Tier B lễ tân (previs)",
             "path": [{"at": 0, "x": 0.5, "y": 0.618}], "facing": "right", "acting": "neutral",
             "actions": [{"clip": "type-keyboard", "at": 0, "hold": 30}]}
SECURITY = {"id": "security", "rig": "library/extras/previs-security/rig.json", "label": "Tier B bảo vệ (previs)",
            "path": [{"at": 0, "x": 0.745, "y": 0.705}], "facing": "left", "acting": "ceo-calm"}

# ======================================================================= TEST A — lobby collision
a = {}
s = base("m03-pov-walk-folder")
# 3.0: Minh Luân slid toward camera as a rigid PNG (no walk cycle exists for him). 4.0: he stands reading at
# the reception side; the POV camera walks toward him (step bob), floor-locked, so nothing slides.
s["actors"] = [{"id": "minh-luan", "pose": "cam-ho-so", "expression": "binh-thuong", "x": 0.62, "y": 0.8, "facing": "left", "z": 4, "enter": "none",
                "actions": [{"at": 2.2, "duration": 0.6, "kind": "nod", "strength": 0.6}]}]
s["camera"] = "static"
s["cameraKeyframes"] = [{"at": round(i * 0.29, 2), "x": 0.5 + 0.004 * i, "y": 0.52 + (0.006 if i % 2 else -0.002), "zoom": 1.0 + 0.016 * i, "ease": "smooth"} for i in range(21)]
for p in s["props"]:
    p["keyframes"] = [{"at": round(i * 0.29, 2), "x": 0.34 + 0.002 * i, "y": 0.86 + (0.012 if i % 2 else 0), "size": 0.42 + 0.002 * i, "rotate": -8 + (2 if i % 2 else 0), "ease": "smooth"} for i in range(21)]
s["v4"] = {"set": "sanh-tap-doan", "crowd": dict(LOBBY_CROWD), "crowdBlur": 1.6,
           "puppets": [dict(RECEPTION, gaze=[{"at": 0.5, "target": [0.3, 0.7]}, {"at": 3.0, "target": None}]), dict(SECURITY)]}
a["m03-pov-walk-folder"] = s

s = base("m04-walk-collision")
# 3.0: both slid toward each other, sprites interpenetrated (00:27.0–27.4), pose popped, cup vanished.
s["actors"] = [
    {"id": "ha-my", "pose": "di-bo-ca-phe", "expression": "binh-thuong", "x": 0.12, "y": 0.87, "facing": "right", "z": 5, "enter": "none",
     "keyframes": [{"at": 0.0, "x": 0.12, "y": 0.87, "pose": "di-bo-ca-phe"},
                   {"at": 2.34, "x": 0.49, "y": 0.87, "pose": "di-bo-ca-phe", "ease": "linear"},
                   {"at": 2.36, "x": 0.485, "y": 0.87, "pose": "om-ho-so", "expression": "so"},
                   {"at": 3.3, "x": 0.38, "y": 0.875, "pose": "om-ho-so", "expression": "so", "ease": "ease-out"}],
     "actions": [{"at": 2.35, "duration": 0.78, "kind": "stumble", "strength": 1.0}]},
    {"id": "minh-luan", "pose": "cam-ho-so", "expression": "binh-thuong", "x": 0.6, "y": 0.87, "facing": "left", "z": 4, "enter": "none",
     "keyframes": [{"at": 0.0, "x": 0.6, "y": 0.87, "pose": "cam-ho-so"},
                   {"at": 2.44, "x": 0.6, "y": 0.87, "pose": "dung", "expression": "ngac-nhien"},
                   {"at": 3.2, "x": 0.63, "y": 0.87, "ease": "ease-out"}],
     "actions": [{"at": 2.36, "duration": 0.55, "kind": "recoil", "strength": 0.55}]},
]
s["impacts"] = [{"at": 2.34, "frames": 2, "style": "flash"}]
s["shakes"] = [{"at": 2.34, "strength": 1}]
s["props"] = [
    # cup leaves the hand exactly where the walk sprite drew it (handAnchor 0.785, 0.55), arcs, lands, spills
    {"id": "m04-ly", "file": "library/props/ly-ca-phe.png", "z": 7, "motionBlur": True,
     "keyframes": [{"at": 2.34, "x": 0.549, "y": 0.605, "size": 0.06, "rotate": 0},
                   {"at": 2.6, "x": 0.57, "y": 0.5, "size": 0.062, "rotate": 130, "ease": "ease-out"},
                   {"at": 2.98, "x": 0.57, "y": 0.86, "size": 0.06, "rotate": 205, "ease": "ease-in"},
                   {"at": 3.15, "x": 0.575, "y": 0.865, "size": 0.06, "rotate": 255, "ease": "ease-out"},
                   {"at": 4.6, "x": 0.575, "y": 0.865, "size": 0.06, "rotate": 255}]},
    {"id": "m04-vet", "file": "library/props/vet-ca-phe-vang.png", "z": 6,
     "keyframes": [{"at": 2.98, "x": 0.57, "y": 0.875, "size": 0.02, "scaleY": 0.35, "opacity": 0.0},
                   {"at": 3.2, "x": 0.565, "y": 0.878, "size": 0.09, "scaleY": 0.35, "opacity": 0.95, "ease": "expo-out"},
                   {"at": 4.6, "x": 0.565, "y": 0.878, "size": 0.095, "scaleY": 0.35, "opacity": 0.95}]},
    base("m04-walk-collision")["props"][1],
]
s["v4"] = {"set": "sanh-tap-doan", "crowd": dict(LOBBY_CROWD, events=[{"at": 2.34, "pos": [0.52, 0.8], "radius": 1.2, "kind": "look"}]), "crowdBlur": 1.2,
           "puppets": [dict(RECEPTION, gaze=[{"at": 2.55, "target": [0.52, 0.7]}], emotions=[{"at": 0, "emotion": "neutral"}, {"at": 2.6, "emotion": "surprised"}],
                            actions=[{"clip": "type-keyboard", "at": 0, "hold": 2.4}, {"clip": "surprise", "at": 2.5, "strength": 0.6}]),
                       dict(SECURITY, gaze=[{"at": 2.7, "target": [0.52, 0.7]}], emotions=[{"at": 0, "emotion": "cold"}, {"at": 2.8, "emotion": "surprised"}],
                            actions=[{"clip": "lean-in", "at": 2.9, "strength": 0.7}])]}
a["m04-walk-collision"] = s

a["m05-insert-spill"] = base("m05-insert-spill")  # identical insert (control shot)

s = base("m06-cu-ceo-angry")
s["actors"][0]["actions"] = [{"at": 0.15, "duration": 0.5, "kind": "lean-in", "strength": 0.7}]
s["v4"] = {"set": "sanh-tap-doan", "autoScale": False, "crowd": dict(LOBBY_CROWD), "crowdBlur": 4.0,
           "puppets": [dict(RECEPTION, blur=4, gaze=[{"at": 0, "target": [0.5, 0.7]}], emotions=[{"at": 0, "emotion": "nervous"}]), dict(SECURITY, blur=4)]}
a["m06-cu-ceo-angry"] = s
film("test-v4-a-lobby", "TEST A — Sảnh tập đoàn (Film Kit 4.0)", a, [
    "Set layout sanh-tap-doan: floor lock (no foot slide on camera moves), perspective sizes, reception desk occluder.",
    "Crowd group 'lobby' (5 walkers, 2 waiting at elevator, 1 talking group) shared across m03/m04/m06; extras react to the collision with distance-based delays.",
    "Tier B receptionist (types behind the desk, looks up, startles) and security guard (looks, leans in) — previs tech puppets.",
    "m03: Minh Luân no longer slides as a rigid PNG; POV camera walk with step bob; folder bob in sync.",
    "m04: no sprite interpenetration (contact distance), 2-frame impact flash hides the walk→stand drawing change (action cut), Minh Luân reacts 3 frames later, cup leaves the drawn hand position, arcs, lands and spills on the floor (state persists).",
    "m05: unchanged (control).",
    "m06: lean-in on the accusation; blurred living background (DoF).",
    "Face patches: blinks/mouths where the registered-variant transfer passed QA.",
])

# ======================================================================= TEST B — office, 3 mains + Tier B secretary
b = {}
s = base("m22-rival-entrance")
s["actors"] = [
    {"id": "ha-my", "pose": "dung", "expression": "binh-thuong", "x": 0.18, "y": 0.92, "facing": "right", "z": 4, "enter": "none",
     "actions": [{"at": 1.6, "duration": 0.5, "kind": "flinch", "strength": 0.6}]},
    {"id": "minh-luan", "pose": "khoanh-tay", "expression": "lanh-lung", "x": 0.52, "y": 0.77, "facing": "right", "z": 3, "enter": "none",
     "actions": [{"at": 5.6, "duration": 0.6, "kind": "nod", "strength": 0.5}]},
    {"id": "thao-vy", "pose": "dung", "expression": "nhech-mep", "x": 0.82, "y": 0.86, "facing": "left", "z": 5, "enter": "none",
     "actions": [{"at": 0.0, "duration": 0.7, "kind": "step-forward", "strength": 0.8}, {"at": 3.2, "duration": 0.6, "kind": "smirk-tilt", "strength": 0.8}]},
]
s["camera"] = "static"
s["cameraKeyframes"] = [{"at": 0, "x": 0.56, "y": 0.52, "zoom": 1.06}, {"at": 1.2, "x": 0.6, "y": 0.52, "zoom": 1.06, "ease": "smooth"},
                        {"at": 5.4, "x": 0.44, "y": 0.53, "zoom": 1.04, "ease": "cubic-in-out"}, {"at": 9.2, "x": 0.42, "y": 0.53, "zoom": 1.05, "ease": "smooth"}]
SECRETARY = {"id": "secretary", "rig": "library/extras/previs-office-f2/rig.json", "label": "Tier B thư ký (previs)", "acting": "neutral",
             "path": [{"at": 0, "x": -0.1, "y": 0.79, "facing": "right"}, {"at": 3.0, "x": 0.318, "y": 0.72, "ease": "ease-out"},
                      {"at": 5.6, "x": 0.318, "y": 0.72, "facing": "left"}, {"at": 9.0, "x": -0.12, "y": 0.8, "ease": "ease-in"}],
             "facing": "right",
             "actions": [{"clip": "put-down", "at": 3.2, "target": [0.364, 0.508]}, {"clip": "bow", "at": 4.4, "strength": 0.8}],
             "carry": [{"file": "library/props/ho-so-hop-dong.png", "hand": "handN", "from": 0, "to": 3.85, "size": [150, 150], "offset": [0, 34], "rotate": -10}],
             "gaze": [{"at": 0, "target": [0.36, 0.5]}, {"at": 4.2, "target": "minh-luan"}, {"at": 5.5, "target": None}],
             "emotions": [{"at": 0, "emotion": "neutral"}, {"at": 4.3, "emotion": "nervous"}]}
s["props"] = [{"id": "m22-hoso-ban", "file": "library/props/ho-so-hop-dong.png", "z": 1, "depthY": 0.71,
               "keyframes": [{"at": 3.85, "x": 0.365, "y": 0.505, "size": 0.075, "rotate": -78, "scaleY": 0.55}, {"at": 9.2, "x": 0.365, "y": 0.505, "size": 0.075, "rotate": -78, "scaleY": 0.55}]}]
s["v4"] = {"set": "van-phong-ngay", "puppets": [SECRETARY]}
b["m22-rival-entrance"] = s

s = base("m23-rival-propose-fire")
s["actors"][0]["actions"] = [{"at": 2.2, "duration": 0.5, "kind": "flinch", "strength": 0.8}]
s["actors"][1]["actions"] = [{"at": 0.4, "duration": 0.6, "kind": "lean-in", "strength": 0.7}, {"at": 2.6, "duration": 0.6, "kind": "smirk-tilt", "strength": 0.9}]
s["props"] = [{"id": "m23-hoso-ban", "file": "library/props/ho-so-hop-dong.png", "z": -1, "depthY": 0.71,
               "keyframes": [{"at": 0, "x": 0.5, "y": 0.42, "size": 0.09, "rotate": -78, "scaleY": 0.55, "blur": 2}, {"at": 4.2, "x": 0.5, "y": 0.42, "size": 0.09, "rotate": -78, "scaleY": 0.55, "blur": 2}]}]
s["v4"] = {"set": "van-phong-ngay", "autoScale": False}
b["m23-rival-propose-fire"] = s

s = base("m23b-rival-pressure")
s["actors"][0]["actions"] = [{"at": 0.9, "duration": 0.7, "kind": "smirk-tilt", "strength": 0.8}, {"at": 3.6, "duration": 0.7, "kind": "lean-in", "strength": 0.8}]
s["v4"] = {"set": "van-phong-ngay", "autoScale": False}
b["m23b-rival-pressure"] = s
film("test-v4-b-office", "TEST B — Văn phòng nhiều nhân vật (Film Kit 4.0)", b, [
    "Set layout van-phong-ngay: floor lock, perspective sizes, CEO-desk occluder.",
    "Tier B secretary (previs rig): walks in with a real foot-locked walk cycle carrying the contract folder in her hand (hand-bone attached), reaches the desk with arm IK (put-down), releases it (folder stays on the desk in later shots), looks at the CEO, bows, turns and leaves.",
    "Thảo Vy: no slide-in (she has no walk art) — staged at the doorway with a step-forward settle; smirk-tilt on her jab.",
    "Hạ My flinches on 'làm hỏng hợp đồng' and 'sa thải'; Minh Luân nods once after the narration beat.",
    "Camera: motivated reframes (held, then re-centre on Hạ My for the narration) instead of a constant pan.",
    "Continuity: the folder placed in m22 is visible on the desk in m23.",
])

# ======================================================================= TEST C — rooftop confession
c = {}
s = base("m79-rooftop-ceo-admit")
s["actors"][0]["actions"] = [{"at": 0.0, "duration": 1.2, "kind": "sigh", "strength": 0.8}, {"at": 4.6, "duration": 0.6, "kind": "nod", "strength": 0.4}]
s["actors"][1]["actions"] = [{"at": 3.4, "duration": 0.6, "kind": "nod", "strength": 0.35}]
s["camera"] = "static"
s["cameraKeyframes"] = [{"at": 0, "x": 0.5, "y": 0.5, "zoom": 1.0}, {"at": 2.0, "x": 0.5, "y": 0.5, "zoom": 1.0}, {"at": 6.3, "x": 0.56, "y": 0.47, "zoom": 1.08, "ease": "cubic-in-out"}]
s["v4"] = {"set": "san-thuong", "autoScale": False}
c["m79-rooftop-ceo-admit"] = s
s = base("m79b-rooftop-ceo-honest")
s["actors"][0]["actions"] = [{"at": 0.3, "duration": 0.7, "kind": "smirk-tilt", "strength": 0.4}, {"at": 5.4, "duration": 0.6, "kind": "nod", "strength": 0.4}]
s["camera"] = "static"
s["cameraKeyframes"] = [{"at": 0, "x": 0.5, "y": 0.47, "zoom": 1.0}, {"at": 3.0, "x": 0.5, "y": 0.47, "zoom": 1.0}, {"at": 6.6, "x": 0.5, "y": 0.44, "zoom": 1.06, "ease": "cubic-in-out"}]
s["v4"] = {"set": "san-thuong", "autoScale": False}
c["m79b-rooftop-ceo-honest"] = s
s = base("m80-rooftop-ha-my-stance")
s["actors"][0]["keyframes"] = [{"at": 0.0, "expression": "tram-tu"}, {"at": 0.9, "expression": "binh-thuong"}, {"at": 3.3, "expression": "vui"}, {"at": 5.2, "expression": "binh-thuong"}]
s["actors"][0]["actions"] = [{"at": 0.85, "duration": 0.6, "kind": "nod", "strength": 0.5}, {"at": 3.25, "duration": 0.6, "kind": "smirk-tilt", "strength": 0.4}, {"at": 5.3, "duration": 0.8, "kind": "lean-in", "strength": 0.7}]
s["camera"] = "static"
s["cameraKeyframes"] = [{"at": 0, "x": 0.5, "y": 0.5, "zoom": 1.0}, {"at": 5.0, "x": 0.5, "y": 0.5, "zoom": 1.01}, {"at": 7.4, "x": 0.49, "y": 0.45, "zoom": 1.09, "ease": "cubic-in-out"}]
s["v4"] = {"set": "san-thuong", "autoScale": False}
c["m80-rooftop-ha-my-stance"] = s
film("test-v4-c-rooftop", "TEST C — Sân thượng, cảnh tình cảm (Film Kit 4.0)", c, [
    "Set san-thuong: floor lock, planters and vines cut from the plate sway with gusty wind (environment alive, subtle).",
    "No crowd by design: private confession needs space.",
    "Acting beats: Minh Luân exhales (sigh) before admitting, nods after; Hạ My (OTS foreground) nods as she listens.",
    "m80: Hạ My's emotion arc inside the line — trầm tư → bình thường → vui on 'tin tưởng tôi' → resolve, with a lean-in on 'tự quyết định'.",
    "Camera with intent: hold, then slow push only on the emotional turn of each line (instead of uniform push-in).",
    "Face patches: Hạ My blinks + talking mouth; Minh Luân talking mouth (his blink transfer failed QA — no blink: honest limitation).",
])
