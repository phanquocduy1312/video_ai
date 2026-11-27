# ASSETS — `test-coffee-spill` (100% tài sản AI cao cấp, tái sử dụng cho Tập 1+)

- **Style Bible:** `.agents/skills/character-kit/references/style-chibi-tong-tai.md` (chibi ngôn tình Trung Quốc cao cấp, tỉ lệ ~2,5 đầu, cel-shading hai tông + bóng nhẹ, không hình học/SVG thô, không chữ).
- **Xử lý tách nền & canh khớp:** `.venv/bin/python .agents/skills/character-kit/scripts/charkit.py` (`rembg 2.0.88`, mô hình `isnet-anime` cho nhân vật/đạo cụ nền xám, `white_key` cho hiệu ứng/tiền cảnh nền trắng).

## 1. Nhân vật Lê Hạ My (`characters/ha-my/`) — 10 ảnh raw, 3 tư thế, 0 cảnh báo `--strict`

| File raw | Vai trò / Tư thế / Biểu cảm | Ảnh tham chiếu | Kiểm tra `sheet.png` |
|---|---|---|---|
| `dung__binh-thuong.jpg` | Ảnh gốc chuẩn 9:16 | Ảnh gốc | PASS (nét sạch, giữ trắng áo/vớ) |
| `di-bo-ca-phe__f01.jpg` | Chu kỳ đi bộ frame 1 (sải chân rộng) | `dung__binh-thuong.jpg` | PASS (685×1244) |
| `di-bo-ca-phe__f02.jpg` | Chu kỳ đi bộ frame 2 (chân lướt qua — đã sửa nhất quán tay) | `di-bo-ca-phe__f01.jpg` | PASS (685×1248, khóa 100% thân trên) |
| `di-bo-ca-phe__f03.jpg` | Chu kỳ đi bộ frame 3 (sải bước ngược) | `dung__binh-thuong.jpg` | PASS (709×1259) |
| `di-bo-ca-phe__f04.jpg` | Chu kỳ đi bộ frame 4 (thu bước) | `dung__binh-thuong.jpg` | PASS (625×1248) |
| `om-ho-so__binh-thuong.jpg` | Ôm hồ sơ — bình thường | `dung__binh-thuong.jpg` | PASS |
| `om-ho-so__so.jpg` | Ôm hồ sơ — hoảng hốt (miệng đóng) | `om-ho-so__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `om-ho-so__so__mo-mieng.jpg` | Ôm hồ sơ — hoảng hốt (miệng mở nhẹ) | `om-ho-so__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `om-ho-so__so__mo-rong.jpg` | Ôm hồ sơ — hoảng hốt (miệng mở rộng) | `om-ho-so__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `om-ho-so__phung-phiu.jpg` | Ôm hồ sơ — phụng phịu lo lắng | `om-ho-so__binh-thuong.jpg` | PASS (khóa pixel 100%) |

## 2. Nhân vật Trần Minh Luân (`characters/minh-luan/`) — 11 ảnh raw, 4 tư thế/góc nhìn, 0 cảnh báo `--strict`

| File raw | Vai trò / Tư thế / Biểu cảm | Ảnh tham chiếu | Kiểm tra `sheet.png` |
|---|---|---|---|
| `dung__binh-thuong.jpg` | Ảnh gốc chuẩn 9:16 | Ảnh gốc | PASS |
| `dung__ngac-nhien.jpg` | Đứng — sững sờ khi bị va chạm | `dung__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `dung__gian.jpg` | Đứng — giận lạnh (miệng đóng) | `dung__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `dung__gian__mo-mieng.jpg` | Đứng — giận lạnh (miệng mở nhẹ) | `dung__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `dung__gian__mo-rong.jpg` | Đứng — giận lạnh (miệng mở rộng) | `dung__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `cam-ho-so__binh-thuong.jpg` | Cầm tập hợp đồng mười tỷ bước ra sảnh | `dung__binh-thuong.jpg` | PASS |
| `nhin-tu-sau__binh-thuong.jpg` | Góc nhìn 3/4 từ phía sau cho shot OTS | `dung__binh-thuong.jpg` | PASS |
| `khoanh-tay__binh-thuong.jpg` | Khoanh tay uy quyền — gốc | `dung__binh-thuong.jpg` | PASS |
| `khoanh-tay__lanh-lung.jpg` | Khoanh tay — ánh nhìn lạnh lùng (đóng) | `khoanh-tay__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `khoanh-tay__lanh-lung__mo-mieng.jpg` | Khoanh tay — nói lạnh lùng (mở) | `khoanh-tay__binh-thuong.jpg` | PASS (khóa pixel 100%) |
| `khoanh-tay__lanh-lung__nham-mat.jpg` | Khoanh tay — chớp mắt | `khoanh-tay__binh-thuong.jpg` | PASS (khóa pixel 100%) |

## 3. Bối cảnh, Tiền cảnh Parallax, Đạo cụ, Hiệu ứng & SFX

- **Bối cảnh & Tiền cảnh (`library/backgrounds/`):**
  - `sanh-tap-doan.png` (2752×1536, sảnh tập đoàn nắng sáng sang trọng)
  - `sanh-foreground.png` (1920×1080 RGBA, 72,4% tâm trong suốt — cột kính vàng champagne & lá cây tiền cảnh parallax `1.35×`)
  - `insert-sanh-blur.png` (2752×1536, nền bokeh ấm cho Insert Shot đổ cà phê)
- **Đạo cụ AI (`library/props/` — xem `sheet.png`):** `ly-ca-phe.png`, `ho-so-hop-dong.png`, `vet-ca-phe-vang.png`, `giay-bay.png`
- **Hiệu ứng AI (`library/effects-tong-tai/` — xem `sheet.png`):** `tia-set.png`, `giot-mo-hoi.png`, `dau-than.png`
- **SFX Foley (`library/sfx/` — tổng hợp cục bộ bản quyền sạch):** `buoc-chan.wav`, `va-cham.wav`, `ca-phe-do.wav`, `giay-bay.wav`, `cua-mo.wav`, `whoosh.wav`, `ding.wav`.

