#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_sfx_30.py — Tong hop cuc bo am thanh moi truong (room-tone/ambience) & Foley 48kHz
100% sach ban quyen (procedural synthesis bang numpy/scipy), tai su dung cho moi tap phim.
"""
import json
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, filtfilt

SR = 48000
ROOT = Path(__file__).resolve().parents[1]
SFX_DIR = ROOT / "library" / "sfx"


def bandpass(x, lo, hi, order=3):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], btype="band")
    return filtfilt(b, a, x)


def lowpass(x, hi, order=3):
    b, a = butter(order, hi / (SR / 2), btype="low")
    return filtfilt(b, a, x)


def highpass(x, lo, order=3):
    b, a = butter(order, lo / (SR / 2), btype="high")
    return filtfilt(b, a, x)


def make_loopable(x, xfade_sec=0.5):
    n = int(xfade_sec * SR)
    if len(x) <= 2 * n:
        return x
    body = x[:-n].copy()
    tail = x[-n:]
    w = np.linspace(0.0, 1.0, n, dtype=np.float32)
    body[:n] = body[:n] * w + tail * (1.0 - w)
    return body


def save_wav(name, x, peak=0.75):
    x = np.asarray(x, dtype=np.float32)
    m = float(np.max(np.abs(x)))
    if m > 1e-6:
        x = x * (peak / m)
    pcm = np.clip(x * 32767.0, -32768, 32767).astype("<i2")
    with wave.open(str(SFX_DIR / name), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"  + {name} ({len(x)/SR:.2f}s, peak={peak})")


def main():
    SFX_DIR.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(302026)

    # 1. room-sanh.wav — Khong gian sanh da hoa cuong rong, em diu (10s loop)
    n = int(10.5 * SR)
    wn = rng.standard_normal(n)
    lobby = lowpass(wn, 320, 2) * 0.55 + bandpass(wn, 350, 1100, 2) * 0.16
    t = np.arange(n) / SR
    lobby *= 0.88 + 0.12 * np.sin(2 * np.pi * 0.23 * t)
    save_wav("room-sanh.wav", make_loopable(lobby), peak=0.14)

    # 2. room-van-phong.wav — Room tone van phong dieu hoa nhe, tinh lang (10s loop)
    wn = rng.standard_normal(n)
    office = lowpass(wn, 240, 2) * 0.65 + bandpass(wn, 100, 160, 2) * 0.25
    save_wav("room-van-phong.wav", make_loopable(office), peak=0.11)

    # 3. room-ca-phe.wav — Khong khi quan ca phe am ap (tieng nen nhe + va ly xa rat nho)
    wn = rng.standard_normal(n)
    cafe = lowpass(wn, 460, 2) * 0.45 + bandpass(wn, 500, 1600, 2) * 0.22
    # Them 2 tieng muong cham tach xa nhe nhang
    for pos_s in (2.3, 6.8):
        p0 = int(pos_s * SR)
        tt = np.arange(int(0.18 * SR)) / SR
        clink = (np.sin(2 * np.pi * 3450 * tt) + 0.5 * np.sin(2 * np.pi * 5180 * tt)) * np.exp(-tt * 28.0) * 0.08
        cafe[p0:p0 + len(clink)] += clink
    save_wav("room-ca-phe.wav", make_loopable(cafe), peak=0.16)

    # 4. room-dem.wav — Van phong dem yen tinh tang cao (10s loop)
    wn = rng.standard_normal(n)
    night = lowpass(wn, 190, 2) * 0.7
    save_wav("room-dem.wav", make_loopable(night), peak=0.09)

    # 5. cua-bat-tung.wav — Canh cua go bat mo manh (Hoi 6 Thao Vy xong vao)
    dur = int(0.85 * SR)
    t = np.arange(dur) / SR
    thump = np.sin(2 * np.pi * (95 * np.exp(-t * 8.0) + 38) * t) * np.exp(-t * 11.0)
    wood_crack = bandpass(rng.standard_normal(dur), 320, 2200, 3) * np.exp(-t * 16.0) * 0.8
    latch = bandpass(rng.standard_normal(dur), 1800, 5200, 2) * np.exp(-t * 45.0) * 0.55
    # Them am thanh cua dap vao chan cua sau 0.14s
    hit2 = np.zeros(dur)
    off = int(0.14 * SR)
    t2 = np.arange(dur - off) / SR
    hit2[off:] = (np.sin(2 * np.pi * 72 * t2) * np.exp(-t2 * 14.0) * 0.7 +
                  bandpass(rng.standard_normal(len(t2)), 200, 1400, 2) * np.exp(-t2 * 18.0) * 0.5)
    save_wav("cua-bat-tung.wav", thump + wood_crack + latch + hit2, peak=0.88)

    # 6. dat-ly.wav — Dat ly ca cao & khay len ban go nhe nhang (Hoi 5)
    dur = int(0.45 * SR)
    t = np.arange(dur) / SR
    wood = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 32.0) * 0.75
    ceramic = (np.sin(2 * np.pi * 1680 * t) * 0.35 + np.sin(2 * np.pi * 2740 * t) * 0.2) * np.exp(-t * 42.0)
    noise = bandpass(rng.standard_normal(dur), 400, 2000, 2) * np.exp(-t * 50.0) * 0.3
    save_wav("dat-ly.wav", wood + ceramic + noise, peak=0.72)

    # 7. lat-giay.wav — Lat trang ho so hop dong sac net (Hoi 2, Hoi 4)
    dur = int(0.42 * SR)
    t = np.arange(dur) / SR
    env = np.sin(np.pi * np.clip(t / 0.28, 0, 1)) ** 1.4 * np.exp(-np.maximum(0, t - 0.14) * 14.0)
    crisp = bandpass(rng.standard_normal(dur), 1600, 6800, 3) * env
    save_wav("lat-giay.wav", crisp, peak=0.68)

    # 8. tieng-chuong-cua.wav — Chuong gio dong cua quan ca phe am ap (Hoi 4)
    dur = int(1.35 * SR)
    t = np.arange(dur) / SR
    c1 = (np.sin(2 * np.pi * 1568 * t) + 0.45 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t * 4.2)
    off = int(0.18 * SR)
    c2 = np.zeros(dur)
    t2 = np.arange(dur - off) / SR
    c2[off:] = (np.sin(2 * np.pi * 2093 * t2) + 0.4 * np.sin(2 * np.pi * 4186 * t2)) * np.exp(-t2 * 3.8)
    save_wav("tieng-chuong-cua.wav", (c1 + 0.85 * c2) * np.minimum(1.0, t / 0.008), peak=0.68)

    # 9. tieng-suyt.wav — Tieng giay cua nhe (Hoi 5)
    dur = int(0.24 * SR)
    t = np.arange(dur) / SR
    snip = highpass(rng.standard_normal(dur), 2800, 3) * np.exp(-t * 36.0)
    save_wav("tieng-suyt.wav", snip, peak=0.58)

    # Cap nhat manifest.json sach se
    man_path = SFX_DIR / "manifest.json"
    man = json.loads(man_path.read_text(encoding="utf-8")) if man_path.exists() else {}
    man.update({
        "room-sanh.wav": {"license": "CC0 / self-synthesized procedural", "use": "Lobby room tone (10s loop)"},
        "room-van-phong.wav": {"license": "CC0 / self-synthesized procedural", "use": "Day office room tone (10s loop)"},
        "room-ca-phe.wav": {"license": "CC0 / self-synthesized procedural", "use": "Warm street cafe ambience (10s loop)"},
        "room-dem.wav": {"license": "CC0 / self-synthesized procedural", "use": "Quiet night office room tone (10s loop)"},
        "cua-bat-tung.wav": {"license": "CC0 / self-synthesized procedural", "use": "Office door bursting open"},
        "dat-ly.wav": {"license": "CC0 / self-synthesized procedural", "use": "Placing hot cocoa mug & cake tray on wooden desk"},
        "lat-giay.wav": {"license": "CC0 / self-synthesized procedural", "use": "Flipping contract folder pages"},
        "tieng-chuong-cua.wav": {"license": "CC0 / self-synthesized procedural", "use": "Cafe brass entrance door chime"},
        "tieng-suyt.wav": {"license": "CC0 / self-synthesized procedural", "use": "Paper edge cut crisp snip"},
    })
    man_path.write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Da cap nhat library/sfx/manifest.json")


if __name__ == "__main__":
    main()
