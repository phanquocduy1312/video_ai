#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_score_movie01.py — Sang tac nhac nen goc 100% CC0 (warm felt-piano & soft stereo pad)
phu hop tung hoi (Hai huoc / Cong so / Lang man / Bi an / Cang thang / Cao trao / Ket thuc am ap)
cho phim tong-tai-movie-01 (600s, 48kHz stereo).
"""
import argparse
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, filtfilt, fftconvolve

SR = 48000


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def lowpass(x, cutoff, order=3):
    b, a = butter(order, min(0.95, cutoff / (SR / 2)), btype="low")
    return filtfilt(b, a, x)


def felt_piano_note(midi, dur, vel=0.5):
    """Am sac piano nem (felt piano) mem mai, am ap, khong choi tai."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    f0 = midi_to_hz(midi)
    sig = (
        1.00 * np.sin(2 * np.pi * f0 * t) * np.exp(-t * 1.55)
        + 0.24 * np.sin(2 * np.pi * (f0 * 2.0003) * t) * np.exp(-t * 3.0)
        + 0.07 * np.sin(2 * np.pi * (f0 * 3.0008) * t) * np.exp(-t * 4.8)
    )
    attack = np.minimum(1.0, t / 0.026)
    release = np.minimum(1.0, (dur - t) / 0.16)
    out = sig * attack * np.maximum(0.0, release) * vel
    return lowpass(out, 1850, 2).astype(np.float32)


def warm_pad_chord(midis, dur, vel=0.14):
    """Dem pad am ap, tan so cao cat mem de khong tranh chap giong noi."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    sig = np.zeros(n, dtype=np.float32)
    for m in midis:
        f = midi_to_hz(m)
        sig += (
            0.55 * np.sin(2 * np.pi * f * t)
            + 0.25 * np.sin(2 * np.pi * (f * 1.0025) * t + 0.7)
            + 0.20 * np.sin(2 * np.pi * (f * 0.9975) * t + 1.4)
            + 0.12 * np.sin(2 * np.pi * (f * 2.0) * t)
        )
    sig /= max(1, len(midis))
    env = np.minimum(1.0, t / 0.9) * np.minimum(1.0, np.maximum(0.0, (dur - t) / 1.1))
    return lowpass(sig * env * vel, 1300, 2).astype(np.float32)


def add_stereo_reverb(left, right, wet=0.28):
    """Vang phong am nhe (convolution reverb ngan 1.4s) cho khong gian dien anh."""
    rng = np.random.default_rng(7711)
    ir_len = int(1.35 * SR)
    t = np.arange(ir_len, dtype=np.float32) / SR
    decay = np.exp(-t * 3.4)
    ir_l = lowpass(rng.standard_normal(ir_len) * decay, 2600, 2).astype(np.float32)
    ir_r = lowpass(rng.standard_normal(ir_len) * decay, 2400, 2).astype(np.float32)
    ir_l /= np.sqrt(np.sum(ir_l * ir_l) + 1e-9)
    ir_r /= np.sqrt(np.sum(ir_r * ir_r) + 1e-9)
    rl = fftconvolve(left, ir_l, mode="full")[: len(left)]
    rr = fftconvolve(right, ir_r, mode="full")[: len(right)]
    return (left * (1.0 - wet) + rl * wet), (right * (1.0 - wet) + rr * wet)


def place_note(buf_l, buf_r, note, t_sec, pan=0.0):
    i0 = int(t_sec * SR)
    i1 = min(len(buf_l), i0 + len(note))
    if i1 <= i0 or i0 < 0:
        return
    seg = note[: i1 - i0]
    gl = np.sqrt(0.5 * (1.0 - pan))
    gr = np.sqrt(0.5 * (1.0 + pan))
    buf_l[i0:i1] += seg * gl
    buf_r[i0:i1] += seg * gr


def render_section(buf_l, buf_r, t_start, t_end, mood):
    """Render 1 doan nhac nen theo cam xuc tung hoi."""
    if mood == "playful":  # Hoi 1: sang sua, vui tuoi, nhe nhang (C major / F / G)
        chords = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [64, 67, 71]]
        bass = [48, 53, 55, 52]
        mel = [72, 76, 79, 76, 74, 72, 74, 71]
        step, bar = 0.5, 4.0
    elif mood == "office":  # Hoi 2: cong so nang dong, deu nhip (G major)
        chords = [[55, 59, 62], [57, 60, 64], [59, 62, 66], [60, 64, 67]]
        bass = [43, 45, 47, 48]
        mel = [71, 74, 76, 74, 72, 71, 69, 71]
        step, bar = 0.5, 4.0
    elif mood == "rival":  # Hoi 3: sac sao, kich tinh nhe (A minor)
        chords = [[57, 60, 64], [53, 57, 60], [52, 56, 59], [57, 60, 64]]
        bass = [45, 41, 40, 45]
        mel = [69, 72, 71, 69, 68, 71, 69, 64]
        step, bar = 0.75, 4.5
    elif mood == "romantic":  # Hoi 4 & Hoi 8: lang man am ap (F major -> Bb -> C -> Dm)
        chords = [[53, 57, 60, 64], [58, 62, 65, 69], [60, 64, 67, 72], [57, 60, 65, 69]]
        bass = [41, 46, 48, 45]
        mel = [69, 72, 74, 72, 69, 67, 69, 72]
        step, bar = 0.75, 4.5
    elif mood == "mystery":  # Hoi 5 cuoi & Hoi 6: bi an dieu tra (D minor)
        chords = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]
        bass = [38, 34, 36, 33]
        mel = [62, 65, 64, 62, 61, 64, 62, 57]
        step, bar = 0.8, 4.8
    else:  # climax (Hoi 7): cao trao sang to va chien thang (D minor -> F -> C -> G -> C)
        chords = [[50, 53, 57, 62], [53, 57, 60, 65], [55, 59, 62, 67], [60, 64, 67, 72]]
        bass = [38, 41, 43, 48]
        mel = [69, 72, 74, 76, 74, 72, 71, 72]
        step, bar = 0.65, 4.0

    t = t_start
    bi = 0
    while t < t_end - 0.5:
        rem = min(bar, t_end - t)
        ch = chords[bi % len(chords)]
        pad = warm_pad_chord(ch, rem + 0.6, vel=0.14 if mood in ("romantic", "climax") else 0.11)
        place_note(buf_l, buf_r, pad, t, pan=0.0)
        bn = felt_piano_note(bass[bi % len(bass)], min(rem, 2.2), vel=0.22)
        place_note(buf_l, buf_r, bn, t, pan=-0.15)
        # Arpeggio piano mem mai, thua thoang tinh te de ton giong ke
        for k in range(int(rem / step)):
            nt = t + k * step
            if nt >= t_end - 0.3:
                break
            if k % 2 == 0:
                note_m = mel[(bi * 2 + k) % len(mel)]
                pn = felt_piano_note(note_m, min(2.0, step * 2.4), vel=0.16)
                place_note(buf_l, buf_r, pn, nt, pan=0.16 if (k // 2) % 2 == 0 else -0.16)
            elif k % 4 == 1 and mood in ("playful", "office", "climax"):
                note_m = ch[k % len(ch)] + 12
                pn = felt_piano_note(note_m, min(1.5, step * 1.9), vel=0.09)
                place_note(buf_l, buf_r, pn, nt, pan=-0.14)
        t += bar
        bi += 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, default=600.0)
    ap.add_argument("--preview", action="store_true", help="chi xuat 20s nghe thu")
    a = ap.parse_args()

    dur = 20.0 if a.preview else a.duration
    n = int(round(dur * SR))
    l = np.zeros(n, dtype=np.float32)
    r = np.zeros(n, dtype=np.float32)

    if a.preview:
        render_section(l, r, 0.0, 10.0, "playful")
        render_section(l, r, 10.0, 20.0, "romantic")
    else:
        sections = [
            (0.0, 60.0, "playful"),
            (60.0, 135.0, "office"),
            (135.0, 205.0, "rival"),
            (205.0, 270.0, "romantic"),
            (270.0, 315.0, "romantic"),
            (315.0, 420.0, "mystery"),
            (420.0, 525.0, "climax"),
            (525.0, dur, "romantic"),
        ]
        for s0, s1, md in sections:
            if s0 < dur:
                render_section(l, r, s0, min(dur, s1), md)

    l, r = add_stereo_reverb(l, r, wet=0.30)
    # Fade in/out mem mai
    fin = min(n // 4, int(1.5 * SR))
    fout = min(n // 4, int(3.0 * SR))
    if fin > 1:
        w = np.linspace(0.0, 1.0, fin, dtype=np.float32)
        l[:fin] *= w; r[:fin] *= w
    if fout > 1:
        w = np.linspace(1.0, 0.0, fout, dtype=np.float32)
        l[-fout:] *= w; r[-fout:] *= w

    stereo = np.column_stack([l, r])
    peak = float(np.max(np.abs(stereo))) if len(stereo) else 1.0
    if peak > 1e-6:
        stereo *= 0.45 / peak
    out_p = Path(a.out)
    out_p.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype("<i2")
    with wave.open(str(out_p), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Da tao nhac nen goc CC0: {out_p} ({dur:.1f}s, 48kHz stereo)")


if __name__ == "__main__":
    main()
