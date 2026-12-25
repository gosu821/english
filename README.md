# Nghe Nói Mỗi Ngày

Web luyện nghe và nói tiếng Anh cho người đã có tiếng Anh cơ bản. Cài được lên điện thoại, học được khi mất mạng.

- 10 bài truyện mới, giọng Mỹ. Mỗi bài học 7 ngày: nghe truyện, cụm từ, hỏi đáp nhanh, kể lại ở thì khác, nói nhại.
- Nói chuyện được ngay không cần API: AI miễn phí (Pollinations), bận thì dùng câu mẫu trong máy.
- Hoặc dùng API kiểu OpenAI của riêng bạn. Nhập Base URL và key trong Cài đặt, rồi chọn model từ danh sách.
- Không tài khoản, không máy chủ. Tiến độ và key chỉ nằm trên máy người học.

## Chạy

```bash
npm install
```

```bash
npm run dev
```

## Kiểm tra

```bash
npm test
```

```bash
npm run build
```

```bash
npm run e2e
```

`npm run e2e` cần bản `build` mới nhất. Máy chưa có trình duyệt cho Playwright thì chạy `npx playwright install chromium` trước.

## Đưa lên mạng

Chép thư mục `dist` lên bất kỳ nơi đặt web tĩnh nào có HTTPS. Đặt ở thư mục con cũng chạy. Không có HTTPS thì không cài được và không dùng được micro.

## Sửa hoặc thêm bài

Bài nằm trong `content/lessons/NN.txt`. Sửa xong thì tạo lại audio và dữ liệu:

```bash
pip install kokoro-onnx soundfile
```

```bash
python tools/build_lessons.py kokoro-v1.0.onnx voices-v1.0.bin 01
```

Tải hai file model tại [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). Cần có `ffmpeg`. Thêm bài mới thì thêm số bài vào `LESSON_IDS` trong `src/lib/progress.ts` và tranh trong `src/components/Art.tsx`.

## Nguồn

Truyện viết mới cho web này. Web không liên quan đến Effortless English hay A.J. Hoge. Giọng đọc tạo bằng Kokoro (trọng số giấy phép Apache 2.0).
