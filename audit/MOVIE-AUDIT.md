# MOVIE AUDIT — `tong-tai-movie-01` (Film Kit 3.0)

- Ngày kiểm định: 2026-11-27 · Người kiểm định: Claude (Opus 5.5) · Branch: `film-kit-4.0`
- File: `films/tong-tai-movie-01/out/tong-tai-movie-01-final-master.mp4` (1920×1080, 30 fps, 600,000 s, H.264 + AAC 48 kHz)
- Kết luận: **Kỹ thuật phát hành đạt (PASS). Chất lượng hoạt hình KHÔNG đạt.** Báo cáo PASS cũ (`QA-REPORT.md`) chỉ đo thông số container/loudness và không đo được chuyển động, diễn xuất hay khẩu hình.

## 0. Phương pháp và giới hạn trung thực

| Loại kiểm tra | Đã làm | Công cụ / file bằng chứng |
|---|---|---|
| Thuật toán trên video thật | Optical flow Farneback 10 mẫu/s trên toàn bộ 600 s; khớp affine RANSAC = chuyển động camera; phần dư = chuyển động cục bộ (nhân vật + hạt khí quyển) | `tools/audit/motion_audit.py` → `audit/data/motion-v3.json`, `audit/data/per-shot-motion.json` |
| Thuật toán trên dữ liệu dựng | Phân tích `film.json` + `engine/public/film/data.json` (dữ liệu render thực tế của phim): pose, biểu cảm, cửa sổ thoại, đạo cụ | `audit/data/shot-table.csv` |
| Khung hình tĩnh | Contact sheet 1 khung / 2,5 s cho 4 hồi (240 khung) | `audit/contact/act-1..4.jpg` |
| Chuỗi khung liên tiếp | 10 khung/s cho va chạm (25,2–28,8 s) và hội thoại (41,0–43,4 s) | `audit/contact/strip-collision-1.jpg`, `strip-dialogue-1.jpg` |
| Kiểm tra mã nguồn | Đọc toàn bộ `engine/src`, `scripts/prepare.mjs`, manifest nhân vật, script âm thanh | trích dẫn dòng ở từng mục |
| **Không làm được** | **Tôi không xem video chạy theo thời gian thực và không nghe âm thanh.** Mọi nhận định về giọng/nhạc dựa trên mã nguồn sinh nhạc và số đo, không phải cảm nhận thính giác. Người dùng cần nghe lại. | — |

Lưu ý về số đo chuyển động cục bộ: chỉ số `local_area` còn tính cả bụi, cánh hoa, bokeh (58/99 shot có `dust`), nên **chuyển động thật của nhân vật còn thấp hơn** con số dưới đây.

## 1. Thống kê toàn phim

| Chỉ số | Giá trị | Ý nghĩa |
|---|---|---|
| Số shot | 99 · trung bình 6,06 s · trung vị 5,67 s · dài nhất 12,2 s · 17 shot > 8 s | Nhịp dựng chấp nhận được; vấn đề nằm trong shot |
| Mẫu có chuyển động cục bộ < 1 % khung | **38,9 %** thời lượng | Gần 4 phút hình gần như đứng yên (chỉ có camera/hạt) |
| Mẫu mà camera là thứ duy nhất chuyển động | **26,2 %** | Camera đang che giấu việc nhân vật không chuyển động |
| Camera `push-in` | **50/99 shot** (+13 handheld, 7 dolly-zoom) | Góc máy lặp; zoom số thay cho bố cục |
| Hành động cơ thể (`actions`) | **2 trong toàn phim** (`stumble`, `bump` ở m04) | 21 loại hành động có code nhưng không được dùng |
| Nhân vật có keyframe di chuyển | 9 lượt trên 137 lượt xuất hiện | 93 % lượt xuất hiện là đứng cố định |
| Số nhân vật trong toàn bộ thế giới | **3** (Hạ My, Minh Luân, Thảo Vy) · 0 nhân vật phụ · 0 quần chúng | Sảnh, văn phòng, quán cà phê, phòng họp trống hoàn toàn |
| Shot theo số người | 0 người: 11 · 1 người: 45 · 2 người: 37 · 3 người: 6 | |
| Bối cảnh | 10 ảnh nền tĩnh; `van-phong-dem.png` dùng 22 shot | Không có lớp nền động nào |
| Pose thực có | Hạ My 4 (đứng, ôm hồ sơ, ngồi, đi bộ 4 khung) · Minh Luân 4 · Thảo Vy **1** | Thảo Vy đứng một tư thế duy nhất suốt 126 s xuất hiện |
| Pose dùng thực tế | `ha-my/dung` 47 lượt, `minh-luan/khoanh-tay` 26, `thao-vy/dung` 20 | |
| Giữ nguyên (pose+biểu cảm) | trung bình 3,7 s; dài nhất 12,0 s (m12, Minh Luân) | |
| Thời gian thoại có ảnh miệng mở | Hạ My **35,6 %** · Minh Luân 50,0 % · Thảo Vy 51,6 % | 50–64 % thời gian nói miệng **đóng cứng** |
| Thời gian xuất hiện có ảnh chớp mắt | Hạ My **11,9 %** · Minh Luân 27,9 % · Thảo Vy **0 %** | Thảo Vy không chớp mắt lần nào |
| Close-up tạo bằng phóng to ảnh toàn thân | **37 shot** (size 1,06–1,55) | Mặt bị upscale ~1,2–1,4×, mềm nét; không có asset bán thân |
| Đạo cụ cạnh nhân vật nhưng không gắn tay | 11 shot | Đạo cụ lơ lửng |

## 2. Danh sách vấn đề (timestamp · shot · bằng chứng · nguyên nhân · đề xuất)

### P1 — Nhân vật là ảnh PNG nguyên khối, không có chuyển động bộ phận (Nghiêm trọng nhất)
- **Toàn phim.** Ví dụ rõ: 00:41–00:43 (`m05`/hội thoại sảnh, `strip-dialogue-1.jpg`): 24 khung liên tiếp dùng cùng hình vẽ thân người; chỉ có camera trượt chậm và Minh Luân đổi ảnh biểu cảm đúng 1 lần (41,9 s). Hạ My không đổi gì trong 2,4 s.
- Bằng chứng mã: mọi manifest (`characters/*/manifest.json`) **không có `layers`**; nhánh rig trong `Actor.tsx:190-245` không bao giờ chạy. "2D skeletal rig", "2-bone IK", "foot locking" trong CHANGELOG 3.0 chỉ là **code chưa từng được dùng**: IK chỉ tính cho tay phải và chỉ khi có `ikHandTarget` cố định (không có đích động, không có ràng buộc thời gian).
- Nguyên nhân gốc: pipeline asset chỉ sinh **ảnh toàn thân 1 góc nhìn**; engine chỉ có thể biến đổi affine cả khối (`breath` = scaleY 0,55–0,95 %, `bodyRotate` ±0,4–1,9°).
- Đề xuất: asset phân lớp sẵn sàng rig (Gemini) + runtime puppet có bone hierarchy (đã triển khai trong 4.0, xem ARCHITECTURE-DECISION).

### P2 — Va chạm mở đầu: xuyên vật thể và nhảy pose (pose pop)
- **00:27,0–00:27,4 `m04-walk-collision`** (`strip-collision-1.jpg`): đầu Hạ My vẽ đè lên mặt Minh Luân; hai sprite chồng nhau thay vì chạm.
- **00:27,5**: Hạ My đổi tức thì từ `di-bo-ca-phe` sang `dung`; ly cà phê **biến mất** khỏi tay trong 1 khung. Minh Luân không có bất kỳ phản ứng cơ thể nào.
- Nguyên nhân: không có kiểm tra chồng lấn theo độ sâu; chuyển pose = đổi ảnh tại 1 frame (`prepare.mjs` push state tại `ls + delay`); không có breakdown pose; đạo cụ không có trạng thái sở hữu.
- Đề xuất: kiểm tra penetration trong QA; chuyển pose qua breakdown/smear hoặc action cut; prop ownership timeline.

### P3 — Đạo cụ lơ lửng, không được cầm
- 00:19,4 `m03` · 00:25,1 `m04` · 01:17,8 `m13` · 01:37,7 `m16` · 02:00,3 `m19` · 03:07,2 `m29` · 03:48,1 `m36` (hồ sơ lơ lửng giữa hai người, 03:47–03:57) · 04:37,5 `m44` (khay ca cao nằm giữa sàn trống) · 04:46,8 `m46` · 06:10,1 `m57` · 07:24,2 `m67`.
- 09:42–09:57 `m88`: ly cà phê trôi cạnh tay Hạ My, không trùng bàn tay.
- Nguyên nhân: 31/41 đạo cụ đặt bằng tọa độ màn hình; `handAnchor` không có trong manifest nào, nên `actorAnchorWorld` dùng hằng số đoán (`bodyW*0.36, charH*0.34`) — không khớp tay vẽ thật.
- Đề xuất: đo `handAnchor` từng pose, prop ownership World→A→B→World, cảnh báo QA khi đạo cụ ở gần nhân vật mà không gắn neo.

### P4 — Khẩu hình gần như không tồn tại
- Toàn phim. Chỉ 6/31 biến thể biểu cảm có ảnh miệng mở. Khi nhân vật nói với biểu cảm khác (vd. `ha-my/dung/gian`, `thao-vy/dung/gian`), miệng đóng suốt câu.
- `lipSyncMethod` ghi trung thực "energy-gated IPA viseme + RMS (NOT forced alignment)", nhưng **không nhân vật nào có ảnh viseme**, nên viseme chỉ bị quy về 3 mức đóng/mở/rộng (`logic.ts:96-126`) — và 2/3 mức thiếu ảnh.
- Điểm làm đúng: lời dẫn (`speaker: null`, 41 dòng) không làm nhân vật mấp máy; 0 dòng thoại có người nói ở ngoài khung.
- Đề xuất: lớp miệng tách rời (mouth sheet 8 khẩu hình mỗi góc nhìn) + forced alignment tiếng Việt (xem mục 9 ARCHITECTURE-DECISION).

### P5 — Mắt và khuôn mặt chết
- Thảo Vy 0 % thời gian có ảnh chớp mắt (`characters/thao-vy/manifest.json`); Hạ My 11,9 %.
- Không có chuyển động mắt, lông mày, nhìn theo người nói. "Phản ứng lắng nghe" (`secondaryMotion.listenNod`) là xoay toàn thân ±1–2,6°, không phải gật đầu.
- Đổi biểu cảm = thay cả ảnh + scale pop 2 % (`exprPop`).
- Đề xuất: face rig phân lớp (mắt/lông mày/miệng/đồng tử); trước mắt có thể suy ra lớp chớp mắt cho mọi biểu cảm vì các biến thể được căn pixel trùng khớp (chỉ 0,1–3 % điểm ảnh khác nhau, đều ở mặt).

### P6 — Thế giới trống
- 00:10–01:00 sảnh tập đoàn: không lễ tân, không bảo vệ, không người qua lại.
- 01:37–02:15 khu làm việc: hàng chục bàn máy tính, 0 nhân viên.
- 03:25–04:27 quán cà phê: không khách, không nhân viên pha chế.
- 07:02–08:47 phòng họp "hội đồng quản trị": 2–3 người **đứng**, ghế trống, không ai ngồi, không người trình bày.
- Nguyên nhân: không có hệ thống nhân vật phụ/quần chúng; schema chỉ có `cast` chính.
- Đề xuất: Tier B/C + crowd engine (đã triển khai trong 4.0).

### P7 — Góc máy lặp, camera che giấu animation
- 50 % shot `push-in`; 08:47–09:57 (`m80–m88`, sân thượng) gần 70 s xoay vòng một two-shot đứng thẳng + close-up phóng to.
- 37 close-up là ảnh toàn thân phóng to 1,06–1,55× (`m06` 00:34, `m07` 00:37, `m38b` 04:09, `m47` 04:56 …) → mặt mềm, không có góc bán thân/OTS thật. OTS `m07` dùng `nhin-tu-sau` phóng 1,55×.
- Đề xuất: asset bán thân và cận mặt độ phân giải riêng; framing preset theo điểm mắt; giới hạn zoom số ≤ 1,15× trong QA.

### P8 — Bối cảnh tĩnh, không có không gian
- 10 ảnh nền phẳng, không lớp chiều sâu (chỉ 9 shot có foreground), không có bản đồ sàn/lối đi/vị trí ghế. Nhân vật đặt bằng `y` tùy ý; tỷ lệ không theo phối cảnh (ví dụ 00:22 Minh Luân `size` khác Hạ My ở cùng độ sâu).
- Chuyển động môi trường duy nhất là hạt bụi/cánh hoa/bokeh phủ lên.
- Đề xuất: spatial layout (horizon, sàn, vật cản, waypoint) cho từng địa điểm; tỷ lệ theo y; lớp môi trường động.

### P9 — Đứng yên kéo dài (đo thuật toán)
| Thời điểm | Độ dài | Shot |
|---|---|---|
| 00:13,1 | 6,3 s | `m02-flashback-arrive` |
| 04:29,9 | 4,6 s | `m42-night-overtime` |
| 04:42,2 | 4,6 s | `m45-night-tray-insert` |
| 05:01,3 | 4,4 s | `m47` |
| 06:16,4 | 6,9 s | `m58`/`m59` montage |
| 06:30,0 | 5,9 s | `m59b-inv-clock` |
| 08:20,9 | 4,2 s | `m74-boardroom-ceo-verdict` |
- Shot có chuyển động cục bộ thấp nhất: `m81` 09:20,8 (98 % mẫu đứng yên), `m08` 00:40,6 (96 %), `m42`, `m18b`, `m18`.

### P10 — Âm thanh (dựa trên mã nguồn, chưa nghe)
- Nhạc `tools/gen_score_movie01.py`: tổng hợp sin "felt piano" + pad, mỗi hồi lặp **4 hợp âm** liên tục; 6 mood. Không có leitmotif nhân vật, không có cue theo sự kiện, không có khoảng lặng có chủ đích → nguy cơ nhàm chán cao. Cần người dùng nghe xác nhận.
- Room tone 7 file sinh từ nhiễu lọc; không có tiếng đám đông, tiếng bước chân biến thể (1 file `buoc-chan.wav`), không có tiếng vải/đồ vật theo tương tác.
- LUFS −16,02 / TP −1,80 dBTP đạt chuẩn kỹ thuật; không chứng minh chất lượng cảm xúc.
- Một giọng Ngọc Huyền đọc toàn bộ: đúng yêu cầu, giữ nguyên.

## 3. Phân loại tính năng Film Kit 3.0

| Tính năng | Có mã | Dùng trong phim | Đã kiểm thử | Ghi chú chất lượng |
|---|---|---|---|---|
| Render Remotion + ghép shot FFmpeg | ✔ | ✔ | ✔ | Ổn định, giữ lại |
| Timeline từ âm thanh TTS thật, SRT, cache TTS | ✔ | ✔ | ✔ | Tốt, giữ lại |
| Mix 5 stem, loudness, true peak | ✔ | ✔ | ✔ | Đạt kỹ thuật |
| Chu kỳ đi bộ theo quãng đường (foot locking) | ✔ | 2 shot | một phần | Chỉ 4 khung; chân vẫn trượt vì tốc độ khung chỉ xấp xỉ |
| Camera preset + keyframe | ✔ | ✔ (keyframe: 2 shot) | ✔ | Lạm dụng push-in |
| Đạo cụ keyframe | ✔ | ✔ | ✔ | 11 shot lơ lửng |
| Đạo cụ gắn neo tay `attachTo` | ✔ | 10 đạo cụ | ✗ | Neo tay là hằng số đoán, không đo theo pose |
| 23 loại `actions` | ✔ | **2** | ✗ | Chỉ khai báo |
| Acting profiles | ✔ | ✔ | ✗ | Chỉ đổi biên độ sin; không đổi pose/nhịp diễn |
| Layered rig, 2-bone IK, pivots | ✔ | **✗ (0 asset)** | ✗ | Danh nghĩa; IK không có đích động hay giới hạn khớp đúng nghĩa |
| Viseme lip-sync | ✔ | ✗ (0 ảnh viseme) | ✗ | Quy về 3 mức; 2/3 mức thiếu ảnh |
| Chớp mắt | ✔ | 3/31 biến thể | — | Thảo Vy 0 % |
| Kiểm tra trục 180° | ✔ | ✔ | ✔ | Chỉ so hướng mặt theo `location` |
| QA 6 cổng | ✔ | ✔ | ✔ | Không có Motion/Acting/Lip-sync QA → PASS giả về chất lượng |

## 4. Nguyên nhân gốc (tóm tắt)

1. **Đơn vị hoạt hình là cả nhân vật**, không phải bộ phận. Không engine nào biến ảnh toàn thân 1 góc thành anime.
2. **Pipeline asset thiếu**: không có turnaround, không có bán thân/cận mặt, không có lớp mặt, không có pose hành động, không có nhân vật phụ/quần chúng.
3. **QA đo container, không đo chuyển động**, nên tính năng danh nghĩa được ghi là đã có.
4. **Không có mô hình không gian** (sàn, độ sâu, vật cản), nên không thể đặt người/đạo cụ đúng hoặc chạy quần chúng.
5. Kịch bản/storyboard dựng chủ yếu bằng "hai người đứng nói" + insert đạo cụ.
