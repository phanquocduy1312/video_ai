---
name: visual-art-director
description: Chỉ đạo mỹ thuật tổng thể cho phim hoạt hình chibi 2D cao cấp (phong cách ngôn tình Trung Quốc sang trọng, học đường, hài, kinh dị): khóa style bible, bảng màu, ánh sáng, chiều sâu bối cảnh, tiền cảnh parallax, đạo cụ và hiệu ứng đồng nhất. Dùng trước và trong khi sinh mọi tài sản hình ảnh AI để tránh sai nét, vỡ phong cách hoặc dùng hình khối thô sơ.
---

# visual-art-director

Đảm bảo toàn bộ hình ảnh của phim đạt chuẩn sản xuất hoạt hình chibi cao cấp — đồng nhất từ nhân vật, biểu cảm, góc nhìn, đạo cụ đến bối cảnh và hiệu ứng.

## Quy tắc bất biến

1. **Cấm tuyệt đối hình học / SVG thô / background mẫu bằng code** trong mọi phim chính thức và phim kiểm thử hình ảnh. Mọi nhân vật, bối cảnh, đạo cụ chính và sticker cảm xúc phải sinh bằng công cụ tạo ảnh AI tích hợp (hoặc tài sản đồ họa chất lượng cao do người dùng cung cấp).
2. **Khóa Style Bible nguyên văn:** Mọi prompt cho một dự án phải mở đầu bằng đúng `KHỐI PHONG CÁCH` của thể loại (xem `.agents/skills/character-kit/references/`). Không rút gọn, không tự diễn giải lại.
3. **Chuẩn mỹ thuật chibi ngôn tình cao cấp:**
   - Nhân vật tỉ lệ ~2,5 đầu, đầu to tròn thanh tú, thân nhỏ cân đối; mắt to long lanh có chiều sâu mống mắt đa sắc và đốm sáng sắc nét; tóc nhiều lớp có highlight mềm; trang phục có nếp gấp, phụ kiện tinh tế; đường viền sạch mềm mại; cel-shading kết hợp bóng đổ nhẹ sang trọng.
   - Bối cảnh là tranh minh họa anime hoàn chỉnh có phối cảnh thật, nội thất, chiều sâu, nguồn sáng rõ ràng và phần sàn thoáng để đặt nhân vật. Không dùng khối hình tròn/vuông đơn giản thay cây cối, tòa nhà hay bàn ghế.
   - Đạo cụ (ly cà phê, hồ sơ, điện thoại, giọt bắn...) và hiệu ứng (giọt mồ hôi, tia sét, lấp lánh, tim hồng...) cùng nét viền và độ dày cọ với nhân vật.
4. **Đa góc nhìn địa điểm & ánh sáng nhất quán (Film Kit 3.0):**
   - Tạo các góc nhìn khác nhau của cùng 1 địa điểm (vd phòng tổng tài góc rộng / góc bàn / phiên bản đêm / góc cửa) bằng cách **truyền trực tiếp ảnh nền chính làm tham chiếu** để khóa kiến trúc, nội thất và vật liệu.
   - Hỗ trợ đạo cụ & lớp chiều sâu tiền cảnh (`foreground`), trung cảnh (`midground` / `z < 0`) và hậu cảnh (`background`).
   - Ánh sáng & bóng đổ khớp môi trường: sảnh sáng `morning-sun` + `dust`; quán cà phê `golden-hour` + `petals`; văn phòng ngày `morning-sun`/`cold-office`; văn phòng đêm `night-city` + `bokeh`.
   - Không chữ, không watermark, không logo thương hiệu thật trong bất kỳ ảnh AI nào. Không lạm dụng tia sét/dấu than/sticker.
5. **Tách nền & kiểm tra contact sheet:** Mọi sprite, đạo cụ và sticker phải qua `charkit.py` (`isnet-anime` hoặc `white` cho hiệu ứng trên nền trắng) và mở kiểm tra bằng mắt trước khi đưa vào `film.json`.

