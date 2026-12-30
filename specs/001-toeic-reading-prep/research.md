# Research: Luyện thi TOEIC Reading

Phiên bản được tra trên npm ngày 2026-12-30. Bối cảnh sản phẩm: [docs/research-ui-system.md](../../docs/research-ui-system.md).

## 1. Nền tảng web

- **Decision**: Một ứng dụng Next.js 16 với TypeScript và Tailwind 4, chạy trên Node.js >= 24.
- **Rationale**: Người học và quản trị dùng chung một codebase. `ts-fsrs` 6.0.1 yêu cầu Node >= 24.
- **Alternatives considered**: Tách frontend và backend: thêm một dự án phải vận hành mà spec không cần. Fork OpenLingo: dùng SM-2 và xoay quanh chat AI, khác luồng thi thử.
- **Đã kiểm tra khi cài đặt**: Dùng TypeScript 6.0 và ESLint 9. `typescript-eslint` 8.79 (đi kèm `eslint-config-next`) chỉ hỗ trợ TypeScript dưới 6.1; một số plugin chưa hỗ trợ ESLint 10. Build, kiểm tra kiểu và lint đạt với bộ này.

## 2. Database

- **Decision**: PostgreSQL, Drizzle ORM và driver `pg`.
- **Rationale**: Lượt làm, phiên bản nội dung và lịch ôn là dữ liệu quan hệ; ràng buộc trong database giúp chặn nội dung chưa duyệt.
- **Alternatives considered**: SQLite: đơn giản hơn, nhưng phụ thuộc ổ đĩa của máy chủ và giới hạn nơi triển khai.

## 3. Nguồn chính của nội dung

- **Decision**: Database là nguồn chính. File JSON là định dạng nhập.
- **Rationale**: FR-018 cho phép soạn và sửa trên website. Nếu Git cũng là nguồn chính thì hai bên sẽ lệch nhau.
- **Alternatives considered**: File trong Git làm nguồn chính, như tài liệu nghiên cứu ban đầu đề xuất: quản lý phiên bản tốt, nhưng không khớp việc sửa trên website. CSV: khó biểu diễn nhóm bài đọc.

## 4. Đơn vị và phiên bản nội dung

- **Decision**: Đơn vị duyệt và xuất bản là *mục nội dung*: không hoặc nhiều bài đọc, cùng một hoặc nhiều câu hỏi. Sửa mục đã xuất bản sẽ tạo phiên bản mới. Lượt làm trỏ tới đúng phiên bản đã dùng.
- **Rationale**: Part 5, 6, 7 và VSTEP dùng chung một cấu trúc; lịch sử không đổi khi nội dung được sửa.
- **Hệ quả**: Gỡ một câu Part 6 hoặc 7 là gỡ cả nhóm. Có thể sửa rồi xuất bản lại cả nhóm.

## 5. Đăng nhập và phân quyền

- **Decision**: Làm đăng nhập sau cùng. Trước đó dùng hai tài khoản cục bộ có sẵn, một người học và một quản trị viên, chuyển qua lại bằng nút chỉ có khi phát triển. Mọi nơi lấy người dùng qua một hàm `getCurrentUser()`. Vai trò vẫn được kiểm tra như thật.
- **Rationale**: Làm được phần học trước mà không phải sửa dữ liệu hay module khi thêm đăng nhập; chỉ thay phần bên trong hàm đó.
- **Ràng buộc**: Ở chế độ production, ứng dụng từ chối khởi động nếu còn dùng tài khoản cục bộ.
- **Dự kiến cho bước đăng nhập**: Better Auth. Bảng `user` được tạo sẵn theo các trường cốt lõi của thư viện này. Cách đăng nhập (email và mật khẩu, hoặc Google) **chưa chốt**; email và mật khẩu cần dịch vụ gửi email để đặt lại mật khẩu.
- **Alternatives considered**: Bỏ hẳn khái niệm người dùng cho tới khi có đăng nhập: phải sửa mọi bảng và truy vấn về sau.
- **Nguồn**: https://www.better-auth.com/docs/concepts/users-accounts , https://www.better-auth.com/docs/adapters/drizzle

## 6. Khách dùng thử (làm cùng bước đăng nhập)

- **Decision**: Lượt làm của khách nằm cùng bảng, không gắn tài khoản, nhận diện bằng token ngẫu nhiên trong cookie HttpOnly. Database chỉ lưu hash của token. Mỗi cookie được một lượt; lượt quá 7 ngày bị xóa khi có khách mới bắt đầu.
- **Rationale**: Dùng chung toàn bộ logic luyện tập. Kết quả không chuyển sang tài khoản vì spec không yêu cầu.
- **Alternatives considered**: Plugin anonymous của Better Auth: tạo tài khoản tạm và cần thêm bước chuyển dữ liệu.
- **Giới hạn**: Xóa cookie thì thử lại được; chấp nhận vì đây không phải nội dung trả phí.

## 7. Thời gian thi

- **Decision**: Máy chủ lưu `deadline_at` khi bắt đầu. Mọi yêu cầu lưu đáp án đến sau hạn bị từ chối. Bài quá hạn được chốt khi client báo hết giờ hoặc ở lần truy cập kế tiếp của người học, với `submitted_at = deadline_at`.
- **Rationale**: Kết quả giống hệt nộp đúng lúc hết giờ mà không cần tiến trình nền.
- **Alternatives considered**: Cron hoặc hàng đợi: thêm thành phần vận hành nhưng người học không thấy khác biệt.

## 8. Mất mạng và nhiều thiết bị

- **Decision**: Client giữ câu trả lời chưa gửi trong localStorage và gửi lại khi có mạng, kèm `ageMs` là khoảng thời gian đã chờ. Máy chủ tính thời điểm chọn bằng giờ nhận trừ `ageMs`, giới hạn trong khoảng của lượt làm, và chỉ ghi nếu mới hơn lựa chọn đang lưu.
- **Rationale**: Lựa chọn cũ gửi muộn không ghi đè lựa chọn mới từ thiết bị khác; giờ thiết bị sai lệch cũng không ảnh hưởng.
- **Giới hạn**: Lựa chọn offline đến sau hạn không được tính, vì máy chủ không kiểm chứng được thời điểm chọn. Giao diện phải nói rõ điều này. Không có service worker, nên khi mất mạng không mở lại được trang.

## 9. Chọn câu luyện tập

- **Decision**: Ưu tiên mục có câu chưa làm, sau đó mục đã làm lâu nhất. Lấy trọn mục cho tới khi đạt số câu đã chọn mà không vượt quá, nhưng luôn có ít nhất một mục.
- **Rationale**: Đáp ứng FR-003 và FR-004. Giao diện báo số câu thực tế khi khác số đã chọn.

## 10. Đề thi thử

- **Decision**: *Mẫu đề* là dữ liệu: đề đầy đủ 30/16/54 câu, 75 phút; đề rút gọn 15/8/27 câu, 37 phút 30 giây. Quản trị viên bấm tạo đề; hệ thống ghép các mục đã xuất bản cho khớp chính xác số câu, ưu tiên mục chưa dùng ở đề khác.
- **Rationale**: Một nửa đề giữ đúng tỉ lệ câu và thời gian. Mẫu Part 7 đầy đủ ghi thêm 29 câu đoạn đơn và 25 câu nhiều đoạn theo tài liệu ETS.
- **Hệ quả**: Đề có mục bị gỡ hoặc không còn đủ câu sẽ không cho bắt đầu lượt mới.

## 11. Lịch ôn

- **Decision**: `DefaultScheduler` của `ts-fsrs` 6 (FSRS-7), cấu hình mặc định. Lưu nguyên trạng thái thẻ dạng JSON, thêm cột `due_at` để truy vấn. Mục mới đến hạn sau 1 ngày.
- **Rationale**: Hoãn 1 ngày vì người học vừa đọc giải thích xong. Bốn mức: Quên, Khó, Nhớ, Dễ.
- **Quy tắc**: Trả lời sai khi ôn câu hỏi luôn tính là Quên. Sai lại một câu đã có trong danh sách khi luyện hoặc thi cũng ghi một lần Quên, không tạo mục mới. Câu bỏ trống khi thi thử không vào danh sách ôn, để tránh làm ngập danh sách.
- **Nguồn**: README của `ts-fsrs` 6.0.1 trên npm.

## 12. Tiến độ

- **Decision**: Tính trực tiếp từ câu trả lời. Tỉ lệ đúng = số lần đúng / số lần đã trả lời, gồm luyện tập và thi thử đã nộp; không gồm câu bỏ trống và lần ôn. Gợi ý chỉ so các part đã có dữ liệu; bằng nhau thì theo thứ tự part.
- **Rationale**: Quy mô ban đầu không cần bảng tổng hợp. Câu bỏ trống vẫn tính chưa đúng trong kết quả đề.

## 13. Kiểm thử

- **Decision**: Vitest cho unit và integration với PostgreSQL thật; Playwright với axe cho luồng chính.
- **Rationale**: Ràng buộc duyệt, chống trùng và ghi đồng thời phải thử trên database thật. axe không phát hiện mọi lỗi tiếp cận, nên quickstart có thêm bước kiểm tra bàn phím.

## Để lại sau

- Cách đăng nhập: chốt khi tới bước đăng nhập.
- Nơi triển khai, và nhà cung cấp email nếu cần: chọn trước khi ra mắt; thiết kế không phụ thuộc nhà cung cấp.
