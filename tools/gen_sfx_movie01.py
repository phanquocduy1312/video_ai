#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_sfx_movie01.py — Bo sung am thanh moi truong & Foley 48kHz CC0 cho phim dai 10 phut
(hanh lang, phong hop, san thuong, go ban phim, dien thoai, keo ghe, tieng but, dong ho, vo tay, chuyen canh).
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


def make_loopable(x, xfade_sec=0.5):
    n = int(xfade_sec * SR)
    if len(x) <= 2 * n:
        return x
    body = x[:-n].copy()
    tail = x[-n:]
    w = np.linspace(0.0, 1.0, n, dtype=np.float32)
    body[:n] = body[:n] * w + tail * (1.0 - w)
    return body


def save_wav(name, x, peak=0.72):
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
    rng = np.random.default_rng(20261127)
    n10 = int(10.5 * SR)

    # 1. room-hanh-lang.wav — Hanh lang kinh & thang may em diu
    wn = rng.standard_normal(n10)
    hall = lowpass(wn, 280, 2) * 0.6 + bandpass(wn, 120, 210, 2) * 0.25
    save_wav("room-hanh-lang.wav", make_loopable(hall), peak=0.11)

    # 2. room-phong-hop.wav — Phong hop trang nghiem, am vang nhe
    wn = rng.standard_normal(n10)
    board = lowpass(wn, 220, 2) * 0.65 + bandpass(wn, 250, 500, 2) * 0.12
    save_wav("room-phong-hop.wav", make_loopable(board), peak=0.10)

    # 3. room-san-thuong.wav — Gio chieu mat nhe tren san thuong tang cao
    wn = rng.standard_normal(n10)
    t10 = np.arange(n10) / SR
    breeze = (lowpass(wn, 520, 2) * 0.5 + bandpass(wn, 500, 1400, 2) * 0.18) * (0.65 + 0.35 * np.sin(2 * np.pi * 0.18 * t10))
    save_wav("room-san-thuong.wav", make_loopable(breeze), peak=0.14)

    # 4. go-ban-phim.wav — Tieng go ban phim van phong deu nhip (2.6s)
    dur = int(2.6 * SR)
    kb = np.zeros(dur, dtype=np.float32)
    pos = 0.06
    while pos < 2.48:
        i0 = int(pos * SR)
        ln = int(0.035 * SR)
        tt = np.arange(ln) / SR
        click = bandpass(rng.standard_normal(ln), 1400, 5600, 3) * np.exp(-tt * 140.0)
        thock = np.sin(2 * np.pi * (320 + rng.uniform(-40, 40)) * tt) * np.exp(-tt * 180.0) * 0.45
        end = min(dur, i0 + ln)
        kb[i0:end] += (click + thock)[:end - i0] * rng.uniform(0.65, 1.0)
        pos += rng.uniform(0.075, 0.14)
    save_wav("go-ban-phim.wav", kb, peak=0.68)

    # 5. chuong-dien-thoai.wav — Chuong dien thoai ban cong so hien dai (1.8s)
    dur = int(1.8 * SR)
    t = np.arange(dur) / SR
    ring = np.zeros(dur, dtype=np.float32)
    for start_s in (0.05, 0.95):
        for k, freq in enumerate((1046.5, 1318.5, 1568.0)):
            s0 = int((start_s + k * 0.12) * SR)
            ln = int(0.28 * SR)
            tt = np.arange(ln) / SR
            tone = (np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(2 * np.pi * freq * 2 * tt)) * np.exp(-tt * 11.0) * np.minimum(1.0, tt / 0.006)
            e0 = min(dur, s0 + ln)
            ring[s0:e0] += tone[:e0 - s0]
    save_wav("chuong-dien-thoai.wav", ring, peak=0.72)

    # 6. keo-ghe.wav — Keo ghe phong hop nhe (0.65s)
    dur = int(0.65 * SR)
    t = np.arange(dur) / SR
    env = np.sin(np.pi * np.clip(t / 0.58, 0, 1)) ** 1.2
    chair = bandpass(rng.standard_normal(dur), 160, 720, 3) * env + np.sin(2 * np.pi * 135 * t) * env * 0.25
    save_wav("keo-ghe.wav", chair, peak=0.62)

    # 7. tieng-but.wav — Net but ky hop dong thanh lich (0.95s)
    dur = int(0.95 * SR)
    pen = np.zeros(dur, dtype=np.float32)
    for s_s, l_s in ((0.06, 0.22), (0.34, 0.28), (0.68, 0.18)):
        i0 = int(s_s * SR)
        ln = int(l_s * SR)
        tt = np.arange(ln) / SR
        env = np.sin(np.pi * tt / l_s)
        sc = bandpass(rng.standard_normal(ln), 2200, 7000, 3) * env
        pen[i0:i0 + ln] += sc
    save_wav("tieng-but.wav", pen, peak=0.62)

    # 8. dong-ho-tich-tac.wav — Dong ho tich tac nhip 1 giay (3.2s)
    dur = int(3.2 * SR)
    clk = np.zeros(dur, dtype=np.float32)
    for k in range(6):
        i0 = int((0.1 + k * 0.5) * SR)
        ln = int(0.045 * SR)
        tt = np.arange(ln) / SR
        f0 = 2400 if k % 2 == 0 else 1850
        tick = (bandpass(rng.standard_normal(ln), f0 - 400, f0 + 900, 3) + 0.4 * np.sin(2 * np.pi * f0 * tt)) * np.exp(-tt * 120.0)
        clk[i0:i0 + ln] += tick
    save_wav("dong-ho-tich-tac.wav", clk, peak=0.62)

    # 9. thong-bao-he-thong.wav — Ping kiem tra log he thong phap che (0.55s)
    dur = int(0.55 * SR)
    t = np.arange(dur) / SR
    ping = (np.sin(2 * np.pi * 880 * t) * np.exp(-t * 14.0) +
            np.where(t > 0.11, np.sin(2 * np.pi * 1318.5 * np.maximum(0, t - 0.11)) * np.exp(-np.maximum(0, t - 0.11) * 10.0), 0.0))
    save_wav("thong-bao-he-thong.wav", ping * np.minimum(1.0, t / 0.005), peak=0.68)

    # 10. chuyen-canh-nhe.wav — Air swell chuyen hoi mem mai (0.75s)
    dur = int(0.75 * SR)
    t = np.arange(dur) / SR
    env = np.sin(np.pi * t / 0.75) ** 1.6
    swell = bandpass(rng.standard_normal(dur), 280, 1400, 2) * env
    save_wav("chuyen-canh-nhe.wav", swell, peak=0.52)

    # 11. vo-tay.wav — Trang phao tay phong hop lich su (2.4s)
    dur = int(2.4 * SR)
    claps = np.zeros(dur, dtype=np.float32)
    for _ in range(42):
        p = rng.uniform(0.05, 2.05)
        i0 = int(p * SR)
        ln = int(0.075 * SR)
        tt = np.arange(ln) / SR
        c = bandpass(rng.standard_normal(ln), 900, 3600, 2) * np.exp(-tt * 48.0) * rng.uniform(0.35, 1.0)
        e0 = min(dur, i0 + ln)
        claps[i0:e0] += c[:e0 - i0]
    fade = np.sin(np.pi * np.clip(np.arange(dur) / dur, 0, 1)) ** 0.5
    save_wav("vo-tay.wav", claps * fade, peak=0.62)

    man_path = SFX_DIR / "manifest.json"
    man = json.loads(man_path.read_text(encoding="utf-8")) if man_path.exists() else {}
    man.update({
        "room-hanh-lang.wav": {"license": "CC0 / self-synthesized procedural", "use": "Corridor & elevator room tone (10s loop)"},
        "room-phong-hop.wav": {"license": "CC0 / self-synthesized procedural", "use": "Executive boardroom room tone (10s loop)"},
        "room-san-thuong.wav": {"license": "CC0 / self-synthesized procedural", "use": "Warm sunset rooftop terrace breeze (10s loop)"},
        "go-ban-phim.wav": {"license": "CC0 / self-synthesized procedural", "use": "Office keyboard typing montage"},
        "chuong-dien-thoai.wav": {"license": "CC0 / self-synthesized procedural", "use": "Executive desk phone urgent ring"},
        "keo-ghe.wav": {"license": "CC0 / self-synthesized procedural", "use": "Boardroom chair slide"},
        "tieng-but.wav": {"license": "CC0 / self-synthesized procedural", "use": "Fountain pen contract signing"},
        "dong-ho-tich-tac.wav": {"license": "CC0 / self-synthesized procedural", "use": "Wall clock ticking montage"},
        "thong-bao-he-thong.wav": {"license": "CC0 / self-synthesized procedural", "use": "Audit log system alert ping"},
        "chuyen-canh-nhe.wav": {"license": "CC0 / self-synthesized procedural", "use": "Soft cinematic transition swell"},
        "vo-tay.wav": {"license": "CC0 / self-synthesized procedural", "use": "Polite executive boardroom applause"},
    })
    man_path.write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Da cap nhat library/sfx/manifest.json (+11 movie SFX/room-tones)")


if __name__ == "__main__":
    main()

