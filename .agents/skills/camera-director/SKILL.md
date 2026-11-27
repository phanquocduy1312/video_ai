---
name: camera-director
description: Thiết kế chuyển động máy quay điện ảnh, parallax nhiều lớp, độ sâu trường ảnh (DoF), vùng an toàn khung hình (safe zone) và nhịp cắt cảnh trong film.json. Dùng khi cấu hình camera, cameraKeyframes, foreground parallax, focus zoom và kiểm tra không cắt đầu hay che mặt nhân vật.
---

# camera-director

Biến khung hình 2D tĩnh thành không gian có chiều sâu điện ảnh bằng máy quay có easing, parallax 3 lớp và vùng an toàn chặt chẽ.

## Hệ thống máy quay hỗ trợ

1. **Preset theo cảnh (`scene.camera`):**
   - `static`: khung tĩnh có chủ đích (đối thoại căng thẳng hoặc insert).
   - `push-in` / `pull-out`: đẩy vào tăng cảm xúc / kéo ra mở lộ cục diện.
   - `pan-left` / `pan-right`: lia chậm giới thiệu không gian.
   - `track-right` / `track-left`: máy bám theo nhân vật đang đi bộ/chạy.
   - `dolly-zoom`: đẩy sâu kèm nghiêng nhẹ tạo áp lực tâm lý (cận cảnh tổng tài nổi giận / kinh dị).
   - `reveal-up`: quét dọc từ thấp lên cao mở đầu tòa nhà/nhân vật.
   - `handheld`: rung cầm tay hữu cơ nhẹ cho cảnh hoảng loạn, OTS hoặc kinh dị.
2. **Keyframe máy quay (`scene.cameraKeyframes`):**
   - Dùng khi cần đổi nhịp trong cùng một shot: `[{"at": 0, "x": 0.45, "y": 0.5, "zoom": 1.0}, {"at": 1.6, "x": 0.55, "y": 0.46, "zoom": 1.18, "rotate": 1.5, "ease": "expo-out"}]`.
   - Chọn `ease`: `smooth`, `ease-out`, `cubic-in-out`, `expo-out`, `back-out`.
3. **Parallax 3 lớp & Độ sâu trường ảnh (DoF):**
   - Hậu cảnh (`background`, `blur: 2–5`) di chuyển chậm `0.65×`.
   - Trung cảnh (`midground`, tùy chọn) `0.85×`; Nhân vật & đạo cụ `1.0×`.
   - Tiền cảnh (`foreground`, `foregroundBlur: 3–6`) di chuyển nhanh `1.35×`.
   - Trong shot `ots`, đặt nhân vật tiền cảnh với `blur: 5–7`, `z: 20`, `parallax: 1.35`.
4. **Quy tắc vùng an toàn & tiết chế hiệu ứng (Film Kit 3.0):**
   - Giữ `safeZone: true` (mặc định) cho mọi shot có mặt nhân vật để engine kẹp đỉnh đầu (chừa ≥5% mép trên) và tránh khuôn mặt rơi vào vùng phụ đề CapCut (12% đáy ở 16:9).
   - Luôn khai báo `location` để engine tự kiểm tra quy tắc trục 180 độ; đảm bảo overscan nền & tiền cảnh không hở viền khi lia/zoom.
   - Chỉ tắt `safeZone: false` cho `insert` hoặc `extreme-close-up` có chủ đích. Không lạm dụng zoom, rung, flash trắng hay đổi góc tùy tiện.

