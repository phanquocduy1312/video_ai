# ASSETS — `tong-tai-tap-01`

- **Style bible áp dụng:** `.agents/skills/character-kit/references/style-chibi-tong-tai.md` (KHỐI PHONG CÁCH nguyên văn)
- **Công cụ tạo ảnh:** Công cụ tạo ảnh tích hợp (`image-generator`), lưu file thật vào `raw/` và xử lý tách nền/canh khớp bằng `.venv/bin/python .agents/skills/character-kit/scripts/charkit.py` (`rembg 2.0.88`, mô hình `isnet-anime`).

## 1. Ảnh gốc nhân vật & bối cảnh mẫu (đợt 1 — đã tạo, đã tách nền & kiểm tra)

| File gốc (`raw/`) | Kết quả (`parts/` / `backgrounds/`) | Tham chiếu | Kích thước | Trạng thái |
|---|---|---|---|---|
| `characters/ha-my/raw/dung__binh-thuong.jpg` | `characters/ha-my/parts/dung__binh-thuong.png` (`sheet.png`) | Không (ảnh gốc) | 517×1268 RGBA | Chờ duyệt người dùng |
| `characters/minh-luan/raw/dung__binh-thuong.jpg` | `characters/minh-luan/parts/dung__binh-thuong.png` (`sheet.png`) | Không (ảnh gốc) | 548×1226 RGBA | Chờ duyệt người dùng |
| `characters/thao-vy/raw/dung__binh-thuong.jpg` | `characters/thao-vy/parts/dung__binh-thuong.png` (`sheet.png`) | Không (ảnh gốc) | 604×1229 RGBA | Chờ duyệt người dùng |
| `library/backgrounds/raw/van-phong-ngay.jpg` | `library/backgrounds/van-phong-ngay.png` | Không | 2752×1536 RGB | Chờ duyệt người dùng |

## 2. Biến thể nhân vật, bối cảnh còn lại & hiệu ứng (đợt 2 — chờ duyệt đợt 1)

- Chờ người dùng duyệt kịch bản, shot plan và 4 ảnh đợt 1 trước khi tạo 45 ảnh biến thể nhân vật (tạo từ đúng ảnh tham chiếu để khóa nét/tỉ lệ/vị trí), 3 bối cảnh còn lại (`sanh-tap-doan`, `quan-ca-phe`, `van-phong-dem`) và 6 sticker hiệu ứng trong `library/effects-tong-tai/`.
