---
name: continuity-control
description: Kiểm soát tính nhất quán xuyên suốt các cảnh và các tập phim: khuôn mặt, kiểu tóc, màu mắt, trang phục, phụ kiện, tỷ lệ cơ thể, hướng nhìn (180-degree rule), vị trí đạo cụ và ánh sáng. Dùng trước khi đóng gói nhân vật và khi rà soát contact sheet / QA frames.
---

# continuity-control

Giữ cho mọi nhân vật, đạo cụ và không gian khớp nhau tuyệt đối giữa từng frame, từng shot và từng tập phim.

## Checklist kiểm soát nhất quán

1. **Khóa danh tính nhân vật (Identity Lock):**
   - Mọi ảnh biến thể biểu cảm/miệng/mắt BẮT BUỘC tạo từ đúng ảnh tham chiếu của tư thế đó (`raw/<pose>__binh-thuong`), không tạo từ văn bản trần.
   - Mọi tư thế mới / góc nhìn mới (`khoanh-tay`, `om-ho-so`, `di-bo`, `nhin-tu-sau`) BẮT BUỘC truyền ảnh gốc `dung__binh-thuong` làm tham chiếu và dán nguyên văn `character.md`.
   - Kiểm tra 6 điểm khóa trên `sheet.png`: (a) kiểu mái & màu tóc, (b) màu mắt & kiểu đốm sáng, (c) cổ áo/nơ/cà vạt/ghim cài, (d) váy/quần & giày, (e) tỉ lệ đầu-thân (~2,5 đầu), (f) độ dày nét viền. Sai dù 1 phụ kiện -> tạo lại ngay.
2. **Liên kết hướng nhìn & quy tắc 180 độ (Eyeline & Screen Direction):**
   - Khai báo `"location"` cho mỗi cảnh trong `film.json` để `prepare.mjs` tự động cảnh báo nếu 2 shot liên tiếp cùng địa điểm đảo ngược vị trí trái/phải của nhân vật mà không có shot chuyển trục.
   - Giữ hướng nhìn (`facing`) nhất quán giữa shot rộng, cận và OTS.
3. **Liên kết đạo cụ & trạng thái (Prop & State Continuity):**
   - Đạo cụ gắn tay (`attachTo`) và đạo cụ tự do (`props`) phải giữ nguyên kích thước, hướng và kết quả giữa các shot liên tiếp (vd ly cà phê rơi khỏi tay ở shot rộng → xuất hiện nghiêng đổ ở shot insert → hồ sơ dính vết ở shot sau).
4. **Liên kết ánh sáng & thời gian trong ngày:**
   - Các shot cùng một cảnh chia chung cùng nhóm `lighting` và tông màu nền (sáng nắng cùng `morning-sun`, đêm cùng `night-city`).
5. **Tái sử dụng xuyên tập:** Lưu mọi nhân vật chuẩn tại `characters/<id>/`, bối cảnh tại `library/backgrounds/`, đạo cụ tại `library/props/` và hiệu ứng tại `library/effects-tong-tai/` để các tập sau dùng lại trực tiếp không vẽ lại từ đầu.

