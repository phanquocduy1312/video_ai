---
name: action-choreography
description: Chỉ đạo diễn xuất Film Kit 3.0 — foot-locked walk/run cycle, 2D skeletal/IK khi có asset phân lớp, acting profiles theo tính cách (ceo-calm, heiress-lively, rival-sharp), phản ứng lắng nghe tự nhiên, tương tác vật lý tiếp xúc thật và đạo cụ gắn điểm neo tay (attachTo).
---

# action-choreography (Film Kit 3.0)

## 1. Chuyển động tự nhiên, không trượt chân, không kéo giãn thô
- **Foot locking:** Khi dùng tư thế chu kỳ (`di-bo-ca-phe__f01..f04`), engine tự tiến frame theo quãng đường di chuyển ngang `distanceTraveled` và `strideRatio`, giúp bước chân bám mặt sàn thay vì trượt PNG.
- **Skeletal 2D & IK:** Khi nhân vật có bộ phân lớp `layers` (`hairBack`, `skirtOrCoat`, `legLeft/Right`, `body`, `neck`, `head`, `hairFront`, `armLeft/Right` hoặc 2-bone `upperArmRight/foreArmRight` + `ikHandTarget`), engine xoay độc lập theo `pivots` và giải 2-bone IK. Khi dùng sprite nguyên khối, sử dụng frame/pose-to-pose và vật lý tiết chế (không kéo giãn toàn bộ ảnh quá mức).
- **Acting Profiles (`actingProfiles` trong `film.json`):** Gán `ceo-calm`, `heiress-lively`, `rival-sharp` để mỗi nhân vật có nhịp thở, tần suất chớp mắt, độ nghiêng đầu và **phản ứng lắng nghe** riêng biệt, không lặp đồng bộ như hình dán.

## 2. Tương tác vật lý & Đạo cụ gắn điểm neo tay (`attachTo`)
- **Va chạm tiếp xúc thật:** Hai nhân vật phải di chuyển đến đúng khoảng tiếp xúc vai/người (không cách xa 300px) trước khi bật `stumble`/`bump` và chuyển sang đạo cụ rơi/đổ. Không thay thế hành động bằng flash hay rung camera đơn thuần.
- **Đạo cụ gắn tay (`scene.props[].attachTo`):** Gắn `actor`, `anchor` (`hand-front`/`hand-back`/`chest`/`head`/`feet`), `from`, `to` để ly cà phê, hồ sơ, khay bánh theo sát bàn tay nhân vật rồi tách mượt ra quỹ đạo `keyframes` khi đưa/nhận/đặt/làm đổ.
- **Nguyên nhân → Diễn biến → Kết quả:** Mọi sự kiện lớn phải có đủ nhịp chuẩn bị (anticipation), điểm tiếp xúc/tác động, và hệ quả (follow-through + phản ứng nhân vật).
- **Hành động hỗ trợ:** `walk`, `run`, `idle`, `turn`, `sit`, `stand`, `jump`, `stumble`, `bump`, `recoil`, `startle`, `flinch`, `lean-in`, `step-forward`, `hand-over`, `receive`, `pick-up`, `place`, `bow`, `nod`, `sigh`, `smirk-tilt`, `fidget`.
