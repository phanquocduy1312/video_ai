# Film Kit 3.0 — Professional Animation Studio (tiếp nối 2.1 & 2.0)

## Bản 3.0 — Nâng cấp chuẩn Studio sản xuất hàng trăm tập phim
- **Advanced Character Animation & Physical Interaction (`engine/src/` + `prepare.mjs`):**
  - Mở rộng `LayeredRig` hỗ trợ 2D skeletal rig đầy đủ (`hairBack`, `skirtOrCoat`, `legLeft/Right`, `body`, `neck`, `head`, `hairFront`, `armLeft/Right`, 2-bone `upperArm/foreArm` + `solveTwoBoneIK`, `pivots`, `handAnchor`).
  - Bổ sung **Foot Locking** theo quãng đường di chuyển thực (`distanceTraveled` + `strideRatio`) giúp bước chân bám mặt sàn không trượt.
  - Bổ sung **Character Acting Profiles** (`actingProfiles`: `ceo-calm`, `heiress-lively`, `rival-sharp`) tách nhịp thở/chớp mắt lệch pha giữa các nhân vật và tự động có phản ứng lắng nghe (`otherTalking`).
  - Bổ sung **Đạo cụ gắn điểm neo tay (`attachTo`)** cho cầm/đưa/nhận/đặt/làm đổ và mở rộng đầy đủ 23 loại hành động vật lý tiết chế (`walk`, `run`, `idle`, `turn`, `sit`, `stand`, `jump`, `hand-over`, `receive`, `pick-up`, `place`, `sigh`, `flinch`, `smirk-tilt`, `fidget`...).
  - Kiểm tra tự động quy tắc trục 180° theo `location`, nâng cấp `qa.mjs` tự chụp trước/trong/sau hành động quan trọng, và bổ sung **Render tăng trưởng theo shot (`engine/scripts/render_shots.mjs`)** ghép bằng FFmpeg.
- **Automatic Vietnamese Voice Studio 3.0 & 5-Stem Audio Mixer:**
  - Khóa SDK & model trong `profiles/tts-lock.json` (`vieneu==3.8.5`, `VieNeu-TTS-v3-Turbo@61b85e3d...`, `MOSS-Audio-Tokenizer-Nano-ONNX@ceff0d07...` — xác minh Apache-2.0 thương mại hợp lệ).
  - Cấu hình JSON `profiles/voice-config.json` (mặc định **Ngọc Huyền**, hỗ trợ 1 giọng hoặc đa giọng theo nhân vật, chuẩn hóa phát âm số/từ viết tắt/từ ngoại nhập).
  - Cache TTS theo SHA-256 (`cache/tts/`), dựng timeline/SRT trực tiếp từ **thời lượng âm thanh thực tế** (`tts_local.py build-timeline`), nâng cấp `sync_voice.py` thêm viseme IPA cổng năng lượng âm học + RMS dự phòng & báo cáo sai số trung thực (`alignment_metrics`).
  - Bổ sung `tools/gen_sfx_30.py` (4 room-tone địa điểm + 5 Foley sạch bản quyền CC0) và `tools/mix_stems.py` xuất 5 stem 48 kHz stereo (`narration`, `dialogue`, `music`, `sfx`, `final-mix`) có stereo pan, ducking và kiểm tra true peak **sau mã hóa AAC `<= -1,5 dBTP`**.
- **Nâng cấp 12 Skill dùng chung (`.agents/skills/`):** Tích hợp Story Retention Engine (hook 1–3s, đa thể loại), quy chuẩn 11 hồ sơ sản xuất cho mỗi tập, kiểm định trung thực không PASS giả.
- **Sửa va chạm vật lý trên `test-coffee-spill`:** Hai nhân vật tiếp cận vai chạm vai (`0.495` vs `0.595`), ly cà phê bật khỏi tay trước khi cắt sang insert đổ cà phê; render bằng `render-shots` + 5 stem đạt `I=-16,03 LUFS`, `TP=-2,44 dBTP` sau mã hóa AAC, lệch thời lượng `0,0007s`.

## Bản 2.1 — Nâng cấp điện ảnh & 12 skill tái sử dụng
- Chu kỳ đi bộ 4 frame, 3 mức miệng + biên độ RMS, parallax 3 lớp, máy quay keyframe, đạo cụ keyframe, lighting/speedLines/impact, 12 skill dùng chung, kiểm thử 28s `test-coffee-spill` + tích hợp `VieNeu-TTS`.

## Bản 2.0 — Tiếp nối bộ Claude
- Giữ 6 skill, style bible, engine Remotion và demo gốc; bổ sung `bootstrap.py`, `self-test.py`, `master_audio.py`.
