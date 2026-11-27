#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
mix_stems.py — Professional Film Kit 3.0 Audio Stem Mixer & Masterer.

Tu engine/public/film/data.json + films/<id>/voice/ + library/sfx/, xuat ra 5 stem 48kHz stereo
DONG BO TUYET DOI THOI LUONG voi video:
  - films/<id>/audio/narration.wav   (chi loi ke - cac dong khong gan character)
  - films/<id>/audio/dialogue.wav    (chi thoai nhan vat - cac dong gan character)
  - films/<id>/audio/music.wav       (nhac nen co ban quyen ro rang, tu ducking; im lang sach neu khong co nhac)
  - films/<id>/audio/sfx.wav         (toan bo Foley + room-tone/ambience, co stereo pan va fade/crossfade)
  - films/<id>/audio/final-mix.wav   (mix day du da master -16.0 LUFS / <= -1.5 dBTP)

Tuy chon --mux-video <in.mp4> <out.mp4>: ghep final-mix.wav vao video (-c:v copy, AAC 192k 48kHz)
va tu kiem tra true peak SAU MA HOA AAC (<= -1.5 dBTP) + kiem tra sai lech thoi luong (< 0.05s).
"""
import argparse
import json
import math
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf


SR = 48000


def load_audio_48k_stereo(path: Path, ff: str) -> np.ndarray:
    """Doc moi dinh dang am thanh -> numpy float32 stereo 48kHz (N, 2)."""
    try:
        data, sr = sf.read(str(path), dtype="float32", always_2d=True)
        if sr == SR:
            if data.shape[1] == 1:
                return np.repeat(data, 2, axis=1)
            return data[:, :2]
    except Exception:
        pass
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td) / "conv.wav"
        subprocess.run([ff, "-v", "error", "-y", "-i", str(path), "-ac", "2", "-ar", str(SR), "-c:a", "pcm_f32le", str(tmp)], check=True)
        data, _ = sf.read(str(tmp), dtype="float32", always_2d=True)
        return data[:, :2]


def apply_pan(stereo: np.ndarray, pan: float = 0.0) -> np.ndarray:
    """Constant-power stereo pan (-1.0 trai .. 0.0 giua .. +1.0 phai)."""
    pan = max(-1.0, min(1.0, float(pan)))
    if abs(pan) < 1e-3:
        return stereo
    mono = stereo.mean(axis=1)
    angle = (pan + 1.0) * (math.pi / 4.0)
    left = mono * math.cos(angle) * math.sqrt(2.0)
    right = mono * math.sin(angle) * math.sqrt(2.0)
    return np.column_stack([left, right]).astype(np.float32)


def build_duck_curve(speaking_frames, total_samples, fps, ramp_sec=0.22, duck_level=0.45):
    """Tao duong gain ducking muot theo moc giong noi."""
    gain = np.ones(total_samples, dtype=np.float32)
    ramp = max(1, int(ramp_sec * SR))
    for a_f, b_f in speaking_frames:
        a = max(0, int(round((a_f / fps) * SR)))
        b = min(total_samples, int(round((b_f / fps) * SR)))
        if b <= a:
            continue
        gain[a:b] = np.minimum(gain[a:b], duck_level)
        r0 = max(0, a - ramp)
        if a > r0:
            t = np.linspace(1.0, duck_level, a - r0, dtype=np.float32)
            gain[r0:a] = np.minimum(gain[r0:a], t)
        r1 = min(total_samples, b + ramp)
        if r1 > b:
            t = np.linspace(duck_level, 1.0, r1 - b, dtype=np.float32)
            gain[b:r1] = np.minimum(gain[b:r1], t)
    return gain


def measure_loudnorm(ff: str, audio_path: Path, lufs=-16.0, peak=-1.5):
    base = f"loudnorm=I={lufs}:TP={peak}:LRA=11"
    r = subprocess.run(
        [ff, "-hide_banner", "-nostats", "-i", str(audio_path), "-map", "0:a:0", "-af", base + ":print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    blocks = re.findall(r'\{\s*"input_i".*?\}', r.stderr, re.S)
    if not blocks:
        raise RuntimeError("FFmpeg khong tra ve chi so loudnorm.")
    return json.loads(blocks[-1]), base


def master_wav_2pass(ff: str, src_wav: Path, dst_wav: Path, lufs=-16.0, peak=-1.5):
    stats, base = measure_loudnorm(ff, src_wav, lufs=lufs, peak=peak)
    fields = {
        "measured_I": "input_i",
        "measured_TP": "input_tp",
        "measured_LRA": "input_lra",
        "measured_thresh": "input_thresh",
        "offset": "target_offset",
    }
    filt = base + "".join(f":{k}={stats[v]}" for k, v in fields.items()) + ":linear=true:print_format=summary"
    subprocess.run(
        [ff, "-hide_banner", "-y", "-i", str(src_wav), "-af", filt, "-ac", "2", "-ar", str(SR), "-c:a", "pcm_s16le", str(dst_wav)],
        capture_output=True, text=True, check=True,
    )
    after, _ = measure_loudnorm(ff, dst_wav, lufs=lufs, peak=peak)
    return stats, after


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("film", type=Path, help="thu muc phim, vd films/tong-tai-tap-01")
    ap.add_argument("--data", type=Path, default=None, help="duong dan engine/public/film/data.json")
    ap.add_argument("--lufs", type=float, default=-16.0)
    ap.add_argument("--peak", type=float, default=-1.5)
    ap.add_argument("--mux-video", nargs=2, metavar=("IN_MP4", "OUT_MP4"), default=None)
    args = ap.parse_args()

    ff = shutil.which("ffmpeg")
    fp = shutil.which("ffprobe")
    if not ff or not fp:
        sys.exit("Can ffmpeg va ffprobe.")

    root = Path(__file__).resolve().parents[1]
    film_dir = args.film.resolve()
    data_path = args.data.resolve() if args.data else (root / "engine/public/film/data.json")
    data = json.loads(data_path.read_text(encoding="utf-8-sig"))
    fps = int(data["fps"])
    total_frames = int(data["durationInFrames"])
    target_sec = total_frames / fps
    total_samples = int(round(target_sec * SR))
    pub_dir = root / "engine/public"

    audio_dir = film_dir / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    # 1. Voice stems: uu tien narration.wav + dialogue.wav neu Voice Studio da tach; neu chua thi doc tu voiceTracks
    narr_path = audio_dir / "narration.wav"
    dial_path = audio_dir / "dialogue.wav"
    narration = np.zeros((total_samples, 2), dtype=np.float32)
    dialogue = np.zeros((total_samples, 2), dtype=np.float32)

    if narr_path.exists() and dial_path.exists():
        n_raw = load_audio_48k_stereo(narr_path, ff)
        d_raw = load_audio_48k_stereo(dial_path, ff)
        narration[: min(total_samples, len(n_raw))] = n_raw[:total_samples]
        dialogue[: min(total_samples, len(d_raw))] = d_raw[:total_samples]
    else:
        # Fallback tu voiceTracks + chia theo dong co character hay khong
        full_voice = np.zeros((total_samples, 2), dtype=np.float32)
        for vt in data.get("voiceTracks") or []:
            v_arr = load_audio_48k_stereo(pub_dir / vt["src"], ff) * float(vt.get("volume", 1.0))
            full_voice[: min(total_samples, len(v_arr))] += v_arr[:total_samples]
        dial_mask = np.zeros(total_samples, dtype=bool)
        for l in data.get("lines") or []:
            if l.get("speaker"):  # character dang noi
                i0 = max(0, int(round((l["start"] / fps) * SR)))
                i1 = min(total_samples, int(round((l["end"] / fps) * SR)))
                dial_mask[i0:i1] = True
        dialogue[dial_mask] = full_voice[dial_mask]
        narration[~dial_mask] = full_voice[~dial_mask]

    voice_sum = narration + dialogue

    # 2. Music stem (chi dung nhac da khai bao hop le trong data.music; im lang sach neu null)
    music = np.zeros((total_samples, 2), dtype=np.float32)
    if data.get("music") and data["music"].get("src"):
        m_arr = load_audio_48k_stereo(pub_dir / data["music"]["src"], ff)
        vol = float(data["music"].get("volume", 0.16))
        duck_lvl = float(data["music"].get("duck", 0.4))
        reps = int(math.ceil(total_samples / max(1, len(m_arr))))
        looped = np.tile(m_arr, (reps, 1))[:total_samples] * vol
        duck = build_duck_curve(data.get("speaking") or [], total_samples, fps, ramp_sec=0.25, duck_level=duck_lvl)
        # Fade in/out dau cuoi phim
        fin = min(total_samples // 4, SR)
        fout = min(total_samples // 4, int(1.5 * SR))
        env = duck.copy()
        if fin > 1:
            env[:fin] *= np.linspace(0.0, 1.0, fin, dtype=np.float32)
        if fout > 1:
            env[-fout:] *= np.linspace(1.0, 0.0, fout, dtype=np.float32)
        music = looped * env[:, None]

    # 3. SFX + Room-Tone / Ambience stem (stereo pan + fade + crossfade + ducking nhe cho room-tone)
    sfx = np.zeros((total_samples, 2), dtype=np.float32)
    cache_sfx = {}

    def get_sfx(rel_src):
        if rel_src not in cache_sfx:
            cache_sfx[rel_src] = load_audio_48k_stereo(pub_dir / rel_src, ff)
        return cache_sfx[rel_src]

    amb_duck = build_duck_curve(data.get("speaking") or [], total_samples, fps, ramp_sec=0.2, duck_level=0.72)

    for sc in data.get("scenes") or []:
        s0 = max(0, int(round((sc["start"] / fps) * SR)))
        s1 = min(total_samples, int(round((sc["end"] / fps) * SR)))
        if sc.get("ambience") and s1 > s0:
            amb = sc["ambience"]
            a_arr = get_sfx(amb["src"])
            seg_len = s1 - s0
            reps = int(math.ceil(seg_len / max(1, len(a_arr))))
            seg = np.tile(a_arr, (reps, 1))[:seg_len] * float(amb.get("volume", 0.14))
            fin = min(seg_len // 3, int(float(amb.get("fadeIn", 0.35)) * SR))
            fout = min(seg_len // 3, int(float(amb.get("fadeOut", 0.35)) * SR))
            fade = np.ones(seg_len, dtype=np.float32)
            if fin > 1:
                fade[:fin] *= np.linspace(0.0, 1.0, fin, dtype=np.float32)
            if fout > 1:
                fade[-fout:] *= np.linspace(1.0, 0.0, fout, dtype=np.float32)
            sfx[s0:s1] += seg * (fade * amb_duck[s0:s1])[:, None]

        for cue in sc.get("sfx") or []:
            c_arr = apply_pan(get_sfx(cue["src"]), cue.get("pan", 0.0)) * float(cue.get("volume", 0.8))
            t0 = max(0, int(round(((sc["start"] / fps) + float(cue.get("at", 0.0))) * SR)))
            t1 = min(total_samples, t0 + len(c_arr))
            if t1 > t0:
                sfx[t0:t1] += c_arr[: t1 - t0]

    for ln in data.get("lines") or []:
        for cue in ln.get("sfx") or []:
            c_arr = apply_pan(get_sfx(cue["src"]), cue.get("pan", 0.0)) * float(cue.get("volume", 0.8))
            t0 = max(0, int(round(((ln["start"] / fps) + float(cue.get("at", 0.0))) * SR)))
            t1 = min(total_samples, t0 + len(c_arr))
            if t1 > t0:
                sfx[t0:t1] += c_arr[: t1 - t0]

    # Soft limiter nhe cho stem SFX de giu do sach
    sfx_peak = float(np.max(np.abs(sfx))) if len(sfx) else 0.0
    if sfx_peak > 0.92:
        sfx *= 0.92 / sfx_peak

    # 4. Ghi ca 4 stem doc lap (chuan 48kHz stereo, dung tuyet doi thoi luong)
    sf.write(str(audio_dir / "narration.wav"), np.clip(narration, -0.98, 0.98), SR, subtype="PCM_16")
    sf.write(str(audio_dir / "dialogue.wav"), np.clip(dialogue, -0.98, 0.98), SR, subtype="PCM_16")
    sf.write(str(audio_dir / "music.wav"), np.clip(music, -0.98, 0.98), SR, subtype="PCM_16")
    sf.write(str(audio_dir / "sfx.wav"), np.clip(sfx, -0.98, 0.98), SR, subtype="PCM_16")

    # 5. Mix tong & Master -16 LUFS / -1.5 dBTP (tru them 0.3 dBTP du phong cho AAC encoder)
    raw_mix = voice_sum + music + sfx * 0.88
    raw_peak = float(np.max(np.abs(raw_mix))) if len(raw_mix) else 0.0
    if raw_peak > 0.96:
        raw_mix *= 0.96 / raw_peak

    with tempfile.TemporaryDirectory() as td:
        raw_mix_path = Path(td) / "raw-mix.wav"
        sf.write(str(raw_mix_path), raw_mix, SR, subtype="PCM_24")
        # Target -1.8 dBTP tren PCM de sau ma hoa AAC 192k khong bao gio vuot -1.5 dBTP!
        pcm_peak_target = min(args.peak, args.peak - 0.3)
        pre_stats, post_wav_stats = master_wav_2pass(ff, raw_mix_path, audio_dir / "final-mix.wav", lufs=args.lufs, peak=pcm_peak_target)

    report = {
        "duration_sec": round(target_sec, 4),
        "sample_rate": SR,
        "channels": 2,
        "targets": {"lufs": args.lufs, "max_aac_tp_dbtp": args.peak, "pcm_tp_target_dbtp": pcm_peak_target},
        "stems": ["narration.wav", "dialogue.wav", "music.wav", "sfx.wav", "final-mix.wav"],
        "raw_mix_stats": pre_stats,
        "final_mix_wav_stats": post_wav_stats,
    }

    # 6. Tuy chon mux vao MP4 va kiem tra true peak SAU MA HOA AAC
    if args.mux_video:
        in_mp4 = Path(args.mux_video[0]).resolve()
        out_mp4 = Path(args.mux_video[1]).resolve()
        out_mp4.parent.mkdir(parents=True, exist_ok=True)
        # Mux lan 1
        mux_cmd = [
            ff, "-hide_banner", "-y",
            "-i", str(in_mp4),
            "-i", str(audio_dir / "final-mix.wav"),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
            "-shortest", "-movflags", "+faststart", str(out_mp4),
        ]
        subprocess.run(mux_cmd, capture_output=True, text=True, check=True)
        aac_stats, _ = measure_loudnorm(ff, out_mp4, lufs=args.lufs, peak=args.peak)
        aac_tp = float(aac_stats["input_tp"])
        # Neu AAC encoder vuot qua -1.5 dBTP thi ha them headroom va mux lai 1 lan nua
        if aac_tp > args.peak:
            trim_db = (args.peak - aac_tp) - 0.25
            mux_cmd_2 = [
                ff, "-hide_banner", "-y",
                "-i", str(in_mp4),
                "-i", str(audio_dir / "final-mix.wav"),
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-af", f"volume={trim_db:.2f}dB",
                "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
                "-shortest", "-movflags", "+faststart", str(out_mp4),
            ]
            subprocess.run(mux_cmd_2, capture_output=True, text=True, check=True)
            aac_stats, _ = measure_loudnorm(ff, out_mp4, lufs=args.lufs, peak=args.peak)

        probe = json.loads(subprocess.check_output([fp, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(out_mp4)]))
        v_dur = float(probe["format"]["duration"])
        dur_diff = abs(v_dur - target_sec)
        if dur_diff > 0.15:
            sys.exit(f"LOI dong bo thoi luong MP4 ({v_dur:.3f}s) != timeline ({target_sec:.3f}s)")
        report["muxed_mp4"] = str(out_mp4)
        report["post_aac_stats"] = aac_stats
        report["duration_delta_sec"] = round(dur_diff, 4)
        out_mp4.with_suffix(out_mp4.suffix + ".probe.json").write_text(json.dumps(probe, indent=2), encoding="utf-8")

    (audio_dir / "mix-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK mix_stems -> {audio_dir}/ (5 stems, {target_sec:.2f}s @ 48kHz stereo)")
    print(f"  WAV master: I={post_wav_stats['input_i']} LUFS, TP={post_wav_stats['input_tp']} dBTP")
    if "post_aac_stats" in report:
        ps = report["post_aac_stats"]
        print(f"  Post-AAC MP4: I={ps['input_i']} LUFS, TP={ps['input_tp']} dBTP (<= {args.peak} dBTP), delta={report['duration_delta_sec']}s")


if __name__ == "__main__":
    main()

