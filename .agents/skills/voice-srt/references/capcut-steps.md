# Hướng dẫn CapCut cho người dùng

Agent chép phần phù hợp gửi cho người dùng. Tên menu có thể khác một chút giữa các phiên bản
CapCut (tiếng Việt / tiếng Anh, máy tính / điện thoại); nên dùng CapCut trên máy tính.

## Hiệu chỉnh giọng (một lần cho mỗi giọng)

1. Tạo dự án CapCut mới, trống.
2. Nhập file `calib.srt`: vào phần Văn bản / Phụ đề, chọn nhập tệp phụ đề (Import captions / Local captions).
3. Trên timeline, chọn TẤT CẢ các dòng phụ đề vừa nhập.
4. Chọn Văn bản thành giọng nói (Text to speech), chọn giọng sẽ dùng cho phim và tốc độ đọc,
   rồi bấm tạo. Không chỉnh gì thêm: không kéo, không cắt đoạn giọng nào.
5. Xuất: nếu có tùy chọn chỉ xuất âm thanh thì chọn MP3 hoặc WAV; nếu không có thì cứ xuất video,
   script tự tách tiếng.
6. Gửi file đó cho agent, kèm tên giọng và tốc độ đã chọn.

Sau này đổi giọng hoặc đổi tốc độ thì phải hiệu chỉnh lại.

## Lồng giọng cho phim

1. Tạo dự án mới, kéo video phim (bản agent render, chưa có giọng) vào timeline, đặt ở đầu (0:00).
2. Nhập file SRT:
   - Một giọng: nhập `all.srt`.
   - Nhiều giọng: nhập lần lượt từng file `voice-<tên>.srt`. Mỗi file thành một rãnh phụ đề riêng.
3. Với từng rãnh phụ đề: chọn tất cả dòng của rãnh đó, chọn Văn bản thành giọng nói, chọn đúng giọng và
   đúng tốc độ như lúc hiệu chỉnh cho giọng đó.
4. Kiểm tra clip TTS có bắt đầu đúng timecode SRT (tùy bản CapCut). Không kéo/cắt clip hoặc đổi tốc độ; nếu CapCut tự dồn clip, đặt lại đúng mốc rồi kiểm tra.
5. Chỉnh kiểu chữ phụ đề (ví dụ chữ vàng viền đen), lưu thành mẫu để các phim sau dùng lại.
   Nếu video đã có phụ đề in sẵn (film.json đặt `"captions": "burn"`), tắt hiển thị các rãnh phụ đề sau khi tạo
   giọng, chỉ giữ lại giọng.
6. (Nên làm với phim đầu tiên) Xuất riêng âm thanh gửi agent chạy kiểm tra. Có dòng nào lố thì agent sẽ
   báo số dòng cần tạo lại.
7. Xuất video hoàn chỉnh.

## Đưa giọng trở lại engine để xuất bản cuối

- Nếu chỉ dùng giọng nữ nhẹ: chọn `all.srt` khi kịch bản có một speaker. Nếu nhiều vai, nhập từng file riêng; không nhập thêm `all.srt`.
- Tắt toàn bộ nhạc nền và SFX, giữ duy nhất một vai. Xuất WAV/MP3 (hoặc video nếu không có tùy chọn audio), từ đúng 0:00, gồm khoảng lặng trước câu đầu và giữa các câu. Không dùng chức năng tự xóa khoảng lặng. Lặp lại cho mỗi speaker.
- Lưu vào `films/<id>/voice/`, ví dụ `narrator.wav`, `tong-tai.wav`. Tạo `stems.json` với key đúng tên speaker, value tên file tương ứng. Chạy `sync_voice.py` theo skill voice-srt. Không gửi audio đã trộn với nhạc cho bước đo.
- Nếu chỉ muốn xuất trực tiếp từ CapCut, sau khi nghe kiểm tra thì xuất ở đúng độ phân giải/fps của video gốc. Nếu bản đã có phụ đề burn-in, tắt hình phụ đề CapCut để không bị chồng chữ.
