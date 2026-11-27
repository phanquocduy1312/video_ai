#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
srt_tool.py - Tao phu de SRT chuan de long giong bang Text-to-speech cua CapCut,
dong thoi xuat timeline.json de video dung chung moc thoi gian.

Lenh:
  calib    Tao file SRT doc thu de hieu chinh mot giong CapCut.
  measure  Do file am thanh hieu chinh xuat tu CapCut -> ho so giong (profile).
  build    Tu lines.json -> all.srt, voice-<giong>.srt, timeline.json.
  check    Do file giong da tao trong CapCut: bao cau bi lo sang cau sau hoac bi thieu.

Chi can Python 3.8+ va ffmpeg (trong PATH, hoac --ffmpeg, hoac goi imageio-ffmpeg).
"""
import argparse
import hashlib
import math
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from datetime import datetime

# ---------------------------------------------------------------------------
# Cau doc thu: do dai va dau cau da dang de do toc do doc chinh xac.
CALIB_LINES = [
    "Đêm nay trời lạnh quá.",
    "Cậu có nghe thấy tiếng gì không?",
    "Đi thôi.",
    "Tớ không biết, nhưng hình như có ai đó đang đi sau lưng mình.",
    "Căn nhà cuối hẻm đã bỏ hoang hơn mười năm, chẳng ai dám bước vào.",
    "Không sao đâu.",
    "Lan đứng im, tay run run, mắt nhìn chằm chằm vào cánh cửa đang hé mở.",
    "Ai đó?",
    "Nếu bây giờ quay lại thì vẫn còn kịp, nhưng tôi lại tò mò muốn biết bên trong có gì.",
    "Tiếng bước chân dừng lại. Rồi tất cả chìm vào im lặng.",
    "Bà ngoại từng dặn, đã qua mười hai giờ đêm thì tuyệt đối không được soi gương, không được gọi tên ai, và không được quay đầu lại.",
    "Tôi hiểu rồi, chúng ta về thôi.",
]

WORD_RE = re.compile(r"\w+", re.UNICODE)
PAUSE_RE = re.compile(r"\.\.\.|…|[,;:—–.!?]")
TRAIL_RE = re.compile(r"[\s.!?…\"'”’»)\]]+$")
SPLIT_STRONG = re.compile(r"(\.\.\.|…|[.!?])(?=\s)")
SPLIT_WEAK = re.compile(r"([,;:—–])(?=\s)")


def count_syllables(text):
    return len(WORD_RE.findall(text))


def count_pauses(text):
    inner = TRAIL_RE.sub("", text.strip())
    return len(PAUSE_RE.findall(inner))


DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]


def _read3(n, full):
    """Doc so 0-999. full=True: doc ca 'khong tram' khi dung sau nhom lon hon."""
    h, t, u = n // 100, (n // 10) % 10, n % 10
    out = []
    if h or full:
        out += [DIGITS[h], "trăm"]
    if t == 0:
        if u and (h or full):
            out += ["linh", DIGITS[u]]
        elif u:
            out.append(DIGITS[u])
    elif t == 1:
        out.append("mười")
        if u == 5:
            out.append("lăm")
        elif u:
            out.append(DIGITS[u])
    else:
        out += [DIGITS[t], "mươi"]
        if u == 1:
            out.append("mốt")
        elif u == 4:
            out.append("tư")
        elif u == 5:
            out.append("lăm")
        elif u:
            out.append(DIGITS[u])
    return out


def read_number(n):
    """Doc so nguyen 0..999 999 999 999 thanh chu tieng Viet."""
    if n == 0:
        return "không"
    groups, units = [], ["", "nghìn", "triệu", "tỷ"]
    while n:
        groups.append(n % 1000)
        n //= 1000
    out = []
    for i in range(len(groups) - 1, -1, -1):
        g = groups[i]
        if g == 0:
            continue
        out += _read3(g, full=i < len(groups) - 1)
        if units[i]:
            out.append(units[i])
    return " ".join(out)


def fix_numbers(text):
    """Doi so nguyen (1-12 chu so, cho phep dau cham phan nghin) thanh chu. So thap phan, gio, ngay de nguyen."""
    def rep(m):
        raw = m.group(0)
        digits = raw.replace(".", "")
        if len(digits) > 12:
            return raw
        return read_number(int(digits))
    return re.sub(r"(?<![\d.,:/])\d{1,3}(?:\.\d{3})+(?![\d.,:/]\d)|(?<![\d.,:/])\d+(?![\d,:/]|\.\d)", rep, text)


def lint(text):
    """Nhung thu TTS se doc sai hoac doc thua."""
    w = []
    if re.search(r"\d", text):
        w.append("có chữ số: viết thành chữ (vd 'mười hai giờ') để giọng đọc đúng")
    if re.search(r"[\[\](){}]", text):
        w.append("có ngoặc: TTS sẽ đọc cả phần trong ngoặc, bỏ ghi chú kiểu [tiếng cửa]")
    if re.search(r"\b[A-ZĐ]{2,}\b", text):
        w.append("có chữ in hoa viết tắt: viết đầy đủ, TTS có thể đánh vần từng chữ")
    if re.search(r"[%&@#/\\*_=+<>~^|]", text):
        w.append("có ký hiệu đặc biệt: viết thành chữ hoặc bỏ")
    if any(ord(c) > 0xFFFF or unicodedata.category(c) == "So" for c in text):
        w.append("có emoji hoặc biểu tượng: bỏ đi")
    if re.match(r"^\s*[^\s:]{1,20}\s*:\s", text):
        w.append("có vẻ có nhãn tên nhân vật ở đầu câu: TTS sẽ đọc cả tên, dùng trường speaker/character")
    return w


# ---------------------------------------------------------------------------
# SRT
def fmt_time(t):
    ms = max(0, int(round(t * 1000)))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def parse_time(s):
    s = s.strip().replace(".", ",")
    h, m, rest = s.split(":")
    sec, ms = rest.split(",")
    return int(h) * 3600 + int(m) * 60 + int(sec) + int(ms.ljust(3, "0")[:3]) / 1000


def parse_srt(path):
    with open(path, encoding="utf-8-sig") as f:
        raw = f.read().replace("\r\n", "\n").replace("\r", "\n")
    entries = []
    for block in re.split(r"\n\s*\n", raw.strip()):
        lines = [l for l in block.split("\n")]
        ti = next((i for i, l in enumerate(lines) if "-->" in l), None)
        if ti is None:
            continue
        a, b = lines[ti].split("-->")
        text = "\n".join(lines[ti + 1:]).strip()
        entries.append({"start": parse_time(a), "end": parse_time(b.split()[0]), "text": text})
    entries.sort(key=lambda e: e["start"])
    return entries


def write_srt(path, entries, bom=False):
    out = []
    for i, e in enumerate(entries, 1):
        out.append(f"{i}\n{fmt_time(e['start'])} --> {fmt_time(e['end'])}\n{e['text'].strip()}\n")
    with open(path, "w", encoding="utf-8-sig" if bom else "utf-8", newline="\n") as f:
        f.write("\n".join(out))


# ---------------------------------------------------------------------------
# Am thanh
def find_ffmpeg(arg):
    if arg:
        return arg
    p = shutil.which("ffmpeg")
    if p:
        return p
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        sys.exit("Không tìm thấy ffmpeg. Cài ffmpeg, hoặc `pip install imageio-ffmpeg`, hoặc truyền --ffmpeg <đường dẫn>.")


def speech_intervals(ffmpeg, audio, noise_db, min_sil):
    """Tra ve danh sach doan co tieng [(bat dau, ket thuc)] va tong thoi luong."""
    if not os.path.exists(audio):
        sys.exit(f"Không thấy file âm thanh: {audio}")
    cmd = [ffmpeg, "-hide_banner", "-i", audio, "-vn",
           "-af", f"silencedetect=noise={noise_db}dB:d={min_sil}", "-f", "null", "-"]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    err = r.stderr
    if r.returncode != 0:
        sys.exit("ffmpeg không giải mã được âm thanh:\n" + err[-800:])
    dur = None
    ts = re.findall(r"time=(\d+):(\d+):(\d+(?:\.\d+)?)", err)
    if ts:  # thoi luong giai ma thuc te, chinh xac hon thong tin trong header mp3
        h, mi, s = ts[-1]
        dur = int(h) * 3600 + int(mi) * 60 + float(s)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", err)
    if dur is None and m:
        dur = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
    if dur is None:
        sys.exit("ffmpeg không đọc được file âm thanh:\n" + err[-800:])
    starts = [float(x) for x in re.findall(r"silence_start:\s*(-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*(-?[\d.]+)", err)]
    speech, t = [], 0.0
    for i, s in enumerate(starts):
        e = ends[i] if i < len(ends) else dur
        s = max(0.0, s)
        if s > t + 1e-3:
            speech.append((t, s))
        t = max(t, e)
    if dur - t > 1e-3:
        speech.append((t, dur))
    # bo cac doan "tieng" qua ngan (nhieu, click, duoi file) - mot tieng noi that dai hon 80ms
    speech = [(s, e) for s, e in speech if e - s >= 0.08]
    return speech, dur


def segments_in(speech, a, b):
    return [(max(s, a), min(e, b)) for s, e in speech if e > a and s < b]


# ---------------------------------------------------------------------------
# Mo hinh thoi luong: giay = base + per_syllable * so_tieng + per_pause * so_cho_ngat
def solve(rows, ys):
    n = len(rows[0])
    A = [[sum(r[i] * r[j] for r in rows) + (1e-9 if i == j else 0) for j in range(n)] for i in range(n)]
    b = [sum(r[i] * y for r, y in zip(rows, ys)) for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(A[r][c]))
        A[c], A[p], b[c], b[p] = A[p], A[c], b[p], b[c]
        if abs(A[c][c]) < 1e-12:
            raise ValueError("singular")
        for r in range(n):
            if r != c:
                f = A[r][c] / A[c][c]
                A[r] = [x - f * y for x, y in zip(A[r], A[c])]
                b[r] -= f * b[c]
    return [b[i] / A[i][i] for i in range(n)]


def fit_model(samples):
    rows = [[1.0, s["syllables"], s["pauses"]] for s in samples]
    ys = [s["duration"] for s in samples]
    try:
        base, per_syl, per_pause = solve(rows, ys)
    except ValueError:
        base, per_syl, per_pause = 0.0, 0.0, 0.0
    if per_pause < 0 or per_syl <= 0:
        base, per_syl = solve([[1.0, s["syllables"]] for s in samples], ys)
        per_pause = 0.0
    model = {"base": base, "per_syllable": per_syl, "per_pause": per_pause}
    errs = [predict(model, s["syllables"], s["pauses"]) - y for s, y in zip(samples, ys)]
    rmse = (sum(e * e for e in errs) / len(errs)) ** 0.5
    return model, rmse, max(abs(e) for e in errs), errs


def predict(model, syl, pauses):
    return model["base"] + model["per_syllable"] * syl + model["per_pause"] * pauses


# ---------------------------------------------------------------------------
def cmd_calib(a):
    t, entries = a.start, []
    for text in CALIB_LINES:
        syl, pz = count_syllables(text), count_pauses(text)
        slot = 2.0 + 0.45 * syl + 0.5 * pz  # rat rong: du cho giong doc cham
        entries.append({"start": t, "end": t + slot - 0.5, "text": text})
        t += slot
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    write_srt(a.out, entries, a.bom)
    print(f"Đã tạo {a.out}: {len(entries)} câu, dài {t:.1f} giây.")
    print("Tiếp theo: nhập file này vào CapCut, chọn TẤT CẢ phụ đề -> Text to speech với giọng và tốc độ sẽ dùng,"
          " rồi xuất âm thanh và chạy lệnh `measure`.")


def cmd_measure(a):
    ff = find_ffmpeg(a.ffmpeg)
    entries = parse_srt(a.srt)
    speech, dur = speech_intervals(ff, a.audio, a.noise, a.min_silence)
    samples, problems = [], []
    for i, e in enumerate(entries):
        w0 = e["start"] - 0.05
        w1 = entries[i + 1]["start"] if i + 1 < len(entries) else dur
        segs = segments_in(speech, w0, w1)
        if not segs:
            problems.append(f"Câu {i + 1}: không thấy tiếng, bỏ qua")
            continue
        if any(s < w1 and en > w1 + 0.05 for s, en in speech):
            problems.append(f"Câu {i + 1}: giọng tràn sang ô kế tiếp, số đo có thể sai")
        end = max(en for _, en in segs)
        samples.append({
            "text": e["text"], "syllables": count_syllables(e["text"]), "pauses": count_pauses(e["text"]),
            "duration": round(end - e["start"], 3), "onset": round(min(s for s, _ in segs) - e["start"], 3),
        })
    if problems:
        sys.exit("Hiệu chỉnh không hợp lệ; cần xuất lại giọng sạch, giữ nguyên timeline:\n" + "\n".join(problems))
    if len(samples) < 6:
        sys.exit("Đo được quá ít câu (<6). Kiểm tra lại file âm thanh có đúng là bản xuất từ calib.srt không.")
    model, rmse, max_err, errs = fit_model(samples)
    for s, er in zip(samples, errs):
        s["error"] = round(er, 3)
    prof = {
        "voice": a.voice, "note": a.note,
        "model": {k: round(v, 4) for k, v in model.items()},
        "rmse": round(rmse, 3), "max_abs_error": round(max_err, 3),
        "syllables_per_second": round(1 / model["per_syllable"], 2),
        "samples": samples, "source_audio": os.path.basename(a.audio),
        "created": datetime.now().isoformat(timespec="seconds"),
    }
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(prof, f, ensure_ascii=False, indent=2)
    print(f"Hồ sơ giọng: {a.out}")
    print(f"  Tốc độ ~{prof['syllables_per_second']} tiếng/giây | base {model['base']:.2f}s | "
          f"ngắt câu +{model['per_pause']:.2f}s | sai số RMSE {rmse:.2f}s, lớn nhất {max_err:.2f}s")
    for p in problems:
        print("  ! " + p)
    if rmse > 0.35:
        print("  ! Sai số khá lớn: kiểm tra CapCut có dùng cùng một giọng và tốc độ cho mọi câu không, rồi đo lại.")


def load_profiles(specs):
    profiles, default = {}, None
    for spec in specs or []:
        if "=" in spec and not os.path.exists(spec):
            name, path = spec.split("=", 1)
        else:
            name, path = None, spec
        with open(path, encoding="utf-8") as f:
            p = json.load(f)
        p["_path"] = path
        if name:
            profiles[name] = p
        else:
            default = p
    if default is None and not profiles:
        sys.exit("Cần ít nhất một --profile (tạo bằng lệnh calib + measure).")
    return profiles, default


def split_text(text):
    """Cat cau qua dai o dau cau gan giua nhat (uu tien dau cham, roi dau phay)."""
    total = count_syllables(text)
    for rx in (SPLIT_STRONG, SPLIT_WEAK):
        best = None
        for m in rx.finditer(text):
            left, right = text[:m.end()].strip(), text[m.end():].strip()
            ls, rs = count_syllables(left), count_syllables(right)
            if ls >= 3 and rs >= 3:
                score = abs(ls - total / 2)
                if best is None or score < best[0]:
                    best = (score, left, right)
        if best:
            return [best[1], best[2]]
    return None


def cmd_build(a):
    with open(a.lines, encoding="utf-8-sig") as f:
        data = json.load(f)
    raw_lines = data["lines"] if isinstance(data, dict) else data
    if not isinstance(raw_lines, list) or not raw_lines:
        sys.exit("lines.json phải có ít nhất một dòng thoại.")
    for key in ("start", "tail", "gap", "safety", "rmse_k", "min_duration", "max_duration"):
        if not math.isfinite(getattr(a, key)) or getattr(a, key) < 0:
            sys.exit(f"Tham số không hợp lệ: {key}")
    fps = a.fps or (data.get("fps") if isinstance(data, dict) else None) or 30
    specs = list(a.profile or [])
    if a.voices:
        with open(a.voices, encoding="utf-8") as f:
            vm = json.load(f)
        base = os.path.dirname(os.path.abspath(a.voices))
        for spk, pth in vm.items():
            pth = pth if os.path.isabs(pth) else os.path.join(base, pth)
            specs.append(pth if spk == "default" else f"{spk}={pth}")
    profiles, default = load_profiles(specs)

    def prof_for(spk):
        p = profiles.get(spk, default)
        if p is None:
            sys.exit(f"Không có hồ sơ giọng cho speaker '{spk}'. Thêm --profile {spk}=<file.json>.")
        if (p.get("demo_only") or "demo" in p.get("voice", "").lower()) and not a.allow_demo:
            sys.exit("Hồ sơ giọng DEMO chỉ dùng thử máy. Hiệu chỉnh CapCut thật hoặc dùng --allow-demo cho phim mẫu.")
        return p

    # Tach cau dai
    lines, warnings = [], []
    for idx, ln in enumerate(raw_lines, 1):
        if isinstance(ln, str):
            ln = {"text": ln}
        for key in ("pause_before", "pause_after", "min_duration", "slack"):
            v = ln.get(key, 0)
            if not isinstance(v, (int, float)) or not math.isfinite(v) or v < 0:
                sys.exit(f"Dòng {idx}: {key} phải là số không âm.")
        text = (ln.get("text") or "").strip()
        if a.fix_numbers:
            text = fix_numbers(text)
        if not text:
            warnings.append(f"Dòng {idx}: trống, bỏ qua")
            continue
        spk = ln.get("speaker", "narrator")
        model = prof_for(spk)["model"]
        parts, queue = [], [text]
        while queue:
            t = queue.pop(0)
            pred = predict(model, count_syllables(t), count_pauses(t))
            if (pred > a.max_duration or len(t) > a.max_chars):
                sp = split_text(t)
                if sp:
                    queue = sp + queue
                    continue
                warnings.append(f"Dòng {idx}: quá dài ({pred:.1f}s) mà không có dấu câu để cắt, nên viết lại ngắn hơn")
            parts.append(t)
        for k, t in enumerate(parts):
            item = dict(ln)
            item["text"] = t
            item["speaker"] = spk
            item["source_line"] = idx
            if k > 0:
                item["pause_before"] = 0
                for cue in ("enter", "sfx", "shake", "reactions", "poses"):
                    item.pop(cue, None)
            if k < len(parts) - 1:
                item["pause_after"] = 0
                item.pop("min_duration", None)
                item.pop("leave", None)
                item.pop("slack", None)
            lines.append(item)
        for w in lint(text):
            warnings.append(f"Dòng {idx}: {w}")

    # Dat moc thoi gian
    t = a.start
    out = []
    for i, ln in enumerate(lines, 1):
        p = prof_for(ln["speaker"])
        syl, pz = count_syllables(ln["text"]), count_pauses(ln["text"])
        pred = predict(p["model"], syl, pz)
        slot = max(a.min_duration, pred * a.safety + a.rmse_k * p.get("rmse", 0.2))
        slot = max(slot, float(ln.get("min_duration", 0) or 0))
        slot += float(ln.get("slack", 0) or 0)  # them thoi gian cho dong bi lo (do lenh check goi y)
        t += float(ln.get("pause_before", 0) or 0)
        start, end = round(t, 3), round(t + slot, 3)
        extras = {k: v for k, v in ln.items() if k not in ("id", "text", "speaker", "start", "end", "start_frame", "end_frame", "predicted_speech", "pause_before", "pause_after", "min_duration", "slack")}
        out.append({"id": i, "speaker": ln["speaker"], "text": ln["text"], "start": start, "end": end,
                    "start_frame": int(round(start * fps)), "end_frame": int(round(end * fps)),
                    "predicted_speech": round(pred, 3), **extras})
        t = end + a.gap + float(ln.get("pause_after", 0) or 0)
    total = round(t + a.tail, 3)

    if not out:
        sys.exit("Không có lời thoại hợp lệ.")
    if fps not in (24, 25, 30, 50, 60):
        sys.exit("FPS phải là 24, 25, 30, 50 hoặc 60.")
    if warnings and a.strict:
        sys.exit("\n".join(warnings))
    roles = {o["speaker"] for o in out}
    if len({slug(r) for r in roles}) != len(roles):
        sys.exit("Tên vai bị trùng sau khi chuyển thành tên file.")
    os.makedirs(a.out_dir, exist_ok=True)
    # Old verified voice must never be silently reused after rebuilding.
    for old in os.listdir(a.out_dir):
        if (old.startswith("voice-") and old.endswith(".srt")) or old == "voice-sync.json":
            os.remove(os.path.join(a.out_dir, old))
    write_srt(os.path.join(a.out_dir, "all.srt"), out, a.bom)
    speakers = sorted({o["speaker"] for o in out}, key=lambda s: [o["speaker"] for o in out].index(s))
    spk_info = {}
    for s in speakers:
        p = prof_for(s)
        info = {"profile": os.path.basename(p["_path"]), "voice": p.get("voice", "")}
        if len(speakers) > 1:
            fn = "voice-" + slug(s) + ".srt"
            write_srt(os.path.join(a.out_dir, fn), [o for o in out if o["speaker"] == s], a.bom)
            info["srt"] = fn
        else:
            info["srt"] = "all.srt"
        spk_info[s] = info
    timeline = {"source_sha256": hashlib.sha256(open(a.lines, "rb").read()).hexdigest(), "fps": fps, "duration": total, "duration_frames": int(round(total * fps)),
                "speakers": spk_info, "lines": out}
    with open(os.path.join(a.out_dir, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    guide = ["HƯỚNG DẪN LỒNG GIỌNG TRONG CAPCUT", "",
             "Kéo video vào timeline tại 0:00, rồi với từng file dưới đây: nhập phụ đề -> chọn hết dòng của rãnh đó",
             "-> Văn bản thành giọng nói -> chọn đúng giọng và tốc độ ghi bên cạnh. Không kéo/cắt đoạn giọng.", ""]
    for sname, info in spk_info.items():
        p = prof_for(sname)
        guide.append(f"- {info['srt']}: giọng \"{p.get('voice') or '?'}\" {('(' + p['note'] + ')') if p.get('note') else ''}")
    with open(os.path.join(a.out_dir, "capcut-guide.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(guide) + "\n")

    m, s = divmod(total, 60)
    print(f"Đã tạo {len(out)} dòng phụ đề, tổng {int(m)} phút {s:.1f} giây, thư mục {a.out_dir}")
    for sname, info in spk_info.items():
        n = sum(1 for o in out if o["speaker"] == sname)
        print(f"  {sname}: {n} dòng -> {info['srt']} (giọng: {info['voice'] or 'chưa ghi tên'})")
    if warnings:
        print(f"\n{len(warnings)} cảnh báo (sửa lời thoại rồi build lại):")
        for w in warnings:
            print("  ! " + w)
    return 1 if (warnings and a.strict) else 0


def slug(s):
    s = unicodedata.normalize("NFD", s.replace("đ", "d").replace("Đ", "D"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower() or "voice"


def cmd_check(a):
    ff = find_ffmpeg(a.ffmpeg)
    entries = parse_srt(a.srt)
    speech, dur = speech_intervals(ff, a.audio, a.noise, a.min_silence)
    src = {}
    tl_path = os.path.join(os.path.dirname(os.path.abspath(a.srt)), "timeline.json")
    if os.path.exists(tl_path):  # map dong SRT -> dong goc trong lines.json
        with open(tl_path, encoding="utf-8") as f:
            tl = json.load(f)["lines"]
        if len(tl) == len(entries):
            src = {i + 1: l.get("source_line") for i, l in enumerate(tl)}
    report, bad = [], 0
    for i, e in enumerate(entries):
        nxt = entries[i + 1]["start"] if i + 1 < len(entries) else None
        w1 = nxt if nxt is not None else dur
        segs = segments_in(speech, e["start"] - a.tol, w1)
        row = {"line": i + 1, "start": e["start"], "text": e["text"]}
        if not segs:
            row["status"] = "THIẾU GIỌNG"
            bad += 1
        elif nxt is not None and any(s < nxt - a.tol and en > nxt + a.tol for s, en in speech):
            row["status"] = "LỐ SANG CÂU SAU"
            row["slot"] = round(nxt - e["start"], 2)
            row["suggest_slack"] = round(max(0.8, (nxt - e["start"]) * 0.5), 2)  # rong tay; check lai sau khi sua
            if src.get(i + 1):
                row["source_line"] = src[i + 1]
            bad += 1
        else:
            end = max(en for _, en in segs)
            row["speech"] = round(end - e["start"], 2)
            row["status"] = "OK"
            if e["end"] - end > 1.5:
                row["status"] = "OK (dư lặng)"
        report.append(row)
    for r in report:
        if not r["status"].startswith("OK") or a.verbose:
            extra = ""
            if "suggest_slack" in r:
                where = f"dòng gốc {r['source_line']} trong lines.json" if r.get("source_line") else "dòng gốc tương ứng"
                extra = f" -> thêm \"slack\": {r['suggest_slack']} vào {where}"
            print(f"  Dòng {r['line']:>4} [{fmt_time(r['start'])}] {r['status']}{extra}: {r['text'][:60]}")
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=2)
    ratio = bad / max(1, len(entries))
    print(f"\nKiểm tra {len(entries)} dòng: {bad} lỗi.")
    if ratio > 0.1:
        print("Hơn 10% số dòng bị lỗi: có thể CapCut đang dùng giọng/tốc độ khác lúc hiệu chỉnh, nên đo lại hồ sơ giọng.")
    return 1 if bad else 0


def main():
    ap = argparse.ArgumentParser(description="Tạo SRT chuẩn cho CapCut Text-to-speech")
    sub = ap.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("calib", help="tạo SRT đọc thử để hiệu chỉnh giọng")
    c.add_argument("--out", default="calib/calib.srt")
    c.add_argument("--start", type=float, default=1.0)
    c.add_argument("--bom", action="store_true", help="ghi UTF-8 có BOM (nếu CapCut hiển thị lỗi dấu)")

    m = sub.add_parser("measure", help="đo âm thanh hiệu chỉnh -> hồ sơ giọng")
    m.add_argument("srt")
    m.add_argument("audio")
    m.add_argument("--out", required=True)
    m.add_argument("--voice", default="", help="tên giọng trong CapCut")
    m.add_argument("--note", default="", help="ghi chú, vd tốc độ 1.0x")

    b = sub.add_parser("build", help="lines.json -> SRT + timeline.json")
    b.add_argument("lines")
    b.add_argument("--profile", action="append", help="file.json (mặc định) hoặc speaker=file.json")
    b.add_argument("--voices", default="", help='profiles/voices.json: {"default": "...json", "tong-tai": "...json"}')
    b.add_argument("--fix-numbers", action="store_true", help="tự đổi số nguyên thành chữ (12 -> mười hai)")
    b.add_argument("--out-dir", default="subs")
    b.add_argument("--fps", type=int, default=0)
    b.add_argument("--start", type=float, default=0.5, help="khoảng trống đầu phim (giây)")
    b.add_argument("--tail", type=float, default=1.0, help="khoảng trống cuối phim (giây)")
    b.add_argument("--gap", type=float, default=0.3, help="khoảng lặng giữa hai dòng (giây)")
    b.add_argument("--safety", type=float, default=1.06, help="hệ số an toàn nhân vào thời lượng dự đoán")
    b.add_argument("--rmse-k", type=float, default=2.0, help="cộng thêm k x sai số của hồ sơ giọng")
    b.add_argument("--min-duration", type=float, default=1.0)
    b.add_argument("--max-duration", type=float, default=7.0, help="dài hơn thì tự cắt ở dấu câu")
    b.add_argument("--max-chars", type=int, default=110)
    b.add_argument("--bom", action="store_true")
    b.add_argument("--allow-demo", action="store_true", help="chỉ cho phim mẫu, không phải giọng thật")
    b.add_argument("--strict", action="store_true", help="trả mã lỗi nếu còn cảnh báo")

    k = sub.add_parser("check", help="kiểm tra file giọng xuất từ CapCut")
    k.add_argument("srt", help="all.srt")
    k.add_argument("audio")
    k.add_argument("--json", default="")
    k.add_argument("--tol", type=float, default=0.08)
    k.add_argument("--verbose", action="store_true")

    for p in (m, k):
        p.add_argument("--ffmpeg", default="")
        p.add_argument("--noise", type=float, default=-35.0, help="ngưỡng im lặng (dB)")
    m.set_defaults(min_silence=0.25)
    k.add_argument("--min-silence", type=float, default=0.12)

    a = ap.parse_args()
    if a.cmd == "measure" and not hasattr(a, "min_silence"):
        a.min_silence = 0.25
    sys.exit({"calib": cmd_calib, "measure": cmd_measure, "build": cmd_build, "check": cmd_check}[a.cmd](a) or 0)


if __name__ == "__main__":
    main()
