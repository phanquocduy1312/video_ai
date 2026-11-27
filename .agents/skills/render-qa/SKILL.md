---
name: render-qa
description: Hệ thống kiểm định chất lượng toàn diện Film Kit 3.0 — kiểm tra kỹ thuật (typecheck, self-test, 180° axis, post-AAC true peak <= -1.5 dBTP, duration match, 5 stems) và kiểm tra trực quan (contact sheet, frame trước/trong/sau hành động quan trọng, xem nghe trực tiếp MP4 cuối). Báo cáo trung thực, tuyệt đối không ghi PASS giả.
---

# render-qa (Film Kit 3.0)

Tuyệt đối không ghi PASS giả cho hạng mục chưa kiểm tra hoặc chưa triển khai. Mọi lỗi phát hiện được phải tự sửa ở file nguồn rồi kiểm tra lại.

## Danh mục kiểm định bắt buộc
1. **Code & Pipeline:** `npm run typecheck` (0 lỗi), `python3 tools/self-test.py` (PASS), `prepare-film --strict --voice` (0 lỗi, 0 cảnh báo trục 180°/thiếu asset).
2. **Contact Sheet & Độ nhất quán (`sheet.png`):** Kiểm tra trực tiếp khuôn mặt, màu tóc, trang phục, điểm neo chân/miệng không lệch giữa các frame, tách nền sạch không sót viền xám.
3. **Ảnh QA trước / trong / sau hành động (`films/<id>/qa/`):**
   - `npm run qa` tự chụp trước, trong và sau mọi va chạm/impact và hành động tương tác (`stumble`, `bump`, `hand-over`, `pick-up`, `place`, `jump`).
   - Mở xem ảnh kiểm tra: hai nhân vật tiếp xúc thật khi va chạm, không trượt chân hay đạo cụ biến mất vô lý, không cắt đầu ngoài chủ đích, không hở viền khi camera di chuyển, không flash khó chịu, không lạm dụng sticker.
4. **Kiểm định giọng nói, SRT & 5 Stem âm thanh:**
   - Kiểm tra `all.srt` không lỗi dấu tiếng Việt, không chồng thời gian.
   - Kiểm tra đủ 5 stem `audio/{narration,dialogue,music,sfx,final-mix}.wav` khớp tuyệt đối thời lượng video.
   - Kiểm tra `audio/mix-report.json`: mục tiêu `-16 LUFS` và **true peak sau mã hóa AAC `<= -1,5 dBTP`**, không clipping, không chồng giọng.
5. **Xem & nghe trực tiếp video MP4 sau mã hóa:**
   - Mở xem trực tiếp file MP4 cuối (`-final-master.mp4`) và đối chiếu `*.probe.json` (`1920×1080`, `30 fps`, đúng thời lượng, có âm thanh 48 kHz sạch).
6. **Báo cáo trung thực (`QA-REPORT.md`):** Ghi rõ kết quả từng cổng, các lỗi đã tự sửa, **và mục riêng ghi thẳng những giới hạn/tính năng chưa dùng trong tập này** (vd sprite nguyên khối thay vì rig đa khớp, hoặc lip-sync viseme năng lượng âm học + RMS thay cho CTC forced alignment).
