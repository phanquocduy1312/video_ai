# Kiểm thử Film Kit 2.0

## Kết quả thực tế trong môi trường bàn giao

| Kiểm tra | Kết quả |
|---|---|
| 6 SKILL.md: YAML/frontmatter theo quick_validate | PASS 6/6 |
| Node syntax checks: scripts *.mjs | PASS |
| TypeScript transpile syntax 13 files | PASS (không phải typecheck đầy đủ) |
| Build SRT demo 34,8 giây, 10 dòng không chồng | PASS |
| Prepare strict, 1920×1080/30fps, 3 lượt cảnh, 2 nhân vật, 24 asset | PASS |
| Chặn profile demo khi không có --allow-demo | PASS |
| Chặn render --final khi chưa có giọng sync | PASS |
| Tạo lệnh QA/render | PASS dry-run, không xuất ảnh/video |
| Tạo 3 stem âm thanh tổng hợp, dò khoảng có tiếng, chuẩn bị voiceTracks | PASS với tín hiệu thử, không phải CapCut |
| Thiếu giọng, dữ liệu cũ, sai FPS | PASS (bị chặn đúng) |
| Character-kit: PNG alpha giả lập, canh biến thể, manifest, contact sheet | PASS |
| Audio mastering 2-pass trên video/tone thử | PASS: FFmpeg xuất file và giữ thời lượng; báo cáo output -16 LUFS |

## Chưa kiểm tra

- `npm ci` không tải được dependencies trong môi trường này: DNS không resolve được registry.npmjs.org. Vì vậy chưa chạy dependency-aware typecheck, Remotion Studio, render QA thật, render MP4 demo hoặc QC hình/tiếng cuối. Không có file MP4 thật của phim demo trong ZIP.
- Chưa chạy rembg isnet-anime/Real-ESRGAN với ảnh AI thật vì thiếu model/dependency. Kiểm tra alpha PNG không thay thế kiểm thử tách nền AI.
- Chưa có giọng CapCut thật của người dùng, nên chưa đo hồ sơ thật hoặc kiểm tra giọng nữ cụ thể. Phát hiện khoảng có tiếng không phải nhận dạng từng từ hoặc lip-sync âm vị.
- Font nhị phân không đóng gói trong bản cập nhật; dùng Baloo 2 cài local hoặc fallback sans-serif. Kiểm tra dấu và bố cục khi render thật.
- Demo có hình đơn giản của Claude, chưa phải art production. Phim mới cần công cụ tạo ảnh có sẵn trong Antigravity hoặc asset người dùng cung cấp.

## Việc cần chạy trên máy có mạng

```bash
python tools/bootstrap.py --install --render-demo
```

Mở `films/demo/qa/`, xem `films/demo/out/demo-nhap.mp4`, kiểm tra log typecheck và ffprobe. Nếu render lỗi, ghi log nguyên văn vào STATUS.md và xử lý, không đánh dấu hoàn thành khi chưa xem kết quả. Khi làm phim thật, hiệu chỉnh giọng CapCut và thử export ít nhất một đoạn thoại trước khi sản xuất dài.
