# ENVIRONMENT BIBLE — `tong-tai-tap-01` (4 Địa điểm, Đa lớp Parallax & Ánh sáng nhất quán)

Tất cả bối cảnh đều là tranh minh họa anime 16:9 độ phân giải cao (`2752×1536`, phóng to Lanczos 2×), không có người/chữ/logo, chừa phần sàn thoáng và giữ chặt quy tắc trục 180° (`location`) xuyên suốt các shot.

| Mã `location` | Thời gian & Ánh sáng | Hậu cảnh (`background`) | Tiền cảnh / Góc phụ | Room-tone (`ambience`) | Trạng thái |
|---|---|---|---|---|---|
| `sanh-tap-doan` | 8:00 sáng — `morning-sun`, `dust` | `library/backgrounds/sanh-tap-doan.png` (2752×1536) | `sanh-foreground.png` (parallax 1.35×, 72,4% tâm trong suốt) + `insert-sanh-blur.png` (macro insert) | `room-sanh.wav` (0.15) | **Sẵn sàng 100%** |
| `van-phong-ngay` | 8:30–11:30 sáng — `morning-sun` / `cold-office` / `dramatic-rim`, `dust` | `library/backgrounds/van-phong-ngay.png` (2752×1536) | `van-phong-ngay-ghe.png` (2752×1536, cùng kiến trúc có thêm cặp ghế tiếp khách cho góc đối thoại) | `room-van-phong.wav` (0.12) | **Sẵn sàng 100%** |
| `quan-ca-phe` | 12:30 trưa nắng chiều — `golden-hour`, `petals` / `hearts` | `library/backgrounds/quan-ca-phe.png` (2752×1536) | `quan-ca-phe-foreground.png` (1920×1080 RGBA, 86,2% tâm trong suốt, khung gỗ + dây leo parallax 1.35×) | `room-ca-phe.wav` (0.16) | **Sẵn sàng 100%** |
| `van-phong-dem` | 20:00 tối tăng ca — `night-city` / `spotlight`, `bokeh` / `aura-dark` | `library/backgrounds/van-phong-dem.png` (2752×1536, giữ 100% kiến trúc `van-phong-ngay.png`, đèn bàn vàng ấm + skyline đêm xanh thẫm) | *(Tùy chọn góc cửa đêm `van-phong-dem-cua.png` khi quota tạo ảnh mở lại)* | `room-dem.wav` (0.10) | **Sẵn sàng chính** |

## Liên kết không gian & Trục 180 độ
- **Sảnh Tập đoàn (`sanh-tap-doan`):** Cửa kính lớn ở bên phải, hàng thang máy vàng đồng ở bên trái. Hạ My đi từ trái (`x: 0.14`) sang phải (`facing: right`); Minh Luân bước từ phải (`x: 0.90`) sang trái (`facing: left`). Giữ đúng trục trái–phải này cho toàn bộ Hồi 1 (kể cả OTS, Close-Up và Reveal).
- **Văn phòng ngày & đêm (`van-phong-ngay` / `van-phong-dem`):** Kệ sách gỗ bên trái, bàn tổng tài chính giữa trước vách kính toàn cảnh thành phố. Khi đối thoại: Hạ My đứng bên trái (`facing: right`), Minh Luân đứng/khoanh tay phía phải (`facing: left`); Thảo Vy bước từ phía cửa bên phải hoặc đứng đối lập tạo tam giác quyền lực rõ ràng, tuyệt đối không đảo trục vô cớ.
- **Quán cà phê (`quan-ca-phe`):** Quầy pha chế phía sau, cửa kính mái vòm bên phải chiếu nắng vàng chéo xuống sàn gỗ. Hạ My ở trái (`facing: right`), Minh Luân bước vào từ phía phải (`facing: left`).

