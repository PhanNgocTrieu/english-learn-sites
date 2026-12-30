# Feature Specification: Luyện thi TOEIC Reading (Part 5, 6, 7)

**Feature Branch**: `001-toeic-reading-prep`

**Created**: 2026-12-30

**Status**: Approved (chủ dự án duyệt 2026-12-30)

**Input**: User description: "MVP website luyện thi cho người Việt, bắt đầu với TOEIC Reading Part 5, 6, 7: đặt mục tiêu; luyện theo part có giải thích tiếng Việt; thi thử tính giờ và xem lại; câu sai và từ mới vào ôn tập ngắt quãng; tiến độ theo part; người quản trị soạn, nhập và duyệt nội dung kèm nguồn. Cấu trúc kỳ thi phải mở rộng được cho VSTEP và IELTS. Chưa gồm phần Nghe, Nói, Viết, thanh toán."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Luyện theo part có giải thích (Priority: P1)

Người học chọn Part 5, 6 hoặc 7, làm một lượt câu hỏi ngắn và xem ngay đáp án cùng giải thích tiếng Việt sau mỗi câu.

**Why this priority**: Đây là giá trị cốt lõi; riêng phần này đã giúp người học luyện được.

**Independent Test**: Với một bộ câu hỏi đã xuất bản, làm hết một lượt của từng part và đối chiếu kết quả với đáp án.

**Acceptance Scenarios**:

1. **Given** có câu Part 5 đã xuất bản, **When** người học bắt đầu một lượt 10 câu, **Then** từng câu hiện ra với 4 lựa chọn và tiến độ của lượt.
2. **Given** đang xem một câu, **When** người học chọn và xác nhận đáp án, **Then** hệ thống cho biết đúng hay sai, đáp án đúng và giải thích tiếng Việt.
3. **Given** một bài Part 6 hoặc 7, **When** người học mở bài, **Then** mọi câu thuộc bài đọc đi cùng nhau và xem lại được bài đọc khi trả lời.
4. **Given** đang làm dở, **When** người học rời đi rồi quay lại, **Then** họ tiếp tục từ câu chưa trả lời.

---

### User Story 2 - Soạn, nhập và duyệt nội dung (Priority: P1)

Người quản trị soạn câu hỏi trực tiếp hoặc nhập từ file (gồm bản nháp do AI soạn), xem trước, sửa, duyệt rồi xuất bản, kèm nguồn và giấy phép.

**Why this priority**: Không có nội dung đã duyệt thì các phần khác không dùng được.

**Independent Test**: Nhập một file có cả mục hợp lệ và mục lỗi, sửa, duyệt, và xác nhận chỉ mục đã duyệt hiển thị cho người học.

**Acceptance Scenarios**:

1. **Given** một file nội dung, **When** quản trị viên nhập, **Then** mục hợp lệ thành bản nháp và mỗi mục lỗi được báo kèm vị trí và lý do.
2. **Given** bản nháp thiếu giải thích, nguồn hoặc giấy phép, **When** quản trị viên duyệt, **Then** hệ thống từ chối và nêu mục còn thiếu.
3. **Given** bản nháp đầy đủ, **When** quản trị viên duyệt và xuất bản, **Then** người học thấy nội dung và hệ thống lưu người duyệt, thời điểm duyệt.
4. **Given** một câu đã xuất bản bị sai, **When** quản trị viên gỡ xuống, **Then** câu không còn xuất hiện trong lượt mới, lịch sử cũ vẫn giữ nguyên.

---

### User Story 3 - Thi thử có giờ và xem lại (Priority: P2)

Người học làm đề Reading đầy đủ (100 câu, 75 phút) hoặc đề rút gọn trong điều kiện giống thi thật, rồi xem lại từng câu.

**Why this priority**: Quản lý thời gian là kỹ năng quan trọng khi thi, nhưng cần đủ nội dung trước.

**Independent Test**: Làm một đề rút gọn, để hết giờ, rồi kiểm tra điểm và màn hình xem lại.

**Acceptance Scenarios**:

1. **Given** đang thi thử, **When** người học trả lời, **Then** hệ thống lưu lựa chọn nhưng không tiết lộ đúng hay sai.
2. **Given** đang thi thử, **When** người học mở bảng số câu, **Then** họ thấy câu đã làm, chưa làm, đã đánh dấu và chuyển được tới bất kỳ câu nào.
3. **Given** đồng hồ về 0, **When** bài chưa nộp, **Then** hệ thống tự nộp các đáp án đã lưu.
4. **Given** đã nộp, **When** người học xem kết quả, **Then** họ thấy số câu đúng theo part, thời gian đã dùng và giải thích từng câu.

---

### User Story 4 - Ôn câu sai và từ mới (Priority: P2)

Câu trả lời sai và từ người học lưu được xếp lịch ôn lại theo khả năng nhớ.

**Why this priority**: Giúp nhớ lâu, nhưng cần có dữ liệu luyện tập trước.

**Independent Test**: Trả lời sai một câu, lưu một từ, rồi xác nhận cả hai xuất hiện khi đến hạn và lịch đổi theo mức độ nhớ.

**Acceptance Scenarios**:

1. **Given** người học trả lời sai một câu, **When** lượt kết thúc, **Then** câu đó có trong danh sách ôn, không bị trùng.
2. **Given** đang xem lại bài, **When** người học lưu một từ, **Then** từ được thêm kèm nghĩa và câu ngữ cảnh.
3. **Given** có mục đến hạn, **When** người học ôn và cho biết mức độ nhớ, **Then** lần ôn sau được xếp lại; mục đã quên quay lại sớm hơn mục đã nhớ.

---

### User Story 5 - Mục tiêu và tiến độ (Priority: P3)

Người học đặt điểm Reading mục tiêu và ngày thi, thấy việc nên làm tiếp theo và tiến độ theo part.

**Why this priority**: Giữ định hướng, nhưng người học vẫn luyện được khi chưa có phần này.

**Independent Test**: Với lịch sử làm bài có sẵn, kiểm tra gợi ý tiếp theo và tỉ lệ đúng theo part.

**Acceptance Scenarios**:

1. **Given** người học mới, **When** bắt đầu, **Then** họ đặt được mục tiêu và ngày thi hoặc bỏ qua.
2. **Given** có mục ôn đến hạn, **When** mở trang Học, **Then** nút chính là ôn tập; nếu không, nút chính là luyện part có tỉ lệ đúng thấp nhất.
3. **Given** đã làm bài, **When** mở Tiến độ, **Then** người học thấy số câu đã làm và tỉ lệ đúng của từng part.

### Edge Cases

- Mất mạng khi đang làm bài: lựa chọn chưa lưu được giữ lại và gửi khi có mạng; người học thấy trạng thái chưa lưu.
- Đóng trình duyệt khi thi thử: đồng hồ vẫn chạy; quay lại còn giờ thì làm tiếp, hết giờ thì bài đã được nộp.
- Mở cùng một bài thi ở hai thiết bị: lựa chọn mới nhất của mỗi câu được giữ.
- Không đủ câu đã xuất bản cho một lượt: dùng số câu hiện có và nói rõ; không tạo đề thi thử thiếu câu.
- Câu hỏi được sửa sau khi đã làm: kết quả cũ gắn với phiên bản đã làm.
- Câu trong danh sách ôn bị gỡ: không đưa ra ôn nữa.
- Chưa có dữ liệu tiến độ: gợi ý bắt đầu với Part 5.
- Câu bỏ trống khi thi thử: tính là chưa đúng, hiển thị là "Chưa trả lời".

## Requirements *(mandatory)*

### Functional Requirements

**Luyện tập**

- **FR-001**: Người học MUST chọn được part và số câu của một lượt luyện.
- **FR-002**: Hệ thống MUST hiện kết quả, đáp án đúng và giải thích tiếng Việt ngay sau mỗi câu ở chế độ luyện tập.
- **FR-003**: Hệ thống MUST giữ các câu Part 6 và 7 cùng bài đọc của chúng, kể cả nhóm nhiều bài đọc.
- **FR-004**: Hệ thống MUST ưu tiên câu người học chưa làm.
- **FR-005**: Hệ thống MUST lưu mỗi câu trả lời và cho phép tiếp tục lượt dở dang.

**Thi thử**

- **FR-006**: Hệ thống MUST có đề đầy đủ gồm 30 câu Part 5, 16 câu Part 6, 54 câu Part 7 trong 75 phút, và đề rút gọn có tỉ lệ câu và thời gian tương đương.
- **FR-007**: Hệ thống MUST NOT tiết lộ đáp án trước khi nộp bài.
- **FR-008**: Người học MUST đánh dấu, đổi đáp án và chuyển câu tự do trước khi nộp.
- **FR-009**: Hệ thống MUST tự nộp khi hết giờ; thời gian MUST NOT phụ thuộc đồng hồ thiết bị người học.
- **FR-010**: Hệ thống MUST cho xem lại từng câu kèm giải thích sau khi nộp.
- **FR-011**: Kết quả MUST hiển thị số câu đúng; mọi điểm quy đổi, nếu có, MUST ghi là ước tính.

**Ôn tập**

- **FR-012**: Hệ thống MUST tự thêm câu sai vào danh sách ôn và không tạo mục trùng.
- **FR-013**: Người học MUST lưu được từ kèm nghĩa và ngữ cảnh, và xóa được mục ôn.
- **FR-014**: Hệ thống MUST xếp lịch ôn theo mức độ nhớ của từng mục.

**Mục tiêu và tiến độ**

- **FR-015**: Người học MUST đặt, sửa hoặc bỏ qua điểm mục tiêu và ngày thi.
- **FR-016**: Trang Học MUST có đúng một hành động chính theo quy tắc ở User Story 5.
- **FR-017**: Hệ thống MUST hiển thị số câu đã làm và tỉ lệ đúng theo part.

**Nội dung**

- **FR-018**: Quản trị viên MUST tạo, sửa, xem trước, nhập từ file, duyệt, xuất bản và gỡ nội dung.
- **FR-019**: Hệ thống MUST kiểm tra tự động: đúng 4 lựa chọn, đúng một đáp án, có giải thích, nguồn và giấy phép; cảnh báo khi trùng câu đã có.
- **FR-020**: Mỗi mục MUST lưu cách tạo (AI soạn, chọn lọc, hoặc soạn lại từ tham khảo), nguồn, giấy phép, người duyệt và ngày duyệt.
- **FR-021**: Người học MUST chỉ thấy nội dung đã duyệt và xuất bản; nguồn MUST được hiển thị khi giấy phép yêu cầu.
- **FR-022**: Người học MUST báo lỗi được cho một câu, và quản trị viên MUST xem được báo lỗi.

**Tài khoản và mở rộng**

- **FR-023**: Khách MUST thử được một lượt luyện mà không cần tài khoản; lưu tiến độ, ôn tập và thi thử cần đăng nhập.
- **FR-024**: Chỉ quản trị viên MUST truy cập được chức năng nội dung.
- **FR-025**: Người học MUST xóa được tài khoản cùng dữ liệu cá nhân.
- **FR-026**: Hệ thống MUST cho phép định nghĩa kỳ thi khác với phần, số câu, thời gian và thang điểm riêng mà không đổi dữ liệu TOEIC đã có.
- **FR-027**: Website MUST hiển thị tuyên bố không được ETS bảo trợ hoặc chấp thuận.

### Key Entities *(include if feature involves data)*

- **Người học / Quản trị viên**: tài khoản, vai trò.
- **Mục tiêu**: kỳ thi, điểm mục tiêu, ngày thi.
- **Kỳ thi và Phần thi**: tên, thứ tự, số câu, thời gian, thang điểm.
- **Bài đọc**: một hoặc nhiều văn bản dùng chung cho nhóm câu hỏi.
- **Câu hỏi**: nội dung, lựa chọn, đáp án, giải thích, phần thi, trạng thái, phiên bản.
- **Nguồn nội dung**: cách tạo, nguồn, giấy phép, người và ngày duyệt.
- **Đề thi thử**: tập câu hỏi có thứ tự, thời gian.
- **Lượt làm và Câu trả lời**: chế độ, thời điểm, lựa chọn, đúng/sai.
- **Mục ôn và Lịch sử ôn**: câu sai hoặc từ vựng, ngày đến hạn, mức độ nhớ.
- **Báo lỗi**: câu hỏi, lý do, trạng thái xử lý.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ít nhất 90% người dùng thử lần đầu bắt đầu được một lượt luyện trong 1 phút mà không cần hướng dẫn.
- **SC-002**: 100% câu trong bộ kiểm thử được chấm đúng theo đáp án đã duyệt.
- **SC-003**: 100% nội dung người học thấy có người duyệt, nguồn và giấy phép.
- **SC-004**: Người học thấy phản hồi trong 1 giây sau khi xác nhận đáp án, ở ít nhất 95% lượt trả lời.
- **SC-005**: Không mất câu trả lời đã lưu khi tải lại trang hoặc mất mạng tạm thời trong kiểm thử.
- **SC-006**: Mọi luồng của người học hoàn thành được ở chiều rộng 360px và chỉ bằng bàn phím.
- **SC-007**: Quản trị viên nhập và nhận kết quả kiểm tra của file 100 câu trong dưới 2 phút.
- **SC-008**: Cấu hình thử phần Đọc của VSTEP (4 bài, 40 câu, 60 phút) làm được bài thi thử mà không ảnh hưởng dữ liệu TOEIC.

## Assumptions

- Người học là người Việt; giao diện và giải thích dùng tiếng Việt.
- Ban đầu chỉ có một quản trị viên là chủ dự án; người soạn và người duyệt có thể là cùng một người.
- AI soạn nháp bên ngoài website, sau đó nhập bằng file; nút gọi AI trong website không thuộc bản này.
- Nghĩa của từ do nội dung đã duyệt cung cấp hoặc người học tự nhập; chưa tích hợp từ điển.
- Một đề đầy đủ cần ít nhất 100 câu đã duyệt; đề rút gọn mở trước khi chưa đủ.
- Định dạng TOEIC theo tài liệu ETS dẫn trong `docs/research-ui-system.md`.
- Ngoài phạm vi: Nghe, Nói, Viết, audio, thanh toán, bảng xếp hạng, ứng dụng di động, nội dung VSTEP và IELTS.
