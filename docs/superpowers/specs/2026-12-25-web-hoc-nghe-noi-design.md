# Thiết kế: web luyện nghe nói tiếng Anh

Ghi chú: mục đánh dấu **[tự quyết]** là do Claude chọn, chưa phải lời của chủ dự án.

## Mục đích

- Chủ dự án yêu cầu: web học tiếng Anh theo kiểu Effortless English, cài được trên điện thoại, cho người đã có tiếng Anh cơ bản, cần cải thiện nghe và nói.
- Hiểu của Claude, chủ dự án chưa sửa: đây là chỗ luyện mỗi ngày để phản xạ được khi giao tiếp thật, không phải để thi.

## Cần đạt

1. Mở web là học được ngay, không cần tài khoản.
2. Cài lên màn hình chính Android và iPhone. Bài đã tải thì học được khi mất mạng.
3. Mỗi bài bắt người học nghe lặp lại nhiều lần và nói thành tiếng.
4. Có phần trò chuyện với AI, dùng API do người học tự nhập.

## Không làm trong bản này

- Tài khoản, máy chủ riêng, đồng bộ giữa các máy.
- Chấm điểm phát âm.
- Bài giảng ngữ pháp, bài thi, bảng xếp hạng.
- Đưa lên chợ ứng dụng (App Store, Google Play).

## Điều phải tránh

- Chép lời, truyện, tên nhân vật, audio của Effortless English; đặt tên web gây hiểu nhầm là sản phẩm của họ.
- Người học chỉ đọc và bấm, không nghe, không nói.
- Phần bài học hỏng vì chưa nhập API. Bài học không phụ thuộc AI.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| 1. Audio làm sẵn | Giọng đều, học không cần mạng, không phí hằng tháng | Không trò chuyện tự do |
| 2. Điện thoại tự đọc | Rất nhẹ, thêm bài dễ | Giọng mỗi máy mỗi khác |
| 3. AI trò chuyện | Gần giao tiếp thật nhất | Cần mạng, trả tiền theo lượt |

**Chủ dự án chọn 1 + 3**, trong đó phần AI có chỗ tự nhập API base URL. Vì vậy trình duyệt gọi thẳng API của người học, không cần máy chủ riêng.

## Nội dung bài học [tự quyết]

Bản đầu có **10 bài**, trình độ A2 đến B1, truyện mới hoàn toàn, chủ đề đời thường: đi làm, gọi món, làm quen, thuê nhà, đi lạc... Truyện có tình tiết lạ, hài để dễ nhớ. Mỗi bài:

| Phần | Nội dung | Người học làm |
|---|---|---|
| 1. Truyện | 210–270 từ, thì quá khứ | Nghe, bật/tắt lời thoại và nghĩa tiếng Việt |
| 2. Cụm từ | 8–12 cụm, có nghĩa Việt và 2 câu ví dụ | Nghe, lặp lại |
| 3. Hỏi đáp nhanh | 35–45 câu hỏi rất dễ bám truyện: có/không, A hay B, ai/gì/ở đâu | Đáp to trong khoảng lặng, rồi nghe đáp án |
| 4. Đổi góc nhìn | Truyện kể lại 2 lần: như đang xảy ra, và như sẽ xảy ra | Nghe, rồi tự kể lại và thu âm |
| 5. Nói nhại | Từng câu của truyện | Nghe, nói, thu âm, nghe đối chiếu với mẫu |

Mỗi bài học trong **7 ngày**. Ngày 1: phần 1, 2. Ngày 2–3: phần 1, 3. Ngày 4–5: phần 3, 4. Ngày 6: phần 4, 5. Ngày 7: phần 3, 5 và kể lại truyện với AI (chưa có API thì tự kể và thu âm). Đây là gợi ý; mọi bài luôn mở, không khóa.

## Audio [tự quyết]

- Tạo trước bằng Kokoro (trọng số giấy phép Apache), 2 giọng Mỹ, một nam một nữ. Bài khác nhau dùng giọng kể khác nhau; phần 3 người hỏi và người đáp khác giọng.
- **Mốc duyệt giọng:** làm xong audio bài 1 thì gửi chủ dự án nghe. Ưng mới làm 9 bài còn lại.
- Mỗi phần là một file MP3 đơn kênh, kèm mốc thời gian từng câu. Một file liền thì phát được khi tắt màn hình.
- Khoảng lặng phần 3 dài 4 giây, nằm sẵn trong file. Chế độ "Chờ tôi" dừng ở khoảng lặng đến khi người học bấm tiếp.
- Mục tiêu dưới 6 MB mỗi bài. MP3 và script tạo audio nằm trong kho mã.

## Màn hình

```
 HÔM NAY                    BÀI HỌC                  NÓI VỚI AI
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Chuỗi 5 ngày     │  │ ‹ Bài 1          │  │ Kể lại bài 1   ⚙ │
│                  │  │ [Truyện][Cụm từ] │  │                  │
│ Bài 1 · Ngày 3/7 │  │ [Hỏi đáp][Kể]    │  │ AI: What did     │
│ ○ Nghe truyện    │  │ [Nhại]           │  │ Nam lose?        │
│ ● Hỏi đáp nhanh  │  │                  │  │                  │
│                  │  │ Did Nam lose his │  │ Bạn: He lost     │
│ ┌──────────────┐ │  │ shoe?            │  │ his shoe.        │
│ │  HỌC TIẾP    │ │  │   ĐÁP TO LÊN!    │  │                  │
│ └──────────────┘ │  │ ──●────────────  │  │   ( 🎤 Nói )     │
│                  │  │  ⟲  ▶  ⟳  1.0x  │  │  hoặc gõ chữ...  │
├──────────────────┤  ├──────────────────┤  ├──────────────────┤
│Hôm nay Bài AI Cài│  │Hôm nay Bài AI Cài│  │Hôm nay Bài AI Cài│
└──────────────────┘  └──────────────────┘  └──────────────────┘
```

- Giao diện tiếng Việt, nội dung học tiếng Anh. Thiết kế cho điện thoại trước, máy tính vẫn dùng tốt.
- Nút phát: lặp câu, câu trước/sau, tốc độ 0.75x–1.25x.
- Chữ to, nút tối thiểu 44px, sáng/tối theo máy. Một màu nhấn.
- Tên tạm: **"Nghe Nói Mỗi Ngày"** [tự quyết].

## Hình thức và chuyển động

Chủ dự án yêu cầu: web phải **đẹp**, dùng skill `ui-ux-pro-max` để làm giao diện, motion và animation. Người làm phải dùng skill này để chọn màu, font, kiểu dáng và chuyển động trước khi viết giao diện.

Chuyển động đề xuất [tự quyết]:

- Lời thoại sáng lên theo câu đang đọc và tự cuộn theo.
- Khoảng lặng "Đáp to lên!": vòng tròn đếm ngược 4 giây.
- Thu âm: sóng âm chạy theo giọng thật của người học.
- AI: biểu tượng đổi dáng khi nghe, nghĩ, nói.
- Xong một phần: dấu tích vẽ ra, chuỗi ngày nhảy số. Xong cả bài: ăn mừng ngắn.
- Chuyển màn hình và bấm nút: nhẹ, 150–300 ms.

Giới hạn: chuyển động không che chữ, không làm chậm thao tác, không giật trên điện thoại tầm trung. Máy bật "giảm chuyển động" thì tắt phần không cần thiết.

## Nói với AI

**Không có API (theo app tiếng Trung của chủ dự án):** vẫn nói được. Mặc định gọi dịch vụ công khai Pollinations (không key, khoảng 45 giây 1 câu, chỉ gửi vài lượt gần nhất, tắt được trong Cài đặt). Bận, mất mạng, quá 20 giây hoặc đã tắt thì dùng câu mẫu trong máy; câu mẫu không sửa lỗi và web nói rõ điều đó.

**Cài đặt API (không bắt buộc):**

| Ô | Bắt buộc | Ghi chú |
|---|---|---|
| Base URL | Có | Ví dụ `https://api.example.com/v1`; tự bỏ dấu `/` thừa |
| API key | Không | Một số máy chủ riêng không cần |
| Model | Có | Chọn từ danh sách lấy bằng `GET {base URL}/models`; không có thì gõ tay |
| Model nhận giọng nói | Không | Nếu có thì thu âm gửi `/audio/transcriptions` |

- Chuẩn gọi: **kiểu OpenAI**, `POST {base URL}/chat/completions`, trả chữ dần. [tự quyết]
- Nút "Thử kết nối" gửi một câu ngắn. Báo riêng từng lỗi: sai key, sai địa chỉ, sai model, hết hạn mức, không kết nối được. Trình duyệt không phân biệt được mất mạng và bị chặn truy cập từ web (CORS), nên lỗi cuối nêu cả hai khả năng.
- Trang `https` không gọi được API `http`, trừ localhost trên cùng máy. Báo ngay khi nhập.
- Key lưu trên máy của người học, chỉ gửi tới base URL đã nhập, không ghi log, không nằm trong mã nguồn. Có nút xóa. Cảnh báo không nhập key trên máy dùng chung.

**Trò chuyện:**

- 3 kiểu: kể lại truyện của bài, đóng vai tình huống, nói tự do.
- AI dùng câu ngắn, từ dễ, mỗi lượt hỏi một câu. Người học nói sai thì AI nhắc lại câu đúng một cách tự nhiên rồi đi tiếp. Bấm "Kết thúc" thì nhận 3 góp ý bằng tiếng Việt.
- Nghe người học: dùng model nhận giọng nói nếu đã nhập; nếu không, dùng nhận giọng của trình duyệt; nếu không có cả hai, gõ chữ.
- Đọc câu trả lời: giọng tiếng Anh có sẵn của máy. Giọng này khác giọng trong bài.
- Chỉ giữ cuộc trò chuyện hiện tại.

## Kỹ thuật [tự quyết]

- React, TypeScript, Vite, Tailwind, thành phần tự viết; web tĩnh cài được (PWA).
- Mỗi bài là một file dữ liệu có kiểu cố định; thêm bài không phải sửa giao diện. Có kiểm tra tự động: đủ phần, đủ nghĩa Việt, mốc audio khớp.
- Bản mới tự tải về; app tự lên bản mới khi đang ở trang Hôm nay và không làm dở việc gì.
- Giao diện web lưu sẵn khi mở lần đầu. Audio tải theo từng bài bằng nút "Tải bài", có nút xóa. Phải tua được khi phát từ bản đã tải.
- Tiến độ và cài đặt lưu trên máy. Bản thu âm chỉ giữ tạm, rời màn hình là xóa.
- Một phần được tính là xong khi nghe hết ít nhất 90%, hoặc với phần nói nhại là đã thu ít nhất 5 câu. Có học xong một phần trong ngày thì tính vào chuỗi ngày, theo giờ của máy.
- Nơi đặt web: máy chủ tĩnh bất kỳ có HTTPS. Đường dẫn gốc chỉnh được. Đưa lên mạng là bước riêng, hỏi chủ dự án trước.

## Khi có lỗi

- Không cho dùng mic: hướng dẫn bật lại; phần nghe vẫn chạy.
- Mất mạng, bài chưa tải: báo rõ, chỉ bài đã tải.
- Tải dở: không đánh dấu đã tải, cho tải lại.
- AI lỗi giữa chừng: giữ lời đã nói, cho gửi lại.
- iPhone: hướng dẫn cài bằng Chia sẻ → Thêm vào Màn hình chính, vì không có nút cài tự động.

## Kiểm tra trước khi coi là xong

- Test: tính ngày và chuỗi, trình phát theo mốc câu, gọi API và từng loại lỗi (dùng API giả), dữ liệu bài.
- Chạy thật trên trình duyệt khổ điện thoại: học một bài, tải bài, ngắt mạng, học tiếp, nhập API, trò chuyện.
- Chưa thử được trên điện thoại thật ở đây. Chủ dự án cần thử cài, mic và phát khi tắt màn hình trên máy mình.

## Để người làm tự chọn

Màu, font, biểu tượng (theo skill `ui-ux-pro-max`), cốt truyện cụ thể, cách chia file mã, lời nhắc cho AI.
