# SHOT PLAN (ĐO THEO THỜI LƯỢNG GIỌNG THẬT) — `tong-tai-tap-01`

- **Tổng thời lượng đo thực tế:** `4 phút 18,07 giây` (`258,07s` / `7742 frames @ 30fps`)
- **Giọng đọc:** **Ngọc Huyền** (`VieNeu-TTS` v3 Turbo Apache-2.0, 48 kHz offline, 56/56 dòng PASS `sync_voice.py`, sai số onset trung bình `25,5ms`)
- **Phân đoạn render tăng trưởng (`render_shots.mjs`):** Chuyển cảnh `none` trong cùng địa điểm và `fade` khi đổi hồi/địa điểm → tự tách thành 6 phân đoạn độc lập (sửa 1 hồi không cần render lại cả tập).

## Bảng 32 Shot chi tiết theo mốc thời gian thực tế (`subs/timeline.json`)

| # | Mã `scene` | Mốc thời gian | Thời lượng | Dòng | Địa điểm | Cỡ cảnh | Ghi chú hành động / đạo cụ / âm thanh |
|---:|---|---|---:|---|---|---|---|
| 01 | `s01-hook-spill` | `0:00.00–0:05.28` | 5,28s | 1 | `sanh-tap-doan` | `insert` | **Cold-open hook 0,2s:** Ly cà phê nghiêng đổ, sóng cà phê bắn lên hợp đồng mười tỷ + giấy bay (`ca-phe-do`, `giay-bay`, `whoosh`) |
| 02 | `s02-walk-bump` | `0:05.28–0:10.84` | 5,56s | 2 | `sanh-tap-doan` | `wide` | Hạ My đi bộ 4 frame (`di-bo-ca-phe`, foot-locked) vai chạm vai Minh Luân (`0.495` vs `0.595`), ly cà phê bật khỏi tay (`attachTo`), `buoc-chan` pan trái→giữa, `va-cham` |
| 03 | `s03-ots-ha-my-sorry` | `0:10.84–0:14.22` | 3,38s | 3 | `sanh-tap-doan` | `ots` | OTS qua vai mờ Minh Luân (`nhin-tu-sau`), Hạ My hoảng hốt xin lỗi (`startle`, `giot-mo-hoi`) |
| 04 | `s04-cu-minh-luan-angry` | `0:14.22–0:17.25` | 3,03s | 4 | `sanh-tap-doan` | `close-up` | Cận Minh Luân nổi giận (`dolly-zoom`, `aura-cold`, `tia-set` 0.15, `lean-in`) |
| 05 | `s05-reveal-ceo` | `0:17.25–0:23.19` | 5,94s | 5 | `sanh-tap-doan` | `reveal` | Pull-out lộ tổng tài Trần Minh Luân khoanh tay lạnh lùng |
| 06 | `s06-wipe-sleeve` | `0:23.19–0:31.11` | 7,92s | 6–7 | `sanh-tap-doan` | `medium` | Hạ My cầm `khan-giay-lau.png` (`attachTo: hand-front`) lau tay áo → càng lau càng loang, Minh Luân `flinch` |
| 07 | `s07-lobby-ultimatum` | `0:31.11–0:37.92` | 6,81s | 8–9 | `sanh-tap-doan` | `medium` | Minh Luân lạnh lùng ra lệnh lên phòng; Hạ My phụng phịu rồi `bow` |
| 08 | `s08-office-enter` | `0:37.92–0:42.26` | 4,34s | 10 | `van-phong-ngay` | `wide` | Mở cửa vào phòng tổng tài (`cua-mo`, `room-van-phong`, `reveal-up`) |
| 09 | `s09-office-interrogate` | `0:42.26–0:54.70` | 12,44s | 11–13 | `van-phong-ngay` | `medium` | Minh Luân thẩm vấn lý lịch; Hạ My ôm hồ sơ trả lời (`van-phong-ngay-ghe.png`) |
| 10 | `s10-office-contract-cu` | `0:54.70–1:04.90` | 10,20s | 14–15 | `van-phong-ngay` | `close-up` | Minh Luân nhếch mép giao hạn 50 trang (`ho-so-hop-dong.png`, `lat-giay`) |
| 11 | `s11-office-pout-reaction` | `1:04.90–1:08.96` | 4,06s | 16 | `van-phong-ngay` | `reaction` | Hạ My phụng phịu phản ứng (`dau-gian`, `recoil`) |
| 12 | `s12-office-standoff` | `1:08.96–1:15.34` | 6,38s | 17–18 | `van-phong-ngay` | `medium` | Minh Luân thách thức; Hạ My chuyển `dung` bước lên nhận lời (`step-forward`) |
| 13 | `s13-rival-entrance` | `1:15.34–1:24.45` | 9,11s | 19–20 | `van-phong-ngay` | `wide` | Đỗ Thảo Vy bước vào khung 3 người (`cua-mo`, `enter: slide`) |
| 14 | `s14-rival-clash` | `1:24.45–1:37.06` | 12,61s | 21–23 | `van-phong-ngay` | `medium` | Đấu khẩu Thảo Vy – Hạ My giữ nguyên trục 180° (`step-forward`, `lean-in`) |
| 15 | `s15-ceo-shutdown-cu` | `1:37.06–1:45.18` | 8,12s | 24–25 | `van-phong-ngay` | `close-up` | Minh Luân ngắt lời & bổ nhiệm Hạ My làm trợ lý riêng (`dolly-zoom`, `ding`) |
| 16 | `s16-rival-exit` | `1:45.18–1:49.09` | 3,91s | 26 | `van-phong-ngay` | `wide` | Thảo Vy tức tối bỏ ra ngoài (`leave`, `buoc-chan` pan sang phải) |
| 17 | `s17-assistant-order` | `1:49.09–1:56.92` | 7,83s | 27–28 | `van-phong-ngay` | `medium` | Hạ My ngơ ngác (`giot-mo-hoi`); Minh Luân sai mua cà phê không đường |
| 18 | `s18-cafe-mutter` | `1:56.92–2:05.94` | 9,02s | 29–30 | `quan-ca-phe` | `medium` | Quán cà phê nắng chiều (`tieng-chuong-cua`, `quan-ca-phe-foreground`, `golden-hour`, `petals`); Hạ My lẩm bẩm nói xấu sếp |
| 19 | `s19-cafe-ceo-reveal` | `2:05.94–2:14.62` | 8,68s | 31–32 | `quan-ca-phe` | `reveal` | Minh Luân xuất hiện sau lưng (`enter: slide`); Hạ My giật nảy (`startle`, `dau-than`) |
| 20 | `s20-cafe-contract-insert` | `2:14.62–2:25.43` | 10,81s | 33–34 | `quan-ca-phe` | `medium` | Đạo cụ `hop-dong-danh-dau.png` (`lat-giay`) + Hạ My giải thích lỗi điều khoản 4 |
| 21 | `s21-cafe-praise-cu` | `2:25.43–2:30.53` | 5,10s | 35 | `quan-ca-phe` | `close-up` | Cận Minh Luân mỉm cười khen tinh mắt (`ding`) |
| 22 | `s21-cafe-blush-cu` | `2:30.53–2:35.11` | 4,58s | 36 | `quan-ca-phe` | `close-up` | Cận Hạ My đỏ mặt rung động (`tim-hong`, `hearts`) |
| 23 | `s22-cafe-departure` | `2:35.11–2:40.71` | 5,60s | 37 | `quan-ca-phe` | `wide` | Minh Luân cầm `ly-ca-phe.png` (`attachTo`) bước rời khỏi quán (`keyframes`, `buoc-chan` pan sang phải) |
| 24 | `s23-night-papercut` | `2:40.71–2:48.78` | 8,07s | 38–39 | `van-phong-dem` | `medium` | 8 giờ tối tăng ca (`night-city`, `bokeh`, `room-dem`), giấy cứa tay (`tieng-suyt`, `flinch`) |
| 25 | `s24-night-tray-insert` | `2:48.78–2:58.17` | 9,39s | 40–41 | `van-phong-dem` | `medium` | Minh Luân đặt khay `ca-cao-banh-dau.png` lên bàn (`place`, `dat-ly`) |
| 26 | `s25-night-blush-ceo` | `2:58.17–3:08.86` | 10,69s | 42–43 | `van-phong-dem` | `medium` | Hạ My cảm động (`tim-hong`); Minh Luân đỏ mặt né tránh (`sigh`) |
| 27 | `s26-night-warmth-cliff` | `3:08.86–3:18.61` | 9,75s | 44–45 | `van-phong-dem` | `ots` | Khoảnh khắc ấm áp kết thúc bằng tiếng cửa bật tung (`cua-bat-tung`) |
| 28 | `s27-burst-accuse` | `3:18.61–3:34.28` | 15,67s | 46–48 | `van-phong-dem` | `wide` | Thảo Vy xông vào (`aura-dark`, `shake: strong`) vạch trần thân phận con gái chủ tịch Lê Thị |
| 29 | `s28-ha-my-defend` | `3:34.28–3:44.39` | 10,11s | 49–50 | `van-phong-dem` | `close-up` | Hạ My hốt hoảng giải thích (`dau-than`); Minh Luân hoàn toàn bình tĩnh |
| 30 | `s29-ceo-dismiss-rival` | `3:44.39–3:53.21` | 8,82s | 51–52 | `van-phong-dem` | `wide` | Minh Luân đuổi khéo Thảo Vy (*"chuyện tôi đã biết từ tuần trước"*, `leave`) |
| 31 | `s30-twist-fiance` | `3:53.21–4:10.38` | 17,17s | 53–55 | `van-phong-dem` | `reveal` | Minh Luân tiết lộ bố Hạ My gửi gắm & **hôn ước năm xưa giữa hai nhà** (`dolly-zoom`, `spotlight`, `ding`) |
| 32 | `s31-ending-cliffhanger` | `4:10.38–4:18.07` | 7,69s | 56 | `van-phong-dem` | `reaction` | Cliffhanger kết tập: Hạ My bàng hoàng nhận ra người rơi vào bẫy lại là chính mình |
