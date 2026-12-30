# Tasks: Luyện thi TOEIC Reading (Part 5, 6, 7)

**Input**: Tài liệu thiết kế trong `specs/001-toeic-reading-prep/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Có. Constitution, nguyên tắc IV, bắt buộc test tự động cho chấm bài, tính giờ, lịch ôn và quyền xuất bản. Viết test trước và xác nhận test hỏng trước khi viết phần tương ứng.

**Ký hiệu**: `[P]` = làm song song được, vì khác file và không chờ task chưa xong. `[US1]`…`[US5]` = user story trong spec.md.

**Kết thúc mỗi phase**: chạy `pnpm check`, `pnpm test`, `pnpm test:e2e`; kiểm tra không có khóa bí mật trong thay đổi; commit và push nhánh `001-toeic-reading-prep`. Từ phase 4 đến 9 làm liền, chủ dự án kiểm tra một lần ở cuối phase 9.

## Phase 1: Setup

- [X] T001 Tạo `.gitignore` (gồm `.env*` trừ `.env.example`, `node_modules`, `.next`, `.claude/settings.local.json`); xóa khối "Sync Impact Report" trong `.specify/memory/constitution.md`; chạy `git init`, đặt `user.email` của riêng repo thành địa chỉ noreply của GitHub; commit tài liệu lên `main`, push tới `https://github.com/PhanNgocTrieu/english-learn-sites.git`, rồi tạo nhánh `001-toeic-reading-prep`
- [X] T002 Khởi tạo Next.js 16, TypeScript, Tailwind 4 và script `check` trong `package.json`, `tsconfig.json`, `next.config.ts`, `src/app/layout.tsx`; build thử, nếu TypeScript 7 không tương thích thì hạ phiên bản và ghi kết quả vào `specs/001-toeic-reading-prep/research.md` mục 1
- [X] T003 Tạo PostgreSQL cho phát triển và cho test trong `docker-compose.yml`, giá trị mẫu trong `.env.example`, kiểm tra biến môi trường bằng Zod trong `src/lib/env.ts`
- [X] T004 [P] Cấu hình Vitest trong `vitest.config.ts` và database test tách riêng, dọn sạch giữa các test, trong `tests/integration/setup.ts`
- [X] T005 [P] Cấu hình Playwright với desktop, màn hình 360px và axe trong `playwright.config.ts` và `tests/e2e/fixtures.ts`

## Phase 2: Foundational

**Mục đích**: phần mọi user story đều cần. Chưa xong thì chưa bắt đầu story nào.

- [X] T006 Cấu hình Drizzle, kết nối `pg` và script `db:migrate` trong `drizzle.config.ts` và `src/db/client.ts`
- [X] T007 [P] Tạo bảng `user` trong `src/db/schema/user.ts`. Ràng buộc: `data-model.md` `user.id`, `data-model.md` `user.role`.
- [X] T008 [P] Tạo bảng kỳ thi và mẫu đề trong `src/db/schema/exams.ts`. Ràng buộc: `data-model.md` `exams.id`, `data-model.md` `exam_parts.code`, `data-model.md` `exam_parts.choice_count`, `data-model.md` `blueprint_parts.question_count`, `data-model.md` `blueprint_parts.item_count`, `data-model.md` `blueprint_parts.multi_passage_question_count`.
- [X] T009 Sinh và chạy migration đầu tiên trong `drizzle/`
- [X] T010 [P] Viết cấu hình TOEIC Reading (Part 5, 6, 7; đề đầy đủ 75 phút; đề rút gọn 2.250 giây; tuyên bố về ETS) trong `config/exams/toeic-reading.json`. Ràng buộc: `data-model.md` `exams.score_min`, `data-model.md` `exams.score_max`, `data-model.md` `exams.score_step`.
- [X] T011 Viết test nạp cấu hình trong `tests/integration/exams-sync.test.ts`: nạp hai lần không tạo trùng; không xóa part đã có nội dung
- [X] T012 Viết schema cấu hình và lệnh `exams:sync` trong `src/modules/exams/config.ts` và `scripts/sync-exams.ts`
- [X] T013 Viết test quyền trong `tests/integration/current-user.test.ts`: người học bị từ chối ở phần quản trị; ứng dụng không khởi động ở production khi dùng tài khoản cục bộ
- [X] T014 Viết `getCurrentUser()`, `requireUser()`, `requireAdmin()` trong `src/lib/current-user.ts`, chặn production trong `src/instrumentation.ts`, lệnh `users:local` trong `scripts/create-local-users.ts`
- [X] T015 [P] Viết định dạng lỗi API theo `contracts/http-api.md` trong `src/lib/api-error.ts`
- [X] T016 [P] Khai báo màu, chữ, khoảng cách và focus cho giao diện sáng, một màu nhấn, đạt tương phản AA, trong `src/app/globals.css`; font hỗ trợ tiếng Việt trong `src/app/layout.tsx`
- [X] T017 Tạo nút, trường nhập, thông báo và hộp thoại dùng được bằng bàn phím, vùng chạm từ 44px, trong `src/components/ui/`
- [X] T018 Tạo khung người học (Học, Luyện đề, Ôn tập, Tiến độ; thanh dưới trên điện thoại, cột trái trên desktop; tuyên bố về ETS) trong `src/app/(learner)/layout.tsx`, khung quản trị trong `src/app/admin/layout.tsx`, nút đổi tài khoản khi phát triển trong `src/components/dev-user-switcher.tsx`

**Dừng để chủ dự án xem**: mở được ứng dụng, đổi được hai tài khoản, xem hướng giao diện.

## Phase 3: User Story 2, phần tối thiểu - Nhập, duyệt, xuất bản (P1)

**Goal**: Quản trị viên nhập file, xem trước, duyệt và xuất bản nội dung có nguồn.

**Independent Test**: Nhập file có cả mục đúng và mục lỗi; duyệt; chỉ mục đã duyệt và xuất bản mới được trả về cho người học.

- [X] T019 [P] [US2] Viết test kiểm tra nội dung trong `tests/unit/content-validation.test.ts`: mọi quy tắc lỗi và cảnh báo trong `contracts/content-import.md`
- [X] T020 [P] [US2] Viết test duyệt trong `tests/integration/content-publishing.test.ts`: chuyển trạng thái hợp lệ và không hợp lệ; thiếu giải thích, nguồn hoặc giấy phép; ghi thẳng vào database cũng bị chặn; người học không thấy bản chưa xuất bản
- [X] T021 [P] [US2] Viết test nhập file trong `tests/integration/content-import.test.ts`: file lẫn lỗi, nhập lại, trường lạ, file hỏng, 100 câu dưới 2 phút
- [X] T022 [US2] Tạo bảng nội dung và migration trong `src/db/schema/content.ts`. Ràng buộc: `data-model.md` `content_items.external_id`, `data-model.md` `item_versions.status`, `data-model.md` `item_versions.origin`, `data-model.md` `item_versions.source_name`, `data-model.md` `item_versions.license`, `data-model.md` `item_versions.attribution_required`, `data-model.md` `item_versions.attribution_text`, `data-model.md` `item_versions.reviewed_by`, `data-model.md` `item_versions.reviewed_at`, `data-model.md` `questions.id`.
- [X] T023 [US2] Viết schema Zod, kiểm tra và fingerprint trong `src/modules/content/validation.ts`. Ràng buộc: `data-model.md` `question_versions.choices`, `data-model.md` `question_versions.correct_key`, `data-model.md` `question_versions.explanation_vi`, `data-model.md` `item_versions.fingerprint`.
- [X] T024 [US2] Viết duyệt, trả về nháp và xuất bản trong `src/modules/content/publishing.ts`
- [X] T025 [US2] Viết nhập file trong `src/modules/content/import.ts` và API trong `src/app/api/admin/import/route.ts`
- [X] T026 [P] [US2] Tạo thành phần hiển thị bài đọc và câu hỏi, gồm chỗ trống `[[1]]` của Part 6 và dòng ghi nguồn, trong `src/components/content/`
- [X] T027 [US2] Tạo trang nhập file và báo cáo lỗi trong `src/app/admin/import/page.tsx`
- [X] T028 [US2] Tạo danh sách có lọc theo part và trạng thái trong `src/app/admin/content/page.tsx`, trang xem trước và duyệt trong `src/app/admin/content/[itemId]/page.tsx`
- [X] T029 [P] [US2] Tạo file mẫu đúng và file mẫu lẫn lỗi trong `content/samples/reading.json` và `content/samples/mixed.json`
- [X] T030 [P] [US2] Soạn nháp 15 câu Part 5 mới hoàn toàn trong `content/drafts/part5.json`, `origin` là `ai_draft`
- [X] T031 [P] [US2] Soạn nháp 2 bài Part 6, tổng 8 câu, trong `content/drafts/part6.json`, `origin` là `ai_draft`
- [X] T032 [P] [US2] Soạn nháp Part 7 tổng 27 câu, gồm 12 câu đoạn đơn và 3 nhóm nhiều bài đọc mỗi nhóm 5 câu, trong `content/drafts/part7.json`, `origin` là `ai_draft`
- [X] T033 [US2] Nhập ba file nháp vào môi trường phát triển và soát lại từng đáp án; ghi điểm còn nghi ngờ vào `content/drafts/README.md`. Không tự duyệt
- [X] T034 [US2] Viết luồng nhập, duyệt, xuất bản trong `tests/e2e/admin-content.spec.ts`

**Dừng để chủ dự án xem**: nhập và duyệt thử. **Việc của chủ dự án**: duyệt 50 câu nháp; Phase 4 cần ít nhất vài mục của mỗi part để thử thật.

## Phase 4: User Story 1 - Luyện theo part có giải thích (P1) 🎯 MVP

**Goal**: Người học làm một lượt Part 5, 6 hoặc 7 và xem giải thích sau mỗi câu.

**Independent Test**: Làm hết một lượt của từng part và đối chiếu kết quả với đáp án đã duyệt.

- [X] T035 [P] [US1] Viết test chọn câu và chấm bài trong `tests/unit/practice.test.ts`: ưu tiên câu chưa làm, không tách nhóm, không đủ câu, chấm mọi câu mẫu đúng
- [X] T036 [P] [US1] Viết test lượt luyện trong `tests/integration/practice-attempts.test.ts`: tiếp tục lượt dở, xác nhận hai lần, thay lượt, không đọc được lượt của người khác, không lộ đáp án câu chưa xác nhận, sửa nội dung không đổi kết quả cũ
- [X] T037 [US1] Tạo bảng lượt làm và migration trong `src/db/schema/attempts.ts`. Ràng buộc: `data-model.md` `attempts.user_id`, `data-model.md` `attempts.mode`, `data-model.md` `attempts.status`, `data-model.md` `attempts.form_id`, `data-model.md` `attempts.deadline_at`, `data-model.md` `attempt_questions.confirmed_at`, `data-model.md` `attempt_questions.is_correct`.
- [X] T038 [US1] Viết chọn câu trong `src/modules/attempts/selection.ts` và chấm bài trong `src/modules/attempts/grading.ts`
- [X] T039 [US1] Viết tạo, đọc và xác nhận câu của lượt luyện trong `src/modules/attempts/practice.ts`
- [X] T040 [US1] Viết `POST /api/attempts`, `GET /api/attempts/{id}`, `PUT /api/attempts/{id}/questions/{position}` cho chế độ luyện tập trong `src/app/api/attempts/`
- [X] T041 [P] [US1] Viết hàng đợi câu trả lời chưa gửi trong `src/lib/answer-queue.ts` và test trong `tests/unit/answer-queue.test.ts`
- [X] T042 [US1] Tạo trang chọn part và số câu, báo khi không đủ câu, cho tiếp tục lượt dở, trong `src/app/(learner)/practice/page.tsx`
- [X] T043 [US1] Tạo màn hình làm bài trong `src/app/(learner)/attempts/[id]/page.tsx` và `src/components/attempt/`: desktop chia đôi, điện thoại chuyển giữa bài đọc và câu hỏi, đúng/sai có icon và chữ, trạng thái chưa lưu
- [X] T044 [US1] Tạo tổng kết lượt luyện trong `src/components/attempt/practice-summary.tsx`
- [X] T045 [US1] Viết luồng Part 5 và Part 7, tải lại trang, mất mạng, bàn phím và 360px trong `tests/e2e/practice.spec.ts`; đo phản hồi dưới 1 giây

**Dừng để chủ dự án xem**: luyện thử cả ba part. Đây là bản dùng được đầu tiên.

## Phase 5: User Story 2, phần còn lại - Soạn, sửa, gỡ, báo lỗi (P1)

**Goal**: Quản lý nội dung ngay trên website mà không làm hỏng lịch sử.

**Independent Test**: Sửa và gỡ một mục đã có người làm; lượt mới thay đổi, lịch sử giữ nguyên.

- [X] T046 [P] [US2] Viết test phiên bản trong `tests/integration/content-versions.test.ts`: sửa bản đã xuất bản, bản mới thay bản cũ, gỡ, lịch sử giữ nguyên, tối đa một bản đang soạn
- [X] T047 [P] [US2] Viết test báo lỗi trong `tests/integration/question-reports.test.ts`: chỉ chủ lượt làm gửi được, chỉ quản trị viên xem được
- [X] T048 [US2] Viết tạo, sửa, tạo phiên bản mới và gỡ trong `src/modules/content/editing.ts`
- [X] T049 [US2] Tạo biểu mẫu soạn và sửa trong `src/components/admin/item-editor.tsx` và `src/app/admin/content/new/page.tsx`; nối vào `src/app/admin/content/[itemId]/page.tsx`
- [X] T050 [US2] Tạo bảng báo lỗi và migration trong `src/db/schema/reports.ts`. Ràng buộc: `data-model.md` `question_reports.reason`, `data-model.md` `question_reports.note`, `data-model.md` `question_reports.status`, `data-model.md` `question_reports.user_id`.
- [X] T051 [US2] Viết gửi và xử lý báo lỗi trong `src/modules/content/reports.ts`, `src/app/api/reports/route.ts`, `src/app/admin/reports/page.tsx`; thêm nút báo lỗi trong `src/components/attempt/report-button.tsx`
- [X] T052 [US2] Mở rộng `tests/e2e/admin-content.spec.ts` với soạn, sửa, gỡ và báo lỗi

**Dừng để chủ dự án xem**: soạn, sửa, gỡ một câu và gửi một báo lỗi.

## Phase 6: User Story 3 - Thi thử có giờ và xem lại (P2)

**Goal**: Làm đề đúng thời gian, không lộ đáp án, rồi xem lại từng câu.

**Independent Test**: Làm đề rút gọn, để hết giờ, kiểm tra điểm và phần xem lại.

- [X] T053 [P] [US3] Viết test ghép đề trong `tests/unit/form-assembly.test.ts`: khớp chính xác số câu, đủ 25 câu nhiều đoạn ở đề đầy đủ, ưu tiên mục chưa dùng, thiếu nội dung thì từ chối
- [X] T054 [P] [US3] Viết test thi thử với đồng hồ giả trong `tests/integration/mock-attempts.test.ts`: hết giờ, nộp hai lần, lưu sau hạn, hai thiết bị với `ageMs`, câu trống, một lượt đang làm, không có đáp án trong mọi phản hồi trước khi nộp
- [X] T055 [US3] Tạo bảng đề và migration trong `src/db/schema/forms.ts`. Ràng buộc: `data-model.md` `test_forms.status`, `data-model.md` `test_form_items.position`.
- [X] T056 [US3] Viết ghép đề và kiểm tra sẵn sàng trong `src/modules/exams/forms.ts`
- [X] T057 [US3] Tạo trang quản lý đề trong `src/app/admin/forms/page.tsx`
- [X] T058 [US3] Viết bắt đầu, lưu, chốt bài và chốt bài quá hạn trong `src/modules/attempts/mock.ts`. Ràng buộc: `data-model.md` `attempts.submitted_at`, `data-model.md` `attempt_questions.selected_key`, `data-model.md` `attempt_questions.selected_at`, `data-model.md` `attempt_questions.marked`.
- [X] T059 [US3] Mở rộng `src/app/api/attempts/` cho thi thử và thêm `src/app/api/attempts/[id]/submit/route.ts`
- [X] T060 [US3] Tạo danh sách đề trong `src/app/(learner)/mock/page.tsx`
- [X] T061 [US3] Tạo đồng hồ theo giờ máy chủ, bảng số câu, đánh dấu và xác nhận nộp trong `src/components/attempt/mock/`; gửi hết câu chờ trước khi nộp; báo rõ khi câu offline tới muộn
- [X] T062 [US3] Tạo kết quả theo part và xem lại từng câu trong `src/app/(learner)/attempts/[id]/result/page.tsx`
- [X] T063 [US3] Viết luồng thi, hết giờ và xem lại trong `tests/e2e/mock.spec.ts`, gồm bàn phím và 360px

**Dừng để chủ dự án xem**: làm đề rút gọn. Cần đủ 50 câu đã được chủ dự án duyệt.

## Phase 7: User Story 4 - Ôn câu sai và từ mới (P2)

**Goal**: Câu sai và từ đã lưu quay lại đúng lúc.

**Independent Test**: Trả lời sai một câu, lưu một từ; cả hai xuất hiện khi đến hạn và lịch đổi theo mức độ nhớ.

- [X] T064 [P] [US4] Viết test lịch ôn với đồng hồ giả trong `tests/unit/review-scheduler.test.ts`: mục mới đến hạn sau 1 ngày, Quên quay lại sớm hơn Nhớ, lưu và đọc lại trạng thái không đổi kết quả
- [X] T065 [P] [US4] Viết test danh sách ôn trong `tests/integration/review-cards.test.ts`: không trùng, sai lại ghi Quên, câu trống không vào, mục bị gỡ bị ẩn, đánh giá hai lần, trả lời sai luôn là Quên
- [X] T066 [US4] Tạo bảng ôn tập và migration trong `src/db/schema/review.ts`. Ràng buộc: `data-model.md` `review_cards.kind`, `data-model.md` `review_cards.question_id`, `data-model.md` `review_cards.term`, `data-model.md` `review_cards.due_at`, `data-model.md` `review_logs.rating`.
- [X] T067 [US4] Bọc `ts-fsrs` trong `src/modules/review/scheduler.ts`
- [X] T068 [US4] Viết thêm câu sai, lưu từ, lấy mục đến hạn, đánh giá và xóa trong `src/modules/review/cards.ts`
- [X] T069 [US4] Gọi thêm câu sai khi xác nhận trong `src/modules/attempts/practice.ts` và khi chốt bài trong `src/modules/attempts/mock.ts`, cùng transaction
- [X] T070 [US4] Viết các API ôn tập trong `src/app/api/review/`
- [X] T071 [US4] Tạo phần lưu từ, gợi ý nghĩa từ glossary, trong `src/components/review/save-word.tsx`; gắn vào phần giải thích và xem lại
- [X] T072 [US4] Tạo phiên ôn tập và danh sách mục ôn trong `src/app/(learner)/review/page.tsx` và `src/app/(learner)/review/items/page.tsx`
- [X] T073 [US4] Viết luồng ôn tập trong `tests/e2e/review.spec.ts`, gồm bàn phím và 360px

**Dừng để chủ dự án xem**: làm sai một câu, lưu một từ và ôn thử.

## Phase 8: User Story 5 - Mục tiêu và tiến độ (P3)

**Goal**: Người học biết đang ở đâu và nên làm gì tiếp.

**Independent Test**: Với lịch sử có sẵn, kiểm tra gợi ý tiếp theo và tỉ lệ đúng theo part.

- [X] T074 [P] [US5] Viết test tiến độ và gợi ý trong `tests/integration/progress.test.ts`: chưa có dữ liệu, bằng điểm, câu trống, lượt bị thay, có mục đến hạn
- [X] T075 [US5] Tạo bảng mục tiêu và migration trong `src/db/schema/goals.ts`, lưu mục tiêu trong `src/modules/progress/goals.ts`. Ràng buộc: `data-model.md` `goals.target_score`, `data-model.md` `goals.exam_date`, `data-model.md` `goals.skipped_at`.
- [X] T076 [US5] Viết thống kê và chọn việc tiếp theo trong `src/modules/progress/stats.ts` và `src/modules/progress/next-action.ts`
- [X] T077 [US5] Tạo trang đặt mục tiêu, bỏ qua được, trong `src/app/(learner)/goal/page.tsx`
- [X] T078 [US5] Tạo trang Học với đúng một hành động chính trong `src/app/(learner)/page.tsx`
- [X] T079 [P] [US5] Tạo trang tiến độ trong `src/app/(learner)/progress/page.tsx`
- [X] T080 [US5] Viết luồng mục tiêu, gợi ý và tiến độ trong `tests/e2e/progress.spec.ts`

**Dừng để chủ dự án xem**: đặt mục tiêu và xem trang Học, Tiến độ.

## Phase 9: Hoàn thiện, chưa gồm đăng nhập

- [X] T081 [P] Viết cấu hình VSTEP Đọc (4 bài, 40 câu, 60 phút, mặc định tắt) trong `config/exams/vstep-reading.json` và nội dung giả để kiểm thử trong `tests/fixtures/vstep-reading.json`. Ràng buộc: `data-model.md` `exams.enabled`.
- [X] T082 Viết test làm đề VSTEP mà số liệu TOEIC không đổi trong `tests/integration/vstep.test.ts`
- [X] T083 Chạy axe trên mọi trang, kiểm tra bàn phím và 360px trong `tests/e2e/accessibility.spec.ts`; sửa các lỗi tìm thấy
- [X] T084 [P] Viết hướng dẫn chạy dự án trong `README.md`
- [X] T085 Chạy các kịch bản trong `specs/001-toeic-reading-prep/quickstart.md`, trừ 4b và 16; ghi kết quả vào `specs/001-toeic-reading-prep/checklists/quickstart-results.md`

**Dừng để chủ dự án xem**: toàn bộ phần học đã xong, vẫn chỉ chạy trên máy phát triển.

## Phase 10: Đăng nhập (làm sau cùng, theo quyết định của chủ dự án)

**Trước khi bắt đầu**: chủ dự án chọn cách đăng nhập (email và mật khẩu, hoặc Google). Phase này bắt buộc xong trước khi đưa website lên mạng.

- [ ] T086 Ghi cách đăng nhập đã chọn vào `specs/001-toeic-reading-prep/research.md` mục 5; cập nhật các task dưới đây nếu cần
- [ ] T087 Viết test trong `tests/integration/auth.test.ts`: không tự đặt được vai trò, API từ chối khi chưa đăng nhập, xóa tài khoản xóa hết dữ liệu học, người đã duyệt nội dung không tự xóa được
- [ ] T088 Viết test lượt thử của khách trong `tests/integration/guest-attempts.test.ts`: một lượt, tiếp tục được, không thi thử hay ôn tập được, lượt quá 7 ngày bị xóa
- [ ] T089 Cài Better Auth và các bảng của nó trong `src/lib/auth.ts`, `src/db/schema/auth.ts`, `src/app/api/auth/[...all]/route.ts`; thay phần bên trong `src/lib/current-user.ts`
- [ ] T090 Tạo trang đăng ký và đăng nhập trong `src/app/(auth)/`
- [ ] T091 Viết lệnh cấp quyền quản trị trong `scripts/grant-admin.ts`
- [ ] T092 Thêm lượt thử của khách trong `src/modules/attempts/guest.ts` và migration cho `src/db/schema/attempts.ts`. Ràng buộc: `data-model.md` `attempts.guest_token_hash`.
- [ ] T093 Tạo trang tài khoản và xóa tài khoản trong `src/app/(learner)/account/page.tsx`
- [ ] T094 Viết luồng khách, đăng nhập và xóa tài khoản trong `tests/e2e/auth.spec.ts`; chạy lại toàn bộ `specs/001-toeic-reading-prep/quickstart.md`

## Dependencies

```text
Setup → Foundational → US2 tối thiểu → US1 → US2 còn lại
                                         ├──→ US3 ──┐
                                         └──→ US4 ──┴→ US5 → Hoàn thiện → Đăng nhập
```

- US1 cần nội dung đã xuất bản từ Phase 3.
- US3 và US4 dùng lượt làm của US1. US4 làm trước US3 cũng được; khi đó phần nối với `mock.ts` chuyển sang US3.
- US5 cần lượt làm của US1; gợi ý ôn tập cần US4.
- Trong mỗi phase: test → bảng → module → API → giao diện → e2e.
- Migration luôn sinh lần lượt, không song song.

## Ví dụ làm song song

- **Phase 3**: ba file test; ba file nội dung nháp, sau khi đã có `contracts/content-import.md`.
- **Phase 4**: hai file test; hàng đợi câu trả lời cùng lúc với module chọn câu.
- **Phase 5, 6, 7**: hai file test của mỗi phase.
- **Phase 8**: trang tiến độ cùng lúc với trang mục tiêu, sau khi có thống kê.

## Cách thực hiện

1. **MVP**: Phase 1 đến 4. Người học luyện được Part 5, 6, 7 với nội dung đã duyệt.
2. Thêm lần lượt Phase 5 đến 8. Mỗi phase chạy thử được riêng.
3. Phase 9 kiểm tra tổng thể. Phase 10 mở đường cho việc ra mắt.

Mỗi task xong thì đánh dấu `[X]`. Khi sửa lỗi ở phần chấm bài, thời gian, lịch ôn hoặc xuất bản, viết test tái hiện lỗi trước.
