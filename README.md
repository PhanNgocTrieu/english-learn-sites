# Luyện TOEIC Reading

Website luyện TOEIC Reading (Part 5, 6, 7) cho người Việt: luyện từng phần có giải thích tiếng Việt, thi thử tính giờ, ôn lại câu sai và từ mới theo lịch, xem tiến độ. Quản trị viên soạn, nhập, duyệt và xuất bản nội dung.

Dự án đang ở giai đoạn phát triển: **chưa có đăng nhập**, chỉ chạy trên máy của bạn với hai tài khoản cục bộ.

## Chạy trên máy

Cần Node.js 24 trở lên, pnpm và Docker.

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:migrate
pnpm exams:sync
pnpm users:local
pnpm dev
```

Mở <http://localhost:3000>. Đổi giữa người học và quản trị viên bằng nút ở cuối trang.

### Có nội dung để luyện

1. Đổi sang quản trị viên, mở **Nhập file**, nhập từng file trong `content/drafts/`.
2. Mở **Nội dung**, đọc và duyệt từng mục. Người học chỉ thấy nội dung đã xuất bản.
3. Khi đã xuất bản đủ 50 câu nháp, mở **Đề thi** để tạo đề rút gọn.

Đọc [content/drafts/README.md](content/drafts/README.md) trước khi duyệt.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `pnpm check` | Kiểm tra kiểu và lint |
| `pnpm test` | Test unit và integration (cần Docker đang chạy) |
| `pnpm test:e2e` | Test trên trình duyệt, gồm màn hình 360px và kiểm tra tiếp cận. Lần đầu chạy `pnpm exec playwright install chromium` |
| `pnpm db:generate` | Tạo migration sau khi sửa `src/db/schema` |
| `pnpm db:migrate` | Cập nhật cấu trúc database |
| `pnpm exams:sync` | Nạp lại cấu hình trong `config/exams` |

Test dùng hai database riêng và xóa sạch chúng mỗi lần chạy. Không trỏ `TEST_DATABASE_URL` hoặc `E2E_DATABASE_URL` vào database có dữ liệu thật.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `src/modules` | Quy tắc nghiệp vụ: `exams`, `content`, `attempts`, `review`, `progress` |
| `src/app` | Trang và API; chỉ kiểm tra người dùng rồi gọi `modules` |
| `src/db` | Cấu trúc và kết nối database |
| `config/exams` | Cấu trúc kỳ thi. Thêm kỳ thi bằng cách thêm file; `enabled` quyết định người học có thấy không |
| `content` | Bản nháp và file mẫu |
| `specs` | Yêu cầu, thiết kế và danh sách công việc |

## Production

Ứng dụng từ chối khởi động ở production khi `LOCAL_USERS=true`. Khi tắt biến này, chưa ai vào được, vì bước đăng nhập chưa làm. Xem Phase 10 trong [tasks.md](specs/001-toeic-reading-prep/tasks.md).

TOEIC là nhãn hiệu đã đăng ký của ETS. Dự án này không được ETS bảo trợ hoặc chấp thuận.
