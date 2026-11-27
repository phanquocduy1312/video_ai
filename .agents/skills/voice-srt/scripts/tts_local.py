#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tts_local.py — Automatic Vietnamese Voice Studio 3.0 (100% offline, VieNeu-TTS Apache-2.0).

Tinh nang:
  - Khoa phien ban SDK & model theo profiles/tts-lock.json.
  - Cau hinh giong bang JSON (profiles/voice-config.json): 1 giong ke hoac da giong theo nhan vat.
  - Chuan hoa so, ten rieng, tu viet tat, tu nuoc ngoai truoc khi tao giong (giu nguyen chu dep cho SRT).
  - Cache am thanh theo (text, voice, speed, model_rev, sdk_ver) -> chi tao lai cau thay doi.
  - Tao timeline.json & all.srt truc tiep tu THOI LUONG AM THANH THUC TE (build-timeline), khong chong giong.
  - Xuat rieng narration.wav (loi ke), dialogue.wav (thoai nhan vat), narrator.wav (tong hop), stems.json,
    va viseme-hints.json tu vieneu_utils.phonemize_text (co bao cao trung thuc, khong gia danh CTC alignment).

Lenh:
  list           Liet ke giong preset co san.
  calib          Doc calib.srt de do ho so giong bang srt_tool.py measure.
  synth          Tong hop tu all.srt da co (tuong thich Film Kit 2.1).
  build-timeline Tu lines.json -> cache TTS -> do thoi luong that -> all.srt + timeline.json + stems + viseme-hints.
"""
import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from srt_tool import fix_numbers, fmt_time, lint, parse_srt, slug, write_srt  # noqa: E402


ROOT = Path(__file__).resolve().parents[4]


def require_tts_deps():
    try:
        import numpy as np  # noqa: F401
        import soundfile as sf  # noqa: F401
        from vieneu import Vieneu  # noqa: F401
    except ImportError as exc:
        venv_py = ROOT / ".venv-tts" / "bin" / "python"
        hint = f"\nHay chay bang: {venv_py} {sys.argv[0]} ..." if venv_py.exists() else ""
        sys.exit(f"Thieu thu vien TTS cuc bo ({exc}).{hint}")


def load_lock(lock_path=None):
    p = Path(lock_path) if lock_path else (ROOT / "profiles" / "tts-lock.json")
    if not p.exists():
        return {"sdk_version": "unknown", "model_rev": "unknown"}
    d = json.loads(p.read_text(encoding="utf-8-sig"))
    models = d.get("models") or []
    return {
        "sdk_version": d.get("sdk", {}).get("version", "unknown"),
        "model_rev": models[0].get("revision", "unknown") if models else "unknown",
        "license": d.get("sdk", {}).get("license", "unknown"),
    }


def load_voice_config(cfg_path=None):
    p = Path(cfg_path) if cfg_path else (ROOT / "profiles" / "voice-config.json")
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8-sig"))
    return {
        "mode": "single",
        "default_voice": "Ngọc Huyền",
        "speed": 1.0,
        "sample_rate": 48000,
        "target_rms_db": -17.5,
        "cache_dir": "cache/tts",
        "timing": {"start": 0.25, "gap": 0.26, "pad_after": 0.16, "min_duration": 0.9, "tail": 0.9},
        "characters": {},
        "pronunciation_map": {},
    }


def normalize_for_tts(text, pron_map=None):
    """Chuan hoa van ban truoc khi dua vao TTS (khong lam thay doi phu de SRT)."""
    out = fix_numbers(text.strip())
    if pron_map:
        for src, dst in pron_map.items():
            # Thay the theo ranh gioi tu de khong pha vo tu tieng Viet
            out = re.sub(rf"(?<!\w){re.escape(src)}(?!\w)", dst, out)
    out = re.sub(r"\s+", " ", out).strip()
    return out


def extract_viseme_sequence(text):
    """Trich xuat chuoi viseme uoc luong tu am vi IPA tieng Viet (vieneu_utils.phonemize_text).
    Day la du lieu dinh huong nguyen am/phu am (khong phai CTC forced alignment theo khung am thanh).
    """
    try:
        from vieneu_utils.phonemize_text import phonemize_text
        ipa = phonemize_text(text) or ""
    except Exception:
        ipa = text.lower()

    # Chia theo am tiet (tu) de giu nhip tu nhien cho tung tieng tieng Viet
    tokens = [tok for tok in re.split(r"\s+", ipa.strip()) if tok]
    seq = []
    for tok in tokens:
        if any(c in tok for c in ("a", "ă", "â", "ɑ", "ɐ", "ɔ", "ɒ", "ɛ", "æ")):
            seq.append("A")  # mo rong
        elif any(c in tok for c in ("o", "ô", "ơ", "u", "ư", "ʊ", "ɤ")):
            seq.append("O")  # tron moi / mo rong vua
        elif any(c in tok for c in ("e", "ê", "i", "ɪ", "ə", "ɯ")):
            seq.append("E")  # mo vua
        elif any(c in tok for c in ("p", "b", "m")):
            seq.append("M")  # khep moi
        else:
            seq.append("E")
    return seq or ["E"]


def trim_silence(audio, sr, thresh_db=-42.0, pad_pre_ms=10.0, pad_post_ms=20.0):
    import numpy as np

    audio = np.asarray(audio, dtype=np.float32)
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if len(audio) == 0:
        return audio

    thresh = 10.0 ** (thresh_db / 20.0)
    win = max(1, int(sr * 0.01))
    n_blocks = (len(audio) + win - 1) // win
    padded = np.pad(np.abs(audio), (0, n_blocks * win - len(audio)))
    block_max = padded.reshape(n_blocks, win).max(axis=1)
    active = np.where(block_max >= thresh)[0]
    if len(active) == 0:
        return audio

    pre = int(sr * pad_pre_ms / 1000.0)
    post = int(sr * pad_post_ms / 1000.0)
    i0 = max(0, int(active[0] * win) - pre)
    i1 = min(len(audio), int((active[-1] + 1) * win) + post)
    clip = audio[i0:i1].copy()

    fin = min(len(clip) // 4, int(sr * 0.005))
    fout = min(len(clip) // 4, int(sr * 0.015))
    if fin > 1:
        clip[:fin] *= np.linspace(0.0, 1.0, fin, dtype=np.float32)
    if fout > 1:
        clip[-fout:] *= np.linspace(1.0, 0.0, fout, dtype=np.float32)
    return clip


def normalize_clip(audio, target_rms_db=-17.5, peak_limit=0.90):
    import numpy as np

    if len(audio) == 0:
        return audio
    rms = float(np.sqrt(np.mean(audio * audio)))
    if rms < 1e-6:
        return audio
    target_rms = 10.0 ** (target_rms_db / 20.0)
    gain = min(target_rms / rms, 4.0)
    out = audio * gain
    peak = float(np.max(np.abs(out)))
    if peak > peak_limit:
        out = out * (peak_limit / peak)
    return out.astype(np.float32)


def resample_or_tempo(audio, in_sr, out_sr, speed=1.0):
    import numpy as np
    import soundfile as sf

    if in_sr == out_sr and abs(speed - 1.0) < 1e-3:
        return np.asarray(audio, dtype=np.float32)

    ff = shutil.which("ffmpeg")
    if not ff:
        sys.exit("Can ffmpeg de resample hoac doi toc do giong doc.")

    filters = []
    rem = float(speed)
    while rem > 2.0:
        filters.append("atempo=2.0")
        rem /= 2.0
    while rem < 0.5:
        filters.append("atempo=0.5")
        rem /= 0.5
    if abs(rem - 1.0) >= 1e-3:
        filters.append(f"atempo={rem:.4f}")

    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / "in.wav"
        dst = Path(td) / "out.wav"
        sf.write(str(src), audio, in_sr, subtype="PCM_16")
        cmd = [ff, "-v", "error", "-y", "-i", str(src)]
        if filters:
            cmd += ["-af", ",".join(filters)]
        cmd += ["-ac", "1", "-ar", str(out_sr), "-c:a", "pcm_s16le", str(dst)]
        subprocess.run(cmd, check=True)
        data, _ = sf.read(str(dst), dtype="float32")
        return np.asarray(data, dtype=np.float32)


def cached_synth_clip(tts_holder, text, voice, out_sr, speed, target_rms_db, cache_dir, lock_info, no_cache=False):
    """Tong hop 1 cau co cache theo noi dung + giong + model + toc do."""
    import numpy as np
    import soundfile as sf

    key_payload = json.dumps(
        {
            "text": text,
            "voice": voice,
            "speed": round(float(speed), 3),
            "sr": int(out_sr),
            "rms_db": round(float(target_rms_db), 2),
            "sdk": lock_info.get("sdk_version"),
            "model_rev": lock_info.get("model_rev"),
        },
        ensure_ascii=False,
        sort_keys=True,
    )
    digest = hashlib.sha256(key_payload.encode("utf-8")).hexdigest()[:20]
    cache_path = Path(cache_dir) / f"{slug(voice)}-{digest}.wav"

    if not no_cache and cache_path.exists():
        data, sr = sf.read(str(cache_path), dtype="float32")
        if sr == out_sr:
            return np.asarray(data, dtype=np.float32), True

    if tts_holder[0] is None:
        from vieneu import Vieneu
        tts_holder[0] = Vieneu()
    tts = tts_holder[0]
    audio = tts.infer(text=text, voice=voice)
    audio = resample_or_tempo(audio, tts.sample_rate, out_sr, speed=speed)
    audio = trim_silence(audio, out_sr)
    audio = normalize_clip(audio, target_rms_db=target_rms_db)

    if not no_cache:
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        sf.write(str(cache_path), audio, out_sr, subtype="PCM_16")
    return audio, False


def cmd_list(args):
    require_tts_deps()
    from vieneu import Vieneu

    tts = Vieneu()
    presets = tts.list_preset_voices()
    print(f"VieNeu-TTS ({type(tts).__name__}, {tts.sample_rate} Hz) — {len(presets)} giong co san:\n")
    for item in presets:
        if isinstance(item, (tuple, list)) and len(item) >= 2:
            desc, vid = item[0], item[1]
        elif isinstance(item, dict):
            vid = item.get("id") or item.get("name") or str(item)
            desc = item.get("description") or ""
        else:
            vid, desc = str(item), ""
        if args.female and ("Nữ" not in str(desc) and "nu" not in str(desc).lower()):
            continue
        print(f"  - {vid:<14} | {desc}")


def render_srt_to_wav(srt_path, out_wav, voice, speed=1.0, target_sr=48000,
                      timeline_path=None, speaker=None, allow_overflow=False,
                      target_rms_db=-17.5, check_cue_end=True, cache_dir=None, no_cache=False, pron_map=None):
    require_tts_deps()
    import numpy as np
    import soundfile as sf

    entries = parse_srt(str(srt_path))
    if not entries:
        sys.exit(f"File SRT rong: {srt_path}")

    timeline = None
    src_map = {}
    if timeline_path and Path(timeline_path).exists():
        timeline = json.loads(Path(timeline_path).read_text(encoding="utf-8-sig"))
        tl_lines = timeline.get("lines", [])
        if speaker:
            tl_lines = [l for l in tl_lines if l.get("speaker") == speaker]
        if len(tl_lines) == len(entries):
            src_map = {i + 1: l.get("source_line") for i, l in enumerate(tl_lines)}

    lock_info = load_lock()
    cdir = Path(cache_dir) if cache_dir else (ROOT / "cache" / "tts")
    tts_holder = [None]
    clips = []
    overflows = []
    max_sample_end = 0
    hits = 0

    for idx, e in enumerate(entries, 1):
        norm_text = normalize_for_tts(e["text"], pron_map)
        clip, from_cache = cached_synth_clip(tts_holder, norm_text, voice, target_sr, speed, target_rms_db, cdir, lock_info, no_cache=no_cache)
        if from_cache:
            hits += 1
        dur = len(clip) / target_sr
        start_t = e["start"] + 0.01
        end_t = start_t + dur
        slot = e["end"] - e["start"]
        next_start = entries[idx]["start"] if idx < len(entries) else None

        limit = e["end"] + 0.025 if check_cue_end else (next_start - 0.05 if next_start is not None else float("inf"))
        status = "CACHE" if from_cache else "OK"
        if end_t > limit:
            over = end_t - e["end"]
            suggest_slack = round(max(0.4, over + 0.35), 2)
            status = f"TRAN +{over:.2f}s"
            overflows.append({
                "line": idx,
                "source_line": src_map.get(idx),
                "start": e["start"],
                "slot": round(slot, 2),
                "speech": round(dur, 2),
                "overflow": round(over, 2),
                "suggest_slack": suggest_slack,
                "text": e["text"],
            })
        elif next_start is not None and end_t > next_start - 0.05:
            over = end_t - (next_start - 0.05)
            status = f"CHAM CAU SAU +{over:.2f}s"
            overflows.append({
                "line": idx,
                "source_line": src_map.get(idx),
                "start": e["start"],
                "slot": round(slot, 2),
                "speech": round(dur, 2),
                "overflow": round(over, 2),
                "suggest_slack": round(max(0.5, over + 0.4), 2),
                "text": e["text"],
            })

        i0 = int(round(start_t * target_sr))
        max_sample_end = max(max_sample_end, i0 + len(clip))
        clips.append((i0, clip))
        print(f"  [{idx:02d}/{len(entries):02d}] {fmt_time(e['start'])} | o {slot:4.2f}s | giong {dur:4.2f}s | {status:<14} | {e['text'][:55]}")

    if timeline and isinstance(timeline.get("duration"), (int, float)) and timeline["duration"] > 0:
        total_samples = int(round(float(timeline["duration"]) * target_sr))
    else:
        last_end = max(e["end"] for e in entries)
        total_samples = max(int(round((last_end + 0.5) * target_sr)), max_sample_end + int(0.1 * target_sr))

    if max_sample_end > total_samples and (not overflows or allow_overflow):
        total_samples = max_sample_end + int(0.05 * target_sr)

    canvas = np.zeros(total_samples, dtype=np.float32)
    for i0, clip in clips:
        end_idx = min(total_samples, i0 + len(clip))
        if end_idx > i0:
            canvas[i0:end_idx] += clip[: end_idx - i0]

    peak = float(np.max(np.abs(canvas))) if len(canvas) else 0.0
    if peak > 0.95:
        canvas *= 0.95 / peak

    out_path = Path(out_wav)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_path), canvas, target_sr, subtype="PCM_16")
    print(f"\nDa ghi {out_path} ({total_samples / target_sr:.2f}s, {target_sr} Hz mono 16-bit, peak {min(peak, 0.95):.3f}, cache hit {hits}/{len(entries)}).")

    if overflows:
        print(f"\nCO {len(overflows)} DONG BI TRAN O SRT:")
        for o in overflows:
            where = f"dong goc {o['source_line']} trong lines.json" if o.get("source_line") else f"dong SRT {o['line']}"
            print(f"  ! Dong {o['line']} ({o['speech']:.2f}s > o {o['slot']:.2f}s): them \"slack\": {o['suggest_slack']} vao {where}")
        if not allow_overflow:
            return 2
    return 0


def cmd_calib(args):
    cfg = load_voice_config(args.config)
    return render_srt_to_wav(
        srt_path=args.srt,
        out_wav=args.out,
        voice=args.voice,
        speed=args.speed,
        target_sr=args.sr,
        check_cue_end=False,
        allow_overflow=False,
        cache_dir=ROOT / cfg.get("cache_dir", "cache/tts"),
        no_cache=args.no_cache,
        pron_map=cfg.get("pronunciation_map"),
    )


def cmd_synth(args):
    cfg = load_voice_config(args.config)
    srt_p = Path(args.srt).resolve()
    tl_p = Path(args.timeline).resolve() if args.timeline else (srt_p.parent / "timeline.json")
    rc = render_srt_to_wav(
        srt_path=srt_p,
        out_wav=args.out,
        voice=args.voice,
        speed=args.speed,
        target_sr=args.sr,
        timeline_path=tl_p if tl_p.exists() else None,
        speaker=args.speaker,
        allow_overflow=args.allow_overflow,
        target_rms_db=args.rms_db,
        check_cue_end=True,
        cache_dir=ROOT / cfg.get("cache_dir", "cache/tts"),
        no_cache=args.no_cache,
        pron_map=cfg.get("pronunciation_map"),
    )
    if args.stems_out:
        stems_p = Path(args.stems_out).resolve()
        out_p = Path(args.out).resolve()
        rel = os.path.relpath(out_p, stems_p.parent).replace("\\", "/")
        stems_p.parent.mkdir(parents=True, exist_ok=True)
        stems = {}
        if stems_p.exists() and args.merge_stems:
            stems = json.loads(stems_p.read_text(encoding="utf-8-sig"))
        stems[args.speaker] = rel
        stems_p.write_text(json.dumps(stems, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Da ghi {stems_p}: {stems}")
    return rc


def cmd_build_timeline(args):
    """Voice Studio 3.0: Tong hop giong that (co cache) -> do thoi luong thuc te -> tao all.srt, timeline.json,
    narration.wav, dialogue.wav, stems.json va viseme-hints.json khong bao gio chong/tran giong."""
    require_tts_deps()
    import numpy as np
    import soundfile as sf

    film_dir = Path(args.film).resolve()
    lines_path = film_dir / "lines.json"
    if not lines_path.exists():
        sys.exit(f"Khong thay {lines_path}")

    cfg = load_voice_config(args.config)
    lock_info = load_lock(cfg.get("lock_file"))
    sr = int(args.sr or cfg.get("sample_rate", 48000))
    rms_db = float(args.rms_db if args.rms_db is not None else cfg.get("target_rms_db", -17.5))
    cache_dir = ROOT / cfg.get("cache_dir", "cache/tts")
    timing = cfg.get("timing", {})
    t_start = float(args.start if args.start is not None else timing.get("start", 0.25))
    t_gap = float(args.gap if args.gap is not None else timing.get("gap", 0.26))
    t_pad = float(args.pad_after if args.pad_after is not None else timing.get("pad_after", 0.16))
    t_min = float(timing.get("min_duration", 0.9))
    t_tail = float(args.tail if args.tail is not None else timing.get("tail", 0.9))
    pron_map = cfg.get("pronunciation_map") or {}
    mode = args.mode or cfg.get("mode", "single")
    default_voice = args.voice or cfg.get("default_voice", "Ngọc Huyền")
    default_speed = float(args.speed if args.speed is not None else cfg.get("speed", 1.0))
    char_cfg = cfg.get("characters") or {}

    raw_data = json.loads(lines_path.read_text(encoding="utf-8-sig"))
    raw_lines = raw_data["lines"] if isinstance(raw_data, dict) else raw_data
    fps = int(raw_data.get("fps", 30)) if isinstance(raw_data, dict) else 30

    warnings = []
    tts_holder = [None]
    rendered_items = []
    cache_hits = 0

    for idx, ln in enumerate(raw_lines, 1):
        if isinstance(ln, str):
            ln = {"text": ln}
        text = (ln.get("text") or "").strip()
        if not text:
            continue
        display_text = fix_numbers(text) if args.fix_numbers else text
        for w in lint(display_text):
            warnings.append(f"Dong {idx}: {w}")

        spk = ln.get("speaker", "narrator")
        char_id = ln.get("character")
        # Chon giong theo cau hinh single hay multi
        if mode == "multi" and char_id and char_id in char_cfg:
            v_name = char_cfg[char_id].get("voice", default_voice)
            v_speed = float(char_cfg[char_id].get("speed", default_speed))
            voice_role = char_id
        elif mode == "multi" and spk in char_cfg:
            v_name = char_cfg[spk].get("voice", default_voice)
            v_speed = float(char_cfg[spk].get("speed", default_speed))
            voice_role = spk
        else:
            v_name = default_voice
            v_speed = default_speed
            voice_role = spk

        tts_text = normalize_for_tts(display_text, pron_map)
        clip, hit = cached_synth_clip(tts_holder, tts_text, v_name, sr, v_speed, rms_db, cache_dir, lock_info, no_cache=args.no_cache)
        if hit:
            cache_hits += 1
        actual_dur = len(clip) / sr
        vis_seq = extract_viseme_sequence(tts_text)
        rendered_items.append({
            "source_line": idx,
            "raw": ln,
            "speaker": voice_role,
            "voice": v_name,
            "speed": v_speed,
            "display_text": display_text,
            "tts_text": tts_text,
            "clip": clip,
            "actual_dur": actual_dur,
            "visemes": vis_seq,
            "from_cache": hit,
            "is_dialogue": bool(char_id),
        })
        tag = "CACHE" if hit else "SYNTH"
        print(f"  [{idx:02d}/{len(raw_lines):02d}] {tag} | {v_name:<10} | {actual_dur:4.2f}s | {display_text[:58]}")

    if warnings and args.strict:
        sys.exit("Canh bao loi thoai (--strict):\n" + "\n".join("  ! " + w for w in warnings))

    # Dat moc thoi gian TU THOI LUONG AM THANH THUC TE (khong uoc doan, khong chong giong)
    t = t_start
    tl_lines = []
    viseme_hints = {}
    for i, it in enumerate(rendered_items, 1):
        ln = it["raw"]
        t += float(ln.get("pause_before", 0) or 0)
        slot = max(t_min, it["actual_dur"] + t_pad, float(ln.get("min_duration", 0) or 0))
        slot += float(ln.get("slack", 0) or 0)
        start = round(t, 3)
        end = round(t + slot, 3)
        extras = {
            k: v for k, v in ln.items()
            if k not in ("id", "text", "speaker", "start", "end", "start_frame", "end_frame",
                         "predicted_speech", "actual_speech", "pause_before", "pause_after", "min_duration", "slack")
        }
        tl_lines.append({
            "id": i,
            "speaker": it["speaker"],
            "text": it["display_text"],
            "start": start,
            "end": end,
            "start_frame": int(round(start * fps)),
            "end_frame": int(round(end * fps)),
            "predicted_speech": round(it["actual_dur"], 3),
            "actual_speech": round(it["actual_dur"], 3),
            "source_line": it["source_line"],
            **extras,
        })
        viseme_hints[str(i)] = {
            "speaker": it["speaker"],
            "start": start,
            "end": end,
            "actual_speech": round(it["actual_dur"], 3),
            "syllable_visemes": it["visemes"],
        }
        it["start"] = start
        it["end"] = end
        t = end + t_gap + float(ln.get("pause_after", 0) or 0)

    total_dur = round(t + t_tail, 3)
    total_frames = int(round(total_dur * fps))
    total_samples = int(round(total_dur * sr))

    # Ghi subs/all.srt, subs/timeline.json, subs/viseme-hints.json
    subs_dir = film_dir / "subs"
    subs_dir.mkdir(parents=True, exist_ok=True)
    for old in os.listdir(subs_dir):
        if (old.startswith("voice-") and old.endswith(".srt")) or old == "voice-sync.json":
            os.remove(subs_dir / old)

    write_srt(str(subs_dir / "all.srt"), tl_lines, bom=False)
    speakers = sorted({o["speaker"] for o in tl_lines}, key=lambda s: [o["speaker"] for o in tl_lines].index(s))
    spk_info = {}
    for s in speakers:
        v_used = next((it["voice"] for it in rendered_items if it["speaker"] == s), default_voice)
        fn = "all.srt" if len(speakers) == 1 else f"voice-{slug(s)}.srt"
        if len(speakers) > 1:
            write_srt(str(subs_dir / fn), [o for o in tl_lines if o["speaker"] == s], bom=False)
        spk_info[s] = {"profile": f"vieneu-{slug(v_used)}.json", "voice": f"VieNeu-TTS: {v_used}", "srt": fn}

    src_sha = hashlib.sha256(lines_path.read_bytes()).hexdigest()
    timeline = {
        "source_sha256": src_sha,
        "fps": fps,
        "duration": total_dur,
        "duration_frames": total_frames,
        "timing_source": "real-audio-measured",
        "tts_lock": lock_info,
        "speakers": spk_info,
        "lines": tl_lines,
    }
    (subs_dir / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (subs_dir / "viseme-hints.json").write_text(
        json.dumps(
            {
                "timeline_sha256": hashlib.sha256((subs_dir / "timeline.json").read_bytes()).hexdigest(),
                "method": "vietnamese-ipa-phoneme-viseme-hints (energy-gated by sync_voice.py; NOT CTC acoustic forced alignment)",
                "lines": viseme_hints,
            },
            ensure_ascii=False,
            indent=2,
        ) + "\n",
        encoding="utf-8",
    )

    # Xuat stem giong theo tung role + tach rieng audio/narration.wav va audio/dialogue.wav
    voice_dir = film_dir / "voice"
    audio_dir = film_dir / "audio"
    voice_dir.mkdir(parents=True, exist_ok=True)
    audio_dir.mkdir(parents=True, exist_ok=True)

    role_buffers = {s: np.zeros(total_samples, dtype=np.float32) for s in speakers}
    narr_buf = np.zeros(total_samples, dtype=np.float32)
    dial_buf = np.zeros(total_samples, dtype=np.float32)

    for it in rendered_items:
        i0 = int(round((it["start"] + 0.01) * sr))
        clip = it["clip"]
        i1 = min(total_samples, i0 + len(clip))
        if i1 > i0:
            seg = clip[: i1 - i0]
            role_buffers[it["speaker"]][i0:i1] += seg
            if it["is_dialogue"]:
                dial_buf[i0:i1] += seg
            else:
                narr_buf[i0:i1] += seg

    stems_map = {}
    for s, buf in role_buffers.items():
        peak = float(np.max(np.abs(buf))) if len(buf) else 0.0
        if peak > 0.95:
            buf *= 0.95 / peak
        fn = f"{slug(s)}.wav"
        sf.write(str(voice_dir / fn), buf, sr, subtype="PCM_16")
        stems_map[s] = fn
    (voice_dir / "stems.json").write_text(json.dumps(stems_map, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Ghi rieng narration.wav va dialogue.wav (stereo 48kHz chuan stem phong thu)
    sf.write(str(audio_dir / "narration.wav"), np.column_stack([narr_buf, narr_buf]), sr, subtype="PCM_16")
    sf.write(str(audio_dir / "dialogue.wav"), np.column_stack([dial_buf, dial_buf]), sr, subtype="PCM_16")

    mm, ss = divmod(total_dur, 60)
    print(f"\nXONG Voice Studio 3.0 ({film_dir.name}): {len(tl_lines)} dong, {int(mm)} phut {ss:.2f} giay ({total_frames} frames @ {fps}fps).")
    print(f"  Cache hit: {cache_hits}/{len(rendered_items)} | Role stems: {stems_map}")
    print(f"  Da xuat: subs/all.srt, subs/timeline.json, subs/viseme-hints.json, audio/narration.wav, audio/dialogue.wav")
    return 0


def main():
    ap = argparse.ArgumentParser(description="Vietnamese Voice Studio 3.0 (VieNeu-TTS Apache-2.0, 100% offline)")
    sub = ap.add_subparsers(dest="cmd", required=True)

    ls = sub.add_parser("list", help="liet ke giong preset co san")
    ls.add_argument("--female", action="store_true")

    cb = sub.add_parser("calib", help="doc calib.srt de hieu chinh ho so giong")
    cb.add_argument("--voice", required=True)
    cb.add_argument("--srt", default="profiles/calib/calib.srt")
    cb.add_argument("--out", required=True)
    cb.add_argument("--speed", type=float, default=1.0)
    cb.add_argument("--sr", type=int, default=48000)
    cb.add_argument("--config", default="")
    cb.add_argument("--no-cache", action="store_true")

    sy = sub.add_parser("synth", help="tong hop stem tu all.srt da co")
    sy.add_argument("--srt", required=True)
    sy.add_argument("--voice", required=True)
    sy.add_argument("--out", required=True)
    sy.add_argument("--timeline", default="")
    sy.add_argument("--speaker", default="narrator")
    sy.add_argument("--stems-out", default="")
    sy.add_argument("--merge-stems", action="store_true")
    sy.add_argument("--speed", type=float, default=1.0)
    sy.add_argument("--sr", type=int, default=48000)
    sy.add_argument("--rms-db", type=float, default=-17.5)
    sy.add_argument("--allow-overflow", action="store_true")
    sy.add_argument("--config", default="")
    sy.add_argument("--no-cache", action="store_true")

    bt = sub.add_parser("build-timeline", help="tong hop TTS co cache -> tao all.srt, timeline.json, narration.wav, dialogue.wav tu thoi luong thuc te")
    bt.add_argument("film", help="thu muc phim, vd films/tong-tai-tap-01")
    bt.add_argument("--config", default="", help="profiles/voice-config.json")
    bt.add_argument("--voice", default="", help="ghi de ten giong mac dinh")
    bt.add_argument("--mode", choices=["single", "multi"], default="")
    bt.add_argument("--speed", type=float, default=None)
    bt.add_argument("--sr", type=int, default=None)
    bt.add_argument("--rms-db", type=float, default=None)
    bt.add_argument("--start", type=float, default=None)
    bt.add_argument("--gap", type=float, default=None)
    bt.add_argument("--pad-after", type=float, default=None)
    bt.add_argument("--tail", type=float, default=None)
    bt.add_argument("--fix-numbers", action="store_true")
    bt.add_argument("--strict", action="store_true")
    bt.add_argument("--no-cache", action="store_true")

    a = ap.parse_args()
    rc = {"list": cmd_list, "calib": cmd_calib, "synth": cmd_synth, "build-timeline": cmd_build_timeline}[a.cmd](a)
    sys.exit(rc or 0)


if __name__ == "__main__":
    main()
