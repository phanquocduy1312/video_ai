# FILM BIBLE — *Trợ Lý Bất Đắc Dĩ Của Tổng Tài* (Tập 1: Ly Cà Phê Mười Tỷ)

## 1. Thông tin sản xuất
- **Mã tập:** `tong-tai-tap-01`
- **Thể loại:** Chibi ngôn tình tổng tài – tiểu thư, hài lãng mạn đô thị hiện đại (cấu trúc tái sử dụng cho series nhiều tập)
- **Định dạng phát hành:** YouTube Full HD `1920×1080`, `30 fps`, tỷ lệ `16:9`, video sạch không phụ đề cứng (`captions: none`) + `all.srt` chuẩn UTF-8 rời cho CapCut
- **Thời lượng mục tiêu:** ~4–5 phút (56 dòng thoại đo theo thời lượng âm thanh thực tế từ Voice Studio 3.0)
- **Hệ thống dựng:** Film Kit 3.0 (`engine/` Remotion dùng chung, 12 skill dùng chung, không hardcode kịch bản vào engine)

## 2. Cấu trúc giữ chân người xem (Story Retention Engine)
- **Hook 1–3 giây đầu (`s01-hook-spill`):** Mở ngay vào cảnh đặc tả ly cà phê đá đổ thẳng xuống bản hợp đồng mười tỷ kèm lời kể gây tò mò ngay ở giây `0,2s` (không intro dài, không cảnh nền trống).
- **Xung đột mở màn (Hồi 1):** Cú va chạm vật lý trực tiếp tại sảnh Tập đoàn Trần Thị → màn lau áo càng lau càng hỏng → lệnh triệu tập lạnh lùng của Tổng giám đốc Trần Minh Luân.
- **Đấu trí & Hài hước (Hồi 2–3):** Án phạt gõ lại hợp đồng 50 trang trước trưa → Trưởng phòng Đỗ Thảo Vy nhảy vào chèn ép → cú lật ngược bất ngờ khi Minh Luân bổ nhiệm Hạ My làm trợ lý riêng.
- **Nhịp lắng & Rung động (Hồi 4–5):** Nói xấu sau lưng ở quán cà phê bị bắt gặp → lời khen tinh mắt phát hiện lỗi điều khoản → khay ca cao nóng + bánh dâu + băng cá nhân lúc tăng ca đêm 8 giờ tối khiến tổng tài lần đầu đỏ mặt.
- **Cao trào & Cliffhanger cuối tập (Hồi 6):** Thảo Vy xông cửa vạch trần thân phận tiểu thư Tập đoàn Lê Thị → Minh Luân bình thản đuổi khách và tiết lộ sự thật gây sốc: bố Hạ My đã gửi gắm cô từ 3 ngày trước cùng **hôn ước năm xưa giữa hai nhà**.

## 3. Tiêu chuẩn hình ảnh & Diễn xuất
- **Phong cách:** Chibi anime ngôn tình Trung Quốc cao cấp (tỷ lệ ~2,5 đầu, nét viền đen nâu mượt, cel-shading hai tông + bóng đổ nhẹ, mắt long lanh đa sắc, 0% hình học/SVG thô).
- **Diễn xuất theo tính cách (`actingProfiles`):**
  - `minh-luan` (`ceo-calm`): nhịp thở trầm, chớp mắt chậm, chuyển động điềm tĩnh, chỉ lộ cảm xúc qua ánh mắt, khóe môi nhếch mép hoặc vệt đỏ mặt hiếm hoi.
  - `ha-my` (`heiress-lively`): biểu cảm linh hoạt (hoảng hốt, phụng phịu, tức giận dễ thương, vui rạng rỡ, đỏ mặt), cử chỉ nhanh nhạy, phản ứng lắng nghe sinh động.
  - `thao-vy` (`rival-sharp`): dáng đứng kiêu kỳ, mắt mèo sắc sảo, chuyển từ đắc ý sang sốc nặng khi bị tổng tài cắt lời.
- **Âm thanh & Giọng đọc:** Giọng nữ nhẹ **Ngọc Huyền** (`VieNeu-TTS` Apache-2.0, 48 kHz offline), tách 5 stem riêng (`narration`, `dialogue`, `music`, `sfx`, `final-mix`), room-tone từng địa điểm, Foley theo hành động, mastering `-16 LUFS` / `<= -1,5 dBTP` sau mã hóa AAC, tuyệt đối không dùng nhạc chưa rõ bản quyền.

