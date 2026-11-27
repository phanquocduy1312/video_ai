# LICENSE MANIFEST — `tong-tai-movie-01`

Xác minh quyền sử dụng thương mại cho toàn bộ mã nguồn, mô hình giọng nói, SFX/room-tone và tài sản hình ảnh của phim dài 10 phút **TRỢ LÝ BẤT ĐẮC DĨ CỦA TỔNG TÀI — LY CÀ PHÊ MƯỜI TỶ VÀ BẢN HÔN ƯỚC BÍ MẬT**.

| Hạng mục | Nguồn / Đường dẫn | Phiên bản / Hash | Giấy phép | Thương mại |
|---|---|---|---|---|
| **TTS SDK** | `pnnbao97/VieNeu-TTS` (`.venv-tts`, `profiles/tts-lock.json`) | `vieneu==3.8.5` | **Apache-2.0** | **Có** |
| **Model giọng V3 Turbo** | `pnnbao-ump/VieNeu-TTS-v3-Turbo` | `61b85e3d937fbbacb387714180e8182823512523` | **Apache-2.0** (preset **Ngọc Huyền** được cấp phép thương mại, không voice cloning) | **Có** |
| **Audio Tokenizer ONNX** | `OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX` | `ceff0d0749bfb3fa2d61149794ec6feef0d1e1ae` | **Apache-2.0** | **Có** |
| **Tách nền AI (`charkit`)** | `rembg` (`isnet-anime`) | `rembg==2.0.88`, `onnxruntime==1.32.0` | MIT / Apache-2.0 | **Có** |
| **Engine dựng phim** | Remotion (`engine/package.json`) | `remotion@4.0.543` | Remotion License (miễn phí cá nhân/nhóm ≤3 người) | Theo điều khoản Remotion |
| **Foley & Room-tone SFX** | `library/sfx/*.wav` (`manifest.json`) | Tổng hợp cục bộ (`gen_sfx_30.py` + `gen_sfx_movie01.py`) | **CC0 / Tự tổng hợp nội bộ** | **Có** |
| **Nhạc nền (`audio/music.wav`)** | Tự sáng tác cục bộ hoặc im lặng sạch *(ghi chính xác theo kiểm định nghe thực tế)* | Chỉ đưa vào phim nếu tự sáng tác CC0 đạt chuẩn nghe; tuyệt đối **không** dùng nhạc ngoài không rõ bản quyền | **CC0 / Im lặng sạch** | **Có** |
| **Hình ảnh nhân vật, nền, đạo cụ, sticker, thumbnail** | `characters/`, `library/`, `films/tong-tai-movie-01/out/thumbnail-*.png` | Sinh mới bằng công cụ tạo ảnh tích hợp của hệ thống | Theo điều khoản nền tảng tài khoản người dùng | Theo điều khoản tài khoản |
| **Kịch bản & Phụ đề SRT** | `SCRIPT.md`, `lines.json`, `subs/all.srt` | Sáng tác gốc cho dự án | **Sở hữu của người dùng** | **Có** |

