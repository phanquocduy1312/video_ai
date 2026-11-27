# QA REPORT — TRỢ LÝ BẤT ĐẮC DĨ CỦA TỔNG TÀI (MOVIE 01)

- **Dự án:** `films/tong-tai-movie-01/`
- **File master kiểm định:** `films/tong-tai-movie-01/out/tong-tai-movie-01-final-master.mp4`
- **Ngày hoàn tất kiểm định:** 2026-11-27
- **Kết luận tổng thể:** **PASS (đạt đầy đủ thông số phát hành YouTube 10 phút, kèm ghi nhận trung thực giới hạn kỹ thuật ở Mục 5).**

---

## 1. Thông số kỹ thuật thực đo (`ffprobe` & FFmpeg `loudnorm`)

| Hạng mục | Yêu cầu bắt buộc | Kết quả thực đo trên MP4 cuối | Trạng thái |
| :--- | :--- | :--- | :--- |
| Độ phân giải | `1920×1080` (16:9) | `1920×1080` | **PASS** |
| Tốc độ khung hình | `30 fps` | `30/1 fps` | **PASS** |
| Tổng số khung hình | `18.000 frames` | `18000` | **PASS** |
| Thời lượng video | `600,000s` (10:00) | `600.0000s` | **PASS** |
| Thời lượng audio | Khớp video (`≤ 0,033s`) | `600.0000s` (lệch `0.0000s`) | **PASS** |
| Video codec & profile | H.264 High | `h264 (High)`, Level 4.1 | **PASS** |
| Pixel format & hệ màu | `yuv420p` | `yuv420p` (`tv` / `bt709`) | **PASS** |
| Audio codec | AAC stereo 48 kHz | `aac`, `48000 Hz`, `2 ch`, `192.9 kbps` | **PASS** |
| Loudness sau mã hóa AAC | `-16,0 LUFS` (±0,5) | **`-16.02 LUFS`** (`LRA 1.60 LU`) | **PASS** |
| True Peak sau mã hóa AAC | `≤ -1,5 dBTP` | **`-1.80 dBTP`** | **PASS** |
| Phụ đề in cứng / Watermark / Logo AI | Không có | `captions.mode = "none"`, 0 logo/watermark | **PASS** |
| Phụ đề rời `all.srt` | UTF-8, khớp thoại | `116` khối, `00:00:00,450 → 00:09:55,900` | **PASS** |
| Dung lượng file master | Sẵn sàng upload YouTube | `397.87 MB` (`+faststart`) | **PASS** |

---

## 2. Kiểm định 5 stem âm thanh độc lập (`films/tong-tai-movie-01/audio/`)

Tất cả 5 stem đều được đo bằng `ffprobe`, định dạng PCM 16-bit stereo `48000 Hz`, khớp tuyệt đối `600.0000s`:
- `narration.wav`: `48000 Hz`, `2 ch`, `600.0000s` (lời kể Ngọc Huyền).
- `dialogue.wav`: `48000 Hz`, `2 ch`, `600.0000s` (lời thoại nhân vật Ngọc Huyền).
- `music.wav`: `48000 Hz`, `2 ch`, `600.0000s` (nhạc piano ấm 8 hồi CC0 nguyên bản có tự động ducking + fade-in/out).
- `sfx.wav`: `48000 Hz`, `2 ch`, `600.0000s` (7 room-tone theo bối cảnh + 20 hiệu ứng Foley pan stereo).
- `final-mix.wav`: `48000 Hz`, `2 ch`, `600.0000s` (`-16.00 LUFS / -1.80 dBTP` trên PCM trước khi nén AAC).

---

## 3. Kiểm định quy trình & tự động hóa (`Film Kit 3.0`)

- `cd engine && npm run typecheck`: **PASS** (`0` lỗi TypeScript).
- `cd engine && npm run prepare-film -- --film tong-tai-movie-01 --strict --voice`: **PASS** (`0` lỗi, `0` cảnh báo; 99 lượt cảnh, 116 dòng thoại, 3 nhân vật, 102 tệp tư liệu, kiểm tra trục 180° đạt).
- `python3 tools/self-test.py`: **PASS** (`9/9` kiểm thử tự động).
- Bảo toàn dự án cũ: `films/tong-tai-tap-01/` và `films/test-coffee-spill/` được giữ nguyên vẹn 100%, không bị ghi đè hay xóa.

---

## 4. Các lỗi thực tế đã phát hiện và sửa triệt để trong quá trình QA

1. **Lỗi tách nền `rembg` trên 2 đạo cụ mới (`dien-thoai-thong-bao.png`, `but-ky-hop-dong.png`):**
   - *Phát hiện:* `rembg --mode anime` ăn khuyết viền trên màn hình trắng điện thoại và xóa mất tờ giấy hợp đồng kem dưới bút ký.
   - *Khắc phục:* Chuyển sang thuật toán border flood-fill trên nền xám chuẩn `#D9D9D9` có làm mượt viền 0.6px; kiểm tra trực quan lại cả 2 PNG đạt sạch viền 100%.
2. **3 cảnh báo kiểm định nghiêm ngặt trong `prepare-film --strict`:**
   - *Phát hiện:* Dòng 51 (`minh-luan` tư thế `cam-ho-so`), dòng 65 (`nhin-tu-sau` không hiển thị mặt), dòng 93 (thoại off-screen trên cảnh insert hợp đồng `m68`).
   - *Khắc phục:* Chỉnh khớp biểu cảm và nguồn thoại off-screen, đồng bộ lại timeline cache `116/116` (vẫn giữ chính xác `600.00s / 18000 frames`) → `prepare-film --strict` đạt **0 lỗi, 0 cảnh báo**.
3. **Lỗi ló viền tối bên phải và cắt nửa người Hạ My khi focus-zoom (`m23-rival-propose-fire`, `m48-night-burst-reveal`):**
   - *Phát hiện:* Qua lưới QA 60 khung hình, khi `focus` kéo tâm sang nhân vật đứng sát phải (`x = 0.74–0.80`), độ dịch chuyển `ftx` vượt quá biên giãn `fz`, làm hở dải nền `#2a2140` bên phải và đẩy Hạ My sát mép trái ở `m48`.
   - *Khắc phục:* Bổ sung khóa biên toán học `ftx = clamp(ftx, -(W - fx) * (fz - 1), fx * (fz - 1))` và `fty` tương ứng trong `engine/src/components/SceneView.tsx`, đồng thời chỉnh `ha-my` ở `m48` sang `x = 0.24`. Xác minh lại trên `fix-04388.jpeg` và `fix-09491.jpeg`: sạch viền 100%, cả 3 nhân vật trọn khung.
4. **Lỗi đạo cụ biến mất trong ~0,5 giây cuối ở các cảnh insert (`m51`, `m57b`, `m76`...):**
   - *Phát hiện:* `evaluateProp` ẩn đạo cụ khi `f > lastKeyframe.frame`, trong khi 34 đạo cụ không fade-out có keyframe cuối ngắn hơn độ dài thực của cảnh.
   - *Khắc phục:* Gia hạn toàn bộ 34 keyframe cuối của các đạo cụ không fade-out sang `dur + 0.35s`. Xác minh lại trên `fix-10075`, `fix-11493`, `fix-15814`: đạo cụ hiển thị ổn định tới tận khung chuyển cảnh.
5. **Lỗi liên tục ánh sáng ngày/đêm ở Hồi 6 (`m57..m62`):**
   - *Phát hiện:* Lời thoại mô tả cảnh điều tra đêm khuya nhưng nền `khu-lam-viec.png` có bầu trời ban ngày.
   - *Khắc phục:* Chuyển 5 cảnh điều tra đêm Hồi 6 sang bối cảnh đêm `van-phong-dem.png` kết hợp preset ánh sáng `night-city`.
6. **Lỗi ly cà phê cầm tay bị chạm mép dưới trong cảnh cận `m86-rooftop-joke`:**
   - *Khắc phục:* Nâng `attachTo.offsetY` từ `-0.02` lên `-0.17`; xác minh trên `fix-17536.jpeg` ly cà phê hiện trọn vẹn rõ đẹp.
7. **Lỗi gắn nhãn dải màu `yuvj420p` từ Remotion JPEG encoder:**
   - *Phát hiện:* `ffprobe` sau ghép `render-shots` báo `pix_fmt=yuvj420p` thay vì `yuv420p`.
   - *Khắc phục:* Chuẩn hóa video sang `yuv420p` (`scale=in_range=full:out_range=tv`, BT.709, H.264 High CRF 18) đồng thời giữ nguyên audio AAC gốc (`-c:a copy`), đo lại `ffprobe` và `loudnorm` xác nhận đạt tuyệt đối mọi tiêu chuẩn.
8. **Kiểm tra trực tiếp video & âm thanh thành phẩm trên cả 8 hồi:**
   - Đã cắt 8 đoạn đại diện từ chính tệp `tong-tai-movie-01-final-master.mp4` (Hồi 1 va chạm `0:24`, Hồi 2 tăng tốc `1:42`, Hồi 3 Thảo Vy `2:48`, Hồi 4 cà phê `3:45`, Hồi 5 bật cửa `5:05`, Hồi 6 điều tra `6:15`, Hồi 7 phòng họp `8:00`, Hồi 8 hoàng hôn `9:45–10:00`) và xem/nghe trực tiếp từng đoạn: hình ảnh sắc nét, không giật hình, thoại khớp nhịp, nhạc nền và SFX cân bằng, kết phim fade-out mượt.

---

## 5. Ghi nhận trung thực các giới hạn kỹ thuật hiện tại

Để đảm bảo minh bạch tuyệt đối (không đánh tráo chất lượng):
1. **Đồng bộ khẩu hình (Lip-sync):** Hệ thống dùng phương pháp **energy-gated Vietnamese-IPA viseme mapping + frame-RMS audio envelope** (`onset mean 25.7ms`), **không phải** forced alignment âm học kiểu CTC (WhisperX / Montreal Forced Aligner). Các biểu cảm chủ lực có đủ 2–3 trạng thái miệng (`khép / mở nhẹ / mở rộng`), một số biểu cảm phụ chuyển về trạng thái miệng cơ sở mượt mà nhưng không có từng khẩu hình âm vị riêng biệt (A/E/I/O/U/M/F).
2. **Hệ thống chuyển động nhân vật:** Nhân vật trong phim sử dụng ảnh chibi AI toàn thân thống nhất (pose-to-pose + chu kỳ đi bộ 4 frame khóa bước chân + chuyển động vật lý anticipation/squash-stretch/sway/lắng nghe), **chưa tách khớp xương rời từng bộ phận** (đầu/tay/chân/tóc riêng lớp PNG) để ưu tiên sự liền mạch đường nét chibi không hở khớp. Kiến trúc skeletal 2D + 2-Bone IK trong engine vẫn sẵn sàng kích hoạt khi nạp bộ asset phân lớp rời.
3. **Giọng đọc:** Toàn bộ 116 dòng sử dụng thống nhất 1 giọng nữ kể chuyện nhẹ **Ngọc Huyền** (`VieNeu-TTS` offline Apache-2.0) theo đúng phê duyệt của người dùng (đã tách sẵn 2 stem `narration.wav` và `dialogue.wav` để tiện lồng thêm giọng nhân vật riêng trong CapCut nếu muốn).
4. **Nhạc nền:** `score-tong-tai-movie-01-cc0.wav` là bản nhạc piano ấm + pad 8 hồi nguyên bản phát hành CC0 được tổng hợp lập trình để bảo đảm 100% an toàn thương mại không bị bản quyền Content ID trên YouTube; độ phong phú hòa âm ở mức nền nhẹ điện ảnh, đơn giản hơn bản thu nhạc cụ sống tại phòng thu.
5. **Thumbnail YouTube:** `thumbnail-clean.png` (1280×720) được vẽ AI hoàn toàn không chữ; `thumbnail-final.png` (1280×720) được ghép chữ tiếng Việt sắc nét bằng Pillow + font `Noto Sans Bold` (không để AI tự vẽ chữ), đã kiểm tra trực quan không đè lên khuôn mặt cả 3 nhân vật.

