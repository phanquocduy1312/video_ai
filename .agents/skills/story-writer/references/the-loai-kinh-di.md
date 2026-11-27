# Thể loại kinh dị (truyện ma, chibi u tối)

Cái sợ đến từ nhịp chậm, khoảng lặng và những điều chưa nói ra, không đến từ máu me. Nét chibi dễ thương lại càng
làm cảnh sợ "lạnh gáy" hơn khi không khí đúng.

## Khung một tập

1. **Móc câu:** một chi tiết lạ được kể bình thản. Ví dụ: "Phòng mười ba chưa ai ở quá một tuần."
2. **Bình yên giả:** 1–2 cảnh sinh hoạt, có một chi tiết nhỏ sai sai.
3. **Dấu hiệu tăng dần:** tiếng gõ cửa, đồ vật đổi chỗ, ai đó gọi tên. Mỗi dấu hiệu là một cảnh ngắn.
4. **Đỉnh điểm:** một lần hù (shake strong + sfx stinger) — chỉ 1–2 lần mỗi tập để còn tác dụng.
5. **Kết lửng:** câu cuối hé lộ điều tệ hơn.

## Chỉ đạo

| Khoảnh khắc | Chỉ đạo |
|---|---|
| Lời dẫn rùng rợn | `pause_after` 1–2 giây, cảnh `atmosphere: dark`, camera `push-in` |
| Nghe thấy tiếng động | `reactions` → `so`, `sfx` tiếng động, `effects: dau-hoi` |
| Sợ hãi | biểu cảm `so`, `giot-mo-hoi`, `may-u-am` |
| Hù | `shake: "strong"`, chuyển cảnh `flash-white` hoặc `dip-black`, `pause_after` 1.5 |
| Bình tĩnh giả | biểu cảm `vui` nhưng cảnh `atmosphere: dark` |

## Bối cảnh

Hành lang ký túc xá cũ, phòng trọ đêm mưa, nhà hoang, bệnh viện bỏ hoang, đường làng không đèn. Dùng
`atmosphere: dark` hoặc `rain`, vignette 0.4–0.5, blur 2–4.

## An toàn

- Không máu me, không cảnh tự hại.
- Không nhấp nháy nhanh: engine giữ hiệu ứng `dark` dưới 2 lần mỗi giây.
- Không dùng `flash-white` liên tiếp nhiều cảnh.
- Không dùng tên người thật hay địa danh có thật gắn với chuyện ma gây hoang mang.
