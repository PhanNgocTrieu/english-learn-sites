# Data Model: Luyện thi TOEIC Reading

Thời gian lưu ở UTC. ID là UUID, trừ mã kỳ thi và `user.id` (kiểu text).

Bảng `user` có từ đầu: `id`, `name`, `email`, `email_verified`, `image?`, `created_at`, `updated_at`, `role` (`learner` mặc định, hoặc `admin`). Trước bước đăng nhập, bảng chỉ có các tài khoản cục bộ. Bảng `session`, `account`, `verification` được thêm ở bước đăng nhập.

## Kỳ thi (nạp từ `config/exams`)

| Bảng | Trường chính |
|---|---|
| `exams` | `id` (ví dụ `toeic-reading`), `name`, `score_min`, `score_max`, `score_step`, `disclaimer`, `enabled` |
| `exam_parts` | `id`, `exam_id`, `code`, `name`, `position`, `format`, `choice_count` |
| `exam_blueprints` | `id`, `exam_id`, `code`, `name`, `duration_seconds` |
| `blueprint_parts` | `blueprint_id`, `part_id`, `question_count`, `item_count?`, `multi_passage_question_count?` |

- `format` quyết định cách kiểm tra và hiển thị: `sentence` (câu độc lập, không có bài đọc), `cloze` (bài đọc có chỗ trống), `reading` (bài đọc kèm câu hỏi).
- TOEIC Reading: thang 5–495, mọi part có 4 lựa chọn. VSTEP Đọc: 4 bài, 40 câu, 60 phút, chỉ bật khi kiểm thử.
- `(exam_id, code)` là duy nhất ở `exam_parts` và `exam_blueprints`; nạp lại cấu hình cập nhật theo mã nên ID không đổi. Part không còn trong cấu hình được giữ lại và báo ra.

## Nội dung

| Bảng | Trường chính |
|---|---|
| `content_items` | `id`, `part_id`, `external_id?` (duy nhất), `created_at` |
| `item_versions` | `id`, `item_id`, `version`, `status`, `passages` (JSON), `glossary` (JSON), `fingerprint`, thông tin nguồn, `reviewed_by`, `reviewed_at`, `published_at` |
| `questions` | `id`, `item_id`, `position`. ID ổn định qua các phiên bản; khi sửa, câu chỉ được thêm hoặc bớt ở cuối nhóm |
| `question_versions` | `id`, `question_id`, `item_version_id`, `stem`, `choices` (JSON), `correct_key`, `explanation_vi` |

Thông tin nguồn: `origin` (`ai_draft`, `curated`, `adapted`), `source_name`, `source_url?`, `license`, `attribution_required`, `attribution_text?`.

### Trạng thái phiên bản

```text
draft ──duyệt──> approved ──xuất bản──> published ──gỡ──> withdrawn
  ^                 │                       │
  └──sửa lại────────┘                       └──có bản mới xuất bản──> superseded
```

- Chỉ sửa được `draft`. Đưa `approved` về `draft` sẽ xóa thông tin duyệt.
- Sửa bản `published` hoặc `withdrawn` tạo phiên bản `draft` mới; bản đang hiển thị giữ nguyên cho tới khi bản mới được xuất bản.
- Mỗi mục có tối đa một bản `published` và một bản đang soạn (`draft` hoặc `approved`), bằng unique index một phần.
- Check constraint: từ `approved` trở đi phải có nguồn, giấy phép, người duyệt và ngày duyệt.

### Kiểm tra khi duyệt

- Số lựa chọn bằng `choice_count`; khóa và nội dung lựa chọn không trùng; đúng một đáp án và đáp án nằm trong các lựa chọn.
- Mỗi câu có giải thích tiếng Việt. Có `attribution_text` khi giấy phép yêu cầu ghi nguồn.
- `fingerprint` là hash của nội dung đã chuẩn hóa khoảng trắng và chữ hoa. Trùng chỉ cảnh báo, không chặn.

## Đề thi thử

| Bảng | Trường chính |
|---|---|
| `test_forms` | `id`, `blueprint_id`, `title`, `status` (`draft`, `published`, `withdrawn`) |
| `test_form_items` | `form_id`, `item_id`, `position` |

Đề phải khớp chính xác mẫu cả khi xuất bản và khi bắt đầu lượt làm.

## Lượt làm

| Bảng | Trường chính |
|---|---|
| `attempts` | `id`, `user_id?`, `guest_token_hash?`, `mode` (`practice`, `mock`), `part_id?`, `form_id?`, `status`, `started_at`, `deadline_at?`, `submitted_at?` |
| `attempt_questions` | `attempt_id`, `position`, `question_version_id`, `selected_key?`, `selected_at?`, `marked`, `confirmed_at?`, `is_correct?` |

- `guest_token_hash` được thêm ở bước đăng nhập; trước đó `user_id` là bắt buộc. Sau đó có đúng một trong hai: `user_id` hoặc `guest_token_hash`. Lượt `mock` luôn có `user_id`, `form_id` và `deadline_at`.
- `status`: `in_progress` → `submitted`, hoặc `abandoned` với lượt luyện bị thay bằng lượt mới. Câu đã xác nhận trong lượt `abandoned` vẫn tính vào tiến độ.
- Mỗi người có tối đa một lượt thi thử đang làm, và một lượt luyện đang làm cho mỗi part.
- Luyện tập: xác nhận là chấm ngay và không đổi được. Gửi lại trả về kết quả cũ.
- Thi thử: đổi được tới khi nộp. `is_correct` chỉ được ghi lúc nộp; câu trống là `false`, hiển thị "Chưa trả lời".
- Chốt bài là một transaction có khóa dòng, nên nộp hai lần cho cùng kết quả.

## Ôn tập

| Bảng | Trường chính |
|---|---|
| `review_cards` | `id`, `user_id`, `kind` (`question`, `vocab`), `question_id?`, `term?`, `meaning_vi?`, `context?`, `fsrs_state` (JSON), `due_at` |
| `review_logs` | `id`, `card_id`, `rating`, `reviewed_at`, `fsrs_log` (JSON) |

- `(user_id, question_id)` là duy nhất. Từ vựng duy nhất theo người học và từ đã chuẩn hóa. `term` 1–100 ký tự, `meaning_vi` 1–300, `context` tối đa 500.
- Câu sai lại khi luyện hoặc thi được hoãn ít nhất 1 ngày, vì người học vừa đọc giải thích.
- Thẻ câu hỏi dùng phiên bản đang xuất bản. Mục đã gỡ thì thẻ bị ẩn, và hiện lại nếu mục được xuất bản lại.

## Khác

| Bảng | Trường chính |
|---|---|
| `goals` | `user_id`, `exam_id`, `target_score?`, `exam_date?`, `skipped_at?`. Khóa chính `(user_id, exam_id)` |
| `question_reports` | `id`, `question_version_id`, `user_id?`, `reason`, `note?`, `status` (`open`, `resolved`), `created_at` |

`target_score` phải nằm trong thang và đúng bước điểm; `exam_date` không được ở quá khứ khi lưu. Một dòng hoặc có ít nhất một trong hai giá trị, hoặc có `skipped_at`.

## Xóa tài khoản (bước đăng nhập)

Xóa dây chuyền phiên đăng nhập, mục tiêu, lượt làm, thẻ ôn và lịch sử ôn. Báo lỗi được giữ nhưng bỏ `user_id`. Tài khoản đã duyệt nội dung không tự xóa được, vì thông tin người duyệt là bắt buộc.
