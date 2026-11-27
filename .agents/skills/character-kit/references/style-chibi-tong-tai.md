# Style bible: chibi ngôn tình Trung Quốc cao cấp ("tổng tài – tiểu thư")

Mọi prompt tạo ảnh (nhân vật, tư thế, chu kỳ đi bộ, góc nhìn, đạo cụ, hiệu ứng, bối cảnh) đều mở đầu bằng **KHỐI PHONG CÁCH** dưới đây, chép nguyên văn để khóa tuyệt đối nét vẽ xuyên suốt nhiều tập.

## KHỐI PHONG CÁCH

```
Phong cách chibi anime ngôn tình Trung Quốc cao cấp: tỉ lệ khoảng 2,5 đầu, đầu to tròn thanh tú, thân nhỏ cân đối, tay chân mềm mại; nét viền đen nâu sạch sẽ, độ dày vừa và đều; tô màu cel-shading hai tông kết hợp bóng đổ nhẹ sang trọng, tóc nhiều lớp có vệt sáng bóng mềm; mắt to long lanh, mống mắt chuyển màu có chiều sâu, hai đốm sáng trắng sắc nét; má ửng hồng nhẹ có vài nét gạch nhỏ; trang phục chi tiết gọn gàng; màu tươi sáng sang trọng, bão hòa hài hòa; biểu cảm anime sinh động.
```

## 1. Ảnh gốc nhân vật (tạo đầu tiên, tỉ lệ 9:16)

```
[KHỐI PHONG CÁCH]
Vẽ MỘT nhân vật duy nhất, đứng toàn thân, người hơi nghiêng 3/4, mặt nhìn về phía bên phải khung hình.
Nhân vật: [MÔ TẢ CỐ ĐỊNH lấy từ characters/<id>/character.md].
Tư thế: [TƯ THẾ]. Biểu cảm: bình thường, miệng khép.
Nền xám nhạt trơn một màu (#D9D9D9), không đổ bóng sàn, không hiệu ứng, không đồ vật thừa, không chữ.
Toàn thân nằm trọn trong khung 9:16, cao khoảng 85% khung hình, chân cách mép dưới một khoảng nhỏ.
```

## 2. Biến thể biểu cảm, 3 mức miệng & mắt (luôn truyền ảnh tham chiếu!)

- Biểu cảm mới: tham chiếu = `raw/<tư-thế>__binh-thuong`.
- Miệng mở nhẹ (`__mo-mieng`), miệng mở rộng (`__mo-rong`), chớp mắt (`__nham-mat`): tham chiếu = đúng ảnh gốc của biểu cảm đó.

```
Dùng ảnh tham chiếu. Giữ nguyên 100%: nhân vật, khuôn mặt, kiểu tóc nhiều lớp, màu mắt, quần áo, phụ kiện, tư thế, góc nhìn, kích thước và vị trí trong khung, nền xám nhạt trơn (#D9D9D9), nét vẽ và màu sắc.
CHỈ thay đổi: [THAY ĐỔI].
Không thêm hiệu ứng, không đổ bóng sàn, không chữ.
```

## 3. Chu kỳ đi bộ / chạy đa frame (`<tư-thế>__f01`..`f04`) & Góc nhìn mới (`nhin-tu-sau`)

- Luôn truyền ảnh gốc `dung__binh-thuong` làm ảnh tham chiếu để khóa 100% thiết kế nhân vật.
- Chu kỳ đi bộ 4 frame (`f01` bước chân trái lên, `f02` chân ngang qua, `f03` bước chân phải lên, `f04` chân hồi lại): giữ nguyên chiều cao nhân vật (~85% khung 9:16), hướng nhìn sang phải 3/4, nền xám nhạt `#D9D9D9`, tóc và váy có chuyển động bay nhẹ tự nhiên theo bước chân.
- Góc nhìn từ phía sau (`nhin-tu-sau`, dùng cho shot OTS): truyền ảnh gốc `dung__binh-thuong`, giữ nguyên 100% kiểu tóc phía sau, cổ áo, vai vest/váy và màu sắc; góc 3/4 lưng nhìn chếch vào trong khung.

## 4. Đạo cụ (`library/props/`, tỉ lệ 1:1) & Hiệu ứng (`library/effects-tong-tai/`, tỉ lệ 1:1)

- Đạo cụ (ly cà phê, tập hồ sơ, điện thoại, giấy bay...): cùng nét viền và cel-shading với nhân vật, nền xám nhạt `#D9D9D9` (hoặc nền trắng `#FFFFFF` với chất lỏng bắn / giấy trắng để tách nền sạch), không chữ, không logo, không bóng sàn.
- Hiệu ứng truyện tranh (`tia-set`, `giot-mo-hoi`, `dau-gian`, `lap-lanh`, `tim-hong`, `dau-than`, `may-u-am`): vẽ sắc nét, có viền đen gọn gàng trên nền trắng trơn `#FFFFFF`, không dùng khối hình học sơ sài.

## 5. Bối cảnh & Tiền cảnh parallax (tỉ lệ 16:9)

- Bối cảnh: tranh minh họa anime hoàn chỉnh có phối cảnh kiến trúc, nội thất thật, ánh sáng có hướng và chiều sâu; nửa dưới là khoảng sàn thoáng để nhân vật đứng/đi; KHÔNG người, KHÔNG chữ, KHÔNG logo.
- Tiền cảnh parallax (`foreground`): chỉ vẽ chi tiết cột kính / lá cây / mép bàn ở hai mép trái–phải (15% mỗi bên) trên nền trắng trơn `#FFFFFF` để tách thành PNG trong suốt chạy parallax `1.35×` kèm DoF mờ nhẹ.
