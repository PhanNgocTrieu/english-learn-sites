# Kết quả quickstart

**Ngày**: 2026-12-30. **Người chạy**: Claude. **Phạm vi**: mọi kịch bản, trừ 4b và 16 (cần đăng nhập).

Lệnh: `pnpm check` đạt; `pnpm test` 135 đạt; `pnpm test:e2e` 69 đạt, 1 bỏ qua có chủ ý (tạo đề chỉ chạy ở cỡ desktop vì đổi dữ liệu chung); `pnpm build` đạt.

"Tự động" nghĩa là có test chạy lại được. Chưa có người thật thử tay các kịch bản này.

| # | Kết quả | Cách kiểm tra |
|---|---|---|
| 1 | Đạt | Chạy tay việc nhập `mixed.json`: 2 mục vào, 4 mục lỗi, mỗi lỗi có vị trí và lý do |
| 2 | Đạt | Tự động: `admin-content.spec.ts` |
| 3 | Đạt | Nhập `reading.json`: 4/4 mục. Duyệt và xuất bản: tự động, `admin-content.spec.ts`, với nội dung giả |
| 4 | Đạt | Tự động: `practice.spec.ts` |
| 4a | Đạt | Trang quản trị: `shell.spec.ts`. Chạy tay bản production với `LOCAL_USERS=true`: dừng ngay, mã thoát 1 |
| 5 | Đạt | Tự động: `practice.spec.ts`, `practice-attempts.test.ts` |
| 6 | Đạt | Tự động: các test gỡ nội dung |
| 7 | Đạt | Tự động: `mock-attempts.test.ts` đọc phản hồi API; `mock.spec.ts` |
| 8 | Đạt | Tự động: `mock.spec.ts`, `practice.spec.ts` |
| 9 | Đạt | Tự động: hai tab cùng trình duyệt trong `mock.spec.ts`; thứ tự lựa chọn trong `mock-attempts.test.ts` |
| 10 | Đạt | Tự động: `mock.spec.ts`, bằng cách đổi hạn nộp trong database |
| 11 | Đạt | Tự động: `review-cards.test.ts`, `review.spec.ts` |
| 12 | Đạt | Tự động: `review-scheduler.test.ts` với đồng hồ giả |
| 13 | Đạt | Tự động: `progress.spec.ts`, `next-action.test.ts` |
| 14 | Đạt | Tự động: `vstep.test.ts`, không mở trên trình duyệt |
| 15 | Đạt | Tự động: mọi trang ở 360px và axe trong `accessibility.spec.ts`; luyện, thi và ôn bằng bàn phím trong các file tương ứng |

## Còn lại

- SC-001 cần thử với người học thật.
- axe không tìm được mọi lỗi tiếp cận. Chưa thử bằng trình đọc màn hình.
- Khi tắt `LOCAL_USERS` ở production, trang người học trả lỗi 500 vì chưa có đăng nhập. Bước đăng nhập (Phase 10) sẽ xử lý.
