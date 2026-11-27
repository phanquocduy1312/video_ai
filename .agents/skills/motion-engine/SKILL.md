---
name: motion-engine
description: Dựng và xuất video Full HD bằng engine Remotion Film Kit 3.0 dùng chung trong engine/, hỗ trợ 2D skeletal rig + 2-bone IK, foot-locked walk/run, acting profiles theo tính cách nhân vật, đạo cụ gắn điểm neo tay (attachTo), viseme + RMS lip-sync, room-tone ambience, kiểm tra trục 180° và render tăng trưởng theo shot.
---

# motion-engine (Film Kit 3.0)

Engine Remotion cố định trong `engine/` dựng toàn bộ phim thuần từ dữ liệu JSON — 100% xác định theo frame (`useCurrentFrame`, `interpolate`, `Easing`, `random(seed)`), tương thích ngược hoàn toàn với Film Kit 2.0/2.1.

## Năng lực Film Kit 3.0
- **Advanced Character Animation:** 2D skeletal rig phân lớp (`layers`: `hairBack`, `skirtOrCoat`, `legLeft/Right`, `body`, `neck`, `head`, `hairFront`, `armLeft/Right`, 2-bone `upperArmRight/foreArmRight` + `solveTwoBoneIK`), **foot locking** khớp bước chân theo quãng đường di chuyển (`distanceTraveled` + `strideRatio`), đầy đủ action vật lý tiết chế (`walk`, `run`, `idle`, `turn`, `sit`, `stand`, `jump`, `stumble`, `bump`, `recoil`, `startle`, `flinch`, `hand-over`, `receive`, `pick-up`, `place`, `bow`, `nod`, `sigh`, `smirk-tilt`, `fidget`). Không kéo giãn toàn bộ ảnh PNG thô kệch.
- **Character Acting Profiles (`actingProfiles`):** `ceo-calm` (điềm tĩnh, thở chậm, nhún ít), `heiress-lively` (linh hoạt, chớp mắt & phản ứng nhanh), `rival-sharp` (sắc sảo) — lệch pha hoàn toàn giữa các nhân vật và tự động có **phản ứng lắng nghe (`otherTalking`)** khi nhân vật khác nói.
- **Physical Props (`attachTo`):** Gắn đạo cụ theo điểm neo `hand-front`/`hand-back`/`chest`/`head`/`feet` của nhân vật rồi chuyển mượt sang quỹ đạo tự do (`keyframes`) để thực hiện cầm, đưa, nhận, làm rơi, đổ.
- **Lip-Sync & Direction:** Ưu tiên `mouthVisemes` (viseme năng lượng âm học / forced alignment), dự phòng `mouthEnvelopes` (RMS 3 mức); tự động kiểm tra quy tắc trục 180° theo `location`; hỗ trợ `ambience` room-tone và `pan` stereo cho stem mixer.

## Lệnh vận hành (từ `engine/`)
| Lệnh | Mục đích |
|---|---|
| `npm run typecheck` | Kiểm tra TypeScript 0 lỗi |
| `npm run prepare-film -- --film <id> --strict --voice` | Đóng gói `data.json`, kiểm tra hash, trục 180°, asset |
| `npm run qa -- --concurrency 2 --browser /usr/bin/google-chrome` | Xuất ảnh QA gồm cả **trước / trong / sau** hành động & va chạm |
| `npm run render -- --final --concurrency 2 --browser /usr/bin/google-chrome` | Xuất Full HD `1920×1080` `30 fps` sạch |
| `npm run render-shots -- --final --audio films/<id>/audio/final-mix.wav --concurrency 2 --browser /usr/bin/google-chrome` | Render tăng trưởng có cache theo shot & ghép FFmpeg |
