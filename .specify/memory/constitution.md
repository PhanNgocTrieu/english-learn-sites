# English Learn Sites Constitution

## Core Principles

### I. Hiệu quả học là trước hết

- Mỗi tính năng MUST nêu rõ nó giúp người học luyện, hiểu lỗi, hoặc nhớ lâu hơn như thế nào.
- Mỗi câu hỏi xuất bản MUST có giải thích bằng tiếng Việt vì sao đáp án đúng.
- Yếu tố gamification MUST NOT chặn việc học hoặc phạt người học vì trả lời sai.
- Điểm quy đổi MUST được ghi là ước tính.

Lý do: người dùng đến để đạt điểm thi; bằng chứng về gamification không nhất quán.

### II. Nội dung được duyệt và có nguồn gốc (NON-NEGOTIABLE)

- Chỉ nội dung đã được một người duyệt mới MUST được hiển thị cho người học. AI MUST NOT tự duyệt.
- Mỗi mục nội dung MUST lưu cách tạo, nguồn, giấy phép, người duyệt và ngày duyệt.
- Nội dung MUST NOT sao chép hoặc chỉ diễn đạt lại đề thi, sách có bản quyền khi chưa được phép.
  Ghi nguồn không thay cho giấy phép.
- Website MUST NOT ngụ ý được ETS, IELTS hay đơn vị tổ chức thi nào bảo trợ.

Lý do: đáp án sai làm hại người học, và vi phạm bản quyền có thể khiến website phải đóng.

### III. Mobile-first và tiếp cận được

- Mọi luồng của người học MUST dùng được ở chiều rộng 360px và trên desktop.
- Giao diện MUST đạt WCAG 2.2 mức AA và dùng được hoàn toàn bằng bàn phím.
- Đúng/sai MUST NOT chỉ được thể hiện bằng màu sắc.

Lý do: người học tranh thủ luyện trên điện thoại; bài đọc dài đòi hỏi khả năng đọc tốt.

### IV. Kiểm thử logic cốt lõi

- Chấm bài, tính giờ, xếp lịch ôn, và quyền xuất bản nội dung MUST có test tự động.
- Lỗi trong các phần này MUST có test tái hiện lỗi trước khi sửa.
- Thay đổi MUST NOT được gộp khi test đang hỏng.

Lý do: sai sót ở đây âm thầm làm sai kết quả và mất niềm tin của người học.

### V. Tối thiểu dữ liệu cá nhân

- Hệ thống MUST chỉ thu thập dữ liệu cần cho tính năng đang có.
- Người học MUST xóa được tài khoản và dữ liệu của mình.
- Dữ liệu cá nhân MUST NOT được gửi tới dịch vụ AI hoặc bên thứ ba khi chưa có sự đồng ý rõ ràng.

Lý do: người dùng có thể gồm học sinh chưa đủ 18 tuổi.

### VI. Đơn giản, mở rộng bằng dữ liệu

- MUST chọn giải pháp đơn giản nhất đáp ứng spec hiện tại; phần phức tạp thêm MUST được giải trình
  trong plan.
- Cấu trúc kỳ thi (phần, số câu, thời gian) MUST là dữ liệu cấu hình, không viết cứng.
- MUST NOT xây trước tính năng của giai đoạn sau.

Lý do: dự án nhỏ, nhưng cần thêm VSTEP và IELTS mà không viết lại.

## Ràng buộc bổ sung

- Giao diện và giải thích dùng tiếng Việt; nội dung thi dùng tiếng Anh.
- File audio và ảnh MUST lưu ngoài database; database chỉ lưu thông tin mô tả và đường dẫn.
- Khóa bí mật MUST NOT nằm trong mã nguồn hoặc được gửi tới trình duyệt.

## Quy trình phát triển

- Mỗi tính năng đi theo thứ tự: specify → clarify (nếu cần) → plan → tasks → implement → converge.
- Mỗi plan MUST có bước đối chiếu với constitution này.
- Mỗi user story MUST kiểm thử và trình diễn được độc lập.

## Governance

- Constitution này có hiệu lực cao hơn các quy ước khác của dự án.
- Sửa đổi MUST ghi lý do, được chủ dự án đồng ý, và nêu ảnh hưởng tới spec đang mở.
- Phiên bản theo semantic versioning: MAJOR khi bỏ hoặc định nghĩa lại nguyên tắc; MINOR khi thêm
  nguyên tắc hoặc mở rộng đáng kể; PATCH khi làm rõ câu chữ.
- Mỗi lần review MUST kiểm tra việc tuân thủ; ngoại lệ MUST được ghi trong plan.

**Version**: 1.0.0 | **Ratified**: 2026-12-30 | **Last Amended**: 2026-12-30
