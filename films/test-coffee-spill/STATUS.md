# STATUS — `test-coffee-spill` (Kiểm thử Film Kit 3.0 — HOÀN TẤT & ĐÃ KIỂM ĐỊNH)

- **Bản hoàn chỉnh mới nhất:** `films/test-coffee-spill/out/test-coffee-spill-final-master.mp4` (`1920×1080`, `30 fps`, `25,27s`, video sạch không phụ đề cứng `captions: none`, giọng **Ngọc Huyền** Apache-2.0 offline).
- **Đã kiểm định toàn bộ nâng cấp Film Kit 3.0:**
  - [x] Sửa va chạm vật lý (`s02-walk-bump`): Hạ My (`x: 0.495`) và Minh Luân (`x: 0.595`) tiếp xúc thật vai chạm vai, ly cà phê bật khỏi tay (`attachTo: hand-front`) bay ngang trước ngực trước khi cắt sang insert đổ cà phê — đã kiểm tra ảnh QA **trước / trong / sau va chạm** (`frame-162`, `172`, `178`, `186`, `192`, `200`).
  - [x] Foot-locked walk cycle + Acting Profiles (`heiress-lively` / `ceo-calm`) + phản ứng lắng nghe lệch pha.
  - [x] Voice Studio 3.0 (`build-timeline` từ thời lượng âm thanh thực, cache hit `7/7`, onset mean `27,8ms`, energy-gated IPA visemes + RMS dự phòng).
  - [x] 5 stem âm thanh 48 kHz stereo đồng bộ tuyệt đối (`films/test-coffee-spill/audio/{narration,dialogue,music,sfx,final-mix}.wav`), room-tone `room-sanh`, stereo pan bước chân `-0.55 → 0.0`.
  - [x] Render bằng `npm run render-shots -- --final` + mux master `tools/mix_stems.py --mux-video`: sau mã hóa AAC đạt **`I = -16,03 LUFS`**, **`TP = -2,44 dBTP` (`<= -1,5 dBTP`)**, lệch thời lượng **`0,0007s`**.
  - [x] Đã mở xem và nghe trực tiếp toàn bộ `test-coffee-spill-final-master.mp4`.
