# LICENSE MANIFEST — `tong-tai-tap-01` & Film Kit 3.0 Studio

Tài liệu xác minh quyền sử dụng thương mại cho toàn bộ mã nguồn, mô hình AI, giọng đọc, hiệu ứng âm thanh và tài sản đồ họa của dự án. **Tuyệt đối không sử dụng bất kỳ tài sản hay nhạc nền nào chưa rõ bản quyền.**

| Hạng mục | Tên / Đường dẫn | Phiên bản / Hash khóa | Giấy phép | Thương mại | Ghi chú kiểm định |
|---|---|---|---|---|---|
| **Engine dựng phim** | Remotion (`engine/package.json`) | `@remotion/cli@4.0.543`, `remotion@4.0.543` | Remotion License (miễn phí cá nhân/nhóm ≤3 người; xem điều khoản Remotion cho công ty lớn) | Có điều kiện quy mô nhóm | Không sửa `package-lock.json`, render cục bộ |
| **SDK TTS tiếng Việt** | `pnnbao97/VieNeu-TTS` (`vieneu`) | `vieneu==3.8.5` (`.venv-tts`, `profiles/tts-lock.json`) | **Apache-2.0** | **Có** | Đã kiểm tra trực tiếp `METADATA` & `LICENSE` trong `.venv-tts` |
| **Model giọng V3 Turbo** | `pnnbao-ump/VieNeu-TTS-v3-Turbo` | Commit `61b85e3d937fbbacb387714180e8182823512523` | **Apache-2.0** | **Có** | Giọng preset đi kèm (gồm **Ngọc Huyền**) được phép dùng thương mại không phí bản quyền; không bật voice cloning bên thứ ba |
| **Audio Tokenizer ONNX** | `OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX` | Commit `ceff0d0749bfb3fa2d61149794ec6feef0d1e1ae` | **Apache-2.0** | **Có** | Chạy hoàn toàn offline ONNX CPU 48 kHz |
| **Tách nền AI (`charkit`)** | `rembg` (`isnet-anime`) | `rembg==2.0.88`, `onnxruntime==1.32.0` (`.venv`) | MIT (`rembg`) / Apache-2.0 (`isnet`) | **Có** | Xử lý cục bộ |
| **Foley & Room-tone SFX** | `library/sfx/*.wav` (16 tệp, `library/sfx/manifest.json`) | Tự tổng hợp cục bộ (`tools/gen_sfx_30.py` & Film Kit) | **CC0 / Tự tổng hợp nội bộ** | **Có** | 100% procedural DSP (numpy/scipy), không lấy từ nguồn không rõ bản quyền |
| **Nhạc nền (`music`)** | `audio/music.wav` | Không gắn nhạc ngoài (`music: null`) | **Im lặng sạch (0 bản quyền rủi ro)** | **Có** | Chỉ gắn nhạc nền khi người dùng cung cấp file có giấy phép rõ ràng (vd YouTube Audio Library / tự sáng tác) |
| **Hình ảnh nhân vật, nền, đạo cụ, sticker** | `characters/`, `library/backgrounds/`, `library/props/`, `library/effects-tong-tai/` | Sinh mới bằng công cụ tạo ảnh tích hợp của hệ thống | Theo điều khoản nền tảng công cụ tạo ảnh của người dùng | Theo điều khoản tài khoản | 0% logo thương hiệu thật, 0% chữ lạ, 0% asset sao chép tác phẩm có bản quyền |
| **Phụ đề & Kịch bản** | `films/tong-tai-tap-01/lines.json`, `subs/all.srt` | Sáng tác gốc cho dự án | **Sở hữu của người dùng** | **Có** | Không chứa nội dung sao chép |

