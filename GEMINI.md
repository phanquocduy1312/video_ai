# Điều phối Film Kit 2.1 (Cinematic Production)

Mọi yêu cầu làm/sửa/tiếp tục phim: đọc `.agents/skills/film-director/SKILL.md` trước. Đọc đúng các skill trong hệ sinh thái 12 skill (`.agents/skills/`: `film-director`, `story-writer`, `cinematic-storyboard`, `visual-art-director`, `character-kit`, `continuity-control`, `camera-director`, `action-choreography`, `voice-srt`, `sound-design`, `motion-engine`, `render-qa`) theo từng giai đoạn để tiết kiệm token. Trả lời tiếng Việt, dùng engine cố định (không hardcode từng tập, không viết React riêng cho mỗi phim).

- Lần đầu: chạy `python3 tools/bootstrap.py --install --render-demo` (nếu thiếu venv hệ thống, tạo `.venv` Python 3.12 bằng `uv`). Kiểm tra QA và video thật. Không coi dry-run là render.
- Chuẩn hình ảnh: tuyệt đối không dùng nhân vật hình học/SVG thô sơ hay nền mẫu bằng code trong phim thật. Dùng công cụ tạo ảnh AI tích hợp, lưu file thật, giữ nhất quán bằng ảnh tham chiếu và kiểm tra contact sheet. Chỉ tạo biến thể thực sự cần theo storyboard.
- Đạo diễn & chuyển động: chia cảnh thành chuỗi shot điện ảnh (establishing, wide, medium, close-up, OTS, reaction, insert, reveal); thể hiện sự kiện bằng hành động và đạo cụ keyframe + chu kỳ đi bộ đa frame, không dựng đối thoại tĩnh.
- `films/<id>/STATUS.md` lưu brief, tiến độ từng bước, kết quả kiểm thử và bước chờ. Không xóa dữ liệu người dùng.
- Giọng nữ nhẹ CapCut: đặt `speaker: "narrator"`, giữ riêng `character`; xuất video sạch (`captions: none`) và `all.srt` UTF-8 từ hồ sơ giọng đo thật (không dùng profile demo cho bản phát hành chính thức; nếu là bản kiểm thử hình ảnh phải ghi rõ). Không dùng nhạc không rõ quyền sử dụng.
- Kiểm định 6 cổng (`render-qa`): typecheck, `prepare --strict`, contact sheet, từng ảnh QA, xem trực tiếp MP4 1080p và kiểm tra `ffprobe`/`volumedetect`. Ghi bài học vào `LESSONS.md`.
