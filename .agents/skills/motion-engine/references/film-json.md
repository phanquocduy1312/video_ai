# Đặc tả `films/<id>/film.json` (Film Kit 2.1 — Cinematic Engine)

Đường dẫn tư liệu tính từ thư mục gốc dự án (vd `library/backgrounds/sanh-tap-doan.png`) hoặc `./` từ thư mục phim. Mọi trường nâng cấp đều tùy chọn và tương thích ngược 100% với bản 2.0.

## 1. Cấp phim

| Trường | Mặc định | Ý nghĩa |
|---|---|---|
| `id`, `title` | tên thư mục | Mã ASCII chữ thường nối gạch ngang và tiêu đề phim |
| `format` | `1920×1080, 30fps` | Phải khớp `fps` trong `lines.json` |
| `cast` | (bắt buộc) | `{ "<char-id>": "characters/<char-id>" }` |
| `library` | `library/effects`, `library/sfx` | Tùy chọn trỏ sang bộ sticker riêng, vd `{"effects": "library/effects-tong-tai", "sfx": "library/sfx"}` |
| `captions` | `{"mode": "none"}` | Mặc định `"none"` để xuất video sạch cho CapCut |
| `titleCard` | không có | Thẻ tiêu đề đầu phim (`text`, `subtitle`, `seconds`) |
| `music` | không có | Nhạc nền bản quyền sạch (`file`, `volume`, `duck`). Bỏ trống nếu chưa có nhạc rõ bản quyền |
| `defaults` | | Giá trị mặc định cho các cảnh (`camera`, `blur`, `transition`, `vignette`, `lighting`) |

## 2. Cấp cảnh (`scenes.<scene-id>`)

| Trường | Giá trị hỗ trợ | Ý nghĩa |
|---|---|---|
| `shot` | `establishing`, `wide`, `medium`, `close-up`, `extreme-close-up`, `ots`, `reaction`, `pov`, `insert`, `reveal` | Phân loại shot điện ảnh (tự kích hoạt vùng an toàn phù hợp) |
| `background` / `midground` / `foreground` | đường dẫn ảnh | Parallax 3 lớp: hậu cảnh `0.65×`, trung cảnh `0.85×`, nhân vật/đạo cụ `1.0×`, tiền cảnh `1.35×` |
| `blur` / `foregroundBlur` / `foregroundOpacity` | số px / 0..1 | Độ sâu trường ảnh (DoF) hậu cảnh và tiền cảnh |
| `camera` | `static`, `push-in`, `pull-out`, `pan-left`, `pan-right`, `track-right`, `track-left`, `dolly-zoom`, `reveal-up`, `handheld` | Chuyển động máy quay có easing |
| `cameraKeyframes` | `[{ at, x, y, zoom, rotate?, ease? }]` | Điều khiển máy quay theo mốc giây tính từ đầu cảnh |
| `safeZone` | `true` (tự tắt với `insert` / `extreme-close-up`) | Tự bảo vệ đỉnh đầu và vùng an toàn phụ đề |
| `motionBlur` | `0..3` | Làm mờ chuyển động cơ bản của cảnh |
| `lighting` | `none`, `morning-sun`, `golden-hour`, `night-city`, `dramatic-rim`, `cold-office`, `spotlight` | Lớp ánh sáng điện ảnh |
| `atmosphere` / `atmosphereExtra` | `none`, `bokeh`, `petals`, `rain`, `sparkle`, `snow`, `dark`, `dust`, `wind`, `hearts`, `aura-cold`, `aura-warm`, `aura-dark` | Hạt môi trường & khí chất cảm xúc (có thể ghép nhiều lớp) |
| `transition` / `transitionSeconds` | `none`, `fade`, `dip-black`, `slide`, `flash-white` | Chuyển cảnh đầu shot |
| `props` | `[{ id, file, z?, parallax?, motionBlur?, keyframes: [{ at, x, y, size, rotate?, scaleX?, scaleY?, opacity?, blur?, ease? }] }]` | Đạo cụ hoạt ảnh theo timeline |
| `shakes` / `speedLines` / `impacts` / `sfx` | mảng sự kiện theo `at` (giây từ đầu cảnh) | Rung máy, đường tốc độ (`radial`/`horizontal`), khung va chạm (`comic-burst`/`flash`/`invert-hit`), tiếng động hành động |

## 3. Cấp nhân vật trong cảnh (`actors[]`)

| Trường | Ý nghĩa |
|---|---|
| `id`, `pose`, `expression`, `x`, `y`, `size`, `facing`, `z`, `enter`, `hidden` | Bố cục và trạng thái khởi đầu |
| `blur`, `opacity`, `parallax` | Hỗ trợ shot OTS (vd nhân vật tiền cảnh `blur: 6, z: 20, parallax: 1.35`) |
| `keyframes` | `[{ at, x?, y?, size?, rotate?, opacity?, blur?, facing?, pose?, expression?, ease? }]` — blocking di chuyển thật kết hợp chu kỳ đi bộ đa frame |
| `actions` | `[{ at, duration?, kind, strength? }]` — `stumble`, `bump`, `recoil`, `startle`, `lean-in`, `step-forward`, `bow`, `nod` |

Các easing hỗ trợ: `linear`, `smooth`, `ease-in`, `ease-out`, `back-out`, `cubic-in-out`, `expo-out`.
