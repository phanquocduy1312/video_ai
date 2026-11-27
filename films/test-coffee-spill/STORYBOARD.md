# STORYBOARD ĐIỆN ẢNH — `test-coffee-spill` (Đoạn kiểm thử cảnh đổ cà phê Tập 1)

- **Mục tiêu:** Chứng minh đầy đủ tiêu chuẩn sản xuất **Film Kit 2.1 (Cinematic Production Upgrade)** trước khi sinh hàng loạt 45+ biến thể cho toàn bộ Tập 1.
- **Định dạng:** Full HD `1920×1080`, `30 fps`, thời lượng ~29,7 giây, **video sạch không phụ đề cứng** (`captions: none`).
- **Tình trạng âm thanh:** Bản kiểm thử hình ảnh dùng timeline dự đoán từ hồ sơ tạm (`--allow-demo`, chỉ dùng cho thử nghiệm, không phải giọng CapCut chính thức) kèm bộ SFX hành động tổng hợp cục bộ (`cua-mo`, `buoc-chan`, `va-cham`, `ca-phe-do`, `giay-bay`, `whoosh`), không dùng nhạc không rõ bản quyền.

---

## Bảng phân cảnh 7 Shot liên hoàn (Show, Don't Tell + Quy tắc 180 độ)

| Shot | Scene ID | Loại shot | Mốc thời gian | Máy quay & Parallax | Hành động trực quan & Đạo cụ | Ánh sáng / Không khí / Hiệu ứng | SFX hành động |
|---|---|---|---|---|---|---|---|
| 1 | `s01-establishing` | `establishing` | 0:00 → 0:04.3 | `reveal-up` + tiền cảnh cột kính & lá cây `sanh-foreground.png` (`parallax 1.35×`, `foregroundBlur: 3`) | Thiết lập không gian sảnh Tập đoàn Trần Thị sang trọng tràn ngập nắng sớm, chưa vào nhân vật | `morning-sun` + `dust` (hạt bụi nắng lơ lửng) | `cua-mo` (0.2s) |
| 2 | `s02-walk-bump` | `wide` (Tracking) | 0:04.3 → 0:08.8 | `track-right` + parallax 3 lớp | **Hạ My đi bộ thật bằng chu kỳ 4 frame (`di-bo-ca-phe__f01..f04`)** từ trái sang phải (`x: 0.14 → 0.48`) ôm hồ sơ và cầm ly cà phê; **Minh Luân** cầm hợp đồng (`cam-ho-so`) bước vào từ phải (`x: 0.92 → 0.60`); va chạm tại `2.6s`: `stumble` + `bump` + `giay-bay.png` tung lên | `comic-burst` impact frame (3 frame) + `speedLines` radial + `shake: strong` | 6 tiếng `buoc-chan` theo bước chân, `va-cham` (2.6s), `giay-bay` (2.72s) |
| 3 | `s03-insert-spill` | `insert` (ECU) | 0:08.8 → 0:12.5 | `cameraKeyframes` đẩy cận & nghiêng nhẹ (`zoom 1.0 → 1.16`) trên nền bokeh macro `insert-sanh-blur.png` | **Hoạt ảnh 4 đạo cụ keyframe:** `ly-ca-phe.png` bay vào nghiêng `126°` có `motionBlur` → `vet-ca-phe-vang.png` bung tia cà phê bắn thẳng lên `ho-so-hop-dong.png` khiến tập hợp đồng giật nảy → `giay-bay.png` bay qua tiền cảnh DoF | `morning-sun` + `speedLines` horizontal + `flash` impact (2 frame) + `shake` | `giay-bay` (0.15s, 1.25s), `ca-phe-do` (0.52s) |
| 4 | `s04-cu-minh-luan` | `close-up` | 0:12.5 → 0:15.9 | `dolly-zoom`, hậu cảnh xóa phông sâu (`blur: 6`) | **Minh Luân** (giữ đúng hướng nhìn trái theo quy tắc 180 độ) chuyển mượt từ `ngac-nhien` sang `gian` (3 mức miệng đóng / `mo-mieng` / `mo-rong`) + `action: lean-in` | `cold-office` + `aura-cold` (khí chất lạnh áp đảo) + `tia-set` + `speedLines` radial | `whoosh` (0.05s) |
| 5 | `s05-ots-ha-my` | `ots` (Over-the-shoulder) | 0:15.9 → 0:20.6 | `handheld` nhẹ + DoF 2 tầng nhân vật | **Góc qua vai thật:** `minh-luan` tư thế **`nhin-tu-sau`** ở tiền cảnh phải mờ (`blur: 6, z: 20, parallax: 1.35`); **Hạ My** (`om-ho-so`, `so`, 3 mức miệng đóng / `mo-mieng` / `mo-rong`) hoảng hốt `startle` ở trung cảnh trái nhìn sang phải | `morning-sun` + `dust` + `giot-mo-hoi` trượt thái dương | — |
| 6 | `s06-reveal-ultimatum` | `reveal` (Medium-Wide) | 0:20.6 → 0:24.8 | `pull-out` + `focus: speaker (zoom 1.16)` có Safe-Zone Guard + tiền cảnh parallax | Hai người đối mặt giữ đúng trục trái–phải: **Minh Luân** chuyển sang tư thế **`khoanh-tay`** (`lanh-lung`, chớp mắt `nham-mat`, mấp máy miệng) ra lệnh lạnh lùng; **Hạ My** phản ứng `phung-phiu` kèm `action: bow` | `dramatic-rim` + `dust` | — |
| 7 | `s07-tag-ending` | `reaction` (MCU) | 0:24.8 → 0:29.7 | `push-in`, hậu cảnh xóa phông (`blur: 5`) | Cận trung phản ứng hoảng hốt của **Hạ My** (`recoil`) khép lại đoạn kiểm thử bằng móc câu đầu Tập 1 | `morning-sun` + `wind` + `dau-than` + `speedLines` radial | `whoosh` (0.0s) |
