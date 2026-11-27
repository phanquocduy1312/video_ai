#!/usr/bin/env python3
"""Verify clean voice-only stems on the original timeline; publish real speech windows,
per-frame normalized RMS envelopes, and optional energy-gated phoneme-guided visemes
(or external forced alignment if provided via --align).
Honest reporting: explicitly records whether lip-sync is forced-aligned or energy-gated/RMS fallback.
"""
import argparse, array, hashlib, json, math, shutil, subprocess, tempfile, wave
from pathlib import Path
from srt_tool import speech_intervals, slug


def sha(p):
    with open(p, 'rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest() if hasattr(hashlib, 'file_digest') else hashlib.sha256(f.read()).hexdigest()


def compute_envelope(wav_path: Path, fps: int, total_frames: int):
    """Tinh bien do RMS chuan hoa (0..1) cho tung frame tu WAV 16-bit mono."""
    with wave.open(str(wav_path), 'rb') as w:
        sr = w.getframerate()
        n = w.getnframes()
        raw = w.readframes(n)
    samples = array.array('h')
    samples.frombytes(raw)
    spf = max(1, sr / fps)
    rms = []
    for f in range(total_frames):
        i0 = int(f * spf)
        i1 = min(len(samples), int((f + 1) * spf))
        if i1 <= i0:
            rms.append(0.0)
            continue
        acc = 0.0
        for s in samples[i0:i1]:
            acc += s * s
        rms.append(math.sqrt(acc / (i1 - i0)) / 32768.0)
    peak = sorted(rms)[int(len(rms) * 0.98)] if rms else 1.0
    norm = max(peak, 0.02)
    return [round(min(1.0, v / norm), 3) for v in rms]


def build_energy_gated_visemes(own_lines, measured_windows, env, fps, total_frames, hints_map):
    """Ket hop chuoi viseme IPA cua cau voi cua so co tieng & bien do RMS thuc te.
    Khong bao gio mo mieng trong khoang lang; khong gia danh CTC forced alignment.
    """
    vis = ["X"] * total_frames
    for l in own_lines:
        lid = str(l['id'])
        hint = hints_map.get(lid)
        seq = hint.get("syllable_visemes") if hint else None
        wins = measured_windows.get(lid) or []
        if not seq or not wins:
            continue
        # Gom tat ca cac frame co nang luong tieng noi trong cau nay
        active_frames = []
        for s, e in wins:
            f0 = max(0, int(round(s * fps)))
            f1 = min(total_frames, int(round(e * fps)))
            for f in range(f0, f1):
                if env[f] >= 0.14:
                    active_frames.append(f)
        if not active_frames:
            continue
        n_act = len(active_frames)
        n_seq = len(seq)
        for idx, f in enumerate(active_frames):
            base_v = seq[min(n_seq - 1, int((idx / max(1, n_act)) * n_seq))]
            # Ket hop bien do RMS thuc te de co dong mo tu nhien hon
            amp = env[f]
            if amp < 0.18:
                vis[f] = "X"
            elif amp >= 0.62 and base_v in ("A", "O"):
                vis[f] = base_v
            elif amp >= 0.62:
                vis[f] = "A"
            elif base_v == "M" and amp < 0.35:
                vis[f] = "M"
            else:
                vis[f] = "E"
    return vis


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('film', type=Path)
    ap.add_argument('--stems', required=True, type=Path, help='JSON: role -> audio file path relative to this JSON')
    ap.add_argument('--noise', type=float, default=-40)
    ap.add_argument('--tolerance', type=float, default=.12)
    ap.add_argument('--align', type=Path, default=None, help='Optional external forced-alignment JSON (role -> per-frame visemes)')
    a = ap.parse_args()
    if not -70 <= a.noise <= -15 or not 0 <= a.tolerance <= .25:
        ap.error('Invalid detection settings')
    ff = shutil.which('ffmpeg')
    if not ff:
        ap.error('Install ffmpeg first')
    film = a.film.resolve(); tlp = film/'subs/timeline.json'; dest = film/'subs/voice-sync.json'
    dest.unlink(missing_ok=True)
    tl = json.loads(tlp.read_text(encoding='utf-8-sig'))
    lines = tl['lines']; duration = tl['duration']; fps = int(tl.get('fps', 30))
    total_frames = int(math.ceil(duration * fps))
    if not lines or not math.isfinite(duration) or duration <= 0:
        ap.error('Invalid timeline')
    if tl.get('source_sha256') != sha(film/'lines.json'):
        ap.error('lines.json changed. Rebuild SRT before sync.')
    stems = json.loads(a.stems.read_text(encoding='utf-8-sig'))
    roles = {l['speaker'] for l in lines}
    if set(stems) != roles or len({slug(s) for s in roles}) != len(roles):
        ap.error('Stems must match the exact unique speaker IDs in timeline: '+str(sorted(roles)))

    hints_path = film / 'subs/viseme-hints.json'
    hints_map = {}
    if hints_path.exists():
        hd = json.loads(hints_path.read_text(encoding='utf-8-sig'))
        if hd.get('timeline_sha256') == sha(tlp):
            hints_map = hd.get('lines') or {}

    ext_align = None
    if a.align and a.align.exists():
        ext_align = json.loads(a.align.read_text(encoding='utf-8-sig'))

    target = film/'voice/synced'; target.mkdir(parents=True,exist_ok=True)
    issues=[]; measured={}; tracks=[]; envelopes={}; visemes={}
    onset_errs=[]; offset_margins=[]

    with tempfile.TemporaryDirectory(dir=target) as tmp:
        tmp=Path(tmp)
        for role in sorted(roles):
            original=(a.stems.parent/stems[role]).resolve()
            wave_file=tmp/(slug(role)+'.wav')
            subprocess.run([ff,'-v','error','-y','-i',str(original),'-map','0:a:0','-vn','-ac','1','-ar','48000','-c:a','pcm_s16le',str(wave_file)],check=True)
            intervals, dur=speech_intervals(ff,str(wave_file),a.noise,.10)
            own=[l for l in lines if l['speaker']==role]
            if dur > duration + .25:
                issues.append(f'{role}: audio dài hơn phim ({dur:.2f}s > {duration:.2f}s).')
            assigned=set()
            for l in own:
                start,end=l['start'],l['end']; tol=a.tolerance
                hits=[(i,s,e) for i,(s,e) in enumerate(intervals) if e>start-tol and s<end+tol]
                if not hits:
                    issues.append(f'Dòng {l["id"]} ({role}): thiếu giọng.'); continue
                onset=min(s for _,s,e in hits); offset=max(e for _,s,e in hits)
                if onset < start-tol or onset > start+.35 or offset > end+min(.035,tol):
                    issues.append(f'Dòng {l["id"]} ({role}): lệch hoặc tràn; ô {start:.2f}-{end:.2f}s, giọng {onset:.2f}-{offset:.2f}s.')
                for i,s,e in hits:
                    if i in assigned: issues.append(f'Dòng {l["id"]}: cùng một đoạn âm thanh bị gán hai lần.')
                    assigned.add(i)
                windows=[[round(max(start,s),4),round(min(end,e),4)] for _,s,e in hits if min(end,e)>max(start,s)]
                if not windows: issues.append(f'Dòng {l["id"]}: không có phần giọng trong ô.')
                measured[str(l['id'])]=windows
                onset_errs.append(abs(onset - start) * 1000.0)
                offset_margins.append((end - offset) * 1000.0)
            for i,(s,e) in enumerate(intervals):
                if i not in assigned: issues.append(f'{role}: âm thanh ngoài lời thoại {s:.2f}-{e:.2f}s.')
            tracks.append({'speaker':role,'file':'./voice/synced/'+wave_file.name,'sha256':sha(wave_file),'volume':1.0})
            env = compute_envelope(wave_file, fps, total_frames)
            envelopes[role] = env
            if ext_align and role in ext_align:
                visemes[role] = ext_align[role][:total_frames]
            elif hints_map:
                visemes[role] = build_energy_gated_visemes(own, measured, env, fps, total_frames, hints_map)

        if issues:
            (film/'subs/voice-sync-errors.txt').write_text('\n'.join(issues)+'\n',encoding='utf-8')
            raise SystemExit('\n'.join(issues))
        for p in tmp.glob('*.wav'): shutil.move(str(p),str(target/p.name))
    (film/'subs/voice-sync-errors.txt').unlink(missing_ok=True)

    method = (
        'external-forced-alignment + frame-RMS fallback'
        if ext_align
        else 'energy-gated Vietnamese-IPA viseme mapping + frame-RMS envelope (NOT acoustic CTC forced alignment)'
        if visemes
        else 'silence-detection + frame-RMS envelope (not word/phoneme alignment)'
    )
    metrics = {
        'mean_onset_delta_ms': round(sum(onset_errs) / max(1, len(onset_errs)), 1),
        'max_onset_delta_ms': round(max(onset_errs) if onset_errs else 0.0, 1),
        'min_end_margin_ms': round(min(offset_margins) if offset_margins else 0.0, 1),
    }
    result={
        'timeline_sha256':sha(tlp),
        'tracks':tracks,
        'windows':measured,
        'envelopes':envelopes,
        **({'visemes': visemes} if visemes else {}),
        'alignment_metrics': metrics,
        'method': method,
    }
    dest.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'OK: {len(measured)} dòng, {len(tracks)} giọng ({method}; onset mean {metrics["mean_onset_delta_ms"]}ms). Nghe lại lời thoại trước khi xuất final.')

if __name__=='__main__': main()
