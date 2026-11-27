# FILM BIBLE — TRỢ LÝ BẤT ĐẮC DĨ CỦA TỔNG TÀI: LY CÀ PHÊ MƯỜI TỶ VÀ BẢN HÔN ƯỚC BÍ MẬT

## 1. Thông số kỹ thuật bắt buộc
- **Mã dự án:** `tong-tai-movie-01` (phát triển tiếp từ `films/tong-tai-tap-01/`, không xóa dữ liệu Tập 1 cũ)
- **Thể loại:** Chibi ngôn tình tổng tài – tiểu thư, hài hước, drama công sở (phim hoàn chỉnh độc lập có kết thúc trọn vẹn)
- **Thời lượng chính xác:** **`600,000 giây`** (`10 phút 00 giây`) — **`18.000 frames`** @ **`30 fps`**
- **Định dạng video:** `1920×1080` (`16:9`), `H.264 High`, `yuv420p`, sạch không phụ đề cứng (`captions: none`), không watermark, không logo công cụ AI
- **Định dạng âm thanh:** `AAC stereo 48 kHz`, loudness **`-16,0 LUFS`**, true peak **`<= -1,5 dBTP`** sau mã hóa AAC; xuất riêng 5 stem `48 kHz` dài đúng `600s` (`narration.wav`, `dialogue.wav`, `music.wav`, `sfx.wav`, `final-mix.wav`) + `all.srt` chuẩn UTF-8.

## 2. Cấu trúc 8 Hồi điện ảnh (600 giây tròn)
| Hồi | Mốc thời gian | Tiêu đề | Nhịp cảm xúc & mục tiêu kể chuyện |
|---|---|---|---|
| **Hồi 1** | `00:00–01:00` | Ly Cà Phê Mười Tỷ | Cold-open 0,2s đổ cà phê → hồi tưởng đi làm vui vẻ → va chạm tiếp xúc thật → lau áo càng bẩn → lệnh lên phòng |
| **Hồi 2** | `01:00–02:15` | Án Phạt Của Tổng Tài | Đấu khẩu hài → montage làm việc 50 trang (đồng hồ, bàn phím, tổng tài nhìn từ xa) → **gieo chi tiết lỗi Điều khoản 4** |
| **Hồi 3** | `02:15–03:25` | Trưởng Phòng Thảo Vy | Thảo Vy ép sa thải → Hạ My phản bác bằng lý lẽ → Minh Luân bổ nhiệm trợ lý riêng → **ánh nhìn toan tính về phía hợp đồng** |
| **Hồi 4** | `03:25–04:30` | Tổng Tài Cũng Biết Cười | Nói xấu "tảng băng di động" ở quán cà phê bị bắt gặp → khen phát hiện lỗi → dời ký hợp đồng sang sáng mai → nụ cười nhẹ & đỏ mặt tinh tế |
| **Hồi 5** | `04:30–05:40` | Bí Mật Tiểu Thư | Tăng ca bị giấy cứa tay → ca cao nóng + bánh dâu + băng cá nhân → Thảo Vy xông vào tố thân phận → Minh Luân tiết lộ đã biết + lời hứa hôn → **Pháp chế báo hợp đồng bị sửa trái phép!** |
| **Hồi 6** | `05:40–07:00` | Âm Mưu Phía Sau Hợp Đồng | Thảo Vy đổ tội → Minh Luân yêu cầu xác minh → **montage điều tra trực quan** (hồ sơ, mốc giờ, màn hình log truy cập, biểu cảm 3 người) → *"Tôi biết phải tìm bằng chứng ở đâu rồi."* |
| **Hồi 7** | `07:00–08:45` | Lật Ngược Tình Thế | Phòng họp sang trọng sáng hôm sau → Hạ My bình tĩnh trình bày 4 lớp bằng chứng → Thảo Vy lộ tẩy bị xử lý nội bộ → Minh Luân công nhận Hạ My → ký kết thành công |
| **Hồi 8** | `08:45–10:00` | Bản Hôn Ước Bí Mật | Sân thượng nắng ấm sau cơn bão → Hạ My từ chối cưới sắp đặt → Minh Luân xin theo đuổi từ hôm nay → *"Anh phải trả tiền tăng ca đã!"* → ly cà phê mới *"vô giá"* → kết ấm áp trọn vẹn & fade-out |

## 3. Phong cách & Nguyên tắc đạo diễn Film Kit 3.0
- 100% ảnh AI chibi anime ngôn tình cao cấp (tỷ lệ ~2,5 đầu, cel-shading hai tông + bóng mềm, nhân vật nổi bật trên nền có chiều sâu 3 lớp parallax). Tuyệt đối cấm hình học/SVG thô hoặc tài sản demo.
- Giữ chặt trục 180° theo `location`, phản ứng lắng nghe khác nhịp (`actingProfiles`: `heiress-lively`, `ceo-calm`, `rival-sharp`), tương tác đạo cụ vật lý gắn tay (`attachTo`), không kéo dài phim bằng khoảng lặng vô nghĩa hay time-stretch giọng nói.

