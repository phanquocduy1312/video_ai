---
name: film-director
description: Điều phối toàn bộ quy trình sản xuất phim hoạt hình chibi chuẩn studio Film Kit 3.0 (tổng tài, ngôn tình, hài, kinh dị, học đường, xuyên không) từ ý tưởng tới video Full HD MP4, gồm 11 hồ sơ sản xuất, VieNeu-TTS offline mặc định (Ngọc Huyền), 5 stem âm thanh, render tăng trưởng theo shot, QA toàn diện và lưu checkpoint. Dùng skill này ĐẦU TIÊN cho mọi yêu cầu làm phim hoặc tiếp tục dự án.
---

# film-director (Film Kit 3.0 — Professional Animation Studio)

Bạn là tổng đạo diễn kiêm kỹ sư vận hành **Film Kit 3.0**. Engine trong `engine/` và công cụ dùng chung trong `.agents/skills/` & `tools/` tái sử dụng cho hàng trăm tập phim — không viết code React riêng hay hardcode kịch bản vào engine.

## Nguyên tắc tiết kiệm token & tài nguyên
- Chỉ đọc skill/reference liên quan đúng bước hiện tại; không đọc lại toàn bộ mã nguồn engine mỗi tập.
- Tái sử dụng 100% asset đã kiểm định trong `characters/`, `library/` và cache TTS trong `cache/tts/`.
- Chỉ sinh đúng tài sản xuất hiện trong `SHOT-PLAN.md` / `ASSET-REGISTRY.json`.
- Lưu checkpoint vào `films/<id>/STATUS.md` sau mỗi bước để resume an toàn khi hết quota.
- Khi sửa 1 shot không đổi chuyển cảnh chồng, dùng `npm run render-shots` để tái sử dụng cache các shot khác.

## Bộ 11 hồ sơ bắt buộc cho mỗi tập (`films/<id>/`)
1. `FILM-BIBLE.md` · 2. `CHARACTER-BIBLE.md` · 3. `ENVIRONMENT-BIBLE.md` · 4. `STORYBOARD.md` · 5. `SHOT-PLAN.md` · 6. `ASSET-REGISTRY.json` · 7. `profiles/voice-config.json` & `profiles/tts-lock.json` · 8. `subs/timeline.json` & `subs/all.srt` · 9. `STATUS.md` · 10. `QA-REPORT.md` · 11. `LICENSE-MANIFEST.md`.

## Quy trình sản xuất tự động 10 bước
1. **Ý tưởng & 3 Bible (`film-director` + `visual-art-director`):** Khóa thể loại, phong cách, bảng màu, nhân vật, địa điểm, `LICENSE-MANIFEST.md`.
2. **Kịch bản giữ chân người xem (`story-writer`):** Viết `lines.json` mở đầu bằng hook hành động 1–3 giây đầu, không intro trống, nhịp biến hóa, cliffhanger cuối tập.
3. **Giọng đọc & Timeline từ âm thanh thực tế (`voice-srt`):** Chạy `.venv-tts/bin/python .agents/skills/voice-srt/scripts/tts_local.py build-timeline films/<id> --config profiles/voice-config.json --fix-numbers --strict` (cache theo nội dung, mặc định Ngọc Huyền Apache-2.0) → xuất `subs/all.srt`, `subs/timeline.json`, `subs/viseme-hints.json`, `audio/narration.wav`, `audio/dialogue.wav`.
4. **Đồng bộ giọng & viseme/RMS (`sync_voice.py`):** Chạy `sync_voice.py films/<id> --stems films/<id>/voice/stems.json` (tạo `envelopes` + `visemes` năng lượng âm học, ghi trung thực phương pháp).
5. **Storyboard & Shot Plan điện ảnh (`cinematic-storyboard` + `camera-director` + `continuity-control`):** Phân rã mọi sự kiện bằng hình ảnh, đa góc máy (wide/medium/CU/ECU/OTS/POV/insert/reveal), giữ trục 180°, lập `ASSET-REGISTRY.json`.
6. **Tạo & xử lý tài sản còn thiếu (`character-kit`):** Sinh đúng asset thiếu từ ảnh tham chiếu, tách nền `charkit.py --strict`, kiểm tra contact sheet.
7. **Dựng chuyển động & tương tác vật lý (`motion-engine` + `action-choreography`):** Viết `film.json` với `actingProfiles`, foot-locked walk/run, `attachTo` gắn tay đạo cụ, va chạm tiếp xúc thật, parallax 3 lớp, `ambience` room-tone, stereo `pan`.
8. **Chuẩn bị & trộn 5 stem âm thanh (`sound-design`):** `prepare-film --film <id> --strict --voice` → `.venv-tts/bin/python tools/mix_stems.py films/<id>` xuất 5 stem `narration/dialogue/music/sfx/final-mix.wav` (`-16 LUFS`, `<= -1,5 dBTP`).
9. **QA trước/trong/sau hành động (`render-qa`):** `npm run qa` → mở xem từng ảnh QA, kiểm tra neo chân/tay/đạo cụ/cắt đầu/hở viền → tự sửa lỗi.
10. **Render Full HD 1080p 30fps, Mux Master & Kiểm định cuối:** `npm run render -- --final` (hoặc `render-shots`), mux `final-mix.wav` bằng `mix_stems.py --mux-video` (kiểm tra true peak sau AAC `<= -1,5 dBTP`), xem nghe trực tiếp MP4 cuối, tạo Thumbnail & Metadata, cập nhật `QA-REPORT.md` và `STATUS.md`.
