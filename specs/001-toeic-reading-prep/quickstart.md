# Quickstart: Kiểm tra tính năng

Hướng dẫn này dùng sau khi đã triển khai. Các lệnh `pnpm` dưới đây là tên script mà bước implement phải tạo.

## Chuẩn bị

Cần Node.js >= 24, pnpm và Docker.

```bash
cp .env.example .env        # giá trị mặc định dùng được khi phát triển
docker compose up -d        # PostgreSQL
pnpm install
pnpm db:migrate
pnpm exams:sync             # nạp cấu hình kỳ thi
pnpm users:local            # tạo người học và quản trị viên cục bộ
pnpm dev
```

Mở `http://localhost:3000` và chọn tài khoản bằng nút chuyển chỉ có khi phát triển. Kịch bản 4b và 16 chỉ kiểm tra được sau bước đăng nhập.

## Test tự động

```bash
pnpm check                  # kiểm tra kiểu và lint
pnpm test                   # unit và integration
pnpm test:e2e               # Playwright, gồm 360px và axe
```

Kết quả mong đợi: tất cả đạt.

## Kịch bản kiểm tra

| # | Việc làm | Kết quả mong đợi | Spec |
|---|---|---|---|
| 1 | Nhập `content/samples/mixed.json` | Mục đúng thành bản nháp; mỗi mục lỗi có vị trí và lý do | US2.1, SC-007 |
| 2 | Duyệt một bản nháp thiếu giấy phép | Bị từ chối, nêu rõ phần thiếu | US2.2 |
| 3 | Duyệt và xuất bản `content/samples/reading.json` | Nội dung hiện cho người học; có người và ngày duyệt | US2.3, SC-003 |
| 4 | Làm một lượt Part 5, tải lại trang giữa chừng | Tiếp tục đúng câu; có giải thích sau mỗi câu | US1 |
| 4a | Dùng tài khoản người học mở trang quản trị; chạy bản production với tài khoản cục bộ | Bị từ chối; ứng dụng không khởi động | FR-024 |
| 4b | Sau bước đăng nhập: ở cửa sổ ẩn danh, làm một lượt rồi bắt đầu lượt thứ hai | Lượt đầu làm được; lượt thứ hai yêu cầu đăng nhập | FR-023 |
| 5 | Làm một lượt Part 7 nhiều bài đọc | Các câu đi cùng nhau; xem lại được mọi bài đọc | US1.3 |
| 6 | Gỡ một mục đã làm | Không có trong lượt mới; lịch sử vẫn xem được | US2.4 |
| 7 | Tạo đề rút gọn, bắt đầu thi, xem phản hồi mạng | Không có đáp án hoặc giải thích | US3.1, FR-007 |
| 8 | Tắt mạng, chọn đáp án, bật mạng lại | Hiện "chưa lưu", rồi tự lưu | SC-005 |
| 9 | Mở bài thi ở hai trình duyệt, đổi cùng một câu | Lựa chọn mới nhất được giữ | Edge case |
| 10 | Đóng trình duyệt tới khi hết giờ, rồi quay lại | Bài đã nộp; giờ nộp là lúc hết giờ | US3.3, FR-009 |
| 11 | Trả lời sai một câu hai lần, lưu một từ | Một mục cho câu, một mục cho từ | US4.1, US4.2 |
| 12 | Ôn hai mục: chọn Quên và Nhớ | Mục Quên quay lại sớm hơn | US4.3 |
| 13 | Mở trang Học khi có và khi không có mục đến hạn | Nút chính là ôn tập, rồi là part yếu nhất | US5.2 |
| 14 | Bật VSTEP Đọc trong môi trường thử, làm một đề | 4 bài, 40 câu, 60 phút; số liệu TOEIC không đổi | SC-008 |
| 15 | Làm lại kịch bản 4, 7, 12 ở 360px, chỉ dùng bàn phím | Hoàn thành được; luôn thấy vị trí focus | SC-006 |
| 16 | Xóa một tài khoản người học | Không đăng nhập lại được; dữ liệu học đã bị xóa | FR-025 |

Kịch bản 10 và 12 được test tự động bằng đồng hồ giả; khi thử tay, dùng một mẫu đề ngắn trong môi trường phát triển.

SC-001 cần thử với người dùng thật và không nằm trong test tự động.

Chi tiết: [data-model.md](./data-model.md), [content-import.md](./contracts/content-import.md), [http-api.md](./contracts/http-api.md).
