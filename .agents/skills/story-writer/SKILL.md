---
name: story-writer
description: Story Retention Engine — viết kịch bản phim hoạt hình chibi tối ưu giữ chân người xem (hook 1–3 giây đầu, xung đột, hài, bất ngờ, cao trào, cliffhanger cuối tập) thành lines.json cho các thể loại tổng tài, ngôn tình, hài hước, kinh dị, học đường và xuyên không.
---

# story-writer (Story Retention Engine — Film Kit 3.0)

`lines.json` là kịch bản chuẩn TTS tiếng Việt vừa định hướng nhịp giữ chân người xem, vừa gắn chỉ đạo diễn xuất, hành động, phản ứng và âm thanh.

Đọc tài liệu thể loại liên quan trước khi viết:
- `references/the-loai-tong-tai.md` (tổng tài, ngôn tình, hài lãng mạn)
- `references/the-loai-kinh-di.md` (truyện ma, kinh dị)

## Luật giữ chân người xem (Story Retention Engine)
1. **Hook 1–3 giây đầu:** Mở tập NGAY bằng hành động, xung đột hoặc câu nói gây sốc (`pause_before <= 0.3s`). **Cấm** intro dài hoặc cảnh nền trống kéo dài ở đầu phim.
2. **Nhịp biến hóa liên tục:** Kết hợp lời kể (`narrator` không gắn `character`), hành động vật lý trực quan (Show, Don't Tell), thoại ngắn (6–18 từ), biểu cảm & phản ứng của người nghe (`reactions`).
3. **Cấm hội thoại tĩnh kéo dài:** Không để 2 nhân vật đứng nói quá 2 câu liên tiếp mà không đổi cỡ cảnh (`scene`), hành động (`actions`), tư thế (`poses`) hoặc insert đạo cụ.
4. **Đa thể loại (không hardcode Tập 1):** Hỗ trợ cấu trúc cao trào riêng cho **tổng tài** (hiểu lầm → đấu trí → bảo vệ/thăng chức → sủng ngầm → twist thân phận), **ngôn tình**, **hài hước**, **kinh dị**, **học đường** và **xuyên không**.
5. **Mục đích từng phân cảnh & Cliffhanger cuối tập:** Mỗi hồi phải đẩy cốt truyện tiến 1 nấc rõ rệt và kết tập bằng nút thắt khiến người xem muốn bấm xem tập tiếp theo ngay.

## Quy chuẩn văn bản TTS & trường dữ liệu `lines.json`
- `text`: Thuần tiếng Việt có dấu chuẩn, viết số thành chữ ("mười tỷ", "tám giờ sáng"), không ngoặc ghi chú, không nhãn tên đầu câu, không emoji. Từ nước ngoài/viết tắt phổ thông được `tts_local.py` chuẩn hóa tự động bằng `profiles/voice-config.json` nhưng giữ chữ đẹp trong `all.srt`.
- `speaker`: Mặc định `"narrator"` (chế độ 1 giọng kể Ngọc Huyền); khi bật `"mode": "multi"` trong `voice-config.json`, hệ thống tự ánh xạ giọng theo `character`.
- `character`: Luôn điền đúng mã nhân vật đang nói để tách riêng `audio/dialogue.wav` và `audio/narration.wav`, đồng thời kích hoạt mấp máy miệng & phản ứng lắng nghe của các nhân vật khác.
- `scene`, `emotion`, `reactions`, `poses`, `actions`, `effects` (dùng tiết chế!), `focus`, `zoom`, `shake`, `speedLines`, `impact`, `sfx`, `enter`, `leave`, `pause_before`, `pause_after`, `min_duration`.
