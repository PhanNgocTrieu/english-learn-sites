# Contract: HTTP API

JSON. Danh tính lấy từ cookie phiên, hoặc cookie khách với lượt dùng thử. Biểu mẫu thông thường (mục tiêu, soạn nội dung, duyệt, ghép đề, xử lý báo lỗi) dùng Server Action với cùng quy tắc quyền và kiểm tra. 

Trước bước đăng nhập, danh tính là tài khoản cục bộ đang chọn; cookie khách và `/api/auth/*` chưa có. Các quy tắc quyền bên dưới không đổi.

Lỗi có dạng `{ "error": { "code": string, "message": string } }`, với `message` bằng tiếng Việt.

| HTTP | `code` |
|---|---|
| 400 | `invalid_input` |
| 401 | `sign_in_required` |
| 403 | `forbidden` |
| 404 | `not_found`, kể cả tài nguyên của người khác |
| 409 | `already_submitted`, `deadline_passed`, `not_enough_content`, `attempt_in_progress` |

## Lượt làm

### `POST /api/attempts`

- Luyện tập: `{ "mode": "practice", "partId": "…", "count": 10, "replaceExisting": false }`. `count` là 5, 10 hoặc 20.
- Thi thử: `{ "mode": "mock", "formId": "…" }`. Cần đăng nhập.

`201` → `{ "attemptId": "…", "questionCount": 10 }`.
Đang có lượt dở → `409 attempt_in_progress` kèm `attemptId`. `replaceExisting` chỉ áp dụng cho luyện tập. Khách đã dùng lượt thử → `401`.

### `GET /api/attempts/{id}`

Trả về chế độ, trạng thái, `serverNow`, `deadlineAt`, các mục và câu hỏi theo thứ tự, lựa chọn và đánh dấu.

**Bất biến**: `correctKey`, `isCorrect`, `explanationVi` chỉ xuất hiện với câu luyện tập đã xác nhận, hoặc khi bài đã nộp. Trước đó các trường này không có trong phản hồi.

### `PUT /api/attempts/{id}/questions/{position}`

- Thi thử: `{ "selectedKey": "B", "marked": true, "ageMs": 0 }`. Mỗi trường là tùy chọn; `selectedKey: null` để bỏ chọn. → `200 { "saved": true, "selectedKey": "B", "marked": true }`, là giá trị máy chủ đang giữ và có thể mới hơn giá trị vừa gửi.
- Luyện tập: `{ "selectedKey": "B" }` là xác nhận. → `200 { "isCorrect": false, "correctKey": "A", "explanationVi": "…", "glossary": [] }`. `glossary` chỉ có nội dung khi mọi câu của mục đã được xác nhận. Gửi lại nhận đúng kết quả đầu tiên. Xác nhận câu cuối thì lượt tự hoàn thành.

### `POST /api/attempts/{id}/submit`

Nộp bài thi thử. Gửi lại vẫn trả `200` với cùng kết quả.

`200` → `{ "correct": 38, "total": 50, "timeUsedSeconds": 2100, "parts": [{ "partId": "…", "correct": 12, "total": 15 }] }`.

## Ôn tập (cần đăng nhập)

| Endpoint | Nội dung |
|---|---|
| `GET /api/review/next` | `{ "card", "remaining", "nextDueAt" }`: mục đến hạn sớm nhất và số mục còn lại. Khi hết, `card` là `null` và `nextDueAt` là lúc có mục tiếp theo. Không kèm đáp án của câu hỏi |
| `POST /api/review/{cardId}/check` | `{ "selectedKey": "A" }` → đúng/sai, đáp án, giải thích. Chỉ dành cho câu hỏi |
| `POST /api/review/{cardId}/rate` | `{ "rating": "again" \| "hard" \| "good" \| "easy", "selectedKey"?: "A", "expectedDueAt": "…" }` → `{ "dueAt": "…" }` |
| `POST /api/review/vocab` | `{ "term", "meaningVi", "context"?: string }` → `201`, hoặc `200` nếu từ đã có |
| `DELETE /api/review/{cardId}` | `204` |

- Với câu hỏi, `selectedKey` là bắt buộc khi đánh giá. Nếu sai, máy chủ ghi `again` bất kể `rating`.
- `expectedDueAt` không khớp nghĩa là mục đã được đánh giá: trả lịch hiện tại, không ghi thêm lần ôn.

## Báo lỗi

`POST /api/reports`: `{ "attemptId", "position", "reason": "wrong_answer" | "unclear" | "typo" | "other", "note"?: string }` → `201`. Người gửi phải là chủ của lượt làm. `note` tối đa 500 ký tự.

## Quản trị (cần vai trò `admin`)

`POST /api/admin/import`: `multipart/form-data`, trường `file`. Kết quả theo [content-import.md](./content-import.md).
