---
name: sound-design
description: Thiết kế âm thanh chuyên nghiệp Film Kit 3.0 — Foley theo từng hành động, room-tone/ambience từng địa điểm, stereo pan, fade/crossfade, ducking tự động dưới giọng nói, xuất 5 stem 48kHz riêng biệt (narration, dialogue, music, sfx, final-mix) và mastering -16 LUFS / <= -1.5 dBTP sau mã hóa AAC.
---

# sound-design (Film Kit 3.0)

## Quy tắc bản quyền tuyệt đối
- **Không sử dụng nhạc chưa rõ quyền sử dụng.** Chỉ gắn `"music"` trong `film.json` khi có tệp nhạc bản quyền rõ ràng ghi trong `LICENSE-MANIFEST.md`; nếu không, để `music: null` (`audio/music.wav` sẽ xuất 48 kHz stereo im lặng sạch đúng thời lượng).
- Mọi SFX/room-tone trong `library/sfx/` phải ghi rõ giấy phép trong `library/sfx/manifest.json` (bộ Foley & room-tone cục bộ sinh bởi `tools/gen_sfx_30.py` mang giấy phép CC0 / tự tổng hợp sạch 100%).

## Thư viện âm thanh dùng chung (`library/sfx/`)
- **Room-tone / Ambience (10s loop êm):** `room-sanh`, `room-van-phong`, `room-ca-phe`, `room-dem` (gắn qua `scene.ambience: {"name": "room-sanh", "volume": 0.14}`).
- **Foley hành động:** `buoc-chan`, `va-cham`, `ca-phe-do`, `giay-bay`, `cua-mo`, `cua-bat-tung`, `dat-ly`, `lat-giay`, `tieng-chuong-cua`, `tieng-suyt`, `whoosh`, `ding`.
- **Stereo Pan:** Gắn `"pan": -0.6..+0.6` theo vị trí nhân vật/hành động (vd bước chân di chuyển từ trái sang phải).

## Xuất 5 stem & Mastering chuẩn phát hành (`tools/mix_stems.py`)
```bash
.venv-tts/bin/python tools/mix_stems.py films/<id>
# Sau khi render video MP4:
.venv-tts/bin/python tools/mix_stems.py films/<id> --mux-video films/<id>/out/<id>-final.mp4 films/<id>/out/<id>-final-master.mp4
```
- Xuất đủ 5 stem 48 kHz stereo đồng bộ tuyệt đối thời lượng phim vào `films/<id>/audio/`: `narration.wav`, `dialogue.wav`, `music.wav`, `sfx.wav`, `final-mix.wav` + `mix-report.json`.
- Master 2 pass FFmpeg `loudnorm` mục tiêu **`-16,0 LUFS`** và tự động đo lại true peak **sau mã hóa AAC** đảm bảo **`<= -1,5 dBTP`** và lệch thời lượng `< 0,05s`.
