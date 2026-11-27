# Bài học và backlog (Film Kit 2.1 — Cinematic Production)

- Giữ engine dùng chung cho mọi tập và mọi thể loại, tuyệt đối không hardcode kịch bản vào `engine/` và không dùng hình học/SVG thô sơ hay tài sản demo trong phim chính thức.
- Không dùng profile DEMO cho phim phát hành chính thức. SRT chính thức phải build từ hồ sơ giọng nữ nhẹ CapCut đo thật; bản kiểm thử hình ảnh dùng mốc tạm phải ghi rõ trạng thái.
- Các lỗi kỹ thuật thực tế đã phát hiện và khắc phục triệt để:
  1. `engine/src/components/TitleCard.tsx:5`: bổ sung destructuring `W` để `npm run typecheck` pass.
  2. Máy có Python 3.14 chưa cài `python3.14-venv`: tạo `.venv` bằng `uv venv --python 3.12 --seed .venv` để chạy `rembg isnet-anime`.
  3. Tính nhất quán chu kỳ đi bộ (`di-bo-ca-phe__f02`): khi sinh ảnh từ text, model có thể đảo tay cầm cà phê/hồ sơ — khắc phục bằng cách truyền trực tiếp `f01` làm ảnh tham chiếu để khóa 100% thân trên và chỉ thay đổi bước chân.
  4. Hiệu ứng `comic-burst`: khung đa giác viền đen đè mặt nhân vật — đã nâng cấp thành chùm tia ánh sáng + vòng sóng xung kích tinh tế không che mặt.
  5. Tiền cảnh parallax (`sanh-foreground.png`): thêm overscan `1.08×` trong `SceneView.tsx` để không hở viền tối khi máy quay `pull-out`/`track-right`.
  6. Cỡ sticker trong shot cận cảnh (`close-up`): giảm `size` tương đối (`0.15` cho `tia-set` ở cận cảnh) để không chạm mép trên khung hình.
- Nâng cấp đã hoàn tất (Film Kit 2.1): chu kỳ đi bộ đa frame, 3 mức miệng (`closed`/`open`/`wide`) hỗ trợ biên độ RMS từ `sync_voice.py`, crossfade biểu cảm 3 frame, vật lý 12 nguyên tắc, lớp rig phân tách tùy chọn, bóng tiếp xúc động, parallax 3 lớp, máy quay `cameraKeyframes` & 10 preset easing, vùng an toàn `safeZone`, đạo cụ keyframe `props`, ánh sáng điện ảnh `lighting`, `speedLines`, `impacts`, `scene.sfx` và bộ 12 skill tái sử dụng.
