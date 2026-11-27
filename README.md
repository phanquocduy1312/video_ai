# FILM KIT 4.0 (đang phát triển) — Anime Production Studio

> Nhánh `main` = Film Kit 4.0 đang làm dở. Bản 3.0 gốc được giữ nguyên ở tag **`v3.0-baseline`**.
> Repo chỉ chứa **code, tài liệu và dữ liệu JSON**. Ảnh/âm thanh/video (PNG, WAV, MP4, ~2,3 GB) **không** được đẩy lên (xem `.gitignore`), cần copy riêng.

## Trạng thái 4.0 (2026-11-27)

| Hạng mục | Trạng thái |
|---|---|
| Audit phim 10 phút | Xong: `audit/MOVIE-AUDIT.md` (timestamp, bằng chứng, nguyên nhân gốc) |
| Engine v4 lõi (`engine/src/v4/`) | Xong + 16 unit test: skeleton/FK, two-bone IK + giới hạn khớp, walk khóa chân theo quãng đường (trượt chân = 0 px), 30 clip hành động, state machine, spring tóc/váy, look-at, face (chớp mắt, viseme, phản ứng lắng nghe), crowd (seed cố định, waypoint, A*, tránh va chạm, LOD), set layout (phối cảnh, sàn, vật cản, occluder), đạo cụ + continuity |
| Tích hợp render | Xong: `prepare_v4.mjs` (post-pass), `SceneView` v4 (floor lock, sắp xếp chiều sâu, crowd, puppet, occluder, lớp môi trường lắc), `Actor` dùng face patch |
| Face patch cho 3 nhân vật cũ | Có (`tools/rig/face_patches.py`) — miệng nói cho mọi biểu cảm; chớp mắt chỉ ở các biểu cảm qua QA. **Lần chạy cuối bị dừng giữa chừng → chạy lại 3 nhân vật** |
| Test so sánh A/B/C | Đã render A và B (v3 vs v4, cùng thoại/giọng/thời lượng). C mới có ảnh tĩnh |
| Nhân vật quần chúng / thư ký / lễ tân / bảo vệ | Đang là **tech puppet procedural (KHÔNG phải art sản xuất)** để chứng minh runtime. Cần Gemini tạo art phân lớp thật |
| Chưa làm | `audit/ARCHITECTURE-DECISION.md`, `handoff/` (CLAUDE-TO-CHATGPT, GEMINI-ASSET-REQUESTS), cập nhật skill, Motion QA script, metrics so sánh, ZIP |

## Chạy nhanh

```bash
cd engine && npm ci
npm test                                   # 16 unit test engine v4
python3 ../tools/build_v4_tests.py         # tạo film.json cho 3 test
node scripts/prepare.mjs --film test-v4-a-lobby --voice
npm run prepare-v4 -- --film test-v4-a-lobby
npx remotion render Main ../audit/compare/test-a-lobby-v4-silent.mp4 --frames=0-535 --muted
```

Tạo lại dữ liệu cần ảnh gốc: `tools/slice_film.py` (cắt phim thành test), `tools/rig/face_patches.py characters/<id>`,
`tools/rig/make_tech_puppet.py` (extras previs), `tools/rig/cut_set_layers.py library/sets/<set>.json`.

---

# FILM KIT 2.0 — Chibi Story Studio

Bộ dự án dùng lại cho Gemini/Antigravity: phim hoạt hình chibi tổng tài – tiểu thư, ngôn tình, hài, kinh dị. Engine Remotion cố định, agent chỉ tạo kịch bản JSON, ảnh nhân vật/bối cảnh và chỉ đạo cảnh; không phải viết lại engine cho mỗi tập. Không yêu cầu Gemini API key nếu môi trường Antigravity của bạn có công cụ tạo ảnh và lưu được file.

**Bản này hoàn thiện quy trình và sửa lỗi trên bộ Claude đã làm.** Đã chạy thử offline pipeline dữ liệu, SRT, đồng bộ âm thanh mô phỏng, bộ nhân vật PNG và mastering âm thanh. Chưa kiểm tra được render Remotion thật do môi trường kiểm thử không truy cập npm registry. Phim demo chỉ có nhân vật minh họa tạm và nhạc/SFX thử; không phải phong cách hình ảnh sản xuất cuối và không có giọng CapCut thật. Xem `TEST-REPORT.md`.

## 1. Bắt đầu trên máy của bạn

1. Giải nén toàn bộ `film-kit/` vào thư mục riêng (giữ cả thư mục ẩn `.agents`). Không ghi đè lên dự án phim đang làm nếu chưa sao lưu.
2. Cài Node.js LTS tương thích (20.19+, 22.13+ hoặc 24+), Python 3.11/3.12, FFmpeg gồm cả `ffprobe`. Cho phép mạng để cài gói, tải trình duyệt Remotion và model tách nền nếu cần.
3. Mở đúng thư mục `film-kit/` trong Antigravity, mở `PROMPT-ANTIGRAVITY.md`, dán phần prompt cho Gemini. Hoặc tại terminal của thư mục gốc:

```bash
python tools/bootstrap.py --install --render-demo
```

Lệnh tự cài dependencies theo `package-lock.json`, tạo `.venv` cho xử lý ảnh, chạy kiểm thử, chuẩn bị phim demo, typecheck, ảnh QA và bản nháp. Nếu dùng Chrome/Chromium đã cài, thêm `--browser /duong/dan/chrome`. Nếu không cần cài lại, chạy `python tools/bootstrap.py --render-demo`. Khi cài lỗi, giữ log và xử lý nguyên nhân; không tự tuyên bố render thành công.

Kết quả dự kiến khi chạy thành công: `films/demo/qa/` và `films/demo/out/demo-nhap.mp4` (demo khoảng 34,8 giây, 30 fps). `engine/` có `npm run dev` để xem Remotion Studio. Thực hiện từ `engine/`.

Dùng Python của `.venv` khi chạy `charkit.py`: Linux/macOS `.venv/bin/python`, Windows `.venv\Scripts\python.exe`. Đầu tiên mô hình `isnet-anime` có thể phải tải về. Ảnh PNG trong suốt không cần tách nền lần nữa. Real-ESRGAN là tùy chọn. Font phụ đề dùng Baloo 2 nếu đã cài trên máy; không có thì trình duyệt dùng sans-serif. Nếu muốn giữ chính xác kiểu chữ, cài Baloo 2 hợp pháp trên máy trước khi QA.

## 2. Sản xuất một phim

Nhắn Gemini: `Dùng film-director. Làm tập 1 phim hoạt hình chibi tổng tài – tiểu thư: cô trợ lý vô tình làm đổ cà phê lên hồ sơ của giám đốc. 5 phút, 16:9, 30 fps, giọng kể nữ nhẹ kiểu video Vietsub. Chuẩn bị SRT CapCut, dùng ảnh tham chiếu giữ nhân vật nhất quán.`

Quy trình: chốt brief → kịch bản + shot plan → duyệt nhân vật gốc → tạo sprite/biểu cảm/bối cảnh → build SRT → QA bố cục → dựng bản `-capcut.mp4` → tạo giọng CapCut → kiểm tra giọng → render `-final.mp4` nếu đưa giọng trở lại engine. Người dùng có thể chọn xuất trực tiếp trong CapCut thay vì render lần hai.

Mỗi tập lưu trong `films/<id>/`; lưu `STATUS.md` để lần sau chỉ cần nói “tiếp tục từ bước dở”. Không tạo lại tài sản đã duyệt trừ khi thật sự lỗi. Tùy cảnh có thể dùng 24/25/30/50/60 fps; mọi timeline cùng fps với `film.json`. Mặc định YouTube 1920×1080/30; Shorts 1080×1920/30. Phim dài chia phần có mốc riêng.

## 3. Giọng nữ CapCut và SRT

- Chọn trực tiếp giọng nữ nhẹ mà bạn thích trong CapCut; kit không giả danh một giọng cụ thể và không clone giọng. Hiệu chỉnh đúng tên/tốc độ một lần. `profiles/voices.json` để trống đến khi có hồ sơ thật; `profiles/demo-voices.json` chỉ dành demo, không dùng sản xuất.
- Nếu muốn **một giọng nữ kể cả phim**, đặt mọi `speaker` là `narrator`, vẫn dùng `character` cho nhân vật đang nói để điều khiển miệng. Khi đó chỉ cần `all.srt`. Nếu nhiều giọng, dùng file `voice-<vai>.srt` riêng, không nhập cả `all.srt` lẫn các file riêng (sẽ trùng).
- `SRT` chứa thời gian dự đoán theo hồ sơ giọng. Đây không phải mốc âm vị chính xác. Khi dùng CapCut, kiểm tra các clip TTS có bắt đầu đúng timecode, không kéo/cắt/tự thay đổi tốc độ. Tính năng và tên menu có thể khác giữa các bản CapCut.
- Muốn đưa âm thanh thật vào engine để miệng và ducking khớp khoảng đang nói: xuất từng vai thành một file chỉ có giọng, giữ toàn bộ khoảng lặng từ 0:00 (tắt nhạc/SFX và các vai khác), tạo `voice/stems.json` như ví dụ. Xem `.agents/skills/voice-srt/references/capcut-steps.md`.

```bash
python .agents/skills/voice-srt/scripts/sync_voice.py films/<id> --stems films/<id>/voice/stems.json
cd engine
npm run prepare-film -- --film <id> --strict --voice
npm run qa
npm run render -- --final
```

Nếu đổi lời thoại, SRT hoặc giọng, phải làm lại bước tương ứng. Engine sẽ chặn dữ liệu cũ. Đồng bộ dựa trên phát hiện khoảng có âm thanh, không nhận dạng nội dung/âm vị; luôn nghe kiểm tra đúng chữ, ngữ điệu và miệng.

## 4. Các lệnh thường dùng

| Từ thư mục | Lệnh | Kết quả |
|---|---|---|
| Gốc | `python tools/self-test.py` | Kiểm thử offline, không cần npm dependencies |
| Gốc | `python tools/bootstrap.py --install --render-demo` | Setup và thử render |
| engine | `npm run prepare-film -- --film demo --strict` | Chuẩn bị dữ liệu demo |
| engine | `npm run qa -- --concurrency 2` | Ảnh QA thực tế |
| engine | `npm run render -- --draft` | Nháp 50% |
| engine | `npm run render -- --concurrency 2` | Bản chưa giọng để nhập CapCut (hoặc bản có giọng nếu chuẩn bị `--voice`) |
| engine | `npm run render -- --final` | Chỉ xuất khi đã sync giọng |
| Gốc | `python tools/master_audio.py <input.mp4> <output.mp4>` | Master âm lượng tùy chọn, không encode lại hình |

## 5. Cấu trúc

- `.agents/skills/`: 6 skill `film-director`, `story-writer`, `character-kit`, `voice-srt`, `sound-design`, `motion-engine`. Antigravity đọc tại thư mục dự án; nếu agent không tự nhận thì yêu cầu đọc file SKILL.md rõ ràng.
- `AGENTS.md` / `GEMINI.md`: chỉ dẫn điều phối. Có thể copy skill sang `.claude/skills/` nếu dùng Claude Code. Đây là dự án đa skill độc lập, không phải một skill duy nhất để upload vào ChatGPT.
- `engine/`: React/Remotion, mã motion cố định, script prepare/qa/render. Không chạy đồng thời hai phim chung `engine/public/film/`.
- `films/<id>/`: `lines.json`, `film.json`, `subs/`, `voice/`, `qa/`, `out/`, `STATUS.md`.
- `characters/`, `library/`, `profiles/`: tài sản dùng lại, tách riêng demo.
- `tools/`: bootstrap, self-test, audio mastering.

## 6. Chất lượng và giới hạn

Đây là motion-comic/chibi cutout 2D, không phải hệ thống tạo video AI full-motion hoặc rig xương 3D. Miệng có 2 trạng thái và chớp mắt dựa trên biến thể ảnh; ảnh phải đồng nhất. Kết hợp nhiều góc/cỡ cảnh, khoảng lặng, thay đổi tư thế, camera, môi trường, âm thanh để không giống slideshow. Hình ảnh đẹp cuối cùng phụ thuộc vào tài sản Gemini tạo và việc duyệt style. Chỉ dùng hình, nhạc, giọng và SFX có quyền sử dụng. Nếu dùng cho mục đích thương mại, tự kiểm tra điều khoản CapCut, dịch vụ tạo ảnh và giấy phép Remotion hiện hành. Không gửi API key vào prompt hoặc lưu trong ZIP.
