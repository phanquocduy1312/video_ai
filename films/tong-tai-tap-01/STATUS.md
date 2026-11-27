# STATUS — `tong-tai-tap-01` (*Tập 1: Ly Cà Phê Mười Tỷ* — Film Kit 3.0 Checkpoint)

## Trạng thái tổng quan (Checkpoint sẵn sàng Resume)
- **Đã hoàn thành 100% hạ tầng Film Kit 3.0, toàn bộ 56 dòng giọng Ngọc Huyền, SRT/Timeline thực tế, 5 stem âm thanh chuẩn `-16 LUFS`, 4/4 địa điểm bối cảnh AI, 7/7 đạo cụ AI, 5/6 sticker AI, toàn bộ 32-shot `film.json`, bộ Bible và YouTube Metadata.**
- **Điểm tạm dừng khách quan (⏸):** Công cụ tạo ảnh AI tích hợp chạm giới hạn quota tạm thời (**`HTTP 429 RESOURCE_EXHAUSTED`**, hồi sau **~1 giờ 10 phút** kể từ `13:34` ngày `27/11/2026`). Theo nguyên tắc **không sinh hình khối/SVG giả và không render Tập 1 thiếu biểu cảm/thumbnail**, tiến độ dừng sạch đúng checkpoint để resume tạo nốt ~19 ảnh biến thể nhân vật + `lap-lanh` + Thumbnail YouTube ngay khi quota tạo ảnh mở lại.

## Tiến độ từng giai đoạn (đã lưu trên đĩa)
- [x] **Giai đoạn 1 — Kiểm tra bản quyền & khóa Voice Studio:** `profiles/tts-lock.json` (`vieneu==3.8.5`, Apache-2.0 thương mại), `profiles/voice-config.json`, `films/tong-tai-tap-01/LICENSE-MANIFEST.md`.
- [x] **Giai đoạn 2 — Nâng cấp Film Kit 3.0 (Engine + Voice Studio + 5-Stem Mixer + 12 Skill + 9 SFX/Room-tone mới):** `typecheck` PASS, `self-test.py` PASS 9/9, kiểm định đầy đủ trên `films/test-coffee-spill/out/test-coffee-spill-final-master.mp4` (sửa va chạm tiếp xúc thật, `-16,03 LUFS / -2,44 dBTP` sau AAC).
- [x] **Giai đoạn 3 — Bộ hồ sơ Studio Tập 1:** Hoàn tất `FILM-BIBLE.md`, `CHARACTER-BIBLE.md`, `ENVIRONMENT-BIBLE.md`, `STORYBOARD.md`, `SHOT-PLAN.md`, `ASSET-REGISTRY.json`, `LICENSE-MANIFEST.md`, `YOUTUBE-METADATA.md`.
- [x] **Giai đoạn 4 — Giọng đọc Ngọc Huyền (56/56 dòng), Timeline thực tế & 5 Stem âm thanh:**
  - `films/tong-tai-tap-01/lines.json` (56 dòng nguyên vẹn, hook 0,2s đầu, chia 32 shot điện ảnh).
  - `films/tong-tai-tap-01/subs/all.srt`, `subs/timeline.json` (`4 phút 18,07 giây` / `7742 frames @ 30fps`), `subs/viseme-hints.json`, `subs/voice-sync.json` (56/56 PASS, onset mean `25,5ms`).
  - `films/tong-tai-tap-01/audio/{narration,dialogue,music,sfx,final-mix}.wav` (`48 kHz stereo`, `258,10s`, master `-16,01 LUFS / -1,80 dBTP`), toàn bộ 56 câu đã cache trong `cache/tts/`.
- [x] **Giai đoạn 5a — Bối cảnh, Đạo cụ & Sticker AI Tập 1 (9/9 ảnh tạo trước khi hết quota đều PASS kiểm tra trực quan):**
  - Bối cảnh: `sanh-tap-doan.png`, `sanh-foreground.png`, `insert-sanh-blur.png`, `van-phong-ngay.png`, `van-phong-ngay-ghe.png`, `quan-ca-phe.png`, `quan-ca-phe-foreground.png` (86,2% tâm trong suốt), `van-phong-dem.png`.
  - Đạo cụ (7/7): `ly-ca-phe`, `ho-so-hop-dong`, `vet-ca-phe-vang`, `giay-bay`, `khan-giay-lau`, `hop-dong-danh-dau`, `ca-cao-banh-dau`.
  - Sticker (5/6): `tia-set`, `giot-mo-hoi`, `dau-than`, `dau-gian`, `tim-hong`.
- [x] **Giai đoạn 6 — Kịch bản dựng `films/tong-tai-tap-01/film.json` (32 shot):** PASS `prepare-film --voice` 0 lỗi cấu trúc, 0 cảnh báo trục 180°, `render-shots --dry-run` tách gọn 28 phân đoạn cache độc lập.
- [ ] **Giai đoạn 5b (Chờ quota tạo ảnh reset ~1h):** Sinh nốt danh sách chính xác trong `ASSET-REGISTRY.json → pending_after_image_quota_reset` (biểu cảm còn thiếu của `ha-my`, `minh-luan`, `thao-vy`, `lap-lanh.png`, và `out/thumbnail.png` 1280×720), chạy `charkit.py build --strict` và kiểm tra contact sheet.
- [ ] **Giai đoạn 7–8 (Ngay sau 5b):** Chạy `prepare-film --film tong-tai-tap-01 --strict --voice` (0 cảnh báo) → `npm run qa` & mở xem toàn bộ ảnh QA → `npm run render-shots -- --final --audio films/tong-tai-tap-01/audio/final-mix.wav` → `mix_stems.py --mux-video` kiểm tra `<= -1,5 dBTP` sau AAC → xem nghe trực tiếp `tong-tai-tap-01-final-master.mp4` → xuất `QA-REPORT.md`.

## Hướng dẫn Resume trong 1 câu lệnh khi quota tạo ảnh hồi lại
Khi mở phiên tiếp theo (sau ~1 giờ), chỉ cần nhắn: **"Tiếp tục từ checkpoint STATUS.md Tập 1"** — hệ thống sẽ đọc ngay `films/tong-tai-tap-01/ASSET-REGISTRY.json`, sinh nốt đúng các sprite còn lại mà **không tạo lại bất kỳ âm thanh, bối cảnh hay tài sản nào đã xong**, rồi QA và render trọn Tập 1 Full HD 1080p!
