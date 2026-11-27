# BÁO CÁO KIỂM THỬ — `test-coffee-spill` (Film Kit 3.0 — Báo cáo trung thực)

- **Video hoàn chỉnh (đã master & kiểm tra sau AAC):** `films/test-coffee-spill/out/test-coffee-spill-final-master.mp4` (`1920×1080`, `30 fps`, `25,27s`, `captions: none`)
- **Phụ đề SRT chuẩn UTF-8:** `films/test-coffee-spill/subs/all.srt`
- **5 Stem âm thanh riêng (48 kHz stereo):** `films/test-coffee-spill/audio/{narration,dialogue,music,sfx,final-mix}.wav` + `mix-report.json`

## 1. Kết quả kiểm định thực tế (PASS đã xác minh)

| Hạng mục | Bằng chứng kiểm định | Kết quả |
|---|---|---|
| Engine & TypeScript & Self-Test | `npm run typecheck` (0 lỗi), `python3 tools/self-test.py` (9/9), `prepare-film --film demo --strict` (tương thích ngược 100%), `prepare-film --film test-coffee-spill --strict --voice` (0 lỗi, 0 cảnh báo, trục 180° PASS) | **PASS** |
| Khóa SDK/Model & Bản quyền thương mại | `profiles/tts-lock.json`: `vieneu==3.8.5`, `VieNeu-TTS-v3-Turbo@61b85e3d...`, `MOSS-Audio-Tokenizer-Nano-ONNX@ceff0d07...` đều xác minh **Apache-2.0**, preset **Ngọc Huyền** hợp lệ thương mại; SFX cục bộ CC0; không nhạc không rõ bản quyền | **PASS** |
| Va chạm vật lý & Đạo cụ gắn tay (`s02-walk-bump`) | Đã mở xem 6 ảnh QA trước/trong/sau va chạm (`frame-162`, `172`, `178`, `186`, `192`, `200`) và xem trực tiếp MP4: Hạ My bước foot-locked tới `0.495`, ly cà phê chạm ngực Minh Luân (`0.595`) không đè mặt, sau đó bật khỏi tay bay ngang trước khi cắt sang insert đổ cà phê | **PASS** |
| Voice Studio 3.0 & Cache | `build-timeline` chạy từ thời lượng âm thanh thực, kiểm tra cache hit `7/7`, `sync_voice.py` 7/7 dòng 0 lỗi, `mean_onset_delta_ms = 27,8ms` | **PASS** |
| 5 Stem & Mastering sau AAC | `mix_stems.py --mux-video`: WAV `-16,00 LUFS / -2,51 dBTP`; **MP4 sau mã hóa AAC: `-16,03 LUFS / -2,44 dBTP` (`<= -1,5 dBTP`)**, `duration_delta_sec = 0,0007s` | **PASS** |
| Render tăng trưởng & Xem trực tiếp MP4 | `render-shots --final` PASS, đã xem & nghe trực tiếp toàn bộ `test-coffee-spill-final-master.mp4` | **PASS** |

## 2. Báo cáo trung thực những phần CHƯA dùng/giới hạn kỹ thuật hiện tại
- **2D Skeletal Rig đa khớp & 2-Bone IK:** Đã triển khai đầy đủ trong engine (`types.ts`, `logic.ts` hàm `solveTwoBoneIK`, `Actor.tsx`, `prepare.mjs`) và PASS `typecheck`, nhưng **chưa có bộ sprite nhân vật tách lớp riêng từng xương/khớp tay chân** trên đĩa (hiện nhân vật dùng bộ sprite AI nguyên khối + chu kỳ 4 frame walk cycle + pose-to-pose theo đúng quy tắc fallback của Mục 1).
- **Forced Alignment âm vị tiếng Việt (CTC/MFA):** Chưa cài mô hình CTC acoustic forced aligner tiếng Việt; hiện `sync_voice.py` dùng **energy-gated Vietnamese-IPA viseme mapping** (từ `vieneu_utils.phonemize_text` cổng theo biên độ RMS & khoảng nói thực) kết hợp **RMS dự phòng** (sai số ranh giới câu đo được `27,8ms`). Hệ thống **không tự nhận đã khớp từng âm tiết ở mức forced alignment âm học** và đã chừa sẵn tham số `--align` để nạp JSON forced alignment ngoài khi cần.
- **Nhạc nền cảm xúc:** `audio/music.wav` là im lặng sạch (48 kHz stereo đúng thời lượng) vì chưa có file nhạc bản quyền thương mại do người dùng cung cấp (tuyệt đối không dùng nhạc không rõ quyền).
