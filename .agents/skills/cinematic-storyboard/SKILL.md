---
name: cinematic-storyboard
description: Chuyển kịch bản thành storyboard điện ảnh theo từng shot (establishing, wide, medium, close-up, extreme-close-up, over-the-shoulder, reaction, POV, insert, reveal) đảm bảo mọi sự kiện kịch bản được kể bằng hình ảnh trực quan thay vì hai nhân vật đứng đối thoại tĩnh. Dùng ngay sau khi có kịch bản hoặc trước khi liệt kê asset cần tạo.
---

# cinematic-storyboard

Chuyển mỗi beat kịch bản thành chuỗi shot có chủ đích điện ảnh. **Tuyệt đối không dựng phim theo kiểu hai nhân vật đứng cố định đối diện nhau nói về sự kiện đã xảy ra.**

## Bộ 10 loại shot chuẩn (`scene.shot`)

| Mã `shot` | Khi nào dùng | Bố cục gợi ý trong `film.json` |
|---|---|---|
| `establishing` | Mở đầu địa điểm/thời gian mới | Chỉ bối cảnh + tiền cảnh parallax + ánh sáng/bụi nắng, không hoặc có bóng nhân vật xa |
| `wide` | Nhân vật di chuyển, hành động, khung 3 người | `size: 0.58–0.68`, có tiền cảnh parallax + khoảng sàn di chuyển |
| `medium` | Đối thoại chính, cử chỉ thân trên | `size: 0.72–0.85`, nhìn thấy rõ tay và tư thế |
| `close-up` | Biểu cảm mạnh, tức giận, đỏ mặt, câu chốt | `size: 1.25–1.45`, `y: 1.45–1.60`, `blur: 5` hậu cảnh mờ sâu |
| `extreme-close-up` | Ánh mắt, khóe môi nhếch mép, chi tiết sốc | `size: 1.7–2.0`, `safeZone: false` có chủ đích |
| `ots` | Over-the-shoulder tạo chiều sâu đối đầu | Nhân vật tiền cảnh dùng pose `nhin-tu-sau` (`size: 1.4–1.6, blur: 5–7, z: 20, parallax: 1.35`); nhân vật chính sắc nét ở trung cảnh |
| `reaction` | Phản ứng ngay sau câu đinh / biến cố | Cắt sang góc riêng người nghe, gắn `action` (`startle`/`recoil`) và hiệu ứng cảm xúc |
| `pov` | Góc nhìn thứ nhất của nhân vật | Nhân vật đối diện nhìn gần trực diện, camera `handheld` nhẹ |
| `insert` | Cận cảnh hành động/đạo cụ (đổ cà phê, rơi giấy, tin nhắn) | Nền mờ macro + `scene.props` keyframe chuyển động thực tế |
| `reveal` | Lộ diện nhân vật / quyền lực / twist | Camera `pull-out` hoặc `reveal-up` + đổi tư thế (`khoanh-tay`) + ánh sáng `dramatic-rim` |

## Nguyên tắc giữ chân người xem & "Cho thấy, đừng chỉ kể" (Film Kit 3.0)

- **Hook 1–3 giây đầu:** Shot đầu tiên mở ngay vào hành động hoặc tình huống xung đột hấp dẫn — **không mở bằng cảnh nền trống kéo dài**.
- **Đạo diễn có chủ đích (không đổi góc ngẫu nhiên):** Chỉ đổi cỡ cảnh khi có thay đổi cảm xúc, nhân vật nói, hành động vật lý hoặc đạo cụ quan trọng. Không lạm dụng zoom/rung/tia sét/sticker.
- **Mọi sự kiện hành động** (đi vội, va chạm tiếp xúc thật, làm đổ cà phê, đưa/nhận/đặt đồ vật, xông cửa...) phân rã thành chuỗi liên hoàn: tiếp cận → tiếp xúc/biến cố → insert đạo cụ → phản ứng lần lượt → cục diện mới.
- **Đa góc nhìn cùng địa điểm:** Tạo góc nhìn phụ từ ảnh tham chiếu của địa điểm chính (vd góc bàn làm việc, góc cửa phòng đêm) để giữ nhất quán nội thất và ánh sáng.

## Đầu ra bắt buộc

Ghi `films/<id>/STORYBOARD.md`, `SHOT-PLAN.md` và `ASSET-REGISTRY.json` liệt kê từng shot: `scene_id`, `location`, `shot`, thời lượng, góc máy, chuyển động nhân vật/đạo cụ, tư thế cần tạo, lighting/atmosphere, ambience/SFX và mục tiêu kể chuyện. Dùng danh sách này làm đầu vào duy nhất cho `character-kit` để tránh sinh ảnh thừa.

