# Implementation Plan: Luyện thi TOEIC Reading (Part 5, 6, 7)

**Branch**: `001-toeic-reading-prep` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

Một ứng dụng web Next.js và một database PostgreSQL, phục vụ cả người học lẫn quản trị viên. Nội dung được nhập bằng file JSON hoặc soạn trong trang quản trị, rồi phải qua bước duyệt mới hiển thị. Luyện tập và thi thử dùng chung một mô hình "lượt làm". Máy chủ giữ thời gian và chấm bài. Câu sai và từ mới được xếp lịch bằng FSRS. Cấu trúc kỳ thi là dữ liệu.

Lý do của từng lựa chọn nằm trong [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6.0, Node.js >= 24 (yêu cầu của `ts-fsrs` 6)

**Primary Dependencies**: Next.js 16, React 19, Tailwind CSS 4, Drizzle ORM 0.45, ts-fsrs 6, Zod 4; Better Auth 1.7 ở bước đăng nhập

**Storage**: PostgreSQL, chạy bằng Docker khi phát triển; localStorage chỉ giữ câu trả lời chưa gửi được

**Testing**: Vitest (unit, và integration với PostgreSQL thật); Playwright và axe (luồng người dùng, 360px, bàn phím)

**Target Platform**: Trình duyệt hiện đại trên điện thoại và desktop; máy chủ Node.js

**Project Type**: Ứng dụng web, một project

**Performance Goals**: Phản hồi đáp án dưới 1 giây ở ít nhất 95% lượt (SC-004); nhập và kiểm tra 100 câu dưới 2 phút (SC-007)

**Constraints**: Dùng được ở 360px và chỉ bằng bàn phím; WCAG 2.2 AA; không mất câu trả lời đã lưu; không lộ đáp án thi thử trước khi nộp

**Scale/Scope**: Giả định ban đầu: dưới 1.000 người học, vài nghìn câu hỏi, một quản trị viên, khoảng 15 màn hình

## Constitution Check

| Nguyên tắc | Trước nghiên cứu | Sau thiết kế | Cách đáp ứng |
|---|---|---|---|
| I. Hiệu quả học | Đạt | Đạt | Giải thích là trường bắt buộc khi duyệt; không có gamification; chưa làm điểm quy đổi |
| II. Nội dung được duyệt | Đạt | Đạt | Ràng buộc ở cả ứng dụng và database; file nhập luôn thành bản nháp và không được tự khai người duyệt |
| III. Mobile-first, tiếp cận được | Đạt | Đạt | Playwright ở 360px, kiểm tra bàn phím và axe; đúng/sai có icon và chữ |
| IV. Kiểm thử lõi | Đạt | Đạt | Test tự động cho chấm bài, thời gian, lịch ôn, quyền xuất bản |
| V. Tối thiểu dữ liệu | Đạt | Đạt | Chỉ lưu tên hiển thị, email và dữ liệu học; xóa tài khoản xóa luôn dữ liệu học; không gửi gì cho AI |
| VI. Đơn giản | Đạt | Đạt | Một project, không worker, không hàng đợi, không PWA; kỳ thi là cấu hình |

Không có vi phạm cần giải trình.

## Project Structure

### Documentation (this feature)

```text
specs/001-toeic-reading-prep/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── content-import.md
│   └── http-api.md
└── tasks.md              # do /speckit-tasks tạo
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── (learner)/        # Học, Luyện đề, Ôn tập, Tiến độ, Tài khoản
│   ├── (auth)/           # Thêm ở bước đăng nhập
│   ├── admin/            # Nội dung, nhập file, đề thi, báo lỗi
│   └── api/              # Xem contracts/http-api.md
├── components/
├── db/                   # Schema Drizzle, kết nối
├── lib/                  # Người dùng hiện tại, phân quyền
└── modules/
    ├── exams/            # Cấu hình kỳ thi, ghép đề
    ├── content/          # Kiểm tra, nhập, duyệt, xuất bản
    ├── attempts/         # Chọn câu, chấm, thời gian, nộp bài
    ├── review/           # FSRS, câu sai, từ vựng
    └── progress/         # Thống kê, việc tiếp theo
config/exams/             # TOEIC Reading; VSTEP Đọc để thử
content/samples/          # File nhập mẫu
drizzle/                  # Migration
scripts/                  # Nạp cấu hình kỳ thi, tạo tài khoản cục bộ
tests/
├── unit/
├── integration/
└── e2e/
```

**Structure Decision**: Một project Next.js. Quy tắc nghiệp vụ nằm trong `src/modules`, không phụ thuộc giao diện, để test trực tiếp. Trang và API chỉ kiểm tra quyền, gọi module và trả kết quả.

## Thứ tự triển khai

Đăng nhập làm sau cùng (chủ dự án chốt 2026-12-30). Trước đó, ứng dụng chỉ chạy trên máy phát triển với tài khoản cục bộ; xem [research.md](./research.md), mục 5.

1. **Nền tảng**: project, database, cấu hình kỳ thi, tài khoản cục bộ và kiểm tra vai trò.
2. **US2, phần tối thiểu**: nhập file, kiểm tra, duyệt, xuất bản. Các story khác cần nội dung này.
3. **US1**: luyện tập. Đây là mốc trình diễn đầu tiên.
4. **US2, phần còn lại**: soạn và sửa trực tiếp, gỡ nội dung, báo lỗi.
5. **US3**: ghép đề, thi thử, xem lại.
6. **US4**: ôn tập.
7. **US5**: mục tiêu, trang Học, tiến độ.
8. **Hoàn thiện**: cấu hình thử VSTEP, kiểm tra tiếp cận, chạy [quickstart.md](./quickstart.md) trừ các mục cần đăng nhập.
9. **Đăng nhập**: chọn cách đăng nhập, tài khoản thật, lượt thử của khách (FR-023), quyền quản trị thật (FR-024), xóa tài khoản (FR-025). Bắt buộc xong trước khi đưa website lên mạng.

## Quyết định của chủ dự án (2026-12-30)

| Việc | Quyết định |
|---|---|
| Nội dung đầu tiên | Claude soạn nháp 50 câu; chủ dự án duyệt từng mục |
| Đề rút gọn | 50 câu, 37 phút 30 giây |
| Giao diện | Gọn, tập trung đọc: nền sáng, nhiều khoảng trắng, một màu nhấn. Dark mode để sau |
| Giải thích Part 6 và 7 | Ngay sau mỗi câu |
| Câu bỏ trống khi thi thử | Không vào danh sách ôn |
| Nhịp làm | Ban đầu dừng sau mỗi phần. Từ phần 4 (đổi ngày 2026-12-30): làm liền tới hết phần 9, chủ dự án kiểm tra một lần; vẫn commit sau mỗi phần |
| Mã nguồn | https://github.com/PhanNgocTrieu/english-learn-sites (công khai) |

## Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Thiếu nội dung: một đề đầy đủ cần 100 câu đã duyệt | Đề rút gọn 50 câu; soạn nội dung song song với lập trình |
| Repo công khai có thể làm lộ khóa bí mật hoặc email cá nhân | Không commit `.env`; dùng địa chỉ noreply của GitHub cho commit; kiểm tra trước mỗi lần push |
| Nâng cấp TypeScript 7 hoặc ESLint 10 làm hỏng lint | Giữ TypeScript 6.0 và ESLint 9 cho tới khi `eslint-config-next` hỗ trợ |
| Đưa lên mạng khi chưa có đăng nhập thì ai cũng vào được trang quản trị | Tài khoản cục bộ không chạy ở chế độ production; có test cho việc này |
| Thêm đăng nhập muộn phải sửa nhiều chỗ | Mọi trang và API lấy người dùng qua một hàm duy nhất; dữ liệu học gắn với `user_id` ngay từ đầu |

## Complexity Tracking

Không có.
