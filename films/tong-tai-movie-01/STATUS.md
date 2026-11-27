# STATUS — TRỢ LÝ BẤT ĐẮC DĨ CỦA TỔNG TÀI (MOVIE 01)

- **Dự án:** `films/tong-tai-movie-01/`
- **Trạng thái tổng thể:** **HOÀN TẤT 100% & ĐÃ KIỂM ĐỊNH TOÀN DIỆN (READY FOR YOUTUBE)**
- **Cập nhật lần cuối:** 2026-11-27 16:04 (+07:00)

## Tiến độ từng giai đoạn

| Giai đoạn | Trạng thái | Ghi chú kiểm chứng |
| :--- | :--- | :--- |
| 1. Tiền kỳ & Bibles | **DONE** | `FILM-BIBLE.md`, `CHARACTER-BIBLE.md`, `ENVIRONMENT-BIBLE.md`, `LICENSE-MANIFEST.md` |
| 2. Kịch bản & Storyboard 8 hồi | **DONE** | `SCRIPT.md`, `STORYBOARD.md`, `SHOT-PLAN.md`, `YOUTUBE-METADATA.md`, `lines.json` (116 dòng), `film.json` (99 cảnh) |
| 3. Giọng đọc Ngọc Huyền & SRT | **DONE** | `VieNeu-TTS` offline Apache-2.0, cache `116/116`, đúng `600.000s / 18.000 frames`, `subs/all.srt` UTF-8 |
| 4. Tạo & xử lý 32 tài sản AI mới | **DONE** | 4 bối cảnh 2752×1536, 4 đạo cụ tách nền sạch, 23 sprite nhân vật (khóa tạo hình 100%), `thumbnail-clean.png` + `thumbnail-final.png` (1280×720) |
| 5. Trộn 5 stem & Master âm thanh | **DONE** | `narration.wav`, `dialogue.wav`, `music.wav`, `sfx.wav`, `final-mix.wav` (48 kHz stereo, 600.000s, WAV `-16.00 LUFS / -1.80 dBTP`) |
| 6. Kiểm định QA 60 khung & sửa lỗi | **DONE** | Đã sửa 5 nhóm lỗi thực tế (`SceneView.tsx` viewport clamp, 34 prop keyframes, bối cảnh đêm Hồi 6, 2 prop cutouts, ly cà phê `m86`) |
| 7. Render Full HD 1080p & chuẩn hóa `yuv420p` | **DONE** | 90/90 phân đoạn render song song 6 luồng, ghép 18.000 frames, chuẩn hóa `yuv420p` BT.709, post-AAC `-16.02 LUFS / -1.80 dBTP`, lệch A/V `0.0000s` |
| 8. Xem/nghe thực tế 8 hồi & đóng gói | **DONE** | Đã xem & nghe 8 clip cắt trực tiếp từ MP4 master trên đủ 8 hồi; hoàn thiện `QA-REPORT.md` và đủ 12 hạng mục bàn giao |

## 12 Hạng mục bàn giao đã sẵn sàng

1. Video master MP4 10 phút: `films/tong-tai-movie-01/out/tong-tai-movie-01-final-master.mp4` (`397.87 MB`, `1920×1080`, `30fps`, `18000 frames`, `600.0000s`, `H.264 High`, `yuv420p`, `AAC 48kHz stereo`, `-16.02 LUFS`, `-1.80 dBTP`)
2. Phụ đề UTF-8: `films/tong-tai-movie-01/out/all.srt` (và `films/tong-tai-movie-01/subs/all.srt`)
3. Thumbnail sạch (không chữ): `films/tong-tai-movie-01/out/thumbnail-clean.png` (`1280×720`)
4. Thumbnail hoàn thiện: `films/tong-tai-movie-01/out/thumbnail-final.png` (`1280×720`)
5. Siêu dữ liệu YouTube: `films/tong-tai-movie-01/YOUTUBE-METADATA.md` (và bản sao trong `out/`)
6. Kịch bản hoàn chỉnh: `films/tong-tai-movie-01/SCRIPT.md` (và bản sao trong `out/`)
7. Storyboard 99 shot: `films/tong-tai-movie-01/STORYBOARD.md` (và bản sao trong `out/`)
8. Báo cáo QA trung thực: `films/tong-tai-movie-01/QA-REPORT.md` (và bản sao trong `out/`)
9. Hồ sơ bản quyền thương mại: `films/tong-tai-movie-01/LICENSE-MANIFEST.md` (và bản sao trong `out/`)
10. Danh mục tài sản đầy đủ: `films/tong-tai-movie-01/ASSET-REGISTRY.json` (và bản sao trong `out/`)
11. 5 stem âm thanh 48 kHz stereo 600s: `films/tong-tai-movie-01/audio/{narration,dialogue,music,sfx,final-mix}.wav`
12. Dự án nguồn có thể chỉnh sửa lại từng shot nhờ cache 90 phân đoạn: `films/tong-tai-movie-01/` (bảo toàn nguyên vẹn `films/tong-tai-tap-01/` và `films/test-coffee-spill/`).
