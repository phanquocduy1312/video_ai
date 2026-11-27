---
name: character-kit
description: Tạo và đóng gói nhân vật hoạt hình chibi cao cấp cho engine (ảnh gốc, đa tư thế, chu kỳ đi bộ/chạy đa frame, nhiều góc nhìn trái/phải/sau, 3 mức miệng đóng/mở nhẹ/mở rộng, mắt mở/nhắm/chớp mắt, lớp rig phân tách), cùng đạo cụ, bối cảnh và hiệu ứng đồng nhất. Dùng mỗi khi tạo nhân vật, biến thể, đạo cụ, hiệu ứng hay bối cảnh.
---

# character-kit

Biến ảnh AI chất lượng cao thành bộ sprite cắt nền sạch, đồng trục tuyệt đối, đóng gói thành `manifest.json` + `sheet.png` cho `motion-engine`.

Đọc `references/style-chibi-tong-tai.md` (hoặc `style-chibi-kinh-di.md`) và skill `visual-art-director` + `continuity-control` trước khi tạo bất kỳ ảnh nào.

Script chạy bằng Python trong `.venv`:
```bash
.venv/bin/python .agents/skills/character-kit/scripts/charkit.py <lệnh>
```

## Quy ước đặt tên trong `characters/<id>/raw/`

- **Biểu cảm & 3 mức miệng + chớp mắt:**
  - `<tư-thế>__<biểu-cảm>.png|jpg` → miệng đóng (`closed`)
  - `<tư-thế>__<biểu-cảm>__mo-mieng.png|jpg` → miệng mở nhẹ (`open`)
  - `<tư-thế>__<biểu-cảm>__mo-rong.png|jpg` → miệng mở rộng (`wide`)
  - `<tư-thế>__<biểu-cảm>__nham-mat.png|jpg` → chớp mắt / mắt nhắm (`blink`)
- **Chu kỳ đi bộ / chạy / hành động đa frame (Cấm trượt PNG tĩnh):**
  - `<tư-thế>__f01.jpg`, `<tư-thế>__f02.jpg`, `<tư-thế>__f03.jpg`, `<tư-thế>__f04.jpg` (tối thiểu 4 frame bước chân liền mạch, ví dụ `di-bo-ca-phe__f01..f04`).
- **Tư thế & góc nhìn chuẩn tái sử dụng:**
  - Tư thế: `dung`, `khoanh-tay`, `chong-hong`, `om-ho-so`, `cam-ca-phe`, `cam-ho-so`, `dung-dien-thoai`, `ngoi`, `cui-nguoi`, `di-bo`, `chay`.
  - Góc nhìn: `dung` (nghiêng 3/4 nhìn phải — engine tự lật trái), `nhin-tu-sau` (góc sau lưng cho OTS / rời đi), `quay-nghieng` (góc nghiêng ngang).
- **Lớp rig phân tách & IK (tùy chọn Film Kit 3.0):** Khi nhân vật có bộ phân lớp tách rời (`hairBack`, `skirtOrCoat`, `legLeft/Right`, `body`, `neck`, `head`, `hairFront`, `armLeft/Right` hoặc 2-bone `upperArmRight/foreArmRight`), khai báo `"layers"` cùng `"pivots"` (và `"ikHandTarget"` nếu dùng IK) và `"handAnchor"` (điểm neo bàn tay `[0..1, 0..1]`) trong `manifest.json`. Khi dùng sprite nguyên khối, dùng frame/pose-to-pose chuẩn xác thay vì kéo giãn ảnh thô.

## Lệnh vận hành

```bash
# Đóng gói nhân vật (phóng to -> tách nền isnet-anime -> canh khớp -> manifest.json + sheet.png)
.venv/bin/python .agents/skills/character-kit/scripts/charkit.py build characters/<id> --name "<Tên>" --scale 1 --cycle-fps 9 --strict

# Tách nền đạo cụ (nền xám nhạt -> --mode anime) hoặc hiệu ứng (nền trắng -> --mode white)
.venv/bin/python .agents/skills/character-kit/scripts/charkit.py cutout library/props/raw/*.jpg --out library/props --scale 1 --mode anime
.venv/bin/python .agents/skills/character-kit/scripts/charkit.py cutout library/effects-tong-tai/raw/*.jpg --out library/effects-tong-tai --scale 1 --mode white

# Phóng to bối cảnh 16:9 sắc nét cho 1920x1080 (không tách nền)
.venv/bin/python .agents/skills/character-kit/scripts/charkit.py upscale library/backgrounds/raw/*.jpg --out library/backgrounds --scale 2
```

## Luật nhất quán & kiểm tra bắt buộc

1. **Chỉ tạo các biến thể thực sự xuất hiện trong `STORYBOARD.md` / `SHOT-PLAN.md`.**
2. **Luôn truyền ảnh tham chiếu gốc** (`dung__binh-thuong`) khi tạo tư thế mới, góc nhìn mới hoặc chu kỳ đi bộ; truyền `<pose>__binh-thuong` khi tạo biểu cảm mới; truyền đúng ảnh biểu cảm đó khi tạo `__mo-mieng`, `__mo-rong`, `__nham-mat`.
3. Mở xem trực tiếp `sheet.png` sau mỗi lần `build`/`cutout`. Ảnh nào bị sai tóc, đổi áo, lệch phụ kiện, sót nền xám hoặc lẹm chi tiết trắng → tạo lại ngay trước khi dựng phim.
