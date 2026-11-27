---
name: voice-srt
description: Automatic Vietnamese Voice Studio 3.0 — sử dụng VieNeu-TTS offline Apache-2.0 (mặc định Ngọc Huyền) với khóa phiên bản SDK/model, cấu hình JSON linh hoạt (1 giọng hoặc đa giọng), chuẩn hóa phát âm, cache theo câu, tạo timeline/SRT từ thời lượng âm thanh thực tế, tách riêng narration.wav & dialogue.wav, viseme năng lượng âm học + RMS dự phòng.
---

# voice-srt (Vietnamese Voice Studio 3.0)

Quản lý toàn bộ luồng giọng nói tự động cục bộ và phụ đề SRT chuẩn UTF-8 cho mọi tập phim.

## Khóa phiên bản & Bản quyền thương mại
- `profiles/tts-lock.json` khóa chính xác `vieneu==3.8.5`, `pnnbao-ump/VieNeu-TTS-v3-Turbo@61b85e3d937f...` (Apache-2.0) và `OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX@ceff0d0749bf...` (Apache-2.0). Các giọng preset đi kèm (gồm **Ngọc Huyền**) được phép sử dụng thương mại.
- Cấu hình giọng nằm tại `profiles/voice-config.json`: mặc định `"mode": "single"`, `"default_voice": "Ngọc Huyền"`; đổi giọng hoặc bật `"mode": "multi"` theo nhân vật hoàn toàn bằng JSON.
- **Cấm** dùng scraper/API lậu giả mạo CapCut/TikTok và cấm dùng hồ sơ demo cho phim chính thức.

## Quy trình chuẩn Film Kit 3.0
1. **Tạo giọng có cache & dựng timeline từ thời lượng âm thanh thực tế:**
   ```bash
   .venv-tts/bin/python .agents/skills/voice-srt/scripts/tts_local.py build-timeline films/<id> --config profiles/voice-config.json --fix-numbers --strict
   ```
   - Tự động chuẩn hóa số/từ viết tắt/từ ngoại nhập trước khi tổng hợp (giữ chữ sạch đẹp trong `all.srt`).
   - Cache từng câu theo SHA-256 `(text, voice, speed, sdk, model_rev)` trong `cache/tts/` — chỉ tạo lại câu sửa đổi.
   - Đảm bảo **không bao giờ chồng giọng hay tràn ô SRT**.
   - Xuất: `subs/all.srt`, `subs/timeline.json`, `subs/viseme-hints.json`, `voice/narrator.wav`, `voice/stems.json`, `audio/narration.wav`, `audio/dialogue.wav`.
2. **Đồng bộ & đánh giá sai số (`sync_voice.py`):**
   ```bash
   python3 .agents/skills/voice-srt/scripts/sync_voice.py films/<id> --stems films/<id>/voice/stems.json
   ```
   - Xuất `subs/voice-sync.json` chứa `windows`, `envelopes` (RMS dự phòng), `visemes` (viseme IPA được cổng năng lượng âm học hoặc từ `--align` forced alignment ngoài) và `alignment_metrics` (`mean_onset_delta_ms`, `min_end_margin_ms`).
   - **Trung thực tuyệt đối:** không tự nhận khớp âm tiết bằng CTC forced alignment nếu đang chạy chế độ energy-gated IPA + RMS fallback.
3. **Vẫn tương thích 100% CapCut Desktop:** `subs/all.srt` UTF-8 và video sạch `captions: none` nhập trực tiếp vào CapCut để thiết kế phụ đề hoặc lồng giọng ngoài nếu muốn.
